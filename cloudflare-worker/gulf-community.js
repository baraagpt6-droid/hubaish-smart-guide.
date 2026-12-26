import { sanitizeText, publishModerationPush } from "./smart-systems.js";

const PREFIX = "gulf-record:";
const CERT_PREFIX = "gulf-certificate:";
const RECORD_TYPES = new Set(["fazaa", "harvest", "trader", "creator"]);
const COUNTRIES = new Set(["SA", "AE", "QA", "KW", "OM", "BH"]);
const RESIDENCE_COUNTRIES = new Set(["SA", "AE", "QA", "KW", "OM", "BH", "YE", "MY", "OTHER"]);
const COUNTRY_LABELS = {SA:"السعودية",AE:"الإمارات",QA:"قطر",KW:"الكويت",OM:"عُمان",BH:"البحرين"};
const UZLAHS = new Set(["الناحية","بني شبيب","قحزة","العارضة","المشيرق","الصدر","ربع ظلمة","كومان","شباع","الوطئة","الدارحي","جبل عميقة","الجعافرة","التفادي","بني معين","صائر","بني الضاحتين","جبل خضراء","السلق","الفراعى","وادي المعقاب","تقيل العقاب"]);
const CATEGORIES = {
  fazaa:new Set(["water-well","water-tanker","road","roof-concrete","building","wedding","condolence","student-result","competition","quran"]),
  harvest:new Set(["sidr-honey","coffee","almond","ghee","cheese","spices","transport","travel"]),
  trader:new Set(["free-store","affiliate","trainee","coupon","gold-sponsor"]),
  creator:new Set(["historian","photographer","writer","teacher","creator"])
};
const QUIZ_ANSWERS = [1,0,0,1,1];
const encoder = new TextEncoder();
const isoNow = () => new Date().toISOString();
const makeId = () => crypto.randomUUID();
const json = (body,status=200) => new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
function requestError(message,status=400){const error=new Error(message);error.status=status;return error;}
function validCountry(value){const key=String(value||"").toUpperCase();return COUNTRIES.has(key)?key:"";}
function safeUrl(value){
  const text=sanitizeText(value,1000);
  if(!text)return "";
  try{const url=new URL(text);return url.protocol==="https:"&&!url.username&&!url.password?url.href:""}catch{return "";}
}
async function readJson(request,maxBytes=480000){
  if(!(request.headers.get("Content-Type")||"").toLowerCase().startsWith("application/json"))throw requestError("Content-Type must be application/json.",415);
  const length=Number(request.headers.get("Content-Length")||0);if(length>maxBytes)throw requestError("Request body exceeds the allowed size.",413);
  if(!request.body)throw requestError("JSON request body is required.");
  const reader=request.body.getReader(),chunks=[];let size=0;
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel().catch(()=>{});throw requestError("Request body exceeds the allowed size.",413)}chunks.push(value)}}finally{try{reader.releaseLock()}catch{}}
  const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength;}
  try{return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes))}catch{throw requestError("Request body must contain valid UTF-8 JSON.");}
}
function hasD1(env){return !!env.DB&&typeof env.DB.prepare==="function";}
async function d1All(env,sql,values=[]){const result=await env.DB.prepare(sql).bind(...values).all();return Array.isArray(result?.results)?result.results:[];}
async function d1Run(env,sql,values=[]){return env.DB.prepare(sql).bind(...values).run();}
async function kvGet(env,key){try{return env.ADMINS?.get?await env.ADMINS.get(key,"json"):null}catch{return null}}
async function kvPut(env,key,value,ttl=15552000){try{if(!env.ADMINS?.put)return false;await env.ADMINS.put(key,JSON.stringify(value),{expirationTtl:ttl});return true}catch{return false}}
async function kvList(env,prefix,limit=200){
  if(!env.ADMINS?.list)return [];
  const output=[];let cursor;
  for(let page=0;page<4&&output.length<limit;page++){
    const result=await env.ADMINS.list({prefix,limit:Math.min(500,limit-output.length),...(cursor?{cursor}:{})});
    if(!Array.isArray(result?.keys))throw new Error("KV_LIST_RESPONSE_INVALID");
    const rows=await Promise.all(result.keys.map(item=>kvGet(env,item.name)));output.push(...rows.filter(Boolean));
    if(result.list_complete===true||!result.cursor)break;cursor=result.cursor;
  }
  return output.slice(0,limit);
}
const GULF_LEGACY_LIST_STATE="gulf-record:legacy-list-state:v1";
async function legacyGulfRecords(env,limit=250){
  if(!hasD1(env))return {items:await kvList(env,PREFIX,limit),listDegraded:false,listIssue:null};
  const state=await kvGet(env,GULF_LEGACY_LIST_STATE),now=Date.now();
  if(state&&Number(state.retryAt||0)>now){
    return {items:[],listDegraded:state.ok!==true,listIssue:state.ok===true?null:"KV_LIST_FAILED"};
  }
  try{
    const items=await kvList(env,PREFIX,limit);
    for(const item of items){
      if(!item?.id||!RECORD_TYPES.has(String(item.type||"")))continue;
      const createdAt=String(item.createdAt||isoNow());
      await d1Run(env,"INSERT INTO gulf_records(id,record_type,category,title,uzlah_name,country,status,is_verified,created_at,updated_at,data_json) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING",
        [String(item.id),String(item.type),String(item.category||""),String(item.title||""),String(item.uzlahName||""),String(item.country||""),String(item.status||"pending"),item.isVerified===true?1:0,createdAt,String(item.updatedAt||createdAt),JSON.stringify(item)]);
    }
    await kvPut(env,GULF_LEGACY_LIST_STATE,{ok:true,checkedAt:isoNow(),retryAt:now+900000},900);
    return {items,listDegraded:false,listIssue:null};
  }catch(error){
    console.error("gulf community legacy KV list failed",{code:"KV_LIST_FAILED"});
    await kvPut(env,GULF_LEGACY_LIST_STATE,{ok:false,checkedAt:isoNow(),retryAt:now+900000},900);
    return {items:[],listDegraded:true,listIssue:"KV_LIST_FAILED"};
  }
}
async function submissionGate(env,request,scope="gulf-community"){
  const ip=String(request.headers.get("CF-Connecting-IP")||"unknown").slice(0,80);
  const digest=await crypto.subtle.digest("SHA-256",encoder.encode(ip));
  const key=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,"0")).join("");
  const now=Date.now(),scopeKey=scope+":"+key,cooldownKey="cooldown:"+scopeKey;
  if(hasD1(env)){
    try{
      const result=await d1Run(env,"INSERT INTO submission_cooldowns(scope_key,next_allowed_at) VALUES(?,?) ON CONFLICT(scope_key) DO UPDATE SET next_allowed_at=excluded.next_allowed_at WHERE submission_cooldowns.next_allowed_at<=?",[cooldownKey,now+4000,now]);
      if(Number(result?.meta?.changes||0)===0)throw requestError("انتظر أربع ثوانٍ قبل إرسال طلب آخر.",429);
      const start=now-86400000;
      await d1Run(env,"INSERT INTO submission_limits(scope_key,window_start,hit_count) VALUES(?,?,1) ON CONFLICT(scope_key) DO UPDATE SET hit_count=CASE WHEN window_start<=? THEN 1 ELSE hit_count+1 END,window_start=CASE WHEN window_start<=? THEN ? ELSE window_start END",[scopeKey,now,start,start,now]);
      const rows=await d1All(env,"SELECT hit_count FROM submission_limits WHERE scope_key=?",[scopeKey]);
      if(Number(rows[0]?.hit_count||0)>6)throw requestError("وصلت إلى الحد اليومي للإرسال.",429);
      return;
    }catch(error){if(error?.status===429)throw error;}
  }
  const old=await kvGet(env,"gulf-cooldown:"+cooldownKey);
  if(old&&Number(old.until||0)>now)throw requestError("انتظر أربع ثوانٍ قبل إرسال طلب آخر.",429);
  await kvPut(env,"gulf-cooldown:"+cooldownKey,{until:now+4000},8);
  const rateKey="gulf-rate:"+scopeKey,rate=await kvGet(env,rateKey)||{startedAt:now,count:0};
  const count=now-Number(rate.startedAt||0)>86400000?0:Number(rate.count||0);
  if(count>=6)throw requestError("وصلت إلى الحد اليومي للإرسال.",429);
  await kvPut(env,rateKey,{startedAt:count?rate.startedAt:now,count:count+1},86400);
}
function cleanPhoto(value){
  const text=String(value||"");
  if(!text)return "";
  if(text.length>380000||!/^data:image\/webp;base64,[A-Za-z0-9+/]+={0,2}$/.test(text))throw requestError("يجب إرفاق صورة WebP مضغوطة لا تتجاوز 280 كيلوبايت.");
  return text;
}
function cleanRecord(body){
  const type=String(body.type||"");
  if(!RECORD_TYPES.has(type))throw requestError("نوع السجل غير مدعوم.");
  const category=String(body.category||"");
  if(!CATEGORIES[type].has(category))throw requestError("اختر تصنيفاً من القائمة.");
  const uzlahName=sanitizeText(body.uzlahName,80);
  if(!UZLAHS.has(uzlahName))throw requestError("اختر عزلة من قائمة مديرية حبيش المعتمدة.");
  const country=String(body.country||"").toUpperCase();
  if((type==="trader"||type==="harvest")&&country&&!validCountry(country))throw requestError("الدولة غير مدعومة.");
  if(type==="harvest"&&category==="travel"&&!validCountry(country))throw requestError("اختر إحدى دول الخليج لطلب السفر.");
  const contactWhatsapp=sanitizeText(body.contactWhatsapp,24).replace(/[^\d+]/g,"").slice(0,20);
  if(contactWhatsapp&&!/^\+?[1-9]\d{7,14}$/.test(contactWhatsapp))throw requestError("رقم واتساب غير صالح.");
  const contactPublic=body.contactPublic===true&&!!contactWhatsapp;
  const sourceUrl=safeUrl(body.sourceUrl);
  const title=sanitizeText(body.title,140);
  const description=sanitizeText(body.description,2500);
  if(title.length<3||description.length<8)throw requestError("أدخل عنواناً وتفاصيل كافية.");
  if(body.sourceUrl&&!sourceUrl)throw requestError("رابط المصدر يجب أن يبدأ بـ HTTPS.");
  const photo=cleanPhoto(body.photo);
  if(type==="fazaa"&&!description)throw requestError("اكتب تفاصيل البلاغ.");
  if(type==="trader"&&!validCountry(country))throw requestError("اختر دولة خليجية.");
  if(type==="creator"&&!sanitizeText(body.creatorName,100))throw requestError("أدخل اسم صاحب العمل أو المبدع.");
  if(type==="creator"&&body.rightsConsent!==true)throw requestError("يجب تأكيد ملكية العمل أو الحصول على إذن واضح قبل الإرسال.");
  return {
    id:/^[0-9a-f-]{20,40}$/i.test(String(body.id||""))?String(body.id):makeId(),
    type,category,title,description,uzlahName,country:validCountry(country),
    city:sanitizeText(body.city,100),name:sanitizeText(body.name,100),
    creatorName:sanitizeText(body.creatorName,100),creatorRole:sanitizeText(body.creatorRole,80),
    skills:sanitizeText(body.skills,350),sourceUrl,photo,
    contactWhatsapp:contactPublic?contactWhatsapp:"",
    contactPublic,createdAt:isoNow(),status:"pending",isVerified:false
  };
}
function decode(row){try{return JSON.parse(row.data_json||"{}")}catch{return null}}
function publicProjection(item){
  const result={...item};
  delete result.website;delete result.honeypot;delete result.ip;
  if(result.contactPublic!==true)result.contactWhatsapp="";
  return result;
}
async function saveRecord(env,record){
  if(hasD1(env)){
    try{
      await d1Run(env,"INSERT INTO gulf_records(id,record_type,category,title,uzlah_name,country,status,is_verified,created_at,updated_at,data_json) VALUES(?,?,?,?,?,?,'pending',0,?,?,?) ON CONFLICT(id) DO NOTHING",
        [record.id,record.type,record.category,record.title,record.uzlahName,record.country,record.createdAt,record.createdAt,JSON.stringify(record)]);
      await kvPut(env,PREFIX+record.id,record);
      return "d1";
    }catch{}
  }
  return await kvPut(env,PREFIX+record.id,record)?"kv":null;
}
async function publicRecords(env,url){
  const kind=String(url.searchParams.get("kind")||"all");
  if(kind!=="all"&&!RECORD_TYPES.has(kind))throw requestError("التصفية غير مدعومة.");
  const country=validCountry(url.searchParams.get("country"));
  const uzlah=sanitizeText(url.searchParams.get("uzlah"),80),category=sanitizeText(url.searchParams.get("category"),60);
  const merged=new Map();let d1ReadIssue=null;
  if(hasD1(env)){
    try{
      const rows=await d1All(env,"SELECT data_json FROM gulf_records WHERE status='approved' ORDER BY uzlah_name COLLATE NOCASE ASC,record_type ASC,category ASC,created_at DESC LIMIT 250");
      for(const item of rows.map(decode).filter(Boolean))merged.set(String(item.id),item);
    }catch(error){d1ReadIssue="D1_READ_FAILED";console.error("gulf community D1 read failed",{code:d1ReadIssue});}
  }
  let legacy={items:[],listDegraded:false,listIssue:null};
  try{legacy=await legacyGulfRecords(env,250)}catch(error){legacy={items:[],listDegraded:true,listIssue:"KV_LIST_FAILED"};console.error("gulf community legacy read failed",{code:"KV_LIST_FAILED"});}
  for(const item of legacy.items)if(item?.status==="approved"&&!merged.has(String(item.id)))merged.set(String(item.id),item);
  const items=[...merged.values()]
    .filter(item=>(kind==="all"||item.type===kind)&&(!country||item.country===country)&&(!uzlah||item.uzlahName===uzlah)&&(!category||item.category===category))
    .sort((a,b)=>String(a.uzlahName||"").localeCompare(String(b.uzlahName||""),"ar")||String(a.type||"").localeCompare(String(b.type||""))||String(a.category||"").localeCompare(String(b.category||""))||String(b.createdAt||"").localeCompare(String(a.createdAt||"")))
    .slice(0,200).map(publicProjection);
  return json({schemaVersion:1,items,updatedAt:isoNow(),source:hasD1(env)?"d1-kv":"kv",listDegraded:legacy.listDegraded||!!d1ReadIssue,listIssue:legacy.listIssue||d1ReadIssue});
}
async function adminRecords(env){
  const merged=new Map();let d1ReadIssue=null;
  if(hasD1(env)){
    try{const rows=await d1All(env,"SELECT data_json FROM gulf_records WHERE status='pending' ORDER BY created_at DESC LIMIT 250");for(const item of rows.map(decode).filter(Boolean))merged.set(String(item.id),item)}
    catch(error){d1ReadIssue="D1_READ_FAILED";console.error("gulf admin D1 read failed",{code:d1ReadIssue});}
  }
  const legacy=await legacyGulfRecords(env,250);
  for(const item of legacy.items)if(item?.status==="pending"&&!merged.has(String(item.id)))merged.set(String(item.id),item);
  return {items:[...merged.values()].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt))).slice(0,250),listDegraded:legacy.listDegraded||!!d1ReadIssue,listIssue:legacy.listIssue||d1ReadIssue};
}
async function updateRecord(env,id,status,isVerified,actor,edit={},sendPush=false){
  if(!/^[0-9a-f-]{20,40}$/i.test(id)||!["approved","rejected"].includes(status))throw requestError("بيانات المراجعة غير صالحة.");
  let previous=null;
  if(hasD1(env)){try{const rows=await d1All(env,"SELECT data_json FROM gulf_records WHERE id=?",[id]);previous=decode(rows[0])}catch{}}
  previous=previous||await kvGet(env,PREFIX+id);
  if(!previous)return json({error:"السجل غير موجود."},404);
  const title=edit&&typeof edit.title==="string"?sanitizeText(edit.title,140):String(previous.title||"");
  const description=edit&&typeof edit.body==="string"?sanitizeText(edit.body,2500):String(previous.description||"");
  if(!title||description.length<8)throw requestError("عنوان السجل وتفاصيله مطلوبان بعد التعديل.");
  const updated={...previous,title,description,status,isVerified:status==="approved"&&isVerified===true,reviewedAt:isoNow(),reviewedBy:sanitizeText(actor?.username,80)};
  let stored=false;
  if(hasD1(env)){try{await d1Run(env,"UPDATE gulf_records SET title=?,status=?,is_verified=?,updated_at=?,data_json=? WHERE id=?",[title,status,updated.isVerified?1:0,updated.reviewedAt,JSON.stringify(updated),id]);stored=true;await kvPut(env,PREFIX+id,updated)}catch{}}
  if(!stored)stored=await kvPut(env,PREFIX+id,updated);
  if(!stored)return json({error:"تعذر حفظ قرار المراجعة."},503);
  const push=status==="approved"&&sendPush?await publishModerationPush(env,updated).catch(()=>({configured:false,delivered:0,failed:1})):null;
  return json({ok:true,record:publicProjection(updated),push});
}
async function issueCertificate(env,request){
  const body=await readJson(request,16384);
  if(sanitizeText(body.website,200))throw requestError("تعذر التحقق من الطلب.");
  const name=sanitizeText(body.name,100),uzlah=sanitizeText(body.uzlahName,80),residenceValue=String(body.country||"").toUpperCase(),country=RESIDENCE_COUNTRIES.has(residenceValue)?residenceValue:"",track=sanitizeText(body.track,100),recommender=sanitizeText(body.recommender,100);
  const answers=Array.isArray(body.answers)?body.answers:[];
  if(name.length<2||!UZLAHS.has(uzlah)||!country||!track||answers.length!==QUIZ_ANSWERS.length)throw requestError("أكمل بيانات المتدرب والأسئلة الخمسة.");
  const score=answers.reduce((total,value,index)=>total+(Number(value)===QUIZ_ANSWERS[index]?1:0),0);
  if(score<4)return json({ok:false,passed:false,score,total:QUIZ_ANSWERS.length,message:"لم تجتز التقييم بعد. راجع الإجابات وأعد المحاولة."},200);
  await submissionGate(env,request,"gulf-certificate");
  const issuedAt=isoNow(),code="HB-CERT-"+issuedAt.slice(0,10).replace(/-/g,"")+"-"+crypto.randomUUID().slice(0,8).toUpperCase();
  const record={code,name,uzlahName:uzlah,residenceCountry:country,track,recommender,score,total:QUIZ_ANSWERS.length,issuedAt,issuer:"وحدة التدريب والتأهيل — دليل حُبَيْش الذكي",status:"issued"};
  if(hasD1(env)){
    try{
      await d1Run(env,"INSERT INTO gulf_certificates(verification_code,trainee_name,uzlah_name,residence_country,career_track,score,total_questions,issued_at,data_json) VALUES(?,?,?,?,?,?,?,?,?)",
        [code,name,uzlah,country,track,score,QUIZ_ANSWERS.length,issuedAt,JSON.stringify(record)]);
      await kvPut(env,CERT_PREFIX+code,record,31536000);
      return json({ok:true,passed:true,certificate:record,storage:"d1"},201);
    }catch{}
  }
  if(!await kvPut(env,CERT_PREFIX+code,record,31536000))return json({error:"تعذر إصدار الشهادة حالياً."},503);
  return json({ok:true,passed:true,certificate:record,storage:"kv"},201);
}
async function actorFor(resolveActor){try{return await resolveActor?.()||null}catch{return null}}
function requireSuper(actor){if(!actor)throw requestError("سجّل الدخول إلى لوحة الإدارة.",401);if(actor.role!=="super_admin")throw requestError("يتطلب هذا الإجراء صلاحية المشرف العام.",403)}
export async function handleGulfCommunityRoute(request,env,url,resolveActor=async()=>null){
  const path=url.pathname;
  if(request.method==="GET"&&(path==="/api/gulf-community"||path==="/api/gulf/records"))return publicRecords(env,url);
  if(request.method==="POST"&&path==="/public/gulf-community"){
    const body=await readJson(request,480000);
    if(sanitizeText(body.website,200))throw requestError("تعذر التحقق من الطلب.");
    const record=cleanRecord(body);
    await submissionGate(env,request,"gulf-"+record.type);
    const storage=await saveRecord(env,record);
    if(!storage)return json({error:"خدمة الحفظ غير متاحة حالياً."},503);
    return json({ok:true,id:record.id,status:"pending",storage,message:"وصل الطلب للمراجعة. لن يظهر للعامة قبل اعتماده."},201);
  }
  if(request.method==="POST"&&(path==="/public/gulf-certificates"||path==="/api/gulf/certificates"))return issueCertificate(env,request);
  if(path==="/admin/gulf-community"&&(request.method==="GET"||request.method==="PATCH"||request.method==="DELETE")){
    const actor=await actorFor(resolveActor);requireSuper(actor);
    if(request.method==="GET")return json(await adminRecords(env));
    const body=await readJson(request,8192),id=String(body.id||"");
    if(request.method==="PATCH")return updateRecord(env,id,String(body.status||""),body.isVerified===true,actor,body.edit||{},body.sendPush===true);
    if(!/^[0-9a-f-]{20,40}$/i.test(id))throw requestError("حدد سجلاً مجتمعياً صالحاً للحذف.");
    let previous=null;
    if(hasD1(env)){
      try{const rows=await d1All(env,"SELECT data_json FROM gulf_records WHERE id=?",[id]);previous=decode(rows[0])}
      catch{return json({error:"تعذر التحقق من السجل في قاعدة البيانات."},503)}
      if(previous){
        try{await d1Run(env,"DELETE FROM gulf_records WHERE id=?",[id])}
        catch{return json({error:"تعذر حذف السجل من قاعدة البيانات."},503)}
        try{await env.ADMINS?.delete?.(PREFIX+id)}catch{}
        return json({ok:true,id,deleted:true,storage:"d1"});
      }
    }
    previous=previous||await kvGet(env,PREFIX+id);
    if(!previous)return json({error:"السجل غير موجود."},404);
    try{await env.ADMINS?.delete?.(PREFIX+id)}catch{return json({error:"تعذر حذف نسخة السجل الاحتياطية."},503)}
    return json({ok:true,id,deleted:true,storage:"kv"});
  }
  return null;
}
