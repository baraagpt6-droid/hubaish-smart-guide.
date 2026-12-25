import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const OUT='C:/Users/baraa/Pictures/Hubaish-v133-AskMe-QA';
fs.mkdirSync(OUT,{recursive:true});
const browser=await chromium.connectOverCDP('http://127.0.0.1:9222');
const report={device:'Pixel_7',viewport:null,services:{},home:{},failures:[]};
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let page;
const snapshot=async()=>{
 return page.evaluate(()=>{
  const rect=e=>{if(!e)return null;const r=e.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
  const q=s=>document.querySelector(s);
  const b=q('.hoopoe-guide-bubble'),t=q('.hoopoe-guide-target,.hoopoe-guide-tour-target');
  const nav=rect(q('.bottom-nav')),header=rect(q('#appHeader')),br=rect(b),tr=rect(t);
  const gap=br&&tr?(br.bottom<=tr.top?tr.top-br.bottom:tr.bottom<=br.top?br.top-tr.bottom:-1):null;
  return {activeView:q('.view-section.active')?.id,tab:q('.nav-btn.active')?.dataset.tab,
   scrollTop:document.scrollingElement?.scrollTop||0,
   servicesEntryHidden:q('#view-services .ux-services-entry')?.hidden??null,
   servicesChildCount:[...document.querySelectorAll('#view-services .ux-services-screen')].filter(x=>!x.hidden).length,
   bubbleHidden:b?.hidden??true,bubbleTitle:q('.hoopoe-guide-bubble-title')?.innerText||null,
   bubbleAria:b?.getAttribute('aria-label')||null,progress:q('.hoopoe-guide-progress')?.innerText||null,
   bubbleRect:br,targetRect:tr,targetGap:Number(b?.dataset.targetGap??-1),verticalGap:gap,
   viewport:{width:innerWidth,height:innerHeight},header,nav,
   targetClass:t?.className||null,targetText:t?.innerText?.slice(0,100)||null};
 });
};
const shot=async name=>page.screenshot({path:path.join(OUT,name+'.png'),animations:'disabled',caret:'hide'});
const home=async()=>{
 await page.evaluate(()=>window.HubaishNavigateToTab?.('home'));
 await page.waitForFunction(()=>document.querySelector('#view-home')?.classList.contains('active'),null,{timeout:10000});
};
const openAsk=async()=>{
 if(!((await snapshot()).bubbleHidden)){
  const dismiss=page.locator('.hoopoe-guide-bubble button').filter({hasText:'إغلاق'}).first();
  if(await dismiss.count() && await dismiss.isVisible().catch(()=>false)) await dismiss.evaluate(el=>el.click());
  else await page.locator('.hoopoe-guide-bubble .hoopoe-guide-close').first().evaluate(el=>el.click()).catch(()=>{});
  await page.waitForFunction(()=>document.querySelector('.hoopoe-guide-bubble')?.hidden===true,null,{timeout:3000}).catch(()=>{});
 }
 await home();
 await page.locator('#homeHoopoeAsk').evaluate(el=>el.click());
 await page.waitForFunction(()=>document.querySelector('.hoopoe-guide-bubble')?.querySelector('.hoopoe-guide-bubble-title')?.innerText==='إيش تشتي يا حبيب؟',null,{timeout:8000});
};
const choose=async label=>{
 const chip=page.locator('.hoopoe-guide-bubble .hoopoe-guide-quick-chip').filter({hasText:label}).first();
 await chip.waitFor({state:'visible',timeout:8000});
 await chip.evaluate(el=>el.click());
 await page.waitForFunction(()=>document.querySelector('.hoopoe-guide-bubble')?.querySelector('.hoopoe-guide-bubble-title')?.innerText==='الهدهد يشرح لك',null,{timeout:12000});
};
const clickBubble=async label=>{
 const x=page.locator('.hoopoe-guide-bubble button').filter({hasText:label}).first();
 await x.waitFor({state:'visible',timeout:8000});
 await x.evaluate(el=>el.click());
};
const checkBubble=async step=>{
 await page.waitForFunction(v=>document.querySelector('.hoopoe-guide-bubble .hoopoe-guide-progress')?.innerText===v,step,{timeout:10000});
 const m=await snapshot();
 assert.equal(m.bubbleHidden,false,step+' bubble visible');
 assert.ok(m.bubbleRect && m.bubbleRect.top>=14 && m.bubbleRect.bottom<=m.viewport.height-10,step+' no viewport clipping');
 assert.ok(m.bubbleRect.left>=8 && m.bubbleRect.right<=m.viewport.width-8,step+' horizontal clamp');
 assert.ok(m.targetRect,step+' live target');
 assert.ok(m.targetGap>=14,step+' target safety gap >=14');
 return m;
};

try{
 page=browser.contexts()[0].pages().find(p=>p.url().includes('localhost'));
 assert.ok(page,'Android WebView target is connected');
 page.setDefaultTimeout(8000);
 report.viewport=await page.evaluate(()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,url:location.href}));
 await page.evaluate(()=>{try{localStorage.setItem('hubaish_hoopoe_seen_sections_v1','[]')}catch{}});
 // Services hint, touch/click-through, persistence, and mini tour.
 await openAsk();
 await choose('الخدمات والوظائف');
 await page.waitForFunction(()=>document.querySelector('#view-services .ux-services-entry')?.hidden===false,null,{timeout:10000});
 await delay(350);
 const servicesOpen=await snapshot();
 assert.equal(servicesOpen.servicesEntryHidden,false,'Services landing visible');
 assert.equal(servicesOpen.servicesChildCount,0,'No child service screen open on entry');
 await shot('09-services-open-landing');
 const touchPoint=await page.evaluate(()=>{
  const card=document.querySelector('.ux-services-entry-grid .ux-services-entry-card');
  const bubble=document.querySelector('.hoopoe-guide-bubble');
  if(!card)return null;
  const r=card.getBoundingClientRect(),b=bubble?.getBoundingClientRect();
  const mascot=document.querySelector('.hoopoe-guide-mascot');
  const m=mascot?.getBoundingClientRect();
  const candidates=[
   {x:r.right-6,y:r.top+Math.min(20,r.height*.2)},
   {x:r.right-6,y:r.bottom-Math.min(18,r.height*.2)},
   {x:r.left+Math.min(18,r.width*.15),y:r.top+Math.min(20,r.height*.2)},
   {x:r.left+Math.min(18,r.width*.15),y:r.bottom-Math.min(18,r.height*.2)}
  ];
  const outside=(point,rect,padding=12)=>!rect||point.x<rect.left-padding||point.x>rect.right+padding||point.y<rect.top-padding||point.y>rect.bottom+padding;
  const p=candidates.find(point=>point.x>=8&&point.x<innerWidth-8&&point.y>=8&&point.y<innerHeight-8&&outside(point,b)&&outside(point,m,10));
  const hit=p?document.elementFromPoint(p.x,p.y):null;
  return p?{...p,hitTarget:hit?.className||hit?.tagName||null,cardRect:{left:r.left,top:r.top,right:r.right,bottom:r.bottom},bubbleRect:b?{left:b.left,top:b.top,right:b.right,bottom:b.bottom}:null,mascotRect:m?{left:m.left,top:m.top,right:m.right,bottom:m.bottom}:null}:null;
 });
 assert.ok(touchPoint,'A safe tap point outside Hudhud must be available on the Services card');
 assert.ok(String(touchPoint.hitTarget).includes('hoopoe-guide-layer'),'Tap point must be intercepted by the full-screen Hudhud layer');
 if(touchPoint){
  const cdp=await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:touchPoint.x,y:touchPoint.y,id:1}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await delay(300);
  await cdp.detach();
 }
 const afterTouch=await snapshot();
 assert.equal(afterTouch.servicesEntryHidden,false,'Tap behind Hudhud must not navigate away from Services landing');
 assert.equal(afterTouch.servicesChildCount,0,'Tap behind Hudhud must not open Facilities child screen');
 await delay(6000);
 const services6s=await snapshot();
 assert.equal(services6s.bubbleHidden,false,'Services Hudhud hint remains visible after six seconds');
 assert.equal(services6s.servicesEntryHidden,false,'Services landing remains visible after six seconds');
 assert.equal(services6s.servicesChildCount,0,'No click-through child after six seconds');
 await shot('10-services-no-click-through-after-6s');
 report.services={opened:servicesOpen,touchPoint,afterTouch,after6s:services6s};
 await clickBubble('اشرح لي هذه الشاشة');
 const services1=await checkBubble('1/2');
 report.services.step1=services1;
 await shot('11-services-tour-1-of-2');
 await clickBubble('التالي');
 const services2=await checkBubble('2/2');
 report.services.step2=services2;
 assert.ok(services2.targetClass?.includes('ux-services-entry-card'),'Step 2 highlights a real landing card');
 await shot('11-services-tour-2-of-2');
 await clickBubble('تم');
 await page.waitForFunction(()=>document.querySelector('.hoopoe-guide-bubble')?.hidden===true,null,{timeout:8000});
 report.services.tourCompleted=true;
 // Re-entry after a nested Facilities view.
 await page.evaluate(()=>{window.HubaishNavigateToTab?.('services');window.HubaishUXOpenServices?.('facilities');});
 await delay(250);
 const nestedBefore=await snapshot();
 await page.evaluate(()=>window.HubaishNavigateToTab?.('home'));
 await openAsk();
 await choose('الخدمات والوظائف');
 await page.waitForFunction(()=>document.querySelector('#view-services .ux-services-entry')?.hidden===false,null,{timeout:10000});
 const servicesReentry=await snapshot();
 assert.equal(servicesReentry.servicesEntryHidden,false,'Services re-entry resets to landing');
 assert.equal(servicesReentry.servicesChildCount,0,'No stale Facilities screen on re-entry');
 await shot('13-services-reentry-landing');
 report.services.reentry={nestedBefore,servicesReentry};

 // Home tour and visible core elements/weather widget non-regression.
 await clickBubble('إغلاق');
 await home();
 await openAsk();
 await clickBubble('اشرح لي هذه الشاشة');
 const home1=await checkBubble('1/2');
 await shot('14-home-tour-1-of-2');
 await clickBubble('التالي');
 const home2=await checkBubble('2/2');
 await shot('14-home-tour-2-of-2');
 await clickBubble('تم');
 await page.waitForFunction(()=>document.querySelector('.hoopoe-guide-bubble')?.hidden===true,null,{timeout:8000});
 const homeCheck=await page.evaluate(()=>({
  activeView:document.querySelector('.view-section.active')?.id,
  weatherExists:!!document.querySelector('#weather-himyar-widget'),
  weatherVisible:!!document.querySelector('#weather-himyar-widget')?.getClientRects().length,
  askVisible:!!document.querySelector('#homeHoopoeAsk')?.getClientRects().length,
  documentScrollTop:document.scrollingElement?.scrollTop
 }));
 assert.equal(homeCheck.activeView,'view-home');
 assert.equal(homeCheck.weatherExists,true);
 report.home={step1:home1,step2:home2,homeCheck};
 fs.writeFileSync(path.join(OUT,'pixel7-askme-v132-final-report.json'),JSON.stringify(report,null,2),'utf8');
 console.log(JSON.stringify(report,null,2));
}catch(error){
 report.failures.push({message:error.message,stack:error.stack});
 fs.writeFileSync(path.join(OUT,'pixel7-askme-v132-final-report.json'),JSON.stringify(report,null,2),'utf8');
 console.error(JSON.stringify(report,null,2));
 process.exitCode=1;
}finally{
 await browser.close();
}
