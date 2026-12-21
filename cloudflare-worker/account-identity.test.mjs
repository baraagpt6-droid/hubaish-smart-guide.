import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";
import { handleIdentityRoute } from "./account-identity.js";

class MemoryKV {
  constructor() { this.values = new Map(); }
  async get(key, type) { const value=this.values.get(key); if(value===undefined)return null; return type==="json"?JSON.parse(value):value; }
  async put(key, value) { this.values.set(key,String(value)); }
  async delete(key) { this.values.delete(key); }
  async list({prefix=""}={}) { return {keys:[...this.values.keys()].filter(key=>key.startsWith(prefix)).map(name=>({name})),list_complete:true}; }
}
class MemoryD1 {
  constructor() { this.users=new Map(); this.sessions=new Map(); this.shops=new Map(); this.shopProfileReviews=new Map(); this.products=new Map(); this.discounts=new Map(); this.media=new Map(); this.mediaDirectory=new Map(); this.blocks=new Map(); this.favorites=new Map(); this.userBlocks=new Map(); this.ugcConsents=new Map(); }
  prepare(sql) {
    const db=this;
    return { bind(...params) {
      return {
        async first() {
          if(sql.includes("FROM account_users WHERE email")) return [...db.users.values()].find(row=>row.email===params[0])||null;
          if(sql.includes("FROM account_users WHERE id")) return db.users.get(params[0])||null;
          if(sql.includes("FROM account_ugc_consents WHERE user_id=?")) return db.ugcConsents.get(params[0])||null;
          if(sql.includes("FROM account_sessions s JOIN account_users")) {
            const session=db.sessions.get(params[0]), user=db.users.get(params[1]);
            return session&&user?{...session,...user}:null;
          }
          if(sql.includes("FROM seller_shop_profile_reviews WHERE shop_id=")) return [...db.shopProfileReviews.values()].find(row=>row.shop_id===params[0]&&row.status==="pending")||null;
          if(sql.includes("FROM seller_shop_profile_reviews WHERE id=")) return db.shopProfileReviews.get(params[0])?.status==="pending"?db.shopProfileReviews.get(params[0]):null;
          if(sql.includes("FROM media_directory_requests WHERE url=")) return [...db.mediaDirectory.values()].find(row=>row.url===params[0]&&["pending","approved"].includes(row.status))||null;
          if(sql.includes("FROM media_directory_requests WHERE id=")) return db.mediaDirectory.get(params[0])||null;
          if(sql.includes("COUNT(*) AS total")) return {total:0};
          if(sql.includes("FROM account_media WHERE id=? AND owner_id=?")) return [...db.media.values()].find(row=>row.id===params[0]&&row.owner_id===params[1]&&row.status==="pending")||null;
          if(sql.includes("FROM seller_shops WHERE seller_id")) return [...db.shops.values()].find(row=>row.seller_id===params[0])||null;
          if(sql.includes("FROM seller_shops WHERE id=? AND seller_id")) return db.shops.has(params[0])&&db.shops.get(params[0]).seller_id===params[1]?db.shops.get(params[0]):null;
          if(sql.includes("FROM seller_products WHERE id=? AND seller_id")) return db.products.get(params[0])?.seller_id===params[1]?db.products.get(params[0]):null;
          if(sql.includes("FROM seller_shops WHERE id=? AND status='approved'")) return db.shops.get(params[0])?.status==="approved"?db.shops.get(params[0]):null;
          if(sql.includes("FROM account_media WHERE id")) return db.media.get(params[0])||null;
          return null;
        },
        async all() {
          if(sql.includes("FROM account_sessions WHERE user_id")) return {results:[...db.sessions.values()].filter(x=>x.user_id===params[0])};
          if(sql.includes("FROM account_media WHERE owner_id")) return {results:[...db.media.values()].filter(x=>x.owner_id===params[0])};
          if(sql.includes("FROM seller_shop_profile_reviews")) return {results:[...db.shopProfileReviews.values()].filter(x=>x.status==="pending")};
          if(sql.includes("FROM account_content_blocks")) return {results:[...db.blocks.values()].filter(x=>x.user_id===params[0])};
          if(sql.includes("FROM account_user_blocks b INNER JOIN account_users")) return {results:[...db.userBlocks.values()].filter(x=>x.blocker_user_id===params[0]).map(row=>({blocked_user_id:row.blocked_user_id,created_at:row.created_at,display_name:db.users.get(row.blocked_user_id)?.display_name||""}))};
          if(sql.includes("FROM account_user_blocks WHERE blocker_user_id=?")) return {results:[...db.userBlocks.values()].filter(x=>x.blocker_user_id===params[0])};
          if(sql.includes("FROM media_directory_requests")) {
            let rows=[...db.mediaDirectory.values()];
            if(sql.includes("owner_id=?")) rows=rows.filter(x=>x.owner_id===params[0]);
            if(sql.includes("status='pending'")) rows=rows.filter(x=>x.status==="pending");
            if(sql.includes("status='approved'")) rows=rows.filter(x=>x.status==="approved");
            return {results:rows};
          }
          if(sql.includes("FROM seller_shops WHERE status='approved'")) return {results:[...db.shops.values()].filter(x=>x.status==="approved")};
          if(sql.includes("FROM seller_products")) return {results:[...db.products.values()]};
          if(sql.includes("FROM seller_discounts")) return {results:[...db.discounts.values()]};
          if(sql.includes("FROM account_media")) return {results:[...db.media.values()]};
          if(sql.includes("FROM account_favorites")) return {results:[...db.favorites.values()].filter(x=>x.user_id===params[0])};
          return {results:[]};
        },
        async run() {
          if(sql.includes("INSERT INTO submission_cooldowns")) return {meta:{changes:1}};
          if(sql.startsWith("INSERT INTO account_users")) {
            if(sql.includes(",'buyer',0,'active'")){
              const [id,email,display_name,created_at,updated_at]=params;
              if([...db.users.values()].some(x=>x.email===email)) return {meta:{changes:0}};
              db.users.set(id,{id,email,display_name,role:"buyer",email_verified:0,status:"active",created_at,updated_at,password_salt:null,password_hash:null,hash_iterations:120000,google_subject:null});
              return {meta:{changes:1}};
            }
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
            if(sql.includes("user_id=?")) {
              let changes=0; for(const row of db.sessions.values())if(row.user_id===params[1]&&!row.revoked_at){row.revoked_at=params[0];changes++;}
              return {meta:{changes}};
            }
            const row=db.sessions.get(params[1]); if(row)row.revoked_at=params[0];
            return {meta:{changes:row?1:0}};
          }
          if(sql.startsWith("DELETE FROM account_users")) {
            const [id,email]=params,row=db.users.get(id);
            if(!row||row.email!==email)return {meta:{changes:0}};
            db.users.delete(id);
            for(const [key,value] of db.sessions)if(value.user_id===id)db.sessions.delete(key);
            for(const [key,value] of db.shops)if(value.seller_id===id)db.shops.delete(key);
            for(const [key,value] of db.products)if(value.seller_id===id)db.products.delete(key);
            for(const [key,value] of db.discounts)if(value.seller_id===id)db.discounts.delete(key);
            for(const [key,value] of db.media)if(value.owner_id===id)db.media.delete(key);
            for(const [key,value] of db.mediaDirectory)if(value.owner_id===id)db.mediaDirectory.delete(key);
            for(const [key,value] of db.favorites)if(value.user_id===id)db.favorites.delete(key);
            for(const [key,value] of db.blocks)if(value.user_id===id)db.blocks.delete(key);
            for(const [key,value] of db.userBlocks)if(value.blocker_user_id===id||value.blocked_user_id===id)db.userBlocks.delete(key);
            db.ugcConsents.delete(id);
            return {meta:{changes:1}};
          }
          if(sql.startsWith("UPDATE account_users SET role='seller'")) {
            const row=db.users.get(params[1]); if(!row||row.role!=="buyer"||row.status!=="active")return {meta:{changes:0}};
            row.role="seller";row.updated_at=params[0];return {meta:{changes:1}};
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
          if(sql.startsWith("INSERT INTO account_content_blocks")) {
            const [user_id,content_type,content_id,created_at]=params,key=user_id+":"+content_type+":"+content_id;
            db.blocks.set(key,{user_id,content_type,content_id,created_at});return {meta:{changes:1}};
          }
          if(sql.startsWith("DELETE FROM account_content_blocks")) {
            const key=params[0]+":"+params[1]+":"+params[2];return {meta:{changes:db.blocks.delete(key)?1:0}};
          }
          if(sql.startsWith("INSERT INTO account_user_blocks")) {
            const [blocker_user_id,blocked_user_id,created_at]=params,key=blocker_user_id+":"+blocked_user_id;
            const existed=db.userBlocks.has(key);db.userBlocks.set(key,{blocker_user_id,blocked_user_id,created_at});return {meta:{changes:existed?0:1}};
          }
          if(sql.startsWith("DELETE FROM account_user_blocks")) {
            const key=params[0]+":"+params[1];return {meta:{changes:db.userBlocks.delete(key)?1:0}};
          }
          if(sql.startsWith("INSERT INTO account_ugc_consents")) {
            const [user_id,terms_version,accepted_at,accepted_client_version,accepted_client_code]=params;
            db.ugcConsents.set(user_id,{user_id,terms_version,accepted_at,accepted_client_version,accepted_client_code});return {meta:{changes:1}};
          }
          if(sql.startsWith("INSERT INTO media_directory_requests")) {
            const [id,owner_id,media_id,display_name,topic,platform,url,kind,created_at,consented_at]=params;
            db.mediaDirectory.set(id,{id,owner_id,media_id,display_name,topic,platform,url,kind,status:"pending",created_at,consented_at,publish_consent:1});
            return {meta:{changes:1}};
          }
          if(sql.startsWith("UPDATE media_directory_requests SET status=")) {
            const row=db.mediaDirectory.get(params[3]);if(row)Object.assign(row,{status:params[0],reviewed_at:params[1],reviewed_by:params[2]});
            return {meta:{changes:row?1:0}};
          }
          if(sql.startsWith("UPDATE account_media SET status=")) {
            const row=db.media.get(params[3]);if(row)Object.assign(row,{status:params[0],reviewed_at:params[1],reviewed_by:params[2]});
            return {meta:{changes:row?1:0}};
          }
          if(sql.startsWith("INSERT INTO seller_shop_profile_reviews")) {
            const [id,shop_id,seller_id,proposed_json,created_at]=params;
            db.shopProfileReviews.set(id,{id,shop_id,seller_id,proposed_json,status:"pending",created_at,reviewed_at:null,reviewed_by:null});
            return {meta:{changes:1}};
          }
          if(sql.startsWith("UPDATE seller_shop_profile_reviews SET proposed_json")) {
            const row=db.shopProfileReviews.get(params[2]);if(row){row.proposed_json=params[0];row.created_at=params[1];}
            return {meta:{changes:row?1:0}};
          }
          if(sql.startsWith("UPDATE seller_shop_profile_reviews SET status=")) {
            const row=db.shopProfileReviews.get(params[3]);if(row){row.status=params[0];row.reviewed_at=params[1];row.reviewed_by=params[2];}
            return {meta:{changes:row?1:0}};
          }
          if(sql.startsWith("UPDATE seller_shops SET category=")) {
            const row=db.shops.get(params[5]);if(row){row.category=params[0];row.description=params[1];row.maps_url=params[2];row.images_json=params[3];row.updated_at=params[4];}
            return {meta:{changes:row?1:0}};
          }
          if(sql.startsWith("UPDATE seller_shops SET name=")) {
            const isReview = sql.includes("social_links_json");
            const idIndex = isReview ? 10 : 11;
            const row=db.shops.get(params[idIndex]);
            if(row){
              Object.assign(row,{
                name:params[0],category:params[1],description:params[2],uzlah_name:params[3],
                maps_url:params[4],contact:params[5],images_json:params[6],
                ...(isReview?{contacts_json:params[7],social_links_json:params[8],updated_at:params[9]}:
                  {contacts_json:params[7],social_links_json:params[8],status:params[9],updated_at:params[10]})
              });
            }
            return {meta:{changes:row?1:0}};
          }
          if(sql.startsWith("INSERT INTO seller_shops")) {
            const [id,seller_id,name,category,description,uzlah_name,maps_url,contact,images_json,contacts_json,social_links_json,created_at,updated_at]=params;
            db.shops.set(id,{id,seller_id,name,category,description,uzlah_name,maps_url,contact,images_json,contacts_json,social_links_json,status:"pending",is_verified:0,created_at,updated_at});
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

test("OTP email HTML forces Arabic RTL paragraph punctuation with right-to-left marks",async()=>{
  const originalFetch=globalThis.fetch;
  let sentHtml="";
  globalThis.fetch=async(_url,options)=>{
    const payload=JSON.parse(options.body);
    sentHtml=payload.html;
    return new Response(JSON.stringify({messageId:"unit-test-only"}),{status:201,headers:{"Content-Type":"application/json"}});
  };
  try{
    const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true",RESEND_API_KEY:"unit-test-provider-key",AUTH_EMAIL_FROM:"accounts@example.test"});
    const response=await worker.fetch(request("/identity/auth/otp/start","POST",{
      email:"rtl-template@example.test",purpose:"register",role:"buyer",displayName:"RTL Template"
    }),e);
    assert.equal(response.status,200);
    assert.match(sentHtml,/<html lang="ar" dir="rtl">/);
    assert.match(sentHtml,/direction:rtl;unicode-bidi:embed;text-align:right/);
    assert.match(sentHtml,/لا تشارك هذا الرمز مع أي شخص\.&rlm;<\/p>/);
    assert.match(sentHtml,/فتجاهل الرسالة\.&rlm;<\/p>/);
  }finally{globalThis.fetch=originalFetch;}
});
test("identity config keeps visitors anonymous and reports missing providers honestly",async()=>{
  const response=await worker.fetch(request("/identity/config"),makeEnv());
  assert.equal(response.status,200);
  const data=await response.json();
  assert.equal(data.emailEnabled,false);
  assert.equal(data.googleEnabled,false);
  assert.deepEqual(data.roles,["visitor","buyer","seller","super_admin","editor"]);
});
test("the published /api/identity aliases support config, OTP, session restore and logout",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const configPreflight=await worker.fetch(request("/api/identity/config","OPTIONS",undefined,"http://localhost"),e);
  assert.equal(configPreflight.status,204);
  assert.equal(configPreflight.headers.get("Access-Control-Allow-Origin"),"http://localhost");
  assert.match(configPreflight.headers.get("Access-Control-Allow-Headers"),/Authorization/i);
  const config=await worker.fetch(request("/api/identity/config"),e);
  assert.equal(config.status,200);
  assert.equal((await config.json()).localTestModeAvailable,true);
  const email="api-alias@example.com";
  const start=await worker.fetch(request("/api/identity/auth/otp/start","POST",{email,purpose:"register",role:"buyer",displayName:"API Alias"}),e);
  assert.equal(start.status,200,JSON.stringify(await start.clone().json()));
  const startData=await start.json();
  assert.match(startData.debugCode,/^[0-9]{6}$/);
  const verified=await worker.fetch(request("/api/identity/auth/otp/verify","POST",{email,purpose:"register",code:startData.debugCode}),e);
  assert.equal(verified.status,200);
  const session=await verified.json();
  const me=await worker.fetch(request("/api/identity/me","GET",undefined,"https://localhost",session.token),e);
  assert.equal(me.status,200);
  assert.equal((await me.json()).user.email,email);
  const logout=await worker.fetch(request("/api/identity/logout","POST",{},"https://localhost",session.token),e);
  assert.equal(logout.status,200);
  const revoked=await worker.fetch(request("/api/identity/me","GET",undefined,"https://localhost",session.token),e);
  assert.equal(revoked.status,401);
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
  const shop=await worker.fetch(request("/identity/seller/shop","POST",{name:"Test Shop",uzlahName:"عزلة تجريبية",mapsUrl:"https://maps.google.com/?q=Hubaish",publishConsent:true},"https://localhost",seller.token),e);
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
    contact:"+967700000000",images:[],publishConsent:true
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

test("seller shop stores validated department phones and Facebook, Instagram and WhatsApp channel links",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const seller=await register(e,"seller","shop-contacts@example.com");
  const invalid=await worker.fetch(request("/identity/seller/shop","POST",{
    name:"متجر تواصل",category:"phones",description:"اختبار روابط المتجر",
    uzlahName:"إب",contact:"771555755",images:[],publishConsent:true,
    contacts:[{key:"customer_service",label:"خدمة العملاء",phone:"771555755"}],
    socialLinks:[{platform:"facebook",url:"https://evil.example/profile"}]
  },"https://localhost",seller.token),e);
  assert.equal(invalid.status,400,"unapproved social hosts must be rejected");
  assert.equal(e.DB.shops.size,0,"invalid public links must not create a shop");

  const contacts=[
    {key:"customer_service",label:"خدمة العملاء",phone:"771555755"},
    {key:"inquiries",label:"الاستعلامات",phone:"733300581"},
    {key:"mobiles",label:"الجوالات",phone:"783300581"},
    {key:"accessories",label:"الإكسسوارات",phone:"711596785"},
    {key:"solar_energy",label:"الطاقة الشمسية",phone:"773334916"}
  ];
  const socialLinks=[
    {platform:"facebook",url:"https://www.facebook.com/share/1MbFhgbUH8/?mibextid=wwXIfr"},
    {platform:"instagram",url:"https://www.instagram.com/alzo.q"},
    {platform:"whatsapp",url:"https://whatsapp.com/channel/0029VbC9ChcAojYoWfHJZ91y"}
  ];
  const saved=await worker.fetch(request("/identity/seller/shop","POST",{
    name:"الزوقري للهواتف الذكية والطاقة",category:"phones",
    description:"إب · خبرة 12 عاماً",uzlahName:"إب",
    contact:"771555755",contacts,socialLinks,images:[],publishConsent:true
  },"https://localhost",seller.token),e);
  assert.equal(saved.status,201,JSON.stringify(await saved.clone().json()));
  const savedData=await saved.json();
  const shop=e.DB.shops.get(savedData.id);
  assert.equal(shop.status,"pending");
  assert.deepEqual(JSON.parse(shop.contacts_json),contacts);
  assert.equal(JSON.parse(shop.social_links_json).length,3);

  const privateRead=await worker.fetch(request("/identity/seller/shop","GET",undefined,"https://localhost",seller.token),e);
  const privateShop=(await privateRead.json()).shop;
  assert.equal(privateShop.contacts.length,5);
  assert.equal(privateShop.socialLinks.length,3);
  shop.status="approved";

  const publicResponse=await worker.fetch(request("/identity/public/shops"),e);
  assert.equal(publicResponse.status,200);
  const publicShop=(await publicResponse.json()).shops[0];
  assert.equal(publicShop.contact,"771555755","the legacy contact remains visible to 1.0.421 clients");
  assert.equal(publicShop.contacts.length,5);
  assert.equal(publicShop.socialLinks.length,3);
  const detail=await worker.fetch(request("/identity/public/shop?id="+encodeURIComponent(savedData.id)),e);
  assert.equal(detail.status,200);
  assert.equal((await detail.json()).shop.socialLinks[2].platform,"whatsapp");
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


test("OTP normalizes email and stores only an HMAC digest, never the six-digit code",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const started=await worker.fetch(request("/identity/auth/otp/start","POST",{email:"  Person@Example.COM ",purpose:"register",role:"buyer",displayName:"Person"}),e);
  assert.equal(started.status,200);
  const body=await started.json();
  assert.match(body.debugCode,/^[0-9]{6}$/);
  const otpEntry=[...e.ADMINS.values.entries()].find(([key])=>key.startsWith("identity:otp:v1:register:"));
  assert.ok(otpEntry);
  const [key,raw]=otpEntry;
  const record=JSON.parse(raw);
  assert.equal(record.email,"person@example.com");
  assert.equal(record.codeHash.length,43);
  assert.equal(raw.includes(body.debugCode),false);
  assert.ok(key.startsWith("identity:otp:v1:register:"));
});

test("fifth incorrect OTP attempt invalidates the code and reports the attempt limit",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),email="attempt-limit@example.com";
  const started=await worker.fetch(request("/identity/auth/otp/start","POST",{email,purpose:"register",role:"buyer",displayName:"Test"}),e);
  const key=[...e.ADMINS.values.keys()].find(value=>value.startsWith("identity:otp:v1:register:"));
  assert.ok(key);
  for(let attempt=1;attempt<=5;attempt++){
    const response=await worker.fetch(request("/identity/auth/otp/verify","POST",{email,purpose:"register",code:"999999"}),e);
    assert.equal(response.status,attempt===5?429:401);
  }
  assert.equal(e.ADMINS.values.has(key),false);
  const retry=await worker.fetch(request("/identity/auth/otp/verify","POST",{email,purpose:"register",code:(await started.json()).debugCode}),e);
  assert.equal(retry.status,410);
});

test("expired OTP records are deleted and cannot create a user session",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),email="expired@example.com";
  const started=await worker.fetch(request("/identity/auth/otp/start","POST",{email,purpose:"register",role:"buyer",displayName:"Test"}),e);
  const body=await started.json();
  const entry=[...e.ADMINS.values.entries()].find(([key])=>key.startsWith("identity:otp:v1:register:"));
  assert.ok(entry);
  const [key,raw]=entry,record=JSON.parse(raw);
  record.expiresAt=Date.now()-1;
  e.ADMINS.values.set(key,JSON.stringify(record));
  const verify=await worker.fetch(request("/identity/auth/otp/verify","POST",{email,purpose:"register",code:body.debugCode}),e);
  assert.equal(verify.status,410);
  assert.equal(e.ADMINS.values.has(key),false);
  assert.equal(e.DB.users.size,0);
});

test("OTP cooldown is enforced by KV and exposes a 60-second Retry-After header",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),email="cooldown@example.com";
  const first=await worker.fetch(request("/identity/auth/otp/start","POST",{email,purpose:"register",role:"buyer",displayName:"Test"}),e);
  assert.equal(first.status,200);
  const second=await worker.fetch(request("/identity/auth/otp/start","POST",{email,purpose:"register",role:"buyer",displayName:"Test"}),e);
  assert.equal(second.status,429);
  assert.equal(second.headers.get("Retry-After"),"60");
});

test("verified sessions are stored in KV, survive validation, and are removed on logout",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),session=await register(e,"buyer","kv-session@example.com");
  const tokenPayload=JSON.parse(Buffer.from(session.token.split(".")[0],"base64url").toString("utf8"));
  const sessionKey="identity:session:v1:"+tokenPayload.sid;
  assert.ok(e.ADMINS.values.has(sessionKey));
  const saved=JSON.parse(e.ADMINS.values.get(sessionKey));
  assert.equal(saved.userId,session.user.id);
  assert.equal(saved.tokenHash.length,43);
  const me=await worker.fetch(request("/identity/me","GET",undefined,"https://localhost",session.token),e);
  assert.equal(me.status,200);
  const logout=await worker.fetch(request("/identity/logout","POST",{},"https://localhost",session.token),e);
  assert.equal(logout.status,200);
  assert.equal(e.ADMINS.values.has(sessionKey),false);
  assert.equal((await worker.fetch(request("/identity/me","GET",undefined,"https://localhost",session.token),e)).status,401);
});

test("local OTP mode accepts the three app localhost origins and never exposes codes to public origins",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  for(const origin of ["https://localhost","capacitor://localhost","http://localhost"]){
    const response=await worker.fetch(request("/identity/config","GET",undefined,origin),e);
    assert.equal(response.status,200);
    assert.equal((await response.json()).localTestModeAvailable,true);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"),origin);
  }
  const publicOrigin="https://baraag6-droid.github.io";
  const start=await worker.fetch(request("/identity/auth/otp/start","POST",{email:"public-test@example.com",purpose:"register",role:"buyer",displayName:"Test"},publicOrigin),e);
  assert.notEqual(start.status,200);
  assert.equal(e.ADMINS.values.size,0);
});

