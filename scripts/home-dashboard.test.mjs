import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
const [js,css,html,sw,raw]=await Promise.all([
  'www/home-dashboard.js','www/home-dashboard.css','www/index.html','www/sw.js','www/data/heritage-knowledge.json'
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
test('tour only uses sourced historical references from the local dataset',()=>{
  const records=JSON.parse(raw).landmarkRecords.filter(r=>r.id&&r.title&&r.source&&r.summary&&r.status==='documented_reference');
  assert.ok(records.length>1);
  assert.match(js,/r\.status==='documented_reference'/);
  assert.match(js,/HubaishOpenKnowledgeRecord/);
  assert.match(js,/new Date\(\)\.getHours\(\)/);
  assert.match(css,/prefers-reduced-motion/);
});
test('original floating controls remain visible and Home exposes utility actions',()=>{
  assert.doesNotMatch(css,/#aiFabWrap|#hubaishQuickFabWrap/);
  assert.match(css,/#view-home\.active\s*\{padding-bottom:/);
  assert.match(js,/HubaishGallery\?\.open\?\./);
  assert.match(js,/getElementById\('favOpenBtn'\)\?\.click\(\)/);
  assert.match(js,/\[data-home-share\]/);
  assert.doesNotMatch(html,/footerDailyTools|footerAssistant/);
});
