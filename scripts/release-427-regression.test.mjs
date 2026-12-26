import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = relativePath => fs.readFileSync(path.join(ROOT, relativePath), 'utf8');

test('the approved eight Jaafara villages remain district-scoped and deduplicated', () => {
  const source = read('www/district-villages.js');
  const context = vm.createContext({ window: {} });
  vm.runInContext(source, context, { filename: 'district-villages.js' });
  const api = context.window.HubaishDistrictVillages;
  const profile = JSON.parse(read('www/data/district-profile.json'));
  const heritage = JSON.parse(read('www/data/heritage-knowledge.json'));
  const live = JSON.parse(read('www/data/live-content.json'));
  const index = api.buildIndex(profile.subDistricts, heritage, live);
  const jaafara = index['الجعافرة'];
  const normalize = value => api.normalize(value);
  const approved = ['الجيرة', 'القزعة', 'الحنائي', 'الشاحة', 'الصلوة', 'المحرق', 'المقصوص', 'وحفان'];

  for (const village of approved) {
    assert.equal(jaafara.villages.filter(value => normalize(value) === normalize(village)).length, 1, village);
    assert.ok(jaafara.searchTerms.some(value => normalize(value) === normalize(village)), village);
  }

  assert.ok(jaafara.villages.includes('العيدان'));
  assert.ok(jaafara.villages.includes('الحطيم'));
  assert.equal(index['بني معين'].villages.filter(value => normalize(value) === normalize('الجيرة')).length, 1);
  assert.ok(index['بني معين'].villages.includes('المهاجمة'));
  assert.ok(index['شباع'].villages.includes('فضاي'));
  assert.ok(index['شباع'].villages.includes('مقارض'));
  assert.ok(jaafara.searchTerms.includes('جبل المشعب'));
});

test('the media directory keeps one Ali image profile and only its approved social/contact data', () => {
  const source = read('www/media-directory.js');
  const ok = (condition, message) => assert.ok(condition, message);
  ok(source.includes('ali-ahmed-abd-qasim-poet'), 'remote duplicate Ali entry is filtered by slug');
  ok((source.match(/id:'author-ali-ahmad-qasim'/g) || []).length === 1, 'one Ali image profile remains');
  const aliStart = source.indexOf("id:'author-ali-ahmad-qasim'");
  const aliEnd = source.indexOf("id:'media-mohammed-amin-alhumairi'", aliStart);
  const aliCard = source.slice(aliStart, aliEnd);
  ok(aliStart >= 0 && aliEnd > aliStart, 'Ali card block exists');
  ok(aliCard.includes('https://www.facebook.com/share/1DW8ZTmvbF/'), 'Ali Facebook link retained');
  ok(aliCard.includes('+967 770 265 454'), 'approved Yemen WhatsApp retained');
  ok(aliCard.includes('علي أحمد عبده قاسم'), 'full name is correct');
  ok(!aliCard.includes('905365648731'), 'rejected phone not present in Ali card');
  for (const title of ['محاورة النص الأدبي','برق الأماني','تناهيد الغيوم','القصة القصيرة جداً في اليمن']) {
    ok(aliCard.includes(title), 'missing solo book: ' + title);
  }
  ok(aliCard.includes('دار ديوان العرب (2022)'), '2022 publisher description updated');
  const person6 = source.slice(source.indexOf("id:'media-mohammed-amin-alhumairi'"), source.indexOf("id:'media-mohammed-abdu-qasim-alhaj'"));
  const person7 = source.slice(source.indexOf("id:'media-mohammed-abdu-qasim-alhaj'"), source.indexOf("id:'", source.indexOf("id:'media-mohammed-abdu-qasim-alhaj'") + 5));
  ok(person6.includes('https://www.facebook.com/share/14ynrPkW8Wn/'), 'person 6 Facebook link');
  ok(person7.includes('https://www.facebook.com/share/1D22i3i3B1/'), 'person 7 Facebook link');
  assert.doesNotMatch(person7, /wa\.me|whatsapp/i, 'person 7 must not have WhatsApp');
  assert.doesNotMatch(person6, /wa\.me|whatsapp/i, 'person 6 must not have WhatsApp');
});