test("email delivery uses Arabic Hubaish branding and sends the OTP only to the normalized recipient",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true",RESEND_API_KEY:"test-resend-key",AUTH_EMAIL_FROM:"accounts@example.test"});
  let sent=null;
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async(url,options)=>{sent={url:String(url),options,body:JSON.parse(options.body)};return new Response(JSON.stringify({id:"email-test"}),{status:200,headers:{"Content-Type":"application/json"}});};
  try{
    const response=await worker.fetch(request("/identity/auth/otp/start","POST",{email:"  Hello@Example.COM ",purpose:"register",role:"buyer",displayName:"Hello"}),e);
    assert.equal(response.status,200);
    assert.equal(sent.url,"https://api.resend.com/emails");
    assert.deepEqual(sent.body.to,["hello@example.com"]);
    assert.match(sent.body.subject,/رمز التحقق/);
    assert.match(sent.body.html,/دليل حبيش الذكي/);
    assert.ok(sent.body.html.includes('dir="rtl"'));
    assert.match(sent.body.html,/<p dir="rtl" style="[^"]*direction:rtl;unicode-bidi:embed;text-align:right">/);
    assert.match(sent.body.html,/لا تشارك هذا الرمز مع أي شخص\.&rlm;<\/p>/);
    assert.match(sent.body.html,/فتجاهل الرسالة\.&rlm;<\/p>/);
    assert.match(sent.body.html,/[0-9]{6}/);
    assert.equal((await response.json()).debugCode,undefined);
  }finally{globalThis.fetch=originalFetch;}
});

