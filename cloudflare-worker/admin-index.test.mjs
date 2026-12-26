import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

const SESSION_SECRET = "unit-test-session-secret-with-at-least-32-bytes";
const encoder = new TextEncoder();

class MemoryKV {
  constructor(seed = {}, failList = false, pageSize = 1000) {
    this.values = new Map(Object.entries(seed).map(([key, value]) => [key, typeof value === "string" ? value : JSON.stringify(value)]));
    this.failList = failList;
    this.pageSize = pageSize;
    this.listCalls = 0;
  }
  async get(key, type) {
    if (this.failIndexRead && key === "admins:index") throw new Error("KV index read unavailable");
    const value = this.values.get(key);
    if (value === undefined) return null;
    return type === "json" ? JSON.parse(value) : value;
  }
  async put(key, value) {
    if (this.failIndexWrite && key === "admins:index") throw new Error("KV index write unavailable");
    this.values.set(key, String(value));
  }
  async delete(key) {
    this.values.delete(key);
  }
  async list({ prefix = "", limit = 1000, cursor } = {}) {
    this.listCalls += 1;
    if (this.failList) throw new Error("KV list quota unavailable");
    const all = [...this.values.keys()].filter(key => key.startsWith(prefix)).sort();
    const offset = Number(cursor || 0);
    const page = all.slice(offset, offset + Math.min(limit, this.pageSize));
    const nextOffset = offset + page.length;
    return {
      keys: page.map(name => ({ name })),
      list_complete: nextOffset >= all.length,
      ...(nextOffset < all.length ? { cursor: String(nextOffset) } : {})
    };
  }
}

class MemoryD1 {
  constructor(){this.reports=new Map()}
  prepare(sql){
   const db=this;
   const rows=()=>[...db.reports.values()].filter(row=>sql.includes("status='open'")?row.status==="open":true).sort((a,b)=>b.created_at.localeCompare(a.created_at));
   const run=async params=>{
    if(sql.startsWith("INSERT INTO community_reports")){
     const [id,target_type,target_id,reason,created_at]=params;
     db.reports.set(id,{id,target_type,target_id,reason,created_at,status:"open",reviewed_at:null,reviewed_by:null});
     return {meta:{changes:1}};
    }
    if(sql.startsWith("UPDATE community_reports SET status='reviewed'")){
     const [reviewed_at,reviewed_by,id]=params,row=db.reports.get(id);
     if(row)Object.assign(row,{status:"reviewed",reviewed_at,reviewed_by});
     return {meta:{changes:row?1:0}};
    }
    if(sql.startsWith("UPDATE community_reports SET status='dismissed'")){
     const [reviewed_at,reviewed_by,id]=params,row=db.reports.get(id);
     if(row)Object.assign(row,{status:"dismissed",reviewed_at,reviewed_by});
     return {meta:{changes:row?1:0}};
    }
    if(sql.startsWith("DELETE FROM community_reports")){
     return {meta:{changes:db.reports.delete(params[0])?1:0}};
    }
    return {meta:{changes:0}};
   };
   return {
    async all(){return {results:rows()}},
    async run(){return run([])},
    bind(...params){return {all:async()=>({results:rows()}),run:async()=>run(params)}}
   };
  }
}
class QuickMediaD1 {
  constructor(){this.rows=new Map();this.tombstones=new Map()}
  prepare(sql){
   const db=this;
   const all=async values=>{
    if(sql.includes("visitor_media_tombstones"))return {results:[...db.tombstones.values()]};
    if(values?.length&&sql.includes("FROM visitor_media_submissions WHERE id=? LIMIT 1")){
     const row=db.rows.get(values[0]);return {results:row?[row]:[]};
    }
    const rows=[...db.rows.values()];
    if(sql.includes("status='pending'"))return {results:rows.filter(row=>row.status==="pending")};
    if(sql.includes("status='approved'"))return {results:rows.filter(row=>row.status==="approved")};
    return {results:rows};
   };
   const first=async values=>{
    if(sql==="SELECT 1 AS ok")return {ok:1};
    if(sql.includes("visitor_media_tombstones"))return db.tombstones.get(values?.[0])||null;
    if(sql.includes("FROM visitor_media_submissions"))return db.rows.get(values?.[0])||null;
    return null;
   };
   return {
    all:()=>all([]),
    first:()=>first([]),
    bind(...values){
     return {
      async run(){
       if(sql.startsWith("INSERT INTO visitor_media_submissions")){
        const [id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at,reviewed_at,reviewed_by]=values;
        db.rows.set(id,{id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at,reviewed_at,reviewed_by});
        return {meta:{changes:1}};
       }
       if(sql.startsWith("INSERT INTO visitor_media_tombstones")){
        const [gallery_item_id,media_id,media_url,deleted_at,deleted_by,metadata_json]=values;
        db.tombstones.set(media_id,{gallery_item_id,media_id,media_url,deleted_at,deleted_by,metadata_json});
        return {meta:{changes:1}};
       }
       if(sql.startsWith("UPDATE visitor_media_submissions SET status=?")){
        const [status,reviewed_at,reviewed_by,id]=values,previous=db.rows.get(id);
        if(previous)db.rows.set(id,{...previous,status,reviewed_at,reviewed_by});
        return {meta:{changes:previous?1:0}};
       }
       if(sql.startsWith("UPDATE visitor_media_submissions SET status=")){
        const approved=sql.includes("SET status='approved'"),rejected=sql.includes("SET status='rejected'"),status=approved?"approved":rejected?"rejected":(sql.match(/SET status='([^']+)'/)||[])[1]||"pending";
        const previous=db.rows.get(values[values.length-1]);
        if(previous){
         if(sql.includes("storage_path=?")){
          const [storage_path,reviewed_at,reviewed_by,metadata_json]=values;
          db.rows.set(previous.id,{...previous,status,storage_path,reviewed_at:reviewed_at||null,reviewed_by:reviewed_by||null,metadata_json});
         }else{
          const [reviewed_at,reviewed_by,metadata_json]=values;
          db.rows.set(previous.id,{...previous,status,reviewed_at,reviewed_by,metadata_json});
         }
        }
        return {meta:{changes:previous?1:0}};
       }
       if(sql.startsWith("DELETE FROM visitor_media_submissions"))return {meta:{changes:db.rows.delete(values[0])?1:0}};
       return {meta:{changes:0}};
      },
      all:()=>all(values),
      first:()=>first(values)
     };
    }
   };
  }
}
class MemoryR2 {
  constructor(){this.objects=new Map()}
  async put(key,value,options={}){
    const bytes=new Uint8Array(await new Response(value).arrayBuffer());
    this.objects.set(key,{bytes,httpMetadata:options.httpMetadata||{},customMetadata:options.customMetadata||{}});
  }
  async head(key){
    const item=this.objects.get(key);if(!item)return null;
    return {size:item.bytes.byteLength,httpMetadata:item.httpMetadata,customMetadata:item.customMetadata,writeHttpMetadata(headers){Object.assign(headers,item.httpMetadata)}};
  }
  async get(key,options){
    const item=this.objects.get(key);if(!item)return null;
    let bytes=item.bytes;
    if(options?.range){const offset=Number(options.range.offset)||0,length=Number(options.range.length)||0;bytes=bytes.slice(offset,offset+length)}
    return {body:new Response(bytes).body,httpMetadata:item.httpMetadata,customMetadata:item.customMetadata,writeHttpMetadata(headers){Object.assign(headers,item.httpMetadata)}};
  }
  async delete(key){this.objects.delete(key)}
}
function makeEnv(kv, extra = {}) {
  return {
    ADMINS: kv,
    GITHUB_TOKEN: "test-github-token",
    SESSION_SECRET,
    BOOTSTRAP_KEY: "temporary-bootstrap-secret",
    ...extra
  };
}

function makeRequest(path, method = "GET", body, token) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  return new Request("https://worker.test" + path, {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
}

async function makeToken(username, role, sessionVersion) {
  const payload = {
    sub: username,
    role,
    ver: sessionVersion,
    exp: Date.now() + 60 * 60 * 1000
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return body + "." + Buffer.from(signature).toString("base64url");
}

async function makeBuyerAccountToken(env, role = "buyer") {
  const userId = crypto.randomUUID();
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const tokenPayload = { typ:"hubaish-account", sub:userId, role, sid:sessionId, exp:Date.now() + 60 * 60 * 1000 };
  const body = Buffer.from(JSON.stringify(tokenPayload)).toString("base64url");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(SESSION_SECRET),
    { name:"HMAC", hash:"SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  const token = body + "." + Buffer.from(signature).toString("base64url");
  const tokenHash = Buffer.from(await crypto.subtle.digest("SHA-256", encoder.encode(token))).toString("base64url");
  await env.ADMINS.put("identity:session:v1:" + sessionId, JSON.stringify({
    userId, role, tokenHash, expiresAt, revokedAt:null
  }));
  const user = {
    id:userId, email:"market-buyer@example.test", display_name:"Market Buyer",
    role, email_verified:1, status:"active", created_at:new Date().toISOString()
  };
  const dailyCounts = new Map();
  env.IDENTITY_DB = {
    prepare(sql) {
      return {
        bind(...params) {
          return {
            async first() {
              if (sql.includes("FROM account_sessions s JOIN account_users")) {
                return { id:sessionId, user_id:userId, token_hash:tokenHash, expires_at:expiresAt, revoked_at:null, ...user };
              }
              return null;
            },
            async all() {
              if (sql.includes("SELECT hit_count FROM submission_limits")) {
                return { results:[{ hit_count:dailyCounts.get(params[0])||0 }] };
              }
              return { results:[] };
            },
            async run() {
              if (sql.includes("INSERT INTO submission_limits")) dailyCounts.set(params[0],(dailyCounts.get(params[0])||0)+1);
              return { meta:{ changes:1 } };
            }
          };
        }
      };
    }
  };
  return token;
}

function rootUser() {
  return {
    username: "root",
    displayName: "Root",
    role: "super_admin",
    disabled: false,
    sessionVersion: "root-v1",
    createdAt: "2026-11-29T00:00:00.000Z"
  };
}

test("setup status migrates existing user keys once, then reads only admins:index", async () => {
  const kv = new MemoryKV({ "user:root": rootUser() });
  const env = makeEnv(kv);

  const first = await worker.fetch(makeRequest("/setup/status"), env);
  const firstBody = await first.json();

  assert.equal(first.status, 200);
  assert.equal(firstBody.setupRequired, false);
  assert.equal(firstBody.adminIndexReady, true);
  assert.equal(kv.listCalls, 1);
  assert.deepEqual((await kv.get("admins:index", "json")).usernames, ["root"]);

  const second = await worker.fetch(makeRequest("/setup/status"), env);
  const secondBody = await second.json();

  assert.equal(second.status, 200);
  assert.equal(secondBody.setupRequired, false);
  assert.equal(secondBody.adminIndexReady, true);
  assert.equal(kv.listCalls, 1);
});

test("bounded migration follows KV cursors and indexes every existing administrator", async () => {
  const seed = Object.fromEntries(Array.from({ length: 1005 }, (_, index) => {
    const username = "admin" + String(index).padStart(4, "0");
    return ["user:" + username, { ...rootUser(), username, role: index === 0 ? "super_admin" : "editor" }];
  }));
  const kv = new MemoryKV(seed, false, 250);
  const env = makeEnv(kv);

  const response = await worker.fetch(makeRequest("/setup/status"), env);
  const body = await response.json();
  const index = await kv.get("admins:index", "json");

  assert.equal(response.status, 200);
  assert.equal(body.setupRequired, false);
  assert.equal(body.adminIndexReady, true);
  assert.equal(index.usernames.length, 1005);
  assert.equal(index.usernames[0], "admin0000");
  assert.equal(kv.listCalls, 5);
});

test("legacy admin keys can be resolved through a configured username", async () => {
  const legacy = { ...rootUser(), username: "legacyowner" };
  const kv = new MemoryKV({ "admin:legacyowner": legacy });
  const env = makeEnv(kv, { SUPER_ADMIN_USERNAME: "legacyowner" });

  const response = await worker.fetch(makeRequest("/setup/status"), env);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.setupRequired, false);
  assert.equal(body.adminIndexReady, true);
  assert.deepEqual((await kv.get("admins:index", "json")).usernames, ["legacyowner"]);
  assert.equal(kv.listCalls, 1);
});

test("failed KV list falls back safely and never reopens first-admin setup", async () => {
  const kv = new MemoryKV({ "user:owner": { ...rootUser(), username: "owner" } }, true);
  const env = makeEnv(kv, { ADMIN_USERNAME: "owner" });

  const status = await worker.fetch(makeRequest("/setup/status"), env);
  const statusBody = await status.json();

  assert.equal(status.status, 200);
  assert.equal(statusBody.setupRequired, false);
  assert.equal(statusBody.adminIndexReady, false);
  assert.equal(statusBody.kvListOk, false);
  assert.equal(statusBody.adminIndexIssue, "KV_LIST_FAILED");
  assert.deepEqual((await kv.get("admins:index", "json")).usernames, ["owner"]);
  assert.equal((await kv.get("admins:index:state", "json")).kvListOk, false);

  const retry = await worker.fetch(makeRequest("/setup/status"), env);
  assert.equal(retry.status, 200);
  assert.equal(kv.listCalls, 1);

  const adminToken = await makeToken("owner", "super_admin", "root-v1");
  const accountList = await worker.fetch(makeRequest("/admin/users", "GET", undefined, adminToken), env);
  const accountListBody = await accountList.json();
  assert.equal(accountList.status, 200);
  assert.equal(accountListBody.adminIndexReady, false);
  assert.equal(accountListBody.listingDegraded, true);
  assert.deepEqual(accountListBody.users.map(user => user.username), ["owner"]);

  const setup = await worker.fetch(makeRequest("/setup", "POST", {
    bootstrapKey: "temporary-bootstrap-secret",
    username: "intruder",
    password: "a-secure-password-123"
  }), env);
  assert.equal(setup.status, 409);
  assert.equal(await kv.get("user:intruder"), null);
});

test("invalid administrator record blocks completion and reports only a safe issue code", async () => {
  const invalid = { ...rootUser(), username: "not-root", role: "viewer" };
  const kv = new MemoryKV({ "user:root": invalid });
  const env = makeEnv(kv);

  const response = await worker.fetch(makeRequest("/setup/status"), env);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.setupRequired, false);
  assert.equal(body.adminIndexReady, false);
  assert.equal(body.adminIndexIssue, "ADMIN_RECORD_INVALID");
  assert.deepEqual((await kv.get("admins:index", "json")).usernames, []);
  assert.equal(kv.listCalls, 1);
});

test("unknown administrator state degrades to setupRequired false instead of HTTP 503", async () => {
  const kv = new MemoryKV({}, true);
  const env = makeEnv(kv);

  const response = await worker.fetch(makeRequest("/setup/status"), env);
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.setupRequired, false);
  assert.equal(body.adminIndexReady, false);
  assert.deepEqual((await kv.get("admins:index", "json")).usernames, []);
  assert.equal((await kv.get("admins:index", "json")).complete, false);
  assert.equal(kv.listCalls, 1);

  const setup = await worker.fetch(makeRequest("/setup", "POST", {
    bootstrapKey: "temporary-bootstrap-secret",
    username: "intruder",
    password: "a-secure-password-123"
  }), env);
  assert.equal(setup.status, 409);
  assert.equal(await kv.get("user:intruder"), null);
});

