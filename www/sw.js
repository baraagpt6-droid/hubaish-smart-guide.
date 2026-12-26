'use strict';

const CACHE_NAME = 'hubaish-guide-v1.0.428-446-self-healing-v145';
// Keep the last active cache intact until every required shell asset is cached.
const BASE_URL = new URL('./', self.registration.scope);
const INDEX_URL = new URL('index.html', BASE_URL).href;
const REMOTE_IMAGE_HOSTS = new Set(['upload.wikimedia.org', 'al-jandprovince.com', 'hekmahyemanya.com', 'hubaish-cms.baraagpt6.workers.dev']);
const APP_SHELL = [
  'runtime-guard.js', 'runtime-guard.css', 'remote-feature-controls.css', 'app-experience-controls.js', 'app-experience-controls.css', 'visual-refresh.css', 'home-dashboard.js', 'home-dashboard.css', 'haptics.js', 'account-422-enhancements.js', 'assets/account-422-enhancements.css', 'assets/release-422-controls.css', 'assets/release-422-community.css', 'media-directory.js', 'phone-direction.js', 'memory-studio.js', 'live-app-config.js', 'live-app-content.css',
  'index.html', 'assets/images/library/book-memory-of-clouds.webp', 'assets/images/library/book-atlas-22.webp', 'assets/images/library/book-coffee-terraces.webp', 'heritage-frame.js', 'account.js', 'account.css', 'ugc-consent.js', 'user-moderation.js', 'community-guidelines.html', 'lifecycle.js', 'styles.css', 'fonts.css', 'fonts/ibm-plex-sans-arabic-400-arabic.woff2',
  'fonts/ibm-plex-sans-arabic-400-latin-ext.woff2',
  'fonts/ibm-plex-sans-arabic-400-latin.woff2',
  'fonts/ibm-plex-sans-arabic-500-arabic.woff2',
  'fonts/ibm-plex-sans-arabic-500-latin-ext.woff2',
  'fonts/ibm-plex-sans-arabic-500-latin.woff2',
  'fonts/ibm-plex-sans-arabic-600-arabic.woff2',
  'fonts/ibm-plex-sans-arabic-600-latin-ext.woff2',
  'fonts/ibm-plex-sans-arabic-600-latin.woff2',
  'fonts/ibm-plex-sans-arabic-700-arabic.woff2',
  'fonts/ibm-plex-sans-arabic-700-latin-ext.woff2',
  'fonts/ibm-plex-sans-arabic-700-latin.woff2',
  'fonts/reem-kufi-arabic.woff2',
  'fonts/reem-kufi-latin-ext.woff2',
  'fonts/reem-kufi-latin.woff2', 'heritage-navigation.css', 'assets/heritage-frame.css', 'flagship.css', 'life-hub.css', 'market.css', 'library.css', 'district-atlas.css', 'services.css', 'smart-win-win-hub.css', 'assets/smart-win-win-hub.js', 'assets/smart-win-win-hub.css', 'assets/community-services.js', 'assets/community-services.css', 'assets/image-compressor.js', 'assets/smart-systems.js', 'assets/smart-systems.css', 'assets/admin-command-center.js', 'assets/unified-community-gulf.js', 'assets/unified-community-gulf.css', 'assets/ux-compact.js', 'assets/ux-compact.css', 'api-client.js', 'ux-polish.js', 'ux-polish.css', 'assets/ux-polish.js', 'assets/ux-polish.css', 'assets/release-i18n-436.js', 'community.css', 'splash.js', 'hudhud-v15-splash.js', 'hudhud-v15-splash.css', 'light-mode-refinement.css', 'schools-hub.css', 'assets/images/hudhud-v15-logo.png', 'assets/images/hudhud-v15-logo-transparent.png', 'assets/images/hudhud-v15-logo-header.png', 'assets/images/hudhud-v15-atlas.png', 'assets/images/ali-ahmad-qasim/hubaish-new-logo.webp', 'assets/images/ali-ahmad-qasim/ali-ahmad-qasim-main.webp', 'assets/images/ali-ahmad-qasim/ali-ahmad-qasim-side.webp', 'assets/images/ali-ahmad-qasim/ali-ahmad-qasim-alternate.webp', 'assets/images/ali-ahmad-qasim/ali-ahmad-qasim-group-event.webp', 'assets/images/ali-ahmad-qasim/ali-ahmad-qasim-platform-event.webp', 'hudhud-integration.js', 'hudhud-integration.css', 'assets/images/hudhud-mascot.webp', 'schools-hub.js', 'app.js', 'smart-favorites.js', 'district-villages.js', 'catalog.js', 'features.js', 'assets/app.js', 'assets/catalog.js', 'assets/services.js', 'assets/styles.css', 'assets/services.css', 'assets/smart-favorites.js', 'assets/district-villages.js', 'gallery.js', 'upgrade-400.js', 'district-atlas.js', 'services.js', 'smart-win-win-hub.js', 'jobs.js', 'market.js', 'library.js', 'reliefweb.js', 'life-tools.js', 'weather-himyar.js', 'life-tools.css', 'weather-himyar.css', 'contribution-form-fix.css', 'contribution-form-fix.js', 'mobile-shell.css', 'athar_hobeish_book.html', 'hobeish_book.html', 'references.html',  'privacy-policy.html', 'data-deletion.html', 'data/citations-registry.json', 'data/app-config.default.json', 'data/himyar-calendar.json', 'assets/images/library/book-athar-hobeish.svg', 'manifest.json',
  'manifest.webmanifest', 'github-cms.js', 'knowledge.js', 'experience-upgrades.js', 'assets/experience-upgrades.css', 'assets/qr-print-a4.css', 'assets/qr-print-a5.css', 'notifications.js', 'community.js', 'data/live-content.json', 'data/heritage-knowledge.json', 'data/geography-review.json', 'data/district-profile.json', 'data/hoopoe-knowledge.json', 'data/services.json', 'data/schools-hub.json', 'data/hubaish-boundaries.geojson', 'assets/lucide/image.svg', 'assets/lucide/radio.svg', 'assets/lucide/heart-pulse.svg', 'assets/lucide/bus.svg', 'assets/lucide/hammer.svg', 'assets/lucide/graduation-cap.svg', 'assets/lucide/book-open.svg', 'assets/lucide/images.svg', 'assets/lucide/store.svg', 'assets/lucide/share-2.svg', 'assets/home-icons/district-map.svg', 'assets/home-icons/fort.svg', 'assets/home-icons/briefcase.svg', 'assets/home-icons/megaphone.svg', 'assets/home-icons/sprout.svg', 'assets/home-icons/memory-frame.svg',
  'assets/icons-3d-webp/districts.webp',
  'assets/icons-3d-webp/landmarks.webp',
  'assets/icons-3d-webp/library.webp',
  'assets/icons-3d-webp/market.webp',
  'assets/icons-3d-webp/services.webp',
  'assets/icons-3d-webp/gallery.webp',
  'assets/icons-3d-webp/media.webp',
  'assets/icons-3d-webp/initiatives.webp',
  'assets/icons-3d-webp/nabd.webp',
  'assets/icons-3d-webp/memory.webp',
  'assets/icons-3d-webp/schools.webp',
  'icons/photo-fallback.svg',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png'
].map(path => new URL(path, BASE_URL).href);

