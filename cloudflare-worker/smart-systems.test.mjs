import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { handleSmartSystemsRoute, sanitizeText, getSmartListings, deleteAccountPushSubscriptions, deleteAccountSmartJobs } from "./smart-systems.js";

function request(path, method="GET", body=null) {
  return new Request("https://worker.test"+path,{method,headers:{"Content-Type":"application/json"},...(body===null?{}:{body:JSON.stringify(body)})});
}
async function callRoute(...args) {
  try { return await handleSmartSystemsRoute(...args); }
  catch (error) {
    return new Response(JSON.stringify({ error: String(error?.message || "Worker error.") }), {
      status: Number(error?.status) || 500,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }
}
function makeKV() {
  const values=new Map();
  return {values,
    async get(key,type){const value=values.get(key);return value==null?null:type==="json"?JSON.parse(value):value},
    async put(key,value){values.set(key,value)},
    async delete(key){values.delete(key)},
    async list({prefix}){return {keys:[...values.keys()].filter(key=>key.startsWith(prefix)).map(name=>({name})),list_complete:true}}
  };
}
function makeD1() {
  const calls=[];
  return {calls,prepare(sql){return {bind(...values){return {
    async run(){calls.push({sql,values});return {success:true,meta:{changes:1}}},
    async all(){calls.push({sql,values});if(sql.includes("FROM submission_limits"))return {results:[{hit_count:1}]};return {results:[]}}
  }}}}};
}
test("contribution records sanitize input and persist to D1 when the binding is ready",async()=>{
  const DB=makeD1(),ADMINS=makeKV();
  const response=await callRoute(request("/api/contributions","POST",{
    type:"correction",placeName:"<b>حصن بريس</b>",uzlahName:"شباع",title:"تصحيح تاريخ",
    body:"هذه معلومة موثقة مع تفاصيل المصدر والمرجع.",source:"كتاب تاريخ حبيش",name:"مساهم"
  }),{DB,ADMINS},new URL("https://worker.test/api/contributions"));
  assert.equal(response.status,201);
  assert.equal((await response.json()).storage,"d1");
  assert.equal(DB.calls.some(item=>item.sql.includes("INSERT INTO contributions")),true);
  assert.equal([...ADMINS.values.keys()].some(key=>key.startsWith("smart-contribution:")),true);
});
test("a populated honeypot blocks persistence before either database is written",async()=>{
  const DB=makeD1(),ADMINS=makeKV();
  const response=await callRoute(request("/api/contributions","POST",{
    website:"bot",type:"correction",placeName:"حصن",uzlahName:"شباع",body:"معلومة كافية للاختبار هنا"
  }),{DB,ADMINS},new URL("https://worker.test/api/contributions"));
  assert.equal(response.status,400);assert.equal(DB.calls.length,0);assert.equal(ADMINS.values.size,0);
});
test("missing D1 uses the KV compatibility store without failing the contribution flow",async()=>{
  const ADMINS=makeKV();
  const response=await callRoute(request("/api/contributions","POST",{
    type:"history",placeName:"مسجد",uzlahName:"شباع",body:"إضافة معلومة تاريخية موثقة مع تفاصيل ومصدر واضح."
  }),{ADMINS},new URL("https://worker.test/api/contributions"));
  const result=await response.json();assert.equal(response.status,201);assert.equal(result.storage,"kv");assert.equal([...ADMINS.values.keys()].some(key=>key.startsWith("smart-contribution:")),true);
});
test("D1 marketplace reads merge existing approved KV records by stable ID",async()=>{
  const DB=makeD1(),ADMINS=makeKV();
  const rows=await getSmartListings({DB,ADMINS}, "marketplace",async()=>[{id:"legacy-1",title:"إعلان سابق",createdAt:"2026-12-01T00:00:00Z"}]);
  assert.equal(rows.length,1);assert.equal(rows[0].id,"legacy-1");
});
test("alert source reports KV when a configured D1 binding has no applied schema", async () => {
  const DB = {
    prepare() {
      return { bind() { return {
        async run() { return { success: true, meta: { changes: 1 } }; },
        async all() { throw new Error("no such table: alerts"); }
      }; } };
    }
  };
  const response = await callRoute(
    request("/api/alerts"), { DB }, new URL("https://worker.test/api/alerts")
  );
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.source, "kv");
});

test("alert source reports D1 only after the alert table is queryable", async () => {
  const DB = {
    prepare() {
      return { bind() { return {
        async run() { return { success: true, meta: { changes: 1 } }; },
        async all() { return { results: [] }; }
      }; } };
    }
  };
  const response = await callRoute(
    request("/api/alerts"), { DB }, new URL("https://worker.test/api/alerts")
  );
  const result = await response.json();
  assert.equal(response.status, 200);
  assert.equal(result.source, "d1-kv");
});

test("alerts endpoint remains available with an empty KV fallback",async()=>{
  const response=await callRoute(request("/api/alerts"),{},new URL("https://worker.test/api/alerts"));
  assert.equal(response.status,200);assert.deepEqual((await response.json()).items,[]);
});
test("public-key endpoint never returns the VAPID private key",async()=>{
  const response=await callRoute(request("/api/push/public-key"),{VAPID_PRIVATE_KEY:"must-not-be-returned"},new URL("https://worker.test/api/push/public-key"));
  const result=await response.json();assert.equal(result.configured,false);assert.equal(result.publicKey,"");assert.equal(JSON.stringify(result).includes("must-not-be-returned"),false);
});
test("sanitizeText strips markup and applies the maximum length",()=>{
  assert.equal(sanitizeText("<script>alert(1)</script><b>مرحبا</b>",12),"مرحبا");
  assert.equal(sanitizeText("x".repeat(50),12).length,12);
});
test("D1 marketplace writes keep a KV shadow copy for a database outage", async () => {
  const DB = makeD1(), ADMINS = makeKV();
  const response = await callRoute(
    request("/api/marketplace", "POST", {
      type: "marketplace", name: "محل", title: "إعلان متجر",
      body: "بيانات إعلان متجر داخل مديرية حبيش.", location: "شباع",
      contact: "+967700000000", publicContact: false, publishConsent: true,
      marketCategory: "shop"
    }),
    { DB, ADMINS }, new URL("https://worker.test/api/marketplace"), async()=>({id:"seller-shadow-copy",role:"seller"})
  );
  assert.equal(response.status, 201);
  const mirrors = [...ADMINS.values.entries()].filter(([key]) => key.startsWith("smart-listing:marketplace:"));
  assert.equal(mirrors.length, 1);
  const saved = JSON.parse(mirrors[0][1]);
  assert.equal(saved.contactPublic, false);
  assert.equal(saved.contactPublicValue, "");
  assert.equal(saved.status,"pending","new marketplace entries require moderator approval");
  assert.equal(saved.autoPublished,false);
});

test("marketplace submissions reject unsafe short links before writing to D1", async () => {
  const DB = makeD1(), ADMINS = makeKV();
  const response = await callRoute(
    request("/api/marketplace", "POST", {
      type: "marketplace", name: "متجر", title: "إعلان بيع",
      body: "تفاصيل الإعلان عن منتج داخل مديرية حبيش.", location: "شباع",
      contact: "+967700000000", publicContact: false, publishConsent: true,
      marketCategory: "sale", source: "https://bit.ly/example"
    }),
    { DB, ADMINS }, new URL("https://worker.test/api/marketplace"), async()=>({id:"seller-unsafe-link",role:"seller"})
  );
  assert.equal(response.status, 400);
  assert.equal(DB.calls.length, 0);
});

test("public push registration rejects arbitrary HTTPS endpoints", async () => {
  const ADMINS = makeKV();
  const response = await callRoute(
    request("/api/push/subscribe", "POST", {
      endpoint: "https://example.com/metadata",
      keys: { p256dh: "A".repeat(87), auth: "B".repeat(22) }
    }),
    { ADMINS }, new URL("https://worker.test/api/push/subscribe")
  );
  assert.equal(response.status, 400);
  assert.equal(ADMINS.values.size, 0);
});

test("D1-backed submission cooldown rejects rapid repeated posts", async () => {
  const ADMINS = makeKV();
  const DB = {
    prepare(sql) { return { bind() { return {
      async run() { return { success: true, meta: { changes: sql.includes("submission_cooldowns") ? 0 : 1 } }; },
      async all() { return { results: [] }; }
    }; } }; }
  };
  const response = await callRoute(
    request("/api/contributions", "POST", {
      type: "correction", placeName: "حصن", uzlahName: "شباع",
      body: "معلومة تاريخية موثقة ومكتوبة لاختبار مهلة الإرسال."
    }),
    { DB, ADMINS }, new URL("https://worker.test/api/contributions")
  );
  assert.equal(response.status, 429);
  assert.equal(ADMINS.values.size, 0);
});

test("smart listing review falls back to the current KV moderation queue without D1", async () => {
  const ADMINS = makeKV();
  const record = {
    id: "22222222-2222-4222-8222-222222222222", type: "service", name: "خدمة", title: "مركز خدمة",
    body: "سجل خدمة محفوظ في KV قبل ربط D1.", status: "pending",
    submittedAt: "2026-12-09T00:00:00.000Z", location: "شباع"
  };
  ADMINS.values.set("community-submission:" + record.id, JSON.stringify(record));
  const actor = async () => ({ username: "superadmin", role: "super_admin" });
  const listResponse = await callRoute(
    request("/admin/smart-listings"),
    { ADMINS }, new URL("https://worker.test/admin/smart-listings"), actor
  );
  assert.equal(listResponse.status, 200);
  assert.equal((await listResponse.json()).submissions.length, 1);
  const reviewResponse = await callRoute(
    request("/admin/smart-listings", "PATCH", { id: record.id, type: "service", status: "approved" }),
    { ADMINS }, new URL("https://worker.test/admin/smart-listings"), actor
  );
  assert.equal(reviewResponse.status, 200);
  assert.equal(ADMINS.values.has("community-submission:" + record.id), false);
  assert.equal(ADMINS.values.has("community-published:" + record.id), true);
});

test("private contact details are removed from D1 public listing projections", async () => {
  const privateListing = {
    id: "listing-private-001", type: "marketplace", name: "محل", title: "إعلان",
    body: "تفاصيل الإعلان.", location: "شباع", contact: "+967700000000",
    contactPublic: false, publicContact: false, contactPublicValue: "+967700000000",
    createdAt: "2026-12-09T00:00:00.000Z"
  };
  const DB = {
    prepare(sql) {
      return { bind() { return {
        async run() { return { success: true, meta: { changes: 1 } }; },
        async all() { return { results: sql.includes("FROM listings") ? [{ data_json: JSON.stringify(privateListing) }] : [] }; }
      }; } };
    }
  };
  const result = await getSmartListings({ DB }, "marketplace", async () => []);
  assert.equal(result.length, 1);
  assert.equal("contact" in result[0], false);
  assert.equal(result[0].contactPublic, false);
  assert.equal(result[0].contactPublicValue, "");
});

test("D1 reads remain available when the optional KV mirror is temporarily unavailable", async () => {
  const item = {
    id: "alert-1", category: "emergency", title: "تنبيه", body: "اختبار تنبيه",
    createdAt: "2026-12-09T00:00:00.000Z"
  };
  const DB = {
    prepare(sql) {
      return { bind() { return {
        async run() { return { success: true, meta: { changes: 1 } }; },
        async all() {
          return { results: sql.includes("FROM alerts") ? [{ data_json: JSON.stringify(item) }] : [] };
        }
      }; } };
    }
  };
  const ADMINS = {
    async list() { throw new Error("KV temporarily unavailable"); },
    async get() { throw new Error("KV temporarily unavailable"); }
  };
  const response = await callRoute(
    request("/api/alerts"), { DB, ADMINS }, new URL("https://worker.test/api/alerts")
  );
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].id, "alert-1");
});

