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
const targets = await (await fetch('http://127.0.0.1:9229/json/list')).json();
const page = targets.find(t=>t.type==='page' && t.url==='https://localhost/');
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
const back = () => run('shell','input','keyevent','4');
try {
  await send('Runtime.enable');
  await check('!!window.HubaishBackNavigation && !!window.Capacitor?.Plugins?.App','native back available');
  for(let i=0;i<10;i++) {
    if(!await evaluate('window.HubaishBackNavigation.dismissTop()'))break;
    await delay(300);
  }
  await delay(2300);
  await evaluate("window.switchTab('home')");
  await check("!!document.querySelector('#view-home .home-shortcut-strip .home-shortcut-rail') && !document.querySelector('#view-more .more-guide-shortcuts') && !document.querySelector('#view-services .flagship-shortcuts')",'home shortcut rail');
  await check("document.querySelectorAll('#view-home .home-shortcut-rail [data-more-destination]').length===7 && document.querySelectorAll('#view-home .home-shortcut-rail [data-community-action]').length===6",'shortcut destinations');
  await evaluate("document.querySelector('.home-shortcut-rail [data-more-destination=catalog]').click()");
  await check("document.querySelector('#view-heritage').classList.contains('active')",'home catalogue shortcut');
  await evaluate("window.switchTab('home'); document.querySelector('.home-shortcut-rail [data-community-action=jobs]').click()");
  await check("document.querySelector('#view-services').classList.contains('active') && document.querySelector('.ux-services-tabs [data-ux-tab=jobs]').classList.contains('is-active')",'home jobs shortcut');
  await evaluate("window.switchTab('home')");
  back();
  await check("!!document.querySelector('#hubaishBackHint.show')",'home exit hint');
  await evaluate("window.switchTab('market')");
  back();
  await check("document.querySelector('#view-home').classList.contains('active')",'return home');
  for(const tab of ['heritage','market','services','more']) {
    await evaluate('window.switchTab('+JSON.stringify(tab)+')');
    await check("document.querySelector('#view-"+tab+"').classList.contains('active')",tab+' tab');
  }
  for(const tab of ['gallery','assistant','explore','contribute','settings']) {
    await evaluate('window.switchMoreTab('+JSON.stringify(tab)+')');
    await check("document.querySelector('#view-more').dataset.activeMoreTab==="+JSON.stringify(tab),tab+' section');
  }
  await check("['comparePlaceA','comparePlaceB'].every(id=>{const s=document.getElementById(id);return s?.parentElement.querySelector('.custom-select-value')?.textContent===s?.selectedOptions[0]?.textContent})",'Arabic comparison labels');
  back();
  await check("document.querySelector('#view-home').classList.contains('active')",'return from More');
  await evaluate("window.openModal('favModal')");
  await check("document.querySelector('#favModal').classList.contains('open')",'favorites dialog');
  await evaluate("document.querySelector('#favTypeFilter').parentElement.querySelector('.custom-select-trigger').click()");
  await check("!document.querySelector('.custom-select-backdrop').hidden",'favorite type options');
  back();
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
  back();
  await delay(700);
  // Android may consume the first back press to dismiss the keyboard.
  if (await evaluate("document.querySelector('#hubaishMediaDirectory').open")) back();
  await check("!document.querySelector('#hubaishMediaDirectory').open",'dismiss media');
  await evaluate('window.HubaishMemoryStudio.open()');
  await check("!!document.querySelector('#hubaishMemoryDialog[open]')",'memory dialog');
  await check("document.querySelector('[data-memory-field=district]').options.length===23",'22 districts');
  await evaluate("document.querySelector('[data-memory-field=district]').parentElement.querySelector('.custom-select-trigger').click()");
  await check("!document.querySelector('.custom-select-backdrop').hidden",'district options');
  back();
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
    back();
    await delay(1000);
  }
  back();
  await check("!document.querySelector('#hubaishMemoryDialog').open",'dismiss memory');
  await check("!document.body.classList.contains('hubaish-overlay-open')",'floating buttons restored');
  assert.deepEqual(errors,[],'WebView runtime exceptions');
  console.log('Pixel_7: native back, home, media, local form, memory, 22 districts, themes, photo, zoom and PNG passed.');
} finally {ws.close();}