const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

async function precacheShell(cache) {
  try {
    await cache.addAll(APP_SHELL);
    return;
  } catch {}
  const failures = [];
  await Promise.all(APP_SHELL.map(async url => {
    try {
      if (await cache.match(url)) return;
    } catch {}
    let stored = false;
    for (let attempt = 0; attempt < 2 && !stored; attempt += 1) {
      try {
        if (attempt) await sleep(200);
        await cache.add(url);
        stored = true;
      } catch {}
    }
    if (!stored) failures.push(new URL(url).pathname);
  }));
  if (failures.length) {
    const sample = failures.slice(0, 8).join(', ');
    throw new Error('Required app shell assets could not be cached: ' + sample);
  }
}

async function fetchWithRetry(request, attempts = 2) {
  let lastResponse = null;
  let lastError = null;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    try {
      const response = await fetch(request);
      if (response.ok || (response.status < 500 && response.status !== 429) || attempt === attempts - 1) return response;
      lastResponse = response;
    } catch (error) {
      lastError = error;
      if (attempt < attempts - 1) await sleep(250);
    }
  }
  if (lastResponse) return lastResponse;
  throw lastError || new Error('Network unavailable');
}

function requestWorkerUpdate() {
  try {
    const update = self.registration?.update?.();
    update?.catch?.(() => {});
  } catch {}
}

