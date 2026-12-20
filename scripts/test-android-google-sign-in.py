from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from android_google_sign_in import JAVA_SOURCE


def main() -> None:
    required = (
        "CredentialManager.create(activity)",
        "private boolean isTrustedOrigin()",
        '"https".equalsIgnoreCase(uri.getScheme())',
        '"localhost".equalsIgnoreCase(uri.getHost())',
        "GetGoogleIdOption",
        ".setFilterByAuthorizedAccounts(false)",
        ".setServerClientId(serverClientId)",
        "GoogleIdTokenCredential.createFrom(custom.getData())",
        "TYPE_GOOGLE_ID_TOKEN_CREDENTIAL",
        "credentialManager.getCredentialAsync(",
        '"NO_CREDENTIAL"',
        '"USER_CANCELED"',
        "CancellationSignal",
        "cancel(String requestId)",
        "activeRequestId",
        "private synchronized boolean clearActiveRequest(String requestId)",
        "if (!isActiveRequest(requestId)) return;",
        "requestId.matches",
        "new JSONObject()",
        "payload.toString()",
        "webView.evaluateJavascript(script, null)",
    )
    missing = [item for item in required if item not in JAVA_SOURCE]
    if missing:
        raise SystemExit("Android Google sign-in bridge is incomplete: " + ", ".join(missing))
    if "Log." in JAVA_SOURCE and any(item in JAVA_SOURCE for item in ("idToken", "serverClientId")):
        raise SystemExit("Google tokens and client identifiers must never be logged.")
    if "ContextCompat.getMainExecutor(activity)" not in JAVA_SOURCE:
        raise SystemExit("Credential Manager must use the Android UI executor.")
    if "&& isTrustedOrigin()" not in JAVA_SOURCE:
        raise SystemExit("Credential results must only be delivered to the trusted bundled origin.")

    sign_in_start = JAVA_SOURCE.index("public void signIn(")
    trusted_origin_start = JAVA_SOURCE.index("private boolean isTrustedOrigin()")
    sign_in_method = JAVA_SOURCE[sign_in_start:trusted_origin_start]
    ui_dispatch = sign_in_method.find("activity.runOnUiThread(() -> {")
    trusted_check = sign_in_method.find("if (!isTrustedOrigin())")
    credential_request = sign_in_method.find("beginSignIn(requestId, serverClientId)")
    if "webView.getUrl()" in sign_in_method or trusted_check < 0:
        raise SystemExit("The WebView trusted-origin check must be performed on the UI thread.")
    if ui_dispatch < 0 or not (ui_dispatch < trusted_check < credential_request):
        raise SystemExit("Google sign-in must dispatch to the UI thread before checking WebView origin or opening Credential Manager.")

    require_generated = "--require-generated" in sys.argv
    generated_root = ROOT / "android" / "app" / "src" / "main" / "java"
    bridge_path = generated_root / "com" / "hubaish" / "guide" / "HubaishGoogleSignInBridge.java"
    if require_generated or bridge_path.exists():
        if not bridge_path.is_file() or bridge_path.read_text(encoding="utf-8") != JAVA_SOURCE:
            raise SystemExit("Generated Android Google sign-in bridge differs from its tracked source generator.")
        main_activity = next(generated_root.rglob("MainActivity.java"), None)
        if main_activity is None:
            raise SystemExit("Generated Android MainActivity is missing.")
        activity_source = main_activity.read_text(encoding="utf-8")
        if activity_source.count('webView.addJavascriptInterface(hubaishGoogleSignInBridge, "HubaishGoogleSignIn")') != 1:
            raise SystemExit("Generated MainActivity must register the Google sign-in bridge exactly once.")
        if activity_source.count("private HubaishGoogleSignInBridge hubaishGoogleSignInBridge;") != 1:
            raise SystemExit("Generated MainActivity must declare the Google sign-in bridge exactly once.")
        gradle_path = ROOT / "android" / "app" / "build.gradle"
        gradle = gradle_path.read_text(encoding="utf-8") if gradle_path.is_file() else ""
        dependencies = (
            'implementation "androidx.credentials:credentials:1.6.0"',
            'implementation "androidx.credentials:credentials-play-services-auth:1.6.0"',
            'implementation "com.google.android.libraries.identity.googleid:googleid:1.2.1"',
        )
        for dependency in dependencies:
            if gradle.count(dependency) != 1:
                raise SystemExit("Generated Gradle dependencies must contain exactly one copy of: " + dependency)

    print("Android Google sign-in tests passed: Credential Manager, trusted origin, ID token parsing, cancellation and secret-safe bridge.")


if __name__ == "__main__":
    main()