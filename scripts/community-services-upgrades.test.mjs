import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const read = path => readFile(resolve(root, path), 'utf8');

const expectedVillages = {
  'الناحية': ['الحمراء','الشريف','المحدادة','الحيفان','عسوف','الظاهر','سوادة','بني مر','شعب عربي','السنايا','نعت','الجيوب','العقندعة','الكداف','الأزخان','المقراني','الجربة','النقطة','الحجفة','الكربة'],
  'بني شبيب': ['المعشار','النظاري','العارضة','المائمة','الصائغ','الربع','حبران','زاجر','السحلة','نجد السريع','العدن العالي','مؤتان','مخيرعان'],
  'قحزة': ['قحزة','بين الدور'],
  'العارضة': ['العارضة العليا','العارضة السفلى','ذي وسطى','الميدان','نجد بعست','المنزل','عوض الروسة','ذي راشد','الحلة','معاده'],
  'المشيرق': ['الميتاء','الشرف','الخرفة','النجر','الخمس','الزبيدي','الفاقلة','ألخ / جامع ألخ','صمع','صمع بالمشيرق'],
  'الصدر': ['جياء','كرش','نوعان','الصدر','محضار','جرايش','الفرأوى','حسام الدين'],
  'ربع ظلمة': ['ظلمة (مركز المديرية)','ظلمة العليا','القشاني','الصوفي','المدورة'],
  'كومان': ['الزواحي','نجمان','حماحم'],
  'شباع': ['العلاية','شعب النجار','النسائي','فضاي','مقارض','مروحة','المحلة','المحجر'],
  'الوطئة': ['العامر','الحقامي','المحجر'],
  'الدارحي': ['الدارحي'],
  'جبل عميقة': ['معدن','حضار','راجح','المقداحة السفلى','غلادس السفلى','العريفة','منزل عشي','الحاج','ذي ظاور','العضادي'],
  'الجعافرة': ['العيدان','الحنائي','الشاحة','الصلوة','الحطيم','الجيرة','القزعة','المحرق','المقصوص','وحفان'],
  'التفادي': ['ذي شوح','الجنات','التفادي','الجيرة'],
  'بني معين': ['السلف','ذي دومان','المنزل','الجيرة','المهاجمة','بركة','الريسة','بيت البتول','الحصات','الصفاء'],
  'صائر': ['مكر','المحضوبة','السحولة','القيولين','ساقين','العريض','الزبدي'],
  'بني الضاحتين': ['السحلة','علاي','تلبة','المكافسة','عائص','الجمل','المشراح','الجلادس','الصافية','هجار','بيت النمنم','الحقيق','الضبر','عكب','الشتورة','الفرانع'],
  'جبل خضراء': ['النسر','المحرمه','رأس حبيش','وشير','بين الأكاء','الشعب','ذي جبره','الضباري','الشوافي','الثوماني','المملحة','المشرافة','هجامه'],
  'السلق': ['ماين','عاش','الجباة','جبل الودنين','المصينعة','السحلة','خير موقع','عزان','عميقة'],
  'الفراعى': ['المحاق','الصفاء','السعنة','ذي عقيل','الفراعي ومدرجاتها'],
  'وادي المعقاب': ['الحجفة','رأس العزلة','الأطراف','العدن','عكثب','العنيقي','المرباخة','المعقاب','ذي عرام','الجحار','الرونه'],
  'تقيل العقاب': ['مروة','الجراجر','عدن','مسلّل','الشعب','وثبة','الحوفة','الأعساب','مروحة','الجراجز']
};

