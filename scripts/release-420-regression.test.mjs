import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const read = path => readFileSync(resolve(root, path), 'utf8');

function embeddedHtml(name) {
  const source = read('cloudflare-worker/oauth-public-pages.js');
  const start = source.indexOf('export const ' + name);
  assert.notEqual(start, -1, name + ' export exists');
  const marker = source.indexOf("atob('", start);
  assert.notEqual(marker, -1, name + ' base64 payload exists');
  const begin = marker + "atob('".length;
  const end = source.indexOf("')", begin);
  assert.notEqual(end, -1, name + ' base64 payload ends');
  return Buffer.from(source.slice(begin, end), 'base64').toString('utf8');
}

test('privacy and data deletion pages publish canonical URLs and release identity', () => {
  const privacy = read('www/privacy-policy.html');
  const deletion = read('www/data-deletion.html');
  assert.match(privacy, /rel=["']canonical["'][^>]+privacy-policy\.html/);
  assert.match(privacy, /property=["']og:url["'][^>]+privacy-policy\.html/);
  assert.match(deletion, /application-release["']?\s+content=["']1\.0\.420/);
  assert.match(deletion, /application-version-code["']?\s+content=["']438/);
  assert.match(deletion, /application-release-label["']?\s+content=["']v1\.0\.420 \(Build 438\)/);
  assert.match(deletion, /name=["']description["']/);
  assert.match(deletion, /rel=["']canonical["'][^>]+data-deletion\.html/);
  assert.match(deletion, /property=["']og:url["'][^>]+data-deletion\.html/);
});

test('OAuth public pages exactly match the local legal page bytes', () => {
  assert.equal(embeddedHtml('OAUTH_PRIVACY_POLICY_HTML'), read('www/privacy-policy.html'));
  assert.equal(embeddedHtml('OAUTH_DATA_DELETION_HTML'), read('www/data-deletion.html'));
});

test('native background polling has bounded input and cancellable single completion', () => {
  const generator = read('scripts/patch-android-config.py');
  assert.match(generator, /MAX_RESPONSE_BYTES\s*=\s*\d+/);
  assert.match(generator, /MAX_ITEMS\s*=\s*\d+/);
  assert.match(generator, /AtomicBoolean/);
  assert.match(generator, /activeConnection/);
  assert.match(generator, /workerThread/);
  assert.match(generator, /onStopJob[\s\S]{0,1000}disconnect/);
  assert.match(generator, /compareAndSet[\s\S]{0,120}jobFinished/);
  assert.match(generator, /hubaishBackgroundExecutor/);
  assert.doesNotMatch(generator, /try\s*\{\s*HubaishUpdatesJobService\.schedule\(this\)/);
});

test('UGC consent and user safety are version-gated for the new client only', () => {
  const api = read('www/api-client.js');
  const worker = read('cloudflare-worker/worker.js');
  const identity = read('cloudflare-worker/account-identity.js');
  const migration = read('cloudflare-worker/migrations/20261220_ugc_user_safety.sql');
  assert.match(api, /X-Hubaish-App-Version/);
  assert.match(api, /HubaishUgcConsent/);
  assert.match(worker, /REQUIRE_UGC_CONSENT/);
  assert.match(worker, /1\.0\.420/);
  assert.match(worker, /targetType.*user|user.*targetType/);
  assert.match(identity, /identity\/ugc-consent/);
  assert.match(identity, /account_user_blocks/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS account_user_blocks/);
  assert.match(migration, /CREATE TABLE IF NOT EXISTS account_ugc_consents/);
});

test('heavy overlays avoid full-screen backdrop filters and pause effects in background', () => {
  const css = read('www/styles.css');
  const lifecycle = read('www/lifecycle.js');
  assert.match(css, /\.heritage-lightbox\s*\{[^}]*background:[^}]*\}/);
  assert.doesNotMatch(css, /\.heritage-lightbox\s*\{[^}]*backdrop-filter/);
  assert.doesNotMatch(css, /\.custom-select-overlay\s*\{[^}]*backdrop-filter/);
  assert.match(css, /hubaish-app-inactive/);
  assert.match(lifecycle, /hubaish-app-inactive/);
});

test('release generator suppresses Capacitor native console.log forwarding', () => {
  const generator = read('scripts/patch-android-config.py');
  assert.ok(generator.includes('native_bridge_path = Path("node_modules/@capacitor/android/capacitor/src/main/assets/native-bridge.js")'));
  assert.match(generator, /win\.console\.log\(msg\);[\s\S]{0,100}void msg;/);
  assert.match(generator, /Capacitor native log forwarding remains in release assets/);
});
test('store English assets use the Play locale en-US', () => {
  assert.ok(existsSync(resolve(root, 'play-store/assets/en-US/icon-512.png')));
  assert.ok(existsSync(resolve(root, 'play-store/assets/en-US/feature-graphic-1024x500.png')));
  const screenshots = readdirSync(resolve(root, 'play-store/assets/en-US')).filter(name => /^playstore-\d{2}-.+\.png$/.test(name));
  assert.equal(screenshots.length, 6, 'exactly six English mobile screenshots should be packaged');
});
