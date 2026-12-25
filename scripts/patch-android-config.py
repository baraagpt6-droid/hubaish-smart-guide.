#!/usr/bin/env python3
from pathlib import Path
import re
import shutil

from android_gradle_repositories import ensure_android_gradle_mirrors
from android_tts_audio import patch_text_to_speech_file
from android_secure_storage import write_secure_storage_bridge
from android_google_sign_in import write_google_sign_in_bridge
from android_install_referrer import FIELDS as INSTALL_REFERRER_FIELDS, GRADLE_DEPENDENCY as INSTALL_REFERRER_DEPENDENCY, IMPORT_LINES as INSTALL_REFERRER_IMPORT_LINES, JAVA_METHODS as INSTALL_REFERRER_JAVA_METHODS
from android_debug_csp import patch_android_app_gradle_source
import xml.etree.ElementTree as ET

ANDROID_NS = "http://schemas.android.com/apk/res/android"
ET.register_namespace("android", ANDROID_NS)
ROOT = Path("android/app/src/main")
if not ROOT.exists():
    raise SystemExit("Capacitor Android project was not generated.")

tts_source = Path("node_modules/@capacitor-community/text-to-speech/android/src/main/java/com/getcapacitor/community/tts/TextToSpeech.java")
if patch_text_to_speech_file(tts_source):
    print("Capacitor Android TTS patched with speech AudioAttributes, transient AudioFocus, tuned speech and voice quality metadata.")
else:
    print("Capacitor Android TTS speech configuration is already patched.")

mirror_result = ensure_android_gradle_mirrors(
    Path("android"),
    Path("node_modules/@capacitor/android/capacitor"),
)
print(
    "Android Gradle repositories: "
    f"{mirror_result['inserted']} mirror(s) inserted across "
    f"{mirror_result['modified_files']} file(s); Maven Central retained as fallback."
)

# Use the short launcher name on all generated Android resource variants.
string_files = list((ROOT / "res").glob("values*/strings.xml"))
if not string_files:
    raise SystemExit("Android strings.xml files were not generated.")
for path in string_files:
    tree = ET.parse(path)
    resources = tree.getroot()
    item = next((x for x in resources.findall("string") if x.get("name") == "app_name"), None)
    if item is None:
        item = ET.SubElement(resources, "string", {"name": "app_name"})
    item.text = "دليل حبيش"
    tree.write(path, encoding="utf-8", xml_declaration=True)

# Android 12+ splash uses the same Hudhud v15 emblem as the adaptive launcher.
# apply-android-icons.py creates the drawable referenced here before Gradle runs.
heritage_splash_icon = ROOT / "res/drawable/hubaish_splash_heritage_mark.xml"
heritage_splash_icon.parent.mkdir(parents=True, exist_ok=True)
heritage_splash_icon.write_text(
    """<?xml version="1.0" encoding="utf-8"?>
<bitmap xmlns:android="http://schemas.android.com/apk/res/android"
    android:src="@mipmap/hubaish_launcher_foreground_layer"
    android:gravity="center" />
""",
    encoding="utf-8",
)
legacy_blank_splash_icon = ROOT / "res/drawable/hubaish_splash_blank.xml"
if legacy_blank_splash_icon.is_file():
    legacy_blank_splash_icon.unlink()
legacy_splash_icon = ROOT / "res/drawable-nodpi/hubaish_splash_logo.png"
if legacy_splash_icon.is_file():
    legacy_splash_icon.unlink()

# A single no-ActionBar theme is used before and after the Android 12+ splash.
# The previous Launch theme restored AppTheme's DarkActionBar and rendered a
# 283px native title bar above the WebView.
style_files = list((ROOT / "res").glob("values*/styles.xml"))
if not style_files:
    raise SystemExit("Android styles.xml files were not generated.")
system_items = {
    "android:windowLightStatusBar": "false",
    "android:windowLightNavigationBar": "false",
    "android:windowSplashScreenBackground": "#063B2C",
    "android:windowBackground": "#063B2C",
    "android:windowSplashScreenAnimatedIcon": "@drawable/hubaish_splash_heritage_mark",
    "android:windowSplashScreenIconBackgroundColor": "#063B2C",
}
no_action_bar_items = {
    "windowActionBar": "false",
    "windowNoTitle": "true",
}
legacy_system_bar_items = ("android:statusBarColor", "android:navigationBarColor")
for path in style_files:
    tree = ET.parse(path)
    resources = tree.getroot()
    for style in resources.findall("style"):
        style_name = style.get("name", "")
        if style_name not in ("AppTheme", "AppTheme.NoActionBar", "AppTheme.NoActionBarLaunch"):
            continue
        if style_name in ("AppTheme", "AppTheme.NoActionBar"):
            style.set("parent", "Theme.AppCompat.DayNight.NoActionBar")
        elif style_name == "AppTheme.NoActionBarLaunch":
            style.set("parent", "Theme.SplashScreen")
        for item in list(style.findall("item")):
            if item.get("name") in legacy_system_bar_items:
                style.remove(item)
        for name, value in system_items.items():
            item = next((x for x in style.findall("item") if x.get("name") == name), None)
            if item is None:
                item = ET.SubElement(style, "item", {"name": name})
            item.text = value
        for name, value in no_action_bar_items.items():
            item = next((x for x in style.findall("item") if x.get("name") == name), None)
            if item is None:
                item = ET.SubElement(style, "item", {"name": name})
            item.text = value
        if style_name == "AppTheme.NoActionBarLaunch":
            post_splash = next((x for x in style.findall("item") if x.get("name") == "postSplashScreenTheme"), None)
            if post_splash is None:
                post_splash = ET.SubElement(style, "item", {"name": "postSplashScreenTheme"})
            post_splash.text = "@style/AppTheme.NoActionBar"
            background = next((x for x in style.findall("item") if x.get("name") == "android:background"), None)
            if background is None:
                background = ET.SubElement(style, "item", {"name": "android:background"})
            background.text = "#063B2C"
    tree.write(path, encoding="utf-8", xml_declaration=True)

# Enable edge-to-edge before Capacitor creates the WebView content.
java_source_root = ROOT / "java"
main_activity = next(iter(java_source_root.rglob("MainActivity.java")), None)
if main_activity is None:
    # A previous local native QA pass may quarantine the generated launcher
    # while testing notification or lifecycle changes. The manifest still
    # requires .MainActivity, so restore the exact held source without
    # overwriting an already-active MainActivity.java.
    main_activity_hold = next(iter(java_source_root.rglob("MainActivity.java.qa-hold")), None)
    if main_activity_hold is not None:
        main_activity = main_activity_hold.with_name("MainActivity.java")
        if not main_activity.exists():
            shutil.copy2(main_activity_hold, main_activity)
if main_activity is None or not main_activity.is_file():
    raise SystemExit("Capacitor MainActivity.java was not generated and no safe QA-held copy was available.")
source = main_activity.read_text(encoding="utf-8")
source = source.replace("import android.graphics.Color;\n", "")
secure_fields = (
    "    private WebView hubaishSecureStoreRegisteredWebView;\n"
    "    private HubaishSecureStorageBridge hubaishSecureStorageBridge;\n"
)
google_sign_in_fields = (
    "    private WebView hubaishGoogleSignInRegisteredWebView;\n"
    "    private HubaishGoogleSignInBridge hubaishGoogleSignInBridge;\n"
)
for import_line in (
    "import android.util.Log;\n",
    "import android.webkit.WebView;\n",
    "import android.webkit.WebSettings;\n",
    "import android.webkit.RenderProcessGoneDetail;\n",
    "import com.getcapacitor.WebViewListener;\n",
    "import android.os.Bundle;\n",
    "import android.os.Build;\n",
    "import android.os.SystemClock;\n",
    "import android.webkit.JavascriptInterface;\n",
    "import java.util.concurrent.atomic.AtomicBoolean;\n",
    "import android.content.Intent;\n",
    "import androidx.core.view.WindowCompat;\n",
    "import androidx.core.view.WindowInsetsControllerCompat;\n",
    "import androidx.core.splashscreen.SplashScreen;\n",
    *INSTALL_REFERRER_IMPORT_LINES,
):
    if import_line.strip() not in source:
        package_match = re.search(r"(?m)^package [^;]+;\s*\n", source)
        if package_match:
            source = source[:package_match.end()] + import_line + source[package_match.end():]
        else:
            source = import_line + source

method = """
    @Override
    public void onCreate(Bundle savedInstanceState) {
        hubaishStartupDeadline = SystemClock.elapsedRealtime() + 15000L;
        androidx.core.splashscreen.SplashScreen splashScreen =
            SplashScreen.installSplashScreen(this);
        splashScreen.setKeepOnScreenCondition(() ->
            !hubaishStartupReady.get()
                && SystemClock.elapsedRealtime() < hubaishStartupDeadline
        );
        // The pre-Android 12 compatibility exit view can fail during layout inflation
        // on older devices. Keep the readiness gate, but use the platform exit animation
        // only where Android provides the native SplashScreen implementation.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            splashScreen.setOnExitAnimationListener(splashView -> {
                splashView.getView().animate()
                    .alpha(0f)
                    .setDuration(220L)
                    .withEndAction(splashView::remove)
                    .start();
            });
        }
        WindowCompat.enableEdgeToEdge(getWindow());
        super.onCreate(savedInstanceState);
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            WebView.setWebContentsDebuggingEnabled(true);
        }
        WindowInsetsControllerCompat insetsController =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        insetsController.setAppearanceLightStatusBars(false);
        insetsController.setAppearanceLightNavigationBars(false);
    }
"""
# Replace the full onCreate block using the next method boundary. A
# non-greedy match to the first closing brace truncates nested try/catch and
# lambda blocks, leaving invalid Java after repeated Capacitor syncs.
on_create_pattern = re.compile(
    r"(?ms)^\s*@Override\s+public\s+void\s+onCreate\s*\(Bundle\s+savedInstanceState\)\s*\{.*?(?=^\s*@Override\s+public\s+void\s+onStart\s*\()"
)
if on_create_pattern.search(source):
    source = on_create_pattern.sub(method.strip() + "\n\n", source, count=1)
