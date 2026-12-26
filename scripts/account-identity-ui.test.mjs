import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const html = read("www/index.html");
const account = read("www/account.js");
const css = read("www/account.css");
const polishCss = read("www/light-mode-refinement.css");
const shell = read("www/sw.js");
const districts = JSON.parse(read("www/data/district-profile.json")).subDistricts;
const identity = read("cloudflare-worker/account-identity.js");
const schema = read("cloudflare-worker/account-identity.sql");
const worker = read("cloudflare-worker/worker.js");
const experience = read("www/experience-upgrades.js");

test("visitor-first account entry adds account and community controls to the global header", () => {
  assert.ok(account.includes("accountHeaderButton"));
  assert.ok(account.includes("hubaishFacebookHeader"));
  assert.ok(account.includes("openDialog"));
  assert.ok(html.includes('href="https://www.facebook.com/share/g/1JMCzDUsdZ/"') || account.includes("facebook.com/share/g/1JMCzDUsdZ"));
  assert.ok(account.includes("visitor") || account.includes("currentUser"));
  assert.ok(!html.includes("id=\"hubaishAccountDialog\""));
});

test("account dialog retries live identity config after startup failure and refreshes an open dialog", () => {
  assert.match(account, /let configLoaded\s*=\s*false/);
  assert.match(account, /async function refreshIdentityConfig\(\)/);
  assert.match(account, /if\(!configLoaded\)\{\s*window\.requestAnimationFrame\(\(\)=>\{void refreshIdentityConfig\(\)\.then/);
  assert.match(account, /function refreshOpenAccountForm\(\)[\s\S]*?if\(!dialog\?\.open\|\|currentUser\|\|adminUser\|\|otpStage\)return/);
  assert.match(account, /void refreshIdentityConfig\(\)\.then/);
});

test("identity dialog provides separate login, registration, OTP reset and admin gateway flows", () => {
  for (const marker of ["hubaishAccountDialog","account-otp-grid","debugCode","resetToken","openAdminPortal","switchMoreTab('admin')","renderAdminDashboard"]) {
    assert.ok(account.includes(marker), "Missing account flow marker " + marker);
  }
  for (const marker of ["Google","/identity/auth/otp/start","/identity/auth/otp/verify","/identity/auth/password/reset","/identity/auth/google"]) {
    assert.ok(account.includes(marker), "Missing authentication route " + marker);
  }
  assert.ok(account.includes("hubaish_worker_session"));
  assert.ok(account.includes("cloudAdminCard"));
});

test("email password sign-in is directly available from the login dialog without OTP", () => {
  const passwordStart = account.indexOf("if(mode==='login'&&passwordMode)");
  const passwordEnd = account.indexOf("if(!otpStage){", passwordStart);
  assert.ok(passwordStart >= 0 && passwordEnd > passwordStart, "password mode must render before the OTP branch");
  const passwordBranch = account.slice(passwordStart, passwordEnd);
  assert.match(passwordBranch, /field\(t\('password'\),'password','password'\)/);
  assert.match(passwordBranch, /api\('\/identity\/auth\/password\/login','POST',\{email:email\.input\.value,password:pass\.input\.value\}\)/);
  assert.match(passwordBranch, /acceptSession\(result\)/);
  assert.doesNotMatch(passwordBranch, /\/identity\/auth\/otp\/start/);
  assert.match(account, /if\(mode==='login'\)content\.append\(button\(t\('passwordLogin'\),'account-link',\(\)=>\{passwordMode=true;render\(\);\}\)\)/);
});
test("duplicate-email errors are localized and the Arabic status keeps RTL punctuation ordered", () => {
  assert.ok(account.includes("existingEmailAccount:'يوجد حساب مسجّل بهذا البريد الإلكتروني مسبقاً — انتقل إلى تبويب تسجيل الدخول.'"));
  assert.ok(account.includes('An account already exists for this email'));
  assert.ok(account.includes("statusNode.dir=lang()==='AR'?'rtl':'auto'"));
  assert.ok(css.includes('unicode-bidi:plaintext'));
});

test("buyer dashboard shows one buyer-tools heading and account dialog clears the bottom navigation safe area", () => {
  assert.ok(account.includes("content.append(make('p','account-dashboard-heading'"));
  const buyerStart = account.indexOf('function renderBuyerTools(');
  const buyerEnd = account.indexOf('async function syncFavorites', buyerStart);
  const buyerTools = account.slice(buyerStart, buyerEnd);
  assert.doesNotMatch(buyerTools, /make\('h3','',t\('buyerPanel'\)\)/);
  assert.ok(css.includes('inset-block-end:calc(var(--app-nav-height,68px)'));
  assert.ok(css.includes('env(safe-area-inset-bottom,0px)'));
  const openDialogRule = css.match(/\.account-dialog\[open\]\{([^}]*)\}/)?.[1] || "";
  assert.match(openDialogRule, /max-height:min\(/);
  assert.match(openDialogRule, /min-height:0/);
});

test("seller sub-district selector is loaded from the approved 22-district local reference", () => {
  assert.equal(districts.length, 22);
  assert.ok(account.includes("./data/district-profile.json"));
  assert.ok(account.includes("loadDistrictOptions"));
  assert.ok(account.includes("name.trim().slice(0,80)"));
  assert.ok(!account.includes("data.subDistricts.map(name=>clean(name,80))"));
  assert.ok(!account.includes("ربع ظلمة"));
});

test("buyer and seller dashboards expose synchronized favorites, job applications and moderated commerce", () => {
  for (const marker of ["/identity/buyer/favorites","/identity/buyer/job-applications","/identity/seller/shop","/identity/seller/products","/identity/seller/discounts","/identity/media","previewShop","shareKnowledge","contributionOpen"]) {
    assert.ok(account.includes(marker), "Missing role feature " + marker);
  }
  assert.ok(identity.includes("status: \"pending\""));
  assert.ok(identity.includes("WHERE status='approved'"));
  assert.ok(identity.includes("new Uint8Array(await crypto.subtle.digest"));
  assert.ok(identity.includes("new Uint8Array(await crypto.subtle.sign"));
  assert.ok(identity.includes("new Uint8Array(bits)"));
  assert.ok(schema.includes("CREATE TABLE IF NOT EXISTS seller_shops"));
  assert.ok(schema.includes("CREATE TABLE IF NOT EXISTS seller_products"));
  assert.ok(schema.includes("CREATE TABLE IF NOT EXISTS seller_discounts"));
  assert.ok(schema.includes("CREATE TABLE IF NOT EXISTS account_media"));
  assert.ok(worker.includes("handleIdentityRoute"));
});

test("local identity controls are separated from production environment variables", () => {
  const config = read("cloudflare-worker/wrangler.toml");
  assert.ok(identity.includes("AUTH_LOCAL_TEST_MODE"));
  assert.ok(identity.includes("localhost"));
  assert.ok(!config.includes("AUTH_LOCAL_TEST_MODE"));
  assert.ok(!config.includes("RESEND_API_KEY"));
  assert.ok(!config.includes("GOOGLE_CLIENT_ID"));
});

test("welcome screen keeps the original parent heritage emblem and the official app logo in the global header", () => {
  const splashStart = html.indexOf('<div id="appSplash"');
  const splashEnd = html.indexOf('<header id="appHeader"', splashStart);
  const splashMarkup = splashStart >= 0 && splashEnd > splashStart ? html.slice(splashStart, splashEnd) : "";
  assert.ok(splashMarkup.includes('class="welcome-visual"'));
  assert.ok(splashMarkup.includes('class="hudhud-v15-logo"'));
  assert.ok(splashMarkup.includes('./assets/images/hudhud-v15-logo-transparent.png'));
  assert.ok(splashMarkup.includes('id="welcomeAudioToggle"'));
  assert.ok(!splashMarkup.includes("welcome-current-logo"));
  assert.ok(!splashMarkup.includes('<svg viewBox="0 0 320 150"'));
  assert.ok(html.includes('class="app-header-logo" src="./assets/images/ali-ahmad-qasim/hubaish-new-logo.webp"'));
  const splash = read("www/splash.js");
  assert.match(splash, /welcomeHoldDuration\s*=\s*420/);
  assert.ok(splash.includes("hubaish:hudhud-finalized"));
});

test("single Speed Dial exposes the four correct utility labels and the Smart Assistant in Arabic and English", () => {
  for (const marker of ["function addQuickFab","hubaishQuickFabWrap","dataset.speedDialAction","dataset.dailyTool","weather:'الطقس'","exchange:'أسعار الصرف'","prayer:'مواقيت الصلاة'","qibla:'بوصلة القبلة'","weather:'Weather'","exchange:'Exchange rates'","prayer:'Prayer times'","qibla:'Qibla compass'","Smart Assistant","مساعد حبيش الذكي"]) {
    assert.ok(account.includes(marker), "Missing Speed Dial requirement " + marker);
  }
  assert.doesNotMatch(account, /اتصالات|Calls/);
  assert.ok(css.includes(".hubaish-quick-fab-wrap"));
  assert.ok(css.includes("prefers-reduced-motion"));
  assert.ok(css.includes("html[data-theme=\"dark\"] .account-dialog .account-admin-access"));
  assert.ok(css.includes("html[data-theme=\"dark\"] .account-dialog .account-link"));
});

test("single Speed Dial opens each real daily tool and pauses its scroll fade while open", () => {
  assert.ok(account.includes("function setupFloatingControlsAutoHide()"));
  assert.ok(account.includes("is-scroll-hidden"));
  assert.ok(account.includes("window.addEventListener('scroll'"));
  assert.ok(account.includes("document.addEventListener('scroll',onScroll"));
  assert.ok(account.includes("document.addEventListener('touchmove',onScroll"));
  assert.ok(account.includes("document.addEventListener('wheel',onScroll"));
  assert.ok(account.includes("window.setTimeout(revealFloatingControls"));
  assert.ok(account.includes("addQuickFab();setupFloatingControlsAutoHide();"));
  for (const key of ["weather","exchange","prayer","qibla"]) assert.ok(account.includes("makeToolItem('" + key + "'"));
  assert.match(account, /window\.HubaishOpenDailyTool\(key\)/);
  assert.match(account, /if\(\$\('#hubaishQuickFabWrap'\)\?\.classList\.contains\('is-open'\)\)return/);
  assert.ok(experience.includes("hubaishDailyToolsDialog"));
  assert.ok(experience.includes("dailyToolTab"));
  assert.ok(experience.includes("qibla-card"));
  assert.ok(experience.includes("window.HubaishOpenDailyTool"));
  assert.match(css, /\.hubaish-quick-fab-wrap\{[^}]*bottom:calc\(var\(--app-nav-height,68px\) \+ 21\.5px/s);
  assert.match(polishCss, /\.hubaish-quick-fab-menu\s*\{[^}]*width:min\(248px,calc\(100vw - 72px\)\)/s);
  assert.match(css, /\.hubaish-speed-dial-tools-grid\s*\{[^}]*repeat\(2,minmax\(0,1fr\)\)/s);
  assert.match(css, /\.hubaish-speed-dial-backdrop\{position:fixed/);
  assert.match(css, /\.hubaish-quick-fab-wrap\.is-scroll-hidden/);
});

test("account UI styles keep emerald text in gold active actions and cache account assets offline", () => {
  assert.ok(css.includes("#062C1E"));
  assert.ok(css.includes("#D4AF37"));
  assert.ok(shell.includes("'account.js'"));
  assert.ok(shell.includes("'account.css'"));
});


test('live Email OTP stays directly accessible and Google button never advertises an unavailable state', () => {
  assert.doesNotMatch(account,/التسجيل بالبريد الإلكتروني غير متاح حالياً/);
  assert.doesNotMatch(account,/تسجيل الدخول بحساب Google غير متاح حالياً/);
  assert.match(account,/const google=button\(t\('google'\)/);
  assert.doesNotMatch(account,/google\.disabled=!config\.googleEnabled/);
  assert.match(account,/googleSetupRequired/);
  assert.match(account,/if\(!config\.googleEnabled\|\|!config\.googleClientId\)/);
  assert.match(account,/send\.disabled=!\(config\.emailEnabled\|\|config\.localTestModeAvailable\)/);
});

test('account identity and admin requests have a strict abortable 4.5-second network deadline', () => {
  assert.ok(account.includes('const ACCOUNT_REQUEST_TIMEOUT_MS = 4500;'));
  assert.ok(account.includes('async function fetchJSONWithTimeout(url,options={},timeoutMs=ACCOUNT_REQUEST_TIMEOUT_MS)'));
  assert.ok(account.includes('new AbortController()'));
  assert.ok(account.includes('window.setTimeout(()=>controller.abort(),boundedTimeout)'));
  assert.ok(account.includes('await response.json()'));
  assert.ok(account.includes('fetchJSONWithTimeout(WORKER+path,request,ACCOUNT_REQUEST_TIMEOUT_MS)'));
  assert.ok(account.includes('fetchJSONWithTimeout(WORKER+path,request)'));
  assert.ok(!account.includes('response=await fetch(WORKER+path'));
  assert.ok(!account.includes("const response=await fetch(WORKER+'/auth/me'"));
  assert.ok(account.includes('async function authorizedFetchJSON(url,options={},timeoutMs=ACCOUNT_REQUEST_TIMEOUT_MS)'));
  assert.ok(account.includes('Math.min(ACCOUNT_REQUEST_TIMEOUT_MS,Math.max(1,Number(timeoutMs)||ACCOUNT_REQUEST_TIMEOUT_MS))'));
});

test('transient identity network failures preserve the existing session and cached user', () => {
  assert.ok(account.includes("error?.code==='NETWORK_TIMEOUT'||error?.code==='NETWORK_ERROR'||!error?.status||error.status>=500"));
  assert.ok(account.includes("currentUser=JSON.parse(readAccountStorage('user')||'null')"));
  assert.ok(account.includes('if(error?.status===401||error?.status===403)'));
  assert.ok(account.includes("removeAccountStorage('session');removeAccountStorage('user')"));
});

test('opening the account dialog paints synchronously and starts identity refresh after the first frame', () => {
  const start=account.indexOf('function openDialog(){');
  const end=account.indexOf('function getCurrentUser(){',start);
  const openDialog=start>=0&&end>start?account.slice(start,end):'';
  assert.ok(openDialog.includes('createDialog();render();'));
  assert.ok(openDialog.includes('dialog.showModal()'));
  assert.ok(openDialog.includes('requestAnimationFrame(()=>{void refreshIdentityConfig()'));
  assert.ok(!openDialog.includes('await refreshIdentityConfig'));
});

const nativeGoogleBridge = read("scripts/android_google_sign_in.py");
const nativeGoogleActivity = read("scripts/patch-android-config.py");
const androidBuild = read("scripts/patch-android-config.py");

test('Android account sign-in uses native Credential Manager and sends its ID token through the existing Worker verification route', () => {
  assert.ok(account.includes('async function loadGoogleAndroid()'));
  assert.ok(account.includes('window.HubaishGoogleSignIn.signIn(requestId,config.googleClientId)'));
  assert.ok(account.includes('window.HubaishGoogleSignInResult'));
  assert.ok(account.includes("api('/identity/auth/google','POST',{idToken:result.idToken})"));
  assert.ok(nativeGoogleActivity.includes('webView.addJavascriptInterface(hubaishGoogleSignInBridge, "HubaishGoogleSignIn")'));
  assert.ok(nativeGoogleBridge.includes('CredentialManager.create(activity)'));
  assert.ok(nativeGoogleBridge.includes('private boolean isTrustedOrigin()'));
  assert.ok(nativeGoogleBridge.includes('"https".equalsIgnoreCase(uri.getScheme())'));
  assert.ok(nativeGoogleBridge.includes('"localhost".equalsIgnoreCase(uri.getHost())'));
  assert.match(nativeGoogleBridge,/getCredentialAsync\(\s*activity,/);
  assert.ok(account.includes("result?.errorCode==='NO_CREDENTIAL')status(t('googleNoCredential'),true)"));
  assert.ok(account.includes("result?.errorCode==='TIMEOUT')status(t('googleTimeout'),true)"));
  assert.ok(account.includes('window.HubaishGoogleSignIn?.cancel?.(requestId)'));
  assert.ok(nativeGoogleBridge.includes('cancel(String requestId)'));
  assert.ok(nativeGoogleBridge.includes('clearActiveRequest(requestId)'));
  assert.ok(nativeGoogleBridge.includes('GetGoogleIdOption'));
  assert.ok(nativeGoogleBridge.includes('GoogleIdTokenCredential.createFrom'));
  assert.ok(nativeGoogleBridge.includes('TYPE_GOOGLE_ID_TOKEN_CREDENTIAL'));
  assert.ok(androidBuild.includes('androidx.credentials:credentials:1.6.0'));
  assert.ok(androidBuild.includes('androidx.credentials:credentials-play-services-auth:1.6.0'));
  assert.ok(androidBuild.includes('com.google.android.libraries.identity.googleid:googleid:1.2.1'));
});

test('Android Google Credential Manager reports errors without exposing tokens or starting a webview OAuth popup', () => {
  assert.ok(nativeGoogleBridge.includes('requestId.matches'));
  assert.ok(nativeGoogleBridge.includes('new JSONObject()'));
  assert.ok(nativeGoogleBridge.includes('payload.toString()'));
  assert.ok(nativeGoogleBridge.includes('CancellationSignal'));
  assert.ok(nativeGoogleBridge.includes('USER_CANCELED'));
  assert.doesNotMatch(nativeGoogleBridge,/Log\.(?:d|i|w|e)\([^;]*(?:idToken|serverClientId)/);
});

test('account dialog scrim avoids expensive full-screen backdrop blur on Android WebView', () => {
  assert.ok(css.includes('.account-dialog::backdrop{background:rgba(1,20,13,.84);backdrop-filter:none}'));
  assert.ok(!css.includes('backdrop-filter:blur(7px)'));
});


test("account registration and OTP have explicit localized validation, Google loading, keyboard viewport and safe-area handling", () => {
  assert.match(account, /name\.input\.required=true/);
  assert.match(account, /identity\/account\/upgrade/);
  assert.match(account, /upgradeSeller:'ترقية حسابي إلى بائع'/);
  assert.match(account, /otpRequired:'أدخل رمز التحقق المكوّن من 6 أرقام\.'/);
  assert.match(account, /nameRequired:'الاسم مطلوب\.'/);
  assert.match(account, /googleLoading:'يجري الاتصال بحساب Google/);
  assert.match(account, /googleCanceled:'ألغيت تسجيل الدخول بحساب Google/);
  assert.match(account, /row\.dir='ltr';row\.setAttribute\('dir','ltr'\)/);
  assert.match(account, /--account-viewport-height/);
  assert.match(css, /env\(safe-area-inset-top,0px\)/);
  assert.match(css, /accountGoogleSpin/);
  assert.match(css, /\.account-resend-label\{color:#53685E!important\}/);
  assert.match(css, /html\[data-theme=\"dark\"\] \.account-otp-title\{color:#F7F5EE!important\}/);
  assert.match(css, /html\[data-theme=\"dark\"\] \.account-otp-email\{color:#DCE9E1!important\}/);
});


test('Google native sign-in cancels stale requests, resets the global lock and records only a sanitized status code', () => {
  assert.match(account, /let googleSignInInFlight\s*=\s*false/);
  assert.match(account, /GOOGLE_SIGN_IN_TIMEOUT_MS\s*=\s*20000/);
  assert.match(account, /function cancelGoogleSignInPending/);
  assert.match(account, /window\.HubaishGoogleSignIn\?\.cancel\?\.\(requestId\)/);
  assert.match(account, /statusCode:\s*Number\(error\?\.status\)\s*\|\|\s*0/);
  assert.match(account, /function setMode\(next\)\{\s*cancelGoogleSignInPending\('MODE_CHANGED'\)/);
});

test('seller shop selectors have explicit placeholders and an Android-safe scrollable dialog without transform ancestors', () => {
  assert.match(account, /chooseUzlah:'اختر العزلة'/);
  assert.match(account, /const shopCategory=appendSelect\(shopForm,t\('shopCategory'\),'category',\[\['',t\('chooseShopCategory'\)\],\.\.\.sellerCategoryOptions\(\)\]\)/);
  assert.match(account, /const uzlah=appendSelect\(shopForm,t\('uzlah'\),'uzlahName',\[\['',t\('chooseUzlah'\)\]\]\)/);
  assert.match(css, /\.account-dialog\[open\][^{]*\{[^}]*touch-action:pan-y/s);
  assert.match(css, /\.account-dialog\[open\] \.account-dialog-panel\{[^}]*transform:none!important/s);
});