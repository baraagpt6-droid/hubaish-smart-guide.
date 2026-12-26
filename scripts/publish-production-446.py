#!/usr/bin/env python3
"""Publish the exact signed Hubaish 1.0.428 / 446 artifact to Production safely."""
from __future__ import annotations

from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
from urllib.parse import quote

import google.auth
from google.auth.transport.requests import AuthorizedSession

EXPECTED_PACKAGE = "com.hubaish.guide"
EXPECTED_REPOSITORY = "baraagpt6-droid/hubaish-smart-guide."
EXPECTED_REF = "refs/heads/main"
EXPECTED_BUILD_WORKFLOW = ".github/workflows/build-production-aab-446.yml"
EXPECTED_VERSION_CODE = 446
EXPECTED_VERSION_NAME = "1.0.428"
EXPECTED_UPLOAD_SHA1 = "e0295d1191222324fd3f282718f83f148835e400"
EXPECTED_UPLOAD_SHA256 = "f45f803ce24e3428af262ec0e3669bb758d4647ce3d59bf62fd0fb1840a6b45b"
EXPECTED_CLOSED_TRACK = "Hubaish Closed Test"
EXPECTED_CLOSED_CODE = 430
PREVIOUS_PRODUCTION_CODE = 445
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
        fail(f"Expected exactly one {track_name!r} track; found {len(rows)}.")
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


