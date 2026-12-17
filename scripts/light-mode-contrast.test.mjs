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

test('light canvas, typography and standard surfaces use the pearl high-contrast palette', () => {
  assert.match(css, /--bg:\s*#F7F8F5/i);
  assert.match(css, /--surface:\s*#FFFFFF/i);
  assert.match(css, /--text:\s*#102C23/i);
  assert.match(css, /--sub:\s*#334D42/i);
  assert.match(css, /--muted:\s*#4E6259/i);
  assert.match(css, /--shadow:\s*0 5px 18px rgba\(16,\s*44,\s*35,\s*\.065\)/i);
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
    ['#102C23', '#F7F8F5'], ['#102C23', '#FFFFFF'], ['#334D42', '#FFFFFF'],
    ['#4E6259', '#FFFFFF'], ['#755515', '#FFFFFF'], ['#072E22', '#C9A145'],
    ['#F4F6F1', '#061810'], ['#F4F6F1', '#0B2118'], ['#D0DBD4', '#0B2118'],
    ['#BDCCC3', '#0B2118'], ['#80D2A8', '#061810'], ['#E2C36D', '#0B2118'],
    ['#072E22', '#80D2A8'], ['#FFFFFF', '#14533C']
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

test('ordinary cards, search, and the bottom navigation use white surfaces in light mode', () => {
  assert.match(css, /html\[data-theme="light"\][\s\S]*?:is\([^)]*\.item-card[^)]*\.market-card[^)]*\.bottom-nav[^)]*\)/);
  assert.match(css, /box-shadow:\s*0 4px 14px rgba\(10,\s*46,\s*36,\s*\.06\)/i);
  assert.match(css, /\.market-directory-search[\s\S]*?background:\s*#FFFFFF\s*!important/i);
});