else:
    on_start_pattern = re.compile(r"(?m)^\s*@Override\s+public\s+void\s+onStart\s*\(")
    on_start_match = on_start_pattern.search(source)
    if on_start_match:
        source = source[:on_start_match.start()] + method.strip() + "\n\n    " + source[on_start_match.start():]
    else:
        class_match = re.search(r"(public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{)", source)
        if not class_match:
            raise SystemExit("Unable to locate MainActivity BridgeActivity declaration.")
        source = source[:class_match.end()] + "\n" + method + source[class_match.end():]
source = re.sub(r"\n{3,}", "\n\n", source)
main_activity.write_text(source, encoding="utf-8")

# Generate a small native Android speech bridge without adding a Capacitor
# community plugin whose current major version targets a different Capacitor API.
package_match = re.search(r"(?m)^package ([^;]+);", source)
if not package_match:
    raise SystemExit("Unable to resolve the generated Android package name.")
package_name = package_match.group(1)
bridge_path = main_activity.parent / "HubaishSpeechBridge.java"
bridge_source = r"""__PACKAGE__

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import org.json.JSONObject;
import java.util.ArrayList;

public final class HubaishSpeechBridge {
    private static final int REQUEST_CODE = 48192;
    private final Activity activity;
    private final WebView webView;
    private SpeechRecognizer recognizer;
    private String requestId = "";
    private String language = "ar-YE";

    public HubaishSpeechBridge(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
    }

    @JavascriptInterface
    public void startListening(String id, String locale) {
        activity.runOnUiThread(() -> {
            requestId = id == null ? "" : id;
            language = locale == null || locale.trim().isEmpty() ? "ar-YE" : locale;
            if (!SpeechRecognizer.isRecognitionAvailable(activity)) {
                finish(null, "unavailable");
                return;
            }
            if (ContextCompat.checkSelfPermission(activity, Manifest.permission.RECORD_AUDIO)
                    != PackageManager.PERMISSION_GRANTED) {
                ActivityCompat.requestPermissions(activity,
                    new String[]{Manifest.permission.RECORD_AUDIO}, REQUEST_CODE);
                return;
            }
            beginRecognition();
        });
    }

    @JavascriptInterface
    public void stopListening() {
        activity.runOnUiThread(() -> {
            if (recognizer != null) {
                try { recognizer.stopListening(); }
                catch (Exception ignored) { finish(null, "cancelled"); }
            }
        });
    }

    void onRequestPermissionsResult(int code, int[] grantResults) {
        if (code != REQUEST_CODE) return;
        if (grantResults != null && grantResults.length > 0
                && grantResults[0] == PackageManager.PERMISSION_GRANTED) {
            beginRecognition();
        } else {
            finish(null, "permission-denied");
        }
    }

    private void beginRecognition() {
        releaseRecognizer();
        try {
            recognizer = SpeechRecognizer.createSpeechRecognizer(activity);
            recognizer.setRecognitionListener(new RecognitionListener() {
                @Override public void onReadyForSpeech(Bundle params) {}
                @Override public void onBeginningOfSpeech() {}
                @Override public void onRmsChanged(float rmsdB) {}
                @Override public void onBufferReceived(byte[] buffer) {}
                @Override public void onEndOfSpeech() {}
                @Override public void onEvent(int eventType, Bundle params) {}
                @Override public void onPartialResults(Bundle partialResults) {}
                @Override public void onResults(Bundle results) {
                    ArrayList<String> matches = results == null ? null
                        : results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                    String transcript = matches == null || matches.isEmpty() ? "" : matches.get(0);
                    if (transcript.trim().isEmpty()) finish(null, "no-speech");
                    else finish(transcript, null);
                }
                @Override public void onError(int error) {
                    String value;
                    switch (error) {
                        case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS: value = "permission-denied"; break;
                        case SpeechRecognizer.ERROR_NETWORK:
                        case SpeechRecognizer.ERROR_NETWORK_TIMEOUT: value = "network"; break;
                        case SpeechRecognizer.ERROR_NO_MATCH:
                        case SpeechRecognizer.ERROR_SPEECH_TIMEOUT: value = "no-speech"; break;
                        case SpeechRecognizer.ERROR_RECOGNIZER_BUSY: value = "busy"; break;
                        case SpeechRecognizer.ERROR_CLIENT: value = "cancelled"; break;
                        default: value = "recognition-error"; break;
                    }
                    finish(null, value);
                }
            });
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, language);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, language);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false);
            intent.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, activity.getPackageName());
            recognizer.startListening(intent);
        } catch (Exception error) {
            finish(null, "unavailable");
        }
    }

    private void finish(String transcript, String error) {
        JSONObject detail = new JSONObject();
        try {
            detail.put("requestId", requestId);
            detail.put("transcript", transcript == null ? "" : transcript);
            detail.put("error", error == null ? "" : error);
        } catch (Exception ignored) {}
        String payload = detail.toString();
        webView.post(() -> webView.evaluateJavascript(
            "window.dispatchEvent(new CustomEvent('hubaish:native-speech',{detail:" + payload + "}))",
            null
        ));
        releaseRecognizer();
    }

    private void releaseRecognizer() {
        SpeechRecognizer current = recognizer;
        recognizer = null;
        if (current == null) return;
        try { current.cancel(); } catch (Exception ignored) {}
        try { current.destroy(); } catch (Exception ignored) {}
    }
}
"""
bridge_source = bridge_source.replace("__PACKAGE__", "package " + package_name + ";")
bridge_path.write_text(bridge_source, encoding="utf-8")

notification_bridge_path = main_activity.parent / "HubaishNotificationBridge.java"
notification_bridge_source = r"""__PACKAGE__

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;

public final class HubaishNotificationBridge {
    private static final int REQUEST_CODE = 48193;
    private static final String CHANNEL_ID = "hubaish_updates";
    private static final String PREFS = "hubaish_notification_permissions";
    private static final String REQUESTED = "post_notifications_requested";
    private static final String NOTIFIED_KEY = "notified_update_ids";
    private static final String TARGET_EXTRA = "HUBAISH_NOTIFICATION_TARGET";
    private final Activity activity;

    public HubaishNotificationBridge(Activity activity) { this.activity = activity; }

    public void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID, "تحديثات دليل حبيش", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("تنبيهات عند اعتماد صور أو فيديوهات أو معلومات جديدة في دليل حبيش.");
            NotificationManager manager = activity.getSystemService(NotificationManager.class);
            if (manager != null) manager.createNotificationChannel(channel);
        }
    }

    @JavascriptInterface
    public String permissionStatus() {
        NotificationManager manager = activity.getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 24 && manager != null && !manager.areNotificationsEnabled()) return "blocked";
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager != null) {
            NotificationChannel channel = manager.getNotificationChannel(CHANNEL_ID);
            if (channel != null && channel.getImportance() == NotificationManager.IMPORTANCE_NONE) return "blocked";
        }
        if (Build.VERSION.SDK_INT < 33) return "granted";
        if (ContextCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS)
                == PackageManager.PERMISSION_GRANTED) return "granted";
        if (!preferences().getBoolean(REQUESTED, false)) return "not-requested";
        return activity.shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)
            ? "denied" : "blocked";
    }

    @JavascriptInterface
    public void requestPermission() {
        activity.runOnUiThread(() -> {
            try { requestPermissionOnUiThread(); }
            catch (Throwable t) { android.util.Log.e("HubaishNotify", "Notification permission request failed", t); }
        });
    }

    private void requestPermissionOnUiThread() {
        if (Build.VERSION.SDK_INT < 33
                || ContextCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS)
                    == PackageManager.PERMISSION_GRANTED) return;
        preferences().edit().putBoolean(REQUESTED, true).apply();
        ActivityCompat.requestPermissions(activity,
            new String[]{Manifest.permission.POST_NOTIFICATIONS}, REQUEST_CODE);
    }

    void onRequestPermissionsResult(int code, int[] grantResults) {
        if (code != REQUEST_CODE) return;
    }

    @JavascriptInterface
    public void openSettings() {
        activity.runOnUiThread(() -> {
            try {
                Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, activity.getPackageName());
                if (intent.resolveActivity(activity.getPackageManager()) == null) {
                    intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
                        Uri.parse("package:" + activity.getPackageName()));
                }
                activity.startActivity(intent);
            } catch (Throwable t) {
                android.util.Log.e("HubaishNotify", "Could not open notification settings", t);
            }
        });
    }

    @JavascriptInterface
    public void openNotificationSettings() { openSettings(); }

    @JavascriptInterface
    public boolean isNotified(String targetId) {
        if (targetId == null || targetId.isEmpty()) return false;
        return preferences().getStringSet(NOTIFIED_KEY, java.util.Collections.emptySet()).contains(targetId);
    }

    @JavascriptInterface
    public void show(String title, String body, String targetId) {
        activity.runOnUiThread(() -> {
            try { showOnUiThread(title, body, targetId); }
            catch (Throwable t) { android.util.Log.e("HubaishNotify", "Foreground notification delivery error", t); }
        });
    }

    private void showOnUiThread(String title, String body, String targetId) {
        String permission = permissionStatus();
        // Never trigger a system permission prompt from background delivery.
        // The user requests permission explicitly from the notifications panel.
        if (!permission.equals("granted")) return;
        createNotificationChannel();
        Intent intent = new Intent(activity, activity.getClass());
        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        intent.putExtra(TARGET_EXTRA, targetId == null ? "" : targetId);
        PendingIntent pending = PendingIntent.getActivity(activity,
            (int)(System.currentTimeMillis() & 0x7fffffff), intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(activity, CHANNEL_ID) : new Notification.Builder(activity);
        int icon = activity.getApplicationInfo().icon;
        builder.setSmallIcon(icon != 0 ? icon : R.mipmap.ic_launcher)
            .setContentTitle(title == null ? "إضافة جديدة في دليل حبيش" : title)
            .setContentText(body == null ? "" : body)
            .setStyle(new Notification.BigTextStyle().bigText(body == null ? "" : body))
            .setAutoCancel(true).setContentIntent(pending);
        NotificationManager manager = activity.getSystemService(NotificationManager.class);
        if (manager != null) {
            manager.notify(targetId == null ? (int)(System.currentTimeMillis() & 0x7fffffff) : targetId.hashCode() & 0x7fffffff, builder.build());
            if (targetId != null && !targetId.isEmpty()) {
                java.util.Set<String> sent = new java.util.HashSet<>(preferences().getStringSet(NOTIFIED_KEY, java.util.Collections.emptySet()));
                sent.add(targetId);
                preferences().edit().putStringSet(NOTIFIED_KEY, sent).apply();
            }
        }
    }

    @JavascriptInterface
    public String takeLaunchTarget() {
        Intent intent = activity.getIntent();
        if (intent == null) return "";
        String value = intent.getStringExtra(TARGET_EXTRA);
        if (value != null) {
            intent.removeExtra(TARGET_EXTRA);
            activity.setIntent(intent);
            return value;
        }
        return "";
    }

    private SharedPreferences preferences() {
        return activity.getSharedPreferences(PREFS, Activity.MODE_PRIVATE);
    }
}
"""
notification_bridge_source = notification_bridge_source.replace("__PACKAGE__", "package " + package_name + ";")
notification_bridge_path.write_text(notification_bridge_source, encoding="utf-8")

