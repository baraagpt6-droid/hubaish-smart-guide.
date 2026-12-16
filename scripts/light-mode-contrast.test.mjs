import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const read = path => readFile(resolve(root, path), 'utf8');
const html = await read('www/index.html');
const css = await read('www/light-mode-refinement.css');

test('light mode refinement loads after existing styles while the product remains dark by default', () => {
  assert.match(html, /<html[^>]+data-theme="dark"/);
  const lastThemeStyle = html.indexOf('./hudhud-v15-splash.css');
  const refinement = html.indexOf('./light-mode-refinement.css');
  assert.ok(lastThemeStyle >= 0 && refinement > lastThemeStyle);
});

test('light canvas, typography and standard surfaces use the warm high-contrast palette', () => {
  assert.match(css, /--bg:\s*#F7F5EF/i);
  assert.match(css, /--surface:\s*#FFFFFF/i);
  assert.match(css, /--text:\s*#0A2E24/i);
  assert.match(css, /--sub:\s*#2E4740/i);
  assert.match(css, /--muted:\s*#3D5A52/i);
  assert.match(css, /--shadow:\s*0 4px 14px rgba\(10,\s*46,\s*36,\s*\.06\)/i);
  assert.match(css, /font-weight:\s*500/);
  assert.match(css, /rgba\(10,\s*46,\s*36,\s*\.14\)/i);
});

test('the light header seal switches to pearl while dark mode retains the emerald seal', () => {
  assert.match(css, /html\[data-theme="light"\]\s+\.app-header\s+\.app-header-brand\s+\.app-header-logo-button/);
  assert.match(css, /linear-gradient\(135deg,\s*#FFFFFF\s+0%,\s*#FBF8F0\s+100%\)/i);
  assert.match(css, /border:\s*1px solid rgba\(184,\s*134,\s*11,\s*\.35\)/i);
  assert.match(css, /html\[data-theme="dark"\]\s+\.app-header\s+\.app-header-brand\s+\.app-header-logo-button/);
  assert.match(css, /rgba\(10,\s*46,\s*36,\s*\.88\)/i);
});

test('dark emerald cards and primary market actions retain white text and icon contrast in light mode', () => {
  assert.match(css, /html\[data-theme="light"\]\s+\.market-local-directory-intro[\s\S]*?color:\s*#FFFFFF\s*!important/i);
  assert.match(css, /market-local-directory-intro[\s\S]*?\.market-local-directory-icon[\s\S]*?color:\s*#FFFFFF\s*!important/i);
  assert.match(css, /html\[data-theme="light"\]\s+:is\([^)]*\.btn-primary[^)]*\)[\s\S]*?color:\s*#FFFFFF\s*!important/i);
  assert.match(css, /\.story-card[\s\S]*?color:\s*#FFFFFF\s*!important/i);
});

test('ordinary cards, search, and the bottom navigation use white surfaces in light mode', () => {
  assert.match(css, /html\[data-theme="light"\][\s\S]*?:is\([^)]*\.item-card[^)]*\.market-card[^)]*\.bottom-nav[^)]*\)/);
  assert.match(css, /box-shadow:\s*0 4px 14px rgba\(10,\s*46,\s*36,\s*\.06\)/i);
  assert.match(css, /\.market-directory-search[\s\S]*?background:\s*#FFFFFF\s*!important/i);
});
