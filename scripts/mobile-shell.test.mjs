import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname ?? new URL('.', import.meta.url).pathname, '..');
const read = path => readFile(resolve(root, path), 'utf8');

test('one global RTL header contains the official brand and the seven controls in right-to-left order', async () => {
  const html = await read('www/index.html');
  const account = await read('www/account.js');
  const experience = await read('www/experience-upgrades.js');
  const headerStart = html.indexOf('<header id="appHeader" class="app-header"');
  const headerEnd = html.indexOf('</header>', headerStart);
  const mainStart = html.indexOf('<main class="container">');
  assert.ok(headerStart >= 0 && headerEnd > headerStart, 'the app must render one complete global header');
  assert.ok(headerStart < mainStart, 'the header must sit above every page, outside the content container');
  const header = html.slice(headerStart, headerEnd + '</header>'.length);
  const controlIds = ['themeToggleBtn','languagePickerButton','favOpenBtn','updatesBell'];
  let previous = -1;
  for (const id of controlIds) {
    const position = header.indexOf(`id="${id}"`);
    assert.ok(position > previous, `${id} must follow the requested right-to-left control order`);
    previous = position;
  }
  assert.match(account, /favorites\.insertAdjacentElement\('afterend',facebook\)/);
  assert.match(account, /facebook\.insertAdjacentElement\('afterend',account\)/);
  assert.match(experience, /actions\.append\(button\)/);
  assert.match(header, /id="homeLogoBtn"[^>]*class="app-header-logo-button"/);
  assert.match(header, /class="app-header-title"[^>]*data-i18n="appName"/);
  assert.match(header, /class="app-header-subtitle"[^>]*data-i18n="appSub"/);
  assert.match(header, /id="favCount"/);
  assert.doesNotMatch(html, /class="home-brand-heading"/, 'the old panoramic home heading must be removed');
  assert.doesNotMatch(html, /id="appQuickSettings"/, 'the controls must not be duplicated in More settings');
  assert.doesNotMatch(html, /<header class="topbar">/);
});

