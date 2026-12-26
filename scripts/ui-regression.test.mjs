import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = path => readFileSync(resolve(process.cwd(), path), "utf8").replace(/\r\n/g, "\n");
const styles = read("www/styles.css");
const assetStyles = read("www/assets/styles.css");
const accountStyles = read("www/account.css");
const splash = read("www/splash.js");
const atlasStyles = read("www/district-atlas.css");
const app = read("www/app.js");
const notifications = read("www/notifications.js");
const html = read("www/index.html");
const worker = read("cloudflare-worker/worker.js");
const release = read("release-version.txt").trim();
const gallery = read("www/gallery.js");
const library = read("www/library.js");
const knowledgeSource = read("www/knowledge.js");
const libraryCss = read("www/library.css");
const market = read("www/market.js");
const sw = read("www/sw.js");
const wrangler = read("cloudflare-worker/wrangler.toml");
const reliefweb = read("www/reliefweb.js");
const smartFavorites = read("www/smart-favorites.js");
const communityServices = read("www/assets/community-services.js");
const communityServicesCss = read("www/assets/community-services.css");
const heritageKnowledge = JSON.parse(read("www/data/heritage-knowledge.json"));

test("brand emblem uses a gentle gold pulse and one-shot warm sheen", () => {
  assert.match(styles, /\.brand-emblem\{[^}]*animation:hubaish-brand-gold-pulse 6s ease-in-out infinite/);
  assert.match(styles, /\.brand-emblem\.is-intro-shining:after\{[^}]*animation:hubaish-brand-sheen 1\.25s ease-out 1 both/);
  assert.match(styles, /\.brand-btn:hover \.brand-emblem:after,[\s\S]*?\.brand-btn:focus-visible \.brand-emblem:after\{[^}]*animation:hubaish-brand-sheen \.9s ease-out 1 both/);
  assert.match(styles, /rgba\(245,220,150,\.34\)/);
  assert.doesNotMatch(styles, /animation:emblemShine 6s ease-in-out infinite/);
  assert.doesNotMatch(styles, /welcomeGoldShimmer 2\.4s linear \.55s infinite/);
  assert.match(styles, /welcomeGoldShimmer 2\.6s ease-in-out \.55s 1 both/);
  assert.match(splash, /logoEmblem\.classList\.add\('is-intro-shining'\)/);
  assert.ok(splash.includes("event.animationName !== 'hubaish-brand-sheen'"));
  assert.equal(assetStyles, styles, "www/assets/styles.css must mirror the main stylesheet byte-for-byte");
});

test("sticky header glass is more opaque in both themes", () => {
  assert.match(styles, /html\[data-theme="dark"\] \.topbar\{[^}]*background:rgba\(7,23,17,\.97\)/);
  assert.match(styles, /html\[data-theme="light"\] \.topbar\{[^}]*background:rgba\(249,251,249,\.97\)/);
  assert.match(styles, /backdrop-filter:blur\(22px\) saturate\(1\.1\)/);
});



test("legacy tab maps are initialized before persisted state is normalized", () => {
  const stateInitialization = app.indexOf("let state = loadState();");
  const legacyTabMap = app.indexOf("const LEGACY_TAB_MAP = Object.freeze");
  const legacyHeritagePane = app.indexOf("const LEGACY_HERITAGE_PANE = Object.freeze");
  assert.ok(stateInitialization >= 0, "the primary app state initializer must exist");
  assert.ok(legacyTabMap >= 0 && legacyTabMap < stateInitialization,
    "LEGACY_TAB_MAP must initialize before loadState calls normalizeState");
  assert.ok(legacyHeritagePane >= 0 && legacyHeritagePane < stateInitialization,
    "LEGACY_HERITAGE_PANE must initialize before loadState calls normalizeState");
});

