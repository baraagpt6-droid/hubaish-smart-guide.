import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const source = await readFile(new URL('../www/assets/release-i18n-436.js', import.meta.url), 'utf8');

function loadTranslator(language = 'en') {
  const window = { addEventListener() {} };
  const document = {
    documentElement: { lang: language, dir: language === 'en' ? 'ltr' : 'rtl' },
    addEventListener() {},
    querySelectorAll() { return []; },
    createTreeWalker() { return { nextNode() { return false; } }; }
  };
  class MutationObserver {
    observe() {}
    disconnect() {}
  }
  runInNewContext(source, {
    window, document, MutationObserver,
    NodeFilter: { SHOW_TEXT: 4 },
    queueMicrotask(callback) { callback(); },
    Set, WeakMap, Map, Object, String, Array, RegExp, Math
  }, { filename: 'release-i18n-436.js' });
  return window.HubaishReleaseI18n.text;
}

const mixedBoundary = /[A-Za-z][\u0600-\u06FF]|[\u0600-\u06FF][A-Za-z]/;

test('English translation uses complete exact matches only', () => {
  const translate = loadTranslator();
  assert.equal(translate('ابحث عن عزلة أو قرية أو حصن أو حدث...'), 'Search for a sub-district, village, fort or event...');
  assert.equal(translate('قبة مسجد بين الدور'), 'Bayn al-Dur Mosque and Dome');
  assert.equal(translate('الدعم الفني وخدمة المجتمع — الخط الثاني'), 'Technical support and community services — Line 2');
  assert.equal(translate('حسابي'), 'My account');

  assert.equal(
    translate('بقالة محلية. لم يظهر رقم هاتف عام في بطاقة المكان التي جرى العثور عليها.'),
    'Local grocery store. No public phone number appeared on the place listing found.'
  );
  const dynamicRecords = [
    'عنوان: قبة مسجد بين الدور',
    'وصف من صاحب الإعلان: بقالة في قرية غير مدرجة، واتصل للتأكد من التوفر.',
    'المصدر: دراسة المعالم التاريخية وعناصر الجذب السياحي، ص4.',
    'الاسم الظاهر: محمد Al Nahi',
    'الخط الثاني — Community الدعم الفني وخدمة المجتمع',
    'دليل محلات وخدمات حبيش — عنوان محلي غير مترجم'
  ];
  for (const value of dynamicRecords) {
    assert.equal(translate(value), value, 'Dynamic text must remain intact unless its entire value has an approved translation: ' + value);
    assert.doesNotMatch(translate(value), mixedBoundary, 'No translator-created Arabic/English join: ' + value);
  }
});

test('The shared translator has no substring replacement fallback', () => {
  assert.doesNotMatch(source, /const\s+PHRASES\s*=/);
  assert.doesNotMatch(source, /translated\.includes\(arabic\)/);
  assert.match(source, /function translateText\(value\)\s*\{\s*return translateValue\(value\);\s*\}/);
});

test('Arabic text without an English value remains complete and exact', () => {
  const translate = loadTranslator();
  const placeDescription = 'لا يظهر رقم هاتف عام في بطاقة المكان التي جرى العثور عليها. يرجى تأكيد ساعات العمل قبل الزيارة.';
  const searchSummary = 'قبة مسجد بين الدور؛ مصدر الدراسة ص4؛ التاريخ المنقول 359هـ.';
  const settingsValue = 'اسم الحساب الذي أدخله المستخدم بالعربية';
  assert.equal(translate(placeDescription), placeDescription);
  assert.equal(translate(searchSummary), searchSummary);
  assert.equal(translate(settingsValue), settingsValue);
});
