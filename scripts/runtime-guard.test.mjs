import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

const source = await readFile(new URL('../www/runtime-guard.js', import.meta.url), 'utf8');

function fixture({ online = true, rejectFetch = false, platform = 'android' } = {}) {
  const handlers = new Map();
  const requests = [];
  const notices = [];
  const reloads = { count: 0 };
  const document = {
    documentElement: { lang: 'ar' },
    visibilityState: 'visible',
    addEventListener() {},
    querySelector(selector) {
      return selector === 'meta[name="application-release"]' ? { content: '1.0.424' } : null;
    },
    getElementById() { return null; },
    body: { append(node) { notices.push(node); } },
    createElement(tag) {
      return {
        tagName: String(tag).toUpperCase(),
        attributes: {},
        children: [],
        listeners: {},
        setAttribute(name, value) { this.attributes[name] = String(value); },
        append(...nodes) { this.children.push(...nodes); },
        addEventListener(name, callback) { this.listeners[name] = callback; },
        textContent: '',
        type: '',
        id: ''
      };
    }
  };
  const window = {
    location: { reload() { reloads.count += 1; }, origin: 'https://baraagpt6-droid.github.io' },
    HUBAISH_WORKER_BASE: 'https://hubaish-cms.baraagpt6.workers.dev',
    addEventListener(name, callback) { handlers.set(name, callback); }
  };
  const navigator = { onLine: online, userAgent: platform === 'android' ? 'Android' : platform === 'ios' ? 'iPhone' : 'Mozilla/5.0' };
  const fetch = async (url, options) => {
    requests.push({ url, options });
    if (rejectFetch) throw new Error('network failure with private@example.test');
    return { ok: true, status: 202 };
  };
  vm.runInNewContext(source, { window, document, navigator, fetch, URL, Map, Date, Promise, Math });
  return { handlers, requests, notices, reloads, window };
}

test('runtime guard sends only allowlisted anonymous fields for JavaScript errors', async () => {
  const env = fixture();
  env.handlers.get('error')({ target: env.window, message: 'private@example.test', filename: 'https://private.invalid/page', error: new Error('token secret') });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(env.requests.length, 1);
  assert.equal(env.requests[0].url, 'https://hubaish-cms.baraagpt6.workers.dev/api/client-error');
  assert.deepEqual(JSON.parse(env.requests[0].options.body), {
    kind: 'javascript', code: 'JS_RUNTIME_ERROR', appVersion: '1.0.424', platform: 'android'
  });
  assert.equal(env.requests[0].options.credentials, 'omit');
  assert.equal(env.requests[0].options.keepalive, true);
  assert.equal(JSON.stringify(env.requests[0].options).includes('private@example.test'), false);
  assert.equal(JSON.stringify(env.requests[0].options).includes('token secret'), false);
  assert.equal(env.notices.length, 1);
  assert.equal(env.notices[0].id, 'hubaishRuntimeRecoveryNotice');
});

test('runtime guard sends promise rejections with a fixed code and never serializes the rejection reason', async () => {
  const env = fixture({ platform: 'web' });
  env.handlers.get('unhandledrejection')({ reason: new Error('phone +967700000000 and private@example.test') });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(env.requests.length, 1);
  assert.deepEqual(JSON.parse(env.requests[0].options.body), {
    kind: 'promise', code: 'PROMISE_REJECTION', appVersion: '1.0.424', platform: 'web'
  });
  assert.equal(env.requests[0].options.body.includes('+967700000000'), false);
});

test('runtime guard categorizes script and stylesheet load failures as resource errors', async () => {
  const env = fixture();
  env.handlers.get('error')({ target: { tagName: 'SCRIPT', src: 'https://private.invalid/app.js' } });
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(JSON.parse(env.requests[0].options.body), {
    kind: 'resource', code: 'RESOURCE_LOAD_ERROR', appVersion: '1.0.424', platform: 'android'
  });
  assert.equal(env.requests[0].options.body.includes('private.invalid'), false);
});

test('runtime guard is best-effort when the device is offline or telemetry fails', async () => {
  const offline = fixture({ online: false });
  offline.handlers.get('error')({ target: offline.window, message: 'no network' });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(offline.requests.length, 0);
  const failed = fixture({ rejectFetch: true });
  assert.doesNotThrow(() => failed.handlers.get('unhandledrejection')({ reason: 'offline' }));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(failed.notices.length, 1);
});

test('runtime guard throttles repeated reports and exposes a safe manual recovery action', async () => {
  const env = fixture();
  const error = { target: env.window, message: 'repeat' };
  env.handlers.get('error')(error);
  env.handlers.get('error')(error);
  env.handlers.get('error')(error);
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(env.requests.length, 1);
  const retry = env.notices[0].children.find(child => child.tagName === 'BUTTON');
  retry.listeners.click();
  assert.equal(env.reloads.count, 1);
});
