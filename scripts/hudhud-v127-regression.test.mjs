import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('Hoopoe spotlight never changes target layout or injects large spacer margins', () => {
  const css = read('www/hudhud-integration.css');
  assert.doesNotMatch(css, /hoopoe-guide-tour-target[^}]*margin-block-(?:start|end)\s*:\s*(?:190|220|250)px/i);
  assert.doesNotMatch(css, /home-quick-grid:has\([^}]+\)\s*\{[^}]*margin-block-start/i);
  assert.doesNotMatch(css, /heritage-gallery-invitation\s*\{[^}]*margin-block-start:\s*100px/i);
  assert.match(css, /\.hoopoe-guide-target\s*\{[^}]*outline:/s);
});

test('dialog and gallery guide bubbles keep their full content and controls visible', () => {
  const css = read('www/hudhud-integration.css');
  const guide = read('www/hudhud-integration.js');
  assert.doesNotMatch(css, /\.hoopoe-guide-bubble\.is-(?:dialog-hint|gallery-mini)\s*\{[^}]*max-height:\s*72px/i);
  assert.doesNotMatch(css, /\.hoopoe-guide-bubble\.is-(?:dialog-hint|gallery-mini)\s*\{[^}]*overflow:hidden/i);
  assert.doesNotMatch(guide, /guideBubble\.style\.maxHeight\s*=\s*'72px'/);
  assert.doesNotMatch(guide, /guideBubble\.style\.overflow\s*=\s*'hidden'/);
  assert.match(guide, /guideCancelMini/);
});

