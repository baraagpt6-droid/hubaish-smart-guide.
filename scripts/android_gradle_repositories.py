#!/usr/bin/env python3
"""Add Google's Maven Central mirror before every generated Gradle fallback."""

from pathlib import Path
import os
import re

MAVEN_CENTRAL_MIRROR = "https://maven-central.storage-download.googleapis.com/maven2/"
MAVEN_CENTRAL_LINE = re.compile(
    r"^([ \t]*)mavenCentral[ \t]*\([ \t]*\)([ \t]*(?://[^\r\n]*)?)(\r?\n|$)",
    re.MULTILINE,
)
SKIP_DIRECTORY_NAMES = {".git", ".gradle", "build", "node_modules"}


def _gradle_files(android_dir: Path):
    for current, directories, files in os.walk(android_dir):
        directories[:] = sorted(name for name in directories if name not in SKIP_DIRECTORY_NAMES)
        current_path = Path(current)
        for filename in sorted(files):
            if filename.endswith((".gradle", ".gradle.kts")):
                yield current_path / filename


def ensure_maven_central_mirror(android_dir: Path):
    """Ensure the mirror immediately precedes each Maven Central fallback.

    The transformation is idempotent and covers Groovy and Kotlin Gradle
    scripts, including pluginManagement/buildscript repositories.
    """
    android_dir = Path(android_dir)
    if not android_dir.is_dir():
        raise RuntimeError(f"Generated Android project directory is missing: {android_dir}")

    declaration_count = 0
    inserted_count = 0
    modified_files = 0

    for gradle_file in _gradle_files(android_dir):
        source = gradle_file.read_text(encoding="utf-8")
        file_insertions = 0

        def add_mirror(match):
            nonlocal file_insertions, declaration_count
            declaration_count += 1
            prefix = source[:match.start()]
            previous_line = prefix.splitlines()[-1] if prefix.splitlines() else ""
            if "maven {" in previous_line and MAVEN_CENTRAL_MIRROR in previous_line:
                return match.group(0)

            file_insertions += 1
            indent = match.group(1)
            newline = match.group(3)
            mirror_line = indent + 'maven { url = uri("' + MAVEN_CENTRAL_MIRROR + '") }'
            return mirror_line + newline + match.group(0)

        updated = MAVEN_CENTRAL_LINE.sub(add_mirror, source)
        if updated != source:
            gradle_file.write_text(updated, encoding="utf-8", newline="")
            inserted_count += file_insertions
            modified_files += 1

    if declaration_count == 0:
        raise RuntimeError("No mavenCentral() fallback was found in generated Gradle scripts.")

    for gradle_file in _gradle_files(android_dir):
        lines = gradle_file.read_text(encoding="utf-8").splitlines()
        for index, line in enumerate(lines):
            if re.match(r"^[ \t]*mavenCentral[ \t]*\([ \t]*\)", line):
                if index == 0 or MAVEN_CENTRAL_MIRROR not in lines[index - 1]:
                    raise RuntimeError(
                        f"Maven mirror is not immediately before mavenCentral() in {gradle_file}:{index + 1}"
                    )

    return {
        "declarations": declaration_count,
        "inserted": inserted_count,
        "modified_files": modified_files,
    }

def _installed_capacitor_android_roots(project_root: Path):
    """Return installed Capacitor plugin Android source trees, if present."""
    node_modules = Path(project_root) / "node_modules"
    roots = []
    for scope in ("@capacitor", "@capacitor-community"):
        scope_dir = node_modules / scope
        if not scope_dir.is_dir():
            continue
        for package_dir in sorted(scope_dir.iterdir()):
            if not package_dir.is_dir():
                continue
            android_source = package_dir / "android"
            if android_source.is_dir():
                gradle_files = [
                    path for path in android_source.rglob("*")
                    if path.is_file() and path.suffix in {".gradle", ".kts"}
                ]
                if any("mavenCentral()" in path.read_text(encoding="utf-8") for path in gradle_files):
                    roots.append(android_source)
    return roots


def ensure_android_gradle_mirrors(android_dir: Path, capacitor_android_dir: Path):
    """Patch generated Android files and every installed Capacitor Android module.

    The generated shell may contain Cordova Gradle projects and each installed
    Capacitor plugin may declare its own buildscript and project repositories.
    A mirror only in the root Gradle project is insufficient because Gradle
    resolves each subproject's dependencies against that subproject's ordered
    repositories. Scan the complete generated Android tree plus the Capacitor
    Android source and all installed Capacitor Android plugin projects.
    """
    roots = [Path(android_dir), Path(capacitor_android_dir)]
    roots.extend(_installed_capacitor_android_roots(Path(android_dir).parent))
    unique_roots = []
    seen = set()
    for root in roots:
        resolved = root.resolve()
        if resolved not in seen:
            seen.add(resolved)
            unique_roots.append(root)

    results = [ensure_maven_central_mirror(root) for root in unique_roots]
    return {
        "declarations": sum(item["declarations"] for item in results),
        "inserted": sum(item["inserted"] for item in results),
        "modified_files": sum(item["modified_files"] for item in results),
        "roots_scanned": len(unique_roots),
    }


def main():
    import argparse

    parser = argparse.ArgumentParser(
        description="Add the free Google-hosted Maven Central mirror before generated Gradle Maven Central fallbacks."
    )
    parser.add_argument(
        "android_dir",
        nargs="?",
        default="android",
        help="Generated Android project directory (default: android).",
    )
    parser.add_argument(
        "capacitor_android_dir",
        nargs="?",
        default="node_modules/@capacitor/android/capacitor",
        help="Capacitor Android source directory (default: node_modules/@capacitor/android/capacitor).",
    )
    args = parser.parse_args()
    result = ensure_android_gradle_mirrors(
        Path(args.android_dir),
        Path(args.capacitor_android_dir),
    )
    print(
        "PASS: Maven Central mirror configured "
        f"({result['declarations']} declarations, "
        f"{result['inserted']} insertions, "
        f"{result['modified_files']} files changed)."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
