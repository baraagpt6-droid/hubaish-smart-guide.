#!/usr/bin/env python3
"""Remove only a failed versionCode 430 draft from Hubaish Closed Test.

Fail closed unless Production is empty and the exact track contains either:
- the sole completed 429 plus the sole draft 430 (remove only draft 430), or
- one completed release, 429 or 430, and no draft (no-op verification).

This script never reads or writes tester configuration or any other track.
"""
import os
from urllib.parse import quote

import google.auth
from google.auth.transport.requests import AuthorizedSession

PACKAGE = "com.hubaish.guide"
TRACK = "Hubaish Closed Test"
REPOSITORY = "baraagpt6-droid/hubaish-smart-guide."
REF = "refs/heads/main"
DRAFT_CODE = 430
PREVIOUS_CODE = 429
COMPLETED_CODE = 430
SCOPE = "https://www.googleapis.com/auth/androidpublisher"
API = "https://androidpublisher.googleapis.com/androidpublisher/v3"


def fail(message):
    raise SystemExit(message)


def codes(release):
    result = set()
    for raw in release.get("versionCodes") or []:
        try:
            value = int(raw)
        except (TypeError, ValueError):
            continue
        if value > 0:
            result.add(value)
    return sorted(result)


def request(session, method, url, *, payload=None, purpose):
    response = session.request(method, url, json=payload, timeout=60)
    if not response.ok:
        fail(f"{purpose} failed (HTTP {response.status_code}): {response.text[:1000]}")
    return response.json() if response.content else {}


def open_edit(session, edits_url, purpose):
    result = request(session, "POST", edits_url, payload={}, purpose=purpose)
    edit_id = result.get("id")
    if not edit_id:
        fail("Google Play returned no edit ID.")
    return f"{edits_url}/{quote(str(edit_id), safe='')}"


def discard_edit(session, edit_url):
    try:
        response = session.delete(edit_url, timeout=30)
        if not response.ok and response.status_code not in (404, 410):
            print(f"::warning::Temporary Play edit cleanup returned HTTP {response.status_code}.")
    except Exception as exc:
        print(f"::warning::Could not discard temporary Play edit: {exc}")


def read_tracks(session, edit_url):
    return request(
        session, "GET", f"{edit_url}/tracks", purpose="Reading Google Play track state"
    ).get("tracks") or []


def target_track(rows):
    matches = [
        row for row in rows
        if str(row.get("track") or "").strip().casefold() == TRACK.casefold()
    ]
    if len(matches) != 1:
        fail(f"Expected exactly one {TRACK} track; found {len(matches)}.")
    return matches[0]


def production_codes(rows):
    return sorted({
        code
        for row in rows
        if str(row.get("track") or "").strip().casefold() == "production"
        for release in (row.get("releases") or [])
        for code in codes(release)
    })


def inspect_state(rows):
    production = production_codes(rows)
    if production:
        fail(f"Production must remain empty; found versionCodes {production}. No change committed.")
    target = target_track(rows)
    releases = target.get("releases") or []
    drafts = [
        item for item in releases
        if str(item.get("status") or "").strip().casefold() == "draft"
    ]
    completed = [
        item for item in releases
        if str(item.get("status") or "").strip().casefold() == "completed"
    ]
    in_progress = [
        item for item in releases
        if str(item.get("status") or "").strip().casefold() == "inprogress"
    ]
    if in_progress:
        fail("An in-progress Hubaish Closed Test rollout exists. No change committed.")

    if len(drafts) == 1 and codes(drafts[0]) == [DRAFT_CODE]:
        if len(completed) != 1 or codes(completed[0]) != [PREVIOUS_CODE]:
            fail(
                "Draft 430 may be removed only while the sole completed release is 429; "
                f"completed={[codes(item) for item in completed]}. No change committed."
            )
        return target, drafts[0], completed[0]

    if drafts:
        fail(
            "Cleanup may remove only the sole draft versionCode 430; "
            f"found drafts={[codes(item) for item in drafts]}. No change committed."
        )

    if len(releases) != 1 or len(completed) != 1 or codes(completed[0]) not in ([PREVIOUS_CODE], [COMPLETED_CODE]):
        fail(
            "With no draft, the track must contain exactly one completed 429 or 430 release; "
            f"statuses={[item.get('status') for item in releases]} "
            f"codes={[codes(item) for item in releases]}."
        )
    return target, None, completed[0]


def main():
    if os.environ.get("GITHUB_REPOSITORY") != REPOSITORY:
        fail("Repository identity lock failed.")
    if os.environ.get("GITHUB_REF") != REF:
        fail("Cleanup is restricted to refs/heads/main.")
    if os.environ.get("PLAY_PACKAGE_NAME", "").strip() != PACKAGE:
        fail(f"Package lock failed; expected {PACKAGE}.")
    if os.environ.get("PLAY_TRACK", "").strip() != TRACK:
        fail(f"Track lock failed; only {TRACK} is permitted.")

    credentials, _ = google.auth.default(scopes=[SCOPE])
    session = AuthorizedSession(credentials)
    app = quote(PACKAGE, safe="")
    edits_url = f"{API}/applications/{app}/edits"
    track_path = f"/tracks/{quote(TRACK, safe='')}"

    edit_url = open_edit(session, edits_url, "Opening exact versionCode 430 cleanup edit")
    committed = False
    removed = False
    active_code = None
    try:
        _, draft, completed = inspect_state(read_tracks(session, edit_url))
        active_code = codes(completed)[0]
        if draft is not None:
            # Preserve the completed 429 object exactly; remove only draft 430.
            saved = request(
                session,
                "PUT",
                edit_url + track_path,
                payload={"track": TRACK, "releases": [dict(completed)]},
                purpose="Removing only the failed versionCode 430 draft",
            )
            if str(saved.get("track") or TRACK) != TRACK:
                fail("Google Play returned an unexpected track after draft cleanup.")
            request(
                session, "POST", f"{edit_url}:commit", payload={},
                purpose="Committing exact versionCode 430 draft cleanup",
            )
            committed = True
            removed = True
    finally:
        if not committed:
            discard_edit(session, edit_url)

    readback_url = open_edit(session, edits_url, "Opening fresh versionCode 430 cleanup read-back")
    try:
        rows = read_tracks(session, readback_url)
        _, remaining_draft, completed = inspect_state(rows)
        if remaining_draft is not None:
            fail("Fresh Play API read-back still contains versionCode 430 draft.")
        active_code = codes(completed)[0]
    finally:
        discard_edit(session, readback_url)

    print(
        f"VERIFIED: Hubaish Closed Test draft 430 removed={removed}; "
        f"sole completed versionCode={active_code}; Production versionCodes=0."
    )
    print("Tester list, tester opt-in, 14-day settings and all other tracks were not read or changed.")
    output = os.environ.get("GITHUB_OUTPUT")
    if output:
        with open(output, "a", encoding="utf-8") as handle:
            handle.write(f"draft_430_removed={'true' if removed else 'false'}\n")
            handle.write(f"completed_version_code={active_code}\n")
            handle.write("production_version_codes=0\n")


if __name__ == "__main__":
    main()
