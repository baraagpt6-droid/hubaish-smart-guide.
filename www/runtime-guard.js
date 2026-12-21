(() => {
  'use strict';
  if (window.HubaishRuntimeGuardReady) return;
  window.HubaishRuntimeGuardReady = true;

  const ERROR_ENDPOINT = 'https://hubaish-cms.baraagpt6.workers.dev/api/client-error';
  const ERROR_CODES = Object.freeze({
    javascript: 'JS_RUNTIME_ERROR',
    promise: 'PROMISE_REJECTION',
    resource: 'RESOURCE_LOAD_ERROR'
  });
  const RELEASE = String(document.querySelector('meta[name="application-release"]')?.content || '0.0.0');
  const nativePlatform = String(window.Capacitor?.getPlatform?.() || '').toLowerCase();
  const userAgent = String(navigator.userAgent || '');
  const PLATFORM = nativePlatform === 'android' || /android/i.test(userAgent)
    ? 'android'
    : nativePlatform === 'ios' || /iphone|ipad|ipod/i.test(userAgent)
      ? 'ios'
      : 'web';
  const lastReported = new Map();
  const REPORT_COOLDOWN_MS = 60_000;
  const MAX_REPORTS_PER_PAGE = 8;
  let reportsThisPage = 0;
  let recoveryNoticeShown = false;

  function requestServiceWorkerUpdate() {
    try {
      const serviceWorker = navigator.serviceWorker;
      if (!serviceWorker?.getRegistration) return;
      Promise.resolve(serviceWorker.getRegistration())
        .then(registration => registration?.update?.())
        .catch(() => {});
    } catch {}
  }

  function report(kind) {
    const code = ERROR_CODES[kind];
    if (!code || !navigator.onLine || reportsThisPage >= MAX_REPORTS_PER_PAGE) return;
    const now = Date.now();
    const last = lastReported.get(code) || 0;
    if (now - last < REPORT_COOLDOWN_MS) return;
    lastReported.set(code, now);
    reportsThisPage += 1;

    // The payload is deliberately constructed from constants only. Never attach
    // message, stack, filename, URL, DOM text, account data or request headers.
    const payload = {
      kind,
      code,
      appVersion: /^\d{1,3}\.\d{1,3}\.\d{1,5}$/.test(RELEASE) ? RELEASE : '0.0.0',
      platform: PLATFORM
    };
    try {
      Promise.resolve(fetch(ERROR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        cache: 'no-store',
        credentials: 'omit',
        keepalive: true
      })).catch(() => {});
    } catch {}
  }

  function showRecoveryNotice() {
    if (recoveryNoticeShown || !document.body || document.getElementById('hubaishRuntimeRecoveryNotice')) return;
    recoveryNoticeShown = true;
    try {
      const notice = document.createElement('aside');
      notice.id = 'hubaishRuntimeRecoveryNotice';
      notice.className = 'hubaish-runtime-recovery';
      notice.dir = /^en(?:-|$)/i.test(document.documentElement?.lang || '') ? 'ltr' : 'rtl';
      notice.setAttribute('role', 'alert');
      notice.setAttribute('aria-live', 'assertive');

      const copy = document.createElement('p');
      copy.textContent = notice.dir === 'ltr'
        ? 'A part of the app did not load. Your saved content remains available. Try reopening the app.'
        : 'تعذّر تحميل جزء من التطبيق. المحتوى المحفوظ ما زال متاحاً. أعد فتح التطبيق للمحاولة.';
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = notice.dir === 'ltr' ? 'Reload app' : 'إعادة فتح التطبيق';
      retry.addEventListener('click', () => {
        try { window.location.reload(); } catch {}
      });
      notice.append(copy, retry);
      document.body.append(notice);
    } catch {}
  }

  window.addEventListener('error', event => {
    const target = event?.target;
    if (target && target !== window) {
      report('resource');
      const tag = String(target.tagName || '').toUpperCase();
      if (tag === 'SCRIPT' || (tag === 'LINK' && /stylesheet/i.test(String(target.rel || '')))) {
        requestServiceWorkerUpdate();
        showRecoveryNotice();
      }
      return;
    }
    report('javascript');
    requestServiceWorkerUpdate();
    showRecoveryNotice();
  }, true);

  window.addEventListener('unhandledrejection', () => {
    report('promise');
    requestServiceWorkerUpdate();
    showRecoveryNotice();
  });

  window.addEventListener('online', requestServiceWorkerUpdate);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') requestServiceWorkerUpdate();
  });

  window.HubaishRuntimeGuard = Object.freeze({
    report,
    requestServiceWorkerUpdate
  });
})();
