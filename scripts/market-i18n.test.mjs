import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const root = new URL('../', import.meta.url);
const translations = await readFile(new URL('../www/assets/release-i18n-436.js', import.meta.url), 'utf8');
const market = await readFile(new URL('../www/market.js', import.meta.url), 'utf8');

const visiblePhrases = new Map([
  ['الإعلانات المجتمعية تظهر بعد اعتمادها، ودليل المحلات يوضح الأماكن العامة التي عُثر عليها داخل المديرية.', 'Community listings appear after approval. The business directory shows public places identified in the district.'],
  ['دليل محلات وخدمات حبيش', 'Hubaish Shops and Services Directory'],
  ['دليل الأماكن المحلية في مديرية حبيش', 'Hubaish District Local Places Directory'],
  ['أماكن عامة بعناوينها وأرقامها المنشورة عند توفرها. بعض البيانات تحتاج تأكيداً ميدانياً، ويمكن فتح نتيجة المكان في خرائط Google.', 'Public places with listed addresses and phone numbers where available. Some details need on-site confirmation. Open a place result in Google Maps.'],
  ['أماكن عامة', 'Public places'],
  ['تصنيفات السوق', 'Market categories'],
  ['عينة دليل أعمال · أغسطس 2025 · الموقع التفصيلي غير متاح', 'Business directory sample · August 2025 · Exact location unavailable'],
  ['سجل أو عينة دليل عام · يحتاج تأكيداً ميدانياً', 'Public directory record or sample · On-site confirmation needed']
]);

test('Hubaish market headings and place-directory labels have full English translations', () => {
  for (const [arabic, english] of visiblePhrases) {
    assert.ok(
      translations.includes(JSON.stringify(arabic) + ':' + JSON.stringify(english)),
      'Missing full market translation: ' + arabic
    );
  }
});

test('Every Arabic static market-card description has a full English translation', () => {
  const descriptions = new Set(
    [...market.matchAll(/\bbody\s*:\s*'((?:\\.|[^'\\])*)'/g)]
      .map(match => match[1].replace(/\\'/g, "'").replace(/\\n/g, '\n'))
      .filter(value => /[\u0600-\u06FF]/.test(value))
  );
  assert.ok(descriptions.size >= 35, 'Expected the static Hubaish market directory descriptions to be found');
  for (const description of descriptions) {
    assert.ok(
      translations.includes(JSON.stringify(description) + ':'),
      'Missing full English market-card description: ' + description
    );
  }
});
