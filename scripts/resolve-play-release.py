#!/usr/bin/env python3
"""Resolve a safe Closed-testing track/version, then verify the committed Play release."""
import argparse
import json
import os
import re
from pathlib import Path
from urllib.parse import quote

import google.auth
from google.auth.transport.requests import AuthorizedSession

PACKAGE = os.environ.get("PLAY_PACKAGE_NAME", "com.hubaish.guide").strip()
EXPECTED_TRACK = "Hubaish Closed Test"
PREFERRED_TRACK = os.environ.get("PLAY_TRACK", EXPECTED_TRACK).strip()
SCOPE = "https://www.googleapis.com/auth/androidpublisher"
API_ROOT = "https://androidpublisher.googleapis.com/androidpublisher/v3"
FORBIDDEN_TRACKS = {"internal", "production", "open", "open-testing", "open testing", "qa"}
RELEASED_STATUSES = {"completed", "inprogress", "halted"}
FORM_FACTOR_TRACK_MARKERS = (":production", ":internal", ":open", ":qa")


def fail(message):
    raise SystemExit(message)


def validate_track_name(name):
    if name.casefold() != EXPECTED_TRACK.casefold():
        fail(f"Only the Hubaish Closed Test track is allowed; received {name!r}.")
    if not name or not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_. -]{2,59}", name):
        fail("PLAY_TRACK is empty or has unsupported characters.")
    lowered = name.casefold()
    if lowered in FORBIDDEN_TRACKS or lowered.endswith(FORM_FACTOR_TRACK_MARKERS):
        fail(f"Refusing non-Closed testing track '{name}'. Production, Internal, Open and QA tracks are blocked.")
    if ":" in name:
        fail(f"Refusing form-factor track '{name}'. Only the default Android form factor is permitted.")


def new_api_session():
    if PACKAGE != "com.hubaish.guide":
        fail(f"Package lock failed: expected com.hubaish.guide, received {PACKAGE!r}.")
    credentials, _ = google.auth.default(scopes=[SCOPE])
    session = AuthorizedSession(credentials)
    app = quote(PACKAGE, safe="")
    edits_url = f"{API_ROOT}/applications/{app}/edits"
    created = session.post(edits_url, json={}, timeout=60)
    if not created.ok:
        fail(f"Google Play could not open a read-only inspection edit ({created.status_code}): {created.text[:1200]}")
    edit_id = created.json().get("id")
    if not edit_id:
        fail("Google Play returned an edit without an ID.")
    edit_url = f"{edits_url}/{quote(str(edit_id), safe='')}"
    return session, edits_url, edit_url


def api_json(session, method, url):
    response = session.request(method, url, timeout=60)
    if not response.ok:
        fail(f"Google Play {method} request failed ({response.status_code}): {response.text[:1200]}")
    return response.json() if response.content else {}


def close_inspection_edit(session, edit_url):
    try:
        response = session.delete(edit_url, timeout=30)
        if not response.ok and response.status_code not in (404, 410):
            print(f"::warning::Could not discard read-only Play inspection edit ({response.status_code}).")
    except Exception as exc:
        print(f"::warning::Could not discard read-only Play inspection edit: {exc}")


def codes_for_release(releases):
    values = set()
    for release in releases or []:
        for value in release.get("versionCodes") or []:
            try:
                code = int(value)
            except (TypeError, ValueError):
                continue
            if code > 0:
                values.add(code)
    return sorted(values)


def choose_track(track_rows):
    names = sorted({str(row.get("track", "")).strip() for row in track_rows if row.get("track")})
    by_fold = {name.casefold(): name for name in names}
    selected = by_fold.get(EXPECTED_TRACK.casefold())
    if not selected:
        fail(
            f"Required Closed-testing track '{EXPECTED_TRACK}' was not found. "
            "Refusing to fall back to alpha, beta, or another track."
        )
    validate_track_name(selected)
    return selected, names


def read_release_version():
    version_name = Path("release-version.txt").read_text(encoding="utf-8").strip()
    if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version_name):
        fail("release-version.txt must contain a semantic version in x.y.z format.")
    return version_name


