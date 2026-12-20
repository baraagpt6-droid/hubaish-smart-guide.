import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const account = read('www/account.js');
const market = read('www/market.js');
const worker = read('cloudflare-worker/worker.js');
const identity = read('cloudflare-worker/account-identity.js');
const polish = read('www/ux-polish.js');
const lifeTools = read('www/life-tools.js');
const runtimeAudit = read('scripts/audit-runtime.mjs');

test('runtime audit isolates authenticated account-block requests behind localhost CORS fixtures', () => {
  assert.ok(runtimeAudit.includes("'/identity/account/blocks': { blocks: [] }"));
  assert.ok(runtimeAudit.includes("'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS'"));
  assert.ok(runtimeAudit.includes("'access-control-allow-headers': 'accept,authorization,content-type'"));
  assert.ok(runtimeAudit.includes("if (path === '/identity/account/blocks')"));
});

test('account entry keeps visitor browsing open and provides local-only worker override with a fixed allowlist', () => {
  assert.match(account, /const PRODUCTION_WORKER = 'https:\/\/hubaish-cms\.baraagpt6\.workers\.dev'/);
  assert.match(account, /location\.hostname==='localhost'/);
  assert.match(account, /\['10\.0\.2\.2','127\.0\.0\.1','localhost'\]/);
  assert.match(account, /url\.port==='8787'/);
  assert.match(account, /return PRODUCTION_WORKER/);
  assert.match(account, /localTestModeAvailable/);
  assert.match(account, /debugCode/);
});

test('Android account sessions use the Keystore bridge, and every API request carries Bearer authorization', () => {
  assert.match(account, /HubaishSecureStorage/);
  assert.match(account, /writeAccountStorage\('session',session\)/);
  assert.match(account, /removeAccountStorage\('session'\)/);
  assert.match(account, /headers\.set\('Authorization','Bearer '\+session\)/);
  assert.match(account, /fetchWithSession:authorizedFetchJSON/);
});

test('Email OTP UI validates email locally, supports 6-digit OTP and offers email changes with Arabic guidance', () => {
  assert.match(account, /inputMode='email'/);
  assert.match(account, /input\.setCustomValidity/);
  assert.match(account, /function sixDigitControl/);
  assert.match(account, /getCode\(\)/);
  assert.match(account, /button\(t\('changeEmail'/);
  assert.match(account, /انتظر انتهاء العدّاد/);
  assert.match(account, /رمز التحقق غير صحيح/);
  assert.match(account, /انتهت صلاحية الرمز/);
  assert.match(account, /تجاوزت عدد المحاولات المسموح/);
  assert.match(account, /تعذر الاتصال بالخادم/);
});

test('marketplace POST requires the authenticated account on the client and Worker, while public GET stays open', () => {
  assert.ok(market.includes("if (!account?.requireLogin?.())"));
  assert.ok(market.includes("const currentUser = account.getCurrentUser?.()"));
  assert.ok(market.includes("currentUser?.role !== 'seller'"));
  assert.ok(market.includes("ترقية حسابي إلى بائع"));
  assert.ok(market.includes("document.getElementById('marketAddButton')"));
  assert.doesNotMatch(market,/document\.getElementById\('uxOpenMarketForm'\)/);
  assert.match(market, /publishConsent:\s*form\.querySelector\('\[name="publishConsent"\]'\)\?\.checked === true/);
  assert.ok(read('www/index.html').includes('name="publishConsent" required> أؤكد أن بيانات الإعلان صحيحة'));
  assert.match(market, /window\.HubaishAccount\?\.fetchWithSession/);
  assert.match(market, /window\.HUBAISH_WORKER_BASE/);
  assert.ok(worker.includes('req.method==="POST"&&(requestedPath==="/api/marketplace"||requestedPath==="/api/listings"||requestedPath==="/public/community-submissions")'));
  assert.ok(worker.includes('submissionBody.type==="marketplace"'));
  assert.ok(worker.includes('!submissionBody.website'));
  assert.match(worker, /resolveIdentityAccount\(req,env\)/);
  assert.match(identity, /export async function resolveIdentityAccount/);
});


test('account identity events update both the header tooltip and the More account profile with email verification state', () => {
  const more = read('www/app.js');
  assert.match(account, /emailVerified:active\?\.emailVerified===true/);
  assert.match(account, /active\.emailVerified\?'بريد موثّق'/);
  assert.match(more, /user\?\.email/);
  assert.match(more, /const isEnglish=state\.lang==='EN'/);
  assert.match(more, /verified:'Verified email'/);
  assert.match(more, /verified:'بريد موثّق'/);
  assert.ok(more.includes("user.emailVerified?' · '+labels.verified:' · '+labels.emailAccount"));
  assert.match(more, /hubaish:account-change/);
});

test('market API host updates when account.js loads after market.js and favorites prompt guest sign-in', () => {
  assert.match(market, /window\.addEventListener\('hubaish:worker-base-ready'/);
  assert.match(account, /document\.dispatchEvent\(new CustomEvent\('hubaish:worker-base-ready'/);
  assert.match(account, /سجّل الدخول بالبريد الإلكتروني لمزامنة المفضلة عبر أجهزتك/);
});


test('Hubaish Market keeps all 38 deduplicated local entries and exposes only one market join button', () => {
  assert.match(market, /deduplicateLocalDirectory\(LOCAL_DIRECTORY\)/);
  assert.match(market, /searchableTerms=normalizeArabic\(searchable\)\.split/);
  assert.match(market, /searchableTerms\.includes\(term\)/);
  assert.doesNotMatch(market, /\/بن\|قهو\|عسل/);
  assert.match(read('www/index.html'), /id="marketAddButton"[^>]*>انضم إلى سوق حبيش<\/button>/);
  assert.doesNotMatch(polish, /uxOpenMarketForm/);
  assert.doesNotMatch(read('www/ux-polish.js'), /uxOpenMarketForm/);
});

test('community report UI uses an in-app accessible form and no prompt or alert dialogs', () => {
  const start=lifeTools.indexOf('async function reportRecord(');
  const end=lifeTools.indexOf('function handleDeepLink()',start);
  const report=lifeTools.slice(start,end);
  assert.ok(start>=0&&end>start);
  assert.match(report,/createElement\('dialog'\)/);
  assert.match(report,/community-report-consent/);
  assert.match(report,/community-reports/);
  assert.doesNotMatch(report,/window\.(?:prompt|alert)/);
});
