import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";
import * as liveAppConfig from "./live-app-config.js";

const SESSION_SECRET = "unit-test-session-secret-with-at-least-32-bytes";
const encoder = new TextEncoder();

class MemoryKV {
  constructor(seed = {}) { this.values = new Map(Object.entries(seed).map(([k,v])=>[k,typeof v==="string"?v:JSON.stringify(v)])); }
  async get(k,type) { const v=this.values.get(k); return v==null?null:type==="json"?JSON.parse(v):v; }
  async put(k,v) { this.values.set(k,String(v)); }
  async delete(k) { this.values.delete(k); }
  async list({prefix=""}={}) { return {keys:[...this.values.keys()].filter(k=>k.startsWith(prefix)).map(name=>({name})),list_complete:true}; }
}
class MemoryD1 {
  constructor(config=null) { this.config=config; this.items=new Map(); this.calls=[]; }
  prepare(sql) {
    const db=this;
    return { bind(...params) {
      return {
        async first() {
          db.calls.push({method:"first",sql,params});
          if(sql.includes("FROM app_config")) return db.config;
          if(sql.includes("FROM app_content_items") && sql.includes("WHERE id")) return db.items.get(params[0])||null;
          return null;
        },
        async all() {
          db.calls.push({method:"all",sql,params});
          if(sql.includes("FROM app_content_items")) {
            return {results:[...db.items.values()].filter(x=>!params[0]||x.section===params[0]).sort((a,b)=>a.sort_order-b.sort_order)};
          }
          return {results:[]};
        },
        async run() {
          db.calls.push({method:"run",sql,params});
          if(sql.includes("INSERT INTO app_config")) {
            db.config={config_key:"default",schema_version:1,config_version:1,config_json:params[0],updated_at:params[1],updated_by:params[2]};
            return {meta:{changes:1}};
          }
          if(sql.includes("UPDATE app_config")) {
            if(!db.config) db.config={config_key:"default",schema_version:1,config_version:1,config_json:"{}",updated_at:"",updated_by:""};
            if(sql.includes("config_json")) db.config.config_json=params[0];
            db.config.config_version=Number(db.config.config_version||0)+1;
            db.config.updated_at=params.at(-2)||new Date().toISOString();
            db.config.updated_by=params.at(-1)||"test";
            return {meta:{changes:1}};
          }
          if(sql.includes("INSERT INTO app_content_items")) {
            const [id,section,slug,content_type,title,body,summary,icon_url,image_url,data_json,attachments_json,links_json,is_active,status,sort_order,version,publish_at,expires_at,created_at,updated_at,created_by,updated_by]=params;
            const row={id,section,slug,content_type,title,body,summary,icon_url,image_url,data_json,attachments_json,links_json,is_active,status,sort_order,version,publish_at,expires_at,created_at,updated_at,created_by,updated_by};
            db.items.set(id,row); return {meta:{changes:1}};
          }
          if(sql.includes("UPDATE app_content_items")) {
            const id=params.at(-1),row=db.items.get(id);
            if(row) Object.assign(row,{title:params[0],body:params[1],summary:params[2],icon_url:params[3],image_url:params[4],data_json:params[5],attachments_json:params[6],links_json:params[7],is_active:params[8],status:params[9],sort_order:params[10],version:Number(row.version||1)+1,updated_at:params[11],updated_by:params[12]});
            return {meta:{changes:row?1:0}};
          }
          if(sql.includes("DELETE FROM app_content_items")) return {meta:{changes:db.items.delete(params[0])?1:0}};
          return {meta:{changes:0}};
        }
      };
    }};
  }
}
async function token(username="root",role="super_admin") {
  const body=Buffer.from(JSON.stringify({sub:username,role,ver:username==="root"?"root-v1":"editor-v1",exp:Date.now()+3600000})).toString("base64url");
  const key=await crypto.subtle.importKey("raw",encoder.encode(SESSION_SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const sig=await crypto.subtle.sign("HMAC",key,encoder.encode(body));
  return body+"."+Buffer.from(sig).toString("base64url");
}
function baseConfig() {
  return {schema_version:1,min_app_version:"1.0.420",latest_version:"1.0.420",min_supported_version:"1.0.420",store_url:"https://play.google.com/store/apps/details?id=com.hubaish.guide",ambassador:{play_store_url:"https://play.google.com/store/apps/details?id=com.hubaish.guide",invite_template:"كود السفير: {code}\nرابط التطبيق: {app_link}"},feature_flags:{},sections:{},banners:[]};
}
function envWith(db,kv) { return {DB:db,ADMINS:kv,SESSION_SECRET,GITHUB_TOKEN:"test-token"}; }
function makeKV() { return new MemoryKV({"user:root":{username:"root",displayName:"Root",role:"super_admin",disabled:false,sessionVersion:"root-v1"},"user:editor":{username:"editor",displayName:"Editor",role:"editor",disabled:false,sessionVersion:"editor-v1"},"admins:index":{complete:true,usernames:["root","editor"]}}); }
function request(path,{method="GET",body,authToken,headers={}}={}) {
  const next={...headers}; if(body!==undefined) next["Content-Type"]="application/json"; if(authToken)next.Authorization="Bearer "+authToken;
  return new Request("https://worker.test"+path,{method,headers:next,...(body===undefined?{}:{body:JSON.stringify(body)})});
}

test("public app config serves bundled-safe defaults when D1 is unavailable",async()=>{
  const response=await worker.fetch(request("/public/app-config"),{});
  const result=await response.json();
  assert.equal(response.status,200);
  assert.equal(result.schema_version,1);
  assert.equal(result.source,"bundled");
  assert.equal(result.config.store_url,"https://play.google.com/store/apps/details?id=com.hubaish.guide");
});

test("public app config sends an ETag and returns 304 for the unchanged version",async()=>{
  const config=baseConfig(),db=new MemoryD1({config_key:"default",schema_version:1,config_version:8,config_json:JSON.stringify(config),updated_at:"2026-12-21T00:00:00.000Z",updated_by:"root"});
  const env=envWith(db,makeKV());
  const first=await worker.fetch(request("/public/app-config"),env);
  const tag=first.headers.get("ETag");
  assert.equal(first.status,200);
  assert.ok(tag);
  const second=await worker.fetch(request("/public/app-config",{headers:{"If-None-Match":tag}}),env);
  assert.equal(second.status,304);
  assert.equal(await second.text(),"");
});

test("app-content returns remote feature flags and invalidates an old ETag when config_version increments",async()=>{
  const config=baseConfig();
  config.feature_flags={lost_found:false};
  config.sections={initiatives:{enabled:true}};
  const db=new MemoryD1({config_key:"default",schema_version:1,config_version:4,config_json:JSON.stringify(config),updated_at:"2026-12-22T00:00:00.000Z",updated_by:"root"});
  const env=envWith(db,makeKV());
  const first=await worker.fetch(request("/public/app-content?section=initiatives"),env);
  assert.equal(first.status,200);
  const firstTag=first.headers.get("ETag");
  const firstBody=await first.json();
  assert.equal(firstBody.version,4);
  assert.deepEqual(firstBody.feature_flags,{lost_found:false});
  assert.deepEqual(firstBody.sections,{initiatives:{enabled:true}});
  const cached=await worker.fetch(request("/public/app-content?section=initiatives",{headers:{"If-None-Match":firstTag}}),env);
  assert.equal(cached.status,304);
  const nextConfig={...config,feature_flags:{lost_found:false,service_faults:false}};
  const saved=await worker.fetch(request("/admin/app-config",{method:"PUT",authToken:await token(),body:{config:nextConfig}}),env);
  assert.equal(saved.status,200);
  assert.equal(db.config.config_version,5);
  const refreshed=await worker.fetch(request("/public/app-content?section=initiatives",{headers:{"If-None-Match":firstTag}}),env);
  assert.equal(refreshed.status,200);
  const refreshedBody=await refreshed.json();
  assert.equal(refreshedBody.version,5);
  assert.deepEqual(refreshedBody.feature_flags,{lost_found:false,service_faults:false});
  assert.notEqual(refreshed.headers.get("ETag"),firstTag);
});
test("malformed stored config safely falls back instead of returning invalid JSON",async()=>{
  const db=new MemoryD1({config_key:"default",schema_version:1,config_version:2,config_json:"{broken",updated_at:"",updated_by:""});
  const response=await worker.fetch(request("/public/app-config"),envWith(db,makeKV()));
  const result=await response.json();
  assert.equal(response.status,200);
  assert.equal(result.source,"bundled");
  assert.equal(result.schema_version,1);
});

test("admin app config updates require super_admin and increment the shared version",async()=>{
  const db=new MemoryD1({config_key:"default",schema_version:1,config_version:4,config_json:JSON.stringify(baseConfig()),updated_at:"",updated_by:""});
  const kv=makeKV(),env=envWith(db,kv);
  const editorToken=await token("editor","editor");
  const denied=await worker.fetch(request("/admin/app-config",{method:"PUT",authToken:editorToken,body:{config:{latest_version:"1.0.421"}}}),env);
  assert.equal(denied.status,403);
  const adminToken=await token();
  const saved=await worker.fetch(request("/admin/app-config",{method:"PUT",authToken:adminToken,body:{config:{latest_version:"1.0.421",min_supported_version:"1.0.420"}}}),env);
  assert.equal(saved.status,200,await saved.clone().text());
  assert.equal(db.config.config_version,5);
  const read=await worker.fetch(request("/public/app-config"),env);
  assert.equal((await read.json()).config.latest_version,"1.0.421");
});

test("published live content supports dynamic initiative records and versioned reads",async()=>{
  const db=new MemoryD1({config_key:"default",schema_version:1,config_version:1,config_json:JSON.stringify(baseConfig()),updated_at:"",updated_by:""});
  const env=envWith(db,makeKV()),adminToken=await token();
  const created=await worker.fetch(request("/admin/app-content",{method:"POST",authToken:adminToken,body:{section:"initiatives",slug:"clean-village",title:"مبادرة نظافة القرية",body:"وصف المبادرة",status:"published",is_active:true,icon_url:"https://cdn.example.test/icons/clean.webp",data:{location:"شباع"}}}),env);
  assert.equal(created.status,201);
  const publicRead=await worker.fetch(request("/public/app-content?section=initiatives"),env);
  const result=await publicRead.json();
  assert.equal(publicRead.status,200);
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].slug,"clean-village");
  assert.equal(result.items[0].icon_url,"https://cdn.example.test/icons/clean.webp");
  assert.ok(Number(result.version)>1,JSON.stringify({result,config:db.config,calls:db.calls.map(x=>x.sql)}));
});

