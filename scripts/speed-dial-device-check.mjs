import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import path from 'node:path';

const adb = process.env.ADB_PATH || 'C:\\Users\\baraa\\AppData\\Local\\Android\\Sdk\\platform-tools\\adb.exe';
const serial = process.env.ANDROID_SERIAL || 'emulator-5554';
const outputDir = path.resolve('android/app/build/outputs/apk/debug/speed-dial-checks');
mkdirSync(outputDir, { recursive: true });
const run = (...args) => execFileSync(adb, ['-s', serial, ...args], { encoding: 'utf8' }).trim();
const capture = name => writeFileSync(path.join(outputDir, name), execFileSync(adb, ['-s', serial, 'exec-out', 'screencap', '-p']));
assert.match(run('emu', 'avd', 'name'), /Pixel_7/);
assert.equal(run('shell', 'getprop', 'sys.boot_completed'), '1');

const pid = run('shell', 'pidof', 'com.hubaish.guide');
assert.match(pid, /^\d+$/);
run('forward', 'tcp:9229', 'localabstract:webview_devtools_remote_' + pid);
let target;
for (let attempt = 0; attempt < 60 && !target; attempt++) {
  try {
    target = (await (await fetch('http://127.0.0.1:9229/json/list')).json()).find(item => { try { const url = new URL(item.url); return item.type === 'page' && url.origin === 'https://localhost' && url.pathname === '/'; } catch { return false; } });
  } catch {}
  if (!target) await delay(100);
}
assert.ok(target, 'Capacitor WebView CDP target is unavailable');
console.log('CDP page target:', target.url, target.id);

const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let nextId = 0;
const pending = new Map();
const errors = [];
socket.onmessage = event => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const entry = pending.get(message.id); pending.delete(message.id); clearTimeout(entry.timer);
    if (message.error) entry.reject(new Error(message.error.message)); else entry.resolve(message.result);
  } else if (message.method === 'Runtime.exceptionThrown') {
    errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
  } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
    errors.push(message.params.args?.map(value => value.value || value.description).join(' ') || 'console.error');
  }
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++nextId, timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP timeout: ' + method)); }, 15000);
  pending.set(id, { resolve, reject, timer }); socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async expression => {
  const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (result.exceptionDetails) throw new Error('CDP expression failed: ' + expression + ' :: ' + (result.exceptionDetails.exception?.description || result.exceptionDetails.text));
  return result.result.value;
};
const waitFor = async (expression, description, timeout = 20000) => {
  const until = Date.now() + timeout;
  let lastEvaluationError = null;
  while (Date.now() < until) {
    try { if (await evaluate(expression)) return; }
    catch (error) { lastEvaluationError = error; }
    await delay(100);
  }
  const state = await evaluate("({readyState:document.readyState,title:document.title,hasToggle:!!document.getElementById('hubaishQuickFabToggle'),splash:document.body.className,bodyText:document.body.innerText.slice(0,300)})");
  throw new Error('Timed out waiting for ' + description + ': ' + JSON.stringify(state) + (lastEvaluationError ? ' CDP=' + lastEvaluationError.message : ''));
};
const shot = async name => { await delay(220); capture(name); };
const setViewport = async density => { run('shell', 'wm', 'density', String(density)); await delay(500); };
const setLanguage = async language => {
  await evaluate("document.getElementById('languagePickerButton')?.click(); document.querySelector('[data-language=" + JSON.stringify(language) + "]')?.click()");
  await waitFor('document.documentElement.lang.toUpperCase().startsWith(' + JSON.stringify(language.toLowerCase()) + ') || document.documentElement.lang.toUpperCase()===' + JSON.stringify(language), 'language ' + language);
};
const setTheme = async theme => {
  await evaluate("if(document.documentElement.dataset.theme!==" + JSON.stringify(theme) + ")document.getElementById('themeToggleBtn')?.click()");
  await waitFor('document.documentElement.dataset.theme===' + JSON.stringify(theme), theme + ' theme');
};