# Declare AndroidX Core explicitly; the native notification bridge uses
# ContextCompat and ActivityCompat APIs. Background scheduling uses the
# platform JobScheduler, so WorkManager is intentionally not required.
app_gradle = Path("android/app/build.gradle")
if not app_gradle.is_file():
    raise SystemExit("Generated android/app/build.gradle was not found.")
gradle_source = app_gradle.read_text(encoding="utf-8")
core_dependency = 'implementation "androidx.core:core:$androidxCoreVersion"'
core_dependency_pattern = re.compile(
    r"""(?m)^\s*implementation\s+["']androidx\.core:core:[^"']+["']\s*$"""
)
if core_dependency_pattern.search(gradle_source):
    gradle_source = core_dependency_pattern.sub(
        "    " + core_dependency,
        gradle_source,
        count=1,
    )
else:
    gradle_source, dependency_count = re.subn(
        r"(?m)^(\s*dependencies\s*\{)",
        lambda match: match.group(1) + "\n    " + core_dependency,
        gradle_source,
        count=1,
    )
    if dependency_count != 1:
        raise SystemExit("Could not locate generated Gradle dependencies block for AndroidX Core.")

google_sign_in_dependencies = (
    'implementation "androidx.credentials:credentials:1.6.0"',
    'implementation "androidx.credentials:credentials-play-services-auth:1.6.0"',
    'implementation "com.google.android.libraries.identity.googleid:googleid:1.2.1"',
    INSTALL_REFERRER_DEPENDENCY,
)
appcompat_dependency = 'implementation "androidx.appcompat:appcompat:$androidxAppCompatVersion"'
for dependency in google_sign_in_dependencies:
    if dependency not in gradle_source:
        if appcompat_dependency not in gradle_source:
            raise SystemExit("Could not locate generated AppCompat dependency for native Google sign-in.")
        gradle_source = gradle_source.replace(
            appcompat_dependency,
            appcompat_dependency + "\n    " + dependency,
            1,
        )

splash_dependency = 'implementation "androidx.core:core-splashscreen:$coreSplashScreenVersion"'
if splash_dependency not in gradle_source:
    if core_dependency not in gradle_source:
        raise SystemExit("AndroidX Core dependency must exist before adding the native SplashScreen dependency.")
    gradle_source = gradle_source.replace(
        core_dependency,
        core_dependency + "\n    " + splash_dependency,
        1,
    )
gradle_source = patch_android_app_gradle_source(gradle_source)
app_gradle.write_text(gradle_source, encoding="utf-8")
updates_job_path = main_activity.parent / "HubaishUpdatesJobService.java"
updates_job_source = r"""__PACKAGE__

import android.Manifest;
import android.app.Activity;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import androidx.core.content.ContextCompat;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;

public final class HubaishUpdatesJobService extends JobService {
    private static final int JOB_ID = 42815;
    private static final String API = "https://hubaish-cms.baraagpt6.workers.dev/api/updates";
    private static final String CHANNEL_ID = "hubaish_updates";
    private static final String PREFS = "hubaish_notification_permissions";
    private static final String KNOWN_KEY = "background_known_update_ids";
    private static final String NOTIFIED_KEY = "notified_update_ids";
    private static final String TARGET_EXTRA = "HUBAISH_NOTIFICATION_TARGET";
    private static final int MAX_RESPONSE_BYTES = 96 * 1024;
    private static final int MAX_ITEMS = 30;
    private final AtomicBoolean pollRunning = new AtomicBoolean(false);
    private final AtomicBoolean finishCalled = new AtomicBoolean(false);
    private volatile Thread workerThread;
    private volatile HttpURLConnection activeConnection;
    private volatile JobParameters activeParams;
    private volatile boolean stopRequested;

    public static void schedule(Context context) {
        JobScheduler scheduler = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (scheduler == null) return;
        if (Build.VERSION.SDK_INT >= 24 && scheduler.getPendingJob(JOB_ID) != null) return;
        ComponentName component = new ComponentName(context, HubaishUpdatesJobService.class);
        JobInfo job = new JobInfo.Builder(JOB_ID, component)
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
            .setPersisted(true)
            .setPeriodic(15 * 60 * 1000L)
            .build();
        scheduler.schedule(job);
    }

    @Override
    public boolean onStartJob(JobParameters params) {
        if (!pollRunning.compareAndSet(false, true)) {
            android.util.Log.w("HubaishNotify", "Skipping overlapping update job.");
            return false;
        }
        finishCalled.set(false);
        stopRequested = false;
        activeParams = params;
        Thread worker = new Thread(() -> {
            boolean reschedule = false;
            try { fetchAndNotify(); }
            catch (InterruptedException cancelled) { reschedule = true; }
            catch (Throwable error) {
                if (!stopRequested) android.util.Log.e("HubaishNotify", "Background update poll failed", error);
            } finally {
                HttpURLConnection connection = activeConnection;
                activeConnection = null;
                if (connection != null) connection.disconnect();
                workerThread = null;
                activeParams = null;
                if (!stopRequested) finishJob(params, reschedule);
                pollRunning.set(false);
            }
        }, "HubaishUpdatesBackgroundPoll");
        workerThread = worker;
        worker.start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        if (activeParams != params) return false;
        stopRequested = true;
        HttpURLConnection connection = activeConnection;
        if (connection != null) connection.disconnect();
        Thread worker = workerThread;
        if (worker != null) worker.interrupt();
        return true;
    }

    private void finishJob(JobParameters params, boolean reschedule) {
        if (params == null || !finishCalled.compareAndSet(false, true)) return;
        try { jobFinished(params, reschedule); }
        catch (Throwable error) { android.util.Log.w("HubaishNotify", "Could not finish background update job", error); }
    }

    private void fetchAndNotify() throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(API).openConnection();
        activeConnection = connection;
        connection.setRequestMethod("GET");
        connection.setRequestProperty("Accept", "application/json");
        connection.setConnectTimeout(10000);
        connection.setReadTimeout(10000);
        connection.setUseCaches(false);
        String raw;
        try {
            int status = connection.getResponseCode();
            if (status != 200 || stopRequested) return;
            try (InputStream input = connection.getInputStream(); ByteArrayOutputStream body = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[4096];
                int totalBytes = 0;
                int count;
                while ((count = input.read(buffer)) != -1) {
                    if (stopRequested || Thread.currentThread().isInterrupted()) throw new InterruptedException("Update poll cancelled.");
                    totalBytes += count;
                    if (totalBytes > MAX_RESPONSE_BYTES) throw new IOException("Update feed exceeds the response size limit.");
                    body.write(buffer, 0, count);
                }
                raw = new String(body.toByteArray(), StandardCharsets.UTF_8);
            }
        } finally {
            if (activeConnection == connection) activeConnection = null;
            connection.disconnect();
        }
        if (stopRequested) return;

        JSONArray items = new JSONObject(raw).optJSONArray("items");
        if (items == null) return;
        int itemCount = Math.min(items.length(), MAX_ITEMS);
        SharedPreferences preferences = getSharedPreferences(PREFS, Activity.MODE_PRIVATE);
        Set<String> known = new HashSet<>(preferences.getStringSet(KNOWN_KEY, Collections.emptySet()));
        Set<String> notified = new HashSet<>(preferences.getStringSet(NOTIFIED_KEY, Collections.emptySet()));
        if (!preferences.contains(KNOWN_KEY)) {
            for (int i = 0; i < itemCount; i++) {
                String id = items.optJSONObject(i) == null ? "" : items.optJSONObject(i).optString("id", "");
                if (!id.isEmpty()) known.add(id);
            }
            preferences.edit().putStringSet(KNOWN_KEY, known).apply();
            return;
        }

        int delivered = 0;
        for (int i = 0; i < itemCount && delivered < 3; i++) {
            JSONObject item = items.optJSONObject(i);
            if (item == null) continue;
            String id = item.optString("id", "");
            if (id.isEmpty() || known.contains(id)) continue;
            if (!notificationsAllowed()) break;
            if (!notified.contains(id)) {
                showUpdate(item);
                notified.add(id);
            }
            known.add(id);
            delivered++;
        }
        preferences.edit()
            .putStringSet(KNOWN_KEY, known)
            .putStringSet(NOTIFIED_KEY, notified)
            .apply();
    }

    private boolean notificationsAllowed() {
        if (Build.VERSION.SDK_INT >= 33
                && ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS)
                    != PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 24 && manager != null && !manager.areNotificationsEnabled()) return false;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && manager != null) {
            NotificationChannel channel = manager.getNotificationChannel(CHANNEL_ID);
            if (channel != null && channel.getImportance() == NotificationManager.IMPORTANCE_NONE) return false;
        }
        return true;
    }

    private void showUpdate(JSONObject item) {
        String id = item.optString("id", "");
        String label = item.optString("label", "إضافة جديدة");
        String title = item.optString("title", "إضافة جديدة في دليل حبيش");
        if (id.isEmpty()) return;
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager == null) return;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID, "تحديثات دليل حبيش", NotificationManager.IMPORTANCE_DEFAULT);
            channel.setDescription("تنبيهات الإضافات الجديدة المنشورة في دليل حبيش.");
            manager.createNotificationChannel(channel);
        }
        Intent intent = new Intent(this, MainActivity.class);
        intent.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        intent.putExtra(TARGET_EXTRA, id);
        PendingIntent pending = PendingIntent.getActivity(this, id.hashCode() & 0x7fffffff, intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String message = label + " · " + title;
        Notification.Builder builder = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            ? new Notification.Builder(this, CHANNEL_ID) : new Notification.Builder(this);
        int icon = getApplicationInfo().icon;
        builder.setSmallIcon(icon != 0 ? icon : R.mipmap.ic_launcher)
            .setContentTitle("إضافة جديدة في دليل حبيش")
            .setContentText(message)
            .setStyle(new Notification.BigTextStyle().bigText(message))
            .setAutoCancel(true)
            .setContentIntent(pending);
        manager.notify(id.hashCode() & 0x7fffffff, builder.build());
    }
}
"""
updates_job_source = updates_job_source.replace("__PACKAGE__", "package " + package_name + ";")
updates_job_path.write_text(updates_job_source, encoding="utf-8")