test("live content accepts a validated multi-image gallery, X and mailto links, and public contact fields",async()=>{
  const db=new MemoryD1({config_key:"default",schema_version:1,config_version:1,config_json:JSON.stringify(baseConfig()),updated_at:"",updated_by:""});
  const env=envWith(db,makeKV()),adminToken=await token();
  const payload={
    section:"hubaish_pen",slug:"ali-ahmed-gallery",type:"media_profile",
    title:"علي أحمد عبد قاسم",body:"6 كتب منفردة و5 كتب مشتركة",
    summary:"معرض الكاتب",status:"published",is_active:true,
    data:{solo_books:6,collaborative_books:5,whatsapp_phone:"+905365648731",contact_email:"poet@example.test"},
    attachments:[
      {url:"https://cdn.example.test/ali/book-1.webp",mime_type:"image/webp"},
      {url:"https://cdn.example.test/ali/book-2.webp",mime_type:"image/webp"}
    ],
    links:[
      {platform:"facebook",label:"فيسبوك",url:"https://www.facebook.com/share/1DW8ZTmvbF/"},
      {platform:"x",label:"X",url:"https://x.com/example"},
      {platform:"email",label:"البريد الإلكتروني",url:"mailto:poet@example.test"}
    ]
  };
  const saved=await worker.fetch(request("/admin/app-content",{method:"POST",authToken:adminToken,body:payload}),env);
  assert.equal(saved.status,201,await saved.clone().text());
  const publicRead=await worker.fetch(request("/public/app-content?section=hubaish_pen"),env);
  const result=await publicRead.json();
  assert.equal(result.items.length,1);
  assert.equal(result.items[0].attachments.length,2);
  assert.equal(result.items[0].links[1].platform,"x");
  assert.equal(result.items[0].links[2].url,"mailto:poet@example.test");
  assert.equal(result.items[0].data.whatsapp_phone,"+905365648731");
  const bad=await worker.fetch(request("/admin/app-content",{method:"POST",authToken:adminToken,body:{
    ...payload,slug:"bad-mailto",links:[{platform:"email",url:"mailto:javascript:alert(1)"}]
  }}),env);
  assert.equal(bad.status,400);
  assert.equal(db.items.size,1);
});

