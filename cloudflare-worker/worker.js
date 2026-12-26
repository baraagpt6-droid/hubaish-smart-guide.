import { handleSmartSystemsRoute, deleteAccountPushSubscriptions, deleteAccountSmartJobs } from "./smart-systems.js";
import { handleIdentityRoute, resolveIdentityAccount } from "./account-identity.js";
import { buildPublicDailyRates, getOfficialRateDiagnostics, getOfficialRateSnapshot, refreshOfficialDailyRates, officialRateSnapshotStatus } from "./official-rates.js";
import { handleGulfCommunityRoute } from "./gulf-community.js";
import { OAUTH_HOME_HTML, OAUTH_PRIVACY_POLICY_HTML, OAUTH_DATA_DELETION_HTML } from "./oauth-public-pages.js";
import { handleLiveAppPublicRoute, handleLiveAppAdminRoute } from "./live-app-config.js";
import { mediaStorage } from "./media-storage.js";
// Worker deployment now follows an additive schema update for the unified community and Gulf portal.
// 2026-11-28: revalidate the workers.dev hostname returned by Cloudflare account metadata.
/**
 * Hubaish Smart Guide — Cloudflare Worker
 * Bind the production KV namespace as ADMINS. Required secrets: GITHUB_TOKEN and SESSION_SECRET.
 * BOOTSTRAP_KEY is required only for first-admin setup and must be removed afterward.
 */
