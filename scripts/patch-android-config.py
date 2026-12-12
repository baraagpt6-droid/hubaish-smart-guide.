#!/usr/bin/env python3
from pathlib import Path
import re

from android_gradle_repositories import ensure_android_gradle_mirrors
import xml.etree.ElementTree as ET

ANDROID_NS = "http://schemas.android.com/apk/res/android"
ET.register_namespace("android", ANDROID_NS)
ROOT = Path("android/app/src/main")
if not ROOT.exists():
    raise SystemExit("Capacitor Android project was not generated.")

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

# Use transparent system bars with icon contrast; edge-to-edge is managed by WindowCompat.
style_files = list((ROOT / "res").glob("values*/styles.xml"))
if not style_files:
    raise SystemExit("Android styles.xml files were not generated.")
system_items = {
    "android:windowLightStatusBar": "false",
    "android:windowLightNavigationBar": "false",
    "android:windowSplashScreenBackground": "#081C15",
    "android:windowBackground": "#081C15",
}
legacy_system_bar_items = ("android:statusBarColor", "android:navigationBarColor")
for path in style_files:
    tree = ET.parse(path)
    resources = tree.getroot()
    for style in resources.findall("style"):
        if "NoActionBar" not in style.get("name", "") and style.get("name") != "AppTheme":
            continue
        for item in list(style.findall("item")):
            if item.get("name") in legacy_system_bar_items:
                style.remove(item)
        for name, value in system_items.items():
            item = next((x for x in style.findall("item") if x.get("name") == name), None)
            if item is None:
                item = ET.SubElement(style, "item", {"name": name})
            item.text = value
    tree.write(path, encoding="utf-8", xml_declaration=True)

# Enable edge-to-edge before Capacitor creates the WebView content.
main_activity = next(iter((ROOT / "java").rglob("MainActivity.java")), None)
if main_activity is None:
    raise SystemExit("Capacitor MainActivity.java was not generated.")
source = main_activity.read_text(encoding="utf-8")
source = source.replace("import android.graphics.Color;\n", "")
for import_line in (
    "import android.util.Log;\n",
    "import android.webkit.WebView;\n",
    "import android.webkit.RenderProcessGoneDetail;\n",
    "import com.getcapacitor.WebViewListener;\n",
    "import android.os.Bundle;\n",
    "import android.content.Intent;\n",
    "import androidx.core.view.WindowCompat;\n",
    "import androidx.core.view.WindowInsetsControllerCompat;\n",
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
        WindowCompat.enableEdgeToEdge(getWindow());
        super.onCreate(savedInstanceState);
        WindowInsetsControllerCompat insetsController =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        insetsController.setAppearanceLightStatusBars(false);
        insetsController.setAppearanceLightNavigationBars(false);
    }