# Save QR posters directly into the shared Android Downloads collection.
download_bridge_path = main_activity.parent / "HubaishDownloadBridge.java"
download_bridge_source = r"""__PACKAGE__

import android.app.Activity;
import android.content.ClipData;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.print.PageRange;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintDocumentInfo;
import android.print.PrintManager;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.util.Log;
import android.widget.Toast;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import androidx.core.content.FileProvider;
import org.json.JSONObject;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Locale;

public final class HubaishDownloadBridge {
    private static final int MAX_PNG_BYTES = 18 * 1024 * 1024;
    private static final byte[] PNG_SIGNATURE = new byte[]{
        (byte)0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A
    };
    private final Activity activity;
    private final WebView webView;
    private Uri lastSavedUri;
    private String lastSavedFileName = "";
    private String lastSavedDataHash = "";

    private static String posterHash(String dataUrl) {
        if (dataUrl == null || dataUrl.length() > 25_500_000) return "";
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(dataUrl.getBytes(StandardCharsets.UTF_8));
            return Base64.encodeToString(digest, Base64.NO_WRAP);
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException("SHA-256 unavailable", error);
        }
    }

    public HubaishDownloadBridge(Activity activity, WebView webView) {
        this.activity = activity;
        this.webView = webView;
    }

    @JavascriptInterface
    public synchronized String saveTextFile(String requestedName, String requestedMimeType, String content) {
        Uri pendingUri = null;
        try {
            if (!"application/json".equalsIgnoreCase(requestedMimeType == null ? "" : requestedMimeType.trim())) {
                return failure("unsupported-document-type");
            }
            if (content == null) return failure("empty-document");
            byte[] bytes = content.getBytes(StandardCharsets.UTF_8);
            if (bytes.length == 0 || bytes.length > 5 * 1024 * 1024) return failure("document-size-invalid");
            String safeName = safeJsonFileName(requestedName);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                values.put(MediaStore.MediaColumns.MIME_TYPE, "application/json");
                values.put(MediaStore.MediaColumns.RELATIVE_PATH,
                    Environment.DIRECTORY_DOWNLOADS + "/Hubaish Guide");
                values.put(MediaStore.MediaColumns.IS_PENDING, 1);
                pendingUri = activity.getContentResolver().insert(
                    MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (pendingUri == null) throw new IOException("Downloads provider did not create a backup file.");
                try (OutputStream output = activity.getContentResolver().openOutputStream(pendingUri, "w")) {
                    if (output == null) throw new IOException("Downloads output stream is unavailable.");
                    output.write(bytes);
                    output.flush();
                }
                ContentValues published = new ContentValues();
                published.put(MediaStore.MediaColumns.IS_PENDING, 0);
                if (activity.getContentResolver().update(pendingUri, published, null, null) <= 0) {
                    throw new IOException("Downloads provider could not publish the backup file.");
                }
                JSONObject result = new JSONObject();
                result.put("ok", true);
                result.put("fileName", safeName);
                result.put("mimeType", "application/json");
                result.put("location", "Downloads/Hubaish Guide");
                result.put("uri", pendingUri.toString());
                return result.toString();
            }

            File downloads = activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (downloads == null) downloads = activity.getFilesDir();
            File folder = new File(downloads, "Hubaish Guide");
            if (!folder.exists() && !folder.mkdirs()) throw new IOException("App backup folder is unavailable.");
            File destination = new File(folder, safeName);
            try (FileOutputStream output = new FileOutputStream(destination, false)) {
                output.write(bytes);
                output.flush();
            }
            Uri uri = FileProvider.getUriForFile(activity,
                activity.getPackageName() + ".fileprovider", destination);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("application/json");
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            send.setClipData(ClipData.newUri(activity.getContentResolver(), "Hubaish backup", uri));
            activity.runOnUiThread(() -> activity.startActivity(Intent.createChooser(send, "حفظ نسخة احتياطية")));
            JSONObject result = new JSONObject();
            result.put("ok", true);
            result.put("fileName", safeName);
            result.put("mimeType", "application/json");
            result.put("location", "app-private Downloads/Hubaish Guide; share chooser opened");
            return result.toString();
        } catch (Throwable error) {
            if (pendingUri != null) {
                try { activity.getContentResolver().delete(pendingUri, null, null); }
                catch (Throwable ignored) { }
            }
            Log.e("HubaishNativeFiles", "Text backup save failed (" + error.getClass().getSimpleName() + ")");
            return failure("backup-save-failed");
        }
    }

    @JavascriptInterface
    public String printWebViewPage(String requestedTitle) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.LOLLIPOP) return failure("print-unsupported");
            final String title = safePrintTitle(requestedTitle);
            activity.runOnUiThread(() -> {
                try {
                    PrintManager manager = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
                    if (manager == null) throw new IllegalStateException("Android print service is unavailable.");
                    PrintDocumentAdapter adapter = new RestoringPrintDocumentAdapter(
                        webView.createPrintDocumentAdapter(title));
                    PrintAttributes attributes = new PrintAttributes.Builder()
                        .setMediaSize(PrintAttributes.MediaSize.ISO_A4.asLandscape())
                        .setResolution(new PrintAttributes.Resolution("hubaish-webview-print", "Hubaish Guide", 300, 300))
                        .setMinMargins(new PrintAttributes.Margins(0, 0, 0, 0))
                        .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                        .build();
                    manager.print(title, adapter, attributes);
                } catch (Throwable error) {
                    Log.e("HubaishNativeFiles", "WebView print dialog failed (" + error.getClass().getSimpleName() + ")");
                    Toast.makeText(activity, "تعذر فتح شاشة الطباعة. تحقق من خدمة الطباعة في الجهاز.", Toast.LENGTH_LONG).show();
                    webView.post(() -> webView.evaluateJavascript(
                        "document.body.classList.remove('schools-hub-printing')", null));
                }
            });
            JSONObject result = new JSONObject();
            result.put("ok", true);
            result.put("action", "print-opened");
            result.put("title", title);
            return result.toString();
        } catch (Throwable error) {
            Log.e("HubaishNativeFiles", "WebView print preparation failed (" + error.getClass().getSimpleName() + ")");
            return failure("webview-print-failed");
        }
    }

    @JavascriptInterface
    public synchronized String savePoster(String fileName, String dataUrl) {
        JSONObject result = new JSONObject();
        Uri pendingUri = null;
        try {
            String safeName = safeFileName(fileName);
            if (dataUrl == null || dataUrl.isEmpty() || dataUrl.length() > 25_500_000) {
                return failure("invalid-image");
            }
            int comma = dataUrl.indexOf(',');
            String encoded = comma >= 0 ? dataUrl.substring(comma + 1) : dataUrl;
            if (comma >= 0 && !dataUrl.substring(0, comma).startsWith("data:image/png;base64")) {
                return failure("unsupported-image");
            }
            byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
            if (bytes.length < PNG_SIGNATURE.length || bytes.length > MAX_PNG_BYTES) {
                return failure("invalid-image-size");
            }
            for (int i = 0; i < PNG_SIGNATURE.length; i++) {
                if (bytes[i] != PNG_SIGNATURE[i]) return failure("invalid-png");
            }
            String dataHash = posterHash(dataUrl);

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                values.put(MediaStore.MediaColumns.MIME_TYPE, "image/png");
                values.put(MediaStore.MediaColumns.RELATIVE_PATH,
                    Environment.DIRECTORY_DOWNLOADS + "/Hubaish Guide");
                values.put(MediaStore.MediaColumns.IS_PENDING, 1);
                pendingUri = activity.getContentResolver().insert(
                    MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                if (pendingUri == null) throw new IOException("Downloads provider did not create a file.");
                try (OutputStream output = activity.getContentResolver().openOutputStream(pendingUri, "w")) {
                    if (output == null) throw new IOException("Downloads output stream is unavailable.");
                    output.write(bytes);
                    output.flush();
                }
                ContentValues published = new ContentValues();
                published.put(MediaStore.MediaColumns.IS_PENDING, 0);
                activity.getContentResolver().update(pendingUri, published, null, null);
                lastSavedUri = pendingUri;
                lastSavedFileName = safeName;
                lastSavedDataHash = dataHash;
                result.put("ok", true);
                result.put("fileName", safeName);
                result.put("location", "Downloads/Hubaish Guide");
                result.put("uri", pendingUri.toString());
                return result.toString();
            }

            File downloads = activity.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (downloads == null) downloads = activity.getFilesDir();
            File folder = new File(downloads, "Hubaish Guide");
            if (!folder.exists() && !folder.mkdirs()) throw new IOException("App Downloads folder is unavailable.");
            File destination = new File(folder, safeName);
            try (FileOutputStream output = new FileOutputStream(destination, false)) {
                output.write(bytes);
                output.flush();
            }
            lastSavedUri = FileProvider.getUriForFile(activity,
                activity.getPackageName() + ".fileprovider", destination);
            lastSavedFileName = safeName;
            lastSavedDataHash = dataHash;
            result.put("ok", true);
            result.put("fileName", safeName);
            result.put("location", "app-private Downloads/Hubaish Guide");
            result.put("path", destination.getAbsolutePath());
            return result.toString();
        } catch (Throwable error) {
            if (pendingUri != null) {
                try { activity.getContentResolver().delete(pendingUri, null, null); }
                catch (Throwable ignored) { }
            }
            Log.e("HubaishNativeFiles", "Poster download failed", error);
            return failure("save-failed");
        }
    }

    @JavascriptInterface
    public synchronized String sharePoster(String fileName, String dataUrl, String shareText) {
        try {
            if (lastSavedUri == null || !lastSavedFileName.equals(safeFileName(fileName))
                    || !lastSavedDataHash.equals(posterHash(dataUrl))) {
                JSONObject saved = new JSONObject(savePoster(fileName, dataUrl));
                if (!saved.optBoolean("ok", false)) return saved.toString();
            }
            final Uri uri = lastSavedUri;
            final String text = shareText == null ? "" : shareText;
            activity.runOnUiThread(() -> {
                try {
                    Intent send = new Intent(Intent.ACTION_SEND);
                    send.setType("image/png");
                    send.putExtra(Intent.EXTRA_STREAM, uri);
                    if (!text.isEmpty()) send.putExtra(Intent.EXTRA_TEXT, text);
                    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    send.setClipData(ClipData.newUri(activity.getContentResolver(),
                        "Hubaish QR poster", uri));
                    activity.startActivity(Intent.createChooser(send, "Share Hubaish poster"));
                } catch (Throwable error) {
                    Log.e("HubaishNativeFiles", "Poster share chooser failed", error);
                }
            });
            JSONObject result = new JSONObject();
            result.put("ok", true);
            result.put("fileName", lastSavedFileName);
            result.put("action", "share-opened");
            return result.toString();
        } catch (Throwable error) {
            Log.e("HubaishNativeFiles", "Poster sharing failed", error);
            return failure("share-failed");
        }
    }

    @JavascriptInterface
    public String printPoster(String format, String dataUrl) {
        try {
            byte[] pngBytes = decodePng(dataUrl);
            boolean useA5 = "A5".equalsIgnoreCase(format);
            PrintAttributes.MediaSize mediaSize = useA5
                ? PrintAttributes.MediaSize.ISO_A5 : PrintAttributes.MediaSize.ISO_A4;
            PrintAttributes attributes = new PrintAttributes.Builder()
                .setMediaSize(mediaSize)
                .setResolution(new PrintAttributes.Resolution("hubaish-qr-print", "Hubaish QR", 300, 300))
                .setMinMargins(PrintAttributes.Margins.NO_MARGINS)
                .setColorMode(PrintAttributes.COLOR_MODE_COLOR)
                .build();
            PosterPrintAdapter adapter = new PosterPrintAdapter(
                pngBytes, mediaSize.getWidthMils(), mediaSize.getHeightMils(),
                "hubaish-guide-poster-" + (useA5 ? "a5" : "a4") + ".pdf");
            activity.runOnUiThread(() -> {
                try {
                    PrintManager manager = (PrintManager) activity.getSystemService(Context.PRINT_SERVICE);
                    if (manager == null) throw new IllegalStateException("Android print service is unavailable.");
                    manager.print("Hubaish QR poster " + (useA5 ? "A5" : "A4"), adapter, attributes);
                } catch (Throwable error) {
                    Log.e("HubaishNativeFiles", "Poster print dialog failed", error);
                }
            });
            JSONObject result = new JSONObject();
            result.put("ok", true);
            result.put("action", "print-opened");
            result.put("format", useA5 ? "A5" : "A4");
            return result.toString();
        } catch (Throwable error) {
            Log.e("HubaishNativeFiles", "Poster print preparation failed", error);
            return failure("print-failed");
        }
    }

    private static final class RestoringPrintDocumentAdapter extends PrintDocumentAdapter {
        private final PrintDocumentAdapter delegate;

        RestoringPrintDocumentAdapter(PrintDocumentAdapter delegate) {
            this.delegate = delegate;
        }

        @Override public void onStart() { delegate.onStart(); }

        @Override
        public void onLayout(PrintAttributes oldAttributes, PrintAttributes newAttributes,
                android.os.CancellationSignal cancellationSignal,
                LayoutResultCallback callback, android.os.Bundle extras) {
            delegate.onLayout(oldAttributes, newAttributes, cancellationSignal, callback, extras);
        }

        @Override
        public void onWrite(PageRange[] pages, android.os.ParcelFileDescriptor destination,
                android.os.CancellationSignal cancellationSignal, WriteResultCallback callback) {
            // Do not restore the DOM here. WebView writes the document asynchronously.
            delegate.onWrite(pages, destination, cancellationSignal, callback);
        }

        @Override public void onFinish() { delegate.onFinish(); }
    }

    private static String safeJsonFileName(String requested) {
        String value = requested == null ? "hubaish-schools-local-backup.json" : requested;
        value = value.replaceAll("[^A-Za-z0-9._-]", "-");
        if (value.isEmpty()) value = "hubaish-schools-local-backup";
        value = value.replaceAll("(?i)\\.json$", "");
        if (value.length() > 90) value = value.substring(0, 90);
        return value + ".json";
    }

    private static String safePrintTitle(String requested) {
        String value = requested == null ? "Hubaish School Certificate" : requested.trim();
        value = value.replaceAll("[\\p{Cntrl}]", " ").replaceAll("\\s+", " ");
        if (value.isEmpty()) value = "Hubaish School Certificate";
        return value.length() > 80 ? value.substring(0, 80) : value;
    }

    private static byte[] decodePng(String dataUrl) throws IOException {
        if (dataUrl == null || dataUrl.isEmpty() || dataUrl.length() > 25_500_000) {
            throw new IOException("Invalid poster image data.");
        }
        int comma = dataUrl.indexOf(',');
        if (comma < 0 || !dataUrl.substring(0, comma).startsWith("data:image/png;base64")) {
            throw new IOException("Only PNG poster images are supported.");
        }
        byte[] bytes = Base64.decode(dataUrl.substring(comma + 1), Base64.DEFAULT);
        if (bytes.length < PNG_SIGNATURE.length || bytes.length > MAX_PNG_BYTES) {
            throw new IOException("Poster image size is invalid.");
        }
        for (int i = 0; i < PNG_SIGNATURE.length; i++) {
            if (bytes[i] != PNG_SIGNATURE[i]) throw new IOException("Invalid PNG signature.");
        }
        return bytes;
    }

    private static final class PosterPrintAdapter extends PrintDocumentAdapter {
        private final byte[] pngBytes;
        private final int widthPoints;
        private final int heightPoints;
        private final String fileName;

        PosterPrintAdapter(byte[] pngBytes, int widthMils, int heightMils, String fileName) {
            this.pngBytes = pngBytes;
            this.widthPoints = Math.max(1, Math.round(widthMils * 72f / 1000f));
            this.heightPoints = Math.max(1, Math.round(heightMils * 72f / 1000f));
            this.fileName = fileName;
        }

        @Override
        public void onLayout(PrintAttributes oldAttributes, PrintAttributes newAttributes,
                android.os.CancellationSignal cancellationSignal,
                LayoutResultCallback callback, android.os.Bundle extras) {
            if (cancellationSignal.isCanceled()) {
                callback.onLayoutCancelled();
                return;
            }
            PrintDocumentInfo info = new PrintDocumentInfo.Builder(fileName)
                .setContentType(PrintDocumentInfo.CONTENT_TYPE_DOCUMENT)
                .setPageCount(1)
                .build();
            callback.onLayoutFinished(info, true);
        }

        @Override
        public void onWrite(PageRange[] pages, android.os.ParcelFileDescriptor destination,
                android.os.CancellationSignal cancellationSignal, WriteResultCallback callback) {
            if (cancellationSignal.isCanceled()) {
                callback.onWriteCancelled();
                return;
            }
            if (pages == null || pages.length == 0 || pages[0].getStart() > 0 || pages[0].getEnd() < 0) {
                callback.onWriteFinished(new PageRange[0]);
                return;
            }
            android.graphics.Bitmap bitmap = null;
            android.graphics.pdf.PdfDocument document = null;
            try {
                bitmap = android.graphics.BitmapFactory.decodeByteArray(pngBytes, 0, pngBytes.length);
                if (bitmap == null) throw new IOException("Poster PNG could not be decoded.");
                document = new android.graphics.pdf.PdfDocument();
                android.graphics.pdf.PdfDocument.PageInfo pageInfo =
                    new android.graphics.pdf.PdfDocument.PageInfo.Builder(widthPoints, heightPoints, 1).create();
                android.graphics.pdf.PdfDocument.Page page = document.startPage(pageInfo);
                android.graphics.Canvas canvas = page.getCanvas();
                canvas.drawColor(android.graphics.Color.WHITE);
                float scale = Math.min((float) widthPoints / bitmap.getWidth(),
                    (float) heightPoints / bitmap.getHeight());
                float drawWidth = bitmap.getWidth() * scale;
                float drawHeight = bitmap.getHeight() * scale;
                float left = (widthPoints - drawWidth) / 2f;
                float top = (heightPoints - drawHeight) / 2f;
                android.graphics.Paint paint = new android.graphics.Paint(
                    android.graphics.Paint.ANTI_ALIAS_FLAG | android.graphics.Paint.FILTER_BITMAP_FLAG);
                canvas.drawBitmap(bitmap, null,
                    new android.graphics.RectF(left, top, left + drawWidth, top + drawHeight), paint);
                document.finishPage(page);
                try (FileOutputStream output = new FileOutputStream(destination.getFileDescriptor())) {
                    document.writeTo(output);
                    output.flush();
                }
                callback.onWriteFinished(new PageRange[]{new PageRange(0, 0)});
            } catch (Throwable error) {
                Log.e("HubaishNativeFiles", "Poster PDF generation failed", error);
                callback.onWriteFailed(error.getMessage());
            } finally {
                if (document != null) document.close();
                if (bitmap != null && !bitmap.isRecycled()) bitmap.recycle();
                try { destination.close(); } catch (Throwable ignored) { }
            }
        }
    }

    private static String safeFileName(String requested) {
        String value = requested == null ? "hubaish-guide-poster.png" : requested;
        value = value.replaceAll("[^A-Za-z0-9._-]", "-");
        if (value.isEmpty()) value = "hubaish-guide-poster.png";
        if (!value.toLowerCase(Locale.ROOT).endsWith(".png")) value += ".png";
        return value.length() > 100 ? value.substring(0, 96) + ".png" : value;
    }

    private static String failure(String code) {
        JSONObject result = new JSONObject();
        try { result.put("ok", false); result.put("code", code); }
        catch (Exception ignored) { return "{\"ok\":false,\"code\":\"save-failed\"}"; }
        return result.toString();
    }
}
"""
download_bridge_source = download_bridge_source.replace("__PACKAGE__", "package " + package_name + ";")
download_bridge_path.write_text(download_bridge_source, encoding="utf-8")

