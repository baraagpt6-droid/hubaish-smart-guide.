import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');

test('idle Hoopoe guide never renders the old floating white dock on any screen', () => {
  const guide = read('www/hudhud-integration.js');
  const css = read('www/hudhud-integration.css');
  const dock = guide.match(/function guideShowDock\(\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.ok(dock, 'guideShowDock implementation exists');
  assert.match(dock, /guideAtomicCleanup\(/);
  assert.doesNotMatch(dock, /classList\.add\(['"]is-docked['"]\)/);
  assert.doesNotMatch(guide, /function guidePositionDock\(/);
  assert.doesNotMatch(guide, /function guidePositionDockLegacyRemoved\(/);
  assert.match(guide, /function guideAtomicCleanup\(\)[\s\S]*?guideLayer\.hidden\s*=\s*true/);
  assert.match(css, /\.hoopoe-guide-bubble\.is-docked\s*\{[^}]*display:\s*none!important/i);
  assert.match(guide, /guideMode\s*=\s*['"]idle['"]/);
});

test('the home Ask me badge has readable gold and deep-green contrast in both themes', () => {
  const css = read('www/hudhud-integration.css');
  const badge = css.match(/\.home-hoopoe-ask\s*\{([^}]*)\}/)?.[1] || '';
  assert.match(badge, /background:\s*linear-gradient\([^)]*#[0-9A-F]{6}/i);
  assert.match(badge, /color:\s*#(?:0|1)[0-9A-F]{5}/i);
  assert.match(badge, /font-weight:\s*(?:850|900)/);
  assert.match(badge, /border-radius:\s*999px/);
});

test('tour navigation hides the previous step before changing tabs', () => {
  const guide = read('www/hudhud-integration.js');
  const move = guide.match(/async function guideMoveTour\(direction\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.ok(move);
  assert.match(move, /guideBubble\.hidden\s*=\s*true/);
  assert.match(move, /guideClearTarget\(\)/);
  assert.match(move, /guideClearSpotlight\(\)/);
  assert.ok(move.indexOf('guideBubble.hidden = true') < move.indexOf('await guideActivateStep(step)'));
  assert.match(move, /guideTourIndex\s*=\s*index/);
  assert.match(move, /guideRenderBubble\(target, step\.id, true\)/);
});

test('tour and mini-guide cleanup remove every target, spotlight and stale state atomically', () => {
  const guide = read('www/hudhud-integration.js');
  const cleanup = guide.match(/function guideAtomicCleanup\(\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.ok(cleanup, 'atomic cleanup helper exists');
  assert.match(cleanup, /guideClearTarget\(\)/);
  assert.match(cleanup, /guideClearSpotlight\(\)/);
  assert.match(cleanup, /querySelectorAll\(['"][^'"]*hoopoe-guide-target/);
  assert.match(cleanup, /guideBubble\.hidden\s*=\s*true/);
  assert.match(cleanup, /guideLayer\.hidden\s*=\s*true/);
  const finish = guide.match(/function guideFinishTour\(skipped = false\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(finish, /guideAtomicCleanup\(\)/);
  const cancel = guide.match(/function guideCancelMini\(markSeen = true\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(cancel, /guideAtomicCleanup\(\)/);
});

test('native tool dialogs keep the hosted Hoopoe hint when navigation events fire', () => {
  const guide = read('www/hudhud-integration.js');
  const handler = guide.match(/root\.addEventListener\('hubaish:tab-change',[\s\S]*?\n    \}\);/)?.[0] || '';
  assert.ok(handler, 'tab-change handler exists');
  assert.match(handler, /if \(doc\.querySelector\('dialog\[open\]'\)\) return/);
  assert.ok(handler.indexOf("doc.querySelector('dialog[open]')") < handler.indexOf('guideAtomicCleanup()'));
  assert.match(guide, /function guideAttachLayerToDialog\(\)[\s\S]*?dialog\.append\(guideLayer\)[\s\S]*?is-dialog-hosted/);
  const resize = guide.match(/root\.addEventListener\('resize',[\s\S]*?\n    \}, \{ passive: true \}\);/)?.[0] || '';
  const orientation = guide.match(/root\.addEventListener\('orientationchange',[\s\S]*?\n    \}, \{ passive: true \}\);/)?.[0] || '';
  assert.match(resize, /else if \(doc\.querySelector\('dialog\[open\]'\)\) return/);
  assert.match(orientation, /else if \(doc\.querySelector\('dialog\[open\]'\)\) return/);
});

test('auto-hiding a dialog hint keeps the guide inside the open dialog and restores it on next advisor open', () => {
  const guide = read('www/hudhud-integration.js');
  const hideHosted = guide.match(/function guideHideHostedDialogLayer\(\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  const hide = guide.match(/function guideHideBubble\(\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  const cancel = guide.match(/function guideCancelMini\(markSeen = true\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  const advisor = guide.match(/function guideOpenAdvisor\(\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.ok(hideHosted.includes("const hostedDialog = guideLayer?.parentElement?.closest?.('dialog[open]');"));
  assert.match(hideHosted, /guideLayer\.hidden = true;\s*return true;/);
  assert.match(hide, /if \(guideHideHostedDialogLayer\(\)\) return/);
  assert.match(cancel, /if \(!guideHideHostedDialogLayer\(\)\) guideAtomicCleanup\(\)/);
  assert.match(guide, /function guideRestoreLayerToBody\(\)[\s\S]*?doc\.body\.append\(guideLayer\)[\s\S]*?is-dialog-hosted/);
  assert.match(advisor, /guideRestoreLayerToBody\(\)/);
  const tourStart = guide.match(/function guideStartTour\(replay = false\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(tourStart, /guideRestoreLayerToBody\(\)/);
});

test('spotlight is softer and bubble opacity stays at one throughout its movement', () => {
  const guide = read('www/hudhud-integration.js');
  const css = read('www/hudhud-integration.css');
  assert.match(guide, /fill-opacity',\s*doc\.documentElement\.dataset\.theme\s*===\s*'light'\s*\?\s*'\.22'\s*:\s*'\.34'/);
  assert.match(guide, /shade\?\.setAttribute\('fill-opacity',\s*doc\.documentElement\.dataset\.theme\s*===\s*'light'\s*\?\s*'\.22'\s*:\s*'\.34'/);
  assert.match(css, /opacity:\s*1!important/);
  const flight = guide.match(/guideBubble\.animate\(\[[\s\S]*?\]\s*,\s*\{\s*duration:\s*HoopoeGuide\.timings\.flight/);
  assert.ok(flight);
  assert.doesNotMatch(flight[0], /opacity:\s*\.7/);
});

test('the last tour step targets a meaningful element in More and Settings cannot leak into it', () => {
  const guide = read('www/hudhud-integration.js');
  assert.match(guide, /\{\s*id:\s*'more',\s*tab:\s*'more',\s*selector:\s*'#view-more > \.section-header'\s*\}/);
  const transition = guide.match(/async function guideMoveTour\(direction\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(transition, /guideBubble\.hidden\s*=\s*true/);
  assert.match(transition, /guideClearSpotlight\(\)/);
});

test('Service Worker and verifier both advance to self-healing-v139', () => {
  const sw = read('www/sw.js');
  const verifier = read('scripts/verify-build.mjs');
  assert.match(sw, /self-healing-v139/);
  assert.match(verifier, /self-healing-v139/);
  assert.doesNotMatch(sw, /self-healing-v127/);
  assert.doesNotMatch(verifier, /self-healing-v127/);
});


test('first-run Hoopoe tour starts after splash and persists completion or explicit skip', () => {
  const guide = read('www/hudhud-integration.js');
  const queue = guide.match(/function guideQueueFirstRun\(\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  const finish = guide.match(/function guideFinishTour\(skipped = false\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(guide, /addEventListener\('hubaish:splashhidden', guideQueueFirstRun, \{ once: true \}\)/);
  assert.match(guide, /if \(!doc\.body\.classList\.contains\('is-splash-active'\)\) guideQueueFirstRun\(\)/);
  assert.match(queue, /guideStorageRead\(HoopoeGuide\.storage\.tour\)/);
  assert.match(finish, /guideStorageWrite\(HoopoeGuide\.storage\.tour, skipped \? 'skipped' : 'completed'\)/);
});

test('mini guide dismissal is persisted, and district or market scroll returns to the page top', () => {
  const guide = read('www/hudhud-integration.js');
  const cancel = guide.match(/function guideCancelMini\(markSeen = true\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(cancel, /guideStorageWrite\(HoopoeGuide\.storage\.seen, JSON\.stringify\(seen\)\)/);
  assert.match(cancel, /\['districts','market'\]\.includes\(completedSection\)/);
  assert.match(cancel, /guideResetScrollPosition\(\)/);
  assert.match(guide, /guideStorageWrite\(HoopoeGuide\.storage\.seen, '\[\]'\)/);
  const html = read('www/index.html');
  assert.doesNotMatch(html, /hubaishHoopoeTipsReplay/);
  assert.match(guide, /replay\?\.addEventListener\('click'[\s\S]*?guideStorageWrite\(HoopoeGuide\.storage\.seen, '\[\]'\)/);
});

test('smart advisor renders live offline suggestions and sends unknown queries to the assistant', () => {
  const guide = read('www/hudhud-integration.js');
  assert.match(guide, /function guideSuggestIntents\(value, limit = 4\)/);
  assert.match(guide, /const liveSuggestions = textNode\('div', 'hoopoe-guide-live-suggestions'\)/);
  assert.match(guide, /input\.addEventListener\('input', renderLiveSuggestions\)/);
  assert.match(guide, /openAssistantWithQuestion\(query\)/);
});


test('mini guide opens its owning tab before measuring step one and targets a visible market card', () => {
  const guide = read('www/hudhud-integration.js');
  const start = guide.match(/async function guideStartMiniGuide\(key\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(start, /HubaishNavigateToTab\?\.\('heritage'\)/);
  assert.match(start, /HubaishOpenHeritagePane\?\.\('districts'\)/);
  const graph = JSON.parse(read('www/data/hoopoe-knowledge.json'));
  const market = graph.sections.find(section => section.id === 'market');
  assert.match(market.guide[1].selector, /market-card-grid.*market-card/);
  assert.match(guide, /guideMiniIndex\s*\+\s*1/);
});

test('keyboard viewport hides bottom navigation and the FAB while the smart advisor remains scrollable', () => {
  const guide = read('www/hudhud-integration.js');
  const css = read('www/hudhud-integration.css');
  assert.match(guide, /visualViewport\.addEventListener\('resize', syncGuideKeyboardViewport/);
  assert.match(guide, /guideViewportBaseline - viewport\.height > 120/);
  assert.match(guide, /guideViewportBaseline = Math\.max\(guideViewportBaseline, viewport\.height\)/);
  assert.match(guide, /is-hubaish-keyboard-open/);
  assert.match(css, /is-hubaish-keyboard-open \.bottom-nav/);
  assert.match(css, /is-hubaish-keyboard-open \.ai-fab-wrap/);
  assert.match(css, /hoopoe-guide-bubble\.is-advisor[\s\S]*overflow-y:auto/);
});

test('stale section navigation cannot display a delayed not-found message after a newer intent', () => {
  const guide = read('www/hudhud-integration.js');
  const intent = guide.match(/async function guideRunIntent\(record\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(intent, /const generation = \+\+guideIntentGeneration/);
  assert.match(intent, /if \(!isCurrentIntent\(\)\) return false/);
});


test('automatic first-run waits for the five-tab navigation adapter before opening step 1', () => {
  const guide = read('www/hudhud-integration.js');
  assert.match(guide, /function guideAppNavigationReady\(\)/);
  assert.match(guide, /typeof root\.HubaishNavigateToTab === 'function'/);
  assert.match(guide, /main\?\.dataset\.fiveTabReady === 'true'/);
  const pending = guide.match(/function guideTryStartPending\(\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(pending, /if \(!guideAppNavigationReady\(\)\)/);
  assert.match(pending, /setTimeout\(guideTryStartPending, 120\)/);
});


test('home global search shares the same offline section index without replacing content results', () => {
  const guide = read('www/hudhud-integration.js');
  const binder = guide.match(/function guideBindGlobalSearchIntents\(\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(binder, /globalSearchInput/);
  assert.match(binder, /globalSearchResults/);
  assert.match(binder, /guideSuggestIntents\(query\)/);
  assert.match(binder, /results\.prepend\(group\)/);
  assert.match(binder, /guideRunIntent\(record\)/);
});


test('tour targets must have non-zero bounds and every ancestor must be rendered and not aria-hidden', () => {
  const guide = read('www/hudhud-integration.js');
  const visibility = guide.match(/function guideIsVisible\(element\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(visibility, /rect\.width <= 1 \|\| rect\.height <= 1/);
  assert.match(visibility, /for \(let node = element; node && node !== doc\.documentElement; node = node\.parentElement\)/);
  assert.match(visibility, /node\.hidden \|\| node\.getAttribute\?\.\('aria-hidden'\) === 'true'/);
  assert.match(visibility, /style\.display === 'none'/);
});

test('the first-run tour explicitly activates home and heritage tabs and waits for the real active view', () => {
  const guide = read('www/hudhud-integration.js');
  const activate = guide.match(/async function guideActivateStep\(step\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(activate, /const activateTab = async tab/);
  assert.match(activate, /root\.HubaishNavigateToTab\(tab\)/);
  assert.match(activate, /#view-' \+ tab \+ '\.view-section\.active/);
  assert.match(activate, /activateTab\('home'\)/);
  assert.match(activate, /activateTab\('heritage'\)/);
  assert.match(activate, /root\.HubaishOpenHeritagePane\('districts'\)/);
});


test('global home search keeps offline section suggestions alongside the asynchronous content results', () => {
  const guide = read('www/hudhud-integration.js');
  const binder = guide.match(/function guideBindGlobalSearchIntents\(\)\s*\{[\s\S]*?\n  \}/)?.[0] || '';
  assert.match(binder, /input\.addEventListener\('input', scheduleRender\)/);
  assert.match(binder, /group\.id = 'hoopoeGlobalIntentSuggestions'/);
  assert.match(binder, /results\.prepend\(group\)/);
  assert.match(binder, /new root\.MutationObserver/);
  assert.match(binder, /onlySuggestionChanges/);
  assert.match(binder, /}, 150\)/);
});


test('home shortcuts reserve a fixed Speed Dial gutter without breaking the 12-column card spans', () => {
  const css = read('www/hudhud-integration.css');
  assert.match(css, /#view-home \.home-quick-grid\{grid-template-columns:repeat\(12,minmax\(0,1fr\)\)!important;padding-left:52px!important/);
  assert.match(css, /#view-home \.home-quick-card\{min-width:0;min-height:84px\}/);
});


test('Hoopoe dock, Ask me and Speed Dial stay in the reserved left gutter in both RTL and LTR', () => {
  const account = read('www/account.css');
  const hudhud = read('www/hudhud-integration.css');
  const refinement = read('www/light-mode-refinement.css');
  const ltrFab = account.split('html[dir="ltr"] .hubaish-quick-fab-wrap{')[1]?.split('}')[0] || '';
  const ltrMenu = account.split('html[dir="ltr"] .hubaish-quick-fab-menu{')[1]?.split('}')[0] || '';
  const ltrDock = hudhud.split('html[dir="ltr"] .home-hoopoe-dock{')[1]?.split('}')[0] || '';
  const ltrSmallDock = hudhud.split('html[dir="ltr"] .home-hoopoe-dock{')[2]?.split('}')[0] || '';
  const ltrRefinement = refinement.split('html[dir="ltr"] :is(#aiFabWrap.ai-fab-wrap,.hubaish-quick-fab-wrap) {')[1]?.split('}')[0] || '';
  assert.match(ltrFab, /left:14px!important/);
  assert.match(ltrFab, /right:auto!important/);
  assert.match(ltrMenu, /left:0!important/);
  assert.match(ltrMenu, /right:auto!important/);
  assert.match(ltrDock, /left:0;right:auto/);
  assert.match(ltrSmallDock, /left:0;right:auto/);
  assert.match(ltrRefinement, /left:max\(12px,env\(safe-area-inset-left,0px\)\)!important/);
  assert.match(ltrRefinement, /right:auto!important/);
  assert.ok(hudhud.includes('body:has(.modal-backdrop.open) #homeHoopoeDock,'));
  assert.ok(hudhud.includes('body:has(.modal-backdrop.open) .hubaish-quick-fab-wrap,'));
  assert.ok(hudhud.includes('body:has(.modal-backdrop.open) #aiFabWrap'));
  assert.ok(hudhud.includes('body:has(.hoopoe-guide-bubble.is-advisor) #homeHoopoeDock,'));
  assert.ok(hudhud.includes('body:has(.hoopoe-guide-bubble.is-advisor) .hubaish-quick-fab-wrap,'));
  assert.ok(hudhud.includes('body:has(.hoopoe-guide-bubble.is-advisor) #aiFabWrap{'));
  assert.match(hudhud, /body:has\(\.hoopoe-guide-bubble\.is-advisor\)[\s\S]*?display:none!important/);

});

test('direct primary-tab navigation resets the document scroller and the destination view', () => {
  const app = read('www/app.js');
  const mirrored = read('www/assets/app.js');
  const switcher = app.match(/function switchTab\(tab\)\s*\{[\s\S]*?\n\}/)?.[0] || '';
  assert.ok(switcher, 'primary tab switcher must exist');
  assert.match(switcher, /document\.scrollingElement \|\| document\.documentElement/);
  assert.match(switcher, /scrollingElement\.scrollTop = 0/);
  assert.match(switcher, /window\.scrollTo\?\.\(\{ top: 0, left: 0, behavior: 'auto' \}\)/);
  assert.match(switcher, /window\.requestAnimationFrame\(resetActiveTabScroll\)/);
  assert.match(switcher, /activeView\.scrollTop = 0/);
  assert.equal(mirrored, app, 'the mirrored app bundle must match the canonical app source');
});
