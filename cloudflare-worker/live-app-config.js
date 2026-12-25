const SECURITY_HEADERS = {
  "X-Content-Type-Options":"nosniff",
  "X-Frame-Options":"DENY",
  "Referrer-Policy":"strict-origin-when-cross-origin",
  "Cross-Origin-Resource-Policy":"same-site",
  "Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'; base-uri 'none'"
};

export const LIVE_APP_DEFAULT_CONFIG = Object.freeze({
  schema_version:1,
  min_app_version:"1.0.420",
  latest_version:"1.0.426",
  min_supported_version:"1.0.420",
  store_url:"https://play.google.com/store/apps/details?id=com.hubaish.guide",
  ambassador:{
    play_store_url:"https://play.google.com/store/apps/details?id=com.hubaish.guide",
    invite_template:"دليل حبيش الذكي\nكود السفير: {code}\nرابط التطبيق: {app_link}"
  },
  admin_whatsapp:"",
  copy:{},
  feature_flags:{},
  sections:{},
  banners:[],
  dynamic_icons:{},
  welcome_audio_enabled:false,
  welcome_audio_url:"",
  welcome_audio_version:"",
  welcome_audio_text:"مَرْحَباً بِكُمْ فِي دَلِيلِ حُبَيْش الذَّكِيّ"
});