test("new push subscriptions persist the signed-in account id while guests remain nullable",async()=>{
  const DB=makeD1(),ADMINS=makeKV(),userId="user-9";
  const response=await callRoute(request("/api/push/subscribe","POST",{
    endpoint:"https://fcm.googleapis.com/fcm/send/example",
    keys:{p256dh:"A".repeat(87),auth:"B".repeat(22)}
  }),{DB,ADMINS},new URL("https://worker.test/api/push/subscribe"),async()=>({id:userId,role:"buyer"}));
  assert.equal(response.status,201,await response.clone().text());
  const insert=DB.calls.find(row=>row.sql.includes("INSERT INTO push_subscriptions"));
  assert.match(insert.sql,/user_id/);
  assert.equal(insert.values[1],userId);
  assert.equal(JSON.parse(insert.values.at(-1)).userId,userId);
});
test("account-linked push subscriptions are deleted without removing legacy anonymous subscriptions",async()=>{
  const ADMINS=makeKV(),calls=[];
  await ADMINS.put("smart-push:owned",JSON.stringify({id:"owned",userId:"user-1"}));
  await ADMINS.put("smart-push:legacy",JSON.stringify({id:"legacy"}));
  const DB={prepare(sql){return {bind(...values){return {
    async all(){calls.push({kind:"all",sql,values});return sql.includes("SELECT id FROM push_subscriptions WHERE user_id=?")?{results:[{id:"owned"}]}:{results:[]}},
    async run(){calls.push({kind:"run",sql,values});return {success:true,meta:{changes:1}}}
  }}}}};
  const removed=await deleteAccountPushSubscriptions({DB,ADMINS},"user-1");
  assert.equal(removed,1);
  assert.equal(calls.some(row=>row.sql==="DELETE FROM push_subscriptions WHERE user_id=?"&&row.values[0]==="user-1"),true);
  assert.equal(await ADMINS.get("smart-push:owned"),null);
  assert.notEqual(await ADMINS.get("smart-push:legacy"),null);
});
test("account deletion removes D1 job rows owned through data_json.ownerId and their KV shadows",async()=>{
  const ADMINS=makeKV(),calls=[];
  await ADMINS.put("smart-listing:job:job-1",JSON.stringify({id:"job-1",ownerId:"user-1"}));
  await ADMINS.put("community-submission:job-1",JSON.stringify({id:"job-1",ownerId:"user-1"}));
  const DB={prepare(sql){return {bind(...values){return {
    async all(){calls.push({kind:"all",sql,values});return sql.includes("FROM jobs")?{results:[{id:"job-1"}]}:{results:[]}},
    async run(){calls.push({kind:"run",sql,values});return {success:true,meta:{changes:1}}}
  }}}}};
  const removed=await deleteAccountSmartJobs({DB,ADMINS},"user-1");
  assert.equal(removed,1);
  assert.equal(calls.some(row=>row.sql==="DELETE FROM jobs WHERE id=?"&&row.values[0]==="job-1"),true);
  assert.equal(await ADMINS.get("smart-listing:job:job-1"),null);
  assert.equal(await ADMINS.get("community-submission:job-1"),null);
});
test("account deletion also removes legacy KV-only job listings",async()=>{
  const ADMINS=makeKV();
  await ADMINS.put("community-submission:job-kv",JSON.stringify({id:"job-kv",type:"job",ownerId:"user-2"}));
  await ADMINS.put("community-published:job-kv",JSON.stringify({id:"job-kv",type:"job",ownerId:"user-2"}));
  const removed=await deleteAccountSmartJobs({ADMINS},"user-2");
  assert.equal(removed,1);
  assert.equal(await ADMINS.get("community-submission:job-kv"),null);
  assert.equal(await ADMINS.get("community-published:job-kv"),null);
});
test("D1 schema and additive migration preserve existing anonymous push subscriptions",async()=>{
  const migration=await readFile(new URL("./migrations/20261220_ugc_user_safety_push_subscriptions.sql",import.meta.url),"utf8");
  const schema=await readFile(new URL("./schema.sql",import.meta.url),"utf8");
  assert.doesNotMatch(schema,/user_id TEXT NULL REFERENCES account_users\(id\) ON DELETE CASCADE/);
  assert.match(migration,/ALTER TABLE push_subscriptions ADD COLUMN user_id TEXT NULL REFERENCES account_users\(id\) ON DELETE CASCADE/);
  assert.match(migration,/idx_push_user_updated/);
});
test("D1 schema contains the required entities, verification fields and indexes",async()=>{
  const schema=await readFile(new URL("./schema.sql",import.meta.url),"utf8");
  for(const table of ["listings","jobs","contributions","alerts","verified_entities","push_subscriptions","submission_cooldowns"])assert.match(schema,new RegExp("CREATE TABLE IF NOT EXISTS "+table));
  assert.match(schema,/is_verified INTEGER/);assert.match(schema,/verified_type TEXT/);assert.match(schema,/verified_note TEXT/);
  assert.match(schema,/CREATE INDEX IF NOT EXISTS idx_contributions_review/);
});