test("Brevo transactional OTP requests include a registered and whitespace-trimmed sender",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true",BREVO_API_KEY:"test-brevo-key",AUTH_EMAIL_FROM:" accounts@example.test \r\n"});
  let sent=null;
  const originalFetch=globalThis.fetch;
  globalThis.fetch=async(url,options)=>{
    sent={url:String(url),headers:options.headers,body:JSON.parse(options.body)};
    return new Response(JSON.stringify({messageId:"brevo-email-test"}),{status:201,headers:{"Content-Type":"application/json"}});
  };
  try{
    const response=await worker.fetch(request("/identity/auth/otp/start","POST",{email:"hello@example.com",purpose:"register",role:"buyer",displayName:"Hello"}),e);
    assert.equal(response.status,200);
    assert.equal(sent.url,"https://api.brevo.com/v3/smtp/email");
    assert.deepEqual(sent.body.sender,{name:"دليل حبيش الذكي",email:"accounts@example.test"});
    assert.deepEqual(sent.body.to,[{email:"hello@example.com"}]);
    assert.equal((await response.json()).debugCode,undefined);
  }finally{globalThis.fetch=originalFetch;}
});

test("Brevo delivery errors log a safe provider code without exposing email addresses",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true",BREVO_API_KEY:"test-brevo-key",AUTH_EMAIL_FROM:"accounts@example.test"});
  const originalFetch=globalThis.fetch, originalError=console.error;
  let logged="";
  globalThis.fetch=async()=>new Response(JSON.stringify({code:"unauthorized",message:"Sender accounts@example.test is not authorized"}),{status:401,headers:{"Content-Type":"application/json"}});
  console.error=(...args)=>{logged=args.join(" ");};
  try{
    const response=await worker.fetch(request("/identity/auth/otp/start","POST",{email:"hello@example.com",purpose:"register",role:"buyer",displayName:"Hello"}),e);
    assert.equal(response.status,502);
    assert.match(logged,/401/);
    assert.match(logged,/unauthorized/);
    assert.doesNotMatch(logged,/accounts@example\.test/);
    const rateEntry=[...e.ADMINS.values.entries()].find(([key])=>key.startsWith("identity:otp-rate:v1:"));
    assert.ok(rateEntry,"OTP rate-limit record must remain after failed delivery");
    assert.equal(JSON.parse(rateEntry[1]).lastSent,0,"failed email delivery resets only the resend cooldown");
    assert.equal([...e.ADMINS.values.keys()].filter(key=>key.startsWith("identity:otp:v1:register:")).length,0,"failed delivery must remove the unusable code");
  }finally{globalThis.fetch=originalFetch;console.error=originalError;}
});

