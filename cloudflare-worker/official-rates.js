const KEY="community:official-daily-rates:v1";
const LOCK="community:official-daily-rates:refresh-lock";
const ATTEMPT_KEY="community:official-daily-rates:last-attempt:v1";
const DEFAULT_SOURCE_URL="https://centralbank.gov.ye/Home/ExchangeRateReport?page=&print=1&tmpl=component";
const MAX_REPORT_AGE_MS=48*60*60*1000;
const MAX_FETCH_AGE_MS=12*60*60*1000;
const RATE_NAMES={USD:"الدولار الأمريكي",SAR:"الريال السعودي",GBP:"الجنيه الإسترليني",EUR:"اليورو",KWD:"الدينار الكويتي",AED:"الدرهم الإماراتي",EGP:"الجنيه المصري",BHD:"الدينار البحريني",QAR:"الريال القطري",JOD:"الدينار الأردني",JPY:"الين الياباني",CHF:"الفرنك السويسري",SEK:"الكرونة السويدية",OMR:"الريال العُماني",CNY:"اليوان الصيني"};
const nowIso=()=>new Date().toISOString();
function dateOnly(value){
 const raw=String(value||"").trim();
 let m=raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/),y,mo,d;
 if(m){d=Number(m[1]);mo=Number(m[2]);y=Number(m[3]);}
 else if((m=raw.match(/^(\d{4})-(\d{2})-(\d{2})(?:T|$)/))){y=Number(m[1]);mo=Number(m[2]);d=Number(m[3]);}
 else return null;
 const date=new Date(Date.UTC(y,mo-1,d));
 if(!y||mo<1||mo>12||d<1||d>31||date.getUTCFullYear()!==y||date.getUTCMonth()!==mo-1||date.getUTCDate()!==d)return null;
 return date.toISOString().slice(0,10);
}
function stripHtml(value){
 return String(value||"").replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi," ")
  .replace(/<style\b[^>]*>[\s\S]*?<\/style\s*>/gi," ")
  .replace(/<[^>]+>/g," ").replace(/&nbsp;|&#160;/gi," ")
  .replace(/&amp;/gi,"&").replace(/&quot;/gi,'"').replace(/&#39;|&apos;/gi,"'")
  .replace(/&[a-z]+;/gi," ").replace(/\s+/g," ").trim();
}
function numericCells(value){
 return String(value||"").match(/(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g)?.map(x=>Number(x.replace(/,/g,""))).filter(x=>Number.isFinite(x)&&x>0)||[];
}
function extractOfficialRows(html){
 const output=[],seen=new Set(),allowed=new Set(Object.keys(RATE_NAMES));
 const tableRows=[...String(html||"").matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
 for(const row of tableRows){
  const cells=[...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(cell=>stripHtml(cell[1]));
  if(!cells.length)continue;
  const codeMatch=cells.map(value=>value.toUpperCase()==="EURO"?"EUR":value.toUpperCase()).find(code=>allowed.has(code));
  if(!codeMatch||seen.has(codeMatch))continue;
  const index=cells.findIndex(value=>(value.toUpperCase()==="EURO"?"EUR":value.toUpperCase())===codeMatch);
  const values=cells.slice(index+1).flatMap(numericCells);
  if(values.length<2)continue;
  seen.add(codeMatch);output.push({currency:codeMatch,bid:values[0],ask:values[1]});
 }
 if(output.length)return output;
 const visible=stripHtml(html);
 for(const row of visible.matchAll(/\b(USD|SAR|GBP|EURO|EUR|KWD|AED|EGP|BHD|QAR|JOD|JPY|CHF|SEK|OMR|CNY)\b\s+([0-9][0-9,]*(?:\.[0-9]+)?)\s+([0-9][0-9,]*(?:\.[0-9]+)?)/gi)){
  const raw=row[1].toUpperCase(),currency=raw==="EURO"?"EUR":raw;
  const bid=Number(row[2].replace(/,/g,"")),ask=Number(row[3].replace(/,/g,""));
  if(!seen.has(currency)&&Number.isFinite(bid)&&Number.isFinite(ask)&&bid>0&&ask>0){seen.add(currency);output.push({currency,bid,ask});}
 }
 return output;
}
export function officialRateSnapshotStatus(snapshot,now=Date.now()){
 const fetchedAt=Date.parse(snapshot?.fetchedAt||"");
 const reportDate=dateOnly(snapshot?.sourceDate||"");
 if(!Number.isFinite(fetchedAt)||!reportDate||!Array.isArray(snapshot?.rates)||!snapshot.rates.length)return "unavailable";
 const reportEnd=Date.parse(reportDate+"T23:59:59.999Z"),reportAge=now-reportEnd,fetchAge=now-fetchedAt;
 return reportAge>=-24*60*60*1000&&reportAge<=MAX_REPORT_AGE_MS&&fetchAge>=-5*60*1000&&fetchAge<=MAX_FETCH_AGE_MS?"fresh":"stale";
}
export function parseOfficialCentralBankReport(html,fetchedAt=nowIso(),sourceUrl=DEFAULT_SOURCE_URL,sourceName="البنك المركزي اليمني"){
 const visible=stripHtml(html);
 const dateMatch=visible.match(/THE\s+OFFICIAL\s+EXCHANGE\s+RATES\s+AGAINST\s+YER\s*:?\s*(\d{1,2}\/\d{1,2}\/\d{4}|\d{4}-\d{2}-\d{2})/i);
 const sourceDate=dateOnly(dateMatch?.[1]);
 if(!sourceDate)throw new Error("The Central Bank report date is missing or invalid.");
 const rates=extractOfficialRows(html);
 if(!rates.some(row=>row.currency==="USD")||!rates.some(row=>row.currency==="SAR"))throw new Error("The Central Bank report has no valid USD and SAR reference quotes.");
 return {schemaVersion:1,sourceName:String(sourceName||"البنك المركزي اليمني").trim().slice(0,120),sourceUrl,sourceDate,fetchedAt,updatedAt:fetchedAt,quoteType:"official_reference",rates,status:"stale"};
}
async function readSnapshot(env){
 let fromD1=null,fromKv=null;
 if(env.DB?.prepare){
  try{
   const result=await env.DB.prepare("SELECT data_json FROM daily_market_rates WHERE id=? LIMIT 1").bind("current").all();
   const raw=result?.results?.[0]?.data_json;
   if(raw)fromD1=JSON.parse(raw);
  }catch{}
 }
 if(env.ADMINS){try{fromKv=await env.ADMINS.get(KEY,"json")}catch{}}
 const d1Time=Date.parse(fromD1?.fetchedAt||""),kvTime=Date.parse(fromKv?.fetchedAt||"");
 const useKv=Number.isFinite(kvTime)&&(!Number.isFinite(d1Time)||kvTime>d1Time);
 const selected=useKv?fromKv:fromD1||fromKv;
 return selected?{...selected,storage:{d1:!!fromD1,kv:!!fromKv}}:null;
}
async function saveSnapshot(env,snapshot){
 let d1=false,kv=false;
 if(env.DB?.prepare){
  try{
   await env.DB.prepare("INSERT INTO daily_market_rates(id,source_name,source_url,source_date,fetched_at,status,data_json) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET source_name=excluded.source_name,source_url=excluded.source_url,source_date=excluded.source_date,fetched_at=excluded.fetched_at,status=excluded.status,data_json=excluded.data_json")
    .bind("current",snapshot.sourceName,snapshot.sourceUrl,snapshot.sourceDate,snapshot.fetchedAt,snapshot.status,JSON.stringify(snapshot)).run();
   d1=true;
  }catch{}
 }
 if(env.ADMINS){try{await env.ADMINS.put(KEY,JSON.stringify(snapshot),{expirationTtl:60*60*24*30});kv=true}catch{}}
 if(!d1&&!kv)throw new Error("Could not persist the official rates snapshot to D1 or KV.");
 return {...snapshot,storage:{d1,kv}};
}
async function recordRateAttempt(env,attempt){
 if(!env.ADMINS)return;
 try{await env.ADMINS.put(ATTEMPT_KEY,JSON.stringify(attempt),{expirationTtl:60*60*24*30})}catch{}
}
export async function refreshOfficialDailyRates(env){
 const sourceUrl=String(env.HUBAISH_RATES_SOURCE_URL||DEFAULT_SOURCE_URL).trim();
 const sourceName=String(env.HUBAISH_RATES_SOURCE_NAME||"البنك المركزي اليمني").trim().slice(0,120);
 const attemptedAt=nowIso();
 let source;
 try{
  source=new URL(sourceUrl);
  if(source.protocol!=="https:"||source.username||source.password||/^(localhost|127\.|10\.|192\.168\.|169\.254\.)/i.test(source.hostname))throw new Error("Rates source must be a public HTTPS endpoint.");
  await recordRateAttempt(env,{attemptedAt,sourceUrl,status:"fetching"});
  const response=await fetch(source.href,{headers:{Accept:"text/html,application/json;q=0.9"},...(typeof AbortSignal!=="undefined"&&AbortSignal.timeout?{signal:AbortSignal.timeout(12000)}:{})});
  if(!response.ok)throw new Error("Rates source returned HTTP "+response.status+".");
  const raw=await response.text();if(raw.length>600000)throw new Error("Rates source response exceeds the allowed size.");
  const fetchedAt=nowIso();let snapshot;
  if(["centralbank.gov.ye","www.centralbank.gov.ye"].includes(source.hostname.toLowerCase())&&source.pathname.toLowerCase()==="/home/exchangeratereport"){
   snapshot=parseOfficialCentralBankReport(raw,fetchedAt,source.href,sourceName);
  }else{
   let payload;try{payload=JSON.parse(raw)}catch{throw new Error("Custom rates source must return a dated JSON document.");}
   const sourceDate=dateOnly(payload.sourceDate||payload.reportDate||payload.date||payload.sourceUpdatedAt);
   const rows=Array.isArray(payload.rates)?payload.rates:Object.entries(payload.rates||{}).map(([currency,value])=>({currency,...value}));
   if(!sourceDate||!rows.length)throw new Error("Custom rates JSON must include sourceDate and rates.");
   const parsedRates=rows.map(row=>({currency:String(row.currency||row.code||"").toUpperCase(),bid:Number(row.bid??row.buy),ask:Number(row.ask??row.sell)}))
    .filter(row=>/^[A-Z]{3}$/.test(row.currency)&&Number.isFinite(row.bid)&&Number.isFinite(row.ask)&&row.bid>0&&row.ask>0);
   if(!parsedRates.some(row=>row.currency==="USD")||!parsedRates.some(row=>row.currency==="SAR"))throw new Error("Custom rates JSON must include USD and SAR bid/ask values.");
   snapshot={schemaVersion:1,sourceName:String(payload.sourceName||sourceName).trim().slice(0,120),sourceUrl:source.href,sourceDate,fetchedAt,updatedAt:fetchedAt,quoteType:"official_reference",rates:parsedRates,status:"stale"};
  }
  snapshot.status=officialRateSnapshotStatus(snapshot);
  const saved=await saveSnapshot(env,snapshot);
  await recordRateAttempt(env,{attemptedAt,sourceUrl,status:"completed",sourceName:saved.sourceName,sourceDate:saved.sourceDate,fetchedAt:saved.fetchedAt,rateCount:saved.rates.length,ageStatus:saved.status,storage:saved.storage||null});
  return saved;
 }catch(error){
  const message=String(error?.message||"Refresh failed").replace(/[\r\n\t]/g," ").slice(0,180);
  await recordRateAttempt(env,{attemptedAt,sourceUrl,status:"failed",error:message});
  throw error;
 }
}
export async function getOfficialRateSnapshot(env,refreshIfNeeded=true){
 let snapshot=await readSnapshot(env);
 if(refreshIfNeeded&&(!snapshot||officialRateSnapshotStatus(snapshot)!=="fresh"||Date.now()-Date.parse(snapshot.fetchedAt||"")>=6*60*60*1000)){
  let locked=false;
  if(env.ADMINS){
   try{
    const current=await env.ADMINS.get(LOCK,"json");
    const configuredSource=String(env.HUBAISH_RATES_SOURCE_URL||DEFAULT_SOURCE_URL).trim();
    const previousAttempt=Date.parse(current?.attemptedAt||"");
    const sourceChanged=current?.sourceUrl!==configuredSource;
    const lockExpired=!Number.isFinite(previousAttempt)||Date.now()-previousAttempt>=6*60*60*1000;
    if(!current||sourceChanged||lockExpired){
      await env.ADMINS.put(LOCK,JSON.stringify({attemptedAt:nowIso(),sourceUrl:configuredSource}),{expirationTtl:6*60*60});
      locked=true;
    }
   }catch{}
  }
  if(locked||!env.ADMINS){
   try{snapshot=await refreshOfficialDailyRates(env)}
   catch{snapshot=snapshot?{...snapshot,status:officialRateSnapshotStatus(snapshot),lastAttemptFailed:true}:null}
  }
 }
 return snapshot;
}
export async function buildPublicDailyRates(env,{localMarketSnapshot=null,manualStore=null}={}){
 const now=Date.now(),snapshot=await getOfficialRateSnapshot(env,false),officialStatus=officialRateSnapshotStatus(snapshot,now);
 let lastAttempt=null;
 try{lastAttempt=await env.ADMINS?.get?.(ATTEMPT_KEY,"json")||null}catch{}
 const hasOfficialRows=officialStatus!=="unavailable"&&Array.isArray(snapshot?.rates)&&snapshot.rates.some(row=>row.currency==="USD"&&Number(row.bid)>0&&Number(row.ask)>0)&&snapshot.rates.some(row=>row.currency==="SAR"&&Number(row.bid)>0&&Number(row.ask)>0)&&!!snapshot?.sourceDate&&!!snapshot?.fetchedAt;
 const manual=Array.isArray(manualStore?.rates)?manualStore.rates.filter(item=>{
  const stamp=Date.parse(item?.updatedAt||"");
  return !!String(item?.source||"").trim()&&Number.isFinite(Number(item?.value))&&Number(item.value)>0&&Number.isFinite(stamp)&&now-stamp>=0&&now-stamp<=48*60*60*1000;
 }).map(item=>({...item,sourceDate:item.sourceDate||String(item.updatedAt).slice(0,10)})):[];
 let rates=[],marketRates;
 if(hasOfficialRows){
  const fallback=officialStatus!=="fresh";
  rates=snapshot.rates.filter(row=>/^[A-Z]{3}$/.test(String(row.currency||""))&&Number.isFinite(Number(row.bid))&&Number(row.bid)>0&&Number.isFinite(Number(row.ask))&&Number(row.ask)>0).flatMap(row=>[
   {id:"official-"+row.currency+"-bid",type:"currency",name:(RATE_NAMES[row.currency]||row.currency)+" — شراء",value:Number(row.bid),unit:"ريال يمني",source:snapshot.sourceName,sourceUrl:snapshot.sourceUrl,updatedAt:snapshot.fetchedAt,sourceDate:snapshot.sourceDate,quoteSide:"bid",fallback},
   {id:"official-"+row.currency+"-ask",type:"currency",name:(RATE_NAMES[row.currency]||row.currency)+" — بيع",value:Number(row.ask),unit:"ريال يمني",source:snapshot.sourceName,sourceUrl:snapshot.sourceUrl,updatedAt:snapshot.fetchedAt,sourceDate:snapshot.sourceDate,quoteSide:"ask",fallback}
  ]);
  rates=[...rates,...manual];
  marketRates={status:fallback?"stale_fallback":"fresh",sourceName:snapshot.sourceName||null,sourceUrl:snapshot.sourceUrl||null,sourceDate:snapshot.sourceDate||null,fetchedAt:snapshot.fetchedAt||null,storage:snapshot.storage||null,fallback,fallbackType:fallback?"official_snapshot":null,lastAttemptFailed:lastAttempt?.status==="failed",lastAttempt};
 }else if(manual.length){
  rates=manual;
  const latest=manual.map(row=>row.updatedAt).sort((a,b)=>Date.parse(b)-Date.parse(a))[0];
  marketRates={status:"manual_fallback",sourceName:manual[0].source||"أسعار يدوية موثقة",sourceUrl:manual[0].sourceUrl||null,sourceDate:latest?String(latest).slice(0,10):null,fetchedAt:manualStore?.updatedAt||latest||null,storage:manualStore?.storage||null,fallback:true,fallbackType:"manual",lastAttemptFailed:lastAttempt?.status==="failed",lastAttempt};
 }else{
  const localRows=[];
  for(const marketKey of ["sanaa","aden"]){
   const market=localMarketSnapshot?.markets?.[marketKey];
   for(const currency of ["USD","SAR"]){
    const quote=market?.rates?.[currency];
    for(const side of ["buy","sell"]){
     const value=Number(quote?.[side]);
     const timestamp=quote?.[side+"UpdatedAt"]||quote?.updatedAt||localMarketSnapshot?.sourceUpdatedAt||"";
     const stamp=Date.parse(timestamp);
     if(!Number.isFinite(value)||value<=0||!Number.isFinite(stamp)||stamp>now)continue;
     const updatedAt=new Date(stamp).toISOString();
     localRows.push({id:"market-"+marketKey+"-"+currency+"-"+side,type:"currency",name:(RATE_NAMES[currency]||currency)+" — "+(side==="buy"?"شراء":"بيع"),value,unit:"ريال يمني",source:quote.source||localMarketSnapshot.source||"مصدر السوق المحلي",sourceUrl:quote.sourceUrl||localMarketSnapshot.sourceUrl||"",updatedAt,sourceDate:updatedAt.slice(0,10),quoteSide:side,market:market.name||marketKey,fallback:true});
    }
   }
  }
  if(localRows.length){
   rates=localRows;
   const sourceUpdatedAt=localMarketSnapshot.sourceUpdatedAt||localRows.map(row=>row.updatedAt).sort()[0];
   const sourceStamp=Date.parse(sourceUpdatedAt||"");
   const localStale=localMarketSnapshot.stale===true||!Number.isFinite(sourceStamp)||now-sourceStamp>24*60*60*1000;
   marketRates={status:localStale?"stale_market_fallback":"market_fallback",sourceName:localMarketSnapshot.source||localRows[0].source,sourceUrl:localMarketSnapshot.sourceUrl||localRows[0].sourceUrl,sourceDate:sourceUpdatedAt?String(sourceUpdatedAt).slice(0,10):null,fetchedAt:localMarketSnapshot.updatedAt||null,storage:localMarketSnapshot.storage||null,fallback:true,fallbackType:"local_market",lastAttemptFailed:lastAttempt?.status==="failed",lastAttempt};
  }else{
   marketRates={status:"unavailable",sourceName:null,sourceUrl:null,sourceDate:null,fetchedAt:null,storage:null,fallback:false,fallbackType:null,lastAttemptFailed:lastAttempt?.status==="failed",lastAttempt};
  }
 }
 rates=rates.slice(0,30);
 const timestamps=rates.map(row=>Date.parse(row.updatedAt||"")).filter(value=>Number.isFinite(value)&&value<=now);
 const updatedAt=timestamps.length?new Date(Math.max(...timestamps)).toISOString():null;
 return {schemaVersion:1,rates,marketRates:{...marketRates,manualUpdatedAt:manualStore?.updatedAt||null},updatedAt,checkedAt:new Date(now).toISOString(),manualUpdatedAt:manualStore?.updatedAt||null,manualStorage:manualStore?.storage||null,sourcePolicy:"تعرض الأسعار الرسمية من تقرير البنك المركزي مع تاريخ التقرير. عند تعذر جلب التقرير، يعرض آخر تقرير رسمي محفوظ إن وجد، ثم الأسعار اليدوية المنشورة المؤرخة إن وجدت، وإلا أسعار السوق المحلي المحفوظة باسم مصدرها وتاريخ السعر الفعلي. لا تُنسب أسعار السوق المحلي إلى البنك المركزي."};
}
export async function getOfficialRateDiagnostics(env){
 const snapshot=await getOfficialRateSnapshot(env,false);
 let lastAttempt=null;try{lastAttempt=await env.ADMINS?.get?.(ATTEMPT_KEY,"json")||null}catch{}
 let d1Ok=false,kvOk=false,pushSubscribers=null;
 if(env.DB?.prepare){
  try{const ping=await env.DB.prepare("SELECT 1 AS ok").bind().all();d1Ok=Array.isArray(ping?.results)}catch{}
  try{const row=await env.DB.prepare("SELECT COUNT(*) AS total FROM push_subscriptions").bind().first();pushSubscribers=Number(row?.total||0)}catch{}
 }
 if(env.ADMINS){try{await env.ADMINS.get(KEY);kvOk=true}catch{}}
 if(pushSubscribers===null&&env.ADMINS){try{const result=await env.ADMINS.list({prefix:"smart-push:",limit:1000});pushSubscribers=Array.isArray(result?.keys)?result.keys.length:null}catch{}}
 return {d1Ok,kvOk,pushSubscribers,lastAttempt,marketRates:{status:officialRateSnapshotStatus(snapshot),sourceName:snapshot?.sourceName||null,sourceUrl:snapshot?.sourceUrl||null,sourceDate:snapshot?.sourceDate||null,fetchedAt:snapshot?.fetchedAt||null,storage:snapshot?.storage||null,lastAttemptFailed:snapshot?.lastAttemptFailed===true},checkedAt:nowIso()};
}
