import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const js = await readFile(new URL('../www/experience-upgrades.js', import.meta.url), 'utf8');
const css = await readFile(new URL('../www/assets/experience-upgrades.css', import.meta.url), 'utf8');
const html = await readFile(new URL('../www/index.html', import.meta.url), 'utf8');
const notifications = await readFile(new URL('../www/notifications.js', import.meta.url), 'utf8');
const library = await readFile(new URL('../www/library.js', import.meta.url), 'utf8');
const market = await readFile(new URL('../www/market.js', import.meta.url), 'utf8');
const app = await readFile(new URL('../www/app.js', import.meta.url), 'utf8');
const memoryStudio = await readFile(new URL('../www/memory-studio.js', import.meta.url), 'utf8');
const compact = await readFile(new URL('../www/assets/ux-compact.js', import.meta.url), 'utf8');
const releaseI18n = await readFile(new URL('../www/assets/release-i18n-436.js', import.meta.url), 'utf8');
const unifiedCss = await readFile(new URL('../www/assets/unified-community-gulf.css', import.meta.url), 'utf8');
const qrPrintA4 = await readFile(new URL('../www/assets/qr-print-a4.css', import.meta.url), 'utf8');
const qrPrintA5 = await readFile(new URL('../www/assets/qr-print-a5.css', import.meta.url), 'utf8');
const reliefweb = await readFile(new URL('../www/reliefweb.js', import.meta.url), 'utf8');
const knowledge = await readFile(new URL('../www/knowledge.js', import.meta.url), 'utf8');
const uxPolishCss = await readFile(new URL('../www/assets/ux-polish.css', import.meta.url), 'utf8');

