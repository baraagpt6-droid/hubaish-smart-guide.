import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = relative => fs.readFileSync(path.join(ROOT, relative), 'utf8');

test('the offline Hoopoe knowledge graph covers all requested sections and the exact 22 sub-district names', () => {
  const graph = JSON.parse(read('www/data/hoopoe-knowledge.json'));
  const profile = JSON.parse(read('www/data/district-profile.json'));
  const expected = [
    'home','heritage','districts','market','services','gallery','memory','schools',
    'weather','calendar','prayer','qibla','exchange','library','creators',
    'initiatives','nabd','more'
  ];
  assert.equal(graph.schemaVersion, 1);
  assert.equal(graph.offlineFirst, true);
  for (const key of expected) assert.ok(graph.sections.some(section => section.id === key), key);
  assert.equal(graph.sections.length, expected.length);
  assert.equal(graph.sections.find(section => section.id === 'districts').items.length, 22);
  assert.deepEqual(graph.sections.find(section => section.id === 'districts').items, profile.subDistricts);
  for (const section of graph.sections) {
    assert.ok(section.summary && section.summary.length > 8, section.id);
    assert.ok(section.selector && typeof section.selector === 'string', section.id);
    assert.ok(Array.isArray(section.guide) && section.guide.length >= 2 && section.guide.length <= 4, section.id);
    assert.ok(Array.isArray(section.aliases) && section.aliases.length >= 2, section.id);
    for (const hint of section.guide) assert.ok(hint.selector && hint.copy, section.id);
  }
});

