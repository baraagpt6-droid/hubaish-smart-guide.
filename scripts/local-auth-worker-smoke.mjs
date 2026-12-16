import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const base = new URL(process.env.HUBAISH_AUTH_LOCAL_URL || 'http://127.0.0.1:8787');
if (base.protocol !== 'http:' || !['127.0.0.1', 'localhost'].includes(base.hostname) || base.port !== '8787') {
  throw new Error('Local auth smoke test is restricted to http://127.0.0.1:8787.');
}
const headers = { Origin: 'https://localhost' };
async function call(path, method = 'GET', body, token = '') {
  const response = await fetch(new URL(path, base), {
    method,
    headers: {
      ...headers,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: 'Bearer ' + token } : {})
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    cache: 'no-store'
  });
  return { response, data: await response.json().catch(() => ({})) };
}

const config = await call('/identity/config');
assert.equal(config.response.status, 200);
assert.equal(config.data.localTestModeAvailable, true, 'Worker local test mode must be enabled.');
assert.equal(config.data.emailEnabled, false, 'No real email provider should be configured for local tests.');

const email = 'local-' + randomUUID() + '@example.test';
const started = await call('/identity/auth/otp/start', 'POST', {
  email, purpose: 'register', role: 'buyer', displayName: 'Pixel Local Test'
});
assert.equal(started.response.status, 200, JSON.stringify(started.data));
assert.match(started.data.debugCode || '', /^[0-9]{6}$/);
assert.equal(started.data.resendAfter, 60);
assert.equal(started.data.expiresIn, 600);

const verified = await call('/identity/auth/otp/verify', 'POST', {
  email, purpose: 'register', code: started.data.debugCode
});
assert.equal(verified.response.status, 200);
assert.ok(verified.data.token);
assert.equal(verified.data.user.email, email);
assert.equal(verified.data.user.emailVerified, true);

const me = await call('/identity/me', 'GET', undefined, verified.data.token);
assert.equal(me.response.status, 200);
assert.equal(me.data.user.email, email);

const logout = await call('/identity/logout', 'POST', {}, verified.data.token);
assert.equal(logout.response.status, 200);
const afterLogout = await call('/identity/me', 'GET', undefined, verified.data.token);
assert.equal(afterLogout.response.status, 401);

console.log('Local Worker Email OTP smoke passed: config, 6-digit request, registration, KV+D1 session, identity restore and logout.');
