import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname ?? new URL('.', import.meta.url).pathname, '..');
const read = path => readFile(resolve(root, path), 'utf8');

test('mobile shell removes the duplicate top bar and owns one branded home heading', async () => {
  const html = await read('www/index.html');
  assert.doesNotMatch(html, /<header class="topbar">/);
  assert.match(html, /class="home-brand-heading"/);
  assert.ok(html.indexOf('class="home-brand-heading"') < html.indexOf('class="hero-card smart-hero"'));
  assert.match(html, /id="appQuickSettings"/);
  const more = html.indexOf('<section id="view-more"');
  for (const id of ['updatesBell','updatesPanel','favOpenBtn','langSelect','languagePickerButton','themeToggleBtn']) {
    assert.ok(html.indexOf(`id="${id}"`) > more, `${id} must remain accessible under More settings`);
  }
  assert.match(html, /class="home-brand-logo"[^>]+src="\.\/icons\/icon-512\.png"/);
  assert.match(html, /دليل حبيش الذكي/);
  assert.match(html, /دليل شامل لخدمات وتراث ومجتمع حبيش/);
});

test('splash uses the new icon and announces a completed exit before UI controls mount', async () => {
  const html = await read('www/index.html');
  const splash = await read('www/splash.js');
  assert.match(html, /class="welcome-logo"[^>]+src="\.\/icons\/icon-512\.png"/);
  assert.match(splash, /is-splash-active/);
  assert.match(splash, /hubaish:splashhidden/);
  assert.match(splash, /splash\.remove\(\)/);
});

test('floating assistant is available to all visitors immediately after the splash closes', async () => {
  const app = await read('www/app.js');
  const splash = await read('www/splash.js');
  assert.match(app, /wrap\.hidden\s*=\s*true/);
  assert.match(app, /hubaish:splashhidden/);
  assert.match(app, /is-splash-active/);
  assert.match(app, /wrap\.hidden\s*=\s*false/);
  assert.doesNotMatch(app, /HubaishAuth|authchange|authenticatedSession/i);
  assert.doesNotMatch(splash, /HubaishAuth|authchange|authenticatedSession/i);
});

test('mobile shell CSS handles safe areas, responsive images, and compact bottom spacing', async () => {
  const html = await read('www/index.html');
  const css = await read('www/mobile-shell.css');
  assert.match(html, /href="\.\/mobile-shell\.css"/);
  assert.match(css, /env\(safe-area-inset-top,\s*0px\)/);
  assert.match(css, /env\(safe-area-inset-bottom,\s*0px\)/);
  assert.match(css, /object-fit:\s*contain/);
  assert.match(css, /padding-bottom:\s*16px/);
  assert.match(css, /@media\s*\(max-width:\s*380px\)/);
  assert.match(css, /@media\s*\(min-width:\s*431px\)/);
});

test('PWA and generated icon sources point to the new square artwork', async () => {
  const manifest = JSON.parse(await read('www/manifest.webmanifest'));
  const sw = await read('www/sw.js');
  const generator = await read('scripts/generate-icons.py');
  const icon = await stat(resolve(root, 'www/icons/icon-512.png'));
  assert.equal(icon.size > 1000, true);
  assert.ok(manifest.icons.some(item => item.src.endsWith('icon-192.png')));
  assert.ok(manifest.icons.some(item => item.src.endsWith('icon-512.png')));
  assert.match(generator, /hubaish-logo-source\.webp/);
  assert.match(sw, /pages-community-offline-v22/);
  assert.match(sw, /'mobile-shell\.css'/);
});

test('the web-only refresh preserves the shipped Android release identity', async () => {
  const html = await read('www/index.html');
  const version = (await read('release-version.txt')).trim();
  assert.equal(version, '1.0.413');
  assert.match(html, /application-version-code" content="431"/);
  assert.match(html, /data-build="431" data-version-name="1\.0.413"/);
});
