import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../www/app.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../www/index.html', import.meta.url), 'utf8');
const catalog = await readFile(new URL('../www/catalog.js', import.meta.url), 'utf8');

test('district select displays verified Arabic aliases while preserving original option values', () => {
  assert.match(app, /function displayUzalName\(/);
  assert.match(app, /'تقيل العقاب': 'نقيل العقاب'/);
  assert.match(app, /'Jabal Amiqa': 'جبل عميقة'/);
  assert.match(app, /'Jabal Khadra': 'جبل خضراء'/);
  assert.match(app, /'Wadi al-Muqab': 'وادي المعقاب'/);
  assert.match(app, /option\.value = name/);
  assert.match(app, /option\.textContent = displayUzalName\(name\)/);
  assert.match(catalog, /HubaishDisplayUzalName\?\.\(rawVisibleName\)/);
});

test('the unsupported spelling of Al-Faraai is not silently changed without a second source', () => {
  assert.match(app, /'الفراعى'/);
  assert.doesNotMatch(app, /'الفراعى':\s*'الفراعي'/);
});

test('the Schools entry in Services has a clear open action instead of a bare directional mark', () => {
  const section = html.match(/<a class="life-hub-feature-link" href="#view-schools-hub"[\s\S]*?<\/a>/)?.[0] || '';
  assert.match(section, /مدارس حُبيش الذكية/);
  assert.ok(section.includes('فتح البوابة'));
  assert.doesNotMatch(section, /<span[^>]*>←<\/span>/);
});
