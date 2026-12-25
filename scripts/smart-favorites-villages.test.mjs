import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const read = path => readFile(resolve(root, path), 'utf8');

function makeFavoritesEnvironment(storage) {
  const listeners = new Map();
  const node = () => ({
    dataset: {}, attributes: {}, children: [], textContent: '', className: '',
    classList: { toggle() {}, add() {}, remove() {} },
    setAttribute(name, value) { this.attributes[name] = String(value); },
    append(...children) { this.children.push(...children); },
    querySelector(selector) { return selector === '[data-fav-caption]' ? this.children.find(child => child.dataset?.favCaption) : null; }
  });
  const document = {
    addEventListener(type, callback) {
      const list = listeners.get(type) || [];
      list.push(callback);
      listeners.set(type, list);
    },
    dispatchEvent(event) {
      for (const callback of listeners.get(event.type) || []) callback(event);
      return true;
    },
    querySelectorAll() {
      return [];
    },
    createElement() { return node(); },
    createElementNS() { return node(); }
  };
  const localStorage = {
    getItem(key) { return storage.has(key) ? storage.get(key) : null; },
    setItem(key, value) { storage.set(key, String(value)); }
  };
  const window = {
    HubaishGetAppState: () => ({ lang: 'AR' }),
    showToast() {}
  };
  class FakeCustomEvent {
    constructor(type, options = {}) {
      this.type = type;
      this.detail = options.detail;
    }
  }
  const context = vm.createContext({ window, document, localStorage, CustomEvent: FakeCustomEvent });
  return read('www/smart-favorites.js').then(source => {
    vm.runInContext(source, context, { filename: 'smart-favorites.js' });
    return { window, document, listeners };
  });
}

test('smart favorites save, remove and persist locally across page sessions', async () => {
  const storage = new Map();
  const first = await makeFavoritesEnvironment(storage);
  const favorites = first.window.HubaishSmartFavorites;

  assert.equal(favorites.count(), 0);
  const saved = favorites.toggle('district:كومان', 'عزلة كومان', 'district');
  assert.equal(saved.ok, true);
  assert.equal(saved.saved, true);
  assert.equal(favorites.isSaved('district:كومان'), true);
  assert.equal(favorites.list()[0].title, 'عزلة كومان');

  const button = favorites.createButton('district:كومان', 'عزلة كومان', 'district');
    assert.equal(button.children[1].textContent, 'محفوظ');
    assert.equal(button.children[0].attributes.viewBox, '0 0 24 24');
  assert.equal(button.attributes['aria-pressed'], 'true');

  const second = await makeFavoritesEnvironment(storage);
  assert.equal(second.window.HubaishSmartFavorites.count(), 1);
  assert.equal(second.window.HubaishSmartFavorites.isSaved('district:كومان'), true);

  const removed = second.window.HubaishSmartFavorites.toggle('district:كومان', 'عزلة كومان', 'district');
  assert.equal(removed.ok, true);
  assert.equal(removed.saved, false);
  assert.equal(second.window.HubaishSmartFavorites.count(), 0);
});

