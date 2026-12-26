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

async function openMorePage(page, key) {
  const view = page.locator('#view-more');
  if (!await view.evaluate(node => node.classList.contains('active'))) {
    await page.locator('.nav-btn[data-tab="more"]').click();
    await view.waitFor({ state: 'visible', timeout: 5000 });
  }
  let current = await view.getAttribute('data-more-page-open');
  if (current && current !== key) {
    const languageMenu = page.locator('#languagePickerMenu');
    if (await languageMenu.isVisible()) {
      await page.locator('#languagePickerButton').click();
      await languageMenu.waitFor({ state: 'hidden', timeout: 3000 });
    }
    const backButton = view.locator('[data-more-panel="' + current + '"] .more-page-back');
    await backButton.evaluate(node => {
      const header = document.getElementById('appHeader');
      const headerHeight = Math.ceil(header?.getBoundingClientRect().height || 0);
      node.style.scrollMarginTop = (headerHeight + 24) + 'px';
      node.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
    });
    await backButton.click();
    current = await view.getAttribute('data-more-page-open');
  }
  if (current !== key) await view.locator('.more-tab-button[data-more-tab="' + key + '"]').click();
  await view.locator('[data-more-panel="' + key + '"]').waitFor({ state: 'visible', timeout: 5000 });
}

