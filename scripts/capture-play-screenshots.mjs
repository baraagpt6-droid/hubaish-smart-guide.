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

const mockWorkerData = [
  '(() => {',
  ' const nativeFetch = window.fetch.bind(window);',
  ' const updatedAt = new Date().toISOString();',
  ' const facilities = [',
  "  { id: 'wb-ehcp-hobeish-district-center-hc-2022', name: 'مركز المديرية الصحي', phone: '', dutyStatus: 'unknown', updatedAt: null },",
  "  { id: 'geonames-7447548-markaz-sihhi-hubaysh', name: 'المركز الصحي حبيش', phone: '', dutyStatus: 'unknown', updatedAt: null },",
  "  { id: 'geonames-7448590-wahdah-sihhiyah-suq-ar-rubu', name: 'الوحدة الصحية سوق الربوع', phone: '', dutyStatus: 'unknown', updatedAt: null },",
  "  { id: 'geonames-7448587-wahdah-sihhiyah-milkan', name: 'الوحدة الصحية ملكان', phone: '', dutyStatus: 'unknown', updatedAt: null },",
  "  { id: 'health-jaafara-2025', name: 'المركز الصحي في الجعافرة', phone: '', dutyStatus: 'unknown', updatedAt: null },",
  "  { id: 'saeed-medical-2024', name: 'مركز السعيد الطبي', phone: '', dutyStatus: 'unknown', updatedAt: null },",
  "  { id: 'dhulmah-health-2026', name: 'المركز الصحي بظُلمة', phone: '', dutyStatus: 'unknown', updatedAt: null }",
  ' ];',
  ' const json = value => new Response(JSON.stringify(value), { status: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });',
  ' window.fetch = async (input, init) => {',
  '  let url; try { url = new URL(typeof input === "string" ? input : input.url, location.href); } catch {}',
  '  if (url?.hostname === "hubaish-cms.baraagpt6.workers.dev") {',
  '   if (url.pathname === "/api/facility-duty") return json({ schemaVersion: 1, facilities, updatedAt });',
  '   if (url.pathname === "/api/gold-partner/config") return json({ adminWhatsapp: "905365648731" });',
  '   if (url.pathname === "/api/direct-requests") return json({ schemaVersion: 1, requests: [], updatedAt });',
  '   if (url.pathname === "/api/status") return json({ ok: true, status: "connected" });',
  '   if (url.pathname === "/api/updates") return json({ items: [], latestUpdateId: "", updatedAt });',
  '   if (url.pathname.startsWith("/api/")) return json({ schemaVersion: 1, submissions: [], items: [], entities: [], rates: [], counts: {} });',
  '  }',
  '  return nativeFetch(input, init);',
  ' };',
  ' try { Object.defineProperty(navigator, "serviceWorker", { configurable: true, get: () => undefined }); } catch {}',
  '})();'
].join('\n');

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
  { name: '07-facility-duty.png', tab: 'facility-duty' },
  { name: '08-gold-partner.png', tab: 'gold-partner' }
];