async function loadCommunity() {
  const listeners = new Map();
  const storage = new Map();
  const document = {
    readyState: 'loading',
    addEventListener(type, callback) {
      const list = listeners.get(type) || [];
      list.push(callback);
      listeners.set(type, list);
    },
    querySelectorAll() { return []; },
    getElementById() { return null; },
    body: { append() {} },
    createElement() {
      return {
        dataset: {}, style: {}, classList: { add(){}, remove(){}, toggle(){} },
        setAttribute(){}, append(){}, appendChild(){}, replaceChildren(){},
        addEventListener(){}, remove(){}, select(){}, focus(){}, close(){},
        showModal(){}, querySelector(){ return null; }, querySelectorAll(){ return []; }
      };
    }
  };
  const [profileText, heritageText, liveText, districtSource] = await Promise.all([
    read('www/data/district-profile.json'),
    read('www/data/heritage-knowledge.json'),
    read('www/data/live-content.json'),
    read('www/district-villages.js')
  ]);
  const profile = JSON.parse(profileText);
  const live = JSON.parse(liveText);
  const window = {
    HubaishKnowledge: { getData: () => profile, getLiveData: () => live },
    dispatchEvent() {},
    setTimeout,
    clearTimeout,
    matchMedia: () => ({ matches: true })
  };
  const localStorage = {
    getItem(key) { return storage.get(key) ?? null; },
    setItem(key, value) { storage.set(key, String(value)); }
  };
  const context = vm.createContext({
    window, document, localStorage, navigator: { onLine: true },
    CustomEvent: class { constructor(type, options={}) { this.type=type; this.detail=options.detail; } },
    Event: class { constructor(type) { this.type=type; } },
    URL, console, setTimeout, clearTimeout
  });
  vm.runInContext(districtSource, context, { filename: 'district-villages.js' });
  const source = await read('www/assets/community-services.js');
  vm.runInContext(source, context, { filename: 'community-services.js' });
  return { window, document, listeners, storage, context };
}

test('community services script initializes without an undefined conservation rule', async () => {
  const app = await loadCommunity();
  assert.match(app.window.HubaishCommunityServices.conservationRule, /النورة/);
  assert.match(app.window.HubaishCommunityServices.conservationRule, /القضاض/);
  assert.match(app.window.HubaishCommunityServices.conservationRule, /الإسمنت الحديث/);
});

test('all 22 community reference districts expose the complete supplied village lists', async () => {
  const app = await loadCommunity();
  const rows = app.window.HubaishCommunityServices.districts;
  assert.equal(rows.length, 22);
  for (const [district, villages] of Object.entries(expectedVillages)) {
    assert.deepEqual(Array.from(app.window.HubaishCommunityServices.villagesFor(district)), villages, district);
  }
  assert.deepEqual(Object.fromEntries(rows.map(row => [row.name, row.count])),
    Object.fromEntries(Object.entries(expectedVillages).map(([name, villages]) => [name, villages.length])));
});

test('Arabic search normalization matches ض and ظ variants', async () => {
  const source = await read('www/app.js');
  const match = source.match(/function normalizeArabic\(value\)\s*\{[\s\S]*?\n\}/);
  assert.ok(match, 'normalizeArabic must be defined');
  const context = vm.createContext({});
  vm.runInContext(match[0], context);
  assert.equal(context.normalizeArabic('ضلمه'), context.normalizeArabic('ظلمة'));
  assert.equal(context.normalizeArabic('عزلة ربع ضلمة'), context.normalizeArabic('عزلة ربع ظلمة'));
});

test('global search normalizer equates ض and ظ before indexing and query matching', async () => {
  const source = await read('www/life-tools.js');
  const match = source.match(/function normalizeArabic\(value\)\s*\{[\s\S]*?\n  \}/);
  assert.ok(match, 'global search normalizeArabic must be defined');
  const context = vm.createContext({});
  vm.runInContext(match[0], context);
  assert.equal(context.normalizeArabic('ضلمه'), context.normalizeArabic('ظلمة'));
  assert.equal(context.normalizeArabic('عزلة ربع ضلمة'), context.normalizeArabic('عزلة ربع ظلمة'));
});

