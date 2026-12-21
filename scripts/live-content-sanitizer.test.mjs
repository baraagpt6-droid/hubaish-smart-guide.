import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizePublicData,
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

test('attachments cannot carry insecure URLs or mailto URLs', () => {
  assert.throws(() => sanitizeAttachments([{ url: 'http://example.test/image.webp' }]), /HTTPS/i);
  assert.throws(() => sanitizeAttachments([{ url: 'mailto:editor@example.test' }]), /mailto:/i);
  assert.deepEqual(sanitizeAttachments([{ url: 'https://example.test/image.webp' }]), [
    { url: 'https://example.test/image.webp' }
  ]);
});