test('release 1.0.427 keeps the live update floor at 1.0.426 and ships no version-raising D1 migration', () => {
  const workerConfig = read('cloudflare-worker/live-app-config.js');
  const browserConfig = read('www/live-app-config.js');
  const defaultConfig = JSON.parse(read('www/data/app-config.default.json'));
  const baselineMigration = read('cloudflare-worker/migrations/20261221_live_app_config.sql');
  for (const source of [workerConfig, browserConfig]) {
    assert.match(source, /min_app_version\s*[:=]\s*['"]1\.0\.420['"]/);
    assert.match(source, /latest_version\s*[:=]\s*['"]1\.0\.426['"]/);
    assert.match(source, /min_supported_version\s*[:=]\s*['"]1\.0\.420['"]/);
  }
  assert.equal(defaultConfig.latest_version, '1.0.426');
  assert.equal(defaultConfig.min_app_version, '1.0.420');
  assert.equal(defaultConfig.min_supported_version, '1.0.420');
  assert.match(baselineMigration, /"latest_version":"1\.0\.426"/);
  assert.equal(fs.existsSync(path.join(ROOT, 'cloudflare-worker/migrations/20261224_release_427_alignment.sql')), false);
});

test('the guarded Play publisher locks to the real GitHub repository name', () => {
  const publisher = read('scripts/publish-production-445.py');
  const preflight = read('scripts/preflight-production-445.py');
  assert.match(publisher, /EXPECTED_REPOSITORY = "baraagpt6-droid\/hubaish-smart-guide\."/);
  assert.doesNotMatch(publisher, /EXPECTED_REPOSITORY = "baraagpt6-droid\/hubaish-smart-guide"/);
  assert.match(publisher, /EXPECTED_VERSION_CODE = 445/);
  assert.ok(publisher.includes('EXPECTED_VERSION_NAME = "1.0.427"'));
  assert.match(preflight, /REPOSITORY = "baraagpt6-droid\/hubaish-smart-guide\."/);
});

test('the Hoopoe controls are placed in settings and its overlay uses one guarded listener', () => {
  const app = read('www/app.js');
  const cachedApp = read('www/assets/app.js');
  const guide = read('www/hudhud-integration.js');
  const css = read('www/hudhud-integration.css');
  const html = read('www/index.html');
  assert.match(app, /move\('\.hudhud-guide-controls',\s*pane\('settings'\)\)/);
  assert.match(cachedApp, /move\('\.hudhud-guide-controls',\s*pane\('settings'\)\)/);
  assert.equal((guide.match(/addEventListener\('hoopoe:open-advisor'/g) || []).length, 1);
  assert.equal((guide.match(/dispatchEvent\(new CustomEvent\('hoopoe:open-advisor'/g) || []).length, 1);
  assert.match(guide, /يا مرحبا بك، فوق عيني وراسي!/);
  assert.match(guide, /guideMascot\.append\(guideMascotImage\)/);
  assert.match(guide, /guideMascotImage\.src = '\.\/assets\/images\/hudhud-mascot\.webp'/);
  assert.doesNotMatch(guide, /guideScheduleRoam|guideRoamOnce|guideShowGreeting/);
  assert.match(guide, /function guideBlocked\(\)[\s\S]*?Array\.from\(blockers\)\.some/);
  assert.match(guide, /if \(!guideIsVisible\(element\)\) return false/);
  assert.match(guide, /function guideUpdateVisibility\(\)[\s\S]*?guideMascot\?\.classList\.remove\('is-visible'\)/);
  assert.match(guide, /function guideMeasureRect\(element\)[\s\S]*?style\?\.display === 'none'[\s\S]*?style\?\.visibility === 'hidden'[\s\S]*?rect\.width > 1/);
  assert.match(guide, /function guideAvoidQuickFab\(x, y, size\)[\s\S]*?guideMeasureRect\(toggle\)/);
  assert.match(guide, /function guideAvoidSafeZones\(x, y, size\)[\s\S]*?guideMeasureRect\(header\)[\s\S]*?guideMeasureRect\(nav\)[\s\S]*?headerRect\.bottom \+ 16[\s\S]*?navRect\.top - size - 32[\s\S]*?root\.innerHeight - size - 144/);
  assert.match(guide, /guideAvoidSafeZones\(x, y, size\)/);
  assert.match(guide, /guideBubble\.append\(guideMascot\)/);
  assert.match(guide, /if \(bounds && guideRectanglesOverlap\(panelRect, bounds, 16\)\) continue;[\s\S]*?const collisions = softBlockers\.filter\(rect => guideRectanglesOverlap\(panelRect, rect, 2\)\);[\s\S]*?if \(score < bestScore\) \{ bestScore = score; chosen =/);
  assert.match(guide, /bounds\.bottom \+ 48/);
  assert.match(guide, /bounds\.top - bubbleHeight - 56/);
  assert.match(guide, /if \(!chosen\) \{\s*const fallbackTop =[^;]+;[\s\S]*?guideBubble\.hidden = false/);
  assert.doesNotMatch(guide, /function guidePositionDock\(/);
  assert.match(guide, /function guideShowDock\(\)\s*\{\s*guideAtomicCleanup\(\)/);
  assert.match(guide, /function guideUpdateSpotlight\([\s\S]*?guideSpotlightHole/);
  assert.match(css, /\.hoopoe-guide-bubble\s*\{[^}]*max-width:300px/);
  assert.match(css, /\.hoopoe-guide-bubble\s*\{[^}]*background:var\(--hoopoe-bubble-bg\)!important/);
  assert.match(css, /\.hoopoe-guide-mascot\s*\{[^}]*top:-30px!important/);
  assert.match(css, /\.hoopoe-guide-mascot\s*\{[^}]*width:46px!important;[^}]*height:46px!important/s);
  assert.match(css, /\.hoopoe-guide-progress\s*\{[^}]*font-variant-numeric:tabular-nums;[^}]*letter-spacing:0/);
  assert.doesNotMatch(css, /hoopoe-guide-wing/);
  assert.match(html, /id="hubaishHoopoeEnabled"/);
  assert.match(html, /id="hubaishHoopoeReplay"/);
});