const SECTIONS = new Set([
  "initiatives","contributions","hubaish_pen","media_directory","news","ads",
  "digital_library","events","quick_access","service_cards","banners",
  "announcements","heritage","library","schools","campaigns","ambassadors","emergency_numbers"
]);
const STATUSES = new Set(["draft","published","archived"]);
const CONTENT_TYPES = new Set(["article","initiative","contribution","media_profile","news","ad","book","event","banner","icon","notice","card","custom"]);
const text = (value,max=4000)=>String(value??"").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g," ").trim().slice(0,max);
const validSlug = value => /^[a-z0-9][a-z0-9-]{0,79}$/.test(String(value||""));
const validHttps = value => {
  if(value==null||value==="")return true;
  try{const url=new URL(String(value));return url.protocol==="https:"&&!url.username&&!url.password&&!!url.hostname}catch{return false}
};
const jsonResponse=(value,status=200,headers={})=>new Response(JSON.stringify(value),{
  status,headers:{
    "Content-Type":"application/json; charset=utf-8",
    "Cache-Control":"no-store",
    ...SECURITY_HEADERS,
    ...headers
  }
});
const parseStored = value => {
  if(typeof value!=="string"||value.length>65536)return null;
  try {
    const parsed=JSON.parse(value);
    return parsed&&typeof parsed==="object"&&!Array.isArray(parsed)?parsed:null;
  } catch { return null; }
};
const canonical = value => {
  if(!value||typeof value!=="object"||Array.isArray(value))return null;
  const result={...LIVE_APP_DEFAULT_CONFIG,...value,schema_version:1};
  for(const key of ["min_app_version","latest_version","min_supported_version"]){
    if(typeof result[key]!=="string"||!/^\d+\.\d+\.\d+$/.test(result[key]))return null;
  }
  for(const key of ["store_url"])if(!validHttps(result[key]))return null;
  if(!result.ambassador||typeof result.ambassador!=="object"||Array.isArray(result.ambassador))return null;
  result.ambassador={...LIVE_APP_DEFAULT_CONFIG.ambassador,...result.ambassador};
  if(!validHttps(result.ambassador.play_store_url))return null;
  if(!result.feature_flags||typeof result.feature_flags!=="object"||Array.isArray(result.feature_flags))return null;
  if(!result.sections||typeof result.sections!=="object"||Array.isArray(result.sections))return null;
  if(result.admin_whatsapp&&!/^\+?[0-9]{8,15}$/.test(String(result.admin_whatsapp).replace(/[\s()-]/g,"")))return null;
  if(!result.copy||typeof result.copy!=="object"||Array.isArray(result.copy))return null;
  if(!Array.isArray(result.banners))return null;
  if(!result.dynamic_icons||typeof result.dynamic_icons!=="object"||Array.isArray(result.dynamic_icons))return null;
  if(typeof result.welcome_audio_enabled!=="boolean"||!validHttps(result.welcome_audio_url)||
     !/^[a-zA-Z0-9._-]{0,80}$/.test(String(result.welcome_audio_version||""))||
     typeof result.welcome_audio_text!=="string"||result.welcome_audio_text.length>160||
     (result.welcome_audio_enabled&&!result.welcome_audio_url))return null;
  for(const [key,item] of Object.entries(result.dynamic_icons)){
    if(!/^[a-z0-9_-]{1,60}$/.test(key)||!item||typeof item!=="object"||!validHttps(item.url))return null;
    if(item.version!=null&&!/^[a-zA-Z0-9._-]{1,80}$/.test(String(item.version)))return null;
  }
  for(const banner of result.banners){
    if(!banner||typeof banner!=="object"||!validHttps(banner.url)||!validHttps(banner.image_url))return null;
  }
  const forbidden=/(^|_)(html|javascript|script|eval|executable|dex|jar|apk|so|css|code)(_|$)/i;
  const visit=(node,key="")=>{
    if(forbidden.test(key))return false;
    if(typeof node==="string"&&/(?:^|\s)javascript\s*:/i.test(node))return false;
    if(node&&typeof node==="object"){
      if(Array.isArray(node))return node.every(item=>visit(item,key));
      return Object.entries(node).every(([childKey,child])=>{
        if(/(?:url|href|src)$/i.test(childKey)&&typeof child==="string"&&child&&!validHttps(child))return false;
        return visit(child,childKey);
      });
    }
    return true;
  };
  return visit(result)?result:null;
};
const readConfig = async env => {
  if(!env.DB?.prepare)return {config:LIVE_APP_DEFAULT_CONFIG,version:0,updatedAt:null,source:"bundled"};
  try{
    const row=await env.DB.prepare("SELECT schema_version, config_version, config_json, updated_at FROM app_config WHERE config_key='default'").bind().first();
    if(!row)return {config:LIVE_APP_DEFAULT_CONFIG,version:0,updatedAt:null,source:"bundled"};
    const parsed=parseStored(row.config_json),config=canonical(parsed);
    if(!config)return {config:LIVE_APP_DEFAULT_CONFIG,version:0,updatedAt:null,source:"bundled"};
    return {config,version:Math.max(1,Number(row.config_version)||1),updatedAt:row.updated_at||null,source:"d1"};
  }catch{return {config:LIVE_APP_DEFAULT_CONFIG,version:0,updatedAt:null,source:"bundled"}}
};
const etag = value => '"' + value + '"';
const notModified = (req,tag) => {
  const provided=String(req.headers.get("If-None-Match")||"").split(",").map(x=>x.trim());
  return provided.includes(tag)||provided.includes("*");
};
const INTERNAL_PUBLIC_DATA_KEYS = new Set([
  "tier","founder_free_0_usd","finance_bucket","04_finance_gumroad_institutional_free",
  "owner_publication_authorized","owner_publication_authorized_at","owner_publication_basis",
  "owner_authorized","owner_authorization","consent_published","consent_date",
  "source_section","requested_images","gallery_support_required","gallery_image_search",
  "review_status","review_note","review_notes","reviewed_by","reviewed_at",
  "moderation_note","admin_note","admin_notes"
]);
const INTERNAL_PUBLIC_DATA_KEY_PATTERN = /(?:^|_)(?:private|internal|secret|moderator)(?:_|$)|^(?:owner|reviewer|review|admin(?!_whatsapp$)|moderator|finance)_[a-z0-9_]+$|^(?:tier|founder_free_0_usd|consent_published|consent_date|source_section|requested_images|gallery_support_required|gallery_image_search)(?:_|$)/i;
const INTERNAL_PUBLIC_TEXT_PATTERN = /founder_free_0_usd|04_Finance_Gumroad_institutional_free|مؤسس\s+مجاني|مرجع\s+إعلامي\s+من\s+مالك\s+الدليل|رابطا\s+فيسبوك\s+منفصلان(?:\s+محفوظان\s+داخل\s+البطاقة\s+نفسها)?|تحرير\s+JSON\s+المتقدم|verified-sources\.json|more-sources-references\.html|src-janadi-suluk|play-review@sntechnologiesai\.com|RTL\s*\+/giu;
const TRACKING_PUBLIC_PARAM = /^(?:utm_[a-z0-9_]+|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid|s|t|jplx|_r|_t|cnvx)$/i;
const PUBLIC_MAILTO = /^mailto:[A-Z0-9.!#$%&'*+/?=\x60{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i;
const sanitizePublicString = value => String(value??"")
  .replace(INTERNAL_PUBLIC_TEXT_PATTERN,"")
  .replace(/(?:^|\s)javascript\s*:/giu," ")
  .replace(/\s+/gu," ").trim();
const sanitizePublicValue = (value,key="",allowMailto=false) => {
  if(key&&(INTERNAL_PUBLIC_DATA_KEYS.has(key.toLowerCase())||INTERNAL_PUBLIC_DATA_KEY_PATTERN.test(key)))return undefined;
  if(Array.isArray(value))return value.map(item=>sanitizePublicValue(item)).filter(item=>item!==undefined&&item!=="");
  if(value&&typeof value==="object"){
    const output={};
    for(const [childKey,child] of Object.entries(value)){
      const safe=sanitizePublicValue(child,childKey,childKey==="url"&&String(value.platform||"").toLowerCase()==="email");
      if(safe!==undefined&&safe!=="")output[childKey]=safe;
    }
    return output;
  }
  if(typeof value==="string"){
    const raw=value.trim();
    if(/^mailto:/i.test(raw))return allowMailto&&PUBLIC_MAILTO.test(raw)?raw:undefined;
    if(/^https?:\/\//i.test(raw)){
      try{
        const url=new URL(raw);
        if(url.protocol!=="https:"||url.username||url.password)return undefined;
        for(const name of [...url.searchParams.keys()])if(TRACKING_PUBLIC_PARAM.test(name))url.searchParams.delete(name);
        return url.href;
      }catch{return undefined}
    }
    const clean=sanitizePublicString(value);
    return clean||"";
  }
  return value;
};
export const itemFromRow = (row,{includePrivateData=false}={}) => {
  const data=parseStored(row.data_json)||{};
  const attachments=(()=>{try{const value=JSON.parse(row.attachments_json||"[]");return Array.isArray(value)?value:[]}catch{return []}})();
  const links=(()=>{try{const value=JSON.parse(row.links_json||"[]");return Array.isArray(value)?value:[]}catch{return []}})();
  const publicProjection={
    id:row.id,section:row.section,slug:row.slug,type:row.content_type,title:row.title,
    body:row.body||"",summary:row.summary||"",icon_url:row.icon_url||"",image_url:row.image_url||"",
    data,attachments,links,is_active:Number(row.is_active)===1,status:row.status,
    sort_order:Number(row.sort_order)||0,version:Number(row.version)||1,
    publish_at:row.publish_at||null,expires_at:row.expires_at||null,
    created_at:row.created_at,updated_at:row.updated_at
  };
  return includePrivateData?publicProjection:sanitizePublicValue(publicProjection);
};
const validMailto = value => {
  const raw=String(value||"").trim();
  if(raw.length>254||!/^mailto:[A-Z0-9.!#$%&'*+/=?^_\u0060{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i.test(raw))return false;
  try{const url=new URL(raw);return url.protocol==="mailto:"&&!url.search&&!url.hash&&!url.username&&!url.password}
  catch{return false}
};
const validContentLinks = links => Array.isArray(links)&&links.every(link=>{
  if(!link||typeof link!=="object"||Array.isArray(link))return false;
  const url=String(link.url||"");
  return String(link.platform||"").toLowerCase()==="email"?validMailto(url):validHttps(url);
});
const safeHttpsFields = value => {
  if(value==null)return true;
  if(Array.isArray(value))return value.every(safeHttpsFields);
  if(typeof value!=="object")return true;
  return Object.entries(value).every(([key,child])=>{
    if(/(?:url|href|src)$/i.test(key)&&typeof child==="string"&&child&&!validHttps(child))return false;
    return safeHttpsFields(child);
  });
};
const normalizedItem = body => {
  const section=text(body.section,48),slug=text(body.slug,80),title=text(body.title,180);
  const type=text(body.type||body.content_type||"custom",32);
  const status=text(body.status||"draft",16);
  const bodyText=text(body.body,12000),summary=text(body.summary,800);
  const iconUrl=text(body.icon_url,2048),imageUrl=text(body.image_url,2048);
  const data=body.data&&typeof body.data==="object"&&!Array.isArray(body.data)?body.data:{};
  const attachments=Array.isArray(body.attachments)?body.attachments:[];
  const links=Array.isArray(body.links)?body.links:[];
  if(!SECTIONS.has(section)||!validSlug(slug)||!title||!CONTENT_TYPES.has(type)||!STATUSES.has(status))return null;
  const phone=String(data.whatsapp_phone||data.phone||"");
  const email=String(data.contact_email||data.email||"");
  if((phone&&(!/^\+?[0-9][0-9\s().-]{6,18}[0-9]$/.test(phone)||phone.replace(/\D/g,"").length<7||phone.replace(/\D/g,"").length>15))||
     (email&&(!/^[A-Z0-9.!#$%&'*+/=?^_\u0060{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i.test(email))))return null;
  if(!validHttps(iconUrl)||!validHttps(imageUrl)||!safeHttpsFields(data)||!safeHttpsFields(attachments)||!validContentLinks(links))return null;
  if(JSON.stringify({data,attachments,links}).length>32000)return null;
  const publishAt=body.publish_at?text(body.publish_at,40):"";
  const expiresAt=body.expires_at?text(body.expires_at,40):"";
  if((publishAt&&!Number.isFinite(Date.parse(publishAt)))||(expiresAt&&!Number.isFinite(Date.parse(expiresAt))))return null;
  return {
    section,slug,title,type,body:bodyText,summary,iconUrl,imageUrl,
    data,attachments,links,isActive:body.is_active!==false,status,
    sortOrder:Number.isFinite(Number(body.sort_order))?Math.max(-100000,Math.min(100000,Math.trunc(Number(body.sort_order)))):0,
    publishAt,expiresAt
  };
};
const timestamp=()=>new Date().toISOString();
const defaultRow = actor => ({
  config_key:"default",schema_version:1,config_version:0,
  config_json:JSON.stringify(LIVE_APP_DEFAULT_CONFIG),updated_at:timestamp(),updated_by:actor
});
async function ensureConfigRow(env,actor) {
  await env.DB.prepare("INSERT INTO app_config (config_key,schema_version,config_version,config_json,updated_at,updated_by) VALUES ('default',1,1,?,?,?) ON CONFLICT(config_key) DO NOTHING")
    .bind(JSON.stringify(LIVE_APP_DEFAULT_CONFIG),timestamp(),actor).run();
}
async function bumpVersion(env,actor) {
  await ensureConfigRow(env,actor);
  await env.DB.prepare("UPDATE app_config SET config_version=config_version+1,updated_at=?,updated_by=? WHERE config_key='default'")
    .bind(timestamp(),actor).run();
}
function noDatabase(){return jsonResponse({error:"Live content storage is not initialized. Apply the reviewed migration locally first."},503);}
export async function handleLiveAppPublicRoute(req,env,path){
  if(req.method!=="GET")return null;
  const url=new URL(req.url);
  if(path==="/public/app-media"){
    const id=text(url.searchParams.get("id")||"",36);
    if(!/^[0-9a-f-]{36}$/i.test(id)||!env.ADMINS?.get)return jsonResponse({error:"Media not found."},404);
    try{
      const item=await env.ADMINS.get("app-media:"+id,"json");
      const supportedMedia=["image/jpeg","image/png","image/webp","audio/mpeg","audio/mp4","audio/ogg","audio/webm"];
      if(!item||!supportedMedia.includes(item.mimeType)||typeof item.data!=="string"||item.data.length>477868)return jsonResponse({error:"Media not found."},404);
      const bytes=Uint8Array.from(atob(item.data),character=>character.charCodeAt(0));
      if(bytes.byteLength>350*1024)return jsonResponse({error:"Media not found."},404);
      return new Response(bytes,{status:200,headers:{
        "Content-Type":item.mimeType,
        "Content-Length":String(bytes.byteLength),
        "Cache-Control":"public, max-age=31536000, immutable",
        "ETag":'"app-media-'+id+'-v1"',
        "X-Content-Type-Options":"nosniff",
        "Access-Control-Allow-Origin":"*",
        "Cross-Origin-Resource-Policy":"cross-origin"
      }});
    }catch{return jsonResponse({error:"Media not found."},404)}
  }
  if(path==="/public/app-config"){
    const current=await readConfig(env);
    const tag=etag("hubaish-app-config-v1-"+current.version);
    const headers={"ETag":tag,"X-Hubaish-Config-Version":String(current.version),"Cache-Control":"public, max-age=0, must-revalidate"};
    if(notModified(req,tag))return new Response(null,{status:304,headers:{...SECURITY_HEADERS,...headers}});
    return jsonResponse({schema_version:1,config_version:current.version,updated_at:current.updatedAt,source:current.source,config:current.config},200,headers);
  }
  if(path==="/public/app-content"){
    const section=text(url.searchParams.get("section")||"",48);
    if(section&&!SECTIONS.has(section))return jsonResponse({error:"Unknown content section."},400);
    const current=await readConfig(env),tag=etag("hubaish-app-content-v1-"+(section||"all")+"-"+current.version);
    const headers={"ETag":tag,"X-Hubaish-Content-Version":String(current.version),"Cache-Control":"public, max-age=0, must-revalidate"};
    if(notModified(req,tag))return new Response(null,{status:304,headers:{...SECURITY_HEADERS,...headers}});
    const sharedState={
      config_version:current.version,
      version:current.version,
      updated_at:current.updatedAt,
      feature_flags:current.config.feature_flags,
      sections:current.config.sections
    };
    if(!env.DB?.prepare)return jsonResponse({schema_version:1,...sharedState,source:"bundled",items:[]},200,headers);
    try{
      const query=section
        ? "SELECT * FROM app_content_items WHERE section=? AND status='published' AND is_active=1 AND (publish_at IS NULL OR publish_at='' OR publish_at<=?) AND (expires_at IS NULL OR expires_at='' OR expires_at>?) ORDER BY sort_order ASC, updated_at DESC LIMIT 300"
        : "SELECT * FROM app_content_items WHERE status='published' AND is_active=1 AND (publish_at IS NULL OR publish_at='' OR publish_at<=?) AND (expires_at IS NULL OR expires_at='' OR expires_at>?) ORDER BY section ASC, sort_order ASC, updated_at DESC LIMIT 500";
      const now=timestamp();
      const result=section
        ? await env.DB.prepare(query).bind(section,now,now).all()
        : await env.DB.prepare(query).bind(now,now).all();
      return jsonResponse({schema_version:1,...sharedState,source:"d1",items:(result.results||[]).map(itemFromRow)},200,headers);
    }catch{
      return jsonResponse({schema_version:1,...sharedState,source:"bundled",items:[]},200,headers);
    }
  }
  return null;
}
export async function handleLiveAppAdminRoute(req,env,path,actor){
  if(!["/admin/app-config","/admin/app-content","/admin/app-media"].includes(path)&&!path.startsWith("/admin/app-content/"))return null;
  if(actor?.role!=="super_admin")return jsonResponse({error:"يتطلب هذا الإجراء صلاحية المشرف العام."},403);
  if(path==="/admin/app-media"){
    if(req.method!=="POST")return jsonResponse({error:"Method not allowed."},405,{"Allow":"POST"});
    if(!env.ADMINS?.put)return jsonResponse({error:"Media storage is unavailable."},503);
    let body;
    try{
      const raw=await req.text();
      if(raw.length>480000)return jsonResponse({error:"Media is larger than the allowed 350 KB limit."},413);
      body=JSON.parse(raw);
    }catch{return jsonResponse({error:"Valid JSON is required."},400)}
    const mime=String(body?.mime_type||body?.mimeType||"");
    const dataUrl=String(body?.data_url||body?.dataUrl||"");
    const match=dataUrl.match(/^data:(image\/(?:jpeg|png|webp)|audio\/(?:mpeg|mp4|ogg|webm));base64,([A-Za-z0-9+/]+={0,2})$/);
    if(!match||match[1]!==mime||match[2].length>477868)return jsonResponse({error:"Only JPEG, PNG, WebP or compressed audio up to 350 KB is accepted."},400);
    let mediaBytes;
    try{mediaBytes=Uint8Array.from(atob(match[2]),character=>character.charCodeAt(0))}catch{return jsonResponse({error:"Invalid base64 media data."},400)}
    if(mediaBytes.byteLength>350*1024)return jsonResponse({error:"Media must be 350 KB or smaller."},413);
    const id=crypto.randomUUID(),createdAt=timestamp();
    try{
      await env.ADMINS.put("app-media:"+id,JSON.stringify({mimeType:mime,data:match[2],createdAt,createdBy:actor.username}),{expirationTtl:60*60*24*3650});
      const url=new URL("/public/app-media?id="+encodeURIComponent(id)+"&v=1",new URL(req.url).origin).href;
      return jsonResponse({ok:true,id,url,version:1,mime_type:mime,created_at:createdAt},201);
    }catch{return jsonResponse({error:"تعذر حفظ الصورة في مخزن الوسائط."},503)}
  }
  if(!env.DB?.prepare)return noDatabase();
  if(path==="/admin/app-config"){
    if(req.method==="GET"){
      const current=await readConfig(env);
      return jsonResponse({config:current.config,version:current.version,updated_at:current.updatedAt});
    }
    if(req.method!=="PUT")return jsonResponse({error:"Method not allowed."},405,{"Allow":"GET, PUT"});
    const body=await req.json().catch(()=>null),config=canonical(body?.config);
    if(!config||JSON.stringify(config).length>60000)return jsonResponse({error:"Invalid or oversized config data."},400);
    const now=timestamp(),raw=JSON.stringify(config);
    try{
      const existing=await env.DB.prepare("SELECT config_version FROM app_config WHERE config_key='default'").bind().first();
      if(existing){
        await env.DB.prepare("UPDATE app_config SET config_json=?,config_version=config_version+1,updated_at=?,updated_by=? WHERE config_key='default'").bind(raw,now,actor.username).run();
      }else{
        await env.DB.prepare("INSERT INTO app_config (config_key,schema_version,config_version,config_json,updated_at,updated_by) VALUES ('default',1,1,?,?,?)").bind(raw,now,actor.username).run();
      }
      const current=await readConfig(env);
      return jsonResponse({ok:true,version:current.version,updated_at:current.updatedAt,config:current.config});
    }catch{return jsonResponse({error:"تعذر حفظ الإعدادات. تحقق من تطبيق migration على قاعدة البيانات المستهدفة."},503)}
  }
  if(path==="/admin/app-content"){
    if(req.method==="GET"){
      const section=text(new URL(req.url).searchParams.get("section")||"",48);
      if(section&&!SECTIONS.has(section))return jsonResponse({error:"Unknown content section."},400);
      try{
        const result=section
          ? await env.DB.prepare("SELECT * FROM app_content_items WHERE section=? ORDER BY sort_order ASC,updated_at DESC LIMIT 500").bind(section).all()
          : await env.DB.prepare("SELECT * FROM app_content_items ORDER BY section ASC,sort_order ASC,updated_at DESC LIMIT 1000").all();
        return jsonResponse({items:(result.results||[]).map(item=>itemFromRow(item,{includePrivateData:true}))});
      }catch{return jsonResponse({error:"Content table is not ready. Apply the reviewed migration."},503)}
    }
    if(req.method!=="POST")return jsonResponse({error:"Method not allowed."},405,{"Allow":"GET, POST"});
    const body=await req.json().catch(()=>null);
    if(!body||typeof body!=="object")return jsonResponse({error:"Valid JSON object required."},400);
    const item=normalizedItem(body);if(!item)return jsonResponse({error:"Invalid content record or non-HTTPS media URL."},400);
    const now=timestamp(),id=crypto.randomUUID();
    try{
      await env.DB.prepare("INSERT INTO app_content_items (id,section,slug,content_type,title,body,summary,icon_url,image_url,data_json,attachments_json,links_json,is_active,status,sort_order,version,publish_at,expires_at,created_at,updated_at,created_by,updated_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)")
       .bind(id,item.section,item.slug,item.type,item.title,item.body,item.summary,item.iconUrl,item.imageUrl,JSON.stringify(item.data),JSON.stringify(item.attachments),JSON.stringify(item.links),item.isActive?1:0,item.status,item.sortOrder,1,item.publishAt,item.expiresAt,now,now,actor.username,actor.username).run();
      await bumpVersion(env,actor.username);
      const current=await readConfig(env);
      return jsonResponse({ok:true,id,version:current.version,item:{id,...item,created_at:now,updated_at:now}},201);
    }catch{return jsonResponse({error:"تعذر حفظ المحتوى. ربما يوجد عنوان slug مكرر."},409)}
  }
  const match=path.match(/^\/admin\/app-content\/([0-9a-f-]{36})$/i);
  if(!match)return jsonResponse({error:"Not found."},404);
  const id=match[1];
  if(req.method==="DELETE"){
    try{
      const result=await env.DB.prepare("DELETE FROM app_content_items WHERE id=?").bind(id).run();
      if(Number(result.meta?.changes||0)===0)return jsonResponse({error:"Content item not found."},404);
      await bumpVersion(env,actor.username);
      const current=await readConfig(env);
      return jsonResponse({ok:true,version:current.version,id});
    }catch{return jsonResponse({error:"تعذر حذف المحتوى."},503)}
  }
  if(req.method!=="PATCH")return jsonResponse({error:"Method not allowed."},405,{"Allow":"PATCH, DELETE"});
  const body=await req.json().catch(()=>null);
  if(!body||typeof body!=="object")return jsonResponse({error:"Valid JSON object required."},400);
  let before;
  try{before=await env.DB.prepare("SELECT * FROM app_content_items WHERE id=?").bind(id).first()}catch{return jsonResponse({error:"Content table is not ready."},503)}
  if(!before)return jsonResponse({error:"Content item not found."},404);
  const merged=normalizedItem({...itemFromRow(before,{includePrivateData:true}),...body,section:before.section,slug:before.slug});
  if(!merged)return jsonResponse({error:"Invalid content record or non-HTTPS media URL."},400);
  const now=timestamp();
  try{
    await env.DB.prepare("UPDATE app_content_items SET title=?,body=?,summary=?,icon_url=?,image_url=?,data_json=?,attachments_json=?,links_json=?,is_active=?,status=?,sort_order=?,updated_at=?,updated_by=?,version=version+1 WHERE id=?")
      .bind(merged.title,merged.body,merged.summary,merged.iconUrl,merged.imageUrl,JSON.stringify(merged.data),JSON.stringify(merged.attachments),JSON.stringify(merged.links),merged.isActive?1:0,merged.status,merged.sortOrder,now,actor.username,id).run();
    await bumpVersion(env,actor.username);
    const current=await readConfig(env);
    return jsonResponse({ok:true,id,version:current.version,item:{id,...merged,updated_at:now}});
  }catch{return jsonResponse({error:"تعذر تحديث المحتوى."},503)}
}