test("light theme gives knowledge cards and open accordions light readable surfaces", () => {
  assert.match(styles, /html\[data-theme="?light"?\][^{]*\.story-card/);
  assert.match(styles, /html\[data-theme="?light"?\][^{]*\.knowledge-header/);
  assert.match(styles, /html\[data-theme="?light"?\][^{]*\.knowledge-submission-panel/);
  assert.match(styles, /html\[data-theme="?light"?\][^{]*\.content-details\[open\]/);
  assert.match(styles, /html\[data-theme="?light"?\][^{]*\.knowledge-accordion\[open\]/);
  assert.match(atlasStyles, /html\[data-theme="?light"?\][^{]*\.ha-record-card/);
});

test("light and dark themes use the approved contrast-safe tokens for cards and form controls", () => {
  assert.match(styles, /--bg:#071510/);
  assert.match(styles, /--surface:#0E241C/);
  assert.match(styles, /--elevated:#132E24/);
  assert.match(styles, /--border:#23493B/);
  assert.match(styles, /--text:#F1F5F3/);
  assert.match(styles, /--sub:#A7BDB4/);
  assert.match(styles, /--muted:#7C968B/);
  assert.match(styles, /html\[data-theme="?light"?\]\{[^}]*--bg:#F4F7F5/);
  assert.match(styles, /--surface:#FFFFFF/);
  assert.match(styles, /--elevated:#F8FAF9/);
  assert.match(styles, /--border:#CBD5D0/);
  assert.match(styles, /--text:#0F241D/);
  assert.match(styles, /--sub:#475569/);
  assert.match(styles, /--muted:#64748B/);
  assert.match(styles, /border:1\.5px solid var\(--input-border\)/);
  assert.match(styles, /background:var\(--surface-modal\)!important/);
});

test("light mode keeps the page canvas ivory and active gold controls use dark emerald text", () => {
  assert.match(styles, /html,body\{background-color:var\(--bg,#062C1E\)\}/);
  assert.match(styles, /html\[data-theme="light"\],html\[data-theme="light"\] body\{background-color:#F7F8F5!important\}/);
  assert.match(styles, /body\.is-splash-active\{background:#062C1E!important\}/);
  assert.match(assetStyles, /html\[data-theme=light\] \.exchange-market-switch button\.active[\s\S]*?color:#062C1E!important/);
  assert.match(assetStyles, /html\[data-theme=light\] \.hubaish-community-primary[\s\S]*?color:#062C1E!important/);
  const ux = read("www/assets/ux-polish.css");
  assert.match(ux, /html\[data-theme=light\] \.ux-tab-button\.is-active[\s\S]*?color:#062C1E!important/);
  const communityCss = read("www/assets/community-services.css");
  assert.match(communityCss, /html\[data-theme=light\] \.hubaish-community-primary[\s\S]*?color:#062C1E!important/);
});
test("UX theme aliases follow the app surface and readable text tokens", () => {
  const ux = read("www/ux-polish.css");
  assert.match(ux, /--ux-ink:var\(--text-primary,var\(--text,#202a37\)\)/);
  assert.match(ux, /--ux-surface:var\(--surface,#fff\)/);
  assert.match(ux, /\.ux-system-row\{[^}]*background:var\(--ux-surface\)/);
  assert.match(ux, /\.ux-commodity-details\{[^}]*background:color-mix\(in srgb,var\(--ux-surface\)/);
});

test("Arabic headings and evidence cards preserve connected shaping without tracking", () => {
  assert.match(styles, /html\[dir=rtl\][\s\S]*letter-spacing\s*:\s*0(?:px)?\s*!important/i);
  assert.match(styles, /font-feature-settings\s*:\s*["']liga["']\s+1\s*,\s*["']calt["']\s+1/i);
});

test("one floating Speed Dial owns the assistant and tools actions while return navigation stays separate", () => {
  const account = read("www/account.js");
  const dashboard = read("www/home-dashboard.js");
  assert.match(account, /wrap\.id='hubaishQuickFabWrap'/);
  assert.match(account, /dataset\.speedDialAction/);
  assert.doesNotMatch(app, /wrap\.id = 'aiFabWrap'/);
  assert.match(dashboard, /appHeader.*append\(returnButton\)/);
  assert.match(read("www/account.css"), /\.hubaish-quick-fab-wrap\{position:fixed/);
});

test("every broken image receives a safe local fallback without an HTML sink", () => {
  assert.match(app, /initGlobalBrokenImageFallback/);
  assert.match(app, /hubaish-image-fallback/);
  assert.doesNotMatch(app, /innerHTML\s*=/);
});

test("administrator evidence and URL fields use Arabic labels and LTR entry direction", () => {
  assert.match(html, /id="cloudEvidenceLevel"[^>]*><option value="primary_text">نص أولي \/ مرجع تاريخي<\/option>/);
  assert.match(html, /<option value="local_source">مصدر محلي<\/option>/);
  assert.match(html, /<option value="oral_history">رواية شفوية<\/option>/);
  for (const tag of html.match(/<input\b[^>]*type="url"[^>]*>/g) || []) assert.match(tag, /\bdir="ltr"/);
  for (const tag of html.match(/<input\b[^>]*type="tel"[^>]*>/g) || []) assert.match(tag, /\bdir="ltr"/);
  assert.match(html, /id="cloudSocialPlatform"/);
  assert.match(html, /<option value="facebook">فيسبوك<\/option>/);
  assert.match(html, /<option value="telegram">تيليجرام<\/option>/);
  assert.match(html, /id="cloudLinkPlacement"/);
});

test("client update feed deduplicates both repeated IDs and repeated update keys", () => {
  assert.match(notifications, /function deduplicateUpdates/);
  assert.match(notifications, /deduplicateUpdates\(incoming\)/);
});

test("the two requested Arabic copy corrections are applied to dynamic content", () => {
  assert.match(app, /بحماية مالية/g);
  assert.match(app, /بيانات كونية/g);
  assert.match(app, /بحماية مائية/);
  assert.match(app, /أنظمة الحماية/);
  assert.match(app, /بيانات مكانية وإنسانية مشتقة/);
});

test("services portal declares the agreed categories and five evidence tiers", () => {
  const services = read("www/services.js");
  const seed = JSON.parse(read("www/data/services.json"));
  for (const category of ["health", "education", "food", "shopping", "maintenance", "transport", "agriculture_water", "finance", "public_services"]) {
    assert.ok(services.includes(category), "missing service category " + category);
    assert.ok(seed.categories.some(item => item.id === category), "missing seed category " + category);
  }
  for (const tier of ["official_data", "historical_ref", "dated_project", "public_map", "unverified"]) {
    assert.ok(services.includes(tier), "missing evidence tier " + tier);
    assert.ok(seed.evidenceTiers.some(item => item.id === tier), "missing seed evidence tier " + tier);
  }
  assert.match(html, /id="hubaishServicesPanel"/);
  assert.match(html, /id="serviceContributionForm"/);
});

test("service submissions are stored pending and never returned by the public feed before approval", () => {
  assert.match(worker, /"service"/);
  assert.match(worker, /serviceCategory/);
  assert.match(worker, /evidenceTier/);
  assert.match(worker, /status:"pending"/);
  assert.match(worker, /value\.status==="approved"/);
  assert.match(worker, /path==="\/review\/community-submissions"/);
});

test("quick image upload supports bitmap, FileReader/Image fallback and small original uploads", () => {
  const cms = read("www/github-cms.js");
  assert.match(cms, /createImageBitmap/);
  assert.match(cms, /readQuickImageDataUrl/);
  assert.match(cms, /loadQuickImageElement/);
  assert.match(cms, /new Image\(\)/);
  assert.match(cms, /originalUpload:true/);
  assert.match(cms, /380\*1024/);
  assert.match(worker, /encodedLength>maxEncoded/);
  assert.match(worker, /mediaBytes=Uint8Array\.from\(atob\(match\[2\]\)/);
  assert.match(worker, /env\.MEDIA_BUCKET\.put\(storagePath,mediaBytes/);
  assert.match(cms, /تم تجاوز المعالجة المحلية للصورة الصغيرة/);
});

test("service consent inputs are wrapped in single touch labels and stay isolated from other form fields", () => {
  const serviceStyles = read("www/services.css");
  const publishStart = html.indexOf('<label id="servicePublishConsentLabel" class="service-consent-label">');
  const publishInput = html.indexOf('<input id="servicePublishConsent" type="checkbox" required>', publishStart);
  const publishEnd = html.indexOf('</label>', publishStart);
  const contactStart = html.indexOf('<label id="servicePublicContactLabel" class="service-consent-label">');
  const contactInput = html.indexOf('<input id="servicePublicContact" type="checkbox">', contactStart);
  const contactEnd = html.indexOf('</label>', contactStart);
  assert.ok(publishStart >= 0 && publishInput > publishStart && publishEnd > publishInput);
  assert.ok(contactStart >= 0 && contactInput > contactStart && contactEnd > contactInput);
  assert.ok(serviceStyles.includes('.service-contribution-form>.service-consent>.service-consent-label'));
  assert.ok(serviceStyles.includes('touch-action:manipulation'));
  assert.ok(!serviceStyles.includes('z-index:9999!important'));
});

test("service forms use Arabic inline validation instead of browser-native validation popovers", () => {
  const services = read("www/services.js");
  const serviceStyles = read("www/services.css");
  assert.match(html, /<form id="serviceContributionForm"[^>]*novalidate/);
  assert.match(services, /function setFieldError/);
  assert.match(services, /aria-invalid/);
  assert.match(services, /validate\('servicePublishConsent'/);
  assert.doesNotMatch(services, /publishConsentControl\?\.addEventListener\('click'/);
  assert.match(serviceStyles, /-webkit-appearance\s*:\s*checkbox/i);
  assert.match(services, /service-field-error/);
  assert.match(serviceStyles, /\.service-field-error/);
});

test("OCHA Admin 2 map contains the exact Hobeish feature and no invented point markers", () => {
  const geo = JSON.parse(read("www/data/hubaish-boundaries.geojson"));
  assert.equal(geo.type, "FeatureCollection");
  const hubeish = geo.features.filter(feature => (feature.properties?.adm2_srcid || feature.properties?.adm2_pcode) === "YE1108");
  assert.equal(hubeish.length, 1);
  assert.ok(["Polygon", "MultiPolygon"].includes(hubeish[0].geometry?.type));
  assert.match(geo.metadata?.dataset_url || "", /data\.humdata\.org\/dataset\/cod-ab-yem/);
  assert.match(geo.metadata?.license || "", /CC BY/i);
  const services = read("www/services.js");
  assert.match(services, /adm2_srcid\s*\|\|\s*feature\.properties\?\.adm2_pcode/);
  assert.equal(services, read("www/assets/services.js"), "the offline services mirror must stay byte-identical");
  assert.doesNotMatch(services, /new mapboxgl\.Marker/i);
});

test("seeded health facilities have source URLs, coordinates and a verified Hubaish Admin-2 assignment", () => {
  const seed = JSON.parse(read("www/data/services.json"));
  const geo = JSON.parse(read("www/data/hubaish-boundaries.geojson"));
  assert.equal(seed.services.length, 10);
  const expected = new Map([
    ["wb-ehcp-hobeish-district-center-hc-2022", [14.137790, 44.097560]],
    ["geonames-7447548-markaz-sihhi-hubaysh", [14.10536, 44.09529]],
    ["geonames-7448590-wahdah-sihhiyah-suq-ar-rubu", [14.05878, 44.09884]],
    ["geonames-7448587-wahdah-sihhiyah-milkan", [14.02672, 44.04491]]
  ]);
  const hobeish = geo.features.find(feature => (feature.properties?.adm2_srcid || feature.properties?.adm2_pcode) === "YE1108");
  assert.ok(hobeish);
  const mappedFacilities = seed.services.filter(item => Number.isFinite(item.latitude));
  assert.equal(mappedFacilities.length, 4);
  for (const facility of mappedFacilities) {
    assert.ok(expected.has(facility.id));
    assert.equal(facility.serviceCategory, "health");
    assert.equal(facility.operatingStatus, "unknown");
    assert.match(facility.sourceUrl, /^https:\/\//);
    assert.match(facility.body, /لا يؤكد|لا يثبت/);
    assert.deepEqual([facility.latitude, facility.longitude], expected.get(facility.id));
  }
  for (const id of ["health-jaafara-2025","saeed-medical-2024","dhulmah-health-2026","aisha-school-2026","zawahi-school-historical","wuhaza-historical-centre"]) {
    const item = seed.services.find(row => row.id === id);
    assert.ok(item, "missing sourced entry " + id);
    assert.ok(item.source);
    assert.match(item.body, /لا يؤكد|لا يثبت|لا تثبت|ولا تثبت|ليس دليلاً|ليس سجلاً/);
    assert.notEqual(item.operatingStatus, "current");
  }
  assert.equal(seed.services.filter(item => item.evidenceTier === "dated_project").length, 5);
  assert.equal(seed.services.filter(item => item.evidenceTier === "historical_ref").length, 2);
  assert.equal(seed.services.filter(item => item.serviceCategory === "health").length, 7);
  assert.equal(seed.services.filter(item => item.serviceCategory === "education").length, 3);
  assert.equal(seed.services.filter(item => item.evidenceTier === "public_map").length, 3);
  assert.match(read("www/services.js"), /pointInHubaishGeometry/);
  assert.match(read("www/services.js"), /service-map-facility-point/);
});

test("the public app release identity is 1.0.428 / versionCode 446", () => {
  assert.equal(release, "1.0.428");
  assert.match(html, /application-release" content="1\.0\.428"/);
  assert.match(html, /application-version-code" content="446"/);
  assert.match(html, /data-build="446" data-version-name="1[.]0[.]428"/);
});


test("community cached weather and daily cards stay non-blocking on small screens", () => {
  const js = read("www/community.js");
  const css = read("www/community.css");
  const html = read("www/index.html");
  assert.doesNotMatch(js, /api\.open-meteo\.com|WEATHER_URL/);
  assert.doesNotMatch(js, /خدمة الطقس مؤجلة حتى اعتماد مصدر موثق/);
  assert.match(js, /document\.querySelectorAll\('\.community-weather'\)/);
  assert.doesNotMatch(html, /class="community-weather"/);
  assert.match(html, /class="[^"]*weather-card/);
  assert.match(js, /hubaish\.community\.weather\.v1/);
  assert.match(js, /لا توجد حالياً صيدليات أو مرافق صحية معتمدة في الدليل/);
  assert.match(js, /رقم التواصل للعامة/);
  assert.match(css, /grid-template-columns:minmax\(0,1fr\)/);
  assert.match(css, /@media\(max-width:420px\)/);
});

test("home contains live community hooks and private lost-found form controls", () => {
  const home = read("www/index.html");
  const community = read("www/community.js");
  const serviceWorker = read("www/sw.js");
  assert.match(home, /id="communityRatesList"/);
  assert.match(home, /id="communityBulletinsList"/);
  assert.match(home, /data-community-action="health"/);
  assert.match(home, /id="communityLostForm"/);
  assert.match(community, /publicContact:false/);
  assert.match(community, /\/api\/lost-found/);
  assert.match(serviceWorker, /community\.js/);
  assert.match(serviceWorker, /community\.css/);
});

test("admin daily-rate and bulletin forms are connected to protected Worker routes", () => {
  const admin = read("www/github-cms.js");
  const community = read("www/community.js");
  const workerSource = read("cloudflare-worker/worker.js");
  assert.ok(html.includes('id="communityBulletinForm"'));
  assert.ok(html.includes('id="dailyRatesAdminForm"'));
  assert.ok(admin.includes("workerRequest('/admin/bulletins'"));
  assert.ok(admin.includes("workerRequest('/admin/daily-rates'"));
  assert.ok(admin.includes("workerUser?.role!=='super_admin'"));
  assert.ok(community.includes("window.HubaishCommunityRefresh=refresh"));
  assert.ok(workerSource.includes("[...merged.values()].slice(-30)"));
});


test("lifecycle manager suspends polling timers and ignores stale geolocation callbacks in the background", () => {
  const lifecycle = read("www/lifecycle.js");
  const androidPatch = read("scripts/patch-android-config.py");
  const lifecycleScript = html.indexOf('<script src="./lifecycle.js" defer></script>');
  const splashScript = html.indexOf('<script src="./splash.js" defer></script>');
  assert.ok(lifecycleScript >= 0 && lifecycleScript < splashScript, "lifecycle guard must load before the existing splash and app scripts");
  assert.match(lifecycle, /document\.addEventListener\('visibilitychange'/);
  assert.match(lifecycle, /appStateChange/);
  assert.match(lifecycle, /window\.setInterval\s*=/);
  assert.match(lifecycle, /window\.clearInterval\s*=/);
  assert.match(lifecycle, /locationGeneration/);
  assert.match(lifecycle, /originalClearWatch/);
  assert.match(lifecycle, /unhandledrejection/);
  assert.match(lifecycle, /window\.onerror\s*=/);
  assert.match(androidPatch, /onRenderProcessGone/);
  assert.match(androidPatch, /addWebViewListener/);
  assert.match(androidPatch, /notifyHubaishWebAppState/);
  assert.ok(!androidPatch.includes("@Override\\n    @Override"));
});

test("services layout keeps panels and the OCHA map inside narrow mobile viewports", () => {
  const servicesStyles = read("www/services.css");
  assert.match(servicesStyles, /#hubaishServicesPanel[\s\S]*min-width:\s*0/);
  assert.match(servicesStyles, /#hubaishServicesPanel[\s\S]*overflow-x:\s*clip/);
  assert.match(servicesStyles, /#hubaishServicesPanel \.service-filter-row[\s\S]*overflow-x:\s*auto/);
  assert.match(servicesStyles, /#hubaishServicesPanel \.service-map-host svg[\s\S]*max-width:\s*100%/);
});


test("the More tab Arabic section heading explicitly disables character tracking", () => {
  assert.ok(styles.includes('html[dir=rtl] #view-more .section-title'));
  assert.ok(styles.includes('letter-spacing: 0px !important;'));
  assert.ok(styles.includes('font-feature-settings: "liga" 1, "calt" 1;'));
});


test("Speed Dial preserves inertial fade and stays visible while its menu is open", () => {
  const account = read("www/account.js");
  const css = read("www/account.css");
  assert.match(account, /controls\(\)\.forEach\(node=>node\.classList\.add\('is-scroll-hidden'\)\)/);
  assert.match(account, /window\.setTimeout\(revealFloatingControls,760\)/);
  assert.match(account, /if\(\$\('#hubaishQuickFabWrap'\)\?\.classList\.contains\('is-open'\)\)return/);
  assert.match(css, /\.hubaish-quick-fab-wrap\.is-scroll-hidden\{[^}]*visibility:hidden/);
  assert.match(css, /\.hubaish-quick-fab-wrap\.is-open \.hubaish-speed-dial-backdrop/);
});


test("community routes are tested in PR isolation and rechecked against production only after deployment", () => {
  assert.doesNotMatch(html, /connect-src[^"]*https:\/\/api\.open-meteo\.com/);
  const audit = read("scripts/audit-runtime.mjs");
  const workerTests = read("cloudflare-worker/admin-index.test.mjs");
  const runtimeAudit = read("scripts/audit-runtime.mjs");
  const adminCms = read("www/github-cms.js");
  const deployment = read(".github/workflows/deploy-cloudflare-worker.yml");
  assert.doesNotMatch(audit, /api\.open-meteo\.com/);

  const productionProbeBlock = audit.match(/const workerChecks = await Promise\.all\(\[([\s\S]*?)\]\);/);
  assert.ok(productionProbeBlock, "runtime audit must declare bounded production health probes");
  const productionPaths = [...productionProbeBlock[1].matchAll(/checkWorker\(['"]([^'"]+)['"]\)/g)]
    .map(match => match[1]);
  assert.deepEqual(productionPaths, ['/health', '/api/status', '/api/live-content'],
    "pre-merge runtime checks must not call APIs that are introduced by this PR");

  for (const path of ["/api/daily-rates", "/api/bulletins", "/api/services", "/api/marketplace", "/api/lost-found", "/api/jobs", "/api/job-seekers"]) {
    assert.ok(workerTests.includes(path), "Worker unit tests must exercise " + path);
    assert.ok(deployment.includes(path), "post-deploy production verification must exercise " + path);
    assert.doesNotMatch(productionProbeBlock[1], new RegExp(path.replaceAll("/", "\\/")),
      "unreleased endpoint must not be probed on production before deploy: " + path);
  }
  assert.ok(audit.includes("https://baraagpt6-droid.github.io"));
  assert.ok(audit.includes("access-control-allow-origin"));
  assert.ok(audit.includes("intentionalMissingImage"));
});

test("Android release workflow reapplies the official adaptive icon after Capacitor overwrites launcher resources", () => {
  const workflow = read(".github/workflows/build-and-deploy.yml");
  const capacitorAssets = workflow.indexOf("npx capacitor-assets generate --android");
  const capacitorSync = workflow.indexOf("npx cap sync android");
  const androidPatch = workflow.indexOf("python3 scripts/patch-android-config.py", capacitorSync);
  const officialIcons = workflow.indexOf("python3 scripts/apply-android-icons.py", androidPatch);
  const build = workflow.indexOf("id: apk", officialIcons);

  assert.ok(capacitorAssets >= 0, "native Capacitor assets must be generated");
  assert.ok(capacitorSync > capacitorAssets, "Capacitor must sync after native asset generation");
  assert.ok(androidPatch > capacitorSync, "the native project patch follows Capacitor sync");
  assert.ok(officialIcons > androidPatch, "official Hubaish adaptive layers must overwrite generic launcher assets");
  assert.ok(build > officialIcons, "the APK and AAB must build only after the official icon layers are restored");
});

test("GitHub Pages exports OCHA boundaries with the supported Python 3.12 Shapely wheel", () => {
  const pagesWorkflow = read(".github/workflows/build-and-deploy.yml");
  const iconGeneration = pagesWorkflow.indexOf("python3 scripts/generate-icons.py");
  const pythonSetup = pagesWorkflow.indexOf("uses: actions/setup-python@v6");
  const shapelyInstall = pagesWorkflow.indexOf("python -m pip install --disable-pip-version-check --no-warn-script-location shapely==2.0.7");
  const boundaryExport = pagesWorkflow.indexOf("python3 scripts/export-hubaish-boundary.py --output www/data");

  assert.ok(iconGeneration >= 0, "PWA icon generation remains part of the Pages build");
  assert.ok(pythonSetup > iconGeneration, "set up Python after the system-Python icon generator");
  assert.ok(shapelyInstall > pythonSetup, "Shapely must install under the explicitly selected interpreter");
  assert.ok(boundaryExport > shapelyInstall, "the OCHA exporter must use the interpreter with Shapely installed");

  const setupBlock = pagesWorkflow.slice(pythonSetup, shapelyInstall);
  assert.match(setupBlock, /python-version:\s*[\x27"]3\.12[\x27"]/);
  assert.match(setupBlock, /uses:\s*actions\/setup-python@v6/);
});


test("flagship home shortcuts cover the twelve core community destinations", () => {
  const actions = [
    "health", "education", "exchange", "driver", "artisan", "jobs",
    "families", "market", "lost", "shops", "districts", "map"
  ];
  for (const action of actions) {
    assert.match(html, new RegExp('data-community-action="' + action + '"'));
  }
  assert.match(html, /id="hubaishJobsPanel"/);
  assert.match(html, /id="jobListingForm"/);
  assert.match(html, /id="jobSeekerForm"/);
});

test("community jobs use moderated Worker endpoints and consent-controlled contact fields", () => {
  const jobs = read("www/jobs.js");
  const workerSource = read("cloudflare-worker/worker.js");
  const serviceWorker = read("www/sw.js");
  const flagshipStyles = read("www/flagship.css");
  assert.match(workerSource, /"\/api\/jobs":"job"/);
  assert.match(workerSource, /"\/api\/job-seekers":"candidate"/);
  assert.match(workerSource, /jobRegion/);
  assert.match(workerSource, /jobCategory/);
  assert.match(jobs, /'\/api\/jobs'/);
  assert.match(jobs, /'\/api\/job-seekers'/);
  assert.match(jobs, /fetchJson\(route/);
  assert.match(jobs, /publicContact/);
  assert.match(jobs, /publishConsent:\s*data\.get\('publishConsent'\)\s*===\s*'on'/);
  assert.doesNotMatch(jobs, /innerHTML\s*=/);
  const app = read("www/app.js");
  assert.match(app, /moveToMainView\('#hubaishJobsPanel'\s*,\s*'servicesContent'\)/);
  assert.match(app, /moveToMainView\('#hubaishServicesPanel'\s*,\s*'servicesContent'\)/);
  assert.match(serviceWorker, /jobs\.js/);
  assert.match(serviceWorker, /market\.js/);
  assert.match(serviceWorker, /market\.css/);
  assert.match(serviceWorker, /life-hub\.css/);
  assert.match(serviceWorker, /flagship\.css/);
  assert.match(flagshipStyles, /html\[data-theme="light"\] \.brand-text strong/);
  assert.match(flagshipStyles, /html\[data-theme="dark"\] \.brand-text strong/);
});

test("nearest health shortcut stays inside the app and never redirects to external search", () => {
  const community = read("www/community.js");
  assert.match(community, /name==='health'\|\|name==='pharmacy'/);
  assert.match(community, /HubaishUXOpenServices\?\.\('facilities'\)/);
  assert.match(community, /showNearby\('health'\)/);
  assert.match(community, /communityNearbyUseLocation/);
  assert.match(community, /communityNearbyOpenMap/);
  assert.doesNotMatch(community, /function openMapSearch/);
  assert.doesNotMatch(community, /openMapSearch\('صيدلية'\)/);
});


test("mobile home branding uses one global castle header and removes duplicate controls", () => {
  const mobileShell = read("www/mobile-shell.css");
  const headerStart = html.indexOf('<header id="appHeader" class="app-header"');
  const headerEnd = html.indexOf("</header>", headerStart);
  assert.doesNotMatch(html, /<header class="topbar">/);
  assert.ok(headerStart >= 0 && headerEnd > headerStart);
  const header = html.slice(headerStart, headerEnd);
  assert.match(header, /data-i18n="appName">دليل حبيش الذكي<\/h1>/);
  assert.match(header, /data-i18n="appSub">خدمات • تراث • مجتمع<\/p>/);
  assert.match(header, /class="app-header-logo"[^>]+src="\.\/assets\/images\/ali-ahmad-qasim\/hubaish-new-logo\.webp"/);
  assert.match(mobileShell, /\.app-header-logo\s*\{[^}]*object-fit:\s*contain/);
  assert.doesNotMatch(html, /class="home-brand-heading"/);
  assert.doesNotMatch(html, /id="appQuickSettings"/);
  for (const id of ["updatesBell","favOpenBtn","languagePickerButton","themeToggleBtn"]) {
    assert.ok(header.includes(`id="${id}"`), `global header must contain ${id}`);
  }
  assert.match(read("www/splash.js"), /hubaish:splashhidden/);
});


test("More keeps the requested guide, community and app-management entry groups", () => {
  const app = read("www/app.js");
  assert.ok(app.includes("const defs=[['assistant','moreAssistant'],['explore','moreExplore'],['gallery','moreGallery'],['contribute','moreContribute'],['settings','moreSettings'],['offline','moreOffline'],['admin','moreAdmin']]"));
  assert.ok(app.includes("move('#flagshipOverviewTitle',pane('explore'),'section')"));
  assert.ok(app.includes("move('#assistantMoreTitle',pane('assistant'),'article')"));
  assert.ok(app.includes("move('.reading-settings',pane('settings'))"));
  assert.ok(app.includes("const valid=['gallery','assistant','explore','contribute','admin','settings','offline'];"));
  assert.ok(app.includes("{id:'guide',items:['assistant','explore','gallery']}"));
  assert.ok(app.includes("{id:'app',items:['settings','offline','admin']}"));
  assert.ok(app.includes("refreshAdminConnection"));
});

test("runtime audit switches legacy sections through the five-tab navigation adapter", () => {
  const audit = read("scripts/audit-runtime.mjs");
  assert.ok(audit.includes("window.HubaishNavigateToTab(tab)"),
    "legacy history/place/district checks must use the five-tab navigation adapter");
  assert.ok(!audit.includes("document.querySelector('.nav-btn[data-tab=\"'+tab+'\"]').click()"),
    "runtime audit must not click legacy tabs that are no longer rendered as navigation buttons");
});

test("primary navigation exposes exactly five life-centred destinations", () => {
  const nav = [...html.matchAll(/<button class="nav-btn(?: active)?" data-tab="([^"]+)"/g)]
    .map(match => match[1]);
  assert.deepEqual(nav, ["home", "heritage", "market", "services", "more"]);
  for (const id of ["view-heritage", "view-market", "view-services"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
});

test("feature layer uses the explicit core state bridge", () => {
  assert.match(app, /window\.HubaishGetAppState\s*=\s*\(\)\s*=>\s*state/);
  assert.match(app, /window\.HubaishSetAppState\s*=\s*value\s*=>/);
  const features = read("www/features.js");
  assert.match(features, /const emptyAppState = \(\) =>/);
  assert.match(features, /let state = window\.HubaishGetAppState\?\.\(\) \|\| emptyAppState\(\)/);
  assert.match(features, /function renderPeople\(\).*HubaishGetAppState/);
  assert.match(features, /state=window\.HubaishGetAppState\?\.\(\)\|\|state/);
  assert.match(features, /state\?\.lang\|\|document\.documentElement\.lang\|\|'AR'/);
  assert.match(features, /state=window\.HubaishSetAppState\?\.\(normalized\)\|\|normalized/);
});

test("legacy deep links resolve into the heritage tab before saved state hydration", () => {
  assert.match(app, /const LEGACY_TAB_MAP\s*=\s*Object\.freeze\(\{[^}]*history:\s*['"]heritage['"][^}]*places:\s*['"]heritage['"][^}]*uzal:\s*['"]heritage['"]/);
  assert.ok(app.indexOf("const LEGACY_TAB_MAP") < app.indexOf("let state = loadState()"), "legacy maps must be initialized before normalizeState is called during startup");
  assert.match(app, /function switchHeritagePane\(/);
  assert.match(app, /function initFiveTabArchitecture\(/);
  const initBlock = app.slice(app.indexOf('function init() {'), app.indexOf('function localizeHomeStaticContent()'));
  assert.ok(initBlock.indexOf('initFloatingAssistant();') < initBlock.indexOf('initFiveTabArchitecture();'), 'the assistant quick-question helper must initialize before DOM relocation');
  assert.match(app, /if \(legacyPane\) state\.heritagePane = legacyPane/);
  const notifications = read("www/notifications.js");
  assert.match(notifications, /const legacyPane=\{history:'history',places:'places',uzal:'districts'\}\[tab\]/);
  assert.match(notifications, /HubaishSetHeritagePane\?\.\(legacyPane\)/);
});

test("marketplace directory displays only public approved Worker records using safe DOM nodes", () => {
  const market = read("www/market.js");
  assert.match(market, /API_PATH\s*=\s*['"]\/api\/marketplace['"]/);
  assert.match(market, /hubaish-cms\.baraagpt6\.workers\.dev/);
  assert.match(market, /submissions/);
  assert.match(market, /contactPublicValue/);
  assert.match(market, /createElement/);
  assert.doesNotMatch(market, /innerHTML\s*=/);
  assert.match(market, /normalizeArabic/);
  assert.match(market, /function bindSubmissionForm/);
  assert.ok(market.includes('WORKER + API_PATH'));
  assert.match(market, /method: 'POST'/);
  const knowledge = read("www/knowledge.js");
  assert.equal(knowledge.includes("bindForm('marketListingForm'"), false,
    "market listings must not use the legacy knowledge.js submission handler");
  assert.equal(knowledge.includes("if(type==='marketplace')"), false);
  assert.match(html, /id="marketDirectory"/);
  assert.match(html, /id="marketListingForm"/);
  assert.match(html, /name="location" maxlength="120" required autocomplete="off"/);
  const marketForm = html.match(/<form id="marketListingForm"[\s\S]*?<\/form>/)?.[0] || "";
  assert.equal([...marketForm.matchAll(/name="location"/g)].length, 1, "market listing must show exactly one locality field");
  assert.match(read("www/sw.js"), /market\.js/);
});

test("service contribution CTA does not steal focus from the open UX drawer", () => {
  const lifeTools = read("www/life-tools.js");
  const guard = lifeTools.indexOf("if (form?.closest('dialog.ux-drawer[open]')) return;");
  const scroll = lifeTools.indexOf("form?.scrollIntoView({ behavior: 'smooth', block: 'center' });");
  const focus = lifeTools.indexOf("$('serviceName')?.focus({ preventScroll: true });");
  assert.ok(guard >= 0 && guard < scroll && guard < focus,
    "the legacy focus helper must stop when the UX drawer owns the service form");
  assert.match(lifeTools,/if \(!document\.querySelector\('#view-services\.active'\)\)/);
});

test("service form keeps a stable touch target while the card is active", () => {
  const serviceStyles = read("www/services.css");
  assert.match(serviceStyles, /\.service-contribution-status\{[^}]*pointer-events:none/);
  assert.match(serviceStyles, /\.service-contribution-form>button\[type=submit\]\{[^}]*z-index:1/);
  assert.match(serviceStyles, /\.service-contribution-status:empty\{display:none\}/);
  assert.match(serviceStyles, /#hubaishServicesPanel\.item-card:active\s*\{\s*transform:\s*none\s*!important/);
  assert.equal(serviceStyles, read("www/assets/services.css"),
    "www/services.css and its Android/PWA mirror must stay byte-identical");
});

test("jobs, services and lost-and-found live in the Services destination", () => {
  assert.match(html, /id="view-services"[\s\S]*id="servicesContent"/);
  assert.match(app, /moveToMainView\('#hubaishJobsPanel'\s*,\s*'servicesContent'\)/);
  assert.match(app, /moveToMainView\('#hubaishServicesPanel'\s*,\s*'servicesContent'\)/);
  assert.match(app, /moveToMainView\('#communityLostFormCard'\s*,\s*'communityLostHub'\)/);
});

test("nearby health sheet is detached from hidden navigation views before opening", () => {
  const upgrades = read("www/experience-upgrades.js");
  const community = read("www/community.js");
  const flagship = read("www/flagship.css");
  assert.match(upgrades, /const nearbyPanel = \$\('#communityNearbyPanel',home\)/);
  assert.match(upgrades, /if \(nearbyPanel\) document\.body\.append\(nearbyPanel\)/);
  assert.match(community, /HubaishNavigateToTab\?\.\('services'\)[\s\S]*HubaishUXOpenServices\?\.\('facilities'\);showNearby\('health'\)/);
  assert.match(flagship, /\.community-nearby-panel:not\(\[hidden\]\)\s*\{\s*position:\s*fixed/);
});

test("floating assistant reserves safe space above the bottom navigation", () => {
  const styles = read("www/styles.css");
  const flagship = read("www/flagship.css");
  assert.match(styles, /\.ai-fab-wrap\{bottom:calc\(100px \+ env\(safe-area-inset-bottom,0px\)\)!important\}/);
  assert.match(flagship, /bottom: calc\(100px \+ env\(safe-area-inset-bottom,0px\)\) !important/);
});

test("runtime audit fixtures cover the open jobs and exchange rates reads", () => {
  const audit = read("scripts/audit-runtime.mjs");
  const jobs = read("www/jobs.js");
  const tools = read("www/life-tools.js");
  assert.ok(jobs.includes("fetchJson('/api/open-jobs')"), "Jobs module must request the open jobs feed");
  assert.ok(audit.includes("'/api/open-jobs': { status: 'ok', items: [], updatedAt: null }"),
    "Playwright must mock the open jobs Worker read instead of sending it to an external endpoint");
  assert.ok(tools.includes("DATA_WORKER + '/api/exchange-rates'") && tools.includes("fetchJSON(url,{cache:'no-store'},5000)"), "Life tools must request the cached Worker exchange rates endpoint with a five-second refresh timeout");
  assert.ok(audit.includes("window.__hubaishExchangeRateFixtureRequests = 0") &&
    audit.includes("requestUrl.pathname === '/api/exchange-rates'") &&
    audit.includes("new Response(JSON.stringify(exchangeRateFixture)"),
    "Playwright must intercept local exchange rates before Service Worker fetch handling");
});

test("gallery photos and videos use one branded in-app Lightbox with native media controls", () => {
  assert.ok(gallery.includes("button.addEventListener('click',()=>openAt(i))"),
    "all gallery cards must open the same in-app Lightbox");
  assert.doesNotMatch(gallery, /window\.GLightbox/);
  assert.ok(gallery.includes("video.controls=true;video.playsInline=true;video.preload='metadata'"),
    "the internal video player must expose native controls and inline playback");
  assert.ok(gallery.includes("history.pushState") && gallery.includes("popstate") && gallery.includes("history.back()"),
    "the viewer must close through Android/browser back navigation");
  assert.ok(gallery.includes("heritage-lightbox-info") && gallery.includes("heritage-lightbox-close"),
    "the viewer must include the metadata card and accessible close target");
});

test("gallery photo runtime audit checks the branded Lightbox, safe-area close and both themes", () => {
  const audit = read("scripts/audit-runtime.mjs");
  assert.ok(audit.includes(".heritage-lightbox:not([hidden])"), "Playwright must open the internal viewer for the verified QA photo");
  assert.ok(audit.includes(".heritage-lightbox-info"), "Playwright must inspect the explanatory metadata card");
  assert.ok(audit.includes(".heritage-lightbox-close"), "Playwright must exercise the visible close button");
  assert.ok(audit.includes("history.back()"), "Playwright must exercise Android/browser back navigation");
  assert.ok(audit.includes("Escape closes the in-app viewer"), "Playwright must exercise Escape");
  assert.ok(audit.includes(".heritage-lightbox-watermark"), "the in-app viewer must retain the archive watermark");
  assert.ok(audit.includes("lightPageBackground") && audit.includes("darkPageBackground"),
    "the runtime test must verify both app themes");
});

test("More preserves complete gallery, assistant, admin and settings page content", () => {
  assert.match(app, /const defs=\[\['assistant','moreAssistant'\],\['explore','moreExplore'\],\['gallery','moreGallery'\],\['contribute','moreContribute'\],\['settings','moreSettings'\],\['offline','moreOffline'\],\['admin','moreAdmin'\]\]/);
  assert.match(app, /move\('#assistantMoreTitle',pane\('assistant'\),'article'\)/);
  assert.match(app, /move\('.reading-settings',pane\('settings'\)\)/);
});


test("district administration keeps current and historical sub-district counts separate", () => {
  const profile = JSON.parse(read("www/data/district-profile.json"));
  assert.equal(profile.subDistricts.length, 22);
  assert.equal(profile.administrativeCounts.currentReferenceListCount, 22);
  assert.equal(profile.administrativeCounts.historicalReferenceCount, 27);
  assert.match(profile.administrativeCounts.note, /لا تُدمج القائمتان/);
});

test("life tools expose compass, cached currency, commodity history, weather and prayer reference", () => {
  const html = read("www/index.html");
  const tools = read("www/life-tools.js");
  const styles = read("www/life-tools.css");
  for (const id of ["qiblaDial","qiblaStartButton","qiblaManualHeading","currencyAmount","currencyHistoryChart","commodityHistoryChart","weatherTemperature","prayerReferenceList"]) {
    assert.ok(html.includes('id="' + id + '"'), "missing UI element " + id);
  }
  for (const token of ["DeviceOrientationEvent","CACHE_RATES","Chart","Fuse","normalizeArabic","reportRecord"]) assert.ok(tools.includes(token), "missing behavior " + token);
  assert.match(html,/class="life-tool-card weather-card"/);
  assert.match(styles,/\.life-tool-card/);
  assert.match(tools,/HubaishKnowledge\?\.allRecords\?\.\(\)/);
  assert.match(tools,/hubaish:knowledge-ready/);
  assert.match(tools,/unified-search-result/);
  assert.match(tools,/recordType: 'district'/);
  assert.match(tools,/window\.HubaishNavigateToRecord/);
  assert.match(tools,/className = 'item-title'/);
  assert.match(app,/window\.HubaishNavigateToRecord = navigateToRecord/);
  assert.match(tools,/threshold: 0\.30/);
  assert.match(tools,/minMatchCharLength: 3/);
  assert.equal((tools.match(/filter\(item => item\.scope === 'hubaish_district'\)/g)||[]).length,2,'unified search must exclude uncertain and adjacent records from app state');
  assert.match(tools,/singleTokenScoreLimit = strictSingleToken \? 0\.24 : 1/,'short single-token searches must reject unrelated fuzzy matches');
  assert.match(tools,/\.replace\(\/ة\/g, 'ه'\)/,'Arabic normalization must equate ta marbuta and ha for local search');
  assert.match(tools,/function renderSearch\(query\)[\s\S]*host\.replaceChildren\(\)/,'each global query must clear stale cards before rendering fresh results');
  assert.match(tools,/input\.addEventListener\('input'[\s\S]*renderSearch\(input\.value\)/,'global search must rebuild results after every input change');
  assert.match(tools,/searchTimer = window\.setTimeout\(\(\) => renderSearch\(input\.value\), 60\)/,'global search must debounce input without keeping previous query results');
});

test("safe auto-published marketplace categories include household businesses and drivers", () => {
  const html = read("www/index.html");
  const market = read("www/market.js");
  const worker = read("cloudflare-worker/worker.js");
  for (const value of ["family","driver"]) {
    assert.match(html,new RegExp('option value="' + value + '"'));
    assert.ok(market.includes(value));
    assert.ok(worker.includes(value));
  }
  assert.match(market,/بطاقة رقمية QR/);
  assert.match(market,/إبلاغ/);
  assert.match(worker,/community-submit-dedupe:/);
  assert.match(worker,/maskPII/);
});




test("job gateway fallback shows dated vacancies and regional portals without inventing jobs", () => {
  const jobs = read("www/jobs.js");
  assert.ok(jobs.includes("VERIFIED_YEMEN_OPPORTUNITIES"));
  for (const deadline of ["2026-12-09", "2026-12-10"]) {
    assert.ok(jobs.includes(deadline), "keep current closing dates visible");
  }
  for (const url of [
    "https://humanitairejobs.org/ar/job/yemenhr-15463-construction-manager/",
    "https://humanitairejobs.org/en/job/yemenhr-15474-/",
        "https://www.unicef.org/yemen/job-opportunities",
    "https://www.bayt.com/en/saudi-arabia/jobs/",
    "https://portal.moi.gov.qa/careers/guest/home_home.do?request_locale=en",
    "https://www.bayt.com/en/international/jobs/",
    "https://www.upwork.com/freelance-jobs/remote/"
  ]) {
    assert.ok(jobs.includes(url), "missing verified job or regional portal " + url);
  }
  assert.ok(jobs.includes("function renderOpenJobs(payload)"));
  assert.ok(jobs.includes("JOB_PORTALS.forEach"));
  assert.ok(jobs.includes("T23:59:59+03:00"));
  assert.ok(jobs.includes("function openJobListingForm()"));
  assert.ok(html.includes('id="jobAddButton"'));
  assert.ok(jobs.includes("jobAddButton"));
  assert.ok(jobs.includes("renderOpenJobsState(null,true)"), "saved opportunities and portals render with a distinct refresh-failure state");
  assert.ok(!jobs.includes("innerHTML ="));
});

test("digital library is a first-class heritage pane with seven reader sections and licensed source art", () => {
  for (const id of [
    "hubaishDigitalLibrary", "heritageLibraryContent", "libraryCoverGrid",
    "libraryReader", "librarySearchInput", "libraryFontScale", "libraryFontIncrease",
    "libraryFontDecrease", "libraryLineSpacing", "libraryProgress", "libraryPrivacyCover",
    "libraryImpressionForm", "libraryImpressions", "libraryDistrictGrid", "bookStoreGrid",
    "bookBasketWhatsapp", "officialBookShelf"
  ]) assert.ok(html.includes('id="' + id + '"'), "missing library control " + id);

  const heritageStart = html.indexOf('id="view-heritage"');
  const marketStart = html.indexOf('id="view-market"');
  const heritageMarkup = html.slice(heritageStart, marketStart);
  assert.ok(heritageMarkup.includes('data-heritage-pane="library"'));
  assert.equal((heritageMarkup.match(/data-heritage-pane="/g) || []).length, 4,
    "heritage must expose four sub-tabs");
  assert.ok(heritageMarkup.includes('class="heritage-new-badge">جديد'));
  assert.ok(heritageMarkup.indexOf('id="heritageLibraryContent"') <
    heritageMarkup.indexOf('id="heritageHistoryContent"'));
  const moreStart = html.indexOf('id="view-more"');
  const servicesStart = html.indexOf('id="view-services"');
  assert.ok(!html.slice(moreStart, servicesStart).includes('id="hubaishDigitalLibrary"'),
    "the public library must not remain hidden under More");

  for (const section of [
    "landmarkRecords", "additionalMosques", "schools", "works", "people",
    "honorRoll", "families", "archives", "researchNotes"
  ]) assert.ok(library.includes(section), "reader must cover knowledge data " + section);
  assert.equal((library.match(/id: '(?:landmarks|schools|works|people|families|archives|research)'/g) || []).length, 7);
  assert.ok(library.includes("window.addEventListener('hubaish:knowledge-ready'"));
  assert.ok(knowledgeSource.includes("window.dispatchEvent(new CustomEvent('hubaish:knowledge-ready'))"));
  assert.ok(!library.includes("renderAuthorCard"));
  assert.ok(!html.includes('libraryAuthorCard'));
  assert.ok(library.includes("function renderOfficialShelf"));
  assert.ok(library.includes("function previewCover"));
  assert.ok(library.includes("function openReader"));
  assert.ok(library.includes("function updateProgress"));
  assert.ok(library.includes("function renderImpressions"));
  for (const image of [
    "book-memory-of-clouds.webp", "book-atlas-22.webp",
    "book-coffee-terraces.webp"
  ]) assert.ok(library.includes(image), "library must use the supplied artwork " + image);
  assert.ok(library.includes("mode: txt(item.bookMode || 'request'"));
  assert.ok(library.includes("'طلب نسخة'"));
  assert.ok(library.includes("let covered = false"), "the reader must be visible by default");
  assert.ok(library.includes("privacy(false);"), "reader privacy must start disabled");
  assert.ok(!library.includes("visibilitychange") && !library.includes("window.addEventListener('blur'"), "privacy curtain must not activate when the browser loses focus");
  assert.ok(libraryCss.includes("aspect-ratio:3/4"));
  assert.ok(!libraryCss.includes(".library-author-card-official"));
  assert.ok(!library.includes("innerHTML"), "reader must render source text with safe DOM nodes");
  assert.ok(sw.includes("'library.js'") && sw.includes("'library.css'") && sw.includes("'reliefweb.js'"));
  assert.ok(sw.includes("hubaish-guide-v1.0.428-446-self-healing-v145"));
});

test("home shortcut opens the fourth library sub-tab and daily spotlight prefers verified imagery with a sourced fallback", () => {
  assert.ok(html.includes('data-hero-tab="heritage" data-hero-pane="library"'));
  assert.ok(html.includes('class="hero-shortcut-badge">إصدارات حبيش</span>'));
  assert.ok(html.includes('data-hero-library-entry="catalog"'));
  assert.ok(app.includes("const targetId = entry === 'reader' ? 'libraryReader' : 'libraryCoverGrid'"));
  assert.ok(app.includes("target?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })"));
  assert.ok(app.includes("image_verified === true"));
  assert.ok(app.includes("/حصن|قلعة|جبل|وادي|جامع|مسجد|مدرجات|سد/"), "daily spotlight must prefer real local landmarks");
  assert.ok(app.includes("/مديرية حبيش|حبيش/"), "landmark source records without optional scope metadata must still be recognized as local");
  assert.ok(app.includes("image_source_url || item.source_url"));
  assert.ok(app.includes("window.addEventListener('hubaish:knowledge-ready', renderSpotlight)"));
  assert.ok(app.includes("function switchHeritagePane(key)"));
  assert.ok(app.includes("'library', 'history', 'places', 'districts'"));
});

test("home exposes one localized app share action with a native share and copy fallback", () => {
  const experience = read("www/experience-upgrades.js");
  const experienceCss = read("www/assets/experience-upgrades.css");
  const serviceWorker = read("www/sw.js");
  assert.ok(experience.includes("communityShare.dataset.homeShare = 'true'"));
  assert.ok(experience.includes("PLAY_URL = 'https://play.google.com/store/apps/details?id=com.hubaish.guide'"));
  assert.ok(experience.includes("navigator.share(payload)"));
  assert.ok(experience.includes("if(navigator.clipboard?.writeText)"));
  assert.ok(experience.includes("await navigator.clipboard.writeText(copyValue)"));
  assert.ok(experience.includes("document.execCommand('copy')"));
  for (const label of ["مشاركة التطبيق","Share the app","Uygulamayı paylaş","Partager l’application"]) {
    assert.ok(experience.includes(label), "missing localized app share label: " + label);
  }
  assert.ok(experienceCss.includes(".experience-home-share"));
  assert.ok(serviceWorker.includes("'experience-upgrades.js'"));
  assert.ok(serviceWorker.includes("'assets/experience-upgrades.css'"));
});

test("market shows official covers, one-touch sale and exchange filters, and working basket", () => {
  for (const id of [
    "officialBookShelf", "marketQuickBookSale", "marketQuickBookExchange", "marketAddBookButton"
  ]) assert.ok(html.includes('id="' + id + '"'), "missing market shortcut " + id);
  assert.ok(market.includes("book_sale: 'بيع كتب'"));
  assert.ok(market.includes("book_exchange: 'تبادل كتب'"));
  assert.ok(market.includes("function setBookFilter(category)"));
  assert.ok(market.includes("function openBookSubmissionForm()"));
  assert.ok(market.includes("marketQuickBookSale") && market.includes("marketQuickBookExchange"));
  assert.ok(market.includes("marketAddBookButton"));
  assert.ok(library.includes("COVERS.forEach(item =>"));
  assert.ok(library.includes("bookBasketCount"));
  assert.ok(library.includes("function renderOfficialShelf"));
  assert.ok(library.includes("addBook({"));
});

test("splash screen appears at every app entry and the current 1.0.428 / 446 identity is exposed", () => {
  const splash = read("www/splash.js");
  assert.ok(!splash.includes("hubaishIntroSeenSessionV3"));
  assert.match(splash, /welcomeHoldDuration\s*=\s*420/);
  assert.match(splash, /hubaish:hudhud-finalized/);
  assert.ok(splash.includes("params.has('intro-test')"));
  assert.equal(release, "1.0.428");
  assert.match(html, /application-version-code" content="446"/);
  assert.ok(!html.includes('versionCode="435"'));
  for (const path of [".publish-418", ".publish-420"]) {
    const marker = read(path);
    assert.ok(marker.length > 0, "protected existing publish marker remains present");
  }
});

test("free source integrations use the six-hour Worker cache and never call providers from browser UI", () => {
  const workerSource = read("cloudflare-worker/worker.js");
  const lifeToolsSource = read("www/life-tools.js");
  assert.ok(workerConfigIncludesCron(wrangler), "the Worker must declare its six-hour cron");
  const productionNamespace = wrangler.match(/^\[\[kv_namespaces\]\]\s*\n[\s\S]*?^\s*id\s*=\s*"([^"]+)"/m)?.[1];
  const previewNamespace = wrangler.match(/^\[\[previews\.kv_namespaces\]\]\s*\n[\s\S]*?^\s*id\s*=\s*"([^"]+)"/m)?.[1];
  assert.ok(productionNamespace, "the production Worker must retain its ADMINS namespace");
  assert.ok(previewNamespace, "Cloudflare previews must have a dedicated KV namespace");
  assert.notEqual(previewNamespace, productionNamespace, "preview KV must never point at production ADMINS");
  assert.match(wrangler, /^\[previews\.vars\]$/m, "Workers preview must declare its isolated vars block");
  for (const url of [
    "api.open-meteo.com",
    "api.aladhan.com",
    "api.reliefweb.int",
    "cdn.jsdelivr.net/npm/@fawazahmed0/currency-api"
  ]) assert.ok(workerSource.includes(url), "scheduled Worker integration must call " + url);
  for (const key of [
    "external:weather:v1",
    "external:prayer-times:v1",
    "external:exchange-rates:v1",
    "external:reliefweb:v1"
  ]) assert.ok(workerSource.includes(key), "Worker must cache a validated source snapshot " + key);
  assert.ok(workerSource.includes("async scheduled(event,env,ctx)"));
  assert.ok(workerSource.includes("ReliefWeb approved appname is not configured"));
  assert.ok(
    lifeToolsSource.includes("DATA_WORKER + '/api/weather'") &&
    lifeToolsSource.includes("DATA_WORKER + '/api/prayer-times'") &&
    lifeToolsSource.includes("DATA_WORKER + '/api/exchange-rates'")
  );
  assert.ok(reliefweb.includes("+'/api/reliefweb'"));
  assert.ok(!lifeToolsSource.includes("api.open-meteo.com"));
  assert.ok(!reliefweb.includes("api.reliefweb.int"));
  assert.ok(workerSource.includes("env.RELIEFWEB_APPNAME"));
  assert.ok(workerSource.includes("appname:approvedAppname"));
});
function workerConfigIncludesCron(config) {
  return config.includes("[triggers]") && config.includes('crons = ["0 */6 * * *"]');
}


test("smart direct-request and ambassador portal ships mirrored assets and no paid point flows", () => {
  const html = read("www/index.html");
  const script = read("www/smart-win-win-hub.js");
  const styles = read("www/smart-win-win-hub.css");
  const worker = read("cloudflare-worker/worker.js");
  const runtimeAudit = read("scripts/audit-runtime.mjs");

  const workerTests = read("cloudflare-worker/admin-index.test.mjs");
  const adminCms = read("www/github-cms.js");
  assert.match(html, /id="smartWinWinHub"/);
  assert.match(html, /data-wwh-tab="requests"/);
  assert.match(html, /data-wwh-tab="submit"/);
  assert.match(html, /data-wwh-tab="ambassadors"/);
  assert.match(html, /id="wwhHomeShortcut"/);
  assert.match(html, /smart-win-win-hub\.js/);
  assert.match(html, /smart-win-win-hub\.css/);
  assert.match(script, /\/api\/direct-requests/);
  assert.match(script, /\/api\/direct-wallet\/daily-reward/);
  assert.match(script, /\/api\/gold-partner\/config/);
  assert.match(script, /window\.Fuse/);
  assert.match(script, /localStorage/);
  assert.match(styles, /prefers-reduced-motion/);
  assert.match(worker, /ADMIN_WHATSAPP/);
  assert.match(workerTests, /daily ambassador reward/);
  assert.match(workerTests, /gold partner intake is readable and reviewable only by a super administrator/);
  assert.match(html, /id="goldPartnerRequestReview"/);
  assert.match(html, /id="goldPartnerRequestList"/);
  assert.match(adminCms, /async function loadGoldPartnerRequests/);
  assert.match(adminCms, /\/admin\/gold-partner\/requests/);
  assert.match(adminCms, /workerUser\?\.role!=='super_admin'/);
  assert.match(workerTests, /direct-request reports appear in the protected community report review queue/);
  assert.ok(script.includes('/api/direct-requests/report'));
  assert.ok(runtimeAudit.includes("workerUrl + '/api/direct-**'"));
  assert.ok(runtimeAudit.includes("workerUrl + '/api/gold-partner/**'"));
  assert.match(script, /consentToPublishContact/);
  assert.match(script, /pinWithPoints/);
  assert.ok(styles.includes('prefers-reduced-motion'));
  assert.doesNotMatch(script, /10\s*points?\s*=\s*1|point top.?up|recharge points/i);
  assert.doesNotMatch(html, /967770000000/);
  assert.doesNotMatch(script, /967770000000/);
  const districts = JSON.parse(read("www/data/district-profile.json")).subDistricts;
  const districtBlock = worker.match(/const WIN_WIN_DISTRICTS = new Set\(\[([\s\S]*?)\]\);/);
  assert.ok(districtBlock, "the Worker must define its district allowlist explicitly");
  const workerDistricts = [...districtBlock[1].matchAll(/"([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(workerDistricts, districts, "the Worker allowlist must exactly match the 22 reference districts and their canonical order");
  assert.match(script, /setInterval\(\(\) =>/);
  assert.match(script, /visibilitychange/);
  assert.match(styles, /wwh-toast-celebrate/);
  assert.equal(read("www/smart-win-win-hub.js"), read("www/assets/smart-win-win-hub.js"));
  assert.equal(read("www/smart-win-win-hub.css"), read("www/assets/smart-win-win-hub.css"));
});

test("interactive UX polish exposes focused admin hubs, services, daily tools, reader pages and ambassador invite", () => {
  const html = read("www/index.html");
  const runtimeAudit = read("scripts/audit-runtime.mjs");
  const ux = read("www/ux-polish.js");
  const uxCss = read("www/ux-polish.css");
  const compactCss = read("www/assets/ux-compact.css");
  const library = read("www/library.js");
  const ambassador = read("www/smart-win-win-hub.js");
  const worker = read("cloudflare-worker/worker.js");
  const workerTests = read("cloudflare-worker/admin-index.test.mjs");
  const cms = read("www/github-cms.js");

  assert.ok(html.includes("ux-polish.js") && html.includes("ux-polish.css"));
  assert.ok(html.includes('og:title" content="دليل حبيش الذكي'));
  assert.ok(html.includes('og:description" content="تعرّف على عزل مديرية حبيش الـ22'));
  for (const label of ["المرافق والخدمات","الحرفيون والطلبات","الوظائف والمهارات","المقترحات والمبادرات","المنظومة الموحدة"]) {
    assert.ok(ux.includes(label), "Services tab must include " + label);
  }
  for (const label of ["الصلاة","القبلة","الطقس","الصرف"]) assert.ok(ux.includes("label: '" + label + "'"));
  for (const label of [
    "طابور المراجعة الموحّد","أسعار حبيش اليومية","التنبيهات والإشعارات الفورية",
    "نشر إعلان أو محتوى","التوثيق بالشارة الذهبية","فحص النظام والصلاحيات"
  ]) assert.ok(ux.includes(label), "Admin shortcut must include " + label);

  assert.ok(ux.includes("window.HubaishSyncAdminTabs"));
  assert.ok(ux.includes("window.HubaishUpdateAdminShortcutCounts"));
  assert.ok(ux.includes("restrictedTabs = ['review', 'rates', 'alerts', 'verified', 'system']"));
  assert.ok(ux.includes("move('#dailyRatesAdmin', 'rates')"));
  assert.ok(ux.includes("dailyRatesAdmin.hidden = !superAdminGate"));
  assert.ok(ux.includes("move('#unifiedCommunityGulf', 'unified')"));
  assert.ok(ux.includes("admin.querySelector('.cloud-admin-tabs')?.remove()"));
  assert.ok(ux.includes("'.ux-admin-quick-actions'") && ux.includes("'.smart-admin-quick-actions'"));
  assert.ok(ux.includes("admin.querySelectorAll(selector).forEach(node => node.remove())"));
  assert.ok(compactCss.includes(".ux-admin-tabs [data-admin-shortcut-count]"));

  assert.ok(ux.includes("openDrawer(marketContent, 'الانضمام إلى سوق حبيش'"));
  assert.ok(ux.includes("const primaryTrigger = $('#marketAddButton')"));
  assert.ok(!ux.includes("uxOpenMarketForm"));
  assert.ok(ux.includes("window.addEventListener('hubaish:marketplace-updated'"));
  assert.ok(ux.includes("showModal()"));
  assert.ok(ux.includes("document.readyState === 'complete'"));
  assert.ok(ux.includes("Base app.js re-parents the legacy panels"));
  assert.ok(uxCss.includes("ux-drawer"));
  assert.ok(uxCss.includes("ux-button-pulse"));
  assert.ok(uxCss.includes(".ux-quick-pills"));

  assert.ok(library.includes("const READER_PAGE_SIZE = 6"));
  assert.ok(library.includes("renderPagination(all.length, pageCount)"));
  assert.ok(library.includes("readerShowAll"));
  assert.ok(library.includes("let covered = false"));
  assert.ok(!library.includes("requestPaperCopy"), "paper-copy purchase actions are removed while books are locked");
  assert.ok(html.includes('id="libraryPagination"'));
  assert.ok(html.includes('id="libraryPrivacyCover" class="library-privacy-cover" role="status" hidden'));

  assert.ok(ambassador.includes("https://play.google.com/store/apps/details?id=com.hubaish.guide"));
  assert.ok(ambassador.includes("encodeURIComponent('ref=' + encodeURIComponent(code))"));
  assert.ok(ambassador.includes("كود السفير: {code}"));
  assert.ok(ambassador.includes("رابط التطبيق: {app_link}"));
  assert.ok(ambassador.indexOf("كود السفير: {code}") < ambassador.indexOf("رابط التطبيق: {app_link}"));
  assert.ok(!ambassador.includes("baraagpt6-droid.github.io"));
  assert.ok(ambassador.includes("window.HubaishUXOpenServices?.('requests')"));
  assert.match(ux, /window\.HubaishUXOpenServices\s*=\s*id\s*=>\s*openServiceScreen\(id\|\|'facilities'\)/);
  assert.ok(runtimeAudit.includes("window.HubaishUXOpenServices('jobs')") && runtimeAudit.includes("window.HubaishUXOpenServices('community')"));
  assert.ok(ambassador.includes("buildAmbassadorInvite"));
  assert.ok(html.includes('id="wwhCopyInvite"'));
  assert.ok(html.includes('data-currency-preset="5000"'));
  assert.ok(html.includes('id="commodityRatesDetails"'));
  assert.ok(worker.includes('path==="/admin/direct-requests"'));
  assert.ok(workerTests.includes("direct request administration is protected and audits pin, unpin and delete actions"));
  assert.ok(cms.includes("workerRequest('/admin/daily-rates'"));
  assert.equal(read("www/ux-polish.js"), read("www/assets/ux-polish.js"));
  assert.equal(read("www/ux-polish.css"), read("www/assets/ux-polish.css"));
});

test("services page uses seven shortcuts including Lost & Found and an isolated expatriate family-request panel", () => {
  const ux = read("www/ux-polish.js");
  const uxCss = read("www/ux-polish.css");
  const finalThemeCss = read("www/light-mode-refinement.css");
  const community = read("www/assets/community-services.js");
  const communityCss = read("www/assets/community-services.css");
  const serviceWorker = read("www/sw.js");

  const expectedTabs = [
    "{ id: 'expat', label: 'أضف خدمتك'",
    "{ id: 'facilities', label: 'المرافق والخدمات'",
    "{ id: 'requests', label: 'الحرفيون والطلبات'",
    "{ id: 'jobs', label: 'الوظائف والمهارات'",
    "{ id: 'community', label: 'المقترحات والمبادرات'",
    "{ id: 'lost', label: 'المفقودات والموجودات'",
    "{ id: 'unified', label: 'المنظومة الموحدة'"
  ];
  const tabPositions = expectedTabs.map(token => ux.indexOf(token));
  assert.ok(tabPositions.every(position => position >= 0), "all seven service shortcuts must exist");
  assert.deepEqual(tabPositions, [...tabPositions].sort((a, b) => a - b), "service shortcuts must follow the requested order");
  assert.ok(ux.includes("view.insertBefore(stage, header.parentElement === view ? header : view.firstChild)"), "the shortcut stage must occupy the top of the services view");
  assert.ok(ux.includes("header = create('div', 'life-hub-heading ux-services-page-heading')"), "a missing page heading must be restored before the shortcuts");
  assert.ok(ux.includes("tabs.nav.before(header)"), "the heading must be the first child before the shortcut bar");
  assert.ok(ux.includes("create('h2', 'section-title', 'الخدمات والوظائف')"), "the fallback heading must contain the services page title");
  assert.ok(ux.includes("stage.append(header)"), "the page heading must be placed inside the services layout before the shortcut bar");
  assert.ok(ux.includes("stage.setAttribute('aria-labelledby', header.id)"), "the shortcut stage must be labelled by the page heading");
  assert.ok(ux.includes("tabs.nav.setAttribute('aria-label', 'اختصارات الخدمات والوظائف')"));
  assert.ok(ux.includes("move('#expatHub', 'expat')"), "the family request portal must live in its own tab");
  assert.ok(ux.includes("move('#hubaishFieldServices', 'facilities')"), "facilities and emergency services must stay in their own tab");
  assert.match(ux, /window\.HubaishUXOpenServices\s*=\s*id\s*=>\s*openServiceScreen\(id\|\|'facilities'\)/);

  assert.match(uxCss, /#view-services \.ux-services-hub>\.ux-services-page-heading[\s\S]*?display:block/);
  assert.match(finalThemeCss, /#view-services \.ux-services-tabs\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)!important/);
  assert.match(finalThemeCss, /@media\(max-width:380px\)\{[\s\S]*?#view-services \.ux-services-tabs\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)!important/);
  assert.match(finalThemeCss, /\[data-ux-tab="unified"\]\{grid-column:span 2\}/);
  assert.match(uxCss, /\.ux-services-tabs \.ux-tab-button\{[\s\S]*?min-width:0!important[\s\S]*?white-space:normal!important/);
  assert.match(finalThemeCss, /\.ux-services-tabs \.ux-tab-button\.is-active\{background:#063B2C!important;border:1px solid #DFBC64!important;color:#FFFFFF!important/);
  assert.doesNotMatch(uxCss.slice(uxCss.indexOf('/* Services navigation:'), uxCss.indexOf('/* A persistent page heading')), /overflow-x:auto!important|flex-wrap:nowrap!important/);
  assert.match(uxCss, /#view-services #servicesContent:empty[\s\S]*?display:none!important/);

  for (const label of [
    "السلال الغذائية والمقاضي المنزلية",
    "الهدايا والمناسبات",
    "الأدوية والمستلزمات الصحية",
    "طلب خاص للعائلة"
  ]) assert.ok(community.includes(label), "missing family quick selection: " + label);
  assert.ok(community.includes("button.dataset.expatKind"));
  assert.ok(community.includes("type.dispatchEvent(new Event('change',{bubbles:true}))"));
  assert.ok(community.includes("item.setAttribute('aria-pressed',String(active))"));
  assert.ok(community.includes("stage?.querySelector('[data-ux-panel=\"expat\"]')"));
  assert.ok(community.includes("stage?.querySelector('[data-ux-panel=\"facilities\"]')"));
  assert.match(communityCss, /\.hubaish-expat-category\.is-active/);
  assert.match(communityCss, /\.hubaish-expat-category:focus-visible/);

  assert.ok(serviceWorker.includes("hubaish-guide-v1.0.428-446-self-healing-v145"));
  assert.equal(read("www/ux-polish.js"), read("www/assets/ux-polish.js"));
  assert.equal(read("www/ux-polish.css"), read("www/assets/ux-polish.css"));
});

test("official dual WhatsApp channels keep the approved order and never mix personal names with numbers", () => {
  const first = communityServices.indexOf("905365648731");
  const second = communityServices.indexOf("60183762776");
  assert.ok(first >= 0 && second > first, "the administration line must appear before the community support line");
  assert.ok(communityServices.includes("الإدارة والمتابعة — الخط الأول"));
  assert.ok(communityServices.includes("الدعم الفني وخدمة المجتمع — الخط الثاني"));
  assert.ok(communityServices.includes("'https://wa.me/' + LINES[index].id + '?text='"));
  assert.ok(communityServices.includes("function makeWhatsAppMessage(section, details)"));
  assert.ok(communityServices.includes("function copyText(value)"));
});

test("the expat request form and the 22 reference districts are present without inventing village names", () => {
  assert.equal((communityServices.split("{ name:'").length - 1), 22);
  for (const [name, count] of [
    ["الناحية",20],["بني شبيب",13],["قحزة",2],["العارضة",10],["المشيرق",10],
    ["الصدر",8],["ربع ظلمة",5],["كومان",3],["شباع",8],["الوطئة",3],
    ["الدارحي",1],["جبل عميقة",10],["الجعافرة",10],["التفادي",4],["بني معين",10],
    ["صائر",7],["بني الضاحتين",16],["جبل خضراء",13],["السلق",9],["الفراعى",5],
    ["وادي المعقاب",11],["تقيل العقاب",10]
  ]) {
    assert.ok(communityServices.includes("name:'" + name + "', count:" + count), "missing district or reference village count: " + name);
  }
  assert.ok(communityServices.includes("form.id='expatOrderForm'"));
  assert.ok(communityServices.includes("district.id='expatDistrict'"));
  assert.ok(communityServices.includes("village.id='expatVillage'"));
  assert.ok(communityServices.includes("name='recipientPhone'"));
  assert.ok(communityServices.includes("['communityLostForm','بلاغ مفقود أو معثور عليه']"));
  assert.ok(communityServices.includes("['initiativeContributionForm','إرسال مبادرة مجتمعية']"));
  assert.ok(communityServices.includes("['libraryImpressionForm','انطباع أو ملاحظة على إصدارات المكتبة']"));
  assert.ok(communityServices.includes("['communityBulletinForm','إرسال إعلان أو تنويه للمجتمع']"));


  assert.ok(communityServices.includes("open('طلب للمغتربين — اطلب لعائلتك في حُبَيْش',message)"));
  const goldRoute = read("www/smart-win-win-hub.js");
  assert.ok(goldRoute.includes("openWhatsapp(adminWhatsapp, message)"), "Gold-partner CTA must open the official administration WhatsApp route directly");
  assert.ok(goldRoute.includes("formatAdminWhatsapp") && goldRoute.includes("wwhCopyGoldAdminWhatsapp"), "The official administration number must be visible and copyable");
  assert.ok(goldRoute.includes("wwhGoldFormOpen"), "The private in-app gold request form must remain independently accessible");

  assert.ok(communityServices.includes("function searchByVillageChip(village, district)"));
  assert.ok(communityServices.includes("classList.toggle('matched', matched)"));
  assert.ok(communityServices.includes("العُزل المجاورة (روابط مرجعية)"));
});

test("heritage conservation notes attach to existing and newly added historic records", () => {
  assert.equal(heritageKnowledge.landmarkRecords.length, 26);
  const unverifiedFort = heritageKnowledge.landmarkRecords.find(item => item.id === "jabal-hubaish-sawd-fort");
  assert.equal(unverifiedFort?.cuzla, "غير محددة — بحاجة إلى تحقق ميداني");
  assert.match(unverifiedFort?.location || "", /بحاجة إلى تحقق ميداني/);
  assert.ok(heritageKnowledge.landmarkRecords.every(item => item.conservation_rule));
  assert.ok(heritageKnowledge.schools.every(item => item.conservation_rule));
  assert.ok(heritageKnowledge.additionalMosques.every(item => item.conservation_rule));
  assert.ok(!heritageKnowledge.honorRoll.some(item => /أمين/.test(item.name) && /النهمي/.test(item.name)));
  assert.ok(communityServices.includes("ميثاق الصون التراثي"));
  assert.ok(communityServices.includes("https://www.google.com/maps/search/?api=1&query="));
});

test("legal terms, field services and currency share expose the requested user-facing paths", () => {
  for (const clause of [
    "المبادرة مستقلة ولا تمثل أي جهة حكومية أو سياسية أو عسكرية",
    "المعلومات إرشادية وتعريفية",
    "لا يتولى الدليل الوساطة المالية ولا يستلم الأموال أو يحولها",
    "لا يتتبع التطبيق الموقع الحي للمستخدم",
    "طلب تعديل أو حذف معلومة"
  ]) assert.ok(communityServices.includes(clause), "missing legal clause: " + clause);
  assert.ok(communityServices.includes("card.id='hubaishFieldServices'"));
  assert.ok(communityServices.includes("dhulmah-health-2026"));
  assert.ok(communityServices.includes("رقم اتصال غير منشور"));
  assert.ok(communityServices.includes("offline.id='hubaishOfflineReady'"));
  assert.ok(communityServices.includes("share.id='currencyTransferShare'"));
  assert.ok(communityServices.includes("copy.id='currencyTransferCopy'"));
  assert.ok(communityServices.includes("وقت إنشاء الملخص: "));
  const lifeTools = read("www/life-tools.js");
  const reportStart=lifeTools.indexOf("async function reportRecord(");
  const reportEnd=lifeTools.indexOf("function handleDeepLink()",reportStart);
  const reportUi=lifeTools.slice(reportStart,reportEnd);
  assert.ok(reportUi.includes("createElement('dialog')"));
  assert.ok(reportUi.includes("community-report-consent"));
  assert.ok(reportUi.includes("/api/community-reports"));
  assert.ok(!reportUi.includes("window.prompt"));
  assert.ok(!reportUi.includes("window.alert"));

});

test("commercial listings preserve seller contact and add a separate dual-admin contact action", () => {
  const start = market.indexOf("function renderCard(item)");
  const end = market.indexOf("function render()", start);
  const source = market.slice(start, end);
  assert.ok(source.includes("market-contact-link"));
  assert.ok(source.includes("link.href = 'tel:+' + digits"));
  assert.ok(source.includes("market-whatsapp-link"));
  assert.ok(source.includes("https://wa.me/' + digits"));
  assert.ok(source.includes("market-report-button market-admin-contact-button"));
  assert.ok(source.includes("window.HubaishAdminContact?.open(copy.admin, details)"));
  assert.ok(source.includes("copy.published"));
  assert.ok(source.includes("const categoryLabels = FILTER_LABELS[marketLanguage()]"));
});
test("marketplace and book actions share the existing open-form handlers", () => {
  const emptyStart = market.indexOf("if (!results.length)");
  const emptyEnd = market.indexOf("const grid = element('div', 'market-card-grid')", emptyStart);
  const emptyState = market.slice(emptyStart, emptyEnd);
  assert.ok(emptyStart >= 0 && emptyEnd > emptyStart);
  assert.ok(emptyState.includes("add.dataset.marketSubmit = 'true'"));
  assert.ok(market.includes("function bindMarketActionDelegation()"));
  assert.ok(market.includes("document.addEventListener('click', event => {"));
  assert.ok(market.includes("event.stopImmediatePropagation()"));
  assert.ok(market.includes("event.target?.closest?.('#marketAddBookButton')"));
  assert.ok(market.includes("event.target?.closest?.('#marketAddButton,#uxOpenMarketForm,[data-market-submit]')"));
  assert.ok(market.includes("openSubmissionForm();"));
  assert.ok(market.includes("if (drawerTrigger) drawerTrigger.click();"));
  assert.ok(market.includes("listingButton.dataset.marketSubmit === 'true' && drawerTrigger"));
  assert.ok(market.includes("const drawerTrigger = document.getElementById('marketAddButton')"));
  assert.doesNotMatch(market,/const drawerTrigger = document\.getElementById\('uxOpenMarketForm'\)/);
  assert.ok(market.includes("drawerTrigger.click();"));

  const bookStart = market.indexOf("function openBookSubmissionForm()");
  const bookEnd = market.indexOf("function setBookFilter", bookStart);
  const bookHandler = market.slice(bookStart, bookEnd);
  assert.ok(bookHandler.includes("category.value = 'book'"));
  assert.ok(bookHandler.includes("openSubmissionForm()"));
  assert.ok(market.includes("openBookSubmissionForm();"));
  assert.ok(market.includes("openSubmissionForm();"));
  assert.ok(market.includes("bindMarketActionDelegation();"));
});

test("favorite controls prevent both default and parent-card click propagation", () => {
  const start = smartFavorites.indexOf("document.addEventListener('click'");
  const end = smartFavorites.indexOf("document.addEventListener('hubaish:languagechange'", start);
  const handler = smartFavorites.slice(start, end);
  assert.ok(handler.includes("event.preventDefault()"));
  assert.ok(handler.includes("event.stopPropagation()"));
  assert.ok(handler.includes("}, true)"));
});

test("application state loads synchronously from local storage with a guarded fallback", () => {
  const loadStart = app.indexOf("function loadState()");
  const loadEnd = app.indexOf("function saveState()", loadStart);
  const loader = app.slice(loadStart, loadEnd);
  assert.ok(loader.includes("readLocalJSON(STORAGE_KEY, null)"));
  assert.ok(loader.includes("normalizeState(cached)"));
  assert.ok(loader.includes("normalizeState({})"));
  assert.ok(app.includes("function readLocalJSON(key, fallback)"));
  assert.ok(app.includes("JSON.parse(raw)"));
});
test("offline-first data helpers use guarded JSON parsing and five-second fetch timeouts", () => {
  assert.ok(app.includes("function readLocalJSON(key, fallback)"));
  assert.ok(app.includes("JSON.parse(raw)"));
  assert.ok(app.includes("async function fetchJSONWithTimeout(url, options = {}, timeoutMs = 5000)"));
  assert.ok(app.includes("window.HubaishOffline = Object.freeze"));
  assert.ok(knowledgeSource.includes('function hasCompleteBaseData(value)'));
  assert.ok(knowledgeSource.includes("const cachedData=hasCompleteBaseData(cachedBase)?scrubHiddenPublicData(cachedBase):null"));
  assert.ok(knowledgeSource.includes("if(data&&renderChanged)render()"));
  assert.ok(knowledgeSource.includes("Promise.allSettled(sources.map(refreshOne))"));
  assert.ok(knowledgeSource.includes("},5000)"));
  assert.ok(app.includes("timeoutMs: 5000"));
  assert.equal(read("www/assets/app.js"), app);
});


test("unified Hubaish community and Gulf portal stays inside the five-tab services view", () => {
  const portal = read("www/assets/unified-community-gulf.js");
  const portalCss = read("www/assets/unified-community-gulf.css");
  const gulfWorkerSource = read("cloudflare-worker/gulf-community.js");
  assert.match(html, /id="unifiedCommunityGulf"/);
  assert.ok(html.includes("./assets/unified-community-gulf.js"));
  assert.ok(html.includes("./assets/unified-community-gulf.css"));
  assert.match(portal, /data-ug-tab/);
  assert.match(portal, /SpeechSynthesisUtterance/);
  assert.match(gulfWorkerSource, /HB-CERT-/);
  assert.match(portalCss, /prefers-reduced-motion:reduce/);
  assert.match(portalCss, /@media print/);
  assert.deepEqual([...html.matchAll(/<button class="nav-btn(?: active)?" data-tab="([^"]+)"/g)].map(item=>item[1]),
    ["home","heritage","market","services","more"]);
  assert.ok(sw.includes("hubaish-guide-v1.0.428-446-self-healing-v145"));
});

test("community support motion respects reduced-motion, 35ms stagger and safe areas", () => {
  assert.match(communityServicesCss, /env\(safe-area-inset-bottom,0px\)/);
  assert.match(communityServicesCss, /cubic-bezier\(\.22,1,\.36,1\)/);
  assert.match(communityServicesCss, /animation-delay:35ms/);
  assert.match(communityServicesCss, /scale\(\.97\)/);
  assert.match(communityServicesCss, /prefers-reduced-motion:reduce/);
  assert.match(communityServicesCss, /hubaish-sheet-out/);
  assert.match(communityServicesCss, /hubaish-favorite-pop/);
  assert.ok(communityServices.includes("function closeAnimated(dialog)"));
  assert.ok(communityServices.includes("function bindBookBasketContact()"));
  assert.ok(communityServices.includes("bindBookBasketContact();"));

  assert.ok(communityServices.includes("window.hubayshOfficial22Uzlahs = DISTRICTS"));
  assert.ok(communityServices.includes("const cachedVillages = directoryIndex[row.name] || []"));
  assert.ok(communityServices.includes("window.HubaishDistrictVillages?.knownVillages?.(canonical)"));
  assert.ok(!communityServices.includes("const KNOWN_VILLAGES = Object.freeze({"));

  assert.ok(communityServices.includes("if(node.dataset.snapshot===signature)return"));
  assert.ok(communityServices.includes("#districtAtlasPanel .ha-record-card[data-record-id]"));
  assert.ok(communityServices.includes("Math.min(index,9)*35+'ms'"));

  assert.ok(sw.includes("hubaish-guide-v1.0.428-446-self-healing-v145"));
  assert.ok(sw.includes("'assets/community-services.js'"));
  assert.ok(sw.includes("'assets/community-services.css'"));
  assert.ok(html.includes('./assets/community-services.js'));
  assert.ok(html.includes('./assets/community-services.css'));
});



test("compact assistant is a fixed 46px circular SVG launcher", () => {
  const compact = read("www/assets/ux-compact.css");
  const script = read("www/assets/ux-compact.js");
  assert.match(compact, /width:46px!important/);
  assert.match(compact, /height:46px!important/);
  assert.match(compact, /border-radius:50%/);
  assert.match(compact, /left:16px!important/);
  assert.match(compact, /78px/);
  assert.match(compact, /opacity:\.88!important/);
  assert.match(compact, /stroke-width:1\.8!important/);
  assert.match(script, /ai-fab-minimize,.ai-fab-restore/);
  assert.match(script, /remove\(\)/);
});

test("compact home exposes four daily utility tabs and horizontal content rails", () => {
  const compact = read("www/assets/ux-compact.js");
  const css = read("www/assets/ux-compact.css");
  assert.match(compact, /home-daily-tabs/);
  assert.match(compact, /home-discover-rail/);
  assert.match(compact, /home-swipe-rail/);
  assert.match(compact, /home-balanced-features/);
  assert.match(css, /home-daily-panel\[hidden\]/);
});


test("home hero retains its assistant shortcut alongside the compact floating button", () => {
  const home = read("www/index.html");
  const compact = read("www/assets/ux-compact.js");
  assert.ok(home.includes('data-open-assistant="true"'));
  assert.ok(home.includes('class="hero-shortcut-svg"'));
  assert.doesNotMatch(compact, /button\[data-open-assistant="true"\].*remove/);
});


test("compact daily tools remove the obsolete empty UX tab shell", () => {
  const compact = read("www/assets/ux-compact.js");
  assert.match(compact, /const legacyDailyWidget = \$\('\.ux-daily-tools', home\)/);
  assert.match(compact, /if \(legacyDailyWidget && !\$\('\.life-tool-card', legacyDailyWidget\)\) legacyDailyWidget\.remove\(\)/);
});


test("legacy daily-tools initializer leaves the compact four-tab card in control", () => {
  const ux = read("www/ux-polish.js");
  const compact = read("www/assets/ux-compact.js");
  assert.match(ux, /view\.querySelector\('\.home-daily-tools'\)/);
  assert.match(ux, /function buildDailyTools\(\)[\s\S]*?home-daily-tools/);
  assert.match(compact, /hero\.after\(card\)/);
  assert.match(compact, /data-daily-tab/);
});


test("admin, services, gallery, More and market-rate updates are wired to live controls", () => {
  const ux = read("www/ux-polish.js");
  const offline = read("www/assets/ux-polish.js");
  const command = read("www/assets/admin-command-center.js");
  const worker = read("cloudflare-worker/worker.js");
  const cms = read("www/github-cms.js");
  const life = read("www/life-tools.js");
  const html = read("www/index.html");
  assert.equal(offline, ux);
  for (const label of ["طابور المراجعة الموحّد","أسعار حبيش اليومية","التنبيهات والإشعارات الفورية","نشر إعلان أو محتوى","التوثيق بالشارة الذهبية","فحص النظام والصلاحيات"]) assert.ok(ux.includes(label));
  assert.ok(ux.includes("label: 'المنظومة الموحدة'"));
  assert.ok(ux.includes("homeGalleryQuickShortcut"));
  assert.ok(ux.includes("heritageGalleryQuickShortcut"));
  assert.ok(command.includes("data-queue-category"));
  assert.ok(ux.includes("window.HubaishUpdateAdminShortcutCounts"));
  for (const label of ["المعالم والحصون","الأعلام والشخصيات","دليل الأسر","لوحة الشرف","الأرشيف الوثائقي"]) assert.ok(read("www/app.js").includes(label));
  assert.ok(read("www/assets/community-services.js").includes("view.querySelectorAll('.hubaish-contact-card')"));
  assert.ok(html.includes('id="dailyRateMarket"'));
  assert.ok(html.includes('id="dailyRateSide"'));
  assert.ok(cms.includes("dailyRateMarket"));
  assert.ok(cms.includes("dailyRateSide"));
  assert.ok(worker.includes("INSERT INTO daily_market_rates"));
  assert.ok(worker.includes("getManualDailyRatesSnapshot(env)"));
  assert.ok(worker.includes("manualUpdatedAt"));
  assert.ok(life.includes("hubaish:daily-rates-updated"));
  assert.ok(life.includes("refreshLocalMarketRates(refreshKey"));
  assert.ok(read("www/sw.js").includes("self-healing-v145"));
});

test("privacy policy matches 1.0.428 and describes optional local-only location use", () => {
  const policy = read("www/privacy-policy.html");
  const community = read("www/community.js");
  assert.ok(policy.includes("v1.0.428 (Build 446)"));
  assert.ok(policy.includes("20 December 2026"));
  assert.ok(policy.includes("الموقع التقريبي"));
  assert.ok(policy.includes("رتّب حسب موقعي"));
  assert.ok(policy.includes("locally on your device"));
  assert.ok(policy.includes("does not store your location"));
  assert.ok(policy.includes("does not send your location"));
  assert.ok(policy.includes("SpeechRecognizer implementation may stream audio"));
  assert.ok(policy.includes("لا يرسل تطبيق دليل حبيش ملفاً صوتياً إلى خادم حبيش"));
  assert.ok(policy.includes("baraagpt6@gmail.com"));
  assert.ok(policy.includes("./data-deletion.html"));
  const deletion = read("www/data-deletion.html");
  assert.ok(deletion.includes("mailto:baraagpt6@gmail.com"));
  assert.ok(deletion.includes("up to 90 days") && deletion.includes("up to 365 days"));
  assert.ok(deletion.includes("يمكنك حذف حساب المشتري أو البائع من داخل التطبيق"));
  assert.ok(!policy.includes("baraag6@gmail.com"));
  assert.doesNotMatch(policy, /لا يطلب التطبيق إذن GPS ولا يقرأ الموقع الفعلي/);
  assert.ok(community.includes("navigator.geolocation.getCurrentPosition"));
  assert.ok(community.includes("communityNearbyUseLocation"));
  const locationStart = community.indexOf("function sortNearbyByLocation()");
  const locationEnd = community.indexOf("function openHubaishMap()", locationStart);
  const locationFlow = community.slice(locationStart, locationEnd);
  assert.match(locationFlow, /navigator\.geolocation\.getCurrentPosition/);
  assert.match(locationFlow, /renderNearby\(\{latitude:position\.coords\.latitude,longitude:position\.coords\.longitude\}\)/);
  assert.doesNotMatch(locationFlow, /fetchJson|fetch\(|localStorage/);
});

test("community daily rates display marked cached fallback prices with their source timestamps", () => {
  const community = read("www/community.js");
  assert.match(community, /data\?\.marketRates\?\.fallback\s*===\s*true/);
  assert.match(community, /sourceName/);
  assert.match(community, /آخر سعر محفوظ/);
});

test("Open-Meteo uses source observation time, separate metric badges and a single weather card", () => {
  const life = read("www/life-tools.js");
  const html = read("www/index.html");
  const community = read("www/community.js");
  assert.ok(life.includes("payload.current.time || payload.updatedAt"));
  assert.ok(life.includes("weatherHigh") && life.includes("weatherLow"));
  assert.doesNotMatch(html,/class="community-weather"/);
  assert.match(html,/class="[^"]*weather-card/);
  assert.match(html,/id="weatherUpdatedAt"/);
  assert.match(html,/id="weatherHigh"/);
  assert.match(html,/id="weatherLow"/);
  assert.match(html,/class="weather-altitude"[\s\S]*?2,200/);
  assert.match(html,/class="weather-altitude"[\s\S]*?dir="ltr"/);
  assert.doesNotMatch(community,/خدمة الطقس مؤجلة حتى اعتماد مصدر موثق/);
  assert.match(community,/document\.querySelectorAll\('\.community-weather'\)/);
});

test("release 1.0.428 / 446 is the only current public build identity", () => {
  const html = read("www/index.html");
  const version = read("release-version.txt").trim();
  assert.equal(version, "1.0.428");
  assert.match(html, /application-release" content="1\.0\.428"/);
  assert.match(html, /application-version-code" content="446"/);
  assert.match(html, /data-build="446" data-version-name="1[.]0[.]428"/);
});

test("Lost & Found has a dedicated Services tab, dated reports and status filters", () => {
  const ux = read("www/assets/ux-polish.js");
  const html = read("www/index.html");
  const community = read("www/community.js");
  assert.match(ux, /id: 'lost', label: 'المفقودات والموجودات'/);
  assert.match(ux, /move\('#communityLostHub', 'lost'\)/);
  assert.doesNotMatch(ux, /openDrawer\(lost/);
  assert.match(html, /id="communityLostHub"/);
  assert.match(html, /name="occurredAt"[^>]*type="date"/);
  assert.match(html, /id="communityLostReports"/);
  assert.match(html, /data-lost-found-filter="lost"/);
  assert.match(html, /data-lost-found-filter="found"/);
  assert.match(community, /occurredAt:value\('occurredAt'\)/);
  assert.match(community, /function renderLostFound/);
  assert.match(community, /communityLostReports/);
});

test("library books remain visible but every read, cover preview and purchase route is locked", () => {
  const library = read("www/library.js");
  assert.match(library, /مقفلة حالياً/);
  assert.match(library, /disabled\s*=\s*true/);
  assert.doesNotMatch(library, /اطلب نسخة ورقية|اطلب النسخة \(أضف للسلة\)|\+ أضف للسلة/);
  assert.doesNotMatch(library, /طلب تصحيح أو بلاغ حقوق/);
});

test("author attribution stays in the source records while its profile card is removed", () => {
  const library = read("www/library.js");
  const html = read("www/index.html");
  const sw = read("www/sw.js");
  const knowledge = JSON.parse(read("www/data/heritage-knowledge.json"));
  const author = knowledge.people.find(item => item.name === "المهندس صادق محمد محمد الناهي");
  const approved = "من أبناء قرية حضار في عزلة جبل عميقة بمديرية حبيش. يعمل في قطاع النفط والغاز منذ عام 2000، وأطلق في أكتوبر 2020 مبادرة «مديرية حبيش الطبيعة والإنسان» لتوثيق التراث وخدمة المجتمع المحلي عبر الحلول الرقمية والمعرفية.";
  assert.equal(author.bio, approved);
  assert.equal(author.lineage_caveat_ar, undefined);
  assert.doesNotMatch(library, /renderAuthorCard|library-author-card/);
  assert.doesNotMatch(html, /libraryAuthorCard|author-sadeq-alnahi/);
  assert.doesNotMatch(sw, /author-sadeq-alnahi/);
  assert.doesNotMatch(library, /library-author-caveat|lineage_caveat_ar|لا توجد شجرة نسب موثقة/);
  assert.doesNotMatch(JSON.stringify(knowledge.researchNotes), /al-nahi-family-disambiguation|بيت الناهي السعيدي/);
});

test("removed gallery photo records have no image assets and the upload invitation remains active", () => {
  const live = JSON.parse(read("www/data/live-content.json"));
  const removedIds = ["akthab-wadi-muqabab", "hisn-azan-salq", "jabal-dihran", "wadi-al-maqab"];
  const rows = live.landmarks.filter(item => removedIds.includes(item.id));
  assert.equal(rows.length, 4);
  for (const item of rows) {
    assert.equal(item.image_url, undefined);
    assert.equal(item.image_source_url, undefined);
    assert.equal(item.image_verified, undefined);
    assert.equal(Object.keys(item).some(key => key.startsWith("image_")), false);
  }
  const gallery = read("www/gallery.js");
  assert.match(gallery, /شاركنا صورك وفيديوهاتك الخاصة من معالم وقرى مديرية حبيش/);
  assert.match(gallery, /أضف صورتك أو فيديوك من حبيش/);
  assert.match(gallery, /photoContributionForm/);
});

test("unverified book-description status is localized and the Zahira review record is removed", () => {
  const knowledgeJs = read("www/knowledge.js");
  const geography = JSON.parse(read("www/data/geography-review.json"));
  assert.match(knowledgeJs, /Pending field verification/);
  assert.match(knowledgeJs, /بانتظار التحقق الميداني/);
  assert.equal(geography.records.some(item => item.id === "dhuhrah-historical-geographic-review"), false);
  assert.doesNotMatch(JSON.stringify(geography), /مدينة الظاهرة/);
});

test("public place records render only when the heritage places screen is visible", () => {
  const knowledgeJs = read("www/knowledge.js");
  assert.match(knowledgeJs, /function knowledgePlacesViewIsActive\(\)\{/);
  assert.match(knowledgeJs, /if\(knowledgePlacesViewIsActive\(\)\)renderPublicPlaces\(\)/);
  assert.match(knowledgeJs, /if\(!knowledgePanelIsActive\(\)\)return/);
  const passBody = knowledgeJs.match(/async function renderKnowledgePass\(\)\{([\s\S]*?)\r?\n  \}\r?\n  function openArchiveViewer/)?.[1] || "";
  assert.ok(passBody, "knowledge render pass must remain identifiable");
  assert.doesNotMatch(passBody, /renderPublicPlaces\(\)/);
  assert.match(knowledgeJs, /addEventListener\('hubaish:heritage-route-change',render\)/);
});

test("community initiative empty-state observer does not rewrite identical text", () => {
  const app = read("www/app.js");
  assert.equal(read("www/assets/app.js"), app, "the application mirror must stay in sync");
  assert.match(app, /if\(empty\)\{if\(empty\.textContent!=='لا توجد مبادرات معتمدة حالياً\.'\)empty\.textContent='لا توجد مبادرات معتمدة حالياً\.'/);
  assert.match(app, /new MutationObserver\(syncInitiativeEmptyState\)\.observe\(initiativesList,\{childList:true,subtree:true\}\)/);
});

test("job sources stay visible and cache the latest successful external feed", () => {
  const jobs = read("www/jobs.js");
  const html = read("www/index.html");
  assert.match(jobs, /const OPEN_JOBS_CACHE_KEY/);
  assert.match(jobs, /writeOpenJobsCache\(\{ items: payload\.items, updatedAt:/);
  assert.match(jobs, /const externalSource = Array\.isArray\(payload\?\.items\) \? payload\.items : cachedOpenJobs\.items/);
  assert.match(jobs, /make\('section', 'job-portal-group'\)/);
  assert.doesNotMatch(jobs, /make\('details', 'job-portal-group'\)/);
  for (const id of ["portal-yemenhr","portal-unicef-yemen","portal-saudi-bayt","portal-qatar-moi","portal-gulf-bayt","portal-upwork-remote"]) assert.ok(jobs.includes(id), id + " portal remains present");
  assert.ok(jobs.includes('تُعرض الفرص المحددة حتى تاريخ إغلاقها مع رابط المصدر وتاريخ النشر. روابط البوابات صفحات بحث وليست ضماناً باستمرار الشاغر أو ملاءمة شروطه. تحقق من الإعلان الأصلي ولا تدفع رسوماً مقابل وعد بالتوظيف.'));
  assert.match(jobs, /async function refreshAllJobs\(\)\s*\{\s*await Promise\.all\(\[refresh\(\), refreshOpenJobs\(\)\]\)/);
  assert.match(jobs, /Last updated:/);
});

test("unchanged knowledge snapshots do not rebuild the full panel during refresh polling", () => {
  const knowledgeJs = read("www/knowledge.js");
  assert.match(knowledgeJs, /function sameContent\(left,right\)/);
  assert.match(knowledgeJs, /function sameKnowledgeSnapshot\(left,right\)/);
  assert.match(knowledgeJs, /if\(sameKnowledgeSnapshot\(snapshot,knowledgeRenderedSnapshot\)\)return/);
  assert.match(knowledgeJs, /if\(data&&renderChanged\)render\(\)/);
  assert.match(knowledgeJs, /if\(!Array\.isArray\(next\)\|\|sameContent\(published,next\)\)return/);
});

test("rights-report actions are absent from public heritage, landmark and library cards", () => {
  const library = read("www/library.js");
  const knowledge = read("www/knowledge.js");
  const app = read("www/app.js");
  assert.doesNotMatch(library, /طلب تصحيح أو بلاغ حقوق/);
  assert.doesNotMatch(knowledge, /طلب تصحيح أو بلاغ حقوق/);
  assert.doesNotMatch(app, /طلب تصحيح أو بلاغ حقوق/);
});

test("legal disclosure actions use readable cream text and a subtle gold border", () => {
  const css = read("www/assets/community-services.css");
  assert.match(css, /\[data-open-legal\][^}]*color:#F5E6C8/);
  assert.match(css, /\[data-open-legal\][^}]*rgba\(212,175,55,\.6\)/);
  assert.match(css, /\[data-open-legal\][^}]*opacity:1/);
});


test("welcome splash is presented at every app entry with a full readable duration", () => {
  assert.ok(!splash.includes("sessionStorage.getItem(STORAGE_KEY)"));
  assert.ok(!splash.includes("sessionStorage.setItem(STORAGE_KEY"));
  assert.match(splash, /welcomeHoldDuration\s*=\s*420/);
  assert.match(splash, /hubaish:hudhud-finalized/);
  assert.ok(splash.includes("params.has('intro-test')"));
  assert.ok(splash.includes("params.has('e2e')"));
});

test("account registration uses in-dialog account choices and forgot password stays inside login", () => {
  const account = read("www/account.js");
  assert.match(account, /data-account-kind/);
  assert.match(account, /family/);
  assert.match(account, /data-account-forgot/);
  assert.match(account, /passwordChangeFlow/);
  assert.ok(!account.includes("['reset','forgot']"));
  assert.match(account, /account-kind-choice/);
});

test("library entry hub separates books, reader and districts with direct destinations", () => {
  assert.match(html, /data-library-entry="catalog"/);
  assert.match(html, /data-library-entry="reader"/);
  assert.match(html, /data-library-entry="districts"/);
  assert.match(library, /data-library-entry/);
  assert.ok(app.includes("function initMoreSmartTabs()"));
  assert.match(app, /more-progress-entry/);
  assert.doesNotMatch(app, /more-guide-shortcuts|quickDestinations|انتقل مباشرة/);
  assert.match(app, /more-nav-group-entries/);
  assert.match(app, /is-more-tab/);
});

test("favorites close control handles a direct accessible tap", () => {
  assert.match(app, /favClose/);
  assert.ok(app.includes("closeModal('favModal')"));
  assert.match(app, /pointer-events:auto/);
});

test("market adds a source-labelled Hubaish directory without writing directory seeds to user listings", () => {
  assert.ok(market.includes("const LOCAL_DIRECTORY = ["));
  assert.match(market, /isLocalDirectory: true/);
  for (const name of ["بقالة طه الشنيني", "بقالة الجهمه", "صيدلية التعاون", "سوق الربوع حبيش", "سوق بيت العودي", "سوبر ماركت البعداني", "بقالة أبو ناصر الحبيشي للمواد الغذائية", "سوق الطباق المركزي وفرزة إب", "المقوات", "بقالة صادق الفقي"]) {
    assert.ok(market.includes(name), "local directory keeps the sourced place " + name);
  }
  assert.match(market, /function editDistance/);
  assert.match(market, /function matchesSearchQuery/);
  assert.ok(market.includes("marketRecords()"));
  assert.match(market, /mapsUrl/);
  assert.ok(market.includes("writeCache(records"));
});


test("notification panel stays closed until a trusted bell tap and escapes the transformed header", () => {
  assert.match(notifications, /if\s*\(!event\.isTrusted\)[\s\S]{0,100}closePanel\(\)/);
  assert.match(notifications, /panelAnchor/);
  assert.match(notifications, /document\.body\.append\(panel\)/);
  assert.match(notifications, /panel\.classList\.add\(['"]is-portaled['"]\)/);
  assert.match(notifications, /event\.target\.closest\(['"]#updatesPanel['"]\)/);
  assert.match(styles, /\.updates-panel\.is-portaled\{[^}]*position:fixed!important[^}]*width:min\(calc\(100vw - 16px\),370px\)!important/);
  assert.match(styles, /\.updates-panel\.is-portaled\{[^}]*left:50%!important/);
});

  assert.match(styles, /\.updates-panel\.is-portaled\{[\s\S]*?left:0!important;[\s\S]*?right:0!important;[\s\S]*?margin-left:auto!important;[\s\S]*?margin-right:auto!important;[\s\S]*?transform:none!important;/);


test("Hubaish market local directory deduplicates map places independently of phone values", () => {
  assert.match(market, /function deduplicateLocalDirectory\(/);
  assert.match(market, /const key = \[item\.marketCategory \|\| 'other', placeQuery\]\.join\('\|'\)/);
  assert.doesNotMatch(market, /const key = \[[^\]]*phone[^\]]*\]\.join/);
  assert.match(market, /function marketRecords\(\)[\s\S]*?deduplicateLocalDirectory\(LOCAL_DIRECTORY\)/);
  assert.match(market, /card\.dataset\.marketSource\s*=\s*item\.isLocalDirectory\s*===\s*true\s*\?\s*['"]directory['"]\s*:\s*['"]community['"]/);
  assert.match(market, /const duplicatePlaceCount = LOCAL_DIRECTORY\.length - localDirectory\.length/);
});

test("Hubaish market counts public places separately and suppresses unverified local phone numbers", () => {
  assert.match(market, /count\.dataset\.placeCount = String\(localCount\)/);
  assert.match(market, /count\.dataset\.communityCount = String\(communityCount\)/);
  assert.match(market, /\(!item\.isLocalDirectory \|\| \(item\.contactVerified === true && item\.placeVerified === true\)\)/);
  assert.match(market, /directoryContactPending/);
  assert.match(market, /sourceUrl:item\.sourceUrl \|\|/);
});


test("Speed Dial is shared across five tabs and hides only for overlays, child pages, forms or keyboard", () => {
  const account = read("www/account.js");
  for (const tab of ["home", "heritage", "market", "services", "more"]) {
    assert.match(html, new RegExp('data-tab="' + tab + '"'));
    assert.doesNotMatch(accountStyles, new RegExp('data-tab="' + tab + '"[^}]*hubaish-quick-fab-wrap'));
  }
  assert.match(account, /tab==='heritage'.*heritageRouteScreens/);
  assert.match(account, /tab==='services'.*ux-services-screen/);
  assert.match(account, /tab==='more'.*more-page-open/);
  assert.match(account, /closest\('form'\)/);
  assert.match(account, /is-speed-dial-keyboard-open/);
  assert.match(accountStyles, /body\.is-speed-dial-context-hidden \.hubaish-quick-fab-wrap/);
  assert.match(accountStyles, /body\.hubaish-overlay-open \.hubaish-quick-fab-wrap/);
  assert.doesNotMatch(accountStyles, /body:has\(\.bottom-nav \[data-tab\]:not\(\[data-tab="home"\]\)\.active\) \.hubaish-quick-fab-wrap/);
});

test("Speed Dial exposes four direct daily-tool actions and the original four-point assistant star", () => {
  const account = read("www/account.js");
  const experience = read("www/experience-upgrades.js");
  const labels = account.match(/const QUICK_ACTION_COPY=([^;]+);/)?.[1] || "";
  assert.match(account, /const makeAssistantItem=\(title\)=>/);
  assert.match(account, /makeAssistantItem\(labels\.assistant\)/);
  assert.match(account, /window\.openModal\('aiModal'\)/);
  assert.match(account, /dataset\.speedDialAction/);
  assert.match(account, /dataset\.dailyTool/);
  assert.match(labels, /weather:'الطقس'/);
  assert.match(labels, /exchange:'أسعار الصرف'/);
  assert.match(labels, /prayer:'مواقيت الصلاة'/);
  assert.match(labels, /qibla:'بوصلة القبلة'/);
  assert.match(labels, /weather:'Weather'/);
  assert.match(labels, /exchange:'Exchange rates'/);
  assert.match(labels, /prayer:'Prayer times'/);
  assert.match(labels, /qibla:'Qibla compass'/);
  assert.doesNotMatch(labels, /اتصالات|Calls/);
  assert.match(account, /hubaish-speed-dial-tools-grid/);
  for (const key of ["weather", "exchange", "prayer", "qibla"]) {
    assert.match(account, new RegExp("makeToolItem\\('" + key + "'"));
  }
  assert.match(account, /window\.HubaishOpenDailyTool\(key\)/);
  assert.ok(account.includes("M12 2.5 14.5 9l7 3-7 3-2.5 6.5L9.5 15 2.5 12l7-3L12 2.5Z"));
  for (const marker of ["weather-card", "exchange-card", "prayer-card", "qibla-card"]) assert.ok(experience.includes(marker));
  assert.match(experience, /window\.HubaishOpenDailyTool = key=>/);
});

test("Speed Dial panel stays compact with a real two-column utility grid above the bottom navigation", () => {
  const account = read("www/account.js");
  const css = read("www/account.css");
  const polish = read("www/light-mode-refinement.css");
  assert.match(css, /bottom:calc\(var\(--app-nav-height,68px\) \+ 21\.5px \+ env\(safe-area-inset-bottom,0px\)\)/);
  assert.match(css, /\.hubaish-speed-dial-tools-grid\s*\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/s);
  assert.match(polish, /html\[dir="rtl"\] \.hubaish-quick-fab-menu\s*\{[^}]*width:min\(248px,calc\(100vw - 72px\)\)!important[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important/s);
  assert.match(polish, /html\[dir="ltr"\] \.hubaish-quick-fab-menu\s*\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important/s);
  assert.match(account, /toolsGrid\.append\(makeToolItem\('weather'/);
  assert.match(account, /toolsGrid\.append\(makeToolItem\('exchange'/);
  assert.match(account, /toolsGrid\.append\(makeToolItem\('prayer'/);
  assert.match(account, /toolsGrid\.append\(makeToolItem\('qibla'/);
});

test("Speed Dial closes on its close control, the outside layer, Escape and native/popstate back", () => {
  const account = read("www/account.js");
  const controls = read("www/app-experience-controls.js");
  assert.match(account, /dataset\.speedDialAction/);
  assert.match(account, /hubaishQuickFabBackdrop/);
  assert.match(account, /const path=event\.composedPath\?\.\(\)\|\|\[\]/);
  assert.match(account, /!path\.includes\(wrap\)&&!wrap\.contains\(event\.target\)\)closeQuickFab\(\)/);
  assert.match(account, /event\.key==='Escape'&&wrap\.classList\.contains\('is-open'\)/);
  assert.match(account, /toggle\.innerHTML=next\?'<svg[^']*M6 6l12 12M18 6 6 18/);
  assert.match(controls, /if\s*\(window\.HubaishCloseQuickFab\?\.\(\)\)\s*\{\s*lastExit=0;\s*return;\s*\}/);
  assert.ok(controls.includes(".hubaish-quick-fab-wrap.is-open"));
  assert.match(controls, /node\.matches\('\.hubaish-quick-fab-wrap'\)/);
  assert.match(controls, /window\.addEventListener\('popstate',[\s\S]*?back\(false\)/);
  assert.match(controls, /app\.addListener\('backButton', \(\) => back\(true\)\)/);
});

test("runtime audit closes the daily-tools modal before testing the global search behind it", () => {
  const audit = read("scripts/audit-runtime.mjs");
  const close = audit.indexOf("dailyToolsDialog.locator('.experience-dialog-close').click()");
  const hidden = audit.indexOf("expect(dailyToolsDialog).not.toBeVisible()", close);
  const search = audit.indexOf("await searchGlobally('عزلة شباع')");
  assert.ok(close >= 0 && hidden > close && search > hidden,
    "the global search test must run only after the blocking daily-tools dialog is closed");
});

test("district return control stays visible outside the Speed Dial wrapper", () => {
  const audit = read("scripts/audit-runtime.mjs");
  const account = read("www/account.js");
  const dashboard = read("www/home-dashboard.js");
  assert.match(account, /document\.body\.append\(navigationReturn\)/);
  assert.doesNotMatch(account, /wrap\.append\(navigationReturn\)/);
  assert.match(dashboard, /appHeader.*append\(returnButton\)/);
  assert.match(assetStyles, /\.navigation-return\[hidden\]\{display:none!important\}/);
  assert.match(audit, /hasReturn:!!back/);
  assert.match(audit, /overlapsSpeedDial:overlaps/);
  assert.match(audit, /returnPosition:returnStyle\?\.position/);
  assert.match(audit, /returnRight:returnStyle\?\.right/);
});

test("runtime audit passes Playwright waitForFunction options in the third argument", () => {
  const audit = read("scripts/audit-runtime.mjs");
  const invalid = audit.split(/\r?\n/).map((line,index)=>({line:index+1,text:line.trim()}))
    .filter(entry=>entry.text.includes("page.waitForFunction(")&&
      /,\s*\{\s*timeout\s*:/.test(entry.text)&&
      !/,\s*null\s*,\s*\{\s*timeout\s*:/.test(entry.text));
  assert.deepEqual(invalid, [], "waitForFunction uses (callback, arg, options); incorrect lines: "+JSON.stringify(invalid));
});


test("More page localization does not overwrite the nested heritage gallery heading", () => {
  const features = read("www/features.js");
  const assetFeatures = read("www/assets/features.js");
  assert.ok(features.includes("#view-more > .section-header .section-title"));
  assert.ok(features.includes("#view-more > .section-header .section-sub"));
  assert.ok(!features.includes("'#view-more .section-title'"));
  assert.ok(!features.includes("'#view-more .section-sub'"));
  assert.equal(assetFeatures, features, "www/assets/features.js must mirror the feature source byte-for-byte");
  assert.match(gallery, /heritage-gallery-heading[\s\S]*?titleNode\.textContent=t\(\)\.title/);
});

test("verified market filter keeps verified directory places and approved community sellers in their own verification systems", () => {
  assert.match(market, /const verificationMatch = !verifiedOnly \|\| \(item\.isLocalDirectory === true \? item\.placeVerified === true : item\.verified === true\)/);
  assert.match(market, /item\.contactVerified === true && item\.placeVerified === true/);
});


test("More navigation uses an in-viewport mobile grid so every section remains tappable", () => {
  const flagship = read("www/flagship.css");
  const finalThemeCss = read("www/light-mode-refinement.css");
  const uxCss = read("www/ux-polish.css");
  assert.match(flagship, /\.more-tabs-nav\s*\{[^}]*display:\s*grid\s*!important/);
  assert.match(flagship, /\.more-tabs-nav\s*\{[^}]*grid-template-columns:\s*repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(flagship, /@media\s*\(max-width:\s*700px\)\s*\{\s*\.more-tabs-nav\s*\{[^}]*grid-template-columns:\s*repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(flagship, /\.more-tabs-nav \.more-tab-button\s*\{[^}]*min-width:\s*0/);
  assert.match(app, /button\.addEventListener\('click',\(\)=>switchMoreTab\(def\[0\],\{scroll:true\}\)\)/);
  assert.match(app, /panel\.hidden=!active/);
  assert.match(finalThemeCss, /#view-more \.more-nav-group-entries\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
  assert.match(finalThemeCss, /#view-more \.more-tab-description/);
  assert.match(uxCss, /#view-more \.more-nav-group-entries\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
  assert.match(uxCss, /#view-more \.more-tab-button\{display:grid!important;grid-template-columns:40px minmax\(0,1fr\) 18px/);
  assert.match(uxCss, /#view-more\.more-page-open \.more-tabs-nav\{display:none!important/);
});

test("heritage knowledge and people archives belong to Explore, never the media gallery", () => {
  assert.match(app, /move\('#peopleList',pane\('explore'\),'article'\)/);
  assert.match(app, /move\('#heritageKnowledgePanel',pane\('explore'\)\)/);
  assert.match(app, /move\('#hubaishGallery',pane\('gallery'\)\)/);
});

test("general modal close controls stay above the sticky mobile header and keep a 44px touch target", () => {
  assert.match(styles, /\.modal-backdrop\s*\{[^}]*z-index:1300!important[^}]*isolation:isolate/);
  assert.match(styles, /\.modal-backdrop \.modal-head>\[data-close\]\s*\{[^}]*width:44px[^}]*min-width:44px[^}]*min-height:44px[^}]*pointer-events:auto/);
});


test("Hubaysh directory exposes only place-ID-matched businesses, public phones and ratings", () => {
  const verified = [
    ["بقالة الجهمه","ChIJV1OqA8nHHBYRXLAIFJ7iZbw","+967 715 370 400"],
    ["مجمع علي الفاطمي","ChIJ440_h565HBYRWJ6mjlk6dO0","+967 777 262 936"],
    ["صيدلية التعاون","ChIJA4Gt21brHBYR4P0IpWyoc_8","+967 771 381 926"],
    ["صيدلية النور","ChIJGwKiO_jHHBYRrdL7CuHbWvw","+967 773 544 529"],
    ["تموينات أبو الزهراء","ChIJcdJuKMrHHBYRd8gL91LsqBA","+967 714 543 854"],
    ["الفخري فون للإلكترونيات","ChIJ8_2QB2TPHBYRIHmFQv672lg","+967 774 323 168"],
    ["ورشة وبنشر مصطفى الحمودي","ChIJwRtAw7_HHBYR_3xeJSzR8Ik","+967 713 547 937"],
    ["الفقية للخدمات الزراعية","ChIJU8nJIwDHHBYRnL29c-29iiM","+967 713 540 857"]
  ];
  assert.match(market,/const VERIFIED_PLACES = \{/);
  for (const [name,id,phone] of verified) {
    assert.ok(market.includes(name), "directory contains " + name);
    assert.ok(market.includes(id), "place source exists for " + name);
    assert.ok(market.includes(phone), "public phone matches source for " + name);
  }
  assert.match(market,/placeVerified: Boolean\(VERIFIED_PLACES\[item\.id\]\)/);
  assert.match(market,/item\.contactPublicValue === VERIFIED_PLACES\[item\.id\]\.phone/);
  assert.match(market,/query_place_id=/);
  assert.match(market,/market-card-rating/);
  assert.match(market,/safeSourceUrl\(item\.sourceUrl\)/);
  assert.match(market,/directoryContactPending/);
});


test("knowledge place navigation finds records in every public places sublist", () => {
  assert.match(app,/function navigateToRecord\(/);
  assert.match(app,/#knowledgeSchoolsList \[data-knowledge-id\]/);
  assert.match(app,/#heritagePlacesContent \[data-knowledge-id\]/);
  assert.match(app,/candidates\.find\(node => node\.dataset\.exploreId === key \|\| node\.dataset\.knowledgeId === key\)/);
  assert.match(app,/target\.classList\.add\('navigation-highlight'\)/);
  assert.doesNotMatch(app,/target\.classList\.remove\('navigation-highlight'\), \d+\)/);
  assert.match(app,/let navigationRenderListener = null/);
  assert.match(app,/hubaish:knowledge-rendered/);
  assert.match(app,/function clearNavigationHighlight\(\)[\s\S]*?removeEventListener\('hubaish:knowledge-rendered', navigationRenderListener\)[\s\S]*?function restoreNavigationPosition/);
  assert.match(knowledgeSource,/dispatchEvent\(new CustomEvent\('hubaish:knowledge-rendered'\)\)/);
  assert.match(app,/if\(districtFilter\)districtFilter\.value='all'/);
  assert.match(app,/if\(typeFilter\)typeFilter\.value='all'/);
  assert.match(app,/button\.dataset\.uzalQuick==='all'/);
  assert.match(app,/window\.HubaishOpenHeritagePane/);
  assert.match(knowledgeSource,/if\(x\.id\)node\.dataset\.knowledgeId=String\(x\.id\)/);
  assert.match(html,/id="knowledgeSchoolsList"/);
  assert.match(html,/knowledge-schools-pane[\s\S]*id="knowledgeSchoolsList"/);
});


test("account provider setup messages are translated and never expose server secret names", () => {
  const account = read("www/account.js");
  assert.match(account,/emailOff:'خدمة البريد الإلكتروني غير مفعّلة على الخادم/);
  assert.match(account,/emailOff:'Email sign-in is not configured on the server/);
  assert.match(account,/emailOff:'E-posta ile giriş sunucuda yapılandırılmamış/);
  assert.match(account,/emailOff:'La connexion par e-mail n’est pas configurée sur le serveur/);
  assert.match(account,/googleSetupRequired/);
  assert.match(account,/const google=button\(t\('google'\)/);
  assert.doesNotMatch(account,/التسجيل بالبريد الإلكتروني غير متاح حالياً|تسجيل الدخول بحساب Google غير متاح حالياً/);
  assert.doesNotMatch(account,/RESEND_API_KEY|BREVO_API_KEY|AUTH_EMAIL_FROM/);
});


test("favorites are exposed as translated scrollable category tabs without replacing existing filters", () => {
  assert.match(html,/id="favFilterTabs"[^>]*role="tablist"/);
  for(const value of ["all","place","history","district","service","heritage","library"]){
    assert.ok(html.includes('data-fav-filter="'+value+'"'),"favorites tab "+value+" exists");
  }
  assert.match(app,/filterLabels\s*=\s*\{/);
  assert.match(app,/select\.value=tab\.dataset\.favFilter/);
  assert.match(app,/aria-selected/);
  assert.match(styles,/\.fav-filter-tabs\{[^}]*overflow-x:auto/);
  assert.match(styles,/\.fav-filter-tab\.active/);
  assert.match(styles,/\.fav-filter-tab\{background:#153b2b;color:#f5f7f2/);
  assert.match(styles,/html\[data-theme=light\] \.fav-filter-tab\{background:#f2f6f2;color:#123c2a/);
  assert.match(styles,/html\[data-theme=light\] \.fav-filter-tab\.active\{background:#e7c35c;color:#102b20/);
});


test("API honeypots stay clipped inside mobile forms without widening the RTL page", () => {
  const apiClient = read("www/api-client.js");
  assert.match(apiClient,/clip:rect\(0,0,0,0\)!important/);
  assert.match(apiClient,/clip-path:inset\(50%\)!important/);
  assert.doesNotMatch(apiClient,/left:-10000px/);
  assert.match(apiClient,/input\.tabIndex = -1/);
});


test("heritage gallery upload CTA opens the single moderated photo/video contribution form", () => {
  assert.match(gallery,/data-gallery-add-media/);
  assert.match(gallery,/window\.HubaishOpenPhotoContribution\(\)/);
  assert.match(app,/window\.HubaishOpenPhotoContribution=\(\)=>/);
  assert.match(app,/document\.querySelectorAll\('\[data-community-form\]'\)/);
  assert.match(html,/id="photoContributionForm"[^>]*data-community-form="photo"/);
  assert.match(html,/name="photographer"[^>]*required/);
  assert.match(html,/name="publishConsent" required/);
});


test("photo contribution file picker switches accepted formats, labels and preview by media type", () => {
  const fix = read("www/contribution-form-fix.js");
  assert.match(fix,/const isVideo = mediaType\?\.value === 'video'/);
  assert.match(fix,/fileInput\.accept = isVideo \? 'video\/mp4,video\/webm' : 'image\/jpeg,image\/png,image\/webp'/);
  assert.match(fix,/if \(videoField\) videoField\.hidden = !isVideo/);
  assert.match(fix,/mediaType\?\.addEventListener\('change'/);
  assert.match(fix,/أضف فيديو من حبيش/);
  assert.match(fix,/أضف صورتك من حبيش/);
  assert.match(fix,/مثال: فيديو توثيقي عن موسم الأمطار في حبيش/);
});

test("photo contribution draft persists text and attachment, restores without auto-consent and clears only on successful submission or reset", () => {
  const fix = read("www/contribution-form-fix.js");
  const knowledge = read("www/knowledge.js");
  assert.match(fix,/indexedDB\.open\(DRAFT_DB, 1\)/);
  assert.match(fix,/attachment: selectedFile \|\| null/);
  assert.match(fix,/new DataTransfer\(\)/);
  assert.match(fix,/publishConsent\) publishConsent\.checked = false/);
  assert.match(fix,/hubaish:submission-complete/);
  assert.match(fix,/form\.dataset\.submissionSucceeded = 'true'/);
  assert.match(fix,/if \(form\.dataset\.submissionSucceeded === 'true'\)/);
  const resetStart=fix.indexOf("form.addEventListener('reset'");
  const resetEnd=fix.indexOf("form.addEventListener('hubaish:submission-complete'",resetStart);
  const resetHandler=fix.slice(resetStart,resetEnd);
  const successGuard=resetHandler.indexOf("if (form.dataset.submissionSucceeded === 'true')");
  const resetPreviewStatus=resetHandler.indexOf("if (status) status.textContent");
  assert.ok(successGuard>=0&&resetPreviewStatus>successGuard,
    'a successful form reset must preserve the submission receipt instead of overwriting it with the empty-preview prompt');
  assert.match(knowledge,/HubaishPhotoContributionDraft\?\.saveNow\?\.\(form\)/);
  assert.match(knowledge,/hubaish:submission-complete/);
  assert.match(knowledge,/publishConsent/);
});

test("video contribution uses the private R2 20 MiB upload ceiling and retains progress feedback", () => {
  const fix = read("www/contribution-form-fix.js");
  const knowledge = read("www/knowledge.js");
  const worker = read("cloudflare-worker/worker.js");
  const cms = read("www/github-cms.js");
  assert.match(fix,/const MAX_VIDEO_BYTES = 20 \* 1024 \* 1024/);
  assert.match(knowledge,/mediaFile\.size>20\*1024\*1024/);
  assert.match(worker,/const maxBytes=mediaType==="video"\?20\*1024\*1024:10\*1024\*1024/);
  assert.match(cms,/uploadVisitorMediaToR2/);
  assert.match(knowledge,/hubaish:upload-progress/);
});


test("service drawer opening does not let the legacy opener steal focus after the form moves into a dialog", () => {
  const lifeTools = read("www/life-tools.js");
  assert.match(lifeTools,/if\s*\(form\?\.closest\('dialog\.ux-drawer\[open\]'\)\)\s*return;/);
});


test("district navigation reapplies its highlight after the district list is asynchronously redrawn", () => {
  assert.match(app,/let navigationMutationObserver = null;/);
  assert.match(app,/navigationMutationObserver = new MutationObserver/);
  assert.match(app,/navigationMutationObserver\.observe\(highlightHost,\s*\{\s*childList:\s*true,\s*subtree:\s*true\s*\}\)/);
  assert.match(app,/if\s*\(navigationMutationObserver\)\s*\{\s*navigationMutationObserver\.disconnect\(\)/);
});

test("portaled notifications and live alerts reserve separate scrollable touch areas", () => {
  assert.match(styles,/\.updates-panel\.is-portaled>\.updates-list\{[\s\S]*?flex:0 0 auto!important;[\s\S]*?min-height:38px!important;[\s\S]*?overflow-y:auto!important;/);
  assert.match(styles,/\.updates-panel\.is-portaled>#smartAlertsFeed\{[\s\S]*?flex:1 1 auto!important;[\s\S]*?min-height:0!important;[\s\S]*?overflow-y:auto!important;/);
  assert.match(styles,/\.updates-panel\.is-portaled>\.updates-list>\.updates-item\{[\s\S]*?pointer-events:auto!important;/);
});

test("single Speed Dial disables its touch target during the original scroll fade and clears navigation", () => {
  const account = read("www/account.js");
  const floatingCss = read("www/account.css");
  const shellStyles = read("www/mobile-shell.css");
  assert.match(account,/function setupFloatingControlsAutoHide\(\)/);
  assert.match(account,/controls\(\)\.forEach\(node=>node\.classList\.add\('is-scroll-hidden'\)\)/);
  assert.match(account,/if\(\$\('#hubaishQuickFabWrap'\)\?\.classList\.contains\('is-open'\)\)return/);
  assert.match(floatingCss,/\.hubaish-quick-fab-wrap\.is-scroll-hidden\{[^}]*pointer-events:none!important/);
  assert.match(floatingCss,/\.hubaish-quick-fab-wrap\.is-scroll-hidden>\.hubaish-quick-fab-toggle\{pointer-events:none!important/);
  assert.match(shellStyles,/html body main\.container\{padding-bottom:calc\(104px \+ env\(safe-area-inset-bottom,0px\)\)!important\}/);
});

test("polished interactions use local palette tokens and respect direction and reduced motion", () => {
  const interactionStyles = read("www/light-mode-refinement.css");
  const favoriteMirror = read("www/assets/smart-favorites.js");
  assert.match(html, /theme-glyph-sun/);
  assert.match(html, /theme-glyph-moon/);
  assert.match(app, /themeToggle\.dataset\.themeIcon = state\.theme === 'dark' \? 'sun' : 'moon'/);
  assert.match(app, /syncBottomNavIndicator\(\)/);
  assert.match(app, /document\.documentElement\.dir === 'rtl' \? -1 : 1/);
  assert.match(app, /toast-check-icon/);
  assert.match(app, /options\.actionLabel \? 5000 : 2400/);
  assert.match(smartFavorites, /if \(saved\) animateSaveBurst\(key\)/);
  assert.match(smartFavorites, /actionLabel: undoLabels\[lang\]/);
  assert.equal(favoriteMirror, smartFavorites);
  assert.match(notifications, /pulseUnreadArrival\(\);\s*for\(const item of newItems/);
  assert.match(interactionStyles, /--hb-ui-emerald:#063B2C/);
  assert.match(interactionStyles, /--hb-ui-gold-champagne:#DFBC64/);
  assert.match(interactionStyles, /html\[dir="ltr"\].*hubaish-quick-fab-wrap/);
  assert.match(interactionStyles, /\.hubaish-quick-fab-toggle>svg\{transition:opacity/);
  assert.doesNotMatch(interactionStyles, /\.hubaish-quick-fab-toggle::after\{\s*content:"×"/);
  assert.match(interactionStyles, /body:has\(#view-heritage\.active #heritageRouteScreens \[data-heritage-screen\]:not\(\[hidden\]\)\)[\s\S]*?visibility:hidden!important/);
  assert.match(interactionStyles, /prefers-reduced-motion:reduce/);
  assert.match(read("www/sw.js"), /self-healing-v145/);
});

test("services landing keeps six balanced cards and prevents Arabic word breaking", () => {
  const ux = read("www/ux-polish.js");
  const css = read("www/ux-polish.css");
  assert.match(ux, /const entryItems=\[/);
  assert.equal((ux.match(/\['(?:facilities|jobs|requests|lost|community|unified)'/g) || []).length, 6);
  assert.match(css, /\.ux-services-entry-grid\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(css, /\.ux-services-entry-copy[\s\S]*?overflow-wrap:normal!important;word-break:normal!important;hyphens:none!important/);
  assert.doesNotMatch(css, /\.ux-services-entry-copy[^}]*overflow-wrap:anywhere/);
  assert.match(ux, /مسار يجمع مبادرات المجتمع وخيرات حبيش والتأهيل المهني وفرص المشاركة والرعاية/);
  assert.match(ux, /value>0/);
  assert.match(ux, /wallet\.hidden=!?\(?Number\(points\.textContent\|\|0\)>0\)?/);
});

test("services pages expose written back and details close controls", () => {
  const ux = read("www/ux-polish.js");
  const back = read("www/app-experience-controls.js");
  assert.match(ux, /create\('button','ux-services-back','← رجوع'\)/);
  assert.match(ux, /english\?'← Back':'← رجوع'/);
  assert.match(ux, /data-services-details-close/);
  assert.match(ux, /tabs\.nav\.remove\(\);stage\.append\(entry,screensRoot\)/);
  assert.doesNotMatch(ux, /tabs\.panels\.forEach\(panel=>panel\.remove\(\)\)/);
  assert.match(ux, /panel\.hidden=key!==id;panel\.setAttribute\('aria-hidden',String\(key!==id\)\)/);
  assert.match(ux, /إغلاق ✕/);
  assert.match(back, /HubaishUXServicesBack\?\.\(\)/);
  assert.ok(back.includes('registration?.catch?.(() => {})'));
});

test("community initiatives are separated into three internal panels with one visible panel", () => {
  const ux = read("www/ux-polish.js");
  const css = read("www/ux-polish.css");
  for (const key of ["news", "activity", "contribute"]) {
    assert.ok(ux.includes(key + ":["), "community panel mapping includes " + key);
    assert.ok(ux.includes("data-community-service-tab"), "community panel has a visible control");
  }
  assert.match(ux, /communityPanels\.querySelectorAll\('\[data-community-service-panel\]'\)\.forEach\(item=>\{item\.hidden=item\.dataset\.communityServicePanel!==id\}\)/);
  assert.match(css, /\.ux-services-community-tabs\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
});

test("job portals remain visible with clear external-source states and local cache", () => {
  const jobs = read("www/jobs.js");
  const html = read("www/index.html");
  assert.match(jobs, /make\('section', 'job-source-details'\)/);
  assert.doesNotMatch(jobs, /make\('details', 'job-source-details'\)/);
  for (const name of ["YemenHR", "UNICEF", "Upwork", "Bayt"]) assert.ok(jobs.includes(name), name + " portal exists");
  assert.match(jobs, /JOBS_SECURITY_NOTE/);
  assert.match(jobs, /portalDetails\.append\(make\('p', 'job-security-note', JOBS_SECURITY_NOTE\)\)/);
  assert.match(jobs, /external_source_deferred/);
  assert.match(jobs, /deferredWithoutResults/);
  assert.match(jobs, /cached\.items, updatedAt: cached\.updatedAt/);
  assert.match(jobs, /لا توجد فرص محددة حالياً/);
  assert.match(jobs, /تعذّر التحديث الآن — أعد المحاولة/);
  assert.match(jobs, /OPEN_JOBS_CACHE_KEY/);
  assert.match(jobs, /officialJobsUpdated/);
  assert.doesNotMatch(html, /class="small muted job-security-note"/);
});

test("More uses localized vertical rows and full-page back navigation without dropping protected entries", () => {
  const appSource = read("www/app.js");
  const uxCss = read("www/ux-polish.css");
  const refinementCss = read("www/light-mode-refinement.css");
  for (const key of ["assistant", "explore", "gallery", "contribute", "settings", "offline", "admin"]) {
    assert.ok(appSource.includes("['" + key + "'"), "protected More entry exists: " + key);
  }
  assert.doesNotMatch(appSource, /more-guide-shortcuts|quickDestinations|انتقل مباشرة/);
  assert.match(appSource, /more-progress-entry/);
  assert.match(appSource, /تقدّمك في الاستكشاف/);
  assert.match(appSource, /Your exploration progress/);
  assert.match(appSource, /'← رجوع'/);
  assert.match(appSource, /'← Back'/);
  assert.match(appSource, /window\.HubaishUXMoreBack=backFromMorePage/);
  assert.match(appSource, /history\.pushState\(\{hubaishMore:key\}/);
  assert.match(appSource, /if\(!view\.classList\.contains\('active'\)\)return false/);
  assert.match(appSource, /data-settings-language/);
  assert.match(appSource, /data-settings-appearance/);
  assert.match(appSource, /moveOfflineStatus/);
  assert.match(uxCss, /#view-more \.more-nav-group-entries\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
  assert.match(refinementCss, /#view-more \.more-nav-group-entries\{display:grid;grid-template-columns:minmax\(0,1fr\)/);
  assert.doesNotMatch(refinementCss, /#view-more \.more-nav-group-entries\{[^}]*grid-template-columns:repeat\(2/);
  assert.match(uxCss, /#view-more \.more-tab-label\{[^}]*white-space:nowrap/);
  assert.match(uxCss, /#view-more \.more-details-close/);
});

test("shared gallery returns to its entry section and reselecting an active bottom tab closes section pages", () => {
  const appSource = read("www/app.js");
  const back = read("www/app-experience-controls.js");
  const accountCss = read("www/account.css");
  const ux = read("www/ux-polish.js");
  const uxMirror = read("www/assets/ux-polish.js");
  assert.match(appSource, /if \(route === 'gallery'\) sharedGalleryEntrySource = 'heritage'/);
  assert.match(appSource, /if\(key==='gallery'\)sharedGalleryEntrySource='more'/);
  assert.match(appSource, /window\.HubaishGalleryEntrySource=\(\)=>sharedGalleryEntrySource/);
  assert.match(appSource, /if\(key==='gallery'&&sharedGalleryEntrySource==='more'\)sharedGalleryEntrySource=null/);
  assert.match(appSource, /if \(state\.tab === tab\)[\s\S]*?showHeritageLanding\(\)[\s\S]*?HubaishUXServicesBack\?\.\(\)[\s\S]*?HubaishUXMoreBack\?\.\(\)/);
  assert.match(appSource, /back:'← رجوع'/);
  assert.match(appSource, /back:'← Back'/);
  assert.match(back, /HubaishUXMoreBack\?\.\(\)/);
  assert.match(accountCss, /body\.is-speed-dial-context-hidden \.hubaish-quick-fab-wrap/);
  assert.match(accountCss, /body\.hubaish-overlay-open \.hubaish-quick-fab-wrap/);
  assert.match(ux, /AR:\{facilities:'المرافق والخدمات',jobs:'الوظائف والمهارات'/);
  assert.equal(uxMirror, ux, "the mirrored UX module remains byte-identical");
});

test("compact top header controls remain available without horizontal overflow at 360dp", () => {
  const css = read("www/mobile-shell.css");
  const htmlSource = read("www/index.html");
  const account = read("www/account.js");
  const experience = read("www/experience-upgrades.js");
  assert.match(css, /@media \(min-width: 360px\) and \(max-width: 412px\)/);
  assert.match(css, /\.app-header-actions \{[\s\S]*?gap: 2px !important/);
  for (const id of ["themeToggleBtn", "languagePickerButton", "favOpenBtn", "updatesBell"]) assert.ok(htmlSource.includes('id="' + id + '"'));
  assert.match(account, /account-header-button/);
  assert.match(account, /app-header-social/);
  assert.match(experience, /quick-qr-open/);
});

test("More and Heritage gallery entry points mount the same media archive, whose empty state invites contributions", () => {
  const appSource = read("www/app.js");
  const gallerySource = read("www/gallery.js");
  assert.match(appSource, /move\('#hubaishGallery',pane\('gallery'\)\)/);
  assert.match(appSource, /const gallery = document\.getElementById\('hubaishGallery'\)/);
  assert.match(appSource, /mount\.append\(gallery\)/);
  assert.match(appSource, /syncMoreGalleryEmptyState/);
  assert.match(gallerySource, /t\(\)\.invitation/);
  assert.match(gallerySource, /data-gallery-add-media/);
});


test("More sticky page offset follows the measured responsive app header height", () => {
  const uxSource = read("www/ux-polish.js");
  const uxCss = read("www/ux-polish.css");
  const helperStart = uxSource.indexOf("function setupHeaderHeightVariable()");
  const initializeStart = uxSource.indexOf("function initialize()");
  const helper = uxSource.slice(helperStart, initializeStart);

  assert.ok(helperStart >= 0, "header-height synchronizer exists");
  assert.match(helper, /const header = \$\('#appHeader'\)/);
  assert.match(helper, /header\.getBoundingClientRect\(\)\.height/);
  assert.match(helper, /root\.style\.setProperty\('--app-header-height'/);
  assert.match(helper, /new ResizeObserver\(update\)/);
  assert.match(uxSource.slice(initializeStart), /setupHeaderHeightVariable\(\)/);
  assert.match(uxCss, /#view-more \.more-page-head\{[^}]*top:calc\(var\(--app-header-height,60px\) \+ 5px\)/);
});

test('Win-Win Playwright reopens the portal through the visible Home Services shortcut', () => {
  const playwright = read('scripts/smart-win-win-hub.playwright.mjs');
  const start = playwright.indexOf('async function openServices(page) {');
  const end = playwright.indexOf('async function runTheme(browser, theme) {', start);
  const openServices = playwright.slice(start, end);

  assert.ok(start >= 0);
  assert.ok(end > start);
  assert.match(openServices, /#homeDashboard \[data-home-destination="services"\]/);
  assert.doesNotMatch(openServices, /#wwhHomeShortcut/);
});

test('Win-Win Playwright selects request and partner districts through the visible custom-select sheet', () => {
  const playwright = read('scripts/smart-win-win-hub.playwright.mjs');
  const districts = JSON.parse(read('www/data/district-profile.json')).subDistricts;
  for (const id of ['wwhRequestDistrict', 'wwhGoldDistrict']) {
    assert.doesNotMatch(playwright, new RegExp("page\\.locator\\('#" + id + "'\\)\\.selectOption"));
    assert.ok(playwright.includes("portal?.querySelector('#" + id + "')?.options.length === 23"));
  }
  assert.match(playwright, /\.custom-select-backdrop:not\(\[hidden\]\) \.custom-select-option/);
  assert.ok(districts.includes('تقيل العقاب'));
  assert.ok(districts.includes('شباع'));
});

test('Win-Win Playwright uses current Services entry screens for jobs, facilities, community and requests', () => {
  const playwright = read('scripts/smart-win-win-hub.playwright.mjs');
  const start = playwright.indexOf('  const returnToServicesEntry = async () => {');
  const end = playwright.indexOf("  await page.locator('.nav-btn[data-tab=\"home\"]').click();", start);
  const navigation = playwright.slice(start, end);
  assert.ok(start >= 0);
  assert.ok(end > start);
  for (const id of ['jobs', 'facilities', 'community', 'requests']) {
    assert.ok(navigation.includes('data-services-open="' + id + '"'));
    assert.ok(navigation.includes('data-service-screen="' + id + '"'));
  }
  assert.match(navigation, /data-services-back/);
  assert.ok(navigation.includes('#hubaishFieldServices [data-facilities-tab="directory"]'));
  assert.ok(navigation.includes('#hubaishFieldServices [data-facilities-tab="education"]'));
  assert.ok(navigation.includes('[data-community-service-tab="activity"]'));
  assert.ok(navigation.includes('[data-community-service-panel="activity"]'));
  assert.ok(navigation.includes('[data-service-screen="lost"]'));
  assert.ok(navigation.includes('#communityLostForm'));
  assert.ok(playwright.includes("window.HubaishOpenDailyTool('exchange')"));
  assert.ok(playwright.includes('#hubaishDailyToolsDialog .hubaish-daily-tool-tabs [role="tab"]'));
  assert.ok(playwright.includes('#hubaishDailyToolsDialog [data-currency-preset="500"]'));
  assert.ok(playwright.includes("window.HubaishOpenLibraryRoute('reader')"));
  assert.ok(playwright.includes("window.HubaishOpenLibraryRoute('catalog')"));
  assert.ok(playwright.includes('#hubaishDualWhatsAppSheet[open]'));
  assert.doesNotMatch(playwright, /\[data-heritage-pane="library"\]/);
  assert.ok(playwright.includes('assert.equal(await adminTabs.count(), 6)'));
  assert.match(playwright, /\['review','rates','alerts','publish','verified','system'\]/);
  assert.ok(playwright.includes("assert.equal(await publishTab.getAttribute('aria-selected'), 'true'"));
  assert.ok(playwright.includes('[data-ux-panel="rates"] #dailyRatesAdmin'));
  assert.ok(playwright.includes('.ux-live-count[data-admin-shortcut-count="review"]'));
  assert.ok(navigation.includes("window.HubaishJobsSwitchView('add')"));
  assert.match(navigation, /data-job-view-panel="add"/);
  assert.doesNotMatch(navigation, /ux-services-tabs/);
});
