# AGENTS.md — Hubaish Smart Guide

Read this file before changing the repository. Keep its durable release rules aligned with PROJECT_MEMORY.md. Update both files when project identity, the security model, or release policy changes.

## Current owner override — Zero-AAB Live Ops and release 1.0.424 (2026-12-22)

This section is the current owner-approved instruction and takes precedence over older dated release examples below. The repository name, including its trailing period, is immutable. Work only in this repository; never access Dalilna.

### Server-driven content is the default
- For any request to add or update إعلاميو حبيش, أقلام حبيش, مبادرة, إعلان/banner, media profile, emergency number, or another approved public content item, use `node scripts/publish-live-content.mjs upsert ...` against the production Worker/D1. The command is idempotent by `section + slug`, sanitizes tracking parameters, allows `mailto:` only for email-platform links, strips internal/private object keys, blocks the protected seed IDs, checks the version bump, and verifies the public item with HTTP 200.
- For large changes, config replacement, icon/audio updates, or deletion, create a remote D1 export first. Config replacement and deletion require `--backup`; the CLI makes those backups outside the repository and reports the path and SHA-256.
- Any successful app-content insert/update/delete or app-config change must increment `config_version` exactly once. Verify `/public/app-config` and `/public/app-content` after the write. Never leave test data or test feature flags in production.
- Do not rebuild an AAB for content-only, price-source, emergency-number, initiative, media-directory, or banner data changes. Build an AAB only for shipped web/JavaScript/CSS/Service Worker, native, permission, or manifest changes.
- Read `docs/LIVE_OPS_PLAYBOOK.md` before modifying live content, D1/KV, Worker config, or telemetry. Never expose personal notes, credentials, OTPs, stack traces, email addresses, raw URLs, phone numbers, or IP addresses in telemetry or public content.
- Emergency telephone records use `app_content_items.section='emergency_numbers'`; validate digit-only numbers and labels, preserve 191/199 as local fallback, and do not add other numbers without a verified source.

### Remote feature controls and recovery
- `/public/app-config` and `/public/app-content` share the monotonic D1 `config_version`; their ETags must include that version. Keep the client’s last-known-good snapshot on malformed responses or offline failures.
- Feature flags are boolean kill-switches applied to actual DOM sections. Current keys include `media_directory`, `hubaish_pen`, `initiatives`, `banners`, `lost_found`, `service_faults`, `daily_rates`, `exchange_rates`, `emergency`, `emergency_numbers`, and `settings`. A flag value of `false` hides/disables that section; production must remain `{}` unless the owner explicitly requests a live incident switch.
- The early `www/runtime-guard.js` is the sole browser telemetry sender. It sends only `kind`, `code`, `appVersion`, and `platform` to `POST /api/client-error`. Never add error messages, stack traces, filenames, URLs, user/account fields, phone numbers, or raw IPs.
- The Service Worker may activate and delete an old cache only after all required new shell assets are cached. Preserve local last-known-good assets and provide a bounded retry/offline recovery response.
- Anonymous daily telemetry summaries are read with `.\scripts\read-client-error-telemetry.ps1 -Date ([DateTime]::UtcNow.ToString('yyyy-MM-dd'))`; the command prints aggregates only, never raw keys or event records.

### Version and store state
- Production 1.0.424 / Build 442 is now confirmed completed at 100% through Google Play Publishing API commit and track read-back (2026-12-22); 1.0.423 / 441 is the previous Production release. Hubaish Closed Test 430 remains protected and unchanged. For the next release, discover the next unused versionCode with a read-only Play preflight; never assume it.
- After the 2026-12-22 Play Publishing API read-back confirmed Production 442 completed at 100%, D1 was conditionally advanced to `latest_version=1.0.424` and `config_version=6`; public `/public/app-config` returned HTTP 200 with those values. For every future release, keep `latest_version` unchanged until the corresponding Production release is verified completed and available. Keep `PLAY_REVIEW_ENABLED="1"`.
- Production promotion must use `changesInReviewBehavior=ERROR_IF_IN_REVIEW`. If Google returns `CHANGES_ALREADY_IN_REVIEW`, stop that commit, discard the uncommitted Play Edit, preserve the existing review, and keep the signed artifact. Never cancel a review or use `CANCEL_IN_REVIEW_AND_SUBMIT`.
- Play Console App access, Data safety, App signing certificate fingerprints, and Android Vitals may be edited/verified only in the owner's visible, headed Chrome session with account `baraagpt6@gmail.com`. Do not use the background BCD browser for those UI actions. Never use `baraauthm@gmail.com`.

## Owner-enforced operating rules — 2026-12-07 (highest priority)

This directive is the current owner-approved operating contract. It supersedes conflicting historical release examples, old one-shot marker instructions, and any older permission to publish a Play release.

### Google Play Production release state — 2026-12-13 (supersedes earlier 432 / Closed-Test-only candidate rules)

- User instruction on 2026-12-13 explicitly authorizes preparing Hubaish 1.0.417 / versionCode 435 for the Production track. This is the current release candidate; prior 1.0.414 / 432 preparation notes remain historical.
- Treat the user's statement that 431 and 432 were previously uploaded to Production as owner-reported until the live Play API preflight confirms the current Production state.
- Before any signed build, the read-only preflight_production_435 mode must confirm exactly one completed Production release at versionCode 432, zero versioned Production drafts, no in-progress Production rollout, versionCode 435 unused across every track and uploaded bundle, and every existing uploaded versionCode below 435. Any mismatch is a hard stop; never bypass or weaken this preflight.
- The preflight also requires package com.hubaish.guide, release name 1.0.417, the exact Hubaish Closed Test track for the read-only track inventory, and zero versioned Closed Test drafts. It performs no Play track write, bundle upload, or promotion.
- Build only through .github/workflows/build-production-aab.yml. It uses GitHub OIDC / WIF for the read-only Play preflight, the existing KEYSTORE_BASE64, KEYSTORE_PASSWORD, KEY_ALIAS, and KEY_PASSWORD secrets, and emits a signed AAB artifact only. It does not upload or publish to Google Play.
- Never use either local Debug keystore, generate a replacement upload key, rotate the Play upload key, or expose signing material. Verify the AAB certificate fingerprint against the existing upload key before use.
- Verified 2026-12-13 build result: GitHub Actions run 49074950214 succeeded on commit 7b9782b947cd9042407d1bed228caec67aaf337a. Signed AAB artifact `hubaish-production-1.0.417-435` (artifact ID 16659454437) contains `hubaish-smart-guide-1.0.417-435.aab`, 15,081,266 bytes, SHA-256 `111a2edf757c49d19c04ece4ef365856b44f45db0655a6eea0246b2688f10c17`. CI verified the signer fingerprint equals the existing Play upload certificate; independent `jarsigner -verify` returned `jar verified`. This artifact has not been uploaded to Play. The owner computer BARAA is currently offline; do not retry BCD until the owner says it is awake/online.
- Production upload and submission are manual actions in the owner's authenticated Chrome window. The explicitly requested rollout is 100% using the already selected country/region set; preserve the existing country targeting and do not change the store icon, screenshots, listing metadata, Data safety, or tester cohort.
- Submit only after the exact 1.0.417 / 435 AAB is confirmed in the Production draft and Publishing overview contains only the intended Production release changes. If unrelated changes are pending, do not submit them as part of this release.
- The user reports baraagpt6@gmail.com has Admin access and snahi2020@gmail.com is the Account owner. Use only the account actually signed in and its granted Console permissions; never impersonate another account or bypass a permission denial. If the Admin role cannot submit the release, stop and leave the draft for the Account owner.
- A connected, visible Chrome session is mandatory for Production UI changes. If that browser connection is unavailable, finish local/CI preparation only and report the Console state as unverified. Never infer review status from GitHub Actions.
- Keep the Closed Test cohort, tester list, opt-in URL, and 14-day eligibility state unchanged. The automated Google Play release workflow remains Closed-Test-only; no GitHub workflow may upload to or promote a Production release.

### Project isolation — Hubaish Smart Guide only (non-negotiable)

- When work starts from `C:\Projects\hubaish-smart-guide` or the conversation is dedicated to Hubaish Smart Guide, the only permitted application is package `com.hubaish.guide`, and the only permitted repository is `baraagpt6-droid/hubaish-smart-guide.` on branch `main` unless the owner explicitly requests a separate branch within this same repository.
- Do not open, inspect, enumerate, fetch, switch to, or modify any other app, package, repository, developer account, project folder, or workspace on GitHub, Google Play Console, or BARAA. This prohibition includes Dalilna, Souq Hubaish, and every other project.
- Do not navigate Play Console to another app or developer account. Do not run GitHub commands against another repository. Do not inspect or open another project's laptop folder while this project context is active.
- Work on another app or project only in a separate conversation and a separate dedicated local folder/workspace, and only after the owner explicitly requests that project.
- Keep the canonical repository at `C:\Projects\hubaish-smart-guide`. Do not rename or move it. New project files, generated outputs, shortcuts, tests, and scripts must target this project only.
- If a task cannot be completed without crossing this boundary, stop and explain the blocker instead of accessing the other project.

### Dual-device development and synchronization

- Canonical repository: baraagpt6-droid/hubaish-smart-guide. (repository name includes the final period); canonical branch: main.
- Local project path on the authorized laptop BARAA: C:\Projects\hubaish-smart-guide.
- Cloud-first mode: when working from the phone or while BARAA is offline, develop web, Worker/server, and documentation changes through GitHub. Use a commit or PR title containing [pages-only] for this web/docs-only stream. Keep Android release and Google Play publication paths untouched.
- Laptop mode: use only the owner-authorized BARAA computer through Bridge Control Delegate. At the start of each local session, verify the device and run git pull --ff-only origin main from the canonical repository before editing.
- After local changes, run the appropriate tests, review the diff, commit, and push to the canonical GitHub branch so mobile and laptop remain synchronized. Do not push unreviewed generated files, signing material, or changes to Play workflows/markers.
- Desktop sync helper: مزامنة دليل حبيش.bat. It performs only a fast-forward pull of origin/main; it does not push or perform any Play action.
- Required local workspace: C:\Projects\hubaish-smart-guide. Install Node dependencies with npm install. The repository requires Node.js 22 or later.
- Local signing vault: C:\Projects\_Keys_Vault\GooglePlay\, outside the repository. Windows ACLs are restricted to the current BARAA\baraa user, SYSTEM, and local Administrators. The folder ACL is access control, not encryption; never leave passwords, tokens, or private keys in source control, logs, or plaintext documentation.
- Keep signing extensions and common Android signing property files ignored in .gitignore: *.jks, *.keystore, *.p12, *.pfx, key.properties, and keystore.properties. Keep the vault outside the Git working tree.
- Use the GitHub CLI device login only through the official gh auth login --web flow. The owner must complete the browser approval personally; never read, store, or share the resulting token.

## Transparent operation and visible browser policy — 2026-12-07

- Never perform commands, file edits, saves, uploads, or pushes silently. Before each consequential action, explain in plain Arabic what will run, which exact file or resource it targets, and whether it changes state. During execution, report meaningful output and errors. Afterward, state the verified result.
- Google Chrome is the primary and approved browser for every visual browsing task, web-page inspection, and sign-in on BARAA because the owner's accounts and sessions are stored there. Use the connected Chrome window in visible/headed mode and verify the active page with an actual desktop screenshot. Brave is the approved fallback only when Chrome is unavailable. Microsoft Edge is strictly prohibited: never launch it, open it, navigate it, inspect it, or automate it in any future step. Do not describe a BCD automation browser as visible when it is running in a separate background session.
- If a visible browser connection is unavailable, disclose that limitation and show an actual screenshot of the laptop screen or the exact page text being read, step by step. Do not claim that an action succeeded unless the resulting page state or screenshot confirms it.
- For every file save or edit, report the exact filename, absolute path, and concise change summary. Before any git push, report the branch and staged-file/diff summary. After a successful push, report the resulting commit and changed paths. Never claim sync, upload, or push success without a successful tool result and a state check.
- Never write or expose passwords, access tokens, one-time device codes, or private keys in repository files, logs, or user-facing output. Store approved account metadata only in the local restricted vault outside Git.
## Repository identity
- Exact repository: baraagpt6-droid/hubaish-smart-guide. The final period is part of the GitHub repository name.
- Active branch: main.
- App: دليل حبيش / Hubaish Smart Guide.
- Android package: com.hubaish.guide.
- Repository ID: 1469488424.
- Architecture: Arabic-first offline-capable PWA with a Capacitor 8.6.2 Android shell. Web sources are under www/; Android is generated and synchronized by CI.
- Main app files: www/app.js, www/catalog.js, www/features.js, www/github-cms.js.

## Repository layout and generated Android workspace

- `www/` — the complete web/PWA client: HTML entry page, JavaScript modules, CSS, icons, assets, offline Service Worker, manifests, and JSON data. Main entry points include `www/index.html`, `www/app.js`, `www/catalog.js`, and `www/features.js`.
- `cloudflare-worker/` — server-side Cloudflare Worker implementation, Wrangler configuration, API tests, and the Worker-specific README.
- `.github/workflows/` — GitHub Actions automation for validation, Pages, Worker deployment, Android CI, and guarded Google Play workflows. Keep the automated Closed Test workflow track-pinned; the authorized 435 Production artifact workflow is read-only for Play preflight and never publishes.
- `scripts/` — build verification, data export, Android generation/patch helpers, runtime audits, tests, and deployment support scripts.
- `android/` — generated local Capacitor Android project. It is intentionally excluded by `.gitignore`; the canonical tracked source is the Capacitor configuration plus `scripts/` and `www/`. Generate it with `npm run android:add`, then apply the project-native patches with `python scripts/patch-android-config.py`. Never force-add this generated folder to Git.
- `docs/` — project and service setup guides.
- `fastlane/` — Android listing metadata and the Fastlane upload configuration; signing secrets and keystores must remain outside Git.
- `play-store/` — source artwork and listing assets, not Play Console state.
- Root files such as `package.json`, `capacitor.config.json`, `.gitignore`, `README.md`, `AGENTS.md`, `PROJECT_MEMORY.md`, and `release-version.txt` define dependencies, app identity, repository policy, and version source.
- For the current Production candidate, `applicationId` remains `com.hubaish.guide`, `versionName` is `1.0.417`, and `versionCode` is `435`. Use the read-only Production preflight and artifact-only build workflow documented above; submit only through the authenticated Chrome UI when Console permissions allow.

## Google Cloud authentication — fixed WIF/OIDC configuration
Use GitHub OIDC with Workload Identity Federation only. Do not use a service-account JSON key.