test('community reference villages seed the named Hubaish sub-districts while uncertain records stay guarded', async () => {
  const source = await read('www/district-villages.js');
  const context = vm.createContext({ window: {} });
  vm.runInContext(source, context, { filename: 'district-villages.js' });
  const tools = context.window.HubaishDistrictVillages;

  const names = ['كومان', 'المشيرق', 'الناحية'];
  const primaryData = {
    schools: [
      { id: 'zawahi', title: 'مدرسة الزواحي', location: 'قرية الزواحي – عزلة كومان', cuzla: 'كومان' },
      { id: 'alkh', title: 'جامع ألخ', location: 'ناحية المشيرق – قرية ألخ', cuzla: 'المشيرق' },
      { id: 'uncertain', title: 'سجل غير محسوم', location: 'قرية غير معروفة – عزلة غير محسومة', cuzla: 'غير محسومة' }
    ],
    landmarkRecords: [
      { id: 'zawahi-repeat', title: 'سجل الزواحي', location: 'قرية الزواحي – عزلة كومان', subdistrict: 'كومان' }
    ]
  };

  const index = tools.buildIndex(names, primaryData, null);
  assert.deepEqual(Array.from(index['كومان'].villages), ['الزواحي','نجمان','حماحم']);
  assert.deepEqual(Array.from(index['المشيرق'].villages), ['الميتاء','الشرف','الخرفة','النجر','الخمس','الزبيدي','الفاقلة','ألخ']);
  assert.deepEqual(Array.from(index['الناحية'].villages), ['الحمراء','الشريف','المحدادة','الحيفان','عسوف','الظاهر','سوادة','بني مر','شعب عربي','السنايا','نعت','الجيوب','العقندعة','الكداف','الأزخان','المقراني','الجربة','النقطة','الحجفة','الكربة']);
  assert.equal(index['كومان'].references, 2);

  const matched = tools.filterDistricts([
    { name: 'كومان', villages: index['كومان'].villages, references: 2 },
    { name: 'المشيرق', villages: index['المشيرق'].villages, references: 1 }
  ], { query: 'الزواحي', district: 'all', type: 'all', favoriteOnly: false });
  assert.equal(matched.length, 1);
  assert.equal(matched[0].name, 'كومان');
  const filteredDistrict = tools.filterDistricts([
    { name: 'كومان', villages: index['كومان'].villages, references: 2 },
    { name: 'المشيرق', villages: index['المشيرق'].villages, references: 1 }
  ], { district: 'كومان', type: 'villages' });
  assert.deepEqual(Array.from(filteredDistrict.map(item => item.name)), ['كومان']);
  const favoriteDistricts = tools.filterDistricts([
    { name: 'كومان', villages: index['كومان'].villages, references: 2, isFavorite: true },
    { name: 'المشيرق', villages: index['المشيرق'].villages, references: 1, isFavorite: false }
  ], { favoriteOnly: true });
  assert.deepEqual(Array.from(favoriteDistricts.map(item => item.name)), ['كومان']);
  assert.equal(tools.matchesVillage('الزواحي', 'قرية الزواحي'), true);
  assert.equal(tools.matchesRecordLocation({ location: 'قرية الزواحي – عزلة كومان' }, 'الزواحي'), true);
  assert.equal(tools.matchesRecordLocation({ location: 'سوق ظُلمة', body: 'ورد اسم قرية الزواحي في الوصف' }, 'الزواحي'), false);
  assert.equal(tools.matchesRecordLocation({ location: 'جبل حبيش – عزلة العارضة بحسب رواية؛ بين الصدر والزواحي شمال سوق ظُلمة', cuzla: 'العارضة بحسب رواية' }, 'الزواحي', 'village'), false);
  assert.equal(tools.matchesRecordLocation({ location: 'قرية الزواحي – عزلة كومان' }, 'كومان', 'district'), true);
  assert.equal(tools.matchesRecordLocation({ location: 'جبل حبيش – عزلة العارضة بحسب رواية', cuzla: 'العارضة بحسب رواية' }, 'العارضة', 'district'), false);
  const ambiguousDistrict = tools.buildIndex(['العارضة'], {
    landmarkRecords: [{ location: 'جبل حبيش – عزلة العارضة بحسب التقرير الثاني؛ ويورد الجدول الأول وصفاً بين الصدر والزواحي شمال سوق ظُلمة', cuzla: 'العارضة بحسب رواية' }]
  }, null);
  assert.equal(ambiguousDistrict['العارضة'].references, 0, 'an explicitly disputed assignment must not count toward a district');
});

test('project source records preserve the 22 community village lists and reject ambiguous historical assignment', async () => {
  const [source, profileText, heritageText, liveText] = await Promise.all([
    read('www/district-villages.js'),
    read('www/data/district-profile.json'),
    read('www/data/heritage-knowledge.json'),
    read('www/data/live-content.json')
  ]);
  const profile = JSON.parse(profileText);
  const heritage = JSON.parse(heritageText);
  const live = JSON.parse(liveText);
  const context = vm.createContext({ window: {} });
  vm.runInContext(source, context, { filename: 'district-villages.js' });
  const index = context.window.HubaishDistrictVillages.buildIndex(profile.subDistricts, heritage, live);

  assert.ok(index['كومان'].villages.includes('الزواحي'), JSON.stringify(index['كومان']));
  assert.ok(index['جبل عميقة'].villages.includes('حضار'), JSON.stringify(index['جبل عميقة']));
  assert.ok(index['نقيل العقاب'].villages.includes('مروحة'), JSON.stringify(index['نقيل العقاب']));
  assert.deepEqual(Array.from(index['العارضة'].villages), ['العارضة العليا','العارضة السفلى','ذي وسطى','الميدان','نجد بعست','المنزل','عوض الروسة','ذي راشد','الحلة','معاده'], 'the community reference remains intact without adding disputed fort placements');
});

