import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const [js,css,html,sw]=await Promise.all([
  'www/home-dashboard.js','www/home-dashboard.css','www/index.html','www/sw.js'
].map(read));
test('home preview offers eight named destinations in a visible four-column grid',()=>{
  assert.match(js,/\['memory','media','health','transport','crafts','education','library','add'\]/);
  assert.match(css,/grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(css,/white-space:nowrap/);
  assert.ok(html.includes('home-dashboard.js')&&html.includes('home-dashboard.css'));
  assert.ok(sw.includes('home-dashboard.js')&&sw.includes('home-dashboard.css'));
  assert.match(html,/id="globalSearchInput"/);
  assert.equal((html.match(/data-hubaish-quick=/g)||[]).length,4);
});
test('home removes duplicate cards and pairs share and utility shortcuts with hand drawn SVGs',()=>{
  assert.doesNotMatch(js,/home-tour-card|home-assistant-card|HubaishOpenKnowledgeRecord/);
  assert.match(js,/home-dashboard-heading-row/);
  assert.match(js,/home-utility-links/);
  assert.match(css,/grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(js,/new Date\(\)\.getHours\(\)/);
  assert.match(css,/prefers-reduced-motion/);
});
test('original floating controls remain available and clear the Home utility row',()=>{
  assert.match(css,/body\.is-home-utilities-visible #aiFabWrap/);
  assert.match(css,/body\.is-home-utilities-visible \.hubaish-quick-fab-wrap/);
  assert.match(css,/main\.container \{padding-bottom:0!important\}/);
  assert.match(css,/main\.container #view-home\.active \{padding-bottom:100px!important\}/);
  assert.match(js,/IntersectionObserver\(entries=>/);
  assert.match(css,/body\.is-home-utilities-visible #aiFabWrap/);
  assert.match(js,/HubaishGallery\?\.open\?\./);
  assert.match(js,/getElementById\('favOpenBtn'\)\?\.click\(\)/);
  assert.match(js,/\[data-home-share\]/);
  assert.doesNotMatch(html,/footerDailyTools|footerAssistant|libraryAuthorCard/);
  assert.match(sw,/offline-v52/);
  assert.match(sw,/'haptics\.js'/);
});
test('local interaction layer uses platform light impact without changing floating controls',async()=>{
  const [haptics,source]=await Promise.all(['www/haptics.js','www/experience-upgrades.js'].map(read));
  assert.match(haptics,/nativePromise\('Haptics', 'impact', \{style:'LIGHT'\}\)/);
  assert.match(haptics,/navigator\.vibrate\?\.\(8\)/);
  assert.doesNotMatch(source,/navigator\.vibrate\?\.\(8\)/);
});
