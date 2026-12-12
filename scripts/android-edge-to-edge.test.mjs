import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const read = (path) => readFile(resolve(root, path), 'utf8');

test('Android manifest declares runtime location permissions but keeps location hardware optional', async () => {
  const patch = await read('scripts/patch-android-config.py');
  assert.match(patch, /android\.permission\.ACCESS_COARSE_LOCATION/);
  assert.match(patch, /android\.permission\.ACCESS_FINE_LOCATION/);
  for (const feature of ['android.hardware.location', 'android.hardware.location.gps', 'android.hardware.location.network']) {
    assert.ok(patch.includes(feature), 'Missing optional hardware declaration: ' + feature);
  }
  assert.match(patch, /android_required:\s*"false"/);
});

test('Android generation uses the current WindowCompat edge-to-edge API', async () => {
  const patch = await read('scripts/patch-android-config.py');

  const methodStart = patch.indexOf('method = """');
  const methodEnd = patch.indexOf('on_create_pattern =', methodStart);
  const method = patch.slice(methodStart, methodEnd);
  const systemItems = patch.match(/system_items\s*=\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';

  assert.match(method, /WindowCompat\.enableEdgeToEdge\(getWindow\(\)\)/);
  assert.match(method, /WindowCompat\.getInsetsController/);
  assert.match(method, /setAppearanceLightStatusBars\(false\)/);
  assert.match(method, /setAppearanceLightNavigationBars\(false\)/);
  assert.doesNotMatch(method, /setDecorFitsSystemWindows|setStatusBarColor|setNavigationBarColor/);
  assert.doesNotMatch(systemItems, /statusBarColor|navigationBarColor/);
  assert.match(patch, /style\.remove\(item\)/);
});

test('AndroidX Core uses the version required by WindowCompat.enableEdgeToEdge', async (t) => {
  const patch = await read('scripts/patch-android-config.py');
  assert.match(patch, /androidx\.core:core:\$androidxCoreVersion/);

  let variables;
  try {
    variables = await read('android/variables.gradle');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    t.skip('Capacitor Android variables are generated only in the Android build job.');
    return;
  }

  assert.match(variables, /androidxCoreVersion\s*=\s*'1\.17\.0'/);
});

test('Capacitor config uses modern SystemBars inset handling', async () => {
  const config = JSON.parse(await read('capacitor.config.json'));

  assert.deepEqual(config.plugins.SystemBars, {
    insetsHandling: 'css',
    initialViewportFitValueHint: 'cover',
    style: 'DARK',
    hidden: false
  });
  assert.equal(config.plugins.StatusBar, undefined);
});

test('theme changes use SystemBars for both status and navigation icons', async () => {
  const app = await read('www/app.js');

  assert.match(app, /Plugins\?\.SystemBars/);
  assert.match(app, /systemBars\.setStyle\(\{\s*style:\s*dark\s*\?\s*'DARK'\s*:\s*'LIGHT'/);
  assert.doesNotMatch(app, /Plugins\?\.StatusBar|setBackgroundColor/);
});

test('web viewport and both safe areas are prepared for edge-to-edge', async () => {
  const html = await read('www/index.html');
  const sourceCss = await read('www/styles.css');
  const mirroredCss = await read('www/assets/styles.css');

  assert.match(html, /name="viewport"[^>]*viewport-fit=cover/);
  assert.equal(mirroredCss, sourceCss, 'www/assets/styles.css must mirror www/styles.css');
  assert.match(sourceCss, /--safe-area-inset-top/);
  assert.match(sourceCss, /--safe-area-inset-bottom/);
  assert.match(sourceCss, /\.topbar[^}]*--hubaish-safe-area-top/s);
  assert.match(sourceCss, /\.bottom-nav[^}]*--hubaish-safe-area-bottom/s);
});


test('community overlays preserve safe-area padding and reduced-motion behavior on Android 15', async () => {
  const communityCss = await read('www/assets/community-services.css');
  const capacitor = JSON.parse(await read('capacitor.config.json'));
  assert.match(communityCss, /env\(safe-area-inset-bottom,0px\)/);
  assert.match(communityCss, /prefers-reduced-motion:reduce/);
  assert.match(communityCss, /cubic-bezier\(\.22,1,\.36,1\)/);
  assert.deepEqual(capacitor.plugins.SystemBars, {
    insetsHandling: 'css',
    initialViewportFitValueHint: 'cover',
    style: 'DARK',
    hidden: false
  });
  assert.equal(capacitor.plugins.StatusBar, undefined);
});
