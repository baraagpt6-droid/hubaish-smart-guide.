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
  constructor(){this.rows=new Map();}
  prepare(sql){
    const db=this;
    return {
      async all(){return {results:[...db.rows.values()]}},
      bind(...values){return {
      async run(){
        if(sql.startsWith("INSERT INTO visitor_media_submissions")){
          const [id,mediaType,status,provider,fileId,path,mime,size,metadata,submittedAt]=values;
          db.rows.set(id,{id,media_type:mediaType,status,storage_provider:provider,storage_file_id:fileId,storage_path:path,mime_type:mime,byte_size:size,metadata_json:metadata,submitted_at:submittedAt});
          return {meta:{changes:1}};
        }
        if(sql.startsWith("DELETE FROM visitor_media_submissions"))return {meta:{changes:db.rows.delete(values[0])?1:0}};
        if(sql.startsWith("UPDATE visitor_media_submissions")){const row=db.rows.get(values[3]);if(row){row.status=sql.includes("status='rejected'")?"rejected":"approved";row.reviewed_at=values[0];row.reviewed_by=values[1];row.metadata_json=values[2];}return {meta:{changes:row?1:0}};}
        return {meta:{changes:0}};
      },
      async all(){return {results:[...db.rows.values()]}},
      async first(){return null;}
    }}};
  }
}
const admin={username:"root",displayName:"Root",role:"super_admin",sessionVersion:"root-v1"};
async function token(){
  const payload={sub:"root",role:"super_admin",ver:"root-v1",exp:Date.now()+3600000};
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
  const db=new MediaDB();
  const env={ADMINS:admins,DB:db,IMAGEKIT_CONFIG:imagekitConfig,SESSION_SECRET:SECRET,GITHUB_TOKEN:"test-token",REQUIRE_UGC_CONSENT:"0"};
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
    assert.equal(payload.storage,"imagekit");
    const stored=await admins.get("photo-submission:"+payload.id,"json");
    assert.equal(stored.attachment.storage,"imagekit");
    assert.equal("dataUrl" in stored.attachment,false);
    assert.equal(JSON.stringify(stored).includes("AAAA"),false);
    assert.equal(db.rows.has(payload.id),true);
    assert.equal(db.rows.get(payload.id).storage_file_id,fileDetails.fileId);
    assert.equal(JSON.stringify(db.rows.get(payload.id)).includes("dataUrl"),false);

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
  }finally{globalThis.fetch=originalFetch;}
});


test("1.0.426 keeps photo uploads in KV but refuses inline or multipart video without private storage",async()=>{
  const admins=new KV({"user:root":admin});
  const env={ADMINS:admins,SESSION_SECRET:SECRET,GITHUB_TOKEN:"legacy-test-token",REQUIRE_UGC_CONSENT:"0"};
  const photo=await worker.fetch(request("/public/photo-submissions","POST",{
    mediaType:"photo",name:"مساهم",title:"صورة حبيش",landmarkName:"معلم حبيش",location:"قرية حضار",
    body:"صورة للاختبار مع حق نشر واضح.",source:"",photographer:"مصور الاختبار",license:"CC BY 4.0",
    publishConsent:true,attachment:{name:"photo.webp",mimeType:"image/webp",dataUrl:"data:image/webp;base64,AAAA"}
  }),env);
  assert.equal(photo.status,201);
  const photoResult=await photo.json();
  assert.equal(photoResult.status,"pending");
  assert.equal((await admins.get("photo-submission:"+photoResult.id,"json")).mediaType,"photo");

  const video=await worker.fetch(request("/public/photo-submissions","POST",{
    mediaType:"video",name:"مساهم",title:"فيديو حبيش",landmarkName:"وادي حبيش",location:"قرية حضار",
    body:"فيديو للاختبار مع حق نشر واضح.",source:"",photographer:"مصور الاختبار",license:"CC BY 4.0",
    publishConsent:true,attachment:{name:"video.mp4",mimeType:"video/mp4",dataUrl:"data:video/mp4;base64,AAAA"}
  }),env);
  assert.equal(video.status,503);
  assert.equal((await video.json()).code,"PRIVATE_MEDIA_STORAGE_REQUIRED");

  const form=new FormData();
  form.append("attachment",new Blob([new Uint8Array([0,1,2])],{type:"video/mp4"}),"video.mp4");
  form.append("mediaType","video");
  form.append("name","مساهم");
  form.append("title","فيديو multipart");
  form.append("landmarkName","وادي حبيش");
  form.append("location","قرية حضار");
  form.append("body","فيديو multipart لاختبار التوافق.");
  form.append("source","");
  form.append("photographer","مصور الاختبار");
  form.append("publishConsent","true");
  const multipart=await worker.fetch(new Request("https://worker.test/public/photo-submissions",{
    method:"POST",body:form
  }),env);
  assert.equal(multipart.status,503);
  assert.equal((await multipart.json()).code,"PRIVATE_MEDIA_STORAGE_REQUIRED");

  const pendingKeys=[...admins.map.keys()].filter(key=>key.startsWith("photo-submission:"));
  assert.deepEqual(pendingKeys,["photo-submission:"+photoResult.id]);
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


test("R2 visitor photo upload records pending moderation in D1 and KV, previews privately, and rejects without deleting the audit row", async () => {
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
      return {body:new Blob([bytes]).stream(),size:bytes.length,writeHttpMetadata(headers){headers["Content-Type"]=item.contentType;}};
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
  const row=db.rows.get(payload.id);
  assert.equal(row.status,"pending");
  assert.equal(row.storage_provider,"r2");
  assert.equal(row.storage_path,"visitor-media/"+payload.id);
  assert.equal(objects.has(row.storage_path),true);
  const pending=await admins.get("photo-submission:"+payload.id,"json");
  assert.equal(pending.status,"pending");
  assert.equal(pending.attachment.storage,"r2");
  const publicPending=await worker.fetch(request("/public/photo-submissions/media?id="+payload.id),env);
  assert.equal(publicPending.status,404);
  const preview=await worker.fetch(request("/review/photo-submissions/media?id="+payload.id,"GET",undefined,authToken),env);
  assert.equal(preview.status,200);
  assert.equal(preview.headers.get("content-type"),"image/webp");
  assert.equal((await preview.arrayBuffer()).byteLength,6);
  const rangeRequest=new Request("https://worker.test/review/photo-submissions/media?id="+payload.id,{headers:{Authorization:"Bearer "+authToken,Range:"bytes=1-3"}});
  const partial=await worker.fetch(rangeRequest,env);
  assert.equal(partial.status,206);
  assert.equal(partial.headers.get("content-range"),"bytes 1-3/6");
  assert.equal((await partial.arrayBuffer()).byteLength,3);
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
  assert.equal(pending.status,"pending");
  assert.equal(pending.mediaUrl,mediaUrl);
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
  assert.equal(published.status,"approved");
  assert.equal(published.mediaUrl,mediaUrl);
  assert.equal(await admins.get("photo-submission:"+payload.id,"json"),null);
});
