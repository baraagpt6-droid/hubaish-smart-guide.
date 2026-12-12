import { chromium } from 'playwright';

export async function openChromiumPage({
  url,
  width = 432,
  height = 960,
  deviceScaleFactor = 2.5,
  mobile = true,
  timeoutMs = 20000,
  initScript = ''
}) {
  const executablePath = process.env.CHROME_PATH || chromium.executablePath();
  const browser = await chromium.launch({
    headless: true,
    executablePath,
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-background-networking',
      '--disable-component-update',
      '--disable-extensions'
    ]
  });

  try {
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor,
      isMobile: mobile,
      hasTouch: mobile
    });
    const page = await context.newPage();
    page.setDefaultTimeout(timeoutMs);
    if (initScript) await page.addInitScript(initScript);
    if (url) {
      await page.goto(url, {
        waitUntil: 'domcontentloaded',
        timeout: timeoutMs
      });
    }

    const cdp = await context.newCDPSession(page);
    const evaluate = async (expression, awaitPromise = true) => {
      const response = await cdp.send('Runtime.evaluate', {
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
      const response = await cdp.send('Runtime.evaluate', {
        expression: `Boolean(${expression})`,
        returnByValue: true,
        awaitPromise: false,
        userGesture: true
      });
      if (response.exceptionDetails) {
        const detail = response.exceptionDetails.exception?.description || response.exceptionDetails.text;
        throw new Error(detail || 'Browser wait condition failed.');
      }
      if (response.result?.value) return true;
      await page.waitForFunction(expression, null, { timeout: waitMs, polling: 150 });
      return true;
    };

    return {
      evaluate,
      waitFor,
      async screenshot(path) {
        await page.screenshot({
          path,
          type: 'png',
          fullPage: false,
          animations: 'disabled',
          caret: 'hide'
        });
      },
      async close() {
        try { await cdp.detach(); } catch {}
        await browser.close();
      }
    };
  } catch (error) {
    await browser.close();
    throw error;
  }
}
