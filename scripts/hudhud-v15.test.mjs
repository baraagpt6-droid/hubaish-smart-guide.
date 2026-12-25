import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const read = path => readFileSync(resolve(process.cwd(), path), 'utf8');
const html = read('www/index.html');
const worker = read('www/sw.js');
const packageJson = JSON.parse(read('package.json'));
const buildVerifier = read('scripts/verify-build.mjs');

test('clean CI build verification requires checked-in Hudhud launcher layer assets', () => {
  assert.ok(buildVerifier.includes("'assets/hubaish-launcher-foreground.png'"));
  assert.ok(buildVerifier.includes("'assets/hubaish-launcher-background.png'"));
  assert.ok(!buildVerifier.includes("'assets/icon-foreground.png'"));
  assert.ok(!buildVerifier.includes("'assets/icon-background.png'"));
});

test('HudaHud daily story rotates by Yemen calendar day and contains all three sourced stories', async () => {
  await import(pathToFileURL(resolve(process.cwd(), 'www/hudhud-integration.js')).href);
  const core = globalThis.HubaishHudHud;
  assert.ok(core, 'the browser integration must expose its pure local core for tests');
  const day = new Date('2026-12-16T12:00:00.000Z');
  const sameYemenDay = new Date('2026-12-16T19:00:00.000Z');
  assert.equal(core.dailyStoryIndex(day), core.dailyStoryIndex(sameYemenDay));
  assert.equal((core.dailyStoryIndex(new Date('2026-12-17T12:00:00.000Z')) - core.dailyStoryIndex(day) + 3) % 3, 1);
  assert.equal(core.dailyStories.length, 3);
  for (const story of core.dailyStories) {
    assert.equal(story.answers.length, 2);
    assert.ok(story.correct === 0 || story.correct === 1);
    assert.match(story.sourceUrl, /^https:\/\//);
    assert.ok(story.explanation.AR.length > 20);
  }
});

test('context hints cover the four product languages without adding Spanish as an application locale', async () => {
  await import(pathToFileURL(resolve(process.cwd(), 'www/hudhud-integration.js')).href);
  const core = globalThis.HubaishHudHud;
  for (const lang of ['AR', 'EN', 'TR', 'FR']) {
    assert.ok(core.getTip('market', lang).length > 12);
    assert.ok(core.getTip('library', lang).length > 12);
  }
  assert.equal(core.getTip('not-a-section', 'AR'), null);
  assert.equal(core.getTip('market', 'ES'), core.getTip('market', 'AR'));
});

test('local assistant enhancements retain fallback behavior for unknown questions', async () => {
  await import(pathToFileURL(resolve(process.cwd(), 'www/hudhud-integration.js')).href);
  const core = globalThis.HubaishHudHud;
  assert.match(core.localReply('من أنت؟', 'AR'), /هدهد حبيش/);
  assert.match(core.localReply('how many subdistricts are listed?', 'EN'), /22/);
  assert.match(core.localReply('give me a private password', 'EN'), /private|share/i);
  assert.equal(core.localReply('tell me an unknown fact about the district', 'EN'), null);
});

test('seasonal greeting uses Aden-local date and recognizes Friday without requiring network access', async () => {
  await import(pathToFileURL(resolve(process.cwd(), 'www/hudhud-integration.js')).href);
  const core = globalThis.HubaishHudHud;
  assert.equal(core.getOccasion(new Date('2026-12-18T12:00:00.000Z')), 'friday');
  assert.ok(['friday', 'ramadan', 'fitr', 'adha', null].includes(core.getOccasion(new Date())));
});

test('integration keeps the approved splash template and places the daily story with the existing quiz', () => {
  assert.match(html, /id="appSplash" class="app-splash"/);
  assert.match(html, /id="welcomeTitle"/);
  assert.match(html, /id="welcomeSkipBtn"[^>]*>الدخول إلى الدليل/);
  assert.match(html, /id="quizArea"><\/div><div id="hudhudDailyStory"/);
  assert.match(html, /id="hudhudWelcomeAudioEnabled"/);
  assert.doesNotMatch(html, /hudhudVoiceSettings|hudhudSetupVoice/);
  assert.match(html, /id="hudhudReadReplies"/);
  assert.match(html, /src="\.\/hudhud-integration\.js"/);
  assert.match(html, /href="\.\/hudhud-integration\.css"/);
});

test('v67 service worker caches the added offline integration and advances the cache generation', () => {
  assert.match(worker, /self-healing-v101/);
  assert.match(worker, /'hudhud-integration\.js'/);
  assert.match(worker, /'hudhud-integration\.css'/);
});

test('Android native speech uses a Capacitor 8-compatible plugin and the local voice setup control', () => {
  assert.equal(packageJson.dependencies['@capacitor-community/text-to-speech'], '^8.0.2');
  assert.match(html, /id="hudhudWelcomeAudioEnabled"/);
  const source = read('www/hudhud-integration.js');
  assert.ok(source.includes('root.Capacitor?.Plugins?.TextToSpeech'));
  assert.match(source, /getSupportedVoices/);
  assert.match(source, /openInstall/);
  assert.match(source, /localService !== false/);
  assert.match(source, /attempt < 24/);
  assert.match(source, /attempt < 20/);
  assert.match(source, /not yet initialized/);
  assert.match(source, /function languageVoice\(lang\)/);
  assert.match(source, /if \(!voice\)/);
});

test('the new integration uses no downloaded fonts, external libraries, or sparkle emoji', async () => {
  const source = read('www/hudhud-integration.js');
  const styles = read('www/hudhud-integration.css');
  assert.doesNotMatch(source + styles, /@font-face|fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|✨/i);
  assert.match(source, /speechSynthesis/);
  assert.ok(source.includes('root.Capacitor?.Plugins?.TextToSpeech'));
  assert.match(source, /getSupportedVoices/);
  assert.match(source, /openInstall/);
  assert.match(source, /queueStrategy: 0/);
  assert.match(source, /indexedDB/);
  assert.match(source, /prefers-reduced-motion/);
  assert.match(styles, /--surface/);
  assert.match(styles, /--border/);
});


test('the original v15 logo and moving hoopoe scene are mounted in the splash without importing the legacy font pack', () => {
  const splash = read('www/hudhud-v15-splash.js');
  const splashStyles = read('www/hudhud-v15-splash.css');
  assert.match(html, /id="welcomeAudioToggle"/);
  assert.match(html, /hudhud-v15-logo-transparent\.png/);
  assert.match(splash, /hudhud-v15-atlas\.png/);
  assert.match(splash, /function scene\(t,put\)/);
  assert.match(splash, /requestAnimationFrame/);
  assert.match(splash, /Keep the original logo hidden under the hoopoe scene/);
  assert.doesNotMatch(splash, /logo\.classList\.add\('is-visible'\);\s*function paint/);
  assert.match(splash, /elapsed >= 13\.63[\s\S]*?revealLogo\(\)/);
  assert.match(splashStyles, /hudhud-v15-stage/);
  assert.doesNotMatch(splashStyles, /@font-face|fonts\.googleapis|fonts\.gstatic/i);
  for (const asset of ['www/assets/images/hudhud-v15-logo.png', 'www/assets/images/hudhud-v15-logo-transparent.png', 'www/assets/images/hudhud-v15-logo-header.png', 'www/assets/images/hudhud-v15-atlas.png']) {
    assert.ok(readFileSync(resolve(process.cwd(), asset)).length > 100000, asset + ' must contain the original binary artwork');
  }
  const originalLogo = readFileSync(resolve(process.cwd(), 'www/assets/images/hudhud-v15-logo.png'));
  const transparentLogo = readFileSync(resolve(process.cwd(), 'www/assets/images/hudhud-v15-logo-transparent.png'));
  const headerLogo = readFileSync(resolve(process.cwd(), 'www/assets/images/hudhud-v15-logo-header.png'));
  assert.equal(originalLogo[25], 2, 'the untouched source logo remains RGB');
  assert.equal(transparentLogo[25], 6, 'the splash logo uses RGBA transparency rather than a white rectangle');
  assert.equal(transparentLogo.readUInt32BE(16), 1254);
  assert.equal(transparentLogo.readUInt32BE(20), 1254);
  assert.equal(headerLogo[25], 6, 'the header crop must retain transparency');
  assert.equal(headerLogo.readUInt32BE(16), 1126);
  assert.equal(headerLogo.readUInt32BE(20), 939);
});

test('the welcome screen waits for the atlas scene, crossfade and logo hold before it closes', () => {
  const splash = read('www/splash.js');
  const splashUi = read('www/hudhud-v15-splash.js');
  const shell = read('www/hudhud-v15-splash.css');
  assert.match(splash, /progressDuration\s*=\s*14350/);
  assert.match(splash, /welcomeHoldDuration\s*=\s*3500/);
  assert.match(splash, /hubaish:hudhud-finalized/);
  assert.doesNotMatch(splash, /17900|18000|صباح الخير من مرتفعات حبيش/);
  assert.match(splashUi, /playWelcomeAudio/);
  assert.match(splashUi, /getOccasion/);
  assert.match(splashUi, /elapsed >= 13\.63[\s\S]*?revealLogo\(\)/);
  assert.match(splashUi, /setTimeout\(\(\) => publishFinalized\(imageFailed\), reducedMotion \? 0 : 720\)/);
  assert.match(splashUi, /setTimeout\(\(\) => revealLogo\(true\), 30000\)/);
  assert.match(shell, /transition:opacity \.72s/);
  assert.match(shell, /background:#FBF8EE/);
  assert.match(shell, /border:1px solid #D9B45A/);
  assert.match(html, /id="welcomeSkipBtn"/);
  assert.match(splash, /welcomeSkipBtn/);
  assert.match(shell, /is-splash-active[\s\S]*hubaish-quick-fab-wrap/);
});

test('stage 3.2 keeps day controls readable and media badges compact in both themes', () => {
  const styles = read('www/light-mode-refinement.css');
  assert.match(styles, /--bg:#F7F8F5/);
  assert.match(styles, /#uzalQuickFilters>\[data-uzal-quick="all"\]\.active[\s\S]*?background:#063B2C/);
  assert.match(styles, /html\[data-theme="dark"\] #uzalQuickFilters>\[data-uzal-quick="all"\]\.active[\s\S]*?background:#0E5A43/);
  assert.match(styles, /hubaish-directory-card-copy :is\(\.hubaish-directory-badge,\.hubaish-directory-platform\)[\s\S]*?width:fit-content/);
  assert.match(styles, /html\[data-theme="light"\] \.hubaish-directory-panel :is\(\.hubaish-gold-action,\.hubaish-outline-action\)[\s\S]*?background:#063B2C/);
  assert.match(styles, /html\[data-theme="dark"\] \.hubaish-directory-panel :is\(\.hubaish-gold-action,\.hubaish-outline-action\)[\s\S]*?background:#0E5A43/);
});

test('More exposes only the Arabic welcome-audio preference and keeps assistant read-aloud separate', () => {
  const moreStart = html.indexOf('id="view-more"');
  const assistantStart = html.indexOf('id="aiModal"');
  const more = html.slice(moreStart, assistantStart);
  const assistant = html.slice(assistantStart, html.indexOf('id="favModal"', assistantStart));
  const app = read('www/app.js');
  assert.ok(moreStart >= 0 && assistantStart > moreStart);
  assert.match(app, /move\('\.hudhud-welcome-audio-card',pane\('settings'\)\)/);
  assert.match(more, /id="hudhudWelcomeAudioEnabled"/);
  assert.match(more, /صوت الترحيب عند فتح التطبيق/);
  assert.doesNotMatch(more, /HUDHUD SETTINGS|hudhudVoiceSettings|hudhudGreetingName|hudhudGreetingAudio|hudhudPlayGreeting|hudhudSetupVoice|hudhudDeleteGreeting/);
  assert.doesNotMatch(assistant, /hudhudWelcomeAudioEnabled|HUDHUD SETTINGS/);
  assert.match(assistant, /id="hudhudReadReplies"/);
  assert.equal((html.match(/id="hudhudWelcomeAudioEnabled"/g) || []).length, 1);
});

test('the splash greeting prefers remote audio and falls back to local TTS', () => {
  const source = read('www/hudhud-integration.js');
  const start = source.indexOf('async function playWelcomeAudio(');
  const end = source.indexOf('function toggleWelcomeAudio(', start);
  const player = source.slice(start, end);
  assert.ok(start >= 0 && end > start);
  assert.match(source, /toggleWelcomeAudio/);
  assert.match(source, /root\.HubaishHudHud = Object\.freeze/);
  assert.match(source, /root\.Capacitor\?\.Plugins\?\.TextToSpeech/);
  assert.match(player, /loadWelcomeAudioBlob/);
  assert.match(player, /welcome_audio_enabled/);
  assert.ok(player.includes('const fallback = () => speakText('));
  assert.ok(player.includes('welcome_audio_enabled !== true'));
  assert.ok(player.includes('return fallback()'));
});

test('the v67 app shell keeps the original splash assets and new scene script cached', () => {
  assert.match(worker, /self-healing-v101/);
  for (const entry of ['hudhud-v15-splash.js', 'hudhud-v15-splash.css', 'hudhud-v15-logo.png', 'hudhud-v15-logo-transparent.png', 'hudhud-v15-logo-header.png', 'hudhud-v15-atlas.png']) {
    assert.ok(worker.includes(entry), entry + ' must remain available after an offline launch');
  }
});


test('the global header uses a compact dark emerald glass badge with a thin gold frame and no white backing', () => {
  const start = html.indexOf('<header id="appHeader"');
  const end = html.indexOf('</header>', start);
  const header = html.slice(start, end);
  const css = read('www/mobile-shell.css');
  const badgeStart = css.indexOf('.app-header-logo-button {', css.indexOf('/* HudaHud identity seal'));
  const badgeEnd = css.indexOf('\n}', badgeStart);
  const badge = css.slice(badgeStart, badgeEnd);
  assert.ok(start >= 0 && end > start);
  assert.match(header, /class="app-header-logo"[^>]+src="\.\/assets\/images\/hudhud-v15-logo-header\.png"/);
  assert.doesNotMatch(header, /icons\/icon-512\.png/);
  assert.ok(badgeStart >= 0 && badgeEnd > badgeStart);
  assert.match(badge, /width:\s*42px/);
  assert.match(badge, /height:\s*42px/);
  assert.match(badge, /border:\s*1px\s+solid\s+rgba\(212,\s*175,\s*55,\s*\.45\)/);
  assert.match(badge, /border-radius:\s*12px/);
  assert.match(badge, /rgba\(10,\s*46,\s*36,\s*\.88\)/);
  assert.doesNotMatch(badge, /#fff|white|255,\s*253,\s*246/i);
  assert.match(css, /hubaishLogoSealSheen/);
  assert.match(css, /hubaishHeaderBadgeIn/);
  assert.match(css, /@media \(max-width: 359px\)[\s\S]*?\.app-header-logo-button \{[\s\S]*?width: 38px[\s\S]*?height: 38px/);
});

test('the welcome screen permits one server-enabled audio playback and exposes only a small speaker control', () => {
  const start = html.indexOf('<div id="appSplash"');
  const end = html.indexOf('<header id="appHeader"', start);
  const splashMarkup = html.slice(start, end);
  const splash = read('www/hudhud-v15-splash.js');
  const splashStyles = read('www/hudhud-v15-splash.css');
  const integration = read('www/hudhud-integration.js');
  const androidPatch = read('scripts/patch-android-config.py');
  assert.match(splashMarkup, /id="welcomeAudioToggle"[^>]*class="welcome-audio-toggle"/);
  assert.match(splashMarkup, /welcome-audio-icon/);
  assert.ok(splashMarkup.indexOf('id="welcomeAudioToggle"') < splashMarkup.indexOf('<div class="app-splash-inner">'), 'speaker control must be anchored to the splash viewport rather than the transformed inner content');
  assert.doesNotMatch(splashStyles, /welcome-audio-toggle::before|welcome-audio-toggle::after/);
  assert.match(splashStyles, /welcome-audio-toggle \{[\s\S]*?position:\s*absolute[\s\S]*?inset-inline-start:[\s\S]*?width:\s*42px/);
  assert.doesNotMatch(splashMarkup, />\s*استمع\s*</);
  assert.match(splashMarkup, /id="welcomeSkipBtn"[^>]*>الدخول إلى الدليل/);
  assert.match(splash, /autoWelcomeAudio/);
  assert.match(splash, /document\.addEventListener\('DOMContentLoaded', autoWelcomeAudio/);
  assert.match(splash, /autoAudioWaits\+\+ < 40/);
  assert.match(splash, /isWelcomeAudioEnabled/);
  assert.match(splash, /playback\.then\(played =>/);
  assert.match(integration, /function isWelcomeAudioEnabled\(\)/);
  assert.match(integration, /hubaishWelcomeAudioEnabled/);
  assert.match(integration, /attempt < 24/);
  assert.match(integration, /attempt < 20/);
  assert.match(integration, /not yet initialized/);
  assert.match(integration, /return speakNativeText\(nativePlugin, text, button\)/);
  assert.match(androidPatch, /WebSettings webSettings = webView\.getSettings\(\)/);
  assert.match(androidPatch, /webSettings\.setMediaPlaybackRequiresUserGesture\(false\)/);
});

test('More settings expose one Arabic welcome-audio switch and remove the technical HUDHUD settings card', () => {
  const start = html.indexOf('id="view-more"');
  const end = html.indexOf('id="aiModal"', start);
  const more = html.slice(start, end);
  const app = read('www/app.js');
  assert.match(more, /id="hudhudWelcomeAudioEnabled"/);
  assert.match(more, /صوت الترحيب عند فتح التطبيق/);
  assert.doesNotMatch(more, /HUDHUD SETTINGS|hudhudVoiceSettings|hudhudGreetingName|hudhudGreetingAudio|hudhudSetupVoice|hudhudDeleteGreeting|hudhudPlayGreeting/);
  assert.match(app, /move\('\.hudhud-welcome-audio-card',pane\('settings'\)\)/);
});


test('Arabic welcome speech applies vocalized Hubaish while preserving readable UI copy', async () => {
  await import(pathToFileURL(resolve(process.cwd(), 'www/hudhud-integration.js')).href);
  const core = globalThis.HubaishHudHud;
  assert.equal(core.getWelcomeGreeting(new Date('2026-12-16T12:00:00Z'), 'AR'), 'مرحباً بك في دليل حبيش الذكي.');
  assert.equal(core.getWelcomeSpeechText(new Date('2026-12-16T12:00:00Z'), 'AR'), 'مَرْحَبًا بِكَ فِي دَلِيلِ حُبَيْشْ الذَّكِيِّ.');
  assert.match(core.getWelcomeSpeechText(new Date('2026-12-16T12:00:00Z'), 'AR', 'بَرَاء'), /حُبَيْشْ/);
  assert.equal(core.getWelcomeSpeechText(new Date('2026-12-16T12:00:00Z'), 'EN'), 'Welcome to the Hubaish Smart Guide.');
});

test('Arabic TTS selects the highest-quality installed Arabic voice and prefers ar-XA on equal quality', async () => {
  await import(pathToFileURL(resolve(process.cwd(), 'www/hudhud-integration.js')).href);
  const choose = globalThis.HubaishHudHud.selectPreferredLocalVoice;
  const voices = [
    { lang: 'ar-XA', localService: true, quality: 400, latency: 100 },
    { lang: 'ar-SA', localService: true, quality: 500, latency: 180 },
    { lang: 'ar-EG', localService: false, quality: 500, latency: 20 },
    { lang: 'ar-XA', localService: true, quality: 500, latency: 140 }
  ];
  assert.equal(choose(voices, 'ar-YE'), voices[3]);
  assert.equal(choose(voices.slice(0, 3), 'ar-YE'), voices[1]);
  assert.equal(choose([{ lang: 'en-US', localService: true, quality: 500 }], 'ar-YE'), null);
});

test('welcome audio uses the server file player and waits for the splash animation to settle', async () => {
  const integration = await read('www/hudhud-integration.js');
  const start = integration.indexOf('async function playWelcomeAudio(');
  const end = integration.indexOf('function toggleWelcomeAudio(', start);
  const player = integration.slice(start, end);
  const splash = await read('www/hudhud-v15-splash.js');
  assert.ok(start >= 0 && end > start);
  assert.match(player, /welcome_audio_enabled/);
  assert.match(player, /welcome_audio_url/);
  assert.match(player, /loadWelcomeAudioBlob/);
  assert.match(player, /audio\.play\(\)/);
  assert.ok(player.includes('const fallback = () => speakText('));
  assert.ok(player.includes('welcome_audio_enabled !== true'));
  assert.ok(player.includes('return fallback()'));
  assert.match(splash, /welcomeAudioAutoPlayed/);
  assert.match(splash, /setTimeout\(\(\)\s*=>\s*\{/);
  assert.match(splash, /\},\s*400\)/);
});


test('the welcome utterance may finish after the splash exits and still stops when the app goes to background', async () => {
  const splash = await read('www/hudhud-v15-splash.js');
  const stopPlayback = splash.match(/const stopPlayback = \(\) => \{([\s\S]*?)\n  \};/)?.[1] || '';
  const visibilityHandler = splash.slice(splash.indexOf("document.addEventListener('visibilitychange'"));
  assert.ok(stopPlayback.length > 0);
  assert.doesNotMatch(stopPlayback, /stopSpeech/);
  assert.match(visibilityHandler, /document\.hidden/);
  assert.match(visibilityHandler, /HubaishHudHud\?\.stopSpeech/);
});