- Google Cloud project ID: dalilna-play-automation-516000.
- Workload Identity Pool: projects/28058491662/locations/global/workloadIdentityPools/github-pool.
- Workload Identity Provider resource: projects/28058491662/locations/global/workloadIdentityPools/github-pool/providers/github-provider.
- Service account: dalilna-play-automation@dalilna-play-automation-516000.iam.gserviceaccount.com.
- Required API scope: https://www.googleapis.com/auth/androidpublisher.
- GitHub Actions permissions: contents: read and id-token: write.
- Allowed repository identity: baraagpt6-droid/hubaish-smart-guide. (repository ID 1469488424).
- Publishing ref: refs/heads/main only.
- Provider trust and IAM impersonation must remain restricted to this repository and main. Do not broaden trust to other repositories, branches, forks, or untrusted pull requests.
- The service account needs app-scoped Google Play access to com.hubaish.guide. The owner reported that the 13 available Play Console permissions were granted; re-check the live grant if Google Play API authorization fails.
- The WIF principal needs permission to impersonate this service account through roles/iam.workloadIdentityUser.

Never create or store service-account private keys. Never place credentials or private key material in source files, artifacts, logs, or documentation.

## Android signing
The workflow reuses the existing Play upload JKS. These GitHub Actions secrets must exist; document names only, never values:
- KEYSTORE_BASE64
- KEYSTORE_PASSWORD
- KEY_ALIAS
- KEY_PASSWORD

Do not generate or rotate an upload key without an explicit migration plan. Validate the keystore, password, alias, and AAB certificate fingerprint before uploading.

## Google Play policy — Hubaish only
- Package: com.hubaish.guide.
- The automated google-play-closed-testing.yml workflow is pinned to exactly Hubaish Closed Test. Do not redirect its PLAY_TRACK or add automated Production publishing.
- A separately authorized 1.0.417 / 435 Production release may be uploaded manually through the authenticated Chrome Console UI only after the read-only Production preflight and signed artifact checks pass.
- Push-triggered Google Play workflow runs ignore `.github/**`, `cloudflare-worker/**`, `scripts/**`, `*.md`, and `docs/**`. This excludes Worker-only PRs and repository workflow/docs maintenance from Google Play automation.
- Any other automatic push to main defaults to `verify_only`. It does not authenticate with Google Cloud, call the Google Play API, build an uploadable release AAB, upload to Play, or create/edit a Play draft. It performs local validation and may upload only a disposable verification artifact to GitHub Actions.
- Automatic Google Play publication is permitted only for a newly added, validated, supported `.publish-*` one-shot marker absent from the push parent commit. Manual `workflow_dispatch` mode selection is separate and explicit.
- The legacy root markers `.promote-416`, `.promote-416-retry` and `.promote-416-final` are one-shot approval-only paths for the exact existing 416 draft. They skip app build, screenshots, signing, AAB creation, artifacts and upload.
- The root marker `.publish-418` is a separately authorized, one-shot exception for the 28 November 2026 clean 418 release only. It must be newly added by the push (absent from its parent commit) and contain exactly `418`. It runs the complete source build, Playwright runtime audit, listing/screenshots validation, Android sync, signed Gradle `bundleRelease`, then retires only the exact obsolete 417 draft, uploads 418 as draft and promotes that exact draft to completed on `Hubaish Closed Test`.
- The 418 path is fail-closed: the resolver must find exactly one 417 draft and calculate 418; the retirement helper must find exactly 417 draft plus 416 completed, require Production to be empty, and verify 416 remains active after the draft removal. After the upload, the promoter requires exactly one 418 draft and replaces the previous completed track assignment; final API read-back must show exactly one completed 418 and zero versioned drafts. Any unexpected release code, status, track, package, repository or Production state aborts the operation.
- The `.publish-418` path must never read or modify `edits.testers`, the tester list, opt-in configuration, other testing tracks, or Production. The marker is consumed by parent-commit comparison; existing markers do not affect future pushes, which return to `verify_only`.
- The attempted 419 verify-only build on 28 November 2026 failed before producing an AAB because Maven Central returned HTTP 429 after four bounded Gradle retries. It did not authenticate to or write Google Play; the latest read-only monitor still showed 418 completed, zero versioned drafts on Hubaish Closed Test, highestSeenVersionCode 418, and Production empty.
- The root marker `.publish-420` is the separately owner-authorized one-shot build-and-publish path for Hubaish 1.0.403 only. It must be newly added by the push (absent from its parent commit) and contain exactly `420`. The workflow builds/tests the current source, signs versionCode 420 with the existing Play upload key, uploads it as a draft, promotes it to completed on the existing `Hubaish Closed Test` track, and verifies the committed release with a fresh API read-back.
- The 420 path is fail-closed: the resolver requires exactly one completed `418` on the target track, zero versioned drafts, no in-progress rollout, empty Production, highest uploaded bundle/versionCode exactly 418, and unused target code 420. It deliberately skips 419 because the attempted 419 job failed before AAB creation. The promoter requires exactly one 420 draft and may replace only the existing completed 418; final read-back must show exactly one completed 420, zero versioned drafts, and unchanged empty Production. It does not retire 417 again.
- The `.publish-420` path must never read or modify `edits.testers`, tester lists, opt-in configuration, other testing tracks, or Production. It only replaces the release assignment on the same existing Hubaish Closed Test track. Parent-commit comparison makes the marker single-use; ordinary later pushes return to `verify_only`.
- workflow_dispatch defaults to verify_only and supports an explicit expected_version_code for promotion.
- Promotion requires exactly one target-track draft whose complete versionCodes list equals the explicit expected code. It fails closed on draft count, duplicate code, package, repository, ref or track mismatch.
- Google permits one completed release per track. Promotion replaces the previous completed track assignment with the requested newer versionCode as the single completed release. The older bundle remains in Play's uploaded-bundle history, but its lower code is no longer assigned to the active target track. The promoter verifies the exact state after commit and never builds or uploads an AAB.
- Fastlane's automated upload lane must reject every release status other than draft.
- Production mutations remain prohibited to workflows, Fastlane lanes, and helpers. The sole current exception is a manually operated Console UI release of the explicitly authorized 1.0.417 / 435 candidate; automated code may only inspect Production read-only and build an artifact. Preserve the existing 100% country targeting and do not alter unrelated Play settings.
- Never infer Google Play review completion from a successful GitHub Actions run or API commit. Report the state returned by Google Play.

## Release workflow and implementation
- Main workflow: .github/workflows/google-play-closed-testing.yml.
- Version name source: release-version.txt.
- Listing source: fastlane/metadata/android/ with ar and en-US locale folders.
- Upload lane: android upload_closed_testing in fastlane/Fastfile.
- Track/version resolver: scripts/resolve-play-release.py.
- Manual approval script: scripts/promote-play-draft.py.
- One-shot old-draft retirement helper: scripts/retire-obsolete-play-draft.py. It removes only versionCode 417 from the exact target track after a signed 418 AAB has passed all app tests; it never touches tester settings or Production.
- Build/static verifier: scripts/verify-build.mjs.
- Inspect these files together before changing release logic.
- Resolver must find the exact Hubaish Closed Test track or fail. It must never silently fall back to another track.
- Next versionCode must be greater than every existing Play release/bundle versionCode. Never reuse a code.
- Build and sign an Android App Bundle (AAB) for preview_draft. Upload AAB, bilingual listing text, graphics, and screenshots with status draft.
- Workflow generates and validates Arabic and English Play listing assets and eight phone screenshots.
- verify_only does not authenticate to Google Cloud or call/upload to Google Play; it builds a disposable signed verification AAB and uploads that validation artifact only to GitHub Actions.
- The Google Play workflow does not build or publish a signed Release APK or GitHub APK prerelease.
- After each draft upload, read the track back from Google Play, verify expected versionCode and draft status, and prove Production versionCodes are unchanged.
- Validate YAML, Python, Ruby, JavaScript syntax and static release-policy checks before finalizing changes.

## Application boundaries and factual integrity
- The app is a local guide to Hubaish, Yemen. Preserve its historical and geographic scope.
- Public geography is restricted to Hubaish District, Ibb Governorate. Do not retain comparison entries, historical administrative units, biographies, families, or landmarks from outside the district. Unknown locality must remain unpublished or explicitly unverified.
- The project has 22 current Hubaish sub-districts. Suhban is a related historical region and must not be inserted into the current 22 sub-district list.
- Do not present unverified locations, historical claims, sources, images, or attribution details as facts.
- The 22-name list from the 27 November 2026 project report is a reference list pending district-administration confirmation, not a certified administrative instrument.
- Heritage knowledge lives in www/data/heritage-knowledge.json and is rendered by www/knowledge.js. The Marwaha wood-inscription image must remain branded and opened through the watermarked viewer; never add a public raw-image link.
- Community author, family/CV, archive, and marketplace submissions are private Cloudflare KV moderation records. Public output includes approved records only. Super-admin review is required. Preserve owner/investigator attribution and explicit publishing consent.
- Worker request bodies use a bounded streaming JSON reader: 16 KiB for ordinary/auth/admin requests, 480 KB for community submissions, and 700 KB for published content. Reject invalid content types, malformed UTF-8/JSON, and over-limit bodies before KV writes.
- Bootstrap failures are rate-limited per hashed source IP (6 per 15 minutes); login failures are limited per hashed IP/username (8) and per hashed IP (30) in a 15-minute window. These KV counters are best-effort under concurrent requests because KV is eventually consistent; do not describe them as strict edge-level rate limits.
- Worker 5xx responses must not reveal internal exception messages. Keep public submission state pending and require authenticated super_admin approval for publish/reject actions.
- Production Worker CORS allowlist is restricted to these three exact app origins: `https://baraagpt6-droid.github.io`, `https://localhost` (Android Capacitor WebView), and `capacitor://localhost`. Do not add arbitrary localhost ports, preview origins, or wildcard origins; proxy read-only Worker checks through the Node Playwright harness instead.
- Every `/review/*` route, including visitor-photo review, is super_admin-only. Public community submissions are capped at 6 per 24 hours per hashed source IP using KV; because KV is eventually consistent, this remains a best-effort limit rather than an atomic global rate limiter.
- The generated Android Gradle files must place the Google Cloud Storage Maven Central mirror before every `mavenCentral()` declaration for Play AAB builds, retaining Maven Central as fallback. Apply this in `scripts/prepare-android-release.py` because native Gradle files are generated in CI.
- Preserve provenance rules in README.md and app data.
- App features include place search and filters, detail pages, favorites, a local assistant, itinerary tools, language selection, offline support, and estimated prayer times. Verify source before claiming any feature has shipped.
- UI languages currently include Arabic, English, Turkish, and French.

## Connected services and credentials
- Cloudflare Worker CMS endpoint documented by the project: https://hubaish-cms.baraagpt6.workers.dev. Verify live configuration before changing it.
- Resolve the active account subdomain and script route using `scripts/resolve-cloudflare-worker-url.mjs`; it reads Cloudflare API state, enables the named workers.dev route when disabled, and rejects any mismatch with the app and runtime-audit URL. Never infer the account subdomain from the Worker name.
- GitHub Pages serves the public web app.
- Do not expose Cloudflare credentials, administrator passwords, GitHub tokens, or Android signing secrets.
- Keep service bindings aligned with cloudflare-worker/wrangler.toml and deployment workflows.
- After Worker code changes, verify both `/health` and `/setup/status`; a passing health response must include KV, GitHub content-read, and session-secret checks.
- Administrator enumeration uses `admins:index` in KV, read with `ADMINS.get()`. A bounded cursor migration from existing `user:` records runs only while the index is absent/incomplete; verify records before indexing. KV-list failure returns `/setup/status` HTTP 200 with `setupRequired: false` and `adminIndexReady: false`, while `POST /setup` stays closed with HTTP 409. Keep the index synchronized for administrator create/edit/enable/disable/password-reset/delete. Health indicators are `kvGetOk`, `kvListOk`, and `adminIndexReady`; health must never trigger a KV list.
- Documentation-only changes to AGENTS.md and PROJECT_MEMORY.md must not trigger Pages or Cloudflare deployment.

## Engineering rules
- Node.js 22 or later.
- Install dependencies with npm install; build and verify with npm run build.
- Capacitor sync uses npx cap sync android.
- Native Android project is generated by CI; do not commit generated signing material.
- Do not claim build, upload, Play review, or production deployment succeeded without checking the actual workflow/API result.
- Never force-push or overwrite a branch ref to resolve a conflict. Inspect and reconcile first.

## Durable release checklist
1. Confirm exact repository, main branch, package, WIF provider, service account, and Hubaish Closed Test track.
2. Validate source build, bilingual assets, and screenshots.
3. Resolve a never-before-used versionCode from Google Play.
4. Sign the AAB with the existing upload key.
5. Upload only as draft.
6. Read back the draft and confirm Production is unchanged.
7. Leave ordinary draft publication to the separate publish_approved_release manual action. A one-shot exception requires a newly-added, exact-code marker and an explicit owner authorization; never generalize it to future pushes.

## Play status monitor and runtime audit
- Read-only monitor workflow: .github/workflows/play-status-monitor.yml.
- Monitor entry point: scripts/monitor-play-status.py.
- Run it manually with workflow_dispatch or automatically every day at 09:00 Asia/Kuala_Lumpur (01:00 UTC), and after each Google Play Closed Testing workflow run completes.
- Monitor uses the same fixed WIF provider/service account and Android Publisher scope. It must remain read-only: open a temporary Play edit, GET tracks/bundles only, then discard that temporary edit. It must never PUT a track, commit a release, or promote a draft.
- Report package com.hubaish.guide, exact track Hubaish Closed Test, latest active release, latest draft, draft count, alternate testing tracks containing version codes, and read-only Production status. Derive latest records dynamically from versionCodes; do not hardcode historical codes. Preserve the Edits.tracks review-queue and tester-list limitation.
- Runtime quality check: scripts/audit-runtime.mjs. It verifies mobile/tablet overflow, language/navigation, Service Worker activation, cache contents, offline home rendering, browser errors, and read-only Cloudflare /health and /setup/status checks.
- The Google Play preview workflow runs the runtime audit before generating/uploading its AAB. A failed app/UI/offline test must block the draft upload.
- Monitoring is read-only and must not alter releases. Never modify Production.
- Any app-store listing or rollout change that could affect an active review must wait until the current release status has been checked; do not claim review completion from a track status alone.

## Build reliability and live monitor findings
- Gradle may retry up to four times only when Maven Central returns HTTP 429. The retry delay is bounded (20s, 40s, 60s). Every other Gradle failure exits immediately; after the last 429, the build fails and no AAB is uploaded.
- On 2026-11-27T16:10:27Z, the read-only Play monitor returned 413 completed and 414 draft on Hubaish Closed Test, exactly one draft on that track, no alternate track version codes, and no Production version codes. It also found an empty draft record on the separate legacy Closed testing track without a versionCode; do not mutate that track automatically.
- The same runtime audit passed UI, layout, Service Worker/cache and offline checks, but the GitHub runner could not reach the Worker /health and /setup/status endpoints (fetch failed). Treat Worker connectivity as unverified until a successful live health run confirms it.