test("live content rejects insecure icon and image URLs before persistence",async()=>{
  const db=new MemoryD1({config_key:"default",schema_version:1,config_version:1,config_json:JSON.stringify(baseConfig()),updated_at:"",updated_by:""});
  const env=envWith(db,makeKV()),adminToken=await token();
  const bad=await worker.fetch(request("/admin/app-content",{method:"POST",authToken:adminToken,body:{section:"media_directory",slug:"unsafe",title:"صفحة",body:"",icon_url:"http://bad.example/icon.svg",status:"published"}}),env);
  assert.equal(bad.status,400);
  assert.equal(db.items.size,0);
});

test("unauthed users cannot modify live app content",async()=>{
  const db=new MemoryD1(),env=envWith(db,makeKV());
  const response=await worker.fetch(request("/admin/app-content",{method:"POST",body:{section:"initiatives",slug:"hack",title:"hack"}}),env);
  assert.equal(response.status,401);
});


test("super_admin can upload a small HTTPS image and public image URLs are immutable",async()=>{
  const kv=makeKV(),db=new MemoryD1(),env=envWith(db,kv),adminToken=await token();
  const uploaded=await worker.fetch(request("/admin/app-media",{
    method:"POST",authToken:adminToken,
    body:{mime_type:"image/png",data_url:"data:image/png;base64,YQ=="}
  }),env);
  assert.equal(uploaded.status,201);
  const result=await uploaded.json();
  assert.match(result.url,/^https:\/\/worker\.test\/public\/app-media\?id=/);
  const publicRead=await worker.fetch(request("/public/app-media?id="+encodeURIComponent(result.id)+"&v=1"),env);
  assert.equal(publicRead.status,200);
  assert.equal(publicRead.headers.get("Content-Type"),"image/png");
  assert.equal(publicRead.headers.get("Cache-Control"),"public, max-age=31536000, immutable");
  assert.equal(publicRead.headers.get("Cross-Origin-Resource-Policy"),"cross-origin");
  assert.equal((await publicRead.text()).length,1);
});

