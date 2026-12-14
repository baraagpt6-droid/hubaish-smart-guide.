import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

class MemoryKV {
  constructor() { this.values = new Map(); }
  async get(key, type) { const value=this.values.get(key); if(value===undefined)return null; return type==="json"?JSON.parse(value):value; }
  async put(key, value) { this.values.set(key,String(value)); }
  async delete(key) { this.values.delete(key); }
  async list({prefix=""}={}) { return {keys:[...this.values.keys()].filter(key=>key.startsWith(prefix)).map(name=>({name})),list_complete:true}; }
}
class MemoryD1 {
  constructor() { this.users=new Map(); this.sessions=new Map(); this.shops=new Map(); this.products=new Map(); this.discounts=new Map(); this.media=new Map(); this.favorites=new Map(); }
  prepare(sql) {
    const db=this;
    return { bind(...params) {
      return {
        async first() {
          if(sql.includes("FROM account_users WHERE email")) return [...db.users.values()].find(row=>row.email===params[0])||null;
          if(sql.includes("FROM account_users WHERE id")) return db.users.get(params[0])||null;
          if(sql.includes("FROM account_sessions s JOIN account_users")) {
            const session=db.sessions.get(params[0]), user=db.users.get(params[1]);
            return session&&user?{...session,...user}:null;
          }
          if(sql.includes("FROM seller_shops WHERE seller_id")) return [...db.shops.values()].find(row=>row.seller_id===params[0])||null;
          if(sql.includes("FROM seller_shops WHERE id=? AND seller_id")) return db.shops.has(params[0])&&db.shops.get(params[0]).seller_id===params[1]?db.shops.get(params[0]):null;
          if(sql.includes("FROM seller_products WHERE id=? AND seller_id")) return db.products.get(params[0])?.seller_id===params[1]?db.products.get(params[0]):null;
          if(sql.includes("FROM seller_shops WHERE id=? AND status='approved'")) return db.shops.get(params[0])?.status==="approved"?db.shops.get(params[0]):null;
          if(sql.includes("FROM account_media WHERE id")) return db.media.get(params[0])||null;
          return null;
        },
        async all() {
          if(sql.includes("FROM seller_shops WHERE status='approved'")) return {results:[...db.shops.values()].filter(x=>x.status==="approved")};
          if(sql.includes("FROM seller_products")) return {results:[...db.products.values()]};
          if(sql.includes("FROM seller_discounts")) return {results:[...db.discounts.values()]};
          if(sql.includes("FROM account_media")) return {results:[...db.media.values()]};
          if(sql.includes("FROM account_favorites")) return {results:[...db.favorites.values()].filter(x=>x.user_id===params[0])};
          return {results:[]};
        },
        async run() {
          if(sql.startsWith("INSERT INTO account_users")) {
            const [id,email,display_name,role,created_at,updated_at]=params;
            if([...db.users.values()].some(x=>x.email===email)) return {meta:{changes:0}};
            db.users.set(id,{id,email,display_name,role,email_verified:1,status:"active",created_at,updated_at,password_salt:null,password_hash:null,hash_iterations:120000});
            return {meta:{changes:1}};
          }
          if(sql.startsWith("INSERT INTO account_sessions")) {
            const [id,user_id,token_hash,created_at,expires_at]=params;
            db.sessions.set(id,{id,user_id,token_hash,created_at,expires_at,revoked_at:null});
            return {meta:{changes:1}};
          }
          if(sql.startsWith("UPDATE account_sessions SET revoked_at")) {
            const row=db.sessions.get(params[1]); if(row)row.revoked_at=params[0];
            return {meta:{changes:row?1:0}};
          }
          if(sql.startsWith("UPDATE account_users SET password_salt")) {
            const row=[...db.users.values()].find(x=>x.email===params[4]&&x.status==="active");
            if(row){row.password_salt=params[0];row.password_hash=params[1];row.hash_iterations=params[2];row.updated_at=params[3];}
            return {meta:{changes:row?1:0}};
          }
          if(sql.startsWith("INSERT INTO account_favorites")) {
            const [user_id,item_id,item_type,item_json,created_at,updated_at]=params;
            db.favorites.set(user_id+":"+item_id+":"+item_type,{user_id,item_id,item_type,item_json,created_at,updated_at});
            return {meta:{changes:1}};
          }
          if(sql.startsWith("INSERT INTO seller_shops")) {
            const [id,seller_id,name,category,description,uzlah_name,maps_url,contact,images_json,created_at,updated_at]=params;
            db.shops.set(id,{id,seller_id,name,category,description,uzlah_name,maps_url,contact,images_json,status:"pending",is_verified:0,created_at,updated_at});
            return {meta:{changes:1}};
          }
          if(sql.startsWith("INSERT INTO seller_products")) {
            const [id,shop_id,seller_id,title,description,category,price,currency,image_ids_json,status,created_at,updated_at]=params;
            db.products.set(id,{id,shop_id,seller_id,title,description,category,price,currency,image_ids_json,status,created_at,updated_at});
            return {meta:{changes:1}};
          }
          if(sql.startsWith("INSERT INTO seller_discounts")) {
            const [id,product_id,seller_id,title,percent,valid_from,valid_until,status,created_at,updated_at]=params;
            db.discounts.set(id,{id,product_id,seller_id,title,percent,valid_from,valid_until,status,created_at,updated_at});
            return {meta:{changes:1}};
          }
          if(sql.startsWith("INSERT INTO account_media")) {
            const [id,owner_id,media_type,mime_type,byte_size,status,kv_key,metadata_json,created_at]=params;
            db.media.set(id,{id,owner_id,media_type,mime_type,byte_size,status,kv_key,metadata_json,created_at});
            return {meta:{changes:1}};
          }
          return {meta:{changes:0}};
        }
      };
    }};
  }
}
const makeEnv = (extra={}) => ({ ADMINS:new MemoryKV(), DB:new MemoryD1(), SESSION_SECRET:"test-session-secret-more-than-32-characters-long", GITHUB_TOKEN:"test-token", ...extra });
const request = (path, method="GET", body, origin="https://localhost", token="") => new Request("https://worker.test"+path,{
  method, headers:{Origin:origin, ...(body!==undefined?{"Content-Type":"application/json"}:{}), ...(token?{Authorization:"Bearer "+token}:{})},
  ...(body!==undefined?{body:JSON.stringify(body)}:{})
});
async function register(e,role="buyer",email="person@example.com") {
  const start=await worker.fetch(request("/identity/auth/otp/start","POST",{email,purpose:"register",role,displayName:"Test User"}),e);
  assert.equal(start.status,200,JSON.stringify(await start.clone().json()));
  const code=(await start.json()).debugCode;
  assert.match(code,/^\d{6}$/);
  const verified=await worker.fetch(request("/identity/auth/otp/verify","POST",{email,purpose:"register",code}),e);
  assert.equal(verified.status,200);
  return verified.json();
}