test("unified moderation queue merges contributions, listings and Gulf records and enforces super-admin access", async () => {
  const ADMINS = makeKV();
  const ids = {
    contribution:"33333333-3333-4333-8333-333333333333",
    listing:"44444444-4444-4444-8444-444444444444",
    gulf:"55555555-5555-4555-8555-555555555555"
  };
  ADMINS.values.set("smart-contribution:"+ids.contribution, JSON.stringify({
    id:ids.contribution,type:"history",title:"تاريخ المكان",body:"مساهمة تاريخية موثقة.",status:"pending",createdAt:"2026-12-10T10:00:00Z"
  }));
  ADMINS.values.set("community-submission:"+ids.listing, JSON.stringify({
    id:ids.listing,type:"job",title:"وظيفة محلية",body:"تفاصيل وظيفة محلية داخل المديرية.",status:"pending",createdAt:"2026-12-10T11:00:00Z"
  }));
  ADMINS.values.set("gulf-record:"+ids.gulf, JSON.stringify({
    id:ids.gulf,type:"fazaa",title:"طلب فزعة",description:"طلب مجتمعي للمراجعة.",status:"pending",createdAt:"2026-12-10T12:00:00Z"
  }));
  const visitorMediaId="66666666-6666-4666-8666-666666666666";
  ADMINS.values.set("photo-submission:"+visitorMediaId,JSON.stringify({
    id:visitorMediaId,type:"photo",mediaType:"video",title:"فيديو تجريبي",landmarkName:"وادي حبيش",
    location:"عزلة بني شبيب",body:"فيديو قصير للاختبار داخل طابور المراجعة الموحد.",
    attachment:{storage:"imagekit",fileId:"ik-file-1",filePath:"/hubaish/review/pending/ik-file-1.mp4",mimeType:"video/mp4",size:1024},
    status:"pending",submittedAt:"2026-12-10T13:00:00Z"
  }));
  const route = new URL("https://worker.test/admin/moderation?status=pending");
  const denied = await callRoute(request("/admin/moderation?status=pending"),{ADMINS},route);
  assert.equal(denied.status,401);
  const editor = await callRoute(request("/admin/moderation?status=pending"),{ADMINS},route,async()=>({username:"editor",role:"editor"}));
  assert.equal(editor.status,403);
  const allowed = await callRoute(request("/admin/moderation?status=pending"),{ADMINS},route,async()=>({username:"root",role:"super_admin"}));
  assert.equal(allowed.status,200);
  const rows=(await allowed.json()).items;
  assert.equal(rows.length,4);
  assert.deepEqual(new Set(rows.map(row=>row.section)),new Set(["contributions","listings","gulf","media"]));
  const video=rows.find(row=>row.recordKind==="visitor_media");
  assert.equal(video?.mediaType,"video");
  assert.equal(video?.previewPath,"/review/photo-submissions/media?id="+visitorMediaId);
  assert.equal("dataUrl" in (video?.attachment||{}),false);
});