const OWNER="baraagpt6-droid",REPO="hubaish-smart-guide.",BRANCH="main",FILE="www/data/live-content.json";
const ROLES=new Set(["super_admin","editor"]),ITER=100000,UP="user:",AUDIT="audit:latest",LIVE_KEY="live-content:published",UPDATES_KEY="updates:latest";
const ADMIN_INDEX_KEY="admins:index",ADMIN_INDEX_STATE_KEY="admins:index:state",ADMIN_INDEX_RETRY_MS=5*60*1000,ADMIN_INDEX_MAX_PAGES=25;
const EXTERNAL_WEATHER_KEY="external:weather:v1",EXTERNAL_PRAYER_KEY="external:prayer-times:v1",EXTERNAL_RATES_KEY="external:exchange-rates:v1",EXTERNAL_RELIEFWEB_KEY="external:reliefweb:v1";
const LOCAL_MARKET_RATES_KEY="external:yemen-market-rates:v1",LOCAL_MARKET_RATES_SOURCE="https://ye-rial.com/api/v1/current/",LOCAL_MARKET_RATES_LOCK_KEY="external:yemen-market-rates:refresh-lock:v1";
const API_NAMESPACE_RE=/^\/api(?:\/|$)/;
const DAILY_RATES_KEY="community:daily-rates:v1",BULLETINS_KEY="community:bulletins:v1";
const COMMUNITY_REPORT_PREFIX="community-report:",COMMUNITY_REPORTS_INDEX_KEY="community:reports:index";
const ADMIN_INDEX_ISSUES=new Set(["KV_LIST_FAILED","KV_LIST_RESPONSE_INVALID","ADMIN_KEY_INVALID","ADMIN_RECORD_READ_FAILED","ADMIN_RECORD_INVALID","ADMIN_INDEX_PAGE_LIMIT","ADMIN_INDEX_MISSING","ADMIN_INDEX_INVALID","ADMIN_INDEX_INCOMPLETE","ADMIN_INDEX_READ_FAILED","ADMIN_INDEX_STATE_READ_FAILED","ADMIN_INDEX_WRITE_FAILED","ADMIN_INDEX_MIGRATION_FAILED"]);
function adminIndexError(code,kvListOk=null){const error=new Error("Administrator index migration failed.");error.code=ADMIN_INDEX_ISSUES.has(code)?code:"ADMIN_INDEX_MIGRATION_FAILED";if(typeof kvListOk==="boolean")error.kvListOk=kvListOk;return error;}
function b64bytes(bytes){let binary='';for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,Math.min(i+0x8000,bytes.length)));return btoa(binary)}
const SECURITY_HEADERS={"X-Content-Type-Options":"nosniff","X-Frame-Options":"DENY","Referrer-Policy":"strict-origin-when-cross-origin","Permissions-Policy":"microphone=(self)","Strict-Transport-Security":"max-age=31536000; includeSubDomains","Cross-Origin-Resource-Policy":"same-site","Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'; base-uri 'none'"};
const json=(d,s=200,h={})=>new Response(JSON.stringify(d),{status:s,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store",...SECURITY_HEADERS,...h}});
const enc=s=>new TextEncoder().encode(s),dec=b=>new TextDecoder().decode(b);
function requestError(status,message){const error=new Error(message);error.status=status;return error}
async function readJson(req,maxBytes=16384){
 const contentType=(req.headers.get("Content-Type")||"").toLowerCase();
 if(!contentType.startsWith("application/json"))throw requestError(415,"Content-Type must be application/json.");
 const declaredHeader=req.headers.get("Content-Length");
 if(declaredHeader!==null){
  const declared=Number(declaredHeader);
  if(!Number.isSafeInteger(declared)||declared<0)throw requestError(400,"Invalid Content-Length.");
  if(declared>maxBytes)throw requestError(413,"Request body exceeds the allowed size.");
 }
 if(!req.body)throw requestError(400,"JSON request body is required.");
 const reader=req.body.getReader(),chunks=[];let size=0;
 try{
  while(true){
   const {done,value}=await reader.read();if(done)break;
   size+=value.byteLength;
   if(size>maxBytes){await reader.cancel().catch(()=>{});throw requestError(413,"Request body exceeds the allowed size.");}
   chunks.push(value);
  }
 }finally{try{reader.releaseLock()}catch{}}
 const bytes=new Uint8Array(size);let offset=0;
 for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.byteLength}
 let raw;
 try{raw=new TextDecoder("utf-8",{fatal:true}).decode(bytes)}
 catch{throw requestError(400,"Request body must be valid UTF-8.")}
 try{return JSON.parse(raw)}
 catch{throw requestError(400,"Request body must contain valid JSON.")}
}
const b64u=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const un64=s=>Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/")+"===".slice((s.length+3)%4)),c=>c.charCodeAt(0));
const random=n=>crypto.getRandomValues(new Uint8Array(n));
const sessionVersion=()=>b64u(random(16));
const versionOf=user=>String(user.sessionVersion||"legacy");
const uname=s=>String(s||"").trim().toLowerCase().replace(/[^a-z0-9._-]/g,"").slice(0,32);
async function hkey(secret){return crypto.subtle.importKey("raw",enc(secret),{name:"HMAC",hash:"SHA-256"},false,["sign","verify"])}
async function issue(payload,secret){const body=b64u(enc(JSON.stringify(payload)));return body+"."+b64u(await crypto.subtle.sign("HMAC",await hkey(secret),enc(body)))}
async function check(token,secret){try{const [body,sig]=String(token||"").split(".");if(!body||!sig)return null;if(!await crypto.subtle.verify("HMAC",await hkey(secret),un64(sig),enc(body)))return null;const p=JSON.parse(dec(un64(body)));return p.exp>Date.now()?p:null}catch{return null}}
async function passHash(password,salt,iterations=ITER){if(!Number.isInteger(iterations)||iterations<10000||iterations>ITER)throw Error("Unsupported password hash parameters.");const m=await crypto.subtle.importKey("raw",enc(password),"PBKDF2",false,["deriveBits"]);return b64u(await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations,hash:"SHA-256"},m,256))}
async function passwordMatches(password,user){const iterations=Number(user.hashIterations||ITER);if(iterations>ITER)return false;return await passHash(password,un64(user.salt),iterations)===user.passwordHash}
const getUser=(env,name)=>env.ADMINS.get(UP+name,"json");
function normalizeAdminIndex(value){
 if(!value||value.schemaVersion!==1||typeof value.complete!=="boolean"||!Array.isArray(value.usernames))return null;
 return {...value,usernames:[...new Set(value.usernames.map(uname).filter(Boolean))].sort()};
}
async function adminIndexState(env){try{return await env.ADMINS.get(ADMIN_INDEX_STATE_KEY,"json")}catch{return null}}
async function writeAdminIndexState(env,state){
 try{await env.ADMINS.put(ADMIN_INDEX_STATE_KEY,JSON.stringify({schemaVersion:1,...state}),{expirationTtl:86400});return true}catch{return false}
}
async function knownAdminUsernames(env,req=null,extraKnown=[]){
 const candidates=new Set();
 for(const item of extraKnown)if(uname(item))candidates.add(uname(item));
 for(const key of ["ADMIN_USERNAME","SUPER_ADMIN_USERNAME","BOOTSTRAP_ADMIN_USERNAME","ADMIN_USERNAMES"])
  for(const item of String(env[key]||"").split(","))if(uname(item))candidates.add(uname(item));
 if(req&&env.SESSION_SECRET){
  const token=(req.headers.get("Authorization")||"").replace(/^Bearer[ ]+/i,"");
  const session=await check(token,env.SESSION_SECRET);
  if(session?.sub&&uname(session.sub))candidates.add(uname(session.sub));
 }
 const found=[];
 for(const name of candidates){
  let record=null;
  try{record=await env.ADMINS.get(UP+name,"json")}catch{}
  if(!record)try{record=await env.ADMINS.get("admin:"+name,"json")}catch{}
  if(record&&ROLES.has(record.role))found.push(name);
 }
 return [...new Set(found)].sort();
}
async function listAllAdminUsernames(env){
 const names=new Set();let cursor=null;
 for(let page=0;page<ADMIN_INDEX_MAX_PAGES;page++){
  let result;
  try{result=await env.ADMINS.list({prefix:UP,limit:1000,...(cursor?{cursor}:{})})}
  catch{throw adminIndexError("KV_LIST_FAILED",false)}
  if(!result||!Array.isArray(result.keys))throw adminIndexError("KV_LIST_RESPONSE_INVALID",false);
  for(const key of result.keys){
   const keyName=String(key?.name||"");
   if(!keyName.startsWith(UP))throw adminIndexError("KV_LIST_RESPONSE_INVALID",false);
   const raw=keyName.slice(UP.length),name=uname(raw);
   if(!raw||name!==raw)throw adminIndexError("ADMIN_KEY_INVALID",true);
   let record;
   try{record=await getUser(env,name)}catch{throw adminIndexError("ADMIN_RECORD_READ_FAILED",true)}
   if(!record||!ROLES.has(record.role)||uname(record.username)!==name)throw adminIndexError("ADMIN_RECORD_INVALID",true);
   names.add(name);
  }
  if(result.list_complete===true||!result.cursor)return [...names].sort();
  cursor=result.cursor;
 }
 throw adminIndexError("ADMIN_INDEX_PAGE_LIMIT",false);
}
async function loadAdminIndex(env,req=null,extraKnown=[]){
 let stored=null;
 try{stored=await env.ADMINS.get(ADMIN_INDEX_KEY,"json")}catch{
  const fallback=await knownAdminUsernames(env,req,extraKnown),retryAfter=Date.now()+ADMIN_INDEX_RETRY_MS;
  await writeAdminIndexState(env,{kvListOk:null,kvListCheckedAt:null,retryAfter,migrationIssue:"ADMIN_INDEX_READ_FAILED"});
  return {schemaVersion:1,complete:false,usernames:fallback,source:"fallback",kvListOk:null,migrationIssue:"ADMIN_INDEX_READ_FAILED"};
 }
 const index=normalizeAdminIndex(stored),fallback=await knownAdminUsernames(env,req,extraKnown);
 if(index?.complete){
  const merged=[...new Set([...index.usernames,...fallback])].sort();
  if(merged.length!==index.usernames.length){
   const healed={...index,usernames:merged,updatedAt:new Date().toISOString()};
   try{await env.ADMINS.put(ADMIN_INDEX_KEY,JSON.stringify(healed));return {...healed,source:"index"}}
   catch{
    const issue="ADMIN_INDEX_WRITE_FAILED";
    await writeAdminIndexState(env,{kvListOk:typeof index.kvListOk==="boolean"?index.kvListOk:null,kvListCheckedAt:index.kvListCheckedAt||null,retryAfter:Date.now()+ADMIN_INDEX_RETRY_MS,migrationIssue:issue});
    return {...index,source:"index",migrationIssue:issue};
   }
  }
  return {...index,source:"index"};
 }
 const state=await adminIndexState(env);
 if(Number(index?.retryAfter||state?.retryAfter||0)>Date.now()){
  const issue=ADMIN_INDEX_ISSUES.has(index?.migrationIssue)?index.migrationIssue:(ADMIN_INDEX_ISSUES.has(state?.migrationIssue)?state.migrationIssue:(!stored?"ADMIN_INDEX_MISSING":!index?"ADMIN_INDEX_INVALID":"ADMIN_INDEX_INCOMPLETE"));
  const storedListOk=typeof index?.kvListOk==="boolean"?index.kvListOk:(typeof state?.kvListOk==="boolean"?state.kvListOk:null);
  const partial={schemaVersion:1,complete:false,usernames:[...new Set([...(index?.usernames||[]),...fallback])].sort(),updatedAt:index?.updatedAt||new Date().toISOString(),kvListOk:storedListOk,...(index?.kvListCheckedAt||state?.kvListCheckedAt?{kvListCheckedAt:index?.kvListCheckedAt||state?.kvListCheckedAt}:{}),retryAfter:Number(index?.retryAfter||state?.retryAfter),migrationIssue:issue};
  if(!index)try{await env.ADMINS.put(ADMIN_INDEX_KEY,JSON.stringify(partial))}catch{}
  return {...partial,source:"fallback"};
 }
 const attemptedAt=new Date().toISOString();
 let kvListOk=null;
 try{
  let listedNames;
  try{listedNames=await listAllAdminUsernames(env);kvListOk=true}
  catch(error){if(typeof error?.kvListOk==="boolean")kvListOk=error.kvListOk;throw error}
  const migrated=new Set([...(index?.usernames||[]),...listedNames,...fallback]);
  const now=new Date().toISOString(),ready={schemaVersion:1,complete:true,usernames:[...migrated].sort(),migratedAt:index?.migratedAt||now,updatedAt:now,kvListOk:true,kvListCheckedAt:attemptedAt};
  try{await env.ADMINS.put(ADMIN_INDEX_KEY,JSON.stringify(ready))}
  catch{throw adminIndexError("ADMIN_INDEX_WRITE_FAILED",true)}
  await writeAdminIndexState(env,{kvListOk:true,kvListCheckedAt:attemptedAt,retryAfter:0,migrationIssue:null});
  return {...ready,source:"migration"};
 }catch(error){
  const retryAfter=Date.now()+ADMIN_INDEX_RETRY_MS;
  const issue=ADMIN_INDEX_ISSUES.has(error?.code)?error.code:"ADMIN_INDEX_MIGRATION_FAILED";
  if(kvListOk===null&&typeof error?.kvListOk==="boolean")kvListOk=error.kvListOk;
  if(kvListOk===null&&issue==="ADMIN_INDEX_WRITE_FAILED")kvListOk=true;
  const partial={schemaVersion:1,complete:false,usernames:[...new Set([...(index?.usernames||[]),...fallback])].sort(),updatedAt:new Date().toISOString(),kvListOk,kvListCheckedAt:attemptedAt,retryAfter,migrationIssue:issue};
  try{await env.ADMINS.put(ADMIN_INDEX_KEY,JSON.stringify(partial))}catch{}
  await writeAdminIndexState(env,{kvListOk,kvListCheckedAt:attemptedAt,retryAfter,migrationIssue:issue});
  return {...partial,source:"fallback"};
 }
}
async function syncAdminIndex(env,username,action="add",req=null){
 const name=uname(username);if(!name)throw new Error("Invalid administrator index key.");
 const current=await loadAdminIndex(env,req,[name]),names=new Set(current.usernames);
 if(action==="remove")names.delete(name);else names.add(name);
 const next={schemaVersion:1,complete:current.complete,usernames:[...names].sort(),updatedAt:new Date().toISOString(),...(current.migratedAt?{migratedAt:current.migratedAt}:{}),...(current.retryAfter?{retryAfter:current.retryAfter}:{}),...(typeof current.kvListOk==="boolean"?{kvListOk:current.kvListOk}:{}),...(current.kvListCheckedAt?{kvListCheckedAt:current.kvListCheckedAt}:{}),...(ADMIN_INDEX_ISSUES.has(current.migrationIssue)?{migrationIssue:current.migrationIssue}:{})};
 await env.ADMINS.put(ADMIN_INDEX_KEY,JSON.stringify(next));return next;
}
const SUBMISSIONS_INDEX_KEY="submissions:index",VISITOR_PHOTOS_INDEX_KEY="visitor_photos:index",SUBMISSION_INDEX_MAX_PAGES=30;
function normalizeRecordIndex(value){
 if(!value||value.schemaVersion!==1||typeof value.complete!=="boolean"||!Array.isArray(value.ids))return null;
 return {...value,ids:[...new Set(value.ids.map(x=>String(x||"").trim()).filter(x=>/^(?:quick-)?[0-9a-f-]{20,40}$/i.test(x)))].slice(-5000)};
}
async function loadRecordIndex(env,indexKey,prefixes){
 let stored=null;
 try{stored=await env.ADMINS.get(indexKey,"json")}catch{return {schemaVersion:1,complete:false,ids:[],listDegraded:true,issue:"INDEX_READ_FAILED"}}
 const current=normalizeRecordIndex(stored);
 if(current?.complete)return {...current,listDegraded:false};
 const ids=new Set(current?.ids||[]),checkedAt=new Date().toISOString();
 try{
  for(const prefix of prefixes){
   let cursor=null;
   for(let page=0;page<SUBMISSION_INDEX_MAX_PAGES;page++){
    const result=await env.ADMINS.list({prefix,limit:1000,...(cursor?{cursor}:{})});
    if(!result||!Array.isArray(result.keys))throw new Error("KV list response is invalid");
    for(const item of result.keys){
     const name=String(item?.name||"");
     if(!name.startsWith(prefix))throw new Error("KV list returned an invalid key");
     const id=name.slice(prefix.length);
     if(/^(?:quick-)?[0-9a-f-]{20,40}$/i.test(id))ids.add(id);
    }
    if(result.list_complete===true||!result.cursor)break;
    cursor=result.cursor;
    if(page===SUBMISSION_INDEX_MAX_PAGES-1)throw new Error("KV list page limit reached");
   }
  }
  const ready={schemaVersion:1,complete:true,ids:[...ids].slice(-5000),updatedAt:checkedAt,migratedAt:current?.migratedAt||checkedAt};
  await env.ADMINS.put(indexKey,JSON.stringify(ready));
  return {...ready,listDegraded:false};
 }catch{
  return {schemaVersion:1,complete:false,ids:[],listDegraded:true,issue:"KV_LIST_FAILED"};
 }
}
async function mutateRecordIndex(env,indexKey,prefixes,id,action="add"){
 const clean=String(id||"").trim();if(!/^(?:quick-)?[0-9a-f-]{20,40}$/i.test(clean))return false;
 const current=await loadRecordIndex(env,indexKey,prefixes),ids=new Set(current.ids||[]);
 if(action==="remove")ids.delete(clean);else ids.add(clean);
 const next={schemaVersion:1,complete:current.complete===true,ids:[...ids].slice(-5000),updatedAt:new Date().toISOString(),...(current.migratedAt?{migratedAt:current.migratedAt}:{})};
 try{await env.ADMINS.put(indexKey,JSON.stringify(next));return true}catch{return false}
}
async function indexedRecords(env,indexKey,prefixes,recordPrefixes,predicate){
 const index=await loadRecordIndex(env,indexKey,prefixes);
 if(index.listDegraded)return {records:[],listDegraded:true};
 const records=[];
 try{
  for(const id of index.ids){
   let value=null;
   for(const prefix of recordPrefixes){
    value=await env.ADMINS.get(prefix+id,"json");
    if(value)break;
   }
   if(value&&predicate(value))records.push(value);
  }
 }catch{return {records:[],listDegraded:true}}
 records.sort((a,b)=>String(b.submittedAt||b.reviewedAt||"").localeCompare(String(a.submittedAt||a.reviewedAt||"")));
 return {records,listDegraded:false};
}
const submissionPrefixes=["community-submission:","community-published:"],visitorPhotoPrefixes=["photo-submission:"];
function visitorMediaUrl(id){return "/public/photo-submissions/media?id="+encodeURIComponent(id)}
function visitorMediaLegacyKey(id){return "visitor-media/"+String(id||"")}
function visitorMediaKey(id){return "visitor-media/pending/"+String(id||"")}
function visitorMediaPublishedKey(id){return "visitor-media/published/"+String(id||"")}
function isVisitorMediaStorageKey(id,key){
 const value=String(key||"");
 return value===visitorMediaKey(id)||value===visitorMediaPublishedKey(id)||value===visitorMediaLegacyKey(id);
}
async function promoteVisitorMediaR2(env,id,attachment){
 if(!attachment||attachment.storage!=="r2")return {attachment,sourceKey:"",targetKey:""};
 if(!env.MEDIA_BUCKET)throw requestError(503,"مخزن R2 غير متاح لنشر الوسائط.");
 const sourceKey=String(attachment.key||"");
 if(!isVisitorMediaStorageKey(id,sourceKey))throw requestError(404,"مسار ملف المراجعة غير صالح.");
 const targetKey=visitorMediaPublishedKey(id);
 if(sourceKey===targetKey)return {attachment,sourceKey,targetKey};
 if(sourceKey===visitorMediaLegacyKey(id))return {attachment,sourceKey,targetKey:sourceKey};
 const head=await env.MEDIA_BUCKET.head(sourceKey);
 if(!head||Number(head.size)!==Number(attachment.size))throw requestError(503,"ملف المراجعة غير موجود أو لا يطابق حجمه المسجل.");
 const object=await env.MEDIA_BUCKET.get(sourceKey);
 if(!object)throw requestError(503,"تعذر قراءة ملف المراجعة من R2.");
 const options={};
 if(object.httpMetadata)options.httpMetadata=object.httpMetadata;
 if(object.customMetadata)options.customMetadata={...object.customMetadata,status:"approved"};
 await env.MEDIA_BUCKET.put(targetKey,object.body,options);
 const publishedHead=await env.MEDIA_BUCKET.head(targetKey);
 if(!publishedHead||Number(publishedHead.size)!==Number(attachment.size)){
  await env.MEDIA_BUCKET.delete(targetKey).catch(()=>{});
  throw requestError(503,"تعذر التحقق من نسخة الوسيط المنشورة في R2.");
 }
 return {attachment:{...attachment,key:targetKey},sourceKey,targetKey};
}
function isMeaningfulPersonName(value){
 const text=String(value||"").trim();
 if(Array.from(text.matchAll(/\p{L}/gu)).length<2)return false;
 const normalized=text.toLocaleLowerCase("ar").replace(/[\s._…\-/\\]+/gu,"");
 return !new Set(["na","n/a","none","null","unknown","undefined","غيرمحدد","غيرمعروف","مجهول","بدوناسم","لااعرف"]).has(normalized);
}
function visitorMediaConfirmation(mediaType,title){
 const memoryFrame=/إطار\s*الذكرى|memory\s*frame/i.test(String(title||""));
 if(memoryFrame)return {
  message:"تم إرسال إطارك للمراجعة",
  description:"وصل إطارك بنجاح وسيظهر في المعرض بعد اعتماده من فريق الإشراف.",
  message_en:"Your memory frame was submitted for review",
  description_en:"Your memory frame was received successfully and will appear in the gallery after the moderation team approves it."
 };
 if(mediaType==="video")return {
  message:"تم إرسال فيديوك للمراجعة",
  description:"وصل بنجاح وسيظهر في المعرض بعد اعتماده من فريق الإشراف.",
  message_en:"Your video was submitted for review",
  description_en:"Your video was received successfully and will appear in the gallery after the moderation team approves it."
 };
 return {
  message:"تم إرسال صورتك للمراجعة",
  description:"وصلت بنجاح وستظهر في المعرض بعد اعتمادها من فريق الإشراف.",
  message_en:"Your photo was submitted for review",
  description_en:"Your photo was received successfully and will appear in the gallery after the moderation team approves it."
 };
}
function communitySubmissionConfirmation(type,autoPublished){
 if(autoPublished)return {
  message:"تم نشر المساهمة بعد فحص الحماية الآلي.",
  description:"تم نشر البلاغ بعد اجتياز فحوصات الحماية، ويمكن الاطلاع عليه في قسم المجتمع.",
  message_en:"Your submission was published after automated safety checks.",
  description_en:"Your report passed the safety checks and is now available in the community section."
 };
 const descriptions={
  author:["وصل اقتراحك بنجاح. سيُراجع قبل إضافته إلى محتوى الدليل.","Your author or research proposal was received and will be reviewed before it is added to the guide."],
  family:["وصل ملف الأسرة بنجاح. سيُراجع قبل نشره في الدليل.","Your family record was received and will be reviewed before publication."],
  archive:["وصلت الوثيقة بنجاح. ستُراجع قبل إضافتها إلى الأرشيف.","Your archive document was received and will be reviewed before publication."],
  marketplace:["وصل إعلانك بنجاح. سيُراجع قبل عرضه في السوق.","Your marketplace listing was received and will be reviewed before display."],
  landmark:["وصل اقتراح المعلم بنجاح. سيُراجع قبل إضافته إلى الدليل.","Your landmark proposal was received and will be reviewed before publication."],
  figure:["وصل اقتراح الشخصية بنجاح. سيُراجع قبل إضافته إلى الدليل.","Your biography proposal was received and will be reviewed before publication."],
  photo:["وصلت الصورة بنجاح. ستُراجع قبل نشرها في الأرشيف.","Your photo was received and will be reviewed before publication in the archive."],
  initiative:["وصلت المبادرة بنجاح. ستُراجع قبل نشرها في الدليل.","Your initiative was received and will be reviewed before publication."],
  service:["وصل اقتراح الخدمة بنجاح. سيُراجع قبل عرضه للزوار.","Your service proposal was received and will be reviewed before it is shown to visitors."],
  lost_found:["وصل البلاغ بنجاح. سيُراجع وفق فحوصات الحماية قبل عرضه.","Your lost-and-found report was received and will be reviewed through safety checks before display."],
  service_fault:["وصل بلاغ العطل بنجاح. سيُراجع قبل عرضه للزوار.","Your service fault report was received and will be reviewed before display."],
  job:["وصل إعلان الوظيفة بنجاح. سيُراجع قبل نشره.","Your job posting was received and will be reviewed before publication."],
  candidate:["وصل ملف الباحث عن عمل بنجاح. سيُراجع قبل نشره.","Your job-seeker profile was received and will be reviewed before publication."]
 };
 const copy=descriptions[type]||["وصلت مساهمتك بنجاح. ستُراجع قبل نشرها في دليل حبيش.","Your contribution was received and will be reviewed before publication in Hubaish Guide."];
 return {message:"تم إرسال طرحك للمراجعة",description:copy[0],message_en:"Your submission was sent for review",description_en:copy[1]};
}
async function visitorMediaMultipart(req,env){
 if(!env.ADMINS)return json({error:"Visitor media store unavailable."},503);
 if(!env.MEDIA_BUCKET)return json({error:"مخزن الوسائط غير مفعّل حالياً.",code:"PRIVATE_MEDIA_STORAGE_REQUIRED"},503);
 if(!env.DB?.prepare)return json({error:"قاعدة بيانات مراجعة الوسائط غير متاحة."},503);
 const declared=Number(req.headers.get("Content-Length")||0);
 if(declared>22*1024*1024)return json({error:"حجم الملف يتجاوز الحد المسموح.",code:"MEDIA_TOO_LARGE"},413);
 let form;try{form=await req.formData()}catch{return json({error:"صيغة رفع الوسائط غير صالحة."},400)}
 const clean=(value,max)=>(typeof value==="string"?value:"").replace(/[\u0000-\u001F\u007F]/g," ").trim().slice(0,max);
 const file=form.get("attachment"),mediaType=clean(form.get("mediaType"),12),rawName=clean(form.get("name"),120),title=clean(form.get("title"),180),landmarkName=clean(form.get("landmarkName"),160),location=clean(form.get("location"),120),description=clean(form.get("body"),3000),rawSource=clean(form.get("source"),1000),photographer=clean(form.get("photographer"),120),license=clean(form.get("license"),40)||"CC BY 4.0";
 const name=rawName;
 const source=rawSource.replace(/(صاحب\s*الصورة\s*:\s*)(?:\.{2,}|…+|undefined|null)/gi,"$1غير محدد");
 if(clean(form.get("website"),100))return json({error:"تعذر التحقق من الطلب."},400);
 const allowed=mediaType==="video"?["video/mp4","video/webm"]:mediaType==="photo"?["image/jpeg","image/png","image/webp"]:[];
 const maxBytes=mediaType==="video"?20*1024*1024:10*1024*1024;
 if(!file||typeof file.arrayBuffer!=="function"||!allowed.includes(String(file.type||""))||!Number.isFinite(file.size)||file.size<=0)return json({error:"اختر صورة JPEG أو PNG أو WebP أو فيديو MP4 أو WebM صالحاً."},415);
 if(file.size>maxBytes)return json({error:mediaType==="video"?"الفيديو يجب ألا يتجاوز 20 ميغابايت.":"الصورة يجب ألا تتجاوز 10 ميغابايت.",code:"MEDIA_TOO_LARGE"},413);
 if(!isMeaningfulPersonName(name)||!title||!landmarkName||!location||!description||!isMeaningfulPersonName(photographer)||String(form.get("publishConsent")||"")!=="true")return json({error:"أدخل اسماً حقيقياً لصاحب الصورة والمصوّر، وأكمل العنوان والموقع والوصف وموافقة النشر."},400);
 const ip=String(req.headers.get("CF-Connecting-IP")||"unknown"),ipHash=b64u(await crypto.subtle.digest("SHA-256",enc(ip))),rateKey="visitor-media-rate:"+ipHash,rate=await env.ADMINS.get(rateKey,"json")||{count:0};
 if(Number(rate.count||0)>=6)return json({error:"تم بلوغ حد الإرسال اليومي. حاول غداً."},429);
 const id=crypto.randomUUID(),submittedAt=new Date().toISOString(),mimeType=String(file.type),extension=mimeType.split("/")[1].replace("jpeg","jpg"),fileName=clean(file.name,120)||("visitor-"+mediaType+"."+extension),key=visitorMediaKey(id);
 let objectStored=false,d1Stored=false;
 try{
  await env.MEDIA_BUCKET.put(key,file.stream(),{httpMetadata:{contentType:mimeType,contentDisposition:'inline; filename="'+fileName.replace(/["\\r\n]/g,"_")+'"'},customMetadata:{submissionId:id,photographer,location,mediaType,status:"pending"}});
  objectStored=true;
  const metadata={name,title,landmarkName,location,body:description,source,photographer,license,mediaType,fileName};
  await env.DB.prepare("INSERT INTO visitor_media_submissions (id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
   .bind(id,mediaType,"pending","r2","",key,mimeType,file.size,JSON.stringify(metadata),submittedAt).run();
  d1Stored=true;
  await env.ADMINS.put(rateKey,JSON.stringify({count:Number(rate.count||0)+1}),{expirationTtl:86400});
 }catch(error){
  if(d1Stored)await env.DB.prepare("DELETE FROM visitor_media_submissions WHERE id=?").bind(id).run().catch(()=>{});
  if(objectStored)await env.MEDIA_BUCKET.delete(key).catch(()=>{});
  return json({error:"تعذر حفظ الوسائط في R2 وقائمة مراجعة D1. لم يتم قبول الإرسال."},503);
 }
 return json({ok:true,id,status:"pending",mediaType,storage:"r2",...visitorMediaConfirmation(mediaType,title)},201);
}
async function visitorMediaResponse(req,env,attachment,isPublic=false){
 if(!attachment)return json({error:"Published media not found."},404);
 const headers={...cors(req,env),...SECURITY_HEADERS,"Content-Type":String(attachment.mimeType||"application/octet-stream"),"Accept-Ranges":"bytes","Cache-Control":isPublic?"public, max-age=3600":"private, no-store","Content-Disposition":"inline","Cross-Origin-Resource-Policy":"cross-origin"};
 if(attachment.storage==="imagekit"){
  const proxied=await mediaStorage.fetchPrivateMedia(env,attachment,req);
  if(!proxied.ok){
   const errorHeaders={...headers,"Cache-Control":"no-store","Content-Type":proxied.headers.get("Content-Type")||"application/json; charset=utf-8"};
   return new Response(proxied.body,{status:proxied.status,headers:errorHeaders});
  }
  const mediaHeaders={...headers};
  for(const name of ["Content-Length","Content-Range","Accept-Ranges","Last-Modified"]){const value=proxied.headers.get(name);if(value)mediaHeaders[name]=value}
  return new Response(proxied.body,{status:proxied.status,headers:mediaHeaders});
 }
 if(attachment.storage==="r2"){
  if(!env.MEDIA_BUCKET||!isVisitorMediaStorageKey(String(attachment.key||"").split("/").pop(),attachment.key))return json({error:"Media bucket path is not configured."},503);
  const head=await env.MEDIA_BUCKET.head(attachment.key);
  if(!head)return json({error:"Published media not found."},404);
  const total=Number(head.size)||0,range=req.method==="HEAD"?"":req.headers.get("Range")||"";
  if(head.httpEtag||head.etag)headers["ETag"]='"'+String(head.httpEtag||head.etag).replace(/^"|"$/g,"")+'"';
  headers["X-Content-Type-Options"]="nosniff";
  let offset=0,length=total,status=200;
  if(range){
   const match=range.match(/^bytes=(\d*)-(\d*)$/);
   if(!match)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+total,...headers}});
   if(match[1]===""&&match[2]!==""){length=Math.min(total,Number(match[2]));offset=Math.max(0,total-length)}
   else{offset=match[1]?Number(match[1]):0;const end=match[2]?Math.min(Number(match[2]),total-1):total-1;length=end-offset+1}
   if(!Number.isSafeInteger(offset)||!Number.isSafeInteger(length)||offset<0||length<=0||offset>=total||offset+length>total)return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+total,...headers}});
   status=206;headers["Content-Range"]="bytes "+offset+"-"+(offset+length-1)+"/"+total;
  }
  headers["Content-Type"]=String(attachment.mimeType||headers["Content-Type"]);
  headers["Content-Length"]=String(status===206?length:total);
  if(req.method==="HEAD")return new Response(null,{status,headers});
  const object=await env.MEDIA_BUCKET.get(attachment.key,status===206?{range:{offset,length}}:undefined);
  if(!object)return json({error:"Published media not found."},404);
  return new Response(object.body,{status,headers});
 }
 const match=String(attachment.dataUrl||"").match(/^data:((?:image\/(?:jpeg|png|webp))|(?:video\/(?:mp4|webm)));base64,([A-Za-z0-9+/]+={0,2})$/);
 if(!match||match[1]!==attachment.mimeType)return json({error:"Stored media is invalid."},415);
 const bytes=Uint8Array.from(atob(match[2]),ch=>ch.charCodeAt(0)),range=req.headers.get("Range")||"";
 if(range&&match[1].startsWith("video/")){
  const parsed=range.match(/^bytes=(\d*)-(\d*)$/);
  if(parsed){
   const start=parsed[1]?Number(parsed[1]):0,end=parsed[2]?Math.min(Number(parsed[2]),bytes.length-1):bytes.length-1;
   if(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&start<bytes.length){
    const part=bytes.slice(start,end+1);headers["Content-Range"]="bytes "+start+"-"+end+"/"+bytes.length;headers["Content-Length"]=String(part.length);return new Response(part,{status:206,headers});
   }
   return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+bytes.length,...headers}});
  }
 }
 headers["Content-Length"]=String(bytes.length);
 return new Response(bytes,{status:200,headers});
}
async function saveUser(env,user,password,req=null){
 const salt=random(16);await syncAdminIndex(env,user.username,"add",req);
 await env.ADMINS.put(UP+user.username,JSON.stringify({...user,sessionVersion:user.sessionVersion||sessionVersion(),hashIterations:ITER,salt:b64u(salt),passwordHash:await passHash(password,salt),updatedAt:new Date().toISOString()}));
}
async function log(env,event){const a=await env.ADMINS.get(AUDIT,"json")||[];a.unshift({at:new Date().toISOString(),...event});await env.ADMINS.put(AUDIT,JSON.stringify(a.slice(0,200)))}
function cors(req,env){
 const origin=req.headers.get("Origin")||"";
 const configured=String(env.ALLOWED_ORIGIN||"").split(",").map(x=>x.trim()).filter(x=>x&&x!=="*");
 const defaults=["https://baraagpt6-droid.github.io","https://localhost","capacitor://localhost","http://localhost"];
 const allowed=new Set([...defaults,...configured]);
 const permitted=!origin||allowed.has(origin);
 return {
  ...(origin&&permitted?{"Access-Control-Allow-Origin":origin}:{}),
  "Access-Control-Allow-Methods":"GET,POST,PUT,PATCH,DELETE,OPTIONS",
  "Access-Control-Allow-Headers":"Content-Type,Authorization,If-None-Match,X-Hubaish-App-Version,X-Hubaish-App-Code",
  "Access-Control-Expose-Headers":"ETag,X-Hubaish-Config-Version,X-Hubaish-Content-Version",
  "Access-Control-Max-Age":"86400",
  "Vary":"Origin"
 };
}
async function auth(req,env){const t=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,""),p=await check(t,env.SESSION_SECRET);if(!p?.sub)return null;const u=await getUser(env,p.sub);if(!u||u.disabled||u.role!==p.role||String(p.ver||"legacy")!==versionOf(u))return null;return {username:u.username,displayName:u.displayName,role:u.role}}
async function ghRead(env){const url="https://api.github.com/repos/"+OWNER+"/"+REPO+"/contents/"+FILE+"?ref="+BRANCH;const r=await fetch(url,{headers:{Authorization:"Bearer "+env.GITHUB_TOKEN,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","User-Agent":"Hubaish-CMS-Worker"}}),p=await r.json();if(!r.ok)throw Error("GitHub read failed: "+(p.message||r.status));const raw=atob(p.content.replace(/\s/g,"")),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0));return {sha:p.sha,data:JSON.parse(dec(bytes))}}
async function ghWrite(env,data,actor){const old=await ghRead(env),url="https://api.github.com/repos/"+OWNER+"/"+REPO+"/contents/"+FILE,content=b64bytes(enc(JSON.stringify(data,null,2)+"\n"));const r=await fetch(url,{method:"PUT",headers:{Authorization:"Bearer "+env.GITHUB_TOKEN,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json","User-Agent":"Hubaish-CMS-Worker"},body:JSON.stringify({message:"CMS: update live content by "+actor.username,content,sha:old.sha,branch:BRANCH,committer:{name:"Hubaish CMS — "+(actor.displayName||actor.username),email:"41898282+github-actions[bot]@users.noreply.github.com"}})}),p=await r.json();if(!r.ok)throw Error("GitHub write failed: "+(p.message||r.status));return p}
function notificationKind(collection,row){
 if(collection==="landmarks"){
  if(row?.media_type==="video"||row?.video_url)return {kind:"video",label:"فيديو جديد",targetKind:"gallery"};
  if(row?.image_url)return {kind:"photo",label:"صورة جديدة",targetKind:"gallery"};
  return {kind:"landmark",label:"معلم جديد",targetKind:"landmark"};
 }
 if(collection==="historyEvents")return {kind:"history",label:"محطة تاريخية جديدة",targetKind:"history"};
 if(collection==="historicalFigures")return {kind:"figure",label:"شخصية جديدة",targetKind:"knowledge"};
 if(collection==="subDistrictUpdates"||collection==="subDistricts")return {kind:"district",label:"معلومة جغرافية جديدة",targetKind:"district"};
 if(collection==="communityLinks")return {kind:"community",label:"إضافة مجتمعية جديدة",targetKind:"community"};
 return {kind:"update",label:"إضافة جديدة",targetKind:"community"};
}
async function recordPublishedUpdate(env,details){
 if(!env.ADMINS)return false;
 const kind=String(details?.kind||"update").slice(0,32);
 const targetId=String(details?.targetId||"").slice(0,120);
 const updateKey=String(details?.updateKey||kind+":"+targetId).slice(0,180);
 const feed=await env.ADMINS.get(UPDATES_KEY,"json")||{schemaVersion:1,items:[]};
 const items=Array.isArray(feed.items)?feed.items:[];
 if(updateKey&&items.some(item=>item.updateKey===updateKey))return false;
 const item={
  id:crypto.randomUUID(),
  updateKey,
  title:String(details?.title||"إضافة جديدة في دليل حبيش").replace(/[\u0000-\u001F\u007F]/g," ").trim().slice(0,180),
  kind,
  label:String(details?.label||"إضافة جديدة").slice(0,80),
  targetId,
  targetKind:String(details?.targetKind||"community").slice(0,32),
  publishedAt:new Date().toISOString()
 };
 const next=[item,...items].slice(0,30);
 await env.ADMINS.put(UPDATES_KEY,JSON.stringify({schemaVersion:1,latestUpdateId:item.id,updatedAt:item.publishedAt,items:next}));
 return true;
}
async function publishLiveContent(env,data,previousOverride=null){
 if(!env.ADMINS)return false;
 const previous=previousOverride||await env.ADMINS.get(LIVE_KEY,"json");
 const snapshot={...data,schemaVersion:1,updatedAt:data.updatedAt||new Date().toISOString()};
 await env.ADMINS.put(LIVE_KEY,JSON.stringify(snapshot));
 if(previous&&previous.schemaVersion===1){
  const collections=["landmarks","historyEvents","subDistrictUpdates","subDistricts","historicalFigures","communityLinks"];
  const updates=[];
  for(const collection of collections){
   const before=new Set((Array.isArray(previous[collection])?previous[collection]:[]).map(row=>String(row?.id||"")).filter(Boolean));
   for(const row of Array.isArray(snapshot[collection])?snapshot[collection]:[]){
    const id=String(row?.id||"");
    if(!id||before.has(id))continue;
    const meta=notificationKind(collection,row);
    updates.push({kind:meta.kind,label:meta.label,targetKind:meta.targetKind,targetId:id,title:row.title_ar||row.image_title_ar||row.name_ar||row.district_name_ar||id,updateKey:meta.kind+":"+id});
   }
  }
  for(const item of updates.slice(-20))await recordPublishedUpdate(env,item);
 }
 return true;
}
function visitorGalleryItemId(id,mediaType){
 return "visitor-"+(String(mediaType||"")==="video"?"video-":"photo-")+String(id||"").replace(/-/g,"").slice(0,18);
}
function visitorMediaIdFromUrl(value){
 try{
  const url=new URL(String(value||""),"https://hubaish.invalid");
  return url.searchParams.get("id")||"";
 }catch{return ""}
}
async function readVisitorMediaTombstones(env){
 if(!env.DB?.prepare)return [];
 const statement=env.DB.prepare("SELECT gallery_item_id,media_id,media_url FROM visitor_media_tombstones");
 if(typeof statement?.all!=="function")return [];
 const result=await statement.all();
 return Array.isArray(result?.results)?result.results:[];
}
async function readLiveContent(env){
 let snapshot=env.ADMINS?await env.ADMINS.get(LIVE_KEY,"json"):null;
 if(!snapshot||snapshot.schemaVersion!==1){
  snapshot=(await ghRead(env)).data;
  const keys=["landmarks","historyEvents","subDistrictUpdates","subDistricts","historicalFigures","communityLinks"];
  if(!snapshot||snapshot.schemaVersion!==1||!keys.every(key=>Array.isArray(snapshot[key])))throw Error("Live content schema is invalid.");
  if(env.ADMINS)await env.ADMINS.put(LIVE_KEY,JSON.stringify(snapshot));
 }
 const tombstones=await readVisitorMediaTombstones(env);
 if(tombstones.length){
  const galleryIds=new Set(tombstones.map(row=>String(row.gallery_item_id||"")).filter(Boolean));
  const mediaIds=new Set(tombstones.map(row=>String(row.media_id||"")).filter(Boolean));
  snapshot={...snapshot,landmarks:snapshot.landmarks.filter(item=>{
   if(galleryIds.has(String(item.id||"")))return false;
   const mediaIdsInRecord=[item.image_url,item.video_url,item.image_source_url,item.source_url].map(visitorMediaIdFromUrl).filter(Boolean);
   return !mediaIdsInRecord.some(id=>mediaIds.has(id));
  })};
 }
 return snapshot;
}
async function healthKV(env){
 if(!env.ADMINS)throw Error("ADMINS binding missing.");
 const key="healthcheck:"+b64u(random(16));let created=false;
 try{
  await env.ADMINS.put(key,"ok",{expirationTtl:60});created=true;
  const value=await env.ADMINS.get(key);
  if(value!=="ok")throw Error("KV read-back failed.");
 }finally{if(created)await env.ADMINS.delete(key)}
}
async function healthGitHub(env){
 if(!env.GITHUB_TOKEN)throw Error("GITHUB_TOKEN missing.");
 const result=await ghRead(env),data=result.data;
 const keys=["landmarks","historyEvents","subDistrictUpdates","subDistricts","historicalFigures","communityLinks"];
 if(!data||data.schemaVersion!==1||!keys.every(key=>Array.isArray(data[key])))throw Error("GitHub CMS JSON schema is invalid.");
}
async function healthSession(env){
 if(typeof env.SESSION_SECRET!=="string"||new TextEncoder().encode(env.SESSION_SECRET).length<32)throw Error("SESSION_SECRET must contain at least 32 bytes.");
 await hkey(env.SESSION_SECRET);
}
async function healthD1(env){
 if(!env.DB?.prepare)throw Error("D1 binding missing.");
 const result=await env.DB.prepare("SELECT 1 AS ok").first();
 if(Number(result?.ok)!==1)throw Error("D1 query health check failed.");
}
async function healthR2(env){
 if(!env.MEDIA_BUCKET?.list)throw Error("R2 bucket binding missing.");
 const result=await env.MEDIA_BUCKET.list({limit:1});
 if(!result||!Array.isArray(result.objects))throw Error("R2 list health check failed.");
}
async function healthAdminIndicators(env){
 if(!env.ADMINS)return {kvIndexReadOk:false,adminIndexStateReadOk:false,kvListOk:null,adminIndexReady:false,adminIndexIssue:"ADMINS_BINDING_MISSING"};
 const [indexResult,stateResult]=await Promise.allSettled([env.ADMINS.get(ADMIN_INDEX_KEY,"json"),env.ADMINS.get(ADMIN_INDEX_STATE_KEY,"json")]);
 const state=stateResult.status==="fulfilled"?stateResult.value:null;
 const indexValue=indexResult.status==="fulfilled"?indexResult.value:null;
 const index=normalizeAdminIndex(indexValue);
 const stateIssue=ADMIN_INDEX_ISSUES.has(state?.migrationIssue)?state.migrationIssue:null;
 const indexIssue=ADMIN_INDEX_ISSUES.has(index?.migrationIssue)?index.migrationIssue:null;
 let issue=index?.complete?indexIssue:(stateIssue||indexIssue);
 if(indexResult.status!=="fulfilled")issue="ADMIN_INDEX_READ_FAILED";
 else if(!issue&&stateResult.status!=="fulfilled")issue="ADMIN_INDEX_STATE_READ_FAILED";
 else if(!issue&&indexValue===null)issue="ADMIN_INDEX_MISSING";
 else if(!issue&&!index)issue="ADMIN_INDEX_INVALID";
 else if(!issue&&!index.complete)issue="ADMIN_INDEX_INCOMPLETE";
 const kvListOk=index?.complete&&typeof index.kvListOk==="boolean"?index.kvListOk:(typeof state?.kvListOk==="boolean"?state.kvListOk:(typeof index?.kvListOk==="boolean"?index.kvListOk:null));
 const checkedAt=state?.kvListCheckedAt||index?.kvListCheckedAt||null;
 const checkedTimestamp=checkedAt?Date.parse(checkedAt):NaN;
 const hasHistoricalResult=typeof kvListOk==="boolean";
 const kvListStale=hasHistoricalResult&&(!Number.isFinite(checkedTimestamp)||Date.now()-checkedTimestamp>6*60*60*1000);
 return {kvIndexReadOk:indexResult.status==="fulfilled",adminIndexStateReadOk:stateResult.status==="fulfilled",kvListOk:kvListStale?null:kvListOk,kvListStale,kvListCheckedAt:checkedAt,adminIndexReady:!!index?.complete,adminIndexIssue:issue};
}
async function healthStatus(env){
 const run=async fn=>{try{await fn();return {ok:true}}catch(error){return {ok:false,error:String(error?.message||"check failed").slice(0,180)}}};
 const checks={kv:await run(()=>healthKV(env)),d1:await run(()=>healthD1(env)),r2:await run(()=>healthR2(env)),githubContentsRead:await run(()=>healthGitHub(env)),sessionSecret:await run(()=>healthSession(env))};
 const indicators=await healthAdminIndicators(env),ok=Object.values(checks).every(check=>check.ok);
 const status=ok&&indicators.adminIndexReady&&indicators.adminIndexStateReadOk?"healthy":"degraded";
 return json({ok,status,checks,kvGetOk:checks.kv.ok,d1Configured:!!env.DB?.prepare,r2Configured:!!env.MEDIA_BUCKET?.list,d1Ok:checks.d1.ok,r2Ok:checks.r2.ok,kvIndexReadOk:indicators.kvIndexReadOk,adminIndexStateReadOk:indicators.adminIndexStateReadOk,kvListOk:indicators.kvListOk,kvListStale:indicators.kvListStale===true,kvListCheckedAt:indicators.kvListCheckedAt||null,adminIndexReady:indicators.adminIndexReady,adminIndexIssue:indicators.adminIndexIssue||null,bootstrapKeyConfigured:!!env.BOOTSTRAP_KEY,checkedAt:new Date().toISOString()},ok?200:503);
}

function yemenDate(now=new Date()){return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Aden",year:"numeric",month:"2-digit",day:"2-digit"}).format(now)}
function safeDateInYemen(now=new Date()){
 const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Aden",day:"2-digit",month:"2-digit",year:"numeric"}).formatToParts(now);
 const part=type=>parts.find(item=>item.type===type)?.value||"";
 return [part("day"),part("month"),part("year")].join("-");
}
async function externalFetchJson(url,options={}){
 const signal=typeof AbortSignal!=="undefined"&&typeof AbortSignal.timeout==="function"?AbortSignal.timeout(12000):undefined;
 const response=await fetch(url,{...options,...(signal?{signal}:{})});
 if(!response.ok)throw new Error("Upstream HTTP "+response.status);
 const payload=await response.json();
 if(!payload||typeof payload!=="object")throw new Error("Upstream JSON payload is invalid.");
 return payload;
}
async function externalFetchText(url,options={}){
 const signal=typeof AbortSignal!=="undefined"&&typeof AbortSignal.timeout==="function"?AbortSignal.timeout(12000):undefined;
 const response=await fetch(url,{...options,...(signal?{signal}:{})});
 if(!response.ok)throw new Error("Upstream HTTP "+response.status);
 const payload=await response.text();
 if(typeof payload!=="string"||!payload.trim()||payload.length>250000)throw new Error("Upstream text payload is invalid or oversized.");
 return payload.replace(/^\uFEFF/,"");
}
function parseCsvRows(input){
 const source=String(input||"").replace(/^\uFEFF/,""),rows=[];let row=[],field="",quoted=false;
 for(let i=0;i<source.length;i++){
  const char=source[i];
  if(quoted){
   if(char==='"'&&source[i+1]==='"'){field+='"';i++;}
   else if(char==='"')quoted=false;
   else field+=char;
  }else if(char==='"'&&field.length===0)quoted=true;
  else if(char===","){row.push(field);field="";}
  else if(char==="\n"){row.push(field.replace(/\r$/,""));if(row.some(value=>value.trim()))rows.push(row);row=[];field="";}
  else field+=char;
 }
 if(field.length||row.length){row.push(field.replace(/\r$/,""));if(row.some(value=>value.trim()))rows.push(row);}
 return rows;
}
function parseBancaItaliaReferenceRates(csv,now=Date.now()){
 const rows=parseCsvRows(csv);if(rows.length<3)return null;
 const header=rows.shift().map(value=>value.trim()),index=name=>header.indexOf(name);
 const required=["ISO Code","US dollar","Rate convention against Dollar","Reference date (CET)"];
 if(required.some(name=>index(name)<0))return null;
 const byCode=new Map(rows.map(row=>[String(row[index("ISO Code")]||"").trim().toUpperCase(),row]));
 const euro=byCode.get("EUR"),tryRow=byCode.get("TRY");if(!euro||!tryRow)return null;
 const value=row=>Number(String(row[index("US dollar")]||"").replace(/,/g,"."));
 const convention=row=>String(row[index("Rate convention against Dollar")]||"").trim().toLowerCase();
 const eur=value(euro),tryRate=value(tryRow),date=String(euro[index("Reference date (CET)")]||"").trim(),tryDate=String(tryRow[index("Reference date (CET)")]||"").trim();
 if(!Number.isFinite(eur)||eur<=0||!Number.isFinite(tryRate)||tryRate<=0||date!==tryDate)return null;
 if(convention(euro)!=="foreign currency amount for 1 dollar."||convention(tryRow)!=="foreign currency amount for 1 dollar.")return null;
 const day=Date.parse(date+"T12:00:00Z"),age=now-day;
 if(!Number.isFinite(day)||age< -24*60*60*1000||age>7*24*60*60*1000)return null;
 return {base:"USD",rates:{eur,try:tryRate},date,source:"Banca d’Italia",sourceUrl:"https://tassidicambio.bancaditalia.it/terzevalute-wf-web/rest/v1.0/latestRates?lang=en",referenceConvention:"Foreign currency amount for 1 USD",disclaimer:"Indicative daily reference rates; publication may lag the reference date."};
}
async function putExternalSnapshot(env,key,payload){
 if(!env.ADMINS)throw new Error("External snapshot KV is unavailable.");
 await env.ADMINS.put(key,JSON.stringify({...payload,updatedAt:new Date().toISOString()}),{expirationTtl:60*60*72});
}
async function refreshWeather(env){
 const url=new URL("https://api.open-meteo.com/v1/forecast");
 url.search=new URLSearchParams({
  latitude:"14.1167",longitude:"44.1333",
  current:"temperature_2m,relative_humidity_2m,weather_code",
  daily:"temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset",
  forecast_days:"1",timezone:"Asia/Aden"
 }).toString();
 const data=await externalFetchJson(url.href,{headers:{Accept:"application/json"}});
 if(!data.current||!data.daily||!Array.isArray(data.daily.time)||!data.daily.time.length)throw new Error("Open-Meteo returned an incomplete forecast.");
 await putExternalSnapshot(env,EXTERNAL_WEATHER_KEY,{schemaVersion:1,current:data.current,daily:data.daily,date:data.daily.time[0],timezone:data.timezone||"Asia/Aden",source:"Open-Meteo",sourceUrl:"https://open-meteo.com/"});
}
async function refreshPrayerTimes(env){
 const url=new URL("https://api.aladhan.com/v1/timings/"+safeDateInYemen());
 url.search=new URLSearchParams({latitude:"14.1167",longitude:"44.0833",method:"3",school:"0",timezonestring:"Asia/Aden"}).toString();
 const response=await externalFetchJson(url.href,{headers:{Accept:"application/json"}});
 const timings=response?.data?.timings;
 if(Number(response?.code)!==200||!timings||!["Fajr","Dhuhr","Asr","Maghrib","Isha"].every(key=>typeof timings[key]==="string"))throw new Error("Aladhan returned incomplete prayer times.");
 await putExternalSnapshot(env,EXTERNAL_PRAYER_KEY,{schemaVersion:1,timings,date:response.data.date?.gregorian?.date||yemenDate(),calculationMethod:3,calculationMethodName:"Muslim World League",school:0,source:"Aladhan",sourceUrl:"https://aladhan.com/prayer-times-api"});
}
async function refreshExchangeRates(env){
 const urls=[
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json",
  "https://latest.currency-api.pages.dev/v1/currencies/usd.json"
 ];
 let data=null,lastError=null;
 for(const url of urls){try{data=await externalFetchJson(url,{headers:{Accept:"application/json"}});break;}catch(error){lastError=error;}}
 if(!data)throw lastError||new Error("Currency sources unavailable.");
 const usd=data.usd||{},usdToYer=Number(usd.yer),usdToSar=Number(usd.sar);
 if(!Number.isFinite(usdToYer)||usdToYer<=0||!Number.isFinite(usdToSar)||usdToSar<=0)throw new Error("Currency response is missing USD, YER or SAR rates.");
 const rates={yer:{usd:1/usdToYer,sar:usdToSar/usdToYer},usd:{}};
 const usdToEur=Number(usd.eur),usdToTry=Number(usd.try);
 if(Number.isFinite(usdToEur)&&usdToEur>0)rates.usd.eur=usdToEur;
 if(Number.isFinite(usdToTry)&&usdToTry>0)rates.usd.try=usdToTry;
 let referenceRates=null;
 try{
  const csv=await externalFetchText("https://tassidicambio.bancaditalia.it/terzevalute-wf-web/rest/v1.0/latestRates?lang=en",{headers:{Accept:"text/csv"}});
  referenceRates=parseBancaItaliaReferenceRates(csv);
  if(referenceRates){rates.usd.eur=referenceRates.rates.eur;rates.usd.try=referenceRates.rates.try;}
 }catch{}
 let history=[];
 try{const previous=await env.ADMINS.get(EXTERNAL_RATES_KEY,"json");if(Array.isArray(previous?.history))history=previous.history;}catch{}
 const date=String(data.date||yemenDate());
 const point={date,yerPerUsd:1/rates.yer.usd,yerPerSar:1/rates.yer.sar,source:"Fawazahmed0 Currency API"};
 history=history.filter(item=>item?.date!==date).concat(point).sort((a,b)=>String(a.date).localeCompare(String(b.date))).slice(-30);
 await putExternalSnapshot(env,EXTERNAL_RATES_KEY,{schemaVersion:1,base:"USD",rates,history,date,source:"Fawazahmed0 Currency API",sourceUrl:"https://github.com/fawazahmed0/exchange-api",referenceRates});
}
function validLocalMarketRate(market,currency,value){
 if(!value||!Number.isFinite(Number(value.buy))||!Number.isFinite(Number(value.sell)))return false;
 const buy=Number(value.buy),sell=Number(value.sell);
 const ranges={sanaa:{USD:[200,1500],SAR:[50,400]},aden:{USD:[700,5000],SAR:[150,1200]}};
 const bounds=ranges[market]?.[currency];
 return !!bounds&&buy>=bounds[0]&&sell<=bounds[1]&&sell>buy&&((sell-buy)/buy)<=0.08;
}
function normalizeYemenTimestamp(value){
 const raw=String(value||"").trim();
 if(!raw)return null;
 const parsed=Date.parse(raw);
 if(Number.isFinite(parsed))return new Date(parsed).toISOString();
 const match=raw.match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
 if(!match)return null;
 const [,year,month,day,hour,minute,second]=match;
 const timestamp=Date.UTC(Number(year),Number(month)-1,Number(day),Number(hour)-3,Number(minute),Number(second||0));
 return Number.isFinite(timestamp)?new Date(timestamp).toISOString():null;
}
function validateLocalMarketPayload(market,payload){
 const entry=payload?.data?.[market],items=entry?.items;
 if(payload?.status!=="success"||!items)return null;
 const normalizedRate=item=>{
  const priceUpdatedAt=normalizeYemenTimestamp(item?.updated_at_iso||item?.updated_at||payload.last_price_change_iso||payload.last_price_change);
  const verifiedAt=normalizeYemenTimestamp(item?.last_verified_at_iso||item?.last_verified_at||payload.last_verified_at_iso||payload.last_verified_at||payload.last_sync_iso||payload.last_sync);
  const updatedAt=verifiedAt||priceUpdatedAt;
  return {
   buy:Number(item?.buy),
   sell:Number(item?.sell),
   updatedAt,
   priceUpdatedAt,
   verifiedAt,
   sourceUrl:String(item?.canonical_url||"")
  };
 };
 const rates={USD:normalizedRate(items.usd),SAR:normalizedRate(items.sar)};
 if(!validLocalMarketRate(market,"USD",rates.USD)||!validLocalMarketRate(market,"SAR",rates.SAR))return null;
 if(!rates.USD.updatedAt||!rates.SAR.updatedAt)return null;
 return {
  name:market==="sanaa"?"صنعاء / إب":"عدن",
  edition:String(entry.edition||"").slice(0,80),
  referenceCode:market==="sanaa"?"YER-S":"YER-A",
  rates
 };
}
function sourceUpdatedAtFromMarkets(markets){
 const timestamps=[];
 for(const market of Object.values(markets||{})){
  for(const currency of ["USD","SAR"]){
   const stamp=Date.parse(market?.rates?.[currency]?.updatedAt||"");
   if(Number.isFinite(stamp))timestamps.push(stamp);
  }
 }
 return timestamps.length?new Date(Math.min(...timestamps)).toISOString():null;
}
function htmlToPlainText(value){
 return String(value||"")
  .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi," ")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi," ")
  .replace(/<[^>]+>/g," ")
  .replace(/&nbsp;|&#160;/gi," ")
  .replace(/&amp;/gi,"&").replace(/&quot;/gi,'"')
  .replace(/&#39;|&apos;/gi,"'")
  .replace(/&(?:#\d+|[a-z]+);/gi," ")
  .replace(/\s+/g," ").trim();
}
function parseSarfYemenRates(html){
 const dateMatch=String(html||"").match(/<time\b[^>]*datetime=["'](\d{4}-\d{2}-\d{2})["']/i);
 const sourceDate=dateMatch?.[1]||"";
 if(!/^\d{4}-\d{2}-\d{2}$/.test(sourceDate))throw new Error("SARF fallback report date is missing.");
 const sourceUpdatedAt=normalizeYemenTimestamp(sourceDate+"T00:00:00+03:00");
 if(!sourceUpdatedAt)throw new Error("SARF fallback report date is invalid.");
 const markets={};
 const rows=[...String(html||"").matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
 for(const match of rows){
  const cells=[...match[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(cell=>htmlToPlainText(cell[1]));
  if(cells.length<5)continue;
  const label=String(cells[0]||"").toLowerCase();
  const market=/\baden\b/.test(label)?"aden":/sana['’]?a/.test(label)?"sanaa":null;
  if(!market)continue;
  const values=cells.slice(1).flatMap(cell=>String(cell).match(/(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g)||[]).map(value=>Number(value.replace(/,/g,"")));
  if(values.length<4)continue;
  const rate=(buy,sell)=>({buy,sell,updatedAt:sourceUpdatedAt,priceUpdatedAt:sourceUpdatedAt,verifiedAt:null});
  const rates={USD:rate(values[0],values[1]),SAR:rate(values[2],values[3])};
  if(!validLocalMarketRate(market,"USD",rates.USD)||!validLocalMarketRate(market,"SAR",rates.SAR))continue;
  markets[market]={name:market==="sanaa"?"صنعاء / إب":"عدن",edition:"تقرير يومي من SARF",referenceCode:market==="sanaa"?"YER-S":"YER-A",rates};
 }
 if(!markets.sanaa||!markets.aden)throw new Error("SARF fallback does not include valid USD and SAR rates for both markets.");
 return {sourceDate,sourceUpdatedAt,markets};
}
async function refreshYemenMarketRatesFallback(env,primaryError){
 const sourceUrl="https://sarfrates.com/yemen";
 const signal=typeof AbortSignal!=="undefined"&&typeof AbortSignal.timeout==="function"?AbortSignal.timeout(12000):undefined;
 const response=await fetch(sourceUrl,{headers:{Accept:"text/html,application/xhtml+xml"},...(signal?{signal}:{})});
 if(!response.ok)throw new Error("SARF fallback returned HTTP "+response.status+".");
 const html=await response.text();
 if(html.length>600000)throw new Error("SARF fallback response exceeds the allowed size.");
 const parsed=parseSarfYemenRates(html),now=new Date().toISOString();
 const snapshot={
  schemaVersion:1,
  source:"SARF — المركز اليمني للدراسات الاقتصادية",
  sourceUrl,
  sourceApiUrl:LOCAL_MARKET_RATES_SOURCE,
  sourceDate:parsed.sourceDate,
  sourceUpdatedAt:parsed.sourceUpdatedAt,
  updatedAt:now,
  fallback:true,
  fallbackReason:String(primaryError?.message||"Primary source unavailable").replace(/[\r\n\t]/g," ").slice(0,160),
  markets:parsed.markets
 };
 snapshot.storage=await persistLocalMarketRates(env,snapshot);
 return snapshot;
}
async function refreshYemenMarketRates(env){
 try{
  const markets={};
  for(const market of ["sanaa","aden"]){
   const url=new URL(LOCAL_MARKET_RATES_SOURCE);
   url.search=new URLSearchParams({market,type:"currency",instrument:"usd,sar"}).toString();
   const payload=await externalFetchJson(url.href,{headers:{Accept:"application/json"}});
   const normalized=validateLocalMarketPayload(market,payload);
   if(!normalized)throw new Error("Primary Yemen market source failed validation for "+market+".");
   markets[market]=normalized;
  }
  const sourceUpdatedAt=sourceUpdatedAtFromMarkets(markets);
  if(!sourceUpdatedAt)throw new Error("Primary Yemen market source did not provide verified timestamps.");
  const now=new Date().toISOString();
  const snapshot={
   schemaVersion:1,
   source:"الريال اليمني اليوم",
   sourceUrl:"https://ye-rial.com/currencies/",
   sourceApiUrl:LOCAL_MARKET_RATES_SOURCE,
   sourceUpdatedAt,
   sourceDate:sourceUpdatedAt.slice(0,10),
   updatedAt:now,
   fallback:false,
   markets
  };
  snapshot.storage=await persistLocalMarketRates(env,snapshot);
  return snapshot;
 }catch(primaryError){
  try{return await refreshYemenMarketRatesFallback(env,primaryError)}
  catch(fallbackError){
   throw new Error("Primary Yemen rates source failed; SARF fallback failed: "+String(fallbackError?.message||"unknown error").slice(0,160));
  }
 }
}
async function getLocalMarketRates(env){
 let kvSnapshot=null,d1Snapshot=null;
 if(env.ADMINS){try{kvSnapshot=await readExternalSnapshot(env,LOCAL_MARKET_RATES_KEY)}catch{}}
 if(env.DB?.prepare){
  try{
   const result=await env.DB.prepare("SELECT data_json FROM daily_market_rates WHERE id=? LIMIT 1").bind("local-market").all();
   const raw=result?.results?.[0]?.data_json;
   if(raw)d1Snapshot=JSON.parse(raw);
  }catch{}
 }
 const kvTime=Date.parse(kvSnapshot?.updatedAt||""),d1Time=Date.parse(d1Snapshot?.updatedAt||"");
 const stored=Number.isFinite(d1Time)&&(!Number.isFinite(kvTime)||d1Time>kvTime)?d1Snapshot:kvSnapshot||d1Snapshot;
 if(!stored?.markets?.sanaa?.rates?.USD||!stored?.markets?.sanaa?.rates?.SAR||!stored?.markets?.aden?.rates?.USD||!stored?.markets?.aden?.rates?.SAR)return null;
 return {...stored,sourceUpdatedAt:sourceUpdatedAtFromMarkets(stored.markets)||stored.sourceUpdatedAt||null,storage:{d1:!!d1Snapshot,kv:!!kvSnapshot}};
}
async function persistLocalMarketRates(env,snapshot){
 if(!env.DB?.prepare)throw new Error("D1 binding is unavailable.");
 if(!env.ADMINS)throw new Error("Production ADMINS KV binding is unavailable.");
 const sourceUpdatedAt=String(snapshot.sourceUpdatedAt||"");
 const sourceDate=String(snapshot.sourceDate||sourceUpdatedAt.slice(0,10));
 const age=sourceUpdatedAt?Date.now()-Date.parse(sourceUpdatedAt):NaN;
 if(!sourceDate||!Number.isFinite(age)||age<0)throw new Error("Market source timestamp is missing or invalid.");
 const status=age<=24*60*60*1000?"fresh":"stale";
 await env.DB.prepare("INSERT INTO daily_market_rates(id,source_name,source_url,source_date,fetched_at,status,data_json) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET source_name=excluded.source_name,source_url=excluded.source_url,source_date=excluded.source_date,fetched_at=excluded.fetched_at,status=excluded.status,data_json=excluded.data_json")
  .bind("local-market",String(snapshot.source||"أسعار السوق اليمني"),String(snapshot.sourceUrl||""),sourceDate,String(snapshot.updatedAt||new Date().toISOString()),status,JSON.stringify(snapshot)).run();
 try{await env.ADMINS.put(LOCAL_MARKET_RATES_KEY,JSON.stringify(snapshot),{expirationTtl:60*60*24*30})}
 catch{const error=new Error("D1 was updated, but KV synchronization failed.");error.d1Stored=true;error.kvStored=false;throw error}
 return {d1:true,kv:true};
}
async function refreshYemenMarketRatesIfStale(env){
 const stored=await getLocalMarketRates(env);
 const stamp=Date.parse(stored?.sourceUpdatedAt||sourceUpdatedAtFromMarkets(stored?.markets)||"");
 const age=Date.now()-stamp;
 if(stored&&Number.isFinite(age)&&age>=0&&age<=24*60*60*1000)return {skipped:true,reason:"fresh"};
 if(!env.ADMINS?.get||!env.ADMINS?.put)return {skipped:true,reason:"storage_unavailable"};
 let current=null;
 try{current=await env.ADMINS.get(LOCAL_MARKET_RATES_LOCK_KEY,"json")}catch{}
 const attemptedAt=Date.parse(current?.attemptedAt||"");
 if(Number.isFinite(attemptedAt)&&Date.now()-attemptedAt<10*60*1000)return {skipped:true,reason:"refresh_in_progress"};
 await env.ADMINS.put(LOCAL_MARKET_RATES_LOCK_KEY,JSON.stringify({attemptedAt:new Date().toISOString(),status:"running"}),{expirationTtl:600});
 try{
  const snapshot=await refreshYemenMarketRates(env);
  await env.ADMINS.delete(LOCAL_MARKET_RATES_LOCK_KEY).catch(()=>{});
  return {ok:true,fallback:snapshot.fallback===true,sourceUpdatedAt:snapshot.sourceUpdatedAt};
 }catch(error){
  try{await env.ADMINS.put(LOCAL_MARKET_RATES_LOCK_KEY,JSON.stringify({attemptedAt:new Date().toISOString(),status:"failed",error:String(error?.message||"refresh failed").slice(0,180)}),{expirationTtl:600})}catch{}
  throw error;
 }
}
async function getManualDailyRatesSnapshot(env){
 let kvSnapshot=null,d1Snapshot=null;
 if(env.ADMINS){try{kvSnapshot=await env.ADMINS.get(DAILY_RATES_KEY,"json")}catch{}}
 if(env.DB?.prepare){
  try{
   const result=await env.DB.prepare("SELECT data_json FROM daily_market_rates WHERE id=? LIMIT 1").bind("manual").all();
   const raw=result?.results?.[0]?.data_json;
   if(raw)d1Snapshot=JSON.parse(raw);
  }catch{}
 }
 const kvTime=Date.parse(kvSnapshot?.updatedAt||""),d1Time=Date.parse(d1Snapshot?.updatedAt||"");
 const latest=Number.isFinite(d1Time)&&(!Number.isFinite(kvTime)||d1Time>kvTime)?d1Snapshot:kvSnapshot||d1Snapshot;
 return latest?{...latest,storage:{d1:!!d1Snapshot,kv:!!kvSnapshot}}:null;
}
async function refreshReliefWeb(env){
 const approvedAppname=String(env.RELIEFWEB_APPNAME||"").trim();
 if(!/^[A-Za-z0-9][A-Za-z0-9_-]{2,79}$/.test(approvedAppname))throw new Error("ReliefWeb approved appname is not configured.");
 const url=new URL("https://api.reliefweb.int/v2/reports");
 const params=new URLSearchParams({appname:approvedAppname,limit:"8","sort[]":"date:desc","filter[field]":"country.iso3","filter[value]":"YEM"});
 for(const field of ["title","date","source","url","country"])params.append("fields[include][]",field);
 url.search=params.toString();
 const payload=await externalFetchJson(url.href,{headers:{Accept:"application/json"}});
 if(!Array.isArray(payload.data))throw new Error("ReliefWeb returned an invalid reports collection.");
 const items=payload.data.slice(0,8).map(item=>{
  const fields=item?.fields||{},sources=Array.isArray(fields.source)?fields.source:[];
  let target="";try{const candidate=new URL(String(fields.url||""));if(candidate.protocol==="https:"&&candidate.hostname==="reliefweb.int")target=candidate.href;}catch{}
  return {id:String(item.id||""),title:String(fields.title||"").trim().slice(0,220),date:fields.date?.created||fields.date?.original||"",source:String(sources[0]?.name||"ReliefWeb partner").slice(0,120),url:target};
 }).filter(item=>item.id&&item.title&&item.url);
 await putExternalSnapshot(env,EXTERNAL_RELIEFWEB_KEY,{schemaVersion:1,items,source:"ReliefWeb API",sourceUrl:"https://reliefweb.int/"});
}
async function refreshExternalSources(env){
 const jobs=[
  ["Open-Meteo",()=>refreshWeather(env)],
  ["Aladhan",()=>refreshPrayerTimes(env)],
  ["Fawazahmed0",()=>refreshExchangeRates(env)],
  ["البنك المركزي اليمني — أسعار يومية",()=>refreshOfficialDailyRates(env)],
  ["Yemen local market rates",()=>refreshYemenMarketRates(env)],
  ["ReliefWeb",()=>refreshReliefWeb(env)]
 ];
 const results=await Promise.allSettled(jobs.map(([,run])=>run()));
 return results.map((result,index)=>({source:jobs[index][0],ok:result.status==="fulfilled",error:result.status==="rejected"?"refresh_failed":null}));
}
async function readExternalSnapshot(env,key){
 if(!env.ADMINS)return null;
 try{return await env.ADMINS.get(key,"json");}catch{return null;}
}
function externalSnapshotStatus(snapshot){
 if(!snapshot?.updatedAt)return "pending_initial_sync";
 const age=Date.now()-Date.parse(snapshot.updatedAt);
 return Number.isFinite(age)&&age<=12*60*60*1000?"live_cached":"stale_cache";
}


const WIN_WIN_DISTRICTS = new Set([
 "الناحية","بني شبيب","قحزة","العارضة","المشيرق","الصدر","ربع ظلمة","كومان","شباع","الوطئة","الدارحي","جبل عميقة","الجعافرة","التفادي","بني معين","صائر","بني الضاحتين","جبل خضراء","السلق","الفراعى","وادي المعقاب","تقيل العقاب"
]);
const DIRECT_REQUEST_PREFIX="direct-request:",DIRECT_WALLET_PREFIX="direct-wallet:",GOLD_PARTNER_PREFIX="gold-partner:";
const DIRECT_REQUEST_CATEGORIES=new Set(["craft","delivery","book","general"]);
const WIN_WIN_UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const WIN_WIN_UNSAFE=/(?:<|>|(?:javascript|vbscript|data|file)\s*:|(?:https?:\/\/|www\.)|on[a-z]+\s*=)/i;
function winWinText(value,max){
 return (typeof value==="string"?value:"").replace(/[\u0000-\u001F\u007F]/g," ").replace(/<[^>]*>/g," ").trim().slice(0,max);
}
function winWinPhone(value){
 const raw=String(value||"").trim();
 if(!/^\+?[0-9\s().-]{8,24}$/.test(raw))return null;
 let digits=raw.replace(/\D/g,"");
 if(digits.startsWith("00"))digits=digits.slice(2);
 if(!raw.startsWith("+")&&!raw.startsWith("00")&&digits.length===9&&digits.startsWith("7"))digits="967"+digits;
 if(digits.length<8||digits.length>15)return null;
 return digits;
}
const DEFAULT_ADMIN_WHATSAPP="905365648731";

const FACILITY_ID_RE=/^[A-Za-z0-9][A-Za-z0-9._:-]{1,119}$/;
const FACILITY_STATUSES = new Set(["on_duty","available","closed"]);
const FACILITY_STATUS_LABELS = Object.freeze({
 on_duty:"مناوب الآن",available:"متاح",closed:"مغلق",unknown:"لم تُحدّد الحالة بعد"
});
const FACILITY_SELECT_SQL = "SELECT facility_id, facility_name, facility_category, facility_location, phone, duty_status, pin_hash, updated_at, updated_by, pin_updated_at, pin_updated_by FROM facility_duty WHERE facility_id = ?";
function facilityDb(env){
 if(!env.DB||typeof env.DB.prepare!=="function")throw requestError(503,"خدمة تحديث المرافق غير متاحة حالياً.");
 return typeof env.DB.withSession==="function"?env.DB.withSession("first-primary"):env.DB;
}
async function facilityRecord(env,id){
 return facilityDb(env).prepare(FACILITY_SELECT_SQL).bind(id).first();
}
async function facilityPinDigest(env,id,pin){
 return b64u(await crypto.subtle.sign("HMAC",await hkey(env.SESSION_SECRET),enc("hubaish-facility-pin:"+id+":"+pin)));
}
async function verifyFacilityPin(env,id,pin,stored){
 try{return !!stored&&await crypto.subtle.verify("HMAC",await hkey(env.SESSION_SECRET),un64(stored),enc("hubaish-facility-pin:"+id+":"+pin))}
 catch{return false}
}
function normalizeYemenPhone(value){
 let raw=String(value??"").trim();
 if(!raw)return "";
 raw=raw.replace(/[٠-٩۰-۹]/g,d=>String("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹".indexOf(d)%10));
 if(!/^\+?[0-9\s().-]{7,28}$/.test(raw))return null;
 let digits=raw.replace(/\D/g,"");
 if(digits.startsWith("00"))digits=digits.slice(2);
 if(digits.startsWith("967"))digits=digits.slice(3);
 if(digits.length===10&&digits.startsWith("0"))digits=digits.slice(1);
 if(digits.length===9&&/^7[01378]\d{7}$/.test(digits))return "967"+digits;
 if(digits.length===8&&digits.startsWith("0"))digits=digits.slice(1);
 if(digits.length===7&&/^[1-7]\d{6}$/.test(digits))return "967"+digits;
 return null;
}
async function takeFacilityLimit(env,scopeKey,maxCount,windowSeconds){
 const now=Math.floor(Date.now()/1000),windowStart=Math.floor(now/windowSeconds)*windowSeconds;
 const row=await facilityDb(env).prepare(
  "INSERT INTO facility_duty_attempts (scope_key, window_start, hit_count) VALUES (?, ?, 1) ON CONFLICT(scope_key) DO UPDATE SET window_start = excluded.window_start, hit_count = CASE WHEN facility_duty_attempts.window_start = excluded.window_start THEN facility_duty_attempts.hit_count + 1 ELSE 1 END WHERE facility_duty_attempts.window_start <> excluded.window_start OR facility_duty_attempts.hit_count < ? RETURNING hit_count"
 ).bind(scopeKey,windowStart,maxCount).first();
 return row?Number(row.hit_count):maxCount+1;
}
async function clearFacilityLimit(env,scopeKey){
 await facilityDb(env).prepare("DELETE FROM facility_duty_attempts WHERE scope_key = ?").bind(scopeKey).run();
}
async function facilityIpHash(req){
 const ip=String(req.headers.get("CF-Connecting-IP")||"unknown");
 return b64u(await crypto.subtle.digest("SHA-256",enc(ip)));
}
function facilityPublicView(row){
 return {
  id:String(row.facility_id),name:String(row.facility_name),
  category:String(row.facility_category||"health"),
  location:String(row.facility_location||""),
  phone:String(row.phone||""),dutyStatus:String(row.duty_status||"unknown"),
  updatedAt:row.updated_at||null
 };
}
async function readOfficialAdminWhatsapp(env){
 try{
  if(env.DB?.prepare){
   const row=await facilityDb(env).prepare("SELECT setting_value FROM app_settings WHERE setting_key = ?").bind("adminWhatsapp").first();
   if(row)return winWinPhone(row.setting_value)||winWinPhone(env.ADMIN_WHATSAPP)||DEFAULT_ADMIN_WHATSAPP;
  }
 }catch{}
 return winWinPhone(env.ADMIN_WHATSAPP)||DEFAULT_ADMIN_WHATSAPP;
}
async function handleFacilityDutyPublicApi(req,env,path){
 if(path==="/api/facility-duty"&&req.method==="GET"){
  const result=await facilityDb(env).prepare("SELECT facility_id, facility_name, facility_category, facility_location, phone, duty_status, updated_at FROM facility_duty ORDER BY facility_name").all();
  return json({schemaVersion:1,facilities:(result.results||[]).map(facilityPublicView)},200,{"Cache-Control":"no-store"});
 }
 if(path==="/api/facility-duty/update"&&req.method==="POST"){
  const body=await readJson(req,4096),facilityId=String(body.facilityId||"");
  const pin=String(body.pin||"").trim(),dutyStatus=String(body.dutyStatus||"");
  const rawPhone=String(body.phone??"").trim();
  const phone=normalizeYemenPhone(rawPhone);
  if(!FACILITY_ID_RE.test(facilityId)||!/^\d{4}$/.test(pin)||!FACILITY_STATUSES.has(dutyStatus)||phone===null||(dutyStatus!=="closed"&&!phone)){
   return json({error:"أدخل رقم جوال يمني صحيحاً، ورمز المنشأة المكوّن من 4 أرقام، وحالة مناوبة صحيحة."},400);
  }
  const ipHash=await facilityIpHash(req),ipScope="facility-pin-ip:"+ipHash+":"+facilityId,facilityScope="facility-pin-global:"+facilityId;
  const ipAttempts=await takeFacilityLimit(env,ipScope,5,900);
  if(ipAttempts>5)return json({error:"تجاوزت محاولات التحقق. أعد المحاولة بعد 15 دقيقة."},429,{"Retry-After":"900"});
  const facilityAttempts=await takeFacilityLimit(env,facilityScope,20,900);
  if(facilityAttempts>20)return json({error:"توقّف تحديث هذه المنشأة مؤقتاً لحماية رمزها. حاول بعد 15 دقيقة."},429,{"Retry-After":"900"});
  const record=await facilityRecord(env,facilityId);
  if(!record?.pin_hash)return json({error:"لم تُجهّز الإدارة رمز تحديث هذه المنشأة بعد."},409);
  if(!await verifyFacilityPin(env,facilityId,pin,record.pin_hash))return json({error:"رمز التحديث غير صحيح."},401);
  const now=new Date().toISOString();
  await facilityDb(env).prepare("UPDATE facility_duty SET phone = ?, duty_status = ?, updated_at = ?, updated_by = ? WHERE facility_id = ?")
   .bind(phone,dutyStatus,now,"facility-owner",facilityId).run();
  await Promise.all([clearFacilityLimit(env,ipScope),clearFacilityLimit(env,facilityScope)]);
  const updated=await facilityRecord(env,facilityId);
  return json({ok:true,facility:facilityPublicView(updated)},200,{"Cache-Control":"no-store"});
 }
 if(path==="/api/facility-duty/report"&&req.method==="POST"){
  const body=await readJson(req,4096),facilityId=String(body.facilityId||"");
  const facilityName=winWinText(body.facilityName,120);
  const reason=winWinText(body.reason,240),reportedPhone=String(body.reportedPhone||"").replace(/[^0-9+().\s-]/g,"").slice(0,28);
  if(!FACILITY_ID_RE.test(facilityId)||!facilityName||WIN_WIN_UNSAFE.test(facilityName)||reason.length<4||WIN_WIN_UNSAFE.test(reason))return json({error:"حدد المنشأة واكتب سبباً واضحاً للإبلاغ."},400);
  const ipHash=await facilityIpHash(req);
  if(await takeFacilityLimit(env,"facility-report:"+ipHash,3,86400)>3)return json({error:"وصلت إلى حد الإبلاغات اليومية من هذا الاتصال."},429);
  const id=crypto.randomUUID(),createdAt=new Date().toISOString();
  await facilityDb(env).prepare("INSERT INTO facility_duty_reports (id, facility_id, facility_name, reason, reported_phone, created_at, status) VALUES (?, ?, ?, ?, ?, ?, 'open')")
   .bind(id,facilityId,facilityName,reason,reportedPhone,createdAt).run();
  return json({ok:true,id,status:"received"},201);
 }
 return null;
}
async function handleFacilityDutyAdminApi(req,env,path,actor){
 if(!["/admin/facility-duty","/admin/facility-duty/reports","/admin/app-settings"].includes(path))return null;
 if(actor.role!=="super_admin")return json({error:"يتطلب هذا الإجراء صلاحية المشرف العام."},403);
 if(path==="/admin/facility-duty"&&req.method==="GET"){
  const result=await facilityDb(env).prepare("SELECT facility_id, facility_name, facility_category, facility_location, phone, duty_status, updated_at, pin_hash, pin_updated_at FROM facility_duty ORDER BY facility_name").all();
  const facilities=(result.results||[]).map(row=>({
   id:String(row.facility_id),name:String(row.facility_name),category:String(row.facility_category||"health"),
   location:String(row.facility_location||""),phone:String(row.phone||""),
   dutyStatus:String(row.duty_status||"unknown"),updatedAt:row.updated_at||null,
   pinConfigured:!!row.pin_hash,pinUpdatedAt:row.pin_updated_at||null
  }));
  return json({facilities},200);
 }
 if(path==="/admin/facility-duty"&&req.method==="POST"){
  const body=await readJson(req,4096),facilityId=String(body.facilityId||"").trim();
  const facilityName=winWinText(body.facilityName,120),category=String(body.facilityCategory||"health");
  const location=winWinText(body.facilityLocation,160),pin=String(body.pin||"").trim();
  const rawPhone=String(body.phone??"").trim(),phone=rawPhone?normalizeYemenPhone(rawPhone):"";
  const dutyStatus=String(body.dutyStatus||"unknown");
  if(!FACILITY_ID_RE.test(facilityId)||!facilityName||WIN_WIN_UNSAFE.test(facilityName)||
     !["health","pharmacy"].includes(category)||!/^\d{4}$/.test(pin)||phone===null||
     !["unknown","on_duty","available","closed"].includes(dutyStatus)||
     (!phone&&!["unknown","closed"].includes(dutyStatus))){
   return json({error:"تحقق من اسم المنشأة وتصنيفها ورقمها ورمز التحديث المكوّن من 4 أرقام."},400);
  }
  const now=new Date().toISOString(),pinHash=await facilityPinDigest(env,facilityId,pin);
  await facilityDb(env).prepare("INSERT INTO facility_duty (facility_id, facility_name, facility_category, facility_location, phone, duty_status, pin_hash, pin_updated_at, pin_updated_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(facility_id) DO UPDATE SET facility_name = excluded.facility_name, facility_category = excluded.facility_category, facility_location = excluded.facility_location, phone = CASE WHEN excluded.phone <> '' THEN excluded.phone ELSE facility_duty.phone END, duty_status = CASE WHEN excluded.duty_status <> 'unknown' THEN excluded.duty_status ELSE facility_duty.duty_status END, pin_hash = excluded.pin_hash, pin_updated_at = excluded.pin_updated_at, pin_updated_by = excluded.pin_updated_by")
   .bind(facilityId,facilityName,category,location,phone,dutyStatus,pinHash,now,actor.username,now).run();
  await log(env,{actor:actor.username,action:"set_facility_duty_pin",target:facilityId,category});
  return json({ok:true,facilityId,pinConfigured:true,updatedAt:now},200);
 }
 if(path==="/admin/facility-duty/reports"&&req.method==="GET"){
  const result=await facilityDb(env).prepare("SELECT id, facility_id AS facilityId, facility_name AS facilityName, reason, reported_phone AS reportedPhone, created_at AS createdAt, status FROM facility_duty_reports WHERE status = 'open' ORDER BY created_at DESC LIMIT 200").all();
  return json({reports:result.results||[]},200);
 }
 if(path==="/admin/facility-duty/reports"&&req.method==="PATCH"){
  const body=await readJson(req,4096),id=String(body.id||"");
  if(!/^[0-9a-f-]{36}$/i.test(id)||body.action!=="review")return json({error:"حدد بلاغاً صالحاً لإغلاقه."},400);
  const report=await facilityDb(env).prepare("SELECT id FROM facility_duty_reports WHERE id = ?").bind(id).first();
  if(!report)return json({error:"البلاغ غير موجود."},404);
  const now=new Date().toISOString();
  await facilityDb(env).prepare("UPDATE facility_duty_reports SET status = 'reviewed', reviewed_at = ?, reviewed_by = ? WHERE id = ?").bind(now,actor.username,id).run();
  await log(env,{actor:actor.username,action:"review_facility_duty_report",target:id});
  return json({ok:true,id,status:"reviewed",updatedAt:now});
 }
 if(path==="/admin/app-settings"&&req.method==="GET"){
  return json({adminWhatsapp:await readOfficialAdminWhatsapp(env)});
 }
 if(path==="/admin/app-settings"&&req.method==="POST"){
  const body=await readJson(req,4096),raw=String(body.adminWhatsapp??"").trim();
  const number=raw?winWinPhone(raw):null;
  if(!number)return json({error:"أدخل رقم واتساب دولياً مع مفتاح الدولة ولا تترك الحقل فارغاً."},400);
  const now=new Date().toISOString();
  await facilityDb(env).prepare("INSERT INTO app_settings (setting_key, setting_value, updated_at, updated_by) VALUES (?, ?, ?, ?) ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value, updated_at = excluded.updated_at, updated_by = excluded.updated_by")
   .bind("adminWhatsapp",number||"",now,actor.username).run();
  await log(env,{actor:actor.username,action:"update_admin_whatsapp",configured:!!number});
  return json({ok:true,adminWhatsapp:number,updatedAt:now},200);
 }
 return null;
}

function winWinWalletId(value){
 const id=String(value||"").trim();
 return WIN_WIN_UUID.test(id)?id:"";
}
function winWinWalletView(walletId,wallet){
 const points=Math.max(0,Math.min(10000,Number(wallet?.points)||0));
 const earnedPoints=Math.max(0,Math.min(100000,Number(wallet?.earnedPoints)||0));
 const lastDailyRewardAt=wallet?.lastDailyRewardAt||null;
 const lastTime=lastDailyRewardAt?Date.parse(lastDailyRewardAt):NaN;
 const dailyRewardAvailable=!Number.isFinite(lastTime)||Date.now()-lastTime>=86400000;
 const level=earnedPoints>=20?"سفير دليل حبيش":earnedPoints>=5?"نشيط في حبيش":"مساهم جديد";
 const progress=earnedPoints>=20?100:earnedPoints>=5?Math.min(100,((earnedPoints-5)/15)*100):Math.min(100,(earnedPoints/5)*100);
 return {
  walletId,points,earnedPoints,lastDailyRewardAt,dailyRewardAvailable,
  nextRewardAt:dailyRewardAvailable?null:new Date(lastTime+86400000).toISOString(),
  referralCode:"HB-"+walletId.replace(/-/g,"").slice(-6).toUpperCase(),
  level,levelProgress:Math.round(progress),
  pointsToNextLevel:earnedPoints>=20?0:earnedPoints>=5?20-earnedPoints:5-earnedPoints
 };
}
async function winWinWallet(env,walletId){
 const stored=await env.ADMINS.get(DIRECT_WALLET_PREFIX+walletId,"json");
 return stored&&typeof stored==="object"?stored:{walletId,points:0,earnedPoints:0,lastDailyRewardAt:null,updatedAt:null};
}
async function winWinRateLimit(env,req,prefix,maxCount,ttlSeconds){
 const ip=String(req.headers.get("CF-Connecting-IP")||"unknown");
 const ipHash=b64u(await crypto.subtle.digest("SHA-256",enc(ip)));
 const key=prefix+ipHash;
 const current=await env.ADMINS.get(key,"json")||{count:0};
 const count=Math.max(0,Number(current.count)||0);
 if(count>=maxCount)return false;
 await env.ADMINS.put(key,JSON.stringify({count:count+1,updatedAt:new Date().toISOString()}),{expirationTtl:ttlSeconds});
 return true;
}
const DIRECT_REQUEST_LIST_STATE="direct-request:legacy-list-state:v1";
const DIRECT_REQUEST_LIST_CACHE=new Map();
async function winWinSaveRequestD1(env,record){
 if(!env.DB||typeof env.DB.prepare!=="function")return false;
 try{
  await env.DB.prepare("INSERT INTO direct_requests(id,status,category,district,created_at,updated_at,expires_at,pinned_until,data_json) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET status=excluded.status,category=excluded.category,district=excluded.district,updated_at=excluded.updated_at,expires_at=excluded.expires_at,pinned_until=excluded.pinned_until,data_json=excluded.data_json WHERE direct_requests.updated_at<=excluded.updated_at")
   .bind(record.id,record.status||"active",record.category||"",record.district||"",record.createdAt||new Date().toISOString(),record.updatedAt||record.createdAt||new Date().toISOString(),record.expiresAt||"",record.pinnedUntil||null,JSON.stringify(record)).run();
  return true;
 }catch(error){
  console.error("direct request D1 write failed",{code:"D1_WRITE_FAILED"});
  return false;
 }
}
async function winWinFindRequest(env,id){
 if(env.DB&&typeof env.DB.prepare==="function"){
  try{
   const result=await env.DB.prepare("SELECT data_json FROM direct_requests WHERE id=? LIMIT 1").bind(id).all();
   const row=result?.results?.[0];if(row?.data_json){const item=JSON.parse(row.data_json);if(item?.id===id)return item;}
  }catch(error){console.error("direct request D1 lookup failed",{code:"D1_READ_FAILED"});}
 }
 try{return await env.ADMINS.get(DIRECT_REQUEST_PREFIX+id,"json")}catch{return null;}
}
async function winWinLegacyRequests(env){
 const now=Date.now();
 if(!env.DB||typeof env.DB.prepare!=="function"){
  const requests=[];let cursor=null;
  for(let page=0;page<5;page++){
   const result=await env.ADMINS.list({prefix:DIRECT_REQUEST_PREFIX,limit:100,...(cursor?{cursor}:{})});
   if(!result||!Array.isArray(result.keys))throw new Error("KV_LIST_RESPONSE_INVALID");
   for(const entry of result.keys){
    const key=String(entry?.name||"");if(!key.startsWith(DIRECT_REQUEST_PREFIX))continue;
    const record=await env.ADMINS.get(key,"json");if(record?.id&&record.status==="active")requests.push(record);
   }
   if(result.list_complete===true||!result.cursor)break;cursor=result.cursor;
  }
  return {items:requests,listDegraded:false,listIssue:null};
 }
 const local=DIRECT_REQUEST_LIST_CACHE.get("state");
 if(local&&local.retryAt>now)return {items:[],listDegraded:local.ok!==true,listIssue:local.ok===true?null:"KV_LIST_FAILED"};
 let storedState=null;
 try{storedState=await env.ADMINS.get(DIRECT_REQUEST_LIST_STATE,"json")}catch{}
 if(storedState&&Number(storedState.retryAt||0)>now){
  DIRECT_REQUEST_LIST_CACHE.set("state",storedState);
  return {items:[],listDegraded:storedState.ok!==true,listIssue:storedState.ok===true?null:"KV_LIST_FAILED"};
 }
 try{
  const items=[];let cursor=null;
  for(let page=0;page<5;page++){
   const result=await env.ADMINS.list({prefix:DIRECT_REQUEST_PREFIX,limit:100,...(cursor?{cursor}:{})});
   if(!result||!Array.isArray(result.keys))throw new Error("KV_LIST_RESPONSE_INVALID");
   for(const entry of result.keys){
    const key=String(entry?.name||"");if(!key.startsWith(DIRECT_REQUEST_PREFIX))continue;
    const record=await env.ADMINS.get(key,"json");if(!record?.id||record.status!=="active")continue;
    items.push(record);
    await winWinSaveRequestD1(env,record);
   }
   if(result.list_complete===true||!result.cursor)break;cursor=result.cursor;
  }
  const state={ok:true,checkedAt:new Date().toISOString(),retryAt:now+900000};
  DIRECT_REQUEST_LIST_CACHE.set("state",state);
  try{await env.ADMINS.put(DIRECT_REQUEST_LIST_STATE,JSON.stringify(state),{expirationTtl:900})}catch{}
  return {items,listDegraded:false,listIssue:null};
 }catch(error){
  console.error("direct request legacy KV list failed",{code:"KV_LIST_FAILED"});
  const state={ok:false,checkedAt:new Date().toISOString(),retryAt:now+900000};
  DIRECT_REQUEST_LIST_CACHE.set("state",state);
  try{await env.ADMINS.put(DIRECT_REQUEST_LIST_STATE,JSON.stringify(state),{expirationTtl:900})}catch{}
  return {items:[],listDegraded:true,listIssue:"KV_LIST_FAILED"};
 }
}
async function winWinListRequests(env){
 const merged=new Map();let d1ReadIssue=null;
 if(env.DB&&typeof env.DB.prepare==="function"){
  try{
   const result=await env.DB.prepare("SELECT data_json FROM direct_requests WHERE status='active' AND (expires_at='' OR expires_at>?) ORDER BY COALESCE(pinned_until,'') DESC,created_at DESC LIMIT 300").bind(new Date().toISOString()).all();
   for(const row of result?.results||[]){try{const item=JSON.parse(row.data_json||"{}");if(item.id)merged.set(String(item.id),item)}catch{}}
  }catch(error){d1ReadIssue="D1_READ_FAILED";console.error("direct request D1 list failed",{code:d1ReadIssue});}
 }
 let legacy={items:[],listDegraded:false,listIssue:null};
 try{legacy=await winWinLegacyRequests(env)}catch(error){legacy={items:[],listDegraded:true,listIssue:"KV_LIST_FAILED"};console.error("direct request legacy list failed",{code:"KV_LIST_FAILED"});}
 for(const item of legacy.items)if(item?.id&&!merged.has(String(item.id)))merged.set(String(item.id),item);
 const now=Date.now();
 const requests=[...merged.values()]
  .filter(item=>item.status==="active"&&(!item.expiresAt||Date.parse(item.expiresAt)>now))
  .map(item=>({...item,pinned:!!item.pinnedUntil&&Date.parse(item.pinnedUntil)>now}))
  .sort((a,b)=>Number(b.pinned)-Number(a.pinned)||Date.parse(b.createdAt)-Date.parse(a.createdAt))
  .slice(0,300);
 return {requests,listDegraded:legacy.listDegraded||!!d1ReadIssue,listIssue:legacy.listIssue||d1ReadIssue};
}
async function handleWinWinApi(req,env,url,path){
 if(!path.startsWith("/api/direct-")&&!path.startsWith("/api/gold-partner/"))return null;
 if(!env.ADMINS)return json({error:"خدمة الطلبات غير متاحة حالياً."},503);
 if(req.method==="GET"&&path==="/api/direct-requests"){
  const all=await winWinListRequests(env);
  const district=String(url.searchParams.get("district")||"");
  const category=String(url.searchParams.get("category")||"");
  if(district&&!WIN_WIN_DISTRICTS.has(district))return json({error:"العزلة غير موجودة في قائمة حبيش المرجعية."},400);
  if(category&&!DIRECT_REQUEST_CATEGORIES.has(category))return json({error:"تصنيف الطلب غير صالح."},400);
  const requests=all.requests.filter(item=>(!district||item.district===district)&&(!category||item.category===category));
  return json({schemaVersion:1,requests,updatedAt:new Date().toISOString(),districtsReference:"www/data/district-profile.json",listDegraded:all.listDegraded,listIssue:all.listIssue});
 }
 if(req.method==="POST"&&path==="/api/direct-requests"){
  const body=await readJson(req,16384);
  if(String(body.website||"").trim())return json({error:"تعذر التحقق من الطلب."},400);
  const clientRequestId=String(body.clientRequestId||"").trim();
  const walletId=winWinWalletId(body.walletId);
  const title=winWinText(body.title,120);
  const category=String(body.category||"");
  const district=winWinText(body.district,90);
  const ownerName=winWinText(body.ownerName,80);
  const whatsapp=winWinPhone(body.whatsapp);
  if(!WIN_WIN_UUID.test(clientRequestId)||!walletId||!title||!DIRECT_REQUEST_CATEGORIES.has(category)||!WIN_WIN_DISTRICTS.has(district)||!ownerName||!whatsapp||body.consentToPublishContact!==true){
   return json({error:"أكمل العنوان والتصنيف والعزلة والاسم ورقم واتساب الدولي وموافقة نشر وسيلة التواصل."},400);
  }
  if([body.title,body.ownerName,body.district].some(value=>WIN_WIN_UNSAFE.test(String(value||"")))){
   return json({error:"احذف الوسوم والروابط من الحقول النصية قبل الإرسال."},400);
  }
  const key=DIRECT_REQUEST_PREFIX+clientRequestId;
  const existing=await winWinFindRequest(env,clientRequestId);
  if(existing)return json({ok:true,duplicate:true,request:{...existing,pinned:!!existing.pinnedUntil&&Date.parse(existing.pinnedUntil)>Date.now()}},200);
  if(!await winWinRateLimit(env,req,"direct-request-rate:",10,86400))return json({error:"وصلت إلى حد نشر الطلبات اليومي. حاول لاحقاً."},429);
  const now=Date.now(),wallet=await winWinWallet(env,walletId);
  const pinWithPoints=body.pinWithPoints===true;
  if(pinWithPoints&&Number(wallet.points||0)<5)return json({error:"تحتاج إلى خمس نقاط مجانية لتثبيت الطلب."},409);
  const createdAt=new Date(now).toISOString();
  const request={
   id:clientRequestId,title,category,district,ownerName,whatsapp,
   createdAt,updatedAt:createdAt,status:"active",
   pinnedUntil:pinWithPoints?new Date(now+86400000).toISOString():null,
   expiresAt:new Date(now+30*86400000).toISOString(),
   pointsUsed:pinWithPoints?5:0
  };
  if(pinWithPoints){
   const next={...wallet,points:Math.max(0,Number(wallet.points||0)-5),updatedAt:createdAt};
   try{await env.ADMINS.put(DIRECT_WALLET_PREFIX+walletId,JSON.stringify(next));}
   catch{throw requestError(503,"تعذر حفظ رصيد النقاط. لم يتم تثبيت الطلب.");}
  }else if(!wallet.updatedAt){
   await env.ADMINS.put(DIRECT_WALLET_PREFIX+walletId,JSON.stringify({...wallet,updatedAt:createdAt}));
  }
  const d1Stored=await winWinSaveRequestD1(env,request);
  let kvStored=false;
  try{await env.ADMINS.put(key,JSON.stringify(request),{expirationTtl:30*86400});kvStored=true}catch{}
  if(!d1Stored&&!kvStored)throw requestError(503,"تعذر حفظ الطلب حالياً. لم يتم نشره.");
  return json({ok:true,duplicate:false,storage:d1Stored?"d1":"kv",request:{...request,pinned:!!request.pinnedUntil},wallet:winWinWalletView(walletId,pinWithPoints?{...wallet,points:wallet.points-5,updatedAt:createdAt}:wallet)},201);
 }
 if(req.method==="POST"&&path==="/api/direct-requests/report"){
  const body=await readJson(req,4096);
  const targetId=String(body.requestId||"");
  const reason=winWinText(body.reason,240);
  if(!WIN_WIN_UUID.test(targetId)||reason.length<4||WIN_WIN_UNSAFE.test(reason))return json({error:"حدد الطلب وسبب الإبلاغ."},400);
  const record=await winWinFindRequest(env,targetId);
  if(!record||record.status!=="active")return json({error:"الطلب غير موجود."},404);
  if(!await winWinRateLimit(env,req,"direct-request-report-rate:",3,86400))return json({error:"بلغت حد الإبلاغ اليومي."},429);
  const id=crypto.randomUUID();
  await env.ADMINS.put(COMMUNITY_REPORT_PREFIX+id,JSON.stringify({id,targetType:"direct_request",targetId,reason,createdAt:new Date().toISOString(),status:"open"}),{expirationTtl:180*86400});
  await mutateRecordIndex(env,COMMUNITY_REPORTS_INDEX_KEY,[COMMUNITY_REPORT_PREFIX],id,"add");
  return json({ok:true,id,status:"received"},201);
 }
 if(req.method==="GET"&&path==="/api/direct-wallet"){
  const walletId=winWinWalletId(url.searchParams.get("walletId"));
  if(!walletId)return json({error:"معرّف المحفظة غير صالح."},400);
  const wallet=await winWinWallet(env,walletId);
  return json({wallet:winWinWalletView(walletId,wallet)});
 }
 if(req.method==="POST"&&path==="/api/direct-wallet/daily-reward"){
  const body=await readJson(req,4096);
  const walletId=winWinWalletId(body.walletId);
  const idempotencyKey=String(body.idempotencyKey||"");
  if(!walletId||!/^[A-Za-z0-9._:-]{1,80}$/.test(idempotencyKey))return json({error:"بيانات مكافأة الدخول غير صالحة."},400);
  const rewardKey="direct-daily-reward:"+walletId+":"+idempotencyKey;
  const replay=await env.ADMINS.get(rewardKey,"json");
  if(replay){
   const current=await winWinWallet(env,walletId);
   return json({ok:true,duplicate:true,wallet:winWinWalletView(walletId,current)});
  }
  if(!await winWinRateLimit(env,req,"direct-daily-reward-rate:",10,86400))return json({error:"وصلت إلى حد مكافآت الدخول اليومية من هذا الاتصال."},429);
  const wallet=await winWinWallet(env,walletId),last=wallet.lastDailyRewardAt?Date.parse(wallet.lastDailyRewardAt):NaN;
  if(Number.isFinite(last)&&Date.now()-last<86400000)return json({error:"مكافأة اليوم مُنحت بالفعل. عد بعد مرور 24 ساعة.",wallet:winWinWalletView(walletId,wallet)},409);
  const now=new Date().toISOString();
  const next={...wallet,points:Math.min(10000,Number(wallet.points||0)+1),earnedPoints:Math.min(100000,Number(wallet.earnedPoints||0)+1),lastDailyRewardAt:now,updatedAt:now};
  await env.ADMINS.put(rewardKey,JSON.stringify({createdAt:now}),{expirationTtl:90*86400});
  await env.ADMINS.put(DIRECT_WALLET_PREFIX+walletId,JSON.stringify(next));
  return json({ok:true,duplicate:false,wallet:winWinWalletView(walletId,next)},201);
 }
 if(req.method==="POST"&&path==="/api/direct-wallet/pin"){
  const body=await readJson(req,4096),walletId=winWinWalletId(body.walletId),requestId=String(body.requestId||"");
  if(!walletId||!WIN_WIN_UUID.test(requestId))return json({error:"بيانات التثبيت غير صالحة."},400);
  const key=DIRECT_REQUEST_PREFIX+requestId,record=await winWinFindRequest(env,requestId);
  if(!record||record.status!=="active")return json({error:"الطلب غير موجود."},404);
  if(record.pinnedUntil&&Date.parse(record.pinnedUntil)>Date.now())return json({ok:true,duplicate:true,request:{...record,pinned:true},wallet:winWinWalletView(walletId,await winWinWallet(env,walletId))});
  const wallet=await winWinWallet(env,walletId);
  if(Number(wallet.points||0)<5)return json({error:"تحتاج إلى خمس نقاط مجانية لتثبيت الطلب."},409);
  const now=Date.now(),nextWallet={...wallet,points:Number(wallet.points)-5,updatedAt:new Date(now).toISOString()},nextRecord={...record,pinnedUntil:new Date(now+86400000).toISOString(),pointsUsed:5,updatedAt:new Date(now).toISOString()};
  const d1Stored=await winWinSaveRequestD1(env,nextRecord);
  let kvStored=false;try{await env.ADMINS.put(DIRECT_REQUEST_PREFIX+requestId,JSON.stringify(nextRecord),{expirationTtl:30*86400});kvStored=true}catch{}
  if(!d1Stored&&!kvStored)return json({error:"تعذر حفظ تثبيت الطلب."},503);
  await env.ADMINS.put(DIRECT_WALLET_PREFIX+walletId,JSON.stringify(nextWallet));
  return json({ok:true,storage:d1Stored?"d1":"kv",request:{...nextRecord,pinned:true},wallet:winWinWalletView(walletId,nextWallet)},201);
 }
 if(req.method==="GET"&&path==="/api/gold-partner/config"){
  return json({adminWhatsapp:await readOfficialAdminWhatsapp(env)});
 }
 if(req.method==="POST"&&path==="/api/gold-partner/requests"){
  const body=await readJson(req,8192);
  if(String(body.website||"").trim())return json({error:"تعذر التحقق من الطلب."},400);
  const traderName=winWinText(body.traderName,100),storeName=winWinText(body.storeName,120),district=winWinText(body.district,90),whatsapp=winWinPhone(body.whatsapp);
  if(!traderName||!storeName||!WIN_WIN_DISTRICTS.has(district)||!whatsapp||body.consent!==true||
     [body.traderName,body.storeName,body.district].some(value=>WIN_WIN_UNSAFE.test(String(value||"")))){
   return json({error:"أكمل بيانات التاجر والمحل والعزلة ورقم واتساب وموافقة التواصل الإداري."},400);
  }
  if(!await winWinRateLimit(env,req,"gold-partner-rate:",3,86400))return json({error:"وصلت إلى حد طلبات الشراكة اليومي."},429);
  const id=crypto.randomUUID(),createdAt=new Date().toISOString();
  const record={id,traderName,storeName,district,whatsapp,createdAt,status:"pending",consent:true};
  await env.ADMINS.put(GOLD_PARTNER_PREFIX+id,JSON.stringify(record),{expirationTtl:180*86400});
  const copyMessage=["طلب الباقة الذهبية للتجار وشركاء النجاح","اسم التاجر: "+traderName,"اسم المحل: "+storeName,"العزلة: "+district,"واتساب التاجر: +"+whatsapp,"رقم الطلب: "+id].join("\n");
  return json({ok:true,id,status:"received",copyMessage},201);
 }
 return null;
}

const CLIENT_ERROR_KIND_CODES = Object.freeze({
 javascript: "JS_RUNTIME_ERROR",
 promise: "PROMISE_REJECTION",
 resource: "RESOURCE_LOAD_ERROR"
});
async function handleClientErrorReport(req,env){
 const disabled=()=>new Response(null,{status:204,headers:{"Cache-Control":"no-store"}});
 if(!env.ADMINS||typeof env.ADMINS.get!=="function"||typeof env.ADMINS.put!=="function")return disabled();
 const body=await readJson(req,1024);
 if(!body||typeof body!=="object"||Array.isArray(body))return json({error:"Invalid telemetry payload."},400);
 const allowedFields=new Set(["kind","code","appVersion","platform"]);
 if(Object.keys(body).some(key=>!allowedFields.has(key)))return json({error:"Telemetry accepts allowlisted fields only."},400);
 const kind=String(body.kind||""),code=String(body.code||"");
 if(CLIENT_ERROR_KIND_CODES[kind]!==code)return json({error:"Unsupported telemetry event."},400);
 const appVersion=String(body.appVersion||"");
 if(!/^\d{1,3}\.\d{1,3}\.\d{1,5}$/.test(appVersion))return json({error:"Invalid app version."},400);
 const platform=String(body.platform||"");
 if(!["android","ios","web"].includes(platform))return json({error:"Invalid client platform."},400);
 const now=Date.now(),createdAt=new Date(now).toISOString(),day=createdAt.slice(0,10);
 const sourceIp=String(req.headers.get("CF-Connecting-IP")||"unknown").slice(0,80);
 const ipDigest=b64u(await crypto.subtle.digest("SHA-256",enc(String(env.SESSION_SECRET||"client-error-rate")+":"+sourceIp)));
 const rateKey="client-error:rate:v1:"+ipDigest,dailyKey="client-error:daily:v1:"+day;
 try{
  const currentRate=await env.ADMINS.get(rateKey,"json");
  const rateWindow=currentRate&&now-Number(currentRate.windowStart||0)<3600000
   ?{windowStart:Number(currentRate.windowStart),count:Number(currentRate.count||0)}
   :{windowStart:now,count:0};
  if(rateWindow.count>=10)return disabled();
  const daily=await env.ADMINS.get(dailyKey,"json")||{count:0};
  if(Number(daily.count||0)>=500)return disabled();
  const nextRate={windowStart:rateWindow.windowStart,count:rateWindow.count+1};
  await env.ADMINS.put(rateKey,JSON.stringify(nextRate),{expirationTtl:3600});
  await env.ADMINS.put(dailyKey,JSON.stringify({count:Number(daily.count||0)+1}),{expirationTtl:86400});
  const record={kind,code,appVersion,platform,createdAt};
  await env.ADMINS.put("client-error:event:v1:"+day+":"+crypto.randomUUID(),JSON.stringify(record),{expirationTtl:14*86400});
 }catch{
  return disabled();
 }
 return new Response(null,{status:202,headers:{"Cache-Control":"no-store"}});
}
async function route(req,env){
 const u=new URL(req.url),requestedPath=u.pathname;
 if(requestedPath.startsWith("/api")&&!API_NAMESPACE_RE.test(requestedPath))return json({error:"Not found."},404);
 const publicRouteTypes={"/api/services":"service","/api/marketplace":"marketplace","/api/lost-found":"lost_found","/api/service-faults":"service_fault","/api/jobs":"job","/api/job-seekers":"candidate"};
 const publicType=publicRouteTypes[requestedPath]||"";
 const path=publicType?"/public/community-submissions":requestedPath;
 if(req.method==="OPTIONS")return new Response(null,{status:204});
 if(requestedPath==="/api/client-error"){
  if(req.method!=="POST")return json({error:"Not found."},404);
  return handleClientErrorReport(req,env);
 }
 const liveAppPublicResponse=await handleLiveAppPublicRoute(req,env,requestedPath);if(liveAppPublicResponse)return liveAppPublicResponse;
 if((requestedPath==="/"||requestedPath==="/index.html"||requestedPath==="/privacy-policy.html"||requestedPath==="/data-deletion.html")&&req.method!=="GET")return json({error:"Not found."},404);
 // Public OAuth consent-screen pages. These static responses do not access KV or D1.
 if(req.method==="GET"&&(requestedPath==="/"||requestedPath==="/index.html")){
  return new Response(OAUTH_HOME_HTML,{status:200,headers:{...SECURITY_HEADERS,"Content-Type":"text/html; charset=utf-8","Cache-Control":"public, max-age=300","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'","X-Robots-Tag":"index,follow"}});
 }
 if(req.method==="GET"&&requestedPath==="/privacy-policy.html"){
  return new Response(OAUTH_PRIVACY_POLICY_HTML,{status:200,headers:{...SECURITY_HEADERS,"Content-Type":"text/html; charset=utf-8","Cache-Control":"public, max-age=300","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'","X-Robots-Tag":"index,follow"}});
 }
 if(req.method==="GET"&&requestedPath==="/data-deletion.html"){
  return new Response(OAUTH_DATA_DELETION_HTML,{status:200,headers:{...SECURITY_HEADERS,"Content-Type":"text/html; charset=utf-8","Cache-Control":"public, max-age=300","Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'","X-Robots-Tag":"index,follow"}});
 }
 const normalizedIdentityUrl=new URL(u);
 if(normalizedIdentityUrl.pathname.startsWith("/api/identity/"))normalizedIdentityUrl.pathname=normalizedIdentityUrl.pathname.slice(4);
 if(normalizedIdentityUrl.pathname==="/identity/auth/otp/request")normalizedIdentityUrl.pathname="/identity/auth/otp/start";
 if(normalizedIdentityUrl.pathname==="/identity/session")normalizedIdentityUrl.pathname="/identity/me";
 const identityResponse=await handleIdentityRoute(req,env,normalizedIdentityUrl,()=>auth(req,env),async actor=>{
  if(!env.ADMINS)throw new Error("Marketplace record storage is unavailable.");
  const owned=await indexedRecords(env,SUBMISSIONS_INDEX_KEY,submissionPrefixes,submissionPrefixes,value=>value.ownerId===actor.id);
  if(owned.listDegraded)throw new Error("Marketplace submission index is unavailable.");
  for(const record of owned.records){
   await env.ADMINS.delete("community-submission:"+record.id);
   await env.ADMINS.delete("community-published:"+record.id);
   await mutateRecordIndex(env,SUBMISSIONS_INDEX_KEY,submissionPrefixes,record.id,"remove");
  }
  if(env.DB?.prepare){
   const result=await env.DB.prepare("SELECT id,listing_type FROM listings WHERE json_valid(data_json) AND json_extract(data_json,'$.ownerId')=?").bind(actor.id).all();
   for(const row of result.results||[]){
    await env.ADMINS.delete("smart-listing:"+String(row.listing_type||"marketplace")+":"+row.id);
    await env.DB.prepare("DELETE FROM listings WHERE id=?").bind(row.id).run();
   }
  }
  const jobsDeleted=await deleteAccountSmartJobs(env,actor.id);
  const pushSubscriptionsDeleted=await deleteAccountPushSubscriptions(env,actor.id);
  return {jobs:jobsDeleted,pushSubscriptions:pushSubscriptionsDeleted};
 });
 if(identityResponse)return identityResponse;
 // Enforce the current terms only for client v1.0.420 / Build 438 and newer; 1.0.418 remains compatible.
 const contributionRoutes = new Set(["/public/community-submissions","/public/photo-submissions","/public/photo-submissions/upload-auth","/api/marketplace","/api/services","/api/lost-found","/api/service-faults","/api/jobs","/api/job-seekers"]);
 const clientVersionParts = String(req.headers.get("X-Hubaish-App-Version") || "").split(".").map(Number);
 const clientBuildCode = Number(req.headers.get("X-Hubaish-App-Code") || 0);
 const is420OrNewer = clientVersionParts.length === 3 && clientVersionParts.every(Number.isInteger) &&
   (clientVersionParts[0] > 1 ||
    (clientVersionParts[0] === 1 && clientVersionParts[1] > 0) ||
    (clientVersionParts[0] === 1 && clientVersionParts[1] === 0 && clientVersionParts[2] >= 420));
 if(req.method === "POST" && contributionRoutes.has(requestedPath) && String(env.REQUIRE_UGC_CONSENT || "") === "1" && is420OrNewer && clientBuildCode >= 438){
  const contributor = await resolveIdentityAccount(req, env);
  if(!contributor)return json({error:"سجّل الدخول إلى حسابك قبل إرسال مساهمة.",code:"UGC_ACCOUNT_REQUIRED"},401);
  if(!env.DB?.prepare)return json({error:"خدمة حفظ موافقة المجتمع غير متاحة حالياً.",code:"UGC_CONSENT_STORAGE_UNAVAILABLE"},503);
  const accepted = await env.DB.prepare("SELECT terms_version FROM account_ugc_consents WHERE user_id=?").bind(contributor.id).first();
  if(accepted?.terms_version !== "2026-12-09")return json({error:"يجب مراجعة شروط المجتمع والموافقة عليها قبل النشر.",code:"UGC_CONSENT_REQUIRED",termsVersion:"2026-12-09"},428);
 }
 let marketplaceActor=null;
 if(req.method==="POST"&&(requestedPath==="/api/marketplace"||requestedPath==="/api/listings"||requestedPath==="/public/community-submissions")){
  const submissionBody=await req.clone().json().catch(()=>({}));
  if((requestedPath==="/api/marketplace"||requestedPath==="/api/listings"||submissionBody.type==="marketplace")&&!submissionBody.website){
   marketplaceActor=await resolveIdentityAccount(req,env);
   if(!marketplaceActor)return json({error:"سجّل الدخول بالبريد الإلكتروني قبل إرسال إعلان إلى السوق."},401);
   if(marketplaceActor.role!=="seller")return json({error:"إعلانات السوق مخصصة لحسابات البائعين. أنشئ حساب بائع أو اطلب ترقية حسابك من صفحة الحساب."},403);
  }
 }
 const facilityDutyPublicResponse=await handleFacilityDutyPublicApi(req,env,requestedPath);
 if(facilityDutyPublicResponse)return facilityDutyPublicResponse;
 if(requestedPath==="/admin/facility-duty"||requestedPath==="/admin/facility-duty/reports"||requestedPath==="/admin/app-settings"){
  const facilityAdminActor=await auth(req,env);
  if(!facilityAdminActor)return json({error:"انتهت الجلسة أو بيانات الدخول غير صالحة."},401);
  const facilityDutyAdminResponse=await handleFacilityDutyAdminApi(req,env,requestedPath,facilityAdminActor);
  if(facilityDutyAdminResponse)return facilityDutyAdminResponse;
 }
 const smartSystemsResponse=await handleSmartSystemsRoute(req,env,u,()=>["/api/marketplace","/api/listings","/api/services","/api/lost-found","/api/service-faults","/api/jobs","/api/push/subscribe","/public/community-submissions"].includes(requestedPath)?resolveIdentityAccount(req,env):auth(req,env),async type=>{
  if(!env.ADMINS)return [];
  const indexed=await indexedRecords(env,SUBMISSIONS_INDEX_KEY,submissionPrefixes,["community-published:"],value=>value.status==="approved"&&value.type===type);
  return indexed.records.map(value=>({
   id:value.id,type:value.type,name:value.name,title:value.title,body:value.body,source:value.source,
   createdAt:value.reviewedAt||value.submittedAt,autoPublished:value.autoPublished===true,verified:value.verified===true,
   is_verified:value.is_verified===true,verified_type:value.verified_type||"",verified_note:value.verified_note||"",
   contactPublic:["marketplace","service","job","candidate"].includes(value.type)&&(value.contactPublic===true||value.publicContact===true),
   contactPublicValue:["marketplace","service","job","candidate"].includes(value.type)&&(value.contactPublic===true||value.publicContact===true)?(value.contactPublicValue||value.contact||""):"",
   serviceCategory:value.serviceCategory||"",evidenceTier:value.evidenceTier||"",serviceUrl:value.type==="service"&&/^https:\/\//i.test(String(value.serviceUrl||""))?value.serviceUrl:"",
   ownerId:value.ownerId||"",ownerName:value.ownerName||"",marketCategory:value.marketCategory||"",bookMode:value.bookMode||"",bookPrice:value.bookPrice||0,
   bookCurrency:value.bookCurrency||"YER",jobRegion:value.jobRegion||"",jobCategory:value.jobCategory||"",location:value.location||"",occurredAt:value.type==="lost_found"||value.type==="service_fault"?value.occurredAt||"":"",faultCategory:value.type==="service_fault"?value.faultCategory||"":""
  }));
 });
 if(smartSystemsResponse)return smartSystemsResponse;
 const gulfCommunityResponse=await handleGulfCommunityRoute(req,env,u,()=>auth(req,env));
 if(gulfCommunityResponse)return gulfCommunityResponse;
 const winWinResponse=await handleWinWinApi(req,env,u,requestedPath);if(winWinResponse)return winWinResponse;
 if(req.method==="GET"&&path==="/api/status")return json({ok:true,status:"connected",service:"hubaish-cms",checkedAt:new Date().toISOString()},200,{"Cache-Control":"no-store"});
 if(req.method==="GET"&&path==="/api/updates"){
  if(!env.ADMINS)return json({items:[],latestUpdateId:"",updatedAt:null},200,{"Cache-Control":"no-store"});
  const feed=await env.ADMINS.get(UPDATES_KEY,"json")||{items:[]};
  const items=Array.isArray(feed.items)?feed.items.slice(0,30):[];
  return json({items,latestUpdateId:String(feed.latestUpdateId||items[0]?.id||""),updatedAt:feed.updatedAt||null},200,{"Cache-Control":"no-store","X-Hubaish-Update-Feed":"1"});
 }
  if(req.method==="GET"&&path==="/api/rates"){
   const stored=await getLocalMarketRates(env),manualStore=await getManualDailyRatesSnapshot(env);
   const markets=stored?.markets?JSON.parse(JSON.stringify(stored.markets)):null;
   let manualUpdatedAt=null;
   if(markets&&Array.isArray(manualStore?.rates)){
    for(const item of manualStore.rates){
     const stamp=Date.parse(item?.updatedAt||"");
     if(item.type!=="currency"||!String(item.source||"").trim()||!Number.isFinite(Number(item.value))||Number(item.value)<=0||!Number.isFinite(stamp)||Date.now()-stamp<0||Date.now()-stamp>24*60*60*1000)continue;
     const marketName=String(item.market||item.name||"");
     const market=/عدن|aden/i.test(marketName)?"aden":/صنعاء|sanaa/i.test(marketName)?"sanaa":null;
     const name=String(item.name||"").toUpperCase();
     const currency=/\bUSD\b|دولار/.test(name)?"USD":/\bSAR\b|ريال\s*السعودي/.test(name)?"SAR":null;
     if(!market||!currency||!markets[market]?.rates)continue;
     const row=markets[market].rates[currency]||{buy:null,sell:null};
     const previousTimestamp=row.updatedAt||item.updatedAt;
     if(!row.buyUpdatedAt&&previousTimestamp)row.buyUpdatedAt=previousTimestamp;
     if(!row.sellUpdatedAt&&previousTimestamp)row.sellUpdatedAt=previousTimestamp;
     const side=["buy","sell","both"].includes(item.quoteSide)?item.quoteSide:"both";
     if(side==="buy"||side==="both"){row.buy=Number(item.value);row.buyUpdatedAt=item.updatedAt;}
     if(side==="sell"||side==="both"){row.sell=Number(item.value);row.sellUpdatedAt=item.updatedAt;}
     row.updatedAt=[row.buyUpdatedAt,row.sellUpdatedAt].filter(Boolean).sort((a,b)=>Date.parse(b)-Date.parse(a))[0]||item.updatedAt;
     row.source=item.source;row.sourceUrl=item.sourceUrl||row.sourceUrl||"";row.manual=true;
     markets[market].rates[currency]=row;
     if(!manualUpdatedAt||Date.parse(item.updatedAt)>Date.parse(manualUpdatedAt))manualUpdatedAt=item.updatedAt;
    }
   }
   const baseSourceTime=stored?.sourceUpdatedAt||sourceUpdatedAtFromMarkets(stored?.markets)||null;
   const sourceUpdatedAt=[baseSourceTime,manualUpdatedAt].filter(Boolean).sort((a,b)=>Date.parse(b)-Date.parse(a))[0]||null;
   const ageMs=sourceUpdatedAt?Date.now()-Date.parse(sourceUpdatedAt):NaN;
   const stale=!markets||!Number.isFinite(ageMs)||ageMs<0||ageMs>24*60*60*1000;
   const updatedAt=[stored?.updatedAt,manualStore?.updatedAt].filter(Boolean).sort((a,b)=>Date.parse(b)-Date.parse(a))[0]||null;
   return json({schemaVersion:1,markets,updatedAt,sourceUpdatedAt,sourceAgeHours:Number.isFinite(ageMs)?Math.max(0,Math.floor(ageMs/3600000)):null,stale,source:manualUpdatedAt?"مصدر السوق المحلي مع تحديث يدوي موثق":stored?.source||null,sourceUrl:stored?.sourceUrl||null,sourceApiUrl:stored?.sourceApiUrl||null,manualUpdatedAt,manualStorage:manualStore?.storage||null,marketStorage:stored?.storage||{d1:false,kv:false},fallback:stored?.fallback===true,status:!stored?"unavailable":stale?"stale":"live"},200,{"Cache-Control":"no-store","X-Hubaish-Market-Rates":"1"});
  }
  if(req.method==="GET"&&path==="/api/exchange-rates"){
  const stored=await readExternalSnapshot(env,EXTERNAL_RATES_KEY);
  return json({schemaVersion:1,rates:stored?.rates||null,history:Array.isArray(stored?.history)?stored.history:[],date:stored?.date||null,updatedAt:stored?.updatedAt||null,source:stored?.source||"Fawazahmed0 Currency API",sourceUrl:stored?.sourceUrl||null,referenceRates:stored?.referenceRates||null,sourceStatus:externalSnapshotStatus(stored)},200);
 }
 if(req.method==="GET"&&path==="/api/weather"){
  const stored=await readExternalSnapshot(env,EXTERNAL_WEATHER_KEY);
  return json({schemaVersion:1,current:stored?.current||null,daily:stored?.daily||null,date:stored?.date||null,timezone:stored?.timezone||"Asia/Aden",updatedAt:stored?.updatedAt||null,source:stored?.source||"Open-Meteo",sourceUrl:stored?.sourceUrl||"https://open-meteo.com/",sourceStatus:externalSnapshotStatus(stored)},200);
 }
 if(req.method==="GET"&&path==="/api/prayer-times"){
  const stored=await readExternalSnapshot(env,EXTERNAL_PRAYER_KEY);
  return json({schemaVersion:1,timings:stored?.timings||null,date:stored?.date||yemenDate(),calculationMethod:stored?.calculationMethod||3,calculationMethodName:stored?.calculationMethodName||"Muslim World League",updatedAt:stored?.updatedAt||null,source:stored?.source||"Aladhan",sourceUrl:stored?.sourceUrl||"https://aladhan.com/prayer-times-api",sourceStatus:externalSnapshotStatus(stored)},200);
 }
 if(req.method==="GET"&&path==="/api/reliefweb"){
  const stored=await readExternalSnapshot(env,EXTERNAL_RELIEFWEB_KEY);
  return json({schemaVersion:1,items:Array.isArray(stored?.items)?stored.items:[],updatedAt:stored?.updatedAt||null,source:stored?.source||"ReliefWeb API",sourceUrl:stored?.sourceUrl||"https://reliefweb.int/",sourceStatus:externalSnapshotStatus(stored)},200);
 }
 if(req.method==="GET"&&path==="/api/open-jobs"){
  return json({schemaVersion:1,status:"external_source_deferred",items:[],updatedAt:null,note:"لا يوجد مصدر وظائف خارجي معتمد ضمن هذه الواجهة."},200);
 }
 if(req.method==="POST"&&path==="/api/refresh"){
  return json({ok:false,status:"scheduled_refresh_only",message:"تُحدّث المصادر تلقائياً كل ست ساعات."},409);
 }
 if(req.method==="GET"&&path==="/api/refresh-status"){
  const [weather,prayer,rates,relief,officialRates]=await Promise.all([
   readExternalSnapshot(env,EXTERNAL_WEATHER_KEY),readExternalSnapshot(env,EXTERNAL_PRAYER_KEY),
   readExternalSnapshot(env,EXTERNAL_RATES_KEY),readExternalSnapshot(env,EXTERNAL_RELIEFWEB_KEY),
   getOfficialRateDiagnostics(env)
  ]);
  return json({status:"scheduled",sources:{weather:externalSnapshotStatus(weather),prayer:externalSnapshotStatus(prayer),exchange:externalSnapshotStatus(rates),reliefweb:externalSnapshotStatus(relief),officialDailyRates:officialRates.marketRates.status}},200);
 }
 if(req.method==="POST"&&path==="/api/community-reports"){
  if(!env.ADMINS)return json({error:"Reporting store unavailable."},503);
  const b=await readJson(req,4096),targetType=String(b.targetType||""),targetId=String(b.targetId||"").trim(),reason=String(b.reason||"").replace(/[\u0000-\u001F\u007F]/g," ").replace(/<[^>]*>/g," ").trim().slice(0,240);
  if(!["marketplace","lost_found","service","job","candidate","landmark","library","user"].includes(targetType)||! /^[A-Za-z0-9._:-]{1,100}$/.test(targetId)||reason.length<4)return json({error:"حدد العنصر وسبب الإبلاغ."},400);
  if(targetType==="user"){
   const reporter=await resolveIdentityAccount(req,env);
   if(!reporter)return json({error:"سجّل الدخول قبل الإبلاغ عن مستخدم."},401);
   if(targetId===reporter.id)return json({error:"لا يمكنك الإبلاغ عن حسابك نفسه."},400);
   if(!env.DB?.prepare)return json({error:"خدمة التحقق من الحسابات غير متاحة."},503);
   const target=await env.DB.prepare("SELECT id FROM account_users WHERE id=? AND status='active'").bind(targetId).first();
   if(!target)return json({error:"حساب المستخدم غير موجود."},404);
  }
  const ip=String(req.headers.get("CF-Connecting-IP")||"unknown"),ipHash=b64u(await crypto.subtle.digest("SHA-256",enc(ip))),rateKey="community-report-rate:"+ipHash,rate=await env.ADMINS.get(rateKey,"json")||{count:0};
  if(Number(rate.count||0)>=5)return json({error:"بلغت حد الإبلاغ اليومي. حاول لاحقاً."},429);
  const id=crypto.randomUUID(),createdAt=new Date().toISOString(),report={id,targetType,targetId,reason,createdAt,status:"open"};
  if(env.DB)await env.DB.prepare("INSERT INTO community_reports(id,target_type,target_id,reason,created_at,status) VALUES(?,?,?,?,?,'open')").bind(id,targetType,targetId,reason,createdAt).run();
  await env.ADMINS.put(COMMUNITY_REPORT_PREFIX+id,JSON.stringify(report),{expirationTtl:60*60*24*180});
  await mutateRecordIndex(env,COMMUNITY_REPORTS_INDEX_KEY,[COMMUNITY_REPORT_PREFIX],id,"add");
  await env.ADMINS.put(rateKey,JSON.stringify({count:Number(rate.count||0)+1}),{expirationTtl:86400});
  return json({ok:true,id,status:"received",storage:env.DB?"d1":"kv",targetType},201);
 }
if(req.method==="GET"&&(path==="/api/daily-rates"||path==="/api/prices")){
  const [localMarketSnapshot,manualStore]=await Promise.all([
   getLocalMarketRates(env).catch(()=>null),
   getManualDailyRatesSnapshot(env).catch(()=>null)
  ]);
  const payload=await buildPublicDailyRates(env,{localMarketSnapshot,manualStore});
  return json(payload,200,{"Cache-Control":"no-store","X-Hubaish-Daily-Rates":"1"});
 }
 if(req.method==="GET"&&path==="/api/bulletins"){
  if(!env.ADMINS)return json({schemaVersion:1,items:[],updatedAt:null},200,{"Cache-Control":"no-store"});
  const stored=await env.ADMINS.get(BULLETINS_KEY,"json"),now=Date.now();
  const items=(Array.isArray(stored?.items)?stored.items:[]).filter(item=>!item.expiresAt||Date.parse(item.expiresAt)>now).slice(0,40);
  return json({schemaVersion:1,items,updatedAt:stored?.updatedAt||null},200,{"Cache-Control":"no-store","X-Hubaish-Bulletins":"1"});
 }
 if(req.method==="POST"&&path==="/api/interactions"){
  if(!env.ADMINS)return json({error:"Interaction store unavailable."},503);
  const b=await readJson(req,4096),kind=String(b.kind||""),targetType=String(b.targetType||""),targetId=String(b.targetId||"").trim();
  if(!["helpful","confirm"].includes(kind)||!["service","marketplace","lost_found","bulletin"].includes(targetType)||! /^[A-Za-z0-9._:-]{1,100}$/.test(targetId))return json({error:"بيانات التفاعل غير صالحة."},400);
  const ip=String(req.headers.get("CF-Connecting-IP")||"unknown"),ipHash=b64u(await crypto.subtle.digest("SHA-256",enc(ip)));
  const rateKey="interaction:rate:"+ipHash,rate=await env.ADMINS.get(rateKey,"json")||{count:0};
  if(Number(rate.count||0)>=50)return json({error:"وصلت إلى الحد اليومي للتفاعلات. حاول لاحقاً."},429);
  const onceKey="interaction:once:"+kind+":"+targetType+":"+targetId+":"+ipHash,countKey="interaction:count:"+kind+":"+targetType+":"+targetId;
  const existing=await env.ADMINS.get(onceKey),current=await env.ADMINS.get(countKey,"json")||{count:0};
  if(existing)return json({ok:true,duplicate:true,count:Number(current.count||0)});
  const next=Math.min(100000000,Number(current.count||0)+1),now=new Date().toISOString();
  await env.ADMINS.put(onceKey,now,{expirationTtl:60*60*24*30});
  await env.ADMINS.put(countKey,JSON.stringify({count:next,updatedAt:now}),{expirationTtl:60*60*24*365});
  await env.ADMINS.put(rateKey,JSON.stringify({count:Number(rate.count||0)+1}),{expirationTtl:86400});
  return json({ok:true,duplicate:false,count:next},201);
 }
 if(req.method==="GET"&&path==="/api/interactions"){
  if(!env.ADMINS)return json({counts:{helpful:0,confirm:0}},200,{"Cache-Control":"no-store"});
  const targetType=String(u.searchParams.get("targetType")||""),targetId=String(u.searchParams.get("targetId")||"");
  if(!["service","marketplace","lost_found","bulletin"].includes(targetType)||! /^[A-Za-z0-9._:-]{1,100}$/.test(targetId))return json({error:"بيانات العنصر غير صالحة."},400);
  const [helpful,confirm]=await Promise.all(["helpful","confirm"].map(kind=>env.ADMINS.get("interaction:count:"+kind+":"+targetType+":"+targetId,"json")));
  return json({counts:{helpful:Number(helpful?.count||0),confirm:Number(confirm?.count||0)}},200,{"Cache-Control":"no-store"});
 }
 if(req.method==="GET"&&(path==="/health"||path==="/api/health"))return healthStatus(env);
 if((req.method==="GET"||req.method==="HEAD")&&path==="/public/quick-add-image"){
  if(!env.ADMINS&&!env.DB?.prepare)return json({error:"Image store unavailable."},503);
  const id=String(u.searchParams.get("id")||"");
  if(!/^quick-[0-9a-f-]{36}$/i.test(id))return json({error:"Invalid image id."},400);
  if(env.DB?.prepare){
   try{
    const result=await env.DB.prepare("SELECT id,status,storage_provider,storage_path,mime_type,byte_size,metadata_json FROM visitor_media_submissions WHERE id=? LIMIT 1").bind(id).all();
    const row=result?.results?.[0];
    if(row){
     if(row.status!=="approved"||row.storage_provider!=="r2"||!String(row.mime_type||"").startsWith("image/"))return json({error:"Published image not found."},404);
     let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
     return visitorMediaResponse(req,env,{storage:"r2",key:String(row.storage_path||""),name:String(metadata.fileName||metadata.name||"gallery-image"),mimeType:String(row.mime_type||""),size:Number(row.byte_size||0)},true);
    }
   }catch{return json({error:"Published image index is temporarily unavailable."},503,{ "Cache-Control":"no-store" })}
  }
  const stored=await env.ADMINS?.get?.("quick-image:"+id,"json");
  if(!stored||!/^image\/(?:jpeg|png|webp)$/.test(String(stored.mimeType||""))||typeof stored.dataUrl!=="string")return json({error:"Published image not found."},404);
  const match=stored.dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
  if(!match||match[1]!==stored.mimeType)return json({error:"Stored image is invalid."},415);
  const bytes=Uint8Array.from(atob(match[2]),ch=>ch.charCodeAt(0));
  const headers={...cors(req,env),...SECURITY_HEADERS,"Content-Type":match[1],"Content-Length":String(bytes.length),"Cache-Control":"public, max-age=86400, immutable","Cross-Origin-Resource-Policy":"cross-origin","X-Content-Type-Options":"nosniff"};
  return new Response(req.method==="HEAD"?null:bytes,{status:200,headers});
 }
 if((req.method==="GET"||req.method==="HEAD")&&path==="/public/quick-add-video"){
  if(!env.ADMINS&&!env.DB?.prepare)return json({error:"Video store unavailable."},503);
  const id=String(u.searchParams.get("id")||"");
  if(!/^quick-[0-9a-f-]{36}$/i.test(id))return json({error:"Invalid video id."},400);
  if(env.DB?.prepare){
   try{
    const result=await env.DB.prepare("SELECT id,status,storage_provider,storage_path,mime_type,byte_size,metadata_json FROM visitor_media_submissions WHERE id=? LIMIT 1").bind(id).all();
    const row=result?.results?.[0];
    if(row){
     if(row.status!=="approved"||row.storage_provider!=="r2"||!String(row.mime_type||"").startsWith("video/"))return json({error:"Published video not found."},404);
     let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
     return visitorMediaResponse(req,env,{storage:"r2",key:String(row.storage_path||""),name:String(metadata.fileName||metadata.name||"gallery-video"),mimeType:String(row.mime_type||""),size:Number(row.byte_size||0)},true);
    }
   }catch{return json({error:"Published video index is temporarily unavailable."},503,{ "Cache-Control":"no-store" })}
  }
  const stored=await env.ADMINS?.get?.("quick-video:"+id,"json");
  const match=String(stored?.dataUrl||"").match(/^data:(video\/(?:mp4|webm));base64,([A-Za-z0-9+/]+={0,2})$/);
  if(!stored||!match||match[1]!==stored.mimeType)return json({error:"Published video not found."},404);
  const bytes=Uint8Array.from(atob(match[2]),ch=>ch.charCodeAt(0)),range=req.headers.get("Range")||"";
  const headers={...cors(req,env),...SECURITY_HEADERS,"Content-Type":match[1],"Accept-Ranges":"bytes","Cache-Control":"public, max-age=86400, immutable","Cross-Origin-Resource-Policy":"cross-origin"};
  if(req.method==="HEAD"){headers["Content-Length"]=String(bytes.length);return new Response(null,{status:200,headers})}
  if(range){
   const parsed=range.match(/^bytes=(\d*)-(\d*)$/);
   if(parsed){
    const start=parsed[1]?Number(parsed[1]):0,end=parsed[2]?Math.min(Number(parsed[2]),bytes.length-1):bytes.length-1;
    if(Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&start<bytes.length){
     const part=bytes.slice(start,end+1);headers["Content-Range"]="bytes "+start+"-"+end+"/"+bytes.length;headers["Content-Length"]=String(part.length);return new Response(part,{status:206,headers});
    }
    return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+bytes.length,...headers}});
   }
  }
  headers["Content-Length"]=String(bytes.length);return new Response(bytes,{status:200,headers});
 }
 if(req.method==="GET"&&path==="/api/live-content"){
  try{
   const content=await readLiveContent(env);
   const updatedAt=String(content.updatedAt||"");
   return json({content,updatedAt,revision:updatedAt||"initial",source:"cloudflare-kv"},200,{"Cache-Control":"public, max-age=0, s-maxage=10, stale-while-revalidate=5","Cloudflare-CDN-Cache-Control":"public, max-age=10, stale-while-revalidate=5","X-Hubaish-Live-Feed":"1"});
  }catch{
   return json({error:"Live content is temporarily unavailable."},503,{"Cache-Control":"no-store"});
  }
 }
 if(req.method==="POST"&&path==="/public/photo-submissions/upload-auth"){
  if(!env.ADMINS||!mediaStorage.configured(env))return json({error:"خدمة التخزين الخاص غير مهيأة بعد.",code:"IMAGEKIT_SETUP_REQUIRED"},503);
  const body=await readJson(req,4096);
  if(String(body.website||"").trim())return json({error:"تعذر التحقق من الطلب."},400);
  const ip=String(req.headers.get("CF-Connecting-IP")||"unknown"),ipHash=b64u(await crypto.subtle.digest("SHA-256",enc(ip)));
  const rateKey="visitor-imagekit-auth-rate:"+ipHash,rate=await env.ADMINS.get(rateKey,"json")||{count:0};
  if(Number(rate.count||0)>=8)return json({error:"تم بلوغ حد تجهيز روابط الرفع اليومي."},429);
  let auth;
  try{auth=await mediaStorage.createUploadAuth(env,{mediaType:String(body.mediaType||""),fileName:String(body.fileName||""),mimeType:String(body.mimeType||""),size:Number(body.size||0)})}
  catch(error){return json({error:error.message||"بيانات الملف غير صالحة."},Number(error.status)||400)}
  if(!auth)return json({error:"خدمة التخزين الخاص غير مهيأة بعد.",code:"IMAGEKIT_SETUP_REQUIRED"},503);
  const uploadRecord={token:auth.token,expire:auth.expire,submissionId:auth.submissionId,folder:auth.folder,mediaType:String(body.mediaType),mimeType:String(body.mimeType),size:Number(body.size),fileName:auth.fileName,createdAt:new Date().toISOString()};
  try{
   await env.ADMINS.put("visitor-media-upload:"+auth.submissionId,JSON.stringify(uploadRecord),{expirationTtl:300});
   await env.ADMINS.put(rateKey,JSON.stringify({count:Number(rate.count||0)+1}),{expirationTtl:86400});
  }catch{return json({error:"تعذر تجهيز جلسة رفع آمنة."},503)}
  return json(auth,200);
 }
 if(req.method==="POST"&&path==="/public/photo-submissions"){
  const contentType=String(req.headers.get("Content-Type")||"").toLowerCase();
  if(contentType.startsWith("multipart/form-data"))return visitorMediaMultipart(req,env);
  if(!contentType.startsWith("application/json"))return json({error:"Unsupported media upload format."},415);
  if(!env.ADMINS)return json({error:"Visitor media store unavailable."},503);
  const b=await readJson(req,18*1024*1024),clean=(v,max)=>(typeof v==="string"?v:"").replace(/[\u0000-\u001F\u007F]/g," ").trim().slice(0,max);
  if(String(b.website||"").trim())return json({error:"تعذر التحقق من الطلب."},400);
  const mediaType=String(b.mediaType||"photo"),rawName=clean(b.name,120),title=clean(b.title,180),landmarkName=clean(b.landmarkName,160),location=clean(b.location,120),description=clean(b.body,3000),rawSource=clean(b.source,1000),photographer=clean(b.photographer,120),license=clean(b.license,40)||"CC BY 4.0",directVideoUrl=clean(b.videoUrl,1200);
  const name=rawName;
  const source=rawSource.replace(/(صاحب\s*الصورة\s*:\s*)(?:\.{2,}|…+|undefined|null)/gi,"$1غير محدد");
  if(!["photo","video"].includes(mediaType)||!isMeaningfulPersonName(name)||!title||!landmarkName||!location||!description||!isMeaningfulPersonName(photographer)||b.publishConsent!==true)return json({error:"أدخل اسماً حقيقياً لصاحب الصورة أو المساهم واسم المصوّر، وأكمل العنوان والموقع والوصف وموافقة النشر."},400);
  let attachment=null,imageKitUpload=null,mediaBytes=null;
  if(b.imageKitAttachment&&typeof b.imageKitAttachment==="object"){
   const upload=b.imageKitAttachment,submissionId=String(b.submissionId||""),uploadToken=String(b.uploadToken||"");
   if(!/^[0-9a-f-]{36}$/i.test(submissionId)||!uploadToken)return json({error:"جلسة رفع الوسائط غير صالحة أو انتهت."},403);
   const authRecord=await env.ADMINS.get("visitor-media-upload:"+submissionId,"json");
   if(!authRecord||authRecord.token!==uploadToken||authRecord.expire<=Math.floor(Date.now()/1000)||authRecord.mediaType!==mediaType)return json({error:"انتهت جلسة رفع الوسائط. ابدأ الرفع من جديد."},403);
   if(!env.DB?.prepare)return json({error:"قاعدة بيانات بيانات الوسائط غير متاحة. لم يُقبل الملف."},503);
   const fileId=String(upload.fileId||"").trim();
   const details=await mediaStorage.getFileDetails(env,fileId);
   if(!details||details.isPrivateFile!==true||!details.filePath.startsWith(authRecord.folder+"/")||
      !Number.isSafeInteger(details.size)||details.size<=0||details.size>10*1024*1024||
      details.size!==authRecord.size||!/^https:\/\/ik\.imagekit\.io\//i.test(details.url)){
    return json({error:"لم يجتز الملف فحص التخزين الخاص والحجم والمسار."},415);
   }
   const allowed=mediaType==="video"?["video/mp4","video/webm"]:["image/jpeg","image/png","image/webp"];
   const mime=String(authRecord.mimeType||"");
   if(!allowed.includes(mime)||(details.mimeType&&details.mimeType!==mime))return json({error:"نوع الملف المرفوع لا يطابق النوع المصرح به."},415);
   imageKitUpload={...authRecord,fileId:details.fileId};
   const privateResponse=await mediaStorage.fetchPrivateMedia(env,{filePath:details.filePath},new Request("https://hubaish-internal.invalid/media"));
   if(!privateResponse.ok)return json({error:"تعذر نقل الملف الخاص إلى مخزن الوسائط."},503);
   mediaBytes=new Uint8Array(await privateResponse.arrayBuffer());
   if(mediaBytes.byteLength!==details.size)return json({error:"حجم الملف بعد النقل لا يطابق الملف المرفوع."},415);
   attachment={name:clean(authRecord.fileName,120),mimeType:mime,size:mediaBytes.byteLength};
  }else if(b.attachment!=null){
   const file=b.attachment,mime=String(file.mimeType||"");
   const match=String(file.dataUrl||"").match(/^data:((?:image\/(?:jpeg|png|webp))|(?:video\/(?:mp4|webm)));base64,([A-Za-z0-9+/]+={0,2})$/);
   if(!match||match[1]!==mime)return json({error:"صيغة الملف لا تطابق نوع الوسائط."},400);
   const encodedLength=match[2].length;
   const expectedType=mediaType==="video"?"video/":"image/";
   const maxEncoded=mediaType==="video"?14*1024*1024:14*1024*1024;
   if(!mime.startsWith(expectedType)||encodedLength>maxEncoded)return json({error:mediaType==="video"?"حجم الفيديو المرفق يتجاوز 10 ميغابايت أو نوعه غير مدعوم.":"ارفع صورة JPEG أو PNG أو WebP بحجم لا يتجاوز 10 ميغابايت."},413);
   mediaBytes=Uint8Array.from(atob(match[2]),character=>character.charCodeAt(0));
   if(mediaBytes.byteLength>(mediaType==="video"?10*1024*1024:10*1024*1024))return json({error:"حجم الملف يتجاوز الحد المسموح."},413);
   attachment={name:clean(file.name,120)||("visitor-"+mediaType),mimeType:mime,size:mediaBytes.byteLength};
  }
  if(mediaType==="photo"&&(!attachment||!isMeaningfulPersonName(photographer)))return json({error:"الصورة تحتاج إلى ملف واسم مصوّر حقيقي."},400);
  if(mediaBytes&&(!env.MEDIA_BUCKET||!env.DB?.prepare))return json({error:"تخزين الوسائط الثنائي وقاعدة البيانات غير متاحين. لم يتم قبول الملف.",code:"PRIVATE_MEDIA_STORAGE_REQUIRED"},503);
  if(mediaType==="video"&&!mediaBytes&&!env.DB?.prepare)return json({error:"قاعدة بيانات الوسائط غير متاحة. لم يتم قبول الفيديو.",code:"PRIVATE_MEDIA_STORAGE_REQUIRED"},503);
  if(!isMeaningfulPersonName(name))return json({error:"أدخل اسماً حقيقياً لصاحب الصورة أو المساهم."},400);
  if(mediaType==="video"&&imageKitUpload&&!photographer)return json({error:"أدخل اسم المصوّر قبل إرسال الفيديو."},400);
  if(mediaType==="video"&&!attachment){
   let parsed;try{parsed=new URL(directVideoUrl)}catch{return json({error:"ارفع فيديو أو أدخل رابط فيديو مباشر صالحاً."},400)}
   if(parsed.protocol!=="https:"||parsed.username||parsed.password||!/\.(?:mp4|webm)$/i.test(parsed.pathname))return json({error:"يجب أن يكون الرابط HTTPS مباشراً لملف MP4 أو WebM."},400);
  }
  const useD1MediaIndex=Boolean(env.DB?.prepare)&&(Boolean(mediaBytes)||(mediaType==="video"&&!attachment));
  const ip=String(req.headers.get("CF-Connecting-IP")||"unknown"),ipHash=b64u(await crypto.subtle.digest("SHA-256",enc(ip))),rateKey="visitor-media-rate:"+ipHash,rate=await env.ADMINS.get(rateKey,"json")||{count:0};
  if(Number(rate.count||0)>=6)return json({error:"تم بلوغ حد الإرسال اليومي. حاول غداً."},429);
  const id=imageKitUpload?.submissionId||crypto.randomUUID(),submittedAt=new Date().toISOString();
  const storagePath=mediaBytes?visitorMediaKey(id):"";
  if(mediaBytes)attachment={storage:"r2",key:storagePath,name:attachment.name,mimeType:attachment.mimeType,size:mediaBytes.byteLength};
  const record={id,name,title,landmarkName,location,body:description,source,photographer,license,mediaType,mediaUrl:mediaType==="video"?directVideoUrl:"",attachment,publishConsent:true,submittedAt,status:"pending"};
  let objectStored=false,d1Stored=false;
  try{
   if(mediaBytes){
    await env.MEDIA_BUCKET.put(storagePath,mediaBytes,{httpMetadata:{contentType:attachment.mimeType,contentDisposition:"inline"},customMetadata:{submissionId:id,photographer,location,mediaType,status:"pending"}});
    objectStored=true;
   }
   if(useD1MediaIndex){
    const directVideoPath=directVideoUrl?new URL(directVideoUrl).pathname:"";
    const mimeType=mediaBytes?attachment.mimeType:(/\.webm$/i.test(directVideoPath)?"video/webm":"video/mp4");
    const storageProvider=mediaBytes?"r2":"link";
    const byteSize=mediaBytes?mediaBytes.byteLength:0;
    const metadata={name,title,landmarkName,location,body:description,source,photographer,license,mediaType,mediaUrl:mediaType==="video"?(directVideoUrl||""):"",fileName:mediaBytes?attachment.name:""};
    await env.DB.prepare("INSERT INTO visitor_media_submissions (id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at) VALUES (?,?,?,?,?,?,?,?,?,?)")
     .bind(id,mediaType,"pending",storageProvider,"",storagePath,mimeType,byteSize,JSON.stringify(metadata),submittedAt).run();
    d1Stored=true;
   }
   if(imageKitUpload){
    await mediaStorage.deleteFile(env,imageKitUpload.fileId).catch(()=>false);
    await env.ADMINS.delete("visitor-media-upload:"+id);
   }
   await env.ADMINS.put(rateKey,JSON.stringify({count:Number(rate.count||0)+1}),{expirationTtl:86400});
  }catch(error){
   if(d1Stored)await env.DB.prepare("DELETE FROM visitor_media_submissions WHERE id=?").bind(id).run().catch(()=>{});
   if(objectStored)await env.MEDIA_BUCKET.delete(storagePath).catch(()=>{});
   if(imageKitUpload)await env.ADMINS.delete("visitor-media-upload:"+id).catch(()=>{});
   return json({error:"تعذر حفظ الوسائط في R2 وD1. أُوقف الإرسال ولم يُقبل الملف."},503);
  }
  return json({ok:true,id,status:"pending",mediaType,storage:mediaBytes?"r2":"link",...visitorMediaConfirmation(mediaType,title)},201);
 }
 if((req.method==="GET"||req.method==="HEAD")&&path==="/public/photo-submissions/media"){
  if(!env.ADMINS&&!env.DB?.prepare)return json({error:"Visitor media store unavailable."},503);
  const id=String(u.searchParams.get("id")||"");
  if(!/^[0-9a-f-]{20,40}$/i.test(id))return json({error:"Invalid media id."},400);
  if(env.DB?.prepare){
   try{
    const result=await env.DB.prepare("SELECT id,media_type,status,storage_provider,storage_path,mime_type,byte_size,metadata_json FROM visitor_media_submissions WHERE id=? LIMIT 1").bind(id).all();
    const row=result?.results?.[0];
    if(row){
     const tombstone=await env.DB.prepare("SELECT gallery_item_id FROM visitor_media_tombstones WHERE media_id=? LIMIT 1").bind(id).first();
     if(row.status!=="approved"||row.storage_provider!=="r2"||tombstone||
        ![visitorMediaPublishedKey(id),visitorMediaLegacyKey(id)].includes(String(row.storage_path||"")))return json({error:"Published media not found."},404);
     let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
     return visitorMediaResponse(req,env,{storage:"r2",key:String(row.storage_path||""),name:String(metadata.fileName||metadata.name||"visitor-media"),mimeType:String(row.mime_type||""),size:Number(row.byte_size||0)},true);
    }
   }catch{return json({error:"Published media index is temporarily unavailable."},503,{"Cache-Control":"no-store"})}
  }
  const record=await env.ADMINS?.get?.("photo-published:"+id,"json");
  if(!record||record.status!=="approved"||!record.attachment)return json({error:"Published media not found."},404);
  return visitorMediaResponse(req,env,record.attachment,true);
 }
 if(req.method==="GET"&&path==="/public/community-submissions/attachment"){
  if(!env.ADMINS)return json({error:"Public archive unavailable."},503);
  const id=String(u.searchParams.get("id")||"");
  if(!/^(?:[0-9a-f-]{20,40}|quick-[0-9a-f-]{36})$/i.test(id))return json({error:"Invalid attachment id."},400);
  const value=await env.ADMINS.get("community-published:"+id,"json");
  if(!value||value.status!=="approved"||(value.type!=="archive"&&value.type!=="photo")||!value.attachment)return json({error:"Published image not found."},404);
  let dataUrl=String(value.attachment.dataUrl||"");
  if(value.attachment.storage==="r2"){
   if(!env.DB?.prepare||!env.MEDIA_BUCKET)return json({error:"Published archive storage unavailable."},503);
   const result=await env.DB.prepare("SELECT status,storage_provider,storage_path,mime_type,byte_size FROM visitor_media_submissions WHERE id=? LIMIT 1").bind(id).all();
   const row=result?.results?.[0];
   if(!row||row.status!=="approved"||row.storage_provider!=="r2"||row.storage_path!==value.attachment.key||!/^image\/(?:jpeg|png|webp)$/.test(String(row.mime_type||"")))return json({error:"Published image not found."},404);
   const object=await env.MEDIA_BUCKET.get(row.storage_path);
   if(!object)return json({error:"Published image bytes not found."},404);
   const bytes=new Uint8Array(await new Response(object.body).arrayBuffer());
   if(bytes.byteLength!==Number(row.byte_size))return json({error:"Published image size mismatch."},502);
   let binary="";for(let offset=0;offset<bytes.length;offset+=32768)binary+=String.fromCharCode(...bytes.subarray(offset,offset+32768));
   dataUrl="data:"+row.mime_type+";base64,"+btoa(binary);
  }
  const match=String(dataUrl).match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
  if(!match)return json({error:"Only approved archive images may be displayed."},415);
  const esc=s=>String(s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;");
  const owner=esc(value.ownerName||"صاحب الوثيقة غير محدد"),brand="أرشيف دليل حبيش الذكي";
  const watermark=Array.from({length:18},(_,i)=>{const x=(i%3)*360+180,y=Math.floor(i/3)*230+120;return '<text x="'+x+'" y="'+y+'" fill="#ffe291" fill-opacity=".24" font-family="sans-serif" font-size="30" font-weight="700" text-anchor="middle">'+brand+'</text><text x="'+x+'" y="'+(y+34)+'" fill="#ffffff" fill-opacity=".22" font-family="sans-serif" font-size="24" text-anchor="middle">'+owner+'</text>'}).join("");
  const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="900" height="1800" viewBox="0 0 900 1800"><image x="0" y="0" width="900" height="1800" preserveAspectRatio="xMidYMid meet" href="'+dataUrl+'" xlink:href="'+dataUrl+'"/><g transform="rotate(-24 450 900)">'+watermark+'</g></svg>';
  const headers={...cors(req,env),...SECURITY_HEADERS,"Content-Type":"image/svg+xml; charset=utf-8","Content-Length":String(new TextEncoder().encode(svg).length),"Content-Disposition":"inline; filename=watermarked-archive.svg","Cache-Control":"public, max-age=300","Cross-Origin-Resource-Policy":"cross-origin","X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'none'; img-src data:; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"};
  return new Response(svg,{status:200,headers});
 }
 if(req.method==="GET"&&path==="/public/community-submissions"){
  if(!env.ADMINS)return json({error:"Public submissions store unavailable."},503);
  const result=await indexedRecords(env,SUBMISSIONS_INDEX_KEY,submissionPrefixes,["community-published:"],value=>value.status==="approved"&&(!publicType||value.type===publicType));
  const viewer=await resolveIdentityAccount(req,env);let blockedOwners=new Set();
  if(viewer&&env.DB?.prepare){try{const rows=await env.DB.prepare("SELECT blocked_user_id FROM account_user_blocks WHERE blocker_user_id=?").bind(viewer.id).all();blockedOwners=new Set((rows.results||[]).map(row=>String(row.blocked_user_id||"")))}catch{}}
  const visibleRecords=blockedOwners.size?result.records.filter(value=>!blockedOwners.has(String(value.ownerId||""))):result.records;
  const submissions=visibleRecords.map(value=>({
   id:value.id,type:value.type,name:value.name,title:value.title,body:value.body,source:value.source,
   createdAt:value.reviewedAt||value.submittedAt,autoPublished:value.autoPublished===true,verified:value.verified===true,
   ownerId:value.ownerId||"",contactPublic:["marketplace","service","job","candidate"].includes(value.type)&&(value.contactPublic===true||value.publicContact===true),contactPublicValue:["marketplace","service","job","candidate"].includes(value.type)&&(value.contactPublic===true||value.publicContact===true)?(value.contactPublicValue||value.contact||""):"",serviceCategory:value.serviceCategory||"",evidenceTier:value.evidenceTier||"",serviceUrl:value.type==="service"&&/^https:\/\//i.test(String(value.serviceUrl||""))?value.serviceUrl:"",ownerName:(value.type==="archive"||value.type==="photo")?(value.ownerName||value.name||""):"",marketCategory:value.marketCategory||"",bookMode:value.type==="marketplace"&&value.marketCategory==="book"?value.bookMode||"sale":"",bookPrice:value.type==="marketplace"&&value.marketCategory==="book"?Number(value.bookPrice)||0:0,bookCurrency:value.type==="marketplace"&&value.marketCategory==="book"?value.bookCurrency||"YER":"",jobRegion:value.type==="job"||value.type==="candidate"?value.jobRegion||"":"",jobCategory:value.type==="job"||value.type==="candidate"?value.jobCategory||"":"",lostFoundKind:value.type==="lost_found"?value.lostFoundKind||"":"",lostFoundStatus:value.type==="lost_found"?value.lostFoundStatus||"":"",occurredAt:value.type==="lost_found"||value.type==="service_fault"?value.occurredAt||"":"",serialNumber:value.type==="lost_found"?value.serialNumber||"":"",faultCategory:value.type==="service_fault"?value.faultCategory||"":"",location:value.location||"",
   hasAttachment:!!value.attachment,attachmentName:value.attachment?.name||"",attachmentUrl:(value.type==="archive"||value.type==="photo")&&["image/jpeg","image/png","image/webp"].includes(value.attachment?.mimeType)?"/public/community-submissions/attachment?id="+encodeURIComponent(value.id):""
  }));
  return json({submissions,listDegraded:result.listDegraded});
 }
 if(req.method==="POST"&&path==="/public/community-submissions"){
  if(!env.ADMINS)return json({error:"Submission store unavailable."},503);
  const b=await readJson(req,path==="/public/community-submissions"?480000:path==="/content"?700000:16384);
  if(String(b.website||"").trim())return json({error:"تعذر التحقق من الطلب."},400);
  const types=new Set(["author","family","archive","marketplace","landmark","figure","photo","initiative","service","lost_found","service_fault","job","candidate"]);
  const clean=(v,max)=>(typeof v==="string"?v:"").replace(/[\u0000-\u001F\u007F]/g," ").replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi," ").replace(/<[^>]*>/g," ").replace(/\b(?:javascript|vbscript|data|file)\s*:/gi,"blocked:").replace(/\bon[a-z]+\s*=/gi,"blocked=").trim().slice(0,max);
  const suspiciousUrl=value=>{const urls=String(value||"").match(/(?:https?:\/\/|www\.)[^\s<>"']+/gi)||[];return urls.some(raw=>{try{const url=new URL(raw.startsWith("www.")?"https://"+raw:raw);return url.protocol!=="https:"||!!url.username||!!url.password||/(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|cutt\.ly|is\.gd|tiny\.cc|ow\.ly|shorturl\.at)$/i.test(url.hostname)||/^(?:localhost|127\.|10\.|192\.168\.)/.test(url.hostname)}catch{return true}})};
  const maskPII=value=>String(value||"").replace(/((?:رقم\s*)?(?:البطاقة|الهوية|الجواز|الوثيقة|القيد|passport|identity\s*card|national\s*id)\s*(?:رقم|number|no)?\s*[:#-]?\s*)[\dA-Za-z-]{5,}/giu,"$1[مخفي]").replace(/\b\d{10,14}\b/g,"[رقم وثيقة مخفي]");
  const type=String(b.type||"");
  const name=maskPII(clean(b.name,120)),title=maskPII(clean(b.title,180)),body=maskPII(clean(b.body,5000)),source=clean(b.source,1000),location=maskPII(clean(b.location,120)),contact=clean(b.contact,160),ownerName=maskPII(clean(b.ownerName,160)),marketCategory=clean(b.marketCategory,40),bookMode=clean(b.bookMode,20)||"sale",bookPrice=Number(b.bookPrice||0),bookCurrency=clean(b.bookCurrency,6)||"YER",serviceCategory=clean(b.serviceCategory,40),evidenceTier=clean(b.evidenceTier,40),serviceUrl=clean(b.serviceUrl,600),jobRegion=clean(b.jobRegion,40),jobCategory=clean(b.jobCategory,40),lostFoundKind=clean(b.lostFoundKind,40),lostFoundStatus=clean(b.lostFoundStatus,20),occurredAt=clean(b.occurredAt,10),serialNumber=clean(b.serialNumber,80),faultCategory=clean(b.faultCategory,40);
  if(/(?:javascript|vbscript|data|file)\s*:/i.test([b.name,b.title,b.body,b.location,b.source].join(" "))||[b.name,b.title,b.body,b.location].some(suspiciousUrl)||suspiciousUrl(source))return json({error:"احذف الروابط أو التعليمات غير الآمنة قبل الإرسال. يسمح برابط HTTPS موثوق في خانة المصدر فقط."},400);
  if(!types.has(type)||!name||!title||!body||b.publishConsent!==true)return json({error:"A valid category, name, title, content and rights consent are required."},400);
  if(publicType&&type!==publicType)return json({error:"نوع المساهمة لا يطابق مسار الإرسال."},400);
  if(type==="job"||type==="candidate"){
   const validRegions=["hubaish_ibb","sanaa_other","saudi","gulf","remote"];
   const validCategories=["construction","hospitality","sales","transport","education_health","technology","trades"];
   if(!validRegions.includes(jobRegion)||!validCategories.includes(jobCategory))return json({error:"حدد منطقة العمل والمجال المهني من الخيارات المتاحة."},400);
   if(type==="job"&&!contact)return json({error:"أدخل وسيلة تواصل خاصة بصاحب الوظيفة حتى يتمكن المشرف من مراجعتها."},400);
  }
  if(type==="lost_found"){
   const parsedDate=/^\d{4}-\d{2}-\d{2}$/.test(occurredAt)?new Date(occurredAt+"T00:00:00Z"):null;
   if(!location||!occurredAt||!parsedDate||Number.isNaN(parsedDate.getTime())||parsedDate.toISOString().slice(0,10)!==occurredAt||!["lost","found"].includes(lostFoundStatus)||!["identity_document","phone","keys","personal_item","solar_panel","solar_equipment","other"].includes(lostFoundKind))return json({error:"حدد نوع البلاغ وحالته وتاريخه وموقعه داخل حبيش."},400);
   if(b.publicContact===true)return json({error:"لا يمكن نشر وسيلة التواصل علناً في بلاغات المفقودات."},400);
  }
  if(type==="service_fault"){
   const parsedDate=/^\d{4}-\d{2}-\d{2}$/.test(occurredAt)?new Date(occurredAt+"T00:00:00Z"):null;
   if(!location||!occurredAt||!parsedDate||Number.isNaN(parsedDate.getTime())||parsedDate.toISOString().slice(0,10)!==occurredAt||
      !["electricity","water","roads","telecom","solar_equipment","other"].includes(faultCategory))
     return json({error:"حدد نوع العطل وموقعه وتاريخه داخل حبيش."},400);
   if(b.publicContact===true)return json({error:"لا يمكن نشر وسيلة التواصل علناً في بلاغات أعطال الخدمات."},400);
  }
  if(serialNumber&&!["lost_found"].includes(type))return json({error:"الرقم التسلسلي متاح فقط لبلاغات المفقودات."},400);
  if(type==="marketplace"&&!contact)return json({error:"A contact method is required for a marketplace listing."},400);
  if(type==="marketplace"&&!["shop","artisan","family","driver","service","weekly_market","sale","wanted","book"].includes(marketCategory))return json({error:"A marketplace category is required."},400);
  if(type==="marketplace"&&marketCategory==="book"&&(!["sale","exchange"].includes(bookMode)||!Number.isFinite(bookPrice)||bookPrice<0||!["YER","SAR","USD"].includes(bookCurrency)))return json({error:"بيانات عرض الكتاب أو سعره أو عملته غير صالحة."},400);
  if(type==="service"&&(!["health","education","food","shopping","maintenance","transport","agriculture_water","finance","public_services"].includes(serviceCategory)||!["official_data","historical_ref","dated_project","public_map","unverified"].includes(evidenceTier)))return json({error:"A valid service category and evidence tier are required."},400);
  if(type==="service"&&evidenceTier!=="unverified"&&!source&&!serviceUrl)return json({error:"A documented evidence tier requires a source reference or HTTPS service URL."},400);
  if(type==="service"&&serviceUrl){let parsed;try{parsed=new URL(serviceUrl)}catch{return json({error:"Invalid service URL."},400)}if(parsed.protocol!=="https:"||parsed.username||parsed.password)return json({error:"Service URLs must use HTTPS and contain no embedded credentials."},400)}
  if(b.publicContact===true&&(!contact||!["marketplace","service","job","candidate"].includes(type)))return json({error:"Public contact requires explicit consent and an eligible contact method."},400);
  let attachment=null,attachmentBytes=null;
  if(b.attachment!=null){
   const file=b.attachment,mime=String(file.mimeType||""),allowed=new Set(["application/pdf","text/plain","image/jpeg","image/png","image/webp","application/vnd.openxmlformats-officedocument.wordprocessingml.document"]);
   const match=String(file.dataUrl||"").match(/^data:([\w.+-]+\/[\w.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/);
   if(!allowed.has(mime)||!match||match[1]!==mime||match[2].length>14*1024*1024)return json({error:"Unsupported or oversized attachment."},400);
   attachmentBytes=Uint8Array.from(atob(match[2]),character=>character.charCodeAt(0));
   if(attachmentBytes.byteLength>10*1024*1024)return json({error:"Attachment exceeds the 10 MiB limit."},413);
   if(type!=="lost_found"&&type!=="service_fault"&&(!env.MEDIA_BUCKET||!env.DB?.prepare))return json({error:"Private media storage in R2 and D1 is not ready. The submission was not accepted."},503);
   attachment={name:clean(file.name,120)||"attachment",mimeType:mime,size:attachmentBytes.byteLength};
  }
  if(type==="photo"&&(!attachment||!/^image\/(?:jpeg|png|webp)$/.test(attachment.mimeType)||!source))return json({error:"A photo needs an image file and source details."},400);
  const ip=String(req.headers.get("CF-Connecting-IP")||"unknown"),ipHash=b64u(await crypto.subtle.digest("SHA-256",enc(ip)));
  const rateKey="community-submit-rate:"+ipHash,rate=await env.ADMINS.get(rateKey,"json")||{count:0};
  if(Number(rate.count||0)>=6)return json({error:"تم بلوغ حد الإرسال اليومي. حاول غداً."},429);
  const dedupePayload={
   type,
   name:name.normalize("NFKC").toLocaleLowerCase("ar"),
   title:title.normalize("NFKC").toLocaleLowerCase("ar"),
   body:body.normalize("NFKC").toLocaleLowerCase("ar"),
   source:source.normalize("NFKC").toLocaleLowerCase("ar"),
   location:location.normalize("NFKC").toLocaleLowerCase("ar"),
   contact:contact.normalize("NFKC").toLocaleLowerCase("ar"),
   ownerName:ownerName.normalize("NFKC").toLocaleLowerCase("ar"),
   publicContact:b.publicContact===true,
   marketCategory,bookMode,bookPrice,bookCurrency,serviceCategory,evidenceTier,serviceUrl,jobRegion,jobCategory,lostFoundKind,lostFoundStatus,occurredAt,serialNumber,faultCategory,
   attachment:attachment?{
    name:attachment.name,
    mimeType:attachment.mimeType,
    digest:b64u(await crypto.subtle.digest("SHA-256",attachmentBytes))
   }:null
  };
  const fingerprint=b64u(await crypto.subtle.digest("SHA-256",enc(JSON.stringify(dedupePayload)))),duplicateKey="community-submit-dedupe:"+fingerprint;
  if(await env.ADMINS.get(duplicateKey))return json({error:"وصلتنا مساهمة مشابهة مؤخراً. راجع إعلانك السابق قبل التكرار."},409);
  const contributorActor=await resolveIdentityAccount(req,env);
  const id=crypto.randomUUID(),submittedAt=new Date().toISOString(),autoPublished=type==="lost_found";
  const storagePath=attachmentBytes&&type!=="lost_found"&&type!=="service_fault"?"visitor-media/"+id:"";
  if(storagePath)attachment={storage:"r2",key:storagePath,name:attachment.name,mimeType:attachment.mimeType,size:attachmentBytes.byteLength};
  const record={id,type,ownerId:marketplaceActor?.id||contributorActor?.id||"",name,title,body,source,location,contact,occurredAt:type==="lost_found"||type==="service_fault"?occurredAt:"",serialNumber:type==="lost_found"?serialNumber:"",faultCategory:type==="service_fault"?faultCategory:"",ownerName:type==="archive"?ownerName:type==="photo"?(ownerName||name):"",marketCategory:type==="marketplace"?marketCategory:"",bookMode:type==="marketplace"&&marketCategory==="book"?bookMode:"",bookPrice:type==="marketplace"&&marketCategory==="book"?bookPrice:0,bookCurrency:type==="marketplace"&&marketCategory==="book"?bookCurrency:"",serviceCategory:type==="service"?serviceCategory:"",jobRegion:type==="job"||type==="candidate"?jobRegion:"",jobCategory:type==="job"||type==="candidate"?jobCategory:"",evidenceTier:type==="service"?evidenceTier:"",serviceUrl:type==="service"?serviceUrl:"",lostFoundKind:type==="lost_found"?lostFoundKind:"",lostFoundStatus:type==="lost_found"?lostFoundStatus:"",publicContact:type!=="lost_found"&&type!=="service_fault"&&b.publicContact===true&&["marketplace","service","job","candidate"].includes(type),publishConsent:true,attachment:type==="lost_found"||type==="service_fault"?null:attachment,submittedAt,reviewedAt:autoPublished?submittedAt:"",reviewedBy:autoPublished?"system:safe-auto-publish":"",status:autoPublished?"approved":"pending",autoPublished,verified:false};
  const storageKey=autoPublished?"community-published:"+id:"community-submission:"+id;
  const metadata={name,title,landmarkName:title,location,body,source,photographer:name,license:"",mediaType:type==="photo"?"photo":"attachment",fileName:attachment?.name||"",ownerName};
  let objectStored=false,d1Stored=false,kvStored=false;
  try{
   if(storagePath){
    await env.MEDIA_BUCKET.put(storagePath,attachmentBytes,{httpMetadata:{contentType:attachment.mimeType,contentDisposition:"inline"},customMetadata:{submissionId:id,photographer:name,location,mediaType:type,status:record.status}});
    objectStored=true;
    await env.DB.prepare("INSERT INTO visitor_media_submissions (id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at,reviewed_at,reviewed_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
     .bind(id,type==="photo"?"photo":"attachment",record.status,"r2","",storagePath,attachment.mimeType,attachmentBytes.byteLength,JSON.stringify(metadata),submittedAt,record.reviewedAt||null,record.reviewedBy||null).run();
    d1Stored=true;
   }
   await env.ADMINS.put(storageKey,JSON.stringify(record),{expirationTtl:autoPublished?60*60*24*365:60*60*24*90});
   kvStored=true;
   await mutateRecordIndex(env,SUBMISSIONS_INDEX_KEY,submissionPrefixes,id,"add");
   await env.ADMINS.put(duplicateKey,id,{expirationTtl:60*60*24*3});
   await env.ADMINS.put(rateKey,JSON.stringify({count:Number(rate.count||0)+1}),{expirationTtl:86400});
   if(autoPublished)await recordPublishedUpdate(env,{kind:type,label:type==="marketplace"?"إعلان سوق جديد":"بلاغ مفقودات",title,targetId:id,targetKind:"community",updateKey:type+":"+id}).catch(()=>false);
  }catch(error){
   if(kvStored)await env.ADMINS.delete(storageKey).catch(()=>{});
   if(d1Stored)await env.DB.prepare("DELETE FROM visitor_media_submissions WHERE id=?").bind(id).run().catch(()=>{});
   if(objectStored)await env.MEDIA_BUCKET.delete(storagePath).catch(()=>{});
   await mutateRecordIndex(env,SUBMISSIONS_INDEX_KEY,submissionPrefixes,id,"remove").catch(()=>{});
   await env.ADMINS.delete(duplicateKey).catch(()=>{});
   return json({error:"تعذر حفظ المساهمة في التخزين وقاعدة البيانات. لم يتم قبول الإرسال."},503);
  }
  return json({ok:true,id,status:record.status,autoPublished,verified:false,storage:storagePath?"r2":"metadata",...communitySubmissionConfirmation(type,autoPublished)},201);
 }
 if(req.method==="GET"&&path==="/setup/status"){
  if(!env.ADMINS)return json({error:"ADMINS KV binding is missing."},503);
  const index=await loadAdminIndex(env,req);
  return json({setupRequired:index.complete&&index.usernames.length===0,configured:true,adminIndexReady:index.complete,kvListOk:typeof index.kvListOk==="boolean"?index.kvListOk:null,kvListCheckedAt:index.kvListCheckedAt||null,adminIndexIssue:ADMIN_INDEX_ISSUES.has(index.migrationIssue)?index.migrationIssue:null,bootstrapKeyConfigured:!!env.BOOTSTRAP_KEY});
 }
 if(!env.ADMINS||!env.GITHUB_TOKEN||!env.SESSION_SECRET) return json({error:"Configure ADMINS KV, GITHUB_TOKEN and SESSION_SECRET."},500);
 if(req.method==="POST"&&path==="/setup"){
  const b=await readJson(req,path==="/public/community-submissions"?480000:path==="/content"?700000:16384),adminIndex=await loadAdminIndex(env,req);
  if(!adminIndex.complete)return json({error:"Initial setup is closed because the administrator index is not yet reliable. Try again after KV recovery."},409);
  if(adminIndex.usernames.length)return json({error:"Initial setup already completed."},409);
  const setupIp=String(req.headers.get("CF-Connecting-IP")||"unknown");
  const setupIpHash=b64u(await crypto.subtle.digest("SHA-256",enc(setupIp)));
  const setupRateKey="setup-fail:"+setupIpHash;
  const setupRate=await env.ADMINS.get(setupRateKey,"json")||{count:0};
  if(Number(setupRate.count||0)>=6)return json({error:"Initial setup attempts are temporarily limited."},429,{"Retry-After":"900"});
  if(!env.BOOTSTRAP_KEY||b.bootstrapKey!==env.BOOTSTRAP_KEY){
   await env.ADMINS.put(setupRateKey,JSON.stringify({count:Number(setupRate.count||0)+1}),{expirationTtl:900});
   return json({error:"Invalid bootstrap key."},403);
  }
  await env.ADMINS.delete(setupRateKey);
  const username=uname(b.username),password=String(b.password||"");if(!username||password.length<12)return json({error:"Username required; password must be at least 12 characters."},400);
  await saveUser(env,{username,displayName:String(b.displayName||username).slice(0,80),role:"super_admin",disabled:false,sessionVersion:sessionVersion(),createdAt:new Date().toISOString()},password,req);
  await log(env,{actor:username,action:"bootstrap_super_admin"});return json({ok:true,message:"Admin created. Remove BOOTSTRAP_KEY secret now."},201)
 }
 if(req.method==="POST"&&path==="/auth/login"){
  const b=await readJson(req,path==="/public/community-submissions"?480000:path==="/content"?700000:16384),username=uname(b.username),password=String(b.password||""),user=username?await getUser(env,username):null;
  const ip=String(req.headers.get("CF-Connecting-IP")||"unknown");
  const ipHash=b64u(await crypto.subtle.digest("SHA-256",enc(ip)));
  const attemptKey="login-fail:"+ipHash+":"+username,ipAttemptKey="login-ip-fail:"+ipHash;
  const attempts=await env.ADMINS.get(attemptKey,"json")||{count:0};
  const ipAttempts=await env.ADMINS.get(ipAttemptKey,"json")||{count:0};
  if(Number(attempts.count||0)>=8||Number(ipAttempts.count||0)>=30)return json({error:"تم إيقاف محاولات الدخول مؤقتاً. حاول بعد 15 دقيقة."},429,{"Retry-After":"900"});
  let passwordValid=false;
  if(user&&!user.disabled){try{passwordValid=await passwordMatches(password,user)}catch{passwordValid=false}}
  if(!passwordValid){
   await env.ADMINS.put(attemptKey,JSON.stringify({count:Number(attempts.count||0)+1}),{expirationTtl:900});
   await env.ADMINS.put(ipAttemptKey,JSON.stringify({count:Number(ipAttempts.count||0)+1}),{expirationTtl:900});
   return json({error:"اسم المستخدم أو كلمة المرور غير صحيحة."},401);
  }
  await env.ADMINS.delete(attemptKey);
  const ttl=b.remember===true?30*86400000:8*3600000,token=await issue({sub:user.username,role:user.role,ver:versionOf(user),exp:Date.now()+ttl},env.SESSION_SECRET);
  await log(env,{actor:username,action:"login"});return json({token,expiresIn:ttl,user:{username,displayName:user.displayName,role:user.role}})
 }
 const actor=await auth(req,env);if(!actor)return json({error:"انتهت الجلسة أو بيانات الدخول غير صالحة."},401);
 const liveAppAdminResponse=await handleLiveAppAdminRoute(req,env,path,actor);if(liveAppAdminResponse)return liveAppAdminResponse;

 if(req.method==="POST"&&path==="/api/rates/sync-now"){
  if(actor.role!=="super_admin")return json({error:"يتطلب مزامنة أسعار السوق صلاحية المشرف العام."},403);
  try{
   const snapshot=await refreshYemenMarketRates(env);
   const age=Date.now()-Date.parse(snapshot.sourceUpdatedAt||"");
   const stale=!Number.isFinite(age)||age<0||age>24*60*60*1000;
   await log(env,{actor:actor.username,action:"sync_yemen_market_rates_now",source:snapshot.source,fallback:snapshot.fallback===true,sourceUpdatedAt:snapshot.sourceUpdatedAt,stale,storage:snapshot.storage||null});
   return json({ok:true,source:snapshot.source,sourceUrl:snapshot.sourceUrl,sourceUpdatedAt:snapshot.sourceUpdatedAt,updatedAt:snapshot.updatedAt,sourceAgeHours:Number.isFinite(age)?Math.max(0,Math.floor(age/3600000)):null,stale,fallback:snapshot.fallback===true,markets:snapshot.markets,storage:snapshot.storage||null});
  }catch(error){
   return json({error:"تعذرت مزامنة أسعار السوق تلقائياً: "+String(error?.message||"refresh failed").slice(0,180)},503);
  }
 }

 if(req.method==="GET"&&path==="/admin/gold-partner/requests"){
  if(actor.role!=="super_admin")return json({error:"يتطلب عرض طلبات الشراكة صلاحية المشرف العام."},403);
  const result=await env.ADMINS.list({prefix:GOLD_PARTNER_PREFIX,limit:100});
  if(!result||!Array.isArray(result.keys))return json({error:"قائمة طلبات الشراكة غير متاحة."},503);
  const requests=[];
  for(const key of result.keys){
   const record=await env.ADMINS.get(String(key.name||""),"json");
   if(record)requests.push(record);
  }
  requests.sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt));
  return json({requests,listDegraded:result.list_complete!==true&&!!result.cursor});
 }
 if(req.method==="PATCH"&&path==="/admin/gold-partner/requests"){
  if(actor.role!=="super_admin")return json({error:"يتطلب تحديث حالة طلب الشراكة صلاحية المشرف العام."},403);
  const body=await readJson(req,4096),id=String(body.id||""),status=String(body.status||"");
  if(!WIN_WIN_UUID.test(id)||!["reviewing","accepted","rejected"].includes(status))return json({error:"حدد طلباً وحالة مراجعة صحيحة."},400);
  const key=GOLD_PARTNER_PREFIX+id,record=await env.ADMINS.get(key,"json");
  if(!record)return json({error:"طلب الشراكة غير موجود."},404);
  const updated={...record,status,reviewedAt:new Date().toISOString(),reviewedBy:actor.username};
  await env.ADMINS.put(key,JSON.stringify(updated),{expirationTtl:180*86400});
  await log(env,{actor:actor.username,action:"review_gold_partner_request",target:id,status});
  return json({ok:true,id,status,updatedAt:updated.reviewedAt});
 }

 if(path.startsWith("/review/")&&actor.role!=="super_admin")return json({error:"يتطلب هذا الإجراء صلاحية المشرف العام."},403);
  if(req.method==="POST"&&path==="/api/admin/rates"){
   if(actor.role!=="super_admin")return json({error:"يتطلب تحديث أسعار السوق صلاحية المشرف العام."},403);
   const b=await readJson(req,8192),market=String(b.market||""),source=String(b.source||"تحديث يدوي للمشرف").trim().slice(0,120)||"تحديث يدوي للمشرف",sourceUrl=String(b.sourceUrl||"").trim();
   if(!["sanaa","aden"].includes(market))return json({error:"حدد سوق صنعاء أو عدن."},400);
   if(sourceUrl){let parsed;try{parsed=new URL(sourceUrl)}catch{return json({error:"رابط المصدر غير صالح."},400)}if(parsed.protocol!=="https:"||parsed.username||parsed.password)return json({error:"رابط المصدر يجب أن يستخدم HTTPS."},400)}
   const input=b.rates||{},normalized={};
   for(const currency of ["USD","SAR"]){
    const row=input[currency]||input[currency.toLowerCase()],value={buy:Number(row?.buy),sell:Number(row?.sell)};
    if(!validLocalMarketRate(market,currency,value))return json({error:"قيم الشراء والبيع خارج الحدود أو ترتيبها غير صحيح: "+currency},400);
    const manualTimestamp=new Date().toISOString();
    normalized[currency]={...value,updatedAt:manualTimestamp,priceUpdatedAt:manualTimestamp,verifiedAt:manualTimestamp};
   }
   const previous=await getLocalMarketRates(env),markets={sanaa:{name:"صنعاء / إب",rates:{}},aden:{name:"عدن",rates:{}},...(previous?.markets||{})};
   markets[market]={...markets[market],name:market==="sanaa"?"صنعاء / إب":"عدن",rates:normalized,fallback:false};
   const now=new Date().toISOString(),stored={schemaVersion:1,source,sourceUrl,sourceApiUrl:previous?.sourceApiUrl||LOCAL_MARKET_RATES_SOURCE,sourceUpdatedAt:sourceUpdatedAtFromMarkets(markets)||now,updatedAt:now,fallback:false,updatedBy:actor.username,markets};
   let storage;
   try{storage=await persistLocalMarketRates(env,stored)}
   catch(error){return json({error:"تعذر مزامنة التحديث مع D1 وKV: "+String(error?.message||"storage unavailable"),storage:{d1:error?.d1Stored===true,kv:error?.kvStored===true}},503)}
   await log(env,{actor:actor.username,action:"update_yemen_market_rates",market,storage});
   return json({ok:true,market,updatedAt:now,source,markets:stored.markets,storage},200,{"Cache-Control":"no-store"});
  }
  if(req.method==="POST"&&path==="/admin/daily-rates"){
  if(actor.role!=="super_admin")return json({error:"يتطلب تحديث أسعار الصرف والسلع صلاحية المشرف العام."},403);
  const b=await readJson(req,24000),rows=Array.isArray(b.rates)?b.rates:[];
  if(!rows.length||rows.length>30)return json({error:"أرسل من 1 إلى 30 بنداً معتمداً."},400);
  const allowedTypes=new Set(["currency","fuel","gas","grain","commodity"]),rates=[];
  for(const row of rows){
   const type=String(row.type||""),name=String(row.name||"").replace(/[\u0000-\u001F\u007F]/g," ").trim().slice(0,100),unit=String(row.unit||"").trim().slice(0,40),source=String(row.source||"").trim().slice(0,300),sourceUrl=String(row.sourceUrl||"").trim(),value=Number(row.value),market=String(row.market||"").trim(),quoteSide=String(row.quoteSide||"both");
   if(!allowedTypes.has(type)||!name||!unit||!source||!Number.isFinite(value)||value<=0||value>100000000)return json({error:"كل بند يحتاج اسماً ونوعاً ووحدة وقيمة موجبة ومصدراً."},400);
   if(market&&!["صنعاء","عدن","حبيش","غير محدد"].includes(market))return json({error:"السوق المحدد غير معتمد."},400);
   if(type==="currency"&&!["both","buy","sell"].includes(quoteSide))return json({error:"حدد اتجاه تسعير العملة."},400);
   if(sourceUrl){let parsed;try{parsed=new URL(sourceUrl)}catch{return json({error:"رابط المصدر غير صالح."},400)}if(parsed.protocol!=="https:"||parsed.username||parsed.password)return json({error:"روابط المصادر يجب أن تستخدم HTTPS دون بيانات دخول."},400)}
   rates.push({id:crypto.randomUUID(),type,name,market,quoteSide:type==="currency"?quoteSide:"both",unit,value,source,sourceUrl,updatedAt:new Date().toISOString(),updatedBy:actor.username});
  }
  const previous=await getManualDailyRatesSnapshot(env);
  const rateKey=item=>[item.type,item.name,item.market||"",item.quoteSide||"both"].join("|");
  const merged=new Map((Array.isArray(previous?.rates)?previous.rates:[]).map(item=>[rateKey(item),item]));
  for(const item of rates){const key=rateKey(item),old=merged.get(key)||{},history=Array.isArray(old.history)?old.history.slice():[];history.push({date:item.updatedAt.slice(0,10),updatedAt:item.updatedAt,value:item.value,unit:item.unit,source:item.source,market:item.market,quoteSide:item.quoteSide});merged.set(key,{...old,...item,history:history.slice(-90)});}
  const stored={schemaVersion:1,updatedAt:new Date().toISOString(),rates:[...merged.values()].slice(-30)};
  let d1Stored=false,kvStored=false;
  if(env.DB?.prepare){
   try{
    await env.DB.prepare("INSERT INTO daily_market_rates(id,source_name,source_url,source_date,fetched_at,status,data_json) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET source_name=excluded.source_name,source_url=excluded.source_url,source_date=excluded.source_date,fetched_at=excluded.fetched_at,status=excluded.status,data_json=excluded.data_json")
     .bind("manual","أسعار حبيش — تحديث يدوي","",stored.updatedAt.slice(0,10),stored.updatedAt,"fresh",JSON.stringify(stored)).run();
    d1Stored=true;
   }catch{return json({error:"تعذر حفظ التحديث اليدوي في قاعدة D1. لم تُحدّث نسخة KV."},503)}
  }
  try{await env.ADMINS.put(DAILY_RATES_KEY,JSON.stringify(stored),{expirationTtl:60*60*24*30});kvStored=true}catch{}
  if(!d1Stored&&!kvStored)return json({error:"تعذر حفظ أسعار حبيش في D1 وKV."},503);
  await log(env,{actor:actor.username,action:"update_daily_rates",count:rates.length,storage:{d1:d1Stored,kv:kvStored}});
  return json({ok:true,updatedAt:stored.updatedAt,count:rates.length,total:stored.rates.length,storage:{d1:d1Stored,kv:kvStored}},201);
 }
 if(req.method==="POST"&&path==="/admin/bulletins"){
  if(!["super_admin","editor"].includes(actor.role))return json({error:"لا تملك صلاحية نشر إعلانات المجتمع."},403);
  const b=await readJson(req,12000),title=String(b.title||"").replace(/[\u0000-\u001F\u007F]/g," ").trim().slice(0,180),body=String(b.body||"").replace(/[\u0000-\u001F\u007F]/g," ").trim().slice(0,4000),category=String(b.category||""),location=String(b.location||"").trim().slice(0,120),source=String(b.source||"").trim().slice(0,500),sourceUrl=String(b.sourceUrl||"").trim(),expiresAt=String(b.expiresAt||"");
  if(!title||!body||!["health","education","roads","general"].includes(category)||!expiresAt||!Number.isFinite(Date.parse(expiresAt))||Date.parse(expiresAt)<=Date.now())return json({error:"العنوان والوصف والتصنيف وتاريخ انتهاء مستقبلي مطلوبة."},400);
  if(sourceUrl){let parsed;try{parsed=new URL(sourceUrl)}catch{return json({error:"رابط المصدر غير صالح."},400)}if(parsed.protocol!=="https:"||parsed.username||parsed.password)return json({error:"رابط المصدر يجب أن يستخدم HTTPS."},400)}
  const current=await env.ADMINS.get(BULLETINS_KEY,"json")||{items:[]},item={id:crypto.randomUUID(),title,body,category,location,source,sourceUrl,createdAt:new Date().toISOString(),expiresAt,createdBy:actor.username};
  const items=[item,...(Array.isArray(current.items)?current.items:[])].slice(0,100),stored={schemaVersion:1,updatedAt:new Date().toISOString(),items};
  await env.ADMINS.put(BULLETINS_KEY,JSON.stringify(stored));
  await recordPublishedUpdate(env,{kind:"bulletin",label:"إعلان مجتمعي",title,targetId:item.id,targetKind:"bulletin",updateKey:"bulletin:"+item.id}).catch(()=>false);
  await log(env,{actor:actor.username,action:"publish_bulletin",target:item.id,category});
  return json({ok:true,item},201);
 }
 if(req.method==="GET"&&path==="/review/photo-submissions/media"){
  const id=String(u.searchParams.get("id")||"");
  if(!/^[0-9a-f-]{20,40}$/i.test(id))return json({error:"Invalid media id."},400);
  const record=await loadVisitorMediaSubmission(env,id,"pending");
  if(!record||!record.attachment)return json({error:"Pending media not found."},404);
  return visitorMediaResponse(req,env,record.attachment,false);
 }
 if(req.method==="GET"&&path==="/review/community-submissions"){
  const result=await indexedRecords(env,SUBMISSIONS_INDEX_KEY,submissionPrefixes,["community-submission:"],value=>value.status==="pending");
  const submissions=result.records.map(value=>({
   id:value.id,type:value.type,name:value.name,title:value.title,body:value.body,source:value.source,contact:value.contact,location:value.location||"",ownerName:value.ownerName||"",marketCategory:value.marketCategory||"",bookMode:value.bookMode||"",bookPrice:Number(value.bookPrice)||0,bookCurrency:value.bookCurrency||"",serviceCategory:value.serviceCategory||"",jobRegion:value.jobRegion||"",jobCategory:value.jobCategory||"",evidenceTier:value.evidenceTier||"",serviceUrl:value.serviceUrl||"",
   publicContact:!!value.publicContact,submittedAt:value.submittedAt,occurredAt:value.occurredAt||"",faultCategory:value.faultCategory||"",
   attachment:value.attachment?{name:value.attachment.name,mimeType:value.attachment.mimeType}:null
  }));
  return json({submissions,listDegraded:result.listDegraded});
 }
 if(req.method==="GET"&&path==="/review/community-submissions/attachment"){
  const id=String(u.searchParams.get("id")||"");
  if(!/^[0-9a-f-]{20,40}$/i.test(id))return json({error:"Invalid submission id."},400);
  const value=await env.ADMINS.get("community-submission:"+id,"json");
  if(!value||value.status!=="pending"||!value.attachment)return json({error:"Pending attachment not found."},404);
  if(value.attachment.storage==="r2"){
   if(!env.DB?.prepare||!env.MEDIA_BUCKET)return json({error:"Private attachment storage unavailable."},503);
   const result=await env.DB.prepare("SELECT status,storage_provider,storage_path,mime_type,byte_size FROM visitor_media_submissions WHERE id=? LIMIT 1").bind(id).all();
   const row=result?.results?.[0];
   if(!row||row.status!=="pending"||row.storage_provider!=="r2"||row.storage_path!==value.attachment.key||row.mime_type!==value.attachment.mimeType)return json({error:"Pending attachment not found."},404);
   return visitorMediaResponse(req,env,{storage:"r2",key:row.storage_path,name:value.attachment.name,mimeType:row.mime_type,size:Number(row.byte_size||0)},false);
  }
  const match=String(value.attachment.dataUrl||"").match(/^data:([\w.+-]+\/[\w.+-]+);base64,([A-Za-z0-9+/]+={0,2})$/);
  if(!match)return json({error:"Stored attachment is invalid."},500);
  const bytes=Uint8Array.from(atob(match[2]),c=>c.charCodeAt(0));
  const filename=String(value.attachment.name||"attachment").replace(/[^\p{L}\p{N}._-]/gu,"_").slice(0,100)||"attachment";
  return new Response(bytes,{status:200,headers:{...SECURITY_HEADERS,"Content-Type":match[1],"Content-Length":String(bytes.length),"Content-Disposition":"inline; filename*=UTF-8''"+encodeURIComponent(filename),"Cache-Control":"no-store"}});
 }
 if(req.method==="PATCH"&&path==="/review/community-submissions"){
  const b=await readJson(req,path==="/public/community-submissions"?480000:path==="/content"?700000:16384),id=String(b.id||""),key="community-submission:"+id;
  if(!/^[0-9a-f-]{20,40}$/i.test(id))return json({error:"Invalid submission id."},400);
  const record=await env.ADMINS.get(key,"json");
  if(!record||record.status!=="pending")return json({error:"Pending submission not found."},404);
  if(b.action==="reject"){
   if(record.attachment?.storage==="r2"){
    const rejectedAt=new Date().toISOString();
    await env.DB.prepare("UPDATE visitor_media_submissions SET status=?,reviewed_at=?,reviewed_by=? WHERE id=? AND status='pending'").bind("rejected",rejectedAt,actor.username,id).run();
    await env.MEDIA_BUCKET.delete(record.attachment.key).catch(()=>{});
   }
   await env.ADMINS.delete(key);await mutateRecordIndex(env,SUBMISSIONS_INDEX_KEY,submissionPrefixes,id,"remove");await log(env,{actor:actor.username,action:"reject_community_submission",target:id,type:record.type});
   return json({ok:true,status:"rejected"});
  }
  if(b.action!=="approve"||record.publishConsent!==true)return json({error:"Explicit rights approval is required."},400);
  const reviewedAt=new Date().toISOString();
  if(record.attachment?.storage==="r2"){
   const result=await env.DB.prepare("UPDATE visitor_media_submissions SET status=?,reviewed_at=?,reviewed_by=? WHERE id=? AND status='pending'").bind("approved",reviewedAt,actor.username,id).run();
   if(Number(result?.meta?.changes||0)!==1)return json({error:"تعذر تحديث حالة مرفق المساهمة في D1. لم يتم النشر."},503);
  }
  const approved={id,type:record.type,name:record.name,title:record.title,body:record.body,source:record.source,ownerName:record.ownerName||"",marketCategory:record.marketCategory||"",serviceCategory:record.serviceCategory||"",jobRegion:record.jobRegion||"",jobCategory:record.jobCategory||"",evidenceTier:record.evidenceTier||"",serviceUrl:record.type==="service"?record.serviceUrl||"":"",
   lostFoundKind:record.type==="lost_found"?record.lostFoundKind||"":"",lostFoundStatus:record.type==="lost_found"?record.lostFoundStatus||"":"",faultCategory:record.type==="service_fault"?record.faultCategory||"":"",occurredAt:record.type==="lost_found"||record.type==="service_fault"?record.occurredAt||"":"",
   contactPublic:["marketplace","service","job","candidate"].includes(record.type)&&record.publicContact===true,
   contactPublicValue:["marketplace","service","job","candidate"].includes(record.type)&&record.publicContact===true?record.contact:"",
   attachment:record.attachment||null,location:record.location||"",submittedAt:record.submittedAt,reviewedAt,reviewedBy:actor.username,status:"approved"};
  await env.ADMINS.put("community-published:"+id,JSON.stringify(approved),{expirationTtl:60*60*24*365});
  await env.ADMINS.delete(key);await mutateRecordIndex(env,SUBMISSIONS_INDEX_KEY,submissionPrefixes,id,"add");
  const communityMeta={archive:{kind:"archive",label:"وثيقة جديدة"},photo:{kind:"photo",label:"صورة جديدة"},marketplace:{kind:"marketplace",label:"إعلان سوق جديد"},service:{kind:"service",label:"خدمة محلية جديدة"},lost_found:{kind:"lost_found",label:"بلاغ مفقودات جديد"},service_fault:{kind:"service_fault",label:"عطل خدمة جديد"},figure:{kind:"figure",label:"شخصية جديدة"},author:{kind:"author",label:"مؤلف جديد"},family:{kind:"family",label:"ملف أسرة جديد"},initiative:{kind:"initiative",label:"مبادرة جديدة"},landmark:{kind:"landmark",label:"معلم جديد"},job:{kind:"job",label:"وظيفة شاغرة جديدة"},candidate:{kind:"candidate",label:"باحث عن عمل جديد"}}[record.type]||{kind:"community",label:"إضافة مجتمعية جديدة"};
  await recordPublishedUpdate(env,{...communityMeta,title:record.title,targetId:id,targetKind:"community",updateKey:communityMeta.kind+":"+id}).catch(()=>false);
  await log(env,{actor:actor.username,action:"approve_community_submission",target:id,type:record.type});
  return json({ok:true,status:"approved",id});
 }
 if(req.method==="POST"&&path==="/admin/quick-add"){
  if(!["super_admin","editor"].includes(actor.role))return json({error:"لا تملك صلاحية إضافة المحتوى."},403);
  const b=await readJson(req,18*1024*1024);
  const type=String(b.type||"").trim(),title=String(b.title||"").trim().slice(0,180),name=String(b.name||"").trim().slice(0,120),body=String(b.body||"").trim().slice(0,5000),location=String(b.location||"").trim().slice(0,120),source=String(b.source||"").trim().slice(0,1000);
  if(!["photo","video","archive","author","figure","work","family","marketplace"].includes(type)||!title||!body||!location||b.rightsConsent!==true)return json({error:"أكمل النوع والعنوان والوصف والعزلة وتأكيد حق النشر."},400);
  let attachment=null,attachmentBytes=null;
  if(type==="photo"||type==="archive"){
   const file=b.attachment||{},mime=String(file.mimeType||"");
   const match=String(file.dataUrl||"").match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/);
   if(!match||match[1]!==mime||match[2].length>14*1024*1024)return json({error:"ارفع صورة JPEG أو PNG أو WebP بحجم لا يتجاوز 10 ميغابايت."},400);
   attachmentBytes=Uint8Array.from(atob(match[2]),character=>character.charCodeAt(0));
   if(!env.MEDIA_BUCKET||!env.DB?.prepare)return json({error:"تخزين الوسائط في R2 وD1 غير متاح. لم تتم إضافة الصورة."},503);
   attachment={name:String(file.name||"image.webp").slice(0,120),mimeType:mime,size:attachmentBytes.byteLength};
  }
  const live=(await ghRead(env)).data;
  const knownDistricts=(live.subDistricts||[]).map(x=>String(x.district_name_ar||"").trim()).filter(Boolean);
  if(!knownDistricts.includes(location))return json({error:"اختر عزلة من قائمة مديرية حبيش المعتمدة داخل التطبيق."},400);
  const id="quick-"+crypto.randomUUID(),now=new Date().toISOString();
  if(type==="video"){
   let videoAttachment=null,videoBytes=null,videoUrl=String(b.videoUrl||"").trim();
   if(b.videoAttachment){
    const file=b.videoAttachment,mime=String(file.mimeType||""),match=String(file.dataUrl||"").match(/^data:(video\/(?:mp4|webm));base64,([A-Za-z0-9+/]+={0,2})$/);
    if(!match||match[1]!==mime||match[2].length>14*1024*1024)return json({error:"ارفع فيديو MP4 أو WebM لا يتجاوز 10 ميغابايت."},413);
    videoBytes=Uint8Array.from(atob(match[2]),character=>character.charCodeAt(0));
    if(videoBytes.byteLength>10*1024*1024)return json({error:"الفيديو يتجاوز 10 ميغابايت."},413);
    videoAttachment={name:String(file.name||"video").slice(0,120),mimeType:mime,size:videoBytes.byteLength};
    if(!env.MEDIA_BUCKET||!env.DB?.prepare)return json({error:"تخزين الفيديو في R2 وD1 غير متاح. لم تتم الإضافة."},503);
   }else{
    let parsed;try{parsed=new URL(videoUrl)}catch{return json({error:"ارفع فيديو أو أدخل رابط MP4/WebM مباشر."},400)}
    if(parsed.protocol!=="https:"||parsed.username||parsed.password||!/\.(?:mp4|webm)$/i.test(parsed.pathname))return json({error:"رابط الفيديو يجب أن يكون HTTPS مباشراً بصيغة MP4 أو WebM."},400);
    if(!env.DB?.prepare)return json({error:"قاعدة بيانات الوسائط غير متاحة. لم تتم الإضافة."},503);
   }
   const storedVideoUrl=videoBytes?new URL("/public/quick-add-video?id="+encodeURIComponent(id),u.origin).href:videoUrl;
   live.landmarks.push({id,category:"gallery_media",gallery_only:true,scope:"hubaish_district",media_type:"video",video_url:storedVideoUrl,video_mime_type:videoAttachment?.mimeType||(/\.webm$/i.test(videoUrl)?"video/webm":"video/mp4"),title_ar:title,title_en:title,title_tr:title,title_fr:title,location_ar:location+"، مديرية حبيش",location_en:location+", Hubaish District",location_tr:location+", Hubaish",location_fr:location+", Hubaish",description_ar:body,description_en:body,description_tr:body,description_fr:body,source_text:source||"فيديو أضيف من استوديو المشرفين.",source_url:/^https:\/\//i.test(source)?source:"",image_caption_ar:body,image_alt_ar:title,image_district_ar:location});
   if(JSON.stringify(live).length>700000)return json({error:"ملف المحتوى تجاوز الحد المسموح."},413);
   live.updatedAt=now;live.updatedBy={username:actor.username,displayName:actor.displayName,role:actor.role};
   const storagePath=videoBytes?"visitor-media/"+id.slice(6):"";
   let r2Stored=false,d1Stored=false;
   try{
    if(videoBytes){await env.MEDIA_BUCKET.put(storagePath,videoBytes,{httpMetadata:{contentType:videoAttachment.mimeType,contentDisposition:"inline"},customMetadata:{submissionId:id,photographer:String(b.photographer||actor.displayName||actor.username),location,mediaType:"video",status:"approved"}});r2Stored=true;}
    const metadata={name:name||String(actor.displayName||actor.username),title,landmarkName:title,location,body,source,photographer:String(b.photographer||actor.displayName||actor.username),license:String(b.license||"").trim(),mediaType:"video",mediaUrl:videoBytes?"":videoUrl,fileName:videoAttachment?.name||""};
    await env.DB.prepare("INSERT INTO visitor_media_submissions (id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at,reviewed_at,reviewed_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
     .bind(id,"video","approved",videoBytes?"r2":"link","",storagePath,videoAttachment?.mimeType||(/\.webm$/i.test(videoUrl)?"video/webm":"video/mp4"),videoBytes?.byteLength||0,JSON.stringify(metadata),now,now,actor.username).run();
    d1Stored=true;
    const result=await ghWrite(env,live,actor);
    const liveFeedUpdated=await publishLiveContent(env,live).catch(()=>false);
    await recordPublishedUpdate(env,{kind:"video",label:"فيديو جديد",title,targetId:id,targetKind:"gallery",updateKey:"video:"+id}).catch(()=>false);
    await log(env,{actor:actor.username,action:"quick_add_video",target:id,location,commit:result.commit?.sha||null,liveFeedUpdated});
    return json({ok:true,id,type,storage:videoBytes?"r2":"link",updatedAt:live.updatedAt,liveFeedUpdated},201);
   }catch(error){
    if(d1Stored)await env.DB.prepare("DELETE FROM visitor_media_submissions WHERE id=?").bind(id).run().catch(()=>{});
    if(r2Stored)await env.MEDIA_BUCKET.delete(storagePath).catch(()=>{});
    throw error;
   }
  }
  if(type==="photo"){
   if(!attachment||!source||!/^https?:\/\//i.test(source)||!String(b.photographer||"").trim()||!String(b.license||"").trim())return json({error:"الصورة تحتاج مصدراً ومصوراً ورخصة موثقة."},400);
   const category=String(b.category||"heritage");
   const categoryMap={forts:"fort",valleys:"valley",villages:"village",heritage:"mosque"};
   if(!categoryMap[category])return json({error:"تصنيف الصورة غير صالح."},400);
   live.landmarks.push({
    id,category:categoryMap[category],scope:"hubaish_district",
    title_ar:title,title_en:title,title_tr:title,title_fr:title,
    location_ar:location+"، مديرية حبيش",location_en:location+", Hubaish District",location_tr:location+", Hubaish",location_fr:location+", Hubaish",
    description_ar:body,description_en:body,description_tr:body,description_fr:body,
    source_text:source,source_url:source,
    image_url:new URL("/public/quick-add-image?id="+encodeURIComponent(id),u.origin).href,image_verified:true,image_category:category,
    image_photographer:String(b.photographer).trim().slice(0,160),image_credit:String(b.photographer).trim().slice(0,160),
    image_license:String(b.license).trim().slice(0,120),image_source_url:source,
    image_alt_ar:title,image_alt_en:title,image_alt_tr:title,image_alt_fr:title,
    image_caption_ar:body,image_caption_en:body,image_caption_tr:body,image_caption_fr:body,
    image_district_ar:location,image_district_en:location+", Hubaish District"
   });
   if(JSON.stringify(live).length>700000)return json({error:"ملف المحتوى تجاوز الحد المسموح."},413);
   live.updatedAt=now;live.updatedBy={username:actor.username,displayName:actor.displayName,role:actor.role};
   const storagePath="visitor-media/"+id.slice(6);
   let objectStored=false,d1Stored=false;
   try{
    await env.MEDIA_BUCKET.put(storagePath,attachmentBytes,{httpMetadata:{contentType:attachment.mimeType,contentDisposition:"inline"},customMetadata:{submissionId:id,photographer:String(b.photographer).trim(),location,mediaType:"photo",status:"approved"}});
    objectStored=true;
    const metadata={name:name||String(actor.displayName||actor.username),title,landmarkName:title,location,body,source,photographer:String(b.photographer).trim(),license:String(b.license).trim(),mediaType:"photo",fileName:attachment.name};
    await env.DB.prepare("INSERT INTO visitor_media_submissions (id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at,reviewed_at,reviewed_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
     .bind(id,"photo","approved","r2","",storagePath,attachment.mimeType,attachmentBytes.byteLength,JSON.stringify(metadata),now,now,actor.username).run();
    d1Stored=true;
    const result=await ghWrite(env,live,actor);
    const liveFeedUpdated=await publishLiveContent(env,live).catch(()=>false);
    await recordPublishedUpdate(env,{kind:"photo",label:"صورة جديدة",title,targetId:id,targetKind:"gallery",updateKey:"photo:"+id}).catch(()=>false);
    await log(env,{actor:actor.username,action:"quick_add_photo",target:id,location,commit:result.commit?.sha||null,liveFeedUpdated});
    return json({ok:true,id,type,storage:"r2",updatedAt:live.updatedAt,liveFeedUpdated},201);
   }catch(error){
    if(d1Stored)await env.DB.prepare("DELETE FROM visitor_media_submissions WHERE id=?").bind(id).run().catch(()=>{});
    if(objectStored)await env.MEDIA_BUCKET.delete(storagePath).catch(()=>{});
    throw error;
   }
  }
  if(type==="archive"&&!attachment)return json({error:"اختر صورة الوثيقة حتى تُحفظ بعلامتها المائية."},400);
  if(type==="archive"&&!String(b.ownerName||"").trim())return json({error:"أدخل اسم صاحب الوثيقة أو الجهة المالكة."},400);
  if((type==="author"||type==="figure"||type==="work")&&!name)return json({error:"أدخل اسم صاحب السجل أو المؤلف."},400);
  if(type==="family"&&!name)return json({error:"أدخل اسم الأسرة أو العائلة."},400);
  const marketCategory=String(b.marketCategory||"");
  if(type==="marketplace"&&!["shop","artisan","family","driver","service","weekly_market","sale","wanted"].includes(marketCategory))return json({error:"اختر تصنيف إعلان السوق."},400);
  const contact=String(b.contact||"").trim().slice(0,160);
  const publicContact=b.publicContact===true&&type==="marketplace"&&!!contact;
  const storagePath=type==="archive"&&attachmentBytes?"visitor-media/"+id.slice(6):"";
  if(storagePath)attachment={storage:"r2",key:storagePath,name:attachment.name,mimeType:attachment.mimeType,size:attachmentBytes.byteLength};
  const record={id,type,name:name||String(b.ownerName||actor.displayName||actor.username).slice(0,120),title,body,source,location,ownerName:type==="archive"?String(b.ownerName).trim().slice(0,160):"",marketCategory:type==="marketplace"?marketCategory:"",publicContact,contact,contactPublic:publicContact,contactPublicValue:publicContact?contact:"",attachment,submittedAt:now,reviewedAt:now,reviewedBy:actor.username,status:"approved",publishConsent:true};
  let objectStored=false,d1Stored=false,kvStored=false;
  try{
   if(storagePath){
    await env.MEDIA_BUCKET.put(storagePath,attachmentBytes,{httpMetadata:{contentType:attachment.mimeType,contentDisposition:"inline"},customMetadata:{submissionId:id,photographer:record.ownerName,location,mediaType:"archive",status:"approved"}});
    objectStored=true;
    const metadata={name:record.name,title,landmarkName:title,location,body,source,photographer:record.ownerName,license:String(b.license||""),mediaType:"archive",fileName:attachment.name,ownerName:record.ownerName};
    await env.DB.prepare("INSERT INTO visitor_media_submissions (id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at,reviewed_at,reviewed_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)")
     .bind(id,"attachment","approved","r2","",storagePath,attachment.mimeType,attachmentBytes.byteLength,JSON.stringify(metadata),now,now,actor.username).run();
    d1Stored=true;
   }
   await env.ADMINS.put("community-published:"+id,JSON.stringify(record),{expirationTtl:60*60*24*365});kvStored=true;
   await mutateRecordIndex(env,SUBMISSIONS_INDEX_KEY,submissionPrefixes,id,"add");
   const quickMeta={archive:{kind:"archive",label:"وثيقة جديدة"},author:{kind:"author",label:"مؤلف جديد"},figure:{kind:"figure",label:"شخصية جديدة"},work:{kind:"work",label:"مادة مكتبية جديدة"},family:{kind:"family",label:"ملف أسرة جديد"},marketplace:{kind:"marketplace",label:"إعلان سوق جديد"}}[type]||{kind:"community",label:"إضافة جديدة"};
   await recordPublishedUpdate(env,{...quickMeta,title,targetId:id,targetKind:"community",updateKey:quickMeta.kind+":"+id}).catch(()=>false);
   await log(env,{actor:actor.username,action:"quick_add_"+type,target:id,location});
   return json({ok:true,id,type,storage:storagePath?"r2":"metadata",updatedAt:now},201);
  }catch(error){
   if(kvStored)await env.ADMINS.delete("community-published:"+id).catch(()=>{});
   if(d1Stored)await env.DB.prepare("DELETE FROM visitor_media_submissions WHERE id=?").bind(id).run().catch(()=>{});
   if(objectStored)await env.MEDIA_BUCKET.delete(storagePath).catch(()=>{});
   throw error;
  }
 }
 if(path.startsWith("/admin/")&&actor.role!=="super_admin")return json({error:"يتطلب هذا الإجراء صلاحية المشرف العام."},403);

 if(req.method==="GET"&&path==="/admin/gallery-media"){
  if(!env.DB?.prepare)return json({error:"قاعدة بيانات المعرض غير متاحة."},503);
  let rows,doc,tombstones;
  try{
   rows=await env.DB.prepare("SELECT id,media_type,status,storage_provider,storage_path,mime_type,byte_size,metadata_json,submitted_at,reviewed_at FROM visitor_media_submissions WHERE status='approved' ORDER BY reviewed_at DESC,submitted_at DESC LIMIT 500").all();
   doc=(await ghRead(env)).data;
   tombstones=await readVisitorMediaTombstones(env);
  }catch{return json({error:"تعذر قراءة عناصر المعرض المعتمدة من D1."},503)}
  if(!doc||!Array.isArray(doc.landmarks))return json({error:"فهرس المعرض المنشور غير متاح."},503);
  const deletedIds=new Set(tombstones.map(row=>String(row.media_id||"")));
  const items=[];
  for(const row of rows.results||[]){
   const id=String(row.id||"");
   if(!id||deletedIds.has(id))continue;
   if(row.storage_provider!=="r2"&&!(row.storage_provider==="link"&&row.media_type==="video"))continue;
   let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
   const galleryItemId=visitorGalleryItemId(id,row.media_type);
   const entry=doc.landmarks.find(item=>String(item.id||"")===galleryItemId);
   if(!entry)continue;
   const mediaUrl=String(entry.image_url||entry.video_url||metadata.mediaUrl||"");
   const previewUrl=row.storage_provider==="r2"
    ?"/admin/gallery-media/media?id="+encodeURIComponent(id)
    :mediaUrl;
   items.push({
    id,galleryItemId,mediaType:row.media_type==="video"?"video":"photo",
    title:String(metadata.title||entry.image_title_ar||entry.title_ar||""),
    landmarkName:String(metadata.landmarkName||entry.title_ar||""),
    location:String(metadata.location||entry.location_ar||""),
    photographer:String(metadata.photographer||entry.image_photographer||""),
    submittedAt:String(row.submitted_at||""),reviewedAt:String(row.reviewed_at||""),
    mimeType:String(row.mime_type||""),previewUrl,storageProvider:String(row.storage_provider||"")
   });
  }
  return json({items,updatedAt:new Date().toISOString(),source:"D1"});
 }
 if(req.method==="GET"&&path==="/admin/gallery-media/media"){
  const id=String(u.searchParams.get("id")||"").trim();
  if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"معرّف الوسيط غير صالح."},400);
  if(!env.DB?.prepare||!env.MEDIA_BUCKET)return json({error:"تخزين المعرض غير متاح."},503);
  let row,tombstone;
  try{
   row=await env.DB.prepare("SELECT id,media_type,status,storage_provider,storage_path,mime_type,byte_size,metadata_json FROM visitor_media_submissions WHERE id=? LIMIT 1").bind(id).first();
   tombstone=await env.DB.prepare("SELECT gallery_item_id FROM visitor_media_tombstones WHERE media_id=? LIMIT 1").bind(id).first();
  }catch{return json({error:"تعذر قراءة صلاحية معاينة الوسيط."},503)}
  if(!row||row.status!=="approved"||row.storage_provider!=="r2"||tombstone)return json({error:"الوسيط المنشور غير موجود."},404);
  if(![visitorMediaPublishedKey(id),visitorMediaLegacyKey(id)].includes(String(row.storage_path||"")))return json({error:"مسار الوسيط المنشور غير صالح."},404);
  let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
  return visitorMediaResponse(req,env,{storage:"r2",key:row.storage_path,name:String(metadata.fileName||metadata.name||"visitor-media"),mimeType:row.mime_type,size:Number(row.byte_size||0)},false);
 }
 if(req.method==="DELETE"&&path==="/admin/gallery-media"){
  if(!env.DB?.prepare||!env.MEDIA_BUCKET)return json({error:"خدمات قاعدة البيانات والتخزين مطلوبة للحذف الآمن."},503);
  const body=await readJson(req,8192),id=String(body.id||"").trim();
  if(!/^[0-9a-f-]{36}$/i.test(id))return json({error:"معرّف الوسيط غير صالح."},400);
  let row,tombstone;
  try{
   row=await env.DB.prepare("SELECT id,media_type,status,storage_provider,storage_path,mime_type,byte_size,metadata_json FROM visitor_media_submissions WHERE id=? LIMIT 1").bind(id).first();
   tombstone=await env.DB.prepare("SELECT gallery_item_id FROM visitor_media_tombstones WHERE media_id=? LIMIT 1").bind(id).first();
  }catch{return json({error:"تعذر التحقق من سجل الوسيط في D1."},503)}
  if(!row||!["approved","rejected"].includes(String(row.status||""))||
     (row.storage_provider!=="r2"&&!(row.storage_provider==="link"&&row.media_type==="video")))
   return json({error:"الوسيط المنشور غير موجود أو لا يدعم الحذف من هذا المسار."},404);
  if(row.storage_provider==="r2"&&
     ![visitorMediaPublishedKey(id),visitorMediaLegacyKey(id)].includes(String(row.storage_path||"")))
   return json({error:"مسار ملف R2 المنشور غير صالح."},404);
  const galleryItemId=visitorGalleryItemId(id,row.media_type);
  if(body.galleryItemId&&String(body.galleryItemId)!==galleryItemId)return json({error:"معرّف عنصر المعرض لا يطابق سجل الوسيط."},400);
  let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
  const deletedAt=new Date().toISOString();
  try{
   if(!tombstone){
    await env.DB.prepare("INSERT INTO visitor_media_tombstones (gallery_item_id,media_id,media_url,deleted_at,deleted_by,metadata_json) VALUES (?,?,?,?,?,?)")
     .bind(galleryItemId,id,visitorMediaUrl(id),deletedAt,actor.username,JSON.stringify({title:metadata.title||"",mediaType:row.media_type})).run();
   }
   if(row.status!=="rejected"){
    await env.DB.prepare("UPDATE visitor_media_submissions SET status='rejected',reviewed_at=?,reviewed_by=?,metadata_json=? WHERE id=?")
     .bind(deletedAt,actor.username,JSON.stringify({...metadata,status:"deleted",deletedAt,deletedBy:actor.username}),id).run();
   }
   if(row.storage_provider==="r2"){
    if(!env.MEDIA_BUCKET)return json({error:"مخزن R2 غير متاح."},503);
    await env.MEDIA_BUCKET.delete(row.storage_path);
    if(await env.MEDIA_BUCKET.head(row.storage_path))return json({error:"تعذر التحقق من حذف الملف الفعلي من R2. بقي الوسيط مخفياً عن الجمهور."},503);
   }
  }catch(error){
   await log(env,{actor:actor.username,action:"delete_gallery_media_incomplete",target:id,galleryItemId,code:"MEDIA_DELETE_INCOMPLETE"}).catch(()=>{});
   return json({error:"فشل حذف الملف من R2 أو تحديث سجل D1. بقي الوسيط محجوباً عن المعرض."},503);
  }
  let contentResult;
  try{
   const previous=(await ghRead(env)).data;
   if(!previous||!Array.isArray(previous.landmarks))throw new Error("Live content unavailable.");
   previous.landmarks=previous.landmarks.filter(item=>String(item.id||"")!==galleryItemId);
   previous.updatedAt=deletedAt;
   previous.updatedBy={username:actor.username,displayName:actor.displayName,role:actor.role};
   contentResult=await ghWrite(env,previous,actor);
   await publishLiveContent(env,previous).catch(()=>false);
   await env.ADMINS.delete(LIVE_KEY).catch(()=>{});
  }catch(error){
   await log(env,{actor:actor.username,action:"delete_gallery_media_content_sync_incomplete",target:id,galleryItemId,code:"GALLERY_SYNC_FAILED"}).catch(()=>{});
   return json({error:"حُذف ملف R2 وسُجل tombstone في D1، لكن تعذرت مزامنة نسخة المحتوى. سيبقى العنصر محجوباً عن العامة."},503);
  }
  try{
   const feed=await env.ADMINS.get(UPDATES_KEY,"json");
   if(feed&&Array.isArray(feed.items)){
    const next={...feed,items:feed.items.filter(item=>String(item.targetId||"")!==galleryItemId&&String(item.updateKey||"")!=="photo:"+galleryItemId&&String(item.updateKey||"")!=="video:"+galleryItemId)};
    await env.ADMINS.put(UPDATES_KEY,JSON.stringify(next));
   }
  }catch{}
  const r2Deleted=row.storage_provider==="r2";
  await log(env,{actor:actor.username,action:"delete_published_gallery_media",target:id,galleryItemId,mediaType:row.media_type,storageProvider:row.storage_provider,commit:contentResult?.commit?.sha||null,r2Deleted,tombstone:true});
  return json({ok:true,id,galleryItemId,status:"deleted",storage:r2Deleted?"d1+r2":"d1+link",r2Deleted,tombstone:true,commit:contentResult?.commit?.sha||null});
 }
 if(req.method==="GET"&&path==="/admin/direct-requests"){
  const listed=await winWinListRequests(env);
  return json({requests:listed.requests,updatedAt:new Date().toISOString(),listDegraded:listed.listDegraded,listIssue:listed.listIssue});
 }
 if(req.method==="PATCH"&&path==="/admin/direct-requests"){
  const body=await readJson(req,4096),id=String(body.id||""),action=String(body.action||"");
  if(!WIN_WIN_UUID.test(id)||!["pin","unpin"].includes(action))return json({error:"حدد طلباً وإجراء تثبيت صحيحاً."},400);
  const key=DIRECT_REQUEST_PREFIX+id,record=await winWinFindRequest(env,id);
  if(!record||record.status!=="active")return json({error:"الطلب غير موجود أو لم يعد نشطاً."},404);
  const now=new Date().toISOString();
  const updated={...record,pinnedUntil:action==="pin"?new Date(Date.now()+24*60*60*1000).toISOString():null,updatedAt:now};
  const d1Stored=await winWinSaveRequestD1(env,updated);
  let kvStored=false;try{await env.ADMINS.put(key,JSON.stringify(updated),{expirationTtl:30*86400});kvStored=true}catch{}
  if(!d1Stored&&!kvStored)return json({error:"تعذر حفظ تحديث الطلب."},503);
  await log(env,{actor:actor.username,action:action==="pin"?"admin_pin_direct_request":"admin_unpin_direct_request",target:id});
  return json({ok:true,id,pinned:action==="pin",pinnedUntil:updated.pinnedUntil,updatedAt:now});
 }
 if(req.method==="DELETE"&&path==="/admin/direct-requests"){
  const body=await readJson(req,4096),id=String(body.id||"");
  if(!WIN_WIN_UUID.test(id))return json({error:"معرّف الطلب غير صالح."},400);
  const key=DIRECT_REQUEST_PREFIX+id,record=await winWinFindRequest(env,id);
  if(!record)return json({error:"الطلب غير موجود."},404);
  const updated={...record,status:"removed",updatedAt:new Date().toISOString(),removedAt:new Date().toISOString(),removedBy:actor.username};
  const d1Stored=await winWinSaveRequestD1(env,updated);
  if(env.DB&&typeof env.DB.prepare==="function"&&!d1Stored)return json({error:"تعذر تحديث حالة الطلب في قاعدة البيانات."},503);
  try{await env.ADMINS.delete(key)}catch{}
  await log(env,{actor:actor.username,action:"admin_delete_direct_request",target:id});
  return json({ok:true,id,status:"deleted",storage:d1Stored?"d1":"kv"});
 }

 if(req.method==="GET"&&path==="/admin/community-published"){
  const result=await indexedRecords(env,SUBMISSIONS_INDEX_KEY,submissionPrefixes,["community-published:"],value=>value.status==="approved"&&value.autoPublished===true);
  return json({submissions:result.records.map(value=>({id:value.id,type:value.type,name:value.name,title:value.title,body:value.body,location:value.location,marketCategory:value.marketCategory||"",lostFoundKind:value.lostFoundKind||"",lostFoundStatus:value.lostFoundStatus||"",createdAt:value.reviewedAt||value.submittedAt,autoPublished:true,verified:value.verified===true,verifiedAt:value.verifiedAt||"",verifiedBy:value.verifiedBy||""})),listDegraded:result.listDegraded});
 }
 if(req.method==="GET"&&path==="/admin/community-reports"){
  const result=await indexedRecords(env,COMMUNITY_REPORTS_INDEX_KEY,[COMMUNITY_REPORT_PREFIX],[COMMUNITY_REPORT_PREFIX],value=>value.status==="open");
  const labelReport=value=>({id:value.id,targetType:value.targetType,targetTypeLabel:value.targetType==="user"?"مستخدم":({marketplace:"إعلان سوق",lost_found:"مفقودات",service:"خدمة",job:"وظيفة",candidate:"بطاقة مهنية",landmark:"معلم",library:"مكتبة",direct_request:"طلب مباشر"}[value.targetType]||value.targetType),isUserReport:value.targetType==="user",targetId:value.targetId,targetUserName:value.targetUserName||"",reason:value.reason,createdAt:value.createdAt,status:value.status});
  if(!env.DB)return json({reports:result.records.map(labelReport),listDegraded:result.listDegraded});
  const rows=await env.DB.prepare("SELECT r.id,r.target_type,r.target_id,r.reason,r.created_at,r.status,u.display_name AS target_user_name FROM community_reports r LEFT JOIN account_users u ON r.target_type='user' AND u.id=r.target_id WHERE r.status='open' ORDER BY r.created_at DESC LIMIT 200").all();
  const byId=new Map((rows.results||[]).map(row=>[row.id,labelReport({id:row.id,targetType:row.target_type,targetId:row.target_id,targetUserName:row.target_user_name||"",reason:row.reason,createdAt:row.created_at,status:row.status})]));
  for(const value of result.records)if(!byId.has(value.id))byId.set(value.id,labelReport(value));
  return json({reports:[...byId.values()],listDegraded:result.listDegraded});
 }
 if((req.method==="PATCH"||req.method==="DELETE")&&path==="/admin/community-reports"){
  const b=await readJson(req,4096),id=String(b.id||"").trim(),key=COMMUNITY_REPORT_PREFIX+id;
  if(!/^[0-9a-f-]{20,40}$/i.test(id))return json({error:"Invalid report id."},400);
  const report=await env.ADMINS.get(key,"json");
  if(!report&&!env.DB)return json({error:"Report not found."},404);
  if(req.method==="DELETE"||b.action==="dismiss"){
   if(env.DB)await env.DB.prepare(req.method==="DELETE"?"DELETE FROM community_reports WHERE id=?":"UPDATE community_reports SET status='dismissed',reviewed_at=?,reviewed_by=? WHERE id=?").bind(...(req.method==="DELETE"?[id]:[new Date().toISOString(),actor.username,id])).run();
   if(report)await env.ADMINS.delete(key);
   await mutateRecordIndex(env,COMMUNITY_REPORTS_INDEX_KEY,[COMMUNITY_REPORT_PREFIX],id,"remove");
   return json({ok:true,status:"dismissed"});
  }
  const reviewedAt=new Date().toISOString();
  if(env.DB)await env.DB.prepare("UPDATE community_reports SET status='reviewed',reviewed_at=?,reviewed_by=? WHERE id=?").bind(reviewedAt,actor.username,id).run();
  if(report){report.status="reviewed";report.reviewedAt=reviewedAt;report.reviewedBy=actor.username;await env.ADMINS.put(key,JSON.stringify(report),{expirationTtl:60*60*24*180});}
  await log(env,{actor:actor.username,action:"review_community_report",target:id});
  return json({ok:true,status:"reviewed"});
 }
 if((req.method==="PATCH"||req.method==="DELETE")&&path==="/admin/community-published"){
  const b=await readJson(req,4096),id=String(b.id||"").trim(),key="community-published:"+id;
  if(!/^[0-9a-f-]{20,40}$/i.test(id))return json({error:"Invalid published record id."},400);
  const record=await env.ADMINS.get(key,"json");if(!record||record.status!=="approved")return json({error:"Published record not found."},404);
  if(req.method==="DELETE"||b.action==="delete"){
   await env.ADMINS.delete(key);await mutateRecordIndex(env,SUBMISSIONS_INDEX_KEY,submissionPrefixes,id,"remove");
   await log(env,{actor:actor.username,action:"delete_auto_published_record",target:id,type:record.type});
   return json({ok:true,status:"deleted"});
  }
  if(b.action!=="verify")return json({error:"Unsupported published-record action."},400);
  record.verified=true;record.verifiedAt=new Date().toISOString();record.verifiedBy=actor.username;
  await env.ADMINS.put(key,JSON.stringify(record),{expirationTtl:60*60*24*365});
  await log(env,{actor:actor.username,action:"verify_community_record",target:id,type:record.type});
  return json({ok:true,status:"verified",id});
 }

 if(req.method==="GET"&&path==="/review/photo-submissions"){
  const merged=new Map();let d1ReadDegraded=false;
  if(env.DB?.prepare){
   try{
    const rows=await env.DB.prepare("SELECT id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at FROM visitor_media_submissions WHERE status='pending' ORDER BY submitted_at DESC LIMIT 500").all();
    for(const row of rows.results||[]){
     let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
     const attachment=row.storage_provider==="link"?null:{storage:row.storage_provider,fileId:row.storage_file_id||"",filePath:row.storage_path||"",key:row.storage_path||"",name:metadata.name||"visitor-media",mimeType:row.mime_type||"",size:Number(row.byte_size||0)};
     merged.set(String(row.id),{...metadata,id:String(row.id),mediaType:row.media_type,status:row.status,submittedAt:row.submitted_at||"",mediaUrl:metadata.mediaUrl||"",attachment});
    }
   }catch(error){d1ReadDegraded=true;console.error("visitor media D1 review read failed",{code:"D1_READ_FAILED"});}
  }
  const legacyResult=(!env.DB?.prepare||d1ReadDegraded)
   ?await indexedRecords(env,VISITOR_PHOTOS_INDEX_KEY,visitorPhotoPrefixes,["photo-submission:"],value=>value.status==="pending")
   :{records:[],listDegraded:false};
  for(const value of legacyResult.records)if(value?.id&&!merged.has(String(value.id)))merged.set(String(value.id),value);
  const submissions=[...merged.values()].sort((a,b)=>String(b.submittedAt||"").localeCompare(String(a.submittedAt||""))).map(value=>({
   id:value.id,name:value.name,photographer:value.photographer||value.name||"",title:value.title,landmarkName:value.landmarkName,location:value.location,body:value.body,source:value.source,license:value.license||"CC BY 4.0",mediaType:value.mediaType||"photo",mediaUrl:value.mediaUrl||"",
   previewUrl:value.attachment?"/review/photo-submissions/media?id="+encodeURIComponent(value.id):value.mediaUrl||"",attachment:value.attachment?{name:value.attachment.name,mimeType:value.attachment.mimeType}:null,submittedAt:value.submittedAt
  }));
  return json({submissions,listDegraded:legacyResult.listDegraded||d1ReadDegraded,listIssue:d1ReadDegraded?"D1_READ_FAILED":legacyResult.listDegraded?"KV_INDEX_READ_FAILED":null,source:env.DB?.prepare&&!d1ReadDegraded?"D1":"D1+legacy"});
 }
 if((req.method==="PATCH"||req.method==="DELETE")&&path==="/review/photo-submissions"){
  const b=await readJson(req,path==="/public/community-submissions"?480000:path==="/content"?700000:16384),id=String(b.id||"").trim(),key="photo-submission:"+id;
  if(!/^[0-9a-f-]{20,40}$/i.test(id))return json({error:"Invalid submission id."},400);
  const submission=await loadVisitorMediaSubmission(env,id,"pending");if(!submission||submission.status!=="pending")return json({error:"Photo submission not found."},404);
  if(req.method==="DELETE"||b.action==="reject"){
   try{
    if(submission.attachment?.storage==="r2"&&env.MEDIA_BUCKET)await env.MEDIA_BUCKET.delete(submission.attachment.key);
    if(submission.attachment?.storage==="imagekit"){
     const deleted=await mediaStorage.deleteFile(env,submission.attachment.fileId);
     if(!deleted)return json({error:"تعذر حذف الملف الخاص من مزود الوسائط. بقي الطلب في قائمة المراجعة."},503);
    }
    if(env.DB?.prepare)await env.DB.prepare("UPDATE visitor_media_submissions SET status='rejected',reviewed_at=?,reviewed_by=?,metadata_json=? WHERE id=?")
     .bind(new Date().toISOString(),actor.username,JSON.stringify({...submission,status:"rejected"}),id).run();
   }catch(error){return json({error:"تعذر إكمال رفض الوسائط وتحديث سجل المراجعة."},503)}
   await env.ADMINS.delete(key);await mutateRecordIndex(env,VISITOR_PHOTOS_INDEX_KEY,visitorPhotoPrefixes,id,"remove");
   await log(env,{actor:actor.username,action:"reject_visitor_media",target:id,mediaType:submission.mediaType});return json({ok:true,status:"rejected"});
  }
  if(b.action!=="approve")return json({error:"Unsupported review action."},400);
  const doc=(await ghRead(env)).data;if(!doc||!Array.isArray(doc.landmarks))return json({error:"Live content unavailable."},503);
  if(!env.DB?.prepare)return json({error:"قاعدة بيانات الوسائط غير متاحة. لا يمكن اعتماد الملف دون D1."},503);
  const rollbackDoc=JSON.parse(JSON.stringify(doc));
  const rowId="visitor-"+(submission.mediaType==="video"?"video-":"photo-")+id.replace(/-/g,"").slice(0,18);
  if(doc.landmarks.some(item=>item.id===rowId))return json({error:"Media already published."},409);
  const category="heritage",mediaUrl=submission.attachment?new URL(visitorMediaUrl(id),u.origin).href:submission.mediaUrl;
  const base={id:rowId,scope:"hubaish_district",category:"gallery_media",gallery_only:true,media_type:submission.mediaType==="video"?"video":"image",
   title_ar:submission.landmarkName||submission.title,title_en:submission.landmarkName||submission.title,title_tr:submission.landmarkName||submission.title,title_fr:submission.landmarkName||submission.title,
    image_title_ar:submission.title,image_title_en:submission.title,image_title_tr:submission.title,image_title_fr:submission.title,
   location_ar:submission.location+" – مديرية حبيش",location_en:submission.location+" – Hubaish District",location_tr:submission.location+" – Hubaish",location_fr:submission.location+" – Hubaish",
   description_ar:submission.body||"مساهمة وسائط زائر راجعها واعتمدها مشرف الدليل.",description_en:submission.body||"Visitor media reviewed and approved by a Hubaish Guide moderator.",description_tr:submission.body||"Ziyaretçi medyası incelendi ve onaylandı.",description_fr:submission.body||"Média de visiteur vérifié et approuvé.",
   source_text:submission.source||"Visitor-submitted media, reviewed before publication.",source_url:/^https:\/\//i.test(String(submission.source||""))?submission.source:mediaUrl,
   image_photographer:submission.photographer||submission.name||"",image_credit:submission.photographer?(submission.mediaType==="video"?"Video: ":"Photo: ")+submission.photographer:"مساهمة زائر — اسم المصوّر غير مسجّل",image_license:submission.license||"CC BY 4.0"};
  if(submission.mediaType==="video"){
   base.video_url=mediaUrl;base.video_mime_type=submission.attachment?.mimeType||"";
   base.video_poster_url="";base.image_photographer=submission.photographer||submission.name||"";base.image_alt_ar=submission.title;base.image_caption_ar=base.description_ar;base.image_district_ar=submission.location;base.image_district_en=submission.location;
  }else{
   base.image_url=mediaUrl;base.image_category=category;base.image_verified=true;
   base.image_photographer=submission.photographer||submission.name||"";base.image_credit=submission.photographer?"Photo: "+submission.photographer:"مساهمة زائر — اسم المصوّر غير مسجّل";base.image_license=submission.license||"CC BY 4.0";
   base.image_source_url=base.source_url;base.image_alt_ar=submission.title;base.image_alt_en=submission.title;base.image_alt_tr=submission.title;base.image_alt_fr=submission.title;
   base.image_caption_ar=base.description_ar;base.image_caption_en=base.description_en;base.image_caption_tr=base.description_tr;base.image_caption_fr=base.description_fr;
   base.image_district_ar=submission.location;base.image_district_en=submission.location;
  }
  doc.landmarks.push(base);
  if(JSON.stringify(doc).length>680000)return json({error:"Media exceeds live content storage limit."},413);
  doc.updatedAt=new Date().toISOString();doc.updatedBy={username:actor.username,displayName:actor.displayName,role:actor.role};
  const published={...submission,status:"approved",reviewedAt:doc.updatedAt,reviewedBy:actor.username};
  let promotion;
  try{promotion=await promoteVisitorMediaR2(env,id,submission.attachment)}
  catch(error){return json({error:error.message||"تعذر نقل الملف إلى مسار النشر في R2."},Number(error.status)||503)}
  const originalStoragePath=String(submission.attachment?.key||"");
  const publishedAttachment=promotion?.attachment||submission.attachment;
  let contentWritten=false,result,liveFeedUpdated=false;
  try{
   result=await ghWrite(env,doc,actor);contentWritten=true;
   liveFeedUpdated=await publishLiveContent(env,doc).catch(()=>false);
  }catch(error){
   if(promotion?.targetKey&&promotion.targetKey!==promotion.sourceKey)await env.MEDIA_BUCKET.delete(promotion.targetKey).catch(()=>{});
   throw error;
  }
  const metadata={
   name:submission.name,title:submission.title,landmarkName:submission.landmarkName,location:submission.location,
   body:submission.body,source:submission.source,photographer:submission.photographer,license:submission.license,
   mediaType:submission.mediaType,mediaUrl:submission.mediaUrl||"",fileName:publishedAttachment?.name||submission.attachment?.name||""
  };
  let d1Updated=false;
  try{
   const updated=await env.DB.prepare("UPDATE visitor_media_submissions SET status='approved',storage_path=?,reviewed_at=?,reviewed_by=?,metadata_json=? WHERE id=?")
    .bind(publishedAttachment?.key||"",doc.updatedAt,actor.username,JSON.stringify(metadata),id).run();
   if(Number(updated?.meta?.changes||0)<1)throw new Error("D1_APPROVAL_NOT_PERSISTED");
   d1Updated=true;
  }catch(error){
   try{
    await ghWrite(env,rollbackDoc,actor);
    await publishLiveContent(env,rollbackDoc).catch(()=>false);
    await env.ADMINS.delete(LIVE_KEY).catch(()=>{});
   }catch(rollbackError){
    await log(env,{actor:actor.username,action:"approve_visitor_media_rollback_failed",target:id,code:"GALLERY_ROLLBACK_FAILED"}).catch(()=>{});
   }
   if(promotion?.targetKey&&promotion.targetKey!==promotion.sourceKey)await env.MEDIA_BUCKET.delete(promotion.targetKey).catch(()=>{});
   return json({error:"تعذر تثبيت حالة الاعتماد في D1؛ أُوقف النشر وأُعيدت حالة المعرض للمراجعة."},503);
  }
  if(promotion?.sourceKey&&promotion.sourceKey!==promotion.targetKey){
   try{
    await env.MEDIA_BUCKET.delete(promotion.sourceKey);
    if(await env.MEDIA_BUCKET.head(promotion.sourceKey))throw new Error("PENDING_OBJECT_NOT_REMOVED");
   }catch(error){
    await env.DB.prepare("UPDATE visitor_media_submissions SET status='pending',storage_path=?,reviewed_at=NULL,reviewed_by=NULL,metadata_json=? WHERE id=?")
     .bind(originalStoragePath,JSON.stringify({...metadata,status:"pending"}),id).run().catch(()=>{});
    if(contentWritten){
     try{
      await ghWrite(env,rollbackDoc,actor);
      await publishLiveContent(env,rollbackDoc).catch(()=>false);
      await env.ADMINS.delete(LIVE_KEY).catch(()=>{});
     }catch{}
    }
    await env.MEDIA_BUCKET.delete(promotion.targetKey).catch(()=>{});
    return json({error:"تعذر حذف الملف المؤقت من R2 بعد التحقق؛ أُعيد الطلب إلى المراجعة ولم يصدر إشعار اعتماد."},503);
   }
  }
  const mediaKind=submission.mediaType==="video"?"video":"photo";
  await recordPublishedUpdate(env,{kind:mediaKind,label:mediaKind==="video"?"فيديو جديد":"صورة جديدة",title:submission.title,targetId:rowId,targetKind:"gallery",updateKey:mediaKind+":"+rowId}).catch(()=>false);
  await env.ADMINS.delete(key);await mutateRecordIndex(env,VISITOR_PHOTOS_INDEX_KEY,visitorPhotoPrefixes,id,"remove");
  await log(env,{actor:actor.username,action:"approve_visitor_media",target:id,mediaType:submission.mediaType,commit:result?.commit?.sha||null,liveFeedUpdated,d1Updated:true,r2Promoted:!!promotion?.targetKey&&promotion.targetKey!==promotion.sourceKey});
  return json({ok:true,commit:result?.commit?.sha||null,liveFeedUpdated,mediaType:submission.mediaType,storage:"d1+r2",r2Promoted:!!promotion?.targetKey&&promotion.targetKey!==promotion.sourceKey});
 }
 if(req.method==="GET"&&path==="/auth/me")return json({user:actor});
 if(req.method==="PUT"&&path==="/content"){
  const d=await readJson(req,path==="/public/community-submissions"?480000:path==="/content"?700000:16384),keys=["landmarks","historyEvents","subDistrictUpdates","subDistricts","historicalFigures","communityLinks"];
  if(!keys.every(k=>Array.isArray(d?.[k]))||d.schemaVersion!==1)return json({error:"Invalid live-content schema."},400);
  if(JSON.stringify(d).length>700000)return json({error:"Content exceeds 700 KB."},413);
  const previous=(await ghRead(env)).data,changes=[];
  for(const key of keys){
   const before=new Map((previous[key]||[]).map(item=>[String(item.id||""),item]));
   const after=new Map((d[key]||[]).map(item=>[String(item.id||""),item]));
   for(const [id,item] of after){
    const prior=before.get(id);
    if(!prior)changes.push({collection:key,id,action:"add",title:String(item.title_ar||item.name_ar||item.district_name_ar||id).slice(0,120)});
    else if(JSON.stringify(prior)!==JSON.stringify(item))changes.push({collection:key,id,action:"edit",title:String(item.title_ar||item.name_ar||item.district_name_ar||id).slice(0,120)});
   }
   for(const [id,item] of before)if(!after.has(id))changes.push({collection:key,id,action:"delete",title:String(item.title_ar||item.name_ar||item.district_name_ar||id).slice(0,120)});
  }
  d.updatedAt=new Date().toISOString();d.updatedBy={username:actor.username,displayName:actor.displayName,role:actor.role};
  const result=await ghWrite(env,d,actor);const liveFeedUpdated=await publishLiveContent(env,d,previous).catch(()=>false);await log(env,{actor:actor.username,displayName:actor.displayName,role:actor.role,action:"publish_content",changes:changes.slice(0,100),commit:result.commit?.sha||null,liveFeedUpdated});
  return json({ok:true,updatedAt:d.updatedAt,updatedBy:d.updatedBy,commit:result.commit?.sha||null,liveFeedUpdated})
 }

 if(path==="/admin/users"&&actor.role==="super_admin"&&req.method==="GET"){
  const index=await loadAdminIndex(env,req,[actor.username]),users=[];
  for(const username of index.usernames){const x=await getUser(env,username);if(x)users.push({username:x.username,displayName:x.displayName,role:x.role,disabled:!!x.disabled,createdAt:x.createdAt})}
  return json({users,adminIndexReady:index.complete,listingDegraded:!index.complete});
 }
 if(path==="/admin/users"&&actor.role==="super_admin"&&req.method==="POST"){
  const b=await readJson(req,path==="/public/community-submissions"?480000:path==="/content"?700000:16384),username=uname(b.username),password=String(b.password||""),role=String(b.role||"editor");
  if(!username||password.length<12||!ROLES.has(role))return json({error:"اسم المستخدم مطلوب وكلمة المرور 12 حرفاً على الأقل."},400);
  if(await getUser(env,username))return json({error:"اسم المستخدم مستخدم بالفعل."},409);
  await saveUser(env,{username,displayName:String(b.displayName||username).slice(0,80),role,disabled:false,sessionVersion:sessionVersion(),createdAt:new Date().toISOString()},password,req);await log(env,{actor:actor.username,action:"create_admin",target:username,role});return json({ok:true},201)
 }
 if(path==="/admin/users"&&actor.role==="super_admin"&&req.method==="PATCH"){
  const b=await readJson(req,path==="/public/community-submissions"?480000:path==="/content"?700000:16384),username=uname(b.username),user=await getUser(env,username);if(!user)return json({error:"الحساب غير موجود."},404);if(username===actor.username)return json({error:"لا يمكنك تعطيل حسابك الحالي."},400);
  const wasDisabled=!!user.disabled;user.disabled=b.disabled===true;if(user.disabled!==wasDisabled)user.sessionVersion=sessionVersion();user.updatedAt=new Date().toISOString();await syncAdminIndex(env,username,"add",req);await env.ADMINS.put(UP+username,JSON.stringify(user));await log(env,{actor:actor.username,action:user.disabled?"disable_admin":"enable_admin",target:username});return json({ok:true})
 }
 if(path==="/admin/users"&&actor.role==="super_admin"&&req.method==="PUT"){
  const b=await readJson(req,path==="/public/community-submissions"?480000:path==="/content"?700000:16384),username=uname(b.username),user=await getUser(env,username);
  if(!user)return json({error:"الحساب غير موجود."},404);
  const role=String(b.role||user.role);if(!ROLES.has(role))return json({error:"الصلاحية المطلوبة غير صالحة."},400);
  if(username===actor.username&&(role!=="super_admin"||b.disabled===true))return json({error:"لا يمكنك تعطيل حسابك أو خفض صلاحيتك."},400);
  const previousRole=user.role,previousDisabled=!!user.disabled;user.role=role;
  if(typeof b.displayName==="string"&&b.displayName.trim())user.displayName=b.displayName.trim().slice(0,80);
  if(typeof b.disabled==="boolean")user.disabled=b.disabled;
  if(user.role!==previousRole||!!user.disabled!==previousDisabled)user.sessionVersion=sessionVersion();
  user.updatedAt=new Date().toISOString();await syncAdminIndex(env,username,"add",req);await env.ADMINS.put(UP+username,JSON.stringify(user));
  await log(env,{actor:actor.username,action:"update_admin",target:username,role});return json({ok:true})
 }
 if(path==="/admin/users/password"&&actor.role==="super_admin"&&req.method==="POST"){
  const b=await readJson(req,path==="/public/community-submissions"?480000:path==="/content"?700000:16384),username=uname(b.username),password=String(b.password||""),user=await getUser(env,username);
  if(!user)return json({error:"الحساب غير موجود."},404);
  if(password.length<12)return json({error:"كلمة المرور يجب أن تتكون من 12 حرفاً على الأقل."},400);
  user.sessionVersion=sessionVersion();await saveUser(env,user,password,req);await log(env,{actor:actor.username,action:"reset_admin_password",target:username});return json({ok:true})
 }
 if(path==="/admin/users"&&actor.role==="super_admin"&&req.method==="DELETE"){
  const b=await readJson(req,path==="/public/community-submissions"?480000:path==="/content"?700000:16384),username=uname(b.username);if(!username)return json({error:"اسم المستخدم غير صالح."},400);
  if(username===actor.username)return json({error:"لا يمكنك حذف حسابك الحالي."},400);
  if(!await getUser(env,username))return json({error:"الحساب غير موجود."},404);
  await env.ADMINS.delete(UP+username);await syncAdminIndex(env,username,"remove",req);await log(env,{actor:actor.username,action:"delete_admin",target:username});return json({ok:true})
 }
 if(path==="/admin/audit"&&actor.role==="super_admin"&&req.method==="GET")return json({events:(await env.ADMINS.get(AUDIT,"json")||[]).slice(0,100)});
 return json({error:"Not found."},404)
}
const PUBLIC_EDGE_CACHE_TTL = new Map([
 ["/public/app-config",10],
 ["/public/app-content",10],
 ["/api/weather",900],
 ["/api/prayer-times",1800],
 ["/api/exchange-rates",900],
 ["/api/reliefweb",1800],
 ["/api/open-jobs",300],
 ["/api/daily-rates",180],
 ["/api/bulletins",120],
 ["/api/services",120],
 ["/public/community-submissions",120],
 ["/api/marketplace",120],
 ["/api/lost-found",120],
 ["/api/service-faults",120],
 ["/api/jobs",120],
 ["/api/job-seekers",120],
 ["/api/updates",30],
 ["/api/gulf-community",90],
 ["/api/alerts",20],
 ["/api/verified",30],
 ["/api/live-content",10],
 ["/api/direct-requests",30],
]);

function publicEdgeCacheTtl(req){
 if(req.method!=="GET"||req.headers.has("Authorization")||req.headers.has("Cookie"))return 0;
 return PUBLIC_EDGE_CACHE_TTL.get(new URL(req.url).pathname)||0;
}
function decorateWorkerResponse(response,corsHeaders,cacheTtl=0,bypassCache=false){
 const headers=new Headers(response.headers);
 for(const [key,value] of Object.entries(corsHeaders))headers.set(key,value);
 const vary=new Set(String(headers.get("Vary")||"").split(",").map(value=>value.trim()).filter(Boolean));
 vary.add("Origin");
 vary.add("Cookie");
 vary.add("Authorization");
 headers.set("Vary",[...vary].join(", "));
 if(bypassCache){
  headers.set("Cache-Control","no-store");
  headers.delete("Cloudflare-CDN-Cache-Control");
 }else if(response.status===200&&cacheTtl>0){
  headers.set("Cache-Control","public, max-age=0");
  headers.set("Cloudflare-CDN-Cache-Control","public, max-age="+cacheTtl+", stale-while-revalidate="+(cacheTtl*2));
 }else if(!headers.has("Cache-Control")){
  headers.set("Cache-Control","no-store");
 }
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}

export default {
 async fetch(req,env,ctx){
  const headers=cors(req,env);
  const origin=req.headers.get("Origin")||"";
  if(origin&&!headers["Access-Control-Allow-Origin"])return json({error:"Origin not allowed."},403,{"Cache-Control":"no-store",...headers});
  if(req.method==="GET"&&ctx&&typeof ctx.waitUntil==="function"){
   const path=new URL(req.url).pathname;
   if(path==="/api/daily-rates"||path==="/api/prices")ctx.waitUntil(getOfficialRateSnapshot(env,true).catch(()=>null));
   if(path==="/api/rates")ctx.waitUntil(refreshYemenMarketRatesIfStale(env).catch(()=>null));
  }
  try{
   const result=await route(req,env);
   const bypassCache=req.method!=="GET"||req.headers.has("Authorization")||req.headers.has("Cookie");
   return decorateWorkerResponse(result,headers,publicEdgeCacheTtl(req),bypassCache);
  }catch(error){
   const status=Number(error?.status)||500;
   const message=status>=400&&status<500?String(error?.message||"Invalid request.").slice(0,160):"Worker internal error.";
   return json({error:message},status,{"Cache-Control":"no-store",...headers});
  }
 },
 async scheduled(event,env,ctx){
  const retention=(async()=>{
   if(!env.DB?.prepare)return;
   const now=Date.now();
   await Promise.all([
    env.DB.prepare("DELETE FROM community_reports WHERE created_at < strftime('%Y-%m-%dT%H:%M:%fZ','now','-179 days')").run().catch(()=>{}),
    env.DB.prepare("DELETE FROM submission_limits WHERE window_start < ?").bind(now-64800000).run().catch(()=>{}),
    env.DB.prepare("DELETE FROM submission_cooldowns WHERE next_allowed_at < ?").bind(now-64800000).run().catch(()=>{})
   ]);
  })();
  const work=Promise.all([refreshExternalSources(env),retention]);
  if(ctx&&typeof ctx.waitUntil==="function")ctx.waitUntil(work);
  else await work;
 }
};async function loadVisitorMediaSubmission(env,id,status="pending"){
 if(env.DB?.prepare){
  try{
   const result=await env.DB.prepare("SELECT id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at FROM visitor_media_submissions WHERE id=? LIMIT 1").bind(id).all();
   const row=result?.results?.[0];
   if(row){
    if(row.status!==status)return null;
    let metadata={};try{metadata=JSON.parse(row.metadata_json||"{}")}catch{}
    const attachment=row.storage_provider==="link"?null:{storage:row.storage_provider,fileId:row.storage_file_id||"",filePath:row.storage_path||"",key:row.storage_path||"",name:metadata.fileName||metadata.name||"visitor-media",mimeType:row.mime_type||"",size:Number(row.byte_size||0)};
    return {...metadata,id:String(row.id),mediaType:row.media_type,status:row.status,submittedAt:row.submitted_at||"",publishConsent:true,mediaUrl:metadata.mediaUrl||"",attachment};
   }
  }catch(error){
   console.error("visitor media D1 lookup failed",{code:"D1_READ_FAILED"});
   return null;
  }
 }
 let record=null;try{record=await env.ADMINS?.get?.("photo-submission:"+id,"json")||null}catch{}
 return record&&record.status===status?record:null;
}
