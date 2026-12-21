'use strict';
(() => {
  const HAPTICS_ENABLED = false;
  const noOp = () => Promise.resolve(false);

  // Keep a stable, safe API for existing callers while disabling every vibration path.
  window.HubaishHaptics = Object.freeze({
    enabled: HAPTICS_ENABLED,
    lightImpact: noOp,
    vibrate: noOp,
    selection: noOp,
    notification: noOp
  });
})();