# Native bridges are registered after Capacitor creates its WebView.
if "private HubaishSpeechBridge hubaishSpeechBridge;" not in source:
    class_match = re.search(r"(public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{)", source)
    if not class_match:
        raise SystemExit("Unable to locate MainActivity for speech bridge field.")
    source = source[:class_match.end()] + "\n    private HubaishSpeechBridge hubaishSpeechBridge;\n" + source[class_match.end():]
if "private HubaishNotificationBridge hubaishNotificationBridge;" not in source:
    class_match = re.search(r"(public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{)", source)
    if not class_match:
        raise SystemExit("Unable to locate MainActivity for notification bridge field.")
    source = source[:class_match.end()] + "\n    private HubaishNotificationBridge hubaishNotificationBridge;\n" + source[class_match.end():]
if "private HubaishDownloadBridge hubaishDownloadBridge;" not in source:
    class_match = re.search(r"(public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{)", source)
    if not class_match:
        raise SystemExit("Unable to locate MainActivity for download bridge field.")
    source = source[:class_match.end()] + "\n    private HubaishDownloadBridge hubaishDownloadBridge;\n" + source[class_match.end():]
if "private WebView hubaishDownloadRegisteredWebView;" not in source:
    class_match = re.search(r"(public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{)", source)
    if not class_match:
        raise SystemExit("Unable to locate MainActivity for download WebView field.")
    source = source[:class_match.end()] + "\n    private WebView hubaishDownloadRegisteredWebView;\n" + source[class_match.end():]
