import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const hub = require('../www/schools-hub.js');
const seed = JSON.parse(await readFile(new URL('../www/data/schools-hub.json', import.meta.url), 'utf8'));
const source = await readFile(new URL('../www/schools-hub.js', import.meta.url), 'utf8');
const appSource = await readFile(new URL('../www/app.js', import.meta.url), 'utf8');
const themeSource = await readFile(new URL('../www/schools-hub.css', import.meta.url), 'utf8');
const indexSource = await readFile(new URL('../www/index.html', import.meta.url), 'utf8');
const androidPatchSource = await readFile(new URL('../scripts/patch-android-config.py', import.meta.url), 'utf8');
const bridgeTemplateStart = androidPatchSource.indexOf('download_bridge_source = r"""__PACKAGE__');
const bridgeTemplateEnd = androidPatchSource.indexOf('download_bridge_source = download_bridge_source.replace', bridgeTemplateStart);
const nativeBridgeTemplate = androidPatchSource.slice(bridgeTemplateStart, bridgeTemplateEnd);

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

test('the seed contains exactly 16 schools, split into 14 local and 2 guest', () => {
  assert.equal(seed.schools.length, 16);
  assert.equal(seed.schools.filter(school => school.scope === 'local').length, 14);
  assert.equal(seed.schools.filter(school => school.scope === 'guest').length, 2);
  assert.ok(seed.schools.some(school => school.id === 'jeel' && school.name.includes('الجيل الجديد الخاصة (نموذج)')));
});

test('guest schools remain isolated from the local Hubaish range', () => {
  const guests = seed.schools.filter(school => school.scope === 'guest');
  assert.deepEqual(guests.map(school => school.id).sort(), ['guest_badan', 'guest_ibb']);
  assert.ok(guests.every(school => !school.area.includes('عزلة')));
  assert.equal(seed.schools.filter(school => school.scope === 'local').some(school => school.id === 'guest_ibb'), false);
});

test('نقيل العقاب resolves to تقيل العقاب only through the schools-hub alias', () => {
  assert.equal(hub.canonicalArea('نقيل العقاب', seed.schoolAliases), 'تقيل العقاب');
  assert.equal(hub.canonicalArea('تقيل العقاب', seed.schoolAliases), 'تقيل العقاب');
  assert.equal(seed.schools.find(school => school.id === 'shaab').area, 'نقيل العقاب');
  assert.equal(seed.schools.find(school => school.id === 'shaab').areaCanonical, 'تقيل العقاب');
});

test('all nine required tabs are present and uniquely identified', () => {
  assert.equal(hub.TAB_DEFS.length, 9);
  assert.deepEqual(hub.TAB_DEFS.map(tab => tab[0]), [
    'league', 'schools', 'study', 'parents', 'teachers', 'academy', 'voices', 'needs', 'pride'
  ]);
  assert.equal(new Set(hub.TAB_DEFS.map(tab => tab[0])).size, 9);
});

test('readiness uses exactly six independent data fields', () => {
  const complete = {
    manager: 'مدير المدرسة',
    vice: 'الوكيل',
    specialist: 'الأخصائي',
    council: 'مجلس الآباء',
    phone: '713309032',
    map: 'https://maps.google.com/?q=hubaish'
  };
  assert.deepEqual(hub.calcReadiness(complete), { done: 6, total: 6, percent: 100 });
  assert.deepEqual(hub.calcReadiness({ ...complete, vice: '' }), { done: 5, total: 6, percent: 83 });
  assert.deepEqual(hub.calcReadiness({}), { done: 0, total: 6, percent: 0 });
  assert.deepEqual(hub.calcReadiness({ ...complete, manager: 'بانتظار الاستكمال' }), { done: 5, total: 6, percent: 83 });
});

test('adding and updating a complete school awards the data points once', () => {
  const db = clone(seed);
  const school = hub.addSchool(db, {
    name: 'مدرسة الاختبار',
    manager: 'مدير',
    vice: 'وكيل',
    specialist: 'أخصائي',
    council: 'مجلس',
    phone: '713309032',
    map: 'https://maps.google.com/'
  });
  assert.ok(school);
  assert.equal(school.points, 20);
  assert.equal(hub.calcReadiness(school).percent, 100);
  hub.updateSchool(db, school.id, { manager: 'مدير محدث' });
  assert.equal(school.points, 20);
  assert.equal(school.dataAwarded, true);
});

test('adding a duplicate school name is rejected', () => {
  const db = clone(seed);
  assert.equal(hub.addSchool(db, { name: seed.schools[0].name }), null);
});

