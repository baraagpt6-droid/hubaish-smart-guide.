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
  const launchOptions = { headless: true, args: ['--no-sandbox'] };
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) launchOptions.executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  browser = await chromium.launch(launchOptions);
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce'
  });
  const page = await context.newPage();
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
  const workerReadFixtures = {
    '/api/open-jobs': { status: 'ok', items: [], updatedAt: null },
    '/api/weather': { schemaVersion: 1, sourceStatus: 'live_cached', source: 'Open-Meteo', updatedAt: new Date().toISOString(), current: { temperature_2m: 22, relative_humidity_2m: 61, weather_code: 2 }, daily: { time: ['2026-12-07'], temperature_2m_max: [29], temperature_2m_min: [16], precipitation_probability_max: [35], sunrise: ['2026-12-07T06:15'], sunset: ['2026-12-07T17:50'] } },
    '/api/rates': { schemaVersion: 1, fallback: false, status: 'live', source: 'Playwright local market fixture', updatedAt: new Date().toISOString(), markets: { sanaa: { name: 'صنعاء / إب', rates: { USD: { buy: 530, sell: 533 }, SAR: { buy: 139.5, sell: 140.2 } } }, aden: { name: 'عدن', rates: { USD: { buy: 1568, sell: 1579 }, SAR: { buy: 410, sell: 413 } } } } },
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
  await page.waitForFunction(() => Array.isArray(window.HubaishKnowledge?.getLiveData?.()?.landmarks) && window.HubaishKnowledge.getLiveData().landmarks.length > 0, { timeout: 10000 });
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
  await expect(allHomeShortcuts).toHaveCount(12);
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
  await expect.poll(() => page.evaluate(() => window.__notificationPermissionRequests)).toBe(permissionRequestsBeforeBell + 1);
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
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});
  const quickSearchLabels=(await page.locator('#view-home .quick-searches [data-query]').allTextContents()).map(x=>x.trim());
  if(JSON.stringify(quickSearchLabels)!==JSON.stringify(['حصن بريس','عزلة شباع','مسجد بين الدور','مصنعة وحاظة']))throw new Error('Home quick-search suggestions do not match the approved four local destinations.');
  const popupCountBeforeHealth=openedPopups.length;
  await page.locator('#view-home [data-community-action="health"]').click();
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
  await page.locator('.nav-btn[data-tab="market"]').click();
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
  await page.locator('#officialBookShelf .official-book-card button').first().click();
  await expect(page.locator('#bookBasketCount')).toHaveText(/[1١]/);
  await expect(page.locator('#bookStoreGrid .book-store-card')).toHaveCount(1);
  await page.locator('#bookStoreGrid .book-store-card button').click();
  await expect(page.locator('#bookBasketCount')).toHaveText(/[2٢]/);
  await expect(page.locator('#bookBasketWhatsapp')).toBeEnabled();
  await page.evaluate(() => {
    window.__hubaishOpenedUrls = [];
    window.open = url => { window.__hubaishOpenedUrls.push(String(url)); return null; };
  });
  await page.locator('#bookBasketWhatsapp').click();
  const handoff=await page.evaluate(()=>window.__hubaishOpenedUrls.find(url=>url.startsWith('https://wa.me/?text='))||'');
  if(!handoff||!decodeURIComponent(handoff).includes('كتاب مدرجات البن للاختبار'))throw new Error('Book basket must open a WhatsApp handoff containing the selected book title.');

  await page.locator('#marketSearchInput').fill('عسل حبيش');
  await expect(page.locator('#marketDirectory .market-card')).toHaveCount(1);
  await expect(page.locator('#marketDirectory .market-card').first()).toContainText('ربع ظلمة');
  await page.locator('#marketSearchInput').fill('صيدليه');
  await expect(page.locator('#marketDirectory .market-card')).toHaveCount(0);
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
  await page.locator('#marketListingForm button[type="submit"]').click();
  await expect.poll(() => mockedMarketplaceSubmissions.length).toBe(2);
  const bookSubmission=mockedMarketplaceSubmissions[1].payload;
  if(bookSubmission.marketCategory!=='book'||bookSubmission.bookMode!=='exchange'||bookSubmission.bookPrice!==0||bookSubmission.bookCurrency!=='YER'||bookSubmission.publicContact!==false||bookSubmission.publishConsent!==true)throw new Error('Book exchange form must submit its sale/exchange metadata and preserve private seller contact.');
  await expect(page.locator('#bookListingFields')).toBeHidden();

  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});
  await page.locator('.nav-btn[data-tab="services"]').click();
  await page.locator('#view-services.active').waitFor({state:'visible',timeout:5000});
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
  await expect(page.locator('#officialJobListings .job-open-source-card')).toHaveCount(2);
  await expect(page.locator('#officialJobListings .job-portal-card')).toHaveCount(6);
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
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});
  await page.locator('#view-home [data-hero-tab="uzal"]').click();
  await page.locator('#view-uzal.active').waitFor({ state: 'visible', timeout: 5000 });