test("Play review password login stays closed unless all dedicated Worker secrets are enabled",async()=>{
  const secrets={PLAY_REVIEW_EMAIL:"play-review@example.invalid",PLAY_REVIEW_PASSWORD:"a-review-password-with-at-least-32-characters",PLAY_REVIEW_ENABLED:"0"};
  for(const overrides of [{},{PLAY_REVIEW_ENABLED:"0"},{PLAY_REVIEW_ENABLED:"1",PLAY_REVIEW_PASSWORD:""},{PLAY_REVIEW_ENABLED:"1",PLAY_REVIEW_EMAIL:""}]){
    const e=makeEnv({...secrets,...overrides});
    const response=await worker.fetch(request("/identity/auth/password/login","POST",{email:secrets.PLAY_REVIEW_EMAIL,password:secrets.PLAY_REVIEW_PASSWORD}),e);
    assert.equal(response.status,401);
    assert.equal(e.DB.users.size,0,"disabled review auth must not create a D1 account");
  }
});
test("Play review password login rejects wrong credentials without provisioning a user",async()=>{
  const email="play-review@example.invalid";
  const e=makeEnv({PLAY_REVIEW_EMAIL:email,PLAY_REVIEW_PASSWORD:"a-review-password-with-at-least-32-characters",PLAY_REVIEW_ENABLED:"1"});
  const response=await worker.fetch(request("/identity/auth/password/login","POST",{email,password:"wrong-review-password"}),e);
  assert.equal(response.status,401);
  assert.equal(e.DB.users.size,0);
});
test("Play review password login provisions an unverified non-admin buyer and uses the normal session flow",async()=>{
  const email="play-review@example.invalid";
  const e=makeEnv({PLAY_REVIEW_EMAIL:email,PLAY_REVIEW_PASSWORD:"a-review-password-with-at-least-32-characters",PLAY_REVIEW_ENABLED:"1"});
  const response=await worker.fetch(request("/identity/auth/password/login","POST",{email,password:e.PLAY_REVIEW_PASSWORD}),e);
  assert.equal(response.status,200,JSON.stringify(await response.clone().json()));
  const session=await response.json();
  assert.equal(session.user.email,email);
  assert.equal(session.user.role,"buyer");
  assert.equal(session.user.emailVerified,false,"review login must not claim email ownership");
  const stored=e.DB.users.get(session.user.id);
  assert.equal(stored.email_verified,0);
  assert.equal(stored.password_hash,null,"the review password is held only as a Worker secret");
  const me=await worker.fetch(request("/identity/me","GET",undefined,"https://localhost",session.token),e);
  assert.equal(me.status,200);
  const admin=await handleIdentityRoute(request("/identity/admin/review-counts","GET",undefined,"https://localhost",session.token),e,new URL("https://worker.test/identity/admin/review-counts"),async()=>null);
  assert.equal(admin.status,401,"buyer review sessions must not authenticate admin tools");
});
test("Play review buyer-to-seller upgrade retains the secret-gated reviewer session",async()=>{
  const email="play-review@example.invalid";
  const e=makeEnv({PLAY_REVIEW_EMAIL:email,PLAY_REVIEW_PASSWORD:"a-review-password-with-at-least-32-characters",PLAY_REVIEW_ENABLED:"1"});
  const login=await worker.fetch(request("/identity/auth/password/login","POST",{email,password:e.PLAY_REVIEW_PASSWORD}),e);
  const buyer=await login.json();
  const upgrade=await worker.fetch(request("/identity/account/upgrade","POST",{}, "https://localhost",buyer.token),e);
  assert.equal(upgrade.status,200,JSON.stringify(await upgrade.clone().json()));
  const seller=await upgrade.json();
  assert.equal(seller.user.role,"seller");
  assert.equal((await worker.fetch(request("/identity/seller/shop","GET",undefined,"https://localhost",seller.token),e)).status,200);
  e.PLAY_REVIEW_ENABLED="0";
  assert.equal((await worker.fetch(request("/identity/me","GET",undefined,"https://localhost",seller.token),e)).status,401);
  assert.equal((await worker.fetch(request("/identity/seller/shop","GET",undefined,"https://localhost",seller.token),e)).status,401);
});
test("disabling Play review secrets invalidates review sessions and leaves normal accounts untouched",async()=>{
  const email="play-review@example.invalid";
  const e=makeEnv({PLAY_REVIEW_EMAIL:email,PLAY_REVIEW_PASSWORD:"a-review-password-with-at-least-32-characters",PLAY_REVIEW_ENABLED:"1"});
  const login=await worker.fetch(request("/identity/auth/password/login","POST",{email,password:e.PLAY_REVIEW_PASSWORD}),e);
  assert.equal(login.status,200,JSON.stringify(await login.clone().json()));
  const session=await login.json();
  e.PLAY_REVIEW_ENABLED="0";
  const disabled=await worker.fetch(request("/identity/me","GET",undefined,"https://localhost",session.token),e);
  assert.equal(disabled.status,401);
  const stillClosed=await worker.fetch(request("/identity/auth/password/login","POST",{email,password:e.PLAY_REVIEW_PASSWORD}),e);
  assert.equal(stillClosed.status,401);
});
test("rotating the Play review password invalidates old sessions and accepts only the replacement secret",async()=>{
  const email="play-review@example.invalid";
  const e=makeEnv({PLAY_REVIEW_EMAIL:email,PLAY_REVIEW_PASSWORD:"a-review-password-with-at-least-32-characters",PLAY_REVIEW_ENABLED:"1"});
  const first=await worker.fetch(request("/identity/auth/password/login","POST",{email,password:e.PLAY_REVIEW_PASSWORD}),e);
  const session=await first.json();
  e.PLAY_REVIEW_PASSWORD="a-replacement-review-password-with-32-plus-characters";
  const oldSession=await worker.fetch(request("/identity/me","GET",undefined,"https://localhost",session.token),e);
  assert.equal(oldSession.status,401);
  const oldPassword=await worker.fetch(request("/identity/auth/password/login","POST",{email,password:"a-review-password-with-at-least-32-characters"}),e);
  assert.equal(oldPassword.status,401);
  const replacement=await worker.fetch(request("/identity/auth/password/login","POST",{email,password:e.PLAY_REVIEW_PASSWORD}),e);
  assert.equal(replacement.status,200);
  assert.equal((await replacement.json()).user.role,"buyer");
});
test("deleting the shared Play review account clears reviewer data and the same secret credentials recreate it",async()=>{
  const email="play-review@example.invalid";
  const e=makeEnv({PLAY_REVIEW_EMAIL:email,PLAY_REVIEW_PASSWORD:"a-review-password-with-at-least-32-characters",PLAY_REVIEW_ENABLED:"1"});
  const first=await worker.fetch(request("/identity/auth/password/login","POST",{email,password:e.PLAY_REVIEW_PASSWORD}),e);
  const firstSession=await first.json(), accountId=firstSession.user.id;
  const second=await worker.fetch(request("/identity/auth/password/login","POST",{email,password:e.PLAY_REVIEW_PASSWORD}),e);
  const secondSession=await second.json();
  const favorite=await worker.fetch(request("/identity/buyer/favorites","POST",{id:"review-favorite",type:"place",item:{id:"review-favorite"}}, "https://localhost", firstSession.token),e);
  assert.equal(favorite.status,200);
  const deleted=await worker.fetch(request("/identity/account/delete","POST",{confirmEmail:email},"https://localhost",firstSession.token),e);
  assert.equal(deleted.status,200,JSON.stringify(await deleted.clone().json()));
  assert.equal(e.DB.users.has(accountId),false);
  assert.equal(e.DB.favorites.size,0);
  const otherSession=await worker.fetch(request("/identity/me","GET",undefined,"https://localhost",secondSession.token),e);
  assert.equal(otherSession.status,401,"deleting the shared demo account revokes all current reviewer sessions");
  const recreated=await worker.fetch(request("/identity/auth/password/login","POST",{email,password:e.PLAY_REVIEW_PASSWORD}),e);
  assert.equal(recreated.status,200);
  const after=await recreated.json();
  assert.equal(after.user.id,accountId,"the permanent KV marker restores the isolated review identity");
  assert.equal(after.user.role,"buyer");
  assert.equal((await (await worker.fetch(request("/identity/buyer/favorites","GET",undefined,"https://localhost",after.token),e)).json()).favorites.length,0);
});
test("Play review email cannot enter OTP registration, login or password-reset flows",async()=>{
  const email="play-review@example.invalid";
  const e=makeEnv({PLAY_REVIEW_EMAIL:email,PLAY_REVIEW_PASSWORD:"a-review-password-with-at-least-32-characters",PLAY_REVIEW_ENABLED:"1"});
  for(const purpose of ["login","register","reset"]){
    const response=await worker.fetch(request("/identity/auth/otp/start","POST",{email,purpose,role:"buyer",displayName:"Review"}, "https://localhost"),e);
    assert.equal(response.status,403);
  }
  assert.equal(e.DB.users.size,0);
});
test("Play review password login never takes over an existing normal account",async()=>{
  const email="play-review@example.invalid";
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const normal=await register(e,"buyer",email);
  e.PLAY_REVIEW_EMAIL=email;
  e.PLAY_REVIEW_PASSWORD="a-review-password-with-at-least-32-characters";
  e.PLAY_REVIEW_ENABLED="1";
  const review=await worker.fetch(request("/identity/auth/password/login","POST",{email,password:e.PLAY_REVIEW_PASSWORD}),e);
  assert.equal(review.status,409,"a configured review email already owned by a normal account must not be hijacked");
  assert.equal((await worker.fetch(request("/identity/me","GET",undefined,"https://localhost",normal.token),e)).status,200);
});
test("retired hard-bounced review email is blocked before any OTP provider request",async()=>{
  const e=makeEnv({
    PLAY_REVIEW_EMAIL:"hubaishguidesupport+playreview@gmail.com",
    PLAY_REVIEW_PASSWORD:"a-review-password-with-at-least-32-characters",
    PLAY_REVIEW_ENABLED:"1",
    BREVO_API_KEY:"test-brevo-key",
    AUTH_EMAIL_FROM:"accounts@example.test"
  });
  const originalFetch=globalThis.fetch;
  let providerCalls=0;
  globalThis.fetch=async()=>{providerCalls++;return new Response("{}",{status:201});};
  try{
    const response=await worker.fetch(request("/identity/auth/otp/start","POST",{
      email:"play-review@sntechnologiesai.com",
      purpose:"register",
      role:"buyer",
      displayName:"Review"
    }),e);
    assert.equal(response.status,403);
    assert.equal(providerCalls,0,"the permanently retired bounce address must never reach Brevo or Resend");
    assert.equal(e.DB.users.size,0);
  }finally{globalThis.fetch=originalFetch;}
});
test("CORS preflight allows the Capacitor and local development origins with Authorization",async()=>{
  const e=makeEnv();
  for(const origin of ["https://baraagpt6-droid.github.io","https://localhost","capacitor://localhost","http://localhost"]){
    const response=await worker.fetch(new Request("https://worker.test/identity/me",{method:"OPTIONS",headers:{Origin:origin,"Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"authorization,content-type"}}),e);
    assert.equal(response.status,204);
    assert.equal(response.headers.get("Access-Control-Allow-Origin"),origin);
    assert.match(response.headers.get("Access-Control-Allow-Headers"),/Authorization/i);
    assert.match(response.headers.get("Access-Control-Allow-Methods"),/POST/i);
  }
});


test("marketplace submissions require a valid email account bearer session while public browsing remains anonymous",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const payload={type:"marketplace",name:"Test seller",title:"Test listing",body:"Local-only test record",location:"Jahmah",contact:"0000000000",marketCategory:"shop",publishConsent:true};
  const visitor=await worker.fetch(request("/api/marketplace","POST",payload,"https://localhost"),e);
  assert.equal(visitor.status,401);
  const aliasVisitor=await worker.fetch(request("/public/community-submissions","POST",payload,"https://localhost"),e);
  assert.equal(aliasVisitor.status,401,"the legacy community endpoint must not bypass marketplace sign-in");
  const buyerSession=await register(e,"buyer","market-auth@example.com");
  const buyerPost=await worker.fetch(request("/api/marketplace","POST",payload,"https://localhost",buyerSession.token),e);
  assert.equal(buyerPost.status,403,"buyer accounts must not publish commercial marketplace entries");
  const sellerSession=await register(e,"seller","market-seller@example.com");
  const sellerPost=await worker.fetch(request("/api/marketplace","POST",payload,"https://localhost",sellerSession.token),e);
  assert.equal(sellerPost.status,201,"verified seller accounts may submit commercial entries");
  assert.equal((await sellerPost.json()).status,"pending","all seller submissions enter moderation before publication");
  const publicListings=await worker.fetch(request("/api/marketplace","GET",undefined,"https://localhost"),e);
  assert.equal(publicListings.status,200);
});


test("API-prefixed identity aliases expose config, OTP request/verify, session and logout",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const origin="https://localhost";
  const config=await worker.fetch(request("/api/identity/config","GET",undefined,origin),e);
  assert.equal(config.status,200);
  assert.equal((await config.json()).localTestModeAvailable,true);

  const email="identity-alias@example.com";
  const started=await worker.fetch(request("/api/identity/auth/otp/request","POST",{email,purpose:"register",role:"buyer",displayName:"Alias test"},origin),e);
  assert.equal(started.status,200);
  const otp=await started.json();
  assert.match(otp.debugCode,/^[0-9]{6}$/);

  const verified=await worker.fetch(request("/api/identity/auth/otp/verify","POST",{email,purpose:"register",code:otp.debugCode},origin),e);
  assert.equal(verified.status,200);
  const session=await verified.json();
  assert.ok(session.token);

  const current=await worker.fetch(request("/api/identity/session","GET",undefined,origin,session.token),e);
  assert.equal(current.status,200);
  assert.equal((await current.json()).user.email,email);

  const logout=await worker.fetch(request("/api/identity/logout","POST",{},origin,session.token),e);
  assert.equal(logout.status,200);
  const after=await worker.fetch(request("/api/identity/session","GET",undefined,origin,session.token),e);
  assert.equal(after.status,401);
});


test("buyer can upgrade to seller with a newly issued session and old buyer sessions are revoked", async () => {
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const buyer=await register(e,"buyer","upgrade@example.com");
  const upgrade=await worker.fetch(request("/identity/account/upgrade","POST",{}, "https://localhost",buyer.token),e);
  assert.equal(upgrade.status,200,JSON.stringify(await upgrade.clone().json()));
  const upgraded=await upgrade.json();
  assert.equal(upgraded.user.role,"seller");
  assert.ok(upgraded.token);
  const oldSession=await worker.fetch(request("/identity/seller/shop","GET",undefined,"https://localhost",buyer.token),e);
  assert.equal(oldSession.status,401,"the old buyer bearer session must be invalidated after role upgrade");
  const sellerRoute=await worker.fetch(request("/identity/seller/shop","GET",undefined,"https://localhost",upgraded.token),e);
  assert.equal(sellerRoute.status,200);
});

test("approved seller shop stays public while sensitive profile edits await separate moderation", async () => {
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
  const seller=await register(e,"seller","profile@example.com");
  const initial=await worker.fetch(request("/identity/seller/shop","POST",{name:"متجر معتمد",category:"shop",description:"وصف أولي",uzlahName:"شباع",mapsUrl:"",contact:"700000000",images:[],publishConsent:true}, "https://localhost",seller.token),e);
  assert.equal(initial.status,201);
  const {id}=await initial.json();
  const row=e.DB.shops.get(id);
  row.status="approved";row.is_verified=1;
  const update=await worker.fetch(request("/identity/seller/shop","POST",{name:"اسم جديد",category:"shop",description:"تحديث وصف",uzlahName:"ظلمة",mapsUrl:"",contact:"700000001",images:[],publishConsent:true}, "https://localhost",seller.token),e);
  assert.equal(update.status,200,JSON.stringify(await update.clone().json()));
  const result=await update.json();
  assert.equal(result.status,"approved");
  assert.equal(result.profileReview,"pending");
  assert.equal(result.visibleProfileUnchanged,true);
  assert.equal(row.name,"متجر معتمد");
  assert.equal(row.uzlah_name,"شباع");
  assert.equal(row.contact,"700000000");
  assert.equal(row.description,"تحديث وصف");
  assert.equal(row.status,"approved");
  assert.equal(e.DB.shopProfileReviews.size,1);
});


test("media directory suggestions require a signed-in account and stay pending until reviewed",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),buyer=await register(e,"buyer","media-directory@example.com");
  const payload={name:"إعلام حبيش",topic:"صفحة أخبار محلية",url:"https://www.facebook.com/hubaish.media",kind:"page",publishConsent:true};
  const guest=await worker.fetch(request("/identity/media-directory","POST",payload),e);
  assert.equal(guest.status,401);
  const noConsent=await worker.fetch(request("/identity/media-directory","POST",{...payload,publishConsent:false},"https://localhost",buyer.token),e);
  assert.equal(noConsent.status,400);
  const invalid=await worker.fetch(request("/identity/media-directory","POST",{...payload,url:"https://example.com/fake"},"https://localhost",buyer.token),e);
  assert.equal(invalid.status,400);
  const submitted=await worker.fetch(request("/identity/media-directory","POST",payload,"https://localhost",buyer.token),e);
  assert.equal(submitted.status,201,JSON.stringify(await submitted.clone().json()));
  const created=await submitted.json();
  assert.equal(created.status,"pending");
  assert.equal(e.DB.mediaDirectory.size,1);
  const own=await worker.fetch(request("/identity/media-directory","GET",undefined,"https://localhost",buyer.token),e);
  assert.equal((await own.json()).items.length,1);
  const publicPending=await worker.fetch(request("/identity/public/media-directory"),e);
  assert.equal((await publicPending.json()).items.length,0,"unreviewed pages must not be publicly visible");
  const duplicate=await worker.fetch(request("/identity/media-directory","POST",payload,"https://localhost",buyer.token),e);
  assert.equal(duplicate.status,409);
});