test("identity config keeps visitors anonymous and reports missing providers honestly",async()=>{
  const response=await worker.fetch(request("/identity/config"),makeEnv());
  assert.equal(response.status,200);
  const data=await response.json();
  assert.equal(data.emailEnabled,false);
  assert.equal(data.googleEnabled,false);
  assert.deepEqual(data.roles,["visitor","buyer","seller","super_admin","editor"]);
});
test("production OTP refuses to issue a code when no real email provider is configured",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const response=await worker.fetch(request("/identity/auth/otp/start","POST",{email:"person@example.com",purpose:"register",role:"buyer",displayName:"Test"},"https://baraagpt6-droid.github.io"),e);
  assert.equal(response.status,503);
  assert.equal(e.ADMINS.values.size,0);
});
test("local OTP debug code is restricted to localhost and creates a real D1 account session",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const result=await register(e);
  assert.equal(result.user.role,"buyer");
  assert.equal(result.user.emailVerified,true);
  assert.ok(result.token);
  const me=await worker.fetch(request("/identity/me","GET",undefined,"https://localhost",result.token),e);
  assert.equal(me.status,200);
  assert.equal((await me.json()).user.email,"person@example.com");
  const logout=await worker.fetch(request("/identity/logout","POST",{},"https://localhost",result.token),e);
  assert.equal(logout.status,200);
  const after=await worker.fetch(request("/identity/me","GET",undefined,"https://localhost",result.token),e);
  assert.equal(after.status,401);
});
test("different email addresses receive independent OTP rate keys in the same KV namespace",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const first=await worker.fetch(request("/identity/auth/otp/start","POST",{email:"one@example.com",purpose:"register",role:"buyer",displayName:"One"}),e);
  const second=await worker.fetch(request("/identity/auth/otp/start","POST",{email:"two@example.com",purpose:"register",role:"seller",displayName:"Two"}),e);
  assert.equal(first.status,200,JSON.stringify(await first.clone().json()));
  assert.equal(second.status,200,JSON.stringify(await second.clone().json()));
  assert.notEqual((await first.json()).debugCode,(await second.json()).debugCode);
});
test("local OTP code is never returned to an internet origin",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const response=await worker.fetch(request("/identity/auth/otp/start","POST",{email:"person@example.com",purpose:"register",role:"buyer",displayName:"Test"},"https://baraagpt6-droid.github.io"),e);
  assert.equal(response.status,503);
  assert.equal(e.ADMINS.values.size,0);
});
test("Google sign-in cannot accept an unverified token when no client id is configured",async()=>{
  const response=await worker.fetch(request("/identity/auth/google","POST",{idToken:"not-a-token"}),makeEnv());
  assert.equal(response.status,503);
});
test("account routes never grant a user moderation access without an admin session",async()=>{
  const response=await worker.fetch(request("/identity/admin/review"),makeEnv());
  assert.equal(response.status,401);
});
test("OTP password recovery stores a PBKDF2 hash and permits only the new password",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),email="password-reset@example.com";
  await register(e,"buyer",email);
  const started=await worker.fetch(request("/identity/auth/otp/start","POST",{email,purpose:"reset"}),e);
  assert.equal(started.status,200);
  const code=(await started.json()).debugCode;
  const verified=await worker.fetch(request("/identity/auth/otp/verify","POST",{email,purpose:"reset",code}),e);
  assert.equal(verified.status,200);
  const reset=await worker.fetch(request("/identity/auth/password/reset","POST",{resetToken:(await verified.json()).resetToken,password:"LocalTestPassword!2026"}),e);
  assert.equal(reset.status,200);
  const user=await [...e.DB.users.values()].find(row=>row.email===email);
  assert.ok(user.password_hash.length>=40);
  assert.equal((await worker.fetch(request("/identity/auth/password/login","POST",{email,password:"LocalTestPassword!2026"}),e)).status,200);
  assert.equal((await worker.fetch(request("/identity/auth/password/login","POST",{email,password:"IncorrectPassword!"}),e)).status,401);
});
test("session signatures reject a tampered account token",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),session=await register(e);
  const tampered=session.token.slice(0,-1)+(session.token.endsWith("A")?"B":"A");
  assert.equal((await worker.fetch(request("/identity/me","GET",undefined,"https://localhost",tampered),e)).status,401);
});
test("approved-only public shop endpoint does not reveal pending seller shops",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const seller=await register(e,"seller","seller@example.com");
  const shop=await worker.fetch(request("/identity/seller/shop","POST",{name:"Test Shop",uzlahName:"عزلة تجريبية",mapsUrl:"https://maps.google.com/?q=Hubaish"},"https://localhost",seller.token),e);
  assert.equal(shop.status,201);
  assert.equal((await shop.json()).status,"pending");
  const publicList=await worker.fetch(request("/identity/public/shops"),e);
  assert.equal(publicList.status,200);
  assert.deepEqual((await publicList.json()).shops,[]);
});
test("seller profile stores category and description and publishes only after approval",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const seller=await register(e,"seller","shop-profile@example.com");
  const saved=await worker.fetch(request("/identity/seller/shop","POST",{
    name:"متجر تجريبي",category:"honey",description:"متجر محلي لاختبار دورة الاعتماد.",
    uzlahName:"شباع",mapsUrl:"https://maps.google.com/?q=Hubaish",
    contact:"+967700000000",images:[]
  },"https://localhost",seller.token),e);
  assert.equal(saved.status,201);
  const shop=(await saved.json());
  const draft=e.DB.shops.get(shop.id);
  assert.equal(draft.category,"honey");
  assert.equal(draft.description,"متجر محلي لاختبار دورة الاعتماد.");
  assert.equal(draft.status,"pending");
  const privateRead=await worker.fetch(request("/identity/seller/shop","GET",undefined,"https://localhost",seller.token),e);
  const privateShop=(await privateRead.json()).shop;
  assert.equal(privateShop.category,"honey");
  assert.equal(privateShop.description,"متجر محلي لاختبار دورة الاعتماد.");
  assert.deepEqual((await (await worker.fetch(request("/identity/public/shops"),e)).json()).shops,[]);
  draft.status="approved";
  draft.is_verified=1;
  const publicList=(await (await worker.fetch(request("/identity/public/shops"),e)).json()).shops;
  assert.equal(publicList.length,1);
  assert.equal(publicList[0].category,"honey");
  assert.equal(publicList[0].description,"متجر محلي لاختبار دورة الاعتماد.");
  const publicDetail=await worker.fetch(request("/identity/public/shop?id="+encodeURIComponent(shop.id)),e);
  assert.equal(publicDetail.status,200);
  const detail=(await publicDetail.json()).shop;
  assert.equal(detail.category,"honey");
  assert.equal(detail.description,"متجر محلي لاختبار دورة الاعتماد.");
  assert.equal(detail.verified,true);
  const discounts=await worker.fetch(request("/identity/seller/discounts","GET",undefined,"https://localhost",seller.token),e);
  assert.equal(discounts.status,200);
  assert.deepEqual((await discounts.json()).discounts,[]);
});