## Standing owner-submitted source integration rule
- When the owner supplies a photograph, scanned document, biography, family record, or heritage fact in a future conversation for this project, treat it as project intake without requiring the owner to repeat the instruction. Inspect the source, preserve provenance, source/owner attribution and evidence level, and prepare the relevant project data, knowledge index, gallery, archive, search and local-assistant updates within Hubaish District, Ibb Governorate only.
- Automatic intake does not authorize public disclosure. Require explicit publication rights and relevant consent for photographs, documents, biographies and family records. Keep family/personal data private until consent is clear; mark uncertain facts and locations as unverified and exclude out-of-district material.

## Live content and native Android speech
- Cloudflare Worker provides public `GET /api/live-content` backed by KV key `live-content:published`. Successful content writes update the GitHub source and KV snapshot. The client polls every 15 seconds while visible, persists its last snapshot in localStorage, and retains static/offline fallbacks. Cloudflare KV replication is eventually consistent; describe the pipeline as near-real-time, not simultaneous instant delivery to every edge.
- Authenticated `/admin/quick-add` supports gallery photos, archived image scans, historical-figure/biography records, authors and library works, family cards and marketplace listings. Image uploads are compressed to WebP and stamped with bilingual Hubaish branding; archive images also receive the in-app viewer watermark. District selection must stay limited to the existing 22-name Hubaish reference list. Public family/biography entries require the consent assertion and remain subject to super-admin review policy.
- Android microphone input uses generated `HubaishSpeechBridge.java` and `SpeechRecognizer`, with `RECORD_AUDIO` permission requested on first use. Keep the JS bridge restricted to the local Capacitor WebView. Do not add an incompatible speech plugin without a validated Capacitor 8 build.

 
## One-shot cleanup protection for the 421 preview
- The exact `.retire-421` marker is a one-time request to remove only a single accidental draft versionCode 421 from `Hubaish Closed Test`.
- `scripts/retire-421-preview-draft.py` must first confirm the same track contains exactly draft 421 plus completed 420, no in-progress release, and Production has no versionCodes. It must fail closed on any other state.
- After update, a fresh Google Play API read-back must show only completed 420 and no versioned drafts. Do not access or modify tester lists, opt-in configuration, the 14-day closed-test requirement, Production, or another application/track.

 
## 28 November 2026 — verified 421 draft cleanup
- The one-shot `.retire-421` action was consumed. Read-only monitor run 46152895865 independently confirmed `Hubaish Closed Test` contains only completed versionCode 420 (version 1.0.403), zero drafts, and Production contains zero versionCodes.
- Cleanup workflow 46152855285 reached its post-commit read-back; it reported failure only because the final Python result unpack expected three values where the verifier returned two. The helper is corrected and idempotent: a future exact invocation verifies the already-clean 420 state without writing anything.
- The `.retire-421` marker is removed after completion. Do not repeat cleanup unless a fresh, exact draft 421 is independently observed.


## 28 November 2026 — versionCode 422 release completed
- The one-shot `.publish-422` authorization was consumed and its marker removed. Do not recreate or reuse it.
- The released version is `1.0.404`, versionCode `422`, on the exact `Hubaish Closed Test` track. Read-only monitor run 46163233658 confirmed 422 as the sole active completed release, zero versioned drafts, empty Production, and no alternate tracks with version codes.
- Google Play publish workflow 46162434283 successfully built, signed, uploaded and promoted exact 422, replacing only completed 420. Its final redundant read step hit a transient HTTP 503; the subsequent independent read-only status monitor confirmed the completed 422 state.
- The legacy `Closed testing` row remains an empty unversioned draft and is not part of the target track. Do not modify it. Tester lists, opt-in state, other tracks and Production remain protected and untouched.
- `release-version.txt` is `1.0.404`. The next release must resolve to a versionCode strictly greater than 422 after a fresh Play bundle-history and track preflight. Production remains prohibited.


## 29 November 2026 — guarded 1.0.405 / versionCode 423
- The next release candidate is versionName `1.0.405`, versionCode `423`, package `com.hubaish.guide`, and exact track `Hubaish Closed Test`.
- The one-shot `.publish-423` marker must contain exactly `423`, be newly added in a push to `main`, and must never be reused. The resolver must read current Play state before bundle build and fail closed unless the target track contains exactly one completed 422 release, zero versioned drafts, no in-progress rollout, the Play bundle history ends at 422, code 423 is unused, and Production has no versionCodes.
- After upload, verify the exact 423 draft, promote only 423 on the existing Hubaish Closed Test track, then read back completed 423, zero versioned drafts and unchanged empty Production. Never access tester lists, opt-in state, track settings or the 14-day requirement.
- A source-only verification commit must include the `[verify-only]` marker in its commit message so ordinary changes cannot accidentally create a Play preview draft.
- The service-worker cache is `hubaish-guide-v1.0.405-423`; delete prior `hubaish-guide-*` caches and claim clients after activation.
- The public live-content endpoint uses a 15-minute localStorage stale-while-revalidate snapshot and public edge cache headers. Keep private CMS endpoints uncached.


## 28 November 2026 — version 1.0.405 / Google Play versionCode 423 completed
- The owner-authorized one-shot `.publish-423` marker was consumed by commit `c54b1585bc0ca2963b0f868a18c5cf626217a79a` and is removed in the follow-up documentation-only verification commit. Do not recreate or reuse it.
- Google Play workflow run `46174624740` successfully built, signed, uploaded, and promoted exact versionCode `423` / versionName `1.0.405` to `completed` on exact track `Hubaish Closed Test`.
- Independent read-only monitor run `46175044254` (checked at `2026-11-28T18:17:45Z`) confirmed only completed 423 on the target track, zero versioned drafts, Production versionCodes empty, no alternate tracks with version codes, and highestSeenVersionCode 423.
- The run preserved all tester lists, tester opt-in, closed-test settings, 14-day eligibility and every other track. The legacy alternate `Closed testing` row remained an empty, unversioned draft and was not modified.
- Signed AAB artifact run SHA-256: `6831602c7c62229d013412d8df1726d98464873b38e47fd12d551102b6969224`. The outer GitHub artifact SHA-256 was `98fd2e41f3e922bbe76299bf919229796a4b39fd0ba6fd507eed3973db341e24`.
- Playwright/runtime audit, graphics, screenshots and disposable AAB verification passed before the release build. GitHub Pages deploy run `46174624707` succeeded; Android side-build was intentionally skipped to avoid an unrelated generated versionCode.
- Production remains prohibited. Any future release requires a newly authorized, strictly higher unused code and a fresh read-only Play preflight.


