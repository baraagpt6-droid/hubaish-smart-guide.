'use strict';

const CACHE_NAME = 'hubaish-guide-v1.0.420-438-header-controls-v79';
// v46 improved separate video preview mode and removed the empty photo canvas in the video form.
// v48 refreshes the welcome, library navigation, account modal and local market shell.
// Preserve live facility duty controls, visitor assistant access, and gold-partner administration contact.
const BASE_URL = new URL('./', self.registration.scope);
const INDEX_URL = new URL('index.html', BASE_URL).href;
const REMOTE_IMAGE_HOSTS = new Set(['upload.wikimedia.org', 'al-jandprovince.com', 'hekmahyemanya.com', 'hubaish-cms.baraagpt6.workers.dev']);
const APP_SHELL = [
  'app-experience-controls.js', 'app-experience-controls.css', 'visual-refresh.css', 'home-dashboard.js', 'home-dashboard.css', 'haptics.js', 'media-directory.js', 'memory-studio.js',
  '', 'index.html', 'heritage-frame.js', 'account.js', 'account.css', 'lifecycle.js', 'styles.css', 'fonts.css', 'heritage-navigation.css', 'assets/heritage-frame.css', 'flagship.css', 'life-hub.css', 'market.css', 'library.css', 'district-atlas.css', 'services.css', 'smart-win-win-hub.css', 'assets/smart-win-win-hub.js', 'assets/smart-win-win-hub.css', 'assets/community-services.js', 'assets/community-services.css', 'assets/image-compressor.js', 'assets/smart-systems.js', 'assets/smart-systems.css', 'assets/admin-command-center.js', 'assets/unified-community-gulf.js', 'assets/unified-community-gulf.css', 'assets/ux-compact.js', 'assets/ux-compact.css', 'api-client.js', 'ux-polish.js', 'ux-polish.css', 'assets/ux-polish.js', 'assets/ux-polish.css', 'assets/release-i18n-436.js', 'community.css', 'splash.js', 'hudhud-v15-splash.js', 'hudhud-v15-splash.css', 'light-mode-refinement.css', 'schools-hub.css', 'assets/images/hudhud-v15-logo.png', 'assets/images/hudhud-v15-logo-transparent.png', 'assets/images/hudhud-v15-logo-header.png', 'assets/images/hudhud-v15-atlas.png', 'hudhud-integration.js', 'hudhud-integration.css', 'schools-hub.js', 'app.js', 'smart-favorites.js', 'district-villages.js', 'catalog.js', 'features.js', 'assets/app.js', 'assets/catalog.js', 'assets/services.js', 'assets/styles.css', 'assets/services.css', 'assets/smart-favorites.js', 'assets/district-villages.js', 'gallery.js', 'upgrade-400.js', 'district-atlas.js', 'services.js', 'smart-win-win-hub.js', 'jobs.js', 'market.js', 'library.js', 'reliefweb.js', 'life-tools.js', 'life-tools.css', 'contribution-form-fix.css', 'contribution-form-fix.js', 'mobile-shell.css', 'athar_hobeish_book.html', 'hobeish_book.html', 'more-sources-references.html', 'sources-editor.html', 'privacy-policy.html', 'data-deletion.html', 'data/verified-sources.json', 'assets/images/library/book-athar-hobeish.svg', 'manifest.json',
  'manifest.webmanifest', 'github-cms.js', 'knowledge.js', 'experience-upgrades.js', 'assets/experience-upgrades.css', 'assets/qr-print-a4.css', 'assets/qr-print-a5.css', 'notifications.js', 'community.js', 'data/live-content.json', 'data/heritage-knowledge.json', 'data/geography-review.json', 'data/district-profile.json', 'data/services.json', 'data/schools-hub.json', 'data/hubaish-boundaries.geojson', 'assets/lucide/image.svg', 'assets/lucide/radio.svg', 'assets/lucide/heart-pulse.svg', 'assets/lucide/bus.svg', 'assets/lucide/hammer.svg', 'assets/lucide/graduation-cap.svg', 'assets/lucide/book-open.svg', 'assets/lucide/images.svg', 'assets/lucide/store.svg', 'assets/lucide/share-2.svg', 'assets/home-icons/district-map.svg', 'assets/home-icons/fort.svg', 'assets/home-icons/briefcase.svg', 'assets/home-icons/megaphone.svg', 'assets/home-icons/sprout.svg', 'assets/home-icons/memory-frame.svg', 'fonts/ibm-plex-sans-arabic-400-arabic.woff2', 'fonts/ibm-plex-sans-arabic-400-latin.woff2', 'fonts/ibm-plex-sans-arabic-400-latin-ext.woff2', 'fonts/ibm-plex-sans-arabic-500-arabic.woff2', 'fonts/ibm-plex-sans-arabic-500-latin.woff2', 'fonts/ibm-plex-sans-arabic-500-latin-ext.woff2', 'fonts/ibm-plex-sans-arabic-600-arabic.woff2', 'fonts/ibm-plex-sans-arabic-600-latin.woff2', 'fonts/ibm-plex-sans-arabic-600-latin-ext.woff2', 'fonts/ibm-plex-sans-arabic-700-arabic.woff2', 'fonts/ibm-plex-sans-arabic-700-latin.woff2', 'fonts/ibm-plex-sans-arabic-700-latin-ext.woff2', 'fonts/reem-kufi-arabic.woff2', 'fonts/reem-kufi-latin.woff2', 'fonts/reem-kufi-latin-ext.woff2', 'assets/images/library/book-memory-of-clouds.webp', 'assets/images/library/book-atlas-22.webp', 'assets/images/library/book-coffee-terraces.webp', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png', 'icons/favicon-32.png', 'icons/photo-fallback.svg',
  'assets/icons-3d/districts.svg',
  'assets/icons-3d/landmarks.svg',
  'assets/icons-3d/library.svg',
  'assets/icons-3d/market.svg',
  'assets/icons-3d/services.svg',
  'assets/icons-3d/gallery.svg',
  'assets/icons-3d/media.svg',
  'assets/icons-3d/initiatives.svg',
  'assets/icons-3d/nabd.svg',
  'assets/icons-3d/memory.svg',
  'assets/icons-3d/schools.svg',
  'assets/icons-3d/home.svg',
  'assets/icons-3d/heritage.svg',
  'assets/icons-3d/bag.svg',
  'assets/icons-3d/more.svg',
  'assets/icons-3d/assistant.svg',
  'assets/icons-3d/weather.svg',
  'assets/icons-3d/exchange.svg',
  'assets/icons-3d/qibla.svg',
  'assets/icons-3d/prayer.svg',
  'assets/icons-3d/theme.svg',
  'assets/icons-3d/bookmark.svg',
  'assets/icons-3d/bell.svg',
  'assets/icons-3d/account.svg',
  'assets/icons-3d/contact.svg',
  'assets/icons-3d/language.svg',
  'assets/icons-3d/search.svg',
  'assets/icons-3d/microphone.svg',
  'assets/icons-3d/share.svg',
  'assets/icons-3d/close.svg'
].map(path => new URL(path, BASE_URL).href);

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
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
    event.respondWith(
      caches.open(CACHE_NAME).then(async cache => {
        try {
          const response = await fetch(request);
          if (response.ok || response.type === 'opaque') {
            await cache.put(request, response.clone());
            return response;
          }
          const fallback = await cache.match(new URL('icons/photo-fallback.svg', BASE_URL).href);
          return fallback || response;
        } catch {
          const cached = await cache.match(request);
          if (cached) return cached;
          const fallback = await cache.match(new URL('icons/photo-fallback.svg', BASE_URL).href);
          return fallback || new Response('', { status: 503, statusText: 'Image unavailable offline' });
        }
      })
    );
    return;
  }
  if (!url.href.startsWith(BASE_URL.href)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.put(INDEX_URL, copy)));
        }
        return response;
      }).catch(async () => {
        const cachedPage = await caches.match(request, { ignoreSearch: true });
        return cachedPage || caches.match(INDEX_URL);
      })
    );
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(async cache => {
      try {
        const response = await fetch(request);
        if (response.ok && response.type === 'basic') {
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        const cached = await cache.match(request);
        if (cached) return cached;
        throw new Error('Network unavailable and resource is not cached');
      }
    })
  );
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
