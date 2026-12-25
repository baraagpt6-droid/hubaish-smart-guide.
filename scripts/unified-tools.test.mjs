import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const html = read("www/index.html");
const life = read("www/life-tools.js");
const worker = read("cloudflare-worker/worker.js");
const officialRates = read("cloudflare-worker/official-rates.js");
const wrangler = read("cloudflare-worker/wrangler.toml");
const app = read("www/app.js");
const tabs = read("www/ux-polish.js");
const styles = read("www/styles.css");
const lifeStyles = read("www/life-tools.css");
const uxStyles = read("www/ux-polish.css");
const release = read("release-version.txt").trim();
const pagesWorkflow = read(".github/workflows/verify-pr-build.yml");
const uiWorkflow = read(".github/workflows/verify-pr.yml");

test("local exchange UI exposes both Yemen markets, rate cards and bounded quick amounts", () => {
  assert.match(html, /data-exchange-market="sanaa"[^>]*>صنعاء \/ إب/);
  assert.match(html, /data-exchange-market="aden"[^>]*>عدن/);
  for (const id of ["marketUsdBuy", "marketUsdSell", "marketSarBuy", "marketSarSell"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  for (const amount of ["100", "500", "1000", "5000"]) {
    assert.match(html, new RegExp('data-currency-preset="' + amount + '"'));
  }
  assert.doesNotMatch(html, /data-currency-preset="10000"/);
});

test("local exchange conversion uses the correct market bid and ask sides", () => {
  assert.match(worker, /LOCAL_MARKET_RATES_KEY="external:yemen-market-rates:v1"/);
  assert.match(worker, /async function getLocalMarketRates\(env\)/);
  assert.match(worker, /path==="\/api\/rates"/);
  assert.match(life, /DATA_WORKER \+ '\/api\/rates'/);
  assert.match(life, /if \(from === 'YER'\) value = amount \/ Number\(marketRates\[to\]\.sell\)/);
  assert.match(life, /else if \(to === 'YER'\) value = amount \* Number\(marketRates\[from\]\.buy\)/);
  assert.match(life, /else value = amount \* Number\(marketRates\[from\]\.buy\) \/ Number\(marketRates\[to\]\.sell\)/);
  assert.match(life, /CACHE_MARKET_RATES = 'hubaish\.yemen-market-rates\.v1'/);
  assert.match(life, /localStorage\.setItem\(CACHE_MARKET_RATES/);
});

test("local exchange distinguishes provider quote timestamps from server fetch time", () => {
  assert.match(worker, /function sourceUpdatedAtFromMarkets\(markets\)/);
  assert.match(worker, /sourceAgeHours:Number\.isFinite\(ageMs\)/);
  assert.match(worker, /stale\?"stale":"live"/);
  assert.match(life, /const sourceTimes = \['USD', 'SAR'\]/);
  assert.match(life, /آخر تحديث لدى المصدر/);
  assert.match(life, /آخر مزامنة للخادم/);
  assert.match(life, /sourceAgeHours > 24/);
});

test("both local markets have range-checked fallback references and scheduled live refresh", () => {
  assert.match(worker, /sanaa:\{name:"صنعاء \/ إب"/);
  assert.match(worker, /aden:\{name:"عدن"/);
  assert.match(worker, /ranges=\{sanaa:\{USD:\[200,1500\],SAR:\[50,400\]\},aden:\{USD:\[700,5000\],SAR:\[150,1200\]\}\}/);
  assert.match(worker, /sell>buy&&\(\(sell-buy\)\/buy\)<=0\.08/);
  assert.match(officialRates, /parseOfficialCentralBankReport/);
  assert.match(officialRates, /centralbank\.gov\.ye/);
  assert.match(officialRates, /refreshOfficialDailyRates/);
  assert.match(worker, /sell>buy&&\(\(sell-buy\)\/buy\)<=0\.08/);
  assert.match(worker, /\["Yemen local market rates",\(\)=>refreshYemenMarketRates\(env\)\]/);
  assert.match(wrangler, /crons\s*=\s*\["0 \*\/6 \* \* \*"\]/);
  assert.match(worker, /path==="\/api\/admin\/rates"/);
  assert.match(worker, /actor\.role!=="super_admin"/);
});

test("Hubaish weather card exposes a complete cached daily snapshot", () => {
  for (const id of ["weatherTemperature", "weatherDescription", "weatherLocation", "weatherHigh", "weatherLow", "weatherRainChance", "weatherHumidity", "weatherSunrise", "weatherSunset", "weatherUpdatedAt"]) {
    assert.match(html, new RegExp('id="' + id + '"'));
  }
  assert.match(html, /class="weather-location-region"[^>]*>مديرية حبيش، محافظة إب/);
  assert.match(html, /class="weather-location-separator"[^>]*>\s*•\s*</);
  assert.match(html, /class="weather-altitude"[^>]*>ارتفاع تقريبي\s*<span dir="ltr">2,200 م<\/span>/);
  assert.match(worker, /latitude:"14\.1167",longitude:"44\.1333"/);
  assert.match(worker, /sunrise,sunset/);
  assert.match(worker, /path==="\/api\/weather"/);
  assert.match(life, /const CACHE_WEATHER = 'hubaish\.weather\.open-meteo\.v1'/);
  assert.match(life, /DATA_WORKER \+ '\/api\/weather'/);
  assert.match(life, /localStorage\.setItem\(CACHE_WEATHER/);
  assert.match(life, /function renderWeatherSnapshot\(payload, cached = false\)/);
  assert.match(life, /initWeather\(\);/);
});

test("services and admin navigation use the current seven-section and six-section owners", () => {
  for (const label of ["أضف خدمتك", "المرافق والخدمات", "الحرفيون والطلبات", "الوظائف والمهارات", "المقترحات والمبادرات", "المفقودات والموجودات", "المنظومة الموحدة"]) {
    assert.ok(tabs.includes(label), "Missing service tab: " + label);
  }
  for (const label of ["طابور المراجعة الموحّد", "أسعار حبيش اليومية", "التنبيهات والإشعارات الفورية", "نشر إعلان أو محتوى", "التوثيق بالشارة الذهبية", "فحص النظام والصلاحيات"]) {
    assert.ok(tabs.includes(label), "Missing admin tab: " + label);
  }
  assert.match(tabs, /move\('#reliefwebUpdates', 'community'\)/);
  assert.match(tabs, /move\('\.community-initiatives', 'community'\)/);
  assert.match(tabs, /window\.HubaishUXOpenServices\s*=\s*id\s*=>\s*openServiceScreen\(id\|\|'facilities'\)/);
  assert.doesNotMatch(app, /initAdminSubtabs\(\);/);
  assert.doesNotMatch(app, /initServicesSubtabs\(\);/);
  assert.match(uxStyles, /\.ux-services-tabs\{[^}]*grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(uxStyles, /\.ux-admin-tabs\{[^}]*grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  assert.match(uxStyles, /@media\(max-width:700px\)\{[\s\S]*?\.ux-services-tabs\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important\}[\s\S]*?\.ux-admin-tabs\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important\}/);
});

test("day and night themes define explicit readable cards, controls and tab states", () => {
  for (const token of ["#13261d", "#183024", "#f4f1ea", "#b8923a", "#F7F8F5", "#F2F6F3", "#BDCEC5", "#17382B"]) {
    assert.ok(styles.includes(token) || lifeStyles.includes(token) || uxStyles.includes(token), "Missing contrast token " + token);
  }
  assert.match(uxStyles, /html\[data-theme="dark"\] \.ux-tab-button:not\(\.is-active\)/);
  assert.match(uxStyles, /html\[data-theme="light"\] \.ux-tab-button:not\(\.is-active\)/);
  assert.match(lifeStyles, /html\[data-theme="dark"\]/);
  assert.match(lifeStyles, /html\[data-theme="light"\]/);
});

test("global search results and favorites keep safe public call and WhatsApp actions", () => {
  assert.match(life, /window\.HubaishKnowledge\?\.allRecords\?\.\(\)/);
  assert.match(life, /function extractPublicPhone\(card\)/);
  assert.match(life, /href = 'tel:' \+ item\.phone/);
  assert.match(life, /https:\/\/wa\.me\//);
  assert.match(life, /CACHE_SEARCH_FAVORITES = 'hubaish\.search-favorites\.v1'/);
  assert.match(life, /function renderExternalFavorites\(target\)/);
  assert.match(app, /renderExternalFavorites\?\.\(target\)/);
});

test("pages-only PRs skip only the Android build job and retain independent UI/Playwright verification", () => {
  assert.match(pagesWorkflow, /if: \$\{\{ !contains\(github\.event\.pull_request\.title, '\[pages-only\]'\) \}\}/);
  assert.match(uiWorkflow, /name: Playwright Google Chrome 360px–1440px/);
  assert.match(uiWorkflow, /node scripts\/audit-runtime\.mjs/);
});

test("release guard keeps 1.0.427 and Build 445 without publish markers", () => {
  assert.equal(release, "1.0.427");
  assert.match(html, /application-release" content="1\.0\.427"/);
  assert.match(html, /application-version-code" content="445"/);
  assert.match(html, /data-build="445" data-version-name="1\.0\.427"/);
});
