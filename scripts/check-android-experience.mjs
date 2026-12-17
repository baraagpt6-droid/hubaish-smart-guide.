import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';

const adb = process.env.ADB_PATH || (process.env.LOCALAPPDATA
  ? process.env.LOCALAPPDATA+'\\Android\\Sdk\\platform-tools\\adb.exe' : 'adb');
const serial = process.env.ANDROID_SERIAL || 'emulator-5554';
const run = (...args) => execFileSync(adb,['-s',serial,...args],{encoding:'utf8'}).trim();
assert.match(run('emu','avd','name'), /Pixel_7/);
const pid = run('shell','pidof','com.hubaish.guide');
assert.match(pid,/^\d+$/);
run('forward','tcp:9229','localabstract:webview_devtools_remote_'+pid);
let page=null;
for(let i=0;i<50&&!page;i++) {
  try {
    const targets=await (await fetch('http://127.0.0.1:9229/json/list')).json();
    page=targets.find(t=>t.type==='page' && t.url==='https://localhost/');
  } catch {}
  if(!page)await delay(100);
}
assert.ok(page,'Hubaish WebView not found');
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject;});
let id=0;
const pending=new Map(), errors=[];
ws.onmessage=event=>{
  const msg=JSON.parse(event.data);
  if(msg.id && pending.has(msg.id)) {
    const {resolve,reject,timer}=pending.get(msg.id);
    clearTimeout(timer);pending.delete(msg.id);
    if(msg.error)reject(Error(msg.error.message));else resolve(msg.result);
  } else if(msg.method==='Runtime.exceptionThrown') {
    errors.push(msg.params.exceptionDetails.exception?.description || msg.params.exceptionDetails.text);
  } else if(msg.method==='Runtime.consoleAPICalled' && msg.params.type==='error') {
    errors.push('console.error');
  }
};
function send(method,params={}) {
  return new Promise((resolve,reject)=>{
    const key=++id, timer=setTimeout(()=>{pending.delete(key);reject(Error('CDP timeout: '+method));},45000);
    pending.set(key,{resolve,reject,timer});ws.send(JSON.stringify({id:key,method,params}));
  });
}
async function evaluate(expression) {
  let result;
  try { result=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true}); }
  catch(error) { throw Error(error.message+' while evaluating '+expression.slice(0,100)); }
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
}
async function check(expression,label,attempts=50) {
  for(let i=0;i<attempts;i++) { if(await evaluate(expression))return; await delay(100); }
  throw Error('Failed: '+label);
}
const back = async () => { run('shell','input','keyevent','4'); await delay(500); };
try {
  await send('Runtime.enable');
  await check('!!window.HubaishBackNavigation && !!window.Capacitor?.Plugins?.App','native back available');
  for(let i=0;i<10;i++) {
    if(!await evaluate('window.HubaishBackNavigation.dismissTop()'))break;
    await delay(300);
  }
  await delay(2300);
  await evaluate("window.switchTab('home'); window.scrollTo(0,0)");
  const originalTheme=await evaluate('document.documentElement.dataset.theme');
  const themeButton="document.getElementById('themeToggleBtn').click()";
  if(originalTheme==='dark') {
    await evaluate(themeButton);
    await check("document.documentElement.dataset.theme==='light' && getComputedStyle(document.querySelector('#view-home')).backgroundColor==='rgb(246, 247, 244)'",'pearl Home surface');
    await check("getComputedStyle(document.querySelector('.home-quick-card')).color==='rgb(23, 56, 43)'",'light Home card text contrast');
    await check("(()=>{const c=getComputedStyle(document.querySelector('.home-quick-card')),i=getComputedStyle(document.querySelector('[data-home-destination=districts] [data-lucide=map]'));return c.backgroundColor==='rgb(255, 255, 255)'&&c.borderTopColor==='rgb(229, 233, 226)'&&c.color==='rgb(23, 56, 43)'&&i.color==='rgb(20, 83, 60)'&&i.maskImage.includes('/assets/home-icons/district-map.svg')})()",'pearl Home cards and distinct local SVG icons');
    await evaluate(themeButton);
    await check("document.documentElement.dataset.theme==='dark' && getComputedStyle(document.querySelector('.home-quick-card')).backgroundImage.includes('linear-gradient')",'emerald dark Home cards');
    await check("getComputedStyle(document.querySelector('.home-quick-card')).color==='rgb(242, 245, 238)'",'dark Home card text contrast');
    await check("(()=>{const c=getComputedStyle(document.querySelector('.home-quick-card')),i=getComputedStyle(document.querySelector('[data-home-destination=districts] [data-lucide=map]'));return c.backgroundImage.includes('linear-gradient')&&c.borderTopColor==='rgba(73, 126, 100, 0.62)'&&c.color==='rgb(242, 245, 238)'&&i.color==='rgb(229, 198, 117)'&&i.maskImage.includes('/assets/home-icons/district-map.svg')})()",'emerald Home cards and distinct local SVG icons');
  } else {
    await check("document.documentElement.dataset.theme==='light' && getComputedStyle(document.querySelector('#view-home')).backgroundColor==='rgb(246, 247, 244)'",'pearl Home surface');
    await check("getComputedStyle(document.querySelector('.home-quick-card')).color==='rgb(23, 56, 43)'",'light Home card text contrast');
    await check("(()=>{const c=getComputedStyle(document.querySelector('.home-quick-card')),i=getComputedStyle(document.querySelector('[data-home-destination=districts] [data-lucide=map]'));return c.backgroundColor==='rgb(255, 255, 255)'&&c.borderTopColor==='rgb(229, 233, 226)'&&c.color==='rgb(23, 56, 43)'&&i.color==='rgb(20, 83, 60)'&&i.maskImage.includes('/assets/home-icons/district-map.svg')})()",'pearl Home cards and distinct local SVG icons');
    await evaluate(themeButton);
    await check("document.documentElement.dataset.theme==='dark' && getComputedStyle(document.querySelector('.home-quick-card')).backgroundImage.includes('linear-gradient')",'emerald dark Home cards');
    await check("getComputedStyle(document.querySelector('.home-quick-card')).color==='rgb(242, 245, 238)'",'dark Home card text contrast');
    await check("(()=>{const c=getComputedStyle(document.querySelector('.home-quick-card')),i=getComputedStyle(document.querySelector('[data-home-destination=districts] [data-lucide=map]'));return c.backgroundImage.includes('linear-gradient')&&c.borderTopColor==='rgba(73, 126, 100, 0.62)'&&c.color==='rgb(242, 245, 238)'&&i.color==='rgb(229, 198, 117)'&&i.maskImage.includes('/assets/home-icons/district-map.svg')})()",'emerald Home cards and distinct local SVG icons');
    await evaluate(themeButton);
  }
  await check('document.documentElement.dataset.theme==='+JSON.stringify(originalTheme),'original theme restored');
  await check("(()=>{const old=document.querySelector('#view-more .more-guide-shortcuts'),cards=[...document.querySelectorAll('#homeDashboard .home-quick-card')];return cards.length===10 && new Set(cards.map(x=>x.querySelector('[data-lucide]')?.dataset.lucide)).size===10 && (!old || getComputedStyle(old).display==='none')})()",'ten unique Home shortcuts');
  await check("(()=>{const cards=[...document.querySelectorAll('#homeDashboard .home-quick-card')],floaters=[document.querySelector('#aiFabWrap'),document.querySelector('#hubaishQuickFabWrap')];const overlaps=cards.some(card=>{const a=card.getBoundingClientRect();return a.width>0&&floaters.some(node=>{const b=node.getBoundingClientRect();return b.width>0&&a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top})});return !!floaters[0]&&!!floaters[1]&&!document.querySelector('.home-utility-links')&&document.body.classList.contains('is-home-card-obstructed')===overlaps})()",'floating controls yield only when overlapping Home cards');
  await check("(()=>{const grid=document.querySelector('.home-quick-grid'),cards=[...grid.querySelectorAll('.home-quick-card')],base=cards[0].getBoundingClientRect().width,gap=parseFloat(getComputedStyle(grid).columnGap)||0;return getComputedStyle(grid).gridTemplateColumns.split(' ').length===4&&cards.slice(-2).every(card=>Math.abs(card.getBoundingClientRect().width-(base*2+gap))<2)})()",'four-column grid with balanced last pair');
  await check("!document.querySelector('.home-tour-card,.home-assistant-card')",'duplicate Home cards removed');
  await evaluate("document.querySelector('.home-quick-card[data-home-destination=library]').click()");
  await check("document.querySelector('#view-heritage').classList.contains('active')",'home library shortcut');
  await evaluate("window.switchTab('home'); document.querySelector('.home-quick-card[data-home-destination=media]').click()");
  await check("!!document.querySelector('#hubaishMediaDirectory[open]')",'home media shortcut');
  await evaluate("document.querySelector('#hubaishMediaDirectory').close()");
  await evaluate("window.switchTab('home'); document.querySelector('.home-quick-card[data-home-destination=gallery]').click()");
  await check("!!document.querySelector('#hubaishGallery') && document.querySelector('#view-more').classList.contains('active') && document.querySelector('#view-more').dataset.activeMoreTab==='gallery'",'home gallery shortcut');
  await evaluate("window.switchTab('home')");
  await check("(()=>{const subtitle=document.querySelector('#homeWelcomeSubtitle'),hero=document.querySelector('#view-home .smart-hero'),main=document.querySelector('main.container');return subtitle.getBoundingClientRect().top>=hero.getBoundingClientRect().top && getComputedStyle(main).paddingBottom==='0px' && getComputedStyle(document.querySelector('#view-home')).paddingBottom==='128px'})()",'subtitle and Home bottom spacing');
  await check("document.querySelector('#homeWelcomeSubtitle').textContent==='مديرية حُبيش • محافظة إب' && document.querySelector('#homeOfflineStatus').hidden===navigator.onLine",'Arabic locality line and accurate offline status');
  await evaluate('window.scrollTo(0,document.body.scrollHeight)');
  await check("!document.body.classList.contains('is-home-card-obstructed')",'floating controls return after the grid clears');
  await check("['#aiFabWrap','#hubaishQuickFabWrap'].every(id=>getComputedStyle(document.querySelector(id)).visibility==='visible')",'floating controls are visible after the cards clear');
  await evaluate('window.scrollTo(0,0)');
  await check("document.body.classList.contains('is-home-card-obstructed')",'floating controls yield when the grid overlaps again');
  await evaluate("window.switchTab('home')");
  await back();
  await check("!!document.querySelector('#hubaishBackHint.show')",'home exit hint');
  await evaluate("window.switchTab('market')");
  await back();
  await check("document.querySelector('#view-home').classList.contains('active')",'return home');
  for(const tab of ['heritage','market','services','more']) {
    await evaluate('window.switchTab('+JSON.stringify(tab)+')');
    await check("document.querySelector('#view-"+tab+"').classList.contains('active')",tab+' tab');
    await check("getComputedStyle(document.querySelector('#view-"+tab+"')).paddingBottom==='78px'",tab+' bottom clearance');
  }
  for(const tab of ['gallery','assistant','explore','contribute','settings']) {
    await evaluate('window.switchMoreTab('+JSON.stringify(tab)+')');
    await check("document.querySelector('#view-more').dataset.activeMoreTab==="+JSON.stringify(tab),tab+' section');
  }
  await check("['comparePlaceA','comparePlaceB'].every(id=>{const s=document.getElementById(id);return s?.parentElement.querySelector('.custom-select-value')?.textContent===s?.selectedOptions[0]?.textContent})",'Arabic comparison labels');
  await back();
  await check("document.querySelector('#view-home').classList.contains('active')",'return from More');
  await evaluate("window.openModal('favModal')");
  await check("document.querySelector('#favModal').classList.contains('open')",'favorites dialog');
  await evaluate("document.querySelector('#favTypeFilter').parentElement.querySelector('.custom-select-trigger').click()");
  await check("!document.querySelector('.custom-select-backdrop').hidden",'favorite type options');
  await back();
  await check("document.querySelector('.custom-select-backdrop').hidden && document.querySelector('#favModal').classList.contains('open')",'favorite options dismiss');
  await evaluate("document.querySelector('#favModal').click()");
  await check("!document.querySelector('#favModal').classList.contains('open')",'backdrop dismiss');
  await evaluate("document.querySelector('#hubaishFacebookHeader').click()");
  await check("!!document.querySelector('#hubaishMediaDirectory[open]')",'media dialog');
  await check("document.querySelector('.hubaish-directory-card.is-group a')?.href==='https://www.facebook.com/share/g/1JMCzDUsdZ/'",'district group link');
  await evaluate("document.querySelector('.hubaish-directory-filters [data-filter=group]').click()");
  await check("document.querySelectorAll('.hubaish-directory-card').length===1",'group filter');
  await evaluate("document.querySelector('.hubaish-directory-filters [data-filter=all]').click()");
  assert.equal(await evaluate(`(async()=>{
    const key='hubaish_local_media_directory_v1', proto=Storage.prototype;
    const get=proto.getItem, set=proto.setItem;
    let memory='[]';
    proto.getItem=function(k){return k===key?memory:get.call(this,k)};
    proto.setItem=function(k,v){if(k===key){memory=v;return}return set.call(this,k,v)};
    try {
      const form=document.querySelector('#hubaishMediaDirectory form');
      form.previousElementSibling.click();
      form.elements.name.value='اختبار محلي';
      form.elements.url.value='https://www.facebook.com/test-local-directory';
      form.elements.topic.value='اختبار';
      const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
      const blob=await new Promise(r=>canvas.toBlob(r,'image/png'));
      const dt=new DataTransfer();dt.items.add(new File([blob],'test.png',{type:'image/png'}));
      const input=form.querySelector('input[type=file]');input.files=dt.files;
      input.dispatchEvent(new Event('change',{bubbles:true}));
      for(let i=0;i<100&&form.querySelector('[type=submit]').disabled;i++) await new Promise(r=>setTimeout(r,50));
      if(form.querySelector('[type=submit]').disabled)return false;
      form.requestSubmit();
      const row=JSON.parse(memory)[0];
      return row?.name==='اختبار محلي' && row.photo.startsWith('data:image/webp') &&
        !!document.querySelector('.hubaish-directory-card img');
    } finally {proto.getItem=get;proto.setItem=set;}
  })()`),true,'local suggestion and photo');
  await evaluate("document.querySelector('#hubaishMediaDirectory').close(); window.HubaishMediaDirectory.open()");
  await check("document.body.classList.contains('hubaish-overlay-open')",'floating buttons hidden');
  await evaluate("document.querySelector('#hubaishMediaDirectory input[type=search]').value='facebook'; document.querySelector('#hubaishMediaDirectory input[type=search]').dispatchEvent(new Event('input'))");
  await evaluate("if(document.querySelector('#hubaishMediaDirectory form').hidden) document.querySelector('#hubaishMediaDirectory form').previousElementSibling.click()");
  await check("!document.querySelector('#hubaishMediaDirectory form').hidden",'local suggestion form');
  await back();
  await delay(700);
  // Android may consume the first back press to dismiss the keyboard.
  if (await evaluate("document.querySelector('#hubaishMediaDirectory').open")) await back();
  await check("!document.querySelector('#hubaishMediaDirectory').open",'dismiss media');
  await evaluate('window.HubaishMemoryStudio.open()');
  await check("!!document.querySelector('#hubaishMemoryDialog[open]')",'memory dialog');
  await check("document.querySelector('[data-memory-field=district]').options.length===23",'22 districts');
  await evaluate("document.querySelector('[data-memory-field=district]').parentElement.querySelector('.custom-select-trigger').click()");
  await check("!document.querySelector('.custom-select-backdrop').hidden",'district options');
  await back();
  await check("document.querySelector('.custom-select-backdrop').hidden && document.querySelector('#hubaishMemoryDialog').open",'dismiss options first');
  await evaluate("document.querySelector('[data-memory-field=district]').parentElement.querySelector('.custom-select-trigger').click(); document.querySelectorAll('.custom-select-option')[1].click()");
  await check("document.querySelector('[data-memory-field=district]').selectedIndex===1",'district selection');
  await evaluate("document.querySelectorAll('.hubaish-theme-choice')[2].click()");
  await check("document.querySelectorAll('.hubaish-theme-choice')[2].getAttribute('aria-pressed')==='true'",'theme selection');
  await evaluate(`(async()=>{
    const c=document.createElement('canvas');c.width=320;c.height=240;
    c.getContext('2d').fillRect(0,0,320,240);
    const b=await new Promise(r=>c.toBlob(r,'image/png'));
    const dt=new DataTransfer();dt.items.add(new File([b],'test.png',{type:'image/png'}));
    const input=document.querySelector('[data-memory-field=photo]');input.files=dt.files;
    input.dispatchEvent(new Event('change',{bubbles:true}));
  })()`);
  await check("document.querySelector('#hubaishMemoryStatus').textContent.includes('تم اختيار الصورة')",'photo preview');
  await evaluate("document.querySelector('[data-memory-zoom]').value='2'; document.querySelector('[data-memory-zoom]').dispatchEvent(new Event('input'))");
  await check("document.querySelector('[data-memory-zoom]').value==='2'",'zoom');
  assert.equal(await evaluate("new Promise(r=>document.querySelector('.hubaish-studio-canvas').toBlob(b=>r(!!b && b.type==='image/png'),'image/png'))"),true);
  if(process.argv.includes('--native-actions')) {
    await evaluate("document.querySelector('#hubaishMemorySave').click()");
    await check("document.querySelector('#hubaishMemoryStatus').textContent.includes('تم حفظ')",'native PNG save',200);
    await evaluate("document.querySelector('#hubaishMemoryShare').click()");
    await check("document.querySelector('#hubaishMemoryStatus').textContent.includes('خيارات المشاركة')",'native share');
    await delay(1000);
    await back();
    await delay(1000);
  }
  await back();
  await check("!document.querySelector('#hubaishMemoryDialog').open",'dismiss memory');
  await check("!document.body.classList.contains('hubaish-overlay-open')",'floating buttons restored');
  assert.deepEqual(errors,[],'WebView runtime exceptions');
  console.log('Pixel_7: native back, home, media, local form, memory, 22 districts, themes, photo, zoom and PNG passed.');
} finally {ws.close();}