test('school point increments work for local or guest schools', () => {
  const db = clone(seed);
  const local = hub.getSchool ? hub.getSchool(db, 'osama') : db.schools.find(school => school.id === 'osama');
  const guest = db.schools.find(school => school.id === 'guest_ibb');
  assert.ok(local);
  assert.ok(guest);
  const beforeLocal = local.points;
  const beforeGuest = guest.points;
  assert.equal(hub.addPoints(db, 'osama', 10), true);
  assert.equal(hub.addPoints(db, 'guest_ibb', 10), true);
  assert.equal(local.points, beforeLocal + 10);
  assert.equal(guest.points, beforeGuest + 10);
});

test('all seeded books are pinned to Osama school and award points there once', () => {
  const db = clone(seed);
  const beforeOsama = db.schools.find(school => school.id === 'osama').points;
  const beforeKhadija = db.schools.find(school => school.id === 'khadija').points;
  assert.ok(db.books.every(book => book.schoolId === 'osama'));
  assert.equal(hub.completeBook(db, 'b1'), true);
  assert.equal(db.schools.find(school => school.id === 'osama').points, beforeOsama + 10);
  assert.equal(db.schools.find(school => school.id === 'khadija').points, beforeKhadija);
  assert.equal(hub.completeBook(db, 'b1'), false);
  assert.equal(hub.completeBook(db, 'b2'), true);
  assert.equal(db.schools.find(school => school.id === 'osama').points, beforeOsama + 20);
  assert.deepEqual(db.bookCompletions.sort(), ['osama:b1', 'osama:b2']);
  const legacy = clone(seed);
  delete legacy.books[2].schoolId;
  assert.equal(hub.completeBook(legacy, 'b3'), true);
  assert.equal(legacy.schools.find(school => school.id === 'osama').points, seed.schools.find(school => school.id === 'osama').points + 10);
  assert.deepEqual(legacy.bookCompletions, ['osama:b3']);
});

test('book completion is locked to Osama in the UI without a school override picker', () => {
  assert.ok(seed.schools.some(school => school.id === 'osama'));
  assert.ok(source.includes("item.schoolId || 'osama'"));
  assert.ok(source.includes('completeBook(database, id)'));
  assert.equal(source.includes('data-book-school'), false);
});

test('phone normalization supports Yemen prefixes, leading zero and Arabic digits', () => {
  const expected = { tel: 'tel:+967713309032', whatsapp: 'https://wa.me/967713309032' };
  assert.deepEqual(hub.normalizePhone('713 309 032'), expected);
  assert.deepEqual(hub.normalizePhone('+967 713 309 032'), expected);
  assert.deepEqual(hub.normalizePhone('00967-713-309-032'), expected);
  assert.deepEqual(hub.normalizePhone('0713309032'), expected);
  assert.deepEqual(hub.normalizePhone('٧١٣٣٠٩٠٣٢'), expected);
  assert.equal(hub.normalizePhone('12345'), null);
});

test('contact actions hide numbers and honour showPhone for schools and teachers', () => {
  assert.deepEqual(hub.contactActions({ phone: '713309032', showPhone: false }, 'school'), []);
  const schoolActions = hub.contactActions({ phone: '713309032', showPhone: true }, 'school');
  const teacherActions = hub.contactActions({ phone: '713309032', showPhone: true }, 'teacher');
  assert.deepEqual(schoolActions.map(item => item.label), ['واتساب', 'اتصال']);
  assert.deepEqual(teacherActions.map(item => item.label), ['واتساب', 'اتصال']);
  for (const action of [...schoolActions, ...teacherActions]) {
    assert.equal(/\d/.test(action.label + action.ariaLabel), false);
    assert.equal(action.href.includes('713309032'), true);
    assert.equal(Object.hasOwn(action, 'title'), false);
  }
  assert.equal(hub.contactActions({ phone: 'bad', showPhone: true }, 'school').length, 0);
});

test('the four required HudHud messages match the source wording exactly', () => {
  assert.equal(
    hub.HUDHUD_TEXTS.league,
    'يا أهل حُبيش ومغتربيها.. أنا الهدهد! هنا تتلاقى مدارسنا في مكان واحد؛ شجّع مدرستك وتابع تقدمها نحو لقب المدرسة النموذجية.'
  );
  assert.equal(
    hub.HUDHUD_TEXTS.schools,
    'بطاقة واحدة لكل مدرسة؛ حدّث بيانات الإدارة والكادر والروابط لترتفع جاهزية مدرستك وتظهر بأبهى صورة.'
  );
  assert.equal(
    hub.HUDHUD_TEXTS.study,
    'من أي مكان — وحتى من الغربة — تابع الجدول والاختبارات والنتائج وتنبيهات المدرسة بوضوح وسهولة.'
  );
  assert.equal(
    hub.HUDHUD_TEXTS.parents,
    'من أي مكان — وحتى من الغربة — تابع الجدول والاختبارات والنتائج وتنبيهات المدرسة بوضوح وسهولة.'
  );
  assert.equal(
    hub.HUDHUD_TEXTS.academy,
    'واكب العصر بالذكاء الاصطناعي والمهارات الناعمة، وشارك موهبتك في حناجر حُبيش واحصل على شهادتك!'
  );
  assert.equal(hub.HUDHUD_TEXTS.voices, hub.HUDHUD_TEXTS.academy);
});

