import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const clientSource = await readFile(resolve(root, 'www/live-app-config.js'), 'utf8');

function makeResponse(payload, etag = '"v3"') {
  return {
    ok: true,
    status: 200,
    headers: { get(name) { return name.toLowerCase() === 'etag' ? etag : null; } },
    async json() { return structuredClone(payload); }
  };
}
function createClient({ failNetwork = false, malformed = false, includeMailto = false } = {}) {
  const values = new Map();
  const listeners = new Map();
  const documentListeners = new Map();
  const intervals = [];
  const dispatched = [];
  let networkCalls = 0;
  const bundled = {
    schema_version: 1,
    min_app_version: '1.0.420',
    latest_version: '1.0.420',
    min_supported_version: '1.0.420',
    store_url: 'https://play.google.com/store/apps/details?id=com.hubaish.guide',
    ambassador: {
      play_store_url: 'https://play.google.com/store/apps/details?id=com.hubaish.guide',
      invite_template: 'دليل حبيش الذكي\nكود السفير: {code}\nرابط التطبيق: {app_link}'
    },
    admin_whatsapp: '',
    copy: {},
    feature_flags: {},
    sections: {},
    banners: [],
    dynamic_icons: {}
  };
  const item = {
    id: 'initiative-1',
    section: 'initiatives',
    slug: 'clean-village',
    type: 'initiative',
    title: 'مبادرة نظافة القرية',
    body: 'نص المبادرة',
    summary: 'ملخص المبادرة',
    icon_url: 'https://cdn.example.test/clean.webp',
    image_url: '',
    data: {},
    links: [],
    attachments: [],
    is_active: true,
    status: 'published',
    sort_order: 1,
    version: 1
  };
  const configPayload = {
    schema_version: 1,
    config_version: 3,
    source: 'd1',
    config: {
      ...bundled,
      latest_version: '1.0.421',
      min_app_version: '1.0.421',
      min_supported_version: '1.0.421',
      dynamic_icons: { initiatives: { url: 'https://cdn.example.test/initiatives.webp', version: 3 } }
    }
  };
  let contentPayload = {
    schema_version: 1,
    version: 3,
    source: 'd1',
    items: [
      item,
      ...(includeMailto ? [{
        ...item,
        id: 'media-profile-1',
        section: 'media_directory',
        slug: 'judge-directory',
        type: 'media_profile',
        title: 'القاضي عزالدين',
        links: [{ platform: 'email', label: 'البريد الإلكتروني', url: 'mailto:judge@example.test' }]
      }] : [])
    ]
  };
  const document = {
    readyState: 'complete',
    querySelectorAll() { return []; },
    getElementById() { return null; },
    addEventListener(name, callback) {
      const rows = documentListeners.get(name) || [];
      rows.push(callback);
      documentListeners.set(name, rows);
    },
    visibilityState: 'visible',
    createElement() { return { setAttribute() {}, replaceChildren() {}, before() {}, className: '', textContent: '', href: '', target: '', rel: '', hidden: false }; }
  };
  const window = {
    HubaishAccount: { getWorkerBase: () => 'https://worker.example.test' },
    addEventListener(name, callback) {
      const rows = listeners.get(name) || [];
      rows.push(callback);
      listeners.set(name, rows);
    },
    dispatchEvent(event) { dispatched.push(event); },
    setInterval(callback, milliseconds) { intervals.push({ callback, milliseconds }); return intervals.length; }
  };
  const navigator = { onLine: true };
  const localStorage = {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); }
  };
  const fetch = async (url, options = {}) => {
    if (url !== './data/app-config.default.json') networkCalls += 1;
    if (url === './data/app-config.default.json') return makeResponse(bundled, '"bundled"');
    if (failNetwork) throw new Error('offline');
    if (url.endsWith('/public/app-config')) return malformed
      ? makeResponse({ schema_version: 1, config_version: 99, source: 'd1', config: null }, '"bad-config"')
      : makeResponse(configPayload, '"config-v3"');
    if (url.endsWith('/public/app-content')) return malformed
      ? makeResponse({ schema_version: 1, version: 99, source: 'd1', items: [{}] }, '"bad-content"')
      : makeResponse(contentPayload, '"content-v3"');
    throw new Error('Unexpected fetch URL: ' + url);
  };
  class CustomEvent { constructor(type, init = {}) { this.type = type; this.detail = init.detail || null; } }
  const context = { window, document, navigator, localStorage, fetch, CustomEvent, URL, console, structuredClone };
  vm.runInNewContext(clientSource, context, { filename: 'live-app-config.js' });
  return {
    window, listeners, documentListeners, intervals, values, dispatched,
    get networkCalls() { return networkCalls; },
    get api() { return window.HubaishLiveAppConfig; },
    setOffline(value) { failNetwork = value; },
    setMalformed(value) { malformed = value; },
    setContent(value) { contentPayload = value; }
  };
}