def verify_build_run(run_id: str, source_file: Path) -> None:
    if not run_id.isdigit():
        fail("BUILD_RUN_ID must be the numeric ID of the selected successful build workflow.")
    if not source_file.is_file():
        fail("The build-source.json provenance file is missing from the downloaded artifact.")
    try:
        source = json.loads(source_file.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        fail("The build-source.json provenance file is invalid.")
    if source.get("run_id") != run_id:
        fail("The downloaded artifact run ID does not match BUILD_RUN_ID.")
    if source.get("workflow") != EXPECTED_BUILD_WORKFLOW:
        fail("The downloaded artifact was not produced by the approved 446 build workflow.")
    if source.get("repository") != EXPECTED_REPOSITORY:
        fail("The downloaded artifact repository identity is invalid.")
    if source.get("branch") != "release/1.0.428-build446" or source.get("event") != "workflow_dispatch":
        fail("The 446 artifact must come from a manually dispatched workflow on main.")
    if not isinstance(source.get("commit"), str) or len(source.get("commit")) != 40 or any(char not in "0123456789abcdef" for char in source.get("commit", "").lower()):
        fail("The downloaded AAB artifact does not contain a valid source commit from the authorized 1.0.428 release branch.")


def artifact_sha256(aab: Path, sums: Path) -> str:
    actual = hashlib.sha256(aab.read_bytes()).hexdigest()
    if not sums.is_file():
        fail("The downloaded artifact checksum manifest is missing.")
    expected = None
    for line in sums.read_text(encoding="utf-8").splitlines():
        parts = line.strip().split()
        if len(parts) >= 2 and parts[-1].replace("*", "").endswith(aab.name):
            expected = parts[0].lower()
            break
    if not expected or len(expected) != 64:
        fail("The checksum manifest has no valid SHA-256 entry for the AAB.")
    if actual != expected:
        fail("The AAB checksum does not match the downloaded checksum manifest.")
    return actual


def verify_upload_certificate(certificate_file: Path) -> None:
    if not certificate_file.is_file():
        fail("The signed artifact certificate fingerprint file is missing.")
    values = {}
    for line in certificate_file.read_text(encoding="utf-8").splitlines():
        if "=" in line:
            key, value = line.split("=", 1)
            values[key.strip().upper()] = value.strip().replace(":", "").lower()
    if values.get("SHA1") != EXPECTED_UPLOAD_SHA1:
        fail("The signed AAB does not match the existing Play Upload key SHA-1.")
    if values.get("SHA256") != EXPECTED_UPLOAD_SHA256:
        fail("The signed AAB does not match the existing Play Upload key SHA-256.")


def verify_preflight(tracks: list[dict], bundles: list[dict]) -> None:
    production = releases_for(tracks, "production")
    one_release(production, "completed", PREVIOUS_PRODUCTION_CODE)
    if len([item for item in production if codes(item)]) != 1:
        fail("Production contains an unexpected additional versioned release.")
    if any(str(item.get("status") or "").casefold() in {"inprogress", "draft"}
           for item in production if codes(item)):
        fail("Production has a versioned draft or in-progress rollout.")

    closed = releases_for(tracks, EXPECTED_CLOSED_TRACK)
    one_release(closed, "completed", EXPECTED_CLOSED_CODE)
    if any(str(item.get("status") or "").casefold() in {"inprogress", "draft"}
           for item in closed if codes(item)):
        fail("The protected Closed Test track has a versioned draft or in-progress rollout.")

    uploaded = set()
    for bundle in bundles:
        try:
            code = int(bundle.get("versionCode", 0))
        except (TypeError, ValueError):
            continue
        if code > 0:
            uploaded.add(code)
    highest = max(uploaded, default=0)
    if highest != PREVIOUS_PRODUCTION_CODE or EXPECTED_VERSION_CODE in uploaded:
        fail(
            f"Expected bundle history to end at 445 with 446 unused; "
            f"highest={highest}, 446Present={EXPECTED_VERSION_CODE in uploaded}."
        )
    for row in tracks:
        for release in row.get("releases") or []:
            if EXPECTED_VERSION_CODE in codes(release):
                fail(f"versionCode 446 already exists on track {row.get('track')!r}.")


def api_json(session: AuthorizedSession, method: str, url: str, *, payload=None, timeout=60) -> dict:
    response = session.request(method, url, json=payload, timeout=timeout)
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


def commit_with_review_guard(session, edit_url: str):
    return session.post(
        edit_url + ":commit",
        params={"changesInReviewBehavior": "ERROR_IF_IN_REVIEW"},
        data=b"",
        headers={"Content-Length": "0"},
        timeout=90,
    )


def readback(session, edits_url: str) -> tuple[list[dict], str]:
    read_id, read_url = open_edit(session, edits_url)
    try:
        tracks = api_json(session, "GET", read_url + "/tracks").get("tracks") or []
        return tracks, read_url
    except BaseException:
        discard_edit(session, read_url)
        raise


def write_report(report: dict) -> None:
    target = Path("play-production-446-report.json")
    target.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    summary = os.environ.get("GITHUB_STEP_SUMMARY")
    if summary:
        with open(summary, "a", encoding="utf-8") as handle:
            handle.write("# Hubaish Production 1.0.428 / 446\n\n")
            handle.write(f"- Result: **{report['result']}**\n")
            handle.write(f"- AAB SHA-256: `{report['aabSha256']}`\n")
            handle.write(f"- Production 445 baseline verified before upload: **{report['productionPreflight445Confirmed']}**\n")
            handle.write(f"- Production 446 completed: **{report['production446Completed']}**\n")
            handle.write(f"- Closed Test 430 preserved: **{report['closedTest430Preserved']}**\n")
            handle.write(f"- Review guard: **{report['reviewGuard']}**\n")
            if report.get("detail"):
                handle.write(f"- Detail: {report['detail']}\n")


def main() -> None:
    package = os.environ.get("PLAY_PACKAGE_NAME", "").strip()
    run_id = os.environ.get("BUILD_RUN_ID", "").strip()
    if package != EXPECTED_PACKAGE:
        fail(f"Package lock failed: expected {EXPECTED_PACKAGE}.")
    if not run_id.isdigit():
        fail("BUILD_RUN_ID must be the numeric ID of the successful 446 build workflow.")
    if os.environ.get("GITHUB_REPOSITORY") != EXPECTED_REPOSITORY:
        fail("Repository identity lock failed.")
    if os.environ.get("GITHUB_REF") != EXPECTED_REF:
        fail("Publishing is restricted to refs/heads/main.")
    aab = Path("release-out/hubaish-smart-guide-1.0.428-446.aab")
    sums = Path("release-out/SHA256SUMS.txt")
    certificate = Path("release-out/release-certificate.txt")
    build_source = Path("release-out/build-source.json")
    verify_build_run(run_id, build_source)
    if not aab.is_file() or aab.stat().st_size < 1_000_000:
        fail("The signed AAB artifact is missing or implausibly small.")
    actual_sha = artifact_sha256(aab, sums)
    verify_upload_certificate(certificate)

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
        "productionPreflight445Confirmed": False,
        "production446Completed": False,
        "closedTest430Preserved": False,
    }
    try:
        initial_tracks = api_json(session, "GET", edit_url + "/tracks").get("tracks") or []
        initial_bundles = api_json(session, "GET", edit_url + "/bundles").get("bundles") or []
        verify_preflight(initial_tracks, initial_bundles)
        report["productionPreflight445Confirmed"] = True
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
                {"language": "ar", "text": "Ø±ÙØ¹ Ø¢Ù…Ù† Ù„Ù„ØµÙˆØ± ÙˆØ§Ù„ÙÙŠØ¯ÙŠÙˆÙ‡Ø§Øª Ù„Ù„Ù…Ø±Ø§Ø¬Ø¹Ø©ØŒ ÙˆÙ…Ø¹Ø§ÙŠÙ†Ø§Øª Ø®Ø§ØµØ© Ù„Ù„Ù…Ø´Ø±ÙÙŠÙ†ØŒ ÙˆØ·Ø§Ø¨ÙˆØ± Ù…ÙˆØ­Ù‘Ø¯ Ù„Ù„ÙˆØ³Ø§Ø¦Ø·ØŒ ÙˆØªØ­Ø³ÙŠÙ† Ù†ÙˆØ§ÙØ° Ø§Ù„Ù…Ù„ÙØ§Øª ÙˆØ±ÙˆØ§Ø¨Ø· Ø§Ù„ØªÙˆØ§ØµÙ„."},
                {"language": "en-US", "text": "Secure media review uploads, private moderator previews, a unified media queue, and improved profile dialogs and contact links."},
            ],
        }
        update_response = session.put(
            edit_url + "/tracks/production",
            json={"track": "production", "releases": [completed_release]},
            timeout=60,
        )
        if not update_response.ok:
            fail(f"Google Play Production track update failed ({update_response.status_code}): {update_response.text[:1500]}")

        commit = commit_with_review_guard(session, edit_url)
        if commit.ok:
            committed = True
            report["result"] = "production_completed_100"
            report["production446Completed"] = True
        elif review_blocked(commit):
            report["existingReviewDetected"] = True
            report["reviewGuard"] = "CHANGES_ALREADY_IN_REVIEW"
            report["result"] = "blocked_existing_review_preserved"
            report["detail"] = (
                "Google Play explicitly reported CHANGES_ALREADY_IN_REVIEW. "
                "The current review was not cancelled. The uncommitted edit is discarded; "
                "the signed 446 AAB remains in the GitHub artifact for later submission."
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
            one_release(production_after, "completed", EXPECTED_VERSION_CODE)
            if len([item for item in production_after if codes(item)]) != 1:
                fail("Production read-back contains an unexpected additional versioned release.")
            if any(str(item.get("status") or "").casefold() == "inprogress"
                   for item in production_after if codes(item)):
                fail("Production read-back shows an unexpected staged rollout.")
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
