import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../www/sw.js', import.meta.url), 'utf8');

function createWorker({ fetchImpl, addAllFails = true, addFails = new Map(), initialCache = new Map() } = {}) {
  const listeners = new Map();
  const cacheEntries = new Map(initialCache);
  const addAttempts = new Map();
  let addAllCalls = 0;
  let skipWaitingCalls = 0;
  let claimCalls = 0;
  let deleteCalls = 0;
  let updateCalls = 0;
  let fetchCalls = 0;
  const cache = {
    async addAll(urls) {
      addAllCalls += 1;
      if (addAllFails) throw new Error('transient precache failure');
      for (const url of urls) cacheEntries.set(url, new Response('asset:' + url));
    },
    async add(url) {
      const count = (addAttempts.get(url) || 0) + 1;
      addAttempts.set(url, count);
      const failCount = addFails.get(url) || 0;
      if (count <= failCount) throw new Error('transient asset failure');
      cacheEntries.set(url, new Response('asset:' + url));
    },
    async match(request) {
      const key = typeof request === 'string' ? request : request?.url;
      return cacheEntries.get(key) || null;
    },
    async put(request, response) {
      const key = typeof request === 'string' ? request : request.url;
      cacheEntries.set(key, response.clone());
    }
  };
  const caches = {
    async open() { return cache; },
    async match(request) { return cache.match(request); },
    async keys() { return ['hubaish-guide-old', 'hubaish-guide-v1.0.424-442-self-healing-v96']; },
    async delete() { deleteCalls += 1; return true; }
  };
  const self = {
    registration: {
      scope: 'https://example.test/app/',
      async update() { updateCalls += 1; }
    },
    location: { origin: 'https://example.test' },
    clients: { async claim() { claimCalls += 1; } },
    addEventListener(name, callback) { listeners.set(name, callback); },
    async skipWaiting() { skipWaitingCalls += 1; }
  };
  const fetch = async request => {
    fetchCalls += 1;
    if (fetchImpl) return fetchImpl(request, fetchCalls);
    throw new TypeError('offline');
  };
  vm.runInNewContext(source, {
    self, caches, fetch, URL, Response, Promise, Set, Map, String, Error,
    setTimeout, clearTimeout
  }, { filename: 'sw.js' });
  return {
    listeners, cacheEntries, addAttempts, cache,
    get addAllCalls() { return addAllCalls; },
    get skipWaitingCalls() { return skipWaitingCalls; },
    get claimCalls() { return claimCalls; },
    get deleteCalls() { return deleteCalls; },
    get updateCalls() { return updateCalls; },
    get fetchCalls() { return fetchCalls; },
    base: 'https://example.test/app/'
  };
}

function fire(worker, type, values = {}) {
  const handler = worker.listeners.get(type);
  assert.ok(handler, 'service worker event handler ' + type + ' should exist');
  let pending;
  handler({
    ...values,
    waitUntil(promise) { pending = promise; },
    respondWith(promise) { pending = promise; }
  });
  return pending;
}

test('failed addAll retries each shell file and activates only after every required asset is cached', async () => {
  const retryUrl = 'https://example.test/app/runtime-guard.js';
  const worker = createWorker({ addFails: new Map([[retryUrl, 1]]) });
  await fire(worker, 'install');
  assert.equal(worker.addAllCalls, 1);
  assert.ok(worker.addAttempts.get(retryUrl) >= 2);
  assert.ok(worker.cacheEntries.has(retryUrl));
  assert.ok(worker.cacheEntries.has(worker.base + 'index.html'));
  assert.equal(worker.skipWaitingCalls, 1);
});

test('an incomplete shell never skips waiting or deletes the previous active cache', async () => {
  const failureUrl = 'https://example.test/app/runtime-guard.js';
  const worker = createWorker({ addFails: new Map([[failureUrl, 9]]) });
  await assert.rejects(fire(worker, 'install'), /Required app shell assets/);
  assert.equal(worker.skipWaitingCalls, 0);
  assert.equal(worker.deleteCalls, 0);
});

test('a network failure retries and returns the last known good cached application resource', async () => {
  const url = 'https://example.test/app/assets/app.js';
  const worker = createWorker({
    initialCache: new Map([[url, new Response('cached-app-js')]])
  });
  const response = await fire(worker, 'fetch', {
    request: { url, method: 'GET', mode: 'cors', destination: 'script' }
  });
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'cached-app-js');
  assert.equal(worker.fetchCalls, 2);
  assert.equal(worker.updateCalls, 1);
});

test('a navigation outage returns a retryable offline recovery page when no cached index exists', async () => {
  const worker = createWorker();
  const response = await fire(worker, 'fetch', {
    request: { url: worker.base, method: 'GET', mode: 'navigate', destination: 'document' }
  });
  assert.equal(response.status, 503);
  assert.match(response.headers.get('Content-Type'), /text\/html/i);
  assert.match(await response.text(), /تعذر تحميل الصفحة/);
  assert.equal(worker.fetchCalls, 2);
  assert.equal(worker.updateCalls, 1);
});

test('a failed remote image returns the cached photo fallback rather than breaking the card', async () => {
  const fallbackUrl = workerFallbackUrl();
  const worker = createWorker({
    initialCache: new Map([[fallbackUrl, new Response('<svg>photo fallback</svg>')]])
  });
  const response = await fire(worker, 'fetch', {
    request: { url: 'https://upload.wikimedia.org/example.webp', method: 'GET', mode: 'cors', destination: 'image' }
  });
  assert.equal(response.status, 200);
  assert.match(await response.text(), /photo fallback/);
  assert.equal(worker.fetchCalls, 2);
});

function workerFallbackUrl() {
  return 'https://example.test/app/icons/photo-fallback.svg';
}