install_referrer_fields_pattern = re.compile(
    r"(?m)^    private final AtomicBoolean hubaishInstallReferrerInFlight = new AtomicBoolean\(false\);\n"
    r"    private volatile String hubaishInstallReferrerCode = \"\";\n"
    r"    private volatile String hubaishLastDispatchedReferrer = \"\";\n"
)
source = install_referrer_fields_pattern.sub("", source)
startup_fields_pattern = re.compile(
    r"(?m)^    private final AtomicBoolean hubaishStartupReady = new AtomicBoolean\(false\);\n"
    r"(?:    private final AtomicBoolean hubaishInstallReferrerInFlight = new AtomicBoolean\(false\);\n"
    r"    private volatile String hubaishInstallReferrerCode = \"\";\n"
    r"    private volatile String hubaishLastDispatchedReferrer = \"\";\n)*"
    r"    private long hubaishStartupDeadline;\n"
    r"    private WebView hubaishStartupRegisteredWebView;\n"
)
source = startup_fields_pattern.sub("", source)
scheduler_fields_pattern = re.compile(
r"(?m)^    private final java\.util\.concurrent\.atomic\.AtomicBoolean hubaishUpdateScheduleQueued = new java\.util\.concurrent\.atomic\.AtomicBoolean\(false\);\n"
r"    private final java\.util\.concurrent\.ExecutorService hubaishBackgroundExecutor = java\.util\.concurrent\.Executors\.newSingleThreadExecutor\(runnable -> \{\n"
r"        Thread thread = new Thread\(runnable, \"HubaishNativeInit\"\);\n"
r"        thread\.setDaemon\(true\);\n"
r"        return thread;\n"
r"    \}\);\n"
)
source = scheduler_fields_pattern.sub("", source)
class_match = re.search(r"(public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{)", source)
if not class_match:
    raise SystemExit("Unable to locate MainActivity for startup readiness fields.")
startup_fields = """
    private final AtomicBoolean hubaishStartupReady = new AtomicBoolean(false);
    private long hubaishStartupDeadline;
    private WebView hubaishStartupRegisteredWebView;
    private final java.util.concurrent.atomic.AtomicBoolean hubaishUpdateScheduleQueued = new java.util.concurrent.atomic.AtomicBoolean(false);
    private final java.util.concurrent.ExecutorService hubaishBackgroundExecutor = java.util.concurrent.Executors.newSingleThreadExecutor(runnable -> {
        Thread thread = new Thread(runnable, "HubaishNativeInit");
        thread.setDaemon(true);
        return thread;
    });
"""
startup_fields += INSTALL_REFERRER_FIELDS
source = source[:class_match.end()] + startup_fields + source[class_match.end():]
# Inject bridge WebView tracking fields only after the startup anchor exists.
# Capacitor's clean MainActivity template does not contain this custom anchor;
# CI generates it below, so an earlier insertion would break clean builds.
for field_marker, field_source, field_label in (
    ("private WebView hubaishSecureStoreRegisteredWebView;", secure_fields, "secure account storage"),
    ("private WebView hubaishGoogleSignInRegisteredWebView;", google_sign_in_fields, "native Google sign-in"),
):
    if field_marker not in source:
        startup_field = "    private WebView hubaishStartupRegisteredWebView;\n"
        if startup_field not in source:
            raise SystemExit(f"Unable to locate MainActivity field anchor for {field_label}.")
        source = source.replace(startup_field, startup_field + field_source, 1)
if "private WebView hubaishSpeechRegisteredWebView;" not in source:
    class_match = re.search(r"(public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{)", source)
    if not class_match:
        raise SystemExit("Unable to locate MainActivity for registered WebView fields.")
    fields = """
    private WebView hubaishSpeechRegisteredWebView;
    private WebView hubaishNotificationRegisteredWebView;
    private boolean hubaishWebViewListenerRegistered;
    private boolean hubaishRendererRecoveryScheduled;
"""
    source = source[:class_match.end()] + fields + source[class_match.end():]
