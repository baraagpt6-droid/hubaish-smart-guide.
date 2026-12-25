import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const functionSource = (source, signature) => {
  const start = source.indexOf(signature);
  if (start < 0) return '';
  const end = source.indexOf('\n  }', start);
  return end < 0 ? source.slice(start) : source.slice(start, end + 4);
};

test('Ask Me hints stay open until an explicit user action and never move the page with scrollIntoView', () => {
  const guide = read('www/hudhud-integration.js');
  const hint = functionSource(guide, 'function guideShowHint(');
  assert.ok(hint);
  assert.equal(hint.includes('guideHintTimer = root.setTimeout'), false);
  assert.equal(hint.includes('scrollIntoView'), false);
  assert.ok(hint.includes('requestAnimationFrame'));
  assert.ok(guide.includes("guideBubble.setAttribute('aria-label', tour ? 'جولة الهدهد' : 'الهدهد يشرح لك')"));
  assert.ok(guide.includes("guideBubble.setAttribute('aria-label','شرح سريع')"));
});

test('the Hudhud bubble intercepts pointer and click events instead of leaking taps to the page behind it', () => {
  const guide = read('www/hudhud-integration.js');
  const css = read('www/hudhud-integration.css');
  const create = functionSource(guide, 'function guideCreateUI(');
  const button = functionSource(guide, 'function guideMakeButton(');
  assert.match(css, /\.hoopoe-guide-bubble\s*\{[^}]*pointer-events:\s*auto/s);
  assert.match(css, /\.hoopoe-guide-layer\.is-interactive\s*\{[^}]*pointer-events:\s*auto\s*!important/s);
  assert.ok(create.includes('guideBubble.addEventListener'));
  assert.ok(create.includes('stopPropagation'));
  assert.ok(guide.includes('function guideBlockBackgroundEvents(event)'));
  assert.ok(guide.includes("doc.addEventListener(type, guideBlockBackgroundEvents, { capture:true, passive:false })"));
  assert.ok(guide.includes('event.stopImmediatePropagation'));
  assert.ok(button.includes('stopPropagation'));
});

test('quick-guide navigation keeps mini mode alive, waits for real targets and serializes Next taps', () => {
  const guide = read('www/hudhud-integration.js');
  const start = functionSource(guide, 'async function guideStartMiniGuide(');
  const render = functionSource(guide, 'async function guideRenderMiniStep(');
  assert.ok(start && render);
  assert.ok(start.indexOf("guideMode = 'mini'") >= 0);
  assert.ok(start.indexOf("guideMode = 'mini'") < start.indexOf('HubaishNavigateToTab'));
  assert.ok(render.includes('guideWaitForMiniTarget'));
  assert.ok(render.includes('guideMiniTransition'));
  assert.equal(render.includes('scrollIntoView'), false);
  assert.equal(/if \(!target\)[\s\S]*?guideCancelMini\(false\)/.test(render), false);
});

test('mini-tour tooltip positioning reserves an 18px target gap and clamps both edges to the visible viewport', () => {
  const guide = read('www/hudhud-integration.js');
  const position = functionSource(guide, 'function guidePositionMiniBubble(');
  assert.ok(position, 'mini-tour-specific collision placement exists');
  assert.ok(position.includes('safeTop'));
  assert.ok(position.includes('safeBottom'));
  assert.ok(position.includes('18'));
  assert.ok(position.includes('Math.max'));
  assert.ok(position.includes('Math.min'));
  assert.ok(position.includes('dataset.placement'));
  assert.ok(position.includes('dataset.targetGap'));
});

test('the Market second step selects a complete visible card with its title, not a clipped sample', () => {
  const guide = read('www/hudhud-integration.js');
  const finder = functionSource(guide, 'function guideFindMiniTarget(');
  assert.ok(finder);
  assert.ok(finder.includes('.market-card-grid .market-card'));
  assert.ok(finder.includes('market-card-title'));
  assert.ok(finder.includes('guideIsVisible'));
  assert.ok(finder.includes('isConnected'));
});