test("super_admin can upload compressed welcome audio and read it cross-origin",async()=>{
  const kv=makeKV(),db=new MemoryD1(),env=envWith(db,kv),adminToken=await token();
  const bytes=Buffer.from([1,2,3,4,5]);
  const uploaded=await worker.fetch(request("/admin/app-media",{
    method:"POST",authToken:adminToken,
    body:{mime_type:"audio/mpeg",data_url:"data:audio/mpeg;base64,"+bytes.toString("base64")}
  }),env);
  assert.equal(uploaded.status,201);
  const result=await uploaded.json();
  const publicRead=await worker.fetch(request("/public/app-media?id="+encodeURIComponent(result.id)+"&v=1"),env);
  assert.equal(publicRead.status,200);
  assert.equal(publicRead.headers.get("Content-Type"),"audio/mpeg");
  assert.equal(publicRead.headers.get("Access-Control-Allow-Origin"),"*");
  assert.equal(publicRead.headers.get("Cross-Origin-Resource-Policy"),"cross-origin");
  assert.deepEqual(Buffer.from(await publicRead.arrayBuffer()),bytes);
});

test("welcome audio rejects decoded media larger than 350 KiB",async()=>{
  const env=envWith(new MemoryD1(),makeKV()),adminToken=await token();
  const bytes=Buffer.alloc(350*1024+1,7);
  const response=await worker.fetch(request("/admin/app-media",{
    method:"POST",authToken:adminToken,
    body:{mime_type:"audio/mpeg",data_url:"data:audio/mpeg;base64,"+bytes.toString("base64")}
  }),env);
  assert.equal(response.status,413);
});

test("media upload rejects unauthenticated callers and unsafe image types",async()=>{
  const env=envWith(new MemoryD1(),makeKV());
  const denied=await worker.fetch(request("/admin/app-media",{
    method:"POST",body:{mime_type:"image/png",data_url:"data:image/png;base64,YQ=="}
  }),env);
  assert.equal(denied.status,401);
  const adminToken=await token();
  const unsafe=await worker.fetch(request("/admin/app-media",{
    method:"POST",authToken:adminToken,
    body:{mime_type:"image/svg+xml",data_url:"data:image/svg+xml;base64,PHN2Zy8+"}
  }),env);
  assert.equal(unsafe.status,400);
});