## 29 November 2026 — 1.0.406 / Google Play versionCode 424 completed
- The owner-authorized, one-shot `.publish-424` marker was added by commit `73b06cb1fcfba1e13938962881b727c7d763ea08`, contained exactly `424`, and was consumed by Google Play Closed Testing workflow run `46205622053` (run #124).
- The workflow built and signed package `com.hubaish.guide`, versionName `1.0.406`, versionCode `424`; uploaded the signed AAB and listing assets; promoted only versionCode 424 to `completed` on the exact `Hubaish Closed Test` track; and verified the committed track using a fresh Google Play API read-back.
- Signed AAB SHA-256: `2c839f40dedba245690770f628372c3443fbab7c062c0ec42758fec7cd3e39fe`.
- Independent read-only monitor run `46205986390` (run #104, checked at `2026-11-29T00:21:42Z`) confirmed versionCode `424` / versionName `1.0.406` as the sole active completed release on `Hubaish Closed Test`, `draftReleaseCount=0`, no alternate testing track with version codes, `highestSeenVersionCode=424`, and Production versionCodes empty.
- The legacy alternate track `Closed testing` still exposes an empty, unversioned draft record. It is not the target track and must remain untouched; it does not count as a versioned draft on `Hubaish Closed Test`.
- Production remains prohibited. The release workflow did not access or modify `edits.testers`, tester lists, tester opt-in configuration, closed-test settings, other track settings, or the 14-day closed-testing requirement. The Play API monitor does not expose the tester allow-list or a separate policy-review queue state.
- The consumed `.publish-424` marker is removed in the follow-up documentation-only commit marked `[verify-only]`; never recreate or reuse it. Ordinary later pushes must not be interpreted as another 424 authorization.
- `release-version.txt` remains `1.0.406`; `www/sw.js` cache name is `hubaish-guide-v1.0.406-424`. The verified More tabs, contribution modals, cloud admin live status, branding, responsive overflow, and floating-assistant bottom-spacing checks were already present on `main` and passed Chromium runtime audit in run `46205622053`.
- The Android APK / GitHub Pages workflow run `46205622067` (run #489) also completed successfully.
- Any future release requires a new explicit authorization, a strictly higher unused versionCode, and a fresh read-only Play preflight. Keep `Hubaish Closed Test` as the only writable track. Production, tester lists, tester opt-in, closed-test settings, the 14-day requirement, other applications and other tracks remain protected.


## One-shot Hubaish Closed Test release authorization — 29 November 2026
- The owner explicitly authorized one new release: package `com.hubaish.guide`, versionName `1.0.407`, versionCode `425`, on the exact existing `Hubaish Closed Test` track.
- The only permitted trigger for that historical versionCode 425 release was a newly added root marker `.publish-425` containing exactly `425`. The marker had to be absent from the push's parent commit and was single-use. Current ordinary pushes now return to `verify_only`.
- The release resolver must re-read Google Play before signing the AAB and require the exact target track, zero versioned drafts, exactly one completed release with versionCode 424, no in-progress release, bundle history with highest versionCode exactly 424, unused versionCode 425, and an empty Production track. Any mismatch aborts before upload.
- Build and sign the Android App Bundle using the existing JKS upload key and fixed GitHub OIDC/WIF configuration. Upload only to the exact `Hubaish Closed Test` track, then promote only the exact versionCode 425 draft to `completed`.
- A fresh post-commit Google Play API read-back must show exactly one completed 425 release, zero versioned drafts on the target track, and unchanged empty Production.
- This one-shot path must never read or mutate `edits.testers`, tester membership, opt-in configuration, testing-track settings, the 14-day closed-testing clock, alternate tracks, Production, or the separate `baraagpt6-droid/dalilna` app.
- The CI verification workflow may validate the 1.0.407/425 candidate and verify an exact marker value; it must not upload or promote on pull requests.


## Tooling boundary — mandatory
- Never invoke TinyFish or any external browser automation tool for this repository. Never open Cloudflare dashboards through a browser, request a manual sign-in session, or send payment links.
- Use GitHub REST/API tools, GitHub Actions workflow runs and logs, and the repository's Google Play API automation only.
- Cloudflare GitHub Check Runs expose only the external build ID and service link in GitHub API. If the build log is not available through GitHub API, state that the root error cannot be determined from available evidence; do not guess and do not use browser login as a workaround.
- Keep the app hosting model unchanged: the PWA is deployed through GitHub Pages. The CMS Worker is separately defined by `cloudflare-worker/wrangler.toml` and deployed/health-checked by the repository's dedicated GitHub Actions workflow. Do not add a root `wrangler.toml`, change GitHub Pages output, or configure a duplicate Worker merely to silence an unrelated Cloudflare integration check.
- Cloudflare Workers Builds checks created by the external GitHub App are distinguishable from repository GitHub Actions checks. Do not interpret their failure as a failed GitHub Pages build or a failed live CMS Worker health check without matching evidence.


## Latest verified release checkpoint — 29 November 2026
- Release `1.0.407`, Android `versionCode 425`, package `com.hubaish.guide`, exact track `Hubaish Closed Test`, Google Play API status `completed`.
- Signed Play AAB SHA-256: `09b1e9ab1586f0c050a848e5cd0f0235101359b0d3a996c38a1e9413f8bd7718`.
- Publish workflow run `46214620589` completed successfully; it uploaded and promoted only versionCode 425 on Hubaish Closed Test, then verified the committed state through a fresh Google Play API read-back.
- Independent read-only Play monitor run `46215011676`, checked at `2026-11-29T02:16:35Z`, confirmed activeVersionCodes `[425]`, latestActiveRelease `completed`, `draftReleaseCount=0`, Production versionCodes `[]`, and highestSeenVersionCode `425`.
- The one-shot `.publish-425` marker is consumed and must be retired in the verification-only follow-up commit. Never recreate or reuse it.
- Keep tester lists, opt-in configuration, Closed Test settings, other tracks, Production, and the separate app `دليلنا` untouched.


## Latest release checkpoint — 29 November 2026
- 1.0.408 / Android versionCode 426 is completed on the exact Hubaish Closed Test track. PR #9 merged to main as 092c69d6cdaad26606f087607da052ac1c747d32. Play workflow 46224434507 completed successfully after fresh preflight, signed AAB upload, exact 426 promotion and read-back.
- Signed AAB SHA-256: 122df2031553e8dc0b5d33c3cb63eaf14ed927d6f10901d581511312a49b869c. Artifact 15295456284 (hubaish-play-closed-testing) retained until 2026-12-29.
- Final Play read-back: versionCode 426 completed, zero numbered drafts, Production empty and unchanged. Do not touch tester lists, opt-in/configuration, 14-day requirement, alternate tracks or the separate Dalilna app. Leave the legacy unversioned Closed testing row untouched.
- PR Playwright 46224246844 passed. Responsive width through 1024 px had zero overflow; browser, console, request and HTTP errors were empty; Service Worker and offline cache hubaish-guide-v1.0.408-426 were verified. Android/Pages run 46224434494 succeeded.
- Cloudflare baseline diagnosis (2026-11-29): /health and basic KV operations, GitHub content read, and SESSION_SECRET checks passed; /setup/status returned 503 because the old Worker called ADMINS.list({prefix: "user:", limit: 1}). In run 46224434557 the Wrangler deploy and workers.dev hostname-resolution steps completed successfully, but the subsequent live /setup/status check still failed. Do not confuse that old deployment with the indexed-admin fix in PR #10.
- Indexed-admin fix is under review in PR #10: https://github.com/baraagpt6-droid/hubaish-smart-guide./pull/10, branch fix/cloudflare-admin-index-2026-11-29. Validated code head `7cba1444eef7fe19d1bee7559a26b94f7e9cdf82` passed PR workflow run `46227851468`: all 7 Worker unit tests, `npm run build`, strengthened no-list assertions for `/setup/status`, `/setup`, and `/admin/users`, Playwright runtime audit, and release identity checks. Browser, console, and request failure arrays were empty. The PR Worker source has not been deployed; the latest PR head should still be rechecked if additional commits are added.
- PR #10 now updates `.github/workflows/google-play-closed-testing.yml`: the PR's changed paths are ignored by its push trigger, and all other ordinary main pushes default to `verify_only`. New validated `.publish-*` markers and explicit manual dispatch remain the only deliberate Play mutation paths. This removes the former merge-trigger conflict. PR #10 is still awaiting the updated CI result; Worker source is not yet merged or deployed.
- The one-shot .publish-426 marker was removed in commit `b79bc6c173bd723a569e363d7c9efb194a3fd5ea` with a `[verify-only]` message. Never recreate it. `.github/workflows/build-and-deploy.yml` ignores `.publish-426`, so marker retirement did not trigger another APK/Pages build. No new release is authorized; the next release needs explicit authorization and a fresh read-only preflight.


## Owner-authorized Hubaish 1.0.409 / versionCode 427 release
- On 29 November 2026 the owner authorized a one-shot build and immediate promotion of 1.0.409 / versionCode 427 to the existing Hubaish Closed Test track only.
- The read-only Google Play monitor run 46225597415 at 2026-11-29 04:37 UTC reported exactly one completed target-track release (426 / 1.0.408), zero versioned target-track drafts, highest uploaded versionCode 426, no alternate track version codes, and an empty Production track.
- The monitor also reported an empty draft record on the separate legacy Closed testing track without any versionCode. Do not edit or remove that legacy record automatically.
- The newly added root marker .publish-427 must contain exactly 427, be absent from the push parent commit, and be consumed once. The workflow must preflight the live target track again before building and fail unless 426 is the sole completed release, there are zero versioned drafts or in-progress rollouts, bundle history ends at 426, code 427 is unused, and Production is empty.
- The generated android/app/build.gradle must receive versionName 1.0.409 and versionCode 427 from the live resolver. scripts/prepare-android-release.py enforces this exact pair when PLAY_RELEASE_MODE=publish_427_release.
- Build and sign the AAB with the existing upload key, upload it only as a draft on Hubaish Closed Test, promote only the exact 427 draft to completed, then perform a fresh Google Play read-back proving the sole completed release is 427, zero versioned drafts remain, and Production is unchanged and empty.
- This one-shot route must never read or modify edits.testers, tester membership, opt-in configuration, other testing tracks, the separate legacy empty track, or Production. Do not interrupt the existing 14-day closed-test cohort.
- After the release succeeds, remove .publish-427 in a [verify-only] cleanup commit. That cleanup run must remain verify-only and must not authenticate with Google Play or upload a release.
- Pull requests use .github/workflows/verify-pr.yml: Verify Build runs npm run build; Playwright 360px–1024px runs the responsive/offline/Worker runtime audit without Google credentials or Play writes.


## Completed Hubaish 1.0.409 / versionCode 427 release — 29 November 2026

- Final verification and one-shot marker cleanup completed 29 November 2026: commit `6d034c60fe7ad85bd5fcd137548a89b161419e08` removed `.publish-427`; GitHub Actions run `46247356163` completed successfully in `verify_only` mode. Google WIF authentication, Google Play discovery, upload, promotion, and read-back steps were skipped. The marker is absent from `main`.
- GitHub Pages run `46246858199` successfully built and deployed the updated web app from merge commit `a7f21dc40a0e6693e878bd68fc098574645df403`; the secondary `build-android` and `publish-release` jobs were skipped by the `[pages-only]` commit marker. `.github/workflows/build-and-deploy.yml` explicitly ignores `.publish-427`, so marker cleanup did not trigger a duplicate APK/Pages workflow.
- PR #16 merged as `a7f21dc40a0e6693e878bd68fc098574645df403`. Final-head checks on `6ed57479b7cc53e6495c2bc51217cc786459ac0e` passed: Verify Build / Playwright run `46246685133` and static/release-guard build run `46246685140`.
- Responsive audits covered 360, 375, 390, 414, 600, 768, 820, and 1024 px across five primary views; every measured horizontal overflow was `0px`. Browser, console, request, and HTTP error arrays were empty. Cleanup run `46247356163` repeated the audit and verified the active Service Worker cache key `hubaish-guide-v1.0.409-427`.
- The cleanup run produced only a disposable verify-only AAB artifact (`15303859004`); it is not the signed Play upload artifact. The published AAB hash remains `f8da7a29473e13d524e761534ce46660ec6db4c76ec232fa3a62baa6a41c24b5`.
- Google Play Closed Testing workflow run 46246858192 completed successfully. Signed AAB versionName 1.0.409 / versionCode 427 was uploaded and promoted to completed on the exact Hubaish Closed Test track.
- AAB SHA-256: f8da7a29473e13d524e761534ce46660ec6db4c76ec232fa3a62baa6a41c24b5.
- Promotion read-back confirmed versionCode 427 completed and versionCode 426 superseded on the same track.
- Independent read-only Google Play monitor run 46247268884 at 2026-11-29T09:25:01Z confirmed the sole active release is 1.0.409 / 427 with status completed, draftReleaseCount 0, highestSeenVersionCode 427, Production versionCodes empty, and no alternate tracks with version codes.
- The legacy separate Closed testing track continues to have an empty draft record with no versionCode. It was not modified. Do not remove it automatically.
- No edits.testers resource, tester membership, opt-in configuration, 14-day cohort settings, other testing tracks, or Production were read or modified by the release workflow.
- The consumed .publish-427 marker is removed in a separate [verify-only] cleanup commit. That run must not authenticate to Google Cloud or write/read a Google Play release; it may create only the disposable verification AAB artifact in GitHub Actions.


## Completed Hubaish 1.0.410 / versionCode 428 release — 29 November 2026

- PR #17 merged successfully into main. Merge commit: `b3613b324a55b3c97fe8911eee3191517c581942`.
- The release marker `.publish-428` was consumed and removed from main. The post-release cleanup commit is `96c6a7e604be1dc71e7b28e6cea03569db1af1bc`. GitHub Contents API returned 404 for `.publish-428` on main.
- Google Play Closed Testing workflow run `46254726478` completed successfully. Package `com.hubaish.guide`, exact track `Hubaish Closed Test`, versionName `1.0.410`, versionCode `428`, release status `completed`.
- Signed Play AAB SHA-256: `f2c9899727918145e1ad6284ec99993831025bce20f7d361eceb49a48a8daeb7`. GitHub artifact `15307911710` (`hubaish-play-closed-testing`) expires 2026-12-29.
- Independent read-only Google Play monitor run `46255116359`, checked at `2026-11-29T11:02:49Z`, confirmed latest active release 1.0.410 / 428 is `completed`, target-track `draftReleaseCount=0`, Production `versionCodes=[]`, and no alternate tracks with version codes.
- The legacy separate `Closed testing` row still has an empty draft record without versionCodes. It was deliberately left unchanged. Do not remove it automatically.
- Tester lists, opt-in membership, the existing 14-day Closed Test settings, alternate tracks, Production, and the separate Dalilna app were not accessed or modified by the release workflow.
- PR checks passed on the final tested head: `Verify Build` and `Playwright 360px–1024px` run `46254285781`; static, release guard, and generated Android compile run `46254285782`. Android CI generated the Capacitor project, verified `POST_NOTIFICATIONS`, `HubaishNotificationBridge.java`, and `HubaishUpdatesJobService.java`, then ran `:app:assembleDebug` successfully (`BUILD SUCCESSFUL`).
- Playwright exercised widths 360, 375, 390, 414, 600, 768, 820, and 1024 px; all recorded horizontal overflow values were `0px`. Browser console and request failure arrays were empty. Tests covered gallery image decoding (`naturalWidth`), notification unread badge and deep-link opening, visitor MP4 upload without canvas compression, and exactly one Facebook share control beside the group-join control.
- Cloudflare Worker unit tests: 15 passed, 0 failed. Production Worker deployment workflow run `46254726430` and production health run `46254779091` both succeeded. The health/CORS checks verified `GET /api/updates` returns HTTP 200 for the app's exact configured origins.
- GitHub Pages and Android APK workflow run `46254726409` succeeded. Website: https://baraag6-droid.github.io/hubaish-smart-guide./
- Service Worker cache key: `hubaish-guide-v1.0.410-428`.
- Verification-only marker cleanup workflow run `46255375532` completed successfully in `verify_only` mode. Google Cloud authentication, Google Play discovery, upload, promotion, and release read-back steps were skipped. It built only a disposable validation AAB and did not write to Google Play.

### 1.0.410 functional changes
- The withdrawn Marwaha wood-inscription image is filtered from the gallery, including stale live-content rows and broken-image recovery. The text landmark record for `مسجد مروحة` and its reported historical details remain in `www/data/live-content.json`.
- Visitor contribution and moderator quick-add use image/video selection with MIME-aware handling. MP4/WebM video bytes bypass image canvas compression. The visitor file input accepts `image/*,video/*`.
- The Facebook `HUBAISH DISTRICT` card contains one `copyCommunityBtn` share-link control beside `communityJoinLink`.
- Cloudflare Worker exposes `GET /api/updates`; published/approved additions are recorded, pending visitor submissions are not exposed. The app has an unread bell, notification feed, local notification handling, and notification deep links.
- Android contains `POST_NOTIFICATIONS`, the `تحديثات دليل حبيش` channel, `window.HubaishNativeNotify`, permission/settings handling, and a persisted network-constrained JobScheduler poll at Android's 15-minute periodic minimum. Foreground and background paths share notification de-duplication state.
- Note: Cloudflare's automatic GitHub App PR build checks displayed failures for its two Worker build entries. The explicit GitHub Actions production Worker deploy and production-health checks both succeeded, including the live `/api/updates` endpoint. The cause of those separate Cloudflare App preview/build checks was not diagnosed; do not conflate them with the successful production deployment.

The earlier restriction on releases after 428 was superseded by the owner's explicit authorization for 1.0.411 / versionCode 429 on 29 November 2026. The fresh read-only Google Play preflight confirmed completed 428 on Hubaish Closed Test, zero versioned drafts, and empty Production. The 429 one-shot authorization marker was created, later removed for verify-only cleanup, then recreated once to trigger the final release workflow. See the current release checkpoint in PROJECT_MEMORY.md. After 429 completes, no further release is authorized without a separate explicit owner authorization and a fresh read-only preflight.


## Completed Hubaish Android repair and 1.0.411 / versionCode 429 release — 29 November 2026

- PR #18 merged into main as `0ace29d4626fb68f3b571a850f8cc943a85f3586`.
- MainActivity now defers JavaScript-interface registration until the Capacitor WebView exists, checks bridge/WebView readiness, retries initialization in `onStart()` / `onResume()`, and wraps notification, permission, speech, scheduler, lifecycle, deep-link, and asynchronous UI-thread callbacks in independent fail-safe error handlers.
- Generated Android Manifest marks service and receiver components `android:exported="false"`; `HubaishUpdatesJobService` uses `android.permission.BIND_JOB_SERVICE`. PendingIntent flags are immutable. Notification icons fall back to `R.mipmap.ic_launcher`.
- AndroidX Core `1.16.0` is explicitly declared for AGP 8.13.0 / compileSdk 36. Background scheduling uses platform JobScheduler at the 15-minute minimum; WorkManager is not used. Generated native code contains no `registerReceiver()` calls.
- PR #18 checks passed: Verify Build, Playwright, Worker tests 15/15, generated Android `:app:assembleDebug`. Emulator test script `scripts/test-android-emulator.sh` passed on API 35 and API 34; each test installed and launched `com.hubaish.guide`, held a live PID for 10 seconds, and found no AndroidRuntime fatal exception. Playwright covered 360–1024 px with zero horizontal overflow.
- The probable startup defect was unsafe eager access to `getBridge().getWebView()` in PR #17's `onCreate()` injection. This was a source-level diagnosis; no physical-device Logcat stack trace was supplied, so do not describe the precise crash cause as independently confirmed.
- Google Play read-only preflight `46263830022` confirmed 428 / 1.0.410 completed on `Hubaish Closed Test`, zero numbered drafts, and empty Production. Independent monitor `46264651632` reconfirmed before the release.
- Google Play Closed Testing run `46266007709` completed successfully. Package `com.hubaish.guide`, track `Hubaish Closed Test`, versionName `1.0.411`, versionCode `429`, status `completed`. The existing upload key signed the AAB.
- Signed Play AAB SHA-256: `f3fab776d82d38b82693599b3abed6af262ec289ebab98a58aa434410a74145b`. Artifact `15312412351`, `hubaish-play-closed-testing`, 10,616,801 bytes, created 2026-11-29T13:14:51Z.
- Independent read-only monitor run `46266513643` at `2026-11-29T13:15:56Z` confirmed latest active version 429 completed, zero draft releases, Production `versionCodes=[]`, and no alternate tracks with version codes. The separate legacy `Closed testing` empty draft record without versionCodes remains untouched.
- Pages/Android run `46266007710` succeeded. Service Worker cache key is `hubaish-guide-v1.0.411-429`.
- Marker `.publish-429` was removed in cleanup commit `270c83e375f2852f3b56f09611a999f54193e405` with a `[verify-only]` message; GitHub Contents API returned 404. Post-cleanup run `46266697675` completed successfully in verify-only mode and produced only a disposable validation AAB. Google Play authentication/discovery/upload/promotion were skipped.
- Tester membership, `edits.testers`, opt-in configuration, the 14-day cohort settings, other tracks, Production writes, and the separate Dalilna app were not modified. No further release is authorized without a separate explicit owner authorization and fresh read-only preflight.

## 1.0.412 / versionCode 430 — final release record (2026-11-29)
- PR #19, "Fix visitor video intake, notifications and guarded 1.0.412 release", merged to `main` at `3bea1db5c8815a2756b0bc0c91fdb267aa88f250` on 2026-11-29 14:46:37 UTC. It removes the duplicate Home Facebook share button, replaces the live More → Gallery visitor form with photo/video upload, bypasses Canvas for MP4/WebM, carries CC BY 4.0 attribution through Worker moderation and approval, adds notification permission/settings/manual update refresh, and adds strict Playwright/Worker regression assertions.
- PR verification run `46274000480` passed static verification, generated Android compilation, API 35 and API 34 emulator launch/logcat checks. Run `46274000676` passed `Verify Build` and Playwright across 360–1024 px. The Worker admin-index test suite passed 15/15.
- Build/Pages run `46274690496` succeeded. Cloudflare production verification `46274690543` and Worker health run `46274742330` succeeded. Cloudflare Worker and GitHub Pages are deployed from merge commit `3bea1db5c8815a2756b0bc0c91fdb267aa88f250`.
- Read-only Google Play preflight `46274690511` succeeded before release. It selected only `Hubaish Closed Test` for package `com.hubaish.guide`, found the sole completed release `429`, no numbered drafts, uploaded bundle history ending at 429, no versioned releases on alternate tracks, and Production `versionCodes=[]`.
- Owner-authorized one-shot marker `.publish-430` was added in commit `493eb13b59f0ee7233325fae11c07ecd96139955`. Google Play Closed Testing run `46274930229` succeeded. It built and signed `1.0.412` / versionCode `430`, uploaded it to `Hubaish Closed Test`, read back the draft, promoted it to `completed`, and verified the final track. Signed AAB SHA-256: `b14f9acd297d51cd7cce032d0914b4ac49e8b3176591eb15d979c943cc698051`. Artifact `15315499580`, `hubaish-play-closed-testing`, 10,614,444 bytes.
- Independent Play API read-back during run `46274930229` confirmed effectiveVersionCode `430`, latest active release `completed`, `draftReleaseCount=0`, Production `versionCodes=[]`, and no alternate tracks with version codes.
- Marker `.publish-430` was deleted after successful promotion in commit `5510b15278ffac403e7b3133552526947cff6717` with commit message `[verify-only] Remove completed versionCode 430 publish marker`. GitHub Contents API returned 404 for `.publish-430` on `main`.
- Post-cleanup verify-only run `46275534559` completed successfully, including Playwright/runtime audit, Play listing/screenshot checks, Android project generation, a disposable signed AAB build, and artifact upload. Google Play authentication, track discovery, upload, and promotion were skipped. Independent read-only status monitor run `46275506661` completed successfully and reconfirmed effectiveVersionCode `430`, `draftReleaseCount=0`, Production `versionCodes=[]`, and no alternate-track version codes.
- Tester membership, `edits.testers`, tester opt-in URL, 14-day cohort settings, Production, alternate tracks, and the separate Dalilna application were not modified. AndroidX Core 1.16.0, deferred WebView bridge registration, and PR #18 startup protections remain intact. No next release is authorized without a separate explicit owner authorization and a fresh read-only Play preflight.



## PR #20 — Hubaish District Atlas preview (1 December 2026)

- PR #20, `feat/hubaish-district-atlas-preview`, was marked Ready for review and merged into `main`. Tested head: `60009cc85299ba8319b1f7a659e76ab9e4179ed5`. Merge commit: `cfbb9b2cb29816b57e20a8ea34b9d9b6d2e24bd3`.
- PR verification passed on the tested head: Verify Build / Playwright run `46476195763`; static build, Android compile and Android 15/API 35 + Android 14/API 34 emulator checks run `46476195769`. The PR's Playwright screenshot artifact was uploaded by the passing run.
- The merge commit includes `[pages-only]`. GitHub Pages workflow run `46556095700` completed successfully on the merge SHA. `build-website` and `deploy-website` succeeded; `build-android` and `publish-release` were skipped. Live preview URL: https://baraagpt6-droid.github.io/hubaish-smart-guide./
- The merged atlas is a preview-only Arabic factbook with source-linked figures and records, a provisional 22-name reference list, Arabic search, category tabs, error/loading/empty states and offline Service Worker assets. The Service Worker cache identity is `hubaish-guide-v1.0.412-430-atlas-preview`.
- The PR preserved app identity `1.0.412` / versionCode `430`; no version metadata, signing configuration, Cloudflare Worker code, Play track, tester list, closed-testing timer, Production, or Dalilna files were changed.
- No `.publish-*` file was added by PR #20 or its merge. The Google Play push workflow listens only for changes to `.publish-*`, and no Google Play workflow was triggered for merge SHA `cfbb9b2c`. Existing root files `.publish-418` and `.publish-420` were present and left untouched; do not treat their continued presence as a new authorization. Never add a marker or run a Play mutation without separate explicit owner authorization and a fresh read-only preflight.
- Future official boundary overlays are tracked in issue #21. Do not turn the current 22-name provisional list into certified administrative boundaries. The services/contributions/admin moderation phase is tracked in issue #22.

## Hubaish PR #23 merge and Pages recovery — 5 December 2026

- PR #23 merged into main as 116fec7f3870f51467ad344c25d4abdfd67d2005. Final tested head: b4c40d61cb0acf9fa8bf2e6cb85c2bf11f3db44a.
- All three PR checks passed on the final head: Verify Build + Playwright, Android/static verification, and OCHA Admin-2 export. Android API 35 and API 34 emulator launches both passed, Worker tests reported 20/20 and UI tests 24/24, and live Worker health/CORS checks passed.
- The merge used [pages-only]; Android APK build and GitHub Release publication were skipped. App identity remains 1.0.412 / versionCode 430. No Google Play marker, release action, tester mutation, Production change, alternate-track change, or Dalilna change was made.
- Cloudflare production workflow run 47417568329 completed successfully on merge commit 116fec7f. It deployed hubaish-cms, resolved the workers.dev hostname, and passed live /health and /setup/status checks. CORS checks passed for the three exact origins (GitHub Pages, localhost, and Capacitor localhost), including the new public routes; protected POST routes correctly returned 401 without a session.
- Initial GitHub Pages run 47417568146 failed before npm build or deployment. Runner-selected Python 3.14 attempted a source build of shapely==2.0.7 and failed because geos_c.h was absent. This was an environment-selection issue, not an OCHA dataset or geometry validation failure.
- Recovery fix: pin the Pages OCHA export step to Python 3.12 using actions/setup-python@v6, matching the already-passing PR boundary-export workflow. A regression test now asserts Python setup occurs after system-Python icon generation and before installing Shapely / running the OCHA exporter.
- Recovery commit c9a8b3d9e2434057cd24382db316aa66980389f2 passed GitHub Pages run 47420314632: Python 3.12 setup, Shapely 2.0.7 install, official OCHA boundary export, npm dependency installation, npm run build (including the Python-version regression test), Pages configuration, artifact upload and deploy all succeeded. The deployed Pages environment URL is https://baraagpt6-droid.github.io/hubaish-smart-guide./. Artifact github-pages: 534,203 bytes.
- The previous failure was resolved by pinning the Pages OCHA step to Python 3.12 after system-Python icon generation and before Shapely installation. The CI regression assertion checks this order and exact Python version.
- Android APK build and GitHub Release publication were skipped by the [pages-only] commit marker. release-version.txt remains 1.0.412, application metadata remains versionCode 430, and .publish-430 is absent.
- Cloudflare production deployment and health run 47417568329 completed successfully on merge commit 116fec7f. It deployed hubaish-cms and passed /health and /setup/status. Worker CORS validation passed for the Pages, localhost and Capacitor localhost origins, including the community endpoints.
- PR #23 is closed and merged. Its validated head was b4c40d61cb0acf9fa8bf2e6cb85c2bf11f3db44a; merge commit 116fec7f3870f51467ad344c25d4abdfd67d2005. The follow-up Pages environment fix is on main as c9a8b3d9e2434057cd24382db316aa66980389f2.
- Keep 1.0.412 / 430. Do not create a new Play release, alter testers or the 14-day closed-testing cohort, or change Production/alternate tracks without separate explicit authorization and a fresh read-only preflight.

## Hubaish PR #24 merge and deployment — 5 December 2026

- PR #24 (`feat(flagship): add community jobs, home shortcuts and internal health discovery`) was merged into `main` as `dd642a66f9511ac28e548cd5fb97a3efa12f4528`. The tested PR head was `5427acf025ce9c52ae5003c750a066dcec41bc76`; the PR is closed and merged.
- Scope delivered: 12 Home SVG shortcuts, six exclusive More panels including Jobs, community job and candidate forms, regional/category filtering, private-by-default contact details, super-admin moderation, internal nearby-health discovery, light/dark header tokens, and offline shell assets for the new panels.
- PR verification passed on the exact tested head: 21 Cloudflare Worker unit tests, 30 UI regression tests, Playwright responsive/runtime/offline checks, Android API 35 and API 34 emulator launches, and the release-identity guard.
- The Pages-only merge message prevented Android package/release work. GitHub Pages run `47435464043` completed successfully, including `build-website` and `deploy-website`. Deployed environment: https://baraagpt6-droid.github.io/hubaish-smart-guide./
- Cloudflare production run `47435464010` completed successfully. It deployed `hubaish-cms`, resolved `https://hubaish-cms.baraagpt6.workers.dev`, and passed live `/health`, `/setup/status`, `/api/status`, `/api/live-content`, `/api/updates`, `/api/services`, `/api/marketplace`, `/api/lost-found`, `/api/jobs`, `/api/job-seekers`, `/api/daily-rates`, `/api/bulletins`, and interaction checks. CORS passed for the Pages, localhost and Capacitor origins; unauthenticated admin writes returned 401.
- `build-android` and `publish-release` were skipped. Keep `1.0.412` / versionCode `430`; do not create or modify `.publish-*`, trigger Play publishing, alter tester cohorts or Production, or touch Dalilna without separate explicit authorization.
- Cloudflare's separate PR Preview bot checks failed before deploying previews: the `hubaish-cms` trigger points to the nonexistent `hubaish-cms` root directory (the source is under `cloudflare-worker/`); the `hubaish-smart-guide` trigger runs `wrangler preview` without an isolated `[previews]` configuration and preview KV binding. The official GitHub Actions production deployment above succeeded. Never solve preview errors by reusing the production `ADMINS` KV namespace; create an isolated preview binding/configuration or correct/disable the obsolete trigger deliberately.
- PR #24 is only the Home/jobs/internal-health slice. It does not close the broader services or official OCHA-boundary follow-ups tracked in issues #21 and #22. Do not describe unrelated Qibla, QR, currency-chart or GLightbox work as delivered by this PR.


## Hubaish PR #24 — flagship community jobs and health discovery — 5 December 2026

- PR #24 merged into `main` on 5 December 2026 (Asia/Kuala_Lumpur) as merge commit `dd642a66f9511ac28e548cd5fb97a3efa12f4528`. PR: https://github.com/baraagpt6-droid/hubaish-smart-guide./pull/24. Tested PR head: `5427acf025ce9c52ae5003c750a066dcec41bc76`.
- The Home screen now has twelve internal shortcut gateways, an explicit light/dark top-bar palette, a left-side Smart Assistant FAB override, and the 12-shortcut grid before the live community ticker. Historical overview/statistics were moved into the More encyclopedia area. More now contains a dedicated Jobs & Skills panel.
- Jobs & Skills supports employer vacancy submissions and candidate skill profiles, region filters (Hubaish/Ibb, Sana'a/other governorates, Saudi Arabia, Gulf, remote) and professional categories. Listings are community submissions only, not scraped external job vacancies. The public APIs expose approved records only; pending submissions remain private to the moderator queue.
- Worker routes `/api/jobs` and `/api/job-seekers` validate the region/category and record type. Moderation remains restricted to `super_admin`. Public contact values remain hidden unless the submitter explicitly opted into public contact. The service workflow now verifies both public routes after deployment.
- The old pharmacy external-search jump was replaced with an internal health-nearby sheet. It currently uses four source-backed health-facility records in `www/data/services.json` (one dated World Bank/UNICEF field-assessment entry and three GeoNames map entries). Their operating status is `unknown`; none is represented as a verified operating pharmacy. No phone numbers were invented.
- Geographic data remains limited to the official OCHA Admin-2 Hubaish boundary export (target P-code YE1108). This does not provide 22 official sub-district polygons. The existing 22 names remain a reference list, not certified administrative boundaries.
- PR checks passed on the tested head: `Verify Hubaish Pull Request` run 47434318298 (including Android API 35 and API 34 emulator launches, source/mirror checks and release identity verification) and `Hubaish PR Verification` run 47434318355 (Verify Build and Playwright 360px–1024px). Worker unit tests, UI regression tests, job form submissions, consent state and public-contact privacy checks passed.
- Cloudflare Production workflow run 47435464010 completed successfully. It deployed `hubaish-cms`, resolved the workers.dev hostname, and confirmed `/health`, `/setup/status`, `/api/status`, `/api/live-content`, `/api/updates`, `/api/jobs`, `/api/job-seekers`, and the existing public APIs. CORS passed for `https://baraagpt6-droid.github.io`, `https://localhost`, and `capacitor://localhost`; unauthenticated admin writes correctly returned 401. Production verification reported success.
- GitHub Pages workflow run 47435464043 completed successfully. Website build, official OCHA boundary export, packaging and `deploy-website` all succeeded. Deployment environment URL: https://baraagpt6-droid.github.io/hubaish-smart-guide./. The `build-android` and `publish-release` jobs in this Pages workflow were skipped; no Android APK/AAB was published from this merge.
- Protected release state remains `release-version.txt = 1.0.412` / `versionCode = 430`. `.publish-430` is absent. The pre-existing `.play-preflight/430.json` was not changed. The Google Play Closed Testing workflow was not triggered; no Play upload, Play track change, Production change, tester-group change, closed-testing timer reset, or Dalilna repository change was performed.
- Scope intentionally not claimed complete: there is no verified full schools directory or full pharmacy inventory; no current operating hours/phone list; no 22 official Admin-3 boundaries; no scraped external jobs feed; and no new daily cron ingestion for Open-Meteo/Aladhan/ReliefWeb/Wikimedia/currency. Existing prayer times remain a local approximate calculation; Aladhan Hijri date and a live Qibla compass are not yet integrated. QR business cards, GLightbox gallery upgrades, Chart.js rate history and a Fuse.js-wide fuzzy catalogue are also future work. No video file was attached for a second-by-second video audit in this pass.
- Optional Cloudflare dashboard-created PR preview configurations are separate from the verified production Worker deployment and were not modified by this PR. Continue to keep preview bindings isolated from production KV.
- Keep `1.0.412 / versionCode 430`. Do not add any `.publish-*` marker, mutate Google Play, or change tester cohorts/Production without separate explicit owner authorization and a fresh read-only preflight.


## 2026-12-06 — PR #26: digital library, book exchange and scheduled data sources
- Merged as `cf3799d77056f46f6b5ad34bba8bf39620e4fdd0` using the `[pages-only]` commit guard. The web site and Worker can deploy, while the Android APK/AAB and GitHub release jobs are skipped for this merge.
- `www/library.js` renders seven knowledge sections from the existing source catalogue, with internal Arabic-aware search, font-size and line-spacing controls, and a privacy curtain. The curtain is a display concealment feature only; it is not encryption or DRM.
- The 22 district names remain a reference list pending confirmation by the Hubaish district administration. Do not describe them as certified administrative boundaries.
- Four optimized WebP files are stored under `www/assets/images/library/`: `book-memory-of-clouds.webp`, `book-atlas-22.webp`, `book-coffee-terraces.webp`, and `author-sadeq-alnahi.webp`. The Service Worker caches them. Generated Android assets are synchronized by Capacitor and checked with `scripts/verify-android-web-assets.py`; do not maintain a separate hand-edited Android copy.
- Marketplace category `book` supports sale or exchange, optional price and currency, with seller contact private by default. The local basket prepares a WhatsApp handoff from selected listings; it does not invent a seller number.
- Cloudflare Worker cron is `0 */6 * * *`. Open-Meteo, Aladhan and Fawazahmed0 refresh independently with `Promise.allSettled`; validated snapshots are stored in the existing KV namespace and public routes read cached data only. Currency history stores Yemeni rials per USD and per SAR.
- ReliefWeb integration is deliberately gated by the Worker environment variable `RELIEFWEB_APPNAME`. Live production Worker settings were checked after PR #26 and currently have no `RELIEFWEB_APPNAME` binding, so the reports feed is inactive. ReliefWeb requires a pre-approved appname on every API request. Do not assume `hubaish-smart-guide` is approved and do not send requests until the owner has obtained approval and configured the returned appname. Official documentation: https://apidoc.reliefweb.int/.
- The `/api` namespace regex is escaped and tested. Worker tests cover six-hour refresh, source isolation, book listing privacy and the ReliefWeb approval gate.
- CI passed: build and release-guard checks, mobile/tablet Playwright, generated Android asset parity, APK compile, Android 15 (API 35) and Android 14 (API 34) emulator launch, plus the full runtime audit.
- Protected release identity remains `1.0.412 / versionCode 430`. No new `.publish-*` marker was added or modified. The merge used `[pages-only]`, so the Android build and GitHub release jobs were skipped; Google Play, the Hubaish Closed Test track, tester settings, Production and the separate Dalilna app were not modified.

## 2026-12-06 — PR #27 merged; PR #28 CI repair merged

- PR #27, `feat/expose-digital-library-and-ux-polish`, was squash-merged as `a313670ddf12e99c5012abbcccc6da7e2002bec3`. It exposed the digital library and its reader/market integration and polished the related UX. The Playwright shelf-cover check was corrected to scroll the official shelf into view and wait for the three lazy-loaded images to finish loading. The Android emulator boot timeout was extended for the TCG fallback.
- PR #27 delivery: GitHub Pages website deployment succeeded. The `hubaish-cms` Cloudflare Worker Production deployment and its health checks succeeded. The Android build job in the same deployment workflow failed at `Verify website` because the OCHA `www/data/hubaish-boundaries.geojson` asset had not been generated in the Android job; `publish-release` was skipped. This was a build-workflow asset preparation issue, not an Android app crash.
- PR #28, `ci: generate OCHA boundary before Android build validation`, was squash-merged as `52d1f9e3d5348e1e6751915faa9535011594dc2e` with `[pages-only]`. It now generates the OCHA Admin-2 boundary with Python 3.12/Shapely before the Android website build, applies the free Google-hosted Maven Central mirror before Gradle dependency resolution, retries transient emulator Package Manager/APK installation failures, and limits fatal-crash matching to `com.hubaish.guide`. Android API 34 and API 35 emulator launches now run once, sequentially, in the comprehensive verification workflow; the other PR workflow keeps Verify Build and Playwright without starting duplicate emulators.
- PR #28 validation passed on head `9aa1516193ce1ae9a3135b299bf7cdf33123c0f3`: comprehensive verification run `47585478401` completed successfully (29/29 steps), including APK compilation, Android 15/API 35 and Android 14/API 34 app launch checks, runtime audit, and staged release identity. PR verification run `47585478430` passed Verify Build (13/13) and Playwright 360px–1024px (16/16).
- PR #28 changes are CI/workflow/test-harness only. All six changed paths are ignored by the Android/Pages deployment workflow. Its merge therefore did not trigger APK/AAB publication, GitHub Release creation, Pages deployment, or another Cloudflare deployment. The merge commit carries `[pages-only]` as an additional safeguard.
- Protected Google Play state remains `release-version.txt = 1.0.412` / `versionCode = 430`. Existing `.publish-418` and `.publish-420` markers remain unchanged; `.publish-430` is absent. No Google Play upload, track, tester cohort or Google Play Production change was made. The separate Dalilna repository/app was not touched.
- Distinguish Cloudflare from Google Play Production: the earlier PR #27 deployed the `hubaish-cms` Cloudflare Worker to Cloudflare Production successfully. The no-deployment guarantee above applies to PR #28 and Google Play; do not state that Cloudflare Production was untouched by PR #27.


## Smart Win-Win direct requests and ambassador hub

- The community portal assets are www/smart-win-win-hub.js and www/smart-win-win-hub.css, with exact mirrored copies in www/assets/. Keep those pairs byte-identical. The Android verification workflow runs Capacitor sync and scripts/verify-android-web-assets.py to compare generated Android assets against canonical www/ sources; do not hand-edit ignored android/ build output.
- The portal lives inside Services and Jobs, with the Home shortcut #wwhHomeShortcut. Its three panes are requests, submit, and ambassadors. The unified Home search and floating Hubaish assistant are connected through the portal search integration.
- Direct request Worker routes are /api/direct-requests, /api/direct-requests/report, /api/direct-wallet, /api/direct-wallet/daily-reward, and /api/direct-wallet/pin. Existing Worker ADMINS KV uses direct-request:, direct-wallet:, and the community report index. Direct requests are confined to the 22 reference locality values in WIN_WIN_DISTRICTS; those names remain a provisional reference list pending district-administration confirmation.
- Direct request publication requires a valid international WhatsApp number and explicit consent to publish the contact. The phone is available to request viewers without a points paywall. No paid points, recharge links, or digital goods purchase is allowed.
- Points are free participation credits. A daily reward adds one point after 24 hours. Pinning costs five free points and lasts 24 hours. A request expires after 30 days. Rate limits, input validation, duplicate request IDs, and community reporting are enforced by the Worker.
- Gold partner routes are /api/gold-partner/config and /api/gold-partner/requests; administrative review uses /admin/gold-partner/requests. Requests stay in the private gold-partner: KV prefix and are readable/updateable only by super_admin. ADMIN_WHATSAPP is optional; null or missing configuration must show the in-app form. Never add a placeholder number or unapproved package price.
- Keep Worker tests for consent, XSS/link rejection, all 22 locality allow-list values, duplicate request IDs, report moderation, daily reward throttling, point debit and expiry, private gold intake, and super-admin-only review. Keep Playwright scenarios running in dark and light modes.
- Do not create or modify any .publish-* marker. Preserve release-version.txt = 1.0.412, versionCode 430, existing .publish-418 and .publish-420, the Closed Test cohort, and Production. Merge this feature using [pages-only] so the Android APK and release jobs remain skipped. Cloudflare Worker deployment is a separate Worker-only workflow triggered by cloudflare-worker/**.


## Final outcome — Smart Win-Win hub merged and deployed (2026-12-06)

- PR #29 merged into main with the commit subject [pages-only]. Merge commit: 54ff850a2812ccd8c1a6150c6b04d244c9e9eccd.
- GitHub Pages workflow 47655104075 completed successfully. The website build and deployment jobs succeeded. The Android build and release-publish jobs were explicitly skipped by the pages-only guard.
- Cloudflare Worker deployment and live verification workflow 47655103996 completed successfully. The hubaish-cms Worker was deployed with the existing ADMINS KV binding at https://hubaish-cms.baraagpt6.workers.dev. Live /health, /setup/status, and /api/status checks all returned HTTP 200. Additional checks passed for /api/direct-requests, /api/direct-wallet, /api/gold-partner/config, malformed direct/gold submissions (400), unauthenticated gold-partner administration (401), and CORS for the three exact app origins without wildcard access.
- Current Pages URL: https://baraagpt6-droid.github.io/hubaish-smart-guide./
- PR validation on head b5f06f5f30a2bf7e66352b0228abba78eab38082 passed: 40 Worker tests, 53 UI regression tests, the full Playwright suite in dark/light themes, APK compilation, Android 15 and Android 14 emulator launches with logcat inspection, runtime/offline checks, and release-identity guard.
- Protected Play identity remains 1.0.412 / versionCode 430. Existing .publish-418 and .publish-420 remain unchanged; no new .publish marker, Google Play release, Production edit, or tester/cohort change was made.


## Smart UX polish and Admin Hub — 2026-12-06

- Keep the application identity unchanged at `1.0.412 / versionCode 430`. Do not create or modify any `.publish-*` marker, Google Play draft, Production track, tester list, or Closed Testing schedule.
- Merge this UI/Worker-only stream with `[pages-only]` in the merge commit title. The Pages workflow skips the Android APK/AAB job under that guard. Cloudflare Worker deployment remains the repository's separate Worker-only workflow.
- Treat `www/` as the canonical web source. Mirror the new UX files exactly to `www/assets/ux-polish.js` and `www/assets/ux-polish.css`; keep the existing smart win-win script mirror exact as well.
- The tracked repository intentionally excludes generated `android/` output. Android verification must generate the Capacitor project, run `npx cap sync android`, then run `scripts/verify-android-web-assets.py`; do not commit generated native output.
- Cache all new UX assets in `www/sw.js` under the current protected release identity. Respect `prefers-reduced-motion` and both theme modes.
- The Worker route `/admin/direct-requests` is super-admin-only. Pin/unpin and delete actions must write audit records. Administrative pinning does not debit user points or change free communication.
- Gold-partner request details and trader contact data remain super-admin-only. Do not expose the data or its aggregate count in non-super-admin tabs.
- When placing existing forms in drawers, move the original DOM node so existing validation, submit handlers, consent controls, and Worker bindings remain intact.
- Keep CI coverage for Worker RBAC/audit and free-point behavior, UI regression tests, and Playwright scenarios in both dark and light themes. Do not merge while required checks are failing.


## PR #30 — merged and deployed 2026-12-06

- PR #30 merged into `main`: https://github.com/baraagpt6-droid/hubaish-smart-guide./pull/30.
- Tested PR head: `480d45696c4f02f4815e44c5f1572e1bee3beabb`. Merge commit: `768154bb5ca2f7977da2788e6fb27142882ac5d8`.
- Exact merge commit title: `feat: smart UX polish and Admin Hub [pages-only]`.
- Final PR verification passed: `Verify Hubaish Pull Request #530` run `47678535398` and `Hubaish PR Verification #450` run `47678535332`. The completed checks include Verify Build, Playwright scenarios in dark and light themes, responsive/offline/Worker runtime audit, Android 15 (API 35) and Android 14 (API 34) emulator launches with logcat inspection, and staged release identity verification.
- GitHub Pages deployment run `47679315955` completed successfully. `build-website` and `deploy-website` succeeded. `build-android` and `publish-release` were skipped by the `[pages-only]` merge guard. Live site: https://baraagpt6-droid.github.io/hubaish-smart-guide./index.html. The live page title is “دليل حبيش الذكي — الموسوعة الشاملة والخدمات المباشرة لمديرية حبيش” and the visible app identity is `v1.0.412 • Build 430`.
- Cloudflare Worker deployment and Production verification run `47679315839` completed successfully. It deployed `hubaish-cms`, resolved the active `workers.dev` hostname, and passed live Worker checks. `/health` returned HTTP 200 with `status=healthy`, KV, GitHub content-read, session-secret, and administrator-index checks healthy. `/api/status` returned HTTP 200 with `status=connected`. Live verification timestamp: `2026-12-06T17:29:53Z`.
- Release identity remains `release-version.txt = 1.0.412` / `versionCode = 430`. No new `.publish-*` marker was included in PR #30. No Google Play upload, Production change, tester/cohort change, or Closed Testing schedule change was performed.
- The merge was website/Worker scope only. Android APK/AAB compilation for store publication and GitHub Release publishing were not run by this merge. Do not infer a Play Store release from the successful Pages/Worker deployments.


## PR #31 — merged and deployed 2026-12-07

- PR #31: https://github.com/baraagpt6-droid/hubaish-smart-guide./pull/31. Tested head: `0ac13efbb2e60d41826be761d80e1ae58c8bbc1a`. Merge commit: `7a530e1b84e9d71d6977016736fed8fa0904de5f`. Exact merge title: `feat: live Sanaa & Aden FX rates, Hubaish weather, search and theme contrast [pages-only]`.
- Final PR verification run `47694372823` completed successfully. Both `Verify Build` and `Playwright 360px–1024px` passed, including the dark/light smart win-win portal scenario step.
- GitHub Pages deployment run `47694722548` completed successfully. `build-website` and `deploy-website` passed. `build-android` and `publish-release` were skipped by the `[pages-only]` guard. Website URL: https://baraagpt6-droid.github.io/hubaish-smart-guide./index.html.
- Cloudflare Worker workflow run `47694722517` completed successfully. Wrangler deployed `hubaish-cms` and resolved the workers.dev hostname to https://hubaish-cms.baraagpt6.workers.dev. Production `/health` and `/setup/status` returned HTTP 200; health reported `ok=true`, `status=healthy`, KV, GitHub content-read, session-secret and administrator-index checks healthy.
- Live `/api/rates` returned a valid JSON response for Sanaa/Ibb and Aden, but the response reported `fallback=true` and `status=fallback`, with source snapshot timestamp `2026-12-06T19:30:22+03:00`. The endpoint is reachable; the current payload is the configured fallback snapshot and must not be described as a freshly validated live market feed.
- Release identity remains `release-version.txt = 1.0.412` / `versionCode = 430`. PR #31 did not change the version file or add a `.publish-*` marker; existing root markers `.publish-418` and `.publish-420` were not changed. No Google Play release, Production track, tester cohort, Closed Testing schedule, or privacy-policy change was made. The Android build and Play release-publish jobs were skipped.
- Documentation-only follow-up. Per this file's trigger rules, changing `AGENTS.md` and `PROJECT_MEMORY.md` must not trigger Pages or Worker deployment.

## PR #31 — merged and deployed 2026-12-06

- PR #31 merged into `main`: https://github.com/baraagpt6-droid/hubaish-smart-guide./pull/31.
- Tested PR head: `0ac13efbb2e60d41826be761d80e1ae58c8bbc1a`. Merge commit: `7a530e1b84e9d71d6977016736fed8fa0904de5f`.
- Exact merge commit title: `feat: live Sanaa & Aden FX rates, Hubaish weather, search and theme contrast [pages-only]`.
- Final PR verification passed in GitHub Actions run `47694372823`: Verify Build, Playwright 360px–1024px, and both Cloudflare preview builds succeeded.
- GitHub Pages deployment run `47694722548` completed successfully; `build-website` and `deploy-website` succeeded. `build-android` and `publish-release` were skipped by the `[pages-only]` guard.
- Cloudflare production verification run `47694722517` completed successfully. It deployed `hubaish-cms`, resolved the active `workers.dev` hostname, and verified production `/health`, `/setup/status`, and CORS for `/api/daily-rates` and the application routes. Health reported KV, GitHub CMS read, and session-secret checks healthy.
- Features merged include Sanaa/Ibb and Aden local buy/sell market rates, Hubaish weather and sunrise/sunset, unified light/dark theme contrast, the four-section service and admin tabs, search/favorites, and responsive/offline/runtime fixes.
- Release guard remains `release-version.txt = 1.0.412` / `versionCode = 430`. The only `.publish-*` files remain the two pre-existing markers `.publish-418` and `.publish-420`; PR #31 introduced none.
- No Google Play Production release, tester/cohort change, Closed Testing schedule change, or privacy-policy change was performed. Do not infer a Play Store release from the successful website and Worker deployments.
- Live endpoint smoke run `47695159615` verified the exact GitHub Pages URL at HTTP 200 with `1.0.412 / Build 430`, Cloudflare `/health` at HTTP 200 (`healthy`), and `/api/rates` at HTTP 200 with the correct Pages-origin CORS header, both market objects, and positive USD/SAR buy/sell quotes. Important: `/api/rates` reported `fallback=true`, `status=fallback`; the KV key `external:yemen-market-rates:v1` was absent at verification. Worker Cron is configured as `0 */6 * * *`. Treat the returned prices as guarded fallback values, not a freshly validated live source snapshot, until a scheduled refresh persists the source payload and the API returns `fallback=false`.


## Local workstation auto-sync

- scripts/auto_sync.ps1 is the only approved scheduled pull helper for this checkout.
- It is restricted to C:\Projects\hubaish-smart-guide, branch main, and the exact baraagpt6-droid/hubaish-smart-guide. origin remote.
- It pulls from origin main using git pull --ff-only only when git status --porcelain=v1 --untracked-files=all is empty. Any tracked, untracked, staged, or unstaged local change stops the pull; never delete, stash, reset, clean, commit, or push local changes as part of auto-sync.
- The Windows task HubaishSmartGuide_AutoSync is intended to run at startup/logon and every 15 minutes. The visible Desktop shortcut تحديث مجلد دليل حبيش الآن runs the same script interactively.
- Logs are stored outside the repository at %LOCALAPPDATA%\HubaishSmartGuide\auto-sync.log.
- This helper is local-workstation convenience only. It must not access any other repository/app and must never run Google Play or release/publish operations. Preserve 1.0.412 / versionCode 430 without exception.

## Windows auto-sync setup status — verified 2026-12-07

- The local-only Git exclusion at .git/info/exclude contains package-lock.json. The file itself remains present and untouched; it is not tracked, staged, or deleted. After this local exclusion, git status --porcelain=v1 --untracked-files=all returned an empty result.
- The pull-only helper is scripts/auto_sync.ps1. It checks the exact repository root, main branch, exact origin remote and clean Git status, then invokes git pull --ff-only origin main. It never pushes, resets, stashes, cleans, or removes files.
- Silent runner: %LOCALAPPDATA%\HubaishSmartGuide\run_sync.vbs. It launches the PowerShell helper with -WindowStyle Hidden and returns immediately.
- User Startup shortcut: %APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Hubaish Smart Guide Auto Sync.lnk. It targets wscript.exe //B //Nologo and the exact VBS runner path. It runs at the current user's logon.
- Task Scheduler task HubaishSmartGuide_AutoSync was successfully created and updated by schtasks.exe as the standard user BARAA\baraa, without RunLevel Highest or administrator elevation. It runs wscript.exe //B //Nologo with the VBS runner every 15 minutes. The task query confirmed Author BARAA\baraa, Run As User baraa, Status Ready, and the 15-minute repetition. Battery restrictions are disabled, StartWhenAvailable is enabled, the execution limit is PT5M, and multiple overlapping instances are ignored.
- Logs are stored outside the repository at %LOCALAPPDATA%\HubaishSmartGuide\auto-sync.log.
- Validation completed: the PowerShell parser passed; the VBS runner, Startup shortcut, and scheduled task were each executed. On battery power (Win32_Battery BatteryStatus=1), the task reached Status Ready with Last Result 0. The log confirms git pull --ff-only origin main, Already up to date, and Sync check finished. The final git status --porcelain is empty. A PowerShell 5.1 stderr-capture issue was fixed and pushed in commit be547e1df832e6752e9c2656506642551521585a.
- The helper is restricted to this Hubaish repository and must never run Google Play or release/publish operations. Preserve 1.0.412 / versionCode 430.

## Pages-only publication guard — 2026-12-08

- A commit whose head message contains `[pages-only]` may deploy the static GitHub Pages website only. The `build-android` and `publish-release` jobs in `build-and-deploy.yml` remain skipped by their existing guard.
- The separate `deploy-cloudflare-worker.yml` job now also skips push events whose head commit contains `[pages-only]`. Its explicit `workflow_dispatch` path remains available for separately approved Worker operations; do not dispatch it as part of a Pages-only change.
- Keep `cloudflare-worker/worker.js` source aligned with the canonical 22-name community reference list, but do not deploy that Worker as part of a Pages-only push.
- The 22 sub-districts and their village names are community reference data pending district-administration confirmation. Never infer geographic adjacency or assign a heritage record to a sub-district without a source.
- For the 2026-12-09 Pages-only media-form correction, cache identity is `hubaish-guide-v1.0.412-430-pages-community-offline-v6`. Keep it aligned with `scripts/verify-build.mjs` and the regression tests. The active HDX OCHA GeoJSON resource is `459e6961-fe89-47e4-ae26-2c3ef3a5c2cc`; current Yemen stable district IDs are in `adm2_srcid`, while `adm2_pcode` now carries `YEM.*` IDs. Boundary export and both service-map mirrors must prefer `adm2_srcid` and fall back to `adm2_pcode` for legacy data. The community atlas MutationObserver must never reorder already sorted cards or synchronously schedule its own mutations; always check the order first and batch enhancements with requestAnimationFrame.
- Visible Chrome verification is mandatory before claiming a visual pass. If the connected Chrome profile is unavailable, report the visual-preview limitation and do not substitute a different browser or an unrelated desktop screenshot.
- 2026-12-08 ten-point live audit repaired the incomplete expatriate form and the global-search ض/ظ index. Both fixes were published in [pages-only] commit b1992dcde8cb6d4d32f8469d5bdeba209f47cc80 with cache v4. Clean live Google Chrome verification at 390×844 passed after deployment; five tabs, no horizontal overflow, Service Worker v4 active, no JavaScript/HTTP/request errors. On every subsequent web release, increment the service-worker cache revision and repeat the clean live 390px Chrome audit. Keep root and offline ux-polish.js copies byte-identical.


## High-traffic and public API hardening — 2026-12-09

- The active web shell and Service Worker cache key is hubaish-guide-v1.0.412-430-pages-community-offline-v7. Keep www/sw.js, scripts/verify-build.mjs, scripts/ui-regression.test.mjs, and scripts/smart-favorites-villages.test.mjs aligned. www/api-client.js is part of APP_SHELL and loads before feature modules.
- Public GETs use the shared HubaishApi client for local TTL storage, same-URL single-flight deduplication, stale-while-revalidate, 30-second failed-refresh cooldown, and at most six active network requests per browser tab. Public form submissions use a four-second per-route client cooldown; POST results are never cached. After a successful public POST, invalidate the matching local public GET entry.
- The shared client installs an invisible website honeypot into public contribution forms. The Worker must reject non-empty website values before any KV write on direct requests, gold partner requests, community submissions, and visitor media submissions. This is a secondary bot signal, not a replacement for rate limiting or CAPTCHA/Turnstile.
- Cloudflare Worker public GET caching is the native Workers Cache feature, not the Cache API. cloudflare-worker/wrangler.toml enables [cache] enabled = true; Wrangler 4.69.0+ is required by this cache configuration. The current deployment workflow still uses cloudflare/wrangler-action@v3; do not dispatch Worker deployment until a separately authorized workflow update guarantees Wrangler 4.69.0+. Keep the public route TTL allowlist in cloudflare-worker/worker.js aligned with the frontend TTL list. Cacheable responses set Cache-Control: public, max-age=0, Cloudflare-CDN-Cache-Control: public, max-age=<TTL>, stale-while-revalidate=<2x TTL>, and Vary: Origin. Do not combine s-maxage with stale-while-revalidate; Cloudflare disables stale-while-revalidate when s-maxage is present.
- Never cache requests with Authorization or Cookie, private wallet/session data, admin/review routes, or POST/PUT/PATCH/DELETE operations. Continue rejecting disallowed CORS origins before routing. The exact production origins remain GitHub Pages and the two approved Capacitor WebView origins; do not add localhost development origins to production CORS.
- KV per-IP limits for anonymous submissions, interactions, login, and bootstrap remain best-effort under KV eventual consistency. They are not atomic global rate limits. Do not claim strict 50k/100k abuse resistance until Cloudflare Rate Limiting/WAF rules or a Durable Object/atomic counter are configured and measured.
- Worker code and Wrangler configuration are prepared for a separate Worker deployment. A [pages-only] commit deliberately skips Worker deployment. Do not claim native edge caching or Worker honeypot guards are active in production until the Worker is separately deployed and the production endpoint's cache headers and Cf-Cache-Status are checked.
- Preserve app release 1.0.412 / versionCode 430. No APK/AAB build, signing changes, Google Play Console access, tester/track change, release marker, or Production mutation is permitted during the freeze.

- Native Worker caching must default to no-store for responses that are not on the explicit public GET allowlist. Preserve explicit cache headers only for audited public media endpoints; do not rely on Cloudflare's heuristic default TTL for any route.


- Every Worker response now carries Vary: Origin, including requests that arrive without an Origin header. This is required because Workers Cache keys on response Vary dimensions; it protects CORS correctness across allowed origins, including explicitly cacheable immutable quick-add images and videos.
- Explicit public immutable media endpoints keep their own public Cache-Control TTL and now also vary by Origin. Unlisted JSON and error routes remain no-store. The no-Origin response and immutable image case are unit-tested.

- Final 2026-12-09 verification: Worker 51/51, Android SystemBars 6/6 static checks, UI 65/65, district/favorites 4/4, combined regression 81/81; the six shared API client tests include direct-request report cooldown. 132 unique tests passed. Every Worker response adds Vary: Origin; requests with Authorization/Cookie and all non-GET methods are forced no-store even if the route has an explicit public media TTL. Unlisted responses default to no-store.
- Native Workers Cache, the new Worker honeypot checks, and Worker-side cache policy are source-only until a separate Worker deployment. Pages-only pushes must continue to skip Worker deploy, Android build, and Play release.


## Native Workers Cache credential isolation — 2026-12-09

- Cloudflare Workers Cache runs before the Worker `fetch` handler. Every response must preserve `Vary: Origin, Cookie, Authorization` so an anonymous public cache entry cannot match a request carrying Cookie or Authorization. This is required because cacheable responses intentionally use `Cache-Control: public`; Authorization alone is not an automatic bypass when the response explicitly allows public caching.
- Requests carrying Cookie or Authorization must reach the Worker under their distinct Vary variant and receive `Cache-Control: no-store`; remove `Cloudflare-CDN-Cache-Control` from those responses. All non-GET methods remain no-store.
- After each Worker deployment, verify live behavior: anonymous public GET first MISS then HIT; Cookie-bearing and Authorization-bearing requests BYPASS with no-store; disallowed CORS origins return 403; no-Origin responses still carry Vary. Unit tests do not substitute for this live cache test.
- Keep the public TTL allowlist and the `Vary` dimensions aligned in `cloudflare-worker/worker.js` and `cloudflare-worker/public-api-cache.test.mjs`. Never weaken credential separation to improve cache hit rate.


## Production Worker cache isolation hotfix — verified 2026-12-09

- Direct production deployment of the source hardening used Wrangler 4.69.0 and preserved existing dashboard variables with `--keep-vars`. Hotfix source commit: `322827fbfb911a3f182fd1d8cd9d09ef4bbcca27`.
- `cloudflare-worker/worker.js` now adds `Vary: Origin, Cookie, Authorization` to every response. Public anonymous GETs may be cached; Cookie- or Authorization-bearing variants must reach the Worker separately and return `Cache-Control: no-store`, with `Cloudflare-CDN-Cache-Control` removed. Do not remove either credential dimension from Vary.
- Live production verification: anonymous `/api/weather?probe=<unique>` returned MISS then HIT; the same URL with synthetic Cookie returned BYPASS/no-store; the same URL with synthetic Authorization returned BYPASS/no-store. The no-Origin variant carried the same Vary dimensions and returned MISS then HIT. A disallowed Origin returned 403/no-store/BYPASS.
- All 14 required health/public routes returned HTTP 200 with the exact GitHub Pages CORS origin. `/health` returned `ok=true`, `status=healthy`, and `kvGetOk=true`. Honeypot test POSTs to direct-request and visitor-photo routes returned HTTP 400; the unit tests also assert no KV writes.
- Cloudflare deployments status reports 100% production traffic on version `633a01b5-0c3b-4675-a70e-bd0e5d0a8985` (#346). Its script ETag `bedfbfa861050845d1978410cb146b82a790f21b5b2907ffa5ab1001e151d0a8` matches Wrangler hotfix version `f85fa01e-5842-450e-baa5-5a7993fdbe60` (#345); bindings and runtime cache options also match. Keep the latest active deployment under observation when future Worker versions are uploaded.
- Build after the hotfix passed: Worker 52/52, Android SystemBars 6/6 static checks, UI 65/65, district/favorites 4/4, combined 81/81; 133 unique tests, no failures or skips. Preserve app identity `1.0.412 / versionCode 430`. No APK/AAB build or Play Console action was performed.

## Optional Cloudflare D1 and Web Push layer — 2026-12-09

- The Worker entry point imports cloudflare-worker/smart-systems.js; its optional D1 binding name is exactly DB. Keep the existing production ADMINS KV binding. Never remove KV as part of the D1 migration.
- Apply cloudflare-worker/schema.sql before enabling the D1 binding. Until both the binding and schema are available, the contribution, listing, alert, verification and push-subscription routes retain KV compatibility. D1 read paths merge legacy approved KV records with D1 records. Successful D1 writes also keep best-effort KV shadow copies so an outage after provisioning does not hide new records.
- Keep VAPID private material only in the Worker secret VAPID_PRIVATE_KEY. VAPID_PUBLIC_KEY and VAPID_SUBJECT are non-secret Worker variables. Never add the private key to Git, a public page, or client JavaScript.
- Browser notification permission must only be requested after an explicit user action on the notification control. Do not add a first-launch permission prompt.
- The web Service Worker cache identity is v8. A commit containing [pages-only] keeps the Android build and Play release jobs skipped. If Cloudflare Worker files are changed, the dedicated Worker deploy workflow must still run; it does not build Android or publish Google Play.
- Use docs/cloudflare-d1-push-setup.md for Cloudflare Dashboard steps. Do not add a fake D1 database ID or placeholder VAPID values to tracked configuration.


## Current Google Play status and post-approval release gate — 2026-12-12
This section is the latest owner-approved release state and supersedes older Play freeze/production prohibitions and 1.0.413/431 preparation instructions where they conflict.

- The Account owner `snahi2020@gmail.com` has submitted the Production-access application. The owner reports the form was submitted successfully. A read-only Console check from the Admin account `baraagpt6@gmail.com` displayed: "We have your application for production access", "We're reviewing your application form", and "Applied today, 12:52 AM." Wait for Google's decision; the dashboard says the review usually takes 7 days or less.
- App content read-back on 2026-12-12: the `Need attention` tab says "You're all caught up." The `Actioned` tab contains 11 declarations. `Data safety` is the only item marked `In review` (last edited 11 December 2026). The other 10 declarations are actioned: Privacy policy, Advertising ID, Health apps, Content ratings, App-level trader status and Terms of Service, Financial features, Government apps, Target audience and content, Ads, and Sign in details. Do not open Manage/Edit or resubmit Data safety or any item in review.
- Store listing read-back: the Default listing card exists and showed 19 visitors, with Edit default listing and View default listing links. Do not modify the listing as part of this status update.
- Production track read-back: the Production page states "You don't have access to production yet." The Production track is locked before approval; no Production draft can be created yet. Do not attempt to create a draft or alter Production before the Console confirms Google's approval.
- The closed-test eligibility checklist is complete. Keep the tested Android release at versionName `1.0.412`, versionCode `430`. Do not build, sign, upload, or replace any APK/AAB.
- After Google approves Production access, the authorized Admin account `baraagpt6@gmail.com` will use the existing tested `1.0.412 (430)` bundle from the completed Hubaish Closed Test release and create/submit its Production rollout in Play Console. This is a Console promotion/release action only: no new Android build, no new versionCode, and no new AAB upload. Verify the exact selected artifact and Production track before submitting.
- Until the approval arrives, the only outstanding external gate is Google's Production-access decision. Keep Data safety and every other in-review declaration untouched. No GitHub Pages, Worker, app source, Android, tester cohort, or Play workflow changes are authorized by this note.


## Latest Production rollout status — 2026-12-13 (supersedes earlier pre-approval status)
- Google Play granted Production access. The Admin account `baraagpt6@gmail.com` configured the Production track for 178 countries/regions (177 individually selected plus `Rest of World`).
- Production release `1.0.412` / versionCode `430` was created using the already-existing App Bundle from the Play Console library. No new APK/AAB was built or uploaded.
- The Production release and country targeting changes were submitted to Google for final review. Play Console now shows the Production track as `Active`, with `Release 430 (1.0.412) in review`, `178 countries / regions`, and `14 installs`.
- Publishing overview shows `Changes in review`. The submitted changes were the Production rollout (Start full rollout), 177 country/region additions, and `Rest of World`. The previously reviewed Data safety declaration was not edited or resubmitted as part of this batch.
- `Managed publishing` is `off`. Therefore the configured full rollout is expected to publish automatically after Google approves the Production release review. Do not claim the app is already publicly available while the status remains `In review`.
- A single non-blocking warning was shown: no deobfuscation file is associated with App Bundle 430. Do not rebuild or upload another bundle to address this warning.
- Keep Android at `1.0.412 (430)`. No new build, upload, versionCode change, source-code change, website/Cloudflare change, or workflow change is authorized by this release record.


## 2026-12-13 — owner-authorized Production 1.0.413 / versionCode 431 submitted for review
This checkpoint supersedes earlier Production-freeze and Closed-Test-only instructions for this specific owner-authorized 1.0.413 / 431 Production candidate. Historical checkpoints remain intact.

- Built the signed Production AAB with the artifact-only GitHub Actions workflow on `main`: run `49015582484`, source commit `92606c65a328c884521adba007c516d044759b43`. Workflow link: https://github.com/baraagpt6-droid/hubaish-smart-guide./actions/runs/49015582484 . The workflow has `workflow_dispatch` only and does not publish to Google Play.
- Build passed after fixing Maven mirror coverage for the Capacitor Android source under `node_modules/@capacitor/android/capacitor`, as well as the separate Python/Pillow interpreter mismatch. Project build and verification passed; the Gradle regression suite passed 3/3.
- The artifact is `hubaish-smart-guide-1.0.413-431.aab` (9,245,809 bytes). SHA-256: `1112957e985c90a2966eb848485574fda5e53c648967fc9899e679281abea1cd`. Local copy: `C:\Users\baraa\Downloads\app-release.aab`. The CI signing check and local `jarsigner` check passed; certificate SHA-256 is `F4:5F:80:3C:E2:4E:34:28:AF:26:2E:C0:E3:66:9B:B7:58:D4:64:7C:E3:D5:9B:F6:2F:D0:FB:18:40:A6:B4:5B`, matching the existing Play upload certificate.
- The uploaded AAB manifest was read from the bundle: package `com.hubaish.guide`, versionName `1.0.413`, versionCode `431`, minSdk `24`, targetSdk `36`. Manifest permissions include INTERNET, RECORD_AUDIO, POST_NOTIFICATIONS, ACCESS_COARSE_LOCATION, ACCESS_FINE_LOCATION, RECEIVE_BOOT_COMPLETED, plus AndroidX's package-scoped dynamic receiver permission. Microphone hardware is declared optional. No camera, contacts, SMS, or storage permissions were found.
- The signed AAB was uploaded manually in the Google Play Console Production release form while signed in as `baraagpt6@gmail.com`. Play Console parsed it as `431 (1.0.413)`. Arabic release notes were entered: `<ar>تحديث رئيسي شامل (1.0.413): إضافة المكتبة الرقمية والكتب التاريخية والمراجع الموثقة، وتحديث بيانات المعالم والخدمات وحالة الطقس وأسعار الصرف.</ar>`.
- The Production release was saved and `Send changes for review` was confirmed. Publishing overview changed to `Changes in review`; the Production change row shows `431 (1.0.413)`. At the last read, Play's automated quick checks still displayed `Running quick checks for commonly found issues`; do not treat those checks or Google's review as complete until the Console confirms it. `Managed publishing` is `off`; do not claim public availability or a completed rollout while review/checks are pending.
- App content read-back: `Need attention` says `You're all caught up`; `Actioned` contains 11 declarations. `Data safety` remains `In review` (last edited 11 Dec 2026). It was not edited or resubmitted during this Production release submission. Do not touch any in-review declaration.
- Play displayed two non-blocking warnings. First, 8 devices previously supported by 430 are unsupported by 431 because `android.hardware.location` is treated as a required feature: 2 phones and 6 tablets, all with 0 current installs. Phone details shown were DSIC DS50 (DSIC Mobilebase DS50, Android 13, Qualcomm SDM660) and vivo PD1718 (Vivo vivo Y75A, Android 15, Mediatek MT6763). The app's location feature is requested only after the user explicitly selects location-based sorting. The uploaded 431 bundle is immutable for this release; a future compatibility correction must use a higher unused versionCode and explicitly declare the location hardware feature optional. Second, Play notes that no deobfuscation file is associated with this AAB; the current build does not enable R8/ProGuard obfuscation.
- Do not describe 1.0.413 as publicly available yet. Wait for automated checks and Google's review decision, then confirm the resulting Production rollout state in Play Console. Any subsequent Android bundle must use a versionCode greater than 431.
## Live data, sanitization and release checkpoint — 2026-12-22

- Current release candidate is 1.0.425 / versionCode 443; Production baseline is 1.0.424 / 442. Service Worker identity is hubaish-guide-v1.0.425-443-self-healing-v99. Do not promote latest_version until Google Play confirms the new version is available to users.
- Production D1 database hubaish-smart-guide has config_version=10, latest_version=1.0.424, min_app_version=1.0.420, min_supported_version=1.0.420, and empty feature_flags. The pre-write SQL export is outside Git at %LOCALAPPDATA%\Hubaish-D1-Backups\hubaish-smart-guide-pre-release-20261222-112148.sql (38,751 bytes; SHA-256 F880717FB7E74216C11A48E2035148CBC5BB409C94C6D674AE05ED29414E6945).
- Production Worker hubaish-cms deployed source version 91442ce1-e6ec-43b8-a753-670331aae301. Public app-content/config responses returned HTTP 200 and ETags reflecting config_version=10. Worker public projection and write validation remove internal finance keys, owner/editor notes, undefined/null display text and international tracking parameters. Preserve CORS, authenticated admin writes, and existing Worker secrets/vars.
- Source-of-truth map: D1 app_content_items drives dynamic public media directory profiles, Hubaish Pen profiles, merchant/service cards and public app content; www/media-directory.js provides local/static directory profiles and card rendering; www/live-app-config.js consumes D1 sections and creates separate dynamic sections for hubaish_pen and merchants_creators_services; www/gallery.js owns the public photo/video archive. Never move an author profile into the image gallery or duplicate the gallery CTA.
- Author details remain in hubaish_pen; the photo archive remains independent. Five requested Ali Ahmed Abd Qasim image filenames (129980.jpg, 129981.jpg, 129976.jpg, 129975.jpg, 129971.jpg) were not found in available repository/asset locations, so do not invent URLs or render broken image placeholders.
- Public sources page is www/references.html and reads 13 records across four categories from www/data/citations-registry.json. The local editor is isolated at tools/sources-editor.html, outside www/, and must not be exposed as a public route or Service Worker asset.
- International phone numbers are isolated by www/phone-direction.js in bdi[dir=ltr] and telephone/WhatsApp link direction. Keep root/offline copies of shared CSS aligned: www/styles.css and www/assets/styles.css are byte-identical; the Android WebView copy was verified byte-identical after npx cap sync android.
- D1 live records include Zaid.Ai, Tareq Al-Namnam Design, Ali Ahmed Abd Qasim, Mohammed Ali Mohammed Al-Shater, Mohammed Ahmed Muqbil Rafiq, Judge Ezzadin Al-Omawi and Alzogri Smart Phones/Energy. Tareq has 15 services; Ali has six solo books, five shared books, four memberships and four judging records; the judge has five positions and four specialties. The shared Turkish WhatsApp number remains attributed to Ali only; it was removed from Al-Shater because no separate ownership evidence was found.
- Preserve historical consent_published=false for Mohammed Ahmed Muqbil Rafiq and Judge Ezzadin Al-Omawi. Record the owner's written publication authorization separately in their D1 data; do not rewrite historical consent as true.
- Verified tests: npm run build passed 446/446; targeted Worker/content/source/phone-direction tests passed 33/33; npx cap sync android succeeded; git diff --check passed. Public www/ leak scan covered 139 files and found zero matches for the prohibited internal phrases/filenames.
- Debug APK built locally and installed on the Pixel_7 emulator: package com.hubaish.guide, versionName 1.0.425, versionCode 443, target SDK 36. APK path android/app/build/outputs/apk/debug/app-debug.apk, size 16,308,007 bytes, SHA-256 056146E7E3303A1D3615330141083ADF1FEAB819C88668B2860EDDB5BC076131. It is a Debug build; never upload it to Google Play.
- GitHub artifact-only AAB build and guarded Production publisher are prepared for 443. Before dispatch, commit/push ordinary fast-forward only to the exact authorized Hubaish repository. The 443 preflight must freshly confirm Production 442 and Closed Test 430 unchanged. Publisher must use changesInReviewBehavior=ERROR_IF_IN_REVIEW; if Play reports CHANGES_ALREADY_IN_REVIEW, retain the signed artifact and do not cancel/remove the pending review. Do not change D1 latest_version before a confirmed 100% Production read-back.

## Live Ops correction — 2026-12-22 (Worker version 551)

- The first Worker deployment noted above (91442ce1-e6ec-43b8-a753-670331aae301) was superseded by Worker version 551. Version 551 adds owner_publication_authorized, owner_publication_authorized_at and owner_publication_basis to the public-sanitizer denylist while retaining these fields in D1. It was uploaded using the Cloudflare Workers Script API with keep_bindings for kv_namespace, d1, plain_text and secret_text.
- Post-deploy public read-back returned HTTP 200, ETag hubaish-app-content-v1-all-10, nine published items, and zero public occurrences of owner-publication authorization keys or the owner authorization note. Rafiq and Judge historical consent_published booleans remain false.
- The full release verification run completed successfully after the public sanitizer and release-443 source changes: 446 tests passed, zero failed, with the final Build check passed message. Pixel_7 Debug APK 443 was verified and launched separately; it remains a Debug-only artifact.
- The 443 build workflow's generated Gradle versionName verification was corrected to expect 1.0.425 (alongside versionCode 443).
## Protected Worker source note — 2026-12-22

- The local `cloudflare-worker/` source tree is protected and was restored byte-for-byte to the repository baseline before commit. Production Worker version 551 contains the additional owner-publication-field denylist, installed through the Cloudflare Workers Script API while preserving all existing D1/KV/plain_text/secret_text bindings.
- This hotfix is live and verified through public HTTP 200 reads, but it is not represented as a tracked local edit under the protected directory. Do not dispatch the Cloudflare deploy workflow from the current repository source until the owner-field denylist has been safely incorporated through an explicitly authorized Worker-source change; otherwise a source deploy could regress the live sanitizer.
## Final repository verification before commit — 2026-12-22

- After restoring the protected local cloudflare-worker files, the final `npm run build` passed 445/445 tests with zero failures. The focused content/sanitizer/phone/source regression set passed 32/32. Python release scripts compile; `git diff --check` passes; no protected path appears in the final diff.
- The Android Debug APK remains package com.hubaish.guide, versionName 1.0.425, versionCode 443, targetSdk 36, and is installed on Pixel_7. Its SHA-256 remains 056146E7E3303A1D3615330141083ADF1FEAB819C88668B2860EDDB5BC076131.

## Owner instructions — Read-only diagnostic phase and change-control rules (2026-12-25)

This section is the latest owner instruction for future work on this repository. It takes precedence over any older instruction that conflicts with it. It does not authorize changes to application/server code, commits, pushes, deployments, uploads, migrations, releases, or public rollout.

### Scope and change control
- Perform only the task explicitly requested. Do not fix unrelated issues, refactor, or change application behavior without the owner's approval.
- Before any material code/configuration change, commit, push, deploy, or upload, present a short exact plan and wait for the owner's approval.
- The only modification permitted during the initial diagnostic phase is to this project instruction file to preserve these rules. All application, server, database, CI, and store checks must remain read-only.
- Do not run Playwright or long-running E2E tests. Do not automatically wait for, poll, or monitor GitHub Actions CI unless the owner explicitly requests it.
- After an owner-requested upload, perform only the upload and report that checks are running in the background; do not wait for them to finish.
- When asked "وش حالة آخر تحديث؟" or "نجح ولا فشل؟", inspect the latest uploaded PR and answer with exactly one status word (نجح or فشل). If it failed, add one short line with the evidenced reason. Do not run new tests for this status question.
- Base every diagnosis on direct evidence. Include the exact path, line, function/binding/field, and observed values where available. Clearly separate source-confirmed facts from findings requiring live logs, Cloudflare dashboard, or Google Play confirmation.
- Explain results in concise, simple Arabic.

### Permanent safety boundaries
- Never start a public Production rollout, submit a public review with Managed publishing off, run a Production publishing workflow, publish public GitHub Pages/releases, or change live D1 `latest_version`, `min_app_version`, or `force_update` unless the owner explicitly says: "انشر".
- Never run DROP or TRUNCATE, delete real user data, use `git push --force`, or use `git reset --hard`.
- Never print, commit, or upload secret values, including values from .env, keystores, `IMAGEKIT_CONFIG`, API keys, tokens, passwords, or OTPs. Secret names may be reported; secret values must not.
- Never enter payment-card details or activate a paid subscription automatically.
- Never automatically merge an old or conflicting PR. Inspect it and present the evidence to the owner first.
- Stop and notify the owner if any Cloudflare or Google Play UI presents a sign-in, re-authentication, or 2FA challenge.

### Project and environment isolation
- Work only in `C:\Projects\hubaish-smart-guide`, package `com.hubaish.guide`, and the explicitly named Hubaish Cloudflare resources.
- Never inspect or modify the separate Dalilna app or its Play listing, the Cloudflare Worker `basma-store`, the Cloudflare Pages project `dalilna-v32-preview`, or personal Google Account security settings.
- Use the owner's existing open, signed-in Google Chrome window for Google Play Console. Do not open an isolated browser or profile.
- Keep existing development sessions and processes running. Do not stop VS Code, Java, ADB, emulator, servers, or build processes as part of diagnostics.
- Do not assume version numbers, versionCodes, cache generations, commit IDs, PR states, or release state from older notes. Read current Git, source/configuration, Cloudflare, and Play state before reporting.
