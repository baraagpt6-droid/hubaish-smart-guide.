#!/usr/bin/env python3
"""Read-only Google Play Production preflight for Hubaish 1.0.427 / 445."""
from __future__ import annotations

import json
import os
from urllib.parse import quote

import google.auth
from google.auth.transport.requests import AuthorizedSession

PACKAGE = "com.hubaish.guide"
REPOSITORY = "baraagpt6-droid/hubaish-smart-guide."
EXPECTED_REF = "refs/heads/main"
CANDIDATE_CODE = 445
CANDIDATE_NAME = "1.0.427"
PREVIOUS_PRODUCTION_CODE = 444
CLOSED_TRACK = "Hubaish Closed Test"
CLOSED_CODE = 430
SCOPE = "https://www.googleapis.com/auth/androidpublisher"
API_ROOT = "https://androidpublisher.googleapis.com/androidpublisher/v3"


def fail(message: str) -> None:
    raise SystemExit(message)


def version_codes(release: dict) -> list[int]:
    result = set()
    for raw in release.get("versionCodes") or []:
        try:
            code = int(raw)
        except (TypeError, ValueError):
            continue
        if code > 0:
            result.add(code)
    return sorted(result)


def only_track(tracks: list[dict], name: str) -> dict:
    matches = [
        item for item in tracks
        if str(item.get("track") or "").strip().casefold() == name.casefold()
    ]
    if len(matches) != 1:
        fail(f"Expected exactly one {name!r} track; found {len(matches)}.")
    return matches[0]


def validate_releases(releases: list[dict], code: int, track_name: str) -> None:
    target = [
        item for item in releases
        if str(item.get("status") or "").casefold() == "completed"
        and version_codes(item) == [code]
    ]
    if len(target) != 1:
        fail(f"{track_name} must have exactly one completed release {code}; found "
             f"{[{'status': x.get('status'), 'codes': version_codes(x)} for x in releases]}.")
    versioned = [item for item in releases if version_codes(item)]
    if len(versioned) != 1:
        fail(f"{track_name} has unexpected additional versioned releases.")
    if any(str(item.get("status") or "").casefold() in {"inprogress", "draft"}
           for item in releases if version_codes(item)):
        fail(f"{track_name} has a versioned draft or in-progress rollout.")


def main() -> None:
    if os.environ.get("GITHUB_REPOSITORY") != REPOSITORY:
        fail("Repository identity check failed.")
    if os.environ.get("GITHUB_REF") != EXPECTED_REF:
        fail("The 445 build preflight is restricted to main.")
    if os.environ.get("GITHUB_EVENT_NAME") != "workflow_dispatch":
        fail("The 445 build preflight requires a manual workflow_dispatch event.")
    if os.environ.get("ANDROID_VERSION_CODE") != str(CANDIDATE_CODE):
        fail("ANDROID_VERSION_CODE does not match the 445 candidate.")
    if os.environ.get("ANDROID_VERSION_NAME") != CANDIDATE_NAME:
        fail("ANDROID_VERSION_NAME does not match the 445 candidate.")

    credentials, _ = google.auth.default(scopes=[SCOPE])
    session = AuthorizedSession(credentials)
    app = quote(PACKAGE, safe="")
    edits_url = f"{API_ROOT}/applications/{app}/edits"
    created = session.post(edits_url, json={}, timeout=60)
    if not created.ok:
        fail(f"Google Play inspection edit failed ({created.status_code}): {created.text[:1200]}")
    edit_id = created.json().get("id")
    if not edit_id:
        fail("Google Play returned no inspection edit ID.")
    edit_url = edits_url + "/" + quote(str(edit_id), safe="")

    try:
        track_response = session.get(edit_url + "/tracks", timeout=60)
        if not track_response.ok:
            fail(f"Google Play track inventory failed ({track_response.status_code}): {track_response.text[:1200]}")
        tracks = track_response.json().get("tracks") or []

        production = only_track(tracks, "production")
        production_releases = list(production.get("releases") or [])
        validate_releases(production_releases, PREVIOUS_PRODUCTION_CODE, "Production")

        closed = only_track(tracks, CLOSED_TRACK)
        closed_releases = list(closed.get("releases") or [])
        validate_releases(closed_releases, CLOSED_CODE, CLOSED_TRACK)

        bundles_response = session.get(edit_url + "/bundles", timeout=60)
        if not bundles_response.ok:
            fail(f"Google Play bundle history failed ({bundles_response.status_code}): {bundles_response.text[:1200]}")
        bundles = bundles_response.json().get("bundles") or []
        bundle_codes = set()
        for bundle in bundles:
            try:
                code = int(bundle.get("versionCode", 0))
            except (TypeError, ValueError):
                continue
            if code > 0:
                bundle_codes.add(code)

        highest = max(bundle_codes, default=0)
        if highest != PREVIOUS_PRODUCTION_CODE or CANDIDATE_CODE in bundle_codes:
            fail(f"Expected bundle history to end at 444 with 445 unused; highest={highest}, 445Present={CANDIDATE_CODE in bundle_codes}.")

        for row in tracks:
            for release in row.get("releases") or []:
                if CANDIDATE_CODE in version_codes(release):
                    fail(f"Candidate 445 already appears on track {row.get('track')!r}.")

        print(json.dumps({
            "ok": True,
            "package": PACKAGE,
            "candidate": {"versionName": CANDIDATE_NAME, "versionCode": CANDIDATE_CODE},
            "production": {"completedVersionCode": PREVIOUS_PRODUCTION_CODE, "additionalVersionedReleases": 0, "inProgress": False},
            "protectedClosedTest": {"track": CLOSED_TRACK, "completedVersionCode": CLOSED_CODE, "versionedDrafts": 0},
            "uploadedBundles": {"highestVersionCode": highest, "candidateUnused": True},
            "trackWrites": 0,
            "bundleUploads": 0,
            "rolloutChanges": 0
        }, ensure_ascii=False, indent=2))
    finally:
        try:
            session.delete(edit_url, timeout=30)
        except Exception:
            pass


if __name__ == "__main__":
    main()
