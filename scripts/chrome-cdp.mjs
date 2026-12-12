import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const DEFAULT_CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

export async function openChromiumPage({
  url,
  width = 432,
  height = 960,
  deviceScaleFactor = 2.5,
  mobile = true,
  timeoutMs = 20000
}) {
  const executablePath = process.env.CHROME_PATH || DEFAULT_CHROME;
  const profile = await mkdtemp(join(tmpdir(), 'hubaish-chrome-cdp-'));
  const activePortFile = join(profile, 'DevToolsActivePort');
  const child = spawn(executablePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-extensions',
    '--remote-debugging-port=0',
    '--remote-allow-origins=*',
    `--user-data-dir=${profile}`,
    `--window-size=${width},${height}`,
    'about:blank'
  ], { stdio: 'ignore', windowsHide: true });

  let socket;
  let closed = false;
  try {
    let activePort;
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) throw new Error(`Chrome exited before DevTools started (code ${child.exitCode}).`);
      try {
        const lines = (await readFile(activePortFile, 'utf8')).trim().split(/\r?\n/);
        activePort = Number(lines[0]);
        if (activePort > 0) break;
      } catch {}
      await delay(150);
    }
    if (!activePort) throw new Error('Chrome DevTools did not start.');

    const targetResponse = await fetch(`http://127.0.0.1:${activePort}/json/new?about:blank`, { method: 'PUT' });
    if (!targetResponse.ok) throw new Error(`Unable to create Chrome tab: HTTP ${targetResponse.status}`);
    const target = await targetResponse.json();
    socket = new WebSocket(target.webSocketDebuggerUrl);

    const pending = new Map();
    let nextId = 0;
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (!message.id) return;
      const task = pending.get(message.id);
      if (!task) return;
      pending.delete(message.id);
      if (message.error) task.reject(new Error(message.error.message || 'Chrome DevTools command failed.'));
      else task.resolve(message.result || {});
    });

    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Chrome DevTools WebSocket timed out.')), timeoutMs);
      socket.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
      socket.addEventListener('error', () => { clearTimeout(timer); reject(new Error('Chrome DevTools WebSocket failed.')); }, { once: true });
    });

    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setDeviceMetricsOverride', {
      width, height, deviceScaleFactor, mobile,
      screenWidth: width, screenHeight: height,
      positionX: 0, positionY: 0
    });
    await send('Emulation.setTouchEmulationEnabled', { enabled: mobile, maxTouchPoints: mobile ? 5 : 1 });
    await send('Page.navigate', { url });

    const evaluate = async (expression, awaitPromise = true) => {
      const response = await send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise,
        userGesture: true
      });
      if (response.exceptionDetails) {
        const detail = response.exceptionDetails.exception?.description || response.exceptionDetails.text;
        throw new Error(detail || 'Browser script evaluation failed.');
      }
      return response.result?.value ?? response.result;
    };

    const waitFor = async (expression, waitMs = timeoutMs) => {
      const until = Date.now() + waitMs;
      while (Date.now() < until) {
        if (await evaluate(expression, false)) return true;
        await delay(150);
      }
      throw new Error(`Timed out waiting for browser condition: ${expression}`);
    };

    await waitFor('document.readyState !== "loading" && !!document.body', timeoutMs);
    return {
      evaluate,
      waitFor,
      async screenshot(path) {
        const result = await send('Page.captureScreenshot', {
          format: 'png',
          fromSurface: true,
          captureBeyondViewport: false
        });
        const { writeFile } = await import('node:fs/promises');
        await writeFile(path, Buffer.from(result.data, 'base64'));
      },
      async close() {
        if (closed) return;
        closed = true;
        try { socket?.close(); } catch {}
        if (child.exitCode === null) {
          await new Promise(resolve => {
            const timer = setTimeout(resolve, 3000);
            child.once('exit', () => { clearTimeout(timer); resolve(); });
            try { child.kill(); } catch { clearTimeout(timer); resolve(); }
          });
        }
        await rm(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
      }
    };
  } catch (error) {
    try { socket?.close(); } catch {}
    if (child.exitCode === null) {
      await new Promise(resolve => {
        const timer = setTimeout(resolve, 3000);
        child.once('exit', () => { clearTimeout(timer); resolve(); });
        try { child.kill(); } catch { clearTimeout(timer); resolve(); }
      });
    }
    await rm(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
    throw error;
  }
}
