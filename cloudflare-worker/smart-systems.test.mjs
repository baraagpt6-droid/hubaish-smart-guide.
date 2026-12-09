import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { handleSmartSystemsRoute, sanitizeText, getSmartListings } from "./smart-systems.js";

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
    { DB, ADMINS }, new URL("https://worker.test/api/marketplace")
  );
  assert.equal(response.status, 201);
  const mirrors = [...ADMINS.values.entries()].filter(([key]) => key.startsWith("smart-listing:marketplace:"));
  assert.equal(mirrors.length, 1);
  const saved = JSON.parse(mirrors[0][1]);
  assert.equal(saved.contactPublic, false);
  assert.equal(saved.contactPublicValue, "");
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
    { DB, ADMINS }, new URL("https://worker.test/api/marketplace")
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

test("D1 schema contains the required entities, verification fields and indexes",async()=>{
  const schema=await readFile(new URL("./schema.sql",import.meta.url),"utf8");
  for(const table of ["listings","jobs","contributions","alerts","verified_entities","push_subscriptions","submission_cooldowns"])assert.match(schema,new RegExp("CREATE TABLE IF NOT EXISTS "+table));
  assert.match(schema,/is_verified INTEGER/);assert.match(schema,/verified_type TEXT/);assert.match(schema,/verified_note TEXT/);
  assert.match(schema,/CREATE INDEX IF NOT EXISTS idx_contributions_review/);
});