test("self-service account deletion requires matching email and removes linked account records and stored media",async()=>{
  const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),buyer=await register(e,"buyer","delete-me@example.com");
  const sessionId=JSON.parse(Buffer.from(buyer.token.split(".")[0],"base64url").toString("utf8")).sid;
  const mediaId=crypto.randomUUID(),mediaKey="identity:media:v1:"+mediaId;
  e.ADMINS.values.set(mediaKey,JSON.stringify({dataUrl:"data:image/webp;base64,UklGRg=="}));
  e.DB.media.set(mediaId,{id:mediaId,owner_id:buyer.user.id,kv_key:mediaKey,status:"pending"});
  const wrong=await worker.fetch(request("/identity/account/delete","POST",{confirmEmail:"wrong@example.com"},"https://localhost",buyer.token),e);
  assert.equal(wrong.status,400);
  assert.ok(e.DB.users.has(buyer.user.id));
  const deleted=await worker.fetch(request("/identity/account/delete","POST",{confirmEmail:"DELETE-ME@example.com"},"https://localhost",buyer.token),e);
  assert.equal(deleted.status,200,JSON.stringify(await deleted.clone().json()));
  assert.equal((await deleted.json()).deleted,true);
  assert.equal(e.DB.users.has(buyer.user.id),false);
  assert.equal(e.DB.sessions.has(sessionId),false);
  assert.equal(e.DB.media.has(mediaId),false);
  assert.equal(e.ADMINS.values.has("identity:session:v1:"+sessionId),false);
  assert.equal(e.ADMINS.values.has(mediaKey),false);
  const me=await worker.fetch(request("/identity/me","GET",undefined,"https://localhost",buyer.token),e);
  assert.equal(me.status,401);
});