test('mobile header keeps seven controls fitted across 360px to 412px in Arabic and English', async () => {
  const css = await read('www/mobile-shell.css');
  const app = await read('www/app.js');
  assert.match(css, /@media\s*\(max-width:\s*640px\)[\s\S]*?\.app-header\s*\{[^}]*display:\s*grid/s);
  assert.match(css, /\.app-header\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/s);
  assert.match(css, /\.app-header-brand\s*\{[^}]*width:\s*100%/s);
  assert.match(css, /\.app-header-title\s*\{[^}]*white-space:\s*normal/);
  assert.match(css, /\.app-header-title\s*\{[^}]*-webkit-line-clamp:\s*2/);
  assert.match(css, /\.app-header-actions\s*\{[^}]*width:\s*100%\s*!important/s);
  assert.match(css, /\.app-header-actions\s*>\s*\*\s*\{[^}]*flex:\s*1\s+1\s+0/s);
  assert.match(css, /@media\s*\(min-width:\s*360px\)\s*and\s*\(max-width:\s*412px\)/);
  assert.match(css, /\.app-header-actions\s*\.app-header-control,\s*\.app-header-actions #languagePickerButton\s*\{[^}]*max-width:\s*37px/s);
  assert.match(css, /\.app-header-actions #favCount\[hidden\]\s*\{\s*display:\s*none\s*!important;/);
  assert.match(app, /document\.documentElement\.dir\s*=\s*dictionary\.dir/);
  assert.match(css, /hubaishHeaderBrandIn/);
  assert.match(css, /hubaishHeaderItemIn/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('splash hides the global header and single Speed Dial until the splash exit event', async () => {
  const html = await read('www/index.html');
  const css = await read('www/mobile-shell.css');
  const sourceCss = await read('www/styles.css');
  const app = await read('www/app.js');
  const account = await read('www/account.js');
  const accountCss = await read('www/account.css');
  const splash = await read('www/splash.js');
  const splashStart = html.indexOf('<div id="appSplash"');
  const splashEnd = html.indexOf('<header id="appHeader"', splashStart);
  const splashMarkup = splashStart >= 0 && splashEnd > splashStart ? html.slice(splashStart, splashEnd) : '';
  assert.match(splashMarkup, /class="welcome-visual"/);
  assert.match(splashMarkup, /class="hudhud-v15-stage"/);
  assert.match(splashMarkup, /class="hudhud-v15-logo"/);
  assert.match(splashMarkup, /id="welcomeAudioToggle"/);
  assert.doesNotMatch(splashMarkup, /welcome-current-logo|<img[^>]+icon-512\.png/);
  assert.match(html, /class="app-header-logo"[^>]+src="\.\/assets\/images\/hudhud-v15-logo-header\.png"/);
  assert.match(splash, /is-splash-active/);
  assert.match(splash, /hubaish:splashhidden/);
  assert.match(splash, /splash\.remove\(\)/);
  assert.match(css, /body\.is-splash-active\s+#appHeader\s*\{[^}]*opacity:\s*0\s*!important/i);
  assert.match(accountCss, /body\.is-splash-active \.hubaish-quick-fab-wrap\{opacity:0/);
  assert.doesNotMatch(css, /body\.is-splash-active\s+#appHeader\s*\{[^}]*display:\s*none/i);
  assert.ok(sourceCss.includes('.app-header,#aiFabWrap{') && sourceCss.includes('transition:opacity .24s'));
  assert.match(account, /wrap\.append\(backdrop,menu,toggle\);document\.body\.append\(wrap\)/);
  assert.match(accountCss, /body\.is-splash-active \.hubaish-quick-fab-wrap/);
  assert.doesNotMatch(app, /wrap\.id = 'aiFabWrap'/);
  assert.doesNotMatch(app, /HubaishAuth|authchange|authenticatedSession/i);
  assert.doesNotMatch(splash, /HubaishAuth|authchange|authenticatedSession/i);
});

test('splash presentation uses the native launch background, custom heritage artwork and short cross-fade', async () => {
  const html = await read('www/index.html');
  const css = await read('www/styles.css');
  const mobile = await read('www/mobile-shell.css');
  const splash = await read('www/splash.js');
  const patch = await read('scripts/patch-android-config.py');
  const splashStart = html.indexOf('<div id="appSplash"');
  const splashEnd = html.indexOf('<header id="appHeader"', splashStart);
  const splashMarkup = splashStart >= 0 && splashEnd > splashStart ? html.slice(splashStart, splashEnd) : '';
  assert.match(splashMarkup, /class="welcome-visual"/);
  assert.match(splashMarkup, /class="hudhud-v15-stage"/);
  assert.match(splashMarkup, /class="hudhud-v15-logo"/);
  assert.match(splashMarkup, /id="welcomeAudioToggle"/);
  assert.doesNotMatch(splashMarkup, /welcome-current-logo|<img[^>]+icon-512\.png/);
  assert.match(html, /class="app-header-logo"[^>]+src="\.\/assets\/images\/hudhud-v15-logo-header\.png"/);
  assert.doesNotMatch(css, /welcome-current-logo/);
  assert.match(css, /#062C1E/);
  assert.match(css, /\.welcome-visual \.welcome-terrace/);
  assert.match(css, /welcomeGoldShimmer/);
  assert.match(css, /\.app-splash\.is-leaving\s*\{[^}]*opacity:\s*0/s);
  assert.match(splash, /welcomeHoldDuration\s*=\s*3500/);
  assert.match(splash, /hubaish:hudhud-finalized/);
  assert.ok(splash.includes('window.HubaishStartup.ready();'));
  assert.ok(splash.includes('window.Capacitor?.Plugins?.SplashScreen?.hide'));
  assert.match(splash, /event\.animationName !== 'introEmblemIn'/);
  assert.match(splash, /nativeStartupReadyTimer = window\.setTimeout\(releaseNativeSplashAfterPaint, 1400\)/);
  assert.match(splash, /document\.addEventListener\('DOMContentLoaded', beginWhenVisible/);
  assert.doesNotMatch(splash, /window\.addEventListener\('load', beginWhenVisible/);
  assert.match(splash, /splash\.classList\.add\('is-leaving'\)/);
  assert.match(splash, /setTimeout\([\s\S]*?260/);
  assert.match(patch, /#063B2C/);
  assert.match(patch, /windowSplashScreenAnimatedIcon/);
  assert.match(patch, /hubaish_splash_heritage_mark/);
  assert.match(patch, /@mipmap\/hubaish_launcher_foreground_layer/);
  assert.match(mobile, /body\.is-splash-active\s+#appHeader/);
  assert.match(await read('www/account.css'), /body\.is-splash-active \.hubaish-quick-fab-wrap/);
});

test('all pages keep the footer close to content and reserve the navigation safe area after it', async () => {
  const css = await read('www/mobile-shell.css');
  assert.match(css, /\.container\s*\{[^}]*padding-bottom:\s*16px\s*!important/i);
  assert.ok(css.includes('html body main.container{padding-bottom:calc(104px + env(safe-area-inset-bottom,0px))!important}'));
  assert.ok(css.includes('html body main.container>.view-section.active{padding-bottom:12px!important}'));
  assert.ok(css.includes('.site-footer{margin:8px auto 12px!important}'));
  assert.match(css, /padding-bottom:\s*calc\(var\(--app-nav-height\)\s*\+\s*var\(--app-safe-bottom\)\)\s*!important/i);
});

test('family request remains the first and emphasized action in the RTL services shortcut row', async () => {
  const source = await read('www/ux-polish.js');
  const css = await read('www/mobile-shell.css');
  const start = source.indexOf('const tabs = buildTabs(stage, [');
  const end = source.indexOf("], 'ux-services-tabs')", start);
  assert.ok(start >= 0 && end > start);
  const definitions = source.slice(start, end);
  assert.ok(definitions.indexOf("id: 'expat'") < definitions.indexOf("id: 'facilities'"));
  assert.ok(definitions.indexOf("id: 'facilities'") < definitions.indexOf("id: 'requests'"));
  assert.ok(definitions.includes("label: 'أضف خدمتك'"));
  assert.ok(source.includes("tabs.select('facilities')"), 'general services stay the default landing panel');
  assert.ok(css.includes('.ux-services-tabs [data-ux-tab="expat"]:not(.is-active)'));
});

test('splash preserves the original parent emblem and announces a completed exit before UI controls mount', async () => {
  const html = await read('www/index.html');
  const splash = await read('www/splash.js');
  const splashStart = html.indexOf('<div id="appSplash"');
  const splashEnd = html.indexOf('<header id="appHeader"', splashStart);
  const splashMarkup = splashStart >= 0 && splashEnd > splashStart ? html.slice(splashStart, splashEnd) : '';
  assert.match(splashMarkup, /class="welcome-visual"/);
  assert.match(splashMarkup, /class="hudhud-v15-stage"/);
  assert.match(splashMarkup, /class="hudhud-v15-logo"/);
  assert.match(splashMarkup, /id="welcomeAudioToggle"/);
  assert.doesNotMatch(splashMarkup, /welcome-current-logo|<img[^>]+icon-512\.png/);
  assert.match(html, /class="app-header-logo"[^>]+src="\.\/assets\/images\/hudhud-v15-logo-header\.png"/);
  assert.match(splash, /is-splash-active/);
  assert.match(splash, /hubaish:splashhidden/);
  assert.match(splash, /splash\.remove\(\)/);
});

test('single floating Speed Dial retains its scroll fade and is not coupled to legacy footer hiding', async () => {
  const account = await read('www/account.js');
  const css = await read('www/account.css');
  assert.ok(account.includes('function setupFloatingControlsAutoHide()'));
  assert.ok(account.includes("$('#hubaishQuickFabWrap')"));
  assert.ok(css.includes('.hubaish-quick-fab-wrap.is-scroll-hidden'));
  assert.ok(!css.includes('body.is-footer-visible #aiFabWrap{'));
});

test('single Speed Dial is available to all visitors after splash while preserving assistant entry', async () => {
  const app = await read('www/app.js');
  const splash = await read('www/splash.js');
  const account = await read('www/account.js');
  const accountCss = await read('www/account.css');
  assert.match(account, /wrap\.id='hubaishQuickFabWrap'/);
  assert.match(account, /wrap\.append\(backdrop,menu,toggle\)/);
  assert.match(accountCss, /body\.is-splash-active \.hubaish-quick-fab-wrap/);
  assert.match(app, /openModal\('aiModal'\)/);
  assert.doesNotMatch(app, /wrap\.id = 'aiFabWrap'/);
  assert.doesNotMatch(app, /HubaishAuth|authchange|authenticatedSession/i);
  assert.doesNotMatch(splash, /HubaishAuth|authchange|authenticatedSession/i);
});

test('mobile home content starts close below the sticky header without duplicating its top safe area', async () => {
  const css = await read('www/mobile-shell.css');
  assert.match(css, /\.app-header\s*\{[\s\S]*?top:\s*0/);
  assert.match(css, /\.container\s*\{[^}]*padding:\s*6px\s+clamp\(/s);
  assert.doesNotMatch(css, /\.container\s*\{[^}]*padding:\s*calc\(12px\s*\+\s*var\(--app-safe-top\)\)/s);
});

test('mobile shell CSS handles safe areas, responsive images, and compact bottom spacing', async () => {
  const html = await read('www/index.html');
  const css = await read('www/mobile-shell.css');
  assert.match(html, /href="\.\/mobile-shell\.css"/);
  assert.match(css, /env\(safe-area-inset-top,\s*0px\)/);
  assert.match(css, /env\(safe-area-inset-bottom,\s*0px\)/);
  assert.match(css, /object-fit:\s*contain/);
  assert.ok(css.includes('html body main.container>.view-section.active{padding-bottom:12px!important}'));
  assert.match(css, /@media\s*\(max-width:\s*380px\)/);
  assert.match(css, /@media\s*\(min-width:\s*431px\)/);
});

test('Android launcher, adaptive icons, PWA and native splash use the Hudhud v15 brand source', async () => {
  const manifest = JSON.parse(await read('www/manifest.webmanifest'));
  const jsonManifest = JSON.parse(await read('www/manifest.json'));
  const sw = await read('www/sw.js');
  const generator = await read('scripts/generate-icons.py');
  const androidGenerator = await read('scripts/apply-android-icons.py');
  const icon = await stat(resolve(root, 'www/icons/icon-512.png'));
  const approved = await stat(resolve(root, 'assets/android-launcher-icon-approved.png'));
  assert.equal(icon.size > 1000, true);
  assert.equal(approved.size > 1000, true);
  assert.ok(manifest.icons.some(item => item.src.endsWith('icon-192.png')));
  assert.ok(manifest.icons.some(item => item.src.endsWith('icon-512.png')));
  assert.ok(manifest.icons.some(item => item.src.endsWith('icon-512-maskable.png') && item.purpose === 'maskable'));
  assert.equal(manifest.theme_color, '#063B2C');
  assert.equal(manifest.background_color, '#063B2C');
  assert.equal(jsonManifest.theme_color, manifest.theme_color);
  assert.equal(jsonManifest.background_color, manifest.background_color);
  assert.match(generator, /hudhud-v15-logo-transparent\.png/);
  assert.match(generator, /android-launcher-icon-approved\.png/);
  assert.match(generator, /hubaish-launcher-foreground\.png/);
  assert.match(generator, /hubaish-launcher-background\.png/);
  assert.match(generator, /#062C1E/);
  assert.match(generator, /#D4AF37/);
  assert.match(androidGenerator, /hubaish-launcher-foreground\.png/);
  assert.match(androidGenerator, /hubaish-launcher-background\.png/);
  assert.match(androidGenerator, /ADAPTIVE_SIZES/);
  assert.match(androidGenerator, /108dp/);
  assert.match(androidGenerator, /hubaish_launcher_foreground_layer\.png/);
  assert.match(androidGenerator, /hubaish_launcher_background_layer\.png/);
  assert.match(androidGenerator, /@mipmap\/hubaish_launcher_foreground_layer/);
  assert.match(androidGenerator, /@mipmap\/hubaish_launcher_background_layer/);
  assert.match(androidGenerator, /ic_launcher_background\.png/);
  assert.match(androidGenerator, /ic_launcher_foreground\.png/);
  assert.match(androidGenerator, /mipmap-anydpi-v26/);
  assert.match(androidGenerator, /SAFE_RATIO\s*=\s*0\.68/);
  assert.match(sw, /header-controls-v78/);
  assert.match(sw, /'mobile-shell\.css'/);
});

test('the 1.0.420 release refresh exposes the app identity', async () => {
  const html = await read('www/index.html');
  const version = (await read('release-version.txt')).trim();
  assert.equal(version, '1.0.420');
  assert.match(html, /application-version-code" content="438"/);
  assert.match(html, /data-build="438" data-version-name="1\.0.420"/);
});