test('all external URLs must be absolute HTTP or HTTPS URLs', () => {
  assert.equal(hub.safeExternalUrl('https://sntechnologiesai.com'), 'https://sntechnologiesai.com/');
  assert.equal(hub.safeExternalUrl('http://maps.google.com'), 'http://maps.google.com/');
  assert.equal(hub.safeExternalUrl('javascript:alert(1)'), null);
  assert.equal(hub.safeExternalUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(hub.safeExternalUrl('//example.com'), null);
  assert.equal(hub.safeExternalUrl('not-a-url'), null);
});

test('rendering code avoids HTML injection sinks and inline event handlers', () => {
  assert.doesNotMatch(source, /\.innerHTML\s*=/i);
  assert.doesNotMatch(source, /\bonclick\s*=/i);
  assert.doesNotMatch(source, /\bconfirm\s*\(/i);
  assert.doesNotMatch(source, /\balert\s*\(/i);
  assert.match(source, /function element\(/);
  assert.match(source, /node\.textContent\s*=/);
  const malicious = '<img src=x onerror=alert(1)>';
  const safeUrl = hub.safeExternalUrl(malicious);
  assert.equal(safeUrl, null);
});

test('the global Speed Dial is hidden only while Schools Hub is the active destination', () => {
  assert.ok(appSource.includes("classList.toggle('is-schools-hub', nextTab === 'schools-hub')"));
  assert.ok(themeSource.includes('body.is-schools-hub #hubaishQuickFabWrap'));
  assert.ok(themeSource.includes('body.is-schools-hub .hubaish-quick-fab-wrap'));
});

test('JSON export can be imported with the expected portal collections', () => {
  const exported = JSON.stringify(seed);
  const imported = hub.parseImport(exported);
  assert.equal(imported.ok, true);
  assert.equal(imported.value.schools.length, 16);
  assert.equal(imported.value.bookCompletions.length, 0);
  assert.equal(imported.value.schemaVersion, 1);
});

test('invalid JSON and incomplete imports are rejected', () => {
  assert.equal(hub.parseImport('{bad').ok, false);
  assert.equal(hub.parseImport({ schools: [] }).ok, false);
});

test('portal header stays minimal and backup actions live in a secondary Arabic-labelled section', () => {
  const header = indexSource.match(/<header class="sh-header">([\s\S]*?)<\/header>/)?.[1] || '';
  assert.match(header, /id="schoolsHubBack"/);
  assert.doesNotMatch(header, /shExport|shImport|JSON|تصدير|استيراد/);
  assert.match(indexSource, /<details[^>]*class="sh-backup-tools"/);
  assert.match(indexSource, /id="shExport"[^>]*>حفظ نسخة احتياطية/);
  assert.match(indexSource, /id="shImport"[^>]*>استعادة نسخة/);
  assert.doesNotMatch(indexSource, /id="shExport"[^>]*>[^<]*JSON|id="shImport"[^>]*>[^<]*JSON/);
});

test('certificate print uses Android native WebView print adapter and keeps the browser fallback', () => {
  assert.match(source, /HubaishNativeFiles\?\.printWebViewPage/);
  assert.match(source, /function printCertificate\(/);
  assert.ok(bridgeTemplateStart >= 0);
  assert.ok(bridgeTemplateEnd > bridgeTemplateStart);
  assert.match(nativeBridgeTemplate, /webView\.createPrintDocumentAdapter\(/);
  assert.match(nativeBridgeTemplate, /manager\.print\(/);
  assert.match(nativeBridgeTemplate, /printWebViewPage/);
});

test('local backup export uses the native Downloads provider and file import accepts JSON MIME and extension', () => {
  assert.match(source, /HubaishNativeFiles\?\.saveTextFile/);
  assert.match(nativeBridgeTemplate, /saveTextFile/);
  assert.match(nativeBridgeTemplate, /MediaStore\.Downloads\.EXTERNAL_CONTENT_URI/);
  assert.match(source, /file\.accept = '\.json,application\/json,text\/json'/);
  assert.match(source, /فحص واستعادة النسخة/);
});

test('import parses first and requires explicit confirmation before replacing local data', () => {
  assert.match(source, /تأكيد استعادة النسخة/);
  assert.match(source, /const nextDatabase = normalizeDatabase\(parsed\.value\)/);
  assert.match(source, /openMessage\([\s\S]*?database = nextDatabase/);
  assert.match(source, /if \(result === false\) return/);
  assert.match(source, /const previousDatabase = database/);
});

test('certificate and import dialogs have one close control in the shared modal header', () => {
  const certificate = source.match(/function showCertificate\([\s\S]*?function createCard/)?.[0] || '';
  const importer = source.match(/function showImportForm\([\s\S]*?function applyImport/)?.[0] || '';
  assert.doesNotMatch(certificate, /makeButton\('إغلاق'/);
  assert.doesNotMatch(importer, /makeButton\('إلغاء'/);
  assert.match(indexSource, /id="schoolsHubModalClose"/);
});

test('HudHud badge and school identity mark keep clear foregrounds on both themes', () => {
  assert.match(themeSource, /sh-hudhud img\{[^}]*background:#fff/);
  assert.match(themeSource, /sh-brand-mark\{[^}]*background:var\(--green-soft\)/);
});

test('course completion is school-specific and duplicate-safe', () => {
  const db = clone(seed);
  const target = db.schools.find(school => school.id === 'khadija');
  const before = target.points;
  assert.equal(hub.completeCourse(db, 'c1', 'khadija'), true);
  assert.equal(target.points, before + 25);
  assert.equal(hub.completeCourse(db, 'c1', 'khadija'), false);
});

test('school edit phone fields use LTR direction and completion hints without duplicating contact labels', () => {
  const start = source.indexOf('function fieldNode(');
  const end = source.indexOf('function openForm(', start);
  const fieldBuilder = source.slice(start, end);
  assert.ok(fieldBuilder.includes("if (field.type === 'tel') {"));
  assert.ok(fieldBuilder.includes("control.inputMode = 'tel';"));
  assert.ok(fieldBuilder.includes("control.dir = 'ltr';"));
  assert.ok(fieldBuilder.includes("if (field.placeholder) control.placeholder = field.placeholder;"));
  assert.ok(fieldBuilder.includes("if (needsCompletion) control.placeholder = field.placeholder || 'بانتظار الاستكمال';"));
  assert.ok(fieldBuilder.includes("const wrapper = isCheckbox ? element('label', 'sh-field') : element('label', 'sh-field', field.label);"));
  assert.ok(fieldBuilder.includes("wrapper.append(control, element('span', '', field.label));"));
});

test('Android certificate print isolates its ancestor chain and restores only after native app resume', () => {
  const printStart = source.indexOf('function printCertificate(');
  const printEnd = source.indexOf('function handleAction(', printStart);
  const printMethod = source.slice(printStart, printEnd);
  assert.ok(printMethod.includes('for (let ancestor = currentCertificate.parentElement; ancestor && ancestor !== doc.body; ancestor = ancestor.parentElement)'));
  assert.ok(printMethod.includes("ancestor.classList.add('sh-print-ancestor')"));
  assert.ok(printMethod.includes("root.addEventListener('afterprint', restore"));
  assert.ok(source.includes("root.addEventListener('appStateChange'"));
  assert.ok(source.includes('event.detail?.isActive'));
  assert.ok(themeSource.includes('body.schools-hub-printing .sh-print-ancestor > :not(.sh-print-ancestor):not(.sh-certificate){display:none!important}'));
  assert.ok(themeSource.includes('main.container > #view-schools-hub.sh-print-ancestor{'));
  assert.ok(themeSource.includes('html body.schools-hub-printing{'));
  assert.ok(themeSource.includes('margin:0!important;padding:0!important;min-height:0!important;height:auto!important;'));
  assert.ok(themeSource.includes('padding:0!important;margin:0!important;min-height:0!important;height:auto!important;'));
  assert.ok(themeSource.includes('min-height:150mm!important;'));
  const start = nativeBridgeTemplate.indexOf('private static final class RestoringPrintDocumentAdapter');
  const end = nativeBridgeTemplate.indexOf('private static String safeJsonFileName', start);
  const adapter = nativeBridgeTemplate.slice(start, end);
  assert.ok(adapter.includes('delegate.onWrite(pages, destination, cancellationSignal, callback)'));
  assert.ok(adapter.includes('delegate.onFinish()'));
  assert.equal(adapter.includes('webView.postDelayed('), false);
  assert.ok(androidPatchSource.includes("new CustomEvent('appStateChange'"));
});
