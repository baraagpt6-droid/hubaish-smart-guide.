from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

from android_debug_csp import patch_android_app_gradle_source


def main() -> None:
    index = (ROOT / "www" / "index.html").read_text(encoding="utf-8")
    patcher = (ROOT / "scripts" / "patch-android-config.py").read_text(encoding="utf-8")
    source = """apply plugin: 'com.android.application'
dependencies {
}
apply from: 'capacitor.build.gradle'
try {
    // release configuration stays untouched
}
"""
    patched = patch_android_app_gradle_source(source)
    assert patched.count("http://localhost:8787") == 2
    assert 'name == "mergeDebugAssets"' in patched
    assert "intermediates/assets/debug/mergeDebugAssets/public/index.html" in patched
    assert "mergeReleaseAssets" not in patched
    assert "intermediates/assets/release/" not in patched
    assert patch_android_app_gradle_source(patched) == patched, "Patching must be idempotent."
    assert "patch_android_app_gradle_source(gradle_source)" in patcher
    assert "http://localhost:8787" not in index, "The shared web CSP must not allow the local debug Worker."
    try:
        patch_android_app_gradle_source("apply plugin: 'com.android.application'\\n")
    except ValueError:
        pass
    else:
        raise AssertionError("The patcher must fail closed when its Gradle anchor is absent.")
    print("Android Debug CSP tests passed: the tracked Android generator adds local Worker access only to Debug assets; the web CSP and Release remain unchanged.")


if __name__ == "__main__":
    main()