try {
  await send('Runtime.enable');
  console.log('CDP Runtime enabled');
  console.log('CDP renderer ping:', await evaluate('1+1'));
  await send('Page.enable');
  const cacheReset=await evaluate("(async()=>{const registrations=await navigator.serviceWorker?.getRegistrations?.()||[];await Promise.all(registrations.map(registration=>registration.unregister()));const keys=await caches?.keys?.()||[];await Promise.all(keys.map(key=>caches.delete(key)));return {unregistered:registrations.length,clearedCaches:keys.length}})()");
  console.log('Previous WebView cache cleared for fresh v75 asset verification:',JSON.stringify(cacheReset));
  await setViewport(480); // Pixel_7 at 360 CSS dp for the Arabic dark Home review.
  await send('Page.navigate', { url: 'https://localhost/' });
  await waitFor("!!document.getElementById('hubaishQuickFabToggle')", 'app shell and Speed Dial startup');
  await delay(1400); // Let the splash shell finish mounting before checking its state.
  const splashActive=await evaluate("document.body.classList.contains('is-splash-active') && !!document.getElementById('welcomeSkipBtn')");
  if(splashActive){
    await evaluate("document.getElementById('welcomeSkipBtn')?.click()");
    await waitFor("!document.body.classList.contains('is-splash-active')", 'welcome overlay skip');
  }
  await evaluate("window.switchTab('home'); window.scrollTo(0,0)");
  await setLanguage('AR'); await setTheme('dark');
  await delay(500);
  const splashRestored=await evaluate("document.body.classList.contains('is-splash-active') && !!document.getElementById('welcomeSkipBtn')");
  if(splashRestored){await evaluate("document.getElementById('welcomeSkipBtn')?.click()");await waitFor("!document.body.classList.contains('is-splash-active')", 'welcome overlay remains dismissed');}
  await waitFor("document.querySelector('.bottom-nav [data-tab=" + JSON.stringify('home') + "].active')", 'Home tab');
  await waitFor("getComputedStyle(document.getElementById('hubaishQuickFabWrap')).visibility==='visible' && !document.body.classList.contains('is-home-card-obstructed')", 'Arabic dark Speed Dial is visible at scroll zero');
  const homeGuard360 = await evaluate(`(()=>{const w=document.getElementById('hubaishQuickFabWrap'),b=document.getElementById('hubaishQuickFabToggle'),r=b.getBoundingClientRect(),visible=getComputedStyle(w).visibility==='visible',cards=[...document.querySelectorAll('#homeDashboard .home-quick-card')],requiredCards=cards.filter(card=>/المبادرات|إطار الذكرى/.test(card.innerText)).map(card=>card.innerText.trim()),overlaps=cards.filter(card=>{const c=card.getBoundingClientRect();return c.width>0&&c.height>0&&r.left<c.right&&r.right>c.left&&r.top<c.bottom&&r.bottom>c.top}).map(card=>card.textContent.trim());return {viewport:innerWidth,dir:getComputedStyle(document.documentElement).direction,theme:document.documentElement.dataset.theme,visible,blocked:document.body.classList.contains('is-home-card-obstructed'),requiredCards,overlaps,scrollY,homePadding:getComputedStyle(document.getElementById('view-home')).paddingBottom}})()`);
  assert.equal(homeGuard360.viewport, 360, JSON.stringify(homeGuard360));
  assert.equal(homeGuard360.dir, 'rtl'); assert.equal(homeGuard360.theme, 'dark');
  assert.equal(homeGuard360.scrollY,0,JSON.stringify(homeGuard360));
  assert.equal(homeGuard360.homePadding,'48px',JSON.stringify(homeGuard360));
  assert.equal(homeGuard360.visible,true,JSON.stringify(homeGuard360));
  assert.equal(homeGuard360.blocked,false,JSON.stringify(homeGuard360));
  assert.ok(homeGuard360.requiredCards.some(label=>label.includes('المبادرات')) && homeGuard360.requiredCards.some(label=>label.includes('إطار الذكرى')), JSON.stringify(homeGuard360));
  assert.ok(homeGuard360.overlaps.some(label=>label.includes('المبادرات')),JSON.stringify(homeGuard360));
  await shot('speed-dial-360-ar-dark-rest-0.png');
  await evaluate('window.scrollTo(0,180)');
  await waitFor("document.getElementById('hubaishQuickFabWrap').classList.contains('is-scroll-hidden')", 'Speed Dial fades while scrolling');
  await shot('speed-dial-360-ar-dark-scrolling-hidden.png');
  await waitFor("!document.getElementById('hubaishQuickFabWrap').classList.contains('is-scroll-hidden') && getComputedStyle(document.getElementById('hubaishQuickFabWrap')).visibility==='visible' && !document.body.classList.contains('is-home-card-obstructed')", 'Speed Dial returns after scrolling stops', 6000);
  await delay(240);
  const closed360 = await evaluate(`(()=>{const w=document.getElementById('hubaishQuickFabWrap'),b=document.getElementById('hubaishQuickFabToggle'),r=b.getBoundingClientRect(),overlaps=[...document.querySelectorAll('#homeDashboard .home-quick-card')].filter(card=>{const c=card.getBoundingClientRect();return c.width>0&&c.height>0&&r.left<c.right&&r.right>c.left&&r.top<c.bottom&&r.bottom>c.top}).map(card=>card.textContent.trim());return {viewport:innerWidth,dir:getComputedStyle(document.documentElement).direction,theme:document.documentElement.dataset.theme,exists:!!w,expanded:b.getAttribute('aria-expanded'),label:b.getAttribute('aria-label'),visible:getComputedStyle(w).visibility==='visible',left:r.left,right:r.right,top:r.top,bottom:r.bottom,navTop:document.querySelector('.bottom-nav').getBoundingClientRect().top,gap:document.querySelector('.bottom-nav').getBoundingClientRect().top-r.bottom,scrollY,bodyClass:document.body.className,wrapClass:w.className,wrapBottom:getComputedStyle(w).bottom,wrapTransform:getComputedStyle(w).transform,homeCardOverlaps:overlaps}})()`);
  assert.ok(closed360.exists && closed360.expanded === 'false' && closed360.visible && closed360.viewport <= 361, JSON.stringify(closed360));
  assert.ok(closed360.homeCardOverlaps.length===0, JSON.stringify(closed360));
  assert.equal(closed360.dir, 'rtl');
  assert.ok(closed360.navTop-closed360.bottom>=12.5 && closed360.navTop-closed360.bottom<=15, JSON.stringify(closed360));
  await shot('speed-dial-360-ar-dark-after-stop.png');

  await evaluate("document.getElementById('hubaishQuickFabToggle').click()");
  await waitFor("document.getElementById('hubaishQuickFabToggle')?.getAttribute('aria-expanded')==='true'", 'open dial');
  const open360 = await evaluate(`(()=>{const w=document.getElementById('hubaishQuickFabWrap'),b=document.getElementById('hubaishQuickFabToggle'),m=document.getElementById('hubaishQuickFabMenu'),g=m.querySelector('.hubaish-speed-dial-tools-grid'),nav=document.querySelector('.bottom-nav'),search=document.getElementById('globalSearchInput'),r=m.getBoundingClientRect(),n=nav.getBoundingClientRect(),s=search.getBoundingClientRect();return {visible:getComputedStyle(w).visibility==='visible',label:b.getAttribute('aria-label'),icon:b.querySelector('path')?.getAttribute('d'),items:[...m.querySelectorAll('[data-speed-dial-action]')].map(x=>({action:x.dataset.speedDialAction,tool:x.dataset.dailyTool||null,title:x.querySelector('.hubaish-speed-dial-title')?.textContent,icon:x.querySelector('svg path')?.getAttribute('d')})),columns:getComputedStyle(g).gridTemplateColumns,menuText:[...m.querySelectorAll('.hubaish-speed-dial-title')].map(x=>x.textContent).join(' '),rect:{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width},navTop:n.top,searchBottom:s.bottom,buttonBottom:b.getBoundingClientRect().bottom,buttonLeft:b.getBoundingClientRect().left,width:innerWidth}})()`);
  assert.ok(open360.visible && open360.label.includes('إغلاق') && open360.icon.includes('M6 6'), JSON.stringify(open360));
  assert.deepEqual(open360.items.filter(item => item.tool).map(item => item.tool), ['weather', 'exchange', 'prayer', 'qibla']);
  assert.equal(open360.items.at(-1).action, 'assistant'); assert.equal(open360.items.at(-1).title, 'مساعد حبيش الذكي');
  assert.ok(open360.items.at(-1).icon.includes('M12 2.5 14.5 9'), JSON.stringify(open360.items.at(-1)));
  assert.equal(open360.items.length, 5);
  assert.equal(open360.menuText.includes('اتصالات'), false); assert.equal(open360.menuText.includes('Calls'), false);
  assert.equal(open360.columns.split(' ').length, 2, JSON.stringify(open360.columns));
  assert.ok(open360.rect.width >= 220 && open360.rect.width <= 260, JSON.stringify(open360));
  assert.ok(open360.rect.left >= 0 && open360.rect.right <= open360.width && open360.rect.bottom < open360.navTop && open360.rect.top > open360.searchBottom, JSON.stringify(open360));
  assert.ok(open360.buttonBottom < open360.navTop && open360.navTop-open360.buttonBottom >= 12 && open360.navTop-open360.buttonBottom <= 15, JSON.stringify(open360));
  assert.ok(open360.buttonLeft < 20, JSON.stringify(open360));
  await shot('speed-dial-360-ar-dark-open.png');

  await evaluate("document.getElementById('hubaishQuickFabBackdrop').click()");
  await waitFor("document.getElementById('hubaishQuickFabToggle')?.getAttribute('aria-expanded')==='false'", 'backdrop close');
  await evaluate("document.getElementById('hubaishQuickFabToggle').click()");
  await evaluate("document.getElementById('hubaishQuickFabToggle').click()");
  await waitFor("document.getElementById('hubaishQuickFabToggle')?.getAttribute('aria-expanded')==='false'", 'close button close');
  await evaluate("document.getElementById('hubaishQuickFabToggle').click(); document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))");
  await waitFor("document.getElementById('hubaishQuickFabToggle')?.getAttribute('aria-expanded')==='false'", 'Escape close');
  await evaluate("document.getElementById('hubaishQuickFabToggle').click(); window.dispatchEvent(new PopStateEvent('popstate'))");
  await waitFor("document.getElementById('hubaishQuickFabToggle')?.getAttribute('aria-expanded')==='false'", 'popstate closes dial');
  assert.equal(await evaluate("document.querySelector('.bottom-nav [data-tab=" + JSON.stringify('home') + "].active')?.dataset.tab"), 'home');
  await evaluate("document.getElementById('hubaishQuickFabToggle').click()");
  run('shell', 'input', 'keyevent', '4');
  await waitFor("document.getElementById('hubaishQuickFabToggle')?.getAttribute('aria-expanded')==='false'", 'Android back closes dial');
  assert.equal(await evaluate("document.querySelector('.bottom-nav [data-tab=" + JSON.stringify('home') + "].active')?.dataset.tab"), 'home');

  const topLevelVisibility = {};
  for (const tab of ['home', 'heritage', 'market', 'services', 'more']) {
    await evaluate('window.switchTab(' + JSON.stringify(tab) + ');window.scrollTo(0,0)');
    await waitFor("document.querySelector('.bottom-nav [data-tab=" + JSON.stringify(tab) + "].active')", tab + ' tab');
    if(tab==='home') await waitFor("getComputedStyle(document.getElementById('hubaishQuickFabWrap')).visibility==='visible' && !document.body.classList.contains('is-home-card-obstructed')", 'Home Speed Dial visible at rest');
    else await waitFor("getComputedStyle(document.getElementById('hubaishQuickFabWrap')).visibility==='visible'", tab + ' Speed Dial visible');
    const item = await evaluate(`(()=>{const tab=${JSON.stringify(tab)},wrap=document.getElementById('hubaishQuickFabWrap'),button=document.getElementById('hubaishQuickFabToggle'),visible=getComputedStyle(wrap).visibility==='visible',r=button.getBoundingClientRect(),selectors=tab==='home'?'#homeDashboard .home-quick-card':tab==='services'?'#unifiedCommunityGulf,#smartWinWinHub,#view-services .community-initiatives':tab==='market'?'.market-local-directory-intro,.market-directory-head':'#view-'+(tab==='heritage'?'heritage':'more')+' .heritage-landing-card',overlaps=visible?[...document.querySelectorAll(selectors)].filter(node=>{if(node.hidden||getComputedStyle(node).visibility==='hidden')return false;const c=node.getBoundingClientRect();return c.width>0&&c.height>0&&r.left<c.right&&r.right>c.left&&r.top<c.bottom&&r.bottom>c.top}).map(node=>node.id||node.className||node.tagName):[];return {visible,blocked:document.body.classList.contains('is-home-card-obstructed'),child:document.body.classList.contains('is-speed-dial-context-hidden'),overlaps}})()`);
    topLevelVisibility[tab] = item;
    assert.ok(!item.child && (tab==='home' ? (item.visible && !item.blocked) : (item.visible && item.overlaps.length===0)), tab + ': ' + JSON.stringify(item));
  }
  await evaluate("window.switchTab('services'); window.HubaishUXOpenServices('expat')");
  await waitFor("document.querySelector('#view-services [data-service-screen=expat]:not([hidden])') && document.body.classList.contains('is-speed-dial-context-hidden')", 'Speed Dial hides on service form page');
  await evaluate('window.HubaishUXServicesBack()');
  await waitFor("!document.body.classList.contains('is-speed-dial-context-hidden') && getComputedStyle(document.getElementById('hubaishQuickFabWrap')).visibility==='visible'", 'Speed Dial returns on Services root');
  await evaluate("window.HubaishOpenHeritagePane('library')");
  await waitFor("document.querySelector('#view-heritage #heritageRouteScreens [data-heritage-screen]:not([hidden])') && document.body.classList.contains('is-speed-dial-context-hidden')", 'Speed Dial hides on Heritage child page');
  await evaluate('window.HubaishHeritageNavigation.back()');
  await waitFor("!document.body.classList.contains('is-speed-dial-context-hidden')", 'Speed Dial returns on Heritage root');
  await evaluate("window.switchTab('more'); window.switchMoreTab('settings')");
  await waitFor("document.querySelector('#view-more.more-page-open') && document.body.classList.contains('is-speed-dial-context-hidden')", 'Speed Dial hides on More child page');
  const settingsAudit = await evaluate("(()=>{const pane=document.querySelector('#view-more [data-more-panel=settings]');return {panel:!!pane,account:!!pane?.querySelector('#moreAccountProfile.more-account-profile'),accountAction:!!pane?.querySelector('[data-account-open]'),language:!!pane?.querySelector('[data-settings-language]'),appearance:!!pane?.querySelector('[data-settings-appearance]'),privacy:!!pane?.querySelector('.privacy-policy'),privacyText:pane?.querySelector('.privacy-policy')?.innerText?.slice(0,160),footer:!!pane?.querySelector('.site-footer')}})()");
  assert.ok(settingsAudit.panel&&settingsAudit.account&&settingsAudit.accountAction&&settingsAudit.language&&settingsAudit.appearance&&settingsAudit.privacy&&settingsAudit.footer,JSON.stringify(settingsAudit));
  await evaluate("window.HubaishUXMoreBack(); window.switchTab('home')");
  await waitFor("!document.body.classList.contains('is-speed-dial-context-hidden')", 'Speed Dial returns on Home root');

  await evaluate("window.switchTab('home'); window.scrollTo(0,Math.min(260,document.documentElement.scrollHeight-innerHeight))");
  await waitFor("document.getElementById('hubaishQuickFabWrap').classList.contains('is-scroll-hidden')", 'scroll fade');
  await delay(850);
  await waitFor("!document.getElementById('hubaishQuickFabWrap').classList.contains('is-scroll-hidden')", 'scroll idle restores Speed Dial');
  const restoredAfterScroll = await evaluate("(()=>{const w=document.getElementById('hubaishQuickFabWrap'),b=document.getElementById('hubaishQuickFabToggle');return {opacity:Number(getComputedStyle(w).opacity),wrapperPointerEvents:getComputedStyle(w).pointerEvents,buttonPointerEvents:getComputedStyle(b).pointerEvents}})()");
  assert.ok(restoredAfterScroll.opacity >= .85 && restoredAfterScroll.wrapperPointerEvents !== 'none' && restoredAfterScroll.buttonPointerEvents === 'auto', JSON.stringify(restoredAfterScroll));
  await evaluate("document.getElementById('hubaishQuickFabToggle').click(); window.scrollTo(0,Math.min(320,document.documentElement.scrollHeight-innerHeight))");
  await delay(180);
  assert.equal(await evaluate("document.getElementById('hubaishQuickFabWrap').classList.contains('is-scroll-hidden')"), false, 'open dial remains visible during scrolling');
  await evaluate("document.getElementById('hubaishQuickFabToggle').click(); window.scrollTo(0,0)");
  await delay(850);

  await setViewport(420); // about 411dp
  await setLanguage('EN'); await setTheme('light');
  await evaluate("window.switchTab('home'); window.scrollTo(0,0)");
  await waitFor("document.body.classList.contains('is-home-card-obstructed') || getComputedStyle(document.getElementById('hubaishQuickFabWrap')).visibility==='visible'", 'English light collision state');
  const homeGuard411 = await evaluate(`(()=>{const w=document.getElementById('hubaishQuickFabWrap'),b=document.getElementById('hubaishQuickFabToggle'),r=b.getBoundingClientRect(),visible=getComputedStyle(w).visibility==='visible',cards=[...document.querySelectorAll('#homeDashboard .home-quick-card')],requiredCards=cards.filter(card=>/initiatives|memory frame/i.test(card.innerText)).map(card=>card.innerText.trim()),overlaps=visible?cards.filter(card=>{const c=card.getBoundingClientRect();return c.width>0&&c.height>0&&r.left<c.right&&r.right>c.left&&r.top<c.bottom&&r.bottom>c.top}).map(card=>card.textContent.trim()):[];return {viewport:innerWidth,dir:getComputedStyle(document.documentElement).direction,theme:document.documentElement.dataset.theme,visible,blocked:document.body.classList.contains('is-home-card-obstructed'),requiredCards,overlaps}})()`);
  assert.ok(homeGuard411.viewport>=410&&homeGuard411.viewport<=412&&homeGuard411.dir==='ltr'&&homeGuard411.theme==='light',JSON.stringify(homeGuard411));
  assert.equal(homeGuard411.blocked,false,JSON.stringify(homeGuard411));
  assert.ok(homeGuard411.requiredCards.some(label=>/initiatives/i.test(label))&&homeGuard411.requiredCards.some(label=>/memory frame/i.test(label)),JSON.stringify(homeGuard411));
  assert.ok(homeGuard411.overlaps.length<=1,JSON.stringify(homeGuard411));
  await shot('speed-dial-411-en-light-home-rest-0.png');
  await evaluate('window.scrollTo(0,220)');
  await waitFor("getComputedStyle(document.getElementById('hubaishQuickFabWrap')).visibility==='visible'", 'Speed Dial stays visible when English Home is idle');
  await delay(320);
  const closed411 = await evaluate(`(()=>({viewport:innerWidth,dir:getComputedStyle(document.documentElement).direction,theme:document.documentElement.dataset.theme,label:document.getElementById('hubaishQuickFabToggle').getAttribute('aria-label'),rect:(()=>{const r=document.getElementById('hubaishQuickFabToggle').getBoundingClientRect(),n=document.querySelector('.bottom-nav').getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,navTop:n.top}})()}))()`);
  assert.ok(closed411.viewport >= 410 && closed411.viewport <= 412 && closed411.dir === 'ltr' && closed411.theme === 'light', JSON.stringify(closed411));
  assert.ok(closed411.rect.left>closed411.viewport-60&&closed411.rect.navTop-closed411.rect.bottom>=12.5&&closed411.rect.navTop-closed411.rect.bottom<=15,JSON.stringify(closed411));
  await shot('speed-dial-411-en-light-closed.png');
  await evaluate("document.getElementById('hubaishQuickFabToggle').click()");
  const open411 = await evaluate(`(()=>{const m=document.getElementById('hubaishQuickFabMenu'),r=m.getBoundingClientRect(),n=document.querySelector('.bottom-nav').getBoundingClientRect(),s=document.getElementById('globalSearchInput').getBoundingClientRect(),b=document.getElementById('hubaishQuickFabToggle').getBoundingClientRect();return {expanded:document.getElementById('hubaishQuickFabToggle').getAttribute('aria-expanded'),labels:[...m.querySelectorAll('.hubaish-speed-dial-title')].map(x=>x.textContent),text:[...m.querySelectorAll('.hubaish-speed-dial-title')].map(x=>x.textContent).join(' '),left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,navTop:n.top,searchBottom:s.bottom,buttonBottom:b.bottom,buttonRight:b.right,columns:getComputedStyle(m.querySelector('.hubaish-speed-dial-tools-grid')).gridTemplateColumns,viewport:innerWidth}})()`);
  assert.equal(open411.expanded, 'true'); assert.deepEqual(open411.labels, ['Weather', 'Exchange rates', 'Prayer times', 'Qibla compass', 'Smart Assistant']);
  assert.equal(open411.text.includes('Calls'), false); assert.equal(open411.text.includes('اتصالات'), false);
  assert.ok(open411.width >= 220 && open411.width <= 260 && open411.left >= 0 && open411.right <= open411.viewport && open411.bottom < open411.navTop && open411.top > open411.searchBottom, JSON.stringify(open411));
  assert.equal(open411.columns.split(' ').length, 2, JSON.stringify(open411.columns));
  assert.ok(open411.buttonBottom < open411.navTop && open411.buttonRight > open411.viewport-20, JSON.stringify(open411));
  await shot('speed-dial-411-en-light-open.png');
  await evaluate("document.getElementById('hubaishQuickFabMenu').querySelector('[data-speed-dial-action=assistant]').click()");
  await waitFor("document.getElementById('aiModal')?.classList.contains('open') || document.getElementById('aiModal')?.open", 'assistant action');
  await evaluate("window.closeModal?.('aiModal'); document.getElementById('hubaishQuickFabToggle').click()");
  for (const key of ['weather','exchange','prayer','qibla']) {
    await evaluate("document.getElementById('hubaishQuickFabMenu').querySelector('[data-daily-tool=" + JSON.stringify(key) + "]')?.click()");
    await waitFor("!!document.querySelector('#hubaishDailyToolsDialog[open]') && document.querySelector('#hubaishDailyToolsDialog [data-daily-tool-tab=" + JSON.stringify(key) + "]')?.getAttribute('aria-selected')==='true'", key + ' direct tool action');
    assert.equal(await evaluate("document.getElementById('hubaishQuickFabToggle').getAttribute('aria-expanded')"), 'false');
    await evaluate("document.querySelector('#hubaishDailyToolsDialog .experience-dialog-close')?.click()");
    await waitFor("!document.querySelector('#hubaishDailyToolsDialog[open]')", key + ' dialog close');
    if (key !== 'qibla') await evaluate("document.getElementById('hubaishQuickFabToggle').click()");
  }
  await evaluate("window.switchTab('home'); document.getElementById('languagePickerButton').click(); document.querySelector('[data-language=AR]').click(); document.getElementById('themeToggleBtn').click()");
  await delay(350);
  await shot('speed-dial-411-ar-dark-restored.png');
  assert.deepEqual(errors, [], 'WebView runtime errors: ' + errors.join(' | '));
  console.log(JSON.stringify({ device: serial, avd: run('emu','avd','name'), closed360, open360, topLevelVisibility, closed411, open411, screenshots: outputDir, consoleErrors: errors }, null, 2));
} finally {
  run('shell', 'wm', 'density', '420');
  socket.close();
  run('forward', '--remove', 'tcp:9229');
}