test("buyer session synchronizes favorites and cannot call seller dashboard",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),buyer=await register(e);
  const save=await worker.fetch(request("/identity/buyer/favorites","POST",{id:"heritage-place-1",type:"place",item:{title:"Hubaish"}}, "https://localhost",buyer.token),e);
  assert.equal(save.status,200);
  const list=await worker.fetch(request("/identity/buyer/favorites","GET",undefined,"https://localhost",buyer.token),e);
  assert.equal((await list.json()).favorites.length,1);
  const seller=await worker.fetch(request("/identity/seller/shop","GET",undefined,"https://localhost",buyer.token),e);
  assert.equal(seller.status,403);
});
test("image upload enforces compression and keeps records pending",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),buyer=await register(e);
  const tooLarge="data:image/png;base64,"+"A".repeat(300000);
  const large=await worker.fetch(request("/identity/media","POST",{mimeType:"image/png",dataUrl:tooLarge,mediaType:"tourism"},"https://localhost",buyer.token),e);
  assert.equal(large.status,413);
  const ok=await worker.fetch(request("/identity/media","POST",{mimeType:"image/png",dataUrl:"data:image/png;base64,iVBORw0KGgo=",mediaType:"tourism",title:"Photo test",uzlahName:"قيد التحقق"},"https://localhost",buyer.token),e);
  assert.equal(ok.status,201);
  assert.equal((await ok.json()).status,"pending");
});