async function dismissHoopoeGuide(page) {
  // Context hints and the first-run tour can be scheduled after navigation.
  // Require a sustained inactive period so a delayed bubble cannot intercept
  // the next Playwright click.
  for(let attempt=0;attempt<4;attempt++){
    const activeLayer=page.locator('.hoopoe-guide-layer.is-interactive:not([hidden])').first();
    if(await activeLayer.count()){
      const close=activeLayer.locator('.hoopoe-guide-bubble:not([hidden]) .hoopoe-guide-close').first();
      if(await close.count())await close.evaluate(node=>node.click());
      await page.evaluate(()=>window.HubaishHoopoeGuide?.back?.());
    }
    try{
      await page.waitForFunction(()=>{
        const active=[...document.querySelectorAll('.hoopoe-guide-layer')].some(layer=>!layer.hidden&&layer.classList.contains('is-interactive'));
        if(active){window.__qaHoopoeInactiveSince=0;return false;}
        if(!window.__qaHoopoeInactiveSince)window.__qaHoopoeInactiveSince=performance.now();
        return performance.now()-window.__qaHoopoeInactiveSince>=900;
      },null,{timeout:2500,polling:100});
      return;
    }catch{}
  }
  throw new Error('Hoopoe guide did not remain inactive long enough for the runtime audit.');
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
  const launchOptions = { headless: true, channel: 'chrome', args: ['--no-sandbox'] };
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
  const liveContentAuditFixture=JSON.parse(await readFile(resolve(root,'www/data/live-content.json'),'utf8'));
  liveContentAuditFixture.landmarks=Array.isArray(liveContentAuditFixture.landmarks)
    ?liveContentAuditFixture.landmarks.filter(row=>row.id!=='runtime-gallery-photo-test'&&row.id!=='runtime-gallery-video-test'):[];
  await readFile(resolve(root,'scripts/fixtures/gallery-runtime-photo.png'));
  const galleryTestPhotoUrl=baseUrl+'/assets/images/hudhud-mascot.webp';
  liveContentAuditFixture.landmarks.push({
    id:'runtime-gallery-photo-test',category:'gallery_media',gallery_only:true,scope:'hubaish_district',
    media_type:'photo',image_url:galleryTestPhotoUrl,image_verified:true,
    source_url:'https://example.com/hubaish-runtime-photo-test',
    image_source_url:'https://example.com/hubaish-runtime-photo-test',
    image_title_ar:'صورة اختبار المعرض',image_title_en:'Gallery photo test',
    image_alt_ar:'منظر طبيعي تجريبي لاختبار عارض الصور',image_alt_en:'Synthetic landscape for the image viewer',
    image_caption_ar:'صورة اصطناعية محلية للاختبار فقط، وليست مادة منشورة.',
    image_caption_en:'Local synthetic test image only; not published media.',
    image_district_ar:'ربع ظلمة – مديرية حبيش',image_district_en:'Ruba Dhulmah – Hubaish District',
    image_photographer:'QA fixture',image_license:'QA only — not for publication',
    title_ar:'صورة اختبار المعرض',title_en:'Gallery photo test',
    location_ar:'ربع ظلمة – مديرية حبيش',location_en:'Ruba Dhulmah – Hubaish District',
    description_ar:'صورة محلية اصطناعية مخصصة لاختبار مسار العارض فقط.'
  });
  liveContentAuditFixture.landmarks.push({
    id:'runtime-gallery-video-test',category:'gallery_media',gallery_only:true,scope:'hubaish_district',
    media_type:'video',video_url:'https://example.com/hubaish-runtime-video.mp4',
    source_url:'https://example.com/hubaish-runtime-video.mp4',
    title_ar:'فيديو اختبار المعرض',title_en:'Gallery video test',
    image_title_ar:'فيديو اختبار المعرض',image_title_en:'Gallery video test',
    location_ar:'ربع ظلمة – مديرية حبيش',location_en:'Ruba Dhulmah – Hubaish District',
    description_ar:'وسيط فيديو اصطناعي للاختبار المحلي فقط.'
  });
  await page.addInitScript((fixtureBundle) => {
    const {exchangeRateFixture,workerAuditFixture}=fixtureBundle;
    if (new URLSearchParams(location.search).has('intro-test') && navigator.serviceWorker) {
      Object.defineProperty(navigator.serviceWorker,'register',{
        configurable:true,
        value:async()=>({
          waiting:null,
          installing:null,
          active:null,
          addEventListener(){},
          update:async()=>{}
        })
      });
    }
    const nativeFetch = window.fetch.bind(window);
    window.__hubaishExchangeRateFixtureRequests = 0;
    window.__qaWorkerFixtureRequests = [];
    window.__qaDataUrlFetchTraces = [];
    window.fetch = (input, init) => {
      let requestUrl;
      try {
        const rawUrl = typeof input === 'string' ? input : input?.url;
        requestUrl = new URL(rawUrl, window.location.href);
      } catch {}
      if (requestUrl?.protocol === 'data:') {
        window.__qaDataUrlFetchTraces.push({url:requestUrl.href.slice(0,80),stack:new Error().stack});
      }
      if (requestUrl?.origin === window.location.origin && requestUrl.pathname === '/api/exchange-rates') {
        window.__hubaishExchangeRateFixtureRequests += 1;
        return Promise.resolve(new Response(JSON.stringify(exchangeRateFixture), {
          status: 200,
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
        }));
      }
      if (requestUrl?.origin === window.location.origin && requestUrl.pathname === '/data/live-content.json') {
        return Promise.resolve(new Response(JSON.stringify(workerAuditFixture.knowledgeLive), {
          status: 200,
          headers: { 'content-type': 'application/json', 'cache-control': 'no-store' }
        }));
      }
      if(requestUrl?.origin===workerAuditFixture.workerOrigin){
        const path=requestUrl.pathname;
        const method=String(init?.method||'GET').toUpperCase();
        const match=workerAuditFixture.routes[path];
        if(match){
          window.__qaWorkerFixtureRequests.push({path,method});
          const headers={
            'content-type':'application/json',
            'cache-control':'no-store',
            'access-control-allow-origin':window.location.origin,
            'access-control-allow-methods':'GET,POST,OPTIONS',
            'access-control-allow-headers':'accept,authorization,content-type'
          };
          if(method==='OPTIONS')return Promise.resolve(new Response(null,{status:204,headers}));
          return Promise.resolve(new Response(JSON.stringify(match.body),{status:match.status||200,headers}));
        }
        if(path==='/public/app-content'){
          window.__qaWorkerFixtureRequests.push({path,method});
          const headers={'content-type':'application/json','cache-control':'no-store','access-control-allow-origin':window.location.origin,'access-control-allow-methods':'GET,OPTIONS','access-control-allow-headers':'accept'};
          if(method==='OPTIONS')return Promise.resolve(new Response(null,{status:204,headers}));
          return Promise.resolve(new Response(JSON.stringify(workerAuditFixture.routes['/public/app-content'].body),{status:200,headers}));
        }
      }
      return nativeFetch(input, init);
    };
    localStorage.removeItem('hubaish_live_feed_v1_0_407_425');
    localStorage.removeItem('hubaish_github_live_content_v1');
    // Remove stale local knowledge/API snapshots left by previous audit sessions.
    for(let index=localStorage.length-1;index>=0;index--){
      const key=localStorage.key(index)||'';
      if(key.startsWith('hubaish_knowledge_v1')||key.startsWith('hubaish.api-cache.v1:'))localStorage.removeItem(key);
    }
    // Runtime layout audits use a completed guide state. First-run tour
    // behavior is covered separately by the dedicated Hoopoe tests.
    localStorage.setItem('hubaish_hoopoe_tour_v1','completed');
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
    exchangeRateFixture: {
      rates: { yer: { usd: 2500, sar: 666 } },
      history: [],
      source: 'Local Playwright fixture',
      date: '2026-12-05'
    },
    workerAuditFixture: {
      workerOrigin: new URL(workerUrl).origin,
      knowledgeLive: JSON.parse(await readFile(resolve(root,'www/data/live-content.json'),'utf8')),
      routes: {
        '/public/app-config': {status:200,body:{schema_version:1,config_version:0,source:'bundled',config:{}}},
        '/public/app-content': {status:200,body:{schema_version:1,version:0,config_version:0,source:'bundled',feature_flags:{},sections:{},items:[]}},
        '/api/service-faults': {status:200,body:{submissions:[]}},
        '/api/client-error': {status:202,body:{ok:true}},
        '/api/live-content': {status:200,body:{content:liveContentAuditFixture,updatedAt:liveContentAuditFixture.updatedAt}}
      }
    }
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
      const galleryTestPhoto = await readFile(resolve(root, 'scripts/fixtures/gallery-runtime-photo.png'));
      const galleryTestPhotoUrl = baseUrl + '/assets/images/hudhud-mascot.webp';
      live.landmarks.push({
        id: 'runtime-gallery-photo-test', category: 'gallery_media', gallery_only: true, scope: 'hubaish_district',
        media_type: 'photo', image_url: galleryTestPhotoUrl, image_verified: true,
        source_url: 'https://example.com/hubaish-runtime-photo-test',
        image_source_url: 'https://example.com/hubaish-runtime-photo-test',
        image_title_ar: 'صورة اختبار المعرض', image_title_en: 'Gallery photo test',
        image_alt_ar: 'منظر طبيعي تجريبي لاختبار عارض الصور', image_alt_en: 'Synthetic landscape for the image viewer',
        image_caption_ar: 'صورة اصطناعية محلية للاختبار فقط، وليست مادة منشورة.', image_caption_en: 'Local synthetic test image only; not published media.',
        image_district_ar: 'ربع ظلمة – مديرية حبيش', image_district_en: 'Ruba Dhulmah – Hubaish District',
        image_photographer: 'QA fixture', image_license: 'QA only — not for publication',
        title_ar: 'صورة اختبار المعرض', title_en: 'Gallery photo test',
        location_ar: 'ربع ظلمة – مديرية حبيش', location_en: 'Ruba Dhulmah – Hubaish District',
        description_ar: 'صورة محلية اصطناعية مخصصة لاختبار مسار العارض فقط.'
      });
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
    'access-control-allow-methods': 'GET,POST,DELETE,OPTIONS',
    'access-control-allow-headers': 'accept,authorization,content-type',
    'cache-control': 'no-store',
    'content-type': 'application/json'
  };
  const workerReadFixtures = {
    '/api/open-jobs': { status: 'ok', items: [], updatedAt: null },
    '/api/weather': { schemaVersion: 1, sourceStatus: 'live_cached', source: 'Open-Meteo', updatedAt: new Date().toISOString(), current: { temperature_2m: 22, relative_humidity_2m: 61, weather_code: 2 }, daily: { time: ['2026-12-07'], temperature_2m_max: [29], temperature_2m_min: [16], precipitation_probability_max: [35], sunrise: ['2026-12-07T06:15'], sunset: ['2026-12-07T17:50'] } },
    '/api/rates': (() => {
      const sourceUpdatedAt = new Date().toISOString();
      const marketRate = (buy, sell) => ({ buy, sell, buyUpdatedAt: sourceUpdatedAt, sellUpdatedAt: sourceUpdatedAt });
      return {
        schemaVersion: 1, fallback: false, status: 'live',
        source: 'Playwright local market fixture',
        updatedAt: sourceUpdatedAt, sourceUpdatedAt,
        markets: {
          sanaa: { name: 'صنعاء / إب', rates: { USD: marketRate(530, 533), SAR: marketRate(139.5, 140.2) } },
          aden: { name: 'عدن', rates: { USD: marketRate(1568, 1579), SAR: marketRate(410, 413) } }
        }
      };
    })(),
    '/api/prayer-times': { schemaVersion: 1, sourceStatus: 'live_cached', source: 'Aladhan', updatedAt: new Date().toISOString(), date: '06-12-2026', calculationMethodName: 'Muslim World League', timings: { Fajr: '04:55', Dhuhr: '11:55', Asr: '15:10', Maghrib: '17:38', Isha: '18:48' } },
    '/api/exchange-rates': { schemaVersion: 1, sourceStatus: 'live_cached', source: 'Fawazahmed0 Currency API', updatedAt: new Date().toISOString(), date: '2026-12-06', rates: { yer: { usd: 0.004, sar: 0.015 } }, history: [{ date: '2026-12-06', yerPerUsd: 0.004, yerPerSar: 0.015 }] },
    '/api/reliefweb': { schemaVersion: 1, sourceStatus: 'live_cached', source: 'ReliefWeb API', updatedAt: new Date().toISOString(), items: [{ id: 'runtime-reliefweb-yemen', title: 'تقرير إنساني تجريبي عن اليمن', date: '2026-12-05T10:00:00Z', source: 'OCHA', url: 'https://reliefweb.int/report/yemen/example' }] },
    '/api/daily-rates': { schemaVersion: 1, rates: [], updatedAt: null },
    '/api/bulletins': { schemaVersion: 1, items: [], updatedAt: null },
    '/api/services': { submissions: [] },
    '/api/alerts': { items: [] },
    '/api/verified': { entities: [] },
    '/api/facility-duty': { schemaVersion: 1, facilities: [] },
    '/identity/config': {
      emailEnabled: false, googleEnabled: false, googleClientId: '',
      localTestModeAvailable: false,
      roles: ['visitor', 'buyer', 'seller', 'super_admin', 'editor']
    },
    '/identity/public/shops': { shops: [] },
    '/identity/account/blocks': { blocks: [] },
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
      if (intentionalOffline) return route.abort('internetdisconnected');
      const method = route.request().method();
      if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: workerFixtureHeaders });
      if (path === '/identity/account/blocks') {
        if (method === 'GET') {
          return route.fulfill({ status: 200, headers: workerFixtureHeaders, body: JSON.stringify(payload) });
        }
        if (method === 'POST' || method === 'DELETE') {
          let block;
          try { block = route.request().postDataJSON(); }
          catch { block = {}; }
          return route.fulfill({
            status: 200,
            headers: workerFixtureHeaders,
            body: JSON.stringify({ ok: true, blocked: method === 'POST', contentType: block.contentType || 'marketplace', contentId: block.contentId || '' })
          });
        }
      }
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
            status: 'pending',
            autoPublished: false
          })
        });
      }
      return route.fulfill({ status: 200, headers: workerFixtureHeaders, body: JSON.stringify(payload) });
    });
  }
  // App background sync uses the production CMS origin. Keep these ancillary
  // reads and telemetry local to the runtime audit; direct Worker health checks
  // below still exercise the live service from the official origin.
  await page.route(workerUrl + '/public/app-config', async route => {
    if(intentionalOffline)return route.abort('internetdisconnected');
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:workerFixtureHeaders});
    return route.fulfill({
      status:200,headers:workerFixtureHeaders,contentType:'application/json',
      body:JSON.stringify({schema_version:1,config_version:0,source:'bundled',config:{}})
    });
  });
  await page.route(workerUrl + '/public/app-content**', async route => {
    if(intentionalOffline)return route.abort('internetdisconnected');
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:workerFixtureHeaders});
    return route.fulfill({
      status:200,headers:workerFixtureHeaders,contentType:'application/json',
      body:JSON.stringify({schema_version:1,version:0,config_version:0,source:'bundled',feature_flags:{},sections:{},items:[]})
    });
  });
  await page.route(workerUrl + '/api/service-faults', async route => {
    if(intentionalOffline)return route.abort('internetdisconnected');
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:workerFixtureHeaders});
    return route.fulfill({status:200,headers:workerFixtureHeaders,contentType:'application/json',body:JSON.stringify({submissions:[]})});
  });
  await page.route(workerUrl + '/api/client-error', async route => {
    if(intentionalOffline)return route.abort('internetdisconnected');
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:workerFixtureHeaders});
    return route.fulfill({status:202,headers:workerFixtureHeaders,body:''});
  });
  await page.route(workerUrl + '/api/gulf-community**', async route => {
    if (intentionalOffline) return route.abort('internetdisconnected');
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: workerFixtureHeaders });
    return route.fulfill({
      status: 200,
      headers: workerFixtureHeaders,
      body: JSON.stringify({ schemaVersion: 1, items: [] })
    });
  });
  await page.route(workerUrl + '/api/interactions', async route => {
    if (intentionalOffline) return route.abort('internetdisconnected');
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
  let expectedImageKitSetupResponses = 0;
  const isIntentionalMissingImage = value => {
    try { return new URL(value).pathname.endsWith('/missing-qa-image.png'); }
    catch { return String(value).includes('/missing-qa-image.png'); }
  };
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('console', message => {
    if(message.type()==='error'&&expectedImageKitSetupResponses>0&&message.text().includes('status of 503')){
      expectedImageKitSetupResponses-=1;
      return;
    }
    if (message.type() === 'error' && !intentionalOffline && !intentionalMissingImage) {
      consoleErrors.push(message.text());
      if(message.text().includes('data:image')||message.text().includes('/api/client-error')||message.text().includes('/public/app-config')||message.text().includes('/public/app-content')){
        console.warn('[QA network diagnostic location]',JSON.stringify(message.location()));
      }
    }
  });
  page.on('requestfailed', request => {
    if (intentionalOffline || (intentionalMissingImage && isIntentionalMissingImage(request.url()))) return;
    const failure = request.failure()?.errorText || 'unknown network failure';
    if (failure !== 'net::ERR_ABORTED') requestFailures.push({ url: request.url(), error: failure });
  });
  page.on('response', response => {
    if (intentionalOffline || (intentionalMissingImage && isIntentionalMissingImage(response.url()))) return;
    const expectedImageKitSetupRequired=response.url().endsWith('/public/photo-submissions/upload-auth')&&response.status()===503;
    if (response.status() >= 400 && !expectedImageKitSetupRequired) httpErrors.push({ url: response.url(), status: response.status() });
  });
  // The local runtime audit does not have ImageKit credentials. Return the
  // documented setup-required response so photo uploads exercise the Worker
  // fallback route instead of attempting a real third-party upload.
  await page.route(workerUrl + '/public/photo-submissions/upload-auth', async route => {
    const corsHeaders = {
      'access-control-allow-origin': baseUrl,
      'access-control-allow-methods': 'POST,OPTIONS',
      'access-control-allow-headers': 'accept,authorization,content-type',
      'access-control-max-age': '600'
    };
    if(route.request().method()==='OPTIONS'){
      return route.fulfill({status:204,headers:corsHeaders});
    }
    expectedImageKitSetupResponses+=1;
    return route.fulfill({
      status:503,
      headers:corsHeaders,
      contentType:'application/json',
      body:JSON.stringify({ok:false,code:'IMAGEKIT_SETUP_REQUIRED',error:'ImageKit is not configured in the local runtime audit.'})
    });
  });
  await page.route(workerUrl + '/public/photo-submissions', async route => {
    const request = route.request();
    const corsHeaders = {
      'access-control-allow-origin': '*',
      'access-control-allow-methods': 'POST,OPTIONS',
      'access-control-allow-headers': 'accept,content-type'
    };
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: corsHeaders });
    let payload;
    try {
      const contentType = request.headers()['content-type'] || '';
      if (contentType.toLowerCase().startsWith('multipart/form-data')) {
        const boundaryPart = contentType.split(';').map(value => value.trim())
          .find(value => value.toLowerCase().startsWith('boundary='));
        const boundary = boundaryPart ? boundaryPart.slice(boundaryPart.indexOf('=') + 1).replaceAll('"', '') : '';
        if (!boundary) throw new Error('Missing multipart boundary.');
        const marker = '--' + boundary;
        const raw = request.postDataBuffer().toString('latin1');
        payload = {};
        for (let part of raw.split(marker).slice(1)) {
          if (part.startsWith('--')) continue;
          if (part.startsWith('\r\n')) part = part.slice(2);
          if (part.endsWith('\r\n--\r\n')) part = part.slice(0, -6);
          else if (part.endsWith('\r\n')) part = part.slice(0, -2);
          const separator = part.indexOf('\r\n\r\n');
          if (separator < 0) continue;
          const headers = part.slice(0, separator);
          const value = part.slice(separator + 4);
          const disposition = headers.split('\r\n').find(line => line.toLowerCase().startsWith('content-disposition:')) || '';
          const field = /(?:^|;)\s*name="([^"]+)"/i.exec(disposition)?.[1];
          if (!field) continue;
          const filename = /(?:^|;)\s*filename="([^"]*)"/i.exec(disposition)?.[1];
          if (filename !== undefined) {
            const mimeType = headers.split('\r\n').find(line => line.toLowerCase().startsWith('content-type:'))?.slice(13).trim() || 'application/octet-stream';
            const bytes = Buffer.from(value, 'latin1');
            payload.attachment = {
              name:filename,
              mimeType,
              bytes:bytes.length,
              dataUrl:'data:' + mimeType + ';base64,' + bytes.toString('base64')
            };
          } else {
            payload[field] = value;
          }
        }
        payload.publishConsent = payload.publishConsent === 'true';
      } else {
        payload = request.postDataJSON();
      }
    } catch {
      return route.fulfill({ status: 400, headers: corsHeaders, body: 'Invalid visitor media test payload.' });
    }
    mockedVisitorMedia.push(payload);
    if (!['photo','video'].includes(payload?.mediaType) || !payload?.title || !payload?.landmarkName || !payload?.location || payload.license !== 'CC BY 4.0' || payload.publishConsent !== true || (payload.mediaType === 'video' && !payload.attachment?.dataUrl?.startsWith('data:video/'))) {
      return route.fulfill({ status: 400, headers: corsHeaders, contentType: 'application/json', body: JSON.stringify({ ok:false,error:'Incomplete visitor media test payload.', received:{mediaType:payload?.mediaType,title:!!payload?.title,landmarkName:!!payload?.landmarkName,location:!!payload?.location,license:payload?.license,consent:payload?.publishConsent,attachment:payload?.attachment?.mimeType} }) });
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

  // Keep external CDNs out of deterministic browser tests without generating
  // artificial ERR_FAILED events. Production links and their real assets remain
  // untouched; browser fallback fonts and optional library fallbacks are exercised.
  await page.route('https://fonts.googleapis.com/**', route => route.fulfill({
    status: 200, contentType: 'text/css; charset=utf-8', body: '/* local QA font fallback */'
  }));
  await page.route('https://fonts.gstatic.com/**', route => route.fulfill({
    status: 200, contentType: 'font/woff2', body: Buffer.alloc(0)
  }));
  // Optional jsDelivr helpers are replaced with deterministic local empty assets.
  // The exact pinned GLightbox routes below override this generic test fixture.
  await page.route('https://cdn.jsdelivr.net/**', async route => {
    const pathname = new URL(route.request().url()).pathname;
    if (pathname.endsWith('.css')) {
      return route.fulfill({ status: 200, contentType: 'text/css; charset=utf-8', body: '/* optional CDN styles omitted in QA */' });
    }
    return route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: '/* optional CDN helper omitted in QA */' });
  });
  // GLightbox is required by the photo-viewer runtime tests. Serve the exact
  // pinned 3.3.1 assets from the installed dev dependency, while all other CDN requests
  // remain offline and deterministic.
  await page.route('https://cdn.jsdelivr.net/npm/glightbox@3.3.1/dist/js/glightbox.min.js', async route => {
    const body = await readFile(resolve(root, 'node_modules/glightbox/dist/js/glightbox.min.js'));
    return route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body });
  });
  await page.route('https://cdn.jsdelivr.net/npm/glightbox@3.3.1/dist/css/glightbox.min.css', async route => {
    const body = await readFile(resolve(root, 'node_modules/glightbox/dist/css/glightbox.min.css'));
    return route.fulfill({ status: 200, contentType: 'text/css; charset=utf-8', body });
  });

  // Exercise the first-run cinematic intro explicitly; normal automated runs skip it.
  // Headless Chrome may mark a background tab hidden even after bringToFront().
  // The real mobile app starts in the foreground, so model that deterministic state.
  await page.addInitScript(() => {
    Object.defineProperty(document,'visibilityState',{configurable:true,value:'visible'});
    Object.defineProperty(document,'hidden',{configurable:true,value:false});
  });
  await page.bringToFront();
  // Install the real Service Worker before the intro test so its first
  // controllerchange reload cannot destroy the splash inspection context.
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker?.controller), null, { timeout: 15000 });
  await page.waitForLoadState('load');
  await page.waitForTimeout(500);
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 10000 });
  await page.goto(baseUrl + '/?intro-test=1', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.locator('#appSplash').waitFor({ state: 'visible', timeout: 5000 });
  await page.evaluate(() => {
    Object.defineProperty(document,'visibilityState',{configurable:true,get:()=> 'visible'});
    Object.defineProperty(document,'hidden',{configurable:true,get:()=> false});
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForFunction(() => {
    const title = document.querySelector('#welcomeTitle')?.textContent || '';
    const copy = document.querySelector('#welcomeCopy')?.textContent || '';
    return title.includes('\u062f\u0644\u064a\u0644 \u062d\u0628\u064a\u0634 \u0627\u0644\u0630\u0643\u064a') && copy.includes('\u0645\u0648\u0633\u0648\u0639\u0629 \u0631\u0642\u0645\u064a\u0629 \u0644\u062a\u0627\u0631\u064a\u062e \u0648\u0645\u0639\u0627\u0644\u0645');
  }, null, { timeout: 10000 });
  const introCopy = await page.locator('#welcomeCopy').textContent();
  if (!(await page.locator('#welcomeTitle').textContent()).includes('\u062f\u0644\u064a\u0644 \u062d\u0628\u064a\u0634 \u0627\u0644\u0630\u0643\u064a') ||
      !introCopy.includes('\u0645\u0648\u0633\u0648\u0639\u0629 \u0631\u0642\u0645\u064a\u0629 \u0644\u062a\u0627\u0631\u064a\u062e \u0648\u0645\u0639\u0627\u0644\u0645')) {
    throw new Error('The cinematic intro is missing its approved Hubaish title or subtitle: ' +
      JSON.stringify({ title: await page.locator('#welcomeTitle').textContent(), copy: introCopy }));
  }
  const splashReadyDiagnostics = await page.evaluate(() => {
    const splash=document.querySelector('#appSplash');
    const rect=splash?.getBoundingClientRect();
    const visibilityDescriptor=Object.getOwnPropertyDescriptor(document,'visibilityState');
    return {
      visibilityState:document.visibilityState,
      hidden:document.hidden,
      readyState:document.readyState,
      webdriver:navigator.webdriver,
      ownVisibilityValue:visibilityDescriptor?.value,
      ownVisibilityGetter:Boolean(visibilityDescriptor?.get),
      bodyClasses:document.body.className,
      splashConnected:Boolean(splash?.isConnected),
      splashClasses:splash?.className||'missing',
      splashRect:rect?{width:Math.round(rect.width),height:Math.round(rect.height)}:null,
      hudhudFinalized:document.querySelector('.hudhud-v15-stage')?.dataset.hudhudFinalized||'missing'
    };
  });
  console.log('Splash readiness diagnostics:',JSON.stringify(splashReadyDiagnostics));
  await page.waitForFunction(() => {
    const splash = document.querySelector('#appSplash');
    return !!splash && splash.isConnected && splash.classList.contains('is-ready') &&
      getComputedStyle(splash).visibility === 'visible';
  }, null, { timeout: 12000 });
  await expect(page.locator('#appSplash')).toBeVisible();
  // Dismiss the intro-test route explicitly after validating its real visible frame.
  await page.locator('#welcomeSkipBtn').click();
  await page.locator('#appSplash').waitFor({ state: 'detached', timeout: 5000 });

  const started = Date.now();
  const response = await page.goto(baseUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  if (!response?.ok()) throw new Error('App shell returned HTTP ' + (response?.status() ?? 'no response'));
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 15000 });
  await expect(page.locator('#appSplash')).toHaveCount(0);
  await page.locator('#globalSearchInput').waitFor({ state: 'visible', timeout: 10000 });
  const localKnowledgeLoad=await page.evaluate(async () => {
    Object.defineProperty(navigator, 'onLine', { configurable: true, value: true });
    if(typeof window.HubaishKnowledge?.load!=='function')return {loaded:false,error:'HubaishKnowledge.load is unavailable'};
    await window.HubaishKnowledge.load();
    const live=window.HubaishKnowledge.getLiveData?.();
    return {loaded:true,landmarks:Array.isArray(live?.landmarks)?live.landmarks.length:0,
      figures:Array.isArray(live?.historicalFigures)?live.historicalFigures.length:0,
      liveKeys:live&&typeof live==='object'?Object.keys(live):[],
      cloudSyncAvailable:typeof window.HubaishCloud?.sync==='function'};
  });
  if(!localKnowledgeLoad.loaded||localKnowledgeLoad.landmarks===0){
    throw new Error('Local knowledge JSON did not hydrate the live-content view: '+JSON.stringify(localKnowledgeLoad));
  }
  await page.waitForFunction(() => Array.isArray(window.HubaishKnowledge?.getLiveData?.()?.landmarks) && window.HubaishKnowledge.getLiveData().landmarks.length > 0, null, { timeout: 3000 });
  await page.waitForFunction(() => {
    const root = document.querySelector('#spotlightContainer');
    const card = root?.querySelector('.spotlight-feature-card, .item-card');
    const heading = card?.querySelector('.spotlight-feature-title, .item-title');
    return Boolean(heading?.textContent?.trim());
  }, null, { timeout: 10000 });
  const spotlightTitle = await page.locator('#spotlightContainer .spotlight-feature-title, #spotlightContainer .item-title').first().innerText();
  if (!spotlightTitle.trim() || spotlightTitle.includes('معلم اليوم المميز')) throw new Error('Home spotlight must show a real Hubaish image, landmark or sourced history title.');
  await expect(page.locator('#spotlightContainer button').filter({ hasText: 'التفاصيل' })).toHaveCount(1);
  const homePortals = page.locator('#view-home .experience-portals .experience-portal');
  await expect(homePortals).toHaveCount(9);
  const portalKeys = await homePortals.evaluateAll(nodes => nodes.map(node => node.dataset.hubaishPortal));
  const expectedPortalKeys = ['heritage','market','library','services','assistant','memory','favorites','contribute','gallery'];
  if (JSON.stringify(portalKeys) !== JSON.stringify(expectedPortalKeys)) {
    throw new Error('The home portal rail must expose the nine current destinations in their approved order: ' + JSON.stringify(portalKeys));
  }
  await expect(page.locator('#view-home .community-live, #view-home .home-daily-tools')).toHaveCount(0);
  await expect(page.locator('#hubaishDailyToolsDialog [data-daily-tool-tab]')).toHaveCount(4);
  const dialogDailyKeys = await page.locator('#hubaishDailyToolsDialog [data-daily-tool-tab]').evaluateAll(nodes => nodes.map(node => node.dataset.dailyToolTab));
  if (JSON.stringify(dialogDailyKeys) !== JSON.stringify(['exchange','weather','prayer','qibla'])) {
    throw new Error('The daily-tools sheet must expose exchange, weather, prayer and Qibla: ' + JSON.stringify(dialogDailyKeys));
  }
  const homeStats = await page.locator('#view-more .flagship-overview .bento-stats [data-count]').evaluateAll(nodes => nodes.map(node => Number(node.dataset.count)));
  if (JSON.stringify(homeStats) !== JSON.stringify([22,54,17,105998])) throw new Error('The 22 sub-districts, 54 landmarks, 17 history entries and 2004 population must live in the More encyclopedia overview.');
  if (await page.locator('#view-home .bento-stats').count() !== 0) throw new Error('Historical statistics must not clutter the Home screen.');
  const serviceEntryCards = page.locator('#view-services .ux-services-entry-grid > .ux-services-entry-card[data-services-open]');
  await expect(serviceEntryCards).toHaveCount(6);
  const serviceKeys = await serviceEntryCards.evaluateAll(nodes => nodes.map(node => node.dataset.servicesOpen));
  const expectedServiceKeys = ['facilities','jobs','requests','lost','community','unified'];
  if (JSON.stringify(serviceKeys) !== JSON.stringify(expectedServiceKeys)) {
    throw new Error('The six current Services destinations must appear in their approved order: ' + JSON.stringify(serviceKeys));
  }
  const homeOrder = await page.locator('#view-home').evaluate(node => {
    const hero = node.querySelector(':scope > .hero-card.smart-hero');
    const dashboard = node.querySelector(':scope > #homeDashboard');
    const legacyPortals = hero?.querySelector('.experience-portals');
    const legacyDiscover = node.querySelector(':scope > .home-discover-rail');
    const heroRect = hero?.getBoundingClientRect();
    const dashboardRect = dashboard?.getBoundingClientRect();
    return {
      heroTop: heroRect?.top ?? -1,
      heroBottom: heroRect?.bottom ?? -1,
      dashboardTop: dashboardRect?.top ?? -1,
      dashboardCards: dashboard?.querySelectorAll(':scope > .home-quick-grid > .home-quick-card').length ?? 0,
      legacyPortalsCount: legacyPortals?.querySelectorAll('.experience-portal').length ?? 0,
      legacyPortalsHidden: Boolean(legacyPortals && (legacyPortals.hidden || getComputedStyle(legacyPortals).display === 'none')),
      legacyDiscoverHidden: !legacyDiscover || legacyDiscover.hidden || getComputedStyle(legacyDiscover).display === 'none'
    };
  });
  if (!(homeOrder.heroTop >= 0 && homeOrder.heroBottom <= homeOrder.dashboardTop &&
        homeOrder.dashboardCards === 11 && homeOrder.legacyPortalsCount === 9 &&
        homeOrder.legacyPortalsHidden && homeOrder.legacyDiscoverHidden)) {
    throw new Error('Home must show the compact welcome card followed by the eleven-card dashboard, while legacy portal/discover rails stay hidden: ' + JSON.stringify(homeOrder));
  }
  const communityShare = page.locator('#homeDashboard .home-share-action');
  const legacyShareTrigger = page.locator('#view-home [data-home-share="true"]');
  await expect(communityShare).toHaveCount(1);
  await expect(communityShare).toBeVisible();
  await expect(legacyShareTrigger).toHaveCount(1);
  await expect(legacyShareTrigger).toBeHidden();
  await page.evaluate(() => {
    window.__hubaishSharePayloads = [];
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async payload => { window.__hubaishSharePayloads.push(payload); }
    });
  });
  await communityShare.click();
  await page.waitForFunction(() => window.__hubaishSharePayloads?.length === 1, null, { timeout: 3000 });
  const homeSharePayload = await page.evaluate(() => window.__hubaishSharePayloads[0]);
  if (homeSharePayload.url !== 'https://play.google.com/store/apps/details?id=com.hubaish.guide' ||
      !String(homeSharePayload.text || '').includes('Hubaish') &&
      !String(homeSharePayload.text || '').includes('حبيش')) {
    throw new Error('The single home share control must share the official app store link and localized app description: ' + JSON.stringify(homeSharePayload));
  }
  await page.evaluate(() => { delete navigator.share; delete window.__hubaishSharePayloads; });
  const communityJoin = page.locator('#view-more #communityJoinLink');
  await expect(communityJoin).toHaveCount(1);
  await expect(communityJoin).toHaveAttribute('href','https://www.facebook.com/share/g/1JMCzDUsdZ/');
  await page.locator('#homeDashboard [data-home-destination="services"]').click();
  await page.locator('#view-services.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.waitForFunction(()=>document.querySelector('#updatesUnreadCount')?.textContent==='1'&&!document.querySelector('#updatesUnreadCount')?.hidden, null, {timeout:10000});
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
  // The updates bell is part of the persistent global app header.
  // Opening it must not request notification permission; only the explicit opt-in button may do so.
  await expect(page.locator('#updatesBell')).toBeVisible();
  const permissionRequestsBeforeBell = await page.evaluate(() => window.__notificationPermissionRequests);
  await page.locator('#updatesBell').click();
  await page.locator('#updatesPanel').waitFor({state:'visible',timeout:5000});
  await expect.poll(() => page.evaluate(() => window.__notificationPermissionRequests)).toBe(permissionRequestsBeforeBell);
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
  await page.locator('#updatesPanelClose').click();
  await page.locator('#updatesPanel').waitFor({state:'hidden',timeout:5000});
  await page.evaluate(() => { window.__nativeNotificationPermission = 'granted'; window.HubaishNotifications.refreshPermissionStatus(); });
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});
  const quickSearchLabels=(await page.locator('#view-home .quick-searches [data-query]').allTextContents()).map(x=>x.trim());
  if(JSON.stringify(quickSearchLabels)!==JSON.stringify(['حصن بريس','عزلة شباع','مسجد بين الدور','مصنعة وحاظة']))throw new Error('Home quick-search suggestions do not match the approved four local destinations.');
  await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});
  await page.locator('#homeDashboard [data-home-destination="services"]').click();
  await page.locator('#view-services.active').waitFor({state:'visible',timeout:5000});
  await page.locator('#view-services .ux-services-entry-card[data-services-open="facilities"]').click();
  await expect(page.locator('#view-services [data-service-screen="facilities"]')).toBeVisible();
  await expect(page.locator('#view-services [data-facilities-panel="health"]')).toBeVisible();
  await expect(page.locator('#hubaishEmergencyList')).toBeVisible();
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});
  const popupCountBeforeHealth=openedPopups.length;
  await page.evaluate(() => {
    const compatibilityTrigger = document.querySelector('#view-home .flagship-shortcut[data-community-action="health"]');
    if (!compatibilityTrigger) throw new Error('The legacy health compatibility event is missing.');
    compatibilityTrigger.click();
  });
  await page.locator('#communityNearbyPanel:not([hidden])').waitFor({state:'visible',timeout:10000});
  await expect(page.locator('#communityNearbyTitle')).toContainText('الخدمات الصحية القريبة');
  await expect.poll(() => page.locator('#communityNearbyResults .community-nearby-result').count(), { timeout: 10000, message: 'The internal health sheet should load the seven source-backed health facility and historical project records.' }).toBe(7);
  if(!(await page.locator('#communityNearbyMessage').innerText()).includes('لا توجد صيدلية مسجلة بإحداثيات موثقة'))throw new Error('The app must not label the historical health-facility records as pharmacies.');
  if(openedPopups.length!==popupCountBeforeHealth)throw new Error('The nearby health shortcut opened an external window instead of an in-app screen.');
  await page.locator('#communityNearbyClose').click();
  await page.locator('#communityNearbyPanel').waitFor({state:'hidden',timeout:5000});
  const themeState=await page.evaluate(()=>{
    const root=document.documentElement,header=document.querySelector('.app-header'),title=document.querySelector('.app-header-title'),sub=document.querySelector('.app-header-subtitle');
    const capture=()=>({
      title:getComputedStyle(title).color,
      subtitle:getComputedStyle(sub).color,
      backgroundImage:getComputedStyle(header).backgroundImage,
      borderBottom:getComputedStyle(header).borderBottomColor
    });
    root.dataset.theme='light';
    const light=capture();
    root.dataset.theme='dark';
    const dark=capture();
    return {light,dark};
  });
  for (const [name,palette] of Object.entries(themeState)) {
    const expectedSubtitle=name==='dark'?'rgb(226, 197, 120)':'rgb(245, 226, 166)';
    if (palette.title!=='rgb(245, 226, 166)' || palette.subtitle!==expectedSubtitle ||
        !palette.backgroundImage.includes('linear-gradient') || !palette.borderBottom.includes('217, 180, 90')) {
      throw new Error('The fixed emerald-and-gold app header identity is not preserved in '+name+' mode: '+JSON.stringify(palette));
    }
  }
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
    speedDialWrap: Boolean(document.getElementById('hubaishQuickFabWrap')),
    speedDialButton: Boolean(document.getElementById('hubaishQuickFabToggle'))
  }));
  if (!assistantBoot.speedDialWrap || !assistantBoot.speedDialButton) {
    throw new Error('The single floating Speed Dial was not created during app initialization. ' +
      JSON.stringify({
        assistantBoot,
        appScriptResponses,
        appScriptRequestFailures,
        pageErrors,
        consoleErrors: consoleErrors.slice(-20)
      }));
  }
  // The intro page can preserve the user's last nested tab. Bring the audit to
  // the Home root before asserting that the shared Speed Dial is visible.
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});
  // The first-run Hoopoe tour intentionally hides the Speed Dial to avoid overlap.
  // Dismiss that tutorial before validating the Home floating control.
  await dismissHoopoeGuide(page);
  await page.evaluate(async () => {
    window.scrollTo({top:0,behavior:'instant'});
    // Let the scroll event reach the auto-hide listener, then model the browser's
    // scrollend signal and allow its 420 ms reveal timer to complete.
    await new Promise(resolve => window.setTimeout(resolve,100));
    window.dispatchEvent(new Event('scrollend'));
    await new Promise(resolve => window.setTimeout(resolve,500));
  });
  await page.waitForFunction(() => {
    const wrap=document.getElementById('hubaishQuickFabWrap');
    return window.scrollY===0 &&
      !wrap?.classList.contains('is-scroll-hidden') &&
      getComputedStyle(wrap).visibility==='visible' &&
      !document.body.classList.contains('is-speed-dial-context-hidden') &&
      !document.body.classList.contains('is-speed-dial-keyboard-open');
  }, null, {timeout:5000});
  const initialFabDiagnostics = await page.evaluate(() => {
    const wrap=document.getElementById('hubaishQuickFabWrap');
    const active=document.activeElement;
    const style=wrap?getComputedStyle(wrap):null;
    return {
      bodyClasses:document.body.className,
      activeElement:active?{tag:active.tagName,id:active.id,classes:typeof active.className==='string'?active.className:'',form:active.closest('form')?.id||''}:null,
      activeTab:document.querySelector('.bottom-nav .nav-btn.active')?.dataset.tab||'',
      fabClasses:wrap?.className||'missing',
      fabVisibility:style?.visibility||'missing',
      fabOpacity:style?.opacity||'missing',
      fabVisible:Boolean(wrap&&style?.visibility==='visible'&&Number.parseFloat(style.opacity)>.95&&!wrap.classList.contains('is-scroll-hidden')),
      fabRect:(()=>{const toggle=wrap?.querySelector('.hubaish-quick-fab-toggle');if(!toggle)return null;const r=toggle.getBoundingClientRect();return {x:r.left,y:r.top,width:r.width,height:r.height}})(),
      navRect:(()=>{const nav=document.querySelector('.bottom-nav');if(!nav)return null;const r=nav.getBoundingClientRect();return {x:r.left,y:r.top,width:r.width,height:r.height}})(),
      splashPresent:Boolean(document.getElementById('appSplash')),
      keyboardHeight:Math.round(window.innerHeight-(window.visualViewport?.height||window.innerHeight))
    };
  });
  console.log('Initial Speed Dial visibility:',JSON.stringify(initialFabDiagnostics));
  const fabBox = initialFabDiagnostics.fabRect;
  const navBox = initialFabDiagnostics.navRect;
  const viewportWidth = page.viewportSize().width;
  if (!initialFabDiagnostics.fabVisible || !fabBox || !navBox ||
      fabBox.x < 0 || fabBox.x + fabBox.width > viewportWidth ||
      fabBox.y + fabBox.height > navBox.y - 4) {
    throw new Error('The single Speed Dial must be visible within the viewport and above the bottom navigation: ' +
      JSON.stringify({ initialFabDiagnostics, viewportWidth }));
  }
  const speedDialWrap=page.locator('#hubaishQuickFabWrap');
  await page.evaluate(()=>window.HubaishCloseQuickFab?.());
  await expect(speedDialWrap).not.toHaveClass(/is-open/);
  await page.evaluate(() => document.getElementById('hubaishQuickFabToggle')?.click());
  const speedDialOpenDiagnostics = await page.evaluate(() => {
    const wrap=document.getElementById('hubaishQuickFabWrap');
    const toggle=document.getElementById('hubaishQuickFabToggle');
    const menu=document.getElementById('hubaishQuickFabMenu');
    const style=menu?getComputedStyle(menu):null;
    const wrapStyle=wrap?getComputedStyle(wrap):null;
    const toggleStyle=toggle?getComputedStyle(toggle):null;
    const rect=menu?.getBoundingClientRect();
    const wrapRect=wrap?.getBoundingClientRect();
    const toggleRect=toggle?.getBoundingClientRect();
    return {
      bodyClasses:document.body.className,
      bodyDisplay:getComputedStyle(document.body).display,
      bodyTransform:getComputedStyle(document.body).transform,
      wrapClasses:wrap?.className||'missing',
      wrapHidden:wrap?.hidden??true,
      wrapHiddenAttribute:wrap?.getAttribute('hidden'),
      wrapConnected:Boolean(wrap?.isConnected),
      wrapParent:wrap?.parentElement?{tag:wrap.parentElement.tagName,id:wrap.parentElement.id,classes:wrap.parentElement.className,display:getComputedStyle(wrap.parentElement).display}:null,
      wrapDisplay:wrapStyle?.display||'missing',
      wrapVisibility:wrapStyle?.visibility||'missing',
      matchingDisplayRules:(()=>{const found=[];for(const sheet of document.styleSheets){try{for(const rule of sheet.cssRules||[]){if(rule.selectorText&&/hubaish-quick-fab-wrap|hubaishQuickFabWrap/.test(rule.selectorText)){try{if(wrap.matches(rule.selectorText)&&rule.style?.display)found.push({selector:rule.selectorText,display:rule.style.display,important:rule.style.getPropertyPriority('display')})}catch{}}}}catch{}}return found.slice(-20)})(),
      wrapPosition:wrapStyle?.position||'missing',
      wrapTransform:wrapStyle?.transform||'missing',
      wrapRect:wrapRect?{width:wrapRect.width,height:wrapRect.height}:null,
      toggleDisplay:toggleStyle?.display||'missing',
      toggleVisibility:toggleStyle?.visibility||'missing',
      togglePointerEvents:toggleStyle?.pointerEvents||'missing',
      toggleDisabled:toggle?.disabled??true,
      toggleRect:toggleRect?{width:toggleRect.width,height:toggleRect.height}:null,
      ariaExpanded:toggle?.getAttribute('aria-expanded')||'missing',
      activeElement:document.activeElement?.id||document.activeElement?.className||'',
      openDialogs:[...document.querySelectorAll('dialog[open]')].map(node=>node.id||node.className),
      openModalBackdrops:[...document.querySelectorAll('.modal-backdrop.open')].map(node=>node.id||node.className),
      menuHidden:menu?.hidden??true,
      menuVisibility:style?.visibility||'missing',
      menuOpacity:style?.opacity||'missing',
      menuDisplay:style?.display||'missing',
      menuWidth:style?.width||'missing',
      menuTransform:style?.transform||'missing',
      menuRect:rect?{x:rect.left,y:rect.top,width:rect.width,height:rect.height}:null
    };
  });
  console.log('Speed Dial open diagnostics:',JSON.stringify(speedDialOpenDiagnostics));
  if(speedDialOpenDiagnostics.ariaExpanded!=='true'||!speedDialOpenDiagnostics.wrapClasses.includes('is-open')||
      speedDialOpenDiagnostics.menuHidden||speedDialOpenDiagnostics.menuVisibility!=='visible'||
      Number.parseFloat(speedDialOpenDiagnostics.menuOpacity)<=.95||
      speedDialOpenDiagnostics.menuDisplay==='none'||
      !speedDialOpenDiagnostics.menuRect?.width||!speedDialOpenDiagnostics.menuRect?.height){
    throw new Error('Speed Dial open state did not expose its menu: '+JSON.stringify(speedDialOpenDiagnostics));
  }
  await page.locator('#hubaishQuickFabMenu [data-speed-dial-action="assistant"]').click();
  await page.locator('#aiModal.open').waitFor({state:'visible',timeout:5000});
  await page.locator('#aiModal [data-close="aiModal"]').click();
  await page.locator('#aiModal').waitFor({state:'hidden',timeout:5000});
  await page.locator('.nav-btn[data-tab="market"]').click();
  await page.locator('#view-market.active').waitFor({state:'visible',timeout:5000});
  const marketDirectoryCards = page.locator('#marketDirectory .market-card[data-market-source="directory"]');
  const marketCommunityCards = page.locator('#marketDirectory .market-card[data-market-source="community"]');
  await expect(marketDirectoryCards).toHaveCount(38);
  await expect(marketCommunityCards).toHaveCount(3);
  await expect(page.locator('#marketDirectory .market-card')).toHaveCount(41);
  await expect(marketDirectoryCards.locator('img')).toHaveCount(0);
  await expect(marketCommunityCards.locator('img')).toHaveCount(0);
  await expect(marketCommunityCards.locator('.market-contact-link')).toHaveCount(0);
  await expect(marketCommunityCards.locator('.market-private-note')).toHaveCount(3);
  await expect(marketDirectoryCards.filter({hasText:'صيدلية دوائي'})).toHaveCount(1);
  await expect(marketDirectoryCards.filter({hasText:'الرياض للمواد الغذائية'})).toHaveCount(1);
  await expect(marketDirectoryCards.filter({hasText:'الفقية للخدمات الزراعية'})).toHaveCount(1);
  await expect(marketDirectoryCards.filter({hasText:'الفخري فون للإلكترونيات'})).toHaveCount(1);
  await expect(marketDirectoryCards.filter({hasText:'ورشة وبنشر مصطفى الحمودي'})).toHaveCount(1);
  await expect(marketDirectoryCards.filter({hasText:'تموينات أبو الزهراء'})).toHaveCount(1);
  await expect(page.locator('#marketDirectory .market-card[data-market-status="place-verified"]')).toHaveCount(8);
  await expect(page.locator('#marketDirectory .market-card[data-market-status="place-verified"] a[href^="tel:"]')).toHaveCount(8);
  await expect(page.locator('#marketDirectory .market-card[data-market-status="place-verified"] a[href^="https://wa.me/"]')).toHaveCount(8);
  await expect(page.locator('#marketDirectory .market-card[data-market-status="place-verified"] .market-map-link')).toHaveCount(8);
  await expect(page.locator('#marketDirectory .market-card[data-market-status="needs-confirmation"] a[href^="tel:"]')).toHaveCount(0);
  await expect(page.locator('#marketDirectory .market-card[data-directory-merged-count]')).toHaveCount(5);
  await expect(marketCommunityCards.filter({hasText:'عسل حبيش للاختبار'})).toHaveCount(1);
  await page.locator('#marketCategoryFilters [data-market-filter="book"]').click();
  const officialShelf = page.locator('#officialBookShelf');
  await expect(officialShelf).toBeVisible();
  await expect(officialShelf.locator('.official-book-card')).toHaveCount(4);
  await expect(officialShelf).toContainText('مدرجات البن في حبيش');
  await officialShelf.scrollIntoViewIfNeeded();
  const shelfImages = page.locator('#officialBookShelf .official-book-card > img');
  await shelfImages.evaluateAll(nodes => nodes.forEach(node => { node.loading = 'eager'; }));
  await expect.poll(
    () => shelfImages.evaluateAll(nodes => nodes.map(node =>
      node.complete && node.naturalWidth > 0 && node.naturalHeight > 0
    )),
    { timeout: 15000 }
  ).toEqual([true, true, true, true]);
  const shelfRatios = await shelfImages.evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect();
    return {
      naturalWidth: node.naturalWidth,
      naturalHeight: node.naturalHeight,
      displayRatio: rect.height / rect.width,
      objectFit: getComputedStyle(node).objectFit
    };
  }));
  if (shelfRatios.length !== 4 || shelfRatios.some(item =>
    item.naturalWidth < 1 || item.naturalHeight < 1 ||
    Math.abs(item.displayRatio - 4 / 3) > 0.04 ||
    item.objectFit !== 'cover'
  )) throw new Error('Official shelf covers must load and render inside portrait 3:4 frames: ' + JSON.stringify(shelfRatios));
  const officialRequests = page.locator('#officialBookShelf .official-book-card .library-admin-request');
  await expect(officialRequests).toHaveCount(4);
  await expect(page.locator('#officialBookShelf .official-book-card button[disabled][aria-disabled="true"]')).toHaveCount(4);
  await officialRequests.first().click();
  const officialBookContactSheet = page.locator('#hubaishDualWhatsAppSheet');
  await expect(officialBookContactSheet).toBeVisible();
  await expect(officialBookContactSheet.locator('#hubaishContactMessagePreview')).toContainText('حبيش.. ذاكرة الغيم وحكاية المكان');
  const officialBookLinks = officialBookContactSheet.locator('.hubaish-contact-open');
  await expect(officialBookLinks).toHaveCount(2);
  const officialBookHandoffs = await officialBookLinks.evaluateAll(nodes => nodes.map(node => node.href));
  if (!officialBookHandoffs[0]?.startsWith('https://wa.me/905365648731?text=') ||
      !officialBookHandoffs[1]?.startsWith('https://wa.me/60183762776?text=') ||
      !decodeURIComponent(officialBookHandoffs[0]).includes('حبيش.. ذاكرة الغيم وحكاية المكان') ||
      !decodeURIComponent(officialBookHandoffs[1]).includes('حبيش.. ذاكرة الغيم وحكاية المكان')) {
    throw new Error('Locked official books must route a title-specific request through both ordered administration WhatsApp channels.');
  }
  await officialBookContactSheet.locator('.hubaish-community-close').click();
  await expect(officialBookContactSheet).toBeHidden();

  await expect(page.locator('#bookStoreGrid .book-store-card')).toHaveCount(1);
  await page.locator('#bookStoreGrid .book-store-card button').click();
  await expect(page.locator('#bookBasketCount')).toHaveText(/[1\u0661]/u);
  await expect(page.locator('#bookBasketWhatsapp')).toBeEnabled();
  await page.locator('#bookBasketWhatsapp').click();
  const bookContactSheet = page.locator('#hubaishDualWhatsAppSheet');
  await expect(bookContactSheet).toBeVisible();
  const bookContactLinks = bookContactSheet.locator('.hubaish-contact-open');
  await expect(bookContactLinks).toHaveCount(2);
  const bookHandoffs = await bookContactLinks.evaluateAll(nodes => nodes.map(node => node.href));
  if (!bookHandoffs[0]?.startsWith('https://wa.me/905365648731?text=') ||
      !bookHandoffs[1]?.startsWith('https://wa.me/60183762776?text=') ||
      !decodeURIComponent(bookHandoffs[0]).includes('كتاب مدرجات البن للاختبار') ||
      !decodeURIComponent(bookHandoffs[1]).includes('كتاب مدرجات البن للاختبار')) {
    throw new Error('The marketplace book basket must prepare the selected-book message for both ordered administration WhatsApp channels.');
  }
  await bookContactSheet.locator('.hubaish-community-close').click();
  await expect(bookContactSheet).toBeHidden();
  await page.locator('#marketCategoryFilters [data-market-filter="all"]').click();

  await page.locator('#marketSearchInput').fill('عسل حبيش');
  await expect(marketDirectoryCards).toHaveCount(1);
  await expect(marketCommunityCards).toHaveCount(1);
  await expect(marketDirectoryCards.first()).toContainText('يوسف شهاب للعسل اليمني');
  await expect(marketCommunityCards.first()).toContainText('عسل حبيش للاختبار');
  await page.locator('#marketSearchInput').fill('صيدليه');
  await expect(marketCommunityCards).toHaveCount(0);
  await expect(marketDirectoryCards).toHaveCount(5);
  await page.locator('#marketSearchInput').fill('pharmcy');
  await expect(marketDirectoryCards).toHaveCount(5);
  await page.locator('#marketSearchInput').fill('هذا المحل غير موجود إطلاقا');
  await expect(page.locator('#marketDirectory .market-card')).toHaveCount(0);
  const emptyStateAdd = page.locator('#marketDirectory .market-empty [data-market-submit]');
  await expect(emptyStateAdd).toHaveCount(1);
  await emptyStateAdd.click();
  const emptyStateDrawer = page.locator('dialog.ux-drawer[open]');
  await emptyStateDrawer.waitFor({ state: 'visible', timeout: 5000 });
  await emptyStateDrawer.locator('.ux-drawer-close').click();
  await emptyStateDrawer.waitFor({ state: 'hidden', timeout: 5000 });
  await page.locator('#marketSearchInput').fill('');
  await page.locator('#marketCategoryFilters [data-market-filter="family_shop"]').click();
  await expect(marketCommunityCards).toHaveCount(1);
  await expect(marketCommunityCards.first()).toContainText('بقالة تجريبية');

  // Marketplace publishing is seller-only. Seed a QA-only seller session and a local
  // identity fixture rather than weakening the role guard or contacting a live Worker.
  await page.route(workerUrl + '/identity/me', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({status:204,headers:workerFixtureHeaders});
    return route.fulfill({
      status:200,
      headers:workerFixtureHeaders,
      body:JSON.stringify({user:{id:'runtime-test-seller',email:'seller@playwright.invalid',displayName:'Playwright Seller',role:'seller'}})
    });
  });
  // Public contributions require a separately persisted community-terms acceptance.
  // Keep the GET/POST lifecycle fully local so no live account consent is written.
  let mockCommunityTermsAccepted=false;
  await page.route(workerUrl + '/identity/ugc-consent', async route => {
    const method=route.request().method();
    if(method==='OPTIONS')return route.fulfill({status:204,headers:workerFixtureHeaders});
    if(method==='GET')return route.fulfill({
      status:200,headers:workerFixtureHeaders,
      body:JSON.stringify({accepted:mockCommunityTermsAccepted,termsVersion:'2026-12-09'})
    });
    if(method==='POST'){
      let payload={};try{payload=route.request().postDataJSON()}catch{}
      if(payload.accept!==true||payload.termsVersion!=='2026-12-09')return route.fulfill({
        status:400,headers:workerFixtureHeaders,body:JSON.stringify({error:'Invalid QA consent payload.'})
      });
      mockCommunityTermsAccepted=true;
      return route.fulfill({
        status:200,headers:workerFixtureHeaders,
        body:JSON.stringify({accepted:true,termsVersion:'2026-12-09',acceptedAt:new Date().toISOString()})
      });
    }
    return route.fulfill({status:405,headers:workerFixtureHeaders,body:JSON.stringify({error:'Method not allowed'})});
  });
  await page.evaluate(() => {
    localStorage.setItem('hubaish_identity_session_v1','runtime-test-session');
    localStorage.setItem('hubaish_identity_user_v1',JSON.stringify({
      id:'runtime-test-seller',email:'seller@playwright.invalid',displayName:'Playwright Seller',role:'seller'
    }));
  });
  await page.reload();
  await page.waitForLoadState('domcontentloaded');
  await page.waitForFunction(() => {
    const user=window.HubaishAccount?.getCurrentUser?.();
    return user?.email==='seller@playwright.invalid'&&user.type==='seller'&&user.role==='seller'&&user.authenticated===true;
  },null,{timeout:10000});
  await page.locator('.nav-btn[data-tab="market"]').click();
  await page.locator('#view-market.active').waitFor({state:'visible',timeout:5000});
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
  await expect(page.locator('#marketListingForm [aria-live="polite"]')).toContainText('تم استلام طلب الإعلان. لن يظهر للعامة قبل مراجعته واعتماده من المشرف.');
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
  // The shared API client intentionally enforces a four-second cooldown per public POST route.
  await page.waitForTimeout(4200);
  await page.locator('#marketListingForm button[type="submit"]').click();
  await expect.poll(() => mockedMarketplaceSubmissions.length).toBe(2);
  const bookSubmission=mockedMarketplaceSubmissions[1].payload;
  if(bookSubmission.marketCategory!=='book'||bookSubmission.bookMode!=='exchange'||bookSubmission.bookPrice!==0||bookSubmission.bookCurrency!=='YER'||bookSubmission.publicContact!==false||bookSubmission.publishConsent!==true)throw new Error('Book exchange form must submit its sale/exchange metadata and preserve private seller contact.');
  await expect(page.locator('#bookListingFields')).toBeHidden();
  await expect(page.locator('dialog.ux-drawer[open]')).toHaveCount(0);
  await expect.poll(() => page.locator('body').evaluate(node => node.classList.contains('hubaish-overlay-open'))).toBe(false);

  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});
  await page.locator('.nav-btn[data-tab="services"]').click();
  await page.locator('#view-services.active').waitFor({state:'visible',timeout:5000});
  const servicesHeading = page.locator('#view-services .ux-services-hub > .ux-services-page-heading');
  await expect(servicesHeading).toContainText('الخدمات والوظائف');
  // An earlier audit step deliberately opened Facilities to test the health list.
  // Return to the Services root before asserting that the root-level Speed Dial is visible.
  await page.evaluate(() => {
    window.HubaishUXServicesBack?.();
    window.HubaishCloseQuickFab?.();
  });
  await expect.poll(() => page.locator('#view-services .ux-services-screen:not([hidden])').count()).toBe(0);
  await expect.poll(() => page.locator('#view-services .ux-services-entry').evaluate(node => !node.hidden)).toBe(true);
  await expect.poll(() => page.locator('body').evaluate(node => !node.classList.contains('is-speed-dial-context-hidden'))).toBe(true);
  const headingOrder = await page.locator('#view-services .ux-services-hub').evaluate(stage => {
    const heading = stage.querySelector(':scope > .ux-services-page-heading');
    const entry = stage.querySelector(':scope > .ux-services-entry');
    const grid = entry?.querySelector(':scope > .ux-services-entry-grid');
    const screens = stage.querySelector(':scope > .ux-services-screens');
    const entryKeys = Array.from(grid?.querySelectorAll(':scope > .ux-services-entry-card') || []).map(node => node.dataset.servicesOpen);
    return {
      hasHeading: Boolean(heading?.querySelector('h2')?.textContent.trim() === 'الخدمات والوظائف'),
      entryKeys,
      headingBeforeEntry: Boolean(heading && entry && heading.nextElementSibling === entry),
      entryBeforeScreens: Boolean(entry && screens && entry.nextElementSibling === screens)
    };
  });
  const expectedServiceScreens = ['facilities','jobs','requests','lost','community','unified'];
  if (!headingOrder.hasHeading || JSON.stringify(headingOrder.entryKeys) !== JSON.stringify(expectedServiceScreens) ||
      !headingOrder.headingBeforeEntry || !headingOrder.entryBeforeScreens) {
    throw new Error('The Services root must place its title, six destination cards, then the destination screens in that order: ' + JSON.stringify(headingOrder));
  }

  // The one Speed Dial remains available on the Services root and returns after scroll.
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(() => page.locator('body').evaluate(node =>
    node.classList.contains('is-services-shortcuts-visible')
  )).toBe(true);
  await expect.poll(() => page.locator('#hubaishQuickFabWrap').evaluate(node =>
    !node.classList.contains('is-scroll-hidden')
  )).toBe(true);
  const visibleServicesSpeedDial = await page.evaluate(() => {
    const read = id => {
      const node = document.querySelector(id);
      if (!node) return null;
      const style = getComputedStyle(node);
      return { opacity: style.opacity, visibility: style.visibility };
    };
    return { speedDial: read('#hubaishQuickFabWrap') };
  });
  for (const [name, value] of Object.entries(visibleServicesSpeedDial)) {
    if (!value || value.visibility === 'hidden' || Number(value.opacity) < 0.85) {
      throw new Error('The single Speed Dial must remain available on the Services root: ' + JSON.stringify(visibleServicesSpeedDial));
    }
  }
  const servicesShortcutScrollTop = await page.locator('#view-services .ux-services-entry').evaluate(node => {
    const rect = node.getBoundingClientRect();
    return Math.max(0, window.scrollY + rect.bottom + 48);
  });
  await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), servicesShortcutScrollTop);
  const servicesSpeedDial = page.locator('#hubaishQuickFabWrap');
  await expect.poll(() => servicesSpeedDial.evaluate(node =>
    node.classList.contains('is-scroll-hidden')
  )).toBe(true);
  await expect.poll(() => servicesSpeedDial.evaluate(node =>
    !node.classList.contains('is-scroll-hidden')
  )).toBe(true);
  const restoredServicesSpeedDial = await page.evaluate(() => {
    const read = id => {
      const node = document.querySelector(id);
      if (!node) return null;
      const style = getComputedStyle(node);
      return { opacity: style.opacity, visibility: style.visibility };
    };
    return { speedDial: read('#hubaishQuickFabWrap') };
  });
  for (const [name, value] of Object.entries(restoredServicesSpeedDial)) {
    if (!value || value.visibility === 'hidden' || Number(value.opacity) < 0.85) {
      throw new Error('The Speed Dial must return after scrolling stops: ' + JSON.stringify(restoredServicesSpeedDial));
    }
  }
  const servicesSpeedDialToggle = page.locator('#hubaishQuickFabToggle');
  if (await servicesSpeedDial.evaluate(node => node.classList.contains('is-open'))) {
    await servicesSpeedDialToggle.click();
    await expect(servicesSpeedDialToggle).toHaveAttribute('aria-expanded', 'false');
    await expect(servicesSpeedDial).not.toHaveClass(/is-open/);
  }
  await expect.poll(() => servicesSpeedDial.evaluate(node => {
    const style = getComputedStyle(node);
    return !node.classList.contains('is-scroll-hidden') &&
      style.visibility === 'visible' && Number(style.opacity) >= 0.99;
  })).toBe(true);
  await expect(servicesSpeedDialToggle).toBeVisible();
  await servicesSpeedDialToggle.evaluate(node => {
    const wrap = document.getElementById('hubaishQuickFabWrap');
    window.__servicesFabClickProbe = {
      buttonClicks: 0,
      documentClick: null,
      before: null
    };
    const rect = node.getBoundingClientRect();
    const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    window.__servicesFabClickProbe.before = {
      wrapperClass: wrap?.className || '',
      expanded: node.getAttribute('aria-expanded'),
      hitInsideButton: hit === node || node.contains(hit),
      hitTag: hit?.tagName || '',
      hitId: hit?.id || '',
      hitClass: typeof hit?.className === 'string' ? hit.className : ''
    };
    node.addEventListener('click', () => {
      window.__servicesFabClickProbe.buttonClicks += 1;
    });
    document.addEventListener('click', event => {
      window.__servicesFabClickProbe.documentClick = {
        targetTag: event.target?.tagName || '',
        targetId: event.target?.id || '',
        targetClass: typeof event.target?.className === 'string' ? event.target.className : '',
        insideWrapper: Boolean(wrap?.contains(event.target)),
        wrapperClass: wrap?.className || '',
        expanded: node.getAttribute('aria-expanded')
      };
    }, { once: true });
  });
  await servicesSpeedDialToggle.click();
  const servicesFabClickProbe = await page.evaluate(() => window.__servicesFabClickProbe || null);
  if (servicesFabClickProbe?.buttonClicks !== 1 ||
      servicesFabClickProbe?.documentClick?.expanded !== 'true' ||
      !servicesFabClickProbe?.documentClick?.wrapperClass.includes('is-open')) {
    throw new Error('Speed Dial click did not persist its open state: ' + JSON.stringify(servicesFabClickProbe));
  }
  await expect(servicesSpeedDialToggle).toHaveAttribute('aria-expanded', 'true');
  await expect(servicesSpeedDial).toHaveClass(/is-open/);
  await servicesSpeedDialToggle.click();
  await expect(servicesSpeedDialToggle).toHaveAttribute('aria-expanded', 'false');
  await expect(servicesSpeedDial).not.toHaveClass(/is-open/);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect.poll(() => page.locator('body').evaluate(node =>
    node.classList.contains('is-services-shortcuts-visible')
  )).toBe(true);

  await page.evaluate(() => {
    if (typeof window.HubaishUXOpenServices !== 'function') throw new Error('The services tab controller is not initialized.');
    window.HubaishUXOpenServices('jobs');
  });
  await expect(page.locator('#view-services [data-service-screen="jobs"]')).toBeVisible();
  await page.locator('#view-services #hubaishJobsPanel').waitFor({state:'visible',timeout:5000});
  await expect(page.locator('#jobListings .job-card')).toHaveCount(1);
  await expect(page.locator('#jobSeekers .job-card')).toHaveCount(1);
  await page.evaluate(() => window.HubaishUXOpenServices('community'));
  await expect(page.locator('#view-services [data-service-screen="community"]')).toBeVisible();
  await page.locator('#view-services [data-community-service-tab="activity"]').click();
  await expect(page.locator('#view-services [data-community-service-panel="activity"]')).toBeVisible();
  await page.locator('#reliefwebItems .book-store-card').first().waitFor({state:'visible',timeout:5000});
  await expect(page.locator('#reliefwebItems')).toContainText('تقرير إنساني تجريبي');
  await page.evaluate(() => window.HubaishUXOpenServices('jobs'));
  await expect(page.locator('#view-services [data-service-screen="jobs"]')).toBeVisible();
  await page.locator('#view-services #hubaishJobsPanel').waitFor({state:'visible',timeout:5000});
  await page.locator('#jobRegionFilter').selectOption('saudi');
  await page.locator('#jobCategoryFilter').selectOption('construction');
  await page.locator('#jobSearchInput').fill('بناء');
  await expect(page.locator('#jobListings .job-card')).toHaveCount(1);
  await page.locator('#jobSearchInput').fill('');
  await page.locator('#jobRegionFilter').selectOption('hubaish_ibb');
  await page.evaluate(() => window.HubaishJobsSwitchView('skills'));
  await expect(page.locator('#hubaishJobsPanel .job-view-panel[data-job-view-panel="skills"]')).toBeVisible();
  const jobSeekerRegion = page.locator('#jobSeekerRegionFilter');
  await expect(jobSeekerRegion).toHaveAttribute('data-custom-select-ready','true');
  await jobSeekerRegion.locator('xpath=..').locator('.custom-select-trigger').click();
  await page.locator('.custom-select-backdrop:not([hidden]) .custom-select-option').filter({hasText:'حبيش وإب'}).click();
  await expect(jobSeekerRegion).toHaveValue('hubaish_ibb');
  await page.evaluate(() => window.HubaishJobsSwitchView('jobs'));
  await expect(page.locator('#hubaishJobsPanel .job-view-panel[data-job-view-panel="jobs"]')).toBeVisible();
  await expect(page.locator('#officialJobListings .job-open-source-card')).toHaveCount(0);
  await expect(page.locator('#officialJobListings .job-empty-state')).toContainText('لا توجد فرص محددة حالياً');
  await expect(page.locator('#officialJobListings .job-portal-card')).toHaveCount(6);
  await page.evaluate(() => window.HubaishJobsSwitchView('add'));
  await expect(page.locator('#hubaishJobsPanel .job-view-panel[data-job-view-panel="add"]')).toBeVisible();
  await expect(page.locator('#jobAddButton')).toBeVisible();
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
  await jobPublishConsent.check();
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
  const communityTermsDialog=page.locator('#hubaishUgcConsentDialog');
  await communityTermsDialog.waitFor({state:'visible',timeout:5000});
  await communityTermsDialog.locator('input[type="checkbox"]').check();
  await communityTermsDialog.locator('button[type="submit"]').click();
  await communityTermsDialog.waitFor({state:'hidden',timeout:5000});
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
  await page.locator('#homeDashboard [data-home-destination="districts"]').click();
  await page.locator('#view-heritage.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#heritageDistrictsContent #view-uzal.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 5000 });
  if (await page.locator('#view-home .quick-searches [data-query]').count() < 4) throw new Error('Hubaish local quick-search shortcuts are missing.');
  const topbarState = await page.locator('.app-header').evaluate(node => ({
    height: node.getBoundingClientRect().height,
    overflow: getComputedStyle(node).overflow,
    subtitle: node.querySelector('.app-header-subtitle')?.textContent || ''
  }));
  if (!topbarState.subtitle.includes('خدمات • تراث • مجتمع') || topbarState.overflow === 'hidden' || topbarState.height < 68) {
    throw new Error('The mobile Smart Guide fixed header is clipped or its service/community subtitle is missing: ' + JSON.stringify(topbarState));
  }
  await page.waitForFunction(() => (window.HubaishKnowledge?.getData?.()?.landmarkRecords?.length || 0) >= 15, null, { timeout: 15000 });
  await page.waitForFunction(() => window.HubaishKnowledge?.getLiveData?.()?.landmarks?.some(item => item.id === 'qubbat-al-zum'), null, { timeout: 15000 });
  await page.locator('.nav-btn[data-tab="heritage"]').click();
  await page.locator('#view-heritage.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#view-heritage .heritage-shortcut[data-heritage-route="places"]').click();
  await page.locator('#heritagePlacesContent #view-places.active').waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForFunction(() => document.querySelectorAll('#knowledgePublicPlacesList .knowledge-card').length >= 15, null, { timeout: 10000 });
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
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 10000 });

  await openMorePage(page, 'explore');
  await expect(page.locator('#view-more [data-more-panel="explore"].active')).toBeVisible();
  await expect.poll(() => page.locator('#knowledgeLandmarksList .knowledge-card').count()).toBeGreaterThanOrEqual(15);
  const knowledgeCardCount = await page.locator('#knowledgeLandmarksList .knowledge-card').count();
  if (knowledgeCardCount < 15) throw new Error('Expected at least 15 in-district core landmark cards; received ' + knowledgeCardCount + '.');
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 5000 });
  const globalSearch = page.locator('#globalSearchInput');
  const resetGlobalResults = async () => page.locator('#globalSearchResults').evaluate(host => {
    host.replaceChildren();
    host.hidden = true;
  });
  const searchGlobally = async query => {
    await resetGlobalResults();
    await globalSearch.fill(query);
    try {
      await page.waitForFunction(() => {
        const host = document.querySelector('#globalSearchResults');
        return !!host && !host.hidden && !!host.querySelector('.unified-search-results, .unified-search-empty');
      }, null, { timeout: 10000 });
    } catch (error) {
      const diagnostic = await page.evaluate(queryText => {
        const input = document.querySelector('#globalSearchInput');
        const host = document.querySelector('#globalSearchResults');
        const result = window.HubaishLifeTools?.search?.(queryText) || [];
        return {
          query: queryText,
          inputValue: input?.value || '',
          inputBound: input?.dataset.unifiedBound || '',
          inputVisible: !!input && !!(input.offsetWidth || input.offsetHeight || input.getClientRects().length),
          activeElement: document.activeElement?.id || document.activeElement?.tagName || '',
          hostHidden: host?.hidden,
          hostText: host?.innerText || '',
          indexedResultCount: result.length,
          indexedTitles: result.slice(0, 8).map(item => item.title)
        };
      }, query);
      throw new Error('Unified search did not render results: ' + JSON.stringify(diagnostic) + ' (' + error.message + ')');
    }
  };
  await searchGlobally('مصنعة وحاظة');
  await page.waitForFunction(
    () => window.normalizeArabicText(document.querySelector('#globalSearchResults')?.innerText || '')
      .includes(window.normalizeArabicText('مصنعة وحاظة')),
    null,
    { timeout: 10000 }
  );
  if (!(await page.locator('#globalSearchResults').innerText()).includes('مصنعة وحاظة')) {
    throw new Error('Unified search did not return the Wuhaza heritage record.');
  }
  await searchGlobally('عزله');
  await page.waitForFunction(() => document.querySelectorAll('#globalSearchResults .unified-search-result').length >= 22, null, { timeout: 10000 });
  const districtResultCount = await page.locator('#globalSearchResults .unified-search-result').count();
  if (districtResultCount < 22) throw new Error('Standalone generic عزله must restore all 22 Hubaish district entries; found ' + districtResultCount + '.');
  await searchGlobally('عزله جبل عميقه');
  await page.waitForFunction(
    () => window.normalizeArabicText(document.querySelector('#globalSearchResults')?.innerText || '')
      .includes(window.normalizeArabicText('جبل عميقة')),
    null,
    { timeout: 10000 }
  );
  if (!(await page.locator('#globalSearchResults').innerText()).includes('جبل عميقة')) {
    throw new Error('Arabic search normalization did not match عزله جبل عميقه to جبل عميقة.');
  }
  await searchGlobally('ظلمه');
  await page.waitForFunction(
    () => window.normalizeArabicText(document.querySelector('#globalSearchResults')?.innerText || '')
      .includes(window.normalizeArabicText('ظلمة')),
    null,
    { timeout: 10000 }
  );
  const dhulmahSearchText = await page.locator('#globalSearchResults').innerText();
  const normalizedDhulmahResults = await page.evaluate(value => window.normalizeArabicText(value), dhulmahSearchText);
  const normalizedDhulmahName = await page.evaluate(() => window.normalizeArabicText('ظلمة'));
  if (!normalizedDhulmahResults.includes(normalizedDhulmahName)) {
    throw new Error('Arabic search did not match the unmarked spelling ظلمه to the locally marked spelling ظُلمة: ' + dhulmahSearchText);
  }
  await searchGlobally('المهندس صادق محمد محمد الناهي');
  await page.waitForFunction(
    () => document.querySelector('#globalSearchResults')?.innerText.includes('المهندس صادق محمد محمد الناهي'),
    null,
    { timeout: 10000 }
  );
  if (!(await page.locator('#globalSearchResults').innerText()).includes('المهندس صادق محمد محمد الناهي')) {
    throw new Error('Unified search did not return the published, sourced individual biography.');
  }
  await searchGlobally('صهبان');
  await page.waitForFunction(
    () => !!document.querySelector('#globalSearchResults .unified-search-empty'),
    null,
    { timeout: 10000 }
  );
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
  }, null, { timeout: 10000 });
  const voiceResults = await page.locator('#globalSearchResults').innerText();
  const normalizedVoiceResults = await page.evaluate(value => window.HubaishLifeTools.normalizeArabic(value), voiceResults);
  const normalizedLocalName = await page.evaluate(() => window.HubaishLifeTools.normalizeArabic('ظلمة'));
  if (!normalizedVoiceResults.includes(normalizedLocalName)) {
    throw new Error('Voice search did not normalize ظلمه into the local ظُلمة spelling.');
  }
  await globalSearch.fill('');
  await page.locator('.nav-btn[data-tab="heritage"]').click();
  await page.locator('#view-heritage .heritage-shortcut[data-heritage-route="districts"]').click();
  await page.locator('#view-uzal.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#uzalSearchInput').fill('عزله');
  if (await page.locator('#uzalList .uzal-card').count() !== 22) throw new Error('Standalone عزله in the district tab must restore all 22 entries.');
  await page.locator('#uzalSearchInput').fill('عز');
  if (await page.locator('#uzalList .uzal-card').count() !== 22) throw new Error('The partial generic query عز must restore all 22 district entries.');
  await page.locator('.nav-btn[data-tab="home"]').click();

  // Verify the language picker and navigation without changing persistent content.
  await page.locator('#languagePickerButton').click();
  await page.locator('[data-language="EN"]').click();
  await page.waitForFunction(() => document.documentElement.lang.toLowerCase() === 'en', null, { timeout: 10000 });
  await page.locator('.nav-btn[data-tab="heritage"]').click();
  await page.locator('#view-heritage .heritage-shortcut[data-heritage-route="history"]').click();
  await page.locator('#view-history.active').waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('.nav-btn[data-tab="heritage"]').click();
  await page.locator('#view-heritage .heritage-shortcut[data-heritage-route="places"]').click();
  await page.locator('#view-places.active').waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('#languagePickerButton').click();
  await page.locator('[data-language="AR"]').click();
  await page.waitForFunction(() => document.documentElement.lang.toLowerCase() === 'ar', null, { timeout: 10000 });

  // Check all twenty-two districts, the local assistant, and the protected archive viewer.
  await page.locator('.nav-btn[data-tab="heritage"]').click();
  await page.locator('#view-heritage .heritage-shortcut[data-heritage-route="districts"]').click();
  await page.locator('#view-uzal.active').waitFor({ state: 'visible', timeout: 10000 });
  const districtCount = await page.locator('#uzalList .uzal-card').count();
  if (districtCount !== 22) throw new Error('Expected 22 sub-district cards; received ' + districtCount + '.');
  await page.locator('#uzalSearchInput').fill('شباع');
  if (!(await page.locator('#uzalList').innerText()).includes('شباع')) throw new Error('Sub-district search failed.');
  await page.locator('#uzalSearchInput').fill('');
  if (await page.locator('#uzalList .uzal-card').count() !== 22) throw new Error('Clearing the district search did not restore all records.');

  await page.locator('.nav-btn[data-tab="heritage"]').click();
  await page.locator('#view-heritage.active').waitFor({ state: 'visible', timeout: 5000 });
  const libraryTab = page.locator('#view-heritage .heritage-shortcut[data-heritage-route="library"]');
  await expect(libraryTab).toBeVisible();
  await libraryTab.click();
  const libraryEntryHub = page.locator('#heritageLibraryContent .library-entry-hub');
  await expect(libraryEntryHub).toBeVisible();
  await page.locator('#heritageLibraryContent [data-library-entry="catalog"]').click();
  await expect(page.locator('#hubaishDigitalLibrary')).toBeVisible();
  await page.locator('#libraryCoverGrid .library-cover-card').first().waitFor({state:'visible',timeout:5000});
  await expect(page.locator('#libraryCoverGrid .library-cover-card')).toHaveCount(4);
  await expect(page.locator('#libraryAuthorCard')).toHaveCount(0);
  const libraryCatalogBack = page.locator('#view-heritage [data-heritage-screen="library"] [data-heritage-back]');
  const sourceArt = await page.locator('#libraryCoverGrid img').evaluateAll(nodes => nodes.map(node => ({
    source: node.getAttribute('src'),
    width: node.naturalWidth,
    height: node.naturalHeight
  })));
  if (sourceArt.length !== 4 || sourceArt.some(item => item.width < 1 || item.height < 1)) {
    throw new Error('The four official cover images must load from the bundled image assets: ' + JSON.stringify(sourceArt));
  }

  const libraryCoverCards = page.locator('#libraryCoverGrid .library-cover-card');
  await expect(libraryCoverCards.locator('button[disabled][aria-disabled="true"]')).toHaveCount(8);
  const firstLibraryBookTitle = await libraryCoverCards.first().locator('.library-cover-title').innerText();
  await libraryCoverCards.first().locator('.library-admin-request').click();
  const libraryRequestSheet = page.locator('#hubaishDualWhatsAppSheet');
  await expect(libraryRequestSheet).toBeVisible();
  await expect(libraryRequestSheet.locator('#hubaishContactMessagePreview')).toContainText(firstLibraryBookTitle);
  await expect(libraryRequestSheet.locator('.hubaish-contact-open')).toHaveCount(2);
  await libraryRequestSheet.locator('.hubaish-community-close').click();
  await expect(libraryRequestSheet).toBeHidden();
  await libraryCatalogBack.click();
  await expect(libraryEntryHub).toBeVisible();
  await page.locator('#heritageLibraryContent [data-library-entry="reader"]').click();
  await expect(page.locator('#libraryReader')).toBeVisible();
  await page.locator('#librarySectionTabs [data-library-section]').first().waitFor({state:'visible',timeout:5000});
  if (await page.locator('#librarySectionTabs [data-library-section]').count() !== 8) throw new Error('The reader must expose all seven knowledge sections plus All.');
  for (const theme of ['light', 'dark']) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    await expect(page.locator('#libraryReader')).toBeVisible();
    await expect(page.locator('#librarySectionTabs')).toBeVisible();
    const palette = await page.locator('#libraryReader').evaluate(node => ({
      background: getComputedStyle(node).backgroundColor,
      color: getComputedStyle(node).color
    }));
    if (!palette.background || !palette.color || palette.color === 'rgba(0, 0, 0, 0)') {
      throw new Error('The interactive reader has no readable ' + theme + ' palette: ' + JSON.stringify(palette));
    }
  }
  await expect(page.locator('#libraryPrivacyCover')).toBeHidden();
  await page.locator('#librarySectionTabs [data-library-section="all"]').click();
  await page.waitForFunction(() => {
    const host = document.querySelector('#libraryRecords');
    const count = document.querySelector('#libraryResultCount')?.textContent || '';
    return document.querySelector('#librarySectionTabs [data-library-section="all"]')?.getAttribute('aria-pressed') === 'true' &&
      host?.querySelectorAll('.library-record-card').length === 6 && /\u0665\u0665|55/.test(count);
  }, null, { timeout: 10000 });
  await page.locator('#libraryRecords .library-record-card').first().waitFor({state:'visible',timeout:5000});
  const firstPageCards = await page.locator('#libraryRecords .library-record-card').count();
  if (firstPageCards < 1 || firstPageCards > 6) throw new Error('The reader must show between one and six records per page, received: ' + firstPageCards);
  await page.locator('#libraryPagination').waitFor({state:'visible',timeout:5000});
  const firstPageTitle = await page.locator('#libraryRecords .library-record-card').first().innerText();
  await page.locator('#libraryPagination button').filter({hasText:'التالي'}).click();
  await page.waitForFunction(previousTitle => {
    const card = document.querySelector('#libraryRecords .library-record-card');
    return !!card && card.innerText !== previousTitle;
  }, firstPageTitle, { timeout: 5000 });
  await page.locator('#libraryRecords .library-record-card').first().waitFor({state:'visible',timeout:5000});
  const nextPageCards = await page.locator('#libraryRecords .library-record-card').count();
  const nextPageTitle = await page.locator('#libraryRecords .library-record-card').first().innerText();
  if (nextPageCards < 1 || nextPageCards > 6 || nextPageTitle === firstPageTitle) throw new Error('The library next-page action did not switch to a new six-record slice.');
  await page.locator('#librarySearchInput').fill('وحاظة');
  await page.waitForFunction(() => {
    const titles = [...document.querySelectorAll('#libraryRecords .library-record-title')].map(node => node.textContent || '');
    return titles.some(title => title.includes('وحاظة'));
  }, null, { timeout: 5000 });
  if (await page.locator('#libraryRecords .library-record-card').count() === 0) throw new Error('Internal Arabic library search returned no matching Wuhaza entry.');
  await page.locator('#librarySearchInput').fill('');
  await page.locator('#libraryFontIncrease').click();
  await page.locator('#libraryFontDecrease').click();
  await page.locator('#libraryLineSpacing').evaluate(node=>{node.value='2.05';node.dispatchEvent(new Event('input',{bubbles:true}))});
  await page.locator('#libraryPrivacyToggle').click();
  await expect(page.locator('#libraryPrivacyCover')).toBeVisible();
  await page.locator('#libraryPrivacyReveal').click();
  await expect(page.locator('#libraryPrivacyCover')).toBeHidden();
  await page.locator('#libraryPrivacyToggle').click();
  await expect(page.locator('#libraryPrivacyCover')).toBeVisible();
  await page.locator('.nav-btn[data-tab="more"]').click();
  await expect(page.locator('#libraryReader')).toHaveClass(/is-covered/);
  await page.locator('#view-more.active').waitFor({state:'visible',timeout:5000});
  await openMorePage(page, 'explore');
  await page.locator('#view-more [data-more-panel="explore"].active').waitFor({state:'visible',timeout:5000});
  await page.locator('#flagshipOverviewTitle').click();
  const geoSummary=await page.locator('#geoProfileIntro').evaluate(node=>({clamp:getComputedStyle(node).webkitLineClamp,lines:node.getBoundingClientRect().height/parseFloat(getComputedStyle(node).lineHeight)}));
  if(geoSummary.clamp!=='3'||geoSummary.lines>3.2)throw new Error('The geographic profile summary must show only three lines in the encyclopedia: '+JSON.stringify(geoSummary));
  await page.locator('.nav-btn[data-tab="heritage"]').click();
  await page.locator('#view-heritage.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#view-heritage .heritage-shortcut[data-heritage-route="districts"]').click();
  await page.locator('#heritageDistrictsContent:not([hidden])').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#heritageDistrictsContent [data-heritage-open-atlas]').click();
  await page.locator('#districtAtlas').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#districtAtlas').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('#districtAtlasStatus')?.textContent?.includes('آخر مراجعة للبيانات'), null, { timeout: 10000 });
  if (await page.locator('#districtAtlas .ha-stat-card').count() !== 6) throw new Error('District factbook must render six source-backed administrative and demographic statistics.');
  if (await page.locator('#districtAtlas .ha-subdistrict-chips > .ha-subdistrict-chip, #districtAtlas .ha-subdistrict-chips > [data-atlas-subdistrict-card="true"]').count() !== 22) throw new Error('District factbook must render all 22 reference sub-districts, including enhanced cards, without asserting official approval.');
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
  await page.locator('.nav-btn[data-tab="more"]').click();
  await page.locator('#view-more.active').waitFor({ state: 'visible', timeout: 5000 });
  const moreTabButtons = page.locator('#view-more .more-tab-button');
  const morePanelKeys = await page.locator('#view-more [data-more-panel]').evaluateAll(nodes => nodes.map(node => node.dataset.morePanel));
  if (await moreTabButtons.count() !== 7 ||
      JSON.stringify(morePanelKeys) !== JSON.stringify(['assistant','explore','gallery','contribute','settings','offline','admin'])) {
    throw new Error('More view must preserve the seven requested guide, community and application destinations. ' +
      JSON.stringify({ buttons: await moreTabButtons.count(), panels: morePanelKeys }));
  }
  await openMorePage(page, 'explore');
  const explorePanel = page.locator('#view-more [data-more-panel="explore"]');
  await explorePanel.waitFor({ state: 'visible', timeout: 5000 });
  await expect(explorePanel.locator('#hubaishGallery')).toHaveCount(0);
  await expect(explorePanel.locator('#unverifiedHistoricalRecordsList')).toHaveCount(1);
  await expect(explorePanel.locator('.related-region-panel')).toContainText('سجلات تاريخية');
  await expect(explorePanel.locator('#cloudAdminCard')).toHaveCount(0);
  await openMorePage(page, 'gallery');
  const galleryPanel = page.locator('#view-more [data-more-panel="gallery"]');
  await galleryPanel.waitFor({ state: 'visible', timeout: 5000 });
  await expect(galleryPanel.locator('#hubaishGallery')).toHaveCount(1);
  await expect(galleryPanel.locator('#unverifiedHistoricalRecordsList')).toHaveCount(0);
  await expect(galleryPanel.locator('#cloudAdminCard')).toHaveCount(0);

  await page.locator('.nav-btn[data-tab="services"]').click();
  const servicesPane=page.locator('#view-services.active');
  await servicesPane.waitFor({state:'visible',timeout:5000});
  await expect(servicesPane.locator('#hubaishServicesPanel')).toHaveCount(1);
  await page.evaluate(() => {
    for (let attempts = 0; attempts < 10 && window.HubaishUXServicesBack?.(); attempts += 1) {}
  });
  await expect(page.locator('#view-services .ux-services-entry')).toBeVisible();
  const facilitiesEntry = page.locator('#view-services .ux-services-entry-card[data-services-open="facilities"]');
  await expect(facilitiesEntry).toBeVisible();
  await facilitiesEntry.click();
  await expect(page.locator('#view-services [data-service-screen="facilities"]')).toBeVisible();
  await page.locator('#view-services [data-facilities-tab="directory"]').click();
  const servicesMapDetails = page.locator('#view-services .services-map-details');
  if (!(await servicesMapDetails.evaluate(node => node.open))) await servicesMapDetails.locator(':scope > summary').click();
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
  await page.locator('#view-services [data-facilities-tab="education"]').click();
  await expect(page.locator('#view-services [data-facilities-panel="education"]')).toBeVisible();
  await expect(page.locator('#openServiceContribution')).toBeVisible();
  await page.locator('#openServiceContribution').click();
  const serviceDrawer=page.locator('dialog.ux-drawer[open]');
  await expect(serviceDrawer).toBeVisible();
  const serviceForm=serviceDrawer.locator('#serviceContributionForm');
  await expect(serviceForm.locator('#serviceCategory option')).toHaveCount(10);
  await expect(serviceForm.locator('#serviceEvidence option')).toHaveCount(5);
  await serviceForm.locator('#serviceName').fill('اختبار خدمة آلية');
  await serviceForm.locator('#serviceCategory').selectOption('health');
  await page.evaluate(() => {
    window.__qaServiceLocationEvents = [];
    const log = event => {
      const node = event.target;
      if (node?.id === 'serviceLocation') window.__qaServiceLocationEvents.push({
        type:event.type,value:node.value,connected:node.isConnected,
        parent:node.parentElement?.className||'',drawer:!!node.closest('dialog.ux-drawer[open]')
      });
    };
    ['focus','input','change','blur'].forEach(type=>document.addEventListener(type,log,true));
  });
  await serviceForm.locator('#serviceLocation').fill('ربع ظلمة');
  await page.waitForTimeout(250);
  const serviceLocationDiagnostic = await page.evaluate(() => ({
    matches:[...document.querySelectorAll('#serviceLocation')].map(node=>({
      value:node.value,connected:node.isConnected,parent:node.parentElement?.className||'',
      drawer:!!node.closest('dialog.ux-drawer[open]')
    })),
    forms:[...document.querySelectorAll('#serviceContributionForm')].map(node=>({
      connected:node.isConnected,drawer:!!node.closest('dialog.ux-drawer[open]'),
      location:node.querySelector('#serviceLocation')?.value||''
    })),
    events:window.__qaServiceLocationEvents||[]
  }));
  if(!serviceLocationDiagnostic.matches.some(item=>item.value==='ربع ظلمة'&&item.drawer)){
    throw new Error('Service location value did not persist in the open drawer: '+JSON.stringify(serviceLocationDiagnostic));
  }
  // The DOM snapshot above verifies the exact filled value in the moved drawer.
  // The final intercepted POST below also verifies that the server receives it.
  await expect(serviceForm.locator('#serviceName')).toHaveValue('اختبار خدمة آلية');
  await serviceForm.locator('#serviceDescription').fill('مساهمة اصطناعية لا تمثل خدمة حقيقية. للاختبار فقط.');
  await serviceForm.locator('#serviceEvidence').selectOption('dated_project');
  await serviceForm.locator('#serviceSource').fill('اختبار Playwright');
  await serviceForm.locator('#serviceUrl').fill('https://example.com/service');
  await serviceForm.locator('#serviceContact').fill('700000000');
  await expect(page.locator('body')).toHaveClass(/is-speed-dial-context-hidden/);
  const fabHidden=await page.locator('#hubaishQuickFabWrap').evaluate(node=>getComputedStyle(node).visibility==='hidden');
  if(!fabHidden)throw new Error('The Speed Dial must temporarily hide while a form field has focus.');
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
    const fieldDiagnostics = await serviceForm.evaluate(form => [...form.querySelectorAll('input,select,textarea')].map(control => ({
      id: control.id,
      value: control.type === 'checkbox' ? control.checked : control.value,
      required: control.required,
      valid: control.checkValidity(),
      message: control.validationMessage,
      ariaInvalid: control.getAttribute('aria-invalid'),
      fieldError: control.closest('.service-field,.service-consent')?.querySelector('.field-error')?.textContent || ''
    })));
    throw new Error('Service form submit did not reach its request handler: ' + JSON.stringify({
      ...submitDiagnostics,
      requestObserved: Boolean(observedPost),
      fieldDiagnostics,
      recentPageErrors: pageErrors.slice(-5)
    }));
  }
  await expect(serviceForm.locator('#serviceContributionStatus')).toContainText('تم استلام المساهمة', {timeout:10000});
  const servicePayload=mockedSubmissions.find(item=>item.type==='service'&&item.title==='اختبار خدمة آلية');
  if(!servicePayload||servicePayload.location!=='ربع ظلمة'||servicePayload.serviceCategory!=='health'||servicePayload.evidenceTier!=='dated_project'||servicePayload.publicContact!==false||servicePayload.contact!=='700000000') {
    throw new Error('Service contribution must send the evidence category, tier, private contact and explicit consent.');
  }
  if(await servicesPane.locator('.service-card').filter({hasText:'اختبار خدمة آلية'}).count()!==0)throw new Error('Pending service submissions must not appear in the public services list.');
  await serviceDrawer.locator('.ux-drawer-close').click();
  await expect(serviceDrawer).toHaveCount(0);
  if(await servicesPane.locator('.service-card').count()<1)throw new Error('Source-backed local services must remain visible while pending submissions stay private.');
  await dismissHoopoeGuide(page);
  await page.locator('.nav-btn[data-tab="more"]').click();
  await page.locator('#view-more.active').waitFor({state:'visible',timeout:5000});
  await dismissHoopoeGuide(page);
  await openMorePage(page, 'gallery');
  await page.locator('#view-more [data-more-panel="gallery"].active').waitFor({state:'visible',timeout:5000});
  await dismissHoopoeGuide(page);
  await page.locator('#languagePickerButton').click();
  await page.locator('[data-language="EN"]').click();
  await page.waitForFunction(()=>document.documentElement.lang.toLowerCase()==='en'&&document.querySelector('#hubaishGallery .heritage-gallery-heading .section-title')?.textContent.includes('Hubaish Heritage Photo & Video Archive'), null, {timeout:5000});
  await dismissHoopoeGuide(page);
  await page.locator('#languagePickerButton').click();
  await page.locator('[data-language="AR"]').click();
  await page.waitForFunction(()=>document.documentElement.lang.toLowerCase()==='ar', null, {timeout:5000});
  const galleryLanguageDiagnostic=await page.evaluate(()=>({
    lang:document.documentElement.lang,
    title:document.querySelector('#hubaishGallery .heritage-gallery-heading .section-title')?.textContent,
    allTitles:[...document.querySelectorAll('#hubaishGallery .section-title')].map(node=>({text:node.textContent,parent:node.parentElement?.className})),
    rootChildren:[...document.querySelector('#hubaishGallery')?.children||[]].map(node=>({tag:node.tagName,className:node.className,text:node.textContent?.slice(0,100)})),
    galleryApi:typeof window.HubaishGallery?.render,
    gallerySection:document.querySelector('#view-more [data-more-panel="gallery"]')?.className,
    rootParent:document.querySelector('#hubaishGallery')?.parentElement?.className,
    dispatchers:document.querySelectorAll('#hubaishGallery .section-title').length
  }));
  if(!String(galleryLanguageDiagnostic.title||'').includes('أرشيف صور وفيديوهات حبيش التراثي')){
    throw new Error('Gallery Arabic localization did not update: '+JSON.stringify({galleryLanguageDiagnostic,pageErrors,consoleErrors:consoleErrors.slice(-8)}));
  }
  const galleryHeading=(await page.locator('#hubaishGallery .heritage-gallery-heading .section-title').innerText()).trim();
  if(!galleryHeading.includes('أرشيف صور وفيديوهات حبيش التراثي'))throw new Error('Gallery heading must read أرشيف صور وفيديوهات حبيش التراثي; received: '+galleryHeading);

  // Exact district matching must outrank neighbouring landmarks and archive records.
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#hubaishQuickFabToggle').click();
  await expect(page.locator('#hubaishQuickFabWrap')).toHaveClass(/is-open/);
  await page.locator('#hubaishQuickFabMenu [data-daily-tool="qibla"]').click();
  const dailyToolsDialog = page.locator('#hubaishDailyToolsDialog[open]');
  await expect(dailyToolsDialog).toBeVisible();
  await expect(dailyToolsDialog.locator('[data-daily-tool-tab="qibla"]')).toHaveAttribute('aria-selected','true');
  await page.locator('#qiblaManualButton').click();
  await expect(page.locator('#qiblaManualControls')).toBeVisible();
  await expect(page.locator('#qiblaBearingValue')).toContainText('\u00b0');
  await page.locator('#qiblaManualHeading').fill('123');
  await expect(page.locator('#qiblaManualValue')).toContainText('123');
  await dailyToolsDialog.locator('[data-daily-tool-tab="exchange"]').click();
  await expect(page.locator('#currencyAmount')).toBeVisible();
  await expect(page.locator('#marketUsdBuy')).toHaveText('530');
  await expect(page.locator('#marketUsdSell')).toHaveText('533');
  await expect(page.locator('#marketSarBuy')).toHaveText('139.5');
  await expect(page.locator('#marketSarSell')).toHaveText('140.2');
  await page.locator('#currencyAmount').fill('1000');
  const readLocalizedAmount = async () => page.locator('#currencyResult').evaluate(node => {
    const digits = '٠١٢٣٤٥٦٧٨٩';
    const normalized = node.textContent
      .replace(/[\u0660-\u0669]/g, digit => String(digits.indexOf(digit)))
      .replace(/[\u066c,]/g, '')
      .replace(/[\u066b]/g, '.');
    const numeric = normalized.replace(/[^0-9.]/g, '');
    return numeric ? Number(numeric) : NaN;
  });
  const sanaaSarResult = await readLocalizedAmount();
  if (!Number.isFinite(sanaaSarResult) || Math.abs(sanaaSarResult - (1000 / 140.2)) > 0.00011) {
    throw new Error('Sanaa/Ibb YER\u2192SAR conversion must use the market sell rate 140.2; received ' + sanaaSarResult);
  }
  await page.locator('#currencyFrom').selectOption('USD');
  await page.locator('#currencyTo').selectOption('YER');
  await page.locator('#currencyAmount').fill('2');
  const sanaaUsdResult = await readLocalizedAmount();
  if (Math.abs(sanaaUsdResult - 1060) > 0.0001) throw new Error('Sanaa/Ibb USD\u2192YER conversion must use the buy rate 530; received ' + sanaaUsdResult);
  await page.locator('[data-exchange-market="aden"]').click();
  await expect(page.locator('#marketUsdBuy')).toHaveText('1,568');
  await expect(page.locator('#marketUsdSell')).toHaveText('1,579');
  await expect(page.locator('#marketSarBuy')).toHaveText('410');
  await expect(page.locator('#marketSarSell')).toHaveText('413');
  const adenUsdResult = await readLocalizedAmount();
  if (Math.abs(adenUsdResult - 3136) > 0.0001) throw new Error('Aden USD\u2192YER conversion must use the buy rate 1,568; received ' + adenUsdResult);
  await page.locator('#currencyFrom').selectOption('YER');
  await page.locator('#currencyTo').selectOption('SAR');
  await page.locator('#currencyAmount').fill('1000');
  const adenSarResult = await readLocalizedAmount();
  if (Math.abs(adenSarResult - (1000 / 413)) > 0.00011) throw new Error('Aden YER\u2192SAR conversion must use the market sell rate 413; received ' + adenSarResult);
  await dailyToolsDialog.locator('[data-daily-tool-tab="weather"]').click();
  await expect(page.locator('#weatherTemperature')).toHaveText('22\u00b0');
  await expect(page.locator('#weatherHigh')).toContainText('29\u00b0');
  await expect(page.locator('#weatherLow')).toContainText('16\u00b0');
  await expect(page.locator('#weatherRainChance')).toContainText('35%');
  await expect(page.locator('#weatherHumidity')).toContainText('61%');
  await expect(page.locator('#weatherSunrise')).toContainText('06:15');
  await expect(page.locator('#weatherSunset')).toContainText('17:50');
  const responsiveTheme = await page.evaluate(() => {
    const root = document.documentElement;
    const originalTheme = root.dataset.theme;
    const daily = document.querySelector('#hubaishDailyToolsDialog');
    const dailyTab = daily?.querySelector('.hubaish-now-tab:not(.is-active)');
    const services = document.querySelector('#view-services .ux-services-entry-grid');
    const admin = document.querySelector('#cloudAdminPanel .ux-admin-tabs');
    root.dataset.theme = 'dark';
    const dark = {
      surface: getComputedStyle(daily).backgroundColor,
      tab: getComputedStyle(dailyTab).color,
      transparentTab: getComputedStyle(dailyTab).backgroundColor
    };
    root.dataset.theme = 'light';
    const light = {
      surface: getComputedStyle(daily).backgroundColor,
      tab: getComputedStyle(dailyTab).color,
      transparentTab: getComputedStyle(dailyTab).backgroundColor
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
  if (responsiveTheme.dark.surface === responsiveTheme.light.surface ||
      responsiveTheme.dark.surface === 'rgba(0, 0, 0, 0)' ||
      responsiveTheme.dark.tab === responsiveTheme.dark.surface ||
      responsiveTheme.light.tab === responsiveTheme.light.surface) {
    throw new Error('Daily tools must retain distinct, readable surface and inactive-tab colors in dark and light themes: ' + JSON.stringify(responsiveTheme));
  }
  if (responsiveTheme.viewport <= 700 && (responsiveTheme.serviceColumns !== 2 || responsiveTheme.adminColumns !== 2)) {
    throw new Error('Mobile service and admin navigation must render as a 2\u00d72 grid: ' + JSON.stringify(responsiveTheme));
  }
  // The following global-search checks target the Home page underneath the
  // daily-tools sheet. Close the modal first so a focus trap cannot steal the
  // search input and make an otherwise working search look broken.
  await dailyToolsDialog.locator('.experience-dialog-close').click();
  await expect(dailyToolsDialog).not.toBeVisible();
  await expect(page.locator('#globalSearchInput')).toBeVisible();
  await searchGlobally('عزلة شباع');
  try {
    await page.waitForFunction(
      () => document.querySelector('#globalSearchResults .unified-search-result .item-title')?.textContent.trim() === 'عزلة شباع',
      null,
      { timeout: 5000 }
    );
  } catch (error) {
    const diagnostic = await page.locator('#globalSearchResults').innerText().catch(() => '');
    throw new Error('Exact district search must place عزلة شباع first. Actual results: ' + diagnostic.slice(0, 1200) + ' (' + error.message + ')');
  }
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
  await page.waitForFunction(() => document.querySelector('#uzalList [data-explore-id="شباع"]')?.classList.contains('navigation-highlight'), null, { timeout: 5000 });
  if (!await exactDistrictCard.evaluate(node => node.classList.contains('navigation-highlight'))) throw new Error('Direct district navigation must open the districts pane and highlight the exact card.');
  await page.locator('#navigationReturn').click();
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 5000 });
  if (!await page.locator('#navigationReturn').isHidden()) throw new Error('Return-to-origin must hide after restoring the previous page position.');
  await page.locator('#globalSearchInput').fill('');
  await page.locator('.nav-btn[data-tab="more"]').click();
  await page.locator('#view-more.active').waitFor({ state: 'visible', timeout: 5000 });
  await openMorePage(page, 'gallery');
  await page.locator('#view-more [data-more-panel="gallery"].active').waitFor({ state: 'visible', timeout: 5000 });

  // Gallery must hide the withdrawn Marwaha image and support a responsive video lightbox.
  // The gallery module persists its last filter across nested-page navigation.
  // Reset to All before asserting the combined photo and video records.
  await page.locator("#hubaishGallery [data-gallery-filter=\"all\"]").click();
  await page.locator('#heritageGalleryCount').waitFor({ state: 'visible', timeout: 10000 });
  const galleryCards = page.locator('#heritageGalleryGrid .heritage-gallery-card');
  await page.waitForFunction(() => Number(document.querySelector('#heritageGalleryCount')?.textContent) === 2, null, { timeout: 10000 });
  const galleryCardDiagnostics=await page.evaluate(()=>{
    const rows=window.HubaishCloud?.exportData?.()?.landmarks||[];
    return {
      cardIds:[...document.querySelectorAll('#heritageGalleryGrid .heritage-gallery-card')].map(node=>node.dataset.galleryMediaId||''),
      testRows:rows.filter(row=>String(row.id||'').startsWith('runtime-gallery-')).map(row=>({id:row.id,media_type:row.media_type,image_url:row.image_url,video_url:row.video_url})),
      rowCount:rows.length
    };
  });
  if (await galleryCards.count() !== 2) throw new Error('The local gallery test fixture must show one QA photo and one test video; no unsupported live photo is seeded. '+JSON.stringify(galleryCardDiagnostics));
  if (await galleryCards.filter({ hasText: 'نقش مسجد مروحة الأثري' }).count()) throw new Error('The withdrawn Marwaha inscription image card is still visible.');
  const galleryImages=page.locator('#heritageGalleryGrid .heritage-gallery-card img');
  for(let imageIndex=0;imageIndex<await galleryImages.count();imageIndex++){
    const image=galleryImages.nth(imageIndex);
    await image.scrollIntoViewIfNeeded();
    await image.evaluate(node=>node.decode().catch(()=>{}));
  }
  const imageWidths=await galleryImages.evaluateAll(nodes=>nodes.map(node=>({src:node.currentSrc||node.src,naturalWidth:node.naturalWidth,complete:node.complete})));
  if(imageWidths.some(image=>!image.complete||image.naturalWidth===0))throw new Error('A visible gallery image is broken (naturalWidth === 0): '+JSON.stringify(imageWidths));
  await openMorePage(page, 'explore');
  await page.locator('#view-more [data-more-panel="explore"].active').waitFor({state:'visible',timeout:5000});
  await expect(page.locator('#view-more [data-more-panel="explore"] #heritageKnowledgePanel')).toHaveCount(1);
  const landmarkList=page.locator('#knowledgeLandmarksList');
  const landmarkAccordion=landmarkList.locator('xpath=ancestor::details[1]');
  await landmarkAccordion.locator('xpath=./summary').waitFor({state:'visible',timeout:5000});
  if (!(await landmarkAccordion.getAttribute('open'))) await landmarkAccordion.locator('xpath=./summary').click();
  await landmarkList.waitFor({state:'visible',timeout:5000});
  const landmarkArchiveText=await landmarkList.innerText();
  if (!landmarkArchiveText.includes('مسجد مروحة')) throw new Error('The Marwaha Mosque landmark record must remain available after opening the Explore knowledge accordion.');
  await expect(landmarkList.locator('[data-knowledge-id="marwaha-mosque"]')).toHaveCount(1);
  await openMorePage(page, 'gallery');
  await page.locator('#view-more [data-more-panel="gallery"].active').waitFor({state:'visible',timeout:5000});
  await page.locator('#hubaishGallery [data-gallery-filter="photos"]').click();
  if (await galleryCards.count() !== 1) throw new Error('The Photos filter must show the single isolated QA photo fixture.');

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
  if (!glightboxAudit || glightboxAudit.elements.length !== 1 ||
      glightboxAudit.elements.some(item => item.type !== 'image' || /\.(?:mp4|webm)(?:$|\?)/i.test(item.href)) ||
      !glightboxAudit.touchNavigation || !glightboxAudit.loop ||
      !glightboxAudit.zoomable || !glightboxAudit.keyboardNavigation) {
    throw new Error('GLightbox must receive only the isolated QA photo with mobile navigation and zoom enabled: ' + JSON.stringify(glightboxAudit));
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
  if (await galleryCards.count() !== 2) throw new Error('The All filter must restore the QA photo and video fixtures.');
  await openMorePage(page, 'explore');
  await page.locator('#view-more [data-more-panel="explore"].active').waitFor({state:'visible',timeout:5000});
  await expect(page.locator('#view-more [data-more-panel="gallery"] #heritageKnowledgePanel')).toHaveCount(0);
  await expect(page.locator('#view-more [data-more-panel="explore"] #heritageKnowledgePanel')).toHaveCount(1);

  const peopleList = page.locator('#knowledgePeopleList');
  const peopleAccordion = peopleList.locator('xpath=ancestor::details[1]');
  await peopleAccordion.locator('xpath=./summary').waitFor({state:'visible',timeout:5000});
  if (!(await peopleAccordion.getAttribute('open'))) await peopleAccordion.locator('xpath=./summary').click();
  await peopleList.waitFor({state:'visible',timeout:5000});
  const sadiqText = await peopleList.innerText();
  if (!sadiqText.includes('صادق محمد محمد الناهي')) throw new Error('The sourced Sadiq profile must remain available after opening the People knowledge accordion.');
  await openMorePage(page, 'assistant');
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
  await page.waitForFunction(() => [...document.querySelectorAll('#aiChatLog .assistant-action-row button')].some(button => button.textContent?.includes('مدرسة الزواحي')), null, { timeout: 10000 }).catch(async error => {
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
  await page.locator('#placesList .navigation-highlight, #knowledgePublicPlacesList .navigation-highlight, #knowledgeSchoolsList .navigation-highlight').waitFor({state:'visible',timeout:5000}).catch(async error=>{
    const diagnostic=await page.evaluate(()=>({
      activeViews:[...document.querySelectorAll('.view-section.active')].map(node=>node.id),
      schoolListExists:!!document.querySelector('#knowledgeSchoolsList'),
      schoolCards:[...document.querySelectorAll('#knowledgeSchoolsList [data-knowledge-id]')].map(node=>({
        id:node.dataset.knowledgeId,
        title:node.querySelector('.item-title, h2, h3, h4')?.textContent||'',
        classes:node.className
      })),
      schoolRecord:window.HubaishKnowledge?.getRecord?.('al-zawahi-school')||null,
      navigationReturnHidden:document.querySelector('#navigationReturn')?.hidden??null,
      navigationReturnText:document.querySelector('#navigationReturn')?.textContent||'',
      toast:document.querySelector('#toast')?.textContent||'',
      chatActionButtons:[...document.querySelectorAll('#aiChatLog .assistant-action-row button')].map(node=>node.textContent)
    }));
    throw new Error('School navigation did not highlight a card: '+JSON.stringify(diagnostic)+' ('+error.message+')');
  });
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
      await page.waitForFunction(() => document.querySelector('#uzalList [data-explore-id="شباع"]')?.classList.contains('navigation-highlight'), null, {timeout:5000}).catch(async error=>{
        const diagnostic=await page.evaluate(()=>({
          activeViews:[...document.querySelectorAll('.view-section.active')].map(node=>node.id),
          returnHidden:document.querySelector('#navigationReturn')?.hidden??null,
          toast:document.querySelector('#toast')?.textContent||'',
          targets:[...document.querySelectorAll('#uzalList [data-explore-id]')].filter(node=>node.dataset.exploreId==='شباع').map(node=>({id:node.dataset.exploreId,classes:node.className,title:node.textContent.slice(0,100)})),
          allTargets:[...document.querySelectorAll('#uzalList [data-explore-id]')].slice(0,24).map(node=>({id:node.dataset.exploreId,classes:node.className})),
          mutations:window.__uzalMutationAudit||[]
        }));
        throw new Error('District action did not retain navigation highlight: '+JSON.stringify(diagnostic)+' ('+error.message+')');
      });
      if(!await assistantDistrict.evaluate(node=>node.classList.contains('navigation-highlight')))throw new Error('Assistant district action must highlight the exact selected district card.');
      await page.locator('#navigationReturn').click();
      await page.locator('#view-more.active').waitFor({state:'visible',timeout:5000});
      await page.locator('#aiModal.open').waitFor({state:'visible',timeout:5000});
    }else if(prompt==='اقترح جولة من المعالم المنشورة'){
      for(const name of ['مصنعة وحاظة','قلعة خدد','بين الدور','الزواحي'])if(!replyText.includes(name))throw new Error('Published heritage tour is missing '+name);
      if(await actionRow.locator('button').count()!==4)throw new Error('Published heritage tour must provide four direct record actions.');
      const firstHeritageAction=await actionRow.locator('button').first().innerText();
      await actionRow.locator('button').first().click();
      await page.locator('#view-places.active').waitFor({state:'visible',timeout:5000});
      await page.locator('#placesList .navigation-highlight, #knowledgePublicPlacesList .navigation-highlight, #knowledgeSchoolsList .navigation-highlight').waitFor({state:'visible',timeout:5000}).catch(async error=>{
        const diagnostic=await page.evaluate(()=>({
          activeViews:[...document.querySelectorAll('.view-section.active')].map(node=>node.id),
          currentUrl:location.hash,
          returnHidden:document.querySelector('#navigationReturn')?.hidden??null,
          returnText:document.querySelector('#navigationReturn')?.textContent||'',
          toast:document.querySelector('#toast')?.textContent||'',
          publicCards:[...document.querySelectorAll('#knowledgePublicPlacesList [data-knowledge-id],#knowledgeSchoolsList [data-knowledge-id]')].slice(0,60).map(node=>({
            id:node.dataset.knowledgeId,title:node.querySelector('.knowledge-card-title,.item-title,h2,h3,h4')?.textContent||'',
            classes:node.className
          })),
          baseTargets:[...document.querySelectorAll('#placesList [data-explore-id]')].slice(0,30).map(node=>({
            id:node.dataset.exploreId,title:node.querySelector('.item-title,h2,h3,h4')?.textContent||'',
            classes:node.className
          })),
          knowledge:window.HubaishKnowledge?.search?.('مصنعة وحاظة')?.map(item=>({id:item.id,title:item.title,category:item.category}))
        }));
        throw new Error('Published heritage tour action did not highlight its card ('+firstHeritageAction+'): '+JSON.stringify(diagnostic)+' ('+error.message+')');
      });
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
  await page.waitForFunction(() => document.querySelector('#workerHealthStatus')?.textContent?.includes('متصل بسحابة دليل حبيش'), null, { timeout: 8000 });
  await page.locator('#workerHealthRefresh').click();
  await page.waitForFunction(() => document.querySelector('#workerHealthStatus')?.textContent?.includes('متصل بسحابة دليل حبيش'), null, { timeout: 8000 });
  await openMorePage(page, 'assistant');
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
  await page.locator('.nav-btn[data-tab="services"]').click();
  await page.locator('#view-services.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.evaluate(() => {
    for (let attempts = 0; attempts < 10 && window.HubaishUXServicesBack?.(); attempts += 1) {}
  });
  await expect(page.locator('#view-services .ux-services-entry')).toBeVisible();
  await page.locator('#view-services .ux-services-entry-card[data-services-open="community"]').click();
  await page.locator('#view-services [data-community-service-tab="contribute"]').click();
  await expect(page.locator('#view-services [data-community-service-panel="contribute"]')).toBeVisible();
  await page.locator('#view-services [data-ux-panel="community"] #communityContributePanel').waitFor({ state: 'visible', timeout: 5000 });
  const modalForms = [
    { selector: '#landmarkContributionForm', type: 'landmark' },
    { selector: '#figureContributionForm', type: 'figure' },
    { selector: '#photoContributionForm', type: 'photo' },
    { selector: '#initiativeContributionForm', type: 'initiative' }
  ];
  const qaPhotoPath = resolve(root, 'www/icons/icon-192.png');
  await page.evaluate(() => {
    window.__qaVisitorMediaFetchTrace=[];
    const originalFetch=window.fetch.bind(window);
    window.fetch=async(input,init)=>{
      let url='';
      try{url=typeof input==='string'?input:input?.url||String(input)}catch{}
      const tracked=url.startsWith('data:')||url.includes('/public/photo-submissions');
      try{
        const response=await originalFetch(input,init);
        if(tracked)window.__qaVisitorMediaFetchTrace.push({url:url.slice(0,160),status:response.status,ok:response.ok});
        return response;
      }catch(error){
        if(tracked)window.__qaVisitorMediaFetchTrace.push({url:url.slice(0,160),error:String(error?.message||error)});
        throw error;
      }
    };
  });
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
      await form.locator('[name="photographer"]').fill('اسم مصوّر الاختبار');
      await form.locator('input[type="file"]').setInputFiles(qaPhotoPath);
    }
    await form.locator('[name="publishConsent"]').check();
    await form.locator('button[type="submit"]').click();
    await page.waitForFunction(selector => {
      const form=document.querySelector(selector);
      const note=form?.querySelector('[data-heritage-frame-status]') ||
        form?.querySelector(':scope > p[aria-live="polite"]');
      const text=note?.textContent||'';
      return text.includes('وصلت مساهمتك')||text.includes('وصل طلبك');
    }, test.selector, { timeout: 15000 }).catch(async error => {
        const diagnostic = await page.evaluate(({selector,failedRequests}) => {
          const form = document.querySelector(selector);
          const note=form?.querySelector('[data-heritage-frame-status]') ||
            form?.querySelector(':scope > p[aria-live="polite"]');
          return {
            note: note?.textContent || '',
            toast: document.querySelector('#toast')?.textContent || '',
            modalOpen: document.querySelector('#contributionModal')?.classList.contains('open') === true,
            formVisible: !!form && getComputedStyle(form).display !== 'none',
            formValid: form?.checkValidity() ?? false,
            submitDisabled: form?.querySelector('button[type="submit"]')?.disabled ?? null,
            fileName: form?.querySelector('input[type="file"]')?.files?.[0]?.name || '',
            visitorMediaRequests: failedRequests.filter(item=>item.url.includes('/public/photo-submissions')),
            workerMediaRequestSeen: failedRequests.some(item=>item.url.includes('/public/photo-submissions/upload-auth')),
            fetchTrace:window.__qaVisitorMediaFetchTrace||[]
          };
        }, {selector:test.selector,failedRequests:requestFailures});
        throw new Error('Contribution submission failed for ' + test.type + ': ' +
          JSON.stringify({ ...diagnostic, mockedSubmissionCount: mockedSubmissions.length }) +
          ' (' + error.message + ')');
      });
    await page.locator('#contributionModalClose').click();
    await page.locator('#contributionModal').waitFor({ state: 'hidden', timeout: 5000 });
    // Respect the public-submission POST cooldown (4 seconds) between
    // independent contribution forms instead of bypassing the anti-spam guard.
    await page.waitForTimeout(4100);
  }
  await page.locator('.nav-btn[data-tab="services"]').click();
  await page.locator('#view-services.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.evaluate(() => {
    for (let attempts = 0; attempts < 10 && window.HubaishUXServicesBack?.(); attempts += 1) {}
  });
  await expect(page.locator('#view-services .ux-services-entry')).toBeVisible();
  await page.locator('#view-services .ux-services-entry-card[data-services-open="community"]').click();
  await page.locator('#view-services [data-community-service-tab="contribute"]').click();
  await expect(page.locator('#view-services [data-community-service-panel="contribute"]')).toBeVisible();
  await page.locator('#view-services [data-ux-panel="community"] [data-contribution-open="photo"]').click();
  const visitorVideoForm = page.locator('#photoContributionForm');
  await visitorVideoForm.waitFor({ state: 'visible', timeout: 5000 });
  await visitorVideoForm.locator('[name="mediaType"]').selectOption('video');
  await visitorVideoForm.locator('[name="name"]').fill('اختبار آلي');
  await visitorVideoForm.locator('[name="title"]').fill('فيديو اختبار الزوار');
  await visitorVideoForm.locator('[name="landmarkName"]').fill('مسجد الاختبار');
  await visitorVideoForm.locator('[name="photographer"]').fill('اسم مصوّر الاختبار');
  await visitorVideoForm.locator('[name="location"]').fill('ربع ظلمة');
  await visitorVideoForm.locator('[name="body"]').fill('فيديو اصطناعي لا يمثل حقيقة منشورة.');
  await visitorVideoForm.locator('input[name="attachment"]').setInputFiles({
    name: 'hubaish-runtime-video.mp4',
    mimeType: 'video/mp4',
    buffer: Buffer.from('synthetic-video-upload-for-runtime-test')
  });
  await visitorVideoForm.locator('[data-heritage-frame-status]').evaluate(node => { node.textContent = ''; });
  await visitorVideoForm.locator('[name="publishConsent"]').check();
  await visitorVideoForm.locator('button[type="submit"]').click();
  await expect(visitorVideoForm.locator('[data-heritage-frame-status]')).toContainText('وصل طلبك إلى قائمة مراجعة الإدارة', {timeout:10000});
  await page.locator('#contributionModalClose').click();
  await page.locator('#contributionModal').waitFor({ state: 'hidden', timeout: 5000 });
  await page.locator('.nav-btn[data-tab="more"]').click();
  await page.locator('#view-more.active').waitFor({ state: 'visible', timeout: 5000 });
  await openMorePage(page, 'contribute');
  await page.locator('#view-more [data-more-panel="contribute"].active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('.more-legacy-forms').waitFor({ state: 'visible', timeout: 5000 });
  if (!(await page.locator('.more-legacy-forms').evaluate(node => node.open))) await page.locator('.more-legacy-forms > summary').click();
  const legacyMobileLayout = await page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth;
    const nav = document.querySelector('.bottom-nav');
    const navRect = nav?.getBoundingClientRect();
    return {
      viewportWidth,
      documentWidth: document.documentElement.scrollWidth,
      navigationWidth: navRect?.width || 0,
      navigationButtons: [...(nav?.querySelectorAll('.nav-btn') || [])].map(node => node.getBoundingClientRect().width),
      honeypots: [...document.querySelectorAll('[data-honeypot]')].map(node => {
        const rect = node.getBoundingClientRect();
        return { left: rect.left, right: rect.right, width: rect.width };
      })
    };
  });
  if (legacyMobileLayout.documentWidth > legacyMobileLayout.viewportWidth + 2 ||
      legacyMobileLayout.navigationWidth > legacyMobileLayout.viewportWidth + 2 ||
      legacyMobileLayout.honeypots.some(item => item.left < -2 || item.right > legacyMobileLayout.viewportWidth + 2)) {
    throw new Error('Opening legacy contribution forms must not create RTL horizontal overflow or widen the mobile navigation: ' + JSON.stringify(legacyMobileLayout));
  }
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
    await form.locator('[name="publishConsent"]').check();
    await form.locator('button[type="submit"]').click();
    await page.waitForFunction(selector => {
      const form = document.querySelector(selector);
      const note=form?.querySelector('[aria-live="polite"]')?.textContent||'';
      return note.includes('وصل طلبك')||note.includes('تم نشر الإعلان بعد فحص الحماية');
    }, test.selector, { timeout: 10000 });
    // The public submission API intentionally enforces a 4-second anti-spam cooldown.
    await page.waitForTimeout(4100);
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
  if(!videoPayload?.attachment?.dataUrl?.startsWith('data:video/')||
     !videoPayload.title||!videoPayload.landmarkName||!videoPayload.location||
     videoPayload.license!=='CC BY 4.0'||videoPayload.publishConsent!==true){
    throw new Error('Visitor video must be submitted as an attributed, rights-cleared item for moderator review.');
  }

  // The gallery CTA must open the single moderated photo/video contribution form.
  // Keeping one shared form avoids two competing upload and rights-consent paths.
  await page.locator('.nav-btn[data-tab="more"]').click();
  await page.locator('#view-more.active').waitFor({ state: 'visible', timeout: 5000 });
  await openMorePage(page, 'gallery');
  const galleryRoot = page.locator('#hubaishGallery');
  await expect(galleryRoot).toHaveCount(1);
  const galleryAddMedia = galleryRoot.locator('[data-gallery-add-media]');
  await expect(galleryAddMedia).toHaveCount(1);
  await expect(galleryAddMedia).toContainText('أضف صورتك أو فيديوك من حبيش');
  await galleryAddMedia.click();
  await expect(page.locator('#contributionModal.open')).toHaveCount(1);
  const galleryVisitorForm = page.locator('#photoContributionForm');
  await expect(galleryVisitorForm).toBeVisible();
  await expect(galleryVisitorForm.locator('[name="mediaType"]')).toHaveCount(1);
  await galleryVisitorForm.locator('[name="mediaType"]').selectOption('photo');
  await expect(galleryVisitorForm.locator('[name="photographer"]')).toHaveAttribute('required', '');
  await expect(galleryVisitorForm.locator('input[name="attachment"]')).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
  await expect(galleryVisitorForm.locator('[name="publishConsent"]')).toHaveAttribute('required', '');
  await expect(galleryVisitorForm).toContainText('رخصة CC BY 4.0');
  await galleryVisitorForm.locator('[name="mediaType"]').selectOption('video');
  await expect(galleryVisitorForm.locator('input[name="attachment"]')).toHaveAttribute('accept', 'video/mp4,video/webm');
  await expect(galleryVisitorForm.locator('.video-url-field')).toBeVisible();
  await galleryVisitorForm.locator('[name="mediaType"]').selectOption('photo');
  await expect(galleryVisitorForm.locator('input[name="attachment"]')).toHaveAttribute('accept', 'image/jpeg,image/png,image/webp');
  await expect(galleryVisitorForm.locator('.video-url-field')).toBeHidden();
  await page.locator('#contributionModalClose').click();
  await page.locator('#contributionModal').waitFor({ state: 'hidden', timeout: 5000 });

  // Check zero horizontal overflow across all major views and target widths.
  const layouts = [];
  for (const theme of ['dark','light']) {
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    for (const width of [360, 375, 390, 414, 600, 768, 820, 1024, 1440]) {
      await page.setViewportSize({ width, height: width < 500 ? 800 : 900 });
      for (const tab of ['home', 'heritage', 'market', 'services', 'more']) {
        // A delayed first-run/context hint can appear between viewport changes.
        // Clear it before navigation so it cannot intercept the next user-like tap.
        await dismissHoopoeGuide(page);
        await page.locator('.nav-btn[data-tab="' + tab + '"]').click();
        await page.locator('#view-' + tab + '.active').waitFor({ state: 'visible', timeout: 10000 });
        await dismissHoopoeGuide(page);
        const size = await page.evaluate(() => ({
          viewport: document.documentElement.clientWidth,
          document: document.documentElement.scrollWidth,
          body: document.body.scrollWidth
        }));
        const overflow = Math.max(size.document, size.body) - size.viewport;
        layouts.push({ width, theme, tab, overflowPx: overflow });
        if (overflow > 0) throw new Error('Horizontal overflow ' + overflow + 'px at viewport ' + width + 'px in ' + theme + '/' + tab + '.');
        if (tab === 'more') {
          await openMorePage(page, 'gallery');
          await page.locator('#view-more [data-more-panel="gallery"].active').waitFor({ state: 'visible', timeout: 10000 });
          const servicesSize = await page.evaluate(() => ({
            viewport: document.documentElement.clientWidth,
            document: document.documentElement.scrollWidth,
            body: document.body.scrollWidth
          }));
          const servicesOverflow = Math.max(servicesSize.document, servicesSize.body) - servicesSize.viewport;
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
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 5000 });
  await page.evaluate(() => { document.documentElement.dataset.theme = 'light'; });
  const lightAudit = await page.evaluate(() => {
    const host=document.querySelector('#hubaishServicesList');
    const sample=document.createElement('article');
    sample.className='service-card';
    const heading=document.createElement('h4');heading.className='service-card-title';heading.textContent='بطاقة اختبار تباين';
    const body=document.createElement('p');body.className='service-card-body';body.textContent='نص اختبار التباين في بطاقة الخدمات.';
    sample.append(heading,body);
    host?.append(sample);
    const selectors = ['.story-card','.experience-portal','.knowledge-header','.knowledge-submission-panel','.ha-record-card','#hubaishServicesList .service-card:last-child'];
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
    const wrapper=document.getElementById('hubaishQuickFabWrap'),back=document.getElementById('navigationReturn');
    if(back)back.hidden=false;
    const wrapperStyle=wrapper?getComputedStyle(wrapper):null;
    const returnStyle=back?getComputedStyle(back):null;
    const wrapperRect=wrapper?.getBoundingClientRect(),navRect=back?.getBoundingClientRect();
    const overlaps=!!wrapperRect&&!!navRect&&wrapperRect.left<navRect.right&&wrapperRect.right>navRect.left&&wrapperRect.top<navRect.bottom&&wrapperRect.bottom>navRect.top;
    return {
      exists:!!wrapper,hasReturn:!!back,
      direction:wrapperStyle?.flexDirection,gap:wrapperStyle?.gap,left:wrapperStyle?.left,bottom:wrapperStyle?.bottom,
      returnPosition:returnStyle?.position,returnRight:returnStyle?.right,returnVisible:!!back&&!back.hidden&&navRect?.width>0&&navRect?.height>0,
      overlapsSpeedDial:overlaps,
      returnRect:navRect?{left:navRect.left,right:navRect.right,top:navRect.top,bottom:navRect.bottom}:null
    };
  });
  if(!fabAudit.exists||!fabAudit.hasReturn||!fabAudit.returnVisible||fabAudit.overlapsSpeedDial) {
    throw new Error('The single Speed Dial and independent return action must stay reachable without overlap: '+JSON.stringify(fabAudit));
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


  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await expect.poll(() => page.locator('#hubaishQuickFabWrap').evaluate(node => {
    const toggle=node.querySelector('.hubaish-quick-fab-toggle');
    return !node.classList.contains('is-scroll-hidden') && Number(getComputedStyle(node).opacity)>=.85 && getComputedStyle(node).pointerEvents==='auto' && toggle && getComputedStyle(toggle).pointerEvents==='auto';
  })).toBe(true);
  const fabScrollPrep = await page.evaluate(() => {
    const main=document.querySelector('.container');
    const activeView=main?.querySelector('.view-section.active');
    const fab=document.getElementById('hubaishQuickFabWrap');
    const pageBottomPadding=parseFloat(getComputedStyle(activeView).paddingBottom||'0');
    const requiredBottomPadding=activeView?.id==='view-home'?48:78;
    const spacer=document.createElement('div');
    spacer.setAttribute('data-runtime-scroll-spacer','true');
    spacer.setAttribute('aria-hidden','true');
    spacer.style.cssText='display:block;width:1px;height:720px;min-height:720px;visibility:hidden;pointer-events:none;';
    document.body.append(spacer);
    const scrollTarget=Math.min(480,Math.max(160,document.scrollingElement.scrollHeight-innerHeight));
    return {
      activeView:activeView?.id||null,
      pageBottomPadding,
      requiredBottomPadding,
      scrollTarget,
      maxScroll:document.scrollingElement.scrollHeight-innerHeight,
      hasFab:!!fab
    };
  });
  if(!fabScrollPrep.activeView||fabScrollPrep.pageBottomPadding<fabScrollPrep.requiredBottomPadding||!fabScrollPrep.hasFab) {
    throw new Error('The active page must reserve its current Speed Dial clearance before scrolling: '+JSON.stringify(fabScrollPrep));
  }
  // Use real, repeated wheel input instead of an instant scroll jump.
  // scrollend intentionally restores the FAB after 420ms, so maintain a
  // short stream of scroll input while asserting that the FAB stays hidden.
  await page.mouse.move(320, 420);
  await page.mouse.wheel(0, Math.min(180, fabScrollPrep.scrollTarget));
  await page.waitForTimeout(80);
  await page.mouse.wheel(0, Math.min(180, fabScrollPrep.scrollTarget));
  await expect.poll(() => page.evaluate(() => window.scrollY > 0)).toBe(true);
  await expect.poll(() => page.locator('#hubaishQuickFabWrap').evaluate(node => {
    const toggle=node.querySelector('.hubaish-quick-fab-toggle');
    const wrapStyle=getComputedStyle(node);
    const toggleStyle=toggle?getComputedStyle(toggle):null;
    return node.classList.contains('is-scroll-hidden') &&
      Number(wrapStyle.opacity)<=.2 &&
      wrapStyle.visibility==='hidden' &&
      wrapStyle.pointerEvents==='none' &&
      toggleStyle?.pointerEvents==='none';
  })).toBe(true);
  const fabCheck = await page.evaluate(() => {
    const fab=document.getElementById('hubaishQuickFabWrap');
    const toggle=document.getElementById('hubaishQuickFabToggle');
    return {
      activeView:document.querySelector('main.container .view-section.active')?.id||null,
      pageBottomPadding:parseFloat(getComputedStyle(document.querySelector('main.container .view-section.active')).paddingBottom||'0'),
      scrollY,
      muted:fab?.classList.contains('is-scroll-hidden')===true,
      opacity:fab?Number(getComputedStyle(fab).opacity):1,
      wrapperPointerEvents:fab?getComputedStyle(fab).pointerEvents:'auto',
      togglePointerEvents:toggle?getComputedStyle(toggle).pointerEvents:'auto'
    };
  });
  if(!fabCheck.muted||fabCheck.opacity>.2||fabCheck.wrapperPointerEvents!=='none'||fabCheck.togglePointerEvents!=='none')throw new Error('Speed Dial must fade and disable its actual toggle while scrolling: '+JSON.stringify(fabCheck));
  await expect.poll(() => page.locator('#hubaishQuickFabWrap').evaluate(node => {
    const toggle=node.querySelector('.hubaish-quick-fab-toggle');
    return !node.classList.contains('is-scroll-hidden') && Number(getComputedStyle(node).opacity)>=.85 && getComputedStyle(node).pointerEvents==='auto' && toggle && getComputedStyle(toggle).pointerEvents==='auto';
  })).toBe(true);
  const fabRestored=await page.locator('#hubaishQuickFabWrap').evaluate(node=>{
    const toggle=node.querySelector('.hubaish-quick-fab-toggle');
    return {
      muted:node.classList.contains('is-scroll-hidden'),
      opacity:Number(getComputedStyle(node).opacity),
      wrapperPointerEvents:getComputedStyle(node).pointerEvents,
      togglePointerEvents:toggle?getComputedStyle(toggle).pointerEvents:'none'
    };
  });
  if(fabRestored.muted||fabRestored.opacity<.85||fabRestored.wrapperPointerEvents==='none'||fabRestored.togglePointerEvents!=='auto')throw new Error('Speed Dial must restore its actual toggle after scrolling stops: '+JSON.stringify(fabRestored));
  await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await expect.poll(() => page.locator('#hubaishQuickFabWrap').evaluate(node => {
    const toggle=node.querySelector('.hubaish-quick-fab-toggle');
    return !node.classList.contains('is-scroll-hidden') && Number(getComputedStyle(node).opacity)>=.85 && getComputedStyle(node).pointerEvents==='auto' && toggle && getComputedStyle(toggle).pointerEvents==='auto';
  })).toBe(true);
  await page.evaluate(()=>document.querySelector('[data-runtime-scroll-spacer="true"]')?.remove());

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
  const offlineHome = await page.locator('#view-home .hero-card.smart-hero').innerText();
  const offlineHomeSearchCount = await page.locator('#view-home #globalSearchInput').count();
  if (!offlineHome?.trim() || offlineHomeSearchCount !== 1) {
    throw new Error('Home view and local search are not rendered while offline.');
  }
  await context.setOffline(false);

  // Chromium may dispatch failed Worker/CDN events after reload() and after
  // connectivity returns. Keep the offline classifier active while those
  // queued browser events drain.
  await page.waitForTimeout(1500);

  const isOptionalExternalAssetUrl = value => {
    try {
      const host = new URL(value).hostname;
      return host === 'fonts.googleapis.com' || host === 'fonts.gstatic.com' || host === 'cdn.jsdelivr.net';
    } catch { return false; }
  };
  const expectedExternalAssetFailures = requestFailures.filter(item => isOptionalExternalAssetUrl(item.url));
  const unexpectedRequestFailures = requestFailures.filter(item => !isOptionalExternalAssetUrl(item.url));
  const genericResourceErrors = consoleErrors.filter(message => message === 'Failed to load resource: net::ERR_FAILED');
  const unexpectedConsoleErrors = consoleErrors.filter(message => message !== 'Failed to load resource: net::ERR_FAILED');
  if (genericResourceErrors.length > expectedExternalAssetFailures.length) {
    unexpectedConsoleErrors.push(...genericResourceErrors.slice(expectedExternalAssetFailures.length));
  }
  if (pageErrors.length || unexpectedConsoleErrors.length || unexpectedRequestFailures.length || httpErrors.length) {
    throw new Error('Browser/network errors detected: ' + JSON.stringify({
      pageErrors,
      consoleErrors: unexpectedConsoleErrors,
      expectedExternalAssetFailures,
      requestFailures: unexpectedRequestFailures,
      httpErrors
    }));
  }
  intentionalOffline = false;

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
