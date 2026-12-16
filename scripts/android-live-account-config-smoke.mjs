import assert from 'node:assert/strict';

const base = 'http://127.0.0.1:9222';
async function connect() {
  const targets = await (await fetch(base + '/json/list')).json();
  const page = targets.find(item => item.type === 'page' && item.url === 'https://localhost/');
  assert.ok(page?.webSocketDebuggerUrl, 'Pixel_7 WebView target not found.');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', reject, { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  const networkFailures = [];
  ws.addEventListener('message', event => {
    let message;
    try { message = JSON.parse(String(event.data)); } catch { return; }
    if (message.method === 'Network.loadingFailed') {
      networkFailures.push({
        requestId: message.params.requestId,
        errorText: message.params.errorText,
        blockedReason: message.params.blockedReason || null,
        canceled: message.params.canceled || false
      });
    }
    if (message.method === 'Network.responseReceived') {
      const response = message.params.response;
      if (String(response.url).includes('hubaish-cms')) {
        networkFailures.push({ response: response.status, url: response.url, mimeType: response.mimeType });
      }
    }
    const item = pending.get(message.id);
    if (!item) return;
    pending.delete(message.id);
    if (message.error) item.reject(new Error(message.error.message || 'CDP error'));
    else item.resolve(message.result);
  });
  async function send(method, params = {}) {
    const id = ++nextId;
    return await new Promise((resolve, reject) => {
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const result = await send('Runtime.evaluate', {
      expression, awaitPromise: true, returnByValue: true, userGesture: true
    });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    return result.result?.value;
  }
  return { ws, send, evaluate, networkFailures };
}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let client = await connect();
try {
  await client.send('Network.enable');
  const live = await client.evaluate(`(async () => {
    const base = window.HubaishAccount?.getWorkerBase?.() || '';
    const policy = document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content || '';
    let api = null, short = null;
    try {
      const response = await fetch(base + '/api/identity/config', { cache:'no-store', signal:AbortSignal.timeout(7000) });
      api = { status:response.status, body:await response.json() };
    } catch(error) { api = { error:String(error), name:error?.name||'' }; }
    try {
      const response = await fetch(base + '/identity/config', { cache:'no-store', signal:AbortSignal.timeout(7000) });
      short = { status:response.status, body:await response.json() };
    } catch(error) { short = { error:String(error), name:error?.name||'' }; }
    return {
      href:location.href, online:navigator.onLine, base,
      userAgent:navigator.userAgent,
      cspAllowsWorker:policy.includes('https://*.workers.dev'),
      api, short
    };
  })()`);
  await sleep(700);
  console.log('WEBVIEW_LIVE_FETCH', JSON.stringify(live));
  console.log('WEBVIEW_NETWORK_EVENTS', JSON.stringify(client.networkFailures));

  await client.evaluate(`(() => { window.HubaishAccount.open(); return true; })()`);
  await sleep(800);
  const ui = await client.evaluate(`(() => {
    const dialog = document.querySelector('#hubaishAccountDialog');
    const content = dialog?.querySelector('.account-content');
    const email = content?.querySelector('input[name="email"]');
    const send = [...(content?.querySelectorAll('button') || [])].find(item => item.textContent.trim() === 'إرسال رمز التحقق');
    const notice = content?.querySelector('.account-provider-note');
    return {
      dialogOpen:Boolean(dialog?.open),
      emailFieldVisible:Boolean(email && email.getClientRects().length),
      emailFieldType:email?.type||'',
      sendButtonVisible:Boolean(send && send.getClientRects().length),
      sendButtonDisabled:send?.disabled??null,
      providerNotice:notice?.textContent||'',
      localOverride:localStorage.getItem('hubaish_auth_worker_url')
    };
  })()`);
  console.log('ACCOUNT_UI', JSON.stringify(ui));
  if (ui.dialogOpen && ui.emailFieldVisible) {
    console.log('ACCOUNT_FORM_VISIBLE_ON_PIXEL_7');
  }
} finally {
  try { client.ws.close(); } catch {}
}
