#!/usr/bin/env python3
"""Validate and submit approved bilingual Play Store images for review."""
from __future__ import annotations

import hashlib
import json
import os
from pathlib import Path
from typing import Any

import google.auth
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from PIL import Image

PACKAGE = "com.hubaish.guide"
SCOPE = "https://www.googleapis.com/auth/androidpublisher"
ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "play-store" / "assets"
REPORT_PATH = ROOT / "play-store-assets-upload-report.json"
EXPECTED_ICON_SHA256 = "C3E3CA33B7D6D4BC9DD4109ABEF6389616BDB42B2CD929F34D70501C8B54DBEB"
EXPECTED_NEXT_VERSION_CODE = 438
IMAGE_TYPES = ("icon", "featureGraphic", "phoneScreenshots")


def fail(message: str) -> None:
    raise SystemExit(message)


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest().upper()


def validate_png(path: Path, size: tuple[int, int], *, rgb_only: bool = False) -> dict[str, Any]:
    if not path.is_file():
        fail(f"Required store asset is missing: {path.relative_to(ROOT)}")
    with Image.open(path) as image:
        image.verify()
    with Image.open(path) as image:
        if image.format != "PNG":
            fail(f"Store asset is not PNG: {path.relative_to(ROOT)}")
        if image.size != size:
            fail(
                f"Invalid dimensions for {path.relative_to(ROOT)}: "
                f"expected {size}, received {image.size}"
            )
        if rgb_only and image.mode != "RGB":
            fail(
                f"Expected a full-opacity RGB PNG with no transparency: "
                f"{path.relative_to(ROOT)} (mode={image.mode})"
            )
    return {
        "file": path.relative_to(ROOT).as_posix(),
        "bytes": path.stat().st_size,
        "sha256": sha256(path),
        "dimensions": f"{size[0]}x{size[1]}",
    }


def validate_local_assets() -> dict[str, dict[str, list[dict[str, Any]]]]:
    root_icon = ASSETS / "icon-512.png"
    root_icon_meta = validate_png(root_icon, (512, 512), rgb_only=True)
    if root_icon_meta["sha256"] != EXPECTED_ICON_SHA256:
        fail(
            "The root Play Store icon does not match the approved official app icon "
            "(SHA-256 guard failed)."
        )

    result: dict[str, dict[str, list[dict[str, Any]]]] = {}
    for locale in ("ar", "en-US"):
        folder = ASSETS / locale
        icon = folder / "icon-512.png"
        feature = folder / "feature-graphic-1024x500.png"
        icon_meta = validate_png(icon, (512, 512), rgb_only=True)
        if icon_meta["sha256"] != root_icon_meta["sha256"]:
            fail(f"The {locale} Play Store icon differs from the approved official icon.")
        feature_meta = validate_png(feature, (1024, 500), rgb_only=True)

        screenshots = sorted(folder.glob("playstore-*.png"))
        if not 6 <= len(screenshots) <= 8:
            fail(
                f"{locale} must have 6–8 reviewed screenshots; "
                f"found {len(screenshots)}."
            )
        screenshot_meta = [
            validate_png(path, (864, 1728), rgb_only=True) for path in screenshots
        ]
        result[locale] = {
            "icon": [icon_meta],
            "featureGraphic": [feature_meta],
            "phoneScreenshots": screenshot_meta,
        }
    return result


def version_codes(releases: list[dict[str, Any]]) -> list[int]:
    codes: set[int] = set()
    for release in releases or []:
        for value in release.get("versionCodes") or []:
            try:
                code = int(value)
            except (TypeError, ValueError):
                continue
            if code > 0:
                codes.add(code)
    return sorted(codes)


def resolve_locale(available: list[str], prefix: str, preferred: str) -> str:
    if preferred in available:
        return preferred
    matches = sorted(
        item for item in available
        if item.casefold() == prefix.casefold()
        or item.casefold().startswith(prefix.casefold() + "-")
    )
    if len(matches) == 1:
        return matches[0]
    if not matches:
        fail(
            f"Google Play has no existing {prefix} store-listing locale. "
            f"Available locales: {available}"
        )
    fail(
        f"Google Play has multiple {prefix} listing locales; refusing to guess: {matches}"
    )