test('village search normalizer also equates ض and ظ', async () => {
  const source = await read('www/assets/community-services.js');
  assert.match(source, /\.replace\(\/\[ضظ\]\/g,\s*['"]ظ['"]\)/);
  const villageSource = await read('www/district-villages.js');
  assert.match(villageSource, /\.replace\(\/\[ضظ\]\/g,\s*['"]ظ['"]\)/);
});

test('official WhatsApp channels hide phone numbers from visible and accessible text while retaining direct open and copy actions', async () => {
  const source = await read('www/assets/community-services.js');
  assert.match(source, /بيانات الرقم مخفية/);
  assert.match(source, /الرقم مخفي من العرض/);
  assert.doesNotMatch(source, /make\('span',\s*['"]hubaish-contact-number['"],\s*line\.display/);
  assert.match(source, /open\.href\s*=\s*['"]https:\/\/wa\.me\/['"]\s*\+\s*line\.id/);
  assert.ok(source.includes("open.target = window.Capacitor?.getPlatform?.() === 'android' ? '_self' : '_blank'"));
  assert.match(source, /copy\.addEventListener\('click',[^\n]*copyText\(line\.display\)/);
  assert.match(source, /setAttribute\('aria-label',[^;]*line\.label/);
  assert.doesNotMatch(source, /setAttribute\('aria-label',[^;]*line\.display/);
  assert.doesNotMatch(source, /\.title\s*=\s*line\.display/);
  assert.doesNotMatch(source, /make\('span',\s*['"]hubaish-contact-order/);
  assert.match(source, /الإدارة والمتابعة — الخط الأول/);
  assert.match(source, /الدعم الفني وخدمة المجتمع — الخط الثاني/);
});

test('photo contribution WhatsApp summary uses Arabic select labels and only checked consent', async () => {
  const app = await loadCommunity();
  const formatter = app.window.HubaishAdminContact.formatFormDetails;
  assert.equal(typeof formatter, 'function');
  const field = ({ name, type = 'text', value = '', checked = false, label = '', selectedText = '' }) => ({
    name, type, value, checked, disabled: false,
    selectedOptions: selectedText ? [{ textContent: selectedText }] : [],
    hasAttribute: () => false,
    closest: () => ({
      firstChild: { textContent: label },
      querySelector: () => ({ textContent: label })
    })
  });
  const form = { elements: [
    field({ name: 'mediaType', type: 'select-one', value: 'photo', selectedText: 'صورة', label: 'نوع المساهمة *' }),
    field({ name: 'publishConsent', type: 'checkbox', value: 'on', checked: false, label: 'الموافقة على النشر *' }),
    field({ name: 'title', value: 'غروب فوق جبل عميقة', label: 'العنوان *' }),
    field({ name: 'emptyOptional', value: '...', label: 'حقل اختياري' }),
    field({ name: 'website', value: 'bot-filled', label: 'موقع' }),
    field({ name: 'internal', type: 'hidden', value: 'secret', label: 'داخلي' })
  ] };
  form.elements[4].hasAttribute = name => name === 'data-honeypot';
  const unchecked = formatter(form, 'إضافة صورة أو فيديو');
  assert.match(unchecked, /نوع المساهمة: صورة/);
  assert.match(unchecked, /العنوان: غروب فوق جبل عميقة/);
  assert.doesNotMatch(unchecked, /photo|publishConsent|\bon\b|bot-filled|secret|\.\.\.|\*/i);
  form.elements[1].checked = true;
  const checked = formatter(form, 'إضافة صورة أو فيديو');
  assert.match(checked, /الموافقة على النشر: نعم/);
  assert.doesNotMatch(checked, /publishConsent\s*:|\bon\b|photo/i);
});

test('official contact chooser exposes one close action and no duplicate footer close', async () => {
  const source = await read('www/assets/community-services.js');
  assert.match(source, /panel\.append\(head, preview, options\)/);
  assert.doesNotMatch(source, /hubaish-contact-footer-close/);
});

test('currency transfer exposes independent WhatsApp and copy actions', async () => {
  const source = await read('www/assets/community-services.js');
  assert.match(source, /مشاركة ملخص الحوالة عبر واتساب/);
  assert.match(source, /نسخ الملخص/);
  assert.match(source, /activeMarket|data-exchange-market/);
  assert.match(source, /currencySourceNote/);
});

test('the expatriate and emergency cards are placed above the jobs portal in services', async () => {
  const source = await read('www/assets/community-services.js');
  assert.match(source, /function insertServicesCards/);
  assert.match(source, /hubaishJobsPanel/);
  assert.match(source, /191/);
  assert.match(source, /199/);
  assert.match(source, /تحديث رقم المناوبة أو التواصل مباشرة/);
  assert.match(source, /إبلاغ عن رقم غير صحيح/);
  assert.match(source, /\/api\/facility-duty\/update/);
  assert.match(source, /مراكز صحية وصيدليات مناوبة/);
});

test('facility duty, protected PIN updates, reports and gold partner WhatsApp are connected end to end', async () => {
  const community = await read('www/assets/community-services.js');
  const worker = await read('cloudflare-worker/worker.js');
  const schema = await read('cloudflare-worker/schema.sql');
  const html = await read('www/index.html');
  const cms = await read('www/github-cms.js');
  const gold = await read('www/smart-win-win-hub.js');
  assert.match(community, /facilityRequest\('\/api\/facility-duty\/update'/);
  assert.match(community, /facilityRequest\('\/api\/facility-duty\/report'/);
  assert.match(community, /تحديث رقم المناوبة أو التواصل مباشرة/);
  assert.match(community, /إبلاغ عن رقم غير صحيح/);
  assert.match(community, /status\.value = \['on_duty','available','closed'\]\.includes\(current\?\.dutyStatus\) \? current\.dutyStatus : 'available'/);
  assert.match(community, /\^\[1-7\]\\d\{6\}\$/);
  assert.match(worker, /env\.DB\.withSession\("first-primary"\)/);
  assert.match(worker, /function handleFacilityDutyPublicApi/);
  assert.match(worker, /function handleFacilityDutyAdminApi/);
  assert.match(worker, /DEFAULT_ADMIN_WHATSAPP="905365648731"/);
  assert.match(worker, /actor\.role!=="super_admin"/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS facility_duty/);
  assert.match(schema, /CREATE TABLE IF NOT EXISTS facility_duty_reports/);
  assert.match(schema, /'adminWhatsapp', '905365648731'/);
  for (const id of ['adminWhatsappForm','facilityDutyAdminForm','facilityDutyAdminList','facilityDutyReportsList']) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(cms, /workerRequest\('\/admin\/facility-duty'/);
  assert.match(cms, /workerRequest\('\/admin\/app-settings'/);
  assert.match(gold, /openWhatsapp\(adminWhatsapp, message\)/);
  assert.match(gold, /905365648731/);
  assert.doesNotMatch(html, /لم تُفعّل الإدارة رقم واتساب بعد/);
});

test('an empty expatriate placeholder is replaced by the complete order form', async () => {
  const community = await read('www/assets/community-services.js');
  assert.match(community, /let expat=\$\('?#expatHub'\)??;/);
  assert.match(community, /card\.append\(head,kinds,form\);\s*return card;/);
  assert.match(community, /expat\?\.querySelector\(['"]#expatOrderForm['"]\)/);
  assert.match(community, /replacement=createExpatCard\(\);\s*if\(expat\)expat\.replaceWith\(replacement\);\s*expat=replacement;/);
  assert.match(community, /const stage=view\.querySelector\(['"]:scope > \.ux-services-hub['"]\)/);
  assert.match(community, /if\(expatPanel\)expatPanel\.prepend\(expat\);/);
  assert.match(community, /if\(facilitiesPanel\)facilitiesPanel\.prepend\(field\);/);
  assert.match(community, /function ensureServicesCardOrder\(\)[\s\S]*?expatBeforeField=\(expat\.compareDocumentPosition\(field\)&4\)!==0[\s\S]*?fieldBeforeStage=\(field\.compareDocumentPosition\(stage\)&4\)!==0[\s\S]*?if\(expatBeforeField&&fieldBeforeStage\)return[\s\S]*?view\.insertBefore\(expat,stage\);\s*view\.insertBefore\(field,stage\);/);
  const ux = await read('www/ux-polish.js');
  const uxAsset = await read('www/assets/ux-polish.js');
  assert.equal(uxAsset, ux, 'root and offline UX copies must stay identical');
  assert.match(ux, /move\('#expatHub', 'expat'\)/);
  assert.match(ux, /move\('#hubaishFieldServices', 'facilities'\)/);
  assert.match(ux, /move\('#smartWinWinHub', 'requests'\)/);
});

test('book quick-add opens the book listing form and exposes book fields', async () => {
  const market = await read('www/market.js');
  assert.match(market, /const bookButton = event\.target\?\.closest\?\.\('#marketAddBookButton'\)/);
  assert.match(market, /if \(bookButton\)[\s\S]*?openBookSubmissionForm\(\)/);
  assert.match(market, /category\.value = 'book'/);
  assert.match(market, /bookFields\.hidden = category\?\.value !== 'book'/);
});

test('published media directory profiles merge by slug and render each business contact as a telephone action', async () => {
  const source = await read('www/media-directory.js');
  assert.match(source, /window\.HubaishLiveAppConfig\?\.getItems\?\.\('media_directory'\)/);
  assert.match(source, /id: item\.slug \|\| item\.id/);
  assert.match(source, /contacts: Array\.isArray\(data\.contacts\)/);
  assert.match(source, /contactEntries/);
  assert.match(source, /href = 'tel:\+' \+ digits/);
  assert.match(source, /data\.whatsapp_phone \|\| \(Array\.isArray\(data\.contacts\)/);
});
test('currency calculator uses fresh Banca d’Italia reference rates for EUR and TRY and shows their date', async () => {
  const source = await read('www/life-tools.js');
  assert.match(source, /function normalizeOfficialReferenceRates\(value\)/);
  assert.match(source, /tassidicambio\.bancaditalia\.it/);
  assert.match(source, /referenceRates\.rates\.eur/);
  assert.match(source, /referenceRates\.rates\.try/);
  assert.match(source, /reference\.date/);
  assert.match(source, /أسعار إرشادية غير لحظية/);
});
test('currency summary actions are attached after the result and use the same summary builder', async () => {
  const community = await read('www/assets/community-services.js');
  assert.match(community, /function buildCurrencySummary\(\)/);
  assert.match(community, /marketName/);
  assert.match(community, /currencySourceNote/);
  assert.match(community, /exchangeUpdateLabel/);
  assert.match(community, /share\.addEventListener\('click',\(\)=>open\([^;]*buildCurrencySummary\(\)\)\)/);
  assert.match(community, /copy\.addEventListener\('click',\(\)=>copyText\(buildCurrencySummary\(\)\)\)/);
  assert.match(community, /root\.insertAdjacentElement\('afterend',actions\)/);
});

test('legal entry points show the exact disclaimer title and offline-ready badge', async () => {
  const source = await read('www/assets/community-services.js');
  assert.match(source, /إخلاء المسؤولية وشروط الاستخدام والخصوصية/);
  assert.match(source, /الجاهزية الكاملة بدون إنترنت \(Offline Ready\)/);
  assert.match(source, /function openLegal/);
});

test('basket WhatsApp summary reads clean data-title values instead of action text', async () => {
  const community = await read('www/assets/community-services.js');
  const library = await read('www/library.js');
  assert.match(library, /dataset\.title\s*=/);
  assert.match(community, /querySelectorAll\(['"]\[data-title\]['"]\)/);
  assert.doesNotMatch(community, /basket\?\.innerText/);
});

test('heritage knowledge includes requested records without duplicate IDs or titles', async () => {
  const data = JSON.parse(await read('www/data/heritage-knowledge.json'));
  const items = [...data.landmarkRecords, ...data.schools, ...data.additionalMosques];
  const ids = items.map(row => row.id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length);
  const titles = items.map(row => row.title.trim());
  assert.equal(new Set(titles).size, titles.length);
  for (const title of ['حصن النعمان','حصن جبل حبيش السَّوْد','حصن شباع','حصون المعقاب','حصن شعب النجار','مسجد علي بن أفلح','قبة الشهاب','مسجد الكعبة']) {
    assert.ok(titles.includes(title), 'missing heritage entry: ' + title);
  }
  for (const record of data.landmarkRecords) {
    assert.ok(record.conservation_rule, 'missing conservation rule: ' + record.id);
  }
  assert.ok(!data.people.some(row => /أمين/.test(row.name) && /النهمي/.test(row.name)));
});

test('knowledge status tokens render Arabic labels and legal modal has no default browser styling', async () => {
  const knowledge = await read('www/knowledge.js');
  const css = await read('www/assets/community-services.css');
  assert.match(knowledge, /school_record\s*:\s*['"]مدرسة تاريخية['"]/);
  assert.match(css, /\.hubaish-contact-sheet[^}]*appearance\s*:\s*none/);
  assert.match(css, /\.hubaish-community-card[^}]*max-width\s*:\s*100%/);
});

test('market favorites stop card propagation and responsive shell prevents horizontal overflow', async () => {
  const favorites = await read('www/smart-favorites.js');
  const market = await read('www/market.js');
  const styles = await read('www/styles.css');
  assert.match(favorites, /event\.stopPropagation\(\)/);
  assert.match(market, /market-admin-contact-button/);
  assert.match(market, /market-share-button/);
  assert.match(market, /market-qr-button/);
  assert.match(styles, /overflow-x\s*:\s*clip/);
});

test('index keeps the life-tools stylesheet link well-formed', async () => {
  const html = await read('www/index.html');
  assert.match(html, /<link rel="stylesheet" href="\.\/life-tools\.css">/);
});

test('atlas village cards reorder only when needed so the body observer cannot loop', async () => {
  const source = await read('www/assets/community-services.js');
  assert.match(source, /const orderChanged=cards\.some\(\(card,index\)=>card!==sortedCards\[index\]\)/);
  assert.match(source, /if\(orderChanged\)\{\s*const fragment=document\.createDocumentFragment\(\);[\s\S]*?grid\.append\(fragment\);\s*\}/);
  assert.match(source, /let enhancementScheduled=false;\s*const observer=new MutationObserver\(records=>\{\s*if\(!records\.some\(record=>record\.addedNodes\.length>0\)\|\|enhancementScheduled\)return;\s*enhancementScheduled=true;\s*window\.requestAnimationFrame\(\(\)=>\{\s*enhancementScheduled=false;\s*enhanceCards\(\);\s*\}\);\s*\}\)/);
});

test('pages-only commits skip Cloudflare Worker production deployment while manual dispatch stays available', async () => {
  const workflow = await read('.github/workflows/deploy-cloudflare-worker.yml');
  assert.match(workflow, /github\.event_name\s*==\s*['\"]workflow_dispatch['\"]\s*\|\|\s*!contains\(github\.event\.head_commit\.message,\s*['\"]\[pages-only\]['\"]\)/);
  assert.match(workflow, /workflow_dispatch:/);
});

test('service worker cache revision and Android web asset mirrors match the 1.0.427 release', async () => {
  const sw = await read('www/sw.js');
  const verifier = await read('scripts/verify-build.mjs');
  const app = await read('www/app.js');
  const appAssets = await read('www/assets/app.js');
  assert.match(sw, /self-healing-v139/);
  assert.match(verifier, /self-healing-v139/);
  assert.equal(appAssets, app);
  assert.match(await read('release-version.txt'), /1\.0\.427/);
});

test('nearby services dialog owns focus and restores a visible trigger when closed', async () => {
  const source = await read('www/community.js');
  assert.match(source, /let nearbyReturnFocus=null/);
  assert.match(source, /function closeNearby\(options=\{\}\)/);
  assert.match(source, /const active=document\.activeElement;\s*nearbyReturnFocus=active/);
  assert.match(source, /window\.requestAnimationFrame\(\(\)=>\{\s*if\(!panel\.hidden\)\$\('communityNearbyClose'\)\?\.focus\(\{preventScroll:true\}\)/);
  assert.match(source, /function closeNearby\(options=\{\}\)[\s\S]*?panel\.hidden=true[\s\S]*?document\.body\.classList\.remove\('nearby-sheet-open'\)[\s\S]*?fallback\.focus\(\{preventScroll:true\}\)/);
  assert.match(source, /communityNearbyClose[\s\S]*?addEventListener\('click',\(\)=>closeNearby\(\)\)/);
  assert.match(source, /event\.key==='Escape'[^\n]*[\s\S]*?closeNearby\(\)/);
});
