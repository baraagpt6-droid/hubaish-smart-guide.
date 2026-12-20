import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const source = await readFile(new URL('../www/assets/release-i18n-436.js', import.meta.url), 'utf8');
const expected = new Map([
  ['قبة بين الدور', 'Bayn al-Dur Dome'],
  ['كم عدد العزل', 'How many sub-districts?'],
  ['اقترح جولة', 'Suggest a tour'],
  ['الحصون الموثقة', 'Documented forts'],
  ['تاريخ حبيش', 'Hubaish history'],
  ['عزل حبيش', 'Hubaish sub-districts'],
  ['الطلبات المباشرة في حبيش', 'Hubaish direct requests'],
  ['دليل الاستخدام', 'User guide'],
  ['قراءة الردود صوتياً', 'Read replies aloud'],
  ['ما تاريخ مصنعة وحاظة؟', 'What is the history of Musanna’a Wuhaza?'],
  ['ما تاريخ قبة بين الدور؟', 'What is the history of Bayn al-Dur Dome?'],
  ['كم عدد عزل حبيش؟', 'How many sub-districts does Hubaish have?'],
  ['اقترح جولة من المعالم المنشورة', 'Suggest a tour of published landmarks'],
  ['ما الحصون الموثقة؟', 'Which forts are documented?'],
  ['ماذا نعرف عن تاريخ حبيش؟', 'What do we know about Hubaish history?'],
  ['عرّفني على عزل حبيش', 'Tell me about Hubaish sub-districts'],
  ['مرحباً بك. أبحث في بيانات حبيش المحلية والمحتوى المنشور في الموسوعة، وأوضح مصدر كل معلومة وحدود توثيقها.', 'Welcome. I search Hubaish local data and published encyclopedia content, and explain the source and verification limits for each answer.'],
  ['اسأل عن عزلة أو معلم أو مدرسة أو شخصية أو سوق...', 'Ask about a sub-district, landmark, school, notable person or market...'],
  ['اسأل المساعد عن هذا القسم', 'Ask the assistant about this section'],
  ['إرسال ملاحظة المساعد للإدارة', 'Send assistant feedback to the team'],
  ['إرسال', 'Send']
]);

test('Hubaish assistant static suggestions and controls have complete English translations', () => {
  for (const [arabic, english] of expected) {
    assert.ok(source.includes("'" + arabic + "':'" + english + "'"), 'Missing assistant English translation: ' + arabic);
  }
});
