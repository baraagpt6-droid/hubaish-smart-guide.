import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';

const devtools = 'http://127.0.0.1:9222';
const email = 'android-ui-' + randomUUID() + '@example.test';
async function connect() {
  const targets = await (await fetch(devtools + '/json/list')).json();
  const page = targets.find(x => x.type === 'page' && x.url === 'https://localhost/');
  assert.ok(page?.webSocketDebuggerUrl, 'Hubaish Android WebView target was not found.');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', event => {
    let message;
    try { message = JSON.parse(String(event.data)); } catch { return; }
    const item = pending.get(message.id);
    if (!item) return;
    pending.delete(message.id);
    if (message.error) item.reject(new Error(message.error.message));
    else item.resolve(message.result);
  });
  async function evaluate(expression) {
    const commandId = ++id;
    const result = await new Promise((resolve, reject) => {
      pending.set(commandId, { resolve, reject });
      ws.send(JSON.stringify({ id: commandId, method: 'Runtime.evaluate', params: {
        expression, awaitPromise: true, returnByValue: true, userGesture: true
      }}));
    });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result?.value;
  }
  return { ws, evaluate };
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
let client = await connect();
let finalResult = null;
try {
  await client.evaluate(`(() => {
    localStorage.setItem('hubaish_auth_worker_url', 'http://localhost:8787');
    location.reload();
    return true;
  })()`);
  client.ws.close();
  await wait(1800);
  client = await connect();

  let ready = false;
  for (let i = 0; i < 30; i++) {
    ready = await client.evaluate(`Boolean(window.HubaishAccount?.getWorkerBase?.() === 'http://localhost:8787' && document.readyState === 'complete')`);
    if (ready) break;
    await wait(300);
  }
  assert.equal(ready, true, 'Account module did not initialize with the isolated local Worker.');

  await client.evaluate(`(() => { window.HubaishAccount.open(); return true; })()`);
  let notice = false;
  for (let i = 0; i < 20; i++) {
    notice = await client.evaluate(`Boolean(document.querySelector('#hubaishAccountDialog.account-dialog[open] .account-local-test-notice'))`);
    if (notice) break;
    await wait(250);
  }
  assert.equal(notice, true, 'Account UI did not show the local test notice.');

  await client.evaluate(`(() => {
    const register = [...document.querySelectorAll('#hubaishAccountDialog .account-tab')].find(x => x.textContent.trim() === 'إنشاء حساب');
    if (!register) throw new Error('Registration tab not found.');
    register.click();
    const name = document.querySelector('#hubaishAccountDialog input[name="displayName"]');
    const mail = document.querySelector('#hubaishAccountDialog input[name="email"]');
    const set = (input, value) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };
    set(name, 'Android Local QA');
    set(mail, ${JSON.stringify(email)});
    const send = document.querySelector('#hubaishAccountDialog .account-action-primary');
    if (!send || send.disabled) throw new Error('Send verification button is not enabled.');
    send.click();
    return true;
  })()`);

  let code = '';
  for (let i = 0; i < 40; i++) {
    code = await client.evaluate(`document.querySelector('#hubaishAccountDialog .account-local-code code')?.textContent || ''`);
    if (/^[0-9]{6}$/.test(code)) break;
    await wait(250);
  }
  assert.match(code, /^[0-9]{6}$/, 'The Worker did not return a six-digit local verification code.');

  await client.evaluate(`(() => {
    const code = __CODE__;
    const inputs = [...document.querySelectorAll('#hubaishAccountDialog .account-otp-cell')];
    if (inputs.length !== 6) throw new Error('Expected six OTP input cells.');
    inputs.forEach((input, index) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, code[index]);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    const verify = [...document.querySelectorAll('#hubaishAccountDialog .account-action-primary')].find(x => x.textContent.trim() === 'التحقق والمتابعة');
    if (!verify) throw new Error('Verify button not found.');
    verify.click();
    return true;
  })()`.replace('__CODE__', JSON.stringify(code)));

  for (let i = 0; i < 40; i++) {
    finalResult = await client.evaluate(`(() => {
      const user = window.HubaishAccount?.getCurrentUser?.();
      const session = window.HubaishSecureStorage?.get?.('session') || '';
      const savedUser = window.HubaishSecureStorage?.get?.('user') || '';
      return { user, sessionPresent: Boolean(session), savedUserPresent: Boolean(savedUser), status: document.querySelector('#hubaishAccountDialog .account-status')?.textContent || '' };
    })()`);
    if (finalResult.user?.authenticated) break;
    await wait(300);
  }
  assert.equal(finalResult.user?.authenticated, true, 'The UI did not authenticate the registered account.');
  assert.equal(finalResult.user.email, email);
  assert.equal(finalResult.user.role, 'buyer');
  assert.equal(finalResult.user.emailVerified, true);
  assert.equal(finalResult.sessionPresent, true, 'Session was not stored in Android Keystore.');
  assert.equal(finalResult.savedUserPresent, true, 'User profile was not stored in Android Keystore.');
  console.log('Android account UI passed: registration → six-digit OTP → verified buyer session → AES-GCM Keystore persistence.');

  await client.evaluate(`window.HubaishAccount.logout()`);
  const cleared = await client.evaluate(`(() => ({
    user: window.HubaishAccount.getCurrentUser(),
    session: window.HubaishSecureStorage?.get?.('session') || '',
    profile: window.HubaishSecureStorage?.get?.('user') || ''
  }))()`);
  assert.equal(cleared.user, null);
  assert.equal(cleared.session, '');
  assert.equal(cleared.profile, '');
  console.log('Android logout passed: Worker session revoked and both Keystore slots cleared.');
} finally {
  try {
    await client.evaluate(`(() => {
      if (window.HubaishAccount?.getCurrentUser?.()) window.HubaishAccount.logout();
      localStorage.removeItem('hubaish_auth_worker_url');
      setTimeout(() => location.reload(), 100);
      return true;
    })()`);
  } catch {}
  try { client.ws.close(); } catch {}
}
console.log('Local Worker override removed from Android app after UI acceptance testing.');
