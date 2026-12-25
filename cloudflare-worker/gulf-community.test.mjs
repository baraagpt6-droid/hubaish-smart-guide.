import test from "node:test";
import assert from "node:assert/strict";
import { handleGulfCommunityRoute } from "./gulf-community.js";

function memoryKV(){
  const map=new Map();
  return {
    map,
    async get(key){const value=map.get(key);return value===undefined?null:structuredClone(value)},
    async put(key,value){map.set(key,typeof value==="string"?JSON.parse(value):structuredClone(value))},
    async delete(key){map.delete(key)},
    async list({prefix=""}={}){return {keys:[...map.keys()].filter(key=>key.startsWith(prefix)).map(name=>({name})),list_complete:true}}
  };
}
function makeRequest(path,method="GET",body){
  return new Request("https://worker.test"+path,{
    method,
    headers:{"Content-Type":"application/json","CF-Connecting-IP":"198.51.100.24"},
    ...(body===undefined?{}:{body:JSON.stringify(body)})
  });
}
const env=()=>({ADMINS:memoryKV()});
const validRecord=(overrides={})=>({
  id:"27a96f23-3c0f-4d3b-a2a2-7c5f20a62f81",
  type:"fazaa",category:"water-well",title:"صيانة بئر في القرية",
  description:"بلاغ مجتمعي لصيانة البئر وتنظيم العونة.",
  uzlahName:"الناحية",website:"",...overrides
});
async function route(request,bindings,actor=null){
  try{return await handleGulfCommunityRoute(request,bindings,new URL(request.url),async()=>actor)}
  catch(error){return new Response(JSON.stringify({error:error.message}),{status:error.status||500,headers:{"Content-Type":"application/json"}})}
}

test("public submissions enter the KV fallback as pending and remain hidden until approved",async()=>{
  const bindings=env();
  const response=await route(makeRequest("/public/gulf-community","POST",validRecord()),bindings);
  assert.equal(response.status,201);
  const result=await response.json();assert.equal(result.status,"pending");assert.equal(result.storage,"kv");
  const hidden=await route(makeRequest("/api/gulf-community?kind=fazaa"),bindings);
  assert.equal((await hidden.json()).items.length,0);
  const stored=await bindings.ADMINS.get("gulf-record:"+result.id);stored.status="approved";
  await bindings.ADMINS.put("gulf-record:"+result.id,stored);
  const visible=await route(makeRequest("/api/gulf-community?kind=fazaa"),bindings);
  const items=(await visible.json()).items;
  assert.equal(items.length,1);assert.equal(items[0].id,result.id);
});

test("honeypot blocks persistence before the KV store is changed",async()=>{
  const bindings=env();
  const response=await route(makeRequest("/public/gulf-community","POST",validRecord({website:"https://spam.example"})),bindings);
  assert.equal(response.status,400);assert.equal(bindings.ADMINS.map.size,0);
});

test("record validation rejects unsupported categories, unrecognized districts and unsafe URLs",async()=>{
  const bindings=env();
  const badCategory=await route(makeRequest("/public/gulf-community","POST",validRecord({category:"unknown"})),bindings);
  assert.equal(badCategory.status,400);
  const badDistrict=await route(makeRequest("/public/gulf-community","POST",validRecord({id:"fd7b8b62-9ed0-4054-8afd-82e5d62e6a02",uzlahName:"مدينة غير معتمدة"})),bindings);
  assert.equal(badDistrict.status,400);
  const badUrl=await route(makeRequest("/public/gulf-community","POST",validRecord({id:"6c06b8e0-39f7-4a38-9543-cae8bd047d42",sourceUrl:"javascript:alert(1)"})),bindings);
  assert.equal(badUrl.status,400);
  assert.equal(bindings.ADMINS.map.size,0);
});

test("approved-only public projection hides contact details unless consent is explicit",async()=>{
  const bindings=env();
  const first=validRecord({type:"trader",category:"free-store",country:"SA",contactWhatsapp:"+966500000000",contactPublic:false,id:"c41ea44f-5c14-4138-a799-19b4882c2b87"});
  const response=await route(makeRequest("/public/gulf-community","POST",first),bindings);
  const id=(await response.json()).id,stored=await bindings.ADMINS.get("gulf-record:"+id);
  stored.status="approved";await bindings.ADMINS.put("gulf-record:"+id,stored);
  const publicResult=await route(makeRequest("/api/gulf-community?kind=trader&country=SA"),bindings);
  const rows=(await publicResult.json()).items;
  assert.equal(rows.length,1);assert.equal(rows[0].contactWhatsapp,"");assert.equal(rows[0].contactPublic,false);
});

test("admin review requires the super-admin role and can issue a verified gold badge",async()=>{
  const bindings=env();
  const created=await route(makeRequest("/public/gulf-community","POST",validRecord()),bindings);
  const {id}=await created.json();
  const denied=await route(makeRequest("/admin/gulf-community"),bindings,{role:"editor",username:"editor"});
  assert.equal(denied.status,403);
  const reviewed=await route(makeRequest("/admin/gulf-community","PATCH",{id,status:"approved",isVerified:true}),bindings,{role:"super_admin",username:"root"});
  assert.equal(reviewed.status,200);
  const record=await bindings.ADMINS.get("gulf-record:"+id);
  assert.equal(record.status,"approved");assert.equal(record.isVerified,true);
});