test("super admin can permanently delete a KV-only smart listing and its mirror keys", async () => {
  const ADMINS=makeKV(),id="66666666-6666-4666-8666-666666666666";
  const record={id,type:"service",title:"سجل خدمة",body:"وصف خدمة محلية صالح للحذف.",status:"pending"};
  ADMINS.values.set("community-submission:"+id,JSON.stringify(record));
  ADMINS.values.set("smart-listing:service:"+id,JSON.stringify(record));
  const denied=await callRoute(request("/admin/smart-listings","DELETE",{id,type:"service"}),{ADMINS},new URL("https://worker.test/admin/smart-listings"),async()=>({username:"editor",role:"editor"}));
  assert.equal(denied.status,403);
  const deleted=await callRoute(request("/admin/smart-listings","DELETE",{id,type:"service"}),{ADMINS},new URL("https://worker.test/admin/smart-listings"),async()=>({username:"root",role:"super_admin"}));
  assert.equal(deleted.status,200,await deleted.clone().text());
  assert.equal(ADMINS.values.has("community-submission:"+id),false);
  assert.equal(ADMINS.values.has("smart-listing:service:"+id),false);
  assert.equal((await deleted.json()).deleted,true);
});

test("super admin can permanently delete a KV-only contribution", async () => {
  const ADMINS=makeKV(),id="77777777-7777-4777-8777-777777777777";
  ADMINS.values.set("smart-contribution:"+id,JSON.stringify({id,title:"مساهمة",status:"pending"}));
  const response=await callRoute(request("/admin/contributions","DELETE",{id}),{ADMINS},new URL("https://worker.test/admin/contributions"),async()=>({username:"root",role:"super_admin"}));
  assert.equal(response.status,200,await response.clone().text());
  assert.equal(ADMINS.values.has("smart-contribution:"+id),false);
});

