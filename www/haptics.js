'use strict';
(() => {
  let lastImpact = 0;
  async function lightImpact() {
    const now = performance.now();
    if (now - lastImpact < 70) return;
    lastImpact = now;
    try {
      const capacitor = window.Capacitor;
      if (capacitor?.isNativePlatform?.() && typeof capacitor.nativePromise === 'function') {
        await capacitor.nativePromise('Haptics', 'impact', {style:'LIGHT'});
        return;
      }
      navigator.vibrate?.(8);
    } catch {}
  }
  document.addEventListener('pointerdown', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target?.closest('button,a,[role="button"]')) return;
    lightImpact();
  }, {capture:true,passive:true});
})();
