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

def ensure_android_gradle_mirrors(android_dir: Path, capacitor_android_dir: Path):
    """Patch both the generated Android shell and Capacitor's source project.

    Capacitor's Android library is included from node_modules and is outside
    the generated android/ tree. Its own buildscript repositories resolve AGP
    transitive dependencies, so it needs the same Maven Central mirror.
    """
    generated = ensure_maven_central_mirror(android_dir)
    capacitor = ensure_maven_central_mirror(capacitor_android_dir)
    return {
        "declarations": generated["declarations"] + capacitor["declarations"],
        "inserted": generated["inserted"] + capacitor["inserted"],
        "modified_files": generated["modified_files"] + capacitor["modified_files"],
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
