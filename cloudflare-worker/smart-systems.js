import { getOfficialRateDiagnostics, refreshOfficialDailyRates, officialRateSnapshotStatus } from "./official-rates.js";

const KV_PREFIX = { contribution:"smart-contribution:", listing:"smart-listing:", alert:"smart-alert:", push:"smart-push:", verified:"smart-verified:" };
const TYPES = new Set(["correction","history","service","image"]);
const ALERT_CATEGORIES = new Set(["emergency","health","fx","community"]);
const VERIFIED_TYPES = new Set(["store","school","health_center","transport","service","heritage"]);
const encoder = new TextEncoder();
const uuid = () => crypto.randomUUID();
const nowIso = () => new Date().toISOString();

export function sanitizeText(value, max = 500) {
  return String(value ?? "").replace(/[\u0000-\u001F\u007F]/g," ")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi," ")
    .replace(/<[^>]*>/g," ").replace(/\b(?:javascript|vbscript|data|file)\s*:/gi,"blocked:")
    .replace(/\bon[a-z]+\s*=/gi,"blocked=").replace(/\s+/g," ").trim()
    .slice(0,Math.max(0,Math.min(10000,Number(max)||500)));
}
function json(data,status=200,headers={}) {
  return new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...headers}});
}
function b64u(bytes) {
  let value=""; for(let i=0;i<bytes.length;i+=0x8000)value+=String.fromCharCode(...bytes.subarray(i,Math.min(i+0x8000,bytes.length)));
  return btoa(value).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/g,"");
}
function unb64u(value) {
  const text=String(value||"").replace(/-/g,"+").replace(/_/g,"/");
  return Uint8Array.from(atob(text+"===".slice((text.length+3)%4)),c=>c.charCodeAt(0));
}
function hasD1(env){return !!env.DB&&typeof env.DB.prepare==="function";}
async function d1Run(env,sql,values=[]){return env.DB.prepare(sql).bind(...values).run();}
async function d1All(env,sql,values=[]){const result=await env.DB.prepare(sql).bind(...values).all();return Array.isArray(result?.results)?result.results:[];}
async function kvGet(env,key){if(!env.ADMINS?.get)return null;try{return await env.ADMINS.get(key,"json")}catch{return null}}
async function kvPut(env,key,value,ttl=15552000){if(!env.ADMINS?.put)return false;await env.ADMINS.put(key,JSON.stringify(value),{expirationTtl:ttl});return true}
async function kvList(env,prefix,limit=200){
  if(!env.ADMINS?.list)return [];
  const output=[];let cursor;
  for(let page=0;page<5&&output.length<limit;page++){
    const result=await env.ADMINS.list({prefix,limit:Math.min(1000,limit-output.length),...(cursor?{cursor}:{})});
    if(!Array.isArray(result?.keys))throw new Error("KV_LIST_RESPONSE_INVALID");
    const rows=await Promise.all(result.keys.map(item=>kvGet(env,item.name)));
    output.push(...rows.filter(Boolean));
    if(result.list_complete===true||!result.cursor)break;
    cursor=result.cursor;
  }
  return output.slice(0,limit);
}
const LEGACY_KV_LIST_CACHE=new WeakMap();
const LEGACY_KV_LIST_TTL=15*60*1000;
function legacyKvCacheFor(env){
  const namespace=env.ADMINS;
  if(!namespace||(typeof namespace!=="object"&&typeof namespace!=="function"))return new Map();
  let cache=LEGACY_KV_LIST_CACHE.get(namespace);
  if(!cache){cache=new Map();LEGACY_KV_LIST_CACHE.set(namespace,cache);}
  return cache;
}
async function cachedLegacyKvList(env,prefix,limit=200){
  const cache=legacyKvCacheFor(env),now=Date.now(),cached=cache.get(prefix);
  if(cached&&cached.expiresAt>now&&cached.limit>=limit)return {items:cached.items.slice(0,limit),degraded:cached.degraded===true,issue:cached.issue||null};
  try{
    const items=await kvList(env,prefix,Math.max(limit,cached?.limit||0));
    cache.set(prefix,{items,limit:Math.max(limit,cached?.limit||0),expiresAt:now+LEGACY_KV_LIST_TTL,degraded:false,issue:null});
    return {items:items.slice(0,limit),degraded:false,issue:null};
  }catch(error){
    console.error("smart systems legacy KV list failed",{code:"KV_LIST_FAILED",prefix:String(prefix).slice(0,48)});
    const items=cached?.items||[];
    cache.set(prefix,{items,limit:Math.max(limit,cached?.limit||0),expiresAt:now+LEGACY_KV_LIST_TTL,degraded:true,issue:"KV_LIST_FAILED"});
    return {items:items.slice(0,limit),degraded:true,issue:"KV_LIST_FAILED"};
  }
}
function attachListDiagnostics(items,degraded=false,issue=null){
  items.listDegraded=degraded===true;
  items.listIssue=issue||null;
  return items;
}
async function recordModerationAudit(env,event){
  try{
    if(!env.ADMINS?.get||!env.ADMINS?.put)return;
    const key="community:moderation-audit:v1",previous=await env.ADMINS.get(key,"json");
    const entries=Array.isArray(previous)?previous:[];
    entries.unshift({at:nowIso(),...event});
    await env.ADMINS.put(key,JSON.stringify(entries.slice(0,200)));
  }catch{}
}
function decodeData(row){if(!row)return null;try{return JSON.parse(row.data_json||"{}")}catch{return null}}
function validHttps(value){try{const url=new URL(String(value||""));return url.protocol==="https:"&&!url.username&&!url.password}catch{return false}}
function validPushEndpoint(value){
  if(!validHttps(value))return false;
  try{
    const url=new URL(value),host=url.hostname.toLowerCase();
    if(url.port&&url.port!=="443")return false;
    return host==="fcm.googleapis.com"||host==="updates.push.services.mozilla.com"||
      host.endsWith(".push.services.mozilla.com")||host==="web.push.apple.com"||
      host.endsWith(".notify.windows.com")||host.endsWith(".push.apple.com");
  }catch{return false}
}
function requestError(message,status=400){const error=new Error(message);error.status=status;return error;}
async function parseJson(request,maxBytes=16384){
  if(!(request.headers.get("Content-Type")||"").toLowerCase().startsWith("application/json"))throw requestError("Content-Type must be application/json.",415);
  const length=Number(request.headers.get("Content-Length")||0);
  if(length>maxBytes)throw requestError("Request body exceeds the allowed size.",413);
  if(!request.body)throw requestError("JSON request body is required.");
  const reader=request.body.getReader(),chunks=[];let size=0;
  try{
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel().catch(()=>{});throw requestError("Request body exceeds the allowed size.",413)}chunks.push(value)}
  }finally{try{reader.releaseLock()}catch{}}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
  try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes))}catch{throw requestError("Request body must contain valid UTF-8 JSON.")}
}
async function actorFor(resolveActor){try{return await resolveActor?.()||null}catch{return null}}
function requireAdmin(actor,superOnly=false){
  if(!actor)throw requestError("انتهت جلسة المشرف أو لم يتم تسجيل الدخول.",401);
  if(superOnly&&actor.role!=="super_admin")throw requestError("يتطلب هذا الإجراء صلاحية المشرف العام.",403);
  if(!superOnly&&!["super_admin","editor"].includes(actor.role))throw requestError("لا تملك صلاحية تنفيذ هذا الإجراء.",403);
}
async function ipHash(request){const ip=String(request.headers.get("CF-Connecting-IP")||"unknown").slice(0,80);return b64u(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(ip))))}
async function enforceSubmissionLimit(env,request,scopeName="contribution"){
  const key=await ipHash(request),scope=scopeName+":"+key,cooldownKey="cooldown:"+scope;
  if(hasD1(env)){
    try{
      const now=Date.now(),windowStart=now-86400000;
      await d1Run(env,"DELETE FROM submission_limits WHERE window_start < ?",[windowStart]);
      await d1Run(env,"DELETE FROM submission_cooldowns WHERE next_allowed_at < ?",[now-86400000]);
      const cooldown=await d1Run(env,"INSERT INTO submission_cooldowns(scope_key,next_allowed_at) VALUES(?,?) ON CONFLICT(scope_key) DO UPDATE SET next_allowed_at=excluded.next_allowed_at WHERE submission_cooldowns.next_allowed_at<=?",[cooldownKey,now+4000,now]);
      if(Number(cooldown?.meta?.changes||0)===0)throw requestError("انتظر بضع ثوانٍ قبل إرسال طلب آخر.",429);
      await d1Run(env,"INSERT INTO submission_limits(scope_key,window_start,hit_count) VALUES(?,?,1) ON CONFLICT(scope_key) DO UPDATE SET hit_count=CASE WHEN window_start<=? THEN 1 ELSE hit_count+1 END,window_start=CASE WHEN window_start<=? THEN ? ELSE window_start END",[scope,now,windowStart,windowStart,now]);
      const rows=await d1All(env,"SELECT hit_count FROM submission_limits WHERE scope_key=?",[scope]);
      if(Number(rows[0]?.hit_count||0)>6)throw requestError("وصلت إلى الحد اليومي للمساهمات. حاول غداً.",429);
      return;
    }catch(error){if(error?.status===429)throw error}
  }
  const previousCooldown=await kvGet(env,"smart-submit-cooldown:"+cooldownKey);
  if(previousCooldown)throw requestError("انتظر بضع ثوانٍ قبل إرسال طلب آخر.",429);
  await kvPut(env,"smart-submit-cooldown:"+cooldownKey,{at:Date.now()},8);
  const keyName="smart-submit-rate:"+scope,previous=await kvGet(env,keyName)||{count:0,startedAt:Date.now()};
  const startedAt=Number(previous.startedAt||0),count=Date.now()-startedAt>=86400000?0:Number(previous.count||0);
  if(count>=6)throw requestError("وصلت إلى الحد اليومي. حاول غداً.",429);
  await kvPut(env,keyName,{count:count+1,startedAt:count?startedAt:Date.now()},86400);
}
async function storeContribution(env,record){
  if(hasD1(env)){
    try{
      await d1Run(env,"INSERT INTO contributions(id,place_name,uzlah_name,contribution_type,title,body,source,submitter_name,status,is_verified,verified_type,verified_note,created_at,data_json) VALUES(?,?,?,?,?,?,?,?,'pending',0,'','',?,?) ON CONFLICT(id) DO NOTHING",
        [record.id,record.placeName,record.uzlahName,record.type,record.title,record.body,record.source,record.name,record.createdAt,JSON.stringify(record)]);
      try{await kvPut(env,KV_PREFIX.contribution+record.id,record)}catch{}
      return "d1";
    }catch{}
  }
  return await kvPut(env,KV_PREFIX.contribution+record.id,record)?"kv":null;
}
async function getContributions(env,status="pending"){
  const merged=new Map();let degraded=false,issue=null;
  const where=status==="all"?"status IN ('pending','approved','rejected')":status==="verified"?"status='approved' AND is_verified=1":"status=?";
  if(hasD1(env)){
    try{const rows=await d1All(env,"SELECT data_json FROM contributions WHERE "+where+" ORDER BY created_at DESC LIMIT 250",status==="all"||status==="verified"?[]:[status]);for(const item of rows.map(decodeData).filter(Boolean))merged.set(String(item.id),item)}
    catch(error){degraded=true;issue="D1_READ_FAILED";console.error("smart contributions D1 read failed",{code:issue});}
  }
  const legacy=await cachedLegacyKvList(env,KV_PREFIX.contribution,400);degraded=degraded||legacy.degraded;issue=issue||legacy.issue;
  for(const item of legacy.items){
    const match=status==="all"?["pending","approved","rejected"].includes(item.status):status==="verified"?item.status==="approved"&&(item.isVerified===true||item.is_verified===true):item.status===status;
    if(match&&item.id&&!merged.has(String(item.id)))merged.set(String(item.id),item);
  }
  return attachListDiagnostics([...merged.values()].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,250),degraded,issue);
}
async function updateContribution(env,id,status,actor,note,edit={}){
  const previousFromD1=async()=>{if(!hasD1(env))return null;try{const rows=await d1All(env,"SELECT data_json FROM contributions WHERE id=?",[id]);return decodeData(rows[0])}catch{return null}};
  const previous=await previousFromD1()||await kvGet(env,KV_PREFIX.contribution+id);if(!previous)return null;
  const title=edit&&typeof edit.title==="string"?sanitizeText(edit.title,180):String(previous.title||"");
  const body=edit&&typeof edit.body==="string"?sanitizeText(edit.body,5000):String(previous.body||"");
  if(!title||body.length<8)throw requestError("عنوان المساهمة ونصها مطلوبان بعد التعديل.");
  const updated={...previous,title,body,status,reviewNote:note,reviewedAt:nowIso(),reviewedBy:actor.username};
  if(hasD1(env)){
    try{await d1Run(env,"UPDATE contributions SET status=?,title=?,body=?,data_json=?,reviewed_at=? WHERE id=?",[status,title,body,JSON.stringify(updated),updated.reviewedAt,id]);}catch{return null}
  }
  if(!await kvPut(env,KV_PREFIX.contribution+id,updated)&&!hasD1(env))return null;
  return updated;
}
async function getAlerts(env){
  const merged=new Map(),now=Date.now();
  if(hasD1(env)){
    try{const rows=await d1All(env,"SELECT data_json FROM alerts WHERE status='published' AND (expires_at IS NULL OR expires_at>?) ORDER BY created_at DESC LIMIT 60",[nowIso()]);for(const item of rows.map(decodeData).filter(Boolean))merged.set(String(item.id),item)}catch{}
  }
  try{for(const item of await kvList(env,KV_PREFIX.alert,200))if(item.status==="published"&&(!item.expiresAt||Date.parse(item.expiresAt)>now)&&item.id&&!merged.has(String(item.id)))merged.set(String(item.id),item)}catch{}
  return [...merged.values()].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,60)
    .map(({createdBy,...item})=>item);
}
async function storeAlert(env,alert){
  if(hasD1(env)){
    try{
      await d1Run(env,"INSERT INTO alerts(id,category,title,body,target_id,status,expires_at,created_at,created_by,data_json) VALUES(?,?,?,?,?,'published',?,?,?,?) ON CONFLICT(id) DO NOTHING",
        [alert.id,alert.category,alert.title,alert.body,alert.targetId,alert.expiresAt,alert.createdAt,alert.createdBy,JSON.stringify(alert)]);
      try{await kvPut(env,KV_PREFIX.alert+alert.id,alert,7776000)}catch{}
      return "d1";
    }catch{}
  }
  return await kvPut(env,KV_PREFIX.alert+alert.id,alert,7776000)?"kv":null;
}
async function getVerified(env){
  const merged=new Map();
  if(hasD1(env)){
    try{const rows=await d1All(env,"SELECT data_json FROM verified_entities ORDER BY updated_at DESC LIMIT 1000");for(const item of rows.map(decodeData).filter(Boolean))merged.set(String(item.entityType)+":"+String(item.entityId),item)}catch{}
  }
  try{for(const item of await kvList(env,KV_PREFIX.verified,1000)){
    const key=String(item.entityType)+":"+String(item.entityId);
    if(item.entityId&&!merged.has(key))merged.set(key,item);
  }}catch{}
  return [...merged.values()].sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)))
    .map(({updatedBy,...item})=>item);
}
async function saveVerified(env,record,actor){
  if(hasD1(env)){
    try{
      await d1Run(env,"INSERT INTO verified_entities(entity_id,entity_type,name,uzlah_name,is_verified,verified_type,verified_note,updated_at,updated_by,data_json) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(entity_id,entity_type) DO UPDATE SET name=excluded.name,uzlah_name=excluded.uzlah_name,is_verified=excluded.is_verified,verified_type=excluded.verified_type,verified_note=excluded.verified_note,updated_at=excluded.updated_at,updated_by=excluded.updated_by,data_json=excluded.data_json",
        [record.entityId,record.entityType,record.name,record.uzlahName,record.isVerified?1:0,record.verifiedType,record.verifiedNote,record.updatedAt,actor.username,JSON.stringify(record)]);
      try{await kvPut(env,KV_PREFIX.verified+record.entityType+":"+record.entityId,record)}catch{}
      return "d1";
    }catch{}
  }
  return await kvPut(env,KV_PREFIX.verified+record.entityType+":"+record.entityId,record)?"kv":null;
}
async function getSmartListings(env,type,legacyLoader){
  let databaseReady=false,rows=[];
  if(hasD1(env)){
    try{
      rows=type==="job"
        ? await d1All(env,"SELECT data_json FROM jobs WHERE status='approved' ORDER BY created_at DESC LIMIT 250")
        : await d1All(env,"SELECT data_json FROM listings WHERE listing_type=? AND status='approved' ORDER BY created_at DESC LIMIT 250",[type]);
      databaseReady=true;
    }catch{ /* D1 is unavailable; use the shadow KV copy and legacy records. */ }
  }
  const merged=new Map();
  try{for(const item of await legacyLoader(type))if(item?.id)merged.set(String(item.id),item)}catch{}
  try{for(const item of await kvList(env,KV_PREFIX.listing+type+":",250)){
    if(item?.id&&item.status==="approved"&&!merged.has(String(item.id)))merged.set(String(item.id),item);
  }}catch{}
  for(const item of rows.map(decodeData).filter(Boolean))if(item?.id)merged.set(String(item.id),item);
  if(!databaseReady&&!merged.size)return null;
  return [...merged.values()].sort((a,b)=>String(b.createdAt||"").localeCompare(String(a.createdAt||""))).map(item=>{
    const copy={...item},publicContact=copy.contactPublic===true||copy.publicContact===true;
    const contact=String(copy.contactPublicValue||copy.contact||copy.whatsapp||"").trim();
    delete copy.contact;delete copy.whatsapp;delete copy.phone;delete copy.privateContact;
    copy.contactPublic=publicContact&&!!contact;copy.contactPublicValue=copy.contactPublic?contact:"";
    return copy;
  });
}
async function storeSmartListing(env,request,type,ownerId=""){
  if(!hasD1(env))return null;
  const body=await parseJson(request,480000),clean=(value,max)=>sanitizeText(value,max);
  if(clean(body.website,120))throw requestError("تعذر التحقق من الطلب.");
  const maskPII=value=>String(value||"")
    .replace(/((?:رقم\s*)?(?:البطاقة|الهوية|الجواز|الوثيقة|القيد|passport|identity\s*card|national\s*id)\s*(?:رقم|number|no)?\s*[:#-]?\s*)[\dA-Za-z-]{5,}/giu,"$1[مخفي]")
    .replace(/\b\d{10,14}\b/g,"[رقم وثيقة مخفي]");
  const suspiciousUrl=value=>{
    const urls=String(value||"").match(/(?:https?:\/\/|www\.)[^\s<>"']+/gi)||[];
    return urls.some(raw=>{
      try{
        const url=new URL(raw.startsWith("www.")?"https://"+raw:raw);
        return url.protocol!=="https:"||!!url.username||!!url.password||
          /(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|cutt\.ly|is\.gd|tiny\.cc|ow\.ly|shorturl\.at)$/i.test(url.hostname)||
          /^(?:localhost|127\.|10\.|192\.168\.|169\.254\.)/i.test(url.hostname);
      }catch{return true}
    });
  };
  const name=maskPII(clean(body.name,120)),title=maskPII(clean(body.title,180));
  const text=maskPII(clean(body.body,type==="job"?4000:3000));
  const location=maskPII(clean(body.location||body.district,120));
  const source=clean(body.source,1000),contact=clean(body.contact||body.whatsapp,160);
  const sourceUrl=clean(body.sourceUrl,1000);
  if(!name||!title||!text||!location||body.publishConsent!==true)throw requestError("أكمل الاسم والعنوان والتفاصيل والموقع والموافقة المطلوبة.");
  if(suspiciousUrl([name,title,text,location].join(" "))||suspiciousUrl(source)||/(?:javascript|vbscript|data|file)\s*:/i.test([name,title,text,location,source].join(" ")))throw requestError("احذف الروابط أو التعليمات غير الآمنة. استخدم رابط HTTPS موثوقاً في خانة المصدر فقط.");
  if(sourceUrl&&!validHttps(sourceUrl))throw requestError("يجب أن يستخدم رابط المصدر HTTPS ومن دون بيانات دخول.");
  if(contact&&contact.length>160)throw requestError("وسيلة التواصل أطول من الحد المسموح.");
  if(!contact&&type!=="service")throw requestError("أدخل وسيلة تواصل لصاحب الإعلان أو الوظيفة.");
  if(contact&&/(?:javascript|vbscript|data|file)\s*:/i.test(contact))throw requestError("وسيلة التواصل غير صالحة.");
  const publicContact=body.publicContact===true;
  if(publicContact&&!contact)throw requestError("لا يمكن نشر وسيلة تواصل فارغة.");
  if(type==="job"){
    const regions=new Set(["hubaish_ibb","sanaa_other","saudi","gulf","remote"]);
    const categories=new Set(["construction","hospitality","sales","transport","education_health","technology","trades"]);
    if(!regions.has(String(body.jobRegion||""))||!categories.has(String(body.jobCategory||"")))throw requestError("حدد منطقة العمل والمجال المهني من الخيارات المتاحة.");
  }
  if(type==="service"){
    const categories=new Set(["health","education","food","shopping","maintenance","transport","agriculture_water","finance","public_services"]);
    const tiers=new Set(["official_data","historical_ref","dated_project","public_map","unverified"]);
    if(!categories.has(String(body.serviceCategory||""))||!tiers.has(String(body.evidenceTier||"")))throw requestError("اختر تصنيف الخدمة ودرجة الدليل.");
    const serviceUrl=clean(body.serviceUrl,600);
    if(serviceUrl&&!validHttps(serviceUrl))throw requestError("يجب أن يستخدم رابط الخدمة HTTPS ومن دون بيانات دخول.");
    if(body.evidenceTier!=="unverified"&&!source&&!serviceUrl)throw requestError("أضف مرجعاً أو رابطاً موثقاً للخدمة.");
    body.serviceUrl=serviceUrl;
  }
  if(type==="marketplace"){
    const categories=new Set(["shop","artisan","family","driver","service","weekly_market","sale","wanted","book"]);
    if(!categories.has(String(body.marketCategory||"")))throw requestError("اختر تصنيفاً صالحاً للإعلان.");
    if(body.marketCategory==="book"){
      const bookMode=String(body.bookMode||"sale"),bookPrice=Number(body.bookPrice||0),bookCurrency=String(body.bookCurrency||"YER");
      if(!["sale","exchange"].includes(bookMode)||!Number.isFinite(bookPrice)||bookPrice<0||!["YER","SAR","USD"].includes(bookCurrency))throw requestError("بيانات عرض الكتاب أو السعر أو العملة غير صالحة.");
      body.bookMode=bookMode;body.bookPrice=bookPrice;body.bookCurrency=bookCurrency;
    }
  }
  await enforceSubmissionLimit(env,request,type);
  const createdAt=nowIso(),id=/^[0-9a-f-]{20,40}$/i.test(String(body.clientRequestId||""))?String(body.clientRequestId):uuid();
  const record={
    id,type,ownerId:String(ownerId||""),name,title,body:text,location,source,contact,contactPublic:publicContact,
    contactPublicValue:publicContact?contact:"",publicContact,publishConsent:true,
    serviceCategory:type==="service"?String(body.serviceCategory||""):"",
    evidenceTier:type==="service"?String(body.evidenceTier||""):"",
    serviceUrl:type==="service"?String(body.serviceUrl||""):"",
    marketCategory:type==="marketplace"?String(body.marketCategory||""):"",
    bookMode:type==="marketplace"&&body.marketCategory==="book"?String(body.bookMode||"sale"):"",
    bookPrice:type==="marketplace"&&body.marketCategory==="book"?Number(body.bookPrice||0):0,
    bookCurrency:type==="marketplace"&&body.marketCategory==="book"?String(body.bookCurrency||"YER"):"",
    jobRegion:type==="job"?String(body.jobRegion||""):"",
    jobCategory:type==="job"?String(body.jobCategory||""):"",
    createdAt,submittedAt:createdAt,
    status:"pending",autoPublished:false,
    verified:false,is_verified:false,verified_type:"",verified_note:""
  };
  const dataJson=JSON.stringify(record);
  try{
    if(type==="job"){
      await d1Run(env,"INSERT INTO jobs(id,title,body,category,region,location,status,is_verified,verified_type,verified_note,created_at,data_json) VALUES(?,?,?,?,?,?,?,0,'','',?,?) ON CONFLICT(id) DO NOTHING",
        [id,title,text,record.jobCategory||"",record.jobRegion||"",location,record.status,createdAt,dataJson]);
    }else{
      await d1Run(env,"INSERT INTO listings(id,listing_type,title,body,category,location,status,is_verified,verified_type,verified_note,created_at,data_json) VALUES(?,?,?,?,?,?,?,0,'','',?,?) ON CONFLICT(id) DO NOTHING",
        [id,type,title,text,type==="marketplace"?record.marketCategory:record.serviceCategory||"",location,record.status,createdAt,dataJson]);
    }
  }catch{return null}
  try{await kvPut(env,KV_PREFIX.listing+type+":"+id,record)}catch{}
  const status=record.status;
  return json({ok:true,duplicate:false,id,status,autoPublished:record.autoPublished,verified:false,
    message:status==="approved"?"تم استلام الإعلان بعد فحص الحماية.":"تم استلام المساهمة وهي بانتظار مراجعة المشرف."},201);
}
async function hkdfExtract(salt,input){
  const key=await crypto.subtle.importKey("raw",salt,{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC",key,input));
}
async function hkdfExpand(prk,info,length){
  const key=await crypto.subtle.importKey("raw",prk,{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const output=new Uint8Array(length);let previous=new Uint8Array(0),offset=0,counter=1;
  while(offset<length){const input=new Uint8Array(previous.length+info.length+1);input.set(previous);input.set(info,previous.length);input[input.length-1]=counter++;
    previous=new Uint8Array(await crypto.subtle.sign("HMAC",key,input));const take=Math.min(previous.length,length-offset);output.set(previous.subarray(0,take),offset);offset+=take}
  return output;
}
async function vapidAuthorization(endpoint,env){
  const publicKey=unb64u(env.VAPID_PUBLIC_KEY),privateKey=unb64u(env.VAPID_PRIVATE_KEY);
  if(publicKey.length!==65||publicKey[0]!==4||privateKey.length!==32||!env.VAPID_SUBJECT)throw new Error("VAPID keys and subject are not configured.");
  const url=new URL(endpoint),header=b64u(encoder.encode(JSON.stringify({typ:"JWT",alg:"ES256"})));
  const payload=b64u(encoder.encode(JSON.stringify({aud:url.origin,exp:Math.floor(Date.now()/1000)+43200,sub:String(env.VAPID_SUBJECT)})));
  const unsigned=header+"."+payload;
  const key=await crypto.subtle.importKey("jwk",{kty:"EC",crv:"P-256",x:b64u(publicKey.slice(1,33)),y:b64u(publicKey.slice(33,65)),d:b64u(privateKey),ext:true,key_ops:["sign"]},{name:"ECDSA",namedCurve:"P-256"},false,["sign"]);
  const signature=new Uint8Array(await crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},key,encoder.encode(unsigned)));
  return {token:unsigned+"."+b64u(signature),publicKey:b64u(publicKey)};
}
async function encryptPush(subscription,payload){
  const receiverPublic=unb64u(subscription.keys.p256dh),authSecret=unb64u(subscription.keys.auth);
  if(receiverPublic.length!==65||authSecret.length<16)throw new Error("Invalid subscription key material.");
  const receiver=await crypto.subtle.importKey("raw",receiverPublic,{name:"ECDH",namedCurve:"P-256"},false,[]);
  const sender=await crypto.subtle.generateKey({name:"ECDH",namedCurve:"P-256"},true,["deriveBits"]);
  const senderPublic=new Uint8Array(await crypto.subtle.exportKey("raw",sender.publicKey));
  const shared=new Uint8Array(await crypto.subtle.deriveBits({name:"ECDH",public:receiver},sender.privateKey,256));
  const authPrk=await hkdfExtract(authSecret,shared);
  const info=new Uint8Array(14+receiverPublic.length+senderPublic.length);info.set(encoder.encode("WebPush: info\0"),0);info.set(receiverPublic,14);info.set(senderPublic,14+receiverPublic.length);
  const inputKey=await hkdfExpand(authPrk,info,32),salt=crypto.getRandomValues(new Uint8Array(16));
  const contentPrk=await hkdfExtract(salt,inputKey),cek=await hkdfExpand(contentPrk,encoder.encode("Content-Encoding: aes128gcm\0"),16);
  const nonce=await hkdfExpand(contentPrk,encoder.encode("Content-Encoding: nonce\0"),12);
  const encoded=encoder.encode(JSON.stringify(payload)),plain=new Uint8Array(encoded.length+1);plain.set(encoded);plain[plain.length-1]=2;
  const aes=await crypto.subtle.importKey("raw",cek,"AES-GCM",false,["encrypt"]);
  const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv:nonce,tagLength:128},aes,plain));
  const header=new Uint8Array(21+senderPublic.length);header.set(salt,0);new DataView(header.buffer).setUint32(16,4096,false);header[20]=senderPublic.length;header.set(senderPublic,21);
  const result=new Uint8Array(header.length+encrypted.length);result.set(header);result.set(encrypted,header.length);return result;
}
async function pushSubscriptions(env){
  const merged=new Map();
  if(hasD1(env)){try{for(const item of (await d1All(env,"SELECT data_json FROM push_subscriptions ORDER BY updated_at DESC LIMIT 1000")).map(decodeData).filter(Boolean))merged.set(String(item.id),item)}catch{}}
  try{for(const item of await kvList(env,KV_PREFIX.push,1000))if(item.id&&!merged.has(String(item.id)))merged.set(String(item.id),item)}catch{}
  return [...merged.values()].slice(0,1000);
}
async function removePushSubscription(env,id){
  if(hasD1(env)){try{await d1Run(env,"DELETE FROM push_subscriptions WHERE id=?",[id])}catch{}}
  try{await env.ADMINS?.delete?.(KV_PREFIX.push+id)}catch{}
}
export async function deleteAccountPushSubscriptions(env,userId){
  const owner=String(userId||"");if(!owner)return 0;
  const ids=new Set();
  if(hasD1(env)){
    const rows=await d1All(env,"SELECT id FROM push_subscriptions WHERE user_id=?",[owner]);
    for(const row of rows)if(row?.id)ids.add(String(row.id));
  }
  const records=await kvList(env,KV_PREFIX.push,1000);
  for(const item of records){
    if(item?.userId===owner&&item.id)ids.add(String(item.id));
  }
  // Remove the KV mirrors first so a failed D1 delete cannot leave a public
  // notification record that may be restored by the compatibility reader.
  if(typeof env.ADMINS?.delete==="function"){
    for(const id of ids)await env.ADMINS.delete(KV_PREFIX.push+id);
  }
  if(hasD1(env)){
    await d1Run(env,"DELETE FROM push_subscriptions WHERE user_id=?",[owner]);
  }
  return ids.size;
}
export async function deleteAccountSmartJobs(env,userId){
  const owner=String(userId||"");if(!owner)return 0;
  const ids=new Set();
  const rows=hasD1(env)?await d1All(env,"SELECT id FROM jobs WHERE json_valid(data_json) AND json_extract(data_json,'$.ownerId')=?",[owner]):[];
  for(const row of rows)if(row?.id)ids.add(String(row.id));
  // Older job posts may exist only in the legacy KV mirror.
  for(const prefix of [KV_PREFIX.listing,"community-submission:","community-published:"]){
    for(const item of await kvList(env,prefix,1000)){
      if(item?.type==="job"&&String(item.ownerId||"")===owner&&item.id)ids.add(String(item.id));
    }
  }
  for(const id of ids){
    if(typeof env.ADMINS?.delete==="function"){
      await env.ADMINS.delete(KV_PREFIX.listing+"job:"+id);
      await env.ADMINS.delete("community-submission:"+id);
      await env.ADMINS.delete("community-published:"+id);
    }
  }
  if(hasD1(env)){
    for(const row of rows){
      const id=String(row?.id||"");if(id)await d1Run(env,"DELETE FROM jobs WHERE id=?",[id]);
    }
  }
  return ids.size;
}
async function sendPush(subscription,payload,env){
  const auth=await vapidAuthorization(subscription.endpoint,env),body=await encryptPush(subscription,payload);
  return fetch(subscription.endpoint,{method:"POST",headers:{Authorization:"vapid t="+auth.token+", k="+auth.publicKey,"Crypto-Key":"p256ecdsa="+auth.publicKey,"Content-Type":"application/octet-stream","Content-Encoding":"aes128gcm",TTL:"120",Urgency:"normal"},body});
}
async function publishAlertPush(env,alert){
  if(!env.VAPID_PUBLIC_KEY||!env.VAPID_PRIVATE_KEY||!env.VAPID_SUBJECT)return {configured:false,delivered:0,failed:0};
  const subs=await pushSubscriptions(env);
  const results=[];
  for(let offset=0;offset<subs.length;offset+=25){
    const batch=await Promise.allSettled(subs.slice(offset,offset+25).map(async subscription=>{
      const response=await sendPush(subscription,{title:alert.title,body:alert.body,category:alert.category,targetId:alert.targetId||alert.id,alertId:alert.id},env);
      if(response.status===404||response.status===410){await removePushSubscription(env,subscription.id);return false}
      if(!response.ok)throw new Error("Push endpoint status "+response.status);
      return true;
    }));
    results.push(...batch);
  }
  return {configured:true,delivered:results.filter(item=>item.status==="fulfilled"&&item.value===true).length,failed:results.filter(item=>item.status==="rejected").length};
}
export async function publishModerationPush(env,record){
  const title=sanitizeText(record?.title||record?.placeName||record?.name||"تحديث جديد في حبيش",160);
  const body=sanitizeText(record?.body||record?.description||"تم اعتماد محتوى جديد في دليل حبيش.",700);
  return publishAlertPush(env,{id:String(record?.id||uuid()),title,body,category:"community",targetId:String(record?.id||"")});
}

export async function handleSmartSystemsRoute(request,env,url,resolveActor=async()=>null,legacyLoader=async()=>[]){
  const path=url.pathname;
  if(request.method==="GET"&&["/api/marketplace","/api/listings","/api/services","/api/jobs"].includes(path)){
    const type=path==="/api/marketplace"||path==="/api/listings"?"marketplace":path==="/api/services"?"service":"job";
    const submissions=await getSmartListings(env,type,legacyLoader);if(submissions===null)return null;
    const viewer=await actorFor(resolveActor);
    let blockedOwners=new Set();
    if(viewer&&hasD1(env)){
      try{blockedOwners=new Set((await d1All(env,"SELECT blocked_user_id FROM account_user_blocks WHERE blocker_user_id=?",[viewer.id])).map(row=>String(row.blocked_user_id||"")))}catch{}
    }
    const visible=blockedOwners.size?submissions.filter(item=>!blockedOwners.has(String(item.ownerId||""))):submissions;
    return json({schemaVersion:1,submissions:visible,source:"d1-kv-compat"},200,{"Cache-Control":"private, no-store"});
  }
  if(request.method==="POST"&&path==="/public/community-submissions"&&hasD1(env)){
    const preview=await parseJson(request.clone(),480000);
    const type=String(preview.type||"");
    const legacyTypes=new Set(["marketplace","service","job"]);
    if(legacyTypes.has(type)){
      let ownerId="";
      const actor=await actorFor(resolveActor);
      if(type==="marketplace"){
        if(!actor)return json({error:"سجّل الدخول بحساب بائع قبل إرسال إعلان السوق."},401);
        if(actor.role!=="seller")return json({error:"إعلانات السوق مخصصة لحسابات البائعين."},403);
      }
      ownerId=String(actor?.id||"");
      const response=await storeSmartListing(env,request.clone(),type,ownerId);
      if(response)return response;
    }
  }
  if(request.method==="POST"&&["/api/marketplace","/api/listings","/api/services","/api/jobs"].includes(path)){
    const type=path==="/api/marketplace"||path==="/api/listings"?"marketplace":path==="/api/services"?"service":"job";
    if(!hasD1(env))return null;
    let ownerId="";
    const actor=await actorFor(resolveActor);
    if(type==="marketplace"){
      if(!actor)return json({error:"سجّل الدخول بحساب بائع قبل إرسال إعلان السوق."},401);
      if(actor.role!=="seller")return json({error:"إعلانات السوق مخصصة لحسابات البائعين."},403);
    }
    ownerId=String(actor?.id||"");
    const response=await storeSmartListing(env,request.clone(),type,ownerId);return response||null;
  }
  if(request.method==="GET"&&path==="/api/alerts"){
    let source="kv";
    if(hasD1(env)){
      try{await d1All(env,"SELECT id FROM alerts LIMIT 1");source="d1-kv"}catch{}
    }
    return json({items:await getAlerts(env),updatedAt:nowIso(),source},200,{"Cache-Control":"public, max-age=0, s-maxage=20, stale-while-revalidate=40"});
  }
  if(request.method==="GET"&&path==="/api/verified"){
    return json({entities:await getVerified(env),updatedAt:nowIso()},200,{"Cache-Control":"public, max-age=0, s-maxage=30, stale-while-revalidate=60"});
  }
  if(request.method==="GET"&&path==="/api/push/public-key"){
    return json({configured:!!(env.VAPID_PUBLIC_KEY&&env.VAPID_PRIVATE_KEY&&env.VAPID_SUBJECT),publicKey:String(env.VAPID_PUBLIC_KEY||"")});
  }
  if(request.method==="POST"&&path==="/api/push/subscribe"){
    const body=await parseJson(request,8192),endpoint=String(body.endpoint||"");
    if(!validPushEndpoint(endpoint))throw requestError("نقطة اشتراك الإشعارات غير مدعومة أو غير آمنة.");
    const p256dh=String(body.keys?.p256dh||""),auth=String(body.keys?.auth||"");
    if(!/^[A-Za-z0-9_-]{80,120}$/.test(p256dh)||!/^[A-Za-z0-9_-]{16,64}$/.test(auth))throw requestError("مفاتيح اشتراك الإشعارات غير صالحة.");
    const id=b64u(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(endpoint))));
    const actor=await actorFor(resolveActor),userId=String(actor?.id||"");
    const record={id,userId,endpoint,keys:{p256dh,auth},createdAt:nowIso(),updatedAt:nowIso()};
    if(hasD1(env)){
      try{
        await d1Run(env,"INSERT INTO push_subscriptions(id,user_id,endpoint,p256dh,auth_secret,created_at,updated_at,data_json) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET user_id=excluded.user_id,endpoint=excluded.endpoint,p256dh=excluded.p256dh,auth_secret=excluded.auth_secret,updated_at=excluded.updated_at,data_json=excluded.data_json",
          [id,userId||null,endpoint,p256dh,auth,record.createdAt,record.updatedAt,JSON.stringify(record)]);
        try{await kvPut(env,KV_PREFIX.push+id,record,15552000)}catch{}
        return json({ok:true,storage:"d1"},201);
      }catch{}
    }
    if(!await kvPut(env,KV_PREFIX.push+id,record,15552000))return json({error:"خدمة الإشعارات غير متاحة حالياً."},503);
    return json({ok:true,storage:"kv"},201);
  }
  if(request.method==="POST"&&path==="/api/push/unsubscribe"){
    const body=await parseJson(request,4096),endpoint=String(body.endpoint||"");
    if(!validPushEndpoint(endpoint))throw requestError("نقطة اشتراك الإشعارات غير مدعومة أو غير آمنة.");
    const id=b64u(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(endpoint))));
    await removePushSubscription(env,id);return json({ok:true});
  }
  if(request.method==="POST"&&path==="/admin/push/test"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    const body=await parseJson(request,4096),endpoint=String(body.endpoint||"");
    if(!validPushEndpoint(endpoint))throw requestError("اشتراك هذا الجهاز غير صالح.");
    const subscriptions=await pushSubscriptions(env),subscription=subscriptions.find(item=>item.endpoint===endpoint);
    if(!subscription)return json({error:"لم نعثر على اشتراك هذا الجهاز. فعّل الإشعارات ثم أعد المحاولة."},404);
    const response=await sendPush(subscription,{title:"اختبار دليل حبيش",body:"تعمل إشعارات دليل حبيش على هذا الجهاز.",category:"system",targetId:"",alertId:uuid()},env);
    if(response.status===404||response.status===410){await removePushSubscription(env,subscription.id);return json({error:"انتهى اشتراك الإشعارات. أعد تفعيله من الجهاز."},410)}
    if(!response.ok)return json({error:"رفض مزود الإشعارات الرسالة التجريبية."},502);
    return json({ok:true,delivered:1});
  }
  if(request.method==="POST"&&path==="/api/contributions"){
    const body=await parseJson(request,16384);
    if(sanitizeText(body.website,200))throw requestError("تعذر التحقق من الطلب.");
    const type=String(body.type||""),placeName=sanitizeText(body.placeName,180),uzlahName=sanitizeText(body.uzlahName,120);
    const title=sanitizeText(body.title||placeName||"مساهمة تراثية",180),text=sanitizeText(body.body,5000);
    const source=sanitizeText(body.source,1000),name=sanitizeText(body.name,120);
    if(!TYPES.has(type)||!placeName||!uzlahName||text.length<12)throw requestError("حدد نوع المساهمة والمعلم والعزلة واكتب تفاصيل لا تقل عن 12 حرفاً.");
    if(source&&/(?:javascript|vbscript|data|file)\s*:/i.test(source))throw requestError("المصدر يحتوي على رابط غير آمن.");
    if(/(?:https?:\/\/|www\.)/i.test(source)&&!validHttps(source.replace(/^www\./i,"https://www.")))throw requestError("استخدم رابط HTTPS موثوقاً للمصدر.");
    await enforceSubmissionLimit(env,request);
    const id=/^[0-9a-f-]{20,40}$/i.test(String(body.id||""))?String(body.id):uuid();
    const record={id,type,placeName,uzlahName,title,body:text,source,name,status:"pending",createdAt:nowIso()};
    const storage=await storeContribution(env,record);
    if(!storage)return json({error:"خدمة المساهمات غير متاحة حالياً."},503);
    return json({ok:true,id:record.id,status:"pending",storage,message:"تم استلام المساهمة وهي بانتظار المراجعة."},201);
  }
async function getSmartSubmissions(env,status="pending"){
  const merged=new Map();let degraded=false,issue=null;
  const sqlFilter=status==="all"?"status IN ('pending','approved','rejected')":status==="verified"?"status='approved' AND is_verified=1":"status=?";
  const values=status==="all"||status==="verified"?[]:[status];
  if(hasD1(env)){
    try{
      const [listingRows,jobRows]=await Promise.all([
        d1All(env,"SELECT data_json FROM listings WHERE "+sqlFilter+" ORDER BY created_at DESC LIMIT 250",values),
        d1All(env,"SELECT data_json FROM jobs WHERE "+sqlFilter+" ORDER BY created_at DESC LIMIT 250",values)
      ]);
      for(const item of [...listingRows,...jobRows].map(decodeData).filter(Boolean))if(item.id)merged.set(String(item.id),item);
    }catch(error){degraded=true;issue="D1_READ_FAILED";console.error("smart listings D1 read failed",{code:issue});}
  }
  const matches=item=>status==="all"?["pending","approved","rejected"].includes(item.status):status==="verified"?item.status==="approved"&&(item.isVerified===true||item.is_verified===true):item.status===status;
  for(const prefix of ["community-submission:",KV_PREFIX.listing]){
    const legacy=await cachedLegacyKvList(env,prefix,prefix==="community-submission:"?500:700);
    degraded=degraded||legacy.degraded;issue=issue||legacy.issue;
    for(const item of legacy.items)if(item?.id&&["marketplace","service","job"].includes(item.type)&&matches(item)&&!merged.has(String(item.id)))merged.set(String(item.id),item);
  }
  return attachListDiagnostics([...merged.values()].sort((a,b)=>String(b.createdAt||b.submittedAt||"").localeCompare(String(a.createdAt||a.submittedAt||""))),degraded,issue);
}
async function getUnifiedModerationRecords(env,status="pending"){
  const [contributions,listings]=await Promise.all([getContributions(env,status),getSmartSubmissions(env,status)]);
  let listDegraded=contributions.listDegraded===true||listings.listDegraded===true;
  let listIssue=contributions.listIssue||listings.listIssue||null;
  const rows=[];
  for(const item of contributions)rows.push({...item,section:"contributions",entityType:"heritage",recordKind:"contribution"});
  for(const item of listings)rows.push({...item,section:"listings",entityType:item.type==="job"?"job":item.type,recordKind:"listing"});
  const gulfRecords=new Map();
  const matches=item=>status==="all"?["pending","approved","rejected"].includes(item.status):status==="verified"?item.status==="approved"&&(item.isVerified===true||item.is_verified===true):item.status===status;
  if(hasD1(env)){
    try{
      const where=status==="all"?"status IN ('pending','approved','rejected')":status==="verified"?"status='approved' AND is_verified=1":"status=?";
      const values=status==="all"||status==="verified"?[]:[status];
      const records=await d1All(env,"SELECT data_json FROM gulf_records WHERE "+where+" ORDER BY created_at DESC LIMIT 400",values);
      for(const item of records.map(decodeData).filter(Boolean))if(item.id)gulfRecords.set(String(item.id),item);
    }catch(error){listDegraded=true;listIssue=listIssue||"D1_READ_FAILED";console.error("smart Gulf D1 read failed",{code:"D1_READ_FAILED"});}
  }
  const gulfLegacy=await cachedLegacyKvList(env,"gulf-record:",700);listDegraded=listDegraded||gulfLegacy.degraded;listIssue=listIssue||gulfLegacy.issue;
  for(const item of gulfLegacy.items)if(item?.id&&matches(item)&&!gulfRecords.has(String(item.id)))gulfRecords.set(String(item.id),item);
  for(const item of gulfRecords.values())rows.push({...item,section:"gulf",entityType:"gulf_"+String(item.type||"fazaa"),recordKind:"gulf"});
  const itemStatus=status==="verified"?"approved":status;
  const matchesMedia=item=>status==="all"?["pending","approved","rejected"].includes(item.status):status==="verified"?item.status==="approved"&&(item.isVerified===true||item.is_verified===true):item.status===itemStatus;
  if(hasD1(env)){
    try{
      const where=status==="all"?"status IN ('pending','approved','rejected')":status==="verified"?"status='approved'":"status=?";
      const values=status==="all"||status==="verified"?[]:[status];
      const mediaRows=await d1All(env,"SELECT id,media_type AS type,mime_type,byte_size,status,kv_key,metadata_json,created_at FROM account_media WHERE "+where+" ORDER BY created_at DESC LIMIT 180",values);
      for(const row of mediaRows){
        const metadata=(()=>{try{return JSON.parse(row.metadata_json||"{}")}catch{return {}}})();
        rows.push({
          id:row.id,section:"media",entityType:row.type==="tourism"?"media_tourism":"media_account",
          recordKind:"account_media",type:"media",status:row.status,
          title:metadata.title||"صورة لمعلم سياحي",placeName:metadata.title||"",
          uzlahName:metadata.uzlahName||"",location:metadata.uzlahName||"",
          source:metadata.sourceUrl||metadata.attribution||"",
          mediaType:row.type||"contribution",mimeType:row.mime_type,byteSize:Number(row.byte_size||0),
          createdAt:row.created_at,metadata
        });
      }
    }catch(error){listDegraded=true;listIssue=listIssue||"D1_READ_FAILED";console.error("smart account media D1 read failed",{code:"D1_READ_FAILED"});}
  }
  const visitorMedia=new Map(),visitorPrefixes=status==="pending"?["photo-submission:"]:status==="approved"?["photo-published:"]:status==="all"?["photo-submission:","photo-published:"]:[];
  if(hasD1(env)&&status!=="verified"){
    try{
      const where=status==="all"?"status IN ('pending','approved')":"status=?";
      const values=status==="all"?[]:[status];
      const mediaRows=await d1All(env,"SELECT id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at,reviewed_at,reviewed_by FROM visitor_media_submissions WHERE "+where+" ORDER BY submitted_at DESC LIMIT 500",values);
      for(const row of mediaRows){
        let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
        const attachment=row.storage_provider==="link"?null:{storage:row.storage_provider,fileId:row.storage_file_id||"",filePath:row.storage_path||"",name:metadata.name||"",mimeType:row.mime_type||"",size:Number(row.byte_size||0)};
        visitorMedia.set(String(row.id),{
          ...metadata,id:String(row.id),mediaType:row.media_type,status:row.status,
          submittedAt:row.submitted_at||"",reviewedAt:row.reviewed_at||"",reviewedBy:row.reviewed_by||"",
          mediaUrl:metadata.mediaUrl||"",attachment
        });
      }
    }catch(error){listDegraded=true;listIssue=listIssue||"D1_READ_FAILED";console.error("smart visitor media D1 read failed",{code:"D1_READ_FAILED"});}
  }
  for(const prefix of visitorPrefixes){
    const legacy=await cachedLegacyKvList(env,prefix,500);listDegraded=listDegraded||legacy.degraded;listIssue=listIssue||legacy.issue;
    for(const item of legacy.items){
      if(!item?.id)continue;
      const itemStatus=item.status==="approved"?"approved":"pending";
      if(status!=="all"&&itemStatus!==status)continue;
      const previous=visitorMedia.get(String(item.id));
      if(!previous||itemStatus==="approved")visitorMedia.set(String(item.id),item);
    }
  }
  for(const item of visitorMedia.values()){
    const attachment=item.attachment&&typeof item.attachment==="object"?{
      name:String(item.attachment.name||"").slice(0,120),
      mimeType:String(item.attachment.mimeType||"").slice(0,80)
    }:null;
    rows.push({
      id:String(item.id),section:"media",entityType:item.mediaType==="video"?"media_video":"media_photo",
      recordKind:"visitor_media",type:"media",status:item.status==="approved"?"approved":"pending",
      title:String(item.title||item.landmarkName||"مساهمة وسائط").slice(0,180),
      placeName:String(item.landmarkName||"").slice(0,160),
      uzlahName:String(item.location||"").slice(0,120),location:String(item.location||"").slice(0,120),
      body:String(item.body||"").slice(0,3000),source:String(item.source||"").slice(0,1000),
      photographer:String(item.photographer||item.name||"").slice(0,120),license:String(item.license||"CC BY 4.0").slice(0,40),
      mediaType:item.mediaType==="video"?"video":"photo",
      mimeType:attachment?.mimeType||"",byteSize:Number(item.attachment?.size||item.attachment?.byteSize||0),
      attachment,previewPath:attachment?"/review/photo-submissions/media?id="+encodeURIComponent(item.id):"",
      mediaUrl:typeof item.mediaUrl==="string"?item.mediaUrl:"",createdAt:item.submittedAt||item.reviewedAt||""
    });
  }
  return attachListDiagnostics(rows.sort((a,b)=>String(b.createdAt||b.submittedAt||"").localeCompare(String(a.createdAt||a.submittedAt||""))).slice(0,900),listDegraded,listIssue);
}
async function deleteSmartSubmission(env,id,type){
  const table=type==="job"?"jobs":"listings";
  let found=null;
  if(hasD1(env)){
    try{
      const rows=await d1All(env,"SELECT data_json FROM "+table+" WHERE id=?",[id]);
      found=decodeData(rows[0]);
    }catch{
      throw requestError("تعذر التحقق من السجل في قاعدة البيانات.",503);
    }
    if(found){
      try{await d1Run(env,"DELETE FROM "+table+" WHERE id=?",[id])}
      catch{throw requestError("تعذر حذف السجل من قاعدة البيانات.",503)}
      for(const key of ["community-submission:"+id,"community-published:"+id,KV_PREFIX.listing+type+":"+id]){
        try{await env.ADMINS?.delete?.(key)}catch{}
      }
      return {id,storage:"d1"};
    }
  }
  const pendingKey="community-submission:"+id,listingKey=KV_PREFIX.listing+type+":"+id;
  const pending=await kvGet(env,pendingKey),listing=await kvGet(env,listingKey),published=await kvGet(env,"community-published:"+id);
  found=[pending,listing,published].find(item=>item&&item.type===type)||null;
  if(!found)return null;
  for(const key of [pendingKey,listingKey,"community-published:"+id]){
    try{await env.ADMINS?.delete?.(key)}catch{}
  }
  return {id,storage:"kv"};
}
async function reviewSmartSubmission(env,id,type,status,actor,edit={}){
  if(hasD1(env)){
    try{
      const table=type==="job"?"jobs":"listings";
      const rows=await d1All(env,"SELECT data_json FROM "+table+" WHERE id=?",[id]);
      const previous=decodeData(rows[0]);
      if(previous){
        const title=edit&&typeof edit.title==="string"?sanitizeText(edit.title,180):String(previous.title||"");
        const body=edit&&typeof edit.body==="string"?sanitizeText(edit.body,type==="job"?4000:3000):String(previous.body||"");
        if(!title||body.length<8)throw requestError("عنوان السجل ونصه مطلوبان بعد التعديل.");
        const updated={...previous,title,body,status,reviewedAt:nowIso(),reviewedBy:actor.username,autoPublished:false};
        await d1Run(env,"UPDATE "+table+" SET title=?,body=?,status=?,updated_at=?,data_json=? WHERE id=?",[title,body,status,updated.reviewedAt,JSON.stringify(updated),id]);
        try{await kvPut(env,KV_PREFIX.listing+type+":"+id,updated)}catch{}
        return updated;
      }
    }catch{ /* If D1 is not ready, use the legacy pending KV record below. */ }
  }
  const pendingKey="community-submission:"+id,listingKey=KV_PREFIX.listing+type+":"+id;
  const fromLegacy=await kvGet(env,pendingKey);
  const previous=fromLegacy||await kvGet(env,listingKey);
  if(!previous||previous.type!==type||previous.status!=="pending")return null;
  const title=edit&&typeof edit.title==="string"?sanitizeText(edit.title,180):String(previous.title||"");
  const body=edit&&typeof edit.body==="string"?sanitizeText(edit.body,previous.type==="job"?4000:3000):String(previous.body||"");
  if(!title||body.length<8)throw requestError("عنوان السجل ونصه مطلوبان بعد التعديل.");
  const updated={...previous,title,body,status,reviewedAt:nowIso(),reviewedBy:actor.username,autoPublished:false};
  if(fromLegacy&&status==="approved")try{await kvPut(env,"community-published:"+id,updated)}catch{}
  try{await kvPut(env,listingKey,updated)}catch{}
  if(fromLegacy)try{await env.ADMINS?.delete?.(pendingKey)}catch{}
  return updated;
}

  if(request.method==="GET"&&path==="/admin/moderation"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    const status=String(url.searchParams.get("status")||"pending");
    if(!["pending","approved","rejected","verified","all"].includes(status))throw requestError("حالة قائمة المراجعة غير صالحة.");
    const items=await getUnifiedModerationRecords(env,status);
    return json({items,status,updatedAt:nowIso(),source:hasD1(env)?"d1-kv":"kv",listDegraded:items.listDegraded===true,listIssue:items.listIssue||null});
  }
  if(request.method==="GET"&&path==="/admin/queue-summary"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    const pending=await getUnifiedModerationRecords(env,"pending");
    const count=predicate=>pending.reduce((total,item)=>total+(predicate(item)?1:0),0);
    const counts={
      contributions:count(item=>item.section==="contributions"),
      fazaa:count(item=>item.section==="gulf"&&item.entityType==="gulf_fazaa"),
      harvest:count(item=>item.section==="gulf"&&item.entityType==="gulf_harvest"),
      trader:count(item=>item.section==="gulf"&&item.entityType==="gulf_trader"),
      creator:count(item=>item.section==="gulf"&&item.entityType==="gulf_creator"),
      listingsAndJobs:count(item=>item.section==="listings"),
      schoolsAndServices:count(item=>["school","service","facility"].includes(String(item.type||item.entityType||"").toLowerCase())),
      photosAndVideos:count(item=>item.section==="media")
    };
    return json({counts,total:pending.length,updatedAt:nowIso(),source:"unified-kv-d1",listDegraded:pending.listDegraded===true,listIssue:pending.listIssue||null});
  }
  if(request.method==="GET"&&path==="/admin/market-rates/status"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    return json(await getOfficialRateDiagnostics(env));
  }
  if(request.method==="POST"&&path==="/admin/market-rates/refresh"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    const snapshot=await refreshOfficialDailyRates(env),status=officialRateSnapshotStatus(snapshot);
    await recordModerationAudit(env,{actor:actor.username,action:"refresh_official_daily_rates",status,source:snapshot.sourceName});
    return json({ok:status==="fresh",marketRates:{status,sourceName:snapshot.sourceName,sourceUrl:snapshot.sourceUrl,sourceDate:snapshot.sourceDate,fetchedAt:snapshot.fetchedAt,storage:snapshot.storage}},status==="fresh"?200:503);
  }
  if(request.method==="GET"&&path==="/admin/smart-listings"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    return json({submissions:await getSmartSubmissions(env),updatedAt:nowIso()});
  }
  if(request.method==="DELETE"&&path==="/admin/smart-listings"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    const body=await parseJson(request,2048),id=String(body.id||""),type=String(body.type||"");
    if(!/^[0-9a-f-]{20,40}$/i.test(id)||!["marketplace","service","job"].includes(type))throw requestError("حدد سجلاً صالحاً للحذف.");
    const deleted=await deleteSmartSubmission(env,id,type);
    if(!deleted)return json({error:"السجل غير موجود."},404);
    await recordModerationAudit(env,{actor:actor.username,action:"delete_smart_submission",target:id,type});
    return json({ok:true,deleted:true,...deleted});
  }
  if(request.method==="PATCH"&&path==="/admin/smart-listings"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    const body=await parseJson(request,4096),id=String(body.id||""),type=String(body.type||""),status=String(body.status||"");
    if(!/^[0-9a-f-]{20,40}$/i.test(id)||!["marketplace","service","job"].includes(type)||!["approved","rejected"].includes(status))throw requestError("حدد سجلاً وحالة مراجعة صالحة.");
    const updated=await reviewSmartSubmission(env,id,type,status,actor,body.edit||{});
    if(!updated)return json({error:"السجل غير موجود في قائمة المراجعة."},404);
    const push=status==="approved"&&body.sendPush===true?await publishModerationPush(env,updated).catch(()=>({configured:false,delivered:0,failed:1})):null;
    return json({ok:true,id,type,status,updatedAt:updated.reviewedAt,push});
  }
  if(request.method==="GET"&&path==="/admin/contributions"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    return json({contributions:await getContributions(env),updatedAt:nowIso()});
  }
  if(request.method==="PATCH"&&path==="/admin/contributions"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    const body=await parseJson(request,4096),id=String(body.id||""),status=String(body.status||"");
    if(!/^[0-9a-f-]{20,40}$/i.test(id)||!["approved","rejected"].includes(status))throw requestError("حدد مساهمة وحالة مراجعة صحيحة.");
    const updated=await updateContribution(env,id,status,actor,sanitizeText(body.note,500),body.edit||{});
    if(!updated)return json({error:"المساهمة غير موجودة."},404);
    const push=status==="approved"&&body.sendPush===true?await publishModerationPush(env,updated).catch(()=>({configured:false,delivered:0,failed:1})):null;
    return json({ok:true,id,status,updatedAt:updated.reviewedAt,push});
  }
  if(request.method==="DELETE"&&path==="/admin/contributions"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    const body=await parseJson(request,2048),id=String(body.id||"");
    if(!/^[0-9a-f-]{20,40}$/i.test(id))throw requestError("حدد مساهمة صالحة للحذف.");
    let found=null;
    if(hasD1(env)){
      try{const rows=await d1All(env,"SELECT data_json FROM contributions WHERE id=?",[id]);found=decodeData(rows[0])}
      catch{throw requestError("تعذر التحقق من المساهمة في قاعدة البيانات.",503)}
      if(found){
        try{await d1Run(env,"DELETE FROM contributions WHERE id=?",[id])}
        catch{throw requestError("تعذر حذف المساهمة من قاعدة البيانات.",503)}
        try{await env.ADMINS?.delete?.(KV_PREFIX.contribution+id)}catch{}
        await recordModerationAudit(env,{actor:actor.username,action:"delete_contribution",target:id});
        return json({ok:true,id,deleted:true,storage:"d1"});
      }
    }
    found=found||await kvGet(env,KV_PREFIX.contribution+id);
    if(!found)return json({error:"المساهمة غير موجودة."},404);
    try{await env.ADMINS?.delete?.(KV_PREFIX.contribution+id)}catch{return json({error:"تعذر حذف نسخة المساهمة الاحتياطية."},503)}
    await recordModerationAudit(env,{actor:actor.username,action:"delete_contribution",target:id});
    return json({ok:true,id,deleted:true,storage:"kv"});
  }
  if(request.method==="POST"&&path==="/admin/verified"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    const body=await parseJson(request,8192),entityId=sanitizeText(body.entityId,100),entityType=String(body.entityType||"");
    const name=sanitizeText(body.name,180),uzlahName=sanitizeText(body.uzlahName,120),verifiedType=String(body.verifiedType||"");
    const verifiedNote=sanitizeText(body.verifiedNote,300);
    if(!entityId||!/^[A-Za-z0-9._:-]{1,100}$/.test(entityId)||!name||
      !["marketplace","service","job","school","health_center","transport","heritage","gulf_fazaa","gulf_harvest","gulf_trader","gulf_creator"].includes(entityType)||
      !VERIFIED_TYPES.has(verifiedType)||typeof body.isVerified!=="boolean")throw requestError("أكمل معرّف الجهة واسمها وفئتها وحالة التوثيق.");
    const record={entityId,entityType,name,uzlahName,isVerified:body.isVerified,is_verified:body.isVerified,
      verifiedType,verified_type:verifiedType,verifiedNote,verified_note:verifiedNote,updatedAt:nowIso()};
    const storage=await saveVerified(env,record,actor);
    if(!storage)return json({error:"تعذر حفظ حالة التوثيق."},503);
    return json({ok:true,storage,entity:record});
  }
  if(request.method==="POST"&&path==="/admin/alerts"){
    const actor=await actorFor(resolveActor);requireAdmin(actor,true);
    const body=await parseJson(request,8192),category=String(body.category||""),title=sanitizeText(body.title,160);
    const text=sanitizeText(body.body,1800),location=sanitizeText(body.location,120),source=sanitizeText(body.source,300);
    const targetId=sanitizeText(body.targetId,120),expiresRaw=String(body.expiresAt||"");
    const expiresAt=expiresRaw&&Number.isFinite(Date.parse(expiresRaw))?new Date(expiresRaw).toISOString():null;
    if(!ALERT_CATEGORIES.has(category)||!title||!text)throw requestError("أكمل عنوان التنبيه ونصه وتصنيفه.");
    if(expiresRaw&&(!expiresAt||Date.parse(expiresAt)<=Date.now()))throw requestError("تاريخ انتهاء التنبيه يجب أن يكون مستقبلياً.");
    const alert={id:uuid(),category,title,body:text,location,source,targetId,createdAt:nowIso(),createdBy:actor.username,expiresAt,status:"published"};
    const storage=await storeAlert(env,alert);
    if(!storage)return json({error:"تعذر حفظ التنبيه."},503);
    const push=await publishAlertPush(env,alert).catch(()=>({configured:false,delivered:0,failed:1}));
    return json({ok:true,alert,storage,push},201);
  }
  return null;
}
export { vapidAuthorization, encryptPush, getAlerts, getVerified, getContributions, getSmartListings, pushSubscriptions };