test("unified moderation filters retain only the requested status", async () => {
  const ADMINS=makeKV();
  for(const [id,status] of [["88888888-8888-4888-8888-888888888888","pending"],["99999999-9999-4999-8999-999999999999","approved"]]){
    ADMINS.values.set("community-submission:"+id,JSON.stringify({id,type:"service",title:"سجل",body:"تفاصيل صالحة لاختبار الفلترة.",status}));
  }
  const publishedId="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  ADMINS.values.set("photo-published:"+publishedId,JSON.stringify({
    id:publishedId,title:"فيديو منشور",mediaType:"video",status:"approved",reviewedAt:"2026-12-10T12:00:00Z",
    attachment:{storage:"imagekit",fileId:"published-file",filePath:"/hubaish/review/pending/published-file.mp4",mimeType:"video/mp4",size:2048}
  }));
  const response=await callRoute(request("/admin/moderation?status=approved"),{ADMINS},new URL("https://worker.test/admin/moderation?status=approved"),async()=>({username:"root",role:"super_admin"}));
  assert.equal(response.status,200);
  const items=(await response.json()).items;
  assert.equal(items.length,2);
  assert.equal(items.every(item=>item.status==="approved"),true);
  assert.equal(items.some(item=>item.recordKind==="visitor_media"&&item.mediaType==="video"),true);
});


