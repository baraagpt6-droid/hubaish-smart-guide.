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
  await page.route('https://cdn.jsdelivr.net/**', async route => {
    const url = new URL(route.request().url());
    if (url.pathname === '/npm/fuse.js@7.1.0/dist/fuse.min.js') {
      await route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: createFuseStub() });
      return;
    }
    const isStylesheet = url.pathname.endsWith('.css');
    await route.fulfill({
      status: 200,
      contentType: isStylesheet ? 'text/css; charset=utf-8' : 'text/javascript; charset=utf-8',
      body: ''
    });
  });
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
  await page.waitForFunction(() =>
    typeof window.HubaishNavigateToTab === 'function' &&
    typeof window.HubaishUXOpenServices === 'function' &&
    window.HubaishWinWinHub?.search('فني').length >= 1,
    null, { timeout: 20000 }
  );

  const homeServicesShortcut = page.locator('#homeDashboard [data-home-destination="services"]');
  await homeServicesShortcut.waitFor({ state: 'visible', timeout: 10000 });
  await homeServicesShortcut.click({ timeout: 10000 });
  try {
    await page.locator('#view-services.active').waitFor({ state: 'visible', timeout: 10000 });
  } catch (error) {
    const navigationState = await page.evaluate(() => ({
      readyState: document.readyState,
      activeTabs: [...document.querySelectorAll('.nav-btn.active')].map(button => button.dataset.tab),
      activeViews: [...document.querySelectorAll('.view-section.active')].map(view => view.id),
      homeReady: Boolean(document.querySelector('#homeDashboard')),
      servicesView: document.querySelector('#view-services')?.className || null
    }));
    throw new Error('Home Services shortcut did not activate the Services tab. State=' + JSON.stringify(navigationState) + '; ' + error.message);
  }

  const servicesEntry = page.locator('#view-services.active .ux-services-entry:not([hidden])');
  await servicesEntry.waitFor({ state: 'visible', timeout: 10000 });
  const requestsEntry = page.locator('#view-services.active .ux-services-entry-card[data-services-open="requests"]:visible').last();
  try {
    await requestsEntry.waitFor({ state: 'visible', timeout: 15000 });
  } catch (error) {
    const serviceDom = await page.evaluate(() => [...document.querySelectorAll('#view-services .ux-services-entry')].map((entry, index) => ({
      index, hidden: entry.hidden, display: getComputedStyle(entry).display,
      cards: [...entry.querySelectorAll('[data-services-open]')].map(button => ({
        id: button.dataset.servicesOpen, hidden: button.hidden, display: getComputedStyle(button).display,
        visibility: getComputedStyle(button).visibility, rect: (() => { const r = button.getBoundingClientRect(); return [r.width, r.height]; })()
      }))
    })));
    throw new Error('No visible Requests entry card in the active Services view. DOM=' + JSON.stringify(serviceDom) + '; ' + error.message);
  }
  await page.evaluate(() => {
    window.__wwhServicesEntryClick = null;
    document.addEventListener('click', event => {
      const button = event.target?.closest?.('[data-services-open]');
      if (button) window.__wwhServicesEntryClick = { id: button.dataset.servicesOpen, tag: event.target?.tagName || '', className: event.target?.className?.toString?.() || '' };
    }, true);
  });
  try {
    await requestsEntry.click({ timeout: 15000 });
  } catch (error) {
    const clickState = await page.evaluate(() => {
      const button = [...document.querySelectorAll('#view-services.active .ux-services-entry-card[data-services-open="requests"]')].find(item => item.getClientRects().length > 0);
      const rect = button?.getBoundingClientRect();
      return {
        reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
        scrollY: window.scrollY,
        buttonRect: rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null,
        animations: button?.getAnimations().map(animation => ({ playState: animation.playState, currentTime: animation.currentTime, effect: animation.effect?.getTiming?.() })) || []
      };
    });
    throw new Error('Requests entry card remained unstable during click. State=' + JSON.stringify(clickState) + '; ' + error.message);
  }

  const activeRequestsScreen = page.locator('#view-services.active [data-service-screen="requests"]:not([hidden])');
  try {
    await activeRequestsScreen.waitFor({ state: 'visible', timeout: 10000 });
  } catch (error) {
    const screenState = await page.evaluate(() => ({
      click: window.__wwhServicesEntryClick,
      hash: location.hash,
      viewClass: document.querySelector('#view-services')?.className || null,
      entries: [...document.querySelectorAll('#view-services .ux-services-entry')].map((entry, index) => ({
        index, hidden: entry.hidden,
        requestsCards: [...entry.querySelectorAll('[data-services-open="requests"]')].map(button => ({
          hidden: button.hidden, text: button.innerText, rect: (() => { const r = button.getBoundingClientRect(); return [r.width, r.height]; })()
        }))
      })),
      screens: [...document.querySelectorAll('#view-services [data-service-screen]')].map(screen => ({
        id: screen.dataset.serviceScreen, hidden: screen.hidden,
        display: getComputedStyle(screen).display, visibility: getComputedStyle(screen).visibility,
        classes: screen.className
      }))
    }));
    throw new Error('Requests card click did not open its service screen. State=' + JSON.stringify(screenState) + '; ' + error.message);
  }
  const openedRequestsPortal = activeRequestsScreen.locator('#smartWinWinHub');
  await openedRequestsPortal.waitFor({ state: 'visible', timeout: 15000 });
  await openedRequestsPortal.locator('#wwhRequestList .wwh-request-card').first().waitFor({ state: 'visible', timeout: 15000 });
}
async function clickStablePortalFilter(portal, selector) {
  const page = portal.page();
  const panelSelector = '#view-services.active [data-service-screen="requests"]:not([hidden]) #smartWinWinHub #wwhPanelRequests:not([hidden])';
  const requestsPanel = portal.locator('#wwhPanelRequests:not([hidden])');
  await requestsPanel.waitFor({ state: 'visible', timeout: 10000 });
  await page.waitForFunction(({ panelSelector, selector }) => {
    const panel = [...document.querySelectorAll(panelSelector)].find(element => element.getClientRects().length > 0);
    const button = panel?.querySelector(selector);
    return Boolean(button && button.isConnected && !button.disabled &&
      button.getClientRects().length > 0 && getComputedStyle(button).visibility === 'visible');
  }, { panelSelector, selector }, { timeout: 10000 });
  await page.evaluate(({ panelSelector, selector }) => {
    const panel = [...document.querySelectorAll(panelSelector)].find(element => element.getClientRects().length > 0);
    const button = panel?.querySelector(selector);
    if (!button || !button.isConnected || button.disabled || button.getClientRects().length === 0 ||
        getComputedStyle(button).visibility !== 'visible') {
      throw new Error('The active portal filter disappeared before activation.');
    }
    button.click();
  }, { panelSelector, selector });
  // The caller validates the rendered request data after activation, which is the behavioral contract.
}

