#!/usr/bin/env python3
"""Safely publish Hubaish 1.0.423 / 441 to Production or preserve it as an unsubmitted draft.

The script is hard-locked to this repository, package, artifact run and version.
It first uses Google Play's ERROR_IF_IN_REVIEW commit guard so it never cancels
an existing policy review. If that guard detects a review, it attempts a draft-only
discard the uncommitted edit. No other track is edited.
"""
from __future__ import annotations

from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import sys
from urllib.parse import quote

import google.auth
from google.auth.transport.requests import AuthorizedSession


EXPECTED_PACKAGE = "com.hubaish.guide"
EXPECTED_REPOSITORY = "baraagpt6-droid/hubaish-smart-guide."
EXPECTED_REF = "refs/heads/main"
EXPECTED_BUILD_RUN_ID = "50856102984"
EXPECTED_VERSION_CODE = 441
EXPECTED_VERSION_NAME = "1.0.423"
EXPECTED_AAB_SHA256 = "3bea5afb2b618be75599eda1f3a06d3f462d3e75da411649afb2a516de269b17"
EXPECTED_CLOSED_TRACK = "Hubaish Closed Test"
EXPECTED_CLOSED_CODE = 430
PREVIOUS_PRODUCTION_CODE = 439
SCOPE = "https://www.googleapis.com/auth/androidpublisher"
API_ROOT = "https://androidpublisher.googleapis.com/androidpublisher/v3"
UPLOAD_ROOT = "https://androidpublisher.googleapis.com/upload/androidpublisher/v3"


def fail(message: str) -> None:
    raise SystemExit(message)


def codes(release: dict) -> list[int]:
    values = set()
    for raw in release.get("versionCodes") or []:
        try:
            value = int(raw)
        except (TypeError, ValueError):
            continue
        if value > 0:
            values.add(value)
    return sorted(values)


def releases_for(tracks: list[dict], track_name: str) -> list[dict]:
    rows = [
        row for row in tracks
        if str(row.get("track") or "").strip().casefold() == track_name.casefold()
    ]
    if len(rows) != 1:
        fail(f"Expected exactly one '{track_name}' track; found {len(rows)}.")
    return list(rows[0].get("releases") or [])


def one_release(releases: list[dict], status: str, code: int) -> dict:
    found = [
        item for item in releases
        if str(item.get("status") or "").casefold() == status.casefold()
        and codes(item) == [code]
    ]
    if len(found) != 1:
        fail(
            f"Expected exactly one {status} release {code}; "
            f"found {[{'status': x.get('status'), 'codes': codes(x)} for x in releases]}."
        )
    return found[0]


def verify_preflight(tracks: list[dict], bundles: list[dict]) -> None:
    production = releases_for(tracks, "production")
    one_release(production, "completed", PREVIOUS_PRODUCTION_CODE)
    versioned_production = [item for item in production if codes(item)]
    if len(versioned_production) != 1:
        fail("Production must contain only the current completed 439 assignment; refusing to overwrite another release.")
    if any(str(item.get("status") or "").casefold() == "inprogress" for item in production):
        fail("Production already has an in-progress rollout; refusing to overlap it.")

    closed = releases_for(tracks, EXPECTED_CLOSED_TRACK)
    one_release(closed, "completed", EXPECTED_CLOSED_CODE)
    if [item for item in closed if codes(item) and str(item.get("status") or "").casefold() == "draft"]:
        fail("The protected Closed Test track contains a versioned draft; refusing to publish.")
    if [item for item in closed if codes(item) and str(item.get("status") or "").casefold() == "inprogress"]:
        fail("The protected Closed Test track has an in-progress rollout; refusing to publish.")

    uploaded = set()
    for bundle in bundles:
        try:
            value = int(bundle.get("versionCode", 0))
        except (TypeError, ValueError):
            continue
        if value > 0:
            uploaded.add(value)
    highest = max(uploaded, default=0)
    if highest != PREVIOUS_PRODUCTION_CODE or EXPECTED_VERSION_CODE in uploaded:
        fail(
            f"Expected uploaded bundle history to end at 439 with 441 unused; "
            f"highest={highest}, 441Present={EXPECTED_VERSION_CODE in uploaded}."
        )
    for row in tracks:
        for release in row.get("releases") or []:
            if EXPECTED_VERSION_CODE in codes(release):
                fail(f"versionCode 441 already exists on track {row.get('track')!r}; refusing a duplicate.")


