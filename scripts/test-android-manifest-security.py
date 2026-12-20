from pathlib import Path
import xml.etree.ElementTree as ET
import sys

manifest_path = Path("android/app/src/main/AndroidManifest.xml")
if not manifest_path.is_file():
    raise SystemExit(f"Android manifest not found: {manifest_path}")

root = ET.parse(manifest_path).getroot()
ns = "{http://schemas.android.com/apk/res/android}"
application = root.find("application")
if application is None:
    raise SystemExit("Manifest has no application element.")

issues = []
if application.get(ns + "allowBackup") != "false":
    issues.append("android:allowBackup must be false")
if application.get(ns + "debuggable") == "true":
    issues.append("android:debuggable must not be true")
if application.get(ns + "usesCleartextTraffic") == "true":
    issues.append("android:usesCleartextTraffic must not be true")

components = {}
for tag in ("activity", "service", "receiver", "provider"):
    for item in application.findall(tag):
        components[(tag, item.get(ns + "name", ""))] = item

main = components.get(("activity", ".MainActivity"))
provider = components.get(("provider", "androidx.core.content.FileProvider"))
job = components.get(("service", ".HubaishUpdatesJobService"))
if main is None or main.get(ns + "exported") != "true":
    issues.append("MainActivity must remain explicitly exported as the launcher")
if main is not None and main.get(ns + "theme") != "@style/AppTheme.NoActionBarLaunch":
    issues.append("MainActivity must use the AndroidX SplashScreen launch theme to inflate splash layout dimensions safely")
if provider is None or provider.get(ns + "exported") != "false":
    issues.append("FileProvider must remain non-exported")
if job is None or job.get(ns + "exported") != "false":
    issues.append("HubaishUpdatesJobService must remain non-exported")

permissions = {item.get(ns + "name") for item in root.findall("uses-permission")}
for permission in (
    "android.permission.INTERNET",
    "android.permission.ACCESS_NETWORK_STATE",
    "android.permission.RECORD_AUDIO",
    "android.permission.POST_NOTIFICATIONS",
    "android.permission.RECEIVE_BOOT_COMPLETED",
    "android.permission.ACCESS_COARSE_LOCATION",
):
    if permission not in permissions:
        issues.append(f"Required permission declaration missing: {permission}")

if "android.permission.ACCESS_FINE_LOCATION" in permissions:
    issues.append("Precise location permission must not be requested; nearby sorting uses approximate location only")
if "android.permission.ACCESS_BACKGROUND_LOCATION" in permissions:
    issues.append("Background location permission must not be requested")

if issues:
    print("Android manifest security check failed:")
    for issue in issues:
        print(" - " + issue)
    sys.exit(1)

print(
    "Android manifest security check passed: backup disabled, no debuggable/cleartext "
    "override, exported components constrained, six expected permissions present, coarse location only."
)
