#!/usr/bin/env python3
"""Verify Capacitor copied the canonical web app into generated Android assets."""

from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
SOURCE_ROOT = ROOT / "www"
ANDROID_PUBLIC = ROOT / "android" / "app" / "src" / "main" / "assets" / "public"

REQUIRED_ASSETS = (
    "index.html", "app.js", "catalog.js", "features.js", "gallery.js",
    "knowledge.js", "notifications.js", "community.js", "jobs.js", "market.js",
    "life-tools.js", "library.js", "reliefweb.js", "lifecycle.js", "splash.js", "github-cms.js",
    "styles.css", "flagship.css", "life-hub.css", "market.css", "services.css",
    "community.css", "life-tools.css", "library.css", "district-atlas.css", "live-app-content.css", "live-app-config.js", "sw.js",
    "assets/app.js", "assets/catalog.js", "assets/features.js", "assets/styles.css",
    "assets/district-atlas.js", "assets/district-atlas.css",
    "assets/services.js", "assets/services.css", "smart-win-win-hub.js", "smart-win-win-hub.css", "assets/smart-win-win-hub.js", "assets/smart-win-win-hub.css",
    "ux-polish.js", "ux-polish.css", "assets/ux-polish.js", "assets/ux-polish.css",
    "data/live-content.json", "data/heritage-knowledge.json",
    "data/geography-review.json", "data/district-profile.json", "data/app-config.default.json",
    "data/services.json", "data/hubaish-boundaries.geojson",
    "assets/images/library/book-memory-of-clouds.webp", "assets/images/library/book-atlas-22.webp", "assets/images/library/book-coffee-terraces.webp", "assets/images/library/author-sadeq-alnahi.webp",
)


def main() -> int:
    if not ANDROID_PUBLIC.is_dir():
        print(f"Generated Capacitor web directory is missing: {ANDROID_PUBLIC}", file=sys.stderr)
        return 1

    failures = []
    for relative in REQUIRED_ASSETS:
        source = SOURCE_ROOT / relative
        generated = ANDROID_PUBLIC / relative
        if not source.is_file():
            failures.append(f"source file missing: www/{relative}")
        elif not generated.is_file():
            failures.append(f"generated Android asset missing: {generated.relative_to(ROOT)}")
        elif source.read_bytes() != generated.read_bytes():
            failures.append(f"generated Android asset differs from www/{relative}")

    if failures:
        for failure in failures:
            print(f"FAIL: {failure}", file=sys.stderr)
        return 1

    print(f"PASS: {len(REQUIRED_ASSETS)} canonical web assets match the generated Android Capacitor bundle.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
