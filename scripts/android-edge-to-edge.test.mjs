import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const read = (path) => readFile(resolve(root, path), 'utf8');

test('Android manifest declares approximate-only runtime location and keeps location hardware optional', async () => {
  const patch = await read('scripts/patch-android-config.py');
  assert.match(patch, /android\.permission\.ACCESS_COARSE_LOCATION/);
  assert.match(patch, /android\.permission\.ACCESS_FINE_LOCATION/);
  assert.match(patch, /android\.permission\.ACCESS_NETWORK_STATE/);
  for (const feature of ['android.hardware.location', 'android.hardware.location.gps', 'android.hardware.location.network']) {
    assert.ok(patch.includes(feature), 'Missing optional hardware declaration: ' + feature);
  }
  assert.match(patch, /android_required:\s*"false"/);
});

test('Android manifest generation disables OS-level app data backups', async () => {
  const patch = await read('scripts/patch-android-config.py');
  assert.match(patch, /allowBackup/);
  assert.match(patch, /application\.set\("\{" \+ ANDROID_NS \+ "\}allowBackup", "false"\)/);
});

test('Android generation uses the current WindowCompat edge-to-edge API', async () => {
  const patch = await read('scripts/patch-android-config.py');

  const methodStart = patch.indexOf('method = """');
  const methodEnd = patch.indexOf('on_create_pattern =', methodStart);
  const method = patch.slice(methodStart, methodEnd);
  const systemItems = patch.match(/system_items\s*=\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';

  assert.match(method, /WindowCompat\.enableEdgeToEdge\(getWindow\(\)\)/);
  assert.match(patch, /import android\.os\.Build;/);
  assert.match(method, /splashScreen\.setKeepOnScreenCondition\(/);
  const api31ExitGuard = method.indexOf('if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {');
  const exitAnimationListener = method.indexOf('splashScreen.setOnExitAnimationListener(');
  assert.ok(api31ExitGuard >= 0 && exitAnimationListener > api31ExitGuard, 'the compatibility exit-animation listener must be restricted to Android 12+');
  assert.match(method, /FLAG_DEBUGGABLE/);
  assert.match(method, /WebView\.setWebContentsDebuggingEnabled\(true\)/);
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
    insetsHandling: 'native',
    initialViewportFitValueHint: 'cover',
    style: 'DARK',
    hidden: false
  });
  assert.equal(config.plugins.StatusBar, undefined);
});

