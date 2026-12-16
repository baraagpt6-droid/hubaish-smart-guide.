import assert from 'node:assert/strict';

const base = 'http://127.0.0.1:9222';
async function target() {
  const response = await fetch(base + '/json/list');
  const list = await response.json();
  const page = list.find(item => item.type === 'page' && item.url.startsWith('https://localhost/'));
  assert.ok(page?.webSocketDebuggerUrl, 'Android app WebView DevTools page is unavailable.');
  return page;
}
async function connect() {
  const page = await target();
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener('message', event => {
    let message;
    try { message = JSON.parse(String(event.data)); } catch { return; }
    if (!message.id || !pending.has(message.id)) return;
    const item = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) item.reject(new Error(message.error.message || 'CDP error'));
    else item.resolve(message.result);
  });
  function send(method, params = {}) {
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    }
    return result.result?.value;
  }
  return { socket, evaluate };
}

let c = await connect();
const bridge = await c.evaluate(`(() => {
  const s = window.HubaishSecureStorage;
  if (!s) return { present: false };
  const sessionValue = 'keystore-session-runtime-smoke-20261216';
  const userValue = '{"displayName":"Local QA","role":"buyer"}';
  const sessionWrite = s.put('session', sessionValue);
  const sessionRead = s.get('session');
  const userWrite = s.put('user', userValue);
  const userRead = s.get('user');
  const sessionRemoved = s.remove('session');
  const userRemoved = s.remove('user');
  return {
    present: true,
    sessionWrite,
    sessionRoundTrip: sessionRead === sessionValue,
    userWrite,
    userRoundTrip: userRead === userValue,
    sessionRemoved,
    userRemoved,
    sessionCleared: s.get('session') == null,
    userCleared: s.get('user') == null,
    rejectsOtherSlot: s.put('other', 'not-allowed') === false
  };
})()`);
assert.equal(bridge.present, true, 'Keystore bridge is not exposed to the Android WebView.');
assert.equal(bridge.sessionWrite, true);
assert.equal(bridge.sessionRoundTrip, true);
assert.equal(bridge.userWrite, true);
assert.equal(bridge.userRoundTrip, true);
assert.equal(bridge.sessionRemoved, true);
assert.equal(bridge.userRemoved, true);
assert.equal(bridge.sessionCleared, true);
assert.equal(bridge.userCleared, true);
assert.equal(bridge.rejectsOtherSlot, true);
console.log('Android Keystore runtime passed: session/user AES-GCM bridge round-trip, removal and slot allowlist.');

await c.evaluate(`(() => {
  localStorage.setItem('hubaish_auth_worker_url', 'http://localhost:8787');
  setTimeout(() => location.reload(), 100);
  return true;
})()`);
c.socket.close();
await new Promise(resolve => setTimeout(resolve, 1600));

c = await connect();
let config = null;
for (let attempt = 0; attempt < 20; attempt += 1) {
  config = await c.evaluate(`(async () => {
    if (!window.HubaishAccount?.getWorkerBase) return { ready: false };
    const base = window.HubaishAccount.getWorkerBase();
    const response = await fetch(base + '/identity/config', { cache: 'no-store' });
    const contentType = response.headers.get('content-type') || '';
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); } catch { return { ready: true, base, status: response.status, contentType, bodyStart: text.slice(0, 120) }; }
    return { ready: true, base, status: response.status, contentType, localTestModeAvailable: data.localTestModeAvailable, emailEnabled: data.emailEnabled };
  })()`);
  if (config?.ready && config.status === 200 && config.localTestModeAvailable === true) break;
  await new Promise(resolve => setTimeout(resolve, 400));
}
try {
  assert.equal(config?.ready, true, 'Account module did not finish initializing after reload.');
  assert.equal(config.base, 'http://localhost:8787');
  assert.equal(config.status, 200);
  assert.ok(String(config.contentType || "").toLowerCase().includes("application/json"));
  assert.equal(config.localTestModeAvailable, true);
  assert.equal(config.emailEnabled, false);
  console.log('Android local Worker runtime passed: the app resolved localhost:8787 and received isolated local OTP config.');
} finally {
  await c.evaluate(`(() => {
    localStorage.removeItem('hubaish_auth_worker_url');
    location.reload();
    return true;
  })()`).catch(() => null);
  c.socket.close();
}
console.log('Local Worker override cleared from the emulator after acceptance testing.');
