import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const readBytes=path=>readFile(new URL('../'+path,import.meta.url));
const [js,css,html,sw,haptics,app,lifeTools]=await Promise.all([
  'www/home-dashboard.js','www/home-dashboard.css','www/index.html','www/sw.js','www/haptics.js','www/app.js','www/life-tools.js'
].map(read));
const destinations=['districts','places','library','market','services','gallery','media','initiatives','nabd','memory','schools-hub'];
const iconFiles=['districts','landmarks','library','market','services','gallery','media','initiatives','nabd','memory','schools'].map(name=>name+'.webp');
const icons=await Promise.all(iconFiles.map(file=>readBytes('www/assets/icons-3d-webp/'+file)));
const iconMetadata=await Promise.all(icons.map(icon=>sharp(icon).metadata()));
const dashboard=html.match(/<section id="homeDashboard"[\s\S]*?<\/section>/)?.[0]||'';

test('Home keeps eleven unique shortcut icons with an even four-by-two grid and three equal final cards',()=>{
  for(const destination of destinations)assert.match(dashboard,new RegExp('data-home-destination="'+destination+'"'));
  assert.equal((dashboard.match(/class="home-quick-card"/g)||[]).length,11);
  const cardIcons=[...dashboard.matchAll(/class="home-quick-card"[^>]*data-home-destination="([^"]+)"[\s\S]*?data-lucide="([^"]+)"/g)].map(([,destination,icon])=>[destination,icon]);
  assert.deepEqual(cardIcons,[['districts','map'],['places','landmark'],['library','book-open'],['market','store'],['services','briefcase'],['gallery','images'],['media','megaphone'],['initiatives','sprout'],['nabd','radio'],['memory','frame'],['schools-hub','graduation-cap']]);
  assert.equal(new Set(cardIcons.map(([,icon])=>icon)).size,11);
  for(const internal of ['health','transport','crafts','education','add','atlas','weather','exchange','prayer','qibla'])assert.doesNotMatch(dashboard,new RegExp('data-home-destination="'+internal+'"'));
  assert.match(css,/grid-template-columns:repeat\(12,minmax\(0,1fr\)\)/);
  assert.match(css,/\.home-quick-card\s*\{[^}]*grid-column:span 3/);
  assert.match(css,/\.home-quick-card:nth-child\(n\+9\)\s*\{[^}]*grid-column:span 4/);
  assert.match(css,/min-height:96px/);
  assert.match(html,/id="globalSearchInput"/);
  assert.equal((html.match(/data-hubaish-quick=/g)||[]).length,4);
  assert.ok(html.indexOf('id="homeDashboard"')>html.indexOf('class="hero-card smart-hero"'));
  assert.match(js,/window\.HubaishOpenHeritagePane\?\.\(key\)/);
  assert.match(js,/window\.HubaishNavigateToTab\?\.\('heritage'\)/);
  assert.match(js,/HubaishNavigateToTab\?\.\('market'\)/);
  assert.match(js,/HubaishNavigateToTab\?\.\('services'\)/);
  assert.match(js,/HubaishOpenSchoolsHub\?\.\(\)/);
  assert.match(dashboard,/data-home-label="schools"/);
  assert.match(js,/typeof window\.HubaishUXOpenServices==='function'\)window\.HubaishUXOpenServices\('community'\)/);
  assert.match(js,/\.ux-tab-button\[data-ux-tab="community"\]/);
  assert.match(js,/const view=document\.getElementById\('view-services'\)/);
  assert.match(js,/const initiatives=view\?\.querySelector\('\.community-initiatives'\)/);
  assert.match(js,/dataset\.homeInitiativesDestination='true'/);
  assert.match(js,/initiatives\.scrollIntoView\(\{block:'center',behavior:motion\(\)\}\)/);
  assert.match(js,/whatsapp\.com\/channel\/0029VbEEnV9DuMRfM2Mn1H1n/);
  assert.match(js,/noopener noreferrer/);
});

