import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const media = readFileSync('www/media-directory.js', 'utf8');
const liveContent = readFileSync('www/live-app-config.js', 'utf8');
const gallery = readFileSync('www/gallery.js', 'utf8');
const references = readFileSync('www/references.html', 'utf8');

test('media directory recognizes clean WhatsApp and Telegram HTTPS links', () => {
  assert.ok(media.includes("host === 'whatsapp.com' || host === 'whatsapp.net' || host === 'wa.me'"));
  assert.ok(media.includes("host === 't.me' || host === 'telegram.me'"));
  assert.ok(media.includes("telegram:'تيليغرام'"));
  assert.ok(media.includes("['telegram','تيليغرام']"));
});

test('phone and WhatsApp destinations do not render a duplicate action for one number', () => {
  assert.ok(media.includes("const phoneDigits = String(row.phone || '').replace(/[^0-9]/g,'')"));
  assert.ok(media.includes("destinationPlatform === 'whatsapp' && phoneDigits && destinationDigits.endsWith(phoneDigits)"));
  assert.ok(media.includes("el('bdi','phone-ltr',text)"));
  assert.ok(media.includes("bdi.dir = 'ltr'"));
});

test('empty live content sections do not leave a blank parent container', () => {
  assert.ok(liveContent.includes("if (!rows.length) {"));
  assert.ok(liveContent.includes("hub.hidden = [...hub.children].every(section => section.hidden || !section.childElementCount)"));
});

test('media archive contains only verified photo and safe video records', () => {
  assert.ok(gallery.includes('image_verified===true'));
  assert.ok(gallery.includes('safeVideo(r.video_url)'));
  assert.ok(gallery.includes("const rows=window.HubaishCloud?.exportData?.()?.landmarks"));
  assert.ok(!gallery.includes('media_directory'));
});

test('references page remains a read-only public page, separate from the editor', () => {
  assert.ok(references.includes('المصادر والمراجع'));
  assert.ok(!/<form\b/i.test(references));
  assert.ok(!/contenteditable\s*=\s*["']true/i.test(references));
});
