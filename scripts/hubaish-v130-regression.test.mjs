import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = relative => fs.readFileSync(path.join(ROOT, relative), 'utf8');

test('the Himyarite calendar has one complete twelve-month source with Arabic and English records', () => {
  const calendar = JSON.parse(read('www/data/himyar-calendar.json'));
  const expected = [
    'ذو الحلة','ذو المعين','ذو الدثا','ذو الثابة','ذو مبكر','ذو القياظ',
    'ذو المذراء','ذو الخريف','ذو علان','ذو الصراب','ذو المهلة','ذو الن / الآل'
  ];
  assert.equal(calendar.months.length, 12);
  assert.deepEqual(calendar.months.map(item => item.name), expected);
  for (const [index, item] of calendar.months.entries()) {
    assert.equal(item.month, index + 1);
    assert.equal(item.gregorianMonthNo, index + 1);
    assert.ok(item.name_en, item.name);
    assert.ok(item.season && item.season_en, item.name);
    assert.ok(item.climate && item.climate_en, item.name);
    assert.ok(item.agriculture && item.agriculture_en, item.name);
    assert.ok(item.gregorianMonthEn, item.name);
  }
  assert.equal(
    calendar.note,
    'نبذة: إطار موسمي تراثي يربط الأشهر بدورة الأمطار والرياح والزراعة في مرتفعات حُبيش (إرشاد مساند للطقس وليس تطابقاً نقشياً قطعياً).'
  );
});

test('the calendar chooses the Yemen month at UTC month boundaries, not the device timezone', () => {
  const source = read('www/weather-himyar.js');
  const start = source.indexOf('  const getYemenMonth =');
  const end = source.indexOf('  const formatYemenDate =', start);
  assert.ok(start >= 0 && end > start);
  const code = source.slice(start, end)
    .replace('  const getYemenMonth =', '  globalThis.getYemenMonth =');
  const context = { Intl, Date };
  vm.runInNewContext(code, context);
  const instant = new Date('2026-12-31T22:30:00.000Z');
  assert.equal(context.getYemenMonth(instant), 1);
  assert.equal(context.getYemenMonth(new Date('2026-12-24T09:00:00.000Z')), 12);
});

