#!/usr/bin/env python3
import os
import re
from pathlib import Path

from android_gradle_repositories import ensure_android_gradle_mirrors

gradle = Path("android/app/build.gradle")
if not gradle.is_file():
    raise SystemExit("Generated android/app/build.gradle was not found.")

# Use the same repository patch as the non-release Android verification build.
android_dir = Path("android")
mirror_result = ensure_android_gradle_mirrors(
    android_dir,
    Path("node_modules/@capacitor/android/capacitor"),
)
print(
    "Android Gradle repositories: "
    f"{mirror_result['inserted']} mirror(s) inserted across "
    f"{mirror_result['modified_files']} file(s); Maven Central retained as fallback."
)
source = gradle.read_text(encoding="utf-8")
version_code = os.environ.get("ANDROID_VERSION_CODE", "").strip()
version_name = os.environ.get("ANDROID_VERSION_NAME", "").strip()
keystore_path = os.environ.get("ANDROID_KEYSTORE_PATH", "").strip()

if not version_code.isdigit() or int(version_code) <= 0:
    raise SystemExit("ANDROID_VERSION_CODE must be a positive integer.")
if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version_name):
    raise SystemExit("ANDROID_VERSION_NAME must be x.y.z.")
if not keystore_path:
    raise SystemExit("ANDROID_KEYSTORE_PATH is missing.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "build_only_production_435":
    if version_code != "435" or version_name != "1.0.417":
        raise SystemExit("The artifact-only Production build is locked to versionCode 435 and versionName 1.0.417.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "build_only_production_436":
    if version_code != "436" or version_name != "1.0.418":
        raise SystemExit("The artifact-only Production build is locked to versionCode 436 and versionName 1.0.418.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "build_only_production_438":
    if version_code != "438" or version_name != "1.0.420":
        raise SystemExit("The artifact-only Production build is locked to versionCode 438 and versionName 1.0.420.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "build_only_production_439":
    if version_code != "439" or version_name != "1.0.421":
        raise SystemExit("The artifact-only Production build is locked to versionCode 439 and versionName 1.0.421.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "build_only_production_440":
    if version_code != "440" or version_name != "1.0.422":
        raise SystemExit("The artifact-only Production build is locked to versionCode 440 and versionName 1.0.422.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "build_only_production_441":
    if version_code != "441" or version_name != "1.0.423":
        raise SystemExit("The artifact-only Production build is locked to versionCode 441 and versionName 1.0.423.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "build_only_production_443":
    if version_code != "443" or version_name != "1.0.425":
        raise SystemExit("The artifact-only Production build is locked to versionCode 443 and versionName 1.0.425.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "build_only_production_444":
    if version_code != "444" or version_name != "1.0.426":
        raise SystemExit("The artifact-only Production build is locked to versionCode 444 and versionName 1.0.426.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "build_only_production_445":
    if version_code != "445" or version_name != "1.0.427":
        raise SystemExit("The artifact-only Production build is locked to versionCode 445 and versionName 1.0.427.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "build_only_production_446":
    if version_code != "446" or version_name != "1.0.428":
        raise SystemExit("The artifact-only Production build is locked to versionCode 446 and versionName 1.0.428.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "publish_427_release":
    if version_code != "427" or version_name != "1.0.409":
        raise SystemExit("The authorized 427 build is locked to versionCode 427 and versionName 1.0.409.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "publish_428_release":
    if version_code != "428" or version_name != "1.0.410":
        raise SystemExit("The authorized 428 build is locked to versionCode 428 and versionName 1.0.410.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "publish_429_release":
    if version_code != "429" or version_name != "1.0.411":
        raise SystemExit("The authorized 429 build is locked to versionCode 429 and versionName 1.0.411.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "publish_430_release":
    if version_code != "430" or version_name != "1.0.412":
        raise SystemExit("The authorized 430 build is locked to versionCode 430 and versionName 1.0.412.")
if os.environ.get("PLAY_RELEASE_MODE", "").strip() == "preview_draft":
    if version_name == "1.0.413" and version_code != "431":
        raise SystemExit("The 1.0.413 preview build is locked to versionCode 431.")
    if version_code == "431" and version_name != "1.0.413":
        raise SystemExit("The 431 preview build is locked to versionName 1.0.413.")
    if version_name == "1.0.414" and version_code != "432":
        raise SystemExit("The 1.0.414 preview build is locked to versionCode 432.")
    if version_code == "432" and version_name != "1.0.414":
        raise SystemExit("The 432 preview build is locked to versionName 1.0.414.")
    if version_name == "1.0.415" and version_code != "433":
        raise SystemExit("The 1.0.415 preview build is locked to versionCode 433.")
    if version_code == "433" and version_name != "1.0.415":
        raise SystemExit("The 433 preview build is locked to versionName 1.0.415.")
    if version_name == "1.0.416" and version_code != "434":
        raise SystemExit("The 1.0.416 preview build is locked to versionCode 434.")
    if version_code == "434" and version_name != "1.0.416":
        raise SystemExit("The 434 preview build is locked to versionName 1.0.416.")
    if version_name == "1.0.417" and version_code != "435":
        raise SystemExit("The 1.0.417 preview build is locked to versionCode 435.")
    if version_code == "435" and version_name != "1.0.417":
        raise SystemExit("The 435 preview build is locked to versionName 1.0.417.")

source, code_count = re.subn(
    r"(?m)^(\s*versionCode\s*(?:=\s*)?).+$",
    lambda match: match.group(1) + version_code,
    source,
    count=1,
)
source, name_count = re.subn(
    r'(?m)^(\s*versionName\s*(?:=\s*)?).+$',
    lambda match: match.group(1) + '"' + version_name + '"',
    source,
    count=1,
)
if code_count != 1 or name_count != 1:
    raise SystemExit("Could not safely set Android versionCode/versionName.")

if "signingConfigs {" in source:
    raise SystemExit("Unexpected existing signingConfigs block; refusing to overwrite it.")

signing = """
    signingConfigs {
        hubaishPlayRelease {
            storeFile file(System.getenv("ANDROID_KEYSTORE_PATH"))
            storeType "JKS"
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias System.getenv("KEY_ALIAS")
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
"""
source = source.replace("android {", "android {\n" + signing, 1)

release_block = re.search(r"(?s)(buildTypes\s*\{\s*release\s*\{)", source)
if release_block:
    insert_at = release_block.end()
    source = source[:insert_at] + "\n            signingConfig signingConfigs.hubaishPlayRelease" + source[insert_at:]
else:
    source = source.replace(
        "android {",
        "android {\n    buildTypes { release { signingConfig signingConfigs.hubaishPlayRelease } }",
        1,
    )

gradle.write_text(source, encoding="utf-8")
print(f"Configured signed Play bundle: versionCode={version_code}, versionName={version_name}")