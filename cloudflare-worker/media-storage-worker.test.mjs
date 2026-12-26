import assert from "node:assert/strict";
import test from "node:test";
import worker from "./worker.js";

const SECRET = "imagekit-test-session-secret-with-over-32-bytes";
const encode = value => new TextEncoder().encode(value);

class KV {
  constructor(seed={}) { this.map=new Map(Object.entries(seed).map(([key,value])=>[key,JSON.stringify(value)])); }
  async get(key,type) { const value=this.map.get(key); if(value===undefined)return null; return type==="json"?JSON.parse(value):value; }
  async put(key,value) { this.map.set(key,String(value)); }
  async delete(key) { this.map.delete(key); }
  async list({prefix="",limit=1000,cursor}={}) {
    const keys=[...this.map.keys()].filter(key=>key.startsWith(prefix)).sort();
    const offset=Number(cursor||0),page=keys.slice(offset,offset+limit),next=offset+page.length;
    return {keys:page.map(name=>({name})),list_complete:next>=keys.length,...(next<keys.length?{cursor:String(next)}:{})};
  }
}
class MediaDB {
  constructor(){this.rows=new Map();this.tombstones=new Map();}
  prepare(sql){
    const db=this;
    return {
      async all(){
        if(sql.includes("visitor_media_tombstones"))return {results:[...db.tombstones.values()]};
        const rows=[...db.rows.values()];
        if(sql.includes("status='pending'"))return {results:rows.filter(row=>row.status==="pending")};
        if(sql.includes("status='approved'"))return {results:rows.filter(row=>row.status==="approved")};
        return {results:rows};
      },
      bind(...values){return {
      async run(){
        if(sql.startsWith("INSERT INTO visitor_media_submissions")){
          const [id,mediaType,status,provider,fileId,path,mime,size,metadata,submittedAt]=values;
          db.rows.set(id,{id,media_type:mediaType,status,storage_provider:provider,storage_file_id:fileId,storage_path:path,mime_type:mime,byte_size:size,metadata_json:metadata,submitted_at:submittedAt});
          return {meta:{changes:1}};
        }
        if(sql.startsWith("INSERT INTO visitor_media_tombstones")){
          const [galleryItemId,mediaId,mediaUrl,deletedAt,deletedBy,metadataJson]=values;
          db.tombstones.set(mediaId,{gallery_item_id:galleryItemId,media_id:mediaId,media_url:mediaUrl,deleted_at:deletedAt,deleted_by:deletedBy,metadata_json:metadataJson});
          return {meta:{changes:1}};
        }
        if(sql.startsWith("DELETE FROM visitor_media_submissions"))return {meta:{changes:db.rows.delete(values[0])?1:0}};
        if(sql.startsWith("UPDATE visitor_media_submissions")){
          const row=db.rows.get(values[values.length-1]);
          if(row){
            const status=sql.match(/SET status='([^']+)'/);if(status)row.status=status[1];
            if(sql.includes("storage_path=?")){
              row.storage_path=values[0];row.reviewed_at=values[1]||null;row.reviewed_by=values[2]||null;row.metadata_json=values[3];
            }else{row.reviewed_at=values[0];row.reviewed_by=values[1];row.metadata_json=values[2]}
          }
          return {meta:{changes:row?1:0}};
        }
        return {meta:{changes:0}};
      },
      async all(){
        if(sql.includes("visitor_media_tombstones"))return {results:[...db.tombstones.values()]};
        if(sql.includes("WHERE id=?"))return {results:db.rows.has(values[0])?[db.rows.get(values[0])]:[]};
        const rows=[...db.rows.values()];
        if(sql.includes("status='pending'"))return {results:rows.filter(row=>row.status==="pending")};
        if(sql.includes("status='approved'"))return {results:rows.filter(row=>row.status==="approved")};
        return {results:rows};
      },
      async first(){
        if(sql==="SELECT 1 AS ok")return {ok:1};
        if(sql.includes("visitor_media_tombstones"))return db.tombstones.get(values[0])||null;
        if(sql.includes("FROM visitor_media_submissions"))return db.rows.get(values[0])||null;
        return null;
      }
    }}};
  }
}
const admin={username:"root",displayName:"Root",role:"super_admin",sessionVersion:"root-v1"};
async function token(username="root",role="super_admin",version="root-v1"){
  const payload={sub:username,role,ver:version,exp:Date.now()+3600000};
  const body=Buffer.from(JSON.stringify(payload)).toString("base64url");
  const key=await crypto.subtle.importKey("raw",encode(SECRET),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
  const signature=await crypto.subtle.sign("HMAC",key,encode(body));
  return body+"."+Buffer.from(signature).toString("base64url");
}
function request(path,method="GET",body,authToken){
  const headers={};
  if(body!==undefined)headers["Content-Type"]="application/json";
  if(authToken)headers.Authorization="Bearer "+authToken;
  return new Request("https://worker.test"+path,{method,headers,...(body!==undefined?{body:JSON.stringify(body)}:{})});
}
const imagekitConfig=JSON.stringify({publicKey:"public_testkey123456",privateKey:"private_testkey123456",urlEndpoint:"https://ik.imagekit.io/hubaish"});

test("ImageKit upload auth is private and refuses to run until the Worker has its secret",async()=>{
  const noKey=await worker.fetch(request("/public/photo-submissions/upload-auth","POST",{mediaType:"video",fileName:"a.mp4",mimeType:"video/mp4",size:10}),{ADMINS:new KV(),SESSION_SECRET:SECRET});
  assert.equal(noKey.status,503);
  assert.equal((await noKey.json()).code,"IMAGEKIT_SETUP_REQUIRED");
  const response=await worker.fetch(request("/public/photo-submissions/upload-auth","POST",{mediaType:"video",fileName:"a.mp4",mimeType:"video/mp4",size:10}),{ADMINS:new KV(),DB:new MediaDB(),IMAGEKIT_CONFIG:imagekitConfig,SESSION_SECRET:SECRET});
  const auth=await response.json();
  assert.equal(response.status,200);
  assert.equal(auth.isPrivateFile,true);
  assert.equal(auth.provider,"imagekit");
  assert.equal("privateKey" in auth,false);
  assert.match(auth.folder,/^\/hubaish\/review\/pending\//);
});

test("ImageKit video stays private, is indexed in D1 as metadata only, streams only through the moderator endpoint, then deletes on rejection",async()=>{
  const admins=new KV({"user:root":admin});
  const db=new MediaDB(),objects=new Map();
  const bucket={
    async put(key,body,options={}){const bytes=body instanceof Uint8Array?body:new Uint8Array(await new Response(body).arrayBuffer());objects.set(key,{bytes,contentType:options.httpMetadata?.contentType||"application/octet-stream"});},
    async delete(key){objects.delete(key);},
    async head(key){const item=objects.get(key);return item?{size:item.bytes.byteLength,httpMetadata:{contentType:item.contentType}}:null;},
    async get(key){const item=objects.get(key);return item?{body:new Response(item.bytes).body,writeHttpMetadata(headers){headers["Content-Type"]=item.contentType;}}:null;}
  };
  const env={ADMINS:admins,DB:db,MEDIA_BUCKET:bucket,IMAGEKIT_CONFIG:imagekitConfig,SESSION_SECRET:SECRET,GITHUB_TOKEN:"test-token",REQUIRE_UGC_CONSENT:"0"};
  const authToken=await token();
  const originalFetch=globalThis.fetch;
  let removedFile=false;
  let fileDetails=null;
  try{
    globalThis.fetch=async(input,init={})=>{
      const url=String(input);
      if(url.includes("/v1/files/")&&init.method==="DELETE"){removedFile=true;return new Response(null,{status:204});}
      if(url.includes("/v1/files/")&&(!init.method||init.method==="GET"))return new Response(JSON.stringify(fileDetails),{status:200,headers:{"Content-Type":"application/json"}});
      if(url.startsWith("https://ik.imagekit.io/")){
        const body=new Uint8Array([0,1,2,3,4,5]);
        const range=init.headers?.Range||init.headers?.range;
        return new Response(body,{status:range?206:200,headers:{"Content-Type":"video/mp4","Content-Length":String(body.length),"Accept-Ranges":"bytes",...(range?{"Content-Range":"bytes 0-5/6"}:{})}});
      }
      throw new Error("Unexpected test fetch: "+url);
    };
    const authResponse=await worker.fetch(request("/public/photo-submissions/upload-auth","POST",{
      mediaType:"video",fileName:"hubaish-test.mp4",mimeType:"video/mp4",size:6
    }),env);
    assert.equal(authResponse.status,200);
    const auth=await authResponse.json();
    fileDetails={fileId:"fileid-test-123",filePath:auth.folder+"/hubaish-test.mp4",url:"https://ik.imagekit.io/hubaish"+auth.folder+"/hubaish-test.mp4",mimeType:"video/mp4",size:6,isPrivateFile:true};
    const submitted=await worker.fetch(request("/public/photo-submissions","POST",{
      mediaType:"video",name:"اختبار",title:"فيديو اختبار",landmarkName:"وادي الاختبار",location:"عزلة بني شبيب",
      body:"اختبار رفع فيديو خاص قبل النشر.",source:"",photographer:"مصوّر الاختبار",license:"CC BY 4.0",
      publishConsent:true,submissionId:auth.submissionId,uploadToken:auth.token,imageKitAttachment:{fileId:fileDetails.fileId}
    }),env);
    const payload=await submitted.json();
    assert.equal(submitted.status,201);
    assert.equal(payload.storage,"r2");
    const stored=await admins.get("photo-submission:"+payload.id,"json");
    assert.equal(stored,null,"legacy ImageKit upload adapters must not leave metadata or media in KV");
    assert.equal(db.rows.has(payload.id),true);
    const row=db.rows.get(payload.id);
    assert.equal(row.storage_provider,"r2");
    assert.equal(row.storage_path,"visitor-media/pending/"+payload.id);
    assert.equal(row.byte_size,6);
    assert.equal(objects.get(row.storage_path).bytes.byteLength,6);
    assert.equal(JSON.stringify(row).includes("dataUrl"),false);

    const preview=await worker.fetch(request("/review/photo-submissions/media?id="+payload.id,"GET",undefined,authToken),env);
    assert.equal(preview.status,200);
    assert.equal(preview.headers.get("content-type"),"video/mp4");
    assert.equal((await preview.arrayBuffer()).byteLength,6);

    const publicPending=await worker.fetch(request("/public/photo-submissions/media?id="+payload.id),env);
    assert.equal(publicPending.status,404);

    const rejected=await worker.fetch(request("/review/photo-submissions","PATCH",{id:payload.id,action:"reject"},authToken),env);
    assert.equal(rejected.status,200);
    assert.equal(removedFile,true);
    assert.equal(await admins.get("photo-submission:"+payload.id,"json"),null);
    assert.equal(db.rows.has(payload.id),true);
    assert.equal(db.rows.get(payload.id).status,"rejected");
    assert.equal(objects.has("visitor-media/pending/"+payload.id),false,"rejected R2 objects must be deleted after status is persisted");
  }finally{globalThis.fetch=originalFetch;}
});


test("legacy JSON photo submissions are migrated into R2 and D1; inline and multipart video never fall back to KV",async()=>{
  const admins=new KV({"user:root":admin});
  const db=new MediaDB(),objects=new Map();
  const bucket={
    async put(key,body,options={}){const bytes=body instanceof Uint8Array?body:new Uint8Array(await new Response(body).arrayBuffer());objects.set(key,{bytes,contentType:options.httpMetadata?.contentType||"application/octet-stream"});},
    async delete(key){objects.delete(key);},
    async head(key){const item=objects.get(key);return item?{size:item.bytes.byteLength,httpMetadata:{contentType:item.contentType}}:null;},
    async get(key){const item=objects.get(key);return item?{body:new Response(item.bytes).body,writeHttpMetadata(headers){headers["Content-Type"]=item.contentType;}}:null;},
    async list(){return {objects:[...objects.keys()].slice(0,1).map(key=>({key}))};}
  };
  const env={ADMINS:admins,DB:db,MEDIA_BUCKET:bucket,SESSION_SECRET:SECRET,GITHUB_TOKEN:"legacy-test-token",REQUIRE_UGC_CONSENT:"0"};
  const photo=await worker.fetch(request("/public/photo-submissions","POST",{
    mediaType:"photo",name:"مساهم",title:"صورة حبيش",landmarkName:"معلم حبيش",location:"قرية حضار",
    body:"صورة للاختبار مع حق نشر واضح.",source:"",photographer:"مصور الاختبار",license:"CC BY 4.0",
    publishConsent:true,attachment:{name:"photo.webp",mimeType:"image/webp",dataUrl:"data:image/webp;base64,AAAA"}
  }),env);
  assert.equal(photo.status,201,await photo.clone().text());
  const photoResult=await photo.json();
  assert.equal(photoResult.status,"pending");
  assert.equal(photoResult.storage,"r2");
  assert.equal(db.rows.get(photoResult.id).storage_provider,"r2");
  assert.equal(db.rows.get(photoResult.id).byte_size,3);
  assert.ok(objects.has("visitor-media:"+photoResult.id)===false);
  assert.ok(objects.has("visitor-media/pending/"+photoResult.id));
  assert.equal(await admins.get("photo-submission:"+photoResult.id,"json"),null,"legacy JSON clients must no longer persist Data URL records in KV");

  const video=await worker.fetch(request("/public/photo-submissions","POST",{
    mediaType:"video",name:"مساهم",title:"فيديو حبيش",landmarkName:"وادي حبيش",location:"قرية حضار",
    body:"فيديو للاختبار مع حق نشر واضح.",source:"",photographer:"مصور الاختبار",license:"CC BY 4.0",
    publishConsent:true,attachment:{name:"video.mp4",mimeType:"video/mp4",dataUrl:"data:video/mp4;base64,AAAA"}
  }),env);
  assert.equal(video.status,201);
  const videoResult=await video.json();
  assert.equal(videoResult.storage,"r2");
  assert.equal(db.rows.get(videoResult.id).storage_provider,"r2");
  assert.equal(db.rows.get(videoResult.id).media_type,"video");
  assert.ok(objects.has("visitor-media/pending/"+videoResult.id));
  assert.equal(await admins.get("photo-submission:"+videoResult.id,"json"),null);
});


test("legacy R2 multipart upload enforces the 20 MiB server ceiling while the visitor form keeps its 10 MiB client limit",async()=>{
  const admins=new KV();
  const stored=[];
  const bucket={
    async put(key,body,options){stored.push({key,body,options});},
    async delete(key){stored.splice(0,stored.length,...stored.filter(item=>item.key!==key));},
    async head(){return null;},
    async get(){return null;}
  };
  async function upload(size){
    const form=new FormData();
    form.append("attachment",new Blob([new Uint8Array(size)],{type:"video/mp4"}),"clip.mp4");
    form.append("mediaType","video");
    form.append("name","مساهم");
    form.append("title","فيديو حبيش");
    form.append("landmarkName","وادي حبيش");
    form.append("location","عزلة بني شبيب");
    form.append("body","مادة اختبار بحد حجم واضح.");
    form.append("source","اختبار محلي");
    form.append("photographer","مصور الاختبار");
    form.append("publishConsent","true");
    return worker.fetch(new Request("https://worker.test/public/photo-submissions",{method:"POST",body:form}),{
      ADMINS:admins,DB:new MediaDB(),MEDIA_BUCKET:bucket,SESSION_SECRET:SECRET,REQUIRE_UGC_CONSENT:"0"
    });
  }
  const accepted=await upload(20*1024*1024);
  assert.equal(accepted.status,201);
  assert.equal(stored.length,1);
  const tooLarge=await upload(20*1024*1024+1);
  assert.equal(tooLarge.status,413);
  assert.match((await tooLarge.json()).error,/20/);
  assert.equal(stored.length,1);
});


test("R2 visitor photo upload stores pending metadata in D1 only, previews privately, publishes through D1, and rejects without deleting the audit row", async () => {
  const admins=new KV({"user:root":admin});
  const db=new MediaDB();
  const objects=new Map();
  const bucket={
    async put(key,body,options){
      const bytes=new Uint8Array(await new Response(body).arrayBuffer());
      objects.set(key,{bytes,contentType:options?.httpMetadata?.contentType||"application/octet-stream"});
    },
    async head(key){const item=objects.get(key);return item?{size:item.bytes.length,httpMetadata:{contentType:item.contentType}}:null;},
    async get(key,options){
      const item=objects.get(key);if(!item)return null;
      const offset=Number(options?.range?.offset||0),length=Number(options?.range?.length??item.bytes.length);
      const bytes=item.bytes.slice(offset,offset+length);
      return {body:new Blob([bytes]).stream(),size:bytes.length,writeHttpMetadata(){throw new TypeError("writeHttpMetadata requires a Headers object");}};
    },
    async delete(key){objects.delete(key);}
  };
  const env={ADMINS:admins,DB:db,MEDIA_BUCKET:bucket,SESSION_SECRET:SECRET,GITHUB_TOKEN:"r2-test-token",REQUIRE_UGC_CONSENT:"0"};
  const authToken=await token();
  const form=new FormData();
  form.append("attachment",new Blob([new Uint8Array([1,2,3,4,5,6])],{type:"image/webp"}),"hubaish-photo.webp");
  form.append("mediaType","photo");
  form.append("name","مساهم اختبار");
  form.append("title","صورة اختبار R2");
  form.append("landmarkName","معلم الاختبار");
  form.append("location","عزلة الاختبار");
  form.append("body","صورة تجريبية للتحقق من مسار R2 والمراجعة.");
  form.append("source","اختبار محلي");
  form.append("photographer","مصور الاختبار");
  form.append("publishConsent","true");
  const response=await worker.fetch(new Request("https://worker.test/public/photo-submissions",{method:"POST",body:form}),env);
  const payload=await response.json();
  assert.equal(response.status,201);
  assert.equal(payload.storage,"r2");
  assert.equal(payload.status,"pending");
  assert.equal(payload.message,"تم إرسال صورتك للمراجعة");
  assert.equal(payload.description,"وصلت بنجاح وستظهر في المعرض بعد اعتمادها من فريق الإشراف.");
  assert.equal(payload.message_en,"Your photo was submitted for review");
  assert.equal(payload.description_en,"Your photo was received successfully and will appear in the gallery after the moderation team approves it.");
  const row=db.rows.get(payload.id);
  assert.equal(row.status,"pending");
  assert.equal(row.storage_provider,"r2");
  assert.equal(row.storage_path,"visitor-media/pending/"+payload.id);
  assert.equal(objects.has(row.storage_path),true);
  const pending=await admins.get("photo-submission:"+payload.id,"json");
  assert.equal(pending,null,"new R2 submissions keep metadata in D1 instead of duplicating it in KV");
  const publicPending=await worker.fetch(request("/public/photo-submissions/media?id="+payload.id),env);
  assert.equal(publicPending.status,404);
  const preview=await worker.fetch(request("/review/photo-submissions/media?id="+payload.id,"GET",undefined,authToken),env);
  assert.equal(preview.status,200);
  assert.equal(preview.headers.get("content-type"),"image/webp");
  assert.equal((await preview.arrayBuffer()).byteLength,6);
  await admins.delete("photo-submission:"+payload.id);
  const d1OnlyPreview=await worker.fetch(request("/review/photo-submissions/media?id="+payload.id,"GET",undefined,authToken),env);
  assert.equal(d1OnlyPreview.status,200,"moderator preview must recover the attachment from D1 when the KV record is missing");
  assert.equal(d1OnlyPreview.headers.get("content-type"),"image/webp");
  assert.equal((await d1OnlyPreview.arrayBuffer()).byteLength,6);
  objects.set("visitor-media/published/"+payload.id,objects.get("visitor-media/pending/"+payload.id));
  objects.delete("visitor-media/pending/"+payload.id);
  db.rows.set(payload.id,{...row,status:"approved",storage_path:"visitor-media/published/"+payload.id});
  const publicPublished=await worker.fetch(request("/public/photo-submissions/media?id="+payload.id),env);
  assert.equal(publicPublished.status,200,"public media must be served from an approved D1 row and R2 object");
  assert.equal(publicPublished.headers.get("content-type"),"image/webp");
  assert.equal(publicPublished.headers.get("content-length"),"6");
  assert.equal((await publicPublished.arrayBuffer()).byteLength,6);
  const publicHead=await worker.fetch(request("/public/photo-submissions/media?id="+payload.id,"HEAD"),env);
  assert.equal(publicHead.status,200);
  assert.equal(publicHead.headers.get("content-length"),"6");
  assert.equal((await publicHead.arrayBuffer()).byteLength,0);
  const rangeRequest=new Request("https://worker.test/public/photo-submissions/media?id="+payload.id,{headers:{Range:"bytes=1-3"}});
  const partial=await worker.fetch(rangeRequest,env);
  assert.equal(partial.status,206);
  assert.equal(partial.headers.get("content-range"),"bytes 1-3/6");
  assert.equal((await partial.arrayBuffer()).byteLength,3);
  objects.set("visitor-media/pending/"+payload.id,objects.get("visitor-media/published/"+payload.id));
  db.rows.set(payload.id,{...row,status:"pending",storage_path:"visitor-media/pending/"+payload.id});
  const rejected=await worker.fetch(request("/review/photo-submissions","PATCH",{id:payload.id,action:"reject"},authToken),env);
  assert.equal(rejected.status,200);
  assert.equal(objects.has(row.storage_path),false);
  assert.equal(await admins.get("photo-submission:"+payload.id,"json"),null);
  assert.equal(db.rows.get(payload.id).status,"rejected");
});


test("direct MP4/WebM video links are stored in D1 as pending review records and stay private",async()=>{
  const admins=new KV();
  const db=new MediaDB();
  const env={ADMINS:admins,DB:db,SESSION_SECRET:SECRET,GITHUB_TOKEN:"direct-link-test-token",REQUIRE_UGC_CONSENT:"0"};
  const mediaUrl="https://media.example.org/hubaish/heritage-video.mp4";
  const response=await worker.fetch(request("/public/photo-submissions","POST",{
    mediaType:"video",name:"مساهم اختبار",title:"فيديو من رابط مباشر",
    landmarkName:"وادي حبيش",location:"عزلة بني شبيب",
    body:"فيديو اختبار مسجل كرابط مباشر للمراجعة قبل النشر.",
    source:"",photographer:"مصور الاختبار",license:"CC BY 4.0",
    publishConsent:true,videoUrl:mediaUrl
  }),env);
  const result=await response.json();
  assert.equal(response.status,201,JSON.stringify(result));
  assert.equal(result.status,"pending");
  assert.equal(result.storage,"link");
  const row=db.rows.get(result.id);
  assert.ok(row,"direct-link submissions must be written to visitor_media_submissions");
  assert.equal(row.status,"pending");
  assert.equal(row.storage_provider,"link");
  assert.equal(row.storage_file_id,"");
  assert.equal(row.storage_path,"");
  assert.equal(row.mime_type,"video/mp4");
  assert.equal(row.byte_size,0);
  const metadata=JSON.parse(row.metadata_json);
  assert.equal(metadata.mediaUrl,mediaUrl);
  assert.equal(metadata.photographer,"مصور الاختبار");
  assert.equal(metadata.license,"CC BY 4.0");
  const pending=await admins.get("photo-submission:"+result.id,"json");
  assert.equal(pending,null,"direct video metadata must live in D1, not KV");
  assert.equal(JSON.parse(row.metadata_json).mediaUrl,mediaUrl);
  const publicPending=await worker.fetch(request("/public/photo-submissions/media?id="+result.id),env);
  assert.equal(publicPending.status,404);
  admins.map.set("user:root",JSON.stringify(admin));
  const authToken=await token();
  const reviewQueue=await worker.fetch(request("/review/photo-submissions","GET",undefined,authToken),env);
  const reviewBody=await reviewQueue.json();
  const reviewItem=reviewBody.submissions.find(item=>item.id===result.id);
  assert.equal(reviewQueue.status,200);
  assert.equal(reviewItem.mediaType,"video");
  assert.equal(reviewItem.mediaUrl,mediaUrl);
  assert.equal(reviewItem.previewUrl,mediaUrl);
  assert.equal(reviewItem.attachment,null);
  assert.equal(reviewItem.photographer,"مصور الاختبار");
  assert.equal(reviewItem.license,"CC BY 4.0");
  const rejected=await worker.fetch(request("/review/photo-submissions","PATCH",{id:result.id,action:"reject"},authToken),env);
  assert.equal(rejected.status,200,await rejected.clone().text());
  assert.equal(db.rows.get(result.id).status,"rejected");
  assert.equal(await admins.get("photo-submission:"+result.id,"json"),null);
});


test("D1 direct-link video becomes public gallery content only after moderator approval",async()=>{
  const admins=new KV({"user:root":admin});
  const db=new MediaDB();
  const env={ADMINS:admins,DB:db,SESSION_SECRET:SECRET,GITHUB_TOKEN:"direct-link-approval-token",REQUIRE_UGC_CONSENT:"0"};
  const mediaUrl="https://media.example.org/hubaish/approved-heritage-video.webm";
  const submitted=await worker.fetch(request("/public/photo-submissions","POST",{
    mediaType:"video",name:"مساهم موافق عليه",title:"فيديو تراثي معتمد",
    landmarkName:"وادي حبيش",location:"عزلة بني شبيب",
    body:"فيديو معتمد للاختبار المحلي فقط.",source:"رابط مباشر",
    photographer:"مصور حبيش",license:"CC BY 4.0",publishConsent:true,videoUrl:mediaUrl
  }),env);
  const payload=await submitted.json();
  assert.equal(submitted.status,201);
  const authToken=await token();
  const originalFetch=globalThis.fetch;
  let liveContent={schemaVersion:1,updatedAt:"2026-12-25T00:00:00.000Z",landmarks:[],historyEvents:[],subDistrictUpdates:[],subDistricts:[],historicalFigures:[],communityLinks:[]};
  try{
    globalThis.fetch=async(input,init={})=>{
      if(String(input).startsWith("https://api.github.com/")&&init.method==="PUT"){
        const requestBody=JSON.parse(init.body);
        liveContent=JSON.parse(Buffer.from(requestBody.content,"base64").toString("utf8"));
        return new Response(JSON.stringify({commit:{sha:"direct-link-approval-commit"}}),{
          status:200,headers:{"Content-Type":"application/json"}
        });
      }
      if(String(input).startsWith("https://api.github.com/")){
        return new Response(JSON.stringify({sha:"direct-link-test-sha",content:Buffer.from(JSON.stringify(liveContent)).toString("base64")}),{
          status:200,headers:{"Content-Type":"application/json"}
        });
      }
      throw new Error("Unexpected test fetch: "+String(input));
    };
    const approved=await worker.fetch(request("/review/photo-submissions","PATCH",{id:payload.id,action:"approve"},authToken),env);
    assert.equal(approved.status,200,await approved.clone().text());
  }finally{globalThis.fetch=originalFetch}
  const row=db.rows.get(payload.id);
  assert.equal(row.status,"approved");
  const metadata=JSON.parse(row.metadata_json);
  assert.equal(metadata.mediaUrl,mediaUrl);
  assert.equal(metadata.photographer,"مصور حبيش");
  assert.equal(metadata.license,"CC BY 4.0");
  const galleryItem=liveContent.landmarks.find(item=>item.id==="visitor-video-"+payload.id.replace(/-/g,"").slice(0,18));
  assert.ok(galleryItem);
  assert.equal(galleryItem.media_type,"video");
  assert.equal(galleryItem.gallery_only,true);
  assert.equal(galleryItem.video_url,mediaUrl);
  assert.equal(galleryItem.image_photographer,"مصور حبيش");
  assert.equal(galleryItem.image_license,"CC BY 4.0");
  const published=await admins.get("photo-published:"+payload.id,"json");
  assert.equal(published,null,"approved D1 direct-link videos must not create duplicate KV media records");
  assert.equal(row.storage_provider,"link");
  assert.equal(await admins.get("photo-submission:"+payload.id,"json"),null);
});


test("R2 visitor media rejects placeholder photographer names before writing to R2, KV, or D1", async () => {
  const admins=new KV();
  const db=new MediaDB();
  const objects=new Map();
  const bucket={
    async put(key,body){objects.set(key,body);},
    async delete(key){objects.delete(key);}
  };
  const env={ADMINS:admins,DB:db,MEDIA_BUCKET:bucket,SESSION_SECRET:SECRET,GITHUB_TOKEN:"placeholder-test-token",REQUIRE_UGC_CONSENT:"0"};
  const form=new FormData();
  form.append("attachment",new Blob([new Uint8Array([1,2,3])],{type:"image/webp"}),"memory-frame.webp");
  form.append("mediaType","photo");
  form.append("name","..");
  form.append("title","إطار الذكرى من حبيش");
  form.append("landmarkName","قرية الاختبار");
  form.append("location","عزلة الاختبار");
  form.append("body","بطاقة اختبار لا ينبغي قبولها باسم مصور وهمي.");
  form.append("source","أُرسلت عبر استوديو إطار الذكرى. صاحب الصورة: ...");
  form.append("photographer","مصوّر حقيقي");
  form.append("publishConsent","true");
  const response=await worker.fetch(new Request("https://worker.test/public/photo-submissions",{method:"POST",body:form}),env);
  assert.equal(response.status,400);
  assert.equal(db.rows.size,0);
  assert.equal(objects.size,0);
  assert.equal([...admins.map.keys()].some(key=>key.startsWith("photo-submission:")),false);
});

test("R2 multipart write failure rolls back the pending D1 row, KV index, and object and never returns a confirmation", async () => {
  class FailingRateKV extends KV {
    async put(key,value,options){
      if(String(key).startsWith("visitor-media-rate:"))throw new Error("simulated KV write failure");
      return super.put(key,value,options);
    }
  }
  const admins=new FailingRateKV();
  const db=new MediaDB();
  const objects=new Map();
  const bucket={
    async put(key,body,options){
      const bytes=new Uint8Array(await new Response(body).arrayBuffer());
      objects.set(key,{bytes,contentType:options?.httpMetadata?.contentType||"application/octet-stream"});
    },
    async delete(key){objects.delete(key);}
  };
  const env={ADMINS:admins,DB:db,MEDIA_BUCKET:bucket,SESSION_SECRET:SECRET,GITHUB_TOKEN:"rollback-test-token",REQUIRE_UGC_CONSENT:"0"};
  const form=new FormData();
  form.append("attachment",new Blob([new Uint8Array([1,2,3])],{type:"image/webp"}),"photo.webp");
  form.append("mediaType","photo");
  form.append("name","مساهم اختبار");
  form.append("title","صورة اختبار فشل الحفظ");
  form.append("landmarkName","معلم الاختبار");
  form.append("location","عزلة الاختبار");
  form.append("body","اختبار فشل حفظ المعدل بعد التخزين.");
  form.append("source","اختبار");
  form.append("photographer","مصوّر الاختبار");
  form.append("publishConsent","true");
  const response=await worker.fetch(new Request("https://worker.test/public/photo-submissions",{method:"POST",body:form}),env);
  assert.equal(response.status,503);
  const result=await response.json();
  assert.equal(result.ok,undefined);
  assert.equal(result.message,undefined);
  assert.equal(result.description,undefined);
  assert.equal(db.rows.size,0);
  assert.equal(objects.size,0);
  assert.equal([...admins.map.keys()].some(key=>key.startsWith("photo-submission:")),false);
});


test("R2 video and memory-frame submissions return their confirmation only after D1 and R2 succeed",async()=>{
  const admins=new KV();
  const db=new MediaDB();
  const objects=new Map();
  const bucket={
    async put(key,body,options){
      const bytes=new Uint8Array(await new Response(body).arrayBuffer());
      objects.set(key,{bytes,contentType:options?.httpMetadata?.contentType||"application/octet-stream"});
    },
    async delete(key){objects.delete(key);}
  };
  const env={ADMINS:admins,DB:db,MEDIA_BUCKET:bucket,SESSION_SECRET:SECRET,GITHUB_TOKEN:"type-confirmation-test-token",REQUIRE_UGC_CONSENT:"0"};
  const cases=[
    {
      mediaType:"video",mimeType:"video/mp4",fileName:"hubaish-video.mp4",title:"فيديو من حبيش",
      message:"تم إرسال فيديوك للمراجعة",
      description:"وصل بنجاح وسيظهر في المعرض بعد اعتماده من فريق الإشراف.",
      message_en:"Your video was submitted for review"
    },
    {
      mediaType:"photo",mimeType:"image/webp",fileName:"hubaish-memory-frame.webp",title:"إطار الذكرى من حبيش",
      message:"تم إرسال إطارك للمراجعة",
      description:"وصل إطارك بنجاح وسيظهر في المعرض بعد اعتماده من فريق الإشراف.",
      message_en:"Your memory frame was submitted for review"
    }
  ];
  for(const item of cases){
    const form=new FormData();
    form.append("attachment",new Blob([new Uint8Array([1,2,3,4])],{type:item.mimeType}),item.fileName);
    form.append("mediaType",item.mediaType);
    form.append("name","صاحب الصورة الاختباري");
    form.append("title",item.title);
    form.append("landmarkName","قرية الاختبار");
    form.append("location","عزلة الاختبار");
    form.append("body","مساهمة اختبار لمسارات التأكيد.");
    form.append("source","اختبار محلي");
    form.append("photographer","المصوّر الاختباري");
    form.append("publishConsent","true");
    const response=await worker.fetch(new Request("https://worker.test/public/photo-submissions",{method:"POST",body:form}),env);
    const result=await response.json();
    assert.equal(response.status,201,JSON.stringify(result));
    assert.equal(result.message,item.message);
    assert.equal(result.description,item.description);
    assert.equal(result.message_en,item.message_en);
    assert.equal(db.rows.get(result.id)?.status,"pending");
    assert.equal(objects.has("visitor-media/pending/"+result.id),true);
    assert.equal(await admins.get("photo-submission:"+result.id,"json"),null,"new R2 photo and memory-frame metadata must stay in D1, not KV");
  }
});


test("a real photographer cannot replace a placeholder image owner on the multipart endpoint",async()=>{
 const admins=new KV(),db=new MediaDB(),objects=new Map();
 const bucket={async put(key,body){objects.set(key,new Uint8Array(await new Response(body).arrayBuffer()))},async delete(key){objects.delete(key)}};
 const env={ADMINS:admins,DB:db,MEDIA_BUCKET:bucket,SESSION_SECRET:SECRET,GITHUB_TOKEN:"owner-name-test-token",REQUIRE_UGC_CONSENT:"0"};
 const form=new FormData();
 form.append("attachment",new Blob([new Uint8Array([1,2,3])],{type:"image/webp"}),"test.webp");
 form.append("mediaType","photo");form.append("name","..");form.append("title","عنوان الاختبار");
 form.append("landmarkName","قرية الاختبار");form.append("location","عزلة الاختبار");form.append("body","تفاصيل اختبار التحقق من اسم صاحب الصورة.");
 form.append("source","اختبار");form.append("photographer","مصوّر حقيقي");form.append("publishConsent","true");
 const response=await worker.fetch(new Request("https://worker.test/public/photo-submissions",{method:"POST",body:form}),env);
 assert.equal(response.status,400);
 assert.equal(db.rows.size,0);
 assert.equal(objects.size,0);
});

test("super admin can list, privately preview and permanently delete published gallery media with a D1 tombstone",async()=>{
 const editorUser={username:"editor",displayName:"Editor",role:"editor",disabled:false,sessionVersion:"editor-v1"};
 const admins=new KV({"user:root":admin,"user:editor":editorUser}),db=new MediaDB(),objects=new Map();
 const bucket={
  async put(key,body,options={}){const bytes=new Uint8Array(await new Response(body).arrayBuffer());objects.set(key,{bytes,contentType:options.httpMetadata?.contentType||"application/octet-stream"})},
  async delete(key){objects.delete(key)},
  async head(key){const item=objects.get(key);return item?{size:item.bytes.byteLength,httpMetadata:{contentType:item.contentType}}:null},
  async get(key){const item=objects.get(key);return item?{body:new Response(item.bytes).body,writeHttpMetadata(headers){headers["Content-Type"]=item.contentType}}:null}
 };
 const live={schemaVersion:1,updatedAt:"2026-12-26T00:00:00.000Z",landmarks:[],historyEvents:[],subDistrictUpdates:[],subDistricts:[],historicalFigures:[],communityLinks:[]};
 const env={ADMINS:admins,DB:db,MEDIA_BUCKET:bucket,SESSION_SECRET:SECRET,GITHUB_TOKEN:"gallery-delete-test-token",REQUIRE_UGC_CONSENT:"0"};
 const rootToken=await token(),editorToken=await token("editor","editor","editor-v1"),originalFetch=globalThis.fetch;
 const mediaIdRef={value:""};
 try{
  globalThis.fetch=async(input,init={})=>{
   const url=String(input);
   if(url.includes("/contents/")){
    if(init.method==="PUT"){
     const payload=JSON.parse(init.body);
     live.landmarks=JSON.parse(Buffer.from(payload.content,"base64").toString("utf8")).landmarks;
     live.updatedAt= new Date().toISOString();
     return new Response(JSON.stringify({commit:{sha:"qa-gallery-delete-commit"}}),{status:200,headers:{"Content-Type":"application/json"}});
    }
    return new Response(JSON.stringify({sha:"qa-gallery-delete-sha",content:Buffer.from(JSON.stringify(live)).toString("base64")}),{status:200,headers:{"Content-Type":"application/json"}});
   }
   throw new Error("Unexpected fetch in gallery deletion test: "+url);
  };
  const unauthenticated=await worker.fetch(request("/admin/gallery-media"),env);
  assert.equal(unauthenticated.status,401);
  const editorDenied=await worker.fetch(request("/admin/gallery-media","GET",undefined,editorToken),env);
  assert.equal(editorDenied.status,403);
  const noPreviewSession=await worker.fetch(request("/review/photo-submissions/media?id=00000000-0000-4000-8000-000000000000"),env);
  assert.equal(noPreviewSession.status,401);

  const form=new FormData();
  form.append("attachment",new Blob([new Uint8Array([7,8,9,10])],{type:"image/webp"}),"qa-gallery-temp.webp");
  form.append("mediaType","photo");form.append("name","QA TEMP TEST");form.append("title","[QA-TEMP-TEST]");
  form.append("landmarkName","[QA-TEMP-TEST]");form.append("location","عزلة الاختبار");
  form.append("body","عنصر مؤقت لاختبار مسار نشر وحذف الوسائط.");form.append("source","اختبار آلي محلي");
  form.append("photographer","مصور اختبار حقيقي");form.append("publishConsent","true");
  const upload=await worker.fetch(new Request("https://worker.test/public/photo-submissions",{method:"POST",body:form}),env);
  const pending=await upload.json();
  assert.equal(upload.status,201,JSON.stringify(pending));
  assert.equal(db.rows.get(pending.id)?.status,"pending");
  assert.equal(objects.has("visitor-media/pending/"+pending.id),true);
  mediaIdRef.value=pending.id;

  const editorPreview=await worker.fetch(request("/review/photo-submissions/media?id="+pending.id,"GET",undefined,editorToken),env);
  assert.equal(editorPreview.status,403);
  const rootPreview=await worker.fetch(request("/review/photo-submissions/media?id="+pending.id,"GET",undefined,rootToken),env);
  assert.equal(rootPreview.status,200);
  assert.equal((await rootPreview.arrayBuffer()).byteLength,4);

  const approved=await worker.fetch(request("/review/photo-submissions","PATCH",{id:pending.id,action:"approve"},rootToken),env);
  assert.equal(approved.status,200);
  const galleryItemId="visitor-photo-"+pending.id.replace(/-/g,"").slice(0,18);
  assert.equal(live.landmarks.some(item=>item.id===galleryItemId),true);
  assert.equal(db.rows.get(pending.id).status,"approved");

  const list=await worker.fetch(request("/admin/gallery-media","GET",undefined,rootToken),env);
  const listing=await list.json();
  assert.equal(list.status,200);
  assert.equal(listing.source,"D1");
  assert.equal(listing.items.length,1);
  assert.equal(listing.items[0].id,pending.id);
  assert.equal(listing.items[0].galleryItemId,galleryItemId);

  const adminPreviewUnauth=await worker.fetch(request("/admin/gallery-media/media?id="+pending.id),env);
  assert.equal(adminPreviewUnauth.status,401);
  const adminPreviewEditor=await worker.fetch(request("/admin/gallery-media/media?id="+pending.id,"GET",undefined,editorToken),env);
  assert.equal(adminPreviewEditor.status,403);
  const adminPreview=await worker.fetch(request("/admin/gallery-media/media?id="+pending.id,"GET",undefined,rootToken),env);
  assert.equal(adminPreview.status,200);
  assert.equal(adminPreview.headers.get("content-type"),"image/webp");
  assert.equal((await adminPreview.arrayBuffer()).byteLength,4);

  const deleteUnauth=await worker.fetch(request("/admin/gallery-media","DELETE",{id:pending.id,galleryItemId}),env);
  assert.equal(deleteUnauth.status,401);
  const deleteEditor=await worker.fetch(request("/admin/gallery-media","DELETE",{id:pending.id,galleryItemId},editorToken),env);
  assert.equal(deleteEditor.status,403);
  const deleted=await worker.fetch(request("/admin/gallery-media","DELETE",{id:pending.id,galleryItemId},rootToken),env);
  const deletedBody=await deleted.json();
  assert.equal(deleted.status,200,JSON.stringify(deletedBody));
  assert.equal(deletedBody.r2Deleted,true);
  assert.equal(deletedBody.tombstone,true);
  assert.equal(db.rows.get(pending.id).status,"rejected");
  assert.equal(db.tombstones.has(pending.id),true);
  assert.equal(objects.has("visitor-media/published/"+pending.id),false);
  assert.equal(objects.has("visitor-media/pending/"+pending.id),false);
  assert.equal(await bucket.head("visitor-media/published/"+pending.id),null);

  const publicMedia=await worker.fetch(request("/public/photo-submissions/media?id="+pending.id),env);
  assert.equal(publicMedia.status,404);
  const previewAfterDelete=await worker.fetch(request("/admin/gallery-media/media?id="+pending.id,"GET",undefined,rootToken),env);
  assert.equal(previewAfterDelete.status,404);
  const listAfterDelete=await worker.fetch(request("/admin/gallery-media","GET",undefined,rootToken),env);
  assert.deepEqual((await listAfterDelete.json()).items,[]);

  const staleSnapshot={...live,landmarks:[...live.landmarks,{...live.landmarks[0],id:galleryItemId,image_url:"https://hubaish-cms.baraagpt6.workers.dev/public/photo-submissions/media?id="+pending.id}]};
  await admins.put("live-content:published",JSON.stringify(staleSnapshot));
  const publicFeed=await worker.fetch(request("/api/live-content"),env);
  const publicBody=await publicFeed.json();
  assert.equal(publicFeed.status,200);
  assert.equal(publicBody.content.landmarks.some(item=>item.id===galleryItemId),false,"D1 tombstones must suppress stale KV media snapshots");
  const audit=await admins.get("audit:latest","json");
  assert.ok(audit.some(event=>event.action==="delete_published_gallery_media"&&event.target===pending.id));
  const updates=await admins.get("updates:latest","json");
  assert.ok(!updates.items.some(item=>item.targetId===galleryItemId));
 }finally{globalThis.fetch=originalFetch;}
});

test("moderator queue refresh reads successful D1 results without calling KV.list",async()=>{
 const admins=new KV({"user:root":admin});
 admins.list=async()=>{throw new Error("KV.list must not be called for the D1 review queue")};
 const db=new MediaDB(),id="77777777-7777-4777-8777-777777777777";
 db.rows.set(id,{id,media_type:"photo",status:"pending",storage_provider:"r2",storage_path:"visitor-media/pending/"+id,mime_type:"image/webp",byte_size:128,metadata_json:JSON.stringify({name:"مالك حقيقي",photographer:"مصوّر حقيقي",title:"طلب D1",landmarkName:"قرية الاختبار",location:"عزلة الاختبار",body:"عنصر للمراجعة"}),submitted_at:"2026-12-26T09:00:00.000Z"});
 const env={ADMINS:admins,DB:db,SESSION_SECRET:SECRET,GITHUB_TOKEN:"d1-queue-test-token"};
 const response=await worker.fetch(request("/review/photo-submissions","GET",undefined,await token()),env);
 const body=await response.json();
 assert.equal(response.status,200,JSON.stringify(body));
 assert.equal(body.source,"D1");
 assert.equal(body.listDegraded,false);
 assert.equal(body.submissions.length,1);
 assert.equal(body.submissions[0].id,id);
});
