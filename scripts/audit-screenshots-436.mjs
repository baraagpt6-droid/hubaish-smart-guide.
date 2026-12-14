import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const root=process.cwd();
const out=path.join(root,'release-out','screenshots-en-US');
fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const context=await browser.newContext({viewport:{width:1080,height:1920},deviceScaleFactor:1,isMobile:true,hasTouch:true,locale:'en-US',colorScheme:'light',serviceWorkers:'block'});
await context.route('https://**/*',route=>route.abort());
const page=await context.newPage();
const cdp=await context.newCDPSession(page);
const errors=[];
page.on('pageerror',error=>errors.push(String(error)));
page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
await page.goto('http://127.0.0.1:4174/',{waitUntil:'domcontentloaded',timeout:45000});
await page.waitForTimeout(2500);
await page.evaluate(()=>{const b=document.querySelector('#welcomeSkipBtn');if(b)b.click()});
await page.waitForTimeout(700);

async function clickVisible(selector){
 const el=page.locator(selector).first();
 if(await el.count() && await el.isVisible()) await el.click({timeout:8000});
 else throw new Error('Control not visible: '+selector);
 await page.waitForTimeout(900);
}
async function collectArabic(tabName, viewSelector){
 const texts=await page.locator(viewSelector).evaluate(root=>{
  const visible=el=>{const r=el.getBoundingClientRect();return el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&r.width>0&&r.height>0};
  const nodes=[...root.querySelectorAll('h1,h2,h3,h4,p,button,a,label,summary,span,input,textarea')].filter(visible);
  return [...new Set(nodes.map(n=>(n.innerText||n.getAttribute('aria-label')||n.getAttribute('placeholder')||n.textContent||'').trim()).filter(Boolean))];
 }).catch(()=>[]);
 return {tab:tabName,arabic:texts.filter(t=>/[\u0600-\u06FF]/.test(t)).slice(0,60)};
}
async function shot(name,selector){
 await page.locator(selector).evaluate(el=>el.scrollIntoView({block:'start'})).catch(()=>{});
 await page.waitForTimeout(500);
 const p=path.join(out,name+'.png');
 const captured=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,fromSurface:true});
 fs.writeFileSync(p,Buffer.from(captured.data,'base64'));
 return p;
}
const audit=[];
audit.push(await collectArabic('home-AR-before',' #view-home'));
await clickVisible('.nav-btn[data-tab="heritage"]');
audit.push(await collectArabic('heritage-AR-before','#view-heritage'));
await clickVisible('.nav-btn[data-tab="market"]');
audit.push(await collectArabic('market-AR-before','#view-market'));
await clickVisible('.nav-btn[data-tab="services"]');
audit.push(await collectArabic('services-AR-before','#view-services'));
const lost=page.locator('[data-ux-tab="lost"]');
if(await lost.count()) await lost.click();
await page.waitForTimeout(600);
audit.push(await collectArabic('lost-AR-before','#view-services'));
await clickVisible('.nav-btn[data-tab="more"]');
audit.push(await collectArabic('more-AR-before','#view-more'));

// Switch via the real language picker. The app must run its own language handlers.
await clickVisible('#languagePickerButton');
await clickVisible('[data-language="EN"]');
await page.waitForTimeout(1300);
const version=await page.locator('#appVersion').innerText().catch(()=>'');

const shots=[];
await clickVisible('.nav-btn[data-tab="home"]');
await shot('01-home-en-US','#view-home'); shots.push('01-home-en-US.png');
audit.push(await collectArabic('home-EN','#view-home'));
await clickVisible('.nav-btn[data-tab="heritage"]');
await shot('02-heritage-en-US','#view-heritage'); shots.push('02-heritage-en-US.png');
audit.push(await collectArabic('heritage-EN','#view-heritage'));
await clickVisible('.nav-btn[data-tab="market"]');
await shot('03-market-en-US','#view-market'); shots.push('03-market-en-US.png');
audit.push(await collectArabic('market-EN','#view-market'));
await clickVisible('.nav-btn[data-tab="services"]');
const lostEN=page.locator('[data-ux-tab="lost"]');
if(await lostEN.count()) await lostEN.click();
await page.waitForTimeout(700);
await shot('04-services-lost-found-en-US','#view-services'); shots.push('04-services-lost-found-en-US.png');
audit.push(await collectArabic('services-lost-EN','#view-services'));
await clickVisible('.nav-btn[data-tab="more"]');
await shot('05-more-en-US','#view-more'); shots.push('05-more-en-US.png');
audit.push(await collectArabic('more-EN','#view-more'));

const releaseI18nState=await page.evaluate(()=>({loaded:!!window.HubaishReleaseI18n,lang:document.documentElement.lang,firstShortcut:document.querySelector('.hero-shortcut strong')?.textContent,weatherTitle:document.getElementById('hubaishWeatherTitle')?.textContent,marketHeading:document.querySelector('#view-market h2')?.textContent}));
const sizes=[];
for(const file of shots){
 const im=await import('sharp').then(m=>m.default(path.join(out,file)).metadata()).catch(()=>null);
 sizes.push({file, width:im?.width||null,height:im?.height||null});
}
console.log(JSON.stringify({version,language:await page.locator('#languageCurrentCode').innerText(),releaseI18nState,shots,sizes,audit,errors},null,2));
await browser.close();