test('re-entering Services from Ask Me resets any nested service screen without starting a smooth scroll', () => {
  const guide = read('www/hudhud-integration.js');
  const reset = functionSource(guide, 'function guideResetServicesHome(');
  const ux = read('www/ux-polish.js');
  const helper = functionSource(ux, 'function showServicesEntry(');
  assert.ok(reset && helper);
  assert.ok(reset.includes('HubaishUXServicesBack'));
  assert.ok(reset.includes('scroll:false'));
  assert.ok(helper.includes('options'));
  assert.ok(helper.includes('options.scroll!==false'));
});

test('Services mini tour highlights a card visible on the landing screen in step 2', () => {
  const knowledge = JSON.parse(read('www/data/hoopoe-knowledge.json'));
  const service = knowledge.sections.find(section => section.id === 'services');
  assert.equal(service.guide.length, 2);
  assert.equal(service.guide[0].selector, '#servicesPageHeading');
  assert.equal(service.guide[1].selector, '.ux-services-entry-grid .ux-services-entry-card');
});

test('Market, districts and Home quick tours retain two explicit steps with selectors in their active views', () => {
  const knowledge = JSON.parse(read('www/data/hoopoe-knowledge.json'));
  for (const id of ['home', 'market', 'districts']) {
    const section = knowledge.sections.find(item => item.id === id);
    assert.ok(section, id);
    assert.equal(section.guide.length, 2, id);
    for (const step of section.guide) assert.ok(step.selector && step.copy, id);
  }
});

test('Ask Me Service Worker and Build Validator advance together to cache generation v135', () => {
  const sw = read('www/sw.js');
  const verifier = read('scripts/verify-build.mjs');
  assert.ok(sw.includes('self-healing-v139'));
  assert.ok(verifier.includes('self-healing-v139'));
  assert.equal(sw.includes('self-healing-v131'), false);
});

import vm from 'node:vm';

function extractBetween(source, startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  const end = source.indexOf(endMarker, start);
  assert.ok(start >= 0 && end > start, `missing source section: ${startMarker}`);
  return source.slice(start, end);
}