async function clickActivePortalControl(portal, selector) {
  const page = portal.page();
  const portalSelector = '#view-services.active [data-service-screen="requests"]:not([hidden]) #smartWinWinHub';
  try {
    await page.waitForFunction(({ portalSelector, selector }) => {
      const activePortal = [...document.querySelectorAll(portalSelector)].find(element => element.getClientRects().length > 0);
      const control = activePortal?.querySelector(selector);
      return Boolean(control && control.isConnected && !control.disabled &&
        control.getClientRects().length > 0 && getComputedStyle(control).visibility === 'visible');
    }, { portalSelector, selector }, { timeout: 10000 });
  } catch (error) {
    const state = await page.evaluate(({ portalSelector, selector }) => {
      const portals = [...document.querySelectorAll(portalSelector)];
      return {
        requestedSelector: selector,
        viewport: { width: innerWidth, height: innerHeight },
        activeTab: portals[0]?.querySelector('[data-wwh-tab][aria-selected="true"]')?.dataset.wwhTab || null,
        portalCount: portals.length,
        portal: portals.map(item => ({ rect: (() => { const r=item.getBoundingClientRect(); return [r.x,r.y,r.width,r.height]; })(),
          panel: item.querySelector('#wwhPanelAmbassadors')?.hidden,
          panelRect: (() => { const r=item.querySelector('#wwhPanelAmbassadors')?.getBoundingClientRect(); return r ? [r.x,r.y,r.width,r.height] : null; })(),
          control: (() => { const node=item.querySelector(selector); if(!node)return null; const r=node.getBoundingClientRect(); const css=getComputedStyle(node); return {hidden:node.hidden,disabled:node.disabled,display:css.display,visibility:css.visibility,opacity:css.opacity,rect:[r.x,r.y,r.width,r.height],parentHidden:node.closest('[hidden]')?.id||null}; })()
        }))
      };
    }, { portalSelector, selector });
    throw new Error('Win-Win control did not become visible: ' + JSON.stringify(state) + '; ' + error.message);
  }
  await page.evaluate(({ portalSelector, selector }) => {
    const activePortal = [...document.querySelectorAll(portalSelector)].find(element => element.getClientRects().length > 0);
    const control = activePortal?.querySelector(selector);
    if (!control || !control.isConnected || control.disabled || control.getClientRects().length === 0) {
      throw new Error('The active Win-Win control disappeared before activation: ' + selector);
    }
    control.click();
  }, { portalSelector, selector });
}