test('Home cards use eleven transparent 160px WebP icons and pre-cache all artwork',()=>{
  assert.equal((dashboard.match(/class="home-lucide-icon"/g)||[]).length,11);
  for(const name of ['map','landmark','book-open','store','briefcase','images','megaphone','sprout','radio','frame','graduation-cap'])assert.match(dashboard,new RegExp('data-lucide="'+name+'"'));
  assert.match(dashboard, /<svg class="ui-icon home-share-svg" viewBox="0 0 24 24"/);
  assert.equal(icons.length,11);
  for(let i=0;i<icons.length;i++){
    assert.equal(icons[i].subarray(0,4).toString(),'RIFF');
    assert.equal(icons[i].subarray(8,12).toString(),'WEBP');
    assert.equal(iconMetadata[i].format,'webp');
    assert.equal(iconMetadata[i].width,160);
    assert.equal(iconMetadata[i].height,160);
    assert.equal(iconMetadata[i].hasAlpha,true);
  }
  const homeIconMappings=[['map','districts'],['landmark','landmarks'],['book-open','library'],['store','market'],['briefcase','services'],['images','gallery'],['megaphone','media'],['sprout','initiatives'],['radio','nabd'],['frame','memory'],['graduation-cap','schools']];
  for(const [name,file] of homeIconMappings){
    assert.ok(css.includes('.home-lucide-icon[data-lucide="'+name+'"] {background-image:url("./assets/icons-3d-webp/'+file+'.webp")}'),name+' maps to its transparent WebP');
    assert.ok(sw.includes("'assets/icons-3d-webp/"+file+".webp'"),file+' is pre-cached');
  }
  const appShell=sw.match(/const APP_SHELL = \[([\s\S]*?)\]\.map/);
  assert.ok(appShell,'service-worker app shell list exists');
  const cached=[...appShell[1].matchAll(/'([^']+)'/g)].map(([,asset])=>asset);
  assert.equal(new Set(cached).size,cached.length,'the offline app shell must not contain duplicate cache paths');
  for (const asset of ['runtime-guard.js','runtime-guard.css','remote-feature-controls.css','icons/icon.svg','icons/icon-192.png','icons/icon-512.png','icons/icon-512-maskable.png','icons/apple-touch-icon.png','icons/favicon-32.png']) assert.ok(cached.includes(asset),asset+' is available offline');
  assert.equal(iconFiles.filter(file=>sw.includes("'assets/icons-3d-webp/"+file+"'")).length,11);
  assert.doesNotMatch(sw,/assets\/icons-3d\//);
  assert.match(css,/\.home-lucide-icon\s*\{[^}]*width:56px;height:56px/);
  assert.match(css,/\.home-icon-disc::after\s*\{display:none\}/);
  assert.match(css,/\.home-icon-disc\s*\{[^}]*width:56px;height:56px;border:0;[^}]*background:transparent/);
  assert.match(css,/\.home-lucide-icon\s*\{[^}]*width:56px;height:56px/);
  assert.doesNotMatch(css,/mask-image/);
  assert.equal((dashboard.match(/<svg/g)||[]).length,1,'only the compact app-share icon uses inline SVG in the home dashboard');
  assert.match(dashboard, /<svg class="ui-icon home-share-svg"/);
  assert.doesNotMatch(dashboard,/home-utility-links|favorites/);
  assert.match(html,/class="hero-shortcuts"[^>]*hidden/);
  assert.doesNotMatch(js,/createElementNS|home-utility-links|favOpenBtn/);
  assert.match(js,/guardSpeedDialCardOverlap/);
  assert.ok(js.includes("classList.remove('is-home-card-obstructed')"));
  assert.doesNotMatch(css,/is-home-card-obstructed/);
  assert.ok(js.includes('HubaishGallery?.open?.()'));
  assert.match(dashboard,/home-dashboard-heading-row/);
  assert.match(dashboard,/home-share-action/);
  assert.doesNotMatch(html,/footerDailyTools|footerAssistant|libraryAuthorCard/);
});

