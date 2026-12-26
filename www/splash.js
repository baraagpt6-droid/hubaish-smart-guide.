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
  const skip = splash.querySelector('#welcomeSkipBtn');
  const progress = splash.querySelector('.welcome-progress');
  const bar = splash.querySelector('#welcomeProgressBar');
  const params = new URLSearchParams(location.search);
  const progressDuration = 6000;
  const welcomeHoldDuration = 420;
  const splashWatchdogDuration = 12000;
  let finished = false;
  let started = false;
  let finalizationStarted = false;
  let frame = 0;
  let completionTimer = 0;
  let splashWatchdogTimer = 0;
  const finish = (instant = false) => {
    if (finished) return;
    finished = true;
    if (frame) window.cancelAnimationFrame(frame);
    if (completionTimer) window.clearTimeout(completionTimer);
    if (splashWatchdogTimer) window.clearTimeout(splashWatchdogTimer);
    completionTimer = 0;
    splashWatchdogTimer = 0;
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
  const finishAfterLogoHold = () => {
    if (finished || finalizationStarted) return;
    finalizationStarted = true;
    if (splashWatchdogTimer) window.clearTimeout(splashWatchdogTimer);
    splashWatchdogTimer = 0;
    if (frame) window.cancelAnimationFrame(frame);
    frame = 0;
    if (progress) progress.setAttribute('aria-valuenow', '100');
    if (bar) bar.style.width = '100%';
    // Keep the intro-test route deterministic until Playwright has inspected it.
    // Normal app startup retains the original 420 ms logo hold and crossfade.
    if (params.has('intro-test')) return;
    completionTimer = window.setTimeout(() => finish(false), welcomeHoldDuration);
  };
  document.addEventListener('hubaish:hudhud-finalized', finishAfterLogoHold, { once: true });
  if (splash.querySelector('.hudhud-v15-stage')?.dataset.hudhudFinalized === '1') finishAfterLogoHold();
  if ((navigator.webdriver && !params.has('intro-test')) || params.has('e2e')) {
    if (!params.has('intro-test')) { finish(true); return; }
  }
  skip?.addEventListener('click', () => finish(true), { once: true });
  const update = now => {
    if (finished || finalizationStarted) return;
    const value = Math.min(.92, Math.max(0, ((now - started) / progressDuration) * .92));
    if (bar) bar.style.width = (value * 100).toFixed(1) + '%';
    if (progress) progress.setAttribute('aria-valuenow', String(Math.round(value * 100)));
    frame = window.requestAnimationFrame(update);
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
    splashWatchdogTimer = window.setTimeout(() => {
      splashWatchdogTimer = 0;
      if (finished || finalizationStarted) return;
      console.error('[HubaishSplash] Welcome sequence exceeded its 12-second startup budget; releasing the native splash and showing the application.');
      signalNativeStartupReady();
      finish(true);
    }, splashWatchdogDuration);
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