test('weather renders one safe collapsible calendar below the existing weather card', () => {
  const html = read('www/index.html');
  const weather = read('www/weather-himyar.js');
  const css = read('www/weather-himyar.css');
  assert.equal((html.match(/id="weather-himyar-widget"/g) || []).length, 1);
  assert.match(html, /id="weather-himyar-widget"/);
  assert.match(html, /weather-himyar\.js/);
  assert.match(html, /href="\.\//);
  assert.match(html, /weather-himyar\.css/);
  assert.match(html, /weather-himyar\.js/);
  assert.match(weather, /fetch\('\.\/data\/himyar-calendar\.json'/);
  assert.match(weather, /timeZone: 'Asia\/Aden'/);
  assert.match(weather, /new Date\(date\.getTime\(\) \+ 3 \* 60 \* 60 \* 1000\)/);
  assert.match(weather, /replaceChildren\(/);
  assert.doesNotMatch(weather, /\.innerHTML\s*=/);
  assert.match(weather, /list\.hidden = !expanded/);
  assert.match(weather, /aria-expanded/);
  assert.match(css, /--weather-calendar-emerald/);
  assert.match(css, /--weather-calendar-gold/);
  assert.match(css, /html\[data-theme="dark"\]/);
  assert.match(css, /@media\(max-width:520px\)/);
  assert.doesNotMatch(css, /#0b1220|#00e5ff/i);
});

test('all twenty-two official project-list names resolve only as exact sub-districts', () => {
  const profile = JSON.parse(read('www/data/district-profile.json'));
  const helperContext = { window: {} };
  vm.runInNewContext(read('www/district-villages.js'), helperContext);
  const helper = helperContext.window.HubaishDistrictVillages;
  assert.equal(profile.subDistricts.length, 22);
  for (const name of profile.subDistricts) {
    assert.equal(helper.resolveDistrictName('عرّفني على عزلة ' + name, profile.subDistricts), name, name);
  }
  assert.equal(helper.resolveDistrictName('عزلة صاير', profile.subDistricts), 'صائر');
  assert.equal(helper.resolveDistrictName('عزلة اسم غير موجود', profile.subDistricts), '');
});

test('the real assistant resolver returns only the requested district and never substitutes a fort', () => {
  const profile = JSON.parse(read('www/data/district-profile.json'));
  const live = JSON.parse(read('www/data/live-content.json'));
  const calendar = JSON.parse(read('www/data/himyar-calendar.json'));
  const helperContext = { window: {} };
  vm.runInNewContext(read('www/district-villages.js'), helperContext);
  const helper = helperContext.window.HubaishDistrictVillages;
  const records = (live.subDistricts || []).map(row => ({
    id: 'district:' + row.district_name_ar,
    category: 'district',
    title: 'عزلة ' + row.district_name_ar,
    title_ar: 'عزلة ' + row.district_name_ar,
    body: row.body_ar || row.profile_ar || row.summary_ar || '',
    body_ar: row.body_ar || row.profile_ar || row.summary_ar || '',
    source: row.source_text || 'سجل العزل المرجعي'
  }));
  const normalizeArabic = value => String(value ?? '').toLocaleLowerCase()
    .replace(/[إأآٱا]/g, 'ا').replace(/ى/g, 'ي').replace(/[ضظ]/g, 'ظ').replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06EDـ]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  const app = read('www/app.js');
  const normalizerStart = app.indexOf('function normalizeArabic(value) {');
  const resolverStart = app.indexOf('function resolveSmartIntent(question, entityIdentity = null){');
  const resolverEnd = app.indexOf('\nfunction appendAssistantActionRow(actions){', resolverStart);
  assert.ok(normalizerStart >= 0 && resolverStart > normalizerStart && resolverEnd > resolverStart);
  const resolverSource = app.slice(resolverStart, resolverEnd);
  const context = {
    UZAL_22: profile.subDistricts,
    normalizeArabic,
    window: {
      HubaishDistrictVillages: helper,
      HubaishKnowledge: {
        getRecord: id => records.find(row => row.id === id) || null,
        allRecords: () => records,
        getCalendarData: () => calendar
      },
      HubaishHimyarCalendar: { getCurrentGregorianMonth: () => 12 }
    },
    Intl,
    Date
  };
  vm.runInNewContext(resolverSource + '\nglobalThis.resolveSmartIntent = resolveSmartIntent;', context);
  const resolve = query => context.resolveSmartIntent(query);

  const jaafara = resolve('عرّفني على عزلة الجعافرة');
  assert.equal(jaafara.kind, 'district-record');
  assert.match(jaafara.answer, /عزلة الجعافرة/);
  assert.match(jaafara.answer, /3,003|3003/);
  assert.doesNotMatch(jaafara.answer, /حصن العارضة|عزلة العارضة/);
  assert.equal(jaafara.actions.length, 1);
  assert.equal(jaafara.actions[0].name, 'الجعافرة');

  const sair = resolve('عزلة صاير');
  assert.equal(sair.kind, 'district-record');
  assert.match(sair.answer, /عزلة صائر/);
  assert.doesNotMatch(sair.answer, /عزلة الجعافرة|حصن العارضة/);
  assert.equal(sair.actions.length, 1);
  assert.equal(sair.actions[0].name, 'صائر');

  for (const name of profile.subDistricts) {
    const result = resolve('عرّفني على عزلة ' + name);
    assert.equal(result.kind, 'district-record', name);
    assert.ok(result.answer.includes('عزلة ' + name), name);
    assert.equal(result.actions.length, 1, name);
    assert.equal(result.actions[0].name, name, name);
  }

  const unknown = resolve('عزلة اسم خيالي غير مسجل');
  assert.equal(unknown.kind, 'district-not-found');
  assert.match(unknown.answer, /لا يوجد سجل مطابق/);
  assert.equal(unknown.actions[0].type, 'contribution');

  const calendarAnswer = resolve('التقويم الحميري');
  assert.equal(calendarAnswer.kind, 'himyar-calendar');
  assert.match(calendarAnswer.answer, /ذو الن \/ الآل/);
  assert.equal(calendarAnswer.actions[0].tool, 'weather');
  const datha = resolve('ذو الدثا');
  assert.match(datha.answer, /ذو الدثا/);
});

test('the assistant index includes twelve calendar records and district descriptions', () => {
  const source = read('www/knowledge.js');
  assert.match(source, /for\(const x of liveData\?\.subDistricts\|\|\[\]\)\s*\{/);
  assert.match(source, /const bodyAr=\[x\.profile_ar,x\.summary_ar,x\.body_ar\]/);
  assert.match(source, /const bodyEn=\[x\.profile_en,x\.summary_en,x\.body_en\]/);
  assert.match(source, /for\(const month of calendarData\?\.months\|\|\[\]\)/);
  assert.match(source, /getCalendarData:\(\)=>calendarData/);
  assert.match(source, /if\(raw\.includes\('عزله '\)\|\|raw\.includes\('ناحيه '\)\)return\[\]/);
});

test('assistant unknown-district feedback opens the existing contribution area', () => {
  const app = read('www/app.js');
  assert.match(app, /type:'contribution',label:'إرسال ملاحظة للإدارة'/);
  assert.match(app, /switchMoreTab\('explore'\)/);
  assert.match(app, /getElementById\('communityContributePanel'\)/);
});

test('the welcome card is clean and Hudhud is anchored independently above the original Speed Dial', () => {
  const html = read('www/index.html');
  const css = read('www/hudhud-integration.css');
  const accountCss = read('www/account.css');
  const heroStart = html.indexOf('<div class="hero-card smart-hero">');
  const searchStart = html.indexOf('<label class="search-box"', heroStart);
  assert.ok(heroStart >= 0 && searchStart > heroStart);
  assert.doesNotMatch(html.slice(heroStart, searchStart), /homeHoopoeImage|homeHoopoeAsk/);
  assert.match(html, /id="homeHoopoeDock" class="home-hoopoe-dock"/);
  assert.match(html, /id="homeHoopoeImage"/);
  assert.match(html, /id="homeHoopoeAsk"/);
  assert.match(css, /bottom:calc\(var\(--app-nav-height,68px\) \+ 21\.5px \+ 44px \+ 10px/);
  assert.match(css, /hubaish-quick-fab-wrap\.is-scroll-hidden\) #homeHoopoeDock/);
  assert.match(css, /hubaish-quick-fab-wrap\.is-open\) #homeHoopoeDock/);
  assert.match(css, /body\.is-speed-dial-keyboard-open #homeHoopoeDock/);
  assert.match(accountCss, /html\[dir="ltr"\] \.hubaish-quick-fab-wrap/);
  assert.match(accountCss, /\.hubaish-speed-dial-assistant \.hubaish-speed-dial-title\{[\s\S]*?font-size:13px;[\s\S]*?white-space:nowrap/);
  assert.match(accountCss, /\.hubaish-quick-fab-menu>\.hubaish-speed-dial-tools-grid\{[\s\S]*?grid-column:1 \/ -1!important;[\s\S]*?grid-row:1/);
  assert.match(accountCss, /\.hubaish-quick-fab-menu>\.hubaish-speed-dial-assistant\{[\s\S]*?grid-column:1 \/ -1!important;[\s\S]*?grid-row:2/);
  assert.ok(read('www/account.js').includes('مساعد حبيش الذكي'));
});

test('the reading-settings panel has no duplicate Hudhud controls and the top card owns both settings', () => {
  const html = read('www/index.html');
  const panel = html.match(/<article class="item-card hub-panel reading-settings">([\s\S]*?)<\/article>/)?.[1] || '';
  assert.ok(panel);
  assert.doesNotMatch(panel, /hubaishHoopoeEnabled|hubaishHoopoeReplay|hubaishHoopoeTipsReplay|مساعد الهدهد/);
  assert.equal((html.match(/id="hubaishHoopoeEnabled"/g) || []).length, 1);
  assert.equal((html.match(/id="hubaishHoopoeReplay"/g) || []).length, 1);
  assert.doesNotMatch(html, /id="hubaishHoopoeTipsReplay"/);
  assert.match(read('www/hudhud-integration.js'), /guideStorageWrite\(HoopoeGuide\.storage\.seen, '\[\]'\)/);
  assert.match(read('www/hudhud-integration.js'), /if \(homeDock\) homeDock\.hidden = !toggle\.checked/);
  assert.match(read('www/hudhud-integration.js'), /if \(homeDock\) homeDock\.hidden = !enabled/);
});

test('share control and top logo use the emerald-gold identity without a white logo tile', () => {
  const html = read('www/index.html');
  const brandCss = read('www/light-mode-refinement.css');
  const css = read('www/hudhud-integration.css');
  assert.match(html, /<svg class="ui-icon home-share-svg" viewBox="0 0 24 24"/);
  assert.doesNotMatch(html, /home-share-icon/);
  assert.match(brandCss, /app-header-logo-button\{[\s\S]*?background:linear-gradient\(145deg,#0E3B2E 0%,#08241C 100%\)!important/);
  assert.match(brandCss, /app-header-logo\{[\s\S]*?background:transparent!important/);
  assert.match(css, /mix-blend-mode:screen!important/);
  assert.match(brandCss, /text-shadow:none!important/);
  assert.doesNotMatch(html, /app-header-brand" dir="rtl"/);
  assert.match(brandCss, /html\[dir="ltr"\] #appHeader \.app-header-brand/);
});

test('tour tooltip and spotlight maintain at least a sixteen-pixel separation from the target', () => {
  const guide = read('www/hudhud-integration.js');
  assert.match(guide, /bounds\.bottom \+ 48/);
  assert.match(guide, /bounds\.top - bubbleHeight - 56/);
  assert.match(guide, /guideRectanglesOverlap\(panelRect, bounds, 16\)/);
});

test('weather metric values are isolated from RTL bidi ordering', () => {
  const lifeTools = read('www/life-tools.js');
  const html = read('www/index.html');
  assert.match(lifeTools, /document\.createElement\('bdi'\)/);
  assert.match(lifeTools, /valueNode\.setAttribute\('dir', 'ltr'\)/);
  assert.match(lifeTools, /setWeatherMetric\('weatherHigh'/);
  assert.match(lifeTools, /setWeatherMetric\('weatherLow'/);
  assert.match(lifeTools, /setWeatherMetric\('weatherRainChance'/);
  assert.match(lifeTools, /setWeatherMetric\('weatherHumidity'/);
  assert.match(html, /<span dir="ltr">2,200 م<\/span>/);
});

test('the Weather tool moves the Himyarite calendar into its visible panel before opening', () => {
  const upgrades = read('www/experience-upgrades.js');
  assert.match(upgrades, /if\(selected==='weather'\)\{[\s\S]*?getElementById\('weather-himyar-widget'\)[\s\S]*?dailyPanels\.weather\.append\(calendarHost\)/);
  assert.ok(upgrades.indexOf("dailyPanels.weather.append(calendarHost)") < upgrades.indexOf("openDialog(dailyDialog)"));
});

test('v132 cache precaches the existing Himyarite widget, calendar data and Weather panel mover', () => {
  const sw = read('www/sw.js');
  const verifier = read('scripts/verify-build.mjs');
  for (const file of ['weather-himyar.js','weather-himyar.css','data/himyar-calendar.json']) {
    assert.ok(sw.includes("'" + file + "'"), file);
  }
  assert.match(sw, /self-healing-v143/);
  assert.match(verifier, /self-healing-v143/);
});

test('the single Himyar calendar widget follows the weather card into the real daily-tools dialog', () => {
  const html = read('www/index.html');
  const upgrades = read('www/experience-upgrades.js');
  assert.equal((html.match(/id="weather-himyar-widget"/g) || []).length, 1);
  assert.match(upgrades, /const himyarCalendar = \$\('#weather-himyar-widget',home\);/);
  assert.match(upgrades, /if\(weather\)dailyPanels\.weather\.append\(weather\);\s*if\(himyarCalendar\)dailyPanels\.weather\.append\(himyarCalendar\);/);
});
