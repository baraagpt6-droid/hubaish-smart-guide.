import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync('www/phone-direction.js', 'utf8');
const html = readFileSync('www/index.html', 'utf8');
const shell = readFileSync('www/sw.js', 'utf8');

test('international phone numbers are isolated in LTR bdi elements', () => {
  assert.ok(source.includes('const PHONE_PATTERN'));
  assert.ok(source.includes("document.createElement('bdi')"));
  assert.ok(source.includes("number.dir = 'ltr'"));
  assert.ok(source.includes("unicodeBidi = 'isolate'"));
});

test('telephone and WhatsApp links receive a stable LTR direction', () => {
  assert.ok(source.includes('tel:'));
  assert.ok(source.includes('wa.me/'));
  assert.ok(source.includes("link.dir = 'ltr'"));
  assert.ok(source.includes('MutationObserver'));
});

test('phone direction helper is loaded and cached by the app shell', () => {
  assert.ok(html.includes('phone-direction.js'));
  assert.ok(shell.includes("'phone-direction.js'"));
});
