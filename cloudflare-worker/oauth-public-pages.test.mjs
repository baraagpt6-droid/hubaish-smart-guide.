import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.js';

function readOnlyEnvironment() {
  return new Proxy({
    ALLOWED_ORIGIN: 'https://baraagpt6-droid.github.io'
  }, {
    get(target, property) {
      if (property === 'ADMINS' || property === 'DB') {
        throw new Error('OAuth public pages must not access KV or D1.');
      }
      return Reflect.get(target, property);
    }
  });
}

test('public Worker home page is available without an authenticated admin session or storage access', async () => {
  const response = await worker.fetch(
    new Request('https://hubaish-cms.baraagpt6.workers.dev/'),
    readOnlyEnvironment(),
    { waitUntil() {} }
  );
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') || '', /text\/html/i);
  assert.match(response.headers.get('content-security-policy') || '', /frame-ancestors 'none'/);
  assert.match(html, /Hubaish Smart Guide/);
  assert.match(html, /com\.hubaish\.guide/);
  assert.match(html, /privacy-policy\.html/);
  assert.match(html, /baraagpt6@gmail\.com/);
});

test('public OAuth privacy policy serves the current app release without KV or D1 access', async () => {
  const response = await worker.fetch(
    new Request('https://hubaish-cms.baraagpt6.workers.dev/privacy-policy.html'),
    readOnlyEnvironment(),
    { waitUntil() {} }
  );
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') || '', /text\/html/i);
  assert.match(html, /سياسة الخصوصية/);
  assert.match(html, /application-release" content="1\.0\.420"/);
  assert.match(html, /application-version-code" content="438"/);
  assert.match(html, /Last updated: 20 December 2026/);
  assert.match(html, /mailto:baraagpt6@gmail\.com/);
  assert.doesNotMatch(html, /The current v1\.0\.417 release/);
});

test('public data-deletion page resolves links from the privacy policy without storage access', async () => {
  const response = await worker.fetch(
    new Request('https://hubaish-cms.baraagpt6.workers.dev/data-deletion.html'),
    readOnlyEnvironment(),
    { waitUntil() {} }
  );
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(html, /طلب حذف البيانات/);
  assert.match(html, /Last updated: 20 December 2026/);
  assert.ok(html.includes('mailto:baraagpt6@gmail.com'));
  assert.ok(html.includes('privacy-policy.html'));
});

test('public OAuth home, privacy and data-deletion routes reject unsupported methods without reaching storage', async () => {
  for (const pathname of ['/', '/privacy-policy.html', '/data-deletion.html']) {
    const response = await worker.fetch(
      new Request('https://hubaish-cms.baraagpt6.workers.dev' + pathname, { method: 'POST' }),
      readOnlyEnvironment(),
      { waitUntil() {} }
    );
    assert.equal(response.status, 404);
  }
});