function createAssistantResolver() {
  const app = read('www/app.js');
  const districtsSource = read('www/district-villages.js');
  const context = vm.createContext({ window: {} });
  vm.runInContext(districtsSource, context, { filename: 'district-villages.js' });
  const normalizeSource = extractBetween(app, 'function normalizeArabic(', 'const ARABIC_SEARCH_STOP_WORDS');
  vm.runInContext(normalizeSource + '\nglobalThis.normalizeArabic = normalizeArabic;', context);
  const districtStart = app.indexOf('const UZAL_22 = [');
  const districtEnd = app.indexOf('];', districtStart);
  context.UZAL_22 = [...app.slice(districtStart, districtEnd).matchAll(/'([^']+)'/g)].map(([,name]) => name);
  const records = [
    { id: 'district:الناحية', category: 'district', title: 'عزلة الناحية', title_ar: 'عزلة الناحية', body_ar: 'تذكر دراسة أحداث 1919م أن عزلة الناحية تقع بين ظُلمة وقحزة، وأن الحملة وصلت إلى حصن شافة. لم يرد في المصادر المفتوحة التي راجعتها مسح يثبت حدود الناحية أو موضع الحصن بإحداثيات.', source: 'سجل العزل المرجعي للمشروع' },
    { id: 'district:صائر', category: 'district', title: 'عزلة صائر', title_ar: 'عزلة صائر', body_ar: 'تذكر مادة محلية قلعة خدد بين الصائر والصدر، بينما يحددها مصدر آخر ضمن عزلة العارضة. نسجل اختلاف تعيين الموقع ولا ننسب القلعة إلى عزلة واحدة دون إحداثيات أو توثيق ميداني.', source: 'سجل العزل المرجعي للمشروع' },
    { id: 'district:العارضة', category: 'district', title: 'عزلة العارضة', title_ar: 'عزلة العارضة', body_ar: 'تسجل دراسة محلية قلعة خدد في عزلة العارضة. ويختلف مصدر محلي آخر في موضع القلعة بين الصائر والصدر. نحفظ الاختلاف ولا نحسم التبعية دون توثيق ميداني.', source: 'سجل العزل المرجعي للمشروع' },
    { id: 'shafa-fort', category: 'landmarkRecords', title: 'حصن شافة', title_ar: 'حصن شافة', body_ar: 'بطاقة مستقلة لحصن شافة.', source: 'بلال الطيب، 2022', source_url: 'https://hekmahyemanya.com/آثار/حُبيش-مُفتتح-المجد-وذروته/' },
    { id: 'khudad-fort', category: 'landmarkRecords', title: 'قلعة خدد', title_ar: 'قلعة خدد', body_ar: 'بطاقة مستقلة لقلعة خدد مع خلاف في تحديد موقعها الإداري.', source: 'إحالات تاريخية متعارضة' },
    { id: 'الشيخ محمد عايض العقاب', category: 'people', title: 'الشيخ محمد عايض العقاب', title_ar: 'الشيخ محمد عايض العقاب', body_ar: 'تذكر الروايات التاريخية أنه أسهم سنة 1914م في نجدة أهالي قرية صائر بعزلة بني معين.', source: 'بلال الطيب، الساحل الغربي', source_url: 'https://www.alsahil.net/news23517.html' }
  ];
  for (const name of context.UZAL_22) {
    if (!records.some(record => record.id === 'district:' + name)) {
      records.push({
        id: 'district:' + name,
        category: 'district',
        title: 'عزلة ' + name,
        title_ar: 'عزلة ' + name,
        body_ar: '',
        source: 'اختبار ربط هوية البطاقة'
      });
    }
  }
  const recordMap = new Map(records.map(record => [record.id, record]));
  context.window.HubaishKnowledge = {
    getRecord: id => recordMap.get(id) || null,
    allRecords: () => records
  };
  const resolverSource = extractBetween(app, 'function resolveSmartIntent(', 'function appendAssistantActionRow(');
  vm.runInContext(resolverSource + '\nglobalThis.resolveSmartIntent = resolveSmartIntent;', context);
  return context.resolveSmartIntent;
}

test('sub-district Ask buttons pass exact entity identity into the assistant pipeline', () => {
  const app = read('www/app.js');
  const catalog = read('www/catalog.js');
  const feature = read('www/features.js');
  assert.ok(catalog.includes("btn.dataset.askEntityType='district'"));
  assert.ok(catalog.includes("btn.dataset.askEntityId='district:'+x.name"));
  assert.ok(app.includes('resolveSmartIntent(question, options?.entity || null)'));
  assert.ok(app.includes('ask.dataset.askEntityType'));
  assert.ok(feature.includes("detailAsk.dataset.askEntityId=String(item.id||'')"));
});

test('direct identity keeps Al-Nahiyah primary and Shafa Fort in a separate related-landmarks section', () => {
  const resolve = createAssistantResolver();
  const result = resolve('عرّفني على هذه البطاقة', {
    entityType: 'district', entityId: 'district:الناحية', label: 'عزلة الناحية'
  });
  assert.equal(result.kind, 'district-record');
  assert.match(result.answer, /عزلة الناحية/);
  const primary = result.answer.split('معالم أو إشارات مرتبطة')[0];
  assert.doesNotMatch(primary, /حصن شافة|موضع الحصن/);
  assert.match(result.answer, /معالم أو إشارات مرتبطة/);
  assert.match(result.answer, /حصن شافة/);
  assert.ok(result.actions.some(action => action.type === 'district' && action.name === 'الناحية'));
  assert.ok(result.actions.some(action => action.type === 'knowledge' && action.id === 'shafa-fort'));
  assert.ok(result.actions.some(action => action.type === 'external' && String(action.url).includes('https://hekmahyemanya.com')));
});

