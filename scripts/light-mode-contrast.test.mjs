import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const read = path => readFile(resolve(root, path), 'utf8');
const html = await read('www/index.html');
const css = await read('www/light-mode-refinement.css');
const libraryCss = await read('www/library.css');

test('light mode refinement loads after existing styles while the product remains dark by default', () => {
  assert.match(html, /<html[^>]+data-theme="dark"/);
  const lastThemeStyle = html.indexOf('./hudhud-v15-splash.css');
  const refinement = html.indexOf('./light-mode-refinement.css');
  assert.ok(lastThemeStyle >= 0 && refinement > lastThemeStyle);
});

test('light canvas, typography and standard surfaces use the pearl high-contrast palette', () => {
  assert.match(css, /--bg:\s*#EDF2EE/i);
  assert.match(css, /--surface:\s*#FFFFFF/i);
  assert.match(css, /--text:#143328/i);
  assert.match(css, /--sub:#334D42/i);
  assert.match(css, /--muted:#586D63/i);
  assert.match(css, /--shadow:0 4px 12px rgba\(6,59,44,\.06\)/i);
  assert.match(css, /--bg:\s*#061810/i);
  assert.match(css, /--text:\s*#F4F6F1/i);
  assert.match(css, /--sub:\s*#D0DBD4/i);
  assert.match(css, /--muted:\s*#BDCCC3/i);
});

test('light and dark body copy and primary-action colors meet WCAG AA contrast', () => {
  const luminance = hex => {
    const channels = hex.replace('#', '').match(/../g).map(value => parseInt(value, 16) / 255);
    const linear = channels.map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
  };
  const contrast = (first, second) => {
    const values = [luminance(first), luminance(second)].sort((a, b) => b - a);
    return (values[0] + 0.05) / (values[1] + 0.05);
  };
  const pairs = [
    ['#143328', '#EDF2EE'], ['#143328', '#FFFFFF'], ['#334D42', '#FFFFFF'],
    ['#586D63', '#FFFFFF'], ['#755515', '#FFFFFF'], ['#072E22', '#C9A145'],
    ['#F4F6F1', '#061810'], ['#F4F6F1', '#0B2118'], ['#D0DBD4', '#0B2118'],
    ['#BDCCC3', '#0B2118'], ['#80D2A8', '#061810'], ['#E2C36D', '#0B2118'],
    ['#072E22', '#80D2A8'], ['#FFFFFF', '#14533C'], ['#F5E2A6', '#063B2C'],
    ['#FFFFFF', '#063B2C'], ['#FFFFFF', '#0E5A43'], ['#586D63', '#FFFFFF']
  ];
  for (const [foreground, background] of pairs) {
    assert.ok(contrast(foreground, background) >= 4.5, `${foreground} on ${background} must reach 4.5:1`);
  }
  assert.match(css, /html\[data-theme="dark"\]\s+:is\(\.wwh-primary-button,\.wwh-whatsapp-link\)[\s\S]*?color:#072E22!important/);
  assert.match(css, /\.wwh-gold-button\{background:linear-gradient\(135deg,#DFBC64 0%,#C9A145 100%\)!important;color:#072E22!important/);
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

test('digital library knowledge hub adapts its background, labels and three actions to both themes', () => {
  assert.ok(libraryCss.includes('html[data-theme="light"] .library-entry-hub'));
  assert.ok(libraryCss.includes('html[data-theme="light"] .library-entry-actions>button'));
  assert.ok(libraryCss.includes('html[data-theme="light"] .library-entry-actions small'));
  assert.ok(libraryCss.includes('html[data-theme="dark"] .library-entry-hub'));
  assert.ok(libraryCss.includes('html[data-theme="dark"] .library-entry-actions>button'));
  assert.ok(libraryCss.includes('html[data-theme="dark"] .library-entry-actions small'));
  assert.ok(libraryCss.includes('background:var(--surface)'));
  assert.ok(libraryCss.includes('color:var(--text)'));
  assert.ok(libraryCss.includes('color:var(--sub)'));
});

test('ordinary cards, search, and the bottom navigation use white surfaces in light mode', () => {
  assert.match(css, /html\[data-theme="light"\][\s\S]*?:is\([^)]*\.item-card[^)]*\.market-card[^)]*\.bottom-nav[^)]*\)/);
  assert.match(css, /box-shadow:0 4px 12px rgba\(6,59,44,\.06\)!important/);
  assert.match(css, /\.market-directory-search[\s\S]*?background:\s*#FFFFFF\s*!important/i);
  assert.match(css, /#aiFabWrap\.ai-fab-wrap \.ai-fab-launcher[\s\S]*?background:#063B2C!important;background-image:none!important/);
  assert.match(css, /html\[data-theme="light"\] \.story-card :is\([^)]*\)\{color:#143328!important\}/);
});