if "hubaishSpeechBridge.onRequestPermissionsResult" not in source:
    close_index = source.rfind("}")
    if close_index < 0:
        raise SystemExit("Unable to locate MainActivity class closing brace.")
    callback = """
    @Override public void onStart() { super.onStart(); initializeHubaishNativeFeatures(); readHubaishInstallReferrer(); }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        try { if (hubaishSpeechBridge != null) hubaishSpeechBridge.onRequestPermissionsResult(requestCode, grantResults); }
        catch (Throwable t) { Log.e("HubaishNative", "Speech permission callback error", t); }
        try { if (hubaishNotificationBridge != null) hubaishNotificationBridge.onRequestPermissionsResult(requestCode, grantResults); }
        catch (Throwable t) { Log.e("HubaishNative", "Notification permission callback error", t); }
        try { if (getBridge() != null && getBridge().getWebView() != null) getBridge().getWebView().evaluateJavascript("window.HubaishNotifications?.refreshPermissionStatus?.()", null); }
        catch (Throwable t) { Log.e("HubaishNative", "Permission UI refresh error", t); }
    }

    @Override
    public void onPause() {
        notifyHubaishWebAppState(false);
        super.onPause();
    }

    @Override
    public void onResume() {
        super.onResume();
        notifyHubaishWebAppState(true);
        initializeHubaishNativeFeatures();
        try { if (getBridge() != null && getBridge().getWebView() != null) getBridge().getWebView().evaluateJavascript("window.HubaishNotifications?.refreshPermissionStatus?.()", null); }
        catch (Throwable t) { Log.e("HubaishNative", "Resume UI refresh error", t); }
    }

    @Override
    public void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        try {
            String target = intent == null ? "" : intent.getStringExtra("HUBAISH_NOTIFICATION_TARGET");
            if (target != null && !target.isEmpty() && getBridge() != null && getBridge().getWebView() != null)
                getBridge().getWebView().evaluateJavascript("window.HubaishNotifications?.openTargetFromNative(" + org.json.JSONObject.quote(target) + ")", null);
        } catch (Throwable t) { Log.e("HubaishNative", "Notification deep-link error", t); }
    }

    private void notifyHubaishWebAppState(boolean active) {
        try {
            if (getBridge() == null || getBridge().getWebView() == null) return;
            final WebView current = getBridge().getWebView();
            final String script = "window.dispatchEvent(new CustomEvent('appStateChange',{detail:{isActive:" +
                (active ? "true" : "false") + "}}));";
            current.post(() -> {
                try {
                    if (!isFinishing()) current.evaluateJavascript(script, null);
                } catch (Throwable error) {
                    Log.w("HubaishNative", "Web lifecycle dispatch was skipped", error);
                }
            });
        } catch (Throwable error) {
            Log.w("HubaishNative", "Web lifecycle dispatch failed", error);
        }
    }

    private void registerHubaishWebViewRecoveryListener() {
        if (hubaishWebViewListenerRegistered || getBridge() == null) return;
        getBridge().addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView loadedWebView) {
                if (hubaishStartupReady.get()) return;
                loadedWebView.postVisualStateCallback(
                    SystemClock.uptimeMillis(),
                    new WebView.VisualStateCallback() {
                        @Override
                        public void onComplete(long requestId) {
                            if (!isFinishing()) {
                                hubaishStartupReady.set(true);
                                dispatchHubaishInstallReferrer();
                                Log.i("HubaishNative", "Startup splash released after first WebView frame.");
                            }
                        }
                    }
                );
            }

            @Override
            public boolean onRenderProcessGone(WebView crashedView, RenderProcessGoneDetail detail) {
                if (hubaishRendererRecoveryScheduled) return true;
                hubaishRendererRecoveryScheduled = true;
                boolean didCrash = detail != null && detail.didCrash();
                Log.w("HubaishWebView", "WebView renderer exited; rebuilding MainActivity. didCrash=" + didCrash);
                crashedView.postDelayed(() -> {
                    try {
                        Intent restartIntent = getIntent() == null
                            ? new Intent(MainActivity.this, MainActivity.class)
                            : new Intent(getIntent());
                        restartIntent.setClass(MainActivity.this, MainActivity.class);
                        restartIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                        finish();
                        startActivity(restartIntent);
                    } catch (Throwable error) {
                        Log.e("HubaishWebView", "WebView recovery activity restart failed", error);
                    }
                }, 250L);
                return true;
            }
        });
        hubaishWebViewListenerRegistered = true;
    }

    private void initializeHubaishNativeFeatures() {
        try { registerHubaishWebViewRecoveryListener(); }
        catch (Throwable error) { Log.e("HubaishWebView", "Could not register renderer recovery listener", error); }
        try { if (hubaishNotificationBridge == null) hubaishNotificationBridge = new HubaishNotificationBridge(this); }
        catch (Throwable t) { Log.e("HubaishNative", "Notification bridge creation error", t); }
        try { if (hubaishNotificationBridge != null) hubaishNotificationBridge.createNotificationChannel(); }
        catch (Throwable t) { Log.e("HubaishNative", "Notification channel init error", t); }
        if (hubaishUpdateScheduleQueued.compareAndSet(false, true)) {
            try {
                hubaishBackgroundExecutor.execute(() -> {
                    try { HubaishUpdatesJobService.schedule(getApplicationContext()); }
                    catch (Throwable t) {
                        hubaishUpdateScheduleQueued.set(false);
                        Log.e("HubaishNative", "Background update job scheduling error", t);
                    }
                });
            } catch (java.util.concurrent.RejectedExecutionException t) {
                hubaishUpdateScheduleQueued.set(false);
                Log.w("HubaishNative", "Background update scheduling executor is unavailable", t);
            }
        }
        try {
            if (getBridge() != null) {
                WebView webView = getBridge().getWebView();
                if (webView != null && webView != hubaishSpeechRegisteredWebView) {
                    if (hubaishSpeechBridge == null) hubaishSpeechBridge = new HubaishSpeechBridge(this, webView);
                    webView.addJavascriptInterface(hubaishSpeechBridge, "HubaishNativeSpeech");
                    hubaishSpeechRegisteredWebView = webView;
                }
            }
        } catch (Throwable t) { Log.e("HubaishNative", "Speech bridge registration error", t); }
        try {
            if (getBridge() != null) {
                WebView webView = getBridge().getWebView();
                if (webView != null && webView != hubaishNotificationRegisteredWebView) {
                    if (hubaishNotificationBridge == null) hubaishNotificationBridge = new HubaishNotificationBridge(this);
                    webView.addJavascriptInterface(hubaishNotificationBridge, "HubaishNativeNotify");
                    hubaishNotificationRegisteredWebView = webView;
                }
            }
        } catch (Throwable t) { Log.e("HubaishNative", "Notification bridge registration error", t); }
        try {
            if (getBridge() != null) {
                WebView webView = getBridge().getWebView();
                if (webView != null && webView != hubaishDownloadRegisteredWebView) {
                    if (hubaishDownloadBridge == null) hubaishDownloadBridge = new HubaishDownloadBridge(this, webView);
                    webView.addJavascriptInterface(hubaishDownloadBridge, "HubaishNativeFiles");
                    hubaishDownloadRegisteredWebView = webView;
                }
            }
        } catch (Throwable t) { Log.e("HubaishNative", "Poster download bridge registration error", t); }
    }
"""
    source = source[:close_index] + callback + source[close_index:]

legacy_on_start = "@Override public void onStart() { super.onStart(); initializeHubaishNativeFeatures(); }"
referrer_on_start = "@Override public void onStart() { super.onStart(); initializeHubaishNativeFeatures(); readHubaishInstallReferrer(); }"
source = source.replace(legacy_on_start, referrer_on_start, 1)
legacy_page_ready = 'hubaishStartupReady.set(true);\n                                Log.i("HubaishNative", "Startup splash released after first WebView frame.");'
referrer_page_ready = 'hubaishStartupReady.set(true);\n                                dispatchHubaishInstallReferrer();\n                                Log.i("HubaishNative", "Startup splash released after first WebView frame.");'
source = source.replace(legacy_page_ready, referrer_page_ready, 1)

# Existing generated MainActivity files may already contain the native
# lifecycle callback from an older build. Refresh the initializer by method
# boundary so an automatic POST_NOTIFICATIONS prompt cannot run before Splash.
initialize_pattern = re.compile(
    r"(?ms)^    private void initializeHubaishNativeFeatures\(\)\s*\{.*?(?=^})"
)
initialize_method = """    private void initializeHubaishNativeFeatures() {
        try {
            if (getBridge() != null) {
                WebView webView = getBridge().getWebView();
                if (webView != null) {
                    WebSettings webSettings = webView.getSettings();
                    webSettings.setMediaPlaybackRequiresUserGesture(false);
                    webSettings.setAllowFileAccess(false);
                    if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
                        webSettings.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
                    } else {
                        // Capacitor enables ALWAYS_ALLOW by default; explicitly close mixed content in Release.
                        webSettings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
                    }
                    if (webView != hubaishSecureStoreRegisteredWebView) {
                        if (hubaishSecureStorageBridge == null) hubaishSecureStorageBridge = new HubaishSecureStorageBridge(this);
                        webView.addJavascriptInterface(hubaishSecureStorageBridge, "HubaishSecureStorage");
                        hubaishSecureStoreRegisteredWebView = webView;
                    }
                    if (webView != hubaishStartupRegisteredWebView) {
                        webView.addJavascriptInterface(new HubaishStartupBridge(), "HubaishStartup");
                        hubaishStartupRegisteredWebView = webView;
                    }
                    if (webView != hubaishGoogleSignInRegisteredWebView) {
                        if (hubaishGoogleSignInBridge == null) hubaishGoogleSignInBridge = new HubaishGoogleSignInBridge(this, webView);
                        webView.addJavascriptInterface(hubaishGoogleSignInBridge, "HubaishGoogleSignIn");
                        hubaishGoogleSignInRegisteredWebView = webView;
                    }
                }
            }
        } catch (Throwable t) { Log.e("HubaishNative", "Startup bridge registration error", t); }
        try { registerHubaishWebViewRecoveryListener(); }
        catch (Throwable error) { Log.e("HubaishWebView", "Could not register renderer recovery listener", error); }
        try { if (hubaishNotificationBridge == null) hubaishNotificationBridge = new HubaishNotificationBridge(this); }
        catch (Throwable t) { Log.e("HubaishNative", "Notification bridge creation error", t); }
        try { if (hubaishNotificationBridge != null) hubaishNotificationBridge.createNotificationChannel(); }
        catch (Throwable t) { Log.e("HubaishNative", "Notification channel init error", t); }
        if (hubaishUpdateScheduleQueued.compareAndSet(false, true)) {
            try {
                hubaishBackgroundExecutor.execute(() -> {
                    try { HubaishUpdatesJobService.schedule(getApplicationContext()); }
                    catch (Throwable t) {
                        hubaishUpdateScheduleQueued.set(false);
                        Log.e("HubaishNative", "Background update job scheduling error", t);
                    }
                });
            } catch (java.util.concurrent.RejectedExecutionException t) {
                hubaishUpdateScheduleQueued.set(false);
                Log.w("HubaishNative", "Background update scheduling executor is unavailable", t);
            }
        }
        try {
            if (getBridge() != null) {
                WebView webView = getBridge().getWebView();
                if (webView != null && webView != hubaishSpeechRegisteredWebView) {
                    if (hubaishSpeechBridge == null) hubaishSpeechBridge = new HubaishSpeechBridge(this, webView);
                    webView.addJavascriptInterface(hubaishSpeechBridge, "HubaishNativeSpeech");
                    hubaishSpeechRegisteredWebView = webView;
                }
            }
        } catch (Throwable t) { Log.e("HubaishNative", "Speech bridge registration error", t); }
        try {
            if (getBridge() != null) {
                WebView webView = getBridge().getWebView();
                if (webView != null && webView != hubaishNotificationRegisteredWebView) {
                    if (hubaishNotificationBridge == null) hubaishNotificationBridge = new HubaishNotificationBridge(this);
                    webView.addJavascriptInterface(hubaishNotificationBridge, "HubaishNativeNotify");
                    hubaishNotificationRegisteredWebView = webView;
                }
            }
        } catch (Throwable t) { Log.e("HubaishNative", "Notification bridge registration error", t); }
        try {
            if (getBridge() != null) {
                WebView webView = getBridge().getWebView();
                if (webView != null && webView != hubaishDownloadRegisteredWebView) {
                    if (hubaishDownloadBridge == null) hubaishDownloadBridge = new HubaishDownloadBridge(this, webView);
                    webView.addJavascriptInterface(hubaishDownloadBridge, "HubaishNativeFiles");
                    hubaishDownloadRegisteredWebView = webView;
                }
            }
        } catch (Throwable t) { Log.e("HubaishNative", "Poster download bridge registration error", t); }
    }
"""
source, initialize_count = initialize_pattern.subn(initialize_method, source, count=1)
if initialize_count != 1:
    raise SystemExit("Could not safely refresh MainActivity native initialization method.")