try {
  await waitForServer();
  console.log(`Preview ready: ${baseUrl}`);
  for (const [locale, lang] of [['ar', 'AR'], ['en-US', 'EN']]) {
    const outputDir = resolve(root, `fastlane/metadata/android/${locale}/images/phoneScreenshots`);
    await mkdir(outputDir, { recursive: true });
    console.log(`Opening ${locale} mobile preview`);
    const page = await openChromiumPage({
      url: baseUrl,
      width: 432,
      height: 768,
      deviceScaleFactor: 2.5,
      mobile: true,
      initScript: mockWorkerData
    });
    try {
      await page.waitFor('document.readyState === "complete" && !!document.querySelector("#view-home")', 20000);
      await delay(1800);
      await page.evaluate('document.querySelector("#appSplash")?.remove(); document.body.classList.remove("is-splash-active"); true');
      await page.waitFor('document.querySelector("#view-home").classList.contains("active")', 10000);
      await delay(500);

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
          style.textContent = '#aiFabWrap,#aiFab,.ai-fab-wrap,.bottom-nav,#toast,#offlineIndicator,#swUpdateBanner,#navigationReturn,.ux-services-tabs{display:none!important}';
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
          style.textContent = '#aiFabWrap,#aiFab,.ai-fab-wrap,.bottom-nav,#toast,#offlineIndicator,#swUpdateBanner,#navigationReturn,.ux-services-tabs{display:none!important}';
          document.head.append(style);
        })()
      `);

      await page.evaluate('document.querySelector(".nav-btn[data-tab=services]")?.click()');
      await page.waitFor('document.querySelector("#view-services")?.classList.contains("active")', 10000);
      await page.evaluate("window.HubaishUXOpenServices?.('facilities')");
      await page.waitFor('document.querySelector("#hubaishEmergencyList .hubaish-health-row .hubaish-facility-update")', 15000);
      await page.evaluate("document.querySelector('#hubaishFieldServices')?.scrollIntoView({block:'start'})");
      await delay(500);
      await page.screenshot(resolve(outputDir, screens[5].name));
      console.log(`Captured ${locale} live facility-duty directory`);

      await page.evaluate("document.querySelector('#hubaishEmergencyList .hubaish-facility-update')?.click()");
      await page.waitFor('document.querySelector(".hubaish-facility-dialog[open]")', 8000);
      if (lang === 'EN') {
        await page.evaluate(`
          (() => {
            const dialog = document.querySelector('.hubaish-facility-dialog[open]');
            if (!dialog) return;
            const heading = dialog.querySelector('h3');
            if (heading) heading.textContent = 'Update duty number or contact directly';
            const facilityName = dialog.querySelector('.hubaish-facility-name');
            if (facilityName) facilityName.textContent = 'Health facility';
            const hint = dialog.querySelector('.hubaish-facility-hint');
            if (hint) hint.textContent = 'Enter the Yemeni phone number, choose the current status, and use the 4-digit PIN issued by the administrator.';
            const labels = new Map([
              ['رقم الهاتف اليمني', 'Yemeni phone number'],
              ['حالة المنشأة الآن', 'Current facility status'],
              ['رمز التحديث PIN', 'Facility PIN']
            ]);
            dialog.querySelectorAll('.hubaish-facility-field span').forEach(node => {
              const value = node.textContent.trim();
              if (labels.has(value)) node.textContent = labels.get(value);
            });
            const statusLabels = new Map([['مناوب الآن', 'On duty now'], ['متاح', 'Available'], ['مغلق', 'Closed']]);
            dialog.querySelectorAll('*').forEach(node => {
              if (node.children.length) return;
              const value = node.textContent.trim();
              if (statusLabels.has(value)) node.textContent = statusLabels.get(value);
            });
            const select = dialog.querySelector('.hubaish-facility-field select');
            if (select) {
              for (const option of select.options) {
                option.textContent = ({ on_duty: 'On duty now', available: 'Available', closed: 'Closed' })[option.value] || option.textContent;
              }
              select.value = 'available';
            }
            const close = dialog.querySelector('.hubaish-community-close');
            if (close) close.textContent = 'Close';
            dialog.querySelectorAll('button').forEach(button => {
              if (button.textContent.includes('حفظ التحديث')) button.textContent = 'Save update now';
              if (button.textContent.includes('إلغاء')) button.textContent = 'Cancel';
            });
          })()
        `);
      }
      await delay(350);
      await page.screenshot(resolve(outputDir, screens[6].name));
      await page.evaluate('document.querySelector(".hubaish-facility-dialog[open]")?.close()');
      console.log(`Captured ${locale} facility owner PIN update`);

      await page.evaluate("document.querySelector('.hubaish-facility-dialog[open]')?.close(); window.HubaishWinWinHub?.open?.('ambassadors')");
      await page.waitFor('document.querySelector("#wwhPanelAmbassadors") && !document.querySelector("#wwhPanelAmbassadors").hidden', 10000);
      await page.waitFor('document.querySelector("#wwhGoldAdminWhatsapp")?.textContent.trim() === "+90 536 564 87 31"', 10000);
      if (lang === 'EN') {
        await page.evaluate(`
          (() => {
            const card = document.querySelector('#wwhPanelAmbassadors .wwh-gold-card');
            if (!card) return;
            const heading = card.querySelector('.wwh-gold-heading h4');
            if (heading) heading.textContent = 'Gold Partner for Local Businesses';
            const replacements = new Map([
              ['الباقة الذهبية للتجار وشركاء النجاح', 'Gold Partner package'],
              ['للتجار وأصحاب الأنشطة', 'For merchants and businesses'],
              ['اطلب ترقية نشاطك إلى متجر مميز وموثق بعد مراجعة الطلب.', 'Upgrade your business to a featured, verified listing after review.'],
              ['تثبيت المتجر في أعلى السوق', 'Priority placement in the marketplace'],
              ['ظهور النشاط في شريط الرئيسية', 'Featured on the home screen'],
              ['بطاقة QR خاصة بالمحل', 'A dedicated QR card for your shop'],
              ['تُحدد تفاصيل الشراكة بعد التواصل مع الإدارة. لا يوجد سعر منشور داخل التطبيق.', 'Ask the administration for package details. No public price is listed in the app.'],
              ['رقم واتساب الإدارة الرسمي', 'Official administration WhatsApp'],
              ['نسخ الرقم', 'Copy number'],
              ['اطلب الباقة عبر واتساب الإدارة', 'Request the package via WhatsApp'],
              ['افتح نموذج طلب الباقة الذهبية', 'Open Gold Partner request form'],
              ['قناة واتساب الإدارة الرسمية متاحة. يمكنك إرسال طلب الباقة مباشرة.', 'Official administration WhatsApp is available for direct package requests.']
            ]);
            for (const node of card.querySelectorAll('*')) {
              if (node.children.length) continue;
              const value = node.textContent.trim();
              if (replacements.has(value)) node.textContent = replacements.get(value);
            }
          })()
        `);
      }
      await page.evaluate("document.querySelector('.ux-services-tabs')?.remove(); document.querySelector('#wwhTabs')?.remove(); document.querySelector('.bottom-nav')?.style.setProperty('display','none','important'); document.querySelector('.ai-fab-wrap')?.style.setProperty('display','none','important'); document.querySelector('.wwh-gold-card')?.scrollIntoView({block:'start'})");
      await delay(500);
      const goldState = await page.evaluate("(() => { const card=document.querySelector('#wwhPanelAmbassadors:not([hidden]) .wwh-gold-card'); return {ok:!!card && !!card.querySelector('#wwhCopyGoldAdminWhatsapp') && !!card.querySelector('#wwhGoldAction') && !!card.querySelector('#wwhGoldFormOpen'), phone:card?.querySelector('#wwhGoldAdminWhatsapp')?.textContent.trim()}; })()");
      if (!goldState?.ok || goldState.phone !== '+90 536 564 87 31') throw new Error('Gold Partner card, official WhatsApp copy action, or request form is not ready.');
      await page.screenshot(resolve(outputDir, screens[7].name));
      console.log(`Captured ${locale} Gold Partner package`);
    } finally {
      await page.close();
    }
  }
} finally {
  try { server?.kill(); } catch {}
}
console.log('Captured eight clean 1080x1920 phone screenshots for Arabic and English, including the visitor assistant, owner PIN modal and Gold Partner package.');