def discover_release():
    validate_track_name(PREFERRED_TRACK)
    session, edits_url, edit_url = new_api_session()
    try:
        tracks = api_json(session, "GET", f"{edit_url}/tracks").get("tracks") or []
        selected_track, track_names = choose_track(tracks)
        selected_rows = [row for row in tracks if str(row.get("track", "")).strip().casefold() == selected_track.casefold()]
        draft_records = [
            release
            for row in selected_rows
            for release in (row.get("releases") or [])
            if str(release.get("status", "")).strip().casefold() == "draft"
            and codes_for_release([release])
        ]
        release_mode = os.environ.get("PLAY_RELEASE_MODE", "preview_draft").strip()
        if release_mode == "publish_new_release":
            allowed_obsolete_code = os.environ.get("PLAY_ALLOWED_EXISTING_DRAFT_VERSION_CODE", "").strip()
            if allowed_obsolete_code != "417":
                fail("The one-shot 418 release may tolerate only explicitly identified obsolete draft 417.")
            if len(draft_records) != 1 or codes_for_release([draft_records[0]]) != [417]:
                fail(
                    "The one-shot 418 release requires exactly one obsolete 417 draft before cleanup; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
        elif release_mode == "publish_420_release":
            if len(draft_records) > 1 or (draft_records and codes_for_release([draft_records[0]]) != [419]):
                fail(
                    "The one-shot 420 release may clean up only one exact 419 preview draft before continuing; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
            completed_records = [
                release
                for row in selected_rows
                for release in (row.get("releases") or [])
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if len(completed_records) != 1 or codes_for_release([completed_records[0]]) != [418]:
                fail(
                    "The one-shot 420 release may replace only the sole completed Hubaish Closed Test versionCode 418; "
                    f"found {[codes_for_release([item]) for item in completed_records]}."
                )
            if any(str(release.get("status", "")).strip().casefold() == "inprogress"
                   for row in selected_rows for release in (row.get("releases") or [])):
                fail("An in-progress Closed Test release exists. Refusing to overlap rollouts.")
        elif release_mode == "publish_423_release":
            if draft_records:
                fail(
                    "The one-shot 423 release requires zero versioned drafts on Hubaish Closed Test; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
            completed_records = [
                release
                for row in selected_rows
                for release in (row.get("releases") or [])
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if len(completed_records) != 1 or codes_for_release([completed_records[0]]) != [422]:
                fail(
                    "The one-shot 423 release may replace only the sole completed Hubaish Closed Test versionCode 422; "
                    f"found {[codes_for_release([item]) for item in completed_records]}."
                )
            if any(str(release.get("status", "")).strip().casefold() == "inprogress"
                   for row in selected_rows for release in (row.get("releases") or [])):
                fail("An in-progress Closed Test release exists. Refusing to overlap rollouts.")
        elif release_mode == "publish_424_release":
            if draft_records:
                fail(
                    "The one-shot 424 release requires zero versioned drafts on Hubaish Closed Test; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
            completed_records = [
                release
                for row in selected_rows
                for release in (row.get("releases") or [])
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if len(completed_records) != 1 or codes_for_release([completed_records[0]]) != [423]:
                fail(
                    "The one-shot 424 release may replace only the sole completed Hubaish Closed Test versionCode 423; "
                    f"found {[codes_for_release([item]) for item in completed_records]}."
                )
            if any(str(release.get("status", "")).strip().casefold() == "inprogress"
                   for row in selected_rows for release in (row.get("releases") or [])):
                fail("An in-progress Closed Test release exists. Refusing to overlap rollouts.")
        elif release_mode == "publish_425_release":
            if draft_records:
                fail(
                    "The one-shot 425 release requires zero versioned drafts on Hubaish Closed Test; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
            completed_records = [
                release
                for row in selected_rows
                for release in (row.get("releases") or [])
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if len(completed_records) != 1 or codes_for_release([completed_records[0]]) != [424]:
                fail(
                    "The one-shot 425 release may replace only the sole completed Hubaish Closed Test versionCode 424; "
                    f"found {[codes_for_release([item]) for item in completed_records]}."
                )
            if any(str(release.get("status", "")).strip().casefold() == "inprogress"
                   for row in selected_rows for release in (row.get("releases") or [])):
                fail("An in-progress Closed Test release exists. Refusing to overlap rollouts.")
        elif release_mode == "publish_426_release":
            if draft_records:
                fail(
                    "The one-shot 426 release requires zero versioned drafts on Hubaish Closed Test; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
            completed_records = [
                release
                for row in selected_rows
                for release in (row.get("releases") or [])
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if len(completed_records) != 1 or codes_for_release([completed_records[0]]) != [425]:
                fail(
                    "The one-shot 426 release may replace only the sole completed Hubaish Closed Test versionCode 425; "
                    f"found {[codes_for_release([item]) for item in completed_records]}."
                )
            if any(str(release.get("status", "")).strip().casefold() == "inprogress"
                   for row in selected_rows for release in (row.get("releases") or [])):
                fail("An in-progress Closed Test release exists. Refusing to overlap rollouts.")
        elif release_mode == "publish_427_release":
            if draft_records:
                fail(
                    "The one-shot 427 release requires zero versioned drafts on Hubaish Closed Test; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
            completed_records = [
                release
                for row in selected_rows
                for release in (row.get("releases") or [])
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if len(completed_records) != 1 or codes_for_release([completed_records[0]]) != [426]:
                fail(
                    "The one-shot 427 release may replace only the sole completed Hubaish Closed Test versionCode 426; "
                    f"found {[codes_for_release([item]) for item in completed_records]}."
                )
            if any(str(release.get("status", "")).strip().casefold() == "inprogress"
                   for row in selected_rows for release in (row.get("releases") or [])):
                fail("An in-progress Closed Test release exists. Refusing to overlap rollouts.")
        elif release_mode == "publish_428_release":
            if draft_records:
                fail(
                    "The one-shot 428 release requires zero versioned drafts on Hubaish Closed Test; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
            completed_records = [
                release
                for row in selected_rows
                for release in (row.get("releases") or [])
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if len(completed_records) != 1 or codes_for_release([completed_records[0]]) != [427]:
                fail(
                    "The one-shot 428 release may replace only the sole completed Hubaish Closed Test versionCode 427; "
                    f"found {[codes_for_release([item]) for item in completed_records]}."
                )
            if any(str(release.get("status", "")).strip().casefold() == "inprogress"
                   for row in selected_rows for release in (row.get("releases") or [])):
                fail("An in-progress Closed Test release exists. Refusing to overlap rollouts.")
        elif release_mode in {"publish_429_release", "preflight_429"}:
            if draft_records:
                fail(
                    "The one-shot 429 release requires zero versioned drafts on Hubaish Closed Test; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
            completed_records = [
                release
                for row in selected_rows
                for release in (row.get("releases") or [])
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if len(completed_records) != 1 or codes_for_release([completed_records[0]]) != [428]:
                fail(
                    "The one-shot 429 release may replace only the sole completed Hubaish Closed Test versionCode 428; "
                    f"found {[codes_for_release([item]) for item in completed_records]}."
                )
            if any(str(release.get("status", "")).strip().casefold() == "inprogress"
                   for row in selected_rows for release in (row.get("releases") or [])):
                fail("An in-progress Closed Test release exists. Refusing to overlap rollouts.")
        elif release_mode in {"publish_430_release", "preflight_430"}:
            if draft_records:
                fail(
                    "The one-shot 430 release requires zero versioned drafts on Hubaish Closed Test; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
            completed_records = [
                release
                for row in selected_rows
                for release in (row.get("releases") or [])
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if len(completed_records) != 1 or codes_for_release([completed_records[0]]) != [429]:
                fail(
                    "The one-shot 430 release may replace only the sole completed Hubaish Closed Test versionCode 429; "
                    f"found {[codes_for_release([item]) for item in completed_records]}."
                )
            if any(str(release.get("status", "")).strip().casefold() == "inprogress"
                   for row in selected_rows for release in (row.get("releases") or [])):
                fail("An in-progress Closed Test release exists. Refusing to overlap rollouts.")
        elif release_mode == "publish_422_release":
            if draft_records:
                fail(
                    "The one-shot 422 release requires zero versioned drafts on Hubaish Closed Test; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
            completed_records = [
                release
                for row in selected_rows
                for release in (row.get("releases") or [])
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if len(completed_records) != 1 or codes_for_release([completed_records[0]]) != [420]:
                fail(
                    "The one-shot 422 release may replace only the sole completed Hubaish Closed Test versionCode 420; "
                    f"found {[codes_for_release([item]) for item in completed_records]}."
                )
            if any(str(release.get("status", "")).strip().casefold() == "inprogress"
                   for row in selected_rows for release in (row.get("releases") or [])):
                fail("An in-progress Closed Test release exists. Refusing to overlap rollouts.")
        elif draft_records:
            fail(
                f"Closed-testing track '{selected_track}' already contains draft versionCode(s) "
                f"{[codes_for_release([item]) for item in draft_records]}. Refusing to create a duplicate draft."
            )
        all_codes = set()
        has_reviewed_release = False
        production_codes = []
        production_releases = []
        summaries = []
        for row in tracks:
            name = str(row.get("track", "")).strip()
            releases = row.get("releases") or []
            release_codes = codes_for_release(releases)
            all_codes.update(release_codes)
            statuses = [str(release.get("status", "")).strip() for release in releases]
            summaries.append({"track": name, "statuses": statuses, "versionCodes": release_codes})
            # Internal testing is not treated as proof that an app has passed its first
            # closed/public review. A released closed or production track is.
            if name.casefold() == "production":
                production_codes = release_codes
                production_releases = releases
            if name.casefold() != "internal" and any(status.casefold() in RELEASED_STATUSES for status in statuses):
                has_reviewed_release = True

        bundles = api_json(session, "GET", f"{edit_url}/bundles").get("bundles") or []
        for bundle in bundles:
            try:
                code = int(bundle.get("versionCode", 0))
            except (TypeError, ValueError):
                continue
            if code > 0:
                all_codes.add(code)

        highest_code = max(all_codes, default=0)
        if release_mode == "publish_420_release":
            allowed_highest = 419 if draft_records else 418
            if highest_code != allowed_highest or 420 in all_codes:
                fail(f"The one-shot 420 release requires bundle history to end at 418, or at one exact 419 draft being retired, and code 420 unused; highest={highest_code}.")
            version_code = 420
        elif release_mode == "publish_422_release":
            if highest_code != 421 or 422 in all_codes:
                fail(f"The one-shot 422 release requires bundle history to end at the already-consumed 421, with no existing 422 bundle; highest={highest_code}.")
            version_code = 422
        elif release_mode == "publish_423_release":
            if highest_code != 422 or 423 in all_codes:
                fail(f"The one-shot 423 release requires bundle history to end at completed 422, with no existing 423 bundle; highest={highest_code}.")
            version_code = 423
        elif release_mode == "publish_424_release":
            if highest_code != 423 or 424 in all_codes:
                fail(f"The one-shot 424 release requires bundle history to end at completed 423, with no existing 424 bundle; highest={highest_code}.")
            version_code = 424
        elif release_mode == "publish_425_release":
            if highest_code != 424 or 425 in all_codes:
                fail(f"The one-shot 425 release requires bundle history to end at completed 424, with no existing 425 bundle; highest={highest_code}.")
            version_code = 425
        elif release_mode == "publish_426_release":
            if highest_code != 425 or 426 in all_codes:
                fail(f"The one-shot 426 release requires bundle history to end at completed 425, with no existing 426 bundle; highest={highest_code}.")
            version_code = 426
        elif release_mode == "publish_427_release":
            if highest_code != 426 or 427 in all_codes:
                fail(f"The one-shot 427 release requires bundle history to end at completed 426, with no existing 427 bundle; highest={highest_code}.")
            version_code = 427
        elif release_mode == "publish_428_release":
            if highest_code != 427 or 428 in all_codes:
                fail(f"The one-shot 428 release requires bundle history to end at completed 427, with no existing 428 bundle; highest={highest_code}.")
            version_code = 428
        elif release_mode in {"publish_429_release", "preflight_429"}:
            if highest_code != 428 or 429 in all_codes:
                fail(f"The one-shot 429 release requires bundle history to end at completed 428, with no existing 429 bundle; highest={highest_code}.")
            version_code = 429
        elif release_mode in {"publish_430_release", "preflight_430"}:
            if highest_code != 429 or 430 in all_codes:
                fail(f"The one-shot 430 release requires bundle history to end at completed 429, with no existing 430 bundle; highest={highest_code}.")
            version_code = 430
        elif release_mode == "preflight_production_435":
            if highest_code >= 435 or 435 in all_codes:
                fail(
                    "The 1.0.417 / 435 Production candidate requires versionCode 435 to be unused and higher than every uploaded bundle; "
                    f"highest={highest_code}, 435Present={435 in all_codes}."
                )
            version_code = 435
        elif release_mode == "preflight_production_436":
            if highest_code >= 436 or 436 in all_codes:
                fail(
                    "The 1.0.418 / 436 Production candidate requires versionCode 436 to be unused and higher than every uploaded bundle; "
                    f"highest={highest_code}, 436Present={436 in all_codes}."
                )
            version_code = 436
        elif release_mode == "preflight_production_438":
            if highest_code >= 438 or 438 in all_codes:
                fail(
                    "The 1.0.420 / 438 candidate requires versionCode 438 to be unused and higher than every uploaded bundle; "
                    f"highest={highest_code}, 438Present={438 in all_codes}."
                )
            version_code = 438
        else:
            version_code = highest_code + 1
        if version_code <= 0 or version_code > 2_100_000_000:
            fail(f"Calculated versionCode {version_code} is outside Android's supported positive integer range.")
        if release_mode == "publish_new_release" and version_code != 418:
            fail(f"The one-shot clean release is locked to versionCode 418; Play resolved {version_code}.")
        if release_mode == "publish_420_release" and version_code != 420:
            fail(f"The one-shot clean release is locked to versionCode 420; Play resolved {version_code}.")
        if release_mode == "publish_420_release" and production_codes:
            fail(f"Production must remain empty before the 420 release; found {production_codes}.")
        if release_mode == "publish_422_release" and version_code != 422:
            fail(f"The one-shot clean release is locked to versionCode 422; Play resolved {version_code}.")
        if release_mode == "publish_422_release" and production_codes:
            fail(f"Production must remain empty before the 422 release; found {production_codes}.")
        if release_mode == "publish_423_release" and version_code != 423:
            fail(f"The one-shot clean release is locked to versionCode 423; Play resolved {version_code}.")
        if release_mode == "publish_423_release" and production_codes:
            fail(f"Production must remain empty before the 423 release; found {production_codes}.")
        if release_mode == "publish_424_release" and version_code != 424:
            fail(f"The one-shot release is locked to versionCode 424; Play resolved {version_code}.")
        if release_mode == "publish_424_release" and production_codes:
            fail(f"Production must remain empty before the 424 release; found {production_codes}.")
        if release_mode == "publish_425_release" and version_code != 425:
            fail(f"The one-shot release is locked to versionCode 425; Play resolved {version_code}.")
        if release_mode == "publish_425_release" and production_codes:
            fail(f"Production must remain empty before the 425 release; found {production_codes}.")
        if release_mode == "publish_426_release" and production_codes:
            fail(f"Production must remain empty before the 426 release; found {production_codes}.")
        if release_mode == "publish_427_release" and version_code != 427:
            fail(f"The one-shot release is locked to versionCode 427; Play resolved {version_code}.")
        if release_mode == "publish_427_release" and production_codes:
            fail(f"Production must remain empty before the 427 release; found {production_codes}.")
        if release_mode == "publish_428_release" and version_code != 428:
            fail(f"The one-shot release is locked to versionCode 428; Play resolved {version_code}.")
        if release_mode == "publish_428_release" and production_codes:
            fail(f"Production must remain empty before the 428 release; found {production_codes}.")
        if release_mode in {"publish_429_release", "preflight_429"} and version_code != 429:
            fail(f"The one-shot release is locked to versionCode 429; Play resolved {version_code}.")
        if release_mode in {"publish_429_release", "preflight_429"} and production_codes:
            fail(f"Production must remain empty before the 429 release; found {production_codes}.")
        if release_mode in {"publish_430_release", "preflight_430"} and version_code != 430:
            fail(f"The one-shot release is locked to versionCode 430; Play resolved {version_code}.")
        if release_mode in {"publish_430_release", "preflight_430"} and production_codes:
            fail(f"Production must remain empty before the 430 release; found {production_codes}.")
        if release_mode == "preflight_production_435" and version_code != 435:
            fail(f"The read-only Production preflight is locked to versionCode 435; Play resolved {version_code}.")
        if release_mode == "preflight_production_436" and version_code != 436:
            fail(f"The read-only Production preflight is locked to versionCode 436; Play resolved {version_code}.")
        if release_mode == "preflight_production_438" and version_code != 438:
            fail(f"The read-only Production preflight is locked to versionCode 438; Play resolved {version_code}.")

        version_name = read_release_version()
        if version_name == "1.0.413" and version_code != 431:
            fail(f"VersionName 1.0.413 is reserved for versionCode 431; Play resolved {version_code}.")
        if version_code == 431 and version_name != "1.0.413":
            fail(f"VersionCode 431 is reserved for versionName 1.0.413; received {version_name}.")
        if version_name == "1.0.414" and version_code != 432:
            fail(f"VersionName 1.0.414 is reserved for versionCode 432; Play resolved {version_code}.")
        if version_code == 432 and version_name != "1.0.414":
            fail(f"VersionCode 432 is reserved for versionName 1.0.414; received {version_name}.")
        if version_name == "1.0.417" and version_code != 435:
            fail(f"VersionName 1.0.417 is reserved for versionCode 435; Play resolved {version_code}.")
        if version_code == 435 and version_name != "1.0.417":
            fail(f"VersionCode 435 is reserved for versionName 1.0.417; received {version_name}.")
        if version_name == "1.0.418" and version_code != 436:
            fail(f"VersionName 1.0.418 is reserved for versionCode 436; Play resolved {version_code}.")
        if version_code == 436 and version_name != "1.0.418":
            fail(f"VersionCode 436 is reserved for versionName 1.0.418; received {version_name}.")
        if version_name == "1.0.420" and version_code != 438:
            fail(f"VersionName 1.0.420 is reserved for versionCode 438; Play resolved {version_code}.")
        if version_code == 438 and version_name != "1.0.420":
            fail(f"VersionCode 438 is reserved for versionName 1.0.420; received {version_name}.")
        if version_name == "1.0.413":
            completed_target_releases = [
                release
                for row in selected_rows
                for release in (row.get("releases") or [])
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if draft_records:
                fail(
                    "The 1.0.413 / 431 candidate requires zero versioned Hubaish Closed Test drafts; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
            if len(completed_target_releases) != 1 or codes_for_release([completed_target_releases[0]]) != [430]:
                fail(
                    "The 1.0.413 / 431 candidate may follow only the sole completed Hubaish Closed Test 430; "
                    f"found {[codes_for_release([item]) for item in completed_target_releases]}."
                )
            if any(
                str(release.get("status", "")).strip().casefold() == "inprogress"
                for row in selected_rows for release in (row.get("releases") or [])
            ):
                fail("An in-progress Hubaish Closed Test release exists. Refusing to overlap the 431 candidate.")
            if production_codes:
                fail(f"Production must remain empty before the 431 Closed Test candidate; found {production_codes}.")
        if version_name == "1.0.414":
            completed_target_releases = [
                release
                for row in selected_rows
                for release in (row.get("releases") or [])
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if draft_records:
                fail(
                    "The 1.0.414 / 432 candidate requires zero versioned Hubaish Closed Test drafts; "
                    f"found {[codes_for_release([item]) for item in draft_records]}."
                )
            if len(completed_target_releases) != 1 or codes_for_release([completed_target_releases[0]]) != [430]:
                fail(
                    "The 1.0.414 / 432 candidate may follow only the sole completed Hubaish Closed Test 430; "
                    f"found {[codes_for_release([item]) for item in completed_target_releases]}."
                )
            if (
                len(production_releases) != 1
                or codes_for_release(production_releases) != [431]
                or str(production_releases[0].get("status", "")).strip().casefold() != "completed"
            ):
                fail(
                    "The 1.0.414 / 432 candidate requires exactly one completed Production release at versionCode 431; "
                    f"found codes={production_codes}, statuses="
                    f"{[str(item.get('status', '')).strip() for item in production_releases]}."
                )
            if any(
                str(release.get("status", "")).strip().casefold() == "inprogress"
                for row in selected_rows for release in (row.get("releases") or [])
            ):
                fail("An in-progress Hubaish Closed Test release exists. Refusing to overlap the 432 candidate.")
            if any(
                str(release.get("status", "")).strip().casefold() == "inprogress"
                for release in production_releases
            ):
                fail("Production has an in-progress release. Refusing to prepare a 432 Closed Test candidate.")
            if highest_code != 431 or 432 in all_codes:
                fail(
                    "The 1.0.414 / 432 candidate requires bundle history to end at 431 with no existing 432 bundle; "
                    f"highest={highest_code}, 432Present={432 in all_codes}."
                )
        if release_mode == "preflight_production_435":
            if version_name != "1.0.417":
                fail(f"The read-only Production preflight is locked to versionName 1.0.417; received {version_name}.")
            production_drafts = [
                release
                for release in production_releases
                if str(release.get("status", "")).strip().casefold() == "draft"
                and codes_for_release([release])
            ]
            if production_drafts:
                fail(
                    "Production must have zero versioned drafts before the 1.0.417 / 435 candidate; "
                    f"found {[codes_for_release([item]) for item in production_drafts]}."
                )
            completed_production_releases = [
                release
                for release in production_releases
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            if (
                len(production_releases) != 1
                or len(completed_production_releases) != 1
                or codes_for_release([completed_production_releases[0]]) != [432]
            ):
                fail(
                    "The 1.0.417 / 435 candidate requires exactly one completed Production release at versionCode 432; "
                    f"found codes={production_codes}, statuses="
                    f"{[str(item.get('status', '')).strip() for item in production_releases]}."
                )
            if any(
                str(release.get("status", "")).strip().casefold() == "inprogress"
                for release in production_releases
            ):
                fail("Production has an in-progress rollout. Refusing to prepare the 435 candidate.")
            if highest_code >= 435 or 435 in all_codes:
                fail(
                    "The 1.0.417 / 435 candidate requires every uploaded bundle to be below 435 and versionCode 435 unused; "
                    f"highest={highest_code}, 435Present={435 in all_codes}."
                )

        if release_mode == "preflight_production_436":
            if version_name != "1.0.418":
                fail(f"The read-only Production preflight is locked to versionName 1.0.418; received {version_name}.")
            production_drafts = [
                release
                for release in production_releases
                if str(release.get("status", "")).strip().casefold() == "draft"
                and codes_for_release([release])
            ]
            if production_drafts:
                fail(
                    "Production must have zero versioned drafts before the 1.0.418 / 436 candidate; "
                    f"found {[codes_for_release([item]) for item in production_drafts]}."
                )
            completed_production_releases = [
                release
                for release in production_releases
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            completed_codes = [codes_for_release([item]) for item in completed_production_releases]
            if (
                len(production_releases) != 1
                or len(completed_production_releases) != 1
                or completed_codes[0] not in ([432], [435])
            ):
                fail(
                    "The 1.0.418 / 436 candidate requires exactly one completed Production release at versionCode 432 or 435; "
                    f"found codes={production_codes}, statuses="
                    f"{[str(item.get('status', '')).strip() for item in production_releases]}."
                )
            if any(
                str(release.get("status", "")).strip().casefold() == "inprogress"
                for release in production_releases
            ):
                fail("Production has an in-progress rollout. Refusing to prepare the 436 candidate.")
            if highest_code >= 436 or 436 in all_codes:
                fail(
                    "The 1.0.418 / 436 candidate requires every uploaded bundle to be below 436 and versionCode 436 unused; "
                    f"highest={highest_code}, 436Present={436 in all_codes}."
                )

        if release_mode == "preflight_production_438":
            if version_name != "1.0.420":
                fail(f"The read-only Production preflight is locked to versionName 1.0.420; received {version_name}.")
            production_drafts = [
                release for release in production_releases
                if str(release.get("status", "")).strip().casefold() == "draft"
                and codes_for_release([release])
            ]
            if production_drafts:
                fail(
                    "Production must have zero versioned drafts before the 1.0.420 / 438 candidate; "
                    f"found {[codes_for_release([item]) for item in production_drafts]}."
                )
            completed_production_releases = [
                release for release in production_releases
                if str(release.get("status", "")).strip().casefold() == "completed"
            ]
            completed_codes = [codes_for_release([item]) for item in completed_production_releases]
            if (
                len(production_releases) != 1
                or len(completed_production_releases) != 1
                or completed_codes[0] != [436]
            ):
                fail(
                    "The 1.0.420 / 438 candidate requires exactly one completed Production release at versionCode 436; "
                    f"found codes={production_codes}, statuses="
                    f"{[str(item.get('status', '')).strip() for item in production_releases]}."
                )
            if any(
                str(release.get("status", "")).strip().casefold() == "inprogress"
                for release in production_releases
            ):
                fail("Production has an in-progress rollout. Refusing to prepare the 438 candidate.")
            if highest_code >= 438 or 438 in all_codes:
                fail(
                    "The 1.0.420 / 438 candidate requires every uploaded bundle to be below 438 and versionCode 438 unused; "
                    f"highest={highest_code}, 438Present={438 in all_codes}."
                )

        if release_mode == "publish_426_release" and version_name != "1.0.408":
            fail(f"The one-shot 426 release is locked to versionName 1.0.408; received {version_name}.")
        if release_mode == "publish_427_release" and version_name != "1.0.409":
            fail(f"The one-shot 427 release is locked to versionName 1.0.409; received {version_name}.")
        if release_mode == "publish_428_release" and version_name != "1.0.410":
            fail(f"The one-shot 428 release is locked to versionName 1.0.410; received {version_name}.")
        if release_mode in {"publish_429_release", "preflight_429"} and version_name != "1.0.411":
            fail(f"The one-shot 429 release is locked to versionName 1.0.411; received {version_name}.")
        if release_mode in {"publish_430_release", "preflight_430"} and version_name != "1.0.412":
            fail(f"The one-shot 430 release is locked to versionName 1.0.412; received {version_name}.")
        release_status = "preflight_only" if release_mode in {"preflight_429", "preflight_430", "preflight_production_435", "preflight_production_436", "preflight_production_438"} else "draft"
        output_path = os.environ.get("GITHUB_OUTPUT")
        if not output_path:
            fail("GITHUB_OUTPUT is missing; cannot pass the resolved Play release to subsequent steps.")
        with open(output_path, "a", encoding="utf-8") as output:
            output.write(f"track={selected_track}\n")
            output.write(f"version_code={version_code}\n")
            output.write(f"version_name={version_name}\n")
            output.write(f"release_status={release_status}\n")
            output.write(f"has_reviewed_release={'true' if has_reviewed_release else 'false'}\n")
            output.write(f"production_version_codes={','.join(str(code) for code in production_codes)}\n")

        print(json.dumps({
            "packageName": PACKAGE,
            "availableTracks": track_names,
            "trackSummaries": summaries,
            "selectedClosedTestingTrack": selected_track,
            "highestExistingVersionCode": highest_code,
            "nextVersionCode": version_code,
            "versionName": version_name,
            "hasPriorReviewedNonInternalRelease": has_reviewed_release,
            "releaseStatus": release_status,
            "preflightOnly": release_mode in {"preflight_429", "preflight_430", "preflight_production_435", "preflight_production_436", "preflight_production_438"},
            "playTrackWritePerformed": False,
            "bundleUploadPerformed": False,
            "promotionPerformed": False,
            "productionVersionCodesBeforeUpload": production_codes,
            "productionTrackWillBeUploaded": False,
        }, ensure_ascii=False))
    finally:
        close_inspection_edit(session, edit_url)


def verify_upload():
    track = os.environ.get("PLAY_TRACK", "").strip()
    validate_track_name(track)
    try:
        expected_code = int(os.environ.get("ANDROID_VERSION_CODE", "0"))
    except ValueError:
        expected_code = 0
    expected_status = os.environ.get("PLAY_RELEASE_STATUS", "").strip()
    if expected_code <= 0:
        fail("ANDROID_VERSION_CODE must be a positive integer for post-upload verification.")
    if expected_status not in {"draft", "completed"}:
        fail("PLAY_RELEASE_STATUS must be draft or completed for post-upload verification.")

    baseline_production = sorted(
        int(value) for value in os.environ.get("PLAY_PRODUCTION_VERSION_CODES", "").split(",") if value.strip().isdigit()
    )
    session, edits_url, edit_url = new_api_session()
    try:
        rows = api_json(session, "GET", f"{edit_url}/tracks").get("tracks") or []
        matches = [row for row in rows if str(row.get("track", "")).casefold() == track.casefold()]
        if len(matches) != 1:
            fail(f"Expected one committed Closed-testing track '{track}', found {len(matches)}.")
        releases = matches[0].get("releases") or []
        found = None
        for release in releases:
            codes = codes_for_release([release])
            if expected_code in codes:
                found = release
                break
        if found is None:
            fail(f"Google Play does not show versionCode {expected_code} on Closed-testing track '{track}'.")
        actual_status = str(found.get("status", "")).strip()
        if actual_status != expected_status:
            fail(f"Google Play shows release status '{actual_status}', expected '{expected_status}' for versionCode {expected_code}.")

        draft_releases = [
            item for item in releases
            if str(item.get("status", "")).casefold() == "draft" and codes_for_release([item])
        ]
        completed_releases = [
            item for item in releases
            if str(item.get("status", "")).casefold() == "completed"
        ]
        if expected_status == "draft":
            if len(draft_releases) != 1 or codes_for_release([draft_releases[0]]) != [expected_code]:
                fail("Draft read-back must show exactly the uploaded versionCode and no other versioned draft.")
        elif expected_status == "completed":
            if draft_releases:
                fail(f"Completed release read-back found pending versioned draft(s): {[codes_for_release([item]) for item in draft_releases]}.")
            if len(completed_releases) != 1 or codes_for_release([completed_releases[0]]) != [expected_code]:
                fail("Completed read-back must show exactly one completed release with the expected versionCode.")

        production_rows = [row for row in rows if str(row.get("track", "")).casefold() == "production"]
        current_production = sorted({code for row in production_rows for code in codes_for_release(row.get("releases") or [])})
        if current_production != baseline_production:
            fail(
                "Production track versionCodes changed during Closed-testing upload. "
                f"Before={baseline_production}, after={current_production}."
            )

        print(json.dumps({
            "verified": True,
            "packageName": PACKAGE,
            "track": track,
            "versionCode": expected_code,
            "releaseStatus": actual_status,
            "productionVersionCodesUnchanged": True,
        }, ensure_ascii=False))
    finally:
        close_inspection_edit(session, edit_url)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--verify-upload", action="store_true", help="Read back the committed track and confirm the release.")
    args = parser.parse_args()
    if args.verify_upload:
        verify_upload()
    else:
        discover_release()


if __name__ == "__main__":
    main()