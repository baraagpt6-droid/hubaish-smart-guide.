import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('../www/api-client.js', import.meta.url), 'utf8');

function makeClient(fetchImpl, initialStorage = {}) {
  const values = new Map(Object.entries(initialStorage));
  const storage = {
    getItem: key => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
  const context = {
    URL, AbortController, Date, Map, Set, JSON, Number, Promise, Error,
    Object, Array, String, Math, RegExp, encodeURIComponent,
    setTimeout, clearTimeout, localStorage: storage, fetch: fetchImpl,
    console, location: { href: 'https://app.test/index.html' }
  };
  context.window = context;
  vm.runInNewContext(source, context, { filename: 'api-client.js' });
  assert.ok(context.HubaishApi, 'API client should expose window.HubaishApi');
  return { api: context.HubaishApi, storage: values };
}

const jsonResponse = (value, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: async () => value
});

test('GET requests deduplicate concurrent calls and reuse a fresh TTL cache', async () => {
  let calls = 0;
  const { api } = makeClient(async () => {
    calls += 1;
    await new Promise(resolve => setTimeout(resolve, 25));
    return jsonResponse({ rates: [1, 2, 3] });
  });
  const url = 'https://hubaish-cms.baraagpt6.workers.dev/api/daily-rates';
  const [a, b] = await Promise.all([api.fetchJSON(url), api.fetchJSON(url)]);
  const c = await api.fetchJSON(url);
  assert.equal(calls, 1);
  assert.deepEqual(JSON.parse(JSON.stringify(a)), { rates: [1, 2, 3] });
  assert.deepEqual(JSON.parse(JSON.stringify(b)), { rates: [1, 2, 3] });
  assert.deepEqual(JSON.parse(JSON.stringify(c)), { rates: [1, 2, 3] });
  assert.ok(api.stats().deduplicated >= 1);
  assert.ok(api.stats().cacheHits >= 1);
});

test('stale cached GET returns immediately and applies a bounded retry cooldown', async () => {
  let calls = 0;
  const seed = {
    'hubaish.api-cache.v1:https://hubaish-cms.baraagpt6.workers.dev/api/weather': JSON.stringify({
      savedAt: Date.now() - 40 * 60 * 1000,
      value: { current: { temperature_2m: 20 } }
    })
  };
  const { api } = makeClient(async () => {
    calls += 1;
    throw new Error('offline');
  }, seed);
  const url = 'https://hubaish-cms.baraagpt6.workers.dev/api/weather';
  const stale = await api.fetchJSON(url, {}, 100);
  assert.equal(stale.current.temperature_2m, 20);
  await api.fetchJSON(url, {}, 100);
  await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(calls, 1, 'the failed refresh should not retry on every call');
  assert.ok(api.stats().staleHits >= 1);
});

test('POST requests never enter public GET cache or deduplication', async () => {
  let calls = 0;
  const { api } = makeClient(async () => {
    calls += 1;
    return jsonResponse({ ok: true });
  });
  const url = 'https://hubaish-cms.baraagpt6.workers.dev/admin/quick-add';
  await api.fetchJSON(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  await api.fetchJSON(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(calls, 2);
});

test('GET network concurrency is bounded', async () => {
  let active = 0;
  let peak = 0;
  const { api } = makeClient(async () => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise(resolve => setTimeout(resolve, 20));
    active -= 1;
    return jsonResponse({ ok: true });
  });
  await Promise.all(Array.from({ length: 18 }, (_, i) =>
    api.fetchJSON('https://hubaish-cms.baraagpt6.workers.dev/api/daily-rates?batch=' + i, {}, 100)
  ));
  assert.ok(peak <= 6, 'at most six API requests should be active in one tab');
  assert.ok(peak > 1, 'the scheduler should still allow useful parallel requests');
});


test('public POST submissions apply a short client cooldown while normal actions are unaffected', async () => {
  let calls = 0;
  const { api } = makeClient(async () => {
    calls += 1;
    return jsonResponse({ ok: true });
  });
  const url = 'https://hubaish-cms.baraagpt6.workers.dev/api/direct-requests';
  await api.fetchJSON(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  await assert.rejects(
    api.fetchJSON(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }),
    error => error.status === 429 && Number(error.retryAfter) > Date.now()
  );
  assert.equal(calls, 1);
});


test('public direct-request reports use their own short submission cooldown', async () => {
  let calls = 0;
  const { api } = makeClient(async () => {
    calls += 1;
    return jsonResponse({ ok: true });
  });
  const url = 'https://hubaish-cms.baraagpt6.workers.dev/api/direct-requests/report';
  await api.fetchJSON(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  await assert.rejects(
    api.fetchJSON(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }),
    error => error.status === 429 && Number(error.retryAfter) > Date.now()
  );
  assert.equal(calls, 1);
});


test('cache: no-store bypasses and does not populate the shared local GET cache', async () => {
  let calls = 0;
  const url = 'https://hubaish-cms.baraag6.workers.dev/api/updates';
  const key = 'hubaish.api-cache.v1:' + url;
  const seed = {
    [key]: JSON.stringify({ savedAt: Date.now(), value: { items: [0] } })
  };
  const { api, storage } = makeClient(async () => {
    calls += 1;
    return jsonResponse({ items: [calls] });
  }, seed);

  const first = await api.fetchJSON(url, { cache: 'no-store' });
  const second = await api.fetchJSON(url, { cache: 'no-store' });

  assert.equal(calls, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(first)), { items: [1] });
  assert.deepEqual(JSON.parse(JSON.stringify(second)), { items: [2] });
  assert.equal(storage.has(key), false, 'no-store responses must not enter the persistent local cache');
});