test('every knowledge graph selector anchors to a real id, class or data attribute in app source', () => {
  const graph = JSON.parse(read('www/data/hoopoe-knowledge.json'));
  const sourceFiles = [
    'www/index.html','www/app.js','www/home-dashboard.js','www/experience-upgrades.js',
    'www/assets/experience-upgrades.css','www/gallery.js','www/memory-studio.js','www/media-directory.js',
    'www/schools-hub.js','www/weather-himyar.js','www/app-experience-controls.js','www/market.js',
    'www/library.js','www/assets/ux-polish.js','www/assets/app.js','www/assets/smart-win-win-hub.js',
    'www/data/district-profile.json'
  ].map(read).join('\n');
  for (const section of graph.sections) {
    for (const selector of [section.selector, ...section.guide.map(item => item.selector)]) {
      const ids = [...selector.matchAll(/#([A-Za-z][\w-]*)/g)].map(match => match[1]);
      const classes = [...selector.matchAll(/\.([A-Za-z][\w-]*)/g)].map(match => match[1]);
      const attributes = [...selector.matchAll(/\[([A-Za-z][\w-]*)/g)].map(match => match[1]);
      for (const token of [...ids, ...classes, ...attributes]) {
        const datasetKey = token.startsWith('data-')
          ? token.slice(5).replace(/-([a-z])/g, (_, letter) => letter.toUpperCase())
          : '';
        assert.ok(sourceFiles.includes(token) || (datasetKey && sourceFiles.includes(datasetKey)),
          section.id + ': ' + selector + ' → ' + token);
      }
    }
  }
});

test('the actual local matcher resolves Arabic and Yemeni synonyms without network access', () => {
  const source = read('www/hudhud-integration.js');
  const start = source.indexOf('  function guideNormalizeIntent(value)');
  const end = source.indexOf('  function guideLoadKnowledge()', start);
  assert.ok(start >= 0 && end > start, 'matcher functions exist in the app runtime');
  const body = source.slice(start, end);
  const graph = JSON.parse(read('www/data/hoopoe-knowledge.json'));
  const aliases = Object.fromEntries(graph.sections.map(section => [section.id, section.aliases]));
  const context = { root:{}, guideKnowledge:null, GUIDE_INTENT_ALIASES:aliases };
  vm.runInNewContext(body + '\nglobalThis.copilot = root.HubaishHoopoeCopilot;', context);
  const resolve = value => context.copilot.resolveIntent(value)?.id || null;
  assert.equal(resolve('صرف الدولار والعملات'), 'exchange');
  assert.equal(resolve('متى المطر والطقس؟'), 'weather');
  assert.equal(resolve('أريد أبحث عن عزلة أو قرية'), 'districts');
  assert.equal(resolve('أبغى أرفع فيديو للمعرض'), 'gallery');
  assert.equal(resolve('مدرسة حبيش'), 'schools');
  assert.equal(resolve('أين اتجاه القبلة؟'), 'qibla');
  assert.equal(resolve('مواقيت الصلاة'), 'prayer');
  assert.equal(resolve('كلمة غير موجودة إطلاقاً'), null);
});

test('collision detection treats touching edges as non-overlap and padded intersections as overlap', () => {
  const source = read('www/hudhud-integration.js');
  const start = source.indexOf('  function guideNormalizeIntent(value)');
  const end = source.indexOf('  function guideLoadKnowledge()', start);
  const graph = JSON.parse(read('www/data/hoopoe-knowledge.json'));
  const aliases = Object.fromEntries(graph.sections.map(section => [section.id, section.aliases]));
  const context = { root:{}, guideKnowledge:null, GUIDE_INTENT_ALIASES:aliases };
  vm.runInNewContext(source.slice(start,end) + '\nglobalThis.copilot = root.HubaishHoopoeCopilot;', context);
  const overlap = context.copilot.rectanglesOverlap;
  const a = { left:10, top:10, right:100, bottom:80 };
  assert.equal(overlap(a, { left:100, top:10, right:160, bottom:80 }), false);
  assert.equal(overlap(a, { left:99, top:20, right:160, bottom:80 }), true);
  assert.equal(overlap(a, { left:101, top:20, right:160, bottom:80 }, 2), true);
});

test('tour and Smart Assistant use a compact opaque parent bubble, an SVG cutout, and reduced-motion guards', () => {
  const guide = read('www/hudhud-integration.js');
  const css = read('www/hudhud-integration.css');
  assert.match(guide, /guideBubble\.append\(guideMascot\)/);
  assert.match(guide, /function guideRectanglesOverlap\(/);
  assert.doesNotMatch(guide, /function guidePositionDock\(/);
  assert.match(guide, /function guideShowDock\(\)\s*\{\s*guideAtomicCleanup\(\)/);
  assert.match(guide, /delete guideBubble\.dataset\.collision/);
  assert.match(guide, /root\.setTimeout\(scheduleGuideLayout, 240\)/);
  assert.match(guide, /function guideRenderAdvisor\(/);
  assert.match(guide, /function guideResolveIntent\(/);
  assert.match(guide, /if \(guideMode === 'advisor'\) \{[\s\S]*?const safeBottom = Math\.min\([\s\S]*?guideBubble\.dataset\.placement = 'advisor'/);
  assert.match(guide, /guideBubble\.classList\.add\('is-advisor'\)/);
  assert.doesNotMatch(guide, /input\.focus\(\{ preventScroll:true \}\)/);
  assert.match(css, /\.hoopoe-guide-bubble\.is-advisor\{max-height:380px;overflow-y:auto/);
  assert.match(css, /\.hoopoe-guide-bubble\.is-advisor \.hoopoe-guide-quick-intents\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css, /\.hoopoe-guide-bubble\.is-advisor \.hoopoe-guide-search-form\{width:100%;max-width:100%;box-sizing:border-box/);
  assert.match(css, /\.hoopoe-guide-bubble\.is-advisor \.hoopoe-guide-quick-chip\{box-sizing:border-box;width:100%;min-width:0/);
  assert.match(guide, /\(guideMode === 'hint' \|\| guideMode === 'mini'\) && activeDialog/);
  assert.match(guide, /async function guideStartMiniGuide\(key\) \{[\s\S]*?root\.clearTimeout\(guideHintTimer\);\s*guideHintTimer = 0;/);
  assert.match(guide, /if \(guideTourActive \|\| guideMode === 'mini'\) return/);
  assert.match(guide, /guideBubble\.classList\.toggle\('is-dialog-hint', !!guideLayer\?\.parentElement\?\.matches\?\.\('dialog\[open\]'\)\)/);
  assert.match(guide, /guideBubble\.classList\.add\('is-dialog-hint'\)/);
  assert.match(css, /\.hoopoe-guide-bubble\.is-dialog-hint,\.hoopoe-guide-bubble\.is-gallery-mini\{\s*max-height:min\(260px,calc\(100dvh - 150px\)\)!important/);
  assert.match(guide, /guideMode === 'mini' && guideMiniSectionId === 'gallery'/);
  assert.match(guide, /guideMeasureRect\(\$\('#hubaishGallery \.heritage-gallery-head'\)\)/);
  assert.match(css, /\.hoopoe-guide-bubble\.is-dialog-hint \.hoopoe-guide-bubble-copy,[\s\S]*?display:block!important;overflow:visible!important/);
  assert.match(css, /\.hoopoe-guide-bubble\.is-dialog-hint \.hoopoe-guide-bubble-copy/);
  assert.match(guide, /guideMode === 'mini' && guideMiniSectionId === 'gallery'/);
  assert.match(guide, /guideMeasureRect\(\$\('#hubaishGallery \.heritage-gallery-head'\)\)/);
  assert.match(css, /\.hoopoe-guide-bubble\.is-dialog-hint \.hoopoe-guide-bubble-copy,[\s\S]*?display:block!important;overflow:visible!important/);
  assert.match(guide, /const desiredTop = heading \? heading\.bottom \+ 16/);
  assert.match(guide, /async function guideWaitForMiniTarget/);
  assert.match(guide, /function guidePrepareMiniTarget/);
  assert.match(guide, /function guidePositionMiniBubble/);
  assert.doesNotMatch(guide, /target\.scrollIntoView/);
  assert.doesNotMatch(css, /#hubaishGallery\.hoopoe-guide-gallery-mini \.heritage-gallery-invitation\{margin-block-start:100px!important/);
  assert.match(css, /\.hoopoe-guide-bubble\.is-dialog-hint \.hoopoe-guide-bubble-copy,[\s\S]*?display:block!important;overflow:visible!important/);
  assert.match(guide, /byId\('hubaishGallery'\)\?\.classList\.add\('hoopoe-guide-gallery-mini'\)/);
  assert.match(guide, /byId\('hubaishGallery'\)\?\.classList\.remove\('hoopoe-guide-gallery-mini'\)/);
  assert.match(guide, /guideMascot\.animate\(/);
  assert.match(guide, /guideSpotlightHole/);
  assert.match(guide, /hubaish:hoopoe-search-help/);
  assert.match(guide, /aria-label', 'إيش تشتي يا حبيب/);
  assert.match(guide, /ابدأ الآن/);
  assert.match(css, /max-width:300px/);
  assert.match(css, /max-height:210px;min-height:0;overflow:visible;overflow-y:auto/);
  assert.match(css, /max-height:210px;padding:12px 12px 9px/);
  assert.match(css, /\.hoopoe-guide-bubble\.is-home-tour\{gap:4px;padding:9px 10px 8px\}/);
  assert.doesNotMatch(css, /home-quick-grid:has\(\.home-quick-card\[data-home-destination="districts"\]\.hoopoe-guide-tour-target\)\{margin-block-start:250px!important;/);
  assert.match(guide, /guideBubble\.classList\.toggle\('is-home-tour', compactHomeTour\)/);
  assert.match(guide, /if \(!compactHomeTour\) guideBubble\.append\(textNode\('h3'/);
  assert.match(guide, /const bubbleHeight = Math\.min\(210, Math\.max\(112, guideBubble\.scrollHeight \|\| 180\)\)/);
  assert.match(css, /hoopoe-speaking/);
  assert.match(css, /background:var\(--hoopoe-bubble-bg/);
  assert.match(css, /\.hoopoe-guide-bubble\.is-docked/);
  assert.match(css, /\.hoopoe-guide-spotlight/);
  assert.doesNotMatch(css, /#homeDashboard \.home-dashboard-heading\.hoopoe-guide-tour-target\{margin-block-start:190px!important;margin-block-end:190px!important/);
  assert.doesNotMatch(css, /\.hoopoe-guide-target\.hoopoe-guide-tour-target:not\(\.home-dashboard-heading\)\{margin-block-end:220px!important/);
  assert.match(guide, /const desiredTop = root\.innerHeight \* \(step\.id === 'home' \? 0\.44 : step\.id === 'access' \? 0\.55 : 0\.38\)/);
  assert.match(guide, /if \(guideTourActive && !compactHomeTour\) candidates\.push\(below, above\)/);
  assert.match(guide, /compactHomeTour \? Math\.max\(200, root\.innerWidth - 140\) : 300/);
  assert.match(guide, /compactHomeTour\s*\?\s*\(currentLanguage\(\) === 'AR' \? root\.innerWidth - bubbleWidth - 12 : 12\)/);
  assert.match(guide, /bounds\.bottom \+ 48/);
  assert.match(guide, /hoopoe-guide-tour-target/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.match(css, /\.hoopoe-guide-mascot:not\(\.is-flying\)/);
});

test('the offline matcher corrects common Yemeni Arabic typos and section aliases', () => {
  const source = read('www/hudhud-integration.js');
  const start = source.indexOf('  function guideNormalizeIntent(value)');
  const end = source.indexOf('  function guideLoadKnowledge()', start);
  const graph = JSON.parse(read('www/data/hoopoe-knowledge.json'));
  const aliases = Object.fromEntries(graph.sections.map(section => [section.id, section.aliases]));
  const context = { root:{}, guideKnowledge:null, GUIDE_INTENT_ALIASES:aliases };
  vm.runInNewContext(source.slice(start,end) + '\nglobalThis.copilot = root.HubaishHoopoeCopilot;', context);
  const resolve = value => context.copilot.resolveIntent(value)?.id || null;
  for (const [query, expected] of [
    ['سرف','exchange'], ['دهب','exchange'], ['تقص','weather'], ['قبله','qibla'],
    ['صلاه','prayer'], ['معرض','gallery'], ['شباغ','districts'], ['وظايف','services'],
    ['عسل','market'], ['اعدادات','more']
  ]) assert.equal(resolve(query), expected, query);
  assert.equal(context.copilot.suggestIntents('سرف')[0].id, 'exchange');
  assert.equal(context.copilot.suggestIntents('تقص')[0].id, 'weather');
});

test('the new graph is included in v130 offline pre-cache and build validation', () => {
  const sw = read('www/sw.js');
  assert.match(sw, /hubaish-guide-v1\.0\.427-445-self-healing-v144/);
  assert.match(sw, /'data\/hoopoe-knowledge\.json'/);
  assert.match(read('scripts/verify-build.mjs'), /data\/hoopoe-knowledge\.json/);
});
