import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = 4175;
const baseUrl = 'http://127.0.0.1:' + port;
const workerOrigin = 'https://hubaish-cms.baraagpt6.workers.dev';
const allowedOrigin = baseUrl;
const server = spawn(process.execPath, [resolve(root, 'scripts/serve.mjs')], {
  cwd: root,
  env: { ...process.env, PORT: String(port) },
  stdio: ['ignore', 'pipe', 'pipe']
});
let serverOutput = '';
server.stdout.on('data', chunk => { serverOutput += chunk.toString(); });
server.stderr.on('data', chunk => { serverOutput += chunk.toString(); });

async function waitForServer() {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const response = await fetch(baseUrl, { signal: AbortSignal.timeout(1000) });
      if (response.ok) return;
    } catch {}
    await delay(200);
  }
  throw new Error('Local Hubaish preview did not start. ' + serverOutput);
}

function seedState() {
  return {
    wallet: {
      walletId: '',
      points: 4,
      earnedPoints: 4,
      lastDailyRewardAt: null,
      dailyRewardAvailable: true,
      referralCode: 'HB-ABC123',
      level: 'مساهم جديد',
      levelProgress: 80,
      pointsToNextLevel: 1
    },
    requests: [
      {
        id: '11111111-1111-4111-8111-111111111111',
        title: 'مطلوب فني صيانة منظومة طاقة شمسية',
        category: 'craft',
        district: 'ربع ظلمة',
        ownerName: 'صاحب طلب تجريبي',
        whatsapp: '60123456789',
        status: 'active',
        pinned: false,
        pinnedUntil: null,
        createdAt: '2026-12-06T08:00:00.000Z'
      },
      {
        id: '22222222-2222-4222-8222-222222222222',
        title: 'طلب توصيل كتاب حبيش ذاكرة الغيم',
        category: 'book',
        district: 'شباع',
        ownerName: 'قارئ من حبيش',
        whatsapp: '60123456789',
        status: 'active',
        pinned: false,
        pinnedUntil: null,
        createdAt: '2026-12-06T07:00:00.000Z'
      },
      {
        id: '33333333-3333-4333-8333-333333333333',
        title: 'مطلوب سائق لتوصيل سلة غذائية',
        category: 'delivery',
        district: 'جبل خضراء',
        ownerName: 'مغترب من حبيش',
        whatsapp: '60123456789',
        status: 'active',
        pinned: false,
        pinnedUntil: null,
        createdAt: '2026-12-06T06:00:00.000Z'
      }
    ],
    goldRequests: [],
    reports: [],
    receivedRequests: [],
    dailyRewardClaims: 0
  };
}

function walletView(wallet) {
  const level = wallet.earnedPoints >= 20 ? 'سفير دليل حبيش'
    : wallet.earnedPoints >= 5 ? 'نشيط في حبيش' : 'مساهم جديد';
  const progress = wallet.earnedPoints >= 20 ? 100
    : wallet.earnedPoints >= 5 ? Math.min(100, ((wallet.earnedPoints - 5) / 15) * 100)
      : Math.min(100, (wallet.earnedPoints / 5) * 100);
  return {
    ...wallet,
    level,
    levelProgress: Math.round(progress),
    pointsToNextLevel: wallet.earnedPoints >= 20 ? 0
      : wallet.earnedPoints >= 5 ? 20 - wallet.earnedPoints : 5 - wallet.earnedPoints
  };
}

function createFuseStub() {
  return 'window.Fuse = class Fuse {' +
    'constructor(items, options) { this.items = items; this.keys = options.keys || []; }' +
    'search(query) {' +
    'const needle = String(query || \"\").toLocaleLowerCase(\"ar\");' +
    'return this.items.filter(item => this.keys.some(key => String(item[key] || \"\").toLocaleLowerCase(\"ar\").includes(needle))).map(item => ({ item, score: 0 }));' +
    '}' +
    '};';
}

function jsonResponse(route, body, status = 200) {
  return route.fulfill({
    status,
    contentType: 'application/json; charset=utf-8',
    headers: {
      'access-control-allow-origin': allowedOrigin,
      'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
      'access-control-allow-headers': 'content-type, authorization',
      'cache-control': 'no-store'
    },
    body: JSON.stringify(body)
  });
}