test("D1 smart listing deletion uses a prepared ID parameter and removes the KV shadow", async () => {
  const id="aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const record={id,type:"job",title:"وظيفة",body:"تفاصيل وظيفة اختبار حذف D1.",status:"pending"};
  const calls=[];
  const DB={
    prepare(sql){return {bind(...values){return {
      async all(){calls.push({kind:"all",sql,values});return {results:sql.startsWith("SELECT data_json FROM jobs")?[{data_json:JSON.stringify(record)}]:[]}},
      async run(){calls.push({kind:"run",sql,values});return {success:true,meta:{changes:1}}}
    }}}}
  };
  const ADMINS=makeKV();ADMINS.values.set("community-submission:"+id,JSON.stringify(record));ADMINS.values.set("smart-listing:job:"+id,JSON.stringify(record));
  const response=await callRoute(request("/admin/smart-listings","DELETE",{id,type:"job"}),{DB,ADMINS},new URL("https://worker.test/admin/smart-listings"),async()=>({username:"root",role:"super_admin"}));
  assert.equal(response.status,200,await response.clone().text());
  assert.equal(calls.some(call=>call.kind==="run"&&call.sql==="DELETE FROM jobs WHERE id=?"&&call.values[0]===id),true);
  assert.equal(ADMINS.values.has("community-submission:"+id),false);
  assert.equal(ADMINS.values.has("smart-listing:job:"+id),false);
});


test("D1 read failure blocks smart listing deletion and preserves the KV copy",async()=>{
  const ADMINS=makeKV(),id="cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  ADMINS.values.set("community-submission:"+id,JSON.stringify({id,type:"service",status:"pending",title:"خدمة",body:"نص سجل خدمة صالح للاختبار."}));
  const DB={prepare(){return {bind(){return {async all(){throw new Error("D1 unavailable")},async run(){throw new Error("D1 unavailable")}}}}}};
  const response=await callRoute(request("/admin/smart-listings","DELETE",{id,type:"service"}),{ADMINS,DB},new URL("https://worker.test/admin/smart-listings"),async()=>({username:"root",role:"super_admin"}));
  assert.equal(response.status,503);
  assert.equal(ADMINS.values.has("community-submission:"+id),true);
});

test("D1 read failure blocks contribution deletion and preserves the KV copy",async()=>{
  const ADMINS=makeKV(),id="dddddddd-dddd-4ddd-8ddd-dddddddddddd";
  ADMINS.values.set("smart-contribution:"+id,JSON.stringify({id,title:"مساهمة",status:"pending"}));
  const DB={prepare(){return {bind(){return {async all(){throw new Error("D1 unavailable")},async run(){throw new Error("D1 unavailable")}}}}}};
  const response=await callRoute(request("/admin/contributions","DELETE",{id}),{ADMINS,DB},new URL("https://worker.test/admin/contributions"),async()=>({username:"root",role:"super_admin"}));
  assert.equal(response.status,503);
  assert.equal(ADMINS.values.has("smart-contribution:"+id),true);
});


