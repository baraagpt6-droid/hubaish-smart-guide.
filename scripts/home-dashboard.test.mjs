import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const [js,css,html,sw,haptics]=await Promise.all([
  'www/home-dashboard.js','www/home-dashboard.css','www/index.html','www/sw.js','www/haptics.js'
].map(read));
const destinations=['memory','media','health','transport','crafts','education','library','gallery','add','initiatives','nabd','atlas','weather','exchange','prayer','qibla'];
const iconNames=['image','radio','heart-pulse','bus','hammer','graduation-cap','book-open','images','store','share-2'];
const icons=await Promise.all(iconNames.map(name=>read('www/assets/lucide/'+name+'.svg')));
const dashboard=html.match(/<section id="homeDashboard"[\s\S]*?<\/section>/)?.[0]||'';

test('Home keeps a static 4x4 grid with all existing sections and new community entry points',()=>{
  for(const destination of destinations)assert.match(dashboard,new RegExp('data-home-destination="'+destination+'"'));
  assert.equal((dashboard.match(/class="home-quick-card"/g)||[]).length,16);
  assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(css,/min-height:96px/);
  assert.match(html,/id="globalSearchInput"/);
  assert.equal((html.match(/data-hubaish-quick=/g)||[]).length,4);
  assert.ok(html.indexOf('id="homeDashboard"')>html.indexOf('class="hero-card smart-hero"'));
  assert.match(js,/window\.HubaishNavigateToTab\?\.\('services'\)/);
  assert.match(js,/typeof window\.HubaishUXOpenServices==='function'\)window\.HubaishUXOpenServices\('community'\)/);
  assert.match(js,/\.ux-tab-button\[data-ux-tab="community"\]/);
  assert.match(js,/const view=document\.getElementById\('view-services'\)/);
  assert.match(js,/const initiatives=view\?\.querySelector\('\.community-initiatives'\)/);
  assert.match(js,/dataset\.homeInitiativesDestination='true'/);
  assert.match(js,/initiatives\.scrollIntoView\(\{block:'center',behavior:motion\(\)\}\)/);
  assert.match(js,/whatsapp\.com\/channel\/0029VbEEnV9DuMRfM2Mn1H1n/);
  assert.match(js,/noopener noreferrer/);
});

test('Home cards use local Lucide assets and have no separate favorites or gallery row',()=>{
  assert.equal((dashboard.match(/class="home-lucide-icon"/g)||[]).length,16);
  for(const name of iconNames)assert.match(dashboard,new RegExp('data-lucide="'+name+'"'));
  for(const icon of icons){
    assert.match(icon,/@license lucide-static v1\.92\.0 - ISC/);
    assert.match(icon,/stroke-width="1\.75"/);
  }
  assert.match(css,/mask-image:url\("\.\/assets\/lucide\/images\.svg"\)/);
  assert.doesNotMatch(dashboard,/<svg|home-utility-links|favorites/);
  assert.doesNotMatch(js,/createElementNS|home-utility-links|favOpenBtn/);
  assert.match(js,/guardFloatingCardOverlap/);
  assert.match(css,/body\.is-home-card-obstructed #aiFabWrap/);
  assert.match(js,/HubaishGallery\?\.open\?\./);
  assert.match(dashboard,/home-dashboard-heading-row/);
  assert.match(dashboard,/home-share-action/);
  assert.doesNotMatch(html,/footerDailyTools|footerAssistant|libraryAuthorCard/);
});

test('Home labels localize, and the greeting follows local device time',()=>{
  assert.match(js,/new Date\(\)\.getHours\(\)/);
  assert.match(js,/hubaish:languagechange/);
  assert.match(js,/window\.setInterval\(localize,60000\)/);
  assert.match(js,/data-home-label/);
});

test('Bottom content clearance is single-counted for navigation and fixed assistant controls',()=>{
  assert.match(css,/body \{padding-bottom:calc\(var\(--app-nav-height,68px\) \+ var\(--hubaish-safe-area-bottom,0px\)\)!important\}/);
  assert.match(css,/main\.container \{padding-bottom:0!important\}/);
  assert.match(css,/view-section\.active \{padding-bottom:78px!important\}/);
  assert.match(css,/main\.container>#view-home\.active \{padding-bottom:128px!important\}/);
  assert.doesNotMatch(css,/padding-bottom:100px/);
  assert.match(sw,/directory-qr-v58/);
  assert.match(sw,/'assets\/lucide\/heart-pulse\.svg'/);
  assert.match(sw,/'haptics\.js'/);
});

test('Local interaction layer provides Capacitor light impact with a browser fallback',()=>{
  assert.match(haptics,/nativePromise\('Haptics', 'impact', \{style:'LIGHT'\}\)/);
  assert.match(haptics,/navigator\.vibrate\?\.\(8\)/);
  assert.match(haptics,/document\.addEventListener\('pointerdown'/);
  assert.match(js,/\[data-home-share\]/);
});