test('both themes keep light system icons over the always-emerald native header', async () => {
  const app = await read('www/app.js');

  assert.match(app, /Plugins\?\.SystemBars/);
  assert.match(app, /const color = '#0E3B2E'/);
  assert.match(app, /systemBars\.setStyle\(\{\s*style:\s*'DARK'/);
  assert.doesNotMatch(app, /style:\s*dark\s*\?\s*'DARK'\s*:\s*'LIGHT'/);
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




test('Android native splash and app theme both suppress the generated ActionBar', async () => {
  const patch = await read('scripts/patch-android-config.py');
  const capacitor = JSON.parse(await read('capacitor.config.json'));
  assert.match(patch, /Theme\.AppCompat\.DayNight\.NoActionBar/);
  assert.match(patch, /windowActionBar/);
  assert.match(patch, /windowNoTitle/);
  assert.match(patch, /postSplashScreenTheme/);
  assert.match(patch, /SplashScreen\.installSplashScreen\(this\)/);
  assert.match(patch, /androidx\.core\.splashscreen\.SplashScreen/);
  assert.ok(patch.includes('(?=^\\s*@Override\\s+public\\s+void\\s+onStart\\s*\\()'), 'onCreate replacement must stop at the next method boundary, not the first nested brace');
  assert.match(patch, /core-splashscreen:\$coreSplashScreenVersion/);
  assert.match(patch, /main_activity_node\.set\("\{" \+ ANDROID_NS \+ "\}theme", "@style\/AppTheme\.NoActionBarLaunch"\)/);
  assert.match(patch, /AppTheme\.NoActionBar/);
  assert.equal(capacitor.plugins.SplashScreen.backgroundColor, '#063B2C');
  assert.equal(capacitor.plugins.SplashScreen.launchAutoHide, false);
  assert.equal(capacitor.plugins.SplashScreen.launchFadeOutDuration, 220);
  assert.match(patch, /AtomicBoolean hubaishStartupReady/);
  assert.match(patch, /hubaishStartupReady\.get\(\)/);
  assert.match(patch, /setOnExitAnimationListener/);
  assert.match(patch, /getView\(\)\.animate\(\)/);
  assert.match(patch, /setDuration\(220L\)/);
  assert.match(patch, /withEndAction\(splashView::remove\)/);
  assert.match(patch, /HubaishStartupBridge/);
  assert.match(patch, /addJavascriptInterface\(new HubaishStartupBridge\(\), "HubaishStartup"\)/);
  assert.match(patch, /onPageLoaded\(WebView loadedWebView\)/);
  assert.match(patch, /postVisualStateCallback\(/);
  assert.match(patch, /Startup splash released after first WebView frame/);
  assert.match(patch, /SystemClock\.elapsedRealtime\(\) \+ 15000L/);
  const splash = await read('www/splash.js');
  assert.ok(splash.includes('window.HubaishStartup.ready();'));
  assert.ok(splash.includes('Release Android\'s native splash only after the first welcome frame is ready'));
  assert.ok(splash.includes('window.Capacitor?.Plugins?.SplashScreen?.hide'));
  assert.doesNotMatch(splash, /nativeSplash\.hide/);
  assert.match(splash, /event\.animationName !== 'introEmblemIn'/);
  assert.match(splash, /nativeStartupReadyTimer = window\.setTimeout\(releaseNativeSplashAfterPaint, 1400\)/);
  assert.match(splash, /document\.addEventListener\('DOMContentLoaded', beginWhenVisible/);
  assert.match(patch, /hubaish_splash_heritage_mark/);
  assert.match(patch, /android:src=\"@mipmap\/hubaish_launcher_foreground_layer\"/);
  assert.match(patch, /#063B2C/);
  assert.doesNotMatch(patch, /android:width=\"1dp\"/);
  assert.match(patch, /windowSplashScreenAnimatedIcon/);
  assert.doesNotMatch(patch, /copy2\(splash_icon_source/);
  assert.match(patch, /#063B2C/);
  assert.match(patch, /@mipmap\/hubaish_launcher_foreground_layer/);
});

test('notification permission prompt is deferred until the user opens notifications', async (t) => {
  const patch = await read('scripts/patch-android-config.py');
  const notifications = await read('www/notifications.js');

  assert.doesNotMatch(patch, /requestPermissionIfNeeded/);
  assert.ok(notifications.includes("$('notificationsPermissionBtn')?.addEventListener('click',requestPermission);"));
  assert.ok(notifications.includes('async function requestPermission()'));

  let mainActivity, notificationBridge;
  try {
    [mainActivity, notificationBridge] = await Promise.all([
      read('android/app/src/main/java/com/hubaish/guide/MainActivity.java'),
      read('android/app/src/main/java/com/hubaish/guide/HubaishNotificationBridge.java')
    ]);
  } catch (error) {
    if (error?.code !== 'ENOENT') throw error;
    t.skip('Native Android source is generated only in the Android build job; source-level checks remain active.');
    return;
  }
  assert.doesNotMatch(mainActivity, /requestPermissionIfNeeded|Notification permission init/);
  assert.doesNotMatch(notificationBridge, /requestPermissionIfNeeded/);
  assert.doesNotMatch(notificationBridge, /permission\.equals\("not-requested"\)\) requestPermissionOnUiThread\(\)/);
  assert.match(notificationBridge, /@JavascriptInterface\s+public void requestPermission\(\)/);
});

test('community overlays preserve safe-area padding and reduced-motion behavior on Android 15', async () => {
  const communityCss = await read('www/assets/community-services.css');
  const capacitor = JSON.parse(await read('capacitor.config.json'));
  assert.match(communityCss, /env\(safe-area-inset-bottom,0px\)/);
  assert.match(communityCss, /prefers-reduced-motion:reduce/);
  assert.match(communityCss, /cubic-bezier\(\.22,1,\.36,1\)/);
  assert.deepEqual(capacitor.plugins.SystemBars, {
    insetsHandling: 'native',
    initialViewportFitValueHint: 'cover',
    style: 'DARK',
    hidden: false
  });
  assert.equal(capacitor.plugins.StatusBar, undefined);
});

test('Android QR poster downloads use the native MediaStore bridge and keep files in Downloads', async () => {
  const patch = await read('scripts/patch-android-config.py');
  assert.match(patch, /public final class HubaishDownloadBridge/);
  assert.match(patch, /MediaStore\.Downloads\.EXTERNAL_CONTENT_URI/);
  assert.match(patch, /MediaStore\.MediaColumns\.RELATIVE_PATH/);
  assert.match(patch, /HubaishNativeFiles/);
  assert.match(patch, /addJavascriptInterface\(hubaishDownloadBridge, "HubaishNativeFiles"\)/);
  assert.match(patch, /Build\.VERSION_CODES\.Q/);
  assert.match(patch, /public synchronized String sharePoster\(/);
  assert.match(patch, /lastSavedDataHash\.equals\(posterHash\(dataUrl\)\)/);
  assert.match(patch, /Intent\.ACTION_SEND/);
  assert.match(patch, /Intent\.createChooser/);
  assert.match(patch, /PrintManager/);
  assert.match(patch, /PosterPrintAdapter/);
  assert.match(patch, /PdfDocument/);
  assert.match(patch, /BitmapFactory\.decodeByteArray/);
  assert.match(patch, /PrintDocumentInfo/);
  assert.match(patch, /public synchronized String saveTextFile\(/);
  assert.match(patch, /MediaStore\.Downloads\.EXTERNAL_CONTENT_URI/);
  assert.match(patch, /application\/json/);
  assert.match(patch, /public String printWebViewPage\(/);
  assert.match(patch, /webView\.createPrintDocumentAdapter\(title\)/);
  assert.match(patch, /new RestoringPrintDocumentAdapter\(/);
  assert.match(patch, /private static String safeJsonFileName\(/);
  assert.match(patch, /private static String safePrintTitle\(/);
});

test('Android generation restores the required launcher activity from a QA hold without overwriting an active activity', async () => {
  const patch = await read('scripts/patch-android-config.py');
  assert.match(patch, /MainActivity\.java\.qa-hold/);
  assert.match(patch, /if\s+main_activity\s+is\s+None:/);
  assert.match(patch, /shutil\.copy2\(main_activity_hold,\s*main_activity\)/);
  assert.match(patch, /if\s+main_activity\s+is\s+None\s+or\s+not\s+main_activity\.is_file\(\):\s*\n\s*raise SystemExit\("Capacitor MainActivity\.java was not generated and no safe QA-held copy was available\."\)/);
});


test('Android manifest exposes local TTS setup and WebView allows the welcome voice to start automatically', async () => {
  const patch = await read('scripts/patch-android-config.py');
  assert.match(patch, /android\.speech\.tts\.engine\.CHECK_TTS_DATA/);
  assert.match(patch, /tts_check_query/);
  assert.match(patch, /import android\.webkit\.WebSettings/);
  assert.match(patch, /WebSettings webSettings = webView\.getSettings\(\)/);
  assert.match(patch, /webSettings\.setMediaPlaybackRequiresUserGesture\(false\)/);
});


test('local Android speech engine uses speech AudioAttributes and balanced transient AudioFocus', async () => {
  const helper = await read('scripts/android_tts_audio.py');
  const patch = await read('scripts/patch-android-config.py');
  assert.match(patch, /patch_text_to_speech_file/);
  assert.match(patch, /from android_tts_audio import patch_text_to_speech_file/);
  assert.match(helper, /AudioAttributes\.CONTENT_TYPE_SPEECH/);
  assert.match(helper, /AudioFocusRequest\.Builder/);
  assert.match(helper, /AUDIOFOCUS_GAIN_TRANSIENT/);
  assert.match(helper, /requestAudioFocus/);
  assert.match(helper, /abandonAudioFocusRequest/);
  assert.match(helper, /abandonAudioFocus\(/);
  assert.match(helper, /setAudioAttributes\(speechAudioAttributes\)/);
  assert.match(helper, /setSpeechRate\(0\.90f\)/);
  assert.match(helper, /setPitch\(0\.98f\)/);
  assert.match(helper, /voice\.getQuality\(\)/);
  assert.match(helper, /voice\.getLatency\(\)/);
  assert.match(helper, /abandonSpeechAudioFocus\(\)/);
});


test('Android MainActivity registers Keystore-backed AES-GCM account storage and limits cleartext to debug', async () => {
  const patch = await read('scripts/patch-android-config.py');
  const secure = await read('scripts/android_secure_storage.py');
  const test = await read('scripts/test-android-secure-storage.py');
  assert.match(patch, /write_secure_storage_bridge/);
  assert.match(patch, /HubaishSecureStorageBridge/);
  assert.match(patch, /addJavascriptInterface\(hubaishSecureStorageBridge, "HubaishSecureStorage"\)/);
  assert.match(patch, /FLAG_DEBUGGABLE/);
  assert.match(patch, /MIXED_CONTENT_COMPATIBILITY_MODE/);
  assert.match(patch, /MIXED_CONTENT_NEVER_ALLOW/);
  assert.match(patch, /webSettings\.setAllowFileAccess\(false\)/);
  assert.match(patch, /usesCleartextTraffic="true"/);
  assert.match(secure, /AndroidKeyStore/);
  assert.match(secure, /AES\/GCM\/NoPadding/);
  assert.match(secure, /KeyProperties\.BLOCK_MODE_GCM/);
  assert.match(secure, /KeyProperties\.ENCRYPTION_PADDING_NONE/);
  assert.match(secure, /KeyGenParameterSpec\.Builder/);
  assert.match(test, /AES-GCM/);
});


test('Android generation persists native Google Credential Manager sign-in outside the ignored android directory', async () => {
  const patch = await read('scripts/patch-android-config.py');
  const helper = await read('scripts/android_google_sign_in.py');
  const test = await read('scripts/test-android-google-sign-in.py');
  assert.match(patch, /from android_google_sign_in import write_google_sign_in_bridge/);
  assert.match(patch, /private WebView hubaishGoogleSignInRegisteredWebView/);
  assert.match(patch, /webView\.addJavascriptInterface\(hubaishGoogleSignInBridge, "HubaishGoogleSignIn"\)/);
  assert.match(patch, /androidx\.credentials:credentials:1\.6\.0/);
  assert.match(patch, /androidx\.credentials:credentials-play-services-auth:1\.6\.0/);
  assert.match(patch, /com\.google\.android\.libraries\.identity\.googleid:googleid:1\.2\.1/);
  assert.match(patch, /write_google_sign_in_bridge\(google_sign_in_path\)/);
  const startupAnchor = patch.indexOf('source = source[:class_match.end()] + startup_fields + source[class_match.end():]');
  const bridgeFieldInjection = patch.indexOf('for field_marker, field_source, field_label in (');
  assert.ok(startupAnchor >= 0 && bridgeFieldInjection > startupAnchor, 'Native bridge WebView fields must be inserted after the startup field exists in a clean Capacitor MainActivity.');
  assert.match(helper, /GetGoogleIdOption/);
  assert.match(helper, /private boolean isTrustedOrigin\(\)/);
  assert.match(helper, /"NO_CREDENTIAL"/);
  assert.match(test, /Credential Manager/);
});

test('Android local Worker CSP exception is applied only to Debug merged assets', async () => {
  const html = await read('www/index.html');
  const gradle = await read('scripts/android_debug_csp.py');
  const patcher = await read('scripts/patch-android-config.py');
  const test = await read('scripts/test-android-debug-csp.py');
  assert.doesNotMatch(html, /http:\/\/localhost:8787/);
  assert.match(gradle, /tasks\.configureEach\s*\{/);
  assert.match(gradle, /name == "mergeDebugAssets"/);
  assert.match(gradle, /intermediates\/assets\/debug\/mergeDebugAssets\/public\/index\.html/);
  assert.match(gradle, /connect-src 'self'/);
  assert.match(gradle, /http:\/\/localhost:8787/);
  assert.doesNotMatch(gradle, /mergeReleaseAssets|intermediates\/assets\/release\//);
  assert.match(patcher, /patch_android_app_gradle_source\(gradle_source\)/);
  assert.match(test, /Patching must be idempotent/);
});