test('Saer is returned as its own sub-district and Khudad is never substituted as its main record', () => {
  const resolve = createAssistantResolver();
  const result = resolve('عرّفني على هذه البطاقة', {
    entityType: 'district', entityId: 'district:صائر', label: 'عزلة صائر'
  });
  assert.equal(result.kind, 'district-record');
  assert.match(result.answer, /عزلة صائر/);
  const primary = result.answer.split('معالم أو إشارات مرتبطة')[0];
  assert.doesNotMatch(primary, /قلعة خدد/);
  assert.match(result.answer, /قلعة خدد/);
  assert.match(result.answer, /اختلاف|متعارض|قيد التحقق/);
  assert.ok(result.actions.some(action => action.type === 'district' && action.name === 'صائر'));
  assert.ok(result.actions.some(action => action.type === 'knowledge' && action.id === 'khudad-fort'));
});

test('Khudad Fort remains an independent landmark with both disputed source references kept secondary', () => {
  const resolve = createAssistantResolver();
  for (const name of ['صائر', 'العارضة']) {
    const result = resolve('عرّفني على هذه البطاقة', {
      entityType: 'district', entityId: 'district:' + name, label: 'عزلة ' + name
    });
    assert.equal(result.kind, 'district-record');
    const primary = result.answer.split('معالم أو إشارات مرتبطة')[0];
    assert.doesNotMatch(primary, /قلعة خدد|حصن خدد/);
    assert.match(result.answer, /معالم أو إشارات مرتبطة/);
    assert.match(result.answer, /قلعة خدد|حصن خدد/);
    assert.ok(result.actions.some(action => action.type === 'knowledge' && action.id === 'khudad-fort'));
  }
});

test('Arabic spellings of Saer and Al-Nahiyah resolve to their own records without fuzzy landmark substitution', () => {
  const resolve = createAssistantResolver();
  for (const question of ['عزلة صائر', 'عرفني على عزلة صائر', 'عزلة صاير', 'ما هي عزلة صاير']) {
    const result = resolve(question);
    assert.equal(result.kind, 'district-record', question);
    assert.match(result.answer, /عزلة صائر/, question);
    assert.doesNotMatch(result.answer.split('معالم أو إشارات مرتبطة')[0], /قلعة خدد/, question);
  }
  for (const question of ['عزلة الناحية', 'عرفني على عزلة الناحية', 'ناحية الناحية', 'ما هي عزلة الناحيه']) {
    const result = resolve(question);
    assert.equal(result.kind, 'district-record', question);
    assert.match(result.answer, /عزلة الناحية/, question);
    assert.doesNotMatch(result.answer.split('معالم أو إشارات مرتبطة')[0], /حصن شافة/, question);
  }
});

test('typed fort and castle queries use exact title and entity-type matches', () => {
  const resolve = createAssistantResolver();
  const shafa = resolve('حصن شافة');
  assert.equal(shafa.kind, 'entity-record');
  assert.match(shafa.answer, /حصن شافة/);
  assert.ok(shafa.actions.some(action => action.type === 'knowledge' && action.id === 'shafa-fort'));
  const khudad = resolve('قلعة خدد');
  assert.equal(khudad.kind, 'entity-record');
  assert.match(khudad.answer, /قلعة خدد/);
  assert.ok(khudad.actions.some(action => action.type === 'knowledge' && action.id === 'khudad-fort'));
  const wrong = resolve('حصن اسم غير موجود');
  assert.equal(wrong.kind, 'entity-not-found');
  assert.match(wrong.answer, /لا يوجد سجل مطابق لهذا الاسم/);
});