def image_count(service, edit_id: str, locale: str, image_type: str) -> int:
    response = (
        service.edits()
        .images()
        .list(
            packageName=PACKAGE,
            editId=edit_id,
            language=locale,
            imageType=image_type,
        )
        .execute()
    )
    return len(response.get("images") or [])


def write_report(report: dict[str, Any]) -> None:
    REPORT_PATH.write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + chr(10),
        encoding="utf-8",
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))


def main() -> None:
    apply_changes = os.environ.get("PLAY_STORE_ASSETS_APPLY", "false").strip().casefold() == "true"
    confirm_no_pending = (
        os.environ.get("PLAY_STORE_ASSETS_CONFIRM_NO_PENDING_CONSOLE_CHANGES", "false")
        .strip()
        .casefold()
        == "true"
    )
    if apply_changes and not confirm_no_pending:
        fail(
            "Google Play now sends an edit to review when it is committed. "
            "That commit also sends any other pending Console changes. "
            "Review Publishing overview first, then explicitly confirm that there "
            "are no unrelated pending changes before enabling the upload."
        )
    local_assets = validate_local_assets()

    credentials, _ = google.auth.default(scopes=[SCOPE])
    service = build("androidpublisher", "v3", credentials=credentials, cache_discovery=False)
    edit = service.edits().insert(packageName=PACKAGE, body={}).execute()
    edit_id = str(edit.get("id") or "")
    if not edit_id:
        fail("Google Play API created an inspection edit without an ID.")

    committed = False
    report: dict[str, Any] = {
        "packageName": PACKAGE,
        "readOnly": not apply_changes,
        "applyRequested": apply_changes,
        "reviewSubmissionRequested": False,
        "changesNotSentForReview": None,
        "officialIconSha256": EXPECTED_ICON_SHA256,
        "localAssets": local_assets,
    }

    try:
        listings = (
            service.edits()
            .listings()
            .list(packageName=PACKAGE, editId=edit_id)
            .execute()
            .get("listings")
            or []
        )
        available_locales = sorted(
            {str(item.get("language") or "").strip() for item in listings if item.get("language")}
        )
        if not available_locales:
            fail("Google Play returned no localized store listings; no assets were changed.")

        locale_map = {
            "ar": resolve_locale(available_locales, "ar", "ar"),
            "en-US": resolve_locale(available_locales, "en", "en-US"),
        }

        tracks_response = (
            service.edits()
            .tracks()
            .list(packageName=PACKAGE, editId=edit_id)
            .execute()
        )
        tracks = tracks_response.get("tracks") or []
        bundles_response = (
            service.edits()
            .bundles()
            .list(packageName=PACKAGE, editId=edit_id)
            .execute()
        )
        bundles = bundles_response.get("bundles") or []

        all_track_codes: set[int] = set()
        track_summary: list[dict[str, Any]] = []
        for track in tracks:
            rows = track.get("releases") or []
            codes = sorted(
                {
                    code
                    for release in rows
                    for code in version_codes([release])
                }
            )
            all_track_codes.update(codes)
            track_summary.append(
                {
                    "track": str(track.get("track") or ""),
                    "releaseStatuses": sorted(
                        {str(row.get("status") or "") for row in rows}
                    ),
                    "versionCodes": codes,
                }
            )

        bundle_codes: set[int] = set()
        for bundle in bundles:
            try:
                code = int(bundle.get("versionCode", 0))
            except (TypeError, ValueError):
                continue
            if code > 0:
                bundle_codes.add(code)

        all_seen_codes = all_track_codes | bundle_codes
        highest_seen = max(all_seen_codes, default=None)
        if EXPECTED_NEXT_VERSION_CODE in all_seen_codes:
            fail(
                f"VersionCode {EXPECTED_NEXT_VERSION_CODE} is already present in Play. "
                "Stop and resolve release numbering before any release upload."
            )
        if highest_seen is not None and highest_seen >= EXPECTED_NEXT_VERSION_CODE:
            fail(
                f"Highest Play versionCode is {highest_seen}; "
                f"candidate {EXPECTED_NEXT_VERSION_CODE} is no longer the next valid code."
            )

        current_images: dict[str, dict[str, int]] = {}
        for short_locale, play_locale in locale_map.items():
            current_images[play_locale] = {
                image_type: image_count(service, edit_id, play_locale, image_type)
                for image_type in IMAGE_TYPES
            }

        report.update(
            {
                "availableListingLocales": available_locales,
                "targetLocales": locale_map,
                "highestSeenVersionCode": highest_seen,
                "versionCode438AlreadyUsed": EXPECTED_NEXT_VERSION_CODE in all_seen_codes,
                "trackSummary": track_summary,
                "existingImageCounts": current_images,
                "plannedImageCounts": {
                    locale_map["ar"]: {
                        "icon": 1,
                        "featureGraphic": 1,
                        "phoneScreenshots": len(local_assets["ar"]["phoneScreenshots"]),
                    },
                    locale_map["en-US"]: {
                        "icon": 1,
                        "featureGraphic": 1,
                        "phoneScreenshots": len(local_assets["en-US"]["phoneScreenshots"]),
                    },
                },
            }
        )

        if not apply_changes:
            report["status"] = "dry_run_passed"
            write_report(report)
            return

        uploaded: dict[str, dict[str, list[dict[str, Any]]]] = {}
        for short_locale, play_locale in locale_map.items():
            uploaded[play_locale] = {}
            for image_type in IMAGE_TYPES:
                (
                    service.edits()
                    .images()
                    .deleteall(
                        packageName=PACKAGE,
                        editId=edit_id,
                        language=play_locale,
                        imageType=image_type,
                    )
                    .execute()
                )
                uploaded[play_locale][image_type] = []
                for asset in local_assets[short_locale][image_type]:
                    request = service.edits().images().upload(
                        packageName=PACKAGE,
                        editId=edit_id,
                        language=play_locale,
                        imageType=image_type,
                        media_body=MediaFileUpload(
                            str(ROOT / asset["file"]),
                            mimetype="image/png",
                            resumable=True,
                        ),
                    )
                    response = request.execute()
                    uploaded[play_locale][image_type].append(
                        {
                            "file": asset["file"],
                            "sha256Local": asset["sha256"],
                            "imageId": (response.get("image") or {}).get("id"),
                            "imageSha256Play": (response.get("image") or {}).get("sha256"),
                        }
                    )

        # Play commits listing-image edits straight into its review queue.
        # ERROR_IF_IN_REVIEW prevents cancelling an active Google review.
        # The API rejects changesNotSentForReview, so the only safe commit mode
        # is ERROR_IF_IN_REVIEW. This blocks replacement while another review
        # is active. No APK bundle, track or rollout is changed by this edit.
        commit = (
            service.edits()
            .commit(
                packageName=PACKAGE,
                editId=edit_id,
                changesInReviewBehavior="ERROR_IF_IN_REVIEW",
            )
            .execute()
        )
        committed = True
        report.update(
            {
                "status": "uploaded_and_submitted_for_store_listing_review",
                "changesNotSentForReview": False,
                "reviewSubmissionRequested": True,
                "reviewScope": "Store listing images only; no AAB, track or rollout changes.",
                "commitResponse": {
                    "expiryTimeSeconds": commit.get("expiryTimeSeconds"),
                    "id": commit.get("id"),
                },
                "uploadedImages": uploaded,
            }
        )
        write_report(report)
    except Exception as upload_error:
        report.update(
            {
                "status": "apply_failed",
                "reviewSubmissionRequested": False,
                "error": str(upload_error)[:1500],
            }
        )
        write_report(report)
        raise
    finally:
        if not committed:
            try:
                service.edits().delete(packageName=PACKAGE, editId=edit_id).execute()
                report["temporaryEditCleanedUp"] = True
                write_report(report)
            except Exception as cleanup_error:  # pragma: no cover
                report["temporaryEditCleanupError"] = str(cleanup_error)
                write_report(report)


if __name__ == "__main__":
    main()