def api_json(session: AuthorizedSession, method: str, url: str, *, payload=None, timeout=60, params=None) -> dict:
    response = session.request(method, url, json=payload, params=params, timeout=timeout)
    if not response.ok:
        fail(f"Google Play {method} failed ({response.status_code}): {response.text[:1500]}")
    return response.json() if response.content else {}


def open_edit(session: AuthorizedSession, edits_url: str) -> tuple[str, str]:
    created = api_json(session, "POST", edits_url, payload={}, timeout=60)
    edit_id = created.get("id")
    if not edit_id:
        fail("Google Play returned an edit without an ID.")
    return str(edit_id), f"{edits_url}/{quote(str(edit_id), safe='')}"


def discard_edit(session: AuthorizedSession, edit_url: str) -> None:
    try:
        response = session.delete(edit_url, timeout=30)
        if not response.ok and response.status_code not in (404, 410):
            print(f"::warning::Temporary Play edit cleanup returned HTTP {response.status_code}.")
    except Exception as exc:
        print(f"::warning::Temporary Play edit cleanup failed: {exc}")


def review_blocked(response) -> bool:
    if response.status_code not in (400, 409, 412):
        return False
    try:
        payload = response.json()
    except ValueError:
        return False
    error = payload.get("error") or {}
    for detail in error.get("details") or []:
        if detail.get("reason") == "CHANGES_ALREADY_IN_REVIEW":
            return True
    return "already have changes in review" in str(error.get("message") or "").casefold()


def update_production_track(session, edit_url: str, release_rows: list[dict]) -> None:
    body = {"track": "production", "releases": release_rows}
    api_json(
        session,
        "PUT",
        edit_url + "/tracks/production",
        payload=body,
        timeout=60,
    )


def commit_with_review_guard(session, edit_url: str):
    response = session.post(
        edit_url + ":commit",
        params={"changesInReviewBehavior": "ERROR_IF_IN_REVIEW"},
        data=b"",
        headers={"Content-Length": "0"},
        timeout=90,
    )
    return response


def readback(session, edits_url: str) -> tuple[list[dict], str]:
    read_id, read_url = open_edit(session, edits_url)
    try:
        tracks = api_json(session, "GET", read_url + "/tracks").get("tracks") or []
        return tracks, read_url
    except BaseException:
        discard_edit(session, read_url)
        raise


def write_report(report: dict) -> None:
    target = Path("play-production-441-report.json")
    target.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as handle:
            handle.write("# Hubaish Production 1.0.423 / 441\n\n")
            handle.write(f"- Result: **{report['result']}**\n")
            handle.write(f"- AAB SHA-256: `{report['aabSha256']}`\n")
            handle.write(f"- Production 439 preserved as active: **{report['production439Preserved']}**\n")
            handle.write(f"- Closed Test 430 preserved: **{report['closedTest430Preserved']}**\n")
            handle.write(f"- Review guard: **{report['reviewGuard']}**\n")
            if report.get("detail"):
                handle.write(f"- Detail: {report['detail']}\n")


