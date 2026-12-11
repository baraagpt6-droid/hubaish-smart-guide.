import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { expect } from '@playwright/test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = 4174;
const baseUrl = 'http://127.0.0.1:' + port;
const workerUrl = 'https://hubaish-cms.baraagpt6.workers.dev';
const server = spawn(process.execPath, [resolve(root, 'scripts/serve.mjs')], {
  cwd: root,
  env: { ...process.env, PORT: String(port) },
  stdio: ['ignore', 'pipe', 'pipe']
});
let serverOutput = '';
server.stdout.on('data', chunk => { serverOutput += chunk.toString(); });
server.stderr.on('data', chunk => { serverOutput += chunk.toString(); });

async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const response = await fetch(baseUrl, { signal: AbortSignal.timeout(1200) });
      if (response.ok) return;
    } catch {}
    await delay(300);
  }
  throw new Error('Local preview server did not start. ' + serverOutput);
}

async function checkWorker(path) {
  let lastError;
  for (let attempt = 1; attempt <= 6; attempt++) {
    try {
      const productionOrigin = 'https://baraagpt6-droid.github.io';
      const response = await fetch(workerUrl + path, {
        headers: { Accept: 'application/json', Origin: productionOrigin },
        cache: 'no-store',
        signal: AbortSignal.timeout(10000)
      });
      const allowedOrigin = response.headers.get('access-control-allow-origin');
      if (allowedOrigin !== productionOrigin) {
        throw new Error('Worker CORS must allow the official GitHub Pages origin; received ' + String(allowedOrigin));
      }
      const raw = await response.text();
      let body;
      try { body = raw ? JSON.parse(raw) : {}; }
      catch { throw new Error('HTTP ' + response.status + ' returned non-JSON content.'); }
      if (response.status !== 200) {
        throw new Error('Expected HTTP 200, received HTTP ' + response.status + ': ' + JSON.stringify(body).slice(0, 300));
      }
      if (path === '/health') {
        if (body.ok !== true) throw new Error('/health reports degraded checks: ' + JSON.stringify(body.checks));
        for (const key of ['kv', 'githubContentsRead', 'sessionSecret']) {
          if (body.checks?.[key]?.ok !== true) {
            throw new Error('/health check failed for ' + key + ': ' + (body.checks?.[key]?.error || 'missing or not ok'));
          }
        }
      }
      if (path === '/api/status' && (body.ok !== true || body.status !== 'connected')) {
        throw new Error('/api/status did not confirm the Worker connection.');
      }
      if (path === '/setup/status' && typeof body.setupRequired !== 'boolean') {
        throw new Error('/setup/status returned an invalid setupRequired field.');
      }
      if (path === '/api/live-content' && (body.content?.schemaVersion !== 1 || !Array.isArray(body.content?.landmarks) || !Array.isArray(body.content?.historicalFigures))) {
        throw new Error('/api/live-content returned an invalid published snapshot.');
      }
      return {
        ok: true,
        status: response.status,
        attempts: attempt,
        corsOrigin: allowedOrigin,
        ...(path === '/health' ? { checks: body.checks } :
          path === '/api/status' ? { connection: body.status } :
          path === '/api/live-content' ? { liveContent: true } :
          { setupRequired: body.setupRequired })
      };
    } catch (error) {
      lastError = error;
      const cause = error?.cause;
      const detail = [error?.name, error?.message, cause?.code, cause?.message].filter(Boolean).join(' | ');
      console.warn('WARN: Cloudflare Worker ' + path + ' attempt ' + attempt + '/6 failed: ' + detail);
      if (attempt < 6) await delay(Math.min(1000 * (2 ** (attempt - 1)), 10000));
    }
  }
  const cause = lastError?.cause;
  const detail = [lastError?.name, lastError?.message, cause?.code, cause?.message].filter(Boolean).join(' | ');
  return { ok: false, attempts: 6, error: detail || 'Unknown Worker request failure.' };
}

