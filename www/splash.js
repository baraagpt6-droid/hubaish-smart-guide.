(() => {
  const splash = document.getElementById('appSplash');
  if (!splash) {
    document.body.classList.remove('is-splash-active');
    document.dispatchEvent(new CustomEvent('hubaish:splashhidden'));
    return;
  }
  document.body.classList.add('is-splash-active');
  const announceHidden = () => {
    document.body.classList.remove('is-splash-active');
    document.dispatchEvent(new CustomEvent('hubaish:splashhidden'));
  };

  const logoEmblem = document.querySelector('.brand-emblem');
  const reducedMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (logoEmblem && !reducedMotion) {
    const removeIntroSheen = event => {
      if (event.animationName !== 'hubaish-brand-sheen') return;
      logoEmblem.classList.remove('is-intro-shining');
      logoEmblem.removeEventListener('animationend', removeIntroSheen);
    };
    logoEmblem.addEventListener('animationend', removeIntroSheen);
    logoEmblem.classList.add('is-intro-shining');
  }
  const STORAGE_KEY = 'hubaishIntroSeenSessionV3';
  const skip = splash.querySelector('#welcomeSkipBtn');
  const progress = splash.querySelector('.welcome-progress');
  const bar = splash.querySelector('#welcomeProgressBar');
  const greeting = splash.querySelector('#welcomeGreeting');
  const duration = 1800;
  let finished = false;
  let started = false;
  let frame = 0;
  const hour = new Date().getHours();
  if (greeting) greeting.textContent = hour >= 5 && hour < 11
    ? 'صباح الخير من مرتفعات حبيش'
    : hour >= 11 && hour < 17
      ? 'نهارك جميل بين قرى ومدرجات حبيش'
      : hour >= 17 && hour < 23
        ? 'مساء الخير من رحاب حبيش'
        : 'أهلاً بك في رحاب جبل حبيش التاريخي';
  const finish = (instant = false) => {
    if (finished) return;
    finished = true;
    if (frame) window.cancelAnimationFrame(frame);
    try { sessionStorage.setItem(STORAGE_KEY, '1'); } catch {}
    if (progress) progress.setAttribute('aria-valuenow', '100');
    if (bar) bar.style.width = '100%';
    splash.classList.add('is-leaving');
    splash.setAttribute('aria-hidden', 'true');
    if (instant) {
      splash.remove();
      announceHidden();
      return;
    }
    window.setTimeout(() => {
      splash.remove();
      announceHidden();
    }, 320);
  };
  const params = new URLSearchParams(location.search);
  if (!params.has('intro-test') && !params.has('e2e')) {
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === '1') {
        splash.setAttribute('aria-hidden', 'true');
        splash.remove();
        announceHidden();
        return;
      }
    } catch {
      // Continue with the intro when session storage is unavailable.
    }
  }
  if ((navigator.webdriver && !params.has('intro-test')) || params.has('e2e')) {
    if (!params.has('intro-test')) { finish(true); return; }
  }
  skip?.addEventListener('click', () => finish(true), { once: true });
  const update = now => {
    if (finished) return;
    const value = Math.min(1, Math.max(0, (now - started) / duration));
    if (bar) bar.style.width = (value * 100).toFixed(1) + '%';
    if (progress) progress.setAttribute('aria-valuenow', String(Math.round(value * 100)));
    if (value >= 1) finish(false);
    else frame = window.requestAnimationFrame(update);
  };
  const beginWhenVisible = () => {
    if (finished || started || document.visibilityState !== 'visible') return;
    const rect = splash.getBoundingClientRect();
    if (!rect.width || !rect.height || !splash.isConnected) return;
    started = true;
    splash.classList.add('is-ready');
    frame = window.requestAnimationFrame(() => {
      frame = window.requestAnimationFrame(now => {
        if (finished) return;
        started = performance.now();
        update(now);
      });
    });
  };
  const onVisible = () => {
    if (document.visibilityState === 'visible') beginWhenVisible();
  };
  if (document.readyState === 'complete') beginWhenVisible();
  else window.addEventListener('load', beginWhenVisible, { once: true });
  document.addEventListener('visibilitychange', onVisible);
})();