(() => {
  let nativeStartupReadySignaled = false;
  const signalNativeStartupReady = () => {
    if (nativeStartupReadySignaled) return;
    nativeStartupReadySignaled = true;
    // Release Android's native splash only after the first welcome frame is ready.
    // Use the host bridge first and the official Capacitor plugin as a fallback.
    let nativeHideRequested = false;
    try {
      if (typeof window.HubaishStartup?.ready === 'function') {
        window.HubaishStartup.ready();
        nativeHideRequested = true;
      }
    } catch {}
    try {
      const hide = window.Capacitor?.Plugins?.SplashScreen?.hide;
      if (!nativeHideRequested && typeof hide === 'function') {
        const result = hide.call(window.Capacitor.Plugins.SplashScreen, { fadeOutDuration: 220 });
        result?.catch?.(() => {});
      }
    } catch {}
  };
  const splash = document.getElementById('appSplash');
  if (!splash) {
    signalNativeStartupReady();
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
  const duration = 2000;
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
      signalNativeStartupReady();
      splash.remove();
      announceHidden();
      return;
    }
    // Reveal the app under the fading welcome overlay for a true cross-fade.
    announceHidden();
    window.setTimeout(() => {
      splash.remove();
    }, 260);
  };
  const params = new URLSearchParams(location.search);
  if (!params.has('intro-test') && !params.has('e2e')) {
    try {
      if (sessionStorage.getItem(STORAGE_KEY) === '1') {
        signalNativeStartupReady();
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
  let nativeStartupReadyTimer = 0;
  const welcomeVisual = splash.querySelector('.welcome-visual');
  const releaseNativeSplashAfterPaint = () => {
    if (nativeStartupReadyTimer) window.clearTimeout(nativeStartupReadyTimer);
    signalNativeStartupReady();
  };
  if (welcomeVisual && !reducedMotion) {
    const onWelcomeVisualAnimationEnd = event => {
      if (event.animationName !== 'introEmblemIn') return;
      welcomeVisual.removeEventListener('animationend', onWelcomeVisualAnimationEnd);
      releaseNativeSplashAfterPaint();
    };
    welcomeVisual.addEventListener('animationend', onWelcomeVisualAnimationEnd);
    // Safety release for reduced/overridden CSS animations or slow renderers.
    nativeStartupReadyTimer = window.setTimeout(releaseNativeSplashAfterPaint, 1400);
  }
  const beginWhenVisible = () => {
    if (finished || started || document.visibilityState !== 'visible') return;
    const rect = splash.getBoundingClientRect();
    if (!rect.width || !rect.height || !splash.isConnected) return;
    started = true;
    splash.classList.add('is-ready');
    frame = window.requestAnimationFrame(() => {
      // Let the first HTML welcome frame reach the compositor.
      frame = window.requestAnimationFrame(now => {
        if (finished) return;
        if (reducedMotion || !welcomeVisual) releaseNativeSplashAfterPaint();
        started = performance.now();
        update(now);
      });
    });
  };
  const onVisible = () => {
    if (document.visibilityState === 'visible') beginWhenVisible();
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', beginWhenVisible, { once: true });
  } else {
    // This file is deferred, so the DOM and render-blocking CSS are already ready.
    // Do not wait for slow external images or third-party scripts before showing the welcome.
    beginWhenVisible();
  }
  document.addEventListener('visibilitychange', onVisible);
})();