test("admin create, edit, disable, password reset and delete keep the index synchronized", async () => {
  const kv = new MemoryKV({ "user:root": rootUser() });
  const env = makeEnv(kv);
  const token = await makeToken("root", "super_admin", "root-v1");

  const initial = await worker.fetch(makeRequest("/admin/users", "GET", undefined, token), env);
  const initialBody = await initial.json();
  assert.equal(initial.status, 200);
  assert.equal(initialBody.adminIndexReady, true);
  assert.deepEqual(initialBody.users.map(user => user.username), ["root"]);
  assert.equal(kv.listCalls, 1);

  const created = await worker.fetch(makeRequest("/admin/users", "POST", {
    username: "editor1",
    displayName: "Editor One",
    role: "editor",
    password: "a-secure-password-123"
  }, token), env);
  assert.equal(created.status, 201);
  assert.deepEqual((await kv.get("admins:index", "json")).usernames, ["editor1", "root"]);

  const edited = await worker.fetch(makeRequest("/admin/users", "PUT", {
    username: "editor1",
    displayName: "Editor Updated",
    role: "editor"
  }, token), env);
  assert.equal(edited.status, 200);
  assert.deepEqual((await kv.get("admins:index", "json")).usernames, ["editor1", "root"]);

  const disabled = await worker.fetch(makeRequest("/admin/users", "PATCH", {
    username: "editor1",
    disabled: true
  }, token), env);
  assert.equal(disabled.status, 200);
  assert.deepEqual((await kv.get("admins:index", "json")).usernames, ["editor1", "root"]);

  const reset = await worker.fetch(makeRequest("/admin/users/password", "POST", {
    username: "editor1",
    password: "another-secure-password-456"
  }, token), env);
  assert.equal(reset.status, 200);
  assert.deepEqual((await kv.get("admins:index", "json")).usernames, ["editor1", "root"]);

  const deleted = await worker.fetch(makeRequest("/admin/users", "DELETE", {
    username: "editor1"
  }, token), env);
  assert.equal(deleted.status, 200);
  assert.deepEqual((await kv.get("admins:index", "json")).usernames, ["root"]);

  const final = await worker.fetch(makeRequest("/admin/users", "GET", undefined, token), env);
  const finalBody = await final.json();
  assert.deepEqual(finalBody.users.map(user => user.username), ["root"]);
  assert.equal(finalBody.adminIndexReady, true);
  assert.equal(kv.listCalls, 1);
});