def main() -> None:
    package = os.environ.get("PLAY_PACKAGE_NAME", "").strip()
    run_id = os.environ.get("BUILD_RUN_ID", "").strip()
    if package != EXPECTED_PACKAGE:
        fail(f"Package lock failed: expected {EXPECTED_PACKAGE}.")
    if run_id != EXPECTED_BUILD_RUN_ID:
        fail(f"Build run lock failed: expected artifact run {EXPECTED_BUILD_RUN_ID}.")
    if os.environ.get("GITHUB_REPOSITORY") != EXPECTED_REPOSITORY:
        fail("Repository identity lock failed.")
    if os.environ.get("GITHUB_REF") != EXPECTED_REF:
        fail("Publishing is restricted to refs/heads/main.")

    aab = Path("release-out/hubaish-smart-guide-1.0.423-441.aab")
    sums = Path("release-out/SHA256SUMS.txt")
    if not aab.is_file() or aab.stat().st_size < 1_000_000:
        fail("The pinned signed AAB artifact is missing or implausibly small.")
    actual_sha = hashlib.sha256(aab.read_bytes()).hexdigest()
    if actual_sha != EXPECTED_AAB_SHA256:
        fail(f"AAB SHA-256 mismatch: {actual_sha}.")
    if not sums.is_file() or EXPECTED_AAB_SHA256 not in sums.read_text(encoding="utf-8"):
        fail("The downloaded artifact checksum manifest does not match the pinned AAB.")

    credentials, _ = google.auth.default(scopes=[SCOPE])
    session = AuthorizedSession(credentials)
    app = quote(package, safe="")
    edits_url = f"{API_ROOT}/applications/{app}/edits"
    upload_url = f"{UPLOAD_ROOT}/applications/{app}/edits"
    edit_id, edit_url = open_edit(session, edits_url)
    committed = False
    report = {
        "checkedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "packageName": package,
        "versionName": EXPECTED_VERSION_NAME,
        "versionCode": EXPECTED_VERSION_CODE,
        "buildRunId": run_id,
        "aabSha256": actual_sha,
        "result": "not_committed",
        "reviewGuard": "ERROR_IF_IN_REVIEW",
        "production439Preserved": False,
        "closedTest430Preserved": False,
    }
    try:
        initial_tracks = api_json(session, "GET", edit_url + "/tracks").get("tracks") or []
        initial_bundles = api_json(session, "GET", edit_url + "/bundles").get("bundles") or []
        verify_preflight(initial_tracks, initial_bundles)
        report["production439Preserved"] = True
        report["closedTest430Preserved"] = True

        upload_endpoint = upload_url + "/" + quote(edit_id, safe="") + "/bundles"
        with aab.open("rb") as stream:
            upload = session.post(
                upload_endpoint,
                params={"uploadType": "media"},
                data=stream,
                headers={"Content-Type": "application/octet-stream"},
                timeout=180,
            )
        if not upload.ok:
            fail(f"Google Play AAB upload failed ({upload.status_code}): {upload.text[:1500]}")
        uploaded_bundle = upload.json()
        if int(uploaded_bundle.get("versionCode", 0)) != EXPECTED_VERSION_CODE:
            fail(f"Google Play uploaded unexpected versionCode: {uploaded_bundle.get('versionCode')!r}.")

        completed_release = {
            "name": EXPECTED_VERSION_NAME,
            "versionCodes": [str(EXPECTED_VERSION_CODE)],
            "status": "completed",
            "releaseNotes": [
                {"language": "ar", "text": "تحسينات تسجيل الدخول والتحقق بالبريد واستقرار التطبيق."},
                {"language": "en-US", "text": "Sign-in reliability, email verification, and app stability improvements."},
            ],
        }
        update_production_track(session, edit_url, [completed_release])
        commit = commit_with_review_guard(session, edit_url)
        if commit.ok:
            committed = True
            report["result"] = "production_completed_100"
        elif review_blocked(commit):
            report["existingReviewDetected"] = True
            report["reviewGuard"] = "CHANGES_ALREADY_IN_REVIEW"
            report["result"] = "blocked_existing_review_preserved"
            report["detail"] = (
                "Google Play explicitly reported CHANGES_ALREADY_IN_REVIEW. "
                "The current review was not cancelled. The API does not permit a new edit commit, "
                "including a draft-only commit, while this review guard is active. "
                "The uncommitted edit will be discarded; the signed AAB remains in the GitHub artifact."
            )
            discard_edit(session, edit_url)
            write_report(report)
            print(json.dumps(report, ensure_ascii=False, indent=2))
            return
        else:
            fail(f"Google Play commit failed ({commit.status_code}): {commit.text[:1500]}")

        fresh_tracks, read_url = readback(session, edits_url)
        try:
            production_after = releases_for(fresh_tracks, "production")
            if report["result"] == "production_completed_100":
                one_release(production_after, "completed", EXPECTED_VERSION_CODE)
                if [item for item in production_after if codes(item)] != [
                    next(item for item in production_after if codes(item) == [EXPECTED_VERSION_CODE])
                ]:
                    fail("Production read-back contains an unexpected additional versioned release.")
                if any(str(item.get("status") or "").casefold() == "inprogress" for item in production_after):
                    fail("Production read-back shows an unexpected staged rollout.")
            else:
                one_release(production_after, "completed", PREVIOUS_PRODUCTION_CODE)
                one_release(production_after, "draft", EXPECTED_VERSION_CODE)
            one_release(releases_for(fresh_tracks, EXPECTED_CLOSED_TRACK), "completed", EXPECTED_CLOSED_CODE)
        finally:
            discard_edit(session, read_url)

        write_report(report)
        print(json.dumps(report, ensure_ascii=False, indent=2))
    except BaseException:
        if not committed:
            discard_edit(session, edit_url)
        if report["result"] != "not_committed":
            write_report(report)
        raise


if __name__ == "__main__":
    main()