test("account content blocks require authentication, hide marketplace content per user and support restore",async()=>{
 const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),buyer=await register(e,"buyer","hide-content@example.com");
 const payload={contentType:"marketplace",contentId:"listing-200"};
 const guest=await worker.fetch(request("/identity/account/blocks","POST",payload),e);assert.equal(guest.status,401);
 const invalid=await worker.fetch(request("/identity/account/blocks","POST",{contentType:"unknown",contentId:"listing-200"},"https://localhost",buyer.token),e);assert.equal(invalid.status,400);
 const created=await worker.fetch(request("/identity/account/blocks","POST",payload,"https://localhost",buyer.token),e);assert.equal(created.status,200);assert.equal((await created.json()).hidden,true);
 const list=await worker.fetch(request("/identity/account/blocks","GET",undefined,"https://localhost",buyer.token),e);const data=await list.json();assert.equal(data.blocks.length,1);assert.equal(data.blocks[0].content_id,"listing-200");
 const restored=await worker.fetch(request("/identity/account/blocks","DELETE",payload,"https://localhost",buyer.token),e);assert.equal(restored.status,200);assert.equal((await restored.json()).hidden,false);
 const empty=await worker.fetch(request("/identity/account/blocks","GET",undefined,"https://localhost",buyer.token),e);assert.equal((await empty.json()).blocks.length,0);
});