async function installMocks(page, state) {
  await page.route('https://cdn.jsdelivr.net/npm/fuse.js@7.1.0/dist/fuse.min.js', route =>
    route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: createFuseStub() })
  );
  await page.route(workerOrigin + '/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method().toUpperCase();
    const path = url.pathname;
    if (method === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': allowedOrigin,
          'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
          'access-control-allow-headers': 'content-type, authorization'
        },
        body: ''
      });
      return;
    }

    if (path === '/auth/login' && method === 'POST') {
      const credentials = request.postDataJSON();
      if (credentials.username !== 'playwright-editor' || credentials.password !== 'playwright-editor-password') {
        await jsonResponse(route, { error: 'بيانات تسجيل الدخول التجريبية غير صحيحة.' }, 401);
        return;
      }
      await jsonResponse(route, {
        token: 'playwright-editor-session-token',
        user: { username: 'playwright-editor', displayName: 'مشرف اختبار', role: 'editor' }
      });
      return;
    }
    if (path === '/auth/me' && method === 'GET') {
      if (request.headers()['authorization'] !== 'Bearer playwright-editor-session-token') {
        await jsonResponse(route, { error: 'جلسة المشرف التجريبية غير صالحة.' }, 401);
        return;
      }
      await jsonResponse(route, {
        user: { username: 'playwright-editor', displayName: 'مشرف اختبار', role: 'editor' }
      });
      return;
    }

    if (path === '/api/direct-wallet' && method === 'GET') {
      state.wallet.walletId = url.searchParams.get('walletId') || '';
      await jsonResponse(route, { wallet: walletView(state.wallet) });
      return;
    }
    if (path === '/api/direct-wallet/daily-reward' && method === 'POST') {
      if (state.wallet.lastDailyRewardAt) {
        await jsonResponse(route, { error: 'مكافأة اليوم مُنحت بالفعل.', wallet: walletView(state.wallet) }, 409);
        return;
      }
      state.dailyRewardClaims += 1;
      state.wallet.points += 1;
      state.wallet.earnedPoints += 1;
      state.wallet.lastDailyRewardAt = new Date().toISOString();
      state.wallet.dailyRewardAvailable = false;
      await jsonResponse(route, { ok: true, duplicate: false, wallet: walletView(state.wallet) }, 201);
      return;
    }
    if (path === '/api/direct-requests' && method === 'GET') {
      let records = state.requests.filter(item => item.status === 'active');
      const district = url.searchParams.get('district') || '';
      const category = url.searchParams.get('category') || '';
      if (district) records = records.filter(item => item.district === district);
      if (category) records = records.filter(item => item.category === category);
      await jsonResponse(route, { schemaVersion: 1, requests: records, updatedAt: new Date().toISOString() });
      return;
    }
    if (path === '/api/direct-requests' && method === 'POST') {
      const body = request.postDataJSON();
      const existing = state.requests.find(item => item.id === body.clientRequestId);
      if (existing) {
        await jsonResponse(route, { ok: true, duplicate: true, request: existing, wallet: walletView(state.wallet) });
        return;
      }
      if (!body.title || !body.district || !body.whatsapp || body.consentToPublishContact !== true) {
        await jsonResponse(route, { error: 'بيانات الطلب غير مكتملة.' }, 400);
        return;
      }
      if (body.pinWithPoints && state.wallet.points < 5) {
        await jsonResponse(route, { error: 'تحتاج إلى خمس نقاط مجانية.' }, 409);
        return;
      }
      const now = Date.now();
      if (body.pinWithPoints) state.wallet.points -= 5;
      const record = {
        id: body.clientRequestId,
        title: body.title,
        category: body.category,
        district: body.district,
        ownerName: body.ownerName,
        whatsapp: String(body.whatsapp).replace(/\D/g, ''),
        status: 'active',
        createdAt: new Date(now).toISOString(),
        pinned: body.pinWithPoints === true,
        pinnedUntil: body.pinWithPoints ? new Date(now + 86400000).toISOString() : null
      };
      state.requests.unshift(record);
      state.receivedRequests.push(body);
      await jsonResponse(route, { ok: true, duplicate: false, request: record, wallet: walletView(state.wallet) }, 201);
      return;
    }
    if (path === '/api/direct-requests/report' && method === 'POST') {
      state.reports.push(request.postDataJSON());
      await jsonResponse(route, { ok: true, id: 'report-1', status: 'received' }, 201);
      return;
    }
    if (path === '/api/gold-partner/config' && method === 'GET') {
      await jsonResponse(route, { adminWhatsapp: null });
      return;
    }
    if (path === '/api/gold-partner/requests' && method === 'POST') {
      const body = request.postDataJSON();
      const id = 'gold-' + (state.goldRequests.length + 1);
      state.goldRequests.push({ id, ...body });
      const copyMessage = [
        'طلب الباقة الذهبية للتجار وشركاء النجاح',
        'اسم التاجر: ' + body.traderName,
        'اسم المحل: ' + body.storeName,
        'العزلة: ' + body.district,
        'واتساب التاجر: ' + body.whatsapp,
        'رقم الطلب: ' + id
      ].join('\n');
      await jsonResponse(route, { ok: true, id, status: 'received', copyMessage }, 201);
      return;
    }

    if (path === '/api/status') return jsonResponse(route, { ok: true, status: 'connected', service: 'hubaish-cms' });
    if (path === '/api/updates') return jsonResponse(route, { items: [], latestUpdateId: '', updatedAt: null });
    if (path === '/api/weather') return jsonResponse(route, { schemaVersion: 1, current: null, daily: null, sourceStatus: 'pending_initial_sync' });
    if (path === '/api/prayer-times') return jsonResponse(route, { schemaVersion: 1, timings: null, sourceStatus: 'pending_initial_sync' });
    if (path === '/api/exchange-rates') return jsonResponse(route, { schemaVersion: 1, rates: null, history: [], sourceStatus: 'pending_initial_sync' });
    if (path === '/api/reliefweb') return jsonResponse(route, { schemaVersion: 1, items: [], sourceStatus: 'pending_initial_sync' });
    if (path === '/api/daily-rates') return jsonResponse(route, { schemaVersion: 1, rates: [] });
    if (path === '/api/bulletins') return jsonResponse(route, { schemaVersion: 1, items: [] });
    if (path === '/api/interactions') return jsonResponse(route, { counts: { helpful: 0, confirm: 0 } });
    if (path === '/api/open-jobs') return jsonResponse(route, { schemaVersion: 1, status: 'external_source_deferred', items: [] });
    if (path === '/api/live-content') return jsonResponse(route, {
      content: { schemaVersion: 1, landmarks: [], historicalFigures: [], schools: [], historicalEvents: [], subDistricts: [] },
      updatedAt: new Date().toISOString(), revision: 'test', source: 'playwright-mock'
    });
    if (path === '/public/community-submissions') return jsonResponse(route, { submissions: [], listDegraded: false });
    return jsonResponse(route, { ok: true, submissions: [], items: [], rates: [], counts: {} });
  });
}