test("practical certificate is issued only after server-side 4-of-5 assessment validation",async()=>{
  const bindings=env();
  const base={name:"متدرب تجريبي",uzlahName:"بني شبيب",country:"MY",track:"sales",recommender:"",website:""};
  const failed=await route(makeRequest("/public/gulf-certificates","POST",{...base,answers:[0,1,0,0,1]}),bindings);
  assert.equal(failed.status,200);assert.equal((await failed.json()).passed,false);
  assert.equal(bindings.ADMINS.map.size,0);
  const passed=await route(makeRequest("/public/gulf-certificates","POST",{...base,answers:[1,0,0,1,1]}),bindings);
  assert.equal(passed.status,201);
  const cert=(await passed.json()).certificate;
  assert.match(cert.code,/^HB-CERT-\d{8}-[A-F0-9]{8}$/);
  assert.equal(cert.score,5);assert.equal(cert.residenceCountry,"MY");
  assert.ok(await bindings.ADMINS.get("gulf-certificate:"+cert.code));
});

test("certificate honeypot and invalid WebP data are rejected",async()=>{
  const bindings=env();
  const cert=await route(makeRequest("/public/gulf-certificates","POST",{name:"متدرب",uzlahName:"الناحية",country:"SA",track:"cashier",answers:[0,0,0,0,0],website:"bot"}),bindings);
  assert.equal(cert.status,400);
  const image=await route(makeRequest("/public/gulf-community","POST",validRecord({photo:"data:image/png;base64,AAAA"})),bindings);
  assert.equal(image.status,400);
  assert.equal(bindings.ADMINS.map.size,0);
});

test("creator submissions require explicit intellectual-property consent on the server",async()=>{
  const bindings=env();
  const record=validRecord({
    id:"d1a348bc-5421-4ed3-8d6f-2ee8a46edb11",
    type:"creator",category:"photographer",creatorName:"مصور تجريبي",
    title:"صورة من تراث حبيش",sourceUrl:"https://example.org/portfolio",
    rightsConsent:false
  });
  const denied=await route(makeRequest("/public/gulf-community","POST",record),bindings);
  assert.equal(denied.status,400);
  assert.equal(bindings.ADMINS.map.size,0);
  record.rightsConsent=true;
  const accepted=await route(makeRequest("/public/gulf-community","POST",record),bindings);
  assert.equal(accepted.status,201);
});


test("super admin can permanently delete a Gulf record while editor access is denied",async()=>{
  const bindings=env(),created=await route(makeRequest("/public/gulf-community","POST",validRecord()),bindings);
  const {id}=await created.json();
  const denied=await route(makeRequest("/admin/gulf-community","DELETE",{id}),bindings,{role:"editor",username:"editor"});
  assert.equal(denied.status,403);
  const deleted=await route(makeRequest("/admin/gulf-community","DELETE",{id}),bindings,{role:"super_admin",username:"root"});
  assert.equal(deleted.status,200);
  assert.equal(await bindings.ADMINS.get("gulf-record:"+id),null);
  assert.equal((await deleted.json()).deleted,true);
});


test("D1 Gulf record deletion uses a prepared ID parameter and removes the KV mirror",async()=>{
  const bindings=env(),record=validRecord({id:"bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"});
  const calls=[];
  bindings.ADMINS.map.set("gulf-record:"+record.id,record);
  bindings.DB={
    prepare(sql){return {bind(...values){return {
      async all(){calls.push({kind:"all",sql,values});return {results:sql.startsWith("SELECT data_json FROM gulf_records")?[{data_json:JSON.stringify(record)}]:[]}},
      async run(){calls.push({kind:"run",sql,values});return {success:true,meta:{changes:1}}}
    }}}}
  };
  const response=await route(makeRequest("/admin/gulf-community","DELETE",{id:record.id}),bindings,{role:"super_admin",username:"root"});
  assert.equal(response.status,200);
  assert.equal(calls.some(call=>call.kind==="run"&&call.sql==="DELETE FROM gulf_records WHERE id=?"&&call.values[0]===record.id),true);
  assert.equal(bindings.ADMINS.map.has("gulf-record:"+record.id),false);
});


test("D1 read failure blocks Gulf record deletion and preserves the KV mirror",async()=>{
  const bindings=env(),record=validRecord({id:"eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee"});
  await bindings.ADMINS.put("gulf-record:"+record.id,record);
  bindings.DB={prepare(){return {bind(){return {async all(){throw new Error("D1 unavailable")},async run(){throw new Error("D1 unavailable")}}}}}};
  const response=await route(makeRequest("/admin/gulf-community","DELETE",{id:record.id}),bindings,{role:"super_admin",username:"root"});
  assert.equal(response.status,503);
  assert.ok(await bindings.ADMINS.get("gulf-record:"+record.id));
});

test("public Gulf records stay HTTP 200 and expose a diagnostic when legacy KV listing fails", async () => {
  const bindings=env();
  let listCalls=0;
  bindings.ADMINS.list=async()=>{listCalls++;throw new Error("KV list quota unavailable")};
  bindings.DB={prepare(sql){return {bind(){return {
    async all(){return {results:[]}},
    async run(){return {meta:{changes:1}}}
  }}}}};
  const response=await route(makeRequest("/api/gulf-community"),bindings);
  const body=await response.json();
  assert.equal(response.status,200);
  assert.deepEqual(body.items,[]);
  assert.equal(body.listDegraded,true);
  assert.equal(body.listIssue,"KV_LIST_FAILED");
  assert.equal(listCalls,1);
});