test('experience upgrades are loaded from the app shell', () => {
  assert.match(html, /experience-upgrades\.js/);
  assert.match(html, /experience-upgrades\.css/);
});
test('home contains eight distinct portal routes in the experience module', () => {
  for (const name of ['heritage','market','library','services','assistant','memory','favorites','contribute']) {
    assert.match(js, new RegExp("['\"]" + name + "['\"]"));
  }
});
test('daily utilities move out of the home feed into one cross-page bottom sheet', () => {
  assert.match(js, /hubaishDailyToolsDialog/);
  assert.match(js, /dataset\.dailyToolPanel/);
  assert.match(js, /window\.HubaishOpenDailyTool/);
  assert.match(js, /activateDailyTool\(selected\)/);
  assert.doesNotMatch(js, /rail\.append\(guideGrid,flagship\)/);
  assert.match(css, /experience-services-categories/);
  assert.match(css, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(js, /dailyPanels\.exchange\.append\(exchange\)/);
  assert.match(js, /dailyPanels\.weather\.append\(weather\)/);
  assert.match(js, /dailyPanels\.prayer\.append\(prayer\)/);
  assert.match(js, /dailyPanels\.qibla\.append\(qibla\)/);
  assert.match(css, /hubaish-daily-tools-dialog/);
  assert.match(css, /safe-area-inset-bottom/);
  assert.match(css, /prefers-reduced-motion/);
  assert.doesNotMatch(html, /class="community-live"/);
});
test('market filter rail exposes grouped legacy and device categories plus verified-only', () => {
  for (const token of ['coffee_honey','family_shop','artisan_service','data-market-verified','verifiedOnly']) {
    assert.ok(market.includes(token), 'Missing market filter: ' + token);
  }
  assert.match(market, /const filters = \['all','coffee_honey','family_shop','artisan_service','electronics','phones','solar','book'\]/);
  assert.match(market, /bookActions\.hidden = !bookSelected/);
  assert.match(market, /FILTER_LABELS/);
  assert.match(css, /market-category-scroll\{[^}]*overflow-x:auto/s);
  assert.match(css, /market-filter-row\{[^}]*grid-template-columns:minmax\(0,1fr\) auto/s);
  assert.match(market, /categoryRail\.append\(button\)/);
  assert.match(market, /root\.append\(verified\)/);
});
test('five primary navigation labels are fully localized and reset across all four languages', () => {
  const start = app.indexOf('function localizeHomeStaticContent()');
  const end = app.indexOf('function initMoreSmartTabs()', start);
  const source = app.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(source, /NAV_LABELS/);
  assert.match(source, /\.nav-btn\[data-tab\]/);
  assert.match(source, /NAV_LABELS\[state\.lang\]/);
  for (const label of ['الرئيسية','التراث والعزل','سوق حبيش','الخدمات والوظائف','المزيد','Home','Heritage & Districts','Hubaish Market','Services & Jobs','More','Ana Sayfa','Miras ve Bölgeler','Hubaish Pazarı','Hizmetler ve İşler','Daha Fazla','Accueil','Patrimoine et sous-districts','Marché de Hubaish','Services et emplois','Plus']) assert.ok(source.includes(label), 'Missing navigation translation: ' + label);
});
test('four daily tool tab labels are localized when created and whenever the language changes', () => {
  assert.match(compact, /DAILY_TAB_LABELS/);
  assert.match(compact, /data-daily-tab/);
  assert.match(compact, /hubaish:languagechange/);
  assert.match(compact, /localizeDailyTabs\(\)/);
  for (const label of ['الطقس','أسعار اليوم','مواقيت الصلاة','حاسبة الصرف','Weather','Today’s rates','Prayer times','Currency converter','Hava durumu','Günlük fiyatlar','Namaz vakitleri','Döviz çevirici','Météo','Cours du jour','Horaires de prière','Convertisseur de devises']) assert.ok(compact.includes(label), 'Missing daily tool translation: ' + label);
});
test('English localization can be reversed to the original language without leaving stale text or attributes', () => {
  assert.match(releaseI18n, /const originalTextNodes=new WeakMap\(\)/);
  assert.match(releaseI18n, /const originalAttributes=new WeakMap\(\)/);
  assert.match(releaseI18n, /record=\{original:current,rendered:current\}/);
  assert.match(releaseI18n, /const next=english\?translateValue\(record\.original\):record\.original/);
  assert.match(releaseI18n, /const original=originalElementText\.get\(node\)/);
  assert.match(releaseI18n, /const next=english\?\(map\[key\]\|\|original\):original/);
  const applyStart=releaseI18n.indexOf('function apply(){');
  const applyEnd=releaseI18n.indexOf("window.addEventListener('hubaish:languagechange'",applyStart);
  const applySource=releaseI18n.slice(applyStart,applyEnd);
  assert.ok(applyStart>=0&&applyEnd>applyStart);
  assert.doesNotMatch(applySource,/if\(!isEnglish\(\)\)return/);
  assert.match(applySource,/translateTree\(document\)/);
});
test('QR poster uses the official Play URL and both printable formats', () => {
  assert.match(js, /play\.google\.com\/store\/apps\/details\?id=com\.hubaish\.guide/);
  assert.match(js, /1748/);
  assert.match(js, /2480/);
  assert.match(js, /downloadPoster/);
  assert.match(js, /printPoster/);
  assert.match(js, /quick-qr-center-logo/);
  assert.match(qrPrintA4, /@page\{size:A4 portrait;margin:0\}/);
  assert.match(qrPrintA5, /@page\{size:A5 portrait;margin:0\}/);
  assert.match(html, /id="hubaishQrPrintA4Page"[^>]*href="\.\/assets\/qr-print-a4\.css" media="not all"/);
  assert.match(html, /id="hubaishQrPrintA5Page"[^>]*href="\.\/assets\/qr-print-a5\.css" media="not all"/);
  assert.match(js, /frame\.contentWindow\.print\(\)/);
  assert.match(js, /hubaishQrPrintFrame/);
  assert.match(js, /qr-print-\x27\+format\.toLowerCase\(\)\+\x27\.css/);
  assert.match(js, /const qrSize=size\.w\*\.43/);
  assert.match(js, /qrY=size\.h\*\.345,quietZone=/);
  const qrBottom = 0.345 * 3508 + 0.52 * 2480;
  const urlBaseline = 0.785 * 3508;
  assert.ok(urlBaseline - qrBottom > 150, 'The QR card must leave print-safe space before the Play URL.');
  assert.match(js, /addPngDpi300/);
  assert.match(js, /11811/);
  assert.match(js, /fillText\('امسح الكود وحمل دليل حبيش الذكي'/);
  assert.match(js, /fillText\('دليلك الشامل للسوق، التراث، والخدمات'/);
  const posterSource=js.slice(js.indexOf('function renderPoster()'),js.indexOf('async function updatePrintImage('));
  assert.doesNotMatch(posterSource, /HUBAISH SMART GUIDE|Scan to download|ملصق جاهز للطباعة/);
});
test('QR poster size is selected with in-dialog buttons instead of a native Android select popup', () => {
  const start = js.indexOf('let qrDialog, qrHost');
  const end = js.indexOf('function makeQr()', start);
  const source = js.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(source, /quick-qr-format-switch/);
  assert.match(source, /quick-qr-format-button/);
  assert.match(source, /posterFormat=\{value:'A4'\}/);
  assert.doesNotMatch(source, /make\('select','quick-qr-format-state'\)/);
  assert.doesNotMatch(source, /quick-qr-format-state/);
  assert.match(source, /event\.stopPropagation\(\)/);
  assert.match(source, /setPosterFormat\(value\)/);
  assert.match(source, /button\.setAttribute\('aria-pressed'/);
  assert.match(source, /if\(value==='A4'\)button\.classList\.add\('is-active'\)/);
  assert.match(css, /quick-qr-format-switch/);
  assert.match(css, /quick-qr-format-button\.is-active/);
});
test('QR poster becomes ready only after its complete canvas has been rendered and exported', () => {
  const start = js.indexOf('function renderPoster()');
  const end = js.indexOf('function openQr()', start);
  const source = js.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(source, /logo\.onload=\(\)=>\{/);
  assert.match(source, /logo\.onerror=\(\)=>\{/);
  assert.doesNotMatch(source, /logo\.src=.*?\n\s*updatePrintImage\(\);/s);
  const exportBlock = source.match(/async function updatePrintImage\([^)]*\)\s*\{([\s\S]*?)\n  \}/)?.[1] || '';
  assert.match(exportBlock, /posterCanvas\.dataset\.ready='false'/);
  assert.match(exportBlock, /posterCanvas\.dataset\.ready='true'/);
  assert.match(js, /function canvasToBlob\(canvas,type='image\/png'\)/);
  assert.match(js, /canvas\.toDataURL\(type\)/);
  assert.match(source, /posterCanvas\.dataset\.ready='true'/);
  assert.doesNotMatch(source, /posterCanvas\.toBlob/);
});
test('QR poster download uses the Android native Downloads bridge before browser fallback', () => {
  const start = js.indexOf('async function downloadPoster()');
  const end = js.indexOf('async function printPoster()', start);
  const source = js.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(source, /window\.HubaishNativeFiles/);
  assert.match(source, /savePoster/);
  assert.match(source, /FileReader/);
  assert.match(source, /posterDownloaded/);
  assert.match(source, /downloadUnavailable/);
});
test('QR share and print route through native Android actions when available', () => {
  const shareStart = js.indexOf('async function shareQr()');
  const shareEnd = js.indexOf('function openMemory()', shareStart);
  const share = js.slice(shareStart, shareEnd);
  assert.ok(shareStart >= 0 && shareEnd > shareStart);
  assert.match(share, /window\.HubaishNativeFiles\?\.sharePoster/);
  assert.match(share, /shareOpened/);
  const printStart = js.indexOf('async function printPoster()');
  const printEnd = js.indexOf('async function shareQr()', printStart);
  const print = js.slice(printStart, printEnd);
  assert.match(print, /window\.HubaishNativeFiles\?\.printPoster/);
  assert.match(print, /printOpened/);
  assert.match(print, /FileReader/);
  assert.match(print, /printPoster\(format,dataUrl\)/);
  assert.match(css, /position:absolute!important/);
  assert.match(css, /quick-qr-print-image\{[\s\S]*?display:block!important/);
  assert.match(print, /frame\.contentWindow\.print\(\)/);
  assert.match(print, /createElement\('iframe'\)/);
  assert.match(print, /opacity:1;visibility:visible/);
  assert.match(print, /frame\.contentWindow\.addEventListener\('afterprint'/);
  assert.match(print, /qr-print-\x27\+format\.toLowerCase\(\)\+\x27\.css/);
  assert.match(qrPrintA4,/@page\{size:A4 portrait;margin:0\}/);
  assert.match(qrPrintA5,/@page\{size:A5 portrait;margin:0\}/);
  assert.match(qrPrintA4,/width:210mm;height:297mm/);
  assert.match(qrPrintA5,/width:148mm;height:210mm/);
  assert.doesNotMatch(print,/document\.documentElement\.dataset\.quickQrPrint|document\.body\.dataset\.quickQrPrint|window\.print\(\)/);
  assert.doesNotMatch(print,/a4Page\.media|a5Page\.media|make\('style'\)|pageStyle/);
  assert.match(print,/printDocument\.write/);
  assert.match(print,/@page\{size:/);
  assert.match(print,/afterprint/);
  assert.match(print,/print-color-adjust:exact/);
  assert.match(print,/-webkit-print-color-adjust:exact/);
  assert.match(unifiedCss,/body:not\(\[data-quick-qr-print\]\) \*\{visibility:hidden!important\}/);
  assert.match(unifiedCss,/@page ug-certificate\{size:A4 landscape;margin:15mm\}/);
  assert.doesNotMatch(unifiedCss,/^\s*body \*\{visibility:hidden!important\}/m);
});
test('memory card uses the existing moderated photo contribution form', () => {
  assert.match(memoryStudio, /photoContributionForm/);
  assert.match(memoryStudio, /publishConsent/);
  assert.match(memoryStudio, /DataTransfer/);
  assert.match(js, /HubaishMemoryStudio\?\.open/);
});
test('official library books stay locked but can be requested through the approved admin contact', () => {
  assert.match(library, /Currently locked/);
  assert.match(library, /requestOfficialBook/);
  assert.match(library, /HubaishAdminContact\?\.open/);
  assert.match(library, /item\.subtitle/);
});
test('market coffee and honey filters remain searchable and translate with the selected language', () => {
  assert.match(market, /البن الحبيشي/);
  assert.match(market, /العسل البلدي/);
  assert.match(market, /FILTER_LABELS/);
  assert.match(market, /categoryLabels\[item\.marketCategory\]/);
  assert.match(market, /marketCopy\(\)/);
  assert.match(market, /localeForMarket\(\)/);
  assert.match(market, /hubaish:languagechange/);
});
test('notifications have filters, summaries and explicit mark-all-read without marking on open', () => {
  assert.match(notifications, /updatesFilterBar/);
  assert.match(notifications, /panel\?\.querySelector\('\.updates-panel-head'\)/);
  assert.match(notifications, /dataset\.updateFilter/);
  assert.match(notifications, /updatesMarkAllRead/);
  assert.match(notifications, /updates-item-summary/);
  assert.doesNotMatch(notifications, /markVisibleAsSeen/);
  const openPanel = notifications.match(/function openPanel\(\)\s*\{([\s\S]*?)\n  \}/)?.[1] || '';
  assert.doesNotMatch(openPanel, /markSeen|seen\.add/);
});
test('new components use RTL-safe, responsive emerald and gold styling', () => {
  assert.match(css, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css, /data-theme=light/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /@media print/);
});


test('QR and A4/A5 posters use the official navy-background logo inside a gold-edged seal', () => {
  assert.match(js, /logo\.src='\.\/assets\/images\/ali-ahmad-qasim\/hubaish-new-logo\.webp'/);
  assert.doesNotMatch(js, /logo\.src='\.\/icons\/icon-(?:192|512)\.png'/);
  assert.match(js, /function drawLogoSeal\(/);
  assert.match(js, /drawLogoSeal\(ctx,logo/);
  assert.match(css, /\.quick-qr-code \.quick-qr-center-logo[\s\S]*?border:2px solid #D4AF37/i);
  const posterStart=js.indexOf('function renderPoster()');
  const posterEnd=js.indexOf('async function updatePrintImage(',posterStart);
  const poster=js.slice(posterStart,posterEnd);
  assert.ok(posterStart>=0&&posterEnd>posterStart);
  assert.doesNotMatch(poster,/fillText\(t\('poster'\)/);
  assert.equal((poster.match(/drawLogoSeal\(ctx,logo/g)||[]).length,1,'The exported poster must have exactly one logo seal centered over the QR.');
  assert.match(poster,/qrY=size\.h\*\.345/);
  assert.doesNotMatch(poster,/badgeY|badgeWidth/,'The duplicate logo at the top of the frame must not return.');
  assert.match(poster,/const renderGeneration=\+\+posterRenderGeneration/);
  assert.match(poster,/if\(renderGeneration!==posterRenderGeneration\)return/);
  assert.match(poster,/const centerWidth=qrSize\*\.23/);
  assert.match(poster,/quietZone/);
  assert.match(poster,/fillText\('دليل حبيش الذكي'/);
  assert.match(poster,/fillText\('امسح الكود وحمل دليل حبيش الذكي'/);
  assert.match(poster,/fillText\('دليلك الشامل للسوق، التراث، والخدمات'/);
  assert.match(poster,/fillText\('تطبيق دليل حبيش - حمّل التطبيق وشاركنا صورة من قريتك'/);
  assert.doesNotMatch(poster,/HUBAISH SMART GUIDE|Scan to download|امسح الرمز لتحميل التطبيق/);
  assert.match(poster,/size\.h\*\.905/);
  assert.match(js,/addPngDpi300/);
  assert.match(js,/11811/);
  assert.match(js,/correctLevel:window\.QRCode\.CorrectLevel\.H/);
  assert.match(css,/print-color-adjust:exact/);
  assert.match(css,/-webkit-print-color-adjust:exact/);
});

test('ReliefWeb is hidden unless a live cached response contains real reports', () => {
  assert.match(html, /id="reliefwebUpdates"[^>]*hidden/);
  assert.match(reliefweb, /state==='live_cached'&&items\.length>0/);
  assert.match(reliefweb, /section\.hidden=!approvedFeed/);
  assert.doesNotMatch(reliefweb, /reliefwebRefresh|واجهة API|اسم التطبيق المعتمد|تحديث القائمة/);
});
test('community initiatives render one empty state and hide it after approved cards arrive', () => {
  const start=app.indexOf("const initiatives=document.createElement('section')");
  const end=app.indexOf('const legacyForms',start);
  const source=app.slice(start,end);
  assert.ok(start>=0&&end>start);
  assert.match(source,/suggestInitiative\.textContent='اقترح مبادرة'/);
  assert.match(source,/data-contribution-open="initiative"/);
  assert.match(source,/querySelector\('\.knowledge-empty'\)/);
  assert.match(source,/MutationObserver/);
  assert.match(source,/suggestInitiative\.hidden=!empty/);
  assert.match(knowledge,/لا توجد مبادرات مجتمعية معتمدة حالياً/);
  assert.match(uxPolishCss,/knowledgeInitiativesList>\.knowledge-empty/);
});
test('community contributions container stays absent until it has published public records', () => {
  const start=js.indexOf('function buildServicesCollections()');
  const end=js.indexOf('function init()',start);
  const source=js.slice(start,end);
  assert.ok(start>=0&&end>start);
  assert.match(source,/panels\.hidden=true/);
  assert.match(source,/community-bulletin,\.community-activity-card,\.community-lost-report-card/);
  assert.match(source,/panels\.hidden=!hasPublished/);
  assert.match(source,/new MutationObserver\(syncPublishedState\)/);
});