test('full tour exposes a numeric step counter and a direct close action', () => {
  const guide = read('www/hudhud-integration.js');
  assert.match(guide, /guideTourIndex\s*\+\s*1[^\n]*HoopoeGuide\.steps\.length/);
  assert.match(guide, /guideFinishTour\(true\)/);
  assert.doesNotMatch(guide, /HoopoeGuide\.steps\.forEach\([^\n]*'•'/);
});

test('spotlight mask is crisp and sufficiently dark without blurred transparent patches', () => {
  const guide = read('www/hudhud-integration.js');
  assert.doesNotMatch(guide, /feGaussianBlur|stdDeviation/);
  assert.match(guide, /shade\.setAttribute\('fill-opacity',[^;]+\)/);
  assert.match(guide, /guideSpotlightHole\.setAttribute\('fill', 'black'\)/);
});

test('the guide uses logical mascot placement and hides the mascot above native dialogs', () => {
  const css = read('www/hudhud-integration.css');
  const guide = read('www/hudhud-integration.js');
  assert.match(css, /inset-inline-end:\s*12px/i);
  assert.match(css, /\.hoopoe-guide-layer\.is-dialog-hosted\s+\.hoopoe-guide-mascot\s*\{[^}]*display:\s*none/i);
  assert.match(guide, /classList\.add\('is-dialog-hosted'\)/);
  assert.match(guide, /classList\.remove\('is-dialog-hosted'\)/);
});

test('Android Back delegates guide dismissal to the shared back stack', () => {
  const controls = read('www/app-experience-controls.js');
  const guide = read('www/hudhud-integration.js');
  assert.match(controls, /HubaishHoopoeGuide\?\.back\?\.\(\)/);
  assert.match(guide, /function guideHandleBack\(\)/);
  assert.match(guide, /HubaishHoopoeGuide\s*=\s*Object\.freeze\(\{[^}]*back:\s*guideHandleBack/s);
  assert.doesNotMatch(guide, /Plugins\?\.App\?\.addListener\?\.\('backButton'/);
});

test('opening a district intent resets both document and nested scroll positions', () => {
  const guide = read('www/hudhud-integration.js');
  assert.match(guide, /function guideResetScrollPosition\(\)/);
  assert.match(guide, /guideResetScrollPosition\(\)/);
  assert.match(guide, /scrollingElement\.scrollTop\s*=\s*0/);
});

test('district chips use one readable column on narrow mobile screens', () => {
  const css = read('www/district-atlas.css');
  assert.ok(css.includes('@media(max-width:479px){.ha-subdistrict-chips{grid-template-columns:minmax(0,1fr)}}'));
});

test('home mini explanation always has a real target and waits safely when a target is not ready', () => {
  const guide = read('www/hudhud-integration.js');
  assert.match(guide, /if \(key === 'home'\) \{[\s\S]*?guideFindVisible\('#globalSearchInput'\)[\s\S]*?guideMiniQueue = \[\{/);
  assert.match(guide, /هذه الشاشة تجمع البحث السريع والاختصارات اليومية/);
  const renderStart = guide.indexOf('let target = await guideWaitForMiniTarget(item,guideMiniIndex,generation);');
  const missingTargetStart = guide.indexOf('if (!target) {', renderStart);
  const preparedTargetStart = guide.indexOf('guidePrepareMiniTarget(target);', missingTargetStart);
  assert.ok(renderStart >= 0 && missingTargetStart > renderStart && preparedTargetStart > missingTargetStart);
  const missingTargetBranch = guide.slice(missingTargetStart, preparedTargetStart);
  assert.match(missingTargetBranch, /المحتوى لا يزال يجهز/);
  assert.match(missingTargetBranch, /إعادة المحاولة/);
  assert.match(missingTargetBranch, /guideRenderMiniStep\(\)/);
  assert.doesNotMatch(missingTargetBranch, /guideMiniIndex\s*\+=\s*1/);
});

test('microphone denial provides a native action to open app permission settings', () => {
  const app = read('www/app.js');
  const bridge = read('android/app/src/main/java/com/hubaish/guide/HubaishSpeechBridge.java');
  assert.match(app, /actionLabel: 'فتح الإعدادات'[\s\S]*?nativeSpeech\.openAppSettings/);
  assert.match(bridge, /@JavascriptInterface\s+public void openAppSettings\(\)/);
  assert.match(bridge, /Settings\.ACTION_APPLICATION_DETAILS_SETTINGS/);
});

test('the Speed Dial hides while a guide bubble or native modal needs the screen', () => {
  const css = read('www/hudhud-integration.css');
  assert.match(css, /body:has\(\.hoopoe-guide-layer:not\(\[hidden\]\) \.hoopoe-guide-bubble:not\(\[hidden\]\):not\(\.is-docked\)\) #hubaishQuickFabWrap/);
  assert.match(css, /body:has\(dialog\[open\]\) #hubaishQuickFabWrap/);
});

test('weather condition, location and altitude are separated without splitting the altitude unit', () => {
  const html = read('www/index.html');
  const css = read('www/life-tools.css');
  const compact = read('www/assets/ux-compact.css');
  assert.match(html, /id="weatherDescription"[\s\S]*?class="weather-location-region"[\s\S]*?class="weather-altitude"[\s\S]*?2,200 م/);
  assert.match(css, /\.weather-summary #weatherDescription\{display:block/);
  assert.match(css, /\.weather-altitude\{white-space:nowrap\}/);
  assert.match(css, /\.weather-metrics\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.match(compact, /\.weather-metrics\{display:grid!important;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.doesNotMatch(compact, /\.weather-metrics\{display:flex;flex-wrap:wrap/);
});

test('reading controls and More progress content cannot be clipped horizontally', () => {
  const css = read('www/assets/styles.css');
  const more = read('www/ux-polish.css');
  assert.match(css, /\.reading-settings \.card-actions button\{[^}]*min-width:0/);
  assert.match(css, /#readerFontReset\{grid-column:1\/-1\}/);
  assert.match(more, /\.more-progress-entry\{[^}]*min-width:0[^}]*overflow:hidden/);
});

test('guide controls and mascot are fully suppressed while an unrelated native dialog is open', () => {
  const css = read('www/hudhud-integration.css');
  assert.match(css, /body:has\(dialog\[open\]\) \.hoopoe-guide-layer:not\(\.is-dialog-hosted\)\{\s*display:none!important/);
  assert.match(css, /\.hoopoe-guide-layer\.is-dialog-hosted \.hoopoe-guide-mascot\{display:none!important/);
  assert.match(css, /\.hoopoe-guide-layer\.is-dialog-hosted \.hoopoe-guide-spotlight\{display:none!important/);
});

test('tour mascot is inside the bubble header and cannot be clipped by scroll overflow', () => {
  const guide = read('www/hudhud-integration.js');
  const css = read('www/hudhud-integration.css');
  assert.match(guide, /header\.append\(guideMascot, textNode\('strong', 'hoopoe-guide-bubble-title'/);
  assert.match(guide, /miniHeader\.append\([\s\S]*?guideMascot,/);
  assert.match(css, /\.hoopoe-guide-bubble \.hoopoe-guide-bubble-head>\.hoopoe-guide-mascot\{[\s\S]*?position:relative!important/);
  assert.match(css, /\.hoopoe-guide-bubble \.hoopoe-guide-bubble-head>\.hoopoe-guide-bubble-title\{[^}]*flex:1 1 auto/);
  assert.match(css, /\.hoopoe-guide-bubble \.hoopoe-guide-bubble-head>\.hoopoe-guide-mascot \.hoopoe-guide-bird\{[\s\S]*?aspect-ratio:1\/1!important/);
});

test('each tour step navigates through the public tab API and verifies the active view before target measurement', () => {
  const guide = read('www/hudhud-integration.js');
  const activate = guide.match(/async function guideActivateStep\(step\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(activate, /const activeTab = \(\) => doc\.querySelector\('\.bottom-nav \.nav-btn\.active'\)\?\.dataset\.tab/);
  assert.match(activate, /const activateTab = async tab/);
  assert.match(activate, /root\.HubaishNavigateToTab\(tab\)/);
  assert.match(activate, /attempt < 4/);
  assert.match(activate, /#view-' \+ tab \+ '\.view-section\.active/);
  assert.match(activate, /if \(ready\) guideResetScrollPosition\(\)/);
});

test('the Service Worker and build verifier advance together to cache v129', () => {
  const sw = read('www/sw.js');
  const verifier = read('scripts/verify-build.mjs');
  assert.match(sw, /hubaish-guide-v1\.0\.427-445-self-healing-v142/);
  assert.match(verifier, /hubaish-guide-v1\.0\.427-445-self-healing-v142/);
});