let browser;
try {
  await waitForServer();
  const launchOptions = { headless: true, channel: 'chrome', args: ['--no-sandbox', '--force-device-scale-factor=1'] };
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) launchOptions.executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  browser = await chromium.launch(launchOptions);
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce'
  });
  const page = await context.newPage();
  const selectMorePanel = async panel => {
    const button = page.locator('#view-more .more-tab-button[data-more-tab="' + panel + '"]');
    await button.evaluate(node => node.click());
    await expect(button).toHaveAttribute('aria-selected', 'true');
    await page.locator('#view-more [data-more-panel="' + panel + '"].active').waitFor({ state: 'visible', timeout: 5000 });
  };
  const submitValidatedForm = async (form, consentSelector = '[name="publishConsent"]') => {
    const result = await form.evaluate((node, selector) => {
      if (!(node instanceof HTMLFormElement)) {
        return { submitted: false, reason: 'Expected a native HTML form.' };
      }
      const consent = node.querySelector(selector);
      const submitter = node.querySelector('button[type="submit"]');
      const valid = node.checkValidity();
      const consentChecked = consent?.checked === true;
      if (!valid) {
        node.reportValidity();
        return { submitted: false, valid, consentChecked, reason: 'Native form constraint validation failed.' };
      }
      if (!consentChecked) {
        return { submitted: false, valid, consentChecked, reason: 'Explicit publish consent is required.' };
      }
      if (!submitter || submitter.disabled) {
        return { submitted: false, valid, consentChecked, reason: 'A usable submit button is required.' };
      }
      node.requestSubmit(submitter);
      return { submitted: true, valid: true, consentChecked: true };
    }, consentSelector);
    if (!result.submitted || !result.valid || !result.consentChecked) {
      throw new Error('Visitor media form was not submitted through the native validated path: ' + JSON.stringify(result));
    }
  };
  const setRequiredConsent = async checkbox => {
    await checkbox.evaluate(node => {
      if (!(node instanceof HTMLInputElement) || node.type !== 'checkbox') {
        throw new Error('Consent control must be a native checkbox.');
      }
      node.checked = true;
      node.dispatchEvent(new Event('input', { bubbles: true }));
      node.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await expect(checkbox).toBeChecked();
  };
  const navigateToTab = async tab => {
    const state = await page.evaluate(tabName => {
      if (typeof window.HubaishNavigateToTab !== 'function') {
        throw new Error('The five-tab navigation adapter is not initialized.');
      }
      window.HubaishNavigateToTab(tabName);
      const active = [...document.querySelectorAll('.view-section.active')];
      return { count: active.length, id: active[0]?.id || '' };
    }, tab);
    const expectedId = 'view-' + tab;
    if (state.count !== 1 || state.id !== expectedId) {
      throw new Error('Navigation adapter did not activate exactly one expected view: ' +
        JSON.stringify({ requested: tab, state }));
    }
    await page.locator('#' + expectedId + '.active').waitFor({ state: 'visible', timeout: 10000 });
  };

  const appScriptResponses = [];
  const appScriptRequestFailures = [];
  page.on('response', response => {
    if (new URL(response.url()).pathname.endsWith('/app.js')) {
      appScriptResponses.push({ url: response.url(), status: response.status(), contentType: response.headers()['content-type'] || '' });
    }
  });
  page.on('requestfailed', request => {
    if (new URL(request.url()).pathname.endsWith('/app.js')) {
      appScriptRequestFailures.push({ url: request.url(), failure: request.failure()?.errorText || 'unknown' });
    }
  });
  await page.addInitScript((exchangeRateFixture) => {
    const nativeFetch = window.fetch.bind(window);
    window.__hubaishExchangeRateFixtureRequests = 0;
    window.fetch = (input, init) => {
      let requestUrl;
      try {
        const rawUrl = typeof input === 'string' ? input : input?.url;
        requestUrl = new URL(rawUrl, window.location.href);
      } catch {}
      if (requestUrl?.origin === window.location.origin && requestUrl.pathname === '/api/exchange-rates') {
        window.__hubaishExchangeRateFixtureRequests += 1;
        return Promise.resolve(new Response(JSON.stringify(exchangeRateFixture), {
          status: 200,
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
        }));
      }
      return nativeFetch(input, init);
    };
    localStorage.removeItem('hubaish_live_feed_v1_0_407_425');
    localStorage.removeItem('hubaish_github_live_content_v1');
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    localStorage.setItem('hubaish_notifications_known_v1', JSON.stringify(['runtime-prior-update']));
    window.__notificationPermissionRequests = 0;
    window.__notificationSettingsCalls = 0;
    window.__nativeNotificationPermission = 'not-requested';
    window.HubaishNativeNotify = {
      permissionStatus: () => window.__nativeNotificationPermission,
      requestPermission: () => {
        window.__notificationPermissionRequests += 1;
        window.__nativeNotificationPermission = 'granted';
      },
      openNotificationSettings: () => { window.__notificationSettingsCalls += 1; },
      openSettings: () => { window.__notificationSettingsCalls += 1; },
      isNotified: () => false,
      show: () => {}
    };
  }, {
    rates: { yer: { usd: 2500, sar: 666 } },
    history: [],
    source: 'Local Playwright fixture',
    date: '2026-12-05'
  });
  // The local UI test uses a deterministic first-admin state. Live Worker
  // readiness and the real /setup/status endpoint are checked by the dedicated
  // production Worker workflow after this PR deploys cloudflare-worker/worker.js.
  // This keeps a transient KV-list failure from being misreported as a PWA UI error.
  const setupStatusFixture = {
    setupRequired: false,
    configured: true,
    bootstrapKeyConfigured: false
  };
  await page.route(workerUrl + '/setup/status', async route => route.fulfill({
    status: 200,
    headers: {
      'access-control-allow-origin': baseUrl,
      'access-control-allow-methods': 'GET,OPTIONS',
      'access-control-allow-headers': 'accept',
      'content-type': 'application/json',
      'cache-control': 'no-store'
    },
    body: JSON.stringify(setupStatusFixture)
  }));
  await page.route(workerUrl + '/api/status', async route => route.fulfill({
    status: 200,
    headers: {
      'access-control-allow-origin': baseUrl,
      'access-control-allow-methods': 'GET,OPTIONS',
      'access-control-allow-headers': 'accept',
      'content-type': 'application/json',
      'cache-control': 'no-store'
    },
    body: JSON.stringify({
      ok: true, status: 'connected', service: 'hubaish-cms',
      checkedAt: new Date().toISOString()
    })
  }));
  let updateFeedRequests = 0;
  await page.route(workerUrl + '/api/updates', async route => {
    updateFeedRequests += 1;
    return route.fulfill({
    status: 200,
    headers: {
      'access-control-allow-origin': baseUrl,
      'access-control-allow-methods': 'GET,OPTIONS',
      'access-control-allow-headers': 'accept',
      'content-type': 'application/json',
      'cache-control': 'no-store'
    },
    body: JSON.stringify({
      latestUpdateId: 'runtime-update-video',
      updatedAt: new Date().toISOString(),
      items: [{
        id: 'runtime-update-video',
        updateKey: 'video:runtime-gallery-video-test',
        title: 'فيديو اختبار المعرض',
        kind: 'video',
        label: 'فيديو جديد',
        targetId: 'runtime-gallery-video-test',
        targetKind: 'gallery',
        publishedAt: new Date().toISOString()
      }, {
        id: 'runtime-update-video',
        updateKey: 'video:runtime-gallery-video-test',
        title: 'نسخة مكررة من الإشعار',
        kind: 'video',
        label: 'فيديو جديد',
        targetId: 'runtime-gallery-video-test',
        targetKind: 'gallery',
        publishedAt: new Date().toISOString()
      }, {
        id: 'runtime-update-video-copy',
        updateKey: 'video:runtime-gallery-video-test',
        title: 'تكرار بنفس مفتاح التحديث',
        kind: 'video',
        label: 'فيديو جديد',
        targetId: 'runtime-gallery-video-test',
        targetKind: 'gallery',
        publishedAt: new Date().toISOString()
      }]
    })
    });
  });
  let liveContentFixtureRequests = 0;
  await page.route(workerUrl + '/api/live-content', async route => {
    liveContentFixtureRequests += 1;
    try {
      // Keep gallery browser tests deterministic and isolated from the live KV snapshot.
      const live = JSON.parse(await readFile(resolve(root, 'www/data/live-content.json'), 'utf8'));
      live.landmarks = Array.isArray(live.landmarks) ? live.landmarks.filter(row => row.id !== 'runtime-gallery-video-test') : [];
      live.landmarks.push({
        id: 'runtime-gallery-video-test', category: 'gallery_media', gallery_only: true, scope: 'hubaish_district',
        media_type: 'video', video_url: 'https://example.com/hubaish-runtime-video.mp4',
        source_url: 'https://example.com/hubaish-runtime-video.mp4',
        title_ar: 'فيديو اختبار المعرض', title_en: 'Gallery video test',
        image_title_ar: 'فيديو اختبار المعرض', image_title_en: 'Gallery video test',
        location_ar: 'ربع ظلمة – مديرية حبيش', location_en: 'Ruba Dhulmah – Hubaish District',
        description_ar: 'وسيط فيديو اصطناعي للاختبار المحلي فقط.'
      });
      return route.fulfill({ status: 200, headers: { 'access-control-allow-origin': baseUrl, 'access-control-allow-methods': 'GET,OPTIONS', 'access-control-allow-headers': 'accept', 'content-type': 'application/json', 'cache-control': 'no-store' }, body: JSON.stringify({ content: live, updatedAt: live.updatedAt }) });
    } catch (error) {
      return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'Local gallery fixture failed: ' + String(error?.message || 'read error') }) });
    }
  });
  // Browser UI uses fixtures for public Worker reads; live production endpoints and official CORS
  // are checked separately below so localhost never needs to be added to production CORS.
  const workerFixtureHeaders = {
    'access-control-allow-origin': baseUrl,
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'accept,content-type',
    'cache-control': 'no-store',
    'content-type': 'application/json'
  };
  const marketQuoteChangedAt = new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString();
  const marketQuoteVerifiedAt = new Date().toISOString();
  const workerReadFixtures = {
    '/api/open-jobs': { status: 'ok', items: [], updatedAt: null },
    '/api/weather': { schemaVersion: 1, sourceStatus: 'live_cached', source: 'Open-Meteo', updatedAt: new Date().toISOString(), current: { temperature_2m: 22, relative_humidity_2m: 61, weather_code: 2 }, daily: { time: ['2026-12-07'], temperature_2m_max: [29], temperature_2m_min: [16], precipitation_probability_max: [35], sunrise: ['2026-12-07T06:15'], sunset: ['2026-12-07T17:50'] } },
    '/api/rates': {
      schemaVersion: 1,
      fallback: false,
      stale: false,
      status: 'live',
      source: 'Playwright local market fixture',
      updatedAt: new Date().toISOString(),
      sourceUpdatedAt: marketQuoteVerifiedAt,
      markets: {
        sanaa: { name: 'صنعاء / إب', rates: {
          USD: { buy: 530, sell: 533, updatedAt: marketQuoteChangedAt, verifiedAt: marketQuoteVerifiedAt },
          SAR: { buy: 139.5, sell: 140.2, updatedAt: marketQuoteChangedAt, verifiedAt: marketQuoteVerifiedAt }
        } },
        aden: { name: 'عدن', rates: {
          USD: { buy: 1568, sell: 1579, updatedAt: marketQuoteChangedAt, verifiedAt: marketQuoteVerifiedAt },
          SAR: { buy: 410, sell: 413, updatedAt: marketQuoteChangedAt, verifiedAt: marketQuoteVerifiedAt }
        } }
      }
    },
    '/api/prayer-times': { schemaVersion: 1, sourceStatus: 'live_cached', source: 'Aladhan', updatedAt: new Date().toISOString(), date: '06-12-2026', calculationMethodName: 'Muslim World League', timings: { Fajr: '04:55', Dhuhr: '11:55', Asr: '15:10', Maghrib: '17:38', Isha: '18:48' } },
    '/api/exchange-rates': { schemaVersion: 1, sourceStatus: 'live_cached', source: 'Fawazahmed0 Currency API', updatedAt: new Date().toISOString(), date: '2026-12-06', rates: { yer: { usd: 0.004, sar: 0.015 } }, history: [{ date: '2026-12-06', yerPerUsd: 0.004, yerPerSar: 0.015 }] },
    '/api/reliefweb': { schemaVersion: 1, sourceStatus: 'live_cached', source: 'ReliefWeb API', updatedAt: new Date().toISOString(), items: [{ id: 'runtime-reliefweb-yemen', title: 'تقرير إنساني تجريبي عن اليمن', date: '2026-12-05T10:00:00Z', source: 'OCHA', url: 'https://reliefweb.int/report/yemen/example' }] },
    '/api/daily-rates': { schemaVersion: 1, rates: [], updatedAt: null },
    '/api/bulletins': { schemaVersion: 1, items: [], updatedAt: null },
    '/api/services': { submissions: [] },
    '/api/marketplace': { submissions: [
      {
        id: 'runtime-market-honey',
        type: 'marketplace',
        name: 'أسرة اختبار مجتمعية',
        title: 'عسل حبيش للاختبار',
        body: 'إعلان اصطناعي لا يمثل منتجاً حقيقياً. اختبار البحث العربي فقط.',
        source: 'سجل Playwright افتراضي',
        location: 'ربع ظلمة',
        marketCategory: 'artisan',
        contactPublic: false,
        contactPublicValue: '',
        createdAt: new Date().toISOString()
      },
      {
        id: 'runtime-market-book',
        type: 'marketplace',
        name: 'ناشر اختبار الكتب',
        title: 'كتاب مدرجات البن للاختبار',
        body: 'إعلان كتاب اصطناعي لا يمثل كتاباً متاحاً للبيع.',
        source: 'سجل Playwright افتراضي',
        location: 'ربع ظلمة',
        marketCategory: 'book',
        bookMode: 'exchange',
        bookPrice: 0,
        bookCurrency: 'YER',
        contactPublic: false,
        contactPublicValue: '',
        createdAt: new Date().toISOString()
      },
      {
        id: 'runtime-market-shop',
        type: 'marketplace',
        name: 'محل اختبار',
        title: 'بقالة تجريبية <img src=x onerror=alert(1)>',
        body: 'نص اصطناعي لا يمثل محلاً حقيقياً. يستخدم لفحص عرض النص بأمان.',
        source: '',
        location: 'شباع',
        marketCategory: 'shop',
        contactPublic: false,
        contactPublicValue: '',
        createdAt: new Date().toISOString()
      }
    ] },
    '/api/lost-found': { submissions: [] },
    '/api/jobs': { submissions: [{
      id: 'runtime-test-job',
      type: 'job',
      name: 'منشأة اختبار آلية',
      title: 'فرصة اختبار مشرف بناء',
      body: 'سجل اصطناعي لا يمثل وظيفة حقيقية. يستخدم لاختبار فلاتر الوظائف فقط.',
      location: 'الرياض، المملكة العربية السعودية',
      jobRegion: 'saudi',
      jobCategory: 'construction',
      contactPublic: false,
      contactPublicValue: '',
      createdAt: new Date().toISOString()
    }] },
    '/api/job-seekers': { submissions: [{
      id: 'runtime-test-candidate',
      type: 'candidate',
      name: 'باحث اختبار آلي',
      title: 'كهربائي',
      body: 'سجل اصطناعي لا يمثل شخصاً حقيقياً. يستخدم لاختبار دليل المهارات فقط.',
      location: 'ظلمة، حبيش',
      jobRegion: 'hubaish_ibb',
      jobCategory: 'trades',
      contactPublic: false,
      contactPublicValue: '',
      createdAt: new Date().toISOString()
    }] }
  };
  for (const [path, payload] of Object.entries(workerReadFixtures)) {
    await page.route(workerUrl + path, async route => {
      const method = route.request().method();
      if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: workerFixtureHeaders });
      if (method === 'POST') {
        let submission;
        try { submission = route.request().postDataJSON(); }
        catch { return route.fulfill({ status: 400, headers: workerFixtureHeaders, body: JSON.stringify({ error: 'Invalid QA submission JSON.' }) }); }
        const isMarketplace = path === '/api/marketplace';
        const target = isMarketplace ? mockedMarketplaceSubmissions : mockedJobSubmissions;
        target.push({ path, payload: submission });
        const expectedType = {
          '/api/marketplace': 'marketplace',
          '/api/jobs': 'job',
          '/api/job-seekers': 'candidate'
        }[path];
        if (!expectedType || submission?.type !== expectedType || !submission?.title || !submission?.body || submission.publishConsent !== true) {
          return route.fulfill({ status: 400, headers: workerFixtureHeaders, contentType: 'application/json', body: JSON.stringify({ error: 'Invalid QA community submission.' }) });
        }
        return route.fulfill({
          status: 201,
          headers: workerFixtureHeaders,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            id: 'runtime-submission-' + target.length,
            status: isMarketplace ? 'approved' : 'pending',
            autoPublished: isMarketplace
          })
        });
      }
      return route.fulfill({ status: 200, headers: workerFixtureHeaders, body: JSON.stringify(payload) });
    });
  }
  await page.route(workerUrl + '/api/interactions', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: workerFixtureHeaders });
    return route.fulfill({ status: 200, headers: workerFixtureHeaders, body: JSON.stringify({ ok: true, count: 1 }) });
  });

  // The smart win-win portal is isolated from production Worker writes in this local runtime audit.
  const directApiHeaders = {
    'access-control-allow-origin': baseUrl,
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    'access-control-allow-headers': 'accept,content-type',
    'content-type': 'application/json',
    'cache-control': 'no-store'
  };
  await page.route(workerUrl + '/api/direct-**', async route => {
    const request = route.request();
    const method = request.method();
    const url = new URL(request.url());
    if (method === 'OPTIONS') {
      return route.fulfill({ status: 204, headers: directApiHeaders });
    }
    if (url.pathname === '/api/direct-requests' && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: directApiHeaders,
        body: JSON.stringify({ schemaVersion: 1, requests: [], updatedAt: new Date().toISOString() })
      });
    }
    if (url.pathname === '/api/direct-wallet' && method === 'GET') {
      const walletId = url.searchParams.get('walletId') || '';
      return route.fulfill({
        status: 200,
        headers: directApiHeaders,
        body: JSON.stringify({
          wallet: {
            walletId, points: 0, earnedPoints: 0, lastDailyRewardAt: null,
            dailyRewardAvailable: true, nextRewardAt: null,
            referralCode: 'HB-QATEST', level: 'مساهم جديد',
            levelProgress: 0, pointsToNextLevel: 5
          }
        })
      });
    }
    if (url.pathname === '/api/direct-wallet/daily-reward' && method === 'POST') {
      let payload = {};
      try { payload = request.postDataJSON(); } catch {}
      return route.fulfill({
        status: 201,
        headers: directApiHeaders,
        body: JSON.stringify({
          ok: true, duplicate: false,
          wallet: {
            walletId: payload.walletId || '', points: 1, earnedPoints: 1,
            dailyRewardAvailable: false, lastDailyRewardAt: new Date().toISOString(),
            referralCode: 'HB-QATEST', level: 'مساهم جديد',
            levelProgress: 20, pointsToNextLevel: 4
          }
        })
      });
    }
    if (url.pathname === '/api/direct-requests/report' && method === 'POST') {
      return route.fulfill({ status: 201, headers: directApiHeaders, body: JSON.stringify({ ok: true, id: 'qa-report', status: 'received' }) });
    }
    if (url.pathname === '/api/direct-requests' && method === 'POST') {
      let payload = {};
      try { payload = request.postDataJSON(); } catch {}
      return route.fulfill({
        status: 201,
        headers: directApiHeaders,
        body: JSON.stringify({
          ok: true, duplicate: false,
          request: {
            id: payload.clientRequestId || 'qa-request', title: payload.title || 'طلب اختبار',
            category: payload.category || 'general', district: payload.district || 'ربع ظلمة',
            ownerName: payload.ownerName || 'اختبار', whatsapp: '60123456789',
            status: 'active', pinned: false, pinnedUntil: null,
            createdAt: new Date().toISOString()
          }
        })
      });
    }
    return route.fulfill({ status: 200, headers: directApiHeaders, body: JSON.stringify({ ok: true }) });
  });
  await page.route(workerUrl + '/api/gold-partner/**', async route => {
    const request = route.request();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: directApiHeaders });
    if (request.method() === 'POST') return route.fulfill({
      status: 201, headers: directApiHeaders,
      body: JSON.stringify({ ok: true, id: 'qa-gold-request', status: 'received', copyMessage: 'طلب شراكة اختبار' })
    });
    return route.fulfill({ status: 200, headers: directApiHeaders, body: JSON.stringify({ adminWhatsapp: null }) });
  });

  await page.route('https://example.com/hubaish-runtime-video.mp4', route => route.fulfill({
    status: 200, contentType: 'video/mp4', headers: { 'accept-ranges': 'bytes' }, body: Buffer.alloc(0)
  }));

  const pageErrors = [];
  const consoleErrors = [];
  const requestFailures = [];
  const httpErrors = [];
  const mockedSubmissions = [];
  const mockedVisitorMedia = [];
  const mockedJobSubmissions = [];
  const mockedMarketplaceSubmissions = [];
  const openedPopups = [];
  page.on('popup', popup => openedPopups.push(popup.url()));
  await page.route('https://wa.me/**', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>WhatsApp test handoff</title>' }));
  let intentionalOffline = false;
  let intentionalMissingImage = false;
  const isIntentionalMissingImage = value => {
    try { return new URL(value).pathname.endsWith('/missing-qa-image.png'); }
    catch { return String(value).includes('/missing-qa-image.png'); }
  };
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error' && !intentionalOffline && !intentionalMissingImage) consoleErrors.push(message.text());
  });
  page.on('requestfailed', request => {
    if (intentionalOffline || (intentionalMissingImage && isIntentionalMissingImage(request.url()))) return;
    const failure = request.failure()?.errorText || 'unknown network failure';
    if (failure !== 'net::ERR_ABORTED') requestFailures.push({ url: request.url(), error: failure });
  });
  page.on('response', response => {
    if (intentionalOffline || (intentionalMissingImage && isIntentionalMissingImage(response.url()))) return;
    if (response.status() >= 400) httpErrors.push({ url: response.url(), status: response.status() });
  });
  await page.route('**/public/photo-submissions', async route => {
    const request = route.request();
    const corsHeaders = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'POST,OPTIONS',
      'access-control-allow-headers': 'accept,content-type'
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    let payload;
    try { payload = request.postDataJSON(); }
    catch { return route.fulfill({ status: 400, headers: corsHeaders, body: 'Invalid test JSON.' }); }
    mockedVisitorMedia.push(payload);
    if (!['photo','video'].includes(payload?.mediaType) || !payload?.title || !payload?.landmarkName || !payload?.location || payload.license !== 'CC BY 4.0' || payload.publishConsent !== true) {
      return route.fulfill({ status: 400, headers: corsHeaders, contentType: 'application/json', body: JSON.stringify({ ok:false,error:'Incomplete visitor media test payload.' }) });
    }
    return route.fulfill({ status: 201, headers: corsHeaders, contentType: 'application/json', body: JSON.stringify({ ok:true,id:'runtime-test-media-'+mockedVisitorMedia.length,status:'pending',mediaType:payload.mediaType }) });
  });
  await page.route('**/public/community-submissions', async route => {
    const request = route.request();
    const corsHeaders = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
      'access-control-allow-headers': 'accept,content-type'
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    if (request.method() === 'GET') {
      return route.fulfill({
        status: 200, headers: corsHeaders, contentType: 'application/json',
        body: JSON.stringify({ submissions: [] })
      });
    }
    if (request.method() === 'POST') {
      let payload;
      try { payload = request.postDataJSON(); }
      catch { return route.fulfill({ status: 400, headers: corsHeaders, body: 'Invalid test JSON.' }); }
      mockedSubmissions.push(payload);
      if (!payload?.type || !payload?.title || !payload?.body || payload.publishConsent !== true) {
        return route.fulfill({
          status: 400, headers: corsHeaders, contentType: 'application/json',
          body: JSON.stringify({ ok: false, error: 'Incomplete test payload.' })
        });
      }
      return route.fulfill({
        status: 201, headers: corsHeaders, contentType: 'application/json',
        body: JSON.stringify({ ok: true, id: 'qa-' + mockedSubmissions.length, status: payload.type === 'marketplace' || payload.type === 'lost_found' ? 'approved' : 'pending', autoPublished: payload.type === 'marketplace' || payload.type === 'lost_found', verified: false, message: payload.type === 'marketplace' || payload.type === 'lost_found' ? 'تم نشر المساهمة بعد فحص الحماية الآلي.' : 'تم استلام الطلب وهو بانتظار المراجعة.' })
      });
    }
    return route.continue();
  });

  // Exercise the first-run cinematic intro explicitly; normal automated runs skip it.
  await page.goto(baseUrl + '/?intro-test=1', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.locator('#appSplash').waitFor({ state: 'visible', timeout: 5000 });
  if (!(await page.locator('#welcomeTitle').innerText()).includes('دليل حبيش الذكي') ||
      !(await page.locator('#welcomeCopy').innerText()).includes('موسوعة رقمية لتاريخ ومعالم وعُزل')) {
    throw new Error('The cinematic intro is missing its approved Hubaish title or subtitle.');
  }
  await page.waitForFunction(() => document.querySelector('#appSplash')?.classList.contains('is-ready') === true, { timeout: 10000 });
  await page.waitForTimeout(300);
  if (!(await page.locator('#appSplash').isVisible())) throw new Error('The cinematic intro ended before its post-load display window.');
  await page.locator('#welcomeSkipBtn').click();
  await page.locator('#appSplash').waitFor({ state: 'detached', timeout: 3000 });

  const started = Date.now();
  const response = await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  if (!response?.ok()) throw new Error('App shell returned HTTP ' + (response?.status() ?? 'no response'));
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 15000 });
  await expect(page.locator('#appSplash')).toHaveCount(0);
  await page.locator('#globalSearchInput').waitFor({ state: 'visible', timeout: 10000 });
  await page.evaluate(async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    await window.HubaishCloud?.sync?.(true);
  });
  await page.evaluate(async () => {
    await window.HubaishKnowledge?.load?.();
  });
  await page.waitForFunction(
    () => Array.isArray(window.HubaishKnowledge?.getLiveData?.()?.landmarks) &&
      window.HubaishKnowledge.getLiveData().landmarks.length > 0,
    null,
    { timeout: 15000 }
  ).catch(async error => {
    const diagnostic = await page.evaluate(() => {
      const live = window.HubaishKnowledge?.getLiveData?.() || null;
      const base = window.HubaishKnowledge?.getData?.() || null;
      return {
        online: navigator.onLine,
        knowledgeReady: Boolean(window.HubaishKnowledge),
        baseLandmarkRecords: base?.landmarkRecords?.length ?? null,
        liveLandmarks: live?.landmarks?.length ?? null,
        liveKeys: live ? Object.keys(live) : [],
        liveUrl: new URL('./data/live-content.json', document.baseURI).href,
        liveResources: performance.getEntriesByType('resource')
          .filter(entry => entry.name.includes('/data/live-content.json'))
          .map(entry => ({ name: entry.name, duration: Math.round(entry.duration), transferSize: entry.transferSize })),
        offlineApiReady: Boolean(window.HubaishOffline),
        apiStats: window.HubaishApi?.stats?.() || null,
        cloudReady: Boolean(window.HubaishCloud),
        cloudLandmarks: window.HubaishCloud?.exportData?.()?.landmarks?.length ?? null,
        knowledgeCacheKeys: Object.keys(localStorage)
          .filter(key => key.startsWith('hubaish_knowledge_v1'))
      };
    });
    throw new Error('HubaishKnowledge live-content did not load: ' + JSON.stringify(diagnostic) + ' (' + error.message + ')');
  });
  await page.waitForFunction(() => document.querySelector('#spotlightContainer .spotlight-feature-card') !== null, { timeout: 10000 });
  const spotlightTitle = await page.locator('#spotlightContainer .spotlight-feature-title').innerText();
  if (!spotlightTitle.trim() || spotlightTitle.includes('معلم اليوم المميز')) throw new Error('Home spotlight must show a real verified Hubaish landmark title.');
  await expect(page.locator('#spotlightContainer button').filter({ hasText: 'فتح التفاصيل' })).toHaveCount(1);
  const heroShortcuts = page.locator('#view-home [data-hero-tab], #view-home [data-open-assistant]');
  await page.waitForFunction(() =>
    document.querySelectorAll('#view-home [data-hero-tab], #view-home [data-open-assistant]').length === 5,
    { timeout: 5000 }
  );
  if (await heroShortcuts.count() !== 5) {
    const diagnostic = await page.locator('#view-home').evaluate(node => ({
      hero: node.querySelector('.hero-shortcuts')?.outerHTML || null,
      directActions: node.querySelectorAll('[data-hero-tab], [data-open-assistant]').length
    }));
    throw new Error('The smart home hero must expose five equal quick gateways. Found ' + JSON.stringify(diagnostic));
  }
  const homeStats=await page.locator('#view-more .flagship-overview .bento-stats [data-count]').evaluateAll(nodes=>nodes.map(node=>Number(node.dataset.count)));
  if(JSON.stringify(homeStats)!==JSON.stringify([22,54,17,105998]))throw new Error('The 22 sub-districts, 54 landmarks, 17 history entries and 2004 population must live in the More encyclopedia overview.');
  if(await page.locator('#view-home .bento-stats').count()!==0)throw new Error('Historical statistics must not clutter the Home screen.');
  const allHomeShortcuts=page.locator('#view-home .flagship-shortcuts .flagship-shortcut');
  await expect(allHomeShortcuts).toHaveCount(13);
  await expect(page.locator('#view-home .flagship-shortcut[data-community-action]')).toHaveCount(12);
  await expect(page.locator('#homeGalleryQuickShortcut')).toHaveCount(1);
  await expect(page.locator('#homeGalleryQuickShortcut')).toContainText('معرض الصور');
  const shortcutOrder=await page.evaluate(()=>{
    const top=selector=>document.querySelector(selector)?.getBoundingClientRect().top??-1;
    return {prayer:top('#view-home .prayer-card'),shortcuts:top('#view-home .flagship-shortcuts'),ticker:top('#view-home .community-live')};
  });
  if(!(shortcutOrder.prayer<shortcutOrder.shortcuts&&shortcutOrder.shortcuts<shortcutOrder.ticker))throw new Error('Home order must place prayer, all-in-one shortcuts, then the live ticker: '+JSON.stringify(shortcutOrder));
  const homeCommunity=page.locator('#homeCommunityCard');
  const communityShare=homeCommunity.locator('.card-actions button').filter({hasText:'مشاركة الرابط'});
  await expect(homeCommunity).toHaveCount(1);
  await expect(homeCommunity.locator('.community-join')).toHaveCount(1);
  await expect(communityShare).toHaveCount(1);
  await expect(homeCommunity.locator('.card-actions > *')).toHaveCount(2);
  await expect(communityShare).toHaveAttribute('data-community-share-action','true');
  await expect(communityShare).toContainText('مشاركة الرابط');
  await page.waitForFunction(()=>document.querySelector('#updatesUnreadCount')?.textContent==='1'&&!document.querySelector('#updatesUnreadCount')?.hidden,{timeout:10000});
  if(await page.locator('#updatesList .updates-item').count()!==1)throw new Error('Repeated update IDs and update keys must render exactly once.');
  try {
    await page.waitForFunction(
      () => Boolean(window.HubaishCloud?.exportData?.()?.landmarks?.some(row => row.id === 'runtime-gallery-video-test')),
      null,
      { timeout: 15000 }
    );
  } catch {
    const diagnostic = await page.evaluate(() => ({
      cloudReady: Boolean(window.HubaishCloud),
      galleryReady: Boolean(window.HubaishGallery),
      landmarkCount: window.HubaishCloud?.exportData?.()?.landmarks?.length || 0,
      hasFixture: Boolean(window.HubaishCloud?.exportData?.()?.landmarks?.some(row => row.id === 'runtime-gallery-video-test')),
      workerUrl: window.HubaishCloud?.exportData ? 'cloud-export-ready' : 'cloud-export-missing'
    }));
    throw new Error('The isolated /api/live-content fixture was not loaded. ' +
      JSON.stringify({ requests: liveContentFixtureRequests, diagnostic }));
  }
  await page.waitForFunction(
    () => Boolean(document.querySelector('#hubaishGallery #heritageGalleryGrid .is-video-card')?.textContent.includes('فيديو اختبار المعرض')),
    null,
    { timeout: 10000 }
  );
  if(await page.locator('#notificationsPermissionBtn').count()!==1)throw new Error('The notification permission control is missing.');
  const permissionRequestsBeforeBell = await page.evaluate(() => window.__notificationPermissionRequests);
  await page.locator('#updatesBell').click();
  await page.locator('#updatesPanel').waitFor({state:'visible',timeout:5000});
  await expect.poll(() => page.evaluate(() => window.__notificationPermissionRequests)).toBe(permissionRequestsBeforeBell);
  const explicitPermissionRequestsBefore = await page.evaluate(() => window.__notificationPermissionRequests);
  await page.locator('#notificationsPermissionBtn').click();
  await expect.poll(() => page.evaluate(() => window.__notificationPermissionRequests)).toBe(explicitPermissionRequestsBefore + 1);
  await page.evaluate(async () => {
    await window.HubaishNotifications?.refresh?.();
  });
  const updatesBeforeManualRefresh = updateFeedRequests;
  await page.locator('#updatesRefreshBtn').click();
  await expect.poll(() => updateFeedRequests).toBeGreaterThan(updatesBeforeManualRefresh);
  const notificationItem=page.locator('[data-update-id="runtime-update-video"]');
  await notificationItem.waitFor({state:'visible',timeout:5000});
  await notificationItem.click();
  await page.locator('.heritage-lightbox:not([hidden])').waitFor({state:'visible',timeout:10000});
  if(!(await page.locator('.heritage-lightbox').innerText()).includes('فيديو اختبار المعرض'))throw new Error('A notification tap must open its published gallery item.');
  await page.locator('.heritage-lightbox-close').click();
  await page.locator('.heritage-lightbox').waitFor({state:'hidden',timeout:5000});
  const notificationSettingsState = await page.evaluate(() => {
    window.__nativeNotificationPermission = 'blocked';
    const bridge = window.HubaishNativeNotify;
    const before = {
      bridgePresent: Boolean(bridge),
      bridgeType: typeof bridge,
      permissionStatusType: typeof bridge?.permissionStatus,
      permission: bridge?.permissionStatus?.(),
      refreshType: typeof window.HubaishNotifications?.refreshPermissionStatus
    };
    window.HubaishNotifications.refreshPermissionStatus();
    window.HubaishNotifications.openPanel();
    return {
      ...before,
      nativePermission: window.__nativeNotificationPermission,
      panelHidden: document.getElementById('updatesPanel')?.hidden,
      hidden: document.getElementById('notificationSettingsBtn')?.hidden,
      text: document.getElementById('updatesPermissionStatus')?.textContent
    };
  });
  if (notificationSettingsState.hidden) {
    throw new Error('Native notification settings UI diagnostic: ' + JSON.stringify(notificationSettingsState));
  }
  await expect(page.locator('#notificationSettingsBtn')).toBeVisible();
  await page.locator('#notificationSettingsBtn').click();
  await expect.poll(() => page.evaluate(() => window.__notificationSettingsCalls)).toBe(1);
  await page.evaluate(() => { window.__nativeNotificationPermission = 'granted'; window.HubaishNotifications.refreshPermissionStatus(); });
  await navigateToTab('home');
  await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});
  const quickSearchLabels=(await page.locator('#view-home .quick-searches [data-query]').allTextContents()).map(x=>x.trim());
  if(JSON.stringify(quickSearchLabels)!==JSON.stringify(['حصن بريس','عزلة شباع','مسجد بين الدور','مصنعة وحاظة']))throw new Error('Home quick-search suggestions do not match the approved four local destinations.');
  const popupCountBeforeHealth=openedPopups.length;
  await page.locator('#view-home [data-community-action="health"]').evaluate(node => node.click());
  await page.locator('#communityNearbyPanel:not([hidden])').waitFor({state:'visible',timeout:10000});
  await expect(page.locator('#communityNearbyTitle')).toContainText('الصيدليات والمرافق الصحية');
  await expect.poll(() => page.locator('#communityNearbyResults .community-nearby-result').count(), { timeout: 10000, message: 'The internal health sheet should load the seven source-backed health facility and historical project records.' }).toBe(7);
  if(!(await page.locator('#communityNearbyMessage').innerText()).includes('لا توجد صيدلية مسجلة'))throw new Error('The app must not label the historical health-facility records as pharmacies.');
  if(openedPopups.length!==popupCountBeforeHealth)throw new Error('The nearby health shortcut opened an external window instead of an in-app screen.');
  await page.locator('#communityNearbyClose').click();
  await page.locator('#communityNearbyPanel').waitFor({state:'hidden',timeout:5000});
  const themeState=await page.evaluate(()=>{
    const root=document.documentElement,title=document.querySelector('.brand-text strong'),sub=document.querySelector('.brand-text small'),top=document.querySelector('.topbar');
    root.dataset.theme='light';
    const light={title:getComputedStyle(title).color,sub:getComputedStyle(sub).color,background:getComputedStyle(top).backgroundColor};
    root.dataset.theme='dark';
    const dark={title:getComputedStyle(title).color,sub:getComputedStyle(sub).color,background:getComputedStyle(top).backgroundColor};
    return {light,dark};
  });
  if(themeState.light.title!=='rgb(15, 61, 46)'||themeState.light.sub!=='rgb(71, 85, 105)'||!themeState.light.background.includes('255, 255, 255'))throw new Error('Light topbar palette is not applied: '+JSON.stringify(themeState.light));
  if(themeState.dark.title!=='rgb(248, 250, 252)'||themeState.dark.sub!=='rgb(212, 175, 55)'||!themeState.dark.background.includes('8, 27, 20'))throw new Error('Dark topbar palette is not applied: '+JSON.stringify(themeState.dark));
  const assistantBoot = await page.evaluate(() => ({
    readyState: document.readyState,
    appStateBridge: typeof window.HubaishGetAppState === 'function',
    coreState: (() => { try { const value = window.HubaishGetAppState?.(); return value ? { lang: value.lang, tab: value.tab, places: value.places?.length } : null; } catch (error) { return String(error?.message || error); } })(),
    runtimeReady: Boolean(window.HubaishRuntime),
    featureReady: Boolean(window.HubaishFeatures),
    cloudReady: Boolean(window.HubaishCloud),
    lifecycleDiagnostics: window.HubaishLifecycle?.getDiagnostics?.() || null,
    appScriptElements: Array.from(document.scripts).filter(script => /\/app\.js(?:$|\?)/.test(script.src)).map(script => ({ src: script.src, type: script.type || 'classic', async: script.async, defer: script.defer, noModule: script.noModule })),
    appScriptResources: performance.getEntriesByType('resource').filter(entry => /\/app\.js(?:$|\?)/.test(entry.name)).map(entry => ({ name: entry.name, duration: Math.round(entry.duration), transferSize: entry.transferSize, decodedBodySize: entry.decodedBodySize })),
    appStateProperty: Object.getOwnPropertyDescriptor(window, 'HubaishGetAppState') ? { configurable: Object.getOwnPropertyDescriptor(window, 'HubaishGetAppState').configurable, type: typeof Object.getOwnPropertyDescriptor(window, 'HubaishGetAppState').value } : null,
    assistantWrap: Boolean(document.getElementById('aiFabWrap')),
    assistantButton: Boolean(document.getElementById('aiFabOpen'))
  }));
  if (!assistantBoot.assistantWrap) {
    throw new Error('Floating assistant was not created during app initialization. ' +
      JSON.stringify({
        assistantBoot,
        appScriptResponses,
        appScriptRequestFailures,
        pageErrors,
        consoleErrors: consoleErrors.slice(-20)
      }));
  }
  const fabBox = await page.locator('.ai-fab-wrap').boundingBox();
  const navBox = await page.locator('.bottom-nav').boundingBox();
  const viewportWidth = page.viewportSize().width;
  if (!fabBox || !navBox || fabBox.x < 0 || fabBox.x > 20 || fabBox.y + fabBox.height > navBox.y - 4 || viewportWidth - fabBox.x - fabBox.width < 20) {
    throw new Error('The smart assistant launcher must stay left-aligned and above the bottom navigation: ' + JSON.stringify({ fabBox, navBox, viewportWidth }));
  }
  await page.locator('[data-open-assistant="true"]').click();
  await page.locator('#aiModal.open').waitFor({state:'visible',timeout:5000});
  await page.locator('#aiModal [data-close="aiModal"]').click();
  await page.locator('#aiModal').waitFor({state:'hidden',timeout:5000});
  await navigateToTab('market');
  await page.locator('#view-market.active').waitFor({state:'visible',timeout:5000});
  await expect(page.locator('#marketDirectory .market-card')).toHaveCount(3);
  await expect(page.locator('#marketDirectory .market-card img')).toHaveCount(0);
  await expect(page.locator('#marketDirectory .market-contact-link')).toHaveCount(0);
  await expect(page.locator('#marketDirectory .market-private-note')).toHaveCount(3);
  await expect(page.locator('#marketDirectory .market-card').filter({hasText:'عسل حبيش للاختبار'})).toHaveCount(1);
  await expect(page.locator('#officialBookShelf .official-book-card')).toHaveCount(3);
  const officialShelf = page.locator('#officialBookShelf');
  await officialShelf.scrollIntoViewIfNeeded();
  const shelfImages = page.locator('#officialBookShelf .official-book-card > img');
  await shelfImages.evaluateAll(nodes => nodes.forEach(node => { node.loading = 'eager'; }));
  await expect.poll(
    () => shelfImages.evaluateAll(nodes => nodes.map(node =>
      node.complete && node.naturalWidth > 0 && node.naturalHeight > 0
    )),
    { timeout: 15000 }
  ).toEqual([true, true, true]);
  const shelfRatios = await shelfImages.evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect();
    return {
      naturalWidth: node.naturalWidth,
      naturalHeight: node.naturalHeight,
      displayRatio: rect.height / rect.width,
      objectFit: getComputedStyle(node).objectFit
    };
  }));
  if (shelfRatios.length !== 3 || shelfRatios.some(item =>
    item.naturalWidth < 1 || item.naturalHeight < 1 ||
    Math.abs(item.displayRatio - 4 / 3) > 0.04 ||
    item.objectFit !== 'cover'
  )) throw new Error('Official shelf covers must load and render inside portrait 3:4 frames: ' + JSON.stringify(shelfRatios));
  await page.locator('#officialBookShelf .official-book-card button').filter({ hasText: 'أضف للسلة' }).first().click();
  await expect(page.locator('#bookBasketCount')).toHaveText(/[1١]/);
  await expect(page.locator('#bookStoreGrid .book-store-card')).toHaveCount(1);
  await page.locator('#bookStoreGrid .book-store-card button').click();
  await expect(page.locator('#bookBasketCount')).toHaveText(/[2٢]/);
  await expect(page.locator('#bookBasketWhatsapp')).toBeEnabled();
  await page.locator('#bookBasketWhatsapp').click();
  const bookContactSheet=page.locator('#hubaishDualWhatsAppSheet');
  await expect(bookContactSheet).toBeVisible();
  const bookContactLinks=bookContactSheet.locator('.hubaish-contact-open');
  await expect(bookContactLinks).toHaveCount(2);
  const bookHandoffs=await bookContactLinks.evaluateAll(nodes=>nodes.map(node=>node.href));
  if(!bookHandoffs[0]?.startsWith('https://wa.me/905365648731?text=') ||
     !bookHandoffs[1]?.startsWith('https://wa.me/60183762776?text=') ||
     !decodeURIComponent(bookHandoffs[0]).includes('كتاب مدرجات البن للاختبار') ||
     !decodeURIComponent(bookHandoffs[1]).includes('كتاب مدرجات البن للاختبار')) {
    throw new Error('Book basket must prepare the same selected-book message for both ordered WhatsApp administration channels.');
  }
  await bookContactSheet.locator('.hubaish-community-close').click();
  await expect(bookContactSheet).toBeHidden();

  await page.locator('#marketSearchInput').fill('عسل حبيش');
  await expect(page.locator('#marketDirectory .market-card')).toHaveCount(1);
  await expect(page.locator('#marketDirectory .market-card').first()).toContainText('ربع ظلمة');
  await page.locator('#marketSearchInput').fill('صيدليه');
  await expect(page.locator('#marketDirectory .market-card')).toHaveCount(0);
  const emptyStateAdd = page.locator('#marketDirectory .market-empty [data-market-submit]');
  await expect(emptyStateAdd).toHaveCount(1);
  await emptyStateAdd.click();
  const emptyStateDrawer = page.locator('dialog.ux-drawer[open]');
  await emptyStateDrawer.waitFor({ state: 'visible', timeout: 5000 });
  await emptyStateDrawer.locator('.ux-drawer-close').click();
  await emptyStateDrawer.waitFor({ state: 'hidden', timeout: 5000 });
  await page.locator('#marketSearchInput').fill('');
  await page.locator('#marketCategoryFilters [data-market-filter="shop"]').click();
  await expect(page.locator('#marketDirectory .market-card')).toHaveCount(1);
  await expect(page.locator('#marketDirectory .market-card').first()).toContainText('بقالة تجريبية');
  await page.locator('#marketAddButton').click();
  await page.locator('dialog.ux-drawer[open]').waitFor({ state: 'visible', timeout: 5000 });
  if (!(await page.locator('#marketFormContent').evaluate(node => !!node.closest('.ux-drawer-shell')))) {
    throw new Error('The native market form container must remain inside its drawer shell.');
  }
  if (!(await page.locator('#marketListingForm').evaluate(node => !!node.closest('dialog.ux-drawer[open]')))) {
    throw new Error('The market listing form must remain inside the open drawer after market.js moves it into marketFormContent.');
  }
  await page.locator('#marketListingForm [name="title"]').waitFor({state:'visible',timeout:5000});
  await expect(page.locator('#marketListingForm [name="location"]')).toHaveAttribute('required','');
  await page.locator('#marketListingForm [name="name"]').fill('اختبار أسرة منتجة');
  await page.locator('#marketListingForm [name="title"]').fill('عسل اختباري');
  await page.locator('#marketListingForm [name="marketCategory"]').selectOption('family');
  await page.locator('#marketListingForm [name="location"]').fill('ربع ظلمة');
  await page.locator('#marketListingForm [name="body"]').fill('إعلان اختباري لا يمثل منتجاً منشوراً.');
  await page.locator('#marketListingForm [name="source"]').fill('اختبار تكاملي');
  await page.locator('#marketListingForm [name="contact"]').fill('700000000');
  await page.locator('#marketListingForm [name="publishConsent"]').evaluate(node => { node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.locator('#marketListingForm button[type="submit"]').click();
  await expect(page.locator('#marketListingForm [aria-live="polite"]')).toContainText('تم نشر الإعلان بعد فحص الحماية');
  await expect.poll(() => mockedMarketplaceSubmissions.length).toBe(1);
  await expect(page.locator('dialog.ux-drawer[open]')).toHaveCount(0);
  await expect.poll(() => page.locator('#marketFormContent').evaluate(node => node.hidden)).toBe(true);
  if (
    mockedMarketplaceSubmissions[0].path !== '/api/marketplace' ||
    mockedMarketplaceSubmissions[0].payload.type !== 'marketplace' ||
    mockedMarketplaceSubmissions[0].payload.publishConsent !== true ||
    mockedMarketplaceSubmissions[0].payload.publicContact !== false
  ) {
    throw new Error('Marketplace listing must use the shared public route with explicit rights consent and private contact by default.');
  }
  await page.locator('#marketAddButton').click();
  await page.locator('#marketListingForm [name="marketCategory"]').selectOption('book');
  await expect(page.locator('#bookListingFields')).toBeVisible();
  await page.locator('#marketListingForm [name="name"]').fill('ناشر اختبار');
  await page.locator('#marketListingForm [name="title"]').fill('مرجع حبيش التجريبي');
  await page.locator('#marketListingForm [name="bookMode"]').selectOption('exchange');
  await page.locator('#marketListingForm [name="bookPrice"]').fill('0');
  await page.locator('#marketListingForm [name="bookCurrency"]').selectOption('YER');
  await page.locator('#marketListingForm [name="location"]').fill('ربع ظلمة');
  await page.locator('#marketListingForm [name="body"]').fill('إعلان كتاب تجريبي لتبادل المراجع فقط.');
  await page.locator('#marketListingForm [name="source"]').fill('اختبار تكاملي');
  await page.locator('#marketListingForm [name="contact"]').fill('700000001');
  await page.locator('#marketListingForm [name="publishConsent"]').evaluate(node => { node.checked = true; node.dispatchEvent(new Event('change', { bubbles: true })); });
  const marketplaceCooldownRemaining = await page.evaluate(() => {
    const sentAt = Number(localStorage.getItem('hubaish.submit-cooldown.v1:/api/marketplace')) || 0;
    return Math.max(0, 4000 - (Date.now() - sentAt) + 100);
  });
  if (marketplaceCooldownRemaining > 0) await page.waitForTimeout(marketplaceCooldownRemaining);
  const secondBookFormState = await page.locator('#marketListingForm').evaluate(form => ({
    valid: form.checkValidity(),
    invalid: [...form.querySelectorAll('input,select,textarea')].filter(node => !node.checkValidity()).map(node => ({
      name: node.name,
      value: node.value,
      required: node.required,
      message: node.validationMessage,
      hidden: Boolean(node.closest('[hidden]'))
    })),
    category: form.querySelector('[name="marketCategory"]')?.value,
    bookFieldsHidden: document.querySelector('#bookListingFields')?.hidden,
    consent: form.querySelector('[name="publishConsent"]')?.checked,
    status: form.querySelector('p[aria-live="polite"]')?.textContent || ''
  }));
  if (!secondBookFormState.valid) throw new Error('Book listing form is invalid before submission: ' + JSON.stringify(secondBookFormState));
  await page.locator('#marketListingForm button[type="submit"]').click();
  try {
    await expect.poll(() => mockedMarketplaceSubmissions.length, { timeout: 12000 }).toBe(2);
  } catch (error) {
    const requestCount = mockedMarketplaceSubmissions.length;
    const diagnostic = await page.locator('#marketListingForm').evaluate((form, currentRequestCount) => ({
      valid: form.checkValidity(),
      invalid: [...form.querySelectorAll('input,select,textarea')].filter(node => !node.checkValidity()).map(node => ({
        name: node.name, value: node.value, required: node.required,
        message: node.validationMessage, hidden: Boolean(node.closest('[hidden]'))
      })),
      category: form.querySelector('[name="marketCategory"]')?.value,
      bookFieldsHidden: document.querySelector('#bookListingFields')?.hidden,
      consent: form.querySelector('[name="publishConsent"]')?.checked,
      submitting: form.dataset.submitting || '',
      submitDisabled: Boolean(form.querySelector('button[type="submit"]')?.disabled),
      status: form.querySelector('p[aria-live="polite"]')?.textContent || '',
      drawerOpen: Boolean(form.closest('dialog[open]')),
      marketplaceRequests: currentRequestCount
    }), requestCount);
    throw new Error('Book listing did not reach the Worker mock: ' + JSON.stringify({ secondBookFormState, diagnostic, cause: error.message }));
  }
  const bookSubmission=mockedMarketplaceSubmissions[1].payload;
  if(bookSubmission.marketCategory!=='book'||bookSubmission.bookMode!=='exchange'||bookSubmission.bookPrice!==0||bookSubmission.bookCurrency!=='YER'||bookSubmission.publicContact!==false||bookSubmission.publishConsent!==true)throw new Error('Book exchange form must submit its sale/exchange metadata and preserve private seller contact.');
  await expect(page.locator('#bookListingFields')).toBeHidden();

  await navigateToTab('home');
  await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});
  await navigateToTab('services');
  await page.locator('#view-services.active').waitFor({state:'visible',timeout:5000});
  const servicesHeading = page.locator('#view-services .ux-services-hub > .ux-services-page-heading');
  await expect(servicesHeading).toContainText('الخدمات والوظائف');
  const headingOrder = await page.locator('#view-services .ux-services-hub').evaluate(stage => {
    const heading = stage.querySelector(':scope > .ux-services-page-heading');
    const nav = stage.querySelector(':scope > .ux-services-tabs');
    return {
      hasHeading: Boolean(heading?.querySelector('h2')?.textContent.trim() === 'الخدمات والوظائف'),
      immediatelyBefore: Boolean(heading && nav && heading.nextElementSibling === nav)
    };
  });
  if (!headingOrder.hasHeading || !headingOrder.immediatelyBefore) {
    throw new Error('The services page heading must appear immediately above the sticky shortcuts: ' + JSON.stringify(headingOrder));
  }
  await page.evaluate(() => {
    if (typeof window.HubaishUXOpenServices !== 'function') throw new Error('The services tab controller is not initialized.');
    window.HubaishUXOpenServices('jobs');
  });
  await expect(page.locator('#view-services .ux-services-tabs [data-ux-tab="jobs"]')).toHaveAttribute('aria-selected','true');
  await page.locator('#view-services #hubaishJobsPanel').waitFor({state:'visible',timeout:5000});
  await expect(page.locator('#jobListings .job-card')).toHaveCount(1);
  await expect(page.locator('#jobSeekers .job-card')).toHaveCount(1);
  await page.evaluate(() => window.HubaishUXOpenServices('community'));
  await expect(page.locator('#view-services .ux-services-tabs [data-ux-tab="community"]')).toHaveAttribute('aria-selected','true');
  await page.locator('#reliefwebItems .book-store-card').first().waitFor({state:'visible',timeout:5000});
  await expect(page.locator('#reliefwebItems')).toContainText('تقرير إنساني تجريبي');
  await page.evaluate(() => window.HubaishUXOpenServices('jobs'));
  await expect(page.locator('#view-services .ux-services-tabs [data-ux-tab="jobs"]')).toHaveAttribute('aria-selected','true');
  await page.locator('#view-services #hubaishJobsPanel').waitFor({state:'visible',timeout:5000});
  await page.locator('#jobRegionFilter').selectOption('saudi');
  await page.locator('#jobCategoryFilter').selectOption('construction');
  await page.locator('#jobSearchInput').fill('بناء');
  await expect(page.locator('#jobListings .job-card')).toHaveCount(1);
  await page.locator('#jobSearchInput').fill('');
  await page.locator('#jobRegionFilter').selectOption('hubaish_ibb');
  await page.locator('#jobSeekerRegionFilter').selectOption('hubaish_ibb');
  await expect(page.locator('#officialJobListings .job-open-source-card')).toHaveCount(0);
  await expect(page.locator('#officialJobListings .job-portal-card')).toHaveCount(6);
  await expect(page.locator('#officialJobListings')).toContainText('لا توجد حالياً فرصة محلية محددة مؤكدة');
  if ((await page.locator('#officialJobListings').innerText()).includes('مدير إنشاءات — أطباء بلا حدود')) {
    throw new Error('The 9 December 2026 construction listing is expired and must not appear as an active vacancy.');
  }
  if ((await page.locator('#officialJobListings').innerText()).includes('مشرف قسم تخصصي — الصحة والإغاثة')) {
    throw new Error('The 10 December 2026 health listing is expired and must not appear as an active vacancy.');
  }
  const jobAddButton = page.locator('#jobAddButton');
  await jobAddButton.evaluate(node => node.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
  const jobButtonHit = await jobAddButton.evaluate(node => {
    const rect = node.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const hit = document.elementFromPoint(x, y);
    return {
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      viewport: { width: innerWidth, height: innerHeight },
      hitId: hit?.id || '',
      hitTag: hit?.tagName || '',
      isButtonHit: hit === node || node.contains(hit)
    };
  });
  if (!jobButtonHit.isButtonHit) throw new Error('The mobile announce-job CTA must receive pointer events without an overlay: ' + JSON.stringify(jobButtonHit));
  await jobAddButton.click();
  await expect(page.locator('#jobListingForm')).toBeVisible();
  const jobDetailsOpen = await page.locator('#jobListingForm').evaluate(form => form.closest('details')?.open === true);
  if (!jobDetailsOpen) throw new Error('The visible announce-job button must open the job form directly.');
  await page.locator('#jobListingForm [name="name"]').fill('جهة اختبار Playwright');
  await page.locator('#jobListingForm [name="title"]').fill('فرصة اختبار كهربائي');
  await page.locator('#jobListingForm [name="jobRegion"]').selectOption('saudi');
  await page.locator('#jobListingForm [name="jobCategory"]').selectOption('trades');
  await page.locator('#jobListingForm [name="location"]').fill('جدة');
  await page.locator('#jobListingForm [name="body"]').fill('إعلان آلي اصطناعي للتحقق من مسار الوظائف فقط.');
  await page.locator('#jobListingForm [name="contact"]').fill('+966500000000');
  const jobPublishConsent = page.locator('#jobListingForm [name="publishConsent"]');
  await jobPublishConsent.focus();
  await jobPublishConsent.press('Space');
  await expect(jobPublishConsent).toBeChecked();
  const jobSubmitButton = page.locator('#jobListingForm button[type="submit"]');
  await jobSubmitButton.evaluate(node => node.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
  const jobSubmitHit = await jobSubmitButton.evaluate(node => {
    const rect = node.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const hit = document.elementFromPoint(x, y);
    return {
      rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
      clickX: x,
      clickY: y,
      hitId: hit?.id || '',
      hitTag: hit?.tagName || '',
      isButtonHit: hit === node || node.contains(hit)
    };
  });
  if (!jobSubmitHit.isButtonHit) throw new Error('The job form submit button must receive touch/click events above fixed navigation: ' + JSON.stringify(jobSubmitHit));
  await page.evaluate(() => {
    const form = document.getElementById('jobListingForm');
    const button = form?.querySelector('button[type="submit"]');
    window.__jobSubmissionUiEvents = [];
    button?.addEventListener('click', event => {
      window.__jobSubmissionUiEvents.push({ type: 'click', trusted: event.isTrusted });
    });
    form?.addEventListener('submit', event => {
      window.__jobSubmissionUiEvents.push({ type: 'submit', trusted: event.isTrusted, defaultPrevented: event.defaultPrevented });
    }, true);
  });
  await jobSubmitButton.focus();
  await page.keyboard.press('Enter');
  await expect.poll(() => mockedJobSubmissions.length).toBe(1).catch(async error => {
    const diagnostic = await page.evaluate(() => {
      const form = document.getElementById('jobListingForm');
      return {
        events: window.__jobSubmissionUiEvents || [],
        status: form?.querySelector('[data-job-form-status]')?.textContent || '',
        state: form?.querySelector('[data-job-form-status]')?.dataset.state || '',
        values: form ? Array.from(form.elements).filter(item => item.name).map(item => ({
          name: item.name,
          value: item.type === 'checkbox' ? item.checked : item.value,
          required: item.required,
          invalid: item.getAttribute('aria-invalid')
        })) : [],
        open: form?.closest('details')?.open,
        activeElement: document.activeElement?.outerHTML?.slice(0, 260) || ''
      };
    });
    throw new Error('The job form was tapped but no Worker POST was recorded. ' + JSON.stringify(diagnostic) + ' | ' + error.message);
  });
  await expect(page.locator('#jobListingForm [data-job-form-status]')).toHaveAttribute('data-state','success');
  if(mockedJobSubmissions[0].path!=='/api/jobs'||mockedJobSubmissions[0].payload.publicContact!==false||mockedJobSubmissions[0].payload.publishConsent!==true)throw new Error('Job submission route, consent or private-contact default is incorrect.');
  await page.locator('dialog.ux-drawer[open] .ux-drawer-close').click();
  await expect(page.locator('dialog.ux-drawer[open]')).toHaveCount(0);
  await page.locator('#uxOpenSeekerForm').click();
  await page.locator('dialog.ux-drawer[open] #jobSeekerForm [name="name"]').waitFor({state:'visible',timeout:5000});
  await page.locator('#jobSeekerForm [name="name"]').fill('باحث اختبار Playwright');
  await page.locator('#jobSeekerForm [name="title"]').fill('فني كهرباء');
  await page.locator('#jobSeekerForm [name="jobRegion"]').selectOption('hubaish_ibb');
  await page.locator('#jobSeekerForm [name="jobCategory"]').selectOption('trades');
  await page.locator('#jobSeekerForm [name="location"]').fill('ظلمة');
  await page.locator('#jobSeekerForm [name="body"]').fill('ملف مهارة آلي اصطناعي للاختبار فقط.');
  const candidatePublishConsent = page.locator('#jobSeekerForm [name="publishConsent"]');
  await candidatePublishConsent.focus();
  await candidatePublishConsent.press('Space');
  await expect(candidatePublishConsent).toBeChecked();
  const candidateSubmit = page.locator('#jobSeekerForm button[type="submit"]');
  await candidateSubmit.evaluate(button => button.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
  const candidateSubmitHit = await candidateSubmit.evaluate(node => {
    const rect = node.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const hit = document.elementFromPoint(x, y);
    return {
      clickX: x,
      clickY: y,
      isButtonHit: hit === node || node.contains(hit),
      hitId: hit?.id || '',
      hitTag: hit?.tagName || ''
    };
  });
  if (!candidateSubmitHit.isButtonHit) throw new Error('The job seeker form submit button must receive a real tap: ' + JSON.stringify(candidateSubmitHit));
  await candidateSubmit.focus();
  await page.keyboard.press('Enter');
  await expect.poll(()=>mockedJobSubmissions.length).toBe(2);
  await expect(page.locator('#jobSeekerForm [data-job-form-status]')).toHaveAttribute('data-state','success');
  if(mockedJobSubmissions[1].path!=='/api/job-seekers'||mockedJobSubmissions[1].payload.publicContact!==false||mockedJobSubmissions[1].payload.publishConsent!==true)throw new Error('Candidate submission route, consent or private-contact default is incorrect.');
  await page.locator('dialog.ux-drawer[open] .ux-drawer-close').click();
  await expect(page.locator('dialog.ux-drawer[open]')).toHaveCount(0);
  await navigateToTab('home');
  await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});
  await page.locator('#view-home [data-hero-tab="uzal"]').click();
  await page.locator('#view-uzal.active').waitFor({ state: 'visible', timeout: 5000 });
  await navigateToTab('home');
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 5000 });
  if (await page.locator('.quick-searches [data-query]').count() < 4) throw new Error('Hubaish local quick-search shortcuts are missing.');
  const topbarState = await page.locator('.topbar').evaluate(node => ({
    minHeight: getComputedStyle(node).minHeight,
    overflow: getComputedStyle(node).overflow,
    subtitle: node.querySelector('.brand-text small')?.textContent || ''
  }));
  if (!topbarState.subtitle.includes('دليل شامل') || topbarState.overflow === 'hidden' || parseFloat(topbarState.minHeight) < 68) {
    throw new Error('The mobile Smart Guide brand header is clipped or its service/community subtitle is missing: ' + JSON.stringify(topbarState));
  }
  await page.waitForFunction(() => window.HubaishKnowledge?.getData?.()?.landmarkRecords?.length === 20, { timeout: 15000 });
  await page.waitForFunction(() => window.HubaishKnowledge?.getLiveData?.()?.landmarks?.some(item => item.id === 'qubbat-al-zum'), { timeout: 15000 });
  await navigateToTab('heritage');
  await page.locator('#view-heritage [data-heritage-pane="places"]').click();
  await page.locator('#view-places.active').waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForFunction(() => document.querySelectorAll('#knowledgePublicPlacesList .knowledge-card').length >= 15, { timeout: 10000 });
  await page.locator('#placeFilters [data-pcat="school"]').click();
  const schoolCards=page.locator('#knowledgePublicPlacesList .knowledge-card[data-knowledge-category="school"]');
  if(await schoolCards.count()<4 ||
     await page.locator('#knowledgePublicPlacesList .knowledge-card:not([data-knowledge-category="school"])').count()!==0) {
    throw new Error('Historic school results must appear directly below the main category filters.');
  }
  const schoolOrder=await page.evaluate(()=>{
    const list=document.getElementById('knowledgePublicPlacesList');
    const compass=document.querySelector('.compass-section');
    return {localListHidden:document.getElementById('placesList').hidden,listTop:list.getBoundingClientRect().top,compassTop:compass.getBoundingClientRect().top};
  });
  if(!schoolOrder.localListHidden||schoolOrder.listTop>=schoolOrder.compassTop)throw new Error('School results must be shown before the compass: '+JSON.stringify(schoolOrder));
  await page.locator('#placeFilters [data-pcat="fort"]').click();
  if (await page.locator('#knowledgePublicPlacesList .knowledge-card').count() < 5 ||
      await page.locator('#knowledgePublicPlacesList .knowledge-card:not([data-knowledge-category="fort"])').count() !== 0) {
    throw new Error('The main filter row did not isolate the fort and castle records.');
  }
  await page.locator('#placeFilters [data-pcat="all"]').click();
  if (await page.locator('#knowledgePublicPlacesList .knowledge-card').count() < 15) {
    throw new Error('Restoring the main all filter did not show the full sourced landmark catalogue.');
  }
  await navigateToTab('home');
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 10000 });

  const knowledgeCardCount = await page.locator('#knowledgeLandmarksList .knowledge-card').count();
  if (knowledgeCardCount !== 20) throw new Error('Expected 20 in-district core landmark cards from the canonical knowledge file; received ' + knowledgeCardCount + '.');
  const globalSearch = page.locator('#globalSearchInput');
  await globalSearch.fill('مصنعة وحاظة');
  await page.locator('#globalSearchResults .unified-search-result').first().waitFor({ state: 'visible', timeout: 10000 });
  if (!(await page.locator('#globalSearchResults').innerText()).includes('مصنعة وحاظة')) {
    throw new Error('Unified search did not return the Wuhaza heritage record.');
  }
  await globalSearch.fill('عزله');
  await page.waitForFunction(() => document.querySelectorAll('#globalSearchResults .unified-search-result').length >= 22, { timeout: 10000 });
  const districtResultCount = await page.locator('#globalSearchResults .unified-search-result').count();
  if (districtResultCount < 22) throw new Error('Standalone generic عزله must restore all 22 Hubaish district entries; found ' + districtResultCount + '.');
  await globalSearch.fill('عزله جبل عميقه');
  await page.locator('#globalSearchResults .unified-search-result').first().waitFor({ state: 'visible', timeout: 10000 });
  if (!(await page.locator('#globalSearchResults').innerText()).includes('جبل عميقة')) {
    throw new Error('Arabic search normalization did not match عزله جبل عميقه to جبل عميقة.');
  }
  await globalSearch.fill('ظلمه');
  await page.locator('#globalSearchResults .unified-search-result').first().waitFor({ state: 'visible', timeout: 10000 });
  if (!(await page.locator('#globalSearchResults').innerText()).includes('ظلمة')) {
    throw new Error('Arabic search did not match the local spelling ظلمه to ظُلمة.');
  }
  await globalSearch.fill('آل الناهي');
  await page.locator('#globalSearchResults .unified-search-result').first().waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForFunction(
    () => document.querySelector('#globalSearchResults')?.innerText.includes('آل الناهي'),
    { timeout: 10000 }
  );
  if (!(await page.locator('#globalSearchResults').innerText()).includes('آل الناهي')) {
    throw new Error('Unified search did not return the Nahi family entry.');
  }
  await globalSearch.fill('صهبان');
  await page.waitForTimeout(150);
  if (await page.locator('#globalSearchResults .unified-search-result').count()) {
    throw new Error('A short unmatched geographic term must not return loosely similar local records.');
  }
  await page.evaluate(() => {
    window.__mockSpeechText = 'ظلمه';
    class MockGlobalSpeechRecognition {
      start() { this.onresult?.({ results: [[{ transcript: window.__mockSpeechText }]] }); this.onend?.(); }
    }
    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: MockGlobalSpeechRecognition });
    Object.defineProperty(window, 'webkitSpeechRecognition', { configurable: true, value: undefined });
  });
  await page.locator('#globalMicBtn').click();
  await page.waitForFunction(() => {
    const tools = window.HubaishLifeTools;
    const rendered = document.querySelector('#globalSearchResults')?.innerText || '';
    return !!tools && tools.normalizeArabic(rendered).includes(tools.normalizeArabic('ظلمة'));
  }, { timeout: 10000 });
  const voiceResults = await page.locator('#globalSearchResults').innerText();
  const normalizedVoiceResults = await page.evaluate(value => window.HubaishLifeTools.normalizeArabic(value), voiceResults);
  const normalizedLocalName = await page.evaluate(() => window.HubaishLifeTools.normalizeArabic('ظلمة'));
  if (!normalizedVoiceResults.includes(normalizedLocalName)) {
    throw new Error('Voice search did not normalize ظلمه into the local ظُلمة spelling.');
  }
  await globalSearch.fill('');
  await navigateToTab('heritage');
  await page.locator('#view-heritage [data-heritage-pane="districts"]').click();
  await page.locator('#view-uzal.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#uzalSearchInput').fill('عزله');
  if (await page.locator('#uzalList .uzal-card').count() !== 22) throw new Error('Standalone عزله in the district tab must restore all 22 entries.');
  await page.locator('#uzalSearchInput').fill('عز');
  if (await page.locator('#uzalList .uzal-card').count() !== 22) throw new Error('The partial generic query عز must restore all 22 district entries.');
  await navigateToTab('home');

  // Verify the language picker and navigation without changing persistent content.
  await page.locator('#languagePickerButton').click();
  await page.locator('[data-language="EN"]').click();
  await page.waitForFunction(() => document.documentElement.lang.toLowerCase() === 'en', { timeout: 10000 });
  await navigateToTab('heritage');
  await page.locator('#view-heritage [data-heritage-pane="history"]').click();
  await page.locator('#view-history.active').waitFor({ state: 'visible', timeout: 10000 });
  await navigateToTab('heritage');
  await page.locator('#view-heritage [data-heritage-pane="places"]').click();
  await page.locator('#view-places.active').waitFor({ state: 'visible', timeout: 10000 });
  await navigateToTab('home');
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('#languagePickerButton').click();
  await page.locator('[data-language="AR"]').click();
  await page.waitForFunction(() => document.documentElement.lang.toLowerCase() === 'ar', { timeout: 10000 });

  // Check all twenty-two districts, the local assistant, and the protected archive viewer.
  await navigateToTab('heritage');
  await page.locator('#view-heritage [data-heritage-pane="districts"]').click();
  await page.locator('#view-uzal.active').waitFor({ state: 'visible', timeout: 10000 });
  const districtCount = await page.locator('#uzalList .uzal-card').count();
  if (districtCount !== 22) throw new Error('Expected 22 sub-district cards; received ' + districtCount + '.');
  await page.locator('#uzalSearchInput').fill('شباع');
  if (!(await page.locator('#uzalList').innerText()).includes('شباع')) throw new Error('Sub-district search failed.');
  await page.locator('#uzalSearchInput').fill('');
  if (await page.locator('#uzalList .uzal-card').count() !== 22) throw new Error('Clearing the district search did not restore all records.');

  await navigateToTab('home');
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 5000 });
  const libraryShortcut = page.locator('#view-home [data-hero-tab="heritage"][data-hero-pane="library"]');
  await expect(libraryShortcut).toBeVisible();
  await libraryShortcut.click();
  await page.locator('#view-heritage.active').waitFor({ state: 'visible', timeout: 5000 });
  await expect(page.locator('#view-heritage [data-heritage-pane="library"]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#heritageLibraryContent').waitFor({ state: 'visible', timeout: 5000 });
  await expect(page.locator('#libraryCoverGrid .library-cover-card')).toHaveCount(3);
  await expect(page.locator('#libraryAuthorCard .library-author-card-official')).toHaveCount(1);
  await page.locator('#librarySectionTabs [data-library-section]').first().waitFor({state:'visible',timeout:5000});
  if (await page.locator('#librarySectionTabs [data-library-section]').count() !== 8) throw new Error('The reader must expose all seven knowledge sections plus All.');
  const sourceArt = await page.locator('#libraryCoverGrid img, #libraryAuthorCard img').evaluateAll(nodes => nodes.map(node => ({
    source: node.getAttribute('src'),
    width: node.naturalWidth,
    height: node.naturalHeight
  })));
  if (sourceArt.length !== 4 || sourceArt.some(item => item.width < 1 || item.height < 1)) {
    throw new Error('The three official cover images and author portrait must load from the bundled image assets: ' + JSON.stringify(sourceArt));
  }
  for (const theme of ['light', 'dark']) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    await expect(page.locator('#libraryCoverGrid')).toBeVisible();
    await expect(page.locator('#libraryAuthorCard .library-author-card-official')).toBeVisible();
    await expect(page.locator('#librarySectionTabs')).toBeVisible();
    const palette = await page.locator('#libraryReader').evaluate(node => ({
      background: getComputedStyle(node).backgroundColor,
      color: getComputedStyle(node).color
    }));
    if (!palette.background || !palette.color || palette.color === 'rgba(0, 0, 0, 0)') {
      throw new Error('The interactive reader has no readable ' + theme + ' palette: ' + JSON.stringify(palette));
    }
  }
  const previewButton = page.locator('#libraryCoverGrid .library-cover-card').first().getByRole('button', { name: 'معاينة الغلاف' });
  await previewButton.click();
  await expect(page.locator('dialog.library-cover-dialog')).toBeVisible();
  await page.locator('dialog.library-cover-dialog button').click();
  await expect(page.locator('dialog.library-cover-dialog')).toHaveCount(0);
  await page.locator('#libraryCoverGrid .library-cover-card').first().getByRole('button', { name: 'اقرأ الآن' }).click();
  await expect(page.locator('#libraryPrivacyCover')).toBeHidden();
  await page.locator('#librarySectionTabs [data-library-section="all"]').click();
  await page.locator('#libraryRecords .library-record-card').first().waitFor({state:'visible',timeout:5000});
  const firstPageCards = await page.locator('#libraryRecords .library-record-card').count();
  if (firstPageCards < 1 || firstPageCards > 6) throw new Error('The reader must show between one and six records per page, received: ' + firstPageCards);
  await page.locator('#libraryPagination').waitFor({state:'visible',timeout:5000});
  const firstPageTitle = await page.locator('#libraryRecords .library-record-card').first().innerText();
  await page.locator('#libraryPagination button').filter({hasText:'التالي'}).click();
  await page.locator('#libraryRecords .library-record-card').first().waitFor({state:'visible',timeout:5000});
  const nextPageCards = await page.locator('#libraryRecords .library-record-card').count();
  const nextPageTitle = await page.locator('#libraryRecords .library-record-card').first().innerText();
  if (nextPageCards < 1 || nextPageCards > 6 || nextPageTitle === firstPageTitle) throw new Error('The library next-page action did not switch to a new six-record slice.');
  await page.locator('#librarySearchInput').fill('وحاظة');
  if (await page.locator('#libraryRecords .library-record-card').count() === 0) throw new Error('Internal Arabic library search returned no matching Wuhaza entry.');
  await page.locator('#librarySearchInput').fill('');
  await page.locator('#libraryFontIncrease').click();
  await page.locator('#libraryFontDecrease').click();
  await page.locator('#libraryLineSpacing').evaluate(node=>{node.value='2.05';node.dispatchEvent(new Event('input',{bubbles:true}))});
  await page.locator('#libraryPrivacyToggle').click();
  await expect(page.locator('#libraryPrivacyCover')).toBeVisible();
  await navigateToTab('more');
  await expect(page.locator('#libraryReader')).toHaveClass(/is-covered/);
  await page.locator('#view-more.active').waitFor({state:'visible',timeout:5000});
  await selectMorePanel('explore');
  await page.locator('#view-more [data-more-panel="explore"].active').waitFor({state:'visible',timeout:5000});
  await page.locator('#flagshipOverviewTitle').click();
  const geoSummary=await page.locator('#geoProfileIntro').evaluate(node=>({clamp:getComputedStyle(node).webkitLineClamp,lines:node.getBoundingClientRect().height/parseFloat(getComputedStyle(node).lineHeight)}));
  if(geoSummary.clamp!=='3'||geoSummary.lines>3.2)throw new Error('The geographic profile summary must show only three lines in the encyclopedia: '+JSON.stringify(geoSummary));
  await navigateToTab('home');
  await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});
  await page.locator('#openDistrictAtlasHome').click();
  await page.locator('#view-heritage.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#view-heritage [data-heritage-pane="districts"].active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#districtAtlas').waitFor({ state: 'visible', timeout: 5000 });
  await page.waitForFunction(() => document.querySelector('#districtAtlasStatus')?.textContent?.includes('آخر مراجعة للبيانات'), { timeout: 10000 });
  if (await page.locator('#districtAtlas .ha-stat-card').count() !== 6) throw new Error('District factbook must render six source-backed administrative and demographic statistics.');
  const enhancedDistrictCards = page.locator('#districtAtlas .hubaish-uzlah-card[data-hubaish-enhanced="true"]');
  await expect(enhancedDistrictCards).toHaveCount(22, { timeout: 10000 });
  const districtProfileAudit = JSON.parse(await readFile(resolve(root, 'www/data/district-profile.json'), 'utf8'));
  const enhancedDistrictNames = await page.locator('#districtAtlas .hubaish-uzlah-head strong').allTextContents();
  const normalizeDistrictName = value => String(value || '')
    .normalize('NFC')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ًٌٍَُِّْـٰ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const missingEnhancedDistricts = (districtProfileAudit.subDistricts || []).filter(name =>
    !enhancedDistrictNames.some(rendered => normalizeDistrictName(rendered) === normalizeDistrictName(name))
  );
  const districtRenderMetrics = await page.locator('#districtAtlas .ha-subdistrict-chips').evaluate(node => ({
    sourceCount: Number(node.dataset.sourceCount),
    renderedCount: Number(node.dataset.renderedCount),
    childCount: node.childElementCount,
    enhancedCount: node.querySelectorAll('.hubaish-uzlah-card[data-hubaish-enhanced="true"]').length,
    rawChipCount: node.querySelectorAll('.ha-subdistrict-chip').length,
    villageChipCount: node.querySelectorAll('.hubaish-village-chip').length
  }));
  if (districtProfileAudit.subDistricts?.length !== 22 ||
      enhancedDistrictNames.length !== 22 ||
      missingEnhancedDistricts.length ||
      districtRenderMetrics.sourceCount !== 22 ||
      districtRenderMetrics.renderedCount !== 22 ||
      districtRenderMetrics.childCount !== 22 ||
      districtRenderMetrics.enhancedCount !== 22 ||
      districtRenderMetrics.rawChipCount !== 0 ||
      districtRenderMetrics.villageChipCount < 22) {
    throw new Error('District factbook must enhance all 22 reference names into village cards: ' +
      JSON.stringify({ districtRenderMetrics, enhancedDistrictNames, missingEnhancedDistricts }));
  }
  if (!(await page.locator('#districtAtlas').innerText()).includes('العُزل المجاورة')) {
    throw new Error('Enhanced district cards must include their provisional neighboring-district links and caveat.');
  }
  if (await page.locator('#districtAtlas .ha-record-card').count() < 3) throw new Error('District factbook overview must render sourced project records.');
  if (!(await page.locator('#districtAtlas').innerText()).includes('لا نقدمها كقائمة مصدقة')) throw new Error('District factbook must disclose the provisional administrative list.');
  await page.locator('#districtAtlas').screenshot({ path: resolve(root, 'district-atlas-preview.png') });
  const healthAtlasTab = page.locator('#districtAtlas [data-atlas-tab="health"]');
  await healthAtlasTab.evaluate(node => {
    node.scrollIntoView({ block: 'center', inline: 'center' });
    node.click();
  });
  await expect(healthAtlasTab).toHaveAttribute('aria-pressed', 'true');
  if (await page.locator('#districtAtlas .ha-record-card').count() !== 3) throw new Error('Health section must show only the three dated source-backed health records.');
  const sourcesAtlasTab = page.locator('#districtAtlas [data-atlas-tab="sources"]');
  await sourcesAtlasTab.evaluate(node => {
    node.scrollIntoView({ block: 'center', inline: 'center' });
    node.click();
  });
  await expect(sourcesAtlasTab).toHaveAttribute('aria-pressed', 'true');
  if (await page.locator('#districtAtlas .ha-source-card').count() < 10) throw new Error('District factbook source register must show the full source list.');
  await page.locator('#districtAtlasSearch').fill('قبة الزوم');
  if (await page.locator('#districtAtlas .ha-record-card').count() !== 1 ||
      !(await page.locator('#districtAtlas .ha-record-card').innerText()).includes('قبة الزوم')) {
    throw new Error('Arabic district factbook search must find the exact Zom Dome record.');
  }
  await page.locator('#districtAtlasSearch').fill('اسم غير موجود في المصادر');
  if (await page.locator('#districtAtlas .ha-empty').count() !== 1) throw new Error('District factbook must show a useful empty state for unmatched searches.');
  await page.locator('#districtAtlasSearch').fill('');
  await page.locator('#districtAtlas [data-atlas-tab="overview"]').click();
  await navigateToTab('more');
  await page.locator('#view-more.active').waitFor({ state: 'visible', timeout: 5000 });
  const moreTabButtons = page.locator('#view-more .more-tab-button');
  const morePanelKeys = await page.locator('#view-more [data-more-panel]').evaluateAll(nodes => nodes.map(node => node.dataset.morePanel));
  if (await moreTabButtons.count() !== 6 ||
      JSON.stringify(morePanelKeys) !== JSON.stringify(['gallery','assistant','explore','contribute','admin','settings'])) {
    throw new Error('More view must expose gallery, assistant, explore, contributions, admin and settings in order. ' +
      JSON.stringify({ buttons: await moreTabButtons.count(), panels: morePanelKeys }));
  }
  await selectMorePanel('explore');
  await page.locator('#view-more [data-more-panel="explore"].active').waitFor({ state: 'visible', timeout: 5000 });
  if (await page.locator('#view-more [data-more-panel="explore"] #hubaishGallery').count() ||
      await page.locator('#view-more [data-more-panel="explore"] #unverifiedHistoricalRecordsList').count() ||
      await page.locator('#view-more [data-more-panel="explore"] #cloudAdminCard').count()) {
    throw new Error('Explore & Quiz must not contain gallery, geography-review or admin content.');
  }
  await selectMorePanel('gallery');
  await page.locator('#view-more [data-more-panel="gallery"].active').waitFor({ state: 'visible', timeout: 5000 });
  if (!(await page.locator('#view-more [data-more-panel="gallery"] #hubaishGallery').count()) ||
      !(await page.locator('#view-more [data-more-panel="gallery"] #unverifiedHistoricalRecordsList').count())) {
    throw new Error('Gallery & People must contain the sourced gallery and geographic-review records.');
  }

  await navigateToTab('services');
  const servicesPane=page.locator('#view-services.active');
  await servicesPane.waitFor({state:'visible',timeout:5000});
  await expect(servicesPane.locator('#hubaishServicesPanel')).toHaveCount(1);
  await page.locator('#view-services .ux-services-tabs [data-ux-tab="facilities"]').click();
  await page.locator('#hubaishServicesMap svg .is-hubaish').waitFor({state:'visible',timeout:15000});
  if(await page.locator('#hubaishServicesMap svg .service-map-region').count()!==6)throw new Error('OCHA Hubaish map must display YE1108 plus its five directly touching Admin-2 neighbours.');
  const neighbourNames=(await page.locator('#hubaishServicesMap .service-map-neighbour-chip').allTextContents()).join(' ');
  for(const neighbour of ['القفر','المخادر','حزم العدين','العدين','اب'])if(!neighbourNames.includes(neighbour))throw new Error('OCHA map must label adjacent district '+neighbour+'.');
  const expectedFacilityPoints=[
    ['wb-ehcp-hobeish-district-center-hc-2022','14.137790, 44.097560'],
    ['geonames-7447548-markaz-sihhi-hubaysh','14.105360, 44.095290'],
    ['geonames-7448590-wahdah-sihhiyah-suq-ar-rubu','14.058780, 44.098840'],
    ['geonames-7448587-wahdah-sihhiyah-milkan','14.026720, 44.044910']
  ];
  if(await page.locator('#hubaishServicesMap svg circle.service-map-facility-point').count()!==expectedFacilityPoints.length)throw new Error('Hubaish map must show exactly the four source-backed health facility points inside YE1108.');
  for(const [id,coordinates] of expectedFacilityPoints){
    const marker=page.locator('#hubaishServicesMap svg circle.service-map-facility-point[data-service-id="'+id+'"]');
    await expect(marker).toHaveCount(1);
    await expect(marker.locator('title')).toContainText(coordinates);
  }
  await page.locator('#openServiceContribution').click();
  const serviceDrawer=page.locator('dialog.ux-drawer[open]');
  await expect(serviceDrawer).toBeVisible();
  const serviceForm=serviceDrawer.locator('#serviceContributionForm');
  await expect(serviceForm.locator('#serviceCategory option')).toHaveCount(10);
  await expect(serviceForm.locator('#serviceEvidence option')).toHaveCount(5);
  await serviceForm.locator('#serviceName').fill('اختبار خدمة آلية');
  await serviceForm.locator('#serviceCategory').selectOption('health');
  await serviceForm.locator('#serviceLocation').fill('ربع ظلمة');
  await serviceForm.locator('#serviceDescription').fill('مساهمة اصطناعية لا تمثل خدمة حقيقية. للاختبار فقط.');
  await serviceForm.locator('#serviceEvidence').selectOption('dated_project');
  await serviceForm.locator('#serviceSource').fill('اختبار Playwright');
  await serviceForm.locator('#serviceUrl').fill('https://example.com/service');
  await serviceForm.locator('#serviceContact').fill('700000000');
  await expect(page.locator('#aiFabWrap')).toHaveClass(/is-form-focused/);
  const fabHidden=await page.locator('#aiFabWrap').evaluate(node=>getComputedStyle(node).visibility==='hidden');
  if(!fabHidden)throw new Error('Floating assistant must temporarily hide while a form field has focus.');
  const consentLayout=await serviceForm.evaluate(form=>{
    const labels=[...form.querySelectorAll(':scope > .service-field,:scope > .service-consent')].map(field=>({name:field.querySelector('input,textarea,select')?.id||field.textContent.trim().slice(0,20),rect:field.getBoundingClientRect()}));
    const overlaps=[];
    for(let i=1;i<labels.length;i++)if(labels[i-1].rect.bottom>labels[i].rect.top+1)overlaps.push([labels[i-1].name,labels[i].name]);
    return {overlaps,labels:labels.map(item=>({name:item.name,top:item.rect.top,bottom:item.rect.bottom}))};
  });
  if(consentLayout.overlaps.length)throw new Error('Service form fields overlap adjacent consent labels: '+JSON.stringify(consentLayout));
  const consentHit=await serviceForm.evaluate(form=>{
    const rect=node=>{const r=node.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height}};
    const contact=form.querySelector('#serviceContact'),contactLabel=form.querySelector('label[for="serviceContact"]'),consent=form.querySelector('#servicePublishConsent'),consentLabel=form.querySelector('#servicePublishConsentLabel');
    consent?.scrollIntoView({block:'center',inline:'nearest'});
    const target=rect(consent),point={x:target.left+target.width/2,y:target.top+target.height/2},hit=document.elementFromPoint(point.x,point.y);
    return {contact:rect(contact),contactLabel:rect(contactLabel),consent:target,consentLabel:rect(consentLabel),point,hit:hit?{tag:hit.tagName,id:hit.id,className:String(hit.className||''),rect:rect(hit)}:null};
  });
  if(consentHit.hit?.id!=='servicePublishConsent')throw new Error('Consent checkbox hit target is blocked or misplaced: '+JSON.stringify(consentHit));
  const consentControl=serviceForm.locator('#servicePublishConsent');
  await page.mouse.click(consentHit.point.x, consentHit.point.y);
  await expect(consentControl).toBeChecked();
  const consentSurface=await serviceForm.locator('#servicePublishConsent').evaluate(node=>{
    const rect=node.getBoundingClientRect(),x=rect.left+rect.width/2,y=rect.top+rect.height/2,hit=document.elementFromPoint(x,y);
    return {hitId:hit?.id||'',hitTag:hit?.tagName||'',checkboxId:node.id};
  });
  if(consentSurface.hitId!=='servicePublishConsent')throw new Error('The consent checkbox touch surface is covered: '+JSON.stringify(consentSurface));
  await serviceForm.evaluate(form => {
    form.dataset.qaSubmitObserved = 'false';
    form.addEventListener('submit', () => { form.dataset.qaSubmitObserved = 'true'; }, { capture: true, once: true });
  });
  const serviceSubmit = serviceForm.locator('button[type="submit"]');
  await serviceSubmit.evaluate(button => button.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
  await page.waitForTimeout(300);
  const serviceSubmitPoint = await serviceSubmit.evaluate(button => {
    const rect = button.getBoundingClientRect();
    const point = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const hit = document.elementFromPoint(point.x, point.y);
    return {
      ...point,
      button: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
      hit: hit ? { tag: hit.tagName, id: hit.id, className: String(hit.className || '') } : null
    };
  });
  if (serviceSubmitPoint.hit?.tag !== 'BUTTON' || serviceSubmitPoint.hit?.id !== '') {
    throw new Error('Service submit button touch target is blocked: ' + JSON.stringify(serviceSubmitPoint));
  }
  const servicePostRequest = page.waitForRequest(request =>
    request.method() === 'POST' && request.url().endsWith('/public/community-submissions')
  , { timeout: 5000 }).catch(() => null);
  await page.mouse.click(serviceSubmitPoint.x, serviceSubmitPoint.y);
  const observedPost = await servicePostRequest;
  const submitDiagnostics = await serviceForm.evaluate(form => ({
    submitObserved: form.dataset.qaSubmitObserved === 'true',
    status: form.querySelector('#serviceContributionStatus')?.textContent || '',
    state: form.querySelector('#serviceContributionStatus')?.dataset.state || '',
    buttonDisabled: form.querySelector('button[type="submit"]')?.disabled === true
  }));
  if (!submitDiagnostics.submitObserved || !observedPost) {
    throw new Error('Service form submit did not reach its request handler: ' + JSON.stringify({
      ...submitDiagnostics,
      requestObserved: Boolean(observedPost),
      recentPageErrors: pageErrors.slice(-5)
    }));
  }
  await expect(serviceForm.locator('#serviceContributionStatus')).toContainText('تم استلام المساهمة', {timeout:10000});
  const servicePayload=mockedSubmissions.find(item=>item.type==='service'&&item.title==='اختبار خدمة آلية');
  if(!servicePayload||servicePayload.serviceCategory!=='health'||servicePayload.evidenceTier!=='dated_project'||servicePayload.publicContact!==false||servicePayload.contact!=='700000000') {
    throw new Error('Service contribution must send the evidence category, tier, private contact and explicit consent.');
  }
  if(await servicesPane.locator('.service-card').filter({hasText:'اختبار خدمة آلية'}).count()!==0)throw new Error('Pending service submissions must not appear in the public services list.');
  await serviceDrawer.locator('.ux-drawer-close').click();
  await expect(serviceDrawer).toHaveCount(0);
  if(await servicesPane.locator('.service-card').count()<1)throw new Error('Source-backed local services must remain visible while pending submissions stay private.');
  await navigateToTab('more');
  await page.locator('#view-more.active').waitFor({state:'visible',timeout:5000});
  await navigateToTab('more');
  await page.locator('#view-more.active').waitFor({state:'visible',timeout:5000});
  await selectMorePanel('gallery');
  await page.locator('#view-more [data-more-panel="gallery"].active').waitFor({state:'visible',timeout:5000});
  await page.locator('#languagePickerButton').click();
  await page.locator('[data-language="EN"]').click();
  await page.waitForFunction(()=>document.documentElement.lang.toLowerCase()==='en'&&document.querySelector('#hubaishGallery .section-title')?.textContent.includes('Hubaish Heritage Photo & Video Archive'),{timeout:5000});
  await page.locator('#languagePickerButton').click();
  await page.locator('[data-language="AR"]').click();
  await page.waitForFunction(()=>document.documentElement.lang.toLowerCase()==='ar'&&document.querySelector('#hubaishGallery .section-title')?.textContent.includes('أرشيف صور وفيديوهات حبيش التراثي'),{timeout:5000});
  const galleryHeading=(await page.locator('#hubaishGallery .section-title').innerText()).trim();
  if(!galleryHeading.includes('أرشيف صور وفيديوهات حبيش التراثي'))throw new Error('Gallery heading must read أرشيف صور وفيديوهات حبيش التراثي; received: '+galleryHeading);

  // Exact district matching must outrank neighbouring landmarks and archive records.
  await navigateToTab('home');
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#view-home .home-daily-tools [data-daily-tab="prayer"]').click();
  await page.locator('#qiblaManualButton').click();
  await expect(page.locator('#qiblaManualControls')).toBeVisible();
  await expect(page.locator('#qiblaBearingValue')).toContainText('°');
  await page.locator('#qiblaManualHeading').fill('123');
  await expect(page.locator('#qiblaManualValue')).toContainText('123');
  await page.locator('#view-home .home-daily-tools [data-daily-tab="exchange"]').click();
  await expect(page.locator('#currencyAmount')).toBeVisible();
  await expect(page.locator('#marketUsdBuy')).toHaveText('530');
  await expect(page.locator('#marketUsdSell')).toHaveText('533');
  await expect(page.locator('#marketSarBuy')).toHaveText('139.5');
  await expect(page.locator('#marketSarSell')).toHaveText('140.2');
  await expect(page.locator('#exchangeUpdateLabel')).toContainText('سعر تم التحقق منه');
  await expect(page.locator('#currencySourceNote')).toContainText('آخر تحقق لدى المصدر');
  await expect(page.locator('#currencySourceNote')).toContainText('آخر تغير مسجل للسعر');

  await page.locator('#currencyAmount').fill('1000');
  const readLocalizedAmount = async () => page.locator('#currencyResult').evaluate(node => {
    const digits = '٠١٢٣٤٥٦٧٨٩';
    const normalized = node.textContent.replace(/[٠-٩]/g, digit => String(digits.indexOf(digit))).replace(/[٬,]/g, '').replace(/٫/g, '.');
    const numeric = normalized.replace(/[^0-9.]/g, '');
    return numeric ? Number(numeric) : NaN;
  });
  const sanaaSarResult = await readLocalizedAmount();
  if (!Number.isFinite(sanaaSarResult) || Math.abs(sanaaSarResult - (1000 / 140.2)) > 0.00011) {
    throw new Error('Sanaa/Ibb YER→SAR conversion must use the market sell rate 140.2; received ' + sanaaSarResult);
  }
  await page.locator('#currencyFrom').selectOption('USD');
  await page.locator('#currencyTo').selectOption('YER');
  await page.locator('#currencyAmount').fill('2');
  const sanaaUsdResult = await readLocalizedAmount();
  if (Math.abs(sanaaUsdResult - 1060) > 0.0001) throw new Error('Sanaa/Ibb USD→YER conversion must use the buy rate 530; received ' + sanaaUsdResult);
  await page.locator('[data-exchange-market="aden"]').click();
  await expect(page.locator('#marketUsdBuy')).toHaveText('1,568');
  await expect(page.locator('#marketUsdSell')).toHaveText('1,579');
  await expect(page.locator('#marketSarBuy')).toHaveText('410');
  await expect(page.locator('#marketSarSell')).toHaveText('413');
  const adenUsdResult = await readLocalizedAmount();
  if (Math.abs(adenUsdResult - 3136) > 0.0001) throw new Error('Aden USD→YER conversion must use the buy rate 1,568; received ' + adenUsdResult);
  await page.locator('#currencyFrom').selectOption('YER');
  await page.locator('#currencyTo').selectOption('SAR');
  await page.locator('#currencyAmount').fill('1000');
  const adenSarResult = await readLocalizedAmount();
  if (Math.abs(adenSarResult - (1000 / 413)) > 0.00011) throw new Error('Aden YER→SAR conversion must use the market sell rate 413; received ' + adenSarResult);
  await page.locator('#view-home .home-daily-tools [data-daily-tab="weather"]').click();
  await expect(page.locator('#weatherTemperature')).toHaveText('22°');
  await expect(page.locator('#weatherHigh')).toContainText('29°');
  await expect(page.locator('#weatherLow')).toContainText('16°');
  await expect(page.locator('#weatherRainChance')).toContainText('35%');
  await expect(page.locator('#weatherHumidity')).toContainText('61%');
  await expect(page.locator('#weatherSunrise')).toContainText('06:15');
  await expect(page.locator('#weatherSunset')).toContainText('17:50');
  const responsiveTheme = await page.evaluate(() => {
    const root = document.documentElement;
    const originalTheme = root.dataset.theme;
    const daily = document.querySelector('#view-home .home-daily-tools');
    const dailyTab = daily?.querySelector('.home-daily-tabs');
    const services = document.querySelector('#view-services .ux-services-tabs');
    const admin = document.querySelector('#cloudAdminPanel .ux-admin-tabs');
    root.dataset.theme = 'dark';
    const dark = {
      surface: getComputedStyle(daily).backgroundColor,
      tab: getComputedStyle(dailyTab).backgroundColor
    };
    root.dataset.theme = 'light';
    const light = {
      surface: getComputedStyle(daily).backgroundColor,
      tab: getComputedStyle(dailyTab).backgroundColor
    };
    root.dataset.theme = originalTheme || 'dark';
    const columns = node => {
      if (!node) return 0;
      const template = getComputedStyle(node).gridTemplateColumns.trim();
      if (!template || template === 'none') return 0;
      const countToken = token => {
        if (!token.startsWith('repeat(')) return 1;
        const comma = token.indexOf(',', 7);
        const repeated = Number(token.slice(7, comma).trim());
        return Number.isInteger(repeated) && repeated > 0 ? repeated : 1;
      };
      let depth = 0;
      let token = '';
      let count = 0;
      for (const character of template) {
        if (character.trim() === '' && depth === 0) {
          if (token) { count += countToken(token); token = ''; }
          continue;
        }
        token += character;
        if (character === '(') depth += 1;
        else if (character === ')') depth = Math.max(0, depth - 1);
      }
      if (token) count += countToken(token);
      return count;
    };
    return {
      dark, light,
      serviceColumns: columns(services),
      adminColumns: columns(admin),
      viewport: innerWidth
    };
  });
  if (responsiveTheme.dark.surface !== 'rgba(14, 25, 20, 0.91)' || responsiveTheme.dark.tab !== 'rgb(8, 24, 18)') {
    throw new Error('Dark theme contrast tokens were not applied to the daily card and tab rail: ' + JSON.stringify(responsiveTheme));
  }
  if (responsiveTheme.light.surface !== 'rgb(255, 255, 255)' || responsiveTheme.light.tab !== 'rgb(247, 245, 238)') {
    throw new Error('Light theme contrast tokens were not applied to the daily card and tab rail: ' + JSON.stringify(responsiveTheme));
  }
  if (responsiveTheme.viewport <= 700 && (responsiveTheme.serviceColumns !== 2 || responsiveTheme.adminColumns !== 2)) {
    throw new Error('Mobile service and admin navigation must render as a 2×2 grid: ' + JSON.stringify(responsiveTheme));
  }
  await page.locator('#globalSearchInput').fill('عزلة شباع');
  await page.locator('#globalSearchResults .unified-search-result').first().waitFor({ state: 'visible', timeout: 5000 });
  const firstDistrictResult = page.locator('#globalSearchResults .unified-search-result').first();
  const firstDistrictTitle = await firstDistrictResult.locator('.item-title').innerText();
  if (firstDistrictTitle.trim() !== 'عزلة شباع') throw new Error('Exact district search must place عزلة شباع first; received ' + firstDistrictTitle);
  await expect(firstDistrictResult).toHaveAttribute('data-search-tab', 'heritage');
  const openExactDistrict = firstDistrictResult.locator('button').filter({ hasText: 'عرض العزلة' });
  if (await openExactDistrict.count() !== 1) throw new Error('District result must expose one direct "عرض العزلة" action.');
  await openExactDistrict.click();
  await page.locator('#view-heritage.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#heritageDistrictsContent:not([hidden])').waitFor({ state: 'visible', timeout: 5000 });
  const exactDistrictCard = page.locator('#uzalList [data-explore-id="شباع"]');
  await exactDistrictCard.waitFor({ state: 'visible', timeout: 5000 });
  await page.waitForFunction(() => document.querySelector('#uzalList [data-explore-id="شباع"]')?.classList.contains('navigation-highlight'), { timeout: 5000 });
  if (!await exactDistrictCard.evaluate(node => node.classList.contains('navigation-highlight'))) throw new Error('Direct district navigation must open the districts pane and highlight the exact card.');
  await expect(page.locator('#aiFabWrap')).not.toHaveClass(/is-form-focused/);
  await expect(page.locator('#navigationReturn')).toBeVisible();
  await page.locator('#navigationReturn').click();
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 5000 });
  if (!await page.locator('#navigationReturn').isHidden()) throw new Error('Return-to-origin must hide after restoring the previous page position.');
  await page.locator('#globalSearchInput').fill('');
  await navigateToTab('more');
  await page.locator('#view-more.active').waitFor({ state: 'visible', timeout: 5000 });
  await selectMorePanel('gallery');
  await page.locator('#view-more [data-more-panel="gallery"].active').waitFor({ state: 'visible', timeout: 5000 });

  // Gallery must hide the withdrawn Marwaha image and support a responsive video lightbox.
  await page.locator('#heritageGalleryCount').waitFor({ state: 'visible', timeout: 10000 });
  const galleryCards = page.locator('#heritageGalleryGrid .heritage-gallery-card');
  await page.waitForFunction(() => Number(document.querySelector('#heritageGalleryCount')?.textContent) === 5, { timeout: 10000 });
  if (await galleryCards.count() !== 5) throw new Error('The gallery must show four verified photos and one test video.');
  if (await galleryCards.filter({ hasText: 'نقش مسجد مروحة الأثري' }).count()) throw new Error('The withdrawn Marwaha inscription image card is still visible.');
  const galleryImages=page.locator('#heritageGalleryGrid .heritage-gallery-card img');
  for(let imageIndex=0;imageIndex<await galleryImages.count();imageIndex++){
    const image=galleryImages.nth(imageIndex);
    await image.scrollIntoViewIfNeeded();
    await image.evaluate(node=>node.decode().catch(()=>{}));
  }
  const imageWidths=await galleryImages.evaluateAll(nodes=>nodes.map(node=>({src:node.currentSrc||node.src,naturalWidth:node.naturalWidth,complete:node.complete})));
  if(imageWidths.some(image=>!image.complete||image.naturalWidth===0))throw new Error('A visible gallery image is broken (naturalWidth === 0): '+JSON.stringify(imageWidths));
  const knowledgeLandmarksList = page.locator('#knowledgeLandmarksList');
  const landmarksAccordion = knowledgeLandmarksList.locator('xpath=ancestor::details[1]');
  if (!(await landmarksAccordion.evaluate(node => node.open))) {
    await landmarksAccordion.locator(':scope > summary').click();
  }
  await expect(knowledgeLandmarksList).toBeVisible();
  await expect(knowledgeLandmarksList).toContainText('مسجد مروحة');
  await page.locator('#hubaishGallery [data-gallery-filter="photos"]').click();
  if (await galleryCards.count() !== 4) throw new Error('The Photos filter must show four remaining verified images.');

  // Exercise the actual GLightbox photo path and prove video entries are excluded.
  const photoCard = page.locator('#heritageGalleryGrid .heritage-gallery-card:not(.is-video-card)').first();
  const glightboxReady = await page.evaluate(() => typeof window.GLightbox === 'function');
  if (!glightboxReady) throw new Error('GLightbox did not load for the verified-photo viewer test.');
  await page.evaluate(() => {
    const original = window.GLightbox;
    window.__hubaishOriginalGLightbox = original;
    window.__hubaishGLightboxCalls = [];
    window.GLightbox = options => {
      window.__hubaishGLightboxCalls.push({
        elements: (options.elements || []).map(item => ({
          href: String(item.href || ''),
          type: String(item.type || ''),
          title: String(item.title || '')
        })),
        touchNavigation: options.touchNavigation === true,
        loop: options.loop === true,
        zoomable: options.zoomable === true,
        keyboardNavigation: options.keyboardNavigation === true
      });
      return original(options);
    };
  });
  await photoCard.click();
  await page.locator('.glightbox-container').waitFor({ state: 'visible', timeout: 10000 });
  const glightboxAudit = await page.evaluate(() => window.__hubaishGLightboxCalls?.[0] || null);
  if (!glightboxAudit || glightboxAudit.elements.length !== 4 ||
      glightboxAudit.elements.some(item => item.type !== 'image' || /\.(?:mp4|webm)(?:$|\?)/i.test(item.href)) ||
      !glightboxAudit.touchNavigation || !glightboxAudit.loop ||
      !glightboxAudit.zoomable || !glightboxAudit.keyboardNavigation) {
    throw new Error('GLightbox must receive only the four verified photos with mobile navigation and zoom enabled: ' + JSON.stringify(glightboxAudit));
  }
  await page.keyboard.press('Escape');
  await page.locator('.glightbox-container').waitFor({ state: 'hidden', timeout: 10000 });

  // When the external viewer is unavailable, photos must open in the branded in-app lightbox.
  await page.evaluate(() => { window.GLightbox = undefined; });
  await photoCard.click();
  await page.locator('.heritage-lightbox:not([hidden])').waitFor({ state: 'visible', timeout: 10000 });
  const internalImage = page.locator('.heritage-lightbox-image');
  await expect(internalImage).toBeVisible();
  await expect(page.locator('.heritage-lightbox-watermark')).toBeVisible();
  const internalViewerAudit = await page.evaluate(() => {
    const root = document.documentElement;
    const sheet = document.querySelector('.heritage-lightbox-sheet');
    const image = document.querySelector('.heritage-lightbox-image');
    const previousTheme = root.dataset.theme;
    root.dataset.theme = 'light';
    const lightPageBackground = getComputedStyle(root).getPropertyValue('--bg').trim();
    const lightViewerBackground = getComputedStyle(sheet).backgroundColor;
    root.dataset.theme = 'dark';
    const darkPageBackground = getComputedStyle(root).getPropertyValue('--bg').trim();
    const darkViewerBackground = getComputedStyle(sheet).backgroundColor;
    root.dataset.theme = previousTheme;
    return {
      imageVisible: !!image && !image.hidden,
      imageLoaded: !!image && image.complete && image.naturalWidth > 0,
      title: document.getElementById('heritageLightboxTitle')?.textContent || '',
      source: document.getElementById('heritageLightboxSource')?.href || '',
      lightPageBackground,
      darkPageBackground,
      lightViewerBackground,
      darkViewerBackground
    };
  });
  if (!internalViewerAudit.imageVisible || !internalViewerAudit.imageLoaded ||
      !internalViewerAudit.title || !internalViewerAudit.source.startsWith('https://') ||
      !internalViewerAudit.lightPageBackground || !internalViewerAudit.darkPageBackground ||
      internalViewerAudit.lightPageBackground === internalViewerAudit.darkPageBackground ||
      internalViewerAudit.lightViewerBackground === 'rgba(0, 0, 0, 0)' ||
      internalViewerAudit.darkViewerBackground === 'rgba(0, 0, 0, 0)') {
    throw new Error('The in-app photo fallback must render a sourced, watermarked image while the app light/dark theme tokens switch correctly: ' + JSON.stringify(internalViewerAudit));
  }
  await page.locator('.heritage-lightbox-close').click();
  await page.locator('.heritage-lightbox').waitFor({ state: 'hidden', timeout: 5000 });
  await page.evaluate(() => {
    if (window.__hubaishOriginalGLightbox) window.GLightbox = window.__hubaishOriginalGLightbox;
    delete window.__hubaishOriginalGLightbox;
    delete window.__hubaishGLightboxCalls;
  });

  await page.locator('#hubaishGallery [data-gallery-filter="videos"]').click();
  if (await galleryCards.count() !== 1) throw new Error('The Videos filter must show one isolated test video.');
  const videoCard = page.locator('#heritageGalleryGrid .is-video-card').filter({ hasText: 'فيديو اختبار المعرض' }).first();
  await videoCard.waitFor({ state: 'visible', timeout: 10000 });
  if (!(await videoCard.innerText()).includes('فيديو')) throw new Error('Video cards must show the Arabic video badge.');
  await videoCard.click();
  await page.locator('.heritage-lightbox:not([hidden])').waitFor({ state: 'visible', timeout: 10000 });
  const videoPlayer = page.locator('.heritage-lightbox-video');
  if (!(await videoPlayer.isVisible()) || await videoPlayer.getAttribute('controls') === null ||
      await videoPlayer.getAttribute('playsinline') === null) {
    throw new Error('The responsive video lightbox must expose controls and playsinline.');
  }
  await page.locator('.heritage-lightbox-close').click();
  await page.locator('.heritage-lightbox').waitFor({ state: 'hidden', timeout: 5000 });
  await page.locator('#hubaishGallery [data-gallery-filter="all"]').click();
  if (await galleryCards.count() !== 5) throw new Error('The All filter must restore all gallery media.');

  const knowledgePeopleList = page.locator('#knowledgePeopleList');
  const peopleAccordion = knowledgePeopleList.locator('xpath=ancestor::details[1]');
  if (!(await peopleAccordion.evaluate(node => node.open))) {
    await peopleAccordion.locator(':scope > summary').click();
  }
  await expect(knowledgePeopleList).toBeVisible();
  await expect(knowledgePeopleList).toContainText('صادق محمد محمد الناهي');
  await selectMorePanel('assistant');
  await page.locator('#view-more [data-more-panel="assistant"].active').waitFor({ state: 'visible', timeout: 10000 });
  const assistantButtonState = await page.locator('#openAiBtn').evaluate(node => {
    const rect = node.getBoundingClientRect();
    const chain = [];
    for (let current = node; current && chain.length < 7; current = current.parentElement) {
      const style = getComputedStyle(current);
      const box = current.getBoundingClientRect();
      chain.push({
        tag: current.tagName,
        id: current.id,
        className: String(current.className || ''),
        display: style.display,
        visibility: style.visibility,
        opacity: style.opacity,
        width: Math.round(box.width),
        height: Math.round(box.height)
      });
    }
    return { button: { display: getComputedStyle(node).display, visibility: getComputedStyle(node).visibility, opacity: getComputedStyle(node).opacity, rect: { width: rect.width, height: rect.height } }, chain };
  });
  if (assistantButtonState.button.display === 'none' || assistantButtonState.button.visibility === 'hidden' ||
      assistantButtonState.button.rect.width < 1 || assistantButtonState.button.rect.height < 1) {
    throw new Error('Assistant action inside the active More tab must be visible: ' + JSON.stringify(assistantButtonState));
  }
  await page.locator('#openAiBtn').scrollIntoViewIfNeeded();
  await page.locator('#openAiBtn').click();
  await page.locator('#aiModal.open').waitFor({ state: 'visible', timeout: 10000 });
  await page.evaluate(() => {
    window.__mockSpeechText = 'مدرسة الزواحي';
    class MockSpeechRecognition {
      start() { this.onresult?.({ results: [[{ transcript: window.__mockSpeechText }]] }); this.onend?.(); }
    }
    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: MockSpeechRecognition });
    Object.defineProperty(window, 'webkitSpeechRecognition', { configurable: true, value: undefined });
  });
  const directSchoolSearch = await page.evaluate(() => ({
    normalized: window.HubaishSearch?.query?.('مدرسة الزواحي') || '',
    results: (window.HubaishKnowledge?.search?.('مدرسة الزواحي') || []).map(item => item.title),
    allRecords: (window.HubaishKnowledge?.allRecords?.() || []).filter(item => String(item.title || '').includes('الزواحي')).map(item => item.title)
  }));
  if (!directSchoolSearch.results.some(title => title.includes('الزواحي'))) {
    throw new Error('Knowledge search did not resolve the named Hubaish school before voice submission: ' + JSON.stringify(directSchoolSearch));
  }
  await page.locator('#aiMicBtn').click();
  const assistantReply = page.locator('#aiChatLog .chat-msg.assistant').last();
  await assistantReply.waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForFunction(() => [...document.querySelectorAll('#aiChatLog .assistant-action-row button')].some(button => button.textContent?.includes('مدرسة الزواحي')), { timeout: 10000 }).catch(async error => {
    const diagnostic = await page.evaluate(() => ({
      lastAssistant: document.querySelector('#aiChatLog .chat-msg.assistant:last-of-type')?.textContent || '',
      rows: [...document.querySelectorAll('#aiChatLog .assistant-action-row button')].map(button => button.textContent),
      input: document.querySelector('#aiInput')?.value || '',
      query: window.HubaishSearch?.query?.('مدرسة الزواحي') || '',
      knowledge: (window.HubaishKnowledge?.search?.('مدرسة الزواحي') || []).map(item => item.title)
    }));
    throw new Error('Voice assistant did not expose a school card action: ' + JSON.stringify(diagnostic) + ' (' + error.message + ')');
  });
  const assistantReplyText = await assistantReply.innerText();
  if (!assistantReplyText.includes('الزواحي')) throw new Error('Voice recognition did not auto-submit the Zawahi query to the assistant.');
  const actionChip = page.locator('#aiChatLog .assistant-action-row button').filter({ hasText: 'مدرسة الزواحي' }).first();
  await actionChip.click();
  await page.locator('#view-places.active').waitFor({state:'visible',timeout:5000});
  await page.locator('#placesList .navigation-highlight, #knowledgePublicPlacesList .navigation-highlight').waitFor({state:'visible',timeout:5000});
  await page.locator('#navigationReturn').click();
  await page.locator('#view-more.active').waitFor({state:'visible',timeout:5000});
  await page.locator('#aiModal.open').waitFor({state:'visible',timeout:5000});

  // Exercise the four explicit Smart Intent chips and their direct entity actions.
  for(const prompt of ['كم عدد عزل حبيش؟','اقترح جولة من المعالم المنشورة','ما الحصون الموثقة؟','ماذا نعرف عن تاريخ حبيش؟']){
    const chip=page.locator('#aiSuggestions [data-ai-question="'+prompt+'"]');
    if(await chip.count()!==1)throw new Error('Missing Smart Intent chip: '+prompt);
    await chip.click();
    const reply=page.locator('#aiChatLog .chat-msg.assistant').last();
    await reply.waitFor({state:'visible',timeout:8000});
    const replyText=await reply.innerText();
    const actionRow=page.locator('#aiChatLog .assistant-action-row').last();
    if(prompt==='كم عدد عزل حبيش؟'){
      if(!replyText.includes('مديرية حبيش')||!replyText.includes('22 عزلة')||await actionRow.locator('button').count()!==22)throw new Error('District count chip failed its 22-item answer and direct action coverage.');
      await actionRow.locator('button').filter({hasText:'شباع'}).click();
      await page.locator('#view-uzal.active').waitFor({state:'visible',timeout:5000});
      const assistantDistrict=page.locator('#uzalList [data-explore-id="شباع"]');
      await assistantDistrict.waitFor({state:'visible',timeout:5000});
      await page.waitForFunction(() => document.querySelector('#uzalList [data-explore-id="شباع"]')?.classList.contains('navigation-highlight'), {timeout:5000});
      if(!await assistantDistrict.evaluate(node=>node.classList.contains('navigation-highlight')))throw new Error('Assistant district action must highlight the exact selected district card.');
      await page.locator('#navigationReturn').click();
      await page.locator('#view-more.active').waitFor({state:'visible',timeout:5000});
      await page.locator('#aiModal.open').waitFor({state:'visible',timeout:5000});
    }else if(prompt==='اقترح جولة من المعالم المنشورة'){
      for(const name of ['مصنعة وحاظة','قلعة خدد','بين الدور','الزواحي'])if(!replyText.includes(name))throw new Error('Published heritage tour is missing '+name);
      if(await actionRow.locator('button').count()!==4)throw new Error('Published heritage tour must provide four direct record actions.');
      await actionRow.locator('button').first().click();
      await page.locator('#view-places.active').waitFor({state:'visible',timeout:5000});
      await page.locator('#placesList .navigation-highlight, #knowledgePublicPlacesList .navigation-highlight').waitFor({state:'visible',timeout:5000});
      await page.locator('#navigationReturn').click();
      await page.locator('#view-more.active').waitFor({state:'visible',timeout:5000});
      await page.locator('#aiModal.open').waitFor({state:'visible',timeout:5000});
    }else if(prompt==='ما الحصون الموثقة؟'){
      if(!replyText.includes('مصنعة وحاظة')||!replyText.includes('شباع')||!replyText.includes('قلعة خدد'))throw new Error('Verified-fort answer is missing its mapped record or geographic caveat.');
    }else{
      if(!replyText.includes('تاريخ حبيش')&&!replyText.includes('محطات'))throw new Error('District history intent did not return a sourced history summary.');
    }
  }
  await page.evaluate(() => { window.__mockSpeechText = 'افتح بوابة المشرفين'; });
  await page.locator('#aiMicBtn').click();
  await page.locator('#aiModal').waitFor({ state: 'hidden', timeout: 5000 });
  await page.locator('#view-more.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#view-more [data-more-panel="admin"].active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#cloudAdminCard').waitFor({ state: 'visible', timeout: 5000 });
  if (await page.locator('#workerLoginForm').count() !== 1) throw new Error('Voice navigation to the admin portal must not bypass its login.');
  await page.waitForFunction(() => document.querySelector('#workerHealthStatus')?.textContent?.includes('متصل بسحابة دليل حبيش'), { timeout: 8000 });
  await page.locator('#workerHealthRefresh').click();
  await page.waitForFunction(() => document.querySelector('#workerHealthStatus')?.textContent?.includes('متصل بسحابة دليل حبيش'), { timeout: 8000 });
  await selectMorePanel('assistant');
  await page.locator('#view-more [data-more-panel="assistant"].active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#openAiBtn').click();
  await page.locator('#aiModal.open').waitFor({ state: 'visible', timeout: 5000 });
  await page.evaluate(() => {
    Object.defineProperty(window, 'SpeechRecognition', { configurable: true, value: undefined });
    Object.defineProperty(window, 'webkitSpeechRecognition', { configurable: true, value: undefined });
  });
  await page.locator('#aiMicBtn').click();
  if (!(await page.locator('#toast').innerText()).includes('غير متاح في هذا المتصفح')) {
    throw new Error('Unavailable speech recognition must show a helpful WebView message instead of failing.');
  }
  await page.locator('#aiInput').fill('مدرسة الزواحي');
  await page.locator('#aiForm button[type="submit"]').click();
  const fallbackReply = page.locator('#aiChatLog .chat-msg.assistant').last();
  await fallbackReply.waitFor({ state: 'visible', timeout: 10000 });
  if (!(await fallbackReply.innerText()).includes('الزواحي')) throw new Error('The local assistant did not answer the Zawahi school query.');
  await page.locator('#aiModal [data-close="aiModal"]').click();
  await page.locator('#aiModal').waitFor({ state: 'hidden', timeout: 5000 });

  if (await page.locator('#knowledgeArchiveList .knowledge-card-title').filter({ hasText: 'النقش الخشبي في مسجد مروحة' }).count()) {
    throw new Error('The withdrawn Marwaha wood-inscription archive card must not appear.');
  }
  if (await page.locator('#knowledgeArchiveList a[href*="1183-wood-inscription"]').count()) {
    throw new Error('A raw Marwaha image link is exposed outside the protected viewer.');
  }
  const remainingArchiveButtons = page.locator('#knowledgeArchiveList .archive-open');
  if (await remainingArchiveButtons.count()) {
    await remainingArchiveButtons.first().click();
    await page.locator('.archive-viewer').waitFor({ state: 'visible', timeout: 10000 });
    await page.locator('.archive-viewer-head button').click();
    await page.locator('.archive-viewer').waitFor({ state: 'detached', timeout: 5000 });
  }


  // Exercise four fast modal submissions from the community service tab. Requests are mocked.
  await navigateToTab('services');
  await page.locator('#view-services.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#view-services .ux-services-tabs [data-ux-tab="community"]').click();
  await page.locator('#view-services [data-ux-panel="community"] #communityContributePanel').waitFor({ state: 'visible', timeout: 5000 });
  const modalForms = [
    { selector: '#landmarkContributionForm', type: 'landmark' },
    { selector: '#figureContributionForm', type: 'figure' },
    { selector: '#photoContributionForm', type: 'photo' },
    { selector: '#initiativeContributionForm', type: 'initiative' }
  ];
  const qaPhotoPath = resolve(root, 'www/icons/icon-192.png');
  for (const test of modalForms) {
    await page.locator('#view-services [data-ux-panel="community"] [data-contribution-open="' + test.type + '"]').click();
    const form = page.locator(test.selector);
    await form.waitFor({ state: 'visible', timeout: 5000 });
    await form.locator('[name="name"]').fill('اختبار آلي');
    await form.locator('[name="title"]').fill('سجل اختبار آلي');
    await form.locator('[name="body"]').fill('محتوى اصطناعي لفحص النموذج فقط، ولا يمثل حقيقة منشورة.');
    if (await form.locator('[name="location"]').count()) await form.locator('[name="location"]').fill('ربع ظلمة');
    if (await form.locator('[name="source"]').count()) await form.locator('[name="source"]').fill('QA synthetic source');
    if (test.type === 'photo') {
      await form.locator('[name="mediaType"]').selectOption('photo');
      await form.locator('[name="landmarkName"]').fill('مسجد الاختبار');
      await form.locator('input[type="file"]').setInputFiles(qaPhotoPath);
    }
    await setRequiredConsent(form.locator('[name="publishConsent"]'));
    const submissionPath = test.type === 'photo'
      ? '/public/photo-submissions'
      : '/public/community-submissions';
    const submissionCooldownRemaining = await page.evaluate(pathname => {
      const key = 'hubaish.submit-cooldown.v1:' + pathname;
      const lastSent = Number(localStorage.getItem(key)) || 0;
      return Math.max(0, 4000 - (Date.now() - lastSent) + 100);
    }, submissionPath);
    if (submissionCooldownRemaining > 0) {
      await page.waitForTimeout(submissionCooldownRemaining);
    }
    const submitButton = form.locator('button[type="submit"]');
    const submitState = await submitButton.evaluate(button => {
      const rect = button.getBoundingClientRect();
      const style = getComputedStyle(button);
      return {
        visible: rect.width > 0 && rect.height > 0 && style.display !== 'none' &&
          style.visibility !== 'hidden' && Number(style.opacity) > 0,
        disabled: button.disabled,
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      };
    });
    if (!submitState.visible || submitState.disabled) {
      throw new Error('Community submit button is not ready for ' + test.type + ': ' + JSON.stringify(submitState));
    }
    await form.evaluate(formElement => {
      const submitter = formElement.querySelector('button[type="submit"]');
      formElement.requestSubmit(submitter);
    });
    await page.waitForFunction(selector =>
      ((document.querySelector(selector)?.querySelector('p[aria-live="polite"]')?.textContent || '').includes('وصلت مساهمتك') || (document.querySelector(selector)?.querySelector('p[aria-live="polite"]')?.textContent || '').includes('وصل طلبك')),
      test.selector, { timeout: 15000 }).catch(async error => {
        const diagnostic = await page.evaluate(selector => {
          const form = document.querySelector(selector);
          return {
            note: form?.querySelector('p[aria-live="polite"]')?.textContent || '',
            toast: document.querySelector('#toast')?.textContent || '',
            modalOpen: document.querySelector('#contributionModal')?.classList.contains('open') === true,
            formVisible: !!form && getComputedStyle(form).display !== 'none',
            formValid: form?.checkValidity() ?? false,
            submitDisabled: form?.querySelector('button[type="submit"]')?.disabled ?? null,
            invalidFields: [...(form?.querySelectorAll('input,select,textarea') || [])]
              .filter(field => !field.checkValidity())
              .map(field => ({
                name: field.name,
                type: field.type,
                value: field.type === 'file' ? (field.files?.[0]?.name || '') : String(field.value || ''),
                required: field.required,
                message: field.validationMessage,
                hidden: Boolean(field.closest('[hidden]'))
              })),
            fileName: form?.querySelector('input[name="attachment"]')?.files?.[0]?.name || ''
          };
        }, test.selector);
        throw new Error('Contribution submission failed for ' + test.type + ': ' +
          JSON.stringify({ ...diagnostic, mockedSubmissionCount: mockedSubmissions.length }) +
          ' (' + error.message + ')');
      });
    await page.locator('#contributionModalClose').click();
    await page.locator('#contributionModal').waitFor({ state: 'hidden', timeout: 5000 });
  }
  await navigateToTab('services');
  await page.locator('#view-services.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#view-services .ux-services-tabs [data-ux-tab="community"]').click();
  await page.locator('#view-services [data-ux-panel="community"] [data-contribution-open="photo"]').click();
  const visitorVideoForm = page.locator('#photoContributionForm');
  await visitorVideoForm.waitFor({ state: 'visible', timeout: 5000 });
  await visitorVideoForm.locator('[name="mediaType"]').selectOption('photo');
  await visitorVideoForm.locator('[name="name"]').fill('اختبار آلي');
  await visitorVideoForm.locator('[name="title"]').fill('فيديو اختبار الزوار');
  await visitorVideoForm.locator('[name="landmarkName"]').fill('مسجد الاختبار');
  await visitorVideoForm.locator('[name="location"]').fill('ربع ظلمة');
  await visitorVideoForm.locator('[name="body"]').fill('فيديو اصطناعي لا يمثل حقيقة منشورة.');
  await visitorVideoForm.locator('input[name="attachment"]').setInputFiles({
    name: 'hubaish-runtime-video.mp4',
    mimeType: 'video/mp4',
    buffer: Buffer.from('synthetic-video-upload-for-runtime-test')
  });
  await visitorVideoForm.locator('[name="videoUrl"]').fill('');
  await visitorVideoForm.locator('p[aria-live="polite"]').evaluate(node => { node.textContent = ''; });
  await setRequiredConsent(visitorVideoForm.locator('[name="publishConsent"]'));
  await visitorVideoForm.locator('button[type="submit"]').click();
  await page.waitForFunction(() => {
    const note = document.querySelector('#photoContributionForm p[aria-live="polite"]')?.textContent || '';
    return note.includes('وصل طلبك') || note.includes('وصلت مساهمتك');
  }, { timeout: 10000 });
  await page.locator('#contributionModalClose').click();
  await page.locator('#contributionModal').waitFor({ state: 'hidden', timeout: 5000 });
  await navigateToTab('more');
  await page.locator('#view-more.active').waitFor({ state: 'visible', timeout: 5000 });
  await selectMorePanel('contribute');
  await page.locator('#view-more [data-more-panel="contribute"].active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('.more-legacy-forms').waitFor({ state: 'visible', timeout: 5000 });
  if (!(await page.locator('.more-legacy-forms').evaluate(node => node.open))) await page.locator('.more-legacy-forms > summary').click();
  const legacyForms = [
    { selector: '#authorSubmissionForm', type: 'author' },
    { selector: '#familyCvForm', type: 'family' },
    { selector: '#archiveSubmissionForm', type: 'archive' }
  ];
  for (const test of legacyForms) {
    const form = page.locator(test.selector);
    await form.locator('[name="name"]').fill('اختبار آلي');
    await form.locator('[name="title"]').fill('سجل اختبار آلي');
    await form.locator('[name="body"]').fill('محتوى اصطناعي لفحص النموذج فقط، ولا يمثل حقيقة منشورة.');
    if (await form.locator('[name="source"]').count()) await form.locator('[name="source"]').fill('QA synthetic record');
    if (await form.locator('[name="contact"]').count()) await form.locator('[name="contact"]').fill('000000000');
    if (test.type === 'archive') await form.locator('[name="ownerName"]').fill('صاحب وثيقة الاختبار');
    if (test.type === 'marketplace') await form.locator('[name="marketCategory"]').selectOption('service');
    const consentInput = form.locator('[name="publishConsent"]');
    if (!(await consentInput.isChecked())) {
      await consentInput.check({ force: true });
    }
    if (!(await consentInput.isChecked())) {
      throw new Error('The visible publish-consent label did not toggle the checkbox for ' + test.type + '.');
    }
    const submissionCooldownRemaining = await page.evaluate(() => {
      const key = 'hubaish.submit-cooldown.v1:/public/community-submissions';
      const lastSent = Number(localStorage.getItem(key)) || 0;
      return Math.max(0, 4000 - (Date.now() - lastSent) + 100);
    });
    if (submissionCooldownRemaining > 0) {
      await page.waitForTimeout(submissionCooldownRemaining);
    }
    const submitButton = form.locator('button[type="submit"]');
    await page.evaluate(() => window.scrollTo({ left: 0, top: window.scrollY, behavior: 'instant' }));
    await submitButton.evaluate(node => node.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
    await page.waitForTimeout(120);
    const submitHitTest = await submitButton.evaluate((node, expectedViewport) => {
      const rect = node.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const inViewport = x >= 0 && x < window.innerWidth && y >= 0 && y < window.innerHeight;
      const top = inViewport ? document.elementFromPoint(x, y) : null;
      const describe = element => {
        if (!element) return null;
        const style = getComputedStyle(element);
        const box = element.getBoundingClientRect();
        return {
          tag: element.tagName,
          id: element.id || '',
          className: typeof element.className === 'string' ? element.className : '',
          pointerEvents: style.pointerEvents,
          visibility: style.visibility,
          display: style.display,
          position: style.position,
          zIndex: style.zIndex,
          opacity: style.opacity,
          rect: { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) }
        };
      };
      const stack = inViewport ? document.elementsFromPoint(x, y) : [];
      const ancestors = [];
      for (let current = top; current && ancestors.length < 12; current = current.parentElement) ancestors.push(describe(current));
      const overlays = [...document.querySelectorAll('.modal-backdrop,.archive-viewer,.app-splash,.ai-fab-wrap,.bottom-nav,.topbar')]
        .map(describe)
        .filter(item => item && item.display !== 'none' && item.visibility !== 'hidden' && Number(item.opacity) > 0.01);
      return {
        viewport: { width: innerWidth, height: innerHeight, clientWidth: document.documentElement.clientWidth, clientHeight: document.documentElement.clientHeight, screenWidth: screen.width, screenHeight: screen.height, devicePixelRatio, visualWidth: visualViewport?.width ?? null, visualHeight: visualViewport?.height ?? null, visualScale: visualViewport?.scale ?? null, expected: expectedViewport || null },
        scroll: { x: scrollX, y: scrollY },
        buttonRect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, top: rect.top, bottom: rect.bottom },
        inViewport,
        buttonPointerEvents: getComputedStyle(node).pointerEvents,
        root: { htmlPointerEvents: getComputedStyle(document.documentElement).pointerEvents, bodyPointerEvents: getComputedStyle(document.body).pointerEvents },
        topHit: describe(top),
        topHitIsButton: top === node || (top && node.contains(top)),
        stack: stack.slice(0, 14).map(describe),
        ancestors,
        activeView: document.querySelector('.view-section.active')?.id || '',
        activeMorePanel: document.querySelector('#view-more [data-more-panel].active')?.getAttribute('data-more-panel') || '',
        openLegacyDisclosure: document.querySelector('.more-legacy-forms')?.open === true,
        overlays
      };
    }, page.viewportSize());
    console.log('COMMUNITY_FORM_SUBMIT_HIT_TEST ' + JSON.stringify(submitHitTest));
    const submitResult = await submitButton.evaluate(node => {
      const form = node.form;
      if (!form) return { submitted: false, reason: 'submit button is not associated with a form' };
      const consent = form.querySelector('[name="publishConsent"]');
      if (!consent?.checked) return { submitted: false, reason: 'publish consent is not checked' };
      if (!form.checkValidity()) {
        form.reportValidity();
        return { submitted: false, reason: 'native form constraint validation failed' };
      }
      form.requestSubmit(node);
      return { submitted: true, valid: true, consentChecked: true };
    });
    if (!submitResult.submitted || !submitResult.valid || !submitResult.consentChecked) {
      throw new Error('Community form was not submitted through the native validated submit path: ' + JSON.stringify(submitResult));
    }
    await page.waitForFunction(selector => {
      const form = document.querySelector(selector);
      return Boolean(form?.querySelector('p[aria-live="polite"]')?.textContent?.trim());
    }, test.selector, { timeout: 10000 }).catch(() => null);
    const submissionFeedback = await form.locator('p[aria-live="polite"]').innerText().catch(() => '');
    const submissionDebug = await page.evaluate(selector => {
      const form = document.querySelector(selector);
      return {
        note: form?.querySelector('p[aria-live="polite"]')?.textContent || '',
        formValid: form?.checkValidity() ?? false,
        consentChecked: form?.querySelector('[name="publishConsent"]')?.checked ?? false,
        submitDisabled: form?.querySelector('button[type="submit"]')?.disabled ?? null,
        cloudReady: typeof window.HubaishCloud?.submitCommunitySubmission === 'function',
        apiClientReady: typeof window.HubaishApi?.fetchJSON === 'function',
        currentUrl: location.href
      };
    }, test.selector);
    const lastMockedSubmission = mockedSubmissions[mockedSubmissions.length - 1] || null;
    if (!submissionFeedback.includes('وصل طلبك') && !submissionFeedback.includes('تم نشر الإعلان بعد فحص الحماية')) {
      throw new Error('Community submission did not return the expected review confirmation for ' + test.type + ': ' +
        JSON.stringify({ ...submissionDebug, mockedSubmissionCount: mockedSubmissions.length, lastMockedSubmission }));
    }
  }
  const submittedTypes = mockedSubmissions.map(item => item.type).sort();
  const expectedTypes = ['archive','author','family','figure','initiative','landmark','service'];
  if (mockedSubmissions.length !== 7 || JSON.stringify(submittedTypes) !== JSON.stringify(expectedTypes)) {
    throw new Error('Community review submissions must remain queued until moderator approval: ' + JSON.stringify(submittedTypes));
  }
  const photoPayload=mockedVisitorMedia.find(item=>item.mediaType==='photo');
  if(!photoPayload?.attachment?.dataUrl?.startsWith('data:image/webp;base64,')||
     !photoPayload.location||!photoPayload.source||photoPayload.license!=='CC BY 4.0'||photoPayload.publishConsent!==true) {
    throw new Error('Visitor photo intake must send a watermarked WebP, source, location and explicit rights consent.');
  }
  const videoPayload=mockedVisitorMedia.find(item=>item.mediaType==='video');
  if(!videoPayload||videoPayload.mediaType!=='video'||videoPayload.videoUrl!==''||!videoPayload.attachment?.dataUrl?.startsWith('data:video/mp4;base64,')||videoPayload.license!=='CC BY 4.0'||videoPayload.publishConsent!==true) {
    throw new Error('Visitor video file intake must send the original MP4 bytes without image canvas compression and include rights consent.');
  }

  // Verify the actual dynamically injected gallery visitor form, not only the secondary contribution modal.
  await navigateToTab('more');
  await page.locator('#view-more.active').waitFor({ state: 'visible', timeout: 5000 });
  await selectMorePanel('gallery');
  const galleryVisitor = page.locator('#hubaishGallery [data-visitor-form]');
  await expect(galleryVisitor).toHaveCount(1);
  await galleryVisitor.locator('summary').click();
  await expect(galleryVisitor.locator('summary')).toContainText('أضف صورتك أو فيديوك من حبيش');
  await expect(galleryVisitor).toContainText('ارفع صورة أو فيديو تملك حقوقه أو لديك إذن بنشره. سيضغط التطبيق الصور تلقائياً قبل الإرسال.');
  await expect(galleryVisitor).toContainText('أملك الصورة أو الفيديو أو أملك إذناً بنشره، وأوافق على نشره برخصة CC BY 4.0 مع ذكر اسمي.');
  const galleryVisitorForm = galleryVisitor.locator('form.visitor-photo-form');
  const galleryVisitorFile = galleryVisitorForm.locator('input[type="file"]');
  await expect(galleryVisitorFile).toHaveAttribute('accept', 'image/*,video/*');
  await galleryVisitorForm.locator('input').nth(0).fill('فيديو الاختبار العام');
  await galleryVisitorForm.locator('select').selectOption({ label: 'حصن صهبان' });
  await galleryVisitorForm.locator('input').nth(1).fill('اختبار آلي');
  await galleryVisitorFile.setInputFiles({
    name: 'hubaish-public-gallery-video.mp4',
    mimeType: 'video/mp4',
    buffer: Buffer.from('synthetic-public-gallery-video-upload')
  });
  await setRequiredConsent(galleryVisitorForm.locator('input[type="checkbox"]'));
  await submitValidatedForm(galleryVisitorForm, 'input[type="checkbox"]');
  await expect(galleryVisitorForm.locator('p[aria-live="polite"]')).toContainText('وصلت الوسائط', { timeout: 10000 });
  const galleryVideoPayload = mockedVisitorMedia.find(item => item.title === 'فيديو الاختبار العام');
  if (!galleryVideoPayload || galleryVideoPayload.mediaType !== 'video' ||
      galleryVideoPayload.license !== 'CC BY 4.0' ||
      !galleryVideoPayload.attachment?.dataUrl?.startsWith('data:video/mp4;base64,')) {
    throw new Error('The public gallery intake must upload original MP4 bytes as video media with explicit CC BY 4.0 attribution.');
  }

  // Chrome mobile + RTL can report a synthetic 10,000px root scrollWidth when fixed bottom navigation is sized to its layout viewport.
  // body.scrollWidth tracks actual in-flow page content; root scrollWidth remains in the diagnostic payload for visibility.
  // Check zero horizontal overflow across all major views and target widths.
  const layouts = [];
  for (const theme of ['dark','light']) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    for (const width of [360, 375, 390, 414, 600, 768, 820, 1024, 1440]) {
      await page.setViewportSize({ width, height: width < 500 ? 800 : 900 });
      for (const tab of ['home', 'heritage', 'market', 'services', 'more']) {
        await navigateToTab('' + tab + '');
        await page.locator('#view-' + tab + '.active').waitFor({ state: 'visible', timeout: 10000 });
        const size = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
          body: document.body.scrollWidth
        }));
        const overflow = size.body - size.viewport;
        layouts.push({ width, theme, tab, overflowPx: overflow });
        if (overflow > 0) {
          const diagnostic = await page.evaluate(() => {
            const viewport = document.documentElement.clientWidth;
            const describe = element => {
              const rect = element.getBoundingClientRect();
              const style = getComputedStyle(element);
              return {
                tag: element.tagName,
                id: element.id || '',
                className: typeof element.className === 'string' ? element.className : '',
                left: Math.round(rect.left),
                right: Math.round(rect.right),
                width: Math.round(rect.width),
                scrollWidth: element.scrollWidth,
                clientWidth: element.clientWidth,
                position: style.position,
                transform: style.transform,
                overflowX: style.overflowX,
                whiteSpace: style.whiteSpace
              };
            };
            const candidates = [...document.querySelectorAll('body *')]
              .map(describe)
              .filter(item => item.width > viewport + 1 || item.right > viewport + 1 || item.left < -1)
              .sort((left, right) => Math.max(right.width, right.right) - Math.max(left.width, left.right))
              .slice(0, 24);
            return {
              viewport,
              documentWidth: document.documentElement.scrollWidth,
              bodyWidth: document.body.scrollWidth,
              innerWidth,
              outerWidth,
              scrollX,
              visualViewport: visualViewport ? {
                width: visualViewport.width,
                offsetLeft: visualViewport.offsetLeft,
                pageLeft: visualViewport.pageLeft,
                scale: visualViewport.scale
              } : null,
              candidates
            };
          });
          throw new Error('Horizontal overflow ' + overflow + 'px at viewport ' + width + 'px in ' + theme + '/' + tab + '. ' + JSON.stringify(diagnostic));
        }
        if (tab === 'more') {
          await selectMorePanel('gallery');
          await page.locator('#view-more [data-more-panel="gallery"].active').waitFor({ state: 'visible', timeout: 10000 });
          const servicesSize = await page.evaluate(() => ({
            viewport: document.documentElement.clientWidth,
            document: document.documentElement.scrollWidth,
            body: document.body.scrollWidth
          }));
          const servicesOverflow = servicesSize.body - servicesSize.viewport;
          layouts.push({ width, theme, tab: 'more/gallery', overflowPx: servicesOverflow });
          if (servicesOverflow > 0) {
            const offenders = await page.evaluate(() => Array.from(document.querySelectorAll('body *')).map(element => {
              const rect = element.getBoundingClientRect();
              const style = getComputedStyle(element);
              return { tag: element.tagName, id: element.id, className: typeof element.className === 'string' ? element.className : '', left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width), overflowX: style.overflowX };
            }).filter(item => item.right > document.documentElement.clientWidth + 1 && item.width > 0).sort((left, right) => right.right - left.right).slice(0, 12));
            throw new Error('Horizontal overflow ' + servicesOverflow + 'px in services at viewport ' + width + 'px in ' + theme + '. Offending elements: ' + JSON.stringify(offenders));
          }
        }
      }
    }
  }
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  const lightAudit = await page.evaluate(() => {
    const host=document.querySelector('#hubaishServicesList');
    const sample=document.createElement('article');
    sample.className='service-card';
    const heading=document.createElement('h4');heading.className='service-card-title';heading.textContent='بطاقة اختبار تباين';
    const body=document.createElement('p');body.className='service-card-body';body.textContent='نص اختبار التباين في بطاقة الخدمات.';
    sample.append(heading,body);
    host?.append(sample);
    const selectors = ['.story-card','.hero-shortcut','.knowledge-header','.knowledge-submission-panel','.ha-record-card','#hubaishServicesList .service-card:last-child'];
    const parse = value => {
      const match = String(value).match(/rgba?\(([^)]+)\)/);
      if (!match) return null;
      const values = match[1].split(',').map(Number);
      return values.slice(0,3);
    };
    const luminance = rgb => {
      const linear = rgb.map(channel => {
        const value = channel / 255;
        return value <= .04045 ? value / 12.92 : Math.pow((value + .055) / 1.055, 2.4);
      });
      return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
    };
    return selectors.map(selector => {
      const element=document.querySelector(selector);
      if(!element)return {selector,missing:true};
      const style=getComputedStyle(element);
      const bg=parse(style.backgroundColor),fg=parse(style.color);
      const ratio=bg&&fg?(Math.max(luminance(bg),luminance(fg))+.05)/(Math.min(luminance(bg),luminance(fg))+.05):null;
      return {selector,background:style.backgroundColor,color:style.color,letterSpacing:style.letterSpacing,ratio};
    });
  });
  const serviceTextAudit=await page.evaluate(()=>{
    const card=document.querySelector('#hubaishServicesList .service-card:last-child');
    if(!card)return {missing:true};
    const bg=getComputedStyle(card).backgroundColor;
    const fg=getComputedStyle(card.querySelector('.service-card-body')).color;
    const parse=value=>{const match=String(value).match(/rgba?\(([^)]+)\)/);return match?match[1].split(',').map(Number).slice(0,3):null;};
    const lum=rgb=>{const values=rgb.map(channel=>{const value=channel/255;return value<=.04045?value/12.92:Math.pow((value+.055)/1.055,2.4)});return .2126*values[0]+.7152*values[1]+.0722*values[2]};
    const a=parse(bg),b=parse(fg);
    return {background:bg,color:fg,ratio:a&&b?(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05):null};
  });
  await page.locator('#hubaishServicesList .service-card:last-child').evaluate(node=>node.remove());
  if(serviceTextAudit.missing||serviceTextAudit.ratio!==null&&serviceTextAudit.ratio<4.5)throw new Error('Service card text must meet WCAG AA in light mode: '+JSON.stringify(serviceTextAudit));
  const missingLightSelectors=lightAudit.filter(item=>item.missing);
  if(missingLightSelectors.length)throw new Error('Light theme has no visible representative card for: '+JSON.stringify(missingLightSelectors));
  const failingContrast=lightAudit.filter(item=>item.ratio!==null&&item.ratio<4.5);
  if(failingContrast.length)throw new Error('Light theme card text falls below WCAG AA contrast: '+JSON.stringify(failingContrast));
  const darkCardText=lightAudit.filter(item=>!item.missing).some(item=>item.background==='rgb(20, 40, 31)'||item.background==='rgb(9, 21, 16)');
  if(darkCardText)throw new Error('A card retains a fixed dark surface in Light Mode: '+JSON.stringify(lightAudit));
  const rtlHeading=await page.locator('#view-more .section-title').first().evaluate(async node=>{
    document.documentElement.setAttribute('dir','rtl');
    node.style.setProperty('transition-property','none','important');
    node.style.setProperty('transition-duration','0s','important');
    node.style.setProperty('transition-delay','0s','important');
    node.style.setProperty('animation-name','none','important');
    node.style.setProperty('animation-duration','0s','important');
    node.style.setProperty('animation-delay','0s','important');
    for(const animation of document.getAnimations({subtree:true})){
      const effect=animation.effect;
      const target=effect&&typeof effect.getKeyframes==='function'?effect.target:null;
      if(target===node)animation.cancel();
    }
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const style=getComputedStyle(node);
    const matchingRules=[];
    for(const sheet of Array.from(document.styleSheets)){
      let rules=[];
      try{rules=Array.from(sheet.cssRules||[])}catch{continue}
      for(const rule of rules){
        if(!rule.selectorText||!rule.style)continue;
        let matches=false;
        try{matches=node.matches(rule.selectorText)}catch{continue}
        if(!matches)continue;
        const letter=rule.style.getPropertyValue('letter-spacing');
        const features=rule.style.getPropertyValue('font-feature-settings');
        if(letter||features)matchingRules.push({
          selector:rule.selectorText,
          letterSpacing:letter,
          letterPriority:rule.style.getPropertyPriority('letter-spacing'),
          fontFeatures:features,
          href:sheet.href||'inline'
        });
      }
    }
    return {
      letterSpacing:style.letterSpacing,
      fontFeatures:style.fontFeatureSettings,
      inlineStyle:node.getAttribute('style')||'',
      documentDirection:document.documentElement.dir,
      nodeDirection:style.direction,
      exactRtlSelectorMatches:node.matches('html[dir=rtl] #view-more .section-title'),
      matchingRules,
      remainingTransitions:node.getAnimations().map(animation=>animation.playState)
    };
  });
  const explicitZeroSpacingRule=rtlHeading.matchingRules.some(rule=>
    String(rule.letterSpacing).trim()==='0px'&&
    rule.letterPriority==='important'&&
    String(rule.fontFeatures).includes('liga')
  );
  // Blink serializes an explicit zero letter-spacing computed value as "normal".
  if(!['0px','normal'].includes(rtlHeading.letterSpacing)||
    !String(rtlHeading.fontFeatures).includes('liga')||
    !explicitZeroSpacingRule){
    throw new Error('Arabic heading shaping rules are not applied: '+JSON.stringify(rtlHeading));
  }
  const fabAudit=await page.evaluate(()=>{
    const wrapper=document.getElementById('aiFabWrap'),back=document.getElementById('navigationReturn');
    if(back)back.hidden=false;
    const wrapperStyle=wrapper?getComputedStyle(wrapper):null;
    const backStyle=back?getComputedStyle(back):null;
    const backRect=back?.getBoundingClientRect();
    wrapper?.classList.add('is-form-focused');
    const focusedWrapperStyle=wrapper?getComputedStyle(wrapper):null;
    const focusedBackStyle=back?getComputedStyle(back):null;
    const returnVisibleDuringFormFocus=!!back&&!back.hidden&&
      focusedBackStyle?.display!=='none'&&focusedBackStyle?.visibility!=='hidden'&&Number(focusedBackStyle?.opacity||1)>.95;
    const assistantHiddenDuringFormFocus=!!wrapper&&
      (focusedWrapperStyle?.visibility==='hidden'||Number(focusedWrapperStyle?.opacity||1)<.01);
    wrapper?.classList.remove('is-form-focused');
    return {
      exists:!!wrapper,
      hasReturn:!!back,
      returnParentTag:back?.parentElement?.tagName||null,
      returnPosition:backStyle?.position||null,
      returnRight:backStyle?.right||null,
      returnBottom:backStyle?.bottom||null,
      returnRect:backRect?{left:Math.round(backRect.left),right:Math.round(backRect.right),top:Math.round(backRect.top),bottom:Math.round(backRect.bottom)}:null,
      assistantDirection:wrapperStyle?.flexDirection||null,
      assistantGap:wrapperStyle?.gap||null,
      returnVisibleDuringFormFocus,
      assistantHiddenDuringFormFocus
    };
  });
  if(!fabAudit.exists||!fabAudit.hasReturn||fabAudit.returnParentTag!=='BODY'||
     fabAudit.returnPosition!=='fixed'||!fabAudit.returnVisibleDuringFormFocus||
     !fabAudit.assistantHiddenDuringFormFocus) {
    throw new Error('The return-to-origin action must remain independently fixed and visible while form focus hides the assistant launcher: '+JSON.stringify(fabAudit));
  }
  intentionalMissingImage = true;
  const fallbackResult=await page.evaluate(async()=>{
    const host=document.querySelector('#view-home .hero-card')||document.body;
    const image=document.createElement('img');image.alt='Broken image QA';image.src='/missing-qa-image.png';
    host.append(image);
    await new Promise(resolve=>{if(image.complete)resolve();else image.addEventListener('error',resolve,{once:true})});
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const result={hidden:image.hidden||getComputedStyle(image).display==='none',fallback:!!host.querySelector('.hubaish-image-fallback')};
    image.remove();host.querySelector('.hubaish-image-fallback')?.remove();
    return result;
  });
  intentionalMissingImage = false;
  if(!fallbackResult.hidden||!fallbackResult.fallback)throw new Error('Broken images must hide the failed frame and display the heritage SVG fallback.');


  const fabCheck = await page.evaluate(async () => {
    const main=document.querySelector('.container'),fab=document.getElementById('aiFabWrap');
    const bottomPadding=parseFloat(getComputedStyle(main).paddingBottom||'0');
    window.scrollTo(0,Math.min(480,Math.max(0,document.body.scrollHeight-innerHeight)));
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    await new Promise(resolve=>setTimeout(resolve, 220));
    const button=fab?.querySelector('button');
    return {
      bottomPadding,
      muted:fab?.classList.contains('is-scroll-muted')===true,
      opacity:fab?Number(getComputedStyle(fab).opacity):1,
      wrapperPointerEvents:fab?getComputedStyle(fab).pointerEvents:'auto',
      buttonPointerEvents:button?getComputedStyle(button).pointerEvents:'auto'
    };
  });
  if(fabCheck.bottomPadding<96||!fabCheck.muted||fabCheck.opacity>.2||fabCheck.wrapperPointerEvents!=='none'||fabCheck.buttonPointerEvents!=='none')throw new Error('Floating assistant must mute visual and button interaction while scrolling: '+JSON.stringify(fabCheck));
  await page.waitForTimeout(700);
  const fabRestored=await page.locator('#aiFabWrap').evaluate(node=>{
    const button=node.querySelector('button');
    return {
      muted:node.classList.contains('is-scroll-muted'),
      opacity:Number(getComputedStyle(node).opacity),
      wrapperPointerEvents:getComputedStyle(node).pointerEvents,
      buttonPointerEvents:button?getComputedStyle(button).pointerEvents:'none'
    };
  });
  if(fabRestored.muted||fabRestored.opacity<.9||fabRestored.wrapperPointerEvents!=='none'||fabRestored.buttonPointerEvents!=='auto')throw new Error('Floating assistant must restore its buttons after scrolling stops: '+JSON.stringify(fabRestored));
  await page.evaluate(()=>window.scrollTo(0,0));

  const instantTabs=await page.evaluate(()=>{
    const order=['history','places','uzal','more','home'];
    if(typeof window.HubaishNavigateToTab!=='function')throw new Error('Five-tab navigation adapter is not initialized.');
    for(const tab of order)window.HubaishNavigateToTab(tab);
    const active=[...document.querySelectorAll('.view-section.active')];
    return {count:active.length,tab:active[0]?.id,animation:active[0]?getComputedStyle(active[0]).animationDuration:null};
  });
  if(instantTabs.count!==1||instantTabs.animation!=='0s')throw new Error('Tab switching must keep exactly one visible view and remove the fade animation: '+JSON.stringify(instantTabs));

  // Wait for the service worker, then reload once to attach its controller.
  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return { supported: false };
    return Promise.race([
      navigator.serviceWorker.ready.then(registration => ({ supported: true, state: registration.active?.state || 'inactive' })),
      new Promise(resolve => setTimeout(() => resolve({ supported: true, state: 'timeout' }), 15000))
    ]);
  });
  if (!swReady.supported || swReady.state !== 'activated') {
    const registrations = await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).map(registration => ({
      scope: registration.scope,
      active: registration.active?.state || null,
      installing: registration.installing?.state || null,
      waiting: registration.waiting?.state || null
    })));
    throw new Error('Service Worker did not reach activated state within 15 seconds: ' + JSON.stringify({ swReady, registrations }));
  }
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 10000 });
  const cacheState = await page.evaluate(async () => {
    const names = await caches.keys();
    const appCache = names.find(name => name.startsWith('hubaish-guide-'));
    if (!appCache) return { names, appCache: null, indexCached: false, assetCount: 0 };
    const cache = await caches.open(appCache);
    const keys = await cache.keys();
    return {
      names,
      appCache,
      indexCached: keys.some(request => new URL(request.url).pathname.endsWith('/index.html')),
      knowledgeCached: keys.some(request => new URL(request.url).pathname.endsWith('/data/heritage-knowledge.json')),
      knowledgeModuleCached: keys.some(request => new URL(request.url).pathname.endsWith('/knowledge.js')),
      withdrawnMarwahaImageCached: keys.some(request => new URL(request.url).pathname.endsWith('/assets/heritage/1183-wood-inscription.webp')),
      assetCount: keys.length
    };
  });
  if (!cacheState.appCache || !cacheState.indexCached || !cacheState.knowledgeCached ||
      !cacheState.knowledgeModuleCached || cacheState.withdrawnMarwahaImageCached || cacheState.assetCount < 10) {
    throw new Error('Offline shell cache is incomplete: ' + JSON.stringify(cacheState));
  }

  intentionalOffline = true;
  await page.evaluate(() => { delete navigator.onLine; });
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 20000 });
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 10000 });
  const offlineHome = await page.locator('.hero-title').textContent();
  if (!offlineHome?.trim()) throw new Error('Home view is not rendered while offline.');
  await context.setOffline(false);
  intentionalOffline = false;

  if (pageErrors.length || consoleErrors.length || requestFailures.length || httpErrors.length) {
    throw new Error('Browser/network errors detected: ' + JSON.stringify({
      pageErrors, consoleErrors, requestFailures, httpErrors
    }));
  }

  const timing = await page.evaluate(() => {
    const nav = performance.getEntriesByType('navigation')[0];
    return nav ? {
      domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd),
      loadEventMs: Math.round(nav.loadEventEnd),
      transferBytes: nav.transferSize || null
    } : null;
  });
  console.log('PASS: responsive, language, navigation, service-worker cache and offline navigation checks.');
  console.log(JSON.stringify({
    appShellStatus: response.status,
    initialReadyMs: Date.now() - started,
    timing,
    layouts,
    serviceWorker: swReady,
    cache: cacheState,
    offlineHome: offlineHome.trim(),
    browserErrors: pageErrors,
    consoleErrors,
    requestFailures,
    httpErrors,
    knowledgeCardCount,
    districtCount,
    assistantReply: assistantReplyText,
    submittedTypes,
    mockedJobSubmissions
  }, null, 2));
  await context.close();
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}

if (process.env.HUBAISH_VERIFY_PUBLISHED_PAGES === '1') {
  console.log('The published Pages audit is provided by scripts/audit-published-pages.mjs.');
} else {
  console.log('SKIP: Published Pages post-deploy audit runs only after GitHub Pages deploy.');
}

// The health endpoint uses a short-lived KV key and removes it in a finally block.
if (process.env.HUBAISH_SKIP_LIVE_WORKER_CHECKS === '1') {
  console.log('SKIP: Live production Worker probes disabled for isolated local QA.');
} else {
const workerChecks = await Promise.all([
  checkWorker('/health'),
  checkWorker('/api/status'),
  checkWorker('/api/live-content')
]);
console.log('CLOUDFLARE_WORKER_CHECKS=' + JSON.stringify(workerChecks));
console.log('NOTE: Community, marketplace, lost-found, rates and bulletin routes are covered by Worker unit tests before merge and by deploy-cloudflare-worker.yml after deployment. Do not probe unreleased routes on the current production Worker.');
if (!workerChecks.every(check => check.ok)) {
  throw new Error('Cloudflare Worker health, connectivity or live-content checks failed after bounded DNS/network retries: ' +
    JSON.stringify(workerChecks));
}
}