async function runTheme(browser, theme) {
  const state = seedState();
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
    serviceWorkers: 'block'
  });
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await context.addInitScript(() => {
    localStorage.setItem('hubaish_hoopoe_enabled_v1', 'false');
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

  const activePortalSelector = '#view-services.active [data-service-screen="requests"]:not([hidden]) #smartWinWinHub';
  const activePortal = page.locator(activePortalSelector);
  await activePortal.waitFor({ state: 'visible', timeout: 10000 });

  const layout = await activePortal.evaluate(element => ({
    width: Math.round(element.getBoundingClientRect().width),
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth
  }));
  assert.ok(layout.width > 300 && layout.scrollWidth <= layout.clientWidth + 1,
    'The mobile portal must not create horizontal overflow in ' + theme + ' theme: ' + JSON.stringify(layout));

  const activeRequestsPanel = activePortal.locator('#wwhPanelRequests:not([hidden])');
  const requestList = activePortal.locator('#wwhRequestList');
  const districtFilter = activeRequestsPanel.locator('#wwhDistrictFilter');
  await clickStablePortalFilter(activePortal, '[data-wwh-category="craft"]');
  assert.equal(await requestList.locator('.wwh-request-card').count(), 1);
  assert.match(await requestList.innerText(), /فني صيانة/);
  await clickStablePortalFilter(activePortal, '[data-wwh-category="all"]');
  const districtTrigger = districtFilter.locator('xpath=..').locator('.custom-select-trigger');
  const districtSheet = page.locator('.custom-select-backdrop:not([hidden])');
  await districtTrigger.click();
  await districtSheet.waitFor({ state: 'visible', timeout: 5000 });
  await districtSheet.locator('.custom-select-option').filter({ hasText: 'ربع ظلمة' }).click();
  await page.waitForFunction(selector => {
    const portal = [...document.querySelectorAll(selector)].find(element => element.getClientRects().length > 0);
    return portal?.querySelector('#wwhDistrictFilter')?.value === 'ربع ظلمة';
  }, activePortalSelector, { timeout: 5000 });
  assert.equal(await requestList.locator('.wwh-request-card').count(), 1);
  await districtTrigger.click();
  await districtSheet.waitFor({ state: 'visible', timeout: 5000 });
  await districtSheet.locator('.custom-select-option').filter({ hasText: 'كل عزل حبيش' }).click();
  await page.waitForFunction(selector => {
    const portal = [...document.querySelectorAll(selector)].find(element => element.getClientRects().length > 0);
    return portal?.querySelector('#wwhDistrictFilter')?.value === '';
  }, activePortalSelector, { timeout: 5000 });
  await clickStablePortalFilter(activePortal, '[data-wwh-category="book"]');
  assert.equal(await requestList.locator('.wwh-request-card').count(), 1);
  assert.match(await requestList.innerText(), /كتاب/);

  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.locator('#globalSearchInput').waitFor({ state: 'visible' });
  const globalSearch = page.locator('#globalSearchInput');
  await globalSearch.fill('فني');
  const themedHomeResults = page.locator('#globalSearchResults .wwh-search-results[data-wwh-search="global"][data-query="فني"]');
  await themedHomeResults.waitFor({ state: 'visible', timeout: 10000 });
  assert.match(await themedHomeResults.innerText(), /فني صيانة/);
  const themedHomeResultRow = themedHomeResults.locator('.wwh-search-row').first();
  await themedHomeResultRow.waitFor({ state: 'visible', timeout: 10000 });
  await themedHomeResultRow.click({ timeout: 10000 });
  await activePortal.waitFor({ state: 'visible', timeout: 10000 });
  await activePortal.locator('#wwhRequestList .wwh-request-card').first().waitFor({ state: 'visible', timeout: 15000 });

  await clickActivePortalControl(activePortal, '[data-wwh-tab="ambassadors"]');
  const ambassadorsPanel = activePortal.locator('#wwhPanelAmbassadors:not([hidden])');
  await page.waitForFunction(selector => {
    const portal = [...document.querySelectorAll(selector)].find(element => element.getClientRects().length > 0);
    const tab = portal?.querySelector('[data-wwh-tab="ambassadors"]');
    const panel = portal?.querySelector('#wwhPanelAmbassadors');
    return tab?.getAttribute('aria-selected') === 'true' && panel && !panel.hidden && panel.getClientRects().length > 0 &&
      portal?.querySelector('#wwhPoints')?.textContent === '4' && portal?.querySelector('#wwhDailyReward')?.disabled === false;
  }, activePortalSelector, { timeout: 10000 });
  await ambassadorsPanel.waitFor({ state: 'visible', timeout: 5000 });
  assert.equal(await activePortal.locator('#wwhPoints').innerText(), '4');
  await clickActivePortalControl(activePortal, '#wwhDailyReward');
  await page.waitForFunction(selector => {
    const portal = [...document.querySelectorAll(selector)].find(element => element.getClientRects().length > 0);
    return portal?.querySelector('#wwhPoints')?.textContent === '5';
  }, activePortalSelector, { timeout: 5000 });
  assert.equal(state.dailyRewardClaims, 1);
  assert.equal(state.wallet.points, 5);

  await clickActivePortalControl(activePortal, '#wwhCopyCode');
  await page.waitForFunction(() => window.__wwhCopiedText === 'HB-ABC123');
  await clickActivePortalControl(activePortal, '#wwhCopyInvite');
  await page.waitForFunction(() => String(window.__wwhCopiedText || '').includes('https://play.google.com/store/apps/details?id=com.hubaish.guide&referrer=ref%3DHB-ABC123'));
  let sharePopup = null;
  page.once('popup', popup => { sharePopup = popup; });
  await clickActivePortalControl(activePortal, '#wwhShareApp');
  await page.waitForTimeout(150);
  if (sharePopup) {
    await sharePopup.waitForLoadState('domcontentloaded').catch(() => {});
    assert.match(sharePopup.url(), /^https:\/\/wa\.me\/\?text=/);
    assert.match(decodeURIComponent(sharePopup.url()), /HB-ABC123/);
    await sharePopup.close().catch(() => {});
  } else {
    await page.waitForFunction(() => String(window.__wwhCopiedText || '').includes('HB-ABC123'));
  }

  await activePortal.locator('[data-wwh-tab="submit"]').click();
  await activePortal.locator('#wwhRequestCategory').selectOption('book');
  await activePortal.locator('#wwhRequestTitle').fill('طلب توصيل كتاب حبيش ذاكرة الغيم');
  const requestDistrict = activePortal.locator('#wwhRequestDistrict');
  await page.waitForFunction(selector => {
    const portal = [...document.querySelectorAll(selector)].find(element => element.getClientRects().length > 0);
    return portal?.querySelector('#wwhRequestDistrict')?.options.length === 23;
  }, activePortalSelector, { timeout: 15000 });
  await requestDistrict.locator('xpath=..').locator('.custom-select-trigger').click();
  await page.locator('.custom-select-backdrop:not([hidden])').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('.custom-select-backdrop:not([hidden]) .custom-select-option').filter({hasText:'تقيل العقاب'}).click();
  await page.waitForFunction(selector => {
    const portal = [...document.querySelectorAll(selector)].find(element => element.getClientRects().length > 0);
    return portal?.querySelector('#wwhRequestDistrict')?.value === 'تقيل العقاب';
  }, activePortalSelector, { timeout: 5000 });
  await activePortal.locator('#wwhOwnerName').fill('قارئ من حبيش');
  await activePortal.locator('#wwhWhatsapp').fill('+60123456789');
  await activePortal.locator('#wwhPublishConsent').check();
  await activePortal.locator('#wwhPinRequest').waitFor({ state: 'visible' });
  assert.equal(await activePortal.locator('#wwhPinRequest').isEnabled(), true);
  await activePortal.locator('#wwhPinRequest').check();
  await activePortal.locator('#wwhSubmitRequest').click();
  await page.waitForFunction(selector => {
    const portal = [...document.querySelectorAll(selector)].find(element => element.getClientRects().length > 0);
    return portal?.querySelector('#wwhRequestFormStatus')?.dataset.state === 'success';
  }, activePortalSelector, { timeout: 10000 });
  assert.equal(state.receivedRequests.length, 1);
  assert.equal(state.receivedRequests[0].category, 'book');
  assert.equal(state.receivedRequests[0].pinWithPoints, true);
  assert.equal(state.wallet.points, 0);
  assert.equal(state.requests[0].pinned, true);
  await activePortal.locator('[data-wwh-tab="requests"]').click();
  await clickStablePortalFilter(activePortal, '[data-wwh-category="all"]');
  await requestList.locator('.wwh-pinned-tag').waitFor({ state: 'visible', timeout: 5000 });

  const whatsapp = requestList.locator('.wwh-whatsapp-link').first();
  assert.match(await whatsapp.getAttribute('href'), /^https:\/\/wa\.me\//);

  await activePortal.locator('[data-wwh-tab="ambassadors"]').click();
  assert.match(await activePortal.locator('#wwhGoldAction').innerText(), /واتساب الإدارة/);
  await activePortal.locator('#wwhGoldFormOpen').click();
  await activePortal.locator('#wwhGoldForm').waitFor({ state: 'visible' });
  await activePortal.locator('#wwhTraderName').fill('تاجر اختبار');
  await activePortal.locator('#wwhStoreName').fill('متجر اختبار حبيش');
  const goldDistrict = activePortal.locator('#wwhGoldDistrict');
  await page.waitForFunction(selector => {
    const portal = [...document.querySelectorAll(selector)].find(element => element.getClientRects().length > 0);
    return portal?.querySelector('#wwhGoldDistrict')?.options.length === 23;
  }, activePortalSelector, { timeout: 15000 });
  await goldDistrict.locator('xpath=..').locator('.custom-select-trigger').click();
  await page.locator('.custom-select-backdrop:not([hidden]) .custom-select-option').filter({hasText:'شباع'}).click();
  await page.waitForFunction(selector => {
    const portal = [...document.querySelectorAll(selector)].find(element => element.getClientRects().length > 0);
    return portal?.querySelector('#wwhGoldDistrict')?.value === 'شباع';
  }, activePortalSelector, { timeout: 5000 });
  await activePortal.locator('#wwhTraderWhatsapp').fill('+60123456789');
  await activePortal.locator('#wwhGoldConsent').check();
  await activePortal.locator('#wwhGoldForm button[type="submit"]').click();
  await page.waitForFunction(selector => {
    const portal = [...document.querySelectorAll(selector)].find(element => element.getClientRects().length > 0);
    return portal?.querySelector('#wwhGoldStatus')?.dataset.state === 'success';
  }, activePortalSelector, { timeout: 10000 });
  assert.equal(state.goldRequests.length, 1);
  assert.equal(state.goldRequests[0].storeName, 'متجر اختبار حبيش');
  assert.equal(state.requests.some(item => item.storeName === 'متجر اختبار حبيش'), false);
  assert.equal(await activePortal.locator('#wwhCopyGoldMessage').isEnabled(), true);
  await activePortal.locator('#wwhCopyGoldMessage').click();
  await page.waitForFunction(() => String(window.__wwhCopiedText || '').includes('متجر اختبار حبيش'));
  const returnToServicesEntry = async () => {
    const back = page.locator('#view-services .ux-services-screen:not([hidden]) [data-services-back]');
    await back.waitFor({ state: 'visible', timeout: 5000 });
    await back.click();
    await page.locator('#view-services .ux-services-entry').waitFor({ state: 'visible', timeout: 5000 });
  };
  await returnToServicesEntry();
  await page.locator('#view-services .ux-services-entry-card[data-services-open="jobs"]').click();
  await page.locator('#view-services [data-service-screen="jobs"]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#hubaishJobsPanel').waitFor({ state: 'visible', timeout: 5000 });
  await page.evaluate(() => window.HubaishJobsSwitchView('add'));
  await page.locator('#hubaishJobsPanel .job-view-panel[data-job-view-panel="add"]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#jobAddButton').click();
  await page.locator('dialog.ux-drawer[open]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('dialog.ux-drawer[open] .ux-drawer-close').click();
  await page.locator('dialog.ux-drawer[open]').waitFor({ state: 'hidden', timeout: 5000 });
  await returnToServicesEntry();
  await page.locator('#view-services .ux-services-entry-card[data-services-open="facilities"]').click();
  await page.locator('#view-services [data-service-screen="facilities"]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#hubaishFieldServices').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#hubaishFieldServices [data-facilities-tab="directory"]').click();
  await page.locator('#hubaishServicesPanel').waitFor({ state: 'visible', timeout: 5000 });
  assert.equal(await page.locator('#hubaishServicesPanel').count(), 1);
  await page.locator('#hubaishFieldServices [data-facilities-tab="education"]').click();
  await page.locator('#openServiceContribution').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#openServiceContribution').click();
  await page.locator('dialog.ux-drawer[open]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('dialog.ux-drawer[open] .ux-drawer-close').click();
  await page.locator('dialog.ux-drawer[open]').waitFor({ state: 'hidden', timeout: 5000 });
  await returnToServicesEntry();
  await page.locator('#view-services .ux-services-entry-card[data-services-open="community"]').click();
  await page.locator('#view-services [data-service-screen="community"]').waitFor({ state: 'visible', timeout: 5000 });
  const communityNewsTab = page.locator('#view-services [data-community-service-tab="news"]');
  const communityActivityTab = page.locator('#view-services [data-community-service-tab="activity"]');
  await communityNewsTab.waitFor({ state: 'visible', timeout: 5000 });
  await communityActivityTab.click();
  await page.locator('#view-services [data-community-service-panel="activity"]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#view-services .community-initiatives').waitFor({ state: 'visible', timeout: 5000 });
  await returnToServicesEntry();
  await page.locator('#view-services .ux-services-entry-card[data-services-open="lost"]').click();
  await page.locator('#view-services [data-service-screen="lost"]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#communityLostHub').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#communityLostForm').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#communityLostReports').waitFor({ state: 'visible', timeout: 5000 });
  await returnToServicesEntry();
  await page.locator('#view-services .ux-services-entry-card[data-services-open="requests"]').click();
  await page.locator('#view-services [data-service-screen="requests"] #smartWinWinHub').waitFor({ state: 'visible', timeout: 5000 });
  assert.equal(await page.locator('#view-services [data-service-screen="requests"] #smartWinWinHub').count(), 1);

  await page.locator('.nav-btn[data-tab="home"]').click();
  await page.evaluate(() => window.HubaishOpenDailyTool('exchange'));
  await page.locator('#hubaishDailyToolsDialog[open]').waitFor({ state: 'visible', timeout: 5000 });
  const dailyTabs = page.locator('#hubaishDailyToolsDialog .hubaish-daily-tool-tabs [role="tab"]');
  assert.equal(await dailyTabs.count(), 4);
  await page.locator('#hubaishDailyToolsDialog [data-daily-tool-tab="exchange"]').click();
  await page.locator('#hubaishDailyToolsDialog [data-daily-tool-panel="exchange"]').waitFor({ state: 'visible', timeout: 5000 });
  await page.locator('#hubaishDailyToolsDialog [data-currency-preset="500"]').click();
  assert.equal(await page.locator('#hubaishDailyToolsDialog #currencyAmount').inputValue(), '500');
  await page.locator('#hubaishDailyToolsDialog .experience-dialog-close').click();

  await page.locator('.nav-btn[data-tab="heritage"]').click();
  await page.evaluate(() => window.HubaishOpenLibraryRoute('reader'));
  await page.locator('#libraryReader').waitFor({ state: 'visible', timeout: 5000 });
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
  await page.evaluate(() => window.HubaishOpenLibraryRoute('catalog'));
  await page.locator('#libraryCoverGrid').waitFor({ state: 'visible', timeout: 5000 });
  const paperCopyButton = page.locator('#libraryCoverGrid .library-admin-request').first();
  await paperCopyButton.waitFor({ state: 'visible', timeout: 5000 });
  await paperCopyButton.click();
  await page.locator('#hubaishDualWhatsAppSheet[open]').waitFor({ state: 'visible', timeout: 5000 });
  assert.match(await page.locator('#hubaishContactMessagePreview').textContent(), /طلب الكتاب عبر واتساب الإدارة/);
  const contactHeaderClose = page.locator('#hubaishDualWhatsAppSheet .hubaish-contact-sheet-head .hubaish-community-close');
  assert.equal(await contactHeaderClose.count(), 1, 'the WhatsApp sheet must expose one close action in its header');
  assert.equal(await page.locator('#hubaishDualWhatsAppSheet .hubaish-contact-footer-close').count(), 0, 'the WhatsApp sheet must not add a duplicate footer close action');
  await contactHeaderClose.click();
  await page.locator('#hubaishDualWhatsAppSheet[open]').waitFor({ state: 'hidden', timeout: 5000 });
  await page.evaluate(() => window.HubaishOpenLibraryRoute('reader'));
  await page.locator('#libraryReader').waitFor({ state: 'visible', timeout: 5000 });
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
  assert.equal(await adminTabs.count(), 6);
  for (const id of ['review','rates','alerts','publish','verified','system']) {
    assert.equal(await page.locator('#cloudAdminPanel .ux-admin-tabs [data-ux-tab="' + id + '"]').count(), 1);
  }
  const reviewCounter = page.locator('#cloudAdminPanel .ux-admin-tabs .ux-live-count[data-admin-shortcut-count="review"]');
  assert.equal(await reviewCounter.count(), 1, 'the unified review queue must retain its live counter in the restricted tab');
  await reviewCounter.waitFor({ state: 'attached', timeout: 5000 });
  assert.equal(await reviewCounter.textContent(), '—', 'unknown review counts must remain explicitly unavailable');
  assert.equal(await reviewCounter.isVisible(), false, 'review count must not leak through the hidden editor-only tab');

  const visibleAdminTabs = page.locator('#cloudAdminPanel .ux-admin-tabs [role="tab"]:visible');
  assert.equal(await visibleAdminTabs.count(), 1, 'an editor must only see the publishing workspace');
  for (const id of ['review','rates','alerts','verified','system']) {
    const restrictedTab = page.locator('#cloudAdminPanel .ux-admin-tabs [data-ux-tab="' + id + '"]');
    assert.equal(await restrictedTab.evaluate(node => node.hidden), true, 'editor role must keep ' + id + ' tab hidden');
    assert.equal(await restrictedTab.isVisible(), false, 'hidden ' + id + ' tab must not render or intercept input');
  }

  const publishTab = page.locator('#cloudAdminPanel .ux-admin-tabs [data-ux-tab="publish"]');
  await publishTab.waitFor({ state: 'visible', timeout: 5000 });
  assert.equal(await publishTab.getAttribute('aria-selected'), 'true', 'the editor role must open on the publishing workspace');
  await publishTab.focus();
  await publishTab.press('Enter');
  assert.equal(await page.locator('#cloudAdminPanel [data-ux-panel="publish"] #communityBulletinAdmin').count(), 1);
  assert.equal(await page.locator('#cloudAdminPanel [data-ux-panel="rates"] #dailyRatesAdmin').count(), 1);
  assert.equal(await page.locator('#dailyRatesAdmin').evaluate(node => node.hidden), true, 'non-super-admin session must not expose daily rates editor');
  assert.equal(await page.locator('#cloudAdminPanel [data-ux-panel="system"]').evaluate(node => node.hidden), true, 'editor role must not activate the restricted system panel');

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