test("direct /api/listings marketplace submissions require seller identity and persist the owner id",async()=>{
  const DB=makeD1(),ADMINS=makeKV(),payload={
    type:"marketplace",name:"متجر حبيش",title:"عرض منتج",body:"تفاصيل المنتج مع وصف كافٍ وموقع محلي.",location:"شباع",
    contact:"+967700000000",publicContact:false,publishConsent:true,marketCategory:"shop"
  };
  const guest=await callRoute(request("/api/listings","POST",payload),{DB,ADMINS},new URL("https://worker.test/api/listings"));
  assert.equal(guest.status,401);
  const buyer=await callRoute(request("/api/listings","POST",payload),{DB,ADMINS},new URL("https://worker.test/api/listings"),async()=>({id:"buyer-1",role:"buyer"}));
  assert.equal(buyer.status,403);
  const sellerId="seller-account-123";
  const seller=await callRoute(request("/api/listings","POST",payload),{DB,ADMINS},new URL("https://worker.test/api/listings"),async()=>({id:sellerId,role:"seller"}));
  assert.equal(seller.status,201,JSON.stringify(await seller.clone().json()));
  const result=await seller.json();
  assert.equal(result.status,"pending");
  const kvRecord=JSON.parse(ADMINS.values.get("smart-listing:marketplace:"+result.id));
  assert.equal(kvRecord.ownerId,sellerId);
  const insert=DB.calls.find(item=>item.sql.includes("INSERT INTO listings"));
  assert.ok(insert);
  assert.equal(JSON.parse(insert.values.at(-1)).ownerId,sellerId);
});


test("legacy public community-submissions marketplace route requires seller identity and stores the owner id",async()=>{
 const DB=makeD1(),ADMINS=makeKV(),payload={
  type:"marketplace",name:"متجر حبيش",title:"إعلان بيع",body:"تفاصيل المنتج مع وصف كافٍ للاختبار.",location:"شباع",
  contact:"+967700000000",publicContact:false,publishConsent:true,marketCategory:"shop"
 };
 const guest=await callRoute(request("/public/community-submissions","POST",payload),{DB,ADMINS},new URL("https://worker.test/public/community-submissions"),async()=>null);
 assert.equal(guest.status,401);
 const buyer=await callRoute(request("/public/community-submissions","POST",payload),{DB,ADMINS},new URL("https://worker.test/public/community-submissions"),async()=>({id:"buyer-old-route",role:"buyer"}));
 assert.equal(buyer.status,403);
 const sellerId="seller-old-route-42";
 const seller=await callRoute(request("/public/community-submissions","POST",payload),{DB,ADMINS},new URL("https://worker.test/public/community-submissions"),async()=>({id:sellerId,role:"seller"}));
 assert.equal(seller.status,201,JSON.stringify(await seller.clone().json()));
 const record=JSON.parse(ADMINS.values.get("smart-listing:marketplace:"+(await seller.json()).id));
 assert.equal(record.ownerId,sellerId);
 assert.equal(record.status,"pending");
});


test("unified moderation card counts reflect the same KV and D1 records shown in the queue", async () => {
  const ADMINS = makeKV();
  const records = [
    ["smart-contribution:one", { id:"one", type:"history", title:"مساهمة", status:"pending" }],
    ["gulf-record:fazaa", { id:"fazaa", type:"fazaa", title:"فزعة", status:"pending" }],
    ["gulf-record:harvest", { id:"harvest", type:"harvest", title:"خيرات", status:"pending" }],
    ["gulf-record:trader", { id:"trader", type:"trader", title:"تاجر", status:"pending" }],
    ["gulf-record:creator", { id:"creator", type:"creator", title:"مبدع", status:"pending" }],
    ["community-submission:job", { id:"job", type:"job", title:"وظيفة", status:"pending" }],
    ["community-submission:service", { id:"service", type:"service", title:"خدمة مدرسية", status:"pending" }],
    ["photo-submission:video", { id:"video", mediaType:"video", title:"فيديو", status:"pending", submittedAt:"2026-12-10T10:00:00Z", attachment:{name:"video.mp4",mimeType:"video/mp4",size:1024} }]
  ];
  for (const [key, value] of records) ADMINS.values.set(key, JSON.stringify(value));

  const response = await callRoute(request("/admin/queue-summary"), { ADMINS },
    new URL("https://worker.test/admin/queue-summary"),
    async () => ({ username:"root", role:"super_admin" }));
  assert.equal(response.status, 200);
  const { counts } = await response.json();
  assert.deepEqual(counts, {
    contributions:1, fazaa:1, harvest:1, trader:1, creator:1, listingsAndJobs:2,
    schoolsAndServices:1, photosAndVideos:1
  });
});