test('Home overlap guard does not reserve space or dismiss an open Speed Dial',()=>{
  assert.match(js,/function guardSpeedDialCardOverlap\(\)/);
  assert.match(js,/classList\.remove\('is-home-card-obstructed'\)/);
  assert.doesNotMatch(js,/classList\.toggle\('is-home-card-obstructed'/);
  assert.doesNotMatch(js,/getBoundingClientRect\(\)/);
  assert.doesNotMatch(css,/is-home-card-obstructed/);
  assert.match(css,/main\.container>#view-home\.active \{padding-bottom:48px!important\}/);
  assert.doesNotMatch(css,/padding-bottom:128px!important/);
});

test('Home welcome card is compact and quick-search chips stay in one horizontal touch rail',()=>{
  assert.match(css,/#view-home > \.smart-hero \{\s*min-height:0!important; padding:9px 18px!important; margin:8px 0 10px!important;/);
  assert.match(css,/#view-home \.home-welcome \{[^}]*margin:0 0 6px; padding:0;/);
  assert.match(css,/#view-home \.home-welcome h1 \{[^}]*min-height:0;[^}]*line-height:1\.35;/);
  assert.match(css,/#view-home \.home-welcome p \{[^}]*min-height:0;[^}]*line-height:1\.5;/);
  assert.match(css,/#view-home \.search-box \{[^}]*margin-bottom:6px;/);
  assert.match(css,/#view-home \.quick-searches \{[^}]*display:flex;[^}]*flex-wrap:nowrap;[^}]*overflow-x:auto;/);
  assert.match(css,/#view-home \.quick-searches \.quick-chip \{[^}]*flex:0 0 auto;[^}]*min-height:36px;[^}]*white-space:nowrap;/);
  assert.match(css,/main\.container>#view-home\.active \{padding-bottom:48px!important\}/);
});

test('Home labels localize, and the greeting follows local device time',()=>{
  assert.match(js,/new Date\(\)\.getHours\(\)/);
  assert.match(js,/hubaish:languagechange/);
  assert.match(js,/window\.setInterval\(localize,60000\)/);
  assert.match(js,/data-home-label/);
  assert.match(js,/subtitle:'مديرية حُبيش • محافظة إب'/);
  assert.match(js,/subtitle:'Hubaish District • Ibb Governorate'/);
  assert.match(js,/navigator\.onLine/);
  assert.match(js,/addEventListener\('online'/);
  assert.match(js,/addEventListener\('offline'/);
  assert.match(html,/id="homeOfflineStatus"[^>]+hidden>دون اتصال/);
  assert.match(app,/appSub: 'خدمات • تراث • مجتمع'/);
  assert.match(app,/appSub: 'Services • Heritage • Community'/);
});

test('Home uses warm day surfaces and soft press feedback without forced motion',()=>{
  assert.match(css,/html\[data-theme="light"\] #view-home\.active \{background:#F6F7F4\}/);
  assert.match(css,/background:#FFFFFF/);
  assert.match(css,/transform:scale\(\.97\)/);
  assert.match(css,/prefers-reduced-motion:reduce/);
});

test('Bottom content clearance is single-counted for navigation and fixed assistant controls',()=>{
  assert.match(css,/body \{padding-bottom:calc\(var\(--app-nav-height,68px\) \+ var\(--hubaish-safe-area-bottom,0px\)\)!important\}/);
  assert.match(css,/main\.container \{padding-bottom:0!important\}/);
  assert.match(css,/view-section\.active \{padding-bottom:78px!important\}/);
  assert.match(css,/main\.container>#view-home\.active \{padding-bottom:48px!important\}/);
  assert.doesNotMatch(css,/padding-bottom:100px/);
  assert.match(sw,/self-healing-v139/);
  assert.match(sw,/'assets\/lucide\/heart-pulse\.svg'/);
  assert.match(sw,/'haptics\.js'/);
});

test('Global interaction layer disables all tap haptics and exposes safe no-op methods',()=>{
  assert.match(haptics,/HAPTICS_ENABLED\s*=\s*false/);
  assert.match(haptics,/lightImpact/);
  assert.match(haptics,/Promise\.resolve\(false\)/);
  assert.doesNotMatch(haptics,/nativePromise|navigator\.vibrate|performHapticFeedback|Vibrator|VibrationEffect/);
  assert.doesNotMatch(haptics,/addEventListener\('pointerdown'/);
  assert.match(js,/\[data-home-share\]/);
});

test('zero favourites badge is hidden instead of displaying a useless zero',()=>{
  assert.match(html,/id="favCount" class="badge-count" hidden>0/);
  assert.match(app,/counter\.hidden = total <= 0/);
  assert.match(lifeTools,/counter\.hidden = total <= 0/);
});
test('theme and language controls stay in the global header without a duplicate More-settings card',()=>{
  assert.match(html,/class="[^"]*app-header-theme" id="themeToggleBtn"/);
  assert.match(html,/class="[^"]*app-header-language/);
  assert.doesNotMatch(app,/preferencesControls\.append\(languagePicker\)|preferencesControls\.append\(themeToggle\)/);
  assert.doesNotMatch(app,/غيّر لغة العرض أو المظهر من هنا/);
  assert.doesNotMatch(app,/more-preferences/);
});


test('Home decorative artwork stays within narrow mobile viewport bounds', () => {
  assert.match(css, /\.smart-hero > \.topographic\s*\{[^}]*overflow:hidden;/);
  assert.match(css, /\.smart-hero > \.mist\s*\{width:45%/);
  assert.match(css, /\.smart-hero > \.mist-one\s*\{right:8%/);
  assert.match(css, /\.smart-hero > \.mist-two\s*\{left:6%/);
  assert.match(html, /class="hero-card smart-hero"[\s\S]*?class="topographic"/);
  assert.match(html, /class="mist mist-one"/);
  assert.match(html, /class="mist mist-two"/);
});
