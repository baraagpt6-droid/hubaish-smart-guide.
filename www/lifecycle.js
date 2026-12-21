'use strict';

(() => {
  const nativeSetTimeout = window.setTimeout.bind(window);
  const nativeClearTimeout = window.clearTimeout.bind(window);
  const nativeSetInterval = window.setInterval.bind(window);
  const nativeClearInterval = window.clearInterval.bind(window);
  const intervals = new Map();
  const pauseListeners = new Set();
  const resumeListeners = new Set();
  const capturedEvents = new WeakSet();
  const recentErrors = [];
  let nextIntervalId = 1;
  let nativeAppActive = true;
  let active = document.visibilityState !== 'hidden';
  let locationGeneration = 0;
  let nextWatchId = 1;
  const nativeWatches = new Map();

  function isActive() {
    return nativeAppActive && document.visibilityState !== 'hidden';
  }

  function invokeListeners(listeners) {
    for (const listener of [...listeners]) {
      try {
        listener();
      } catch (error) {
        nativeSetTimeout(() => { throw error; }, 0);
      }
    }
  }

  function scheduleInterval(entry) {
    if (entry.cancelled || !isActive() || entry.timeoutId !== null) return;
    entry.timeoutId = nativeSetTimeout(() => {
      entry.timeoutId = null;
      if (entry.cancelled || !isActive()) return;
      try {
        entry.callback.apply(window, entry.args);
      } finally {
        if (!entry.cancelled && isActive()) scheduleInterval(entry);
      }
    }, entry.delay);
  }

  function pauseIntervals() {
    for (const entry of intervals.values()) {
      if (entry.timeoutId !== null) {
        nativeClearTimeout(entry.timeoutId);
        entry.timeoutId = null;
      }
    }
  }

  function resumeIntervals() {
    for (const entry of intervals.values()) scheduleInterval(entry);
  }

  function updateActivity() {
    const next = isActive();
    document.documentElement.classList.toggle('hubaish-app-inactive', !next);
    if (next === active) return;
    active = next;
    if (active) {
      resumeIntervals();
      invokeListeners(resumeListeners);
    } else {
      pauseIntervals();
      locationGeneration += 1;
      for (const nativeId of nativeWatches.values()) {
        try {
          originalClearWatch(nativeId);
        } catch {
          // A watch may already have been cleared by the platform.
        }
      }
      nativeWatches.clear();
      invokeListeners(pauseListeners);
    }
  }

  window.setInterval = function suspendedSetInterval(callback, delay, ...args) {
    if (typeof callback !== 'function') {
      return nativeSetInterval(callback, delay, ...args);
    }
    const id = nextIntervalId++;
    const numericDelay = Number(delay);
    const entry = {
      id,
      callback,
      args,
      delay: Number.isFinite(numericDelay) ? Math.max(1, Math.min(2147483647, numericDelay)) : 1,
      timeoutId: null,
      cancelled: false
    };
    intervals.set(id, entry);
    scheduleInterval(entry);
    return id;
  };

  window.clearInterval = function suspendedClearInterval(id) {
    const entry = intervals.get(Number(id));
    if (!entry) {
      nativeClearInterval(id);
      return;
    }
    entry.cancelled = true;
    if (entry.timeoutId !== null) nativeClearTimeout(entry.timeoutId);
    entry.timeoutId = null;
    intervals.delete(entry.id);
  };

  function subscribe(listeners, callback, invokeWhenInactive) {
    if (typeof callback !== 'function') return () => {};
    listeners.add(callback);
    if (invokeWhenInactive && !active) {
      try {
        callback();
      } catch (error) {
        nativeSetTimeout(() => { throw error; }, 0);
      }
    }
    return () => listeners.delete(callback);
  }

  const location = navigator.geolocation;
  const originalClearWatch = location && typeof location.clearWatch === 'function'
    ? location.clearWatch.bind(location)
    : () => {};

  if (location && typeof location.getCurrentPosition === 'function') {
    const originalGetCurrentPosition = location.getCurrentPosition.bind(location);
    try {
      location.getCurrentPosition = function guardedGetCurrentPosition(success, failure, options) {
        const generation = locationGeneration;
        if (!isActive()) return undefined;
        return originalGetCurrentPosition(
          position => {
            if (isActive() && generation === locationGeneration && typeof success === 'function') success(position);
          },
          error => {
            if (isActive() && generation === locationGeneration && typeof failure === 'function') failure(error);
          },
          options
        );
      };
    } catch {
      // Some embedded browsers expose a non-writable Geolocation object.
    }
  }

  if (location && typeof location.watchPosition === 'function') {
    const originalWatchPosition = location.watchPosition.bind(location);
    try {
      location.watchPosition = function guardedWatchPosition(success, failure, options) {
        if (!isActive()) return -1;
        const localId = nextWatchId++;
        const generation = locationGeneration;
        const nativeId = originalWatchPosition(
          position => {
            if (isActive() && generation === locationGeneration && nativeWatches.has(localId) && typeof success === 'function') success(position);
          },
          error => {
            if (isActive() && generation === locationGeneration && nativeWatches.has(localId) && typeof failure === 'function') failure(error);
          },
          options
        );
        nativeWatches.set(localId, nativeId);
        return localId;
      };
      location.clearWatch = function guardedClearWatch(localId) {
        const nativeId = nativeWatches.get(Number(localId));
        if (nativeId === undefined) return;
        nativeWatches.delete(Number(localId));
        originalClearWatch(nativeId);
      };
    } catch {
      // Some embedded browsers expose a non-writable Geolocation object.
    }
  }

  function setNativeActive(value) {
    if (typeof value !== 'boolean') return;
    nativeAppActive = value;
    updateActivity();
  }

  document.addEventListener('visibilitychange', updateActivity);
  window.addEventListener('appStateChange', event => {
    const detail = event && event.detail ? event.detail : {};
    setNativeActive(detail.isActive);
  });
  document.addEventListener('appStateChange', event => {
    const detail = event && event.detail ? event.detail : {};
    setNativeActive(detail.isActive);
  });
  window.addEventListener('pagehide', () => {
    nativeAppActive = false;
    updateActivity();
  });
  window.addEventListener('pageshow', () => {
    nativeAppActive = true;
    updateActivity();
  });
  document.addEventListener('freeze', () => {
    nativeAppActive = false;
    updateActivity();
  });
  document.addEventListener('resume', () => {
    nativeAppActive = true;
    updateActivity();
  });

  const CLIENT_ERROR_ENDPOINT = 'https://hubaish-cms.baraagpt6.workers.dev/api/client-error';
  let runtimeErrorReportCount = 0;
  let lastRuntimeErrorReportAt = 0;

  function reportRuntimeError(item) {
    const now = Date.now();
    if (!item || runtimeErrorReportCount >= 5 || now - lastRuntimeErrorReportAt < 5000) return;
    const codeByKind = {
      javascript: 'JS_RUNTIME_ERROR',
      promise: 'PROMISE_REJECTION',
      resource: 'RESOURCE_LOAD_ERROR'
    };
    const code = codeByKind[item.kind];
    if (!code) return;
    const nativePlatform = window.Capacitor?.getPlatform?.();
    const payload = {
      kind: item.kind,
      code,
      appVersion: '1.0.423',
      platform: nativePlatform === 'android' ? 'android' : nativePlatform === 'ios' ? 'ios' : 'web'
    };
    runtimeErrorReportCount += 1;
    lastRuntimeErrorReportAt = now;
    try {
      window.fetch(CLIENT_ERROR_ENDPOINT, {
        method: 'POST',
        mode: 'cors',
        credentials: 'omit',
        cache: 'no-store',
        keepalive: true,
        referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      }).catch(() => {});
    } catch {
      // Telemetry must never interrupt the app or replace the original error.
    }
  }

  function captureRuntimeError(kind, message, event) {
    if (event && typeof event === 'object') {
      if (capturedEvents.has(event)) return;
      capturedEvents.add(event);
    }
    const item = {
      kind: String(kind || 'runtime').slice(0, 40),
      message: String(message || 'Unknown runtime error').replace(/[\u0000-\u001f\u007f]/g, ' ').slice(0, 240),
      at: Date.now()
    };
    recentErrors.push(item);
    if (recentErrors.length > 25) recentErrors.shift();
    window.dispatchEvent(new CustomEvent('hubaish:runtimeerror', { detail: item }));
    reportRuntimeError(item);
  }

  window.addEventListener('error', event => {
    const target = event && event.target;
    if (target && target !== window) {
      const name = String(target.tagName || 'resource').toLowerCase();
      captureRuntimeError('resource', 'تعذر تحميل مورد من نوع ' + name, event);
      return;
    }
    captureRuntimeError('javascript', event && event.message, event);
  }, true);

  window.onerror = function hubaishGlobalError(message, source, line, column, error) {
    captureRuntimeError('javascript', error && error.message ? error.message : message);
    return true;
  };

  window.addEventListener('unhandledrejection', event => {
    const reason = event && event.reason;
    const message = reason && reason.message ? reason.message : String(reason || 'Unhandled promise rejection');
    captureRuntimeError('promise', message, event);
    if (event && typeof event.preventDefault === 'function') event.preventDefault();
  });

  window.HubaishLifecycle = Object.freeze({
    isActive,
    onPause: callback => subscribe(pauseListeners, callback, true),
    onResume: callback => subscribe(resumeListeners, callback, false),
    getDiagnostics: () => ({
      active,
      suspendedIntervals: [...intervals.values()].filter(entry => entry.timeoutId === null).length,
      runningIntervals: [...intervals.values()].filter(entry => entry.timeoutId !== null).length,
      activeLocationWatches: nativeWatches.size,
      recentErrors: recentErrors.map(item => ({ ...item }))
    })
  });

  if (!active) updateActivity();
})();