function offlineRecoveryPage() {
  return new Response(
    '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>دليل حبيش</title><body style="font-family:system-ui,sans-serif;padding:24px;text-align:center"><h1>دليل حبيش الذكي</h1><p>تعذر تحميل الصفحة حالياً. تحقق من اتصال الإنترنت ثم أعد المحاولة.</p><button onclick="location.reload()">إعادة المحاولة</button></body></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'Retry-After': '2' } }
  );
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await precacheShell(cache);
    await self.skipWaiting();
  })());
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
  if (event.data?.type === 'CHECK_FOR_UPDATE') {
    try {
      const update = self.registration?.update?.();
      update?.catch?.(() => {});
    } catch {}
  }
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(key => key.startsWith('hubaish-guide-') && key !== CACHE_NAME)
        .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    if (request.destination !== 'image' || !REMOTE_IMAGE_HOSTS.has(url.hostname)) return;
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const fallback = await cache.match(new URL('icons/photo-fallback.svg', BASE_URL).href);
      try {
        const response = await fetchWithRetry(request);
        if (response.ok || response.type === 'opaque') {
          await cache.put(request, response.clone());
          return response;
        }
      } catch {}
      const cached = await cache.match(request);
      requestWorkerUpdate();
      return cached || fallback || new Response('', { status: 503, statusText: 'Image temporarily unavailable', headers: { 'Retry-After': '2' } });
    })());
    return;
  }
  if (!url.href.startsWith(BASE_URL.href)) return;

  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetchWithRetry(request);
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(INDEX_URL, copy)));
        }
        if (response.ok || response.status < 500) return response;
      } catch {}
      requestWorkerUpdate();
      const cachedPage = await caches.match(request, { ignoreSearch: true });
      const index = cachedPage || await caches.match(INDEX_URL);
      return index || offlineRecoveryPage();
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetchWithRetry(request);
      if (response.ok && response.type === 'basic') await cache.put(request, response.clone());
      if (response.ok || response.status < 500) return response;
    } catch {}
    const cached = await cache.match(request);
    requestWorkerUpdate();
    if (cached) return cached;
    return new Response('', { status: 503, statusText: 'Resource temporarily unavailable', headers: { 'Retry-After': '2', 'Cache-Control': 'no-store' } });
  })());
});

self.addEventListener('push', event => {
  let payload = {};
  try { payload = event.data ? event.data.json() : {}; } catch {
    try { payload = { body: event.data?.text() || '' }; } catch {}
  }
  const title = String(payload.title || 'تنبيه من دليل حبيش').slice(0, 120);
  const body = String(payload.body || '').slice(0, 500);
  const alertId = String(payload.alertId || '');
  const targetId = String(payload.targetId || '');
  event.waitUntil(self.registration.showNotification(title, {
    body,
    tag: alertId ? 'hubaish-alert-' + alertId : 'hubaish-smart-alert',
    icon: new URL('icons/icon-192.png', BASE_URL).href,
    badge: new URL('icons/icon-192.png', BASE_URL).href,
    renotify: false,
    data: { alertId, targetId, category: String(payload.category || 'community') }
  }));
});

self.addEventListener('notificationclick', event => {
  const data = event.notification?.data || {};
  const targetId = String(data.targetId || '');
  const alertId = String(data.alertId || '');
  event.notification?.close();
  if (!targetId && !alertId) return;
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if ('focus' in client) {
        await client.focus();
        client.postMessage(alertId
          ? { type: 'HUBAISH_PUSH_ALERT_OPEN', alertId, category: String(data.category || 'community') }
          : { type: 'HUBAISH_NOTIFICATION_OPEN', targetId });
        return;
      }
    }
    await self.clients.openWindow(alertId ? './#alerts=' + encodeURIComponent(alertId) : './#update=' + encodeURIComponent(targetId));
  })());
});