test("health exposes safe index and list diagnostics without performing a KV list", async () => {
  const kv = new MemoryKV({
    "admins:index": { schemaVersion: 1, complete: false, usernames: ["root"] },
    "admins:index:state": { schemaVersion: 1, kvListOk: false, kvListCheckedAt: "2026-11-29T00:00:00.000Z", migrationIssue: "KV_LIST_FAILED" }
  });
  const env = makeEnv(kv,{
    DB:{prepare(sql){return {first:async()=>sql==="SELECT 1 AS ok"?{ok:1}:null}}},
    MEDIA_BUCKET:{list:async()=>({objects:[]})}
  });
  const originalFetch = globalThis.fetch;
  const liveContent = {
    schemaVersion: 1,
    landmarks: [],
    historyEvents: [],
    subDistrictUpdates: [],
    subDistricts: [],
    historicalFigures: [],
    communityLinks: []
  };
  globalThis.fetch = async () => new Response(JSON.stringify({
    sha: "test-sha",
    content: Buffer.from(JSON.stringify(liveContent)).toString("base64")
  }), { status: 200, headers: { "Content-Type": "application/json" } });

  try {
    const response = await worker.fetch(makeRequest("/health"), env);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.status, "degraded");
    assert.equal(body.kvGetOk, true);
    assert.equal(body.kvIndexReadOk, true);
    assert.equal(body.adminIndexStateReadOk, true);
    assert.equal(body.kvListOk, null);
    assert.equal(body.kvListStale, true);
    assert.equal(body.adminIndexReady, false);
    assert.equal(body.adminIndexIssue, "KV_LIST_FAILED");
    assert.equal(JSON.stringify(body).includes("root"), false);
    assert.equal(kv.listCalls, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("health distinguishes a missing admin index without attempting KV.list", async () => {
  const kv = new MemoryKV();
  const env = makeEnv(kv,{
    DB:{prepare(sql){return {first:async()=>sql==="SELECT 1 AS ok"?{ok:1}:null}}},
    MEDIA_BUCKET:{list:async()=>({objects:[]})}
  });
  const originalFetch = globalThis.fetch;
  const liveContent = {
    schemaVersion: 1,
    landmarks: [],
    historyEvents: [],
    subDistrictUpdates: [],
    subDistricts: [],
    historicalFigures: [],
    communityLinks: []
  };
  globalThis.fetch = async () => new Response(JSON.stringify({
    sha: "test-sha",
    content: Buffer.from(JSON.stringify(liveContent)).toString("base64")
  }), { status: 200, headers: { "Content-Type": "application/json" } });

  try {
    const response = await worker.fetch(makeRequest("/health"), env);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.ok, true);
    assert.equal(body.status, "degraded");
    assert.equal(body.kvGetOk, true);
    assert.equal(body.kvIndexReadOk, true);
    assert.equal(body.adminIndexStateReadOk, true);
    assert.equal(body.kvListOk, null);
    assert.equal(body.adminIndexReady, false);
    assert.equal(body.adminIndexIssue, "ADMIN_INDEX_MISSING");
    assert.equal(kv.listCalls, 0);
    assert.equal(JSON.stringify(body).includes("owner"), false);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("failed admins:index write is not misreported as a KV.list failure", async () => {
  const kv = new MemoryKV({ "user:owner": { ...rootUser(), username: "owner" } });
  kv.failIndexWrite = true;
  const env = makeEnv(kv, { ADMIN_USERNAME: "owner" });

  const status = await worker.fetch(makeRequest("/setup/status"), env);
  const statusBody = await status.json();
  assert.equal(status.status, 200);
  assert.equal(statusBody.setupRequired, false);
  assert.equal(statusBody.adminIndexReady, false);
  assert.equal(statusBody.kvListOk, true);
  assert.equal(statusBody.adminIndexIssue, "ADMIN_INDEX_WRITE_FAILED");
  assert.equal(kv.listCalls, 1);
  assert.equal(JSON.stringify(statusBody).includes("owner"), false);

  const state = await kv.get("admins:index:state", "json");
  assert.equal(state.kvListOk, true);
  assert.equal(state.migrationIssue, "ADMIN_INDEX_WRITE_FAILED");

  const setup = await worker.fetch(makeRequest("/setup", "POST", {
    bootstrapKey: "temporary-bootstrap-secret",
    username: "intruder",
    password: "a-secure-password-123"
  }), env);
  assert.equal(setup.status, 409);
  assert.equal(await kv.get("user:intruder"), null);
});

test("admin index read failure is distinct and keeps first-admin setup closed", async () => {
  const kv = new MemoryKV({ "user:owner": { ...rootUser(), username: "owner" } });
  kv.failIndexRead = true;
  const env = makeEnv(kv, { ADMIN_USERNAME: "owner" });

  const status = await worker.fetch(makeRequest("/setup/status"), env);
  const statusBody = await status.json();
  assert.equal(status.status, 200);
  assert.equal(statusBody.setupRequired, false);
  assert.equal(statusBody.adminIndexReady, false);
  assert.equal(statusBody.kvListOk, null);
  assert.equal(statusBody.adminIndexIssue, "ADMIN_INDEX_READ_FAILED");
  assert.equal(kv.listCalls, 0);
  assert.equal(JSON.stringify(statusBody).includes("owner"), false);

  const setup = await worker.fetch(makeRequest("/setup", "POST", {
    bootstrapKey: "temporary-bootstrap-secret",
    username: "intruder",
    password: "a-secure-password-123"
  }), env);
  assert.equal(setup.status, 409);
  assert.equal(await kv.get("user:intruder"), null);
});


test("submission review routes return clean HTTP 200 empty arrays when KV.list fails", async () => {
  const kv = new MemoryKV({ "user:root": rootUser() }, true);
  const env = makeEnv(kv);
  const token = await makeToken("root", "super_admin", "root-v1");

  for (const path of ["/review/community-submissions", "/review/photo-submissions"]) {
    const response = await worker.fetch(makeRequest(path, "GET", undefined, token), env);
    const body = await response.json();
    assert.equal(response.status, 200, path + " must not throw a Worker internal error");
    assert.deepEqual(body.submissions, []);
    assert.equal(body.listDegraded, true);
    assert.equal(body.error, undefined);
    assert.equal(JSON.stringify(body).includes("Worker internal error"), false);
  }
  const publicResponse = await worker.fetch(makeRequest("/public/community-submissions"), env);
  const publicBody = await publicResponse.json();
  assert.equal(publicResponse.status, 200);
  assert.deepEqual(publicBody.submissions, []);
  assert.equal(publicBody.listDegraded, true);
  assert.equal(kv.listCalls, 3);
});

test("submission index tracks community submit, approval, publication and rejection", async () => {
  const kv = new MemoryKV({ "user:root": rootUser() });
  const env = makeEnv(kv);
  const token = await makeToken("root", "super_admin", "root-v1");
  const submit = async title => worker.fetch(makeRequest("/public/community-submissions", "POST", {
    type: "author",
    name: "QA",
    title,
    body: "Synthetic test request only.",
    source: "QA",
    publishConsent: true
  }), env);

  const firstResponse = await submit("Approval test");
  const first = await firstResponse.json();
  assert.equal(firstResponse.status, 201);
  assert.equal(first.message,"تم إرسال طرحك للمراجعة");
  assert.equal(first.description,"وصل اقتراحك بنجاح. سيُراجع قبل إضافته إلى محتوى الدليل.");
  assert.equal(first.message_en,"Your submission was sent for review");
  assert.match(first.description_en,/reviewed before it is added to the guide/);
  let index = await kv.get("submissions:index", "json");
  assert.equal(index.complete, true);
  assert.ok(index.ids.includes(first.id));

  let reviewResponse = await worker.fetch(makeRequest("/review/community-submissions", "GET", undefined, token), env);
  let review = await reviewResponse.json();
  assert.equal(reviewResponse.status, 200);
  assert.equal(review.listDegraded, false);
  assert.ok(review.submissions.some(item => item.id === first.id));

  const originalFetch = globalThis.fetch;
  let liveContent = {
    schemaVersion: 1,
    updatedAt: "2026-11-29T00:00:00.000Z",
    landmarks: [],
    historyEvents: [],
    subDistrictUpdates: [],
    subDistricts: [],
    historicalFigures: [],
    communityLinks: []
  };
  globalThis.fetch = async (url, options = {}) => {
    if (options.method === "PUT") {
      const payload = JSON.parse(options.body);
      liveContent = JSON.parse(Buffer.from(payload.content, "base64").toString("utf8"));
      return new Response(JSON.stringify({ commit: { sha: "synthetic-commit" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    return new Response(JSON.stringify({
      sha: "synthetic-sha",
      content: Buffer.from(JSON.stringify(liveContent)).toString("base64")
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  let approveResponse;
  try {
    approveResponse = await worker.fetch(makeRequest("/review/community-submissions", "PATCH", {
      id: first.id,
      action: "approve"
    }, token), env);
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(approveResponse.status, 200);
  index = await kv.get("submissions:index", "json");
  assert.ok(index.ids.includes(first.id));
  reviewResponse = await worker.fetch(makeRequest("/review/community-submissions", "GET", undefined, token), env);
  review = await reviewResponse.json();
  assert.equal(review.submissions.some(item => item.id === first.id), false);

  const publicResponse = await worker.fetch(makeRequest("/public/community-submissions"), env);
  const published = await publicResponse.json();
  assert.equal(publicResponse.status, 200);
  assert.equal(published.listDegraded, false);
  assert.ok(published.submissions.some(item => item.id === first.id));

  const secondResponse = await submit("Rejection test");
  const second = await secondResponse.json();
  assert.equal(secondResponse.status, 201);
  const rejectResponse = await worker.fetch(makeRequest("/review/community-submissions", "PATCH", {
    id: second.id,
    action: "reject"
  }, token), env);
  assert.equal(rejectResponse.status, 200);
  index = await kv.get("submissions:index", "json");
  assert.equal(index.ids.includes(second.id), false);
});

test("visitor photos and uploaded or direct-link videos use R2 and D1 moderation", async () => {
  const kv = new MemoryKV({ "user:root": rootUser() });
  const db=new QuickMediaD1(),bucket=new MemoryR2();
  const env = makeEnv(kv,{DB:db,MEDIA_BUCKET:bucket});
  const token = await makeToken("root", "super_admin", "root-v1");
  const createVisitorMedia = (mediaType, title, attachment, videoUrl = "") => worker.fetch(
    makeRequest("/public/photo-submissions", "POST", {
      mediaType,
      name: "QA " + mediaType,
      photographer: "QA " + mediaType,
      title,
      landmarkName: "مسجد الاختبار",
      location: "ربع ظلمة",
      body: "Synthetic " + mediaType + " for moderation test.",
      source: mediaType === "photo" ? "QA permission" : "QA video source",
      license: "CC BY 4.0",
      ...(attachment ? { attachment } : {}),
      ...(videoUrl ? { videoUrl } : {}),
      publishConsent: true
    }),
    env
  );
  const photoResponse = await createVisitorMedia("photo", "Synthetic visitor photo", {
    name: "qa.webp",
    mimeType: "image/webp",
    dataUrl: "data:image/webp;base64,UklGRg=="
  });
  const photo = await photoResponse.json();
  assert.equal(photoResponse.status, 201);
  assert.equal(photo.mediaType, "photo");

  const inlineVideoResponse = await createVisitorMedia("video", "Inline video must not persist", {
    name: "qa.mp4",
    mimeType: "video/mp4",
    dataUrl: "data:video/mp4;base64,AAAA"
  });
  const inlineVideo = await inlineVideoResponse.json();
  assert.equal(inlineVideoResponse.status, 201);
  assert.equal(inlineVideo.storage,"r2");
  assert.equal(db.rows.get(inlineVideo.id).storage_provider,"r2");
  assert.ok(bucket.objects.has(db.rows.get(inlineVideo.id).storage_path));

  const videoUrl = "https://cdn.example.com/qa.mp4";
  const videoResponse = await createVisitorMedia("video", "Synthetic visitor video", null, videoUrl);
  const video = await videoResponse.json();
  assert.equal(videoResponse.status, 201);
  assert.equal(video.mediaType, "video");
  assert.equal(video.storage, "link");

  assert.equal(await kv.get("photo-submission:"+photo.id,"json"),null);
  assert.equal(await kv.get("photo-submission:"+inlineVideo.id,"json"),null);
  assert.equal(await kv.get("photo-submission:"+video.id,"json"),null);
  assert.equal(db.rows.get(photo.id).storage_provider,"r2");
  assert.equal(db.rows.get(inlineVideo.id).storage_provider,"r2");
  assert.equal(db.rows.get(video.id).storage_provider,"link");

  const reviewResponse = await worker.fetch(makeRequest("/review/photo-submissions", "GET", undefined, token), env);
  const review = await reviewResponse.json();
  assert.equal(reviewResponse.status, 200);
  assert.equal(review.listDegraded, false);
  assert.equal(review.submissions.length, 3);
  assert.ok(review.submissions.some(item => item.mediaType === "photo" && item.id === photo.id && item.license === "CC BY 4.0"));
  assert.ok(review.submissions.some(item => item.mediaType === "video" && item.id === inlineVideo.id && item.attachment?.mimeType === "video/mp4"));
  assert.ok(review.submissions.some(item => item.mediaType === "video" && item.id === video.id && item.license === "CC BY 4.0" && item.previewUrl === videoUrl && !item.attachment));

  const pendingPublic = await worker.fetch(new Request(
    "https://worker.test/public/photo-submissions/media?id=" + encodeURIComponent(video.id),
    { headers: { Range: "bytes=0-1" } }
  ), env);
  assert.equal(pendingPublic.status, 404);
  const pendingPreview = await worker.fetch(new Request(
    "https://worker.test/review/photo-submissions/media?id=" + encodeURIComponent(video.id),
    { headers: { Authorization: "Bearer " + token, Range: "bytes=0-1" } }
  ), env);
  assert.equal(pendingPreview.status, 404);
  assert.ok(review.submissions.some(item => item.id === video.id && item.previewUrl === videoUrl && !item.attachment));

  const originalFetch = globalThis.fetch;
  let liveContent = {
    schemaVersion: 1,
    updatedAt: "2026-11-29T00:00:00.000Z",
    landmarks: [],
    historyEvents: [],
    subDistrictUpdates: [],
    subDistricts: [],
    historicalFigures: [],
    communityLinks: []
  };
  globalThis.fetch = async (url, options = {}) => {
    if (options.method === "PUT") {
      const payload = JSON.parse(options.body);
      liveContent = JSON.parse(Buffer.from(payload.content, "base64").toString("utf8"));
      return new Response(JSON.stringify({ commit: { sha: "synthetic-media-commit" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    return new Response(JSON.stringify({
      sha: "synthetic-media-sha",
      content: Buffer.from(JSON.stringify(liveContent)).toString("base64")
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const pendingFeed = await worker.fetch(makeRequest("/api/updates"), env);
    assert.deepEqual((await pendingFeed.json()).items, [], "pending visitor media must not generate public notifications");
    for (const item of [photo, inlineVideo, video]) {
      const response = await worker.fetch(makeRequest("/review/photo-submissions", "PATCH", {
        id: item.id,
        action: "approve"
      }, token), env);
      assert.equal(response.status, 200);
    }
  } finally {
    globalThis.fetch = originalFetch;
  }
  const photoRow = liveContent.landmarks.find(item => item.id.includes(photo.id.replace(/-/g, "").slice(0, 18)));
  const videoRow = liveContent.landmarks.find(item => item.id.includes(video.id.replace(/-/g, "").slice(0, 18)));
  assert.equal(photoRow?.media_type, "image");
  assert.equal(photoRow?.gallery_only, true);
  assert.equal(photoRow?.category, "gallery_media");
  assert.ok(photoRow?.image_url?.startsWith("https://worker.test/"));
  assert.equal(photoRow?.image_photographer, "QA photo");
  assert.equal(photoRow?.image_license, "CC BY 4.0");
  assert.equal(videoRow?.media_type, "video");
  assert.equal(videoRow?.gallery_only, true);
  assert.equal(videoRow?.category, "gallery_media");
  assert.equal(videoRow?.video_url, videoUrl);
  assert.equal(videoRow?.image_photographer, "QA video");
  assert.equal(videoRow?.image_credit, "Video: QA video");
  assert.equal(videoRow?.image_license, "CC BY 4.0");
  const approvedFeedResponse = await worker.fetch(makeRequest("/api/updates"), env);
  const approvedFeed = await approvedFeedResponse.json();
  assert.equal(approvedFeedResponse.status, 200);
  assert.equal(approvedFeed.items.length, 3);
  assert.deepEqual(approvedFeed.items.map(item => item.kind).sort(), ["photo", "video", "video"]);
  assert.ok(approvedFeed.items.every(item => item.targetKind === "gallery" && item.targetId.startsWith("visitor-")));

  const mediaResponse = await worker.fetch(new Request(
    "https://worker.test/public/photo-submissions/media?id=" + encodeURIComponent(video.id),
    { headers: { Range: "bytes=0-1" } }
  ), env);
  assert.equal(mediaResponse.status, 404, "direct-link videos must not be proxied as uploaded private files");

  assert.equal(db.rows.get(photo.id).status,"approved");
  assert.equal(db.rows.get(inlineVideo.id).status,"approved");
  assert.equal(db.rows.get(video.id).status,"approved");

  const rejectedResponse = await createVisitorMedia("video", "Synthetic rejected video", null, "https://example.com/rejected.mp4");
  const rejected = await rejectedResponse.json();
  assert.equal(rejectedResponse.status, 201);
  const rejectVideo = await worker.fetch(makeRequest("/review/photo-submissions", "DELETE", {
    id: rejected.id
  }, token), env);
  assert.equal(rejectVideo.status, 200);
  const afterReject = await kv.get("visitor_photos:index", "json");
  assert.equal(afterReject.ids.includes(rejected.id), false);
});



test("20 MiB R2 visitor video stays pending, streams by byte range, then publishes with photographer credit", async () => {
  const kv = new MemoryKV({ "user:root": rootUser() });
  const bucket = new MemoryR2();
  const rows = new Map();
  const db = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            async run() {
              if(sql.startsWith("INSERT INTO visitor_media_submissions")) {
                const [id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at]=values;
                rows.set(id,{id,media_type,status,storage_provider,storage_file_id,storage_path,mime_type,byte_size,metadata_json,submitted_at});
              } else if(sql.startsWith("UPDATE visitor_media_submissions")) {
                const previous=rows.get(values[values.length-1]);
                if(previous){
                  if(sql.includes("storage_path=?")){
                    const [storage_path,reviewed_at,reviewed_by,metadata_json]=values;
                    rows.set(previous.id,{...previous,status:"approved",storage_path,reviewed_at,reviewed_by,metadata_json});
                  }else{
                    const [reviewed_at,reviewed_by,metadata_json]=values;
                    rows.set(previous.id,{...previous,status:"approved",reviewed_at,reviewed_by,metadata_json});
                  }
                }
              } else if(sql.startsWith("DELETE FROM visitor_media_submissions")) {
                rows.delete(values[0]);
              }
              return {meta:{changes:1}};
            },
            async all() {
              if(sql.includes("FROM visitor_media_submissions WHERE id=? LIMIT 1")) {
                const row=rows.get(values[0]);
                return {results:row?[row]:[]};
              }
              if(sql.includes("visitor_media_tombstones"))return {results:[]};
              return {results:[]};
            },
            async first() {
              if(sql==="SELECT 1 AS ok")return {ok:1};
              if(sql.includes("visitor_media_tombstones"))return null;
              if(sql.includes("FROM visitor_media_submissions"))return rows.get(values[0])||null;
              return null;
            }
          };
        }
      };
    }
  };
  const env = makeEnv(kv,{MEDIA_BUCKET:bucket,DB:db});
  const token = await makeToken("root","super_admin","root-v1");
  const form = new FormData();
  form.append("name","صالح بن أحمد");
  form.append("photographer","صالح بن أحمد الحبيشي");
  form.append("title","فيديو اختبار تراثي");
  form.append("landmarkName","مسجد الاختبار");
  form.append("location","عزلة بني شبيب - قرية المشنة");
  form.append("body","فيديو اصطناعي للاختبار المحلي فقط.");
  form.append("source","اختبار آلي محلي");
  form.append("license","CC BY 4.0");
  form.append("mediaType","video");
  form.append("publishConsent","true");
  form.append("website","");
  const videoBytes=new Uint8Array(20*1024*1024);videoBytes.set([0,1,2,3,4,5,6,7,8,9]);
  form.append("attachment",new Blob([videoBytes],{type:"video/mp4"}),"qa-video.mp4");
  const uploadRequest = new Request("https://worker.test/public/photo-submissions",{
    method:"POST",body:form,headers:{Accept:"application/json"}
  });
  const uploadResponse=await worker.fetch(uploadRequest,env);
  const uploaded=await uploadResponse.json();
  assert.equal(uploadResponse.status,201);
  assert.equal(uploaded.status,"pending");
  const pending=rows.get(uploaded.id);
  assert.ok(pending,"pending media metadata must be persisted in D1");
  assert.equal(pending.storage_provider,"r2");
  assert.equal(pending.byte_size,20*1024*1024);
  assert.equal(JSON.parse(pending.metadata_json).photographer,"صالح بن أحمد الحبيشي");
  assert.equal(bucket.objects.get(pending.storage_path).bytes.byteLength,20*1024*1024);
  assert.ok(bucket.objects.has(pending.storage_path));
  assert.equal(await kv.get("photo-submission:"+uploaded.id,"json"),null,"new media metadata must not be duplicated in KV");

  const oversizedForm=new FormData();
  oversizedForm.append("mediaType","video");
  oversizedForm.append("attachment",new Blob([new Uint8Array(20*1024*1024+1)],{type:"video/mp4"}),"over-limit.mp4");
  const oversizedResponse=await worker.fetch(new Request("https://worker.test/public/photo-submissions",{
    method:"POST",body:oversizedForm,headers:{Accept:"application/json"}
  }),env);
  assert.equal(oversizedResponse.status,413,"the Worker rejects files above 20 MiB before writing a record");
  const publicBefore=await worker.fetch(new Request("https://worker.test/public/photo-submissions/media?id="+uploaded.id),env);
  assert.equal(publicBefore.status,404);
  const reviewPreview=await worker.fetch(new Request("https://worker.test/review/photo-submissions/media?id="+uploaded.id,{
    headers:{Authorization:"Bearer "+token,Range:"bytes=2-5"}
  }),env);
  assert.equal(reviewPreview.status,206);
  assert.equal(reviewPreview.headers.get("content-range"),"bytes 2-5/20971520");
  assert.deepEqual([...new Uint8Array(await reviewPreview.arrayBuffer())],[2,3,4,5]);

  let liveContent={
    schemaVersion:1,updatedAt:"2026-12-15T00:00:00.000Z",
    landmarks:[],historyEvents:[],subDistrictUpdates:[],subDistricts:[],historicalFigures:[],communityLinks:[]
  };
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async(url,options={})=>{
    if(options.method==="PUT"){
      const payload=JSON.parse(options.body);
      liveContent=JSON.parse(Buffer.from(payload.content,"base64").toString("utf8"));
      return new Response(JSON.stringify({commit:{sha:"synthetic-r2-video-commit"}}),{status:200});
    }
    return new Response(JSON.stringify({sha:"synthetic-r2-video-sha",content:Buffer.from(JSON.stringify(liveContent)).toString("base64")}),{status:200});
  };
  let approved;
  try{
    approved=await worker.fetch(makeRequest("/review/photo-submissions","PATCH",{id:uploaded.id,action:"approve"},token),env);
  }finally{globalThis.fetch=originalFetch}
  assert.equal(approved.status,200);
  const galleryRow=liveContent.landmarks.find(item=>item.id.includes(uploaded.id.replace(/-/g,"").slice(0,18)));
  assert.equal(galleryRow.media_type,"video");
  assert.equal(galleryRow.image_photographer,"صالح بن أحمد الحبيشي");
  assert.equal(galleryRow.image_district_ar,"عزلة بني شبيب - قرية المشنة");

  const publicVideo=await worker.fetch(new Request("https://worker.test/public/photo-submissions/media?id="+uploaded.id,{
    headers:{Range:"bytes=7-9"}
  }),env);
  assert.equal(publicVideo.status,206);
  assert.equal(publicVideo.headers.get("content-type"),"video/mp4");
  assert.equal(publicVideo.headers.get("content-range"),"bytes 7-9/20971520");
  assert.deepEqual([...new Uint8Array(await publicVideo.arrayBuffer())],[7,8,9]);

  const rejected=await worker.fetch(makeRequest("/review/photo-submissions","DELETE",{id:uploaded.id},token),env);
  assert.equal(rejected.status,404,"approved media is no longer in the pending review queue");
});

test("moderator Quick Add publishes uploaded and direct MP4/WebM video media", async () => {
  const kv = new MemoryKV({ "user:root": rootUser() });
  const db = new QuickMediaD1(), bucket = new MemoryR2();
  const env = makeEnv(kv,{DB:db,MEDIA_BUCKET:bucket});
  const token = await makeToken("root", "super_admin", "root-v1");
  let liveContent = {
    schemaVersion: 1,
    updatedAt: "2026-11-29T00:00:00.000Z",
    landmarks: [],
    historyEvents: [],
    subDistrictUpdates: [],
    subDistricts: [{ id: "district-1", district_name_ar: "ربع ظلمة" }],
    historicalFigures: [],
    communityLinks: []
  };
  await kv.put("live-content:published", JSON.stringify(liveContent));
  const initialUpdates = await worker.fetch(makeRequest("/api/updates"), env);
  assert.equal(initialUpdates.status, 200);
  assert.deepEqual((await initialUpdates.json()).items, []);
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    if (options.method === "PUT") {
      const payload = JSON.parse(options.body);
      liveContent = JSON.parse(Buffer.from(payload.content, "base64").toString("utf8"));
      return new Response(JSON.stringify({ commit: { sha: "synthetic-quick-video-commit" } }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }
    return new Response(JSON.stringify({
      sha: "synthetic-quick-video-sha",
      content: Buffer.from(JSON.stringify(liveContent)).toString("base64")
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  try {
    const uploadedResponse = await worker.fetch(makeRequest("/admin/quick-add", "POST", {
      type: "video",
      title: "Synthetic moderator video upload",
      body: "Test upload only.",
      location: "ربع ظلمة",
      rightsConsent: true,
      videoAttachment: {
        name: "test.mp4",
        mimeType: "video/mp4",
        dataUrl: "data:video/mp4;base64,AAAA"
      }
    }, token), env);
    const uploaded = await uploadedResponse.json();
    assert.equal(uploadedResponse.status, 201);
    assert.equal(uploaded.type, "video");
    const uploadedRow = liveContent.landmarks.find(item => item.id === uploaded.id);
    assert.equal(uploadedRow.media_type, "video");
    assert.equal(uploadedRow.gallery_only, true);
    assert.equal(uploadedRow.category, "gallery_media");
    assert.equal(uploadedRow.video_mime_type, "video/mp4");
    assert.ok(uploadedRow.video_url.includes("/public/quick-add-video?id="));
    assert.equal(await kv.get("quick-video:" + uploaded.id, "json"),null,"quick video files must not be stored in KV");
    const videoRow=db.rows.get(uploaded.id);
    assert.equal(videoRow.status,"approved");
    assert.equal(videoRow.storage_provider,"r2");
    assert.equal(videoRow.storage_path,"visitor-media/"+uploaded.id.slice(6));
    assert.equal(bucket.objects.get(videoRow.storage_path).bytes.byteLength,3);
    const updateResponse = await worker.fetch(makeRequest("/api/updates"), env);
    const updateFeed = await updateResponse.json();
    assert.equal(updateResponse.status, 200);
    assert.equal(updateFeed.items.length, 1);
    assert.equal(updateFeed.items[0].kind, "video");
    assert.equal(updateFeed.items[0].label, "فيديو جديد");
    assert.equal(updateFeed.items[0].title, "Synthetic moderator video upload");
    assert.equal(updateFeed.items[0].targetId, uploaded.id);
    assert.equal(updateFeed.items[0].targetKind, "gallery");
    assert.equal(updateFeed.latestUpdateId, updateFeed.items[0].id);

    const uploadMedia = await worker.fetch(new Request(
      "https://worker.test/public/quick-add-video?id=" + encodeURIComponent(uploaded.id),
      { headers: { Range: "bytes=0-1" } }
    ), env);
    assert.equal(uploadMedia.status, 206);
    assert.equal(uploadMedia.headers.get("content-type"), "video/mp4");
    assert.equal((await uploadMedia.arrayBuffer()).byteLength, 2);

    const directResponse = await worker.fetch(makeRequest("/admin/quick-add", "POST", {
      type: "video",
      title: "Synthetic direct video link",
      body: "Direct video test only.",
      location: "ربع ظلمة",
      rightsConsent: true,
      videoUrl: "https://example.com/hubaish-direct.webm"
    }, token), env);
    const direct = await directResponse.json();
    assert.equal(directResponse.status, 201);
    const directRow = liveContent.landmarks.find(item => item.id === direct.id);
    assert.equal(directRow.media_type, "video");
    assert.equal(directRow.video_url, "https://example.com/hubaish-direct.webm");
    const directRowD1=db.rows.get(direct.id);
    assert.equal(directRowD1.status,"approved");
    assert.equal(directRowD1.storage_provider,"link");
    assert.equal(JSON.parse(directRowD1.metadata_json).mediaUrl,"https://example.com/hubaish-direct.webm");

    const photoResponse=await worker.fetch(makeRequest("/admin/quick-add","POST",{
      type:"photo",
      title:"Synthetic moderator photo upload",
      body:"Test upload only.",
      location:"ربع ظلمة",
      rightsConsent:true,
      source:"https://example.com/photo-source",
      photographer:"مصور الاختبار",
      license:"CC BY 4.0",
      category:"villages",
      attachment:{name:"test.webp",mimeType:"image/webp",dataUrl:"data:image/webp;base64,AAAA"}
    },token),env);
    const photo=await photoResponse.json();
    assert.equal(photoResponse.status,201,JSON.stringify(photo));
    assert.equal(photo.storage,"r2");
    const photoRow=db.rows.get(photo.id);
    assert.equal(photoRow.status,"approved");
    assert.equal(photoRow.storage_provider,"r2");
    assert.equal(photoRow.mime_type,"image/webp");
    assert.equal(bucket.objects.get(photoRow.storage_path).bytes.byteLength,3);
    assert.equal(await kv.get("quick-image:"+photo.id,"json"),null,"quick image bytes must not be stored in KV");
    const imageResponse=await worker.fetch(makeRequest("/public/quick-add-image?id="+photo.id),env);
    assert.equal(imageResponse.status,200);
    assert.equal(imageResponse.headers.get("content-type"),"image/webp");
    assert.equal((await imageResponse.arrayBuffer()).byteLength,3);
    const archiveResponse=await worker.fetch(makeRequest("/admin/quick-add","POST",{
      type:"archive",title:"Synthetic archive photo",name:"صاحب الوثيقة",ownerName:"صاحب الوثيقة",body:"Test archive",location:"ربع ظلمة",rightsConsent:true,
      attachment:{name:"archive.webp",mimeType:"image/webp",dataUrl:"data:image/webp;base64,AAAA"}
    },token),env);
    const archive=await archiveResponse.json();
    assert.equal(archiveResponse.status,201,JSON.stringify(archive));
    assert.equal(archive.storage,"r2");
    assert.equal(await kv.get("community-published:"+archive.id,"json").then(x=>x.attachment.dataUrl),undefined);
    const archiveRow=db.rows.get(archive.id);
    assert.equal(archiveRow.status,"approved");
    assert.equal(archiveRow.storage_provider,"r2");
    assert.equal(bucket.objects.get(archiveRow.storage_path).bytes.byteLength,3);
    const archivePreview=await worker.fetch(makeRequest("/public/community-submissions/attachment?id="+archive.id),env);
    assert.equal(archivePreview.status,200);
    assert.match(await archivePreview.text(),/<svg/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test("community archive attachments use private R2 and D1 through review, approval, public watermark and rejection",async()=>{
  const kv=new MemoryKV({"user:root":rootUser()}),db=new QuickMediaD1(),bucket=new MemoryR2();
  const env=makeEnv(kv,{DB:db,MEDIA_BUCKET:bucket});
  const token=await makeToken("root","super_admin","root-v1");
  const submit=async title=>worker.fetch(makeRequest("/public/community-submissions","POST",{
    type:"archive",name:"مساهم اختبار",ownerName:"صاحب الوثيقة",title,body:"وصف أرشيف تجريبي بموافقة نشر.",
    source:"",location:"ربع ظلمة",publishConsent:true,
    attachment:{name:"archive.webp",mimeType:"image/webp",dataUrl:"data:image/webp;base64,AAAA"}
  }),env);
  const firstResponse=await submit("أرشيف الاختبار الأول");
  const first=await firstResponse.json();
  assert.equal(firstResponse.status,201,JSON.stringify(first));
  assert.equal(first.storage,"r2");
  const pending=await kv.get("community-submission:"+first.id,"json");
  assert.equal(pending.attachment.storage,"r2");
  assert.equal("dataUrl" in pending.attachment,false);
  assert.equal(db.rows.get(first.id).status,"pending");
  assert.equal(db.rows.get(first.id).storage_provider,"r2");
  assert.equal(bucket.objects.get(db.rows.get(first.id).storage_path).bytes.byteLength,3);
  const preview=await worker.fetch(makeRequest("/review/community-submissions/attachment?id="+first.id,"GET",undefined,token),env);
  assert.equal(preview.status,200);
  assert.equal(preview.headers.get("content-type"),"image/webp");
  assert.equal((await preview.arrayBuffer()).byteLength,3);
  const approve=await worker.fetch(makeRequest("/review/community-submissions","PATCH",{id:first.id,action:"approve"},token),env);
  assert.equal(approve.status,200);
  assert.equal(db.rows.get(first.id).status,"approved");
  const published=await kv.get("community-published:"+first.id,"json");
  assert.equal(published.attachment.storage,"r2");
  const publicAttachment=await worker.fetch(makeRequest("/public/community-submissions/attachment?id="+first.id),env);
  assert.equal(publicAttachment.status,200);
  assert.match(await publicAttachment.text(),/<svg/);
  const secondResponse=await submit("أرشيف الاختبار الثاني");
  const second=await secondResponse.json();
  assert.equal(secondResponse.status,201);
  const reject=await worker.fetch(makeRequest("/review/community-submissions","PATCH",{id:second.id,action:"reject"},token),env);
  assert.equal(reject.status,200);
  assert.equal(db.rows.get(second.id).status,"rejected");
  assert.equal(bucket.objects.has(db.rows.get(second.id).storage_path),false);
  assert.equal(await kv.get("community-submission:"+second.id,"json"),null);
});

test("service submissions stay private until super_admin approval and expose evidence only after approval", async () => {
  const kv = new MemoryKV({ "user:root": rootUser() });
  const env = makeEnv(kv);
  const token = await makeToken("root", "super_admin", "root-v1");
  const submitService = (overrides = {}) => worker.fetch(makeRequest("/public/community-submissions", "POST", {
    type: "service",
    name: "خدمة اختبار",
    title: "خدمة اختبار",
    body: "سجل اصطناعي لا يمثل خدمة حقيقية.",
    source: "اختبار آلي",
    location: "ربع ظلمة",
    serviceCategory: "health",
    evidenceTier: "dated_project",
    serviceUrl: "https://example.org/service",
    contact: "700000000",
    publicContact: false,
    publishConsent: true,
    ...overrides
  }), env);

  const invalidTier = await submitService({ evidenceTier: "invented_tier" });
  assert.equal(invalidTier.status, 400, "unrecognized evidence tiers must be rejected");
  const invalidCategory = await submitService({ serviceCategory: "invented_category" });
  assert.equal(invalidCategory.status, 400, "unrecognized service categories must be rejected");
  const unsafeUrl = await submitService({ serviceUrl: "javascript:alert(1)" });
  assert.equal(unsafeUrl.status, 400, "non-HTTPS service URLs must be rejected");
  const credentialUrl = await submitService({ serviceUrl: "https://user:pass@example.org/service" });
  assert.equal(credentialUrl.status, 400, "service URLs containing credentials must be rejected");
  const missingSource = await submitService({ source: "", serviceUrl: "", evidenceTier: "official_data" });
  assert.equal(missingSource.status, 400, "documented evidence tiers must include a source reference");

  const submitResponse = await submitService();
  const submitted = await submitResponse.json();
  assert.equal(submitResponse.status, 201);
  assert.equal(submitted.status, "pending");
  const pending = await kv.get("community-submission:" + submitted.id, "json");
  assert.equal(pending.status, "pending");
  assert.equal(pending.type, "service");

  const publicBefore = await worker.fetch(makeRequest("/public/community-submissions"), env);
  assert.equal(publicBefore.status, 200);
  assert.equal((await publicBefore.json()).submissions.some(item => item.id === submitted.id), false,
    "pending services must not appear in the public feed");

  const reviewBefore = await worker.fetch(makeRequest("/review/community-submissions"), env);
  assert.equal(reviewBefore.status, 401, "public callers must not read moderation queues");
  const reviewResponse = await worker.fetch(makeRequest("/review/community-submissions", "GET", undefined, token), env);
  const review = await reviewResponse.json();
  assert.equal(reviewResponse.status, 200);
  const reviewItem = review.submissions.find(item => item.id === submitted.id);
  assert.equal(reviewItem.serviceCategory, "health");
  assert.equal(reviewItem.evidenceTier, "dated_project");

  let liveContent = {
    schemaVersion: 1,
    updatedAt: "2026-12-01T00:00:00.000Z",
    landmarks: [],
    historyEvents: [],
    subDistrictUpdates: [],
    subDistricts: [],
    historicalFigures: [],
    communityLinks: []
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    if (options.method === "PUT") {
      return new Response(JSON.stringify({ commit: { sha: "synthetic-service-commit" } }), {
        status: 200, headers: { "Content-Type": "application/json" }
      });
    }
    return new Response(JSON.stringify({
      sha: "synthetic-service-sha",
      content: Buffer.from(JSON.stringify(liveContent)).toString("base64")
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  let approval;
  try {
    approval = await worker.fetch(makeRequest("/review/community-submissions", "PATCH", {
      id: submitted.id,
      action: "approve"
    }, token), env);
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(approval.status, 200);
  assert.equal(await kv.get("community-submission:" + submitted.id), null);
  const publishedRecord = await kv.get("community-published:" + submitted.id, "json");
  assert.equal(publishedRecord.status, "approved");
  assert.equal(publishedRecord.serviceCategory, "health");
  assert.equal(publishedRecord.evidenceTier, "dated_project");
  assert.equal(publishedRecord.contactPublic, false);

  const publicAfter = await worker.fetch(makeRequest("/public/community-submissions"), env);
  const publicBody = await publicAfter.json();
  const publicService = publicBody.submissions.find(item => item.id === submitted.id);
  assert.equal(publicAfter.status, 200);
  assert.equal(publicService.type, "service");
  assert.equal(publicService.serviceCategory, "health");
  assert.equal(publicService.evidenceTier, "dated_project");
  assert.equal(publicService.serviceUrl, "https://example.org/service");
  assert.equal(publicService.contactPublic, false, "private service contact must never be marked public");
  assert.equal(publicService.contactPublicValue, "", "private contact alias must also be absent from public responses");

  const explicitPublicConsent = await submitService({ title: "خدمة اختبار ثانية", name: "خدمة اختبار ثانية", publicContact: true });
  const second = await explicitPublicConsent.json();
  assert.equal(explicitPublicConsent.status, 201);
  const secondRecord = await kv.get("community-submission:" + second.id, "json");
  assert.equal(secondRecord.publicContact, true);
  assert.equal(secondRecord.contact, "700000000");

  const originalSecondFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    if (options.method === "PUT") {
      return new Response(JSON.stringify({ commit: { sha: "synthetic-public-contact-commit" } }), {
        status: 200, headers: { "Content-Type": "application/json" }
      });
    }
    return new Response(JSON.stringify({
      sha: "synthetic-public-contact-sha",
      content: Buffer.from(JSON.stringify(liveContent)).toString("base64")
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  let secondApproval;
  try {
    secondApproval = await worker.fetch(makeRequest("/review/community-submissions", "PATCH", {
      id: second.id,
      action: "approve"
    }, token), env);
  } finally {
    globalThis.fetch = originalSecondFetch;
  }
  assert.equal(secondApproval.status, 200);
  const publicAfterSecond = await worker.fetch(makeRequest("/public/community-submissions"), env);
  const publicSecond = (await publicAfterSecond.json()).submissions.find(item => item.id === second.id);
  assert.equal(publicSecond.contactPublic, true, "explicitly approved public contact must be marked public");
  assert.equal(publicSecond.contactPublicValue, "700000000");

  const publicServicesAlias = await worker.fetch(makeRequest("/api/services"), env);
  const publicServicesBody = await publicServicesAlias.json();
  assert.equal(publicServicesAlias.status, 200);
  assert.equal(publicServicesBody.submissions.length, 2);
  assert.ok(publicServicesBody.submissions.every(item => item.type === "service"));
  assert.equal(publicServicesBody.submissions.find(item => item.id === second.id).contactPublicValue, "700000000");

  const publicMarketplaceAlias = await worker.fetch(makeRequest("/api/marketplace"), env);
  const publicMarketplaceBody = await publicMarketplaceAlias.json();
  assert.equal(publicMarketplaceAlias.status, 200);
  assert.deepEqual(publicMarketplaceBody.submissions, [],
    "the marketplace alias must not expose approved service records");
});


test("daily rates are published only by a super admin and public reads expose provenance", async () => {
 const kv=new MemoryKV({"user:root":rootUser()}),env=makeEnv(kv),token=await makeToken("root","super_admin","root-v1");
 const denied=await worker.fetch(makeRequest("/admin/daily-rates","POST",{rates:[{type:"currency",name:"SAR/YER",unit:"YER",value:500,source:"صرافة"}]}),env);
 assert.equal(denied.status,401);
 const invalid=await worker.fetch(makeRequest("/admin/daily-rates","POST",{rates:[{type:"currency",name:"SAR/YER",unit:"YER",value:-1,source:"مصدر"}]},token),env);
 assert.equal(invalid.status,400);
 const response=await worker.fetch(makeRequest("/admin/daily-rates","POST",{rates:[{type:"currency",name:"SAR/YER",unit:"ريال يمني لكل ريال سعودي",value:500,source:"نشرة صرافة معتمدة",sourceUrl:"https://example.org/rates"},{type:"gas",name:"أسطوانة الغاز",unit:"ريال يمني",value:7000,source:"إعلان محلي"}]},token),env);
 assert.equal(response.status,201);
 const feed=await worker.fetch(makeRequest("/api/daily-rates"),env),body=await feed.json();
 assert.equal(body.rates.length,2);
 assert.equal(body.rates[0].name,"SAR/YER");
 assert.ok(body.updatedAt);
 assert.equal(typeof body.rates[0].source,"string");
 const editorCreated=await worker.fetch(makeRequest("/admin/users","POST",{username:"editor",displayName:"Editor",role:"editor",password:"editor-password-123"},token),env);
 assert.equal(editorCreated.status,201);
 const editorUser=await kv.get("user:editor","json");
 const editorToken=await makeToken("editor","editor",editorUser.sessionVersion);
 const editorDenied=await worker.fetch(makeRequest("/admin/daily-rates","POST",{rates:[{type:"currency",name:"SAR/YER",unit:"ريال يمني",value:510,source:"مصدر"}]},editorToken),env);
 assert.equal(editorDenied.status,403);
 const updated=await worker.fetch(makeRequest("/admin/daily-rates","POST",{rates:[{type:"currency",name:"SAR/YER",unit:"ريال يمني لكل ريال سعودي",value:525,source:"نشرة صرافة محدثة",sourceUrl:"https://example.org/rates-new"}]},token),env);
 assert.equal(updated.status,201);
 const after=await worker.fetch(makeRequest("/api/daily-rates"),env),afterBody=await after.json();
 assert.equal(afterBody.rates.length,2);
 assert.equal(afterBody.rates.find(item=>item.name==="SAR/YER").value,525);
 assert.equal(afterBody.rates.find(item=>item.name==="أسطوانة الغاز").value,7000);
 assert.equal(afterBody.rates.find(item=>item.name==="SAR/YER").source,"نشرة صرافة محدثة");
});

test("bulletins require a future expiry and publish moderator notices only", async () => {
 const kv=new MemoryKV({"user:root":rootUser()}),env=makeEnv(kv),token=await makeToken("root","super_admin","root-v1");
 const bad=await worker.fetch(makeRequest("/admin/bulletins","POST",{title:"تنبيه",body:"نص",category:"unknown",expiresAt:"2020-01-01T00:00:00.000Z"},token),env);
 assert.equal(bad.status,400);
 const expiresAt=new Date(Date.now()+86400000).toISOString();
 const good=await worker.fetch(makeRequest("/admin/bulletins","POST",{title:"حملة صحية",body:"إعلان تجريبي موثق.",category:"health",location:"مركز ظلمة",source:"إعلان الجهة الصحية",sourceUrl:"https://example.org/notice",expiresAt},token),env);
 assert.equal(good.status,201);
 const feed=await worker.fetch(makeRequest("/api/bulletins"),env),body=await feed.json();
 assert.equal(body.items.length,1);
 assert.equal(body.items[0].title,"حملة صحية");
});

test("lost-found public alias auto-publishes after PII masking and keeps phone contact private", async () => {
 const kv=new MemoryKV({"user:root":rootUser()}),env=makeEnv(kv),token=await makeToken("root","super_admin","root-v1");
 const safe={type:"lost_found",name:"بلاغ تجريبي",title:"مفتاح مفقود",body:"مجموعة مفاتيح قرب السوق.",location:"مركز ظلمة",occurredAt:"2026-12-14",lostFoundKind:"keys",lostFoundStatus:"lost",contact:"700000000",publicContact:false,publishConsent:true};
 const mismatch=await worker.fetch(makeRequest("/api/services","POST",safe),env);
 assert.equal(mismatch.status,400);
 const sensitive=await worker.fetch(makeRequest("/api/lost-found","POST",{...safe,body:"رقم البطاقة 12345678"}),env),masked=await sensitive.json();
 assert.equal(sensitive.status,201);
 assert.equal(masked.status,"approved");
 const publicFeed=await worker.fetch(makeRequest("/api/lost-found"),env),publicBody=await publicFeed.json();
 assert.equal(publicBody.submissions.length,1);
 assert.equal(publicBody.submissions[0].autoPublished,true);
 assert.equal(publicBody.submissions[0].verified,false);
 assert.match(publicBody.submissions[0].body, /مخفي/);
 assert.doesNotMatch(publicBody.submissions[0].body, /12345678/);
 assert.equal(publicBody.submissions[0].contactPublic,false);
 assert.equal(publicBody.submissions[0].contactPublicValue,"");
 assert.equal(publicBody.submissions[0].occurredAt,safe.occurredAt);
 assert.equal(Object.hasOwn(publicBody.submissions[0],"contact"),false,"public feed must never expose private contact data");
 const storedRecord=JSON.parse(await kv.get("community-published:"+masked.id));
 assert.equal(storedRecord.contact,safe.contact,"the administrator record retains the contact method privately");
 const duplicate=await worker.fetch(makeRequest("/api/lost-found","POST",{...safe,body:"رقم البطاقة 12345678"}),env);
 assert.equal(duplicate.status,409);
 const pending=await worker.fetch(makeRequest("/review/community-submissions","GET",undefined,token),env);
 assert.equal((await pending.json()).submissions.some(row=>row.id===masked.id),false);
});

test("public interaction counts are idempotent per IP", async () => {
 const kv=new MemoryKV(),env=makeEnv(kv),targetId="wb-ehcp-district-center-hc-2022";
 const post=()=>new Request("https://worker.test/api/interactions",{method:"POST",headers:{"Content-Type":"application/json","CF-Connecting-IP":"203.0.113.24"},body:JSON.stringify({kind:"helpful",targetType:"service",targetId})});
 const first=await worker.fetch(post(),env);
 assert.equal(first.status,201);
 assert.equal((await first.json()).count,1);
 const duplicate=await worker.fetch(post(),env);
 assert.equal(duplicate.status,200);
 assert.equal((await duplicate.json()).duplicate,true);
 const counts=await worker.fetch(makeRequest("/api/interactions?targetType=service&targetId="+targetId),env);
 assert.deepEqual((await counts.json()).counts,{helpful:1,confirm:0});
});



test("community jobs are validated, private while pending, super-admin moderated and published with consent", async () => {
  const editorUser = { ...rootUser(), username: "editor", role: "editor", sessionVersion: "editor-v1" };
  const kv = new MemoryKV({ "user:root": rootUser(), "user:editor": editorUser });
  const env = makeEnv(kv);
  const rootToken = await makeToken("root", "super_admin", "root-v1");
  const editorToken = await makeToken("editor", "editor", "editor-v1");

  const jobResponse = await worker.fetch(makeRequest("/api/jobs", "POST", {
    type: "job",
    name: "QA employer",
    title: "Construction supervisor",
    body: "Synthetic test opportunity. Do not publish.",
    jobRegion: "saudi",
    jobCategory: "construction",
    location: "Saudi Arabia",
    contact: "+966500000000",
    publicContact: false,
    publishConsent: true
  }), env);
  assert.equal(jobResponse.status, 201);
  const job = await jobResponse.json();

  const candidateResponse = await worker.fetch(makeRequest("/api/job-seekers", "POST", {
    type: "candidate",
    name: "QA candidate",
    title: "Electrician",
    body: "Synthetic candidate profile. Do not publish.",
    jobRegion: "hubaish_ibb",
    jobCategory: "trades",
    location: "Hubaish, Ibb",
    contact: "+967700000000",
    publicContact: true,
    publishConsent: true
  }), env);
  assert.equal(candidateResponse.status, 201);
  const candidate = await candidateResponse.json();

  const invalidRegion = await worker.fetch(makeRequest("/api/jobs", "POST", {
    type: "job", name: "QA employer", title: "Invalid region test",
    body: "Invalid region must be rejected.", jobRegion: "mars",
    jobCategory: "construction", contact: "+966500000000", publishConsent: true
  }), env);
  assert.equal(invalidRegion.status, 400);

  const invalidCategory = await worker.fetch(makeRequest("/api/jobs", "POST", {
    type: "job", name: "QA employer", title: "Invalid category test",
    body: "Invalid category must be rejected.", jobRegion: "saudi",
    jobCategory: "invented", contact: "+966500000000", publishConsent: true
  }), env);
  assert.equal(invalidCategory.status, 400);

  const wrongType = await worker.fetch(makeRequest("/api/jobs", "POST", {
    type: "candidate", name: "QA", title: "Wrong route type",
    body: "Wrong route type must be rejected.", jobRegion: "saudi",
    jobCategory: "construction", publishConsent: true
  }), env);
  assert.equal(wrongType.status, 400);

  const noConsent = await worker.fetch(makeRequest("/api/job-seekers", "POST", {
    type: "candidate", name: "QA", title: "No consent",
    body: "Consent is mandatory.", jobRegion: "remote",
    jobCategory: "technology", publishConsent: false
  }), env);
  assert.equal(noConsent.status, 400);

  const publicJobsBefore = await worker.fetch(makeRequest("/api/jobs"), env);
  const publicCandidatesBefore = await worker.fetch(makeRequest("/api/job-seekers"), env);
  assert.equal(publicJobsBefore.status, 200);
  assert.equal(publicCandidatesBefore.status, 200);
  assert.deepEqual((await publicJobsBefore.json()).submissions, []);
  assert.deepEqual((await publicCandidatesBefore.json()).submissions, []);

  const editorReview = await worker.fetch(makeRequest("/review/community-submissions", "GET", undefined, editorToken), env);
  assert.equal(editorReview.status, 403, "only super_admin may read the community moderation queue");
  const reviewResponse = await worker.fetch(makeRequest("/review/community-submissions", "GET", undefined, rootToken), env);
  const reviewBody = await reviewResponse.json();
  assert.equal(reviewResponse.status, 200);
  const pendingJob = reviewBody.submissions.find(item => item.id === job.id);
  const pendingCandidate = reviewBody.submissions.find(item => item.id === candidate.id);
  assert.equal(pendingJob.jobRegion, "saudi");
  assert.equal(pendingJob.jobCategory, "construction");
  assert.equal(pendingCandidate.jobRegion, "hubaish_ibb");
  assert.equal(pendingCandidate.jobCategory, "trades");
  assert.equal(pendingJob.contact, "+966500000000");
  assert.equal(pendingCandidate.contact, "+967700000000");

  let liveContent = {
    schemaVersion: 1, updatedAt: "2026-12-05T00:00:00.000Z",
    landmarks: [], historyEvents: [], subDistrictUpdates: [],
    subDistricts: [], historicalFigures: [], communityLinks: []
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options = {}) => {
    if (options.method === "PUT") {
      return new Response(JSON.stringify({ commit: { sha: "synthetic-job-commit" } }), {
        status: 200, headers: { "Content-Type": "application/json" }
      });
    }
    return new Response(JSON.stringify({
      sha: "synthetic-job-sha",
      content: Buffer.from(JSON.stringify(liveContent)).toString("base64")
    }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  let jobApproval, candidateApproval;
  try {
    const editorApproval = await worker.fetch(makeRequest("/review/community-submissions", "PATCH", {
      id: job.id, action: "approve"
    }, editorToken), env);
    assert.equal(editorApproval.status, 403, "an editor must not approve community jobs");
    jobApproval = await worker.fetch(makeRequest("/review/community-submissions", "PATCH", {
      id: job.id, action: "approve"
    }, rootToken), env);
    candidateApproval = await worker.fetch(makeRequest("/review/community-submissions", "PATCH", {
      id: candidate.id, action: "approve"
    }, rootToken), env);
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(jobApproval.status, 200);
  assert.equal(candidateApproval.status, 200);

  const storedJob = await kv.get("community-published:" + job.id, "json");
  const storedCandidate = await kv.get("community-published:" + candidate.id, "json");
  assert.equal(storedJob.jobRegion, "saudi");
  assert.equal(storedJob.jobCategory, "construction");
  assert.equal(storedJob.contactPublic, false);
  assert.equal(storedCandidate.jobRegion, "hubaish_ibb");
  assert.equal(storedCandidate.jobCategory, "trades");
  assert.equal(storedCandidate.contactPublic, true);

  const publicJobsAfter = await worker.fetch(makeRequest("/api/jobs"), env);
  const publicCandidatesAfter = await worker.fetch(makeRequest("/api/job-seekers"), env);
  const jobsBody = await publicJobsAfter.json();
  const candidatesBody = await publicCandidatesAfter.json();
  assert.equal(publicJobsAfter.status, 200);
  assert.equal(publicCandidatesAfter.status, 200);
  assert.equal(jobsBody.submissions.length, 1);
  assert.equal(jobsBody.submissions[0].jobRegion, "saudi");
  assert.equal(jobsBody.submissions[0].jobCategory, "construction");
  assert.equal(jobsBody.submissions[0].contactPublic, false);
  assert.equal(jobsBody.submissions[0].contactPublicValue, "");
  assert.equal(candidatesBody.submissions.length, 1);
  assert.equal(candidatesBody.submissions[0].jobRegion, "hubaish_ibb");
  assert.equal(candidatesBody.submissions[0].jobCategory, "trades");
  assert.equal(candidatesBody.submissions[0].contactPublic, true);
  assert.equal(candidatesBody.submissions[0].contactPublicValue, "+967700000000");
});


test("seller marketplace items stay pending until a super admin approves them", async () => {
 const kv=new MemoryKV({"user:root":rootUser()}),env=makeEnv(kv),token=await makeToken("root","super_admin","root-v1");
 const accountToken=await makeBuyerAccountToken(env,"seller");
 const payload={type:"marketplace",name:"أسرة منتجة",title:"عسل بلدي",body:"عسل من مناحل الأسرة. رقم الهوية 123456789012",source:"إعلان مجتمعي",location:"ربع ظلمة",marketCategory:"family",contact:"700000000",publicContact:false,publishConsent:true};
 const submitted=await worker.fetch(makeRequest("/api/marketplace","POST",payload,accountToken),env),created=await submitted.json();
 assert.equal(submitted.status,201,JSON.stringify(created));
 assert.equal(created.status,"pending");
 assert.equal(created.autoPublished,false);
 const hiddenFeed=await worker.fetch(makeRequest("/api/marketplace"),env),hidden=await hiddenFeed.json();
 assert.equal(hidden.submissions.length,0,"pending seller advertisements must not be publicly visible");
 const queueResponse=await worker.fetch(makeRequest("/review/community-submissions","GET",undefined,token),env),queue=await queueResponse.json();
 const pending=queue.submissions.find(item=>item.id===created.id);
 assert.ok(pending,"seller listing must enter the moderator review queue");
 const sellerPayload=JSON.parse(Buffer.from(accountToken.split(".")[0],"base64url").toString("utf8"));
 const storedPending=JSON.parse(kv.values.get("community-submission:"+created.id));
 assert.equal(storedPending.ownerId,sellerPayload.sub,"the internal listing record must retain its account owner id for data deletion");
 assert.equal(Object.hasOwn(pending,"ownerId"),false,"the moderator projection must not expose account ownership internals");
 assert.match(pending.body,/مخفي/);
 assert.doesNotMatch(pending.body,/123456789012/);
 const approved=await worker.fetch(makeRequest("/review/community-submissions","PATCH",{id:created.id,action:"approve"},token),env);
 assert.equal(approved.status,200);
 const publicFeed=await worker.fetch(makeRequest("/api/marketplace"),env),published=(await publicFeed.json()).submissions;
 assert.equal(published.length,1);
 assert.equal(published[0].id,created.id);
 assert.equal(published[0].contactPublic,false);
});

test("marketplace deduplication preserves daily limits while all accepted ads remain pending", async () => {
 const kv=new MemoryKV({"user:root":rootUser()}),env=makeEnv(kv),token=await makeToken("root","super_admin","root-v1"),ip="198.51.100.42";
 const accountToken=await makeBuyerAccountToken(env,"seller");
 const base={
  type:"marketplace",
  name:"أسرة منتجة",
  title:"عسل بلدي",
  body:"عسل من مناحل الأسرة. <script>alert(1)</script> رقم الهوية 123456789012",
  source:"إعلان مجتمعي",
  location:"ربع ظلمة",
  marketCategory:"family",
  contact:"700000000",
  publicContact:false,
  publishConsent:true
 };
 const post=payload=>new Request("https://worker.test/api/marketplace",{
  method:"POST",
  headers:{"Content-Type":"application/json","CF-Connecting-IP":ip,Authorization:"Bearer "+accountToken},
  body:JSON.stringify(payload)
 });
 const first=await worker.fetch(post(base),env);
 assert.equal(first.status,201);

 const differentListing=await worker.fetch(post({...base,name:"متجر العسل",marketCategory:"shop"}),env);
 assert.equal(differentListing.status,201,
  "a distinct seller/category from the same IP must not be rejected as a duplicate");

 const repeated=await worker.fetch(post(base),env);
 assert.equal(repeated.status,409,"an exact repeat must still be rejected");

 const publicFeed=await worker.fetch(makeRequest("/api/marketplace"),env);
 const feed=await publicFeed.json();
 assert.equal(feed.submissions.length,0,"marketplace items must remain unpublished until moderator approval");
 const reviewResponse=await worker.fetch(makeRequest("/review/community-submissions","GET",undefined,token),env);
 const reviewQueue=await reviewResponse.json();
 assert.equal(reviewQueue.submissions.filter(item=>item.type==="marketplace").length,2);

 for(let index=3;index<=6;index++){
  const response=await worker.fetch(post({
   ...base,
   name:"معلن اختبار "+index,
   title:"إعلان تجريبي "+index,
   marketCategory:index%2?"family":"shop"
  }),env);
  assert.equal(response.status,201,"the daily allowance should count six accepted submissions");
 }
 const overLimit=await worker.fetch(post({...base,name:"معلن سابع",title:"إعلان سابع"}),env);
 assert.equal(overLimit.status,429,"the same IP must remain subject to the six-submission daily limit");
});

test("book listings preserve exchange metadata in pending review and keep contact private by default", async () => {
 const kv=new MemoryKV({"user:root":rootUser()}),env=makeEnv(kv),token=await makeToken("root","super_admin","root-v1");
 const accountToken=await makeBuyerAccountToken(env,"seller");
 const payload={type:"marketplace",name:"قارئ تجريبي",title:"كتاب ذاكرة الغيم",body:"إعلان اختبار لكتاب مجتمعي.",source:"إعلان مالك الكتاب",location:"ربع ظلمة",marketCategory:"book",bookMode:"exchange",bookPrice:0,bookCurrency:"SAR",contact:"700000000",publicContact:false,publishConsent:true};
 const post=await worker.fetch(makeRequest("/api/marketplace","POST",payload,accountToken),env);
 assert.equal(post.status,201);
 const created=await post.json();
 assert.equal(created.autoPublished,false);
 assert.equal(created.status,"pending");
 const response=await worker.fetch(makeRequest("/api/marketplace"),env),feed=await response.json();
 assert.equal(feed.submissions.length,0);
 const reviewResponse=await worker.fetch(makeRequest("/review/community-submissions","GET",undefined,token),env),queue=await reviewResponse.json();
 const book=queue.submissions.find(row=>row.id===created.id);
 assert.ok(book);
 assert.equal(book.marketCategory,"book");
 assert.equal(book.bookMode,"exchange");
 assert.equal(book.bookPrice,0);
 assert.equal(book.bookCurrency,"SAR");
 assert.equal(book.publicContact,false);
});

test("community reports are rate-limited, indexed and visible only to a super admin", async () => {
 const kv=new MemoryKV({"user:root":rootUser()}),env=makeEnv(kv),token=await makeToken("root","super_admin","root-v1");
 const report=await worker.fetch(makeRequest("/api/community-reports","POST",{targetType:"marketplace",targetId:"12345678-1234-1234-1234-123456789012",reason:"معلومة غير صحيحة"}),env);
 assert.equal(report.status,201);
 const listing=await worker.fetch(makeRequest("/admin/community-reports","GET",undefined,token),env);
 const body=await listing.json();
 assert.equal(body.reports.length,1);
 assert.equal(body.reports[0].status,"open");
 const reviewed=await worker.fetch(makeRequest("/admin/community-reports","PATCH",{id:body.reports[0].id,action:"review"},token),env);
 assert.equal(reviewed.status,200);
 const closed=await worker.fetch(makeRequest("/admin/community-reports","GET",undefined,token),env);
 assert.equal((await closed.json()).reports.length,0);
 const overLimit=await Promise.all(Array.from({length:6},()=>worker.fetch(makeRequest("/api/community-reports","POST",{targetType:"lost_found",targetId:"12345678-1234-1234-1234-123456789012",reason:"بلاغ تجريبي"}),env)));
 assert.equal(overLimit.filter(response=>response.status===429).length,2);
});

test("public source endpoints read cached snapshots and never call upstream APIs from visitor requests", async () => {
 const env=makeEnv(new MemoryKV()),originalFetch=globalThis.fetch,calls=[];
 globalThis.fetch=async url=>{calls.push(String(url));throw new Error("Visitor requests must use the scheduled KV snapshots.");};
 try {
  assert.equal(typeof worker.scheduled,"function","a six-hour scheduled source refresh handler must exist");
  const [exchangeResponse,weatherResponse,prayerResponse,reliefResponse,refreshResponse]=await Promise.all([
   worker.fetch(makeRequest("/api/exchange-rates"),env),
   worker.fetch(makeRequest("/api/weather"),env),
   worker.fetch(makeRequest("/api/prayer-times"),env),
   worker.fetch(makeRequest("/api/reliefweb"),env),
   worker.fetch(makeRequest("/api/refresh","POST",{}),env)
  ]);
  assert.equal(exchangeResponse.status,200);
  assert.equal((await exchangeResponse.json()).sourceStatus,"pending_initial_sync");
  assert.equal(weatherResponse.status,200);
  assert.equal((await weatherResponse.json()).sourceStatus,"pending_initial_sync");
  assert.equal(prayerResponse.status,200);
  assert.equal((await prayerResponse.json()).sourceStatus,"pending_initial_sync");
  assert.equal(reliefResponse.status,200);
  assert.equal((await reliefResponse.json()).sourceStatus,"pending_initial_sync");
  assert.equal(refreshResponse.status,409);
  assert.equal((await refreshResponse.json()).status,"scheduled_refresh_only");
  assert.deepEqual(calls,[],"the public endpoints must not call external APIs directly");
 } finally {
  globalThis.fetch=originalFetch;
 }
});

test("six-hour schedule caches validated Open-Meteo, Aladhan, Fawazahmed0 and ReliefWeb snapshots", async () => {
 const kv=new MemoryKV(),env=makeEnv(kv),originalFetch=globalThis.fetch,calls=[];
 const referenceDate=new Date(Date.now()-24*60*60*1000).toISOString().slice(0,10);
 env.RELIEFWEB_APPNAME="hubaish-test-approved";
 globalThis.fetch=async input=>{
  const url=new URL(typeof input==="string"?input:input.url);
  calls.push(url);
  if(url.hostname==="api.open-meteo.com")return Response.json({
   timezone:"Asia/Aden",
   current:{temperature_2m:24,relative_humidity_2m:55,weather_code:2},
   daily:{time:["2026-12-06"],temperature_2m_max:[28],temperature_2m_min:[18],precipitation_probability_max:[20]}
  });
  if(url.hostname==="api.aladhan.com")return Response.json({
   code:200,data:{date:{gregorian:{date:"06-12-2026"}},timings:{Fajr:"04:55",Sunrise:"06:10",Dhuhr:"11:55",Asr:"15:10",Sunset:"17:38",Maghrib:"17:38",Isha:"18:48"}}
  });
  if(url.hostname==="cdn.jsdelivr.net"||url.hostname==="latest.currency-api.pages.dev")return Response.json({
   date:"2026-12-06",usd:{usd:1,sar:3.75,yer:250.25}
  });
  if(url.hostname==="tassidicambio.bancaditalia.it")return new Response([
   "Country,Currency,ISO Code,UIC Code,Euro,US dollar,Rate convention against Dollar,Rate convention against Euro,Reference date (CET)",
   "EUROPEAN MONETARY UNION,Euro,EUR,242,1,0.9342,Foreign currency amount for 1 Dollar.,Foreign currency amount for 1 Euro.,"+referenceDate,
   "TURKEY,Turkey Lira (new),TRY,267,55.0372,51.4174,Foreign currency amount for 1 Dollar.,Foreign currency amount for 1 Euro.,"+referenceDate
  ].join("\n"),{status:200,headers:{"content-type":"text/csv"}});
  if(url.hostname==="api.reliefweb.int")return Response.json({
   data:[{id:"rw-1",fields:{title:"Yemen humanitarian update",date:{created:"2026-12-05T10:00:00+00:00"},url:"https://reliefweb.int/report/yemen/example",source:[{name:"OCHA"}]}}]
  });
  throw new Error("Unexpected upstream host: "+url.hostname);
 };
 try {
  let scheduledWork;
  worker.scheduled({cron:"0 */6 * * *",scheduledTime:Date.parse("2026-12-06T00:00:00Z")},env,{waitUntil(promise){scheduledWork=promise;}});
  assert.ok(scheduledWork,"scheduled handler must register its async work with waitUntil");
  await scheduledWork;
  assert.equal((await kv.get("external:weather:v1","json")).current.temperature_2m,24);
  assert.equal((await kv.get("external:prayer-times:v1","json")).timings.Fajr,"04:55");
  assert.equal((await kv.get("external:exchange-rates:v1","json")).rates.yer.sar,3.75/250.25);
  assert.equal((await kv.get("external:exchange-rates:v1","json")).history[0].yerPerUsd,250.25);
  assert.equal((await kv.get("external:exchange-rates:v1","json")).history[0].yerPerSar,250.25/3.75);  const exchangeSnapshot=await kv.get("external:exchange-rates:v1","json");
  assert.equal(exchangeSnapshot.rates.usd.eur,0.9342);
  assert.equal(exchangeSnapshot.rates.usd.try,51.4174);
  assert.deepEqual(exchangeSnapshot.referenceRates,{base:"USD",rates:{eur:0.9342,try:51.4174},date:referenceDate,source:"Banca d’Italia",sourceUrl:"https://tassidicambio.bancaditalia.it/terzevalute-wf-web/rest/v1.0/latestRates?lang=en",referenceConvention:"Foreign currency amount for 1 USD",disclaimer:"Indicative daily reference rates; publication may lag the reference date."});
  assert.ok(calls.some(url=>url.hostname==="tassidicambio.bancaditalia.it"));
  const relief=await kv.get("external:reliefweb:v1","json");
  assert.equal(relief.items[0].source,"OCHA");
  assert.ok(calls.some(url=>url.hostname==="api.open-meteo.com"));
  assert.ok(calls.some(url=>url.hostname==="api.aladhan.com"));
  assert.ok(calls.some(url=>url.hostname==="cdn.jsdelivr.net"||url.hostname==="latest.currency-api.pages.dev"));
  const reliefRequest=calls.find(url=>url.hostname==="api.reliefweb.int");
  assert.equal(reliefRequest.searchParams.get("appname"),"hubaish-test-approved");
  const response=await worker.fetch(makeRequest("/api/reliefweb"),env);
  assert.equal(response.status,200);
  assert.equal((await response.json()).items.length,1);  const exchangeApi=await worker.fetch(makeRequest("/api/exchange-rates"),env);
  assert.equal(exchangeApi.status,200);
  const exchangeBody=await exchangeApi.json();
  assert.equal(exchangeBody.referenceRates.date,referenceDate);
  assert.equal(exchangeBody.referenceRates.rates.eur,0.9342);
  assert.equal(exchangeBody.referenceRates.rates.try,51.4174);
 } finally {
  globalThis.fetch=originalFetch;
 }
});

test("ReliefWeb source is skipped until an approved appname is configured", async () => {
 const kv=new MemoryKV(),env=makeEnv(kv),originalFetch=globalThis.fetch,calls=[];
 globalThis.fetch=async input=>{
  const url=new URL(typeof input==="string"?input:input.url);
  calls.push(url);
  throw new Error("No upstream requests are expected without an approved ReliefWeb appname.");
 };
 try {
  let scheduledWork;
  worker.scheduled({cron:"0 */6 * * *",scheduledTime:Date.parse("2026-12-06T00:00:00Z")},env,{waitUntil(promise){scheduledWork=promise;}});
  await scheduledWork;
  assert.equal(calls.some(url=>url.hostname==="api.reliefweb.int"),false);
  assert.equal(await kv.get("external:reliefweb:v1","json"),null);
 } finally {
  globalThis.fetch=originalFetch;
 }
});

test("API namespace matching keeps the slash escaped and does not accept lookalike paths", async () => {
 const env=makeEnv(new MemoryKV());
 const valid=await worker.fetch(makeRequest("/api/weather"),env);
 const lookalike=await worker.fetch(makeRequest("/api-weather"),env);
 const nested=await worker.fetch(makeRequest("/v1/api/weather"),env);
 assert.equal(valid.status,200);
 assert.equal(lookalike.status,404);
 assert.equal(nested.status,401,"a non-API-prefixed path proceeds through the ordinary authenticated route guard");
});
test("admin report and auto-publish review routes reject editor sessions", async () => {
 const editor={...rootUser(),username:"editor",role:"editor",sessionVersion:"editor-v1"};
 const kv=new MemoryKV({"user:root":rootUser(),"user:editor":editor}),env=makeEnv(kv);
 const token=await makeToken("editor","editor","editor-v1");
 for(const path of ["/admin/community-reports","/admin/community-published"]){
  const response=await worker.fetch(makeRequest(path,"GET",undefined,token),env);
  assert.equal(response.status,403,path+" must stay super_admin-only");
 }
});

test("public submissions reject script and unsafe shortened URLs", async () => {
 const kv=new MemoryKV({"user:root":rootUser()}),env=makeEnv(kv);
 const accountToken=await makeBuyerAccountToken(env,"seller");
 const base={type:"marketplace",name:"QA",title:"Test listing",body:"safe body",location:"Hubaish",marketCategory:"family",contact:"700000000",publishConsent:true};
 const xss=await worker.fetch(makeRequest("/api/marketplace","POST",{...base,body:"<script>alert(1)</script>javascript:alert(1)"},accountToken),env);
 assert.equal(xss.status,400);
 const shortener=await worker.fetch(makeRequest("/api/marketplace","POST",{...base,title:"second listing",source:"https://bit.ly/unsafe"},accountToken),env);
 assert.equal(shortener.status,400);
});

test("daily commodity updates preserve a dated source history for Chart.js", async () => {
 const kv=new MemoryKV({"user:root":rootUser()}),env=makeEnv(kv),token=await makeToken("root","super_admin","root-v1");
 const first=await worker.fetch(makeRequest("/admin/daily-rates","POST",{rates:[{type:"commodity",name:"قمح",value:100,unit:"كيلوغرام",source:"سعر سوق محلي مؤرخ"}]},token),env);
 assert.equal(first.status,201);
 const second=await worker.fetch(makeRequest("/admin/daily-rates","POST",{rates:[{type:"commodity",name:"قمح",value:110,unit:"كيلوغرام",source:"سعر سوق محلي مؤرخ ثانٍ"}]},token),env);
 assert.equal(second.status,201);
 const response=await worker.fetch(makeRequest("/api/daily-rates"),env),data=await response.json();
 assert.equal(data.rates.length,1);
 assert.equal(data.rates[0].history.length,2);
 assert.equal(data.rates[0].history[1].value,110);
});


test("direct customer requests publish with consent, are idempotent and remain district-scoped", async () => {
  const kv = new MemoryKV();
  const env = makeEnv(kv);
  const walletId = "11111111-1111-4111-8111-111111111111";
  const clientRequestId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const payload = {
    clientRequestId,
    walletId,
    title: "مطلوب فني صيانة منظومة طاقة شمسية",
    category: "craft",
    district: "ربع ظلمة",
    ownerName: "صاحب طلب تجريبي",
    whatsapp: "+19995550123",
    consentToPublishContact: true
  };

  const created = await worker.fetch(makeRequest("/api/direct-requests", "POST", payload), env);
  const createdBody = await created.json();
  assert.equal(created.status, 201);
  assert.equal(createdBody.request.status, "active");
  assert.equal(createdBody.request.district, "ربع ظلمة");
  assert.equal(createdBody.request.whatsapp, "19995550123");

  const repeated = await worker.fetch(makeRequest("/api/direct-requests", "POST", payload), env);
  const repeatedBody = await repeated.json();
  assert.equal(repeated.status, 200);
  assert.equal(repeatedBody.duplicate, true);
  assert.equal(repeatedBody.request.id, createdBody.request.id);

  const feed = await worker.fetch(makeRequest("/api/direct-requests"), env);
  const feedBody = await feed.json();
  assert.equal(feed.status, 200);
  assert.equal(feedBody.requests.length, 1);
  assert.equal(feedBody.requests[0].id, createdBody.request.id);
});

test("direct requests reject unsafe markup, links, unknown districts and invalid WhatsApp values", async () => {
  const env = makeEnv(new MemoryKV());
  const base = {
    clientRequestId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    walletId: "22222222-2222-4222-8222-222222222222",
    title: "طلب توصيل",
    category: "delivery",
    district: "ربع ظلمة",
    ownerName: "صاحب الطلب",
    whatsapp: "+19995550123",
    consentToPublishContact: true
  };

  const xss = await worker.fetch(makeRequest("/api/direct-requests", "POST", {
    ...base, title: "<script>alert(1)</script>"
  }), env);
  assert.equal(xss.status, 400);

  const unsafeLink = await worker.fetch(makeRequest("/api/direct-requests", "POST", {
    ...base, clientRequestId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    title: "طلب توصيل https://bit.ly/unsafe"
  }), env);
  assert.equal(unsafeLink.status, 400);

  const unknownDistrict = await worker.fetch(makeRequest("/api/direct-requests", "POST", {
    ...base, clientRequestId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
    district: "من خارج القائمة"
  }), env);
  assert.equal(unknownDistrict.status, 400);

  const invalidPhone = await worker.fetch(makeRequest("/api/direct-requests", "POST", {
    ...base, clientRequestId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
    whatsapp: "call-me"
  }), env);
  assert.equal(invalidPhone.status, 400);
});

test("direct-request reports appear in the protected community report review queue", async () => {
  const kv = new MemoryKV({ "user:root": rootUser() });
  const env = makeEnv(kv);
  const rootToken = await makeToken("root", "super_admin", "root-v1");
  const walletId = "11111111-1111-4111-8111-111111111111";
  const requestId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

  const created = await worker.fetch(makeRequest("/api/direct-requests", "POST", {
    clientRequestId: requestId,
    walletId,
    title: "مطلوب فني صيانة منظومة طاقة شمسية",
    category: "craft",
    district: "ربع ظلمة",
    ownerName: "صاحب الطلب",
    whatsapp: "+19995550123",
    consentToPublishContact: true
  }), env);
  assert.equal(created.status, 201);

  const submitted = await worker.fetch(makeRequest("/api/direct-requests/report", "POST", {
    requestId,
    reason: "رقم التواصل لا يخص صاحب الطلب"
  }), env);
  assert.equal(submitted.status, 201);

  const queue = await worker.fetch(makeRequest("/admin/community-reports", "GET", undefined, rootToken), env);
  const queueBody = await queue.json();
  assert.equal(queue.status, 200);
  assert.equal(queueBody.reports.length, 1);
  assert.equal(queueBody.reports[0].targetType, "direct_request");
  assert.equal(queueBody.reports[0].targetId, requestId);

  const reviewed = await worker.fetch(makeRequest("/admin/community-reports", "PATCH", {
    id: queueBody.reports[0].id,
    action: "review"
  }, rootToken), env);
  assert.equal(reviewed.status, 200);

  const afterReview = await worker.fetch(makeRequest("/admin/community-reports", "GET", undefined, rootToken), env);
  assert.equal((await afterReview.json()).reports.length, 0);
});

test("daily ambassador reward is granted once per rolling 24 hours", async () => {
  const kv = new MemoryKV();
  const env = makeEnv(kv);
  const walletId = "33333333-3333-4333-8333-333333333333";

  const first = await worker.fetch(makeRequest("/api/direct-wallet/daily-reward", "POST", {
    walletId,
    idempotencyKey: "daily-2026-12-06"
  }), env);
  const firstBody = await first.json();
  assert.equal(first.status, 201);
  assert.equal(firstBody.wallet.points, 1);
  assert.equal(firstBody.wallet.earnedPoints, 1);

  const second = await worker.fetch(makeRequest("/api/direct-wallet/daily-reward", "POST", {
    walletId,
    idempotencyKey: "daily-2026-12-06-retry"
  }), env);
  assert.equal(second.status, 409);
  assert.equal((await second.json()).wallet.points, 1);

  const anotherWallet = await worker.fetch(makeRequest("/api/direct-wallet/daily-reward", "POST", {
    walletId: "33333333-3333-4333-8333-333333333334",
    idempotencyKey: "daily-2026-12-06"
  }), env);
  assert.equal(anotherWallet.status, 201);
  const limitedWallet = await worker.fetch(makeRequest("/api/direct-wallet/daily-reward", "POST", {
    walletId: "33333333-3333-4333-8333-333333333335",
    idempotencyKey: "daily-2026-12-06"
  }), env);
  assert.equal(limitedWallet.status, 201);
  // Per-IP reward limiter is deliberately generous for shared households but bounded.
});

test("pinning a direct request spends five free points and expires after 24 hours", async () => {
  const kv = new MemoryKV();
  const env = makeEnv(kv);
  const walletId = "44444444-4444-4444-8444-444444444444";
  await kv.put("direct-wallet:" + walletId, JSON.stringify({
    walletId, points: 5, earnedPoints: 8, lastDailyRewardAt: null
  }));

  const created = await worker.fetch(makeRequest("/api/direct-requests", "POST", {
    clientRequestId: "ffffffff-ffff-4fff-8fff-ffffffffffff",
    walletId,
    title: "طلب نقل داخل حبيش",
    category: "delivery",
    district: "جبل خضراء",
    ownerName: "صاحب الطلب",
    whatsapp: "+19995550123",
    consentToPublishContact: true,
    pinWithPoints: true
  }), env);
  const body = await created.json();
  assert.equal(created.status, 201);
  assert.equal(body.request.pinned, true);
  assert.ok(Date.parse(body.request.pinnedUntil) - Date.now() <= 24 * 60 * 60 * 1000 + 1000);
  assert.equal((await kv.get("direct-wallet:" + walletId, "json")).points, 0);
  assert.equal((await kv.get("direct-wallet:" + walletId, "json")).earnedPoints, 8);
});

test("gold partner requests remain private and expose the documented administration WhatsApp default", async () => {
  const kv = new MemoryKV();
  const env = makeEnv(kv);
  const config = await worker.fetch(makeRequest("/api/gold-partner/config"), env);
  const configBody = await config.json();
  assert.equal(config.status, 200);
  assert.equal(configBody.adminWhatsapp, "905365648731");

  const submitted = await worker.fetch(makeRequest("/api/gold-partner/requests", "POST", {
    traderName: "تاجر تجريبي",
    storeName: "متجر تجريبي",
    district: "شباع",
    whatsapp: "+19995550123",
    consent: true
  }), env);
  const submittedBody = await submitted.json();
  assert.equal(submitted.status, 201);
  assert.match(submittedBody.copyMessage, /متجر تجريبي/);
  assert.ok(await kv.get("gold-partner:" + submittedBody.id, "json"));

  const publicFeed = await worker.fetch(makeRequest("/api/direct-requests"), env);
  assert.doesNotMatch(JSON.stringify(await publicFeed.json()), /تاجر تجريبي|19995550123/);

  env.ADMIN_WHATSAPP = "+19995550124";
  const configured = await worker.fetch(makeRequest("/api/gold-partner/config"), env);
  assert.equal((await configured.json()).adminWhatsapp, "19995550124");
});


test("gold partner intake is readable and reviewable only by a super administrator", async () => {
  const editor = { ...rootUser(), username: "editor", role: "editor", sessionVersion: "editor-v1" };
  const kv = new MemoryKV({ "user:root": rootUser(), "user:editor": editor });
  const env = makeEnv(kv);
  const rootToken = await makeToken("root", "super_admin", "root-v1");
  const editorToken = await makeToken("editor", "editor", "editor-v1");

  const submitted = await worker.fetch(makeRequest("/api/gold-partner/requests", "POST", {
    traderName: "تاجر مراجعة",
    storeName: "متجر مراجعة",
    district: "شباع",
    whatsapp: "+19995550123",
    consent: true
  }), env);
  assert.equal(submitted.status, 201);
  const submittedBody = await submitted.json();

  const publicAttempt = await worker.fetch(makeRequest("/admin/gold-partner/requests"), env);
  assert.equal(publicAttempt.status, 401);

  const editorAttempt = await worker.fetch(makeRequest("/admin/gold-partner/requests", "GET", undefined, editorToken), env);
  assert.equal(editorAttempt.status, 403);

  const adminList = await worker.fetch(makeRequest("/admin/gold-partner/requests", "GET", undefined, rootToken), env);
  const adminBody = await adminList.json();
  assert.equal(adminList.status, 200);
  assert.equal(adminBody.requests.length, 1);
  assert.equal(adminBody.requests[0].whatsapp, "19995550123");

  const editorUpdate = await worker.fetch(makeRequest("/admin/gold-partner/requests", "PATCH", {
    id: submittedBody.id,
    status: "accepted"
  }, editorToken), env);
  assert.equal(editorUpdate.status, 403);

  const adminUpdate = await worker.fetch(makeRequest("/admin/gold-partner/requests", "PATCH", {
    id: submittedBody.id,
    status: "reviewing"
  }, rootToken), env);
  assert.equal(adminUpdate.status, 200);
  assert.equal((await kv.get("gold-partner:" + submittedBody.id, "json")).status, "reviewing");
});


test("daily ambassador rewards are rate-limited per network across distinct wallets", async () => {
  const env = makeEnv(new MemoryKV());
  const responses = [];
  for (let index = 1; index <= 11; index += 1) {
    const suffix = String(index).padStart(12, "0");
    const walletId = "55555555-5555-4555-8555-" + suffix;
    const response = await worker.fetch(makeRequest("/api/direct-wallet/daily-reward", "POST", {
      walletId,
      idempotencyKey: "rate-limit-" + index
    }), env);
    responses.push(response.status);
  }
  assert.deepEqual(responses.slice(0, 10), Array(10).fill(201));
  assert.equal(responses[10], 429);
});

test("direct request administration is protected and audits pin, unpin and delete actions", async () => {
  const editor = { ...rootUser(), username: "editor", role: "editor", sessionVersion: "editor-v1" };
  const requestId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
  const walletId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
  const record = {
    id: requestId, walletId, title: "طلب نقل تجريبي", category: "delivery", district: "شباع",
    ownerName: "صاحب الطلب", whatsapp: "19995550123", status: "active",
    pinnedUntil: null, expiresAt: new Date(Date.now() + 86400000).toISOString(),
    createdAt: new Date().toISOString()
  };
  const kv = new MemoryKV({
    "user:root": rootUser(),
    "user:editor": editor,
    ["direct-request:" + requestId]: record,
    ["direct-wallet:" + walletId]: { walletId, points: 5, earnedPoints: 8 }
  });
  const env = makeEnv(kv);
  const rootToken = await makeToken("root", "super_admin", "root-v1");
  const editorToken = await makeToken("editor", "editor", "editor-v1");

  const anonymous = await worker.fetch(makeRequest("/admin/direct-requests"), env);
  assert.equal(anonymous.status, 401);
  const editorAttempt = await worker.fetch(makeRequest("/admin/direct-requests", "GET", undefined, editorToken), env);
  assert.equal(editorAttempt.status, 403);

  const listed = await worker.fetch(makeRequest("/admin/direct-requests", "GET", undefined, rootToken), env);
  const listedBody = await listed.json();
  assert.equal(listed.status, 200);
  assert.equal(listedBody.requests.length, 1);
  assert.equal(listedBody.requests[0].whatsapp, "19995550123");

  const pinned = await worker.fetch(makeRequest("/admin/direct-requests", "PATCH", {
    id: requestId, action: "pin"
  }, rootToken), env);
  assert.equal(pinned.status, 200);
  assert.equal((await kv.get("direct-request:" + requestId, "json")).pinnedUntil !== null, true);
  assert.equal((await kv.get("direct-wallet:" + walletId, "json")).points, 5, "admin pinning must not charge user points");

  const unpinned = await worker.fetch(makeRequest("/admin/direct-requests", "PATCH", {
    id: requestId, action: "unpin"
  }, rootToken), env);
  assert.equal(unpinned.status, 200);
  assert.equal((await kv.get("direct-request:" + requestId, "json")).pinnedUntil, null);
  assert.equal((await kv.get("direct-wallet:" + walletId, "json")).points, 5, "admin unpinning must not change user points");

  const deleted = await worker.fetch(makeRequest("/admin/direct-requests", "DELETE", {
    id: requestId
  }, rootToken), env);
  assert.equal(deleted.status, 200);
  assert.equal(await kv.get("direct-request:" + requestId), null);

  const audit = await kv.get("audit:latest", "json");
  assert.ok(audit.some(entry => entry.action === "admin_pin_direct_request"));
  assert.ok(audit.some(entry => entry.action === "admin_unpin_direct_request"));
  assert.ok(audit.some(entry => entry.action === "admin_delete_direct_request"));
});


test("manual daily exchange quotes persist to D1 and KV, then refresh the local calculator from D1", async () => {
  const now = new Date().toISOString();
  const quote = (buy, sell) => ({ buy, sell, updatedAt: now });
  const kv = new MemoryKV({
    "user:root": rootUser(),
    "external:yemen-market-rates:v1": {
      schemaVersion: 1,
      source: "سوق محلي تجريبي",
      sourceUrl: "https://example.org/market",
      sourceUpdatedAt: now,
      updatedAt: now,
      markets: {
        sanaa: { name: "صنعاء", rates: { USD: quote(500, 510), SAR: quote(130, 135) } },
        aden: { name: "عدن", rates: { USD: quote(480, 490), SAR: quote(125, 130) } }
      }
    }
  });
  const rows = new Map();
  const DB = {
    prepare(sql) {
      return {
        bind(...values) {
          return {
            async run() {
              if (!sql.startsWith("INSERT INTO daily_market_rates")) throw new Error("Unexpected SQL");
              rows.set(values[0], { data_json: values[6] });
              return { success: true };
            },
            async all() {
              if (!sql.startsWith("SELECT data_json FROM daily_market_rates")) throw new Error("Unexpected SQL");
              const row = rows.get(values[0]);
              return { results: row ? [{ data_json: row.data_json }] : [] };
            }
          };
        }
      };
    }
  };
  const env = makeEnv(kv, { DB });
  const token = await makeToken("root", "super_admin", "root-v1");
  const saved = await worker.fetch(makeRequest("/admin/daily-rates", "POST", {
    rates: [{
      type: "currency",
      name: "الدولار الأمريكي",
      market: "صنعاء",
      quoteSide: "both",
      value: 530,
      unit: "ريال يمني لكل دولار",
      source: "نشرة سوق مؤرخة",
      sourceUrl: "https://example.org/sanaa-rates"
    }]
  }, token), env);
  const savedBody = await saved.json();
  assert.equal(saved.status, 201);
  assert.equal(savedBody.storage.d1, true);
  assert.equal(savedBody.storage.kv, true);
  assert.ok(rows.has("manual"));
  assert.equal(JSON.parse(rows.get("manual").data_json).rates[0].value, 530);

  await kv.delete("community:daily-rates:v1");
  const dailyResponse = await worker.fetch(makeRequest("/api/daily-rates"), env);
  const dailyBody = await dailyResponse.json();
  assert.equal(dailyResponse.status, 200);
  assert.equal(dailyBody.rates[0].name, "الدولار الأمريكي");
  assert.equal(dailyBody.rates[0].market, "صنعاء");
  assert.equal(dailyBody.manualStorage.d1, true);

  const localResponse = await worker.fetch(makeRequest("/api/rates?refresh=manual-test"), env);
  const localBody = await localResponse.json();
  assert.equal(localResponse.status, 200);
  assert.equal(localBody.markets.sanaa.rates.USD.buy, 530);
  assert.equal(localBody.markets.sanaa.rates.USD.sell, 530);
  assert.equal(localBody.markets.aden.rates.USD.buy, 480);
});


test("community reports are persisted and reviewed in D1, including legacy heritage content identifiers", async () => {
 const kv=new MemoryKV({"user:root":rootUser()}),db=new MemoryD1(),env=makeEnv(kv,{DB:db}),token=await makeToken("root","super_admin","root-v1");
 const report=await worker.fetch(makeRequest("/api/community-reports","POST",{targetType:"library",targetId:"hubaish-reference-42",reason:"تصحيح مصدر الكتاب المرجعي"}),env);
 assert.equal(report.status,201,JSON.stringify(await report.clone().json()));
 const payload=await report.json();
 assert.equal(payload.storage,"d1");
 assert.equal(db.reports.size,1);
 const listing=await worker.fetch(makeRequest("/admin/community-reports","GET",undefined,token),env);
 const body=await listing.json();
 assert.equal(body.reports.length,1);
 assert.equal(body.reports[0].targetId,"hubaish-reference-42");
 const reviewed=await worker.fetch(makeRequest("/admin/community-reports","PATCH",{id:payload.id,action:"review"},token),env);
 assert.equal(reviewed.status,200);
 assert.equal(db.reports.get(payload.id).status,"reviewed");
 const closed=await worker.fetch(makeRequest("/admin/community-reports","GET",undefined,token),env);
 assert.equal((await closed.json()).reports.length,0);
});
test("service faults stay pending until review and retain their category and date after approval", async () => {
  const kv = new MemoryKV({ "user:root": rootUser() });
  const env = makeEnv(kv);
  const token = await makeToken("root", "super_admin", "root-v1");
  const payload = {
    type: "service_fault",
    name: "مشارك تجريبي",
    title: "انقطاع كهرباء تجريبي",
    body: "بلاغ اختبار اصطناعي لانقطاع الكهرباء.",
    location: "ربع ظلمة",
    occurredAt: "2026-12-21",
    faultCategory: "electricity",
    publicContact: false,
    publishConsent: true
  };

  const submitted = await worker.fetch(makeRequest("/api/service-faults", "POST", payload), env);
  const created = await submitted.json();
  assert.equal(submitted.status, 201);
  assert.equal(created.status, "pending");
  assert.equal(created.autoPublished, false);

  const pendingFaults = await worker.fetch(makeRequest("/api/service-faults"), env);
  const pendingLostFound = await worker.fetch(makeRequest("/api/lost-found"), env);
  assert.deepEqual((await pendingFaults.json()).submissions, []);
  assert.deepEqual((await pendingLostFound.json()).submissions, []);

  const queueResponse = await worker.fetch(makeRequest("/review/community-submissions", "GET", undefined, token), env);
  const queue = await queueResponse.json();
  const pending = queue.submissions.find(item => item.id === created.id);
  assert.equal(queueResponse.status, 200);
  assert.equal(pending.faultCategory, "electricity");
  assert.equal(pending.occurredAt, "2026-12-21");

  const originalFetch = globalThis.fetch;
  let liveContent = {
    schemaVersion: 1,
    updatedAt: "2026-12-21T00:00:00.000Z",
    landmarks: [], historyEvents: [], subDistrictUpdates: [], subDistricts: [],
    historicalFigures: [], communityLinks: []
  };
  globalThis.fetch = async (url, options = {}) => {
    if (options.method === "PUT") {
      const body = JSON.parse(options.body);
      liveContent = JSON.parse(Buffer.from(body.content, "base64").toString("utf8"));
      return new Response(JSON.stringify({ commit: { sha: "synthetic-service-fault-commit" } }), { status: 200 });
    }
    return new Response(JSON.stringify({
      sha: "synthetic-service-fault-sha",
      content: Buffer.from(JSON.stringify(liveContent)).toString("base64")
    }), { status: 200 });
  };
  let approval;
  try {
    approval = await worker.fetch(makeRequest("/review/community-submissions", "PATCH", {
      id: created.id,
      action: "approve"
    }, token), env);
  } finally {
    globalThis.fetch = originalFetch;
  }
  assert.equal(approval.status, 200);

  const stored = await kv.get("community-published:" + created.id, "json");
  assert.equal(stored.faultCategory, "electricity");
  assert.equal(stored.occurredAt, "2026-12-21");

  const publicFaultResponse = await worker.fetch(makeRequest("/api/service-faults"), env);
  const publicFaults = await publicFaultResponse.json();
  assert.equal(publicFaultResponse.status, 200);
  assert.equal(publicFaults.submissions.length, 1);
  assert.equal(publicFaults.submissions[0].faultCategory, "electricity");
  assert.equal(publicFaults.submissions[0].occurredAt, "2026-12-21");
  const publicLostFound = await worker.fetch(makeRequest("/api/lost-found"), env);
  assert.deepEqual((await publicLostFound.json()).submissions, []);
});

test("direct request public feed stays HTTP 200 when KV.list is over quota and returns a degradation signal", async () => {
  const kv=new MemoryKV({},true);
  const env=makeEnv(kv,{DB:{prepare(){return {bind(){return {
    async all(){return {results:[]}},
    async run(){return {success:true,meta:{changes:1}}}
  }}}}}});
  const response=await worker.fetch(makeRequest("/api/direct-requests"),env);
  const body=await response.json();
  assert.equal(response.status,200);
  assert.deepEqual(body.requests,[]);
  assert.equal(body.listDegraded,true);
  assert.equal(body.listIssue,"KV_LIST_FAILED");
  assert.equal(kv.listCalls,1);
});