test('the UI exposes district highlights, matched chips, combined filters and offline favorite files', async () => {
  const [html, app, catalog, services, css, serviceCss, sw] = await Promise.all([
    read('www/index.html'),
    read('www/app.js'),
    read('www/catalog.js'),
    read('www/services.js'),
    read('www/styles.css'),
    read('www/services.css'),
    read('www/sw.js')
  ]);

  assert.match(html, /id="uzalHighlightContainer"/);
  assert.match(html, /id="uzalDistrictFilter"/);
  assert.match(html, /id="uzalTypeFilter"/);
  assert.match(html, /id="uzalQuickFilters"/);
  assert.match(html, /id="serviceDistrictFilter"/);
  assert.match(html, /smart-favorites\.js/);
  assert.match(html, /district-villages\.js/);

  assert.match(catalog, /uzlah-highlight-card/);
  assert.match(catalog, /village-chip/);
  assert.match(catalog, /classList\.add\('matched'\)/);
  assert.match(catalog, /chip\.dataset\.villageFilter=village/);
  assert.match(catalog, /chip\.addEventListener\('click'/);
  assert.match(catalog, /hubaish:village-selected/);
  assert.match(catalog, /createButton\('district:'/);
  assert.match(app, /hubaish:village-selected/);
  assert.match(app, /setLocationFilter/);
  assert.match(app, /item\.setAttribute\('aria-pressed', String\(active\)\)/);
  assert.match(services, /selectedDistrict/);
  assert.match(services, /selectedVillageFilter/);
  assert.match(services, /matchesRecordLocation/);
  assert.match(services, /query = ''/);
  const knowledge = await read('www/knowledge.js');
  assert.match(knowledge, /matchesRecordLocation/);
  assert.match(services, /createButton\('service:'/);
  assert.match(css, /\.village-chip\.matched/);
  assert.match(css, /\.fav-btn\.is-saved/);
  assert.match(css, /@media \(max-width: 560px\)/);
  assert.match(css, /\.uzal-quick-filters\s*\{[^}]*flex-wrap: wrap/s);
  assert.doesNotMatch(css, /\.uzal-quick-filters\s*\{[^}]*overflow-x: auto/s);
  assert.match(serviceCss, /#serviceCategoryFilters\s*\{[^}]*flex-wrap: wrap/s);
  assert.doesNotMatch(serviceCss, /#serviceCategoryFilters\s*\{[^}]*overflow-x: auto/s);
  assert.match(sw, /smart-favorites\.js/);
  assert.match(sw, /district-villages\.js/);
  assert.match(sw, /hubaish-guide-v1\.0\.427-445-self-healing-v142/);
});


test('Jaafara has the eight approved village entries plus five retained 2004 population records', async () => {
  const [source, profileText, heritageText, liveText, services, catalog] = await Promise.all([
    read('www/district-villages.js'),
    read('www/data/district-profile.json'),
    read('www/data/heritage-knowledge.json'),
    read('www/data/live-content.json'),
    read('www/assets/community-services.js'),
    read('www/catalog.js')
  ]);
  const profile = JSON.parse(profileText);
  const context = vm.createContext({ window: {} });
  vm.runInContext(source, context, { filename: 'district-villages.js' });
  const tools = context.window.HubaishDistrictVillages;
  const index = tools.buildIndex(profile.subDistricts, JSON.parse(heritageText), JSON.parse(liveText));
  const row = index['الجعافرة'];

  assert.deepEqual(Array.from(row.villages), ['العيدان','الحنائي','الشاحة','الصلوة','الحطيم','الجيرة','القزعة','المحرق','المقصوص','وحفان']);
  assert.deepEqual(
    Array.from(tools.getDistrictDetails('الجعافرة').mainVillages.map(item => [item.name, item.population])),
    [['العيدان',131],['الحنائي',341],['الشاحة',196],['الصلوة',96],['الحطيم',41]]
  );
  assert.equal(row.villages.filter(name => ['الجيرة','القزعة','الحنائي','الشاحة','الصلوة','المحرق','المقصوص','وحفان'].includes(name)).length, 8);
  for (const term of ['الجيرة','القزعة','الحنائي','الشاحة','الصلوة','المحرق','المقصوص','وحفان','جبل المشعب']) {
    const matches = tools.filterDistricts([{name:'الجعافرة',villages:row.villages,searchTerms:row.searchTerms}], {query:term});
    assert.equal(matches.length, 1, term);
  }
  for (const term of ['الشاقة','العلوة','العظيم','المثاني']) {
    const matches = tools.filterDistricts([{name:'الجعافرة',villages:row.villages,searchTerms:row.searchTerms}], {query:term});
    assert.equal(matches.length, 0, term);
  }
  assert.doesNotMatch(services, /const KNOWN_VILLAGES\s*=\s*Object\.freeze/);
  assert.match(services, /window\.HubaishDistrictVillages\?\.knownVillages/);
  assert.match(catalog, /getDistrictDetails\?\.\(name\)/);
  assert.match(catalog, /createJaafaraDetailSections/);
  assert.match(catalog, /searchTerms:record\.searchTerms/);
  assert.match(source, /item\.searchTerms/);
});

test('Jaafara profile replaces the old unsupported-list statement with the approved editorial text', async () => {
  const live = JSON.parse(await read('www/data/live-content.json'));
  const row = live.subDistricts.find(item => item.district_name_ar === 'الجعافرة');
  assert.ok(row);
  assert.equal(row.body_ar,
    'عزلة الجعافرة إحدى عزل مديرية حبيش بمحافظة إب، ويبلغ عدد سكانها نحو 3,003 نسمة (بحسب بيانات التعداد السكاني لعام 2004)، وتضم 5 قرى رئيسية وعدداً من المحلات والتجمعات التابعة. وبحسب إفادة محلية، توجد قرب قرية الجيرة قمة جبلية تُعرف بـ "جبل المشعب"، يُذكر أن الأتراك سكنوها قديماً وتوجد فيها آثار لبيوتهم.');
  assert.doesNotMatch(row.body_ar, /لم أجد مصدراً مفتوحاً/);
});