test('Saer without an entity type stays ambiguous and a village query remains a historical reference', () => {
  const resolve = createAssistantResolver();
  for (const phrase of ['صائر', 'صاير', 'عرفني على صائر']) {
    const result = resolve(phrase);
    assert.equal(result.kind, 'entity-ambiguous', phrase);
    assert.match(result.answer, /سياقين مختلفين/);
    assert.ok(result.actions.some(action => action.type === 'district' && action.name === 'صائر'));
    assert.ok(result.actions.some(action => action.type === 'knowledge' && action.id === 'الشيخ محمد عايض العقاب'));
  }
  const village = resolve('قرية صائر');
  assert.equal(village.kind, 'village-historical-reference');
  assert.match(village.answer, /إشارة تاريخية ضمن بني معين/);
  assert.match(village.answer, /ليست بطاقة إدارية مستقلة/);
});

test('every one of the 22 local sub-district identities and four text forms resolves to its own record', () => {
  const resolve = createAssistantResolver();
  const app = read('www/app.js');
  const start = app.indexOf('const UZAL_22 = [');
  const end = app.indexOf('];', start);
  const names = [...app.slice(start, end).matchAll(/'([^']+)'/g)].map(([,name]) => name);
  assert.equal(names.length, 22);
  for (const name of names) {
    const direct = resolve('اسألني عن هذه البطاقة', {
      entityType: 'district', entityId: 'district:' + name, label: 'عزلة ' + name
    });
    assert.equal(direct.kind, 'district-record', 'direct identity: ' + name);
    assert.ok(direct.answer.includes('عزلة ' + name), 'direct title: ' + name);
    for (const query of [
      'عزلة ' + name,
      'عرفني على عزلة ' + name,
      'ما هي عزلة ' + name,
      'ناحية ' + name
    ]) {
      const result = resolve(query);
      assert.equal(result.kind, 'district-record', query);
      assert.ok(result.answer.includes('عزلة ' + name), query);
    }
  }
});

test('unknown district names return no match and do not resolve to another record', () => {
  const resolve = createAssistantResolver();
  for (const query of ['عزلة اسم وهمي', 'عزلة قرية غير مسجلة', 'عزلة غير معروفة']) {
    const result = resolve(query);
    assert.equal(result.kind, 'district-not-found', query);
    assert.match(result.answer, /لا يوجد سجل مطابق لهذا الاسم/);
    assert.doesNotMatch(result.answer, /قلعة خدد|حصن شافة/);
  }
});

test('typed person lookup and the village name al-Sayigh remain in their exact local records', () => {
  const resolve = createAssistantResolver();
  const person = resolve('شخصية الشيخ محمد عايض العقاب');
  assert.equal(person.kind, 'entity-record');
  assert.match(person.answer, /الشيخ محمد عايض العقاب/);
  assert.ok(person.actions.some(action => action.type === 'knowledge' && action.id === 'الشيخ محمد عايض العقاب'));
  const sayigh = resolve('قرية الصائغ');
  assert.equal(sayigh.kind, 'village-record');
  assert.match(sayigh.answer, /بني شبيب/);
});

test('an unknown direct district ID returns no-match and never falls through to a similarly named fort', () => {
  const resolve = createAssistantResolver();
  const result = resolve('اعرض البطاقة المحددة', {
    entityType: 'district', entityId: 'district:صائر غير موجودة', label: 'عزلة غير موجودة'
  });
  assert.equal(result.kind, 'district-not-found');
  assert.match(result.answer, /لا يوجد سجل مطابق لهذا الاسم/);
  assert.doesNotMatch(result.answer, /قلعة خدد|حصن شافة/);
});


