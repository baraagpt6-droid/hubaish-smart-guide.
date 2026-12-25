'use strict';

(() => {
  const STORAGE_PREFIX = 'hubaish.api-cache.v1:';
  const POST_COOLDOWN_PREFIX = 'hubaish.submit-cooldown.v1:';
  const POST_COOLDOWN_MS = 4000;
  const MAX_ACTIVE_REQUESTS = 6;
  const MAX_PERSISTED_CACHE_CHARS = 420000;
  const FAILURE_COOLDOWN_MS = 30000;
  const inFlight = new Map();
  const retryAfter = new Map();
  const waiters = [];
  let activeRequests = 0;
  const metrics = {
    networkRequests: 0,
    cacheHits: 0,
    staleHits: 0,
    deduplicated: 0,
    failures: 0,
    throttled: 0
  };

  const ttlRules = [
    [/\/api\/exchange-rates\/?$/, 15 * 60 * 1000],
    [/\/api\/rates\/?$/, 10 * 60 * 1000],
    [/\/api\/weather\/?$/, 30 * 60 * 1000],
    [/\/api\/prayer-times\/?$/, 6 * 60 * 60 * 1000],
    [/\/api\/daily-rates\/?$/, 5 * 60 * 1000],
    [/\/api\/bulletins\/?$/, 2 * 60 * 1000],
    [/\/api\/(?:services|marketplace|lost-found|service-faults)\/?$/, 2 * 60 * 1000],
    [/\/public\/community-submissions\/?$/, 2 * 60 * 1000],
    [/\/api\/(?:jobs|job-seekers)\/?$/, 2 * 60 * 1000],
    [/\/api\/direct-requests\/?$/, 60 * 1000],
    [/\/api\/updates\/?$/, 30 * 1000],
    [/\/api\/live-content\/?$/, 10 * 60 * 1000],
    [/\/api\/reliefweb\/?$/, 30 * 60 * 1000],
    [/\/api\/open-jobs\/?$/, 15 * 60 * 1000],
    [/\/api\/gold-partner\/config\/?$/, 30 * 60 * 1000]
  ];

  function cacheKeyFor(url) {
    return STORAGE_PREFIX + url;
  }

  function ttlFor(url, explicitTtl) {
    if (Number.isFinite(Number(explicitTtl)) && Number(explicitTtl) > 0) {
      return Math.min(Number(explicitTtl), 24 * 60 * 60 * 1000);
    }
    let pathname = '';
    try {
      pathname = new URL(url, window.location?.href || 'https://hubaish.invalid/').pathname;
    } catch {
      return 0;
    }
    const rule = ttlRules.find(([pattern]) => pattern.test(pathname));
    return rule ? rule[1] : 0;
  }

  function clone(value) {
    try {
      return JSON.parse(JSON.stringify(value));
    } catch {
      return value;
    }
  }

  function readCache(key) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      const entry = JSON.parse(raw);
      if (!entry || !Number.isFinite(Number(entry.savedAt)) || !Object.prototype.hasOwnProperty.call(entry, 'value')) {
        window.localStorage.removeItem(key);
        return null;
      }
      return { savedAt: Number(entry.savedAt), value: entry.value };
    } catch {
      return null;
    }
  }

  function writeCache(key, value) {
    const savedAt = Date.now();
    try {
      const serialized = JSON.stringify({ savedAt, value });
      if (serialized.length <= MAX_PERSISTED_CACHE_CHARS) {
        window.localStorage.setItem(key, serialized);
      } else {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Storage can be full or disabled. The in-flight response still serves this view.
    }
    return { savedAt, value };
  }

  async function withSlot(task) {
    if (activeRequests >= MAX_ACTIVE_REQUESTS) {
      metrics.throttled += 1;
      await new Promise(resolve => waiters.push(resolve));
    }
    activeRequests += 1;
    try {
      return await task();
    } finally {
      activeRequests = Math.max(0, activeRequests - 1);
      const next = waiters.shift();
      if (next) next();
    }
  }

  async function fetchOnce(url, options, timeoutMs) {
    return withSlot(async () => {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), Math.max(1, timeoutMs));
      metrics.networkRequests += 1;
      try {
        const response = await window.fetch(url, {
          ...options,
          signal: controller.signal
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) {
          const error = new Error(payload?.error || ('HTTP ' + response.status));
          error.status = response.status;
          throw error;
        }
        return payload;
      } finally {
        window.clearTimeout(timer);
      }
    });
  }

  function startRefresh(url, key, options, timeoutMs, staleEntry) {
    const existing = inFlight.get(key);
    if (existing) {
      metrics.deduplicated += 1;
      return existing;
    }

    const promise = fetchOnce(url, options, timeoutMs)
      .then(payload => {
        writeCache(key, payload);
        retryAfter.delete(key);
        return clone(payload);
      })
      .catch(error => {
        metrics.failures += 1;
        retryAfter.set(key, Date.now() + FAILURE_COOLDOWN_MS);
        if (staleEntry) {
          metrics.staleHits += 1;
          return clone(staleEntry.value);
        }
        throw error;
      })
      .finally(() => {
        if (inFlight.get(key) === promise) inFlight.delete(key);
      });

    inFlight.set(key, promise);
    return promise;
  }

  async function fetchJSON(url, options = {}, timeoutMs = 5000) {
    const method = String(options.method || 'GET').toUpperCase();
    if (method !== 'GET') {
      const pathname = (() => {
        try { return new URL(String(url), window.location?.href || 'https://hubaish.invalid/').pathname; }
        catch { return ''; }
      })();
      const isPublicSubmission = method === 'POST' && [
        '/public/community-submissions',
        '/public/photo-submissions',
        '/api/community-reports',
        '/api/marketplace',
        '/api/services',
        '/api/lost-found',
        '/api/jobs',
        '/api/job-seekers',
        '/api/direct-requests',
        '/api/direct-requests/report',
        '/api/gold-partner/requests'
      ].includes(pathname);
      if (isPublicSubmission) {
        const cooldownKey = POST_COOLDOWN_PREFIX + pathname;
        let lastSent = 0;
        try { lastSent = Number(window.localStorage.getItem(cooldownKey)) || 0; } catch {}
        const remaining = POST_COOLDOWN_MS - (Date.now() - lastSent);
        if (remaining > 0) {
          const error = new Error('انتظر قليلاً قبل إرسال مساهمة أخرى.');
          error.retryAfter = Date.now() + remaining;
          error.status = 429;
          metrics.throttled += 1;
          throw error;
        }
        try { window.localStorage.setItem(cooldownKey, String(Date.now())); } catch {}
      }
      const contributionPaths = [
        '/public/community-submissions',
        '/public/photo-submissions',
        '/api/marketplace',
        '/api/services',
        '/api/lost-found',
        '/api/jobs',
        '/api/job-seekers'
      ];
      if (method === 'POST' && contributionPaths.includes(pathname)) {
        await window.HubaishUgcConsent?.ensureAccepted?.();
      }
      const headers = typeof Headers === 'function'
        ? new Headers(options.headers || {})
        : { ...(options.headers || {}) };
      if (typeof headers.set === 'function') {
        headers.set('X-Hubaish-App-Version', '1.0.427');
        headers.set('X-Hubaish-App-Code', '445');
      } else {
        headers['X-Hubaish-App-Version'] = '1.0.427';
        headers['X-Hubaish-App-Code'] = '445';
      }
      const requestOptions = { ...options, headers };
      const account=window.HubaishAccount;
      const requiresAccount=method==='POST'&&contributionPaths.includes(pathname);
      if(requiresAccount&&(!account?.getCurrentUser?.()||!account.fetchWithSession)){
        const error=new Error('سجّل الدخول ووافق على شروط المجتمع قبل المساهمة.');
        error.status=401;
        throw error;
      }
      const result = requiresAccount
        ? await account.fetchWithSession(url, requestOptions, timeoutMs)
        : await fetchOnce(url, requestOptions, timeoutMs);
      if (method === 'POST' && isPublicSubmission) invalidate(String(url));
      return result;
    }

    const ttl = ttlFor(url, options.ttlMs);
    if (!ttl) return fetchOnce(url, options, timeoutMs);

    const key = cacheKeyFor(String(url));
    const now = Date.now();
    const cached = readCache(key);
    const age = cached ? Math.max(0, now - cached.savedAt) : Infinity;
    const fresh = !!cached && age < ttl;
    const forceRefresh = options.forceRefresh === true || options.cache === 'reload';

    if (fresh && !forceRefresh) {
      metrics.cacheHits += 1;
      return clone(cached.value);
    }

    if (inFlight.has(key)) {
      metrics.deduplicated += 1;
      if (cached && !forceRefresh) {
        metrics.staleHits += 1;
        return clone(cached.value);
      }
      return clone(await inFlight.get(key));
    }

    const blockedUntil = retryAfter.get(key) || 0;
    if (now < blockedUntil && !forceRefresh) {
      if (cached) {
        metrics.staleHits += 1;
        return clone(cached.value);
      }
      const error = new Error('Request refresh is cooling down after a network failure.');
      error.retryAfter = blockedUntil;
      throw error;
    }

    if (cached && !forceRefresh) {
      // stale-while-revalidate: render immediately, refresh at most once per cooldown.
      startRefresh(url, key, options, timeoutMs, cached).catch(() => {});
      metrics.staleHits += 1;
      return clone(cached.value);
    }

    return clone(await startRefresh(url, key, options, timeoutMs, cached));
  }

  function invalidate(url) {
    const key = cacheKeyFor(String(url));
    retryAfter.delete(key);
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore unavailable storage.
    }
  }

  function clear() {
    for (const key of Object.keys(metrics)) metrics[key] = 0;
    inFlight.clear();
    retryAfter.clear();
    try {
      const keys = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) keys.push(key);
      }
      keys.forEach(key => window.localStorage.removeItem(key));
    } catch {
      // Storage may be disabled.
    }
  }

  function attachHoneypot(form) {
    if (!form || form.querySelector('[name="website"]')) return;
    const input = document.createElement('input');
    input.type = 'text';
    input.name = 'website';
    input.autocomplete = 'off';
    input.tabIndex = -1;
    input.maxLength = 200;
    input.setAttribute('aria-hidden', 'true');
    input.setAttribute('data-honeypot', 'true');
    input.style.cssText = 'position:absolute!important;left:0!important;top:0!important;width:1px!important;height:1px!important;margin:-1px!important;padding:0!important;border:0!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;clip-path:inset(50%)!important;white-space:nowrap!important;opacity:0!important;pointer-events:none!important;';
    form.append(input);
  }

  function installHoneypots() {
    const selectors = [
      '#marketListingForm', '#jobListingForm', '#jobSeekerForm',
      '#wwhRequestForm', '#wwhGoldForm', '#communityLostForm', '#communityLostFoundForm',
      '#serviceContributionForm', '#communityServiceForm', '#authorSubmissionForm',
      '#familyCvForm', '#archiveSubmissionForm', '#landmarkContributionForm',
      '#figureContributionForm', '#photoContributionForm', '#initiativeContributionForm', '.visitor-photo-form'
    ];
    const attachExisting = () => {
      selectors.forEach(selector => document.querySelectorAll(selector).forEach(attachHoneypot));
      document.querySelectorAll('form[data-public-submission]').forEach(attachHoneypot);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', attachExisting, { once: true });
    } else {
      attachExisting();
    }
    if (typeof MutationObserver === 'function' && document.documentElement) {
      const observer = new MutationObserver(records => {
        for (const record of records) {
          for (const node of record.addedNodes || []) {
            if (node.nodeType !== 1) continue;
            if (node.matches?.('form')) attachHoneypot(node);
            node.querySelectorAll?.('form[data-public-submission]').forEach(attachHoneypot);
            selectors.forEach(selector => {
              if (node.matches?.(selector)) attachHoneypot(node);
              node.querySelectorAll?.(selector).forEach(attachHoneypot);
            });
          }
        }
      });
      observer.observe(document.documentElement, { childList: true, subtree: true });
    }
  }

  if (window.document?.querySelectorAll) installHoneypots();

  window.HubaishApi = Object.freeze({
    fetchJSON,
    invalidate,
    ttlFor,
    stats: () => Object.freeze({ ...metrics, activeRequests, queuedRequests: waiters.length }),
    clear
  });
})();