test("seller shops, products and discounts reject submissions without explicit publication consent",async()=>{
 const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),seller=await register(e,"seller","consent-seller@example.com");
 const base={name:"متجر موافق",category:"shop",description:"وصف المتجر",uzlahName:"شباع",mapsUrl:"",contact:"",images:[]};
 const noShopConsent=await worker.fetch(request("/identity/seller/shop","POST",base,"https://localhost",seller.token),e);
 assert.equal(noShopConsent.status,400);
 const createdShop=await worker.fetch(request("/identity/seller/shop","POST",{...base,publishConsent:true},"https://localhost",seller.token),e);
 assert.equal(createdShop.status,201);
 const shopId=(await createdShop.json()).id;
 const product={shopId,title:"عسل بلدي",description:"منتج محلي",category:"honey",price:40,currency:"YER",imageIds:[]};
 const noProductConsent=await worker.fetch(request("/identity/seller/products","POST",product,"https://localhost",seller.token),e);
 assert.equal(noProductConsent.status,400);
 const createdProduct=await worker.fetch(request("/identity/seller/products","POST",{...product,publishConsent:true},"https://localhost",seller.token),e);
 assert.equal(createdProduct.status,201);
 const productId=(await createdProduct.json()).id;
 const discount={productId,title:"عرض تجريبي",percent:10,validUntil:"2026-12-31"};
 const noDiscountConsent=await worker.fetch(request("/identity/seller/discounts","POST",discount,"https://localhost",seller.token),e);
 assert.equal(noDiscountConsent.status,400);
 const createdDiscount=await worker.fetch(request("/identity/seller/discounts","POST",{...discount,publishConsent:true},"https://localhost",seller.token),e);
 assert.equal(createdDiscount.status,201);
 assert.equal((await createdDiscount.json()).status,"pending");
});



test("admin review counts are restricted to administrative sessions and report pending queues separately",async()=>{
 const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
 const denied=await handleIdentityRoute(request("/identity/admin/review-counts"),e,new URL("https://worker.test/identity/admin/review-counts"),async()=>null);
 assert.equal(denied.status,401);
 const result=await handleIdentityRoute(request("/identity/admin/review-counts"),e,new URL("https://worker.test/identity/admin/review-counts"),async()=>({id:"admin-id",role:"super_admin",username:"root"}));
 assert.equal(result.status,200);
 const body=await result.json();
 assert.deepEqual(Object.keys(body.counts).sort(),["discounts","media","mediaDirectory","products","reports","shopProfiles","shops"].sort());
 assert.equal(body.total,0);
});

