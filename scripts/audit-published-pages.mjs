import { chromium } from "playwright";

// Verify the already-published GitHub Pages app in Chrome at the requested 390×844 phone viewport.
const livePagesUrl = 'https://baraagpt6-droid.github.io/hubaish-smart-guide./index.html';
const liveBrowser = await chromium.launch({ headless: true, channel: 'chrome', args: ['--no-sandbox'] });
try {
  const liveContext = await liveBrowser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    locale: 'ar'
  });
  const livePage = await liveContext.newPage();
  const livePageErrors = [];
  livePage.on('pageerror', error => livePageErrors.push(error.message));
  const liveResponse = await livePage.goto(livePagesUrl, {
    waitUntil: 'domcontentloaded',
    timeout: 45000
  });
  if (!liveResponse?.ok()) {
    throw new Error('Published GitHub Pages shell returned HTTP ' + (liveResponse?.status() ?? 'no response'));
  }
  await livePage.locator('#view-home.active').waitFor({ state: 'visible', timeout: 20000 });
  if (await livePage.locator('#appSplash').isVisible().catch(() => false)) {
    await livePage.locator('#welcomeSkipBtn').click();
    await livePage.locator('#appSplash').waitFor({ state: 'detached', timeout: 5000 });
  }
  await livePage.locator('#globalSearchInput').waitFor({ state: 'visible', timeout: 10000 });

  const liveSw = await livePage.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return { supported: false };
    const registration = await Promise.race([
      navigator.serviceWorker.ready,
      new Promise((_, reject) => setTimeout(() => reject(new Error('Service Worker activation timeout')), 25000))
    ]);
    try { await registration.update(); } catch {}
    const targetCache = 'hubaish-guide-v1.0.412-430-pages-community-offline-v17';
    await Promise.race([
      new Promise((resolve, reject) => {
        const started = Date.now();
        const inspect = async () => {
          const names = await caches.keys();
          if (names.includes(targetCache) && !names.some(name => name.startsWith('hubaish-guide-') && name !== targetCache)) {
            resolve();
            return;
          }
          if (Date.now() - started > 30000) {
            reject(new Error('Service Worker v17 update did not replace the previous cache.'));
            return;
          }
          setTimeout(inspect, 250);
        };
        void inspect();
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('Service Worker v17 cache update timed out')), 32000))
    ]);
    const activeRegistration = await navigator.serviceWorker.ready;
    const names = await caches.keys();
    return {
      supported: true,
      state: activeRegistration.active?.state || 'inactive',
      scriptURL: activeRegistration.active?.scriptURL || '',
      controlled: Boolean(navigator.serviceWorker.controller),
      cacheNames: names,
      currentCache: names.find(name => name === targetCache) || null,
      obsoleteCaches: names.filter(name => name.startsWith('hubaish-guide-') && name !== targetCache)
    };
  });
  if (!liveSw.supported || liveSw.state !== 'activated' ||
      !/\/sw\.js(?:$|\?)/.test(liveSw.scriptURL) ||
      !liveSw.currentCache || liveSw.obsoleteCaches.length) {
    throw new Error('Published site is not controlled by the expected Service Worker v17 cache: ' + JSON.stringify(liveSw));
  }
  await livePage.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  await livePage.locator('#view-home.active').waitFor({ state: 'visible', timeout: 15000 });
  const controllerState = await livePage.evaluate(() => ({
    controlled: Boolean(navigator.serviceWorker.controller),
    scriptURL: navigator.serviceWorker.controller?.scriptURL || ''
  }));
  if (!controllerState.controlled || !/\/sw\.js(?:$|\?)/.test(controllerState.scriptURL)) {
    throw new Error('Reloaded published page is not controlled by the active v17 Service Worker: ' + JSON.stringify(controllerState));
  }
  const appShellState = await livePage.evaluate(async () => {
    const cache = await caches.open('hubaish-guide-v1.0.412-430-pages-community-offline-v17');
    const keys = await cache.keys();
    return {
      indexCached: keys.some(request => new URL(request.url).pathname.endsWith('/index.html')),
      apiClientCached: keys.some(request => new URL(request.url).pathname.endsWith('/api-client.js')),
      appScriptCached: keys.some(request => new URL(request.url).pathname.endsWith('/app.js'))
    };
  });
  if (!appShellState.indexCached || !appShellState.apiClientCached || !appShellState.appScriptCached) {
    throw new Error('Published v17 app shell is missing its current offline client assets: ' + JSON.stringify(appShellState));
  }
  const liveLayout = await livePage.evaluate(() => {
    const assistant = document.querySelector('#aiFabWrap');
    const nav = document.querySelector('.bottom-nav');
    const main = document.querySelector('.container');
    const rect = node => {
      if (!node) return null;
      const r = node.getBoundingClientRect();
      return { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom) };
    };
    return {
      viewportWidth: document.documentElement.clientWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      assistant: rect(assistant),
      bottomNav: rect(nav),
      bottomPadding: main ? parseFloat(getComputedStyle(main).paddingBottom || '0') : 0,
      galleryShortcutCount: document.querySelectorAll('#view-home .flagship-shortcut').length,
      communityShortcutCount: document.querySelectorAll('#view-home .flagship-shortcut[data-community-action]').length
    };
  });
  if (liveLayout.viewportWidth !== 390 ||
      Math.max(liveLayout.documentWidth, liveLayout.bodyWidth) > 390 ||
      !liveLayout.assistant || !liveLayout.bottomNav ||
      liveLayout.assistant.left < 0 ||
      liveLayout.assistant.bottom >= liveLayout.bottomNav.top ||
      liveLayout.bottomPadding < 96 ||
      liveLayout.galleryShortcutCount !== 13 ||
      liveLayout.communityShortcutCount !== 12) {
    throw new Error('Published 390×844 layout or bottom floating controls failed: ' + JSON.stringify(liveLayout));
  }

  await livePage.locator('.nav-btn[data-tab="home"]').click();
  await livePage.locator('#view-home .ux-daily-tools [data-ux-tab="weather"]').click();
  await livePage.waitForFunction(() => {
    const value = document.querySelector('#weatherTemperature')?.textContent?.trim() || '';
    return value !== '' && value !== '—';
  }, null, { timeout: 15000 });
  const liveWeather = await livePage.evaluate(() => ({
    temperature: document.querySelector('#weatherTemperature')?.textContent?.trim() || '',
    updatedAt: document.querySelector('#weatherUpdatedAt')?.textContent?.trim() || '',
    humidity: document.querySelector('#weatherHumidity')?.textContent?.trim() || '',
    rain: document.querySelector('#weatherRainChance')?.textContent?.trim() || ''
  }));
  if (!liveWeather.temperature || !liveWeather.updatedAt || !liveWeather.humidity || !liveWeather.rain) {
    throw new Error('Published Open-Meteo weather card did not render its current readings: ' + JSON.stringify(liveWeather));
  }

  await livePage.locator('.nav-btn[data-tab="services"]').click();
  await livePage.locator('#view-services.active').waitFor({ state: 'visible', timeout: 10000 });
  await livePage.locator('#view-services .ux-services-tabs [data-ux-tab="unified"]').waitFor({ state: 'visible', timeout: 10000 });
  await livePage.locator('#view-services .ux-services-tabs [data-ux-tab="unified"]').click();
  await livePage.locator('#view-services [data-ux-panel="unified"] #unifiedCommunityGulf').waitFor({ state: 'visible', timeout: 10000 });

  await livePage.locator('.nav-btn[data-tab="more"]').click();
  await livePage.locator('#view-more.active').waitFor({ state: 'visible', timeout: 10000 });
  await livePage.locator('#view-more .more-tab-button[data-more-tab="admin"]').click();
  await livePage.locator('#view-more [data-more-panel="admin"].active').waitFor({ state: 'visible', timeout: 10000 });
  await livePage.locator('#cloudAdminCard').waitFor({ state: 'visible', timeout: 10000 });
  await livePage.waitForFunction(() => document.querySelector('#cloudAdminPanel')?.dataset.uxTabsReady === 'true', null, { timeout: 10000 });
  const liveAdmin = await livePage.evaluate(() => {
    const tabs = [...document.querySelectorAll('#cloudAdminPanel .ux-admin-tabs [data-ux-tab]')];
    return {
      ids: tabs.map(tab => tab.dataset.uxTab),
      labels: tabs.map(tab => tab.textContent.trim()),
      reviewCount: Boolean(document.querySelector('#cloudAdminPanel [data-admin-shortcut-count="review"]')),
      reviewQueue: Boolean(document.querySelector('#cloudAdminPanel [data-ux-panel="review"] .smart-admin-command-center')),
      loginForm: Boolean(document.querySelector('#workerLoginForm')),
      restrictedVisible: tabs.filter(tab => ['review', 'rates', 'alerts', 'verified', 'system'].includes(tab.dataset.uxTab) && !tab.hidden).map(tab => tab.dataset.uxTab)
    };
  });
  if (JSON.stringify(liveAdmin.ids) !== JSON.stringify(['review', 'rates', 'alerts', 'publish', 'verified', 'system']) ||
      !liveAdmin.reviewCount || !liveAdmin.reviewQueue || !liveAdmin.loginForm ||
      liveAdmin.restrictedVisible.length) {
    throw new Error('Published admin portal tabs, review queue badge or unauthenticated permissions are invalid: ' + JSON.stringify(liveAdmin));
  }

  await livePage.locator('#view-more.active').waitFor({ state: 'visible', timeout: 10000 });
  await livePage.locator('#view-more .more-tab-button[data-more-tab="gallery"]').click();
  await livePage.locator('#view-more [data-more-panel="gallery"].active').waitFor({ state: 'visible', timeout: 10000 });
  await livePage.locator('#hubaishGallery #heritageGalleryGrid').waitFor({ state: 'visible', timeout: 10000 });
  const liveGalleryCards = await livePage.locator('#hubaishGallery #heritageGalleryGrid > *').count();
  if (!liveGalleryCards) throw new Error('Published heritage gallery is empty.');
  if (livePageErrors.length) throw new Error('Published site JavaScript errors: ' + JSON.stringify(livePageErrors));

  await livePage.screenshot({ path: 'artifacts/hubaish-pages-390x844.png', fullPage: true });
  console.log('LIVE_PAGES_390X844=' + JSON.stringify({
    url: livePagesUrl,
    status: liveResponse.status(),
    serviceWorker: liveSw,
    layout: liveLayout,
    weather: liveWeather,
    galleryCards: liveGalleryCards,
    pageErrors: livePageErrors
  }));
  await liveContext.close();
} finally {
  await liveBrowser.close();
}