function createAssistantResolverFromLiveContent() {
  const app = read('www/app.js');
  const live = JSON.parse(read('www/data/live-content.json'));
  const context = vm.createContext({ window: {} });
  const normalizeSource = extractBetween(app, 'function normalizeArabic(', 'const ARABIC_SEARCH_STOP_WORDS');
  vm.runInContext(normalizeSource + '\nglobalThis.normalizeArabic = normalizeArabic;', context);
  const districtStart = app.indexOf('const UZAL_22 = [');
  const districtEnd = app.indexOf('];', districtStart);
  context.UZAL_22 = [...app.slice(districtStart, districtEnd).matchAll(/'([^']+)'/g)].map(([,name]) => name);
  const records = [
    ...(live.subDistricts || []).map(item => ({
      id: 'district:' + item.district_name_ar,
      category: 'district',
      title_ar: item.title_ar || 'عزلة ' + item.district_name_ar,
      body_ar: item.body_ar || '',
      body_en: item.body_en || '',
      source: item.source_text || '',
      source_url: item.source_url || ''
    })),
    ...(live.landmarks || []).map(item => ({
      id: item.id,
      category: 'landmarkRecords',
      title_ar: item.title_ar || '',
      body_ar: item.description_ar || item.summary_ar || '',
      source: item.source_text || '',
      source_url: item.source_url || ''
    })),
    ...(live.historicalFigures || []).map(item => ({
      id: item.id,
      category: 'people',
      title_ar: item.name_ar || '',
      body_ar: [item.role_ar, item.biography_ar].filter(Boolean).join('؛ '),
      source: item.source_text || '',
      source_url: item.source_url || ''
    }))
  ];
  const recordMap = new Map(records.map(item => [item.id, item]));
  context.window.HubaishKnowledge = {
    getRecord: id => recordMap.get(id) || null,
    allRecords: () => records
  };
  const resolverSource = extractBetween(app, 'function resolveSmartIntent(', 'function appendAssistantActionRow(');
  vm.runInContext(resolverSource + '\nglobalThis.resolveSmartIntent = resolveSmartIntent;', context);
  return { resolve: context.resolveSmartIntent, records };
}

test('production live-content records keep Al-Nahiyah, Saer, Shafa and Khudad distinct in Ask Me', () => {
  const { resolve, records } = createAssistantResolverFromLiveContent();
  const nahiyahRecord = records.find(item => item.id === 'district:الناحية');
  const saerRecord = records.find(item => item.id === 'district:صائر');
  assert.ok(nahiyahRecord?.body_ar.includes('حصن شافة'));
  assert.ok(saerRecord?.body_ar.includes('قلعة خدد'));
  assert.ok(records.some(item => item.id === 'shafa-fort' && item.category === 'landmarkRecords'));
  assert.ok(records.some(item => item.id === 'khudad-fort' && item.category === 'landmarkRecords'));

  const nahiyah = resolve('عرّفني على هذه البطاقة', {
    entityType: 'district', entityId: 'district:الناحية', label: 'عزلة الناحية'
  });
  assert.equal(nahiyah.kind, 'district-record');
  assert.match(nahiyah.answer, /عزلة الناحية/);
  const nahiyahPrimary = nahiyah.answer.split('معالم أو إشارات مرتبطة')[0];
  assert.doesNotMatch(nahiyahPrimary, /حصن شافة/);
  assert.match(nahiyah.answer, /معالم أو إشارات مرتبطة/);
  assert.match(nahiyah.answer, /حصن شافة/);
  assert.ok(nahiyah.actions.some(action => action.type === 'knowledge' && action.id === 'shafa-fort'));
  assert.ok(nahiyah.actions.some(action => action.type === 'external' && String(action.url).includes('hekmahyemanya.com')));

  const saer = resolve('عرّفني على هذه البطاقة', {
    entityType: 'district', entityId: 'district:صائر', label: 'عزلة صائر'
  });
  assert.equal(saer.kind, 'district-record');
  assert.match(saer.answer, /عزلة صائر/);
  const saerPrimary = saer.answer.split('معالم أو إشارات مرتبطة')[0];
  assert.doesNotMatch(saerPrimary, /قلعة خدد/);
  assert.match(saer.answer, /معالم أو إشارات مرتبطة/);
  assert.match(saer.answer, /قلعة خدد/);
  assert.ok(saer.actions.some(action => action.type === 'knowledge' && action.id === 'khudad-fort'));
});
