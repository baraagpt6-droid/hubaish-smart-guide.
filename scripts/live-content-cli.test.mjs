import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const cli = await readFile(new URL('../scripts/publish-live-content.mjs', import.meta.url), 'utf8');
const sanitizer = await readFile(new URL('../scripts/live-content-sanitizer.mjs', import.meta.url), 'utf8');

test('Zero-AAB content CLI uses a stable section/slug and verifies public read-back', () => {
  assert.match(cli, /listing\.items\s*\|\|\s*\[\]\)\.find\(item => item\.slug === slug\)/);
  assert.match(cli, /existing\s*\?\s*await api\('\/admin\/app-content\/'/);
  assert.match(cli, /saved\s*=\s*unchanged\s*\?\s*existing/);
  assert.match(cli, /publicJson\('\/public\/app-content\?section='/);
  assert.match(cli, /config_version_after:\s*versionAfter/);
  assert.match(cli, /versionAfter !== versionBefore \+ 1/);
  assert.match(cli, /public_matches:\s*matches\.length/);
});

test('Zero-AAB content CLI sanitizes tracking URLs and permits mailto only on email links', () => {
  assert.match(cli, /sanitizeLinks/);
  assert.match(sanitizer, /utm_\[a-z0-9_\]/);
  assert.match(sanitizer, /sanitizePublicUrl\(link\.url, \{ allowMailto: platform === 'email' \}\)/);
  assert.match(sanitizer, /mailto: is allowed only in links where platform=email/);
  assert.match(sanitizer, /private\|internal\|secret\|moderator/);
  assert.match(cli, /The private seed note is not publishable/);
});

test('D1 destructive/config changes can require a remote backup and protected seed IDs are not deletable', () => {
  assert.match(cli, /d1', 'export', 'hubaish-smart-guide'/);
  assert.match(cli, /'--remote'/);
  assert.match(cli, /Content deletion requires --backup/);
  assert.match(cli, /App-wide config changes require --backup/);
  for (let index = 1; index <= 5; index += 1) {
    assert.ok(cli.includes('42200000-0000-4000-8000-000' + index));
  }
});