test("verified account media uses only columns present in the live account_media schema",async()=>{
  const calls=[];
  const DB={
    prepare(sql){return {bind(...values){return {
      async all(){
        calls.push({sql,values});
        if(sql.includes("FROM account_media")){
          if(sql.includes("is_verified"))throw new Error("no such column: is_verified");
          return {results:[{
            id:"account-media-verified-1",type:"tourism",mime_type:"image/webp",byte_size:12000,
            status:"approved",kv_key:"account-media:verified-1",
            metadata_json:JSON.stringify({title:"صورة معلم معتمدة",uzlahName:"شباع"}),
            created_at:"2026-12-20T10:00:00.000Z"
          }]};
        }
        return {results:[]};
      },
      async run(){return {success:true,meta:{changes:0}}}
    }}}}
  };
  const response=await callRoute(
    request("/admin/moderation?status=verified"),
    {DB,ADMINS:makeKV()},
    new URL("https://worker.test/admin/moderation?status=verified"),
    async()=>({username:"root",role:"super_admin"})
  );
  assert.equal(response.status,200,await response.clone().text());
  const rows=(await response.json()).items;
  assert.equal(rows.some(row=>row.recordKind==="account_media"&&row.id==="account-media-verified-1"),true);
  const mediaQuery=calls.find(call=>call.sql.includes("FROM account_media"));
  assert.ok(mediaQuery);
  assert.doesNotMatch(mediaQuery.sql,/is_verified/i);
});


test("admin moderation and queue counts stay available when legacy KV list is over quota, with cached diagnostics",async()=>{
  const DB=makeD1();
  const base=makeKV();
  let listCalls=0;
  const ADMINS={...base,async list(){listCalls++;throw new Error("KV list quota exceeded")}};
  const env={DB,ADMINS};
  const actor=async()=>({username:"root",role:"super_admin"});
  const moderation=await callRoute(request("/admin/moderation"),env,new URL("https://worker.test/admin/moderation"),actor);
  const moderationBody=await moderation.json();
  assert.equal(moderation.status,200);
  assert.deepEqual(moderationBody.items,[]);
  assert.equal(moderationBody.listDegraded,true);
  assert.equal(moderationBody.listIssue,"KV_LIST_FAILED");
  const callsAfterModeration=listCalls;
  assert.ok(callsAfterModeration>0);
  const summary=await callRoute(request("/admin/queue-summary"),env,new URL("https://worker.test/admin/queue-summary"),actor);
  const summaryBody=await summary.json();
  assert.equal(summary.status,200);
  assert.equal(summaryBody.total,0);
  assert.equal(summaryBody.listDegraded,true);
  assert.equal(summaryBody.listIssue,"KV_LIST_FAILED");
  assert.equal(listCalls,callsAfterModeration,"the 15-minute compatibility cache prevents repeated KV.list calls");
});


test("D1 direct-link videos remain in the unified moderation queue during KV list failures and expose review metadata", async () => {
  const id="eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";
  const mediaUrl="https://media.example.org/hubaish/video-review.mp4";
  const metadata={
    name:"مساهم الاختبار",
    title:"فيديو اختبار الرابط المباشر",
    landmarkName:"وادي حبيش",
    location:"عزلة بني شبيب",
    body:"مساهمة فيديو محفوظة كرابط مباشر للمراجعة.",
    source:"",
    photographer:"مصور الاختبار",
    license:"CC BY 4.0",
    mediaType:"video",
    mediaUrl
  };
  const DB={
    prepare(sql){return {bind(){return {
      async all(){
        if(sql.includes("FROM visitor_media_submissions"))return {results:[{
          id,media_type:"video",status:"pending",storage_provider:"link",storage_file_id:"",storage_path:"",
          mime_type:"video/mp4",byte_size:0,metadata_json:JSON.stringify(metadata),submitted_at:"2026-12-25T10:00:00.000Z"
        }]};
        return {results:[]};
      },
      async run(){return {success:true,meta:{changes:1}};}
    }}}}
  };
  const base=makeKV();
  const ADMINS={...base,async list(){throw new Error("KV list quota exceeded");}};
  const response=await callRoute(
    request("/admin/moderation?status=pending"),
    {DB,ADMINS},
    new URL("https://worker.test/admin/moderation?status=pending"),
    async()=>({username:"root",role:"super_admin"})
  );
  assert.equal(response.status,200,await response.clone().text());
  const body=await response.json();
  const item=body.items.find(row=>row.id===id);
  assert.ok(item,"D1 link-media rows remain available even when KV.list is unavailable");
  assert.equal(body.listDegraded,true);
  assert.equal(body.listIssue,"KV_LIST_FAILED");
  assert.equal(item.mediaType,"video");
  assert.equal(item.mediaUrl,mediaUrl);
  assert.equal(item.attachment,null,"direct URLs must not be treated as private R2/ImageKit attachments");
  assert.equal(item.previewPath,"","direct URLs use their validated source URL for preview");
  assert.equal(item.photographer,metadata.photographer);
  assert.equal(item.license,"CC BY 4.0");
});