async function openServices(page) {
  await page.goto(baseUrl + '/?e2e=1', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 15000 });
  await page.waitForFunction(() => window.HubaishWinWinHub?.search('فني').length >= 1, null, { timeout: 15000 });
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#globalSearchInput').waitFor({ state: 'visible' });
  await page.locator('#globalSearchInput').fill('فني');
  await page.locator('#globalSearchResults .wwh-search-results').waitFor({ state: 'visible', timeout: 5000 });
  assert.match(await page.locator('#globalSearchResults .wwh-search-results').innerText(), /فني صيانة/);
  const searchRow = page.locator('#globalSearchResults .wwh-search-results .wwh-search-row').first();
  await searchRow.waitFor({ state: 'visible', timeout: 5000 });
  await searchRow.evaluate(button => button.click());
  await page.locator('#smartWinWinHub').waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('#wwhRequestList .wwh-request-card').first().waitFor({ state: 'visible', timeout: 15000 });
  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#wwhHomeShortcut').click();
  await page.locator('#smartWinWinHub').waitFor({ state: 'visible', timeout: 10000 });
}

async function runTheme(browser, theme) {
  const state = seedState();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    serviceWorkers: 'block'
  });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async value => { window.__wwhCopiedText = String(value); },
        readText: async () => String(window.__wwhCopiedText || '')
      }
    });
  });
  const page = await context.newPage();
  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', error => pageErrors.push(error.message));
  await installMocks(page, state);
  await openServices(page);

  let appliedTheme = await page.evaluate(() => document.documentElement.dataset.theme || 'dark');
  if (appliedTheme !== theme) {
    await page.locator('#themeToggleBtn').click();
    await page.waitForFunction(expected => document.documentElement.dataset.theme === expected, theme);
    appliedTheme = theme;
  }
  assert.equal(appliedTheme, theme, 'The page should be tested in ' + theme + ' theme.');

  const layout = await page.locator('#smartWinWinHub').evaluate(element => ({
    width: Math.round(element.getBoundingClientRect().width),
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth
  }));
  assert.ok(layout.width > 300 && layout.scrollWidth <= layout.clientWidth + 1,
    'The mobile portal must not create horizontal overflow in ' + theme + ' theme: ' + JSON.stringify(layout));

  await page.locator('[data-wwh-category="craft"]').click();
  assert.equal(await page.locator('#wwhRequestList .wwh-request-card').count(), 1);
  assert.match(await page.locator('#wwhRequestList').innerText(), /فني صيانة/);
  await page.locator('[data-wwh-category="all"]').click();
  await page.locator('#wwhDistrictFilter').selectOption('ربع ظلمة');
  assert.equal(await page.locator('#wwhRequestList .wwh-request-card').count(), 1);
  await page.locator('#wwhDistrictFilter').selectOption('');
  await page.locator('[data-wwh-category="book"]').click();
  assert.equal(await page.locator('#wwhRequestList .wwh-request-card').count(), 1);
  assert.match(await page.locator('#wwhRequestList').innerText(), /كتاب/);

  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#globalSearchInput').waitFor({ state: 'visible' });
  await page.locator('#globalSearchInput').fill('فني');
  const themedHomeResults = page.locator('#globalSearchResults .wwh-search-results');
  await themedHomeResults.waitFor({ state: 'visible', timeout: 5000 });
  assert.match(await themedHomeResults.innerText(), /فني صيانة/);
  assert.equal(await themedHomeResults.getAttribute('data-query'), 'فني');
  await page.locator('#globalSearchResults .wwh-search-row').first().click();
  await page.locator('#smartWinWinHub').waitFor({ state: 'visible', timeout: 10000 });
  await page.locator('#wwhRequestList .wwh-request-card').first().waitFor({ state: 'visible', timeout: 15000 });

  await page.locator('[data-wwh-tab="ambassadors"]').click();
  await page.waitForFunction(() => document.getElementById('wwhPoints')?.textContent === '4' && document.getElementById('wwhDailyReward')?.disabled === false);
  assert.equal(await page.locator('#wwhPoints').innerText(), '4');
  await page.locator('#wwhDailyReward').click();
  await page.waitForFunction(() => document.getElementById('wwhPoints')?.textContent === '5');
  assert.equal(state.dailyRewardClaims, 1);
  assert.equal(state.wallet.points, 5);

  await page.locator('#wwhCopyCode').click();
  await page.waitForFunction(() => window.__wwhCopiedText === 'HB-ABC123');
  await page.locator('#wwhCopyInvite').click();
  await page.waitForFunction(() => String(window.__wwhCopiedText || '').includes('https://baraagpt6-droid.github.io/hubaish-smart-guide./index.html?ref=HB-ABC123'));
  let sharePopup = null;
  page.once('popup', popup => { sharePopup = popup; });
  await page.locator('#wwhShareApp').click();
  await page.waitForTimeout(150);
  if (sharePopup) {
    await sharePopup.waitForLoadState('domcontentloaded').catch(() => {});
    assert.match(sharePopup.url(), /^https:\/\/wa\.me\/\?text=/);
    assert.match(decodeURIComponent(sharePopup.url()), /HB-ABC123/);
    await sharePopup.close().catch(() => {});
  } else {
    await page.waitForFunction(() => String(window.__wwhCopiedText || '').includes('HB-ABC123'));
  }

  await page.locator('[data-wwh-tab="submit"]').click();
  await page.locator('#wwhRequestCategory').selectOption('book');
  await page.locator('#wwhRequestTitle').fill('طلب توصيل كتاب حبيش ذاكرة الغيم');
  await page.locator('#wwhRequestDistrict').selectOption('نقيل العقاب');
  await page.locator('#wwhOwnerName').fill('قارئ من حبيش');
  await page.locator('#wwhWhatsapp').fill('+60123456789');
  await page.locator('#wwhPublishConsent').check();
  await page.locator('#wwhPinRequest').waitFor({ state: 'visible' });
  assert.equal(await page.locator('#wwhPinRequest').isEnabled(), true);
  await page.locator('#wwhPinRequest').check();
  await page.locator('#wwhSubmitRequest').click();
  await page.waitForFunction(() => document.getElementById('wwhRequestFormStatus')?.dataset.state === 'success', null, { timeout: 10000 });
  assert.equal(state.receivedRequests.length, 1);
  assert.equal(state.receivedRequests[0].category, 'book');
  assert.equal(state.receivedRequests[0].pinWithPoints, true);
  assert.equal(state.wallet.points, 0);
  assert.equal(state.requests[0].pinned, true);
  await page.locator('[data-wwh-category="all"]').click();
  await page.locator('#wwhRequestList .wwh-pinned-tag').waitFor({ state: 'visible', timeout: 5000 });

  const whatsapp = page.locator('#wwhRequestList .wwh-whatsapp-link').first();
  assert.match(await whatsapp.getAttribute('href'), /^https:\/\/wa\.me\//);

  await page.locator('[data-wwh-tab="ambassadors"]').click();
  assert.match(await page.locator('#wwhGoldAction').innerText(), /نموذج طلب الباقة الذهبية/);
  await page.locator('#wwhGoldAction').click();
  await page.locator('#wwhGoldForm').waitFor({ state: 'visible' });
  await page.locator('#wwhTraderName').fill('تاجر اختبار');
  await page.locator('#wwhStoreName').fill('متجر اختبار حبيش');
  await page.locator('#wwhGoldDistrict').selectOption('شباع');
  await page.locator('#wwhTraderWhatsapp').fill('+60123456789');
  await page.locator('#wwhGoldConsent').check();
  await page.locator('#wwhGoldForm button[type="submit"]').click();
  await page.waitForFunction(() => document.getElementById('wwhGoldStatus')?.dataset.state === 'success', null, { timeout: 10000 });
  assert.equal(state.goldRequests.length, 1);
  assert.equal(state.goldRequests[0].storeName, 'متجر اختبار حبيش');
  assert.equal(state.requests.some(item => item.storeName === 'متجر اختبار حبيش'), false);
  assert.equal(await page.locator('#wwhCopyGoldMessage').isEnabled(), true);
  await page.locator('#wwhCopyGoldMessage').click();
  await page.waitForFunction(() => String(window.__wwhCopiedText || '').includes('متجر اختبار حبيش'));

  const serviceTabs = page.locator('#view-services .ux-services-tabs [role="tab"]');
  await serviceTabs.first().waitFor({ state: 'attached', timeout: 10000 });
  assert.equal(await serviceTabs.count(), 4);
  const jobsTab = page.locator('#view-services .ux-services-tabs [data-ux-tab="jobs"]');
  await jobsTab.click();
  assert.equal(await jobsTab.getAttribute('aria-selected'), 'true');
  assert.equal(await page.locator('#view-services [data-ux-panel="jobs"] #hubaishJobsPanel').evaluate(node => node.hidden), false);
  await page.locator('#jobAddButton').click();
  await page.locator('dialog.ux-drawer[open]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('dialog.ux-drawer[open] .ux-drawer-close').click();
  await page.locator('dialog.ux-drawer[open]').waitFor({ state: 'hidden', timeout: 5000 });
  await page.locator('#view-services .ux-services-tabs [data-ux-tab="facilities"]').click();
  assert.equal(await page.locator('#view-services [data-ux-panel="facilities"] #hubaishServicesPanel').count(), 1);
  await page.locator('#openServiceContribution').click();
  await page.locator('dialog.ux-drawer[open]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('dialog.ux-drawer[open] .ux-drawer-close').click();
  await page.locator('dialog.ux-drawer[open]').waitFor({ state: 'hidden', timeout: 5000 });
  await page.locator('#view-services .ux-services-tabs [data-ux-tab="community"]').click();
  assert.equal(await page.locator('dialog.ux-drawer #communityLostFormCard').count(), 1);
  await page.locator('#uxOpenLostForm').click();
  await page.locator('dialog.ux-drawer[open]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('dialog.ux-drawer[open] .ux-drawer-close').click();
  await page.locator('dialog.ux-drawer[open]').waitFor({ state: 'hidden', timeout: 5000 });
  await page.locator('#view-services .ux-services-tabs [data-ux-tab="requests"]').click();
  assert.equal(await page.locator('#view-services [data-ux-panel="requests"] #smartWinWinHub').count(), 1);

  await page.locator('.nav-btn[data-tab="home"]').click();
  const dailyTabs = page.locator('#view-home .ux-daily-tabs [role="tab"]');
  assert.equal(await dailyTabs.count(), 4);
  await page.locator('#view-home .ux-daily-tabs [data-ux-tab="exchange"]').click();
  await page.locator('[data-currency-preset="500"]').click();
  assert.equal(await page.locator('#currencyAmount').inputValue(), '500');

  await page.locator('.nav-btn[data-tab="heritage"]').click();
  await page.locator('[data-heritage-pane="library"]').click();
  await page.waitForFunction(() => {
    const data = window.HubaishKnowledge?.getData?.();
    if (!data || !Object.keys(data).length) return false;
    const keys = ['landmarkRecords', 'additionalMosques', 'schools', 'works', 'people', 'honorRoll', 'families', 'archives', 'researchNotes'];
    const total = keys.reduce((sum, key) => sum + (Array.isArray(data[key]) ? data[key].length : 0), 0);
    const rendered = document.querySelectorAll('#libraryRecords .library-record-card').length;
    return rendered === Math.min(total, 6);
  }, null, { timeout: 10000 });
  assert.equal(await page.locator('#libraryPrivacyToggle').getAttribute('aria-pressed'), 'false');
  assert.equal(await page.locator('#libraryPrivacyCover').evaluate(node => node.hidden), true);
  await page.locator('#libraryPrivacyToggle').click();
  assert.equal(await page.locator('#libraryPrivacyToggle').getAttribute('aria-pressed'), 'true');
  assert.equal(await page.locator('#libraryPrivacyCover').evaluate(node => node.hidden), false);
  await page.locator('#libraryPrivacyReveal').click();
  assert.equal(await page.locator('#libraryPrivacyToggle').getAttribute('aria-pressed'), 'false');
  const readerCards = await page.locator('#libraryRecords .library-record-card').count();
  assert.ok(readerCards <= 6, 'reader pagination must render no more than six records by default');
  const paperCopyButton = page.locator('#libraryCoverGrid button').filter({ hasText: 'اطلب نسخة ورقية' }).first();
  await paperCopyButton.click();
  await page.waitForFunction(() => String(document.getElementById('wwhRequestTitle')?.value || '').includes('طلب نسخة ورقية:'), null, { timeout: 5000 });
  assert.equal(await page.locator('#wwhRequestCategory').inputValue(), 'book');
  assert.ok(await page.locator('#libraryCoverGrid').locator('button').filter({ hasText: 'اطلب نسخة ورقية' }).count() > 0);
  await page.locator('.nav-btn[data-tab="heritage"]').click();
  await page.locator('[data-heritage-pane="library"]').click();
  const allSectionsTab = page.locator('#librarySectionTabs button').filter({ hasText: 'الأبواب السبعة' });
  const allSectionsTabVisible = await allSectionsTab.isVisible();
  assert.equal(allSectionsTabVisible, true, 'digital library section tabs must be visible before pagination checks');
  if (allSectionsTabVisible && await allSectionsTab.getAttribute('aria-pressed') !== 'true') {
    await allSectionsTab.click();
  }
  await page.waitForFunction(() => {
    const data = window.HubaishKnowledge?.getData?.();
    if (!data || !Object.keys(data).length) return false;
    const keys = ['landmarkRecords', 'additionalMosques', 'schools', 'works', 'people', 'honorRoll', 'families', 'archives', 'researchNotes'];
    const total = keys.reduce((sum, key) => sum + (Array.isArray(data[key]) ? data[key].length : 0), 0);
    const rendered = document.querySelectorAll('#libraryRecords .library-record-card').length;
    return rendered === Math.min(total, 6);
  }, null, { timeout: 10000 });
  const recordTotal = await page.evaluate(() => {
    const data = window.HubaishKnowledge?.getData?.() || {};
    return ['landmarkRecords', 'additionalMosques', 'schools', 'works', 'people', 'honorRoll', 'families', 'archives', 'researchNotes']
      .reduce((sum, key) => sum + (Array.isArray(data[key]) ? data[key].length : 0), 0);
  });
  if (recordTotal > 6) {
    await page.locator('#libraryPagination').waitFor({ state: 'visible', timeout: 5000 });
    await page.locator('#libraryPagination button').filter({ hasText: 'التالي' }).click();
    assert.ok(await page.locator('#libraryRecords .library-record-card').count() <= 6);
    await page.locator('#libraryPagination button').filter({ hasText: 'عرض الكل' }).click();
    assert.ok(await page.locator('#libraryRecords .library-record-card').count() > 6);
    await page.locator('#libraryPagination button').filter({ hasText: 'عرض 6 سجلات' }).click();
    assert.ok(await page.locator('#libraryRecords .library-record-card').count() <= 6);
  }
  await page.locator('.nav-btn[data-tab="more"]').click();
  const adminPortalTab = page.locator('#view-more .more-tab-button[data-more-tab="admin"]');
  await adminPortalTab.waitFor({ state: 'visible', timeout: 5000 });
  await adminPortalTab.click();
  await page.locator('#view-more [data-more-panel="admin"].active').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#cloudAdminCard').waitFor({ state: 'visible', timeout: 5000 });

  const cloudAdminPanel = page.locator('#cloudAdminPanel');
  const adminLoginForm = page.locator('#workerLoginForm');
  await adminLoginForm.waitFor({ state: 'visible', timeout: 5000 });
  await page.waitForFunction(() => {
    const panel = document.getElementById('cloudAdminPanel');
    return panel?.dataset.uxTabsReady === 'true' && !!panel.querySelector('.ux-admin-tabs');
  }, null, { timeout: 5000 });
  await page.locator('#workerUsername').fill('playwright-editor');
  await page.locator('#workerPassword').fill('playwright-editor-password');
  await adminLoginForm.locator('button[type="submit"]').click();

  await cloudAdminPanel.waitFor({ state: 'visible', timeout: 10000 });
  assert.equal(await cloudAdminPanel.isVisible(), true, 'successful simulated admin login must reveal the admin panel');
  assert.equal(await cloudAdminPanel.getAttribute('data-ux-tabs-ready'), 'true', 'UX admin tabs must be initialized before the authenticated panel is used');
  const adminTabs = page.locator('#cloudAdminPanel .ux-admin-tabs [role="tab"]');
  assert.equal(await adminTabs.count(), 4);
  assert.ok(await page.locator('#cloudAdminPanel .ux-admin-tabs [data-ux-tab-count]').count() >= 4, 'admin tab counters must be visible');

  const publishTab = page.locator('#cloudAdminPanel .ux-admin-tabs [data-ux-tab="publish"]');
  await publishTab.waitFor({ state: 'visible', timeout: 5000 });
  assert.equal(await publishTab.getAttribute('aria-selected'), 'false');
  await publishTab.click();
  assert.equal(await page.locator('#cloudAdminPanel [data-ux-panel="publish"] #communityBulletinAdmin').count(), 1);
  assert.equal(await page.locator('#cloudAdminPanel [data-ux-panel="publish"] #dailyRatesAdmin').count(), 1);
  assert.equal(await page.locator('#dailyRatesAdmin').evaluate(node => node.hidden), true, 'non-super-admin session must not expose daily rates editor');
  await page.locator('#cloudAdminPanel .ux-admin-tabs [data-ux-tab="system"]').click();
  assert.equal(await page.locator('#cloudAdminPanel [data-ux-panel="system"]').evaluate(node => node.hidden), false);
  assert.ok(await page.locator('#cloudAdminPanel .ux-admin-tabs [data-ux-tab-count]').count() >= 4);

  if (pageErrors.length || consoleErrors.some(value => !/favicon|net::ERR_ABORTED/.test(value))) {
    throw new Error('Browser errors in ' + theme + ' theme: ' + JSON.stringify({ pageErrors, consoleErrors }));
  }
  await context.close();
  console.log('PASS: requests, filters, Fuse search, daily points, ambassador share, five-point pin and private gold intake — ' + theme + ' theme.');
}

let browser;
try {
  await waitForServer();
  browser = await chromium.launch({ headless: true, channel: 'chrome', args: ['--no-sandbox'] });
  await runTheme(browser, 'dark');
  await runTheme(browser, 'light');
  console.log('PASS: smart win-win portal Playwright coverage passed in dark and light themes; all Worker calls were mocked locally.');
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