"""
on_create_pattern = re.compile(
    r"(?ms)^\s*@Override\s+public\s+void\s+onCreate\s*\(Bundle\s+savedInstanceState\)\s*\{.*?^\s*\}"
)
if on_create_pattern.search(source):
    source = on_create_pattern.sub(method.strip(), source, count=1)
else:
    class_match = re.search(r"(public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*\{)", source)
    if not class_match:
        raise SystemExit("Unable to locate MainActivity BridgeActivity declaration.")
    source = source[:class_match.end()] + "\n" + method + source[class_match.end():]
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

    public void requestPermissionIfNeeded() {
        activity.runOnUiThread(() -> {
            try {
                if (Build.VERSION.SDK_INT >= 33
                        && !preferences().getBoolean(REQUESTED, false)
                        && ContextCompat.checkSelfPermission(activity, Manifest.permission.POST_NOTIFICATIONS)
                            != PackageManager.PERMISSION_GRANTED) requestPermissionOnUiThread();
            } catch (Throwable t) {
                android.util.Log.e("HubaishNotify", "Initial notification permission request failed", t);
            }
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
        if (!permission.equals("granted")) {
            if (permission.equals("not-requested")) requestPermissionOnUiThread();
            return;
        }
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
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

public final class HubaishUpdatesJobService extends JobService {
    private static final int JOB_ID = 42815;
    private static final String API = "https://hubaish-cms.baraagpt6.workers.dev/api/updates";
    private static final String CHANNEL_ID = "hubaish_updates";
    private static final String PREFS = "hubaish_notification_permissions";
    private static final String KNOWN_KEY = "background_known_update_ids";
    private static final String NOTIFIED_KEY = "notified_update_ids";
    private static final String TARGET_EXTRA = "HUBAISH_NOTIFICATION_TARGET";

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
        Thread worker = new Thread(() -> {
            try { fetchAndNotify(); }
            catch (Throwable error) { android.util.Log.e("HubaishNotify", "Background update poll failed", error); }
            finally {
                try { jobFinished(params, false); }
                catch (Throwable error) { android.util.Log.e("HubaishNotify", "Could not finish background update job", error); }
            }
        }, "HubaishUpdatesBackgroundPoll");
        worker.start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) { return true; }

    private void fetchAndNotify() throws Exception {
        HttpURLConnection connection = (HttpURLConnection) new URL(API).openConnection();
        connection.setRequestMethod("GET");
        connection.setRequestProperty("Accept", "application/json");
        connection.setConnectTimeout(10000);
        connection.setReadTimeout(10000);
        connection.setUseCaches(false);
        String raw;
        try {
            int status = connection.getResponseCode();
            InputStream stream = status >= 200 && status < 300
                ? connection.getInputStream() : connection.getErrorStream();
            if (status != 200 || stream == null) return;
            StringBuilder body = new StringBuilder();
            try (BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
                String line;
                while ((line = reader.readLine()) != null) body.append(line);
            }
            raw = body.toString();
        } finally {
            connection.disconnect();
        }

        JSONArray items = new JSONObject(raw).optJSONArray("items");
        if (items == null) return;
        SharedPreferences preferences = getSharedPreferences(PREFS, Activity.MODE_PRIVATE);
        Set<String> known = new HashSet<>(preferences.getStringSet(KNOWN_KEY, Collections.emptySet()));
        Set<String> notified = new HashSet<>(preferences.getStringSet(NOTIFIED_KEY, Collections.emptySet()));
        if (!preferences.contains(KNOWN_KEY)) {
            for (int i = 0; i < items.length(); i++) {
                String id = items.optJSONObject(i) == null ? "" : items.optJSONObject(i).optString("id", "");
                if (!id.isEmpty()) known.add(id);
            }
            preferences.edit().putStringSet(KNOWN_KEY, known).apply();
            return;
        }

        int delivered = 0;
        for (int i = 0; i < items.length() && delivered < 3; i++) {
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
    @Override public void onStart() { super.onStart(); initializeHubaishNativeFeatures(); }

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
        try { if (hubaishNotificationBridge != null) hubaishNotificationBridge.requestPermissionIfNeeded(); }
        catch (Throwable t) { Log.e("HubaishNative", "Notification permission init error", t); }
        try { HubaishUpdatesJobService.schedule(this); }
        catch (Throwable t) { Log.e("HubaishNative", "Background update job scheduling error", t); }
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
    }
"""
    source = source[:close_index] + callback + source[close_index:]
main_activity.write_text(source, encoding="utf-8")

manifest = ROOT / "AndroidManifest.xml"
tree = ET.parse(manifest)
manifest_root = tree.getroot()
android_name = "{" + ANDROID_NS + "}name"
application_node = manifest_root.find("application")
if application_node is None:
    raise SystemExit("Android application node is missing.")
application_index = list(manifest_root).index(application_node)
if not any(item.get(android_name) == "android.permission.RECORD_AUDIO" for item in manifest_root.findall("uses-permission")):
    manifest_root.insert(application_index, ET.Element("uses-permission", {android_name: "android.permission.RECORD_AUDIO"}))
    application_index += 1
if not any(item.get(android_name) == "android.permission.POST_NOTIFICATIONS" for item in manifest_root.findall("uses-permission")):
    manifest_root.insert(application_index, ET.Element("uses-permission", {android_name: "android.permission.POST_NOTIFICATIONS"}))
    application_index += 1
# Location is requested at runtime only after the user taps "Sort by my location".
# Include both precision levels so Android can honour approximate or precise access.
if not any(item.get(android_name) == "android.permission.ACCESS_COARSE_LOCATION" for item in manifest_root.findall("uses-permission")):
    manifest_root.insert(application_index, ET.Element("uses-permission", {android_name: "android.permission.ACCESS_COARSE_LOCATION"}))
    application_index += 1
if not any(item.get(android_name) == "android.permission.ACCESS_FINE_LOCATION" for item in manifest_root.findall("uses-permission")):
    manifest_root.insert(application_index, ET.Element("uses-permission", {android_name: "android.permission.ACCESS_FINE_LOCATION"}))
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
for query_intent in queries.findall("intent"):
    action = query_intent.find("action")
    if action is not None and action.get(android_name) == "android.speech.RecognitionService":
        recognition_query = True
if not recognition_query:
    query_intent = ET.SubElement(queries, "intent")
    ET.SubElement(query_intent, "action", {android_name: "android.speech.RecognitionService"})
application = manifest_root.find("application")
if application is not None:
    application.set("{" + ANDROID_NS + "}label", "@string/app_name")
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