test("public config ETag revalidation is allowed by cross-origin CORS",async()=>{
  const db=new MemoryD1({config_key:"default",schema_version:1,config_version:9,config_json:JSON.stringify(baseConfig()),updated_at:"",updated_by:""});
  const env=envWith(db,makeKV());
  const options=await worker.fetch(new Request("https://worker.test/public/app-config",{
    method:"OPTIONS",
    headers:{
      Origin:"https://localhost",
      "Access-Control-Request-Method":"GET",
      "Access-Control-Request-Headers":"if-none-match"
    }
  }),env);
  assert.equal(options.status,204);
  assert.match(options.headers.get("Access-Control-Allow-Headers")||"",/If-None-Match/i);
  const response=await worker.fetch(request("/public/app-config",{headers:{Origin:"https://localhost"}}),env);
  assert.equal(response.status,200);
  assert.equal(response.headers.get("Access-Control-Expose-Headers"),"ETag,X-Hubaish-Config-Version,X-Hubaish-Content-Version");
  assert.ok(response.headers.get("ETag"));
});


test("itemFromRow uses a strict public allowlist and keeps private owner data available only to admin reads",()=>{
  const row={
    id:"public-row",section:"media_directory",slug:"safe-profile",content_type:"media_profile",
    title:"ملف عام",body:"نبذة عامة",summary:"تخصص عام",icon_url:"",image_url:"",
    data_json:JSON.stringify({
      name:"صاحب الملف",category:"أديب وشاعر",
      consent_published:false,consent_date:"2026-12-22",source_section:"internal-source",
      tier:"founder_free_0_usd",founder_free_0_usd:true,
      finance_bucket:"04_Finance_Gumroad_institutional_free",
      "04_Finance_Gumroad_institutional_free":"internal",
      owner_publication_authorized:true,owner_publication_authorized_at:"2026-12-22",
      owner_publication_basis:"تعليمات المالك المكتوبة",owner_email:"owner@example.test",owner_token:"private-token",
      reviewer_id:"reviewer-only",admin_role:"internal-admin",finance_note:"private-finance",
      review_status:"approved-internal",admin_note:"لا تعرض",admin_whatsapp:"+967777000000",
      description:"ملف عام verified-sources.json more-sources-references.html src-janadi-suluk play-review@sntechnologiesai.com RTL +",
      profile:{birth:"1970",memberships:["عضوية عامة"],internal_review:"ملاحظة داخلية"}
    }),
    attachments_json:JSON.stringify([
      {url:"https://cdn.example.test/public.webp",mime_type:"image/webp"},
      {url:"https://cdn.example.test/private.webp",internal_note:"private"}
    ]),
    links_json:JSON.stringify([{platform:"facebook",label:"فيسبوك",url:"https://facebook.com/example"}]),
    is_active:1,status:"published",sort_order:10,version:2,
    publish_at:null,expires_at:null,created_at:"2026-12-22",updated_at:"2026-12-22",
    created_by:"owner-only",updated_by:"owner-only"
  };
  const publicItem=liveAppConfig.itemFromRow(row);
  assert.equal(typeof liveAppConfig.itemFromRow,"function");
  const publicJson=JSON.stringify(publicItem);
  for(const marker of [
    "consent_published","consent_date","source_section","requested_images",
    "tier","founder_free_0_usd","finance_bucket","04_Finance_Gumroad_institutional_free",
    "owner_publication_authorized","owner_publication_authorized_at",
    "owner_publication_basis","owner_email","owner_token","reviewer_id","admin_role","finance_note",
    "review_status","internal_review","admin_note","verified-sources.json","more-sources-references.html",
    "src-janadi-suluk","play-review@sntechnologiesai.com","RTL +","private-token","reviewer-only","internal-admin","private-finance",
    "owner-only","internal_note"
  ]) assert.equal(publicJson.includes(marker),false,"public JSON must not include "+marker);
  assert.equal(publicItem.data.name,"صاحب الملف");
  assert.equal(publicItem.data.admin_whatsapp,"+967777000000");
  assert.deepEqual(publicItem.data.profile.memberships,["عضوية عامة"]);
  assert.equal(publicItem.attachments.length,2);
  assert.equal(publicItem.attachments[1].internal_note,undefined);
  assert.equal(publicItem.links[0].url,"https://facebook.com/example");
  assert.equal(publicItem.created_by,undefined);
  assert.equal(publicItem.updated_by,undefined);

  const adminItem=liveAppConfig.itemFromRow(row,{includePrivateData:true});
  assert.equal(adminItem.data.consent_published,false);
  assert.equal(adminItem.data.owner_publication_authorized,true);
  assert.equal(adminItem.data.profile.internal_review,"ملاحظة داخلية");
});
