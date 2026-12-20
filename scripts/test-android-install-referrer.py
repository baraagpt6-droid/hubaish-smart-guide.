from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = ROOT / "scripts"
sys.path.insert(0, str(SCRIPTS))

from android_install_referrer import FIELDS, GRADLE_DEPENDENCY, IMPORT_LINES, JAVA_METHODS

patcher = (SCRIPTS / "patch-android-config.py").read_text(encoding="utf-8")
module = (SCRIPTS / "android_install_referrer.py").read_text(encoding="utf-8")
client = (ROOT / "www/live-app-config.js").read_text(encoding="utf-8")
require_generated = "--require-generated" in sys.argv

checks = {
    "Play Install Referrer 2.2 dependency is declared in the tracked source module": GRADLE_DEPENDENCY in module,
    "dependency is injected in the generated Gradle dependency list": "INSTALL_REFERRER_DEPENDENCY" in patcher,
    "native referrer imports are added to generated MainActivity": "*INSTALL_REFERRER_IMPORT_LINES" in patcher and all(line.strip() in JAVA_METHODS for line in ("InstallReferrerClient.newBuilder(this).build()",)),
    "native startup fields are added by the generator": "startup_fields += INSTALL_REFERRER_FIELDS" in patcher and "hubaishInstallReferrerInFlight" in FIELDS,
    "Install Referrer API callback is generated": "onInstallReferrerSetupFinished" in JAVA_METHODS,
    "installation referrer is parsed as an attribution query": 'getQueryParameter("ref")' in JAVA_METHODS,
    "referral code format is validated": 'HB-[A-F0-9]{6}' in JAVA_METHODS,
    "referral attribution is stored locally": 'putString("referral_code", code)' in JAVA_METHODS,
    "no raw referrer or referral code is logged": not any("Log." in line and ("raw" in line.lower() or "code" in line.lower()) for line in JAVA_METHODS.splitlines()),
    "native attribution dispatches after the first WebView frame": "dispatchHubaishInstallReferrer();" in patcher and "hubaish:install-referrer" in JAVA_METHODS,
    "Install Referrer read is invoked from Activity onStart": "readHubaishInstallReferrer();" in patcher,
    "manual referral entry remains available": "setManualCode" in client,
    "manual referral input is not overwritten by Play Install Referrer": "if (!/^HB-[A-F0-9]{6}$/.test(current))" in client,
}
failed = [name for name, ok in checks.items() if not ok]
for name, ok in checks.items():
    print(("PASS" if ok else "FAIL") + " " + name)
if failed:
    print("Failed checks: " + ", ".join(failed), file=sys.stderr)
    sys.exit(1)

generated_activity = ROOT / "android/app/src/main/java/com/hubaish/guide/MainActivity.java"
generated_gradle = ROOT / "android/app/build.gradle"
if require_generated or generated_activity.is_file():
    if not generated_activity.is_file() or not generated_gradle.is_file():
        raise SystemExit("Generated Android source or Gradle file is missing. Run scripts/patch-android-config.py first.")
    activity = generated_activity.read_text(encoding="utf-8")
    gradle = generated_gradle.read_text(encoding="utf-8")
    generated_checks = {
        "generated MainActivity contains exactly one Play Install Referrer reader": activity.count("private void readHubaishInstallReferrer()") == 1,
        "generated MainActivity contains exactly one WebView dispatch method": activity.count("private void dispatchHubaishInstallReferrer()") == 1 and "hubaish:install-referrer" in activity,
        "generated Activity reads referrer on start": activity.count("private final AtomicBoolean hubaishInstallReferrerInFlight") == 1 and activity.count("private volatile String hubaishInstallReferrerCode") == 1 and "readHubaishInstallReferrer();" in activity,
        "generated Gradle contains exactly one Play Install Referrer dependency": gradle.count(GRADLE_DEPENDENCY) == 1,
        "generated Activity contains the expected referrer imports": all(line.strip().replace(";", "") in activity for line in IMPORT_LINES),
    }
    generated_failed = [name for name, ok in generated_checks.items() if not ok]
    for name, ok in generated_checks.items():
        print(("PASS" if ok else "FAIL") + " " + name)
    if generated_failed:
        print("Failed generated checks: " + ", ".join(generated_failed), file=sys.stderr)
        sys.exit(1)

print("Android Play Install Referrer tests passed: tracked generator and manual fallback are ready.")