test('bundled config and server content load and update without app replacement', async () => {
  const client = createClient();
  await client.api.ready;
  await client.api.refresh();
  assert.equal(client.api.getConfig().latest_version, '1.0.421');
  assert.equal(client.api.getConfig().min_app_version, '1.0.421');
  assert.equal(client.api.getConfig().min_supported_version, '1.0.421');
  assert.equal(client.api.getVersion(), 3);
  assert.equal(client.api.getItems('initiatives')[0].slug, 'clean-village');
  assert.equal(client.values.has('hubaish.live-app-config.v1'), true);
  assert.equal(client.values.has('hubaish.live-app-content.v1'), true);
});

test('malformed config and incomplete content keep the previous valid snapshot', async () => {
  const client = createClient();
  await client.api.ready;
  await client.api.refresh();
  client.setMalformed(true);
  await client.api.refresh();
  assert.equal(client.api.getConfig().latest_version, '1.0.421');
  assert.equal(client.api.getItems('initiatives')[0].slug, 'clean-village');
  assert.equal(client.api.getVersion(), 3);
});

test('offline refresh keeps the previous valid content available', async () => {
  const client = createClient();
  await client.api.ready;
  await client.api.refresh();
  client.setOffline(true);
  await client.api.refresh();
  assert.equal(client.api.getItems('initiatives').length, 1);
  assert.equal(client.api.getConfig().latest_version, '1.0.421');
});

test('manual referral codes are preserved when Play Install Referrer arrives later', async () => {
  const client = createClient();
  await client.api.ready;
  assert.equal(client.window.HubaishInstallReferrer.setManualCode('HB-ABC123'), 'HB-ABC123');
  for (const listener of client.listeners.get('hubaish:install-referrer') || []) {
    listener({ detail: { code: 'HB-DEF456' } });
  }
  assert.equal(client.window.HubaishInstallReferrer.getCode(), 'HB-ABC123');
  client.window.HubaishInstallReferrer.clearCode();
  for (const listener of client.listeners.get('hubaish:install-referrer') || []) {
    listener({ detail: { code: 'HB-DEF456' } });
  }
  assert.equal(client.window.HubaishInstallReferrer.getCode(), 'HB-DEF456');
});


test('live content refreshes when the app returns to foreground, online and every two minutes', async () => {
  const client = createClient();
  await client.api.ready;
  await client.api.refresh();
  const interval = client.intervals.find(item => item.milliseconds === 120000);
  assert.ok(interval, 'an active two-minute refresh interval must be registered');
  assert.equal(client.listeners.has('online'), true);
  assert.equal(client.documentListeners.has('visibilitychange'), true);
  const before = client.networkCalls;
  for (const listener of client.listeners.get('online') || []) listener();
  await client.api.refresh();
  assert.equal(client.networkCalls, before + 2);
  const afterOnline = client.networkCalls;
  client.documentListeners.get('visibilitychange')[0]();
  await client.api.refresh();
  assert.equal(client.networkCalls, afterOnline + 2);
  const afterForeground = client.networkCalls;
  interval.callback();
  await client.api.refresh();
  assert.equal(client.networkCalls, afterForeground + 2);
});


test('published media directory content accepts valid mailto links and rejects unsafe destinations', async () => {
  const client = createClient({ includeMailto: true });
  await client.api.ready;
  await client.api.refresh();
  assert.equal(client.api.getItems('media_directory').length, 1);
  assert.equal(client.api.getItems('media_directory')[0].links[0].url, 'mailto:judge@example.test');
  assert.equal(client.api.getVersion(), 3);

  const safeRow = client.api.getItems('media_directory')[0];
  client.setContent({
    schema_version: 1,
    version: 4,
    source: 'd1',
    items: [{
      ...safeRow,
      links: [{ platform: 'email', url: 'mailto:javascript:alert(1)' }]
    }]
  });
  await client.api.refresh();
  assert.equal(client.api.getVersion(), 3, 'unsafe mailto must not replace the last valid snapshot');

  client.setContent({
    schema_version: 1,
    version: 5,
    source: 'd1',
    items: [{
      ...safeRow,
      links: [],
      attachments: [{ url: 'http://insecure.example.test/image.webp' }]
    }]
  });
  await client.api.refresh();
  assert.equal(client.api.getVersion(), 3, 'insecure attachments must remain rejected');
});