if "private void readHubaishInstallReferrer()" not in source:
    close_index = source.rfind("}")
    if close_index < 0:
        raise SystemExit("Unable to locate MainActivity closing brace for Play Install Referrer methods.")
    source = source[:close_index] + INSTALL_REFERRER_JAVA_METHODS + source[close_index:]

# Keep the startup bridge after the initializer replacement, which intentionally
# refreshes the final MainActivity method block up to the class closing brace.
if "private final class HubaishStartupBridge" not in source:
    close_index = source.rfind("}")
    if close_index < 0:
        raise SystemExit("Unable to locate MainActivity closing brace for startup bridge.")
    startup_bridge = """
    private final class HubaishStartupBridge {
        @JavascriptInterface
        public void ready() {
            hubaishStartupReady.set(true);
        }
    }

"""
    source = source[:close_index] + startup_bridge + source[close_index:]

if "hubaishBackgroundExecutor.shutdownNow()" not in source:
    close_index = source.rfind("}")
    if close_index < 0:
        raise SystemExit("Unable to locate MainActivity class closing brace for executor shutdown.")
    source = source[:close_index] + """
    @Override
    public void onDestroy() {
        try { hubaishBackgroundExecutor.shutdownNow(); }
        catch (Throwable error) { Log.w(\"HubaishNative\", \"Background initializer shutdown failed\", error); }
        super.onDestroy();
    }

""" + source[close_index:]

source = re.sub(r"\n{3,}", "\n\n", source)
main_activity.write_text(source, encoding="utf-8")
secure_store_path = main_activity.parent / "HubaishSecureStorageBridge.java"
if write_secure_storage_bridge(secure_store_path):
    print("Android account session storage generated with Android Keystore AES-GCM encryption.")
else:
    print("Android Keystore account storage is already generated.")

google_sign_in_path = main_activity.parent / "HubaishGoogleSignInBridge.java"
if write_google_sign_in_bridge(google_sign_in_path):
    print("Native Google Sign-In generated with Android Credential Manager and trusted WebView origin checks.")
else:
    print("Native Android Credential Manager sign-in bridge is already generated.")

# Cleartext is enabled only for the local debug worker endpoint used by Pixel_7
# acceptance tests. Release manifests never inherit this debug-only override.
debug_manifest = ROOT.parent / "debug" / "AndroidManifest.xml"
debug_manifest.parent.mkdir(parents=True, exist_ok=True)
debug_network_manifest = (
    '<manifest xmlns:android="http://schemas.android.com/apk/res/android">\n'
    '    <application android:usesCleartextTraffic="true" />\n'
    '</manifest>\n'
)
if not debug_manifest.exists() or debug_manifest.read_text(encoding="utf-8") != debug_network_manifest:
    debug_manifest.write_text(debug_network_manifest, encoding="utf-8")
    print("Local HTTP access is enabled in the debug-only Android manifest for the isolated Worker test.")
else:
    print("Debug-only local Worker network manifest is already configured.")

manifest = ROOT / "AndroidManifest.xml"
tree = ET.parse(manifest)
manifest_root = tree.getroot()
android_name = "{" + ANDROID_NS + "}name"
application_node = manifest_root.find("application")
if application_node is None:
    raise SystemExit("Android application node is missing.")
# MainActivity must start with the AndroidX SplashScreen theme so the library
# can inflate its compatibility view and resolve splashScreenIconSize. The
# postSplashScreenTheme then switches to the app's no-ActionBar theme.
main_activity_node = next(
    (item for item in application_node.findall("activity")
     if item.get(android_name) == ".MainActivity"),
    None,
)
if main_activity_node is None:
    raise SystemExit("Android MainActivity manifest declaration is missing.")
main_activity_node.set("{" + ANDROID_NS + "}theme", "@style/AppTheme.NoActionBarLaunch")
application_index = list(manifest_root).index(application_node)
if not any(item.get(android_name) == "android.permission.RECORD_AUDIO" for item in manifest_root.findall("uses-permission")):
    manifest_root.insert(application_index, ET.Element("uses-permission", {android_name: "android.permission.RECORD_AUDIO"}))
    application_index += 1
if not any(item.get(android_name) == "android.permission.POST_NOTIFICATIONS" for item in manifest_root.findall("uses-permission")):
    manifest_root.insert(application_index, ET.Element("uses-permission", {android_name: "android.permission.POST_NOTIFICATIONS"}))
    application_index += 1
# JobScheduler's network connectivity constraint requires this normal permission.
if not any(item.get(android_name) == "android.permission.ACCESS_NETWORK_STATE" for item in manifest_root.findall("uses-permission")):
    manifest_root.insert(application_index, ET.Element("uses-permission", {android_name: "android.permission.ACCESS_NETWORK_STATE"}))
    application_index += 1
# Approximate location is sufficient for one-time, on-device nearby sorting.
# Do not request precise or background location: enableHighAccuracy is false,
# the request starts only after an explicit user tap, and no coordinate is uploaded.
for item in list(manifest_root.findall("uses-permission")):
    if item.get(android_name) == "android.permission.ACCESS_FINE_LOCATION":
        manifest_root.remove(item)
for item in list(manifest_root.findall("uses-permission-sdk-23")):
    if item.get(android_name) == "android.permission.ACCESS_FINE_LOCATION":
        manifest_root.remove(item)
if not any(item.get(android_name) == "android.permission.ACCESS_COARSE_LOCATION" for item in manifest_root.findall("uses-permission")):
    manifest_root.insert(application_index, ET.Element("uses-permission", {android_name: "android.permission.ACCESS_COARSE_LOCATION"}))
    application_index += 1

# Location permissions must not force Play filtering on devices without GPS/location hardware.
android_required = "{" + ANDROID_NS + "}required"
for feature_name in (
    "android.hardware.location",
    "android.hardware.location.gps",
    "android.hardware.location.network",
):
    feature = next(
        (item for item in manifest_root.findall("uses-feature") if item.get(android_name) == feature_name),
        None,
    )
    if feature is None:
        manifest_root.insert(application_index, ET.Element("uses-feature", {
            android_name: feature_name,
            android_required: "false",
        }))
        application_index += 1
    else:
        feature.set(android_required, "false")

if not any(item.get(android_name) == "android.permission.RECEIVE_BOOT_COMPLETED" for item in manifest_root.findall("uses-permission")):
    manifest_root.insert(application_index, ET.Element("uses-permission", {android_name: "android.permission.RECEIVE_BOOT_COMPLETED"}))
    application_index += 1
if not any(item.get(android_name) == "android.hardware.microphone" for item in manifest_root.findall("uses-feature")):
    manifest_root.insert(application_index, ET.Element("uses-feature", {android_name: "android.hardware.microphone", "{" + ANDROID_NS + "}required": "false"}))
    application_index += 1
queries = manifest_root.find("queries")
if queries is None:
    queries = ET.Element("queries")
    manifest_root.insert(application_index, queries)
recognition_query = False
tts_check_query = False
for query_intent in queries.findall("intent"):
    action = query_intent.find("action")
    if action is None:
        continue
    action_name = action.get(android_name)
    if action_name == "android.speech.RecognitionService":
        recognition_query = True
    elif action_name == "android.speech.tts.engine.CHECK_TTS_DATA":
        tts_check_query = True
if not recognition_query:
    query_intent = ET.SubElement(queries, "intent")
    ET.SubElement(query_intent, "action", {android_name: "android.speech.RecognitionService"})
if not tts_check_query:
    query_intent = ET.SubElement(queries, "intent")
    ET.SubElement(query_intent, "action", {android_name: "android.speech.tts.engine.CHECK_TTS_DATA"})
application = manifest_root.find("application")
if application is not None:
    application.set("{" + ANDROID_NS + "}label", "@string/app_name")
    # Keep local school records and encrypted account state out of Android cloud backup.
    application.set("{" + ANDROID_NS + "}allowBackup", "false")
if not any(item.get(android_name) == ".HubaishUpdatesJobService" for item in application_node.findall("service")):
    ET.SubElement(application_node, "service", {
        android_name: ".HubaishUpdatesJobService",
        "{" + ANDROID_NS + "}permission": "android.permission.BIND_JOB_SERVICE",
        "{" + ANDROID_NS + "}exported": "false"
    })
tree.write(manifest, encoding="utf-8", xml_declaration=True)
exported_attr = "{" + ANDROID_NS + "}exported"
for component_tag in ("service", "receiver"):
    for component in application_node.findall(component_tag):
        component.set(exported_attr, "false")
tree.write(manifest, encoding="utf-8", xml_declaration=True)
print("Android app label, system bars, RECORD_AUDIO, POST_NOTIFICATIONS and RECEIVE_BOOT_COMPLETED permissions, native notification bridge, channel and persistent 15-minute update job configured.")

# Silence Capacitor's default native-bridge log forwarding in release builds.
# App-level diagnostics remain available through the dedicated development tools.
native_bridge_path = Path("node_modules/@capacitor/android/capacitor/src/main/assets/native-bridge.js")
if not native_bridge_path.is_file():
    raise SystemExit("Capacitor native-bridge.js dependency source is missing; install the app dependencies before Android generation.")
native_bridge_source = native_bridge_path.read_text(encoding="utf-8")
if "win.console.log(msg);" in native_bridge_source:
    native_bridge_source = native_bridge_source.replace("win.console.log(msg);", "void msg;")
elif "win.console.log(msg);" not in native_bridge_source and "void msg;" not in native_bridge_source:
    raise SystemExit("Expected Capacitor log-forwarding statement was not found; inspect the dependency update.")
native_bridge_path.write_text(native_bridge_source, encoding="utf-8")
if "win.console.log(msg);" in native_bridge_path.read_text(encoding="utf-8"):
    raise SystemExit("Capacitor native log forwarding remains in release assets.")