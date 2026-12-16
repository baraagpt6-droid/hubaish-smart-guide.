import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const html = read("www/index.html");
const account = read("www/account.js");
const css = read("www/account.css");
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
  assert.match(account, /if\(!configLoaded\)\{\s*void refreshIdentityConfig\(\)\.then/);
  assert.match(account, /function refreshOpenAccountForm\(\)[\s\S]*?if\(!dialog\?\.open\|\|currentUser\|\|adminUser\|\|otpStage\)return/);
  assert.match(account, /await refreshIdentityConfig\(\)/);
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

test("seller sub-district selector is loaded from the approved 22-district local reference", () => {
  assert.equal(districts.length, 22);
  assert.ok(account.includes("./data/district-profile.json"));
  assert.ok(account.includes("loadDistrictOptions"));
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
  assert.ok(html.includes('class="app-header-logo" src="./assets/images/hudhud-v15-logo-header.png"'));
  const splash = read("www/splash.js");
  assert.ok(splash.includes("const duration = 17900;"));
});

test("quick FAB exposes weather, exchange, prayer and qibla shortcuts with localized labels", () => {
  for (const marker of ["function addQuickFab","hubaishQuickFabWrap","dataset.quickTarget","['weather','الطقس']","['rates','أسعار الصرف']","['prayer','مواقيت الصلاة']","['qibla','بوصلة القبلة']"]) {
    assert.ok(account.includes(marker), "Missing quick shortcut " + marker);
  }
  for (const label of ["Hızlı kısayollar","Raccourcis rapides","Namaz vakitleri","Heures de prière"]) {
    assert.ok(account.includes(label), "Missing localized shortcut label " + label);
  }
  assert.ok(css.includes(".hubaish-quick-fab-wrap"));
  assert.ok(css.includes("prefers-reduced-motion"));
  assert.ok(css.includes("html[data-theme=\"dark\"] .account-dialog .account-admin-access"));
  assert.ok(css.includes("html[data-theme=\"dark\"] .account-dialog .account-link"));
});

test("daily utility FAB stacks directly above the assistant, opens a compact 2x2 menu and hides on scroll idle transitions", () => {
  assert.ok(account.includes("function setupFloatingControlsAutoHide()"));
  assert.ok(account.includes("is-scroll-hidden"));
  assert.ok(account.includes("window.addEventListener('scroll'"));
  assert.ok(account.includes("document.addEventListener('scroll',onScroll"));
  assert.ok(account.includes("document.addEventListener('touchmove',onScroll"));
  assert.ok(account.includes("document.addEventListener('wheel',onScroll"));
  assert.ok(account.includes("window.setTimeout(revealFloatingControls"));
  assert.ok(account.includes("addQuickFab();setupFloatingControlsAutoHide();"));
  assert.match(account, /window\.HubaishOpenDailyTool\(target\)/);
  assert.ok(experience.includes("hubaishDailyToolsDialog"));
  assert.ok(experience.includes("dailyToolTab"));
  assert.ok(experience.includes("qibla-card"));
  assert.ok(experience.includes("window.HubaishOpenDailyTool"));
  assert.match(css, /\.hubaish-quick-fab-wrap\{[^}]*left:14px!important[^}]*bottom:calc\(150px/s);
  assert.match(css, /\.hubaish-quick-fab-menu\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/s);
  assert.match(css, /\.hubaish-quick-fab-wrap\.is-scroll-hidden/);
  assert.match(css, /#aiFabWrap\.ai-fab-wrap\.is-scroll-hidden/);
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