test("admin can approve a media-directory suggestion before it becomes public",async()=>{
 const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"}),buyer=await register(e,"buyer","media-approval@example.com");
 const payload={name:"صفحة إعلامية",topic:"أخبار محلية",url:"https://www.facebook.com/hubaish.approval",kind:"page",publishConsent:true};
 const submitted=await worker.fetch(request("/identity/media-directory","POST",payload,"https://localhost",buyer.token),e);
 assert.equal(submitted.status,201);
 const id=(await submitted.json()).id;
 const before=await worker.fetch(request("/identity/public/media-directory"),e);
 assert.equal((await before.json()).items.length,0);
 const approved=await handleIdentityRoute(request("/identity/admin/review","PATCH",{id,type:"media_directory",action:"approve"}),e,new URL("https://worker.test/identity/admin/review"),async()=>({id:"root-id",role:"super_admin",username:"root"}));
 assert.equal(approved.status,200,JSON.stringify(await approved.clone().json()));
 assert.equal(e.DB.mediaDirectory.get(id).status,"approved");
 const after=await worker.fetch(request("/identity/public/media-directory"),e);
 const rows=(await after.json()).items;
 assert.equal(rows.length,1);
 assert.equal(rows[0].name,"صفحة إعلامية");
});

test("user blocks are private to the blocker, reversible, and cascade on account deletion",async()=>{
 const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
 const blocker=await register(e,"buyer","blocker-safety@example.com");
 const target=await register(e,"buyer","blocked-safety@example.com");
 const unauthenticated=await worker.fetch(request("/identity/account/user-blocks"),e);
 assert.equal(unauthenticated.status,401);
 const selfBlock=await worker.fetch(request("/identity/account/user-blocks","POST",{blockedUserId:blocker.user.id},"https://localhost",blocker.token),e);
 assert.equal(selfBlock.status,400);
 const missing=await worker.fetch(request("/identity/account/user-blocks","POST",{blockedUserId:"00000000-0000-4000-8000-000000000000"},"https://localhost",blocker.token),e);
 assert.equal(missing.status,404);
 const created=await worker.fetch(request("/identity/account/user-blocks","POST",{blockedUserId:target.user.id},"https://localhost",blocker.token),e);
 assert.equal(created.status,200);
 assert.equal((await created.json()).blocked,true);
 const listed=await worker.fetch(request("/identity/account/user-blocks","GET",undefined,"https://localhost",blocker.token),e);
 const rows=(await listed.json()).blocks;
 assert.equal(rows.length,1);
 assert.equal(rows[0].userId,target.user.id);
 assert.equal(rows[0].displayName,target.user.displayName);
 const removed=await worker.fetch(request("/identity/account/user-blocks","DELETE",{blockedUserId:target.user.id},"https://localhost",blocker.token),e);
 assert.equal((await removed.json()).blocked,false);
 assert.equal((await (await worker.fetch(request("/identity/account/user-blocks","GET",undefined,"https://localhost",blocker.token),e)).json()).blocks.length,0);
 const reblocked=await worker.fetch(request("/identity/account/user-blocks","POST",{blockedUserId:target.user.id},"https://localhost",blocker.token),e);
 assert.equal(reblocked.status,200);
 await worker.fetch(request("/identity/account/delete","POST",{confirmEmail:"blocker-safety@example.com"},"https://localhost",blocker.token),e);
 assert.equal([...e.DB.userBlocks.values()].some(row=>row.blocker_user_id===blocker.user.id||row.blocked_user_id===blocker.user.id),false);
});

test("UGC consent stores version, timestamp and client build, with legacy-client compatibility",async()=>{
 const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true",REQUIRE_UGC_CONSENT:"1"});
 const seller=await register(e,"seller","ugc-consent-seller@example.com");
 const legacySeller=await register(e,"seller","ugc-legacy-seller@example.com");
 const headers={"Origin":"https://localhost","Content-Type":"application/json","Authorization":"Bearer "+seller.token,"X-Hubaish-App-Version":"1.0.420","X-Hubaish-App-Code":"438"};
 const legacyHeaders={"Origin":"https://localhost","Content-Type":"application/json","Authorization":"Bearer "+legacySeller.token};
 const consentState=await worker.fetch(request("/identity/ugc-consent","GET",undefined,"https://localhost",seller.token),e);
 assert.equal((await consentState.json()).accepted,false);
 const shop={name:"متجر الاختبار",category:"artisan",description:"وصف متجر للاختبار",uzlahName:"شباع",mapsUrl:"",contact:"",images:[],publishConsent:true};
 const blocked=await worker.fetch(new Request("https://worker.test/identity/seller/shop",{method:"POST",headers,body:JSON.stringify(shop)}),e);
 assert.equal(blocked.status,428);
 const wrongConsent=await worker.fetch(new Request("https://worker.test/identity/ugc-consent",{method:"POST",headers,body:JSON.stringify({accept:true,termsVersion:"2026-12-01"})}),e);
 assert.equal(wrongConsent.status,400);
 const accepted=await worker.fetch(new Request("https://worker.test/identity/ugc-consent",{method:"POST",headers,body:JSON.stringify({accept:true,termsVersion:"2026-12-09"})}),e);
 assert.equal(accepted.status,200,JSON.stringify(await accepted.clone().json()));
 const consent= e.DB.ugcConsents.get(seller.user.id);
 assert.equal(consent.terms_version,"2026-12-09");
 assert.equal(consent.accepted_client_version,"1.0.420");
 assert.equal(consent.accepted_client_code,438);
 assert.ok(Number.isFinite(Date.parse(consent.accepted_at)));
 const allowed=await worker.fetch(new Request("https://worker.test/identity/seller/shop",{method:"POST",headers,body:JSON.stringify(shop)}),e);
 assert.equal(allowed.status,201,JSON.stringify(await allowed.clone().json()));
 const legacy=await worker.fetch(new Request("https://worker.test/identity/seller/shop",{method:"POST",headers:legacyHeaders,body:JSON.stringify({...shop,name:"متجر الإصدار السابق"})}),e);
 assert.equal(legacy.status,201,JSON.stringify(await legacy.clone().json()));
 assert.equal(e.DB.ugcConsents.has(legacySeller.user.id),false);
});

test("user-account reports require a signed-in reporter and validate an active target account",async()=>{
 const e=makeEnv({AUTH_LOCAL_TEST_MODE:"true"});
 const reporter=await register(e,"buyer","user-report-reporter@example.com");
 const target=await register(e,"buyer","user-report-target@example.com");
 const anonymous=await worker.fetch(request("/api/community-reports","POST",{targetType:"user",targetId:target.user.id,reason:"سلوك مسيء داخل المجتمع"}),e);
 assert.equal(anonymous.status,401);
 const self=await worker.fetch(request("/api/community-reports","POST",{targetType:"user",targetId:reporter.user.id,reason:"بلاغ ذاتي غير صالح"},"https://localhost",reporter.token),e);
 assert.equal(self.status,400);
 const missing=await worker.fetch(request("/api/community-reports","POST",{targetType:"user",targetId:"00000000-0000-4000-8000-000000000000",reason:"حساب غير موجود"},"https://localhost",reporter.token),e);
 assert.equal(missing.status,404);
 const shortReason=await worker.fetch(request("/api/community-reports","POST",{targetType:"user",targetId:target.user.id,reason:"لا"},"https://localhost",reporter.token),e);
 assert.equal(shortReason.status,400);
 const submitted=await worker.fetch(request("/api/community-reports","POST",{targetType:"user",targetId:target.user.id,reason:"سلوك مسيء داخل المجتمع"},"https://localhost",reporter.token),e);
 assert.equal(submitted.status,201,JSON.stringify(await submitted.clone().json()));
 const saved=[...e.ADMINS.values.entries()].find(([key])=>key.startsWith("community-report:"));
 assert.ok(saved);
 const report=JSON.parse(saved[1]);
 assert.equal(report.targetType,"user");
 assert.equal(report.targetId,target.user.id);
 assert.equal(report.status,"open");
 assert.equal(report.reason,"سلوك مسيء داخل المجتمع");
});
