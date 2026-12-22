import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizePublicData,
  sanitizePublicText,
  sanitizePublicUrl,
  sanitizeLinks,
  sanitizeAttachments
} from './live-content-sanitizer.mjs';

test('HTTPS links remove tracking parameters without changing meaningful query values', () => {
  assert.equal(
    sanitizePublicUrl('https://example.test/profile?utm_source=chatgpt&topic=poetry&fbclid=private'),
    'https://example.test/profile?topic=poetry'
  );
});

test('mailto is allowed only for validated email-platform links', () => {
  const links = sanitizeLinks([
    { platform: 'email', label: 'Email', url: 'mailto:editor@example.test', internalNote: 'do not publish' },
    { platform: 'facebook', label: 'Facebook', url: 'https://facebook.com/example?utm_campaign=old' }
  ]);
  assert.deepEqual(links, [
    { platform: 'email', label: 'Email', url: 'mailto:editor@example.test' },
    { platform: 'facebook', label: 'Facebook', url: 'https://facebook.com/example' }
  ]);
  assert.throws(() => sanitizeLinks([{ platform: 'facebook', url: 'mailto:editor@example.test' }]), /mailto:/i);
  assert.throws(() => sanitizeLinks([{ platform: 'email', url: 'mailto:bad-address' }]), /validated email/i);
});

test('private and internal fields are removed at every object depth', () => {
  const clean = sanitizePublicData({
    title: 'Public',
    internalNote: 'secret text',
    private_contact: 'private',
    nested: { adminNote: 'private admin', publicLabel: 'visible' }
  });
  assert.deepEqual(clean, {
    title: 'Public',
    nested: { publicLabel: 'visible' }
  });
});

test('public projection strips internal finance fields and sanitizes every public string', () => {
  const clean = sanitizePublicData({
    title: 'مرجع إعلامي من مالك الدليل - محمد أحمد مقبل رفيق',
    summary: 'رابطا فيسبوك منفصلان محفوظان داخل البطاقة نفسها · مؤسس مجاني',
    badge: 'محتوى منشور من إدارة الدليل',
    tier: 'founder_free_0_usd',
    finance_bucket: '04_Finance_Gumroad_institutional_free',
    owner_publication_authorized: true,
    owner_publication_authorized_at: '2026-12-22',
    owner_publication_basis: 'تعليمات المالك المكتوبة',
    nested: { visible: 'محتوى عام', finance_bucket: 'private' }
  });
  assert.deepEqual(clean, {
    title: 'محمد أحمد مقبل رفيق',
    badge: 'صفحة إعلامية',
    nested: { visible: 'محتوى عام' }
  });
  assert.equal(sanitizePublicUrl('https://example.test/profile?s=t&jplx=1&_r=2&_t=3&cnvx=4&keep=yes'), 'https://example.test/profile?keep=yes');
  assert.equal(sanitizePublicText('قيمة undefined و null'), 'قيمة و');
});

test('attachments cannot carry insecure URLs or mailto URLs', () => {
  assert.throws(() => sanitizeAttachments([{ url: 'http://example.test/image.webp' }]), /HTTPS/i);
  assert.throws(() => sanitizeAttachments([{ url: 'mailto:editor@example.test' }]), /mailto:/i);
  assert.deepEqual(sanitizeAttachments([{ url: 'https://example.test/image.webp' }]), [
    { url: 'https://example.test/image.webp' }
  ]);
});
