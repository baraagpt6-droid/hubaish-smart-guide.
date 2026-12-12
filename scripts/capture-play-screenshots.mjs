import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { openChromiumPage } from './chrome-cdp.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const useExistingServer = Boolean(process.env.PLAY_SCREENSHOT_URL);
const baseUrl = process.env.PLAY_SCREENSHOT_URL || 'http://127.0.0.1:4173';
const server = useExistingServer ? null : spawn(process.execPath, [resolve(root, 'scripts/serve.mjs')], {
  cwd: root,
  env: { ...process.env, PORT: '4173' },
  stdio: ['ignore', 'pipe', 'pipe'],
  windowsHide: true
});
let serverOutput = '';
server?.stdout.on('data', chunk => { serverOutput += chunk.toString(); });
server?.stderr.on('data', chunk => { serverOutput += chunk.toString(); });

async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const response = await fetch(baseUrl, { signal: AbortSignal.timeout(1500) });
      if (response.ok) return;
    } catch {}
    await delay(500);
  }
  throw new Error('Local preview server did not start. ' + serverOutput);
}

const screens = [
  { name: '01-home.png', tab: 'home' },
  { name: '02-heritage.png', tab: 'heritage' },
  { name: '03-digital-library.png', tab: 'library' },
  { name: '04-market.png', tab: 'market' },
  { name: '05-assistant.png', tab: 'assistant' },
  { name: '06-services-facilities.png', tab: 'facilities' },
  { name: '07-gold-partner.png', tab: 'gold-partner' }
];

try {
  await waitForServer();
  console.log(`Preview ready: ${baseUrl}`);
  for (const locale of ['ar']) {
    const lang = 'AR';
    const outputDir = resolve(root, `fastlane/metadata/android/${locale}/images/phoneScreenshots`);
    await mkdir(outputDir, { recursive: true });
    console.log(`Opening ${locale} mobile preview`);
    const page = await openChromiumPage({
      url: baseUrl,
      width: 432,
      height: 960,
      deviceScaleFactor: 2.5,
      mobile: true
    });
    try {
      await page.waitFor('!!document.querySelector("#view-home") && !document.getElementById("appSplash")', 20000);
      await page.waitFor('document.querySelector("#view-home").classList.contains("active")', 10000);
      await delay(600);

      if (lang === 'EN') {
        const changed = await page.evaluate(`(() => {
          const select = document.getElementById('langSelect');
          if (!select) return false;
          select.value = 'EN';
          select.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        })()`);
        if (!changed) throw new Error('The relocated language selector is missing.');
        await page.waitFor('document.documentElement.lang.toLowerCase() === "en"', 12000);
      }

      await page.evaluate(`
        (() => {
          const style = document.createElement('style');
          style.id = 'playCaptureClean';
          style.textContent = '#aiFabWrap,#toast,#offlineIndicator,#swUpdateBanner,#navigationReturn{display:none!important}';
          document.head.append(style);
        })()
      `);
      await page.screenshot(resolve(outputDir, screens[0].name));
      console.log(`Captured ${locale} home`);

      await page.evaluate('document.querySelector(".nav-btn[data-tab=heritage]")?.click()');
      await page.waitFor('document.querySelector("#view-heritage")?.classList.contains("active")', 10000);
      await delay(400);
      await page.screenshot(resolve(outputDir, screens[1].name));
      console.log(`Captured ${locale} heritage`);

      await page.evaluate('document.querySelector("[data-heritage-pane=library]")?.click()');
      await page.waitFor('document.querySelector("#heritageLibraryContent") && !document.querySelector("#heritageLibraryContent").hidden', 10000);
      await page.waitFor('document.querySelector("#libraryCoverGrid")?.children.length > 0', 10000);
      await delay(500);
      await page.screenshot(resolve(outputDir, screens[2].name));
      console.log(`Captured ${locale} digital library`);

      await page.evaluate('document.querySelector(".nav-btn[data-tab=market]")?.click()');
      await page.waitFor('document.querySelector("#view-market")?.classList.contains("active")', 10000);
      await delay(450);
      await page.screenshot(resolve(outputDir, screens[3].name));
      console.log(`Captured ${locale} market`);

      const assistantVisible = await page.evaluate(`
        (() => {
          const wrap = document.querySelector('#aiFabWrap');
          document.querySelector('#playCaptureClean')?.remove();
          return !!wrap && !wrap.hidden && getComputedStyle(wrap).display !== 'none';
        })()
      `);
      if (!assistantVisible) throw new Error('The visitor assistant must be visible after the splash for all users.');
      await page.evaluate('document.querySelector("#aiFabOpen")?.click()');
      await page.waitFor('document.querySelector("#aiModal")?.classList.contains("open")', 5000);
      await delay(300);
      await page.screenshot(resolve(outputDir, screens[4].name));
      console.log(`Captured ${locale} assistant`);
      await page.evaluate('document.querySelector("#aiModal [data-close=aiModal]")?.click()');
      await page.evaluate(`
        (() => {
          const style = document.createElement('style');
          style.id = 'playCaptureClean';
          style.textContent = '#aiFabWrap,#toast,#offlineIndicator,#swUpdateBanner,#navigationReturn{display:none!important}';
          document.head.append(style);
        })()
      `);

      await page.evaluate('document.querySelector(".nav-btn[data-tab=services]")?.click()');
      await page.waitFor('document.querySelector("#view-services")?.classList.contains("active")', 10000);
      await page.evaluate("window.HubaishUXOpenServices?.('facilities')");
      await page.waitFor('document.querySelector("#hubaishEmergencyList")?.children.length > 0', 15000);
      await page.evaluate("document.querySelector('#hubaishFieldServices')?.scrollIntoView({block:'start'})");
      await delay(500);
      await page.screenshot(resolve(outputDir, screens[5].name));
      console.log(`Captured ${locale} live facility-duty directory`);

      await page.evaluate("window.HubaishWinWinHub?.open?.('ambassadors')");
      await page.waitFor('document.querySelector("#wwhPanelAmbassadors") && !document.querySelector("#wwhPanelAmbassadors").hidden', 10000);
      await page.waitFor('document.querySelector("#wwhGoldAction")', 5000);
      await page.evaluate("document.querySelector('#wwhGoldAction')?.scrollIntoView({block:'center'})");
      await delay(500);
      await page.screenshot(resolve(outputDir, screens[6].name));
      console.log(`Captured ${locale} Gold Partner package`);
    } finally {
      await page.close();
    }
  }
} finally {
  try { server?.kill(); } catch {}
}
console.log('Captured seven clean 1080x2400 Arabic phone screenshots including live facilities and the Gold Partner package.');
