# PROJECT_MEMORY.md — Hubaish Smart Guide

Persistent project reference for future maintenance. It records project identity, architecture, integrations, and the Google Play release contract. Keep it aligned with AGENTS.md whenever durable rules change.

## Production 1.0.417 / versionCode 435 authorization — 2026-12-13

- User instruction explicitly authorizes preparing 1.0.417 / versionCode 435 as the next Production release candidate. This supersedes the earlier 1.0.414 / 432 preparation target for this release task.
- The user reports 431 and 432 were previously uploaded to Production. Treat that as reported history until a fresh read-only Google Play preflight confirms exactly one completed Production release at 432, zero versioned Production drafts, no in-progress Production rollout, and no existing bundle 435.
- Read-only preflight also requires every uploaded versionCode to be below 435. It checks the exact com.hubaish.guide package and the Hubaish Closed Test inventory. Any mismatch blocks the build; do not bypass the guard.
- The revised .github/workflows/build-production-aab.yml is workflow_dispatch-only, uses GitHub OIDC/WIF for the read-only preflight, verifies the existing upload-key secrets, and builds an artifact-only signed AAB. It must never upload or promote Production through the Play API.
- A repository secret-name check confirmed KEYSTORE_BASE64, KEYSTORE_PASSWORD, KEY_ALIAS and KEY_PASSWORD are configured. Local search found only Android Debug keystores (and a Flutter sample test keystore), no official local Release JKS. Do not use a Debug key.
- Signed Release AAB was successfully built in GitHub Actions run 49074950214 from commit 7b9782b947cd9042407d1bed228caec67aaf337a. Artifact ID 16659454437 (`hubaish-production-1.0.417-435`), file `hubaish-smart-guide-1.0.417-435.aab`, size 15,081,266 bytes, SHA-256 `111a2edf757c49d19c04ece4ef365856b44f45db0655a6eea0246b2688f10c17`. CI explicitly verified that the AAB signer fingerprint matches the existing Google Play upload certificate; an independent local `jarsigner -verify` check also returned `jar verified.` The AAB artifact ZIP was downloaded and its SHA-256 matched the workflow manifest. The AAB has NOT been uploaded to Google Play. Production UI upload and review submission remain pending because the owner computer `BARAA` is currently offline and its connected Chrome session cannot be reached. Wait for the owner to wake/turn on the computer before using BCD again; then verify the authenticated Console session, upload exactly this AAB, keep existing country targeting, set 100% rollout, and read back the Publishing overview before submitting.
- Preserve all existing store listing content/assets, country targeting, Data safety declarations, and Closed Test tester cohort. The requested rollout is 100% using the existing country/region selection.

## Local UI test candidate — 2026-12-13 (not published)

- Owner-reported Google Play Production remains at 1.0.414 / versionCode 432. The 1.0.415 / versionCode 433 build created in this work is a local Debug APK for owner review only.
- Desktop test APK: C:\\Users\\baraa\\OneDrive\\Desktop\\Hubaish-Smart-Guide-1.0.415-433-test.apk
- APK package ID: com.hubaish.guide; target SDK: 36; signing: Android Debug certificate. It is not a Play-signed release package.
- UI changes: one global RTL header with the existing app icon and the four primary controls; old duplicate home heading and More-menu controls removed; header and floating assistant hidden while Splash is active; assistant revealed by the existing splash-exit event; page bottom space increased to 176px plus safe-area inset; service-worker cache identity v24.
- The animated Splash source and Play Store icon artwork were not changed. Confirm the visual layout on a physical phone before any release build.
- No AAB was built, no APK/AAB was uploaded to Google Play, and no Git push was made for this test candidate. Do not treat 433 as published or replace the current Production record until the owner approves the next release stage.

## Current release and Google Play authorization — 2026-12-13

- The owner has superseded the earlier 1.0.413 / versionCode 431 candidate and authorized Hubaish 1.0.414 / versionCode 432.
- The owner reports the Closed Test eligibility checklist is complete: closed testing published, 12 testers, and 14 consecutive days. Treat this as owner-confirmed but not independently verified unless the live Console checklist is read.
- Owner-reported Google Play roles: baraagpt6@gmail.com has Admin access; snahi2020@gmail.com is the sole Account owner. Confirm via Users and permissions before relying on them operationally.
- Build and release path: google-play-closed-testing.yml manual preview_draft, read-back of exact draft 432, then publish_approved_release with expected_version_code=432. Only the Hubaish Closed Test track is writable. Preserve tester membership and the active 14-day cohort.
- The preflight must prove Hubaish Closed Test has exactly one completed release at 430, Production has exactly one completed release at 431, there are zero versioned Closed Test drafts and no in-progress rollout on either track, and uploaded bundle history ends at 431 so versionCode 432 is unused.
- Production already has versionCode 431 completed. Any upload or rollout to Production remains owner-only. snahi2020@gmail.com must personally submit or approve Production changes after reviewing the final checklist. Never submit, impersonate, or modify Production on the owner's behalf.
- Current web/app metadata: 1.0.414 / versionCode 432; verified reference catalog metadata is v19; Service Worker cache is hubaish-guide-v1.0.414-432-pages-community-offline-v23.
- Privacy policy contact address is baraagpt6@gmail.com. Approximate/precise location access is opt-in after the user taps Sort by my location; coordinates are used transiently for on-device distance sorting and are not stored or transmitted by the app.
- The preceding 1.0.413 / 431 candidate and older notes that describe a freeze at 430 are historical and are superseded by this section.


## Project identity
- Product: دليل حبيش / Hubaish Guide.
- Exact repository: baraagpt6-droid/hubaish-smart-guide. (the trailing period is part of the GitHub repository name).
- Repository ID: 1469488424.
- Main branch: main.
- Android application ID: com.hubaish.guide.
- App model: Arabic-first Progressive Web App with offline support and a Capacitor 8.6.2 Android wrapper. Native Android build files are generated by GitHub Actions.
- Runtime source: www/app.js, www/catalog.js, www/features.js, www/github-cms.js, www/gallery.js, and www/sw.js.
- Capacitor config: capacitor.config.json.
- Build: npm run build with Node.js 22 or later.

## Functionality and data scope
- Local guide to Hubaish District, Ibb Governorate, Yemen.
- Public content is restricted to Hubaish District, Ibb Governorate. Cross-district comparison records and historical administrative units outside the modern district are excluded; `npm run build` checks public data for prohibited geographic labels.
- UI languages: Arabic, English, Turkish, and French.
- Offline Service Worker and local JSON fallback.
- Features include place search, category filters, place details, favorites, local assistant, itinerary tools, place comparison, photo gallery, language preference, and estimated prayer times. Confirm current source before claiming any particular behavior is shipped.
- The primary places catalogue has 13 active Hubaish place cards. The separate evidence-led heritage archive has 16 core historical-landmark cards. It also includes 22 reference sub-district names awaiting district-administration confirmation, 7 historical stations, 4 primary catalogue figures, references, and a 10-question quiz.
- Excluded legacy geographic records are removed from the public catalog, local assistant, dropdowns, and search. Do not restore them from old cached copies or CMS content.
- Historical/geographic facts and images must retain their documented sources and provenance. Do not fill evidence gaps with unverified claims.
- The 22-name reference list from the 27 November 2026 project report is explicitly marked as awaiting district-administration confirmation.
- The expanded history catalogue is stored in www/data/heritage-knowledge.json and rendered by www/knowledge.js. It includes 16 core landmark records, additional mosque names, schools and reading circles, works, biographies, family records, archives, agriculture and market context.
- Community submissions for authors, biographies/families, archives and the marketplace are stored in Cloudflare KV as pending. Only super-admin approval publishes a record. Public responses must omit private contact details and unapproved content.
- Archive images are watermarked in the stored image and again in the in-app canvas viewer. Do not add a direct public link in the app UI. A static app asset can still be extracted from an installed package, so the watermark is attribution protection, not DRM.

## Connected application services
- GitHub Pages serves the public PWA.
- Cloudflare Worker provides the CMS/admin API. Project endpoint: https://hubaish-cms.baraagpt6.workers.dev.
- The account subdomain is discovered from Cloudflare API by `scripts/resolve-cloudflare-worker-url.mjs`; the script verifies the `hubaish-cms` workers.dev route is enabled and ensures the app and runtime audit use the same hostname.
- Shared live-content source: www/data/live-content.json.
- Admin content publication uses the Cloudflare Worker. Public visitors read published content without admin credentials.
- Cloudflare Worker bindings and deployment are defined under cloudflare-worker/ and .github/workflows/.
- Wrangler sets `workers_dev = true`. Deployment and post-deployment health workflows resolve the active URL from Cloudflare state before checking `/health` and `/setup/status`. Runtime audit retries transient DNS/network errors up to six attempts and fails the preview build if either endpoint cannot be verified with HTTP 200.
- Keep credentials, tokens, administrator passwords, private keys, and signing material outside source control.

## Google Cloud identity and GitHub OIDC
Hubaish Android release automation uses Google Workload Identity Federation with GitHub OIDC. These identifiers are configuration values, not secret keys.

- Google Cloud project ID: dalilna-play-automation-516000.
- Workload Identity Pool: projects/28058491662/locations/global/workloadIdentityPools/github-pool.
- Workload Identity Provider: projects/28058491662/locations/global/workloadIdentityPools/github-pool/providers/github-provider.
- Service account: dalilna-play-automation@dalilna-play-automation-516000.iam.gserviceaccount.com.
- API scope: https://www.googleapis.com/auth/androidpublisher.
- Authentication action: google-github-actions/auth@v2.
- GitHub Actions permissions: contents: read and id-token: write.
- Repository trust identity: baraagpt6-droid/hubaish-smart-guide. (repository ID 1469488424).
- Publishing ref: refs/heads/main.
- Provider trust and service-account impersonation must remain restricted to this repository and main. The workload identity principal needs roles/iam.workloadIdentityUser on the service account.
- Google Play service-account permissions are app-scoped to com.hubaish.guide. The owner reported granting all 13 permissions shown in Play Console; revalidate if API authorization fails.

WIF is the only approved authentication method. Do not create, add, expose, or use service-account JSON key files. Do not place credentials in source files or workflow logs.

## Android upload signing
The Play workflow reuses the existing JKS upload key and verifies its certificate before upload. Required GitHub Actions secret names:
- KEYSTORE_BASE64
- KEYSTORE_PASSWORD
- KEY_ALIAS
- KEY_PASSWORD

Document secret names only. Never print or copy secret values. Do not rotate the Play upload key without a separately planned migration.

## Google Play Closed Testing — fixed target
- Package: com.hubaish.guide.
- Only permitted track: Hubaish Closed Test.
- Workflow sets PLAY_TRACK to that exact name. A repository variable cannot redirect the upload.
- Resolver, Fastlane lane, and manual approval helper reject other tracks. There is no alpha/beta fallback.
- Production must never receive an upload, promotion, status change, or release from this project workflow.
- Resolver may read the Production versionCode list only as a before/after integrity check for a Closed-testing upload.
- Version name comes from release-version.txt.
- Resolver reads track releases and uploaded bundles, then calculates max(existing versionCode) + 1. A code must never be reused.
- Fastlane upload lane: android upload_closed_testing.
- Listing paths: fastlane/metadata/android/ar and fastlane/metadata/android/en-US.
- The pipeline prepares and validates bilingual listing text, icon/feature graphic, and eight phone screenshots.

### Automatic push verification and one-shot release markers
Automatic Google Play push runs on `main` are now path-gated to the repository-root `.publish-*` marker files only (`paths: ['.publish-*']`). A normal website, Cloudflare Worker, application source, documentation, or workflow-maintenance push does not start the Google Play workflow. The separate `workflow_dispatch` entry point and its explicit operator-selected modes remain unchanged. An ordinary main push without a newly added supported marker therefore does not authenticate with Google Cloud, call the Google Play API, upload an AAB, or create/edit a Play draft.

Automatic Play mutations require a newly added, validated one-shot `.publish-*` marker supported by the workflow and absent from the push parent commit. The currently implemented marker handlers are `.publish-418`, `.publish-420`, `.publish-422`, `.publish-423`, `.publish-424`, `.publish-425` and `.publish-426`; each marker is single-use and must contain its exact versionCode. Consumed markers cannot be reused. Legacy `.promote-416*` and `.retire-421` markers do not trigger automatic Play mutations. Explicit `workflow_dispatch` choices are separate operator actions.

A draft is only a preview. A successful API commit is not a published release and does not mean testers can install the app.

### Separate manual publication action
workflow_dispatch defaults to `verify_only` and exposes explicit `verify_only`, `preview_draft`, `publish_approved_release`, and `retire_421_preview_draft` choices:
- verify_only: validation build, disposable signed Release AAB and GitHub Actions artifact; no WIF authentication, Google Play API access or Play upload.
- preview_draft: explicitly request another draft upload.
- publish_approved_release: explicitly promote one existing draft to completed on Hubaish Closed Test; it does not build or upload a new AAB.
- retire_421_preview_draft: explicitly request the guarded removal of the exact 421 draft.

The manual approval script is scripts/promote-play-draft.py. It requires exactly one existing draft whose complete versionCodes list equals the explicit PLAY_EXPECTED_VERSION_CODE. It verifies package, exact repository, main ref, target track and duplicate-code safety. To satisfy Google's one-completed-release rule, it replaces the previous completed target-track assignment with the requested newer versionCode as the single completed release. The old bundle remains in Play's uploaded-bundle history, but its lower code is no longer assigned to the active track. After commit, a fresh edit verifies the exact new release state. It never builds or uploads an AAB or accesses Production.

Legacy `.promote-416*` and `.publish-419` handling is historical and is not an automatic push trigger in the current workflow. Current automatic mutation paths are restricted to the exact supported `.publish-*` handlers above. The workflow uses full Git parent-commit comparison; existing markers are ignored on later pushes, which return to `verify_only`.

Fastlane must reject automated upload statuses other than draft. The normal upload resolver is scripts/resolve-play-release.py.

## Security guardrails
- Never store a Google service-account JSON key.
- Never expose Android signing secrets, Cloudflare credentials, admin passwords, or GitHub tokens.
- Keep GitHub Actions permissions minimal. The Play workflow alone requires id-token: write.
- Restrict Play publishing to refs/heads/main.
- Pin every Play upload to Hubaish Closed Test.
- Do not automate Production uploads or promotions.
- If the configured track is absent or Play returns an unexpected release state, stop instead of falling back or creating a duplicate.
- Worker JSON bodies are streamed and size-bounded: 16 KiB by default, 480 KB for community submissions, and 700 KB for live content. Request content type, UTF-8, JSON syntax and body size are validated before persistence.
- First-admin bootstrap failures are limited to 6 per hashed source IP per 15 minutes. Login failures are limited to 8 per hashed IP/username and 30 per hashed IP per 15 minutes. Cloudflare KV counters are best-effort under concurrency because KV is eventually consistent; they are not a substitute for Cloudflare edge rate-limiting rules.
- Worker 5xx replies expose generic errors only. Public records remain pending until a super_admin approves them; review/reject routes require the authenticated super_admin role.
- Production CORS is restricted to the three exact application origins `https://baraagpt6-droid.github.io`, `https://localhost` (Android Capacitor WebView), and `capacitor://localhost`. The Worker deployment workflow verifies preflight and actual responses for `/health`, `/auth/login`, `/api/live-content`, and `/admin/quick-add` from all three origins. Local Playwright does not expand production CORS; it proxies only read-only `/setup/status` through the Node runner.
- All Worker `/review/*` endpoints, including photo review, require `super_admin`; editor role cannot approve or delete moderation items. Anonymous community submissions are limited to 6 per hashed IP per 24 hours by KV (best-effort under KV eventual consistency).
- Signed Android Play builds inject `https://maven-central.storage-download.googleapis.com/maven2/` before every `mavenCentral()` declaration in generated Android `*.gradle` files to reduce Maven Central HTTP 429 failures; Maven Central remains the fallback. The change belongs in `scripts/prepare-android-release.py`, not committed generated native files.

## Verified historical baseline before this policy update
On 2026-11-27, the previous Play workflow succeeded for this package:
- Workflow run: https://github.com/baraagpt6-droid/hubaish-smart-guide./actions/runs/46016126053.
- Package: com.hubaish.guide.
- Track: Hubaish Closed Test.
- versionName: 1.0.401.
- versionCode: 413.
- Google Play API read-back reported status completed and confirmed Production versionCodes were unchanged.

That result is historical context only. Ordinary pushes default to creating a draft. The one-shot `.publish-418` action completed on 2026-11-28. The owner subsequently authorized the new 1.0.402 feature release through `.publish-419`; this marker is single-use by parent-commit comparison and must not become a general auto-publish policy.

## Maintenance files
- .github/workflows/google-play-closed-testing.yml — draft upload, read-back, separate manual approval.
- scripts/resolve-play-release.py — exact track selection, versionCode allocation, upload verification.
- scripts/promote-play-draft.py — exact-code promotion of one existing draft.
- scripts/retire-obsolete-play-draft.py — one-shot retirement of only the exact 417 draft before the clean 418 upload; fails closed unless 416 is the sole completed target-track release and Production remains empty. It does not access tester resources.
- fastlane/Fastfile — draft-only upload guard.
- scripts/verify-build.mjs — static project and Play policy checks.
- docs/google-play-setup.md — WIF and Google Play setup.
- .github/workflows/build-and-deploy.yml — Pages deployment; ignores docs-only and Play automation changes.
- .github/workflows/deploy-cloudflare-worker.yml — Cloudflare deployment/verification; ignores docs-only and Play automation changes.

## Durable change log
- 2026-11-28: Added evidence-led heritage knowledge records, 16 core landmark cards, academic and biography records, family and archive intake forms, the super-admin moderation queue, and an active local marketplace submission path. The Service Worker caches the new knowledge module, JSON, and branded archive image. New pushes remain preview-draft only.
- 2026-11-28: Hardened Cloudflare Worker request boundaries with streamed payload limits, hashed-IP bootstrap/login throttles, and sanitized 5xx responses. Verified live `/health` and `/setup/status` returned HTTP 200 with KV, GitHub content-read and session-secret checks passing. Added Hubaish-only 1919 biographies and completed locality/source metadata for the existing knowledge entries; lineage remains explicitly unverified where no family documents are supplied. Service-worker cache advanced to v4.1.1.
- 2026-11-27: Documented the exact repository, package, WIF provider, service account, signing-secret names, and Hubaish Closed Test track.
- 2026-11-27: Changed every future main push to draft-only preview.
- 2026-11-27: Added the separate publish_approved_release manual action and exact-track guardrails in resolver, Fastlane, and promoter.
- 2026-11-27: Added static build checks and prevented documentation-only changes from running Pages/Cloudflare deployments.
- 2026-11-28: Added one-shot versionCode 416 approval, exact-code promotion with fresh API read-back, and dynamic latest-active/latest-draft monitoring.
- 2026-11-28: Added a separately owner-authorized, single-use `.publish-418` path. It runs the full app build/Playwright/Gradle signing workflow, removes only obsolete draft 417 after the new signed 418 bundle is ready, uploads 418 as draft, promotes exact 418 to completed on Hubaish Closed Test, and verifies zero versioned drafts plus empty Production. The path never accesses `edits.testers` or modifies testers, other tracks, or Production.
- 2026-11-28: Added a separately owner-authorized, single-use `.publish-419` path for Hubaish 1.0.402. It requires 418 as the sole completed target-track release, zero versioned drafts, no in-progress rollout, and empty Production; it builds/signs 419, uploads as draft, promotes 419 to completed on the same Hubaish Closed Test track, and verifies zero drafts plus unchanged empty Production. It does not access testers or other tracks.

## Google Play status monitoring and app audit
- .github/workflows/play-status-monitor.yml supports manual dispatch, a daily 09:00 Asia/Kuala_Lumpur schedule (01:00 UTC), and a run after each Google Play Closed Testing workflow completes.
- scripts/monitor-play-status.py uses the fixed Hubaish WIF/OIDC configuration and Google Android Publisher API scope. It reads tracks/bundles only, discards its temporary inspection edit, and never updates, commits, promotes or deletes releases.
- Its Arabic Actions summary and JSON artifact dynamically report the latest active Hubaish Closed Test release and latest draft selected from versionCodes, draft count, non-target tracks with version codes, read-only Production state, and tester/store URL formats. Historical codes are not hardcoded.
- Important API limitation: Edits.tracks does not expose a separate Play policy-review queue or a closed-test tester email allow-list. A track status is not enough to independently assert that every tester can install.
- scripts/audit-runtime.mjs exercises the local app with Playwright at mobile, tablet and desktop widths; checks language switching, navigation, Service Worker activation, cached app shell, offline home rendering and browser errors; and calls the Worker health/setup endpoints read-only apart from its health endpoint's temporary KV self-test.
- The Google Play preview workflow runs this audit before AAB build/upload. Failure blocks the draft upload. Existing 413 is not modified and Production remains prohibited.

## Google Play checkpoints

Historical monitor snapshot on 2026-11-27:
- At that time, 413 was completed and 414 was draft on Hubaish Closed Test.
- This was a read-only historical snapshot. A legacy Closed testing record had no versionCode and was not changed.

Pre-approval live checkpoint — read-only monitor run 46038683976, attempt 2, checked at 2026-11-28T01:12:14Z:
- Latest active Hubaish Closed Test versionCode: 413, status completed.
- Latest draft on the exact target track: versionCode 416, status draft; one version-coded draft.
- No version-coded releases were reported on alternate tracks. The legacy Closed testing row was empty and untouched.
- Production versionCodes/statuses were empty in that snapshot.
- The API does not expose a separate policy-review queue state or tester allow-list.

Promotion attempt run 46093490012 on 2026-11-28:
- The one-shot path resolved to publish_approved_release and skipped every build, signing, bundle and upload step.
- Google Play rejected the first track update with HTTP 400 because the request contained two separate completed release records. The temporary edit was discarded before commit.
- Read-only monitor run 46093519311 confirmed the target track remained unchanged: 413 completed and 416 draft. Production remained empty; no new bundle was uploaded.

Second promotion attempt run 46093818831 on 2026-11-28:
- The one-shot approval path again skipped every build, signing, bundle and upload step.
- The API accepted the replacement-shaped update in the temporary edit, but commit returned HTTP 403 because versionCode 413 cannot be delivered once 416 is the higher compatible artifact.
- The temporary edit was discarded before commit. Read-only monitor run 46093863834 confirmed 413 remained completed and 416 remained draft; Production remained unchanged and no new bundle was uploaded.

Successful preview build run 46038091477:
- versionName 1.0.401, versionCode 416; AAB SHA-256 e994a8dc2661f42008d68bcd17627062c7710d1a46e33d81b43de9c7d19d22fa.
- AAB uploaded only as a draft on Hubaish Closed Test; read-back confirmed draft status and unchanged Production versionCodes.
- Runtime audit passed responsive widths with zero horizontal overflow, Service Worker cache v4.0.8, 19 cached assets, offline home and zero browser errors.
- Cloudflare Worker /health and /setup/status returned HTTP 200.


## Standing owner-submitted source integration rule
- For future owner-supplied photos, scans, biographies, family records and heritage facts, use the material as project intake without asking for the standing instruction again. Preserve provenance, owner/source attribution and evidence status, then prepare updates to project data, knowledge index, gallery/archive, search and local assistant within Hubaish District, Ibb Governorate only.
- Public disclosure still requires publication rights and relevant consent. Family and personal profiles remain private/unpublished until authorized consent is clear. Keep uncertain locations and claims labelled rather than promoted as facts.

## Live content and native Android speech
- Public endpoint `GET /api/live-content` reads the `live-content:published` snapshot from the existing Cloudflare `ADMINS` KV binding and uses GitHub live-content JSON for initial bootstrap. CMS writes update GitHub and KV; `github-cms.js` polls every 15 seconds while visible, stores the last copy in localStorage and retains offline fallback. Cloudflare KV is eventually consistent, so propagation is near-real-time rather than a guarantee of same-millisecond global delivery.
- Authenticated `/admin/quick-add` creates gallery photos, archived image scans, historical-figure/biography profiles, library works and author profiles, family cards and marketplace listings. Image scans receive bilingual watermarks before storage and archive images receive the in-app viewer watermark. Public family, biography, author and library records require the submitter's rights/consent assertion.
- Android microphone handling uses generated `HubaishSpeechBridge.java`, `SpeechRecognizer`, runtime `RECORD_AUDIO` permission and JS callbacks used by the main search and local assistant.

## 28 November 2026 — versionCode 420 release preparation
- Read-only Google Play monitor run 46126746005 showed only versionCode 418 completed on `Hubaish Closed Test`, zero versioned drafts on that track, highestSeenVersionCode 418 and empty Production. A legacy alternate `Closed testing` record without a versionCode remained untouched.
- Verify-only run 46125743554 failed during disposable Gradle AAB assembly because Maven Central returned HTTP 429 after four bounded retries. No AAB artifact was created and no Google Play upload or release write occurred. VersionCode 419 is unused.
- Version 1.0.403 targets versionCode 420, deliberately skipping unused 419. Resolver/promoter must re-check bundle history, target-track state, drafts, in-progress rollout and Production before any write.


- Main-branch static verifier alignment fix merged after the 1.0.403 rollout preparation. Keep the next build verification-only until the explicit one-shot `.publish-420` marker is added. Never use a regular preview draft while `release-version.txt` is 1.0.403, because the default resolver would select unused code 419 with the new version name.

 
## 28 November 2026 — cleanup of accidental 421 preview
- Google Play read-only monitor run 46152354276 found versionCode 420 / versionName 1.0.403 completed on Hubaish Closed Test, plus one unintended 421 draft. Production versionCodes remained empty.
- The previous preview workflow was cancelled at the Play upload step, but the Play API read-back established that its upload had in fact created draft 421. Use only the exact one-shot `.retire-421` marker and the guarded script to remove it, preserving completed 420.
- Cleanup must verify a fresh read-back, keep Production empty, and not access tester settings, tester allow-lists, opt-in state, any other track or the 14-day requirement.

 
## 28 November 2026 — 421 preview draft cleanup confirmed
- Canceled preview run 46151970957 nevertheless uploaded versionCode 421 as a draft on `Hubaish Closed Test`. Monitor run 46152354276 recorded completed 420 plus draft 421, with Production empty.
- Guarded cleanup run 46152855285 updated only the exact `Hubaish Closed Test` track, retaining completed 420. Its post-commit read-back validated the no-draft/420-only state; the workflow summary then failed on a Python tuple-unpacking typo.
- Independent read-only monitor run 46152895865 confirmed effectiveVersionCode 420, versionName 1.0.403, releaseStatus completed, draftReleaseCount 0 and Production versionCodes []. Tester settings and the 14-day requirement were not accessed or changed.
- The cleanup script is corrected and idempotent. The consumed `.retire-421` marker is removed from the repository.


## 28 November 2026 — Android WebView Cloudflare CORS fix
- Confirmed `www/github-cms.js` points to `https://hubaish-cms.baraagpt6.workers.dev`; no app-side or `www/` edit is required.
- Added the exact Android Capacitor WebView origin `https://localhost` alongside `capacitor://localhost` and the GitHub Pages origin in Worker CORS defaults and Wrangler `ALLOWED_ORIGIN`.
- The Worker deployment workflow now checks preflight and actual responses for `/health`, `/auth/login`, `/api/live-content`, and `/admin/quick-add` from all three exact origins. Login and QuickAdd checks use no credentials and cause no admin or login writes.
- This is a Worker-only repair for installed versionCode 420; it does not create a new Android release or change Google Play tracks.


## 28 November 2026 — version 1.0.404 / Google Play versionCode 422 completed
- PR #6 merged as `842b4fb40dd8d286c49f6879d306bd0cf5c3c7f2`. It added the cinematic Hubaish welcome screen, normalized Arabic instant search, voice query submission/navigation with the admin login preserved, categorized source-backed heritage cards, the live-content knowledge index, and a separate non-public geography review file. Android asset mirrors were synchronized and the splash/system-bar background was unified to `#081C15`.
- `npm run build`, Playwright runtime audit, Arabic/English Play listing graphics, all eight phone screenshots, and a disposable signed Release AAB passed in verify-only run 46162093306. A later post-release verify-only run 46162912389 also passed, including a second runtime audit and disposable AAB build.
- GitHub release `v1.0.404` was published by build run 46162434321. It contains `Daleel-Hubaish-v1.0.404.apk` and `Daleel-Hubaish-v1.0.404.aab`.
- The owner-authorized single-use `.publish-422` marker was added in commit `6c54cfffedd63e3bfb1298e3e939e87a3ccb8125`. The resolver selected `publish_422_release`; it required the sole completed target-track version 420, zero versioned drafts, highest bundle history 421, unused code 422, and empty Production. It built/signature-checked the AAB (SHA-256 `c1b2d4d6a172d1936425636c31fdc74c79364fde8598d78c2a4d2cdbc77c574c`), uploaded 422 as a draft, verified that draft, then promoted exact 422 to completed on the existing `Hubaish Closed Test` track. It skipped old 418/420 cleanup and promotion steps.
- Google Play workflow run 46162434283 ended with a failure only in the final redundant `--verify-upload` read because Google Play returned HTTP 503 while opening a read-only inspection edit. The promotion helper had already logged that 422 was completed and 420 was superseded. Independent read-only monitor runs 46162804532 and 46163233658 both confirmed `effectiveVersionCode=422`, `versionName=1.0.404`, `releaseStatus=completed`, `draftReleaseCount=0`, `Production.versionCodes=[]`, and no alternate tracks with version codes. The latest monitor checked at 2026-11-28T16:05:21Z.
- The separate legacy `Closed testing` track still has an empty, unversioned draft row; it was left untouched. No tester lists, tester opt-in state, alternate tracks, Production, or the closed-test 14-day requirement were accessed or changed.
- The consumed `.publish-422` marker was removed in commit `8a5a514bc62ec63368a26059d9ee13444fd1cf54`. Do not recreate it. Future pushes must not re-upload this release; any future one-shot release requires a newly authorized, higher unused versionCode and fresh read-only preflight.


## 29 November 2026 — 1.0.405 / versionCode 423 release candidate prepared
- Work started from main commit `e257adf6fa8716cba86e75f39792375287bed128`, following the verified `1.0.404` / code `422` release.
- Candidate target is `1.0.405`, `versionCode 423`, package `com.hubaish.guide`, track `Hubaish Closed Test` only. The existing Google Play status report from 2026-11-28T16:05:21Z recorded completed 422, zero versioned drafts and Production empty; this is historical, not a fresh pre-release check.
- Implemented the versioned cache key `hubaish-guide-v1.0.405-423`, Android native launch-duration zero and `#081C15` generated styles, post-`window.load` 1.8-second intro gate, generic Arabic search catalogue fallback, 15-minute live-feed local stale-while-revalidate cache and Worker cache headers.
- Added an exact one-shot `.publish-423` release path. Its resolver performs the live Google Play preflight before building and fails closed unless completed 422 is sole, versioned draft count is zero, bundle history ends at 422, 423 is unused, and Production is empty. The marker has not yet been added.
- Never change tester lists, closed-test settings or Production. Do not treat the old status report as current proof.


## 29 November 2026 — Playwright voice-assistant refinement
- Verify-only build and static verifier passed on commit `6a5aad5027740fe247872e5b80ef3169871adbce`.
- Runtime audit then passed splash/search steps and stopped at the voice-assistant school suggestion wait for `مدرسة الزواحي`. Added a direct normalized-record assertion, diagnostics on failure, and a fallback knowledge-index matcher for assistant action chips.
- Added explicit `data-build="423"` and `data-version-name="1.0.405"` attributes to the visible version labels. The next verification commit is `[verify-only] [pages-only]`: publish GitHub Pages and rerun Playwright without building a non-423 APK or writing to Google Play.


## 29 November 2026 — Playwright voice-assistant selector correction
- The second runtime audit confirmed direct knowledge search returns `مدرسة الزواحي`, and the assistant creates the corresponding action button. It also returned three suggestions; the school button was second.
- The failing test used `querySelector(...button)`, which examined only the first suggestion (`قلعة خدد`) and incorrectly timed out. Updated the test to search all assistant action buttons and click the exact school result. This was a test-selector defect, not a failure of voice transcription or knowledge search.


## 28 November 2026 — version 1.0.405 / Google Play versionCode 423 released
- The one-shot marker `.publish-423` was added by commit `c54b1585bc0ca2963b0f868a18c5cf626217a79a`, consumed by publish workflow run `46174624740`, then removed after verified completion.
- Release: app `com.hubaish.guide`, versionName `1.0.405`, versionCode `423`, exact Google Play track `Hubaish Closed Test`, status `completed`.
- Build/publish workflow run `46174624740` completed successfully. Pre-release source build and Playwright were successful, with responsive widths 360, 390, 768 and 1024 and zero horizontal overflow; generic `عزله` search showed all 22 Hubaish districts; voice query/school card suggestion, cinematic splash, SW activation/cache/offline tests passed. Play graphics and eight phone screenshots (Arabic/English) were validated. The signed AAB passed signature validation.
- The signed `release-out/hubaish-smart-guide.aab` SHA-256 is `6831602c7c62229d013412d8df1726d98464873b38e47fd12d551102b6969224`. The overall release artifact SHA-256 is `98fd2e41f3e922bbe76299bf919229796a4b39fd0ba6fd507eed3973db341e24`.
- Independent read-only monitor run `46175044254` checked at `2026-11-28T18:17:45+00:00` and confirmed `effectiveVersionCode=423`, active codes `[423]`, `latestActiveRelease.status=completed`, `latestActiveRelease.name=1.0.405`, `draftReleaseCount=0`, `Production.versionCodes=[]`, no alternate tracks with version codes, and `highestSeenVersionCode=423`.
- The alternate legacy `Closed testing` track still reports a `draft` row without a versionCode. It was deliberately left untouched; “zero drafts” above means zero versioned drafts on the exact Hubaish Closed Test track. No tester lists, tester opt-in, track settings, 14-day closed-test eligibility, other app or Production were touched.
- GitHub Pages deployment run `46174624707` completed successfully with the published build metadata. The general APK side-build was skipped intentionally; Google Play release workflow produced the signed AAB with code 423.
- Cloudflare Worker deployment and live health/KV/GitHub/session-secret checks succeeded in run `46173403761`, with follow-up production health run `46173466752`. Worker deployed the 15-minute edge cache policy for `/api/live-content`.
- Release marker `.publish-423` is consumed and removed. Do not recreate it. Production remains empty and prohibited.


## 29 November 2026 — 1.0.406 / Google Play versionCode 424 completed
- Repository: `baraagpt6-droid/hubaish-smart-guide.`, branch `main`; app package `com.hubaish.guide`.
- Release authorization commit: `73b06cb1fcfba1e13938962881b727c7d763ea08` added the exact one-shot `.publish-424` marker with content `424`.
- Google Play Closed Testing workflow run `46205622053` (run #124) completed successfully. It built and signed versionName `1.0.406`, versionCode `424`, uploaded the bundle and listing assets, promoted only `424` to `completed` on `Hubaish Closed Test`, and verified the committed result with a fresh Play API read-back.
- Signed AAB SHA-256: `2c839f40dedba245690770f628372c3443fbab7c062c0ec42758fec7cd3e39fe`.
- Independent read-only Google Play monitor run `46205986390` (run #104) completed successfully at `2026-11-29T00:21:42Z`. It reported effectiveVersionCode `424`, activeVersionCodes `[424]`, latest active release `1.0.406 / completed`, no target-track draft (`draftReleaseCount=0)), Production versionCodes `[]`, no alternate track with version codes, and highestSeenVersionCode `424`.
- The legacy alternate `Closed testing` track still has an empty unversioned draft row. Leave it untouched. It is not a versioned draft on `Hubaish Closed Test`.
- Production remained empty. The workflow did not access or modify tester lists, `edits.testers`, tester opt-in, closed-test settings, other tracks, or the separate app `دليلنا`. The API monitor cannot independently show tester allow-list state or a distinct policy-review queue.
- The consumed `.publish-424` marker is removed in the follow-up documentation/cleanup commit marked `[verify-only]`. Do not recreate or reuse it.
- `release-version.txt` is `1.0.406`; `www/sw.js` uses cache name `hubaish-guide-v1.0.406-424`. Source UI changes were already on `main`; the runtime audit passed in run #124 for More-tab isolation, four contribution modals, admin connectivity and refresh, responsive widths, and floating-assistant spacing.
- Android APK / GitHub Pages workflow run `46205622067` (run #489) completed successfully.
- Next release: require explicit authorization, a strictly higher unused versionCode, and a fresh read-only Play preflight. Never modify Production, tester lists, tester opt-in, the 14-day closed-testing requirement, other tracks, or another application.


## Mandatory tool boundary — 29 November 2026
- TinyFish and external browser automation are prohibited for this repository. Do not open Cloudflare dashboards, request manual sign-in, start an external browser session, or send payment links.
- Operate through GitHub API, GitHub Actions workflows/jobs/logs/artifacts, and the repository-owned Google Play API scripts only.
- Cloudflare's external GitHub App check output may provide only a build ID and dashboard URL. If GitHub API does not expose the root build message, record that limitation; never infer the failure cause and never use a browser as a workaround.
- Keep GitHub Pages as the PWA hosting path. The CMS Worker remains independently configured in cloudflare-worker/wrangler.toml and managed by .github/workflows/deploy-cloudflare-worker.yml. Do not introduce root Wrangler configuration or duplicate Worker deployment unless a verified repository change requires it.
- Treat external Cloudflare Workers Builds checks separately from GitHub Actions Pages builds and live Worker health checks.


## 29 November 2026 — 1.0.407 / Google Play versionCode 425 completed
- PR #8 merged into `main` as `a90febb77eb66508a1be0eafa0d7a21b84d2e34f`.
- PR verification / Playwright run `46214464594` succeeded. Viewports 360, 375, 390, 414, 600, 768, 820 and 1024 px recorded zero horizontal overflow; browser, console, request and HTTP error arrays were empty. Exact Shaba'a district-profile opening, 22-district assistant actions, the published four-stop heritage route, other assistant prompts, and cache `hubaish-guide-v1.0.407-425` passed. Worker health, setup status and service ping returned HTTP 200.
- Google Play Closed Testing workflow run `46214620589` completed successfully. It resolved the new one-shot `publish_425_release` marker, verified sole completed versionCode 424 on the exact target track, zero numbered target-track drafts, highest uploaded bundle 424, unused code 425, and empty Production. It built and signed version `1.0.407` / code `425`, verified its certificate against the existing upload key, uploaded only to `Hubaish Closed Test`, promoted exact 425 to `completed`, and read the final state back from Google Play API.
- Signed Play AAB SHA-256: `09b1e9ab1586f0c050a848e5cd0f0235101359b0d3a996c38a1e9413f8bd7718`.
- Independent Google Play Monitor run `46215011676`, checked at `2026-11-29T02:16:35Z`, confirmed effectiveVersionCode `425`, activeVersionCodes `[425]`, latest active release `completed`, `draftReleaseCount=0`, Production versionCodes `[]`, and highestSeenVersionCode `425`.
- GitHub Pages and Android artifact workflow run `46214620567` succeeded. The Pages build/upload/deploy completed successfully; the APK/AAB artifact workflow was a separate path from the Play Closed Test upload.
- The Cloudflare Workers Builds GitHub App continued to emit failed preview-build checks for `hubaish-smart-guide` and `hubaish-cms`. GitHub API and its bot comments exposed only build IDs and service names, not the underlying build error or account-side build configuration. The CMS failure also recurred on a docs-only commit. PR #8 did not change `cloudflare-worker/` or the dedicated Worker deployment workflow; the live Worker passed HTTP 200 health, setup and status checks with KV, GitHub read and session-secret checks healthy. The PWA is built and deployed by GitHub Pages from `./www`; the CMS Worker is configured independently at `cloudflare-worker/wrangler.toml`. Do not add a root Wrangler file or duplicate Worker as a speculative attempt to silence the external checks. The actual external Cloudflare build configuration remains unresolved because its diagnostic logs are not available through GitHub API.
- The `.publish-425` marker is consumed and must be removed in a verification-only follow-up commit. Never recreate or reuse it. Tester lists, tester opt-in, Closed Test configuration, alternate tracks, Production, and the separate app `دليلنا` remained untouched.


## 29 Nov 2026 — latest Hubaish release
Version 1.0.408 / Android versionCode 426 for package com.hubaish.guide is completed on Hubaish Closed Test. Google Play run 46224434507 succeeded after fresh preflight, signed AAB upload, exact promotion and fresh API read-back. SHA-256: 122df2031553e8dc0b5d33c3cb63eaf14ed927d6f10901d581511312a49b869c. No numbered drafts remain; Production is empty and unchanged. Android/Pages run 46224434494 succeeded. PR #9 merge: 092c69d6cdaad26606f087607da052ac1c747d32. Runtime verification: 46224246844; no browser, console, request or HTTP errors; responsive overflow zero through 1024px; offline cache hubaish-guide-v1.0.408-426 verified. The consumed .publish-426 marker is removed in a [verify-only] cleanup commit; never reuse it. Separate unresolved issue at that time: Worker /health was 200 but /setup/status returned 503 because ADMINS.list failed while KV basic operations passed; run 46224434557. The run's Wrangler deploy and workers.dev hostname-resolution steps did succeed, but /setup/status remained 503 afterward. The indexed-admin fix is separate and is tracked in PR #10; it has not been deployed from that feature branch. Use only GitHub/repository diagnostics.

## Cloudflare administrator-index hardening — 2026-11-29

- The Worker entry point is `cloudflare-worker/worker.js`; there is no `cloudflare-worker/src/index.js`. Wrangler points to `worker.js`.
- Administrator enumeration now uses the `admins:index` KV record via `ADMINS.get()`. The index is versioned and contains usernames only.
- A bounded cursor migration builds the index from existing `user:` keys. The migration does not rewrite administrator records, hashes, roles, session versions, or permissions.
- When KV listing fails, an incomplete index and short retry window prevent repeated list attempts. Fallback checks direct `user:<username>` and legacy `admin:<username>` reads for a validated active session and optional environment names (`ADMIN_USERNAME`, `SUPER_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_USERNAME`, `ADMIN_USERNAMES`). Unknown state fails closed: setup status remains HTTP 200 with `setupRequired: false`; first-admin POST returns HTTP 409 until the index is complete.
- Administrator create/edit/enable/disable/password-reset/delete paths synchronize the index. `/health` exposes `kvGetOk`, the last observed `kvListOk` (null before any migration attempt), and `adminIndexReady`; the health endpoint does not run `KV.list()`.
- Unit coverage lives in `cloudflare-worker/admin-index.test.mjs` and is invoked by `npm run build` through `scripts/verify-build.mjs`.
- The existing deploy workflow is `.github/workflows/deploy-cloudflare-worker.yml`. It deploys only on pushes to `main` when both `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are present; the token is a GitHub repository secret and the account ID may be a repository variable or secret.
- Google Play isolation was resolved in PR #10 by updating `.github/workflows/google-play-closed-testing.yml`: `.github/**`, `cloudflare-worker/**`, `scripts/**`, Markdown and `docs/**` are ignored by its push trigger; any other normal push defaults to `verify_only`, which does not authenticate to Google Play or mutate releases. Only a new supported `.publish-*` marker or an explicit manual dispatch can enter a Play mutation path.
- Current implementation branch: `fix/cloudflare-admin-index-2026-11-29`. It must not be described as merged or deployed until the PR, CI, and Cloudflare deployment are independently verified.
- Verified implementation commit: `7cba1444eef7fe19d1bee7559a26b94f7e9cdf82`. PR verification run `46227851468` completed successfully on this code head. All 7 Worker unit tests passed, including cursor pagination, legacy-key/environment fallback, active-session fallback, KV-list failure with and without a known administrator, account-index synchronization, and safe health diagnostics. `npm run build`, the no-list static assertions, Playwright runtime audit, and release identity checks all passed. Browser, console, and request failure arrays were empty. The run used deterministic setup-status fixture and read-only live checks for Worker health/connectivity/content; it did not deploy the PR Worker source.
- PR branch documentation was updated afterward only if the PR head hash changes; check the current head and newest run before reporting final CI state.
- Changed PR files: `.github/workflows/verify-pr-build.yml`, `AGENTS.md`, `PROJECT_MEMORY.md`, `cloudflare-worker/README.md`, `cloudflare-worker/admin-index.test.mjs`, `cloudflare-worker/worker.js`, and `scripts/verify-build.mjs`.
- No production KV data was accessed or mutated by the PR unit tests; all tests use an in-memory KV mock. No Cloudflare deploy occurred from this feature branch. No Google Play workflow ran on the PR branch.


## Google Play / Cloudflare workflow separation — 29 November 2026
- PR #10 updates the Google Play push trigger to ignore all paths changed by the Worker fix, including `.github/**`, `cloudflare-worker/**`, `scripts/**`, Markdown and `docs/**`.
- The automatic push default is now `verify_only`. No Google Cloud OIDC authentication or Google Play API read/write occurs in this mode; it only validates the app and may upload a disposable verification AAB to the GitHub Actions artifact store.
- The currently supported automatic release markers remain exact, new, single-use `.publish-418`, `.publish-420`, `.publish-422`, `.publish-423`, `.publish-424`, `.publish-425`, and `.publish-426`. The legacy `.retire-421` and `.promote-416*` files no longer trigger automatic Play operations.
- Manual dispatch remains explicit. It defaults to `verify_only`; draft, promotion, and 421 retirement require a deliberate selected mode.
- Cloudflare deployment remains isolated in `.github/workflows/deploy-cloudflare-worker.yml`, triggered on `main` pushes that change `cloudflare-worker/**` or its Cloudflare configuration scripts. It deploys only when `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` are configured, then performs live checks.
- PR #10 remains open until the workflow commit and Worker changes pass CI. No production administrator KV records were read or modified by tests. Do not mark the Worker deployed until the post-merge deployment workflow and live HTTP checks succeed.


## 29 November 2026 — PR #15 gallery/video moderation deployment
- PR #15 merged to `main` as `fc1b1ff42ccfdfe58c48b12c64ba684050d39037` with the merge message `[pages-only]`. It withdraws the unverified Marwaha wooden-inscription photo while preserving the Mosque landmark, adds visitor/admin photo-video gallery flows, fixes duplicate Facebook sharing, and adds indexed/degraded moderation queues.
- The Google Play workflow's automatic push trigger now has only `paths: ['.publish-*']`; manual `workflow_dispatch` choices were retained. This merge did not trigger the Google Play workflow. Release metadata remains versionName `1.0.408` / versionCode `426`; no Play draft, track, tester, or Production mutation was performed.
- PR verification run [46243701891](https://github.com/baraagpt6-droid/hubaish-smart-guide./actions/runs/46243701891) passed. Worker tests passed 15/15. Playwright passed responsive layouts for 360, 375, 390, 414, 600, 768, 820 and 1024 px with zero horizontal overflow and no browser, console, request, or HTTP errors.
- Cloudflare Worker deployment run [46243886045](https://github.com/baraagpt6-droid/hubaish-smart-guide./actions/runs/46243886045) succeeded; Wrangler reported deployed version ID `cdd4139a-1700-44ce-babd-5f58f127703e`. Production health run [46243931966](https://github.com/baraagpt6-droid/hubaish-smart-guide./actions/runs/46243931966) passed. `/health`, `/setup/status`, `/api/status`, and `/api/live-content` returned HTTP 200. Admin-index diagnostics still report the safe `KV_LIST_FAILED` degradation; health checks accepted this known safe state. Existing administrator records and permissions were not changed.
- GitHub Pages workflow [46244583617](https://github.com/baraagpt6-droid/hubaish-smart-guide./actions/runs/46244583617) completed successfully and published the site at `https://baraagpt6-droid.github.io/hubaish-smart-guide./`. Both `build-android` and `publish-release` were skipped by the `[pages-only]` commit marker. A preceding retry run [46244518959](https://github.com/baraagpt6-droid/hubaish-smart-guide./actions/runs/46244518959) was canceled after its Android job reached Gradle daemon startup; its artifact-upload step was skipped and no APK/AAB artifact was published. A subsequent `[pages-only]` run performed the successful website build/deploy.

- Follow-up Pages-only commits: bounded Ubuntu SVG renderer retries in `.github/workflows/build-and-deploy.yml` and added `www/.nojekyll` for static Pages hosting. Final Pages commit: `3e736d1edf78739aa8b6724254f5ded1f738e095`.


## Hubaish 1.0.409 / versionCode 427 release checkpoint — 29 November 2026
- The owner authorized one new Android App Bundle, versionName 1.0.409, versionCode 427, for package com.hubaish.guide on Hubaish Closed Test only.
- Preflight evidence came from read-only monitor run 46225597415 at 2026-11-29T04:37:08Z: 426 (1.0.408) was the sole completed active release; draftReleaseCount was 0; highestSeenVersionCode was 426; Production versionCodes were empty; no alternate track held version codes.
- That monitor found a separate legacy Closed testing track with an empty draft record and no versionCode. This record is out of scope and must remain untouched.
- Release guard design: newly-added .publish-427 with exact content 427; resolver requires zero versioned drafts, sole completed 426, no in-progress rollout, all uploaded bundle history ending at 426, 427 unused, release-version.txt equal to 1.0.409, and Production empty. Promoter accepts only one exact 427 draft replacing completed 426. Fresh post-commit API verification requires exactly one completed 427, no versioned drafts, and unchanged empty Production.
- CI passes PLAY_RELEASE_MODE=publish_427_release into Android preparation, which enforces generated Gradle versionName 1.0.409 and versionCode 427. The checked-in Android Gradle file is generated by npx cap add android in CI and is not a source-controlled file.
- The one-shot release must not inspect or modify tester lists, edits.testers, tester opt-in, the 14-day cohort settings, any other track, the legacy empty track, or Production.
- Remove .publish-427 only in a [verify-only] cleanup commit after Google Play read-back confirms completion. Cleanup remains verify-only and must not authenticate to or write Google Play.
- PR verification is isolated in .github/workflows/verify-pr.yml; Verify Build runs source checks and Playwright 360px–1024px checks responsive layouts, offline behavior, JS/network errors and the read-only Worker endpoints.


## Completed release — Hubaish 1.0.409 / versionCode 427 — 29 November 2026

- Final verification and one-shot marker cleanup completed 29 November 2026: commit `6d034c60fe7ad85bd5fcd137548a89b161419e08` removed `.publish-427`; GitHub Actions run `46247356163` completed successfully in `verify_only` mode. Google WIF authentication, Google Play discovery, upload, promotion, and read-back steps were skipped. The marker is absent from `main`.
- GitHub Pages run `46246858199` successfully built and deployed the updated web app from merge commit `a7f21dc40a0e6693e878bd68fc098574645df403`; the secondary `build-android` and `publish-release` jobs were skipped by the `[pages-only]` commit marker. `.github/workflows/build-and-deploy.yml` explicitly ignores `.publish-427`, so marker cleanup did not trigger a duplicate APK/Pages workflow.
- PR #16 merged as `a7f21dc40a0e6693e878bd68fc098574645df403`. Final-head checks on `6ed57479b7cc53e6495c2bc51217cc786459ac0e` passed: Verify Build / Playwright run `46246685133` and static/release-guard build run `46246685140`.
- Responsive audits covered 360, 375, 390, 414, 600, 768, 820, and 1024 px across five primary views; every measured horizontal overflow was `0px`. Browser, console, request, and HTTP error arrays were empty. Cleanup run `46247356163` repeated the audit and verified the active Service Worker cache key `hubaish-guide-v1.0.409-427`.
- The cleanup run produced only a disposable verify-only AAB artifact (`15303859004`); it is not the signed Play upload artifact. The published AAB hash remains `f8da7a29473e13d524e761534ce46660ec6db4c76ec232fa3a62baa6a41c24b5`.
- Google Play Closed Testing workflow run: 46246858192 (completed successfully).
- Package: com.hubaish.guide.
- Track: Hubaish Closed Test only.
- Active release: 1.0.409 / versionCode 427, status completed. VersionCode 426 is superseded on that track.
- Signed AAB SHA-256: f8da7a29473e13d524e761534ce46660ec6db4c76ec232fa3a62baa6a41c24b5.
- Independent read-only Play monitor: run 46247268884, checkedAt 2026-11-29T09:25:01+00:00. It confirmed activeVersionCodes [427], latestActiveRelease name 1.0.409/status completed/versionCodes [427], latestDraftRelease found=false, draftReleaseCount=0, highestSeenVersionCode=427, Production versionCodes=[], and alternateTracksWithVersionCodes=[].
- The separate legacy Closed testing track still has an empty draft row with no versionCode. It was not changed.
- The release did not read or modify tester memberships, edits.testers, opt-in configuration, 14-day closed-testing settings, other tracks, or Production.
- The one-shot .publish-427 authorization marker is being removed in a [verify-only] cleanup commit after the independent monitor confirmed completion. Verify-only cleanup must not authenticate to or write Google Play.


## Hubaish release checkpoint — 29 November 2026 — 1.0.410 / 428

- PR #17 merged to main as `b3613b324a55b3c97fe8911eee3191517c581942`. Post-release cleanup HEAD before this memory update: `96c6a7e604be1dc71e7b28e6cea03569db1af1bc`.
- Google Play release run `46254726478`: package `com.hubaish.guide`, track `Hubaish Closed Test`, `1.0.410`, versionCode `428`, status `completed`.
- Signed AAB SHA-256: `f2c9899727918145e1ad6284ec99993831025bce20f7d361eceb49a48a8daeb7`. Artifact ID `15307911710`, name `hubaish-play-closed-testing`, expiration 2026-12-29.
- Independent monitor run `46255116359` at `2026-11-29T11:02:49Z` confirmed active 428 completed, target-track `draftReleaseCount=0`, Production empty, and no alternate track version codes. The legacy `Closed testing` empty draft row without versionCodes remains untouched.
- Tester membership, opt-in, 14-day configuration, Production, alternate tracks and the separate Dalilna app were not accessed or modified.
- PR verification: run `46254285781` passed Verify Build and Playwright; run `46254285782` passed static/release guards and compiled the generated Android project with `:app:assembleDebug` (`BUILD SUCCESSFUL`). Playwright covered 360, 375, 390, 414, 600, 768, 820 and 1024 px; overflow was 0px and console/request error arrays were empty.
- Cloudflare Worker tests: 15/15 pass. Production deployment run `46254726430` and health verification run `46254779091` passed, including CORS and live HTTP 200 response from `/api/updates`.
- Pages/Android workflow run `46254726409` succeeded. Published URL: https://baraag6-droid.github.io/hubaish-smart-guide./
- Service Worker cache: `hubaish-guide-v1.0.410-428`.
- Cleanup run `46255375532` succeeded in `verify_only`; Google Play auth/discovery/upload/promotion/read-back were skipped. Marker `.publish-428` is absent from main (Contents API 404). Cleanup generated only a disposable verification AAB.
- Functional scope: withdrawn Marwaha inscription gallery card removed while the mosque text record remains; visitor/admin upload accepts image/video and bypasses Canvas for original MP4/WebM; Facebook card has one share control next to join; Worker approved-content feed `/api/updates`, app bell/unread panel, Android notification channel `تحديثات دليل حبيش`, `POST_NOTIFICATIONS`, native bridge, settings access and persisted 15-minute network JobScheduler are live.
- Cloudflare GitHub App PR build entries were red, but explicit production Worker deployment and production health workflows passed. The root cause of the separate App build checks was not established.
- No subsequent release is authorized. Require separate owner authorization and a new read-only Play preflight before any future version.


## Hubaish Android emergency repair and 1.0.411 release — 29 November 2026

- Owner authorized the Android startup crash repair and release 1.0.411 / versionCode 429 to Hubaish Closed Test only.
- PR #18 merged into main as 0ace29d462 after source, static, Playwright and Android emulator gates passed.
- The Android native generator defers JavaScript-interface registration until the Capacitor WebView exists. Native initialization operations and asynchronous UI callbacks have independent fail-safe exception handling. PendingIntent uses immutable flags, notification icons fall back to the app icon, and the JobService remains non-exported with BIND_JOB_SERVICE. AndroidX Core is pinned to 1.16.0 for the existing AGP 8.13.0 / compileSdk 36 project. Platform JobScheduler is used, so WorkManager is not added. No registerReceiver call is used.
- CI uses scripts/test-android-emulator.sh to install the generated APK, launch com.hubaish.guide, wait 10 seconds, verify PID, and reject AndroidRuntime fatal crashes. Android API 35 and API 34 both passed.
- PR Playwright, Build verification, generated Android Gradle assembleDebug, APK staging, and Cloudflare Worker unit suite (15/15) passed. The separate Cloudflare App preview/build checks were red and are not considered release gates or production Worker results.
- Read-only Google Play preflight run 46263830022 and independent Status Monitor run 46264651632 confirmed 428 completed, zero numbered drafts on Hubaish Closed Test, no numbered versions on alternate tracks, and empty Production. The legacy Closed testing draft with no versionCodes was left untouched.
- Verify-only run 46264281943 passed end-to-end, including a temporary signed AAB with SHA-256 d94f3858be10f51130f341810dc27863e56e5a490e6e0a17d698a977f2323d1d. This AAB is a verification artifact, not a Play upload.
- The final one-shot .publish-429 marker was newly added in commit 284060d4ae90f1ef28bd6b95b35f572890e4c20c after the concurrency reset. Google Play Closed Testing run 46266007709 completed successfully. It resolved mode publish_429_release and required sole completed 428, zero numbered drafts, bundle history ending at 428 and empty Production before any app build.
- Final signed AAB: versionName 1.0.411, versionCode 429, SHA-256 f3fab776d82d38b82693599b3abed6af262ec289ebab98a58aa434410a74145b. It was uploaded as a draft to Hubaish Closed Test, read back as valid, promoted to completed, and read back again as completed.
- Independent read-only Status Monitor run 46266513643 at 2026-11-29T13:15:56Z confirmed effectiveVersionCode 429, latestActiveRelease status completed, latestDraftRelease absent, draftReleaseCount 0, Production versionCodes empty, and no alternate track versionCodes. The legacy Closed testing draft without versionCodes remained untouched.
- Marker .publish-429 was deleted in commit 270c83e375f2852f3b56f09611a999f54193e405 with commit message [verify-only]. GitHub Contents API returned 404 for the marker on main. Post-cleanup Verify-only run 46266697675 completed successfully. It passed npm build, Playwright runtime audit, all listing/asset checks, generated Android project preparation, and built/uploaded only a disposable verification AAB artifact. Google Play authentication/discovery/upload/promotion were skipped.
- Do not modify tester membership, tester opt-in, 14-day eligibility settings, Production, alternate tracks, or the separate Dalilna application. No further release is authorized after 429 without separate explicit owner authorization and a fresh read-only Play preflight.

## Final delivery — Hubaish Smart Guide 1.0.412 / versionCode 430 (2026-11-29)
- PR #19 merged into main as `3bea1db5c8815a2756b0bc0c91fdb267aa88f250` at 14:46:37 UTC. Changes: eliminate the duplicate Facebook share action on the Home clone; dynamic Gallery visitor form accepts images and videos; MP4/WebM bypass image Canvas compression and are sent as original video bytes; Worker stores licence and author attribution through moderator approval and gallery publication; notification bell requests permission, exposes Android notification settings and adds manual /api/updates refresh; strict Playwright and Worker tests cover these cases.
- CI passed: run `46274000480` static/Android verification, Android API 35 and API 34 emulator launch checks, and Worker unit tests (15/15); run `46274000676` Verify Build and Playwright at 360–1024 px.
- Production deployment verification passed: GitHub Pages/Android workflow `46274690496`, Cloudflare production verification `46274690543`, Worker health `46274742330`.
- Read-only Google Play preflight `46274690511` confirmed the sole completed release was 429 on `Hubaish Closed Test`, zero numbered drafts, uploaded bundle history ending at 429, no versioned alternate tracks, and empty Production.
- Marker commit `493eb13b59f0ee7233325fae11c07ecd96139955` authorized the one-shot build. Play release run `46274930229` completed successfully: package `com.hubaish.guide`, versionName `1.0.412`, versionCode `430`, track `Hubaish Closed Test`, status `completed`. Previous completed 429 was superseded on that track. Signed AAB SHA-256: `b14f9acd297d51cd7cce032d0914b4ac49e8b3176591eb15d979c943cc698051`; artifact `15315499580`, 10,614,444 bytes.
- Fresh independent Play API read-back confirmed effectiveVersionCode 430, completed status, draftReleaseCount 0, Production versionCodes empty, and no alternate tracks with version codes.
- Commit `5510b15278ffac403e7b3133552526947cff6717` removed `.publish-430` with the `[verify-only]` marker-cleanup commit message. GitHub Contents API returned 404 for the marker.
- Post-cleanup verify-only run `46275534559` passed. It completed source/runtime checks, responsive Playwright audit, Play listing/screenshots, generated Android project and disposable signed Release AAB build/artifact upload. Google Play authentication/discovery/upload/promotion were skipped. Independent Status Monitor run `46275506661` also passed and reconfirmed effective 430, zero drafts, empty Production, and no alternate-track version codes.
- No tester-list, tester opt-in, 14-day testing eligibility, Production, alternate track, or Dalilna app configuration was changed. PR #18 AndroidX Core 1.16.0 and deferred WebView startup protections remain unchanged. No further release is authorized without explicit owner approval and a new read-only preflight.



## Hubaish District Atlas — PR #20 merged and Pages preview deployed (1 December 2026)

- PR: [#20 — Sourced Hubaish District factbook and atlas preview](https://github.com/baraagpt6-droid/hubaish-smart-guide./pull/20), branch `feat/hubaish-district-atlas-preview`.
- Tested PR head: `60009cc85299ba8319b1f7a659e76ab9e4179ed5`. Merged into `main` as `cfbb9b2cb29816b57e20a8ea34b9d9b6d2e24bd3` with the `[pages-only]` commit marker.
- Verification on the tested head passed:
  - Verify Build + Playwright run [46476195763](https://github.com/baraagpt6-droid/hubaish-smart-guide./actions/runs/46476195763).
  - Static build, release guard, generated Android compile and Android 15/API 35 + Android 14/API 34 emulator checks run [46476195769](https://github.com/baraagpt6-droid/hubaish-smart-guide./actions/runs/46476195769).
  - Playwright generated and uploaded the private atlas screenshot artifact. Runtime audit included Arabic search, district factbook sections, source register, responsive widths, browser/network errors and Service Worker/offline checks.
- GitHub Pages deployment run [46556095700](https://github.com/baraagpt6-droid/hubaish-smart-guide./actions/runs/46556095700) completed successfully on merge SHA `cfbb9b2c`. `build-website` and `deploy-website` succeeded. `build-android` and `publish-release` were skipped. Live preview: https://baraagpt6-droid.github.io/hubaish-smart-guide./
- The atlas adds source-backed figures, 17 sourced records, a provisional 22-name reference list, category tabs, Arabic search, source disclosure and error/loading/empty states. It intentionally does not fabricate boundaries, coordinates, live service status, phone numbers or business hours. Service Worker cache: `hubaish-guide-v1.0.412-430-atlas-preview`.
- App metadata remains `1.0.412` / versionCode `430`. PR #20 did not change app release metadata, signing, Cloudflare Worker, Play tracks, testers, the 14-day closed-testing settings, Production, or the separate Dalilna app.
- No `.publish-*` file was added or changed in PR #20. The Google Play workflow was not triggered for the merge; its push trigger is limited to `.publish-*` path changes. The existing root markers `.publish-418` and `.publish-420` were observed and left untouched. They are not new authorization. Do not add any marker or perform a future Play action without separate explicit owner authorization and a fresh read-only preflight.
- Next work is tracked in [#21 — Official administrative boundaries and OCHA GeoJSON](https://github.com/baraagpt6-droid/hubaish-smart-guide./issues/21) and [#22 — Services portal and community contributions with super-admin moderation](https://github.com/baraagpt6-droid/hubaish-smart-guide./issues/22). Both issues are open.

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

## Hubaish PR #24 — merged and deployed 5 December 2026

- PR #24 merged and closed. Merge commit: `dd642a66f9511ac28e548cd5fb97a3efa12f4528`. Final tested PR head: `5427acf025ce9c52ae5003c750a066dcec41bc76`.
- Delivered Home shortcut and jobs/health-discovery slice: 12 Home SVG shortcuts; six exclusive More tabs; employer and candidate forms; region/category filters; private-by-default contact; pending submissions hidden pending super-admin approval; internal nearby-health sheet; light/dark top-bar tokens; offline Service Worker assets.
- Final PR CI succeeded: 21 Worker tests, 30 UI regression tests, Playwright responsive/runtime/offline checks, Android 15 (API 35) and Android 14 (API 34) launches, and release guard.
- Pages run `47435464043` succeeded end-to-end. Public URL: https://baraag6-droid.github.io/hubaish-smart-guide./. The merge commit title included `[pages-only]`; the `build-android` and `publish-release` jobs were skipped.
- Cloudflare run `47435464010` succeeded end-to-end. Worker `hubaish-cms` deployed to https://hubaish-cms.baraag6.workers.dev. Live `/health`, `/setup/status`, API status, content and updates, services, marketplace, lost/found, jobs, job seekers, daily rates, bulletins and interaction routes passed. CORS passed for Pages, localhost and Capacitor origins; unauthenticated admin writes were rejected with HTTP 401.
- Release identity remains `1.0.412` / versionCode `430`. No `.publish-*` file was added or changed, no Play release was created, no Production or tester cohort was modified, and Dalilna was not touched.
- External Cloudflare PR Preview checks were separate from GitHub Actions and failed before deployment due to misconfigured triggers: `hubaish-cms` pointed at a nonexistent `hubaish-cms` root directory; `hubaish-smart-guide` ran `wrangler preview` without a preview-only `[previews]` block/KV binding. Production Worker deployment via GitHub Actions succeeded. Never expose production KV data to Preview; use an isolated preview namespace or correct the obsolete triggers deliberately.
- Scope boundary: PR #24 does not close the wider services and OCHA administrative-boundary follow-ups (issues #21 and #22). Unrelated Qibla, QR, currency-chart and GLightbox work is not claimed as part of this PR.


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


## 2026-12-06 — PR #26 merged: Hubaish digital library and source hub
- Merge commit: cf3799d77056f46f6b5ad34bba8bf39620e4fdd0 ([pages-only]).
- The reader in www/library.js organizes the existing knowledge catalogue into seven sections, supports Arabic-aware in-library search and adjustable typography, and hides its contents behind a privacy curtain when the app is hidden or loses focus. This is display concealment, not encryption or DRM.
- The library displays the 22 reference district names with an explicit pending-confirmation status. They are not certified Admin-3 boundaries.
- Four optimized WebP images live at www/assets/images/library/: book-memory-of-clouds, book-atlas-22, book-coffee-terraces and author-sadeq-alnahi. www/sw.js caches them; Capacitor sync generates the Android copy and scripts/verify-android-web-assets.py checks parity.
- The marketplace accepts book listings with sale/exchange mode, optional price/currency, private-by-default seller contact, and a local WhatsApp basket handoff.
- Worker cron runs every six hours (0 */6 * * *). Open-Meteo, Aladhan and Fawazahmed0 refresh independently; the Worker stores validated snapshots in the existing KV namespace and visitor endpoints return cache status rather than fetching providers in the browser. Exchange history values are YER per USD and YER per SAR.
- ReliefWeb Read/Search is implemented but remains disabled until RELIEFWEB_APPNAME contains a pre-approved name. The live production Worker settings were checked after PR #26 and currently have no RELIEFWEB_APPNAME binding, so the feed is inactive. Do not assume hubaish-smart-guide has approval. ReliefWeb requires approval for every request: https://apidoc.reliefweb.int/.
- CI passed the build/source and release checks, Worker tests, 360–1024px Playwright, generated Android asset parity, debug APK compilation, Android 15/API 35 and Android 14/API 34 emulator launches, and the full runtime audit.
- Release protection remained unchanged: release-version.txt = 1.0.412, app versionCode 430. No .publish-* marker was added or changed. The merge commit contains [pages-only], which skips Android APK/AAB and GitHub release jobs; no Google Play upload, track/tester/Production mutation or Dalilna change was performed.

## 2026-12-06 — PR #27 and PR #28 completion

- PR #27 (`feat/expose-digital-library-and-ux-polish`) merged as `a313670ddf12e99c5012abbcccc6da7e2002bec3`. The digital library entry points, reader, official book shelf, sale/exchange book flow and related UX checks were integrated. The Playwright check now accounts for lazy-loaded cover images before checking their intrinsic dimensions.
- PR #27 shipped the site to GitHub Pages and deployed `hubaish-cms` to Cloudflare Worker Production; deployment and Worker health checks passed. The Android job in the Pages workflow failed before Gradle because its job lacked the OCHA Admin-2 GeoJSON export step. The GitHub Release/publish job was skipped; no Android bundle was uploaded to Google Play.
- PR #28 (`ci: generate OCHA boundary before Android build validation`) merged as `52d1f9e3d5348e1e6751915faa9535011594dc2e` using `[pages-only]`. It fixes the Android boundary export order, applies the free Google Maven Central mirror, makes emulator installation resilient to Package Manager startup failures, scopes fatal crash detection to `com.hubaish.guide`, and avoids running duplicate Android emulator matrices in parallel.
- PR #28 final verification passed on head `9aa1516193ce1ae9a3135b299bf7cdf33123c0f3`: run `47585478401` completed all 29 steps successfully. Android 15/API 35 and Android 14/API 34 both launched the debug app successfully. Run `47585478430` passed Verify Build (13/13) and Playwright 360px–1024px (16/16). The final runtime audit and release identity check passed.
- PR #28 changed only CI/workflow/test files. All changed paths are excluded from the deployment workflow triggers, and its `[pages-only]` merge guard ensures it does not trigger Android APK/AAB publication or a GitHub Release. No subsequent Pages or Cloudflare deployment was triggered by PR #28.
- Google Play protection remains unchanged: `release-version.txt = 1.0.412`, `versionCode = 430`, `.publish-418` and `.publish-420` are unchanged, and `.publish-430` is absent. No Google Play upload, track/tester/Production mutation or Dalilna change occurred. Note separately that Cloudflare Worker Production was deployed successfully during PR #27; that is not Google Play Production.


## 2026-12-06 — Smart Win-Win direct requests and ambassador hub (PR #29)

- Feature branch: feat/smart-win-win-hub-hubaish; pull request: #29, titled "feat: add direct requests, Hubaish ambassadors and gold partner hub".
- The community hub is integrated into Services and Jobs and has a Home shortcut. The three panes cover direct requests, submit request/profession shortcuts, and ambassadors/gold partner intake. Unified search and Hubaish assistant hooks reuse the same request index. Library book delivery is categorized as book.
- UI assets: www/smart-win-win-hub.js and www/smart-win-win-hub.css; byte-identical mirrors: www/assets/smart-win-win-hub.js and www/assets/smart-win-win-hub.css. The PWA shell caches both. The Android workflow generates Capacitor assets, then checks them with scripts/verify-android-web-assets.py.
- Worker implementation uses the existing ADMINS KV binding. Direct request, report, wallet, daily reward, pinning, and gold partner endpoints are implemented. Contact publication requires explicit owner consent. Direct requests are restricted to the 22 reference locality values, rate-limited, validated against unsafe markup/links, deduplicated by client request ID, and expire after 30 days.
- Daily reward is one free point per wallet per 24 hours with an IP rate limit. Five free points can pin one request for 24 hours. Points are not sold and WhatsApp contact details are not gated behind points.
- Gold partner requests are private under gold-partner: and require only the super administrator role to review or update. ADMIN_WHATSAPP is optional; the application falls back to the private form when it is unset. The UI displays no fabricated package price.
- Direct-request reports are indexed in the existing community-report review queue. The super-admin UI now includes gold partner request review and status updates.
- Regression coverage includes Worker tests and Playwright in dark/light modes. deploy-cloudflare-worker.yml now includes post-deploy read-only schema and CORS checks for direct requests, wallet, gold partner configuration, malformed-write rejection, and super-admin-only gold review.
- Latest branch head before this documentation update: 757b9b04e24285067a89bc15a1482f98b7e4bb16. The PR verification workflows were running; do not mark deployment or merge complete until their final results are green.
- Protected release identity remains 1.0.412 / versionCode 430. Existing .publish-418 and .publish-420 markers remain unchanged. Do not add any .publish-* marker, create a Google Play release, change Production/testers/Closed Test timing, or alter the separate application.
- Merge requirement: use [pages-only] so the Pages site can publish while Android APK/AAB and GitHub Release jobs are skipped. The Cloudflare Worker is deployed only by its Worker-specific workflow.


## 2026-12-06 — Smart Win-Win hub final merge and deployment

- PR #29, feat: add direct requests, Hubaish ambassadors and gold partner hub, was merged into main with [pages-only] using a merge commit. Merge commit: 54ff850a2812ccd8c1a6150c6b04d244c9e9eccd.
- GitHub Pages deployment run 47655104075 completed successfully. The website build and deployment succeeded. The release guard skipped the Android build and release-publish jobs.
- Pages deployment URL from the successful deployment job: https://baraagpt6-droid.github.io/hubaish-smart-guide./
- Cloudflare Worker deployment and live verification run 47655103996 completed successfully. The hubaish-cms Worker was deployed with the existing ADMINS binding at https://hubaish-cms.baraagpt6.workers.dev. /health, /setup/status and /api/status each returned HTTP 200. Additional live checks passed for the direct-requests feed, direct-wallet read, gold-partner config, malformed direct/gold intake rejection (400), unauthorized gold-partner admin read rejection (401), and exact-origin CORS for localhost, Capacitor, and GitHub Pages. No wildcard CORS was enabled.
- The final PR head b5f06f5f30a2bf7e66352b0228abba78eab38082 passed 40 Worker unit tests, 53 UI regression tests, Playwright scenarios for direct requests, filters, Fuse search, daily point rewards, ambassador sharing, five-point pinning, and private gold-package intake in both dark/light themes. The APK compiled; Android 15 and Android 14 emulators both launched the APK and passed logcat checks. Runtime navigation, responsive, offline-cache and live Worker audit passed.
- Protected release remains 1.0.412 / versionCode 430. Root markers remain .publish-418 and .publish-420; no new .publish marker was added. No Play release was created and Production/tester/cohort state was not modified.
- Production Worker API base used by the portal: https://hubaish-cms.baraagpt6.workers.dev. ADMIN_WHATSAPP is optional; if it is not configured, the private in-app gold-partner intake form remains available.


## 2026-12-06 — Smart UX polish and Admin Hub implementation

- Work branch: `feat/smart-ux-polish-and-admin-hub`.
- Scope: reorganize the services portal into four sub-tabs; group prayer, qibla, weather and exchange tools; convert the 12 service shortcuts to horizontal pills; add form drawers and animated transitions; paginate library reader records by six; make the privacy curtain manual; add paper-copy request prefill; group the admin console into four tabs; improve the ambassador invite and Arabic social preview metadata.
- Added `www/ux-polish.js` and `www/ux-polish.css` with byte-identical copies under `www/assets/`. Service Worker cache identity is `hubaish-guide-v1.0.412-430-smart-ux-admin-hub-edge-to-edge`.
- Added a super-admin-only Worker API at `/admin/direct-requests` for listing, 24-hour pin/unpin and deletion. Every mutation is audited. The Worker test asserts that these admin actions leave user points unchanged.
- Added Playwright coverage for service tabs, drawers, daily-tool tabs, currency presets, library paging, manual privacy, paper-copy requests, invite copy, and admin counters in dark/light themes.
- Capacitor Android output is generated and ignored by Git. The verification workflow syncs the canonical `www/` sources and checks the generated Android bundle with `scripts/verify-android-web-assets.py`.
- Release guard remains `1.0.412 / versionCode 430`. No new `.publish-*` file or Play Store action was created. No production deployment has been initiated in this implementation step.
- Status at this revision: source changes prepared on the feature branch; PR CI and live Worker deployment have not yet been run.


## PR #30 — merged and deployed 2026-12-06

- PR #30 merged into `main`: https://github.com/baraagpt6-droid/hubaish-smart-guide./pull/30.
- Tested PR head: `480d45696c4f02f4815e44c5f1572e1bee3beabb`. Merge commit: `768154bb5ca2f7977da2788e6fb27142882ac5d8`.
- Exact merge commit title: `feat: smart UX polish and Admin Hub [pages-only]`.
- Final PR verification passed: `Verify Hubaish Pull Request #530` run `47678535398` and `Hubaish PR Verification #450` run `47678535332`. The completed checks include Verify Build, Playwright scenarios in dark and light themes, responsive/offline/Worker runtime audit, Android 15 (API 35) and Android 14 (API 34) emulator launches with logcat inspection, and staged release identity verification.
- GitHub Pages deployment run `47679315955` completed successfully. `build-website` and `deploy-website` succeeded. `build-android` and `publish-release` were skipped by the `[pages-only]` merge guard. Live site: https://baraagpt6-droid.github.io/hubaish-smart-guide./index.html. The live page title is “دليل حبيش الذكي — الموسوعة الشاملة والخدمات المباشرة لمديرية حبيش” and the visible app identity is `v1.0.412 • Build 430`.
- Cloudflare Worker deployment and Production verification run `47679315839` completed successfully. It deployed `hubaish-cms`, resolved the active `workers.dev` hostname, and passed live Worker checks. `/health` returned HTTP 200 with `status=healthy`, KV, GitHub content-read, session-secret, and administrator-index checks healthy. `/api/status` returned HTTP 200 with `status=connected`. Live verification timestamp: `2026-12-06T17:29:53Z`.
- Release identity remains `release-version.txt = 1.0.412` / `versionCode = 430`. No new `.publish-*` marker was included in PR #30. No Google Play upload, Production change, tester/cohort change, or Closed Testing schedule change was performed.
- The merge was website/Worker scope only. Android APK/AAB compilation for store publication and GitHub Release publishing were not run by this merge. Do not infer a Play Store release from the successful Pages/Worker deployments.


## 2026-12-07 — PR #31 merged: unified theme, Yemen FX, Hubaish weather and search

- PR: https://github.com/baraagpt6-droid/hubaish-smart-guide./pull/31. Tested head `0ac13efbb2e60d41826be761d80e1ae58c8bbc1a`; merge commit `7a530e1b84e9d71d6977016736fed8fa0904de5f`. Merge commit title exactly: `feat: live Sanaa & Aden FX rates, Hubaish weather, search and theme contrast [pages-only]`.
- Final CI run `47694372823` completed with conclusion `success`. The `Verify Build` job and `Playwright 360px–1024px` job both passed. The Playwright job ran the mobile/tablet/offline/live Worker runtime audit and the smart win-win portal scenarios in dark and light themes.
- GitHub Pages run `47694722548` completed successfully. `build-website` and `deploy-website` succeeded. The `build-android` and `publish-release` jobs were skipped as required by the `[pages-only]` title guard. Live site: https://baraagpt6-droid.github.io/hubaish-smart-guide./index.html. A live page fetch returned the expected Arabic title “دليل حبيش الذكي — الموسوعة الشاملة والخدمات المباشرة لمديرية حبيش”.
- Cloudflare Worker run `47694722517` completed successfully. Wrangler reported `Deployed hubaish-cms triggers`, and the workflow resolved the active endpoint to https://hubaish-cms.baraagpt6.workers.dev. Its production verifier received HTTP 200 from `/setup/status` and `/health`; `/health` returned `ok=true`, `status=healthy`, `kvGetOk=true`, `kvListOk=true`, `adminIndexReady=true`, plus healthy GitHub content-read and session-secret checks.
- A live read of `/api/rates` returned a valid JSON document containing both market objects. Sanaa/Ibb returned USD buy/sell 530/533 and SAR buy/sell 139.5/140.2; Aden returned USD 1568/1579 and SAR 410/413. Important: the response explicitly returned `fallback=true`, `status=fallback`, source “الريال اليمني اليوم”, and snapshot timestamp `2026-12-06T19:30:22+03:00`. This confirms the route responds, but not that the upstream market source refreshed successfully. Do not label this payload “live rates” until `fallback=false` and a fresh source timestamp are observed.
- Release guard remained intact: `release-version.txt = 1.0.412`, Android `versionCode = 430`; the PR changed no version file and no `.publish-*` file. Existing root markers `.publish-418` and `.publish-420` remained untouched. No Google Play release/upload, Production track mutation, tester/cohort update, Closed Testing timer reset, or privacy-policy change occurred. The Pages workflow skipped both Android build and Play publish jobs because the merge commit carries `[pages-only]`.
- Final scope: web and Worker functionality merged; GitHub Pages deployment and Cloudflare Worker deployment succeeded. The market-rate API is available but currently serves the guarded fallback snapshot. A future refresh/deployment observation is required before claiming the upstream Yemen market-rate integration is delivering a fresh live snapshot.

## PR #31 — unified theme, local FX, weather, and search (merged 2026-12-06)

- PR #31: https://github.com/baraagpt6-droid/hubaish-smart-guide./pull/31.
- Tested head: `0ac13efbb2e60d41826be761d80e1ae58c8bbc1a`.
- Merge commit: `7a530e1b84e9d71d6977016736fed8fa0904de5f`.
- Exact merge title: `feat: live Sanaa & Aden FX rates, Hubaish weather, search and theme contrast [pages-only]`.
- Verification run `47694372823` succeeded: Verify Build, Playwright responsive/offline/Worker runtime audit, and Smart Win-Win portal scenarios in dark and light themes.
- Deployment: GitHub Pages run `47694722548` succeeded; Cloudflare production verification run `47694722517` succeeded and deployed `hubaish-cms`.
- Local FX API: `GET /api/rates` returned HTTP 200 with correct GitHub Pages-origin CORS, both Sanaa/Ibb and Aden market objects, and positive USD/SAR buy/sell values. At smoke run `47695159615`, the API reported `fallback=true` / `status=fallback` because KV key `external:yemen-market-rates:v1` was absent. Worker Cron is `0 */6 * * *`. These prices are fallback data until a scheduled refresh stores a validated source snapshot and the API returns `fallback=false`. Commodity history uses `DATA_WORKER + '/api/daily-rates'`, not a relative GitHub Pages API path.
- Weather API: `GET /api/weather` uses the Hubaish Open-Meteo snapshot, with Yemen sunrise/sunset wall-clock times preserved on devices in different time zones.
- UX: theme contrast follows light/dark mode; services and admin navigation use responsive four-section layouts; global search and favorites remain available; Playwright covers responsive/offline/runtime and contribution flows.
- Release protection: `1.0.412 / versionCode 430` remains unchanged. No new `.publish-*` marker was added; `.publish-418` and `.publish-420` pre-date PR #31. No Play Store Production deployment, tester/cohort changes, Closed Test changes, or privacy-policy edits were made.
- The Pages and Cloudflare deployments do not imply an Android store release. The merge commit's `[pages-only]` marker skipped `build-android` and `publish-release`.

## 2026-12-07 — Dual-device workspace, signing vault and Play freeze status

### Owner-enforced Play freeze
- The owner has imposed a no-write freeze for Google Play throughout the current 14-consecutive-day Closed testing period.
- Protected app identity remains com.hubaish.guide, versionName 1.0.412, versionCode 430. Do not upload APK/AAB files, create/promote releases or drafts, change Console settings, modify tester or opt-in state, change tracks, or modify Production.
- Google Play access is read-only for the elapsed-day counter and tester/cohort visibility. Historical .publish-* markers do not authorize an action. Do not invoke Play mutation workflows or add markers.
- Once the Console confirms 14 consecutive qualifying days, review all accumulated work with the owner. A subsequent release requires a separate explicit owner approval.
- Counter report as of 2026-12-07 (Asia/Kuala_Lumpur): NOT VERIFIED. The Play Console tab reached the Google sign-in page and this session did not have an authenticated Google account. Therefore elapsed days, remaining days, eligible tester count, active tester count, outstanding conditions, and estimated eligibility date were not read and must remain unknown. Do not calculate them from release dates. No Play action was taken in this setup session.

### BARAA local environment
- Authorized computer: BARAA, Windows 10.0.26300, x64, 12th Gen Intel Core i7-12650H, 16 logical CPUs, 16 GB RAM.
- Created and allowed C:\Projects through the supported BCD folder-allowlist command.
- Installed Git for Windows 2.56.1.windows.2 and GitHub CLI 2.106.1 using WinGet. Node.js and npm were already installed; Node runtime reported by the project shell: v24.12.0.
- Cloned the exact repository baraagpt6-droid/hubaish-smart-guide. (note final dot in GitHub slug) from main to C:\Projects\hubaish-smart-guide. Local clone was on branch main, starting HEAD b3485545e21c08756980fa67d0d304fc45828f3f.
- npm install completed successfully: 153 packages added and 154 packages audited. It generated an untracked local package-lock.json; do not commit it without reviewing whether the project should begin tracking a lockfile.
- npm audit reported one high-severity transitive vulnerability in tar (affected range <=8.0.1, fix available). No automatic dependency upgrade was applied; inspect the dependency path and proposed fix before changing versions.
- Initial npm run build stopped because the generated www/data/hubaish-boundaries.geojson was absent. This asset is created by the repository's official scripts/export-hubaish-boundary.py using the OCHA Yemen/HDX source, after installing shapely==2.0.7 under Python 3.12. Do not invent or hand-edit boundary geometry. Python 3.12 setup was initiated to reproduce the documented CI generation step; verify installation and run the official exporter before retrying the build.
- GitHub CLI device authentication was started with gh auth login --web; it remains pending until the owner signs in and approves the official GitHub device flow. GitHub connector access is separate and currently has repository admin/push permission.
- Created C:\Projects\_Keys_Vault\GooglePlay\ outside the Git working tree. NTFS permissions allow only the current BARAA user, SYSTEM, and Administrators. This is an ACL-restricted local folder, not an encrypted vault. No keystore or secret was copied into it during setup.
- Created the desktop sync batch file at C:\Users\baraa\OneDrive\Desktop\مزامنة دليل حبيش.bat. It checks that the current branch is main and runs git pull --ff-only origin main; it does not push or contact Google Play.
- Added the project setup rules and freeze policy to AGENTS.md; keep this file aligned with the matching owner directive at the top of AGENTS.md.

### Additional local setup verification — 2026-12-07
- Python 3.12.10 was installed successfully and Shapely 2.0.7 plus NumPy 2.5.5 were installed under it.
- The official OCHA exporter completed successfully with UTF-8 console output. It created a 131,421-byte local www/data/hubaish-boundaries.geojson containing six original Admin-2 features: Hubaish YE1108 and five directly adjoining areas. Target name and code were read from the source as Hobeish / YE1108. No hand-edited geometry was used.
- The first export invocation wrote the GeoJSON but returned an error while printing Arabic metadata under Windows CP1252. Re-running with PYTHONIOENCODING=utf-8 completed with exit code 0.
- After generating the OCHA boundary, npm run build progressed to the next required artifact and stopped because www/icons/apple-touch-icon.png was absent. The repository's official scripts/generate-icons.py requires CairoSVG plus its native Cairo runtime. CairoSVG/Pillow are installed in the existing Python 3.13 environment, but cairocffi cannot locate a Cairo DLL on this Windows installation. No alternate or hand-crafted icons were committed and the build remains unverified.
- The desktop helper was tested end-to-end. Its first test found that the pre-existing Explorer environment did not yet include Git in PATH. The helper was updated to locate C:\Program Files\Git\cmd\git.exe directly, check the active branch without overwriting Git environment variables, and perform a fast-forward-only pull. A repeat test succeeded and advanced local main from ef815f9 to 0344d51 with no conflict.
- Added ignore rules for generated OCHA boundary and icon/splash outputs so they are not accidentally staged from local validation runs.
- Current local-only untracked files at last inspection: package-lock.json generated by npm install and www/data/hubaish-boundaries.geojson generated by the official exporter. Neither was committed. Review the lockfile before deciding whether the repository should track one.
- npm audit still reports one high-severity transitive tar vulnerability with a fix available. No dependency changes were applied.
- GitHub CLI web-device authorization is still pending owner action. Google Play Console also still displays Google sign-in, so the 14-day counter and tester/cohort status remain unverified. No Google Play API/Console write was made.

## 2026-12-07 — Google account confirmation, Play Console access and local signing-key inventory

### Account identity supplied by owner
- Google account email supplied by the owner for this workflow: Baraa***@gmail.com.
- Google Play developer account name supplied by the owner: SN Technology AI.
- These identifiers were recorded as owner-supplied, not independently verified in Play Console, because the Console sign-in flow did not reach the authenticated developer dashboard.

### 14-day Closed testing counter — read-only status
- Protected app: com.hubaish.guide, versionName 1.0.412, versionCode 430. The no-write freeze remains in force.
- On 2026-12-07 (Asia/Kuala_Lumpur), Play Console navigation returned to the Google Accounts sign-in page. Submitting the owner-supplied email resulted in Google's "Couldn't sign you in" page. No authenticated Console session or SN Technology AI developer account selector was reached.
- Therefore elapsed qualifying days, remaining days, projected Production-access eligibility date, registered testers, active testers, and outstanding Production-access conditions are all NOT VERIFIED. Do not infer the timer start from the release/upload date or fabricate a projected date.
- No Play Console/API write occurred. No APK/AAB was uploaded; no draft/release was created or promoted; no tester, opt-in, Closed testing, track, Production, or Console setting was changed. Keep 1.0.412 / 430 frozen until 14 consecutive days are confirmed and the owner separately authorizes any future store action.

### GitHub CLI authentication
- GitHub CLI is installed, but `gh auth status` still reports no authenticated GitHub host.
- A new official `gh auth login --web` device flow was started on BARAA. The current one-time device code was issued in the active local process; the browser did not have a signed-in GitHub account. Attempting Continue with Google using the owner-supplied Google account returned Google's "Couldn't sign you in" page. No GitHub CLI credential was established.
- Owner must sign into the correct GitHub account in a trusted browser and approve the active device flow at https://github.com/login/device. Do not store the one-time code or GitHub token in project files.

### Signing material inventory and vault copy
- The search covered the project workspace and user folders Music, Documents, Downloads, Desktop, OneDrive, and `.android`, excluding common dependency/build caches. No app-specific `.jks` or `.keystore` upload key was found in those scanned paths.
- One Android debug keystore was found at `C:\\Users\\baraa\\.android\\debug.keystore`. A verified copy was placed at `C:\\Projects\\_Keys_Vault\\GooglePlay\\Debug\\debug.keystore`; the original remains in place. The copy and original matched in byte length and SHA-256 at verification.
- This is the Android debug keystore only. It is not confirmed as the Play upload keystore and must never be substituted for the existing Play upload key.
- The other extension matches were Flutter SDK CA bundles and test certificates, not Hubaish app signing keys; they were not copied.
- The separate AppData/Android SDK and Gradle cache scan was started but stopped after it stalled before returning findings. Consequently, the inventory is not a certified exhaustive scan of every Windows profile/system folder. Do not claim an upload key was located or backed up until the true upload JKS is identified.
- Vault remains at `C:\\Projects\\_Keys_Vault\\GooglePlay\\` with restrictive NTFS ACL inheritance from the protected parent. No secret/password was written to the repository or documentation.



## 2026-12-07 — Verified Play eligibility, local account record, and transparency policy

### Account identity observations
- Historical record only: an earlier Google Play Console account-chooser observation was made in Microsoft Edge. This is not approval to use Edge in future work. The mandatory Chrome-first / Brave-fallback / Edge-prohibited policy below supersedes this historical browser detail. The account email is masked in this public project memory as Baraa***@gmail.com.
- The live Console developer-account chooser showed developer account SNTECHNOLOGYAI. The account ID visible in the Console URL and account home was 5265530741505620075.
- The live app dashboard showed the app title دليل حبيش الذكي, package com.hubaish.guide, and Play Console app ID 4972862869830225328.
- The connected GitHub profile returned nickname baraagpt6-droid. The owner typed baraag6-droid in the request; that spelling does not match the verified GitHub profile. Use baraagpt6-droid as the verified username.
- The GitHub connector profile email matched the Google account email. Do not copy the full address into any public project file.

### Local account metadata vault
- Created C:\Projects\_Keys_Vault\GooglePlay\account_info.txt on BARAA, outside the Git working tree. The file contains 12 lines (721 bytes) with the account email, developer account name and ID, verified GitHub username, repository namespace, app package, and Play app ID.
- The file ACL was checked after creation. Access is inherited and limited to BARAA\baraa, NT AUTHORITY\SYSTEM, and BUILTIN\Administrators, each with FullControl.
- The folder/file ACL is access control, not encryption. The file contains no passwords, access tokens, one-time device codes, or private keys.
- The verified Play upload JKS is still not located. The previously copied Debug\debug.keystore remains only an Android debug key and must not be treated as the Play upload key.

### 14-day Closed testing eligibility — read-only Console observation
- Observation date/time on BARAA: 2026-12-07 05:08:58, UTC+08:00 (Windows time-zone ID: Singapore Standard Time).
- The visible Console was explicitly switched from the separate Dalilna app (ye.dalilna.app) to Hubaish Smart Guide (com.hubaish.guide) before reading the eligibility card. No Dalilna data was used for this report.
- In the Hubaish app dashboard's Apply for production eligibility card, the following prerequisites were visibly marked complete: publish a closed-testing release; have at least 12 testers opted in.
- The remaining prerequisite was visibly stated as running the closed test with at least 12 testers for at least 14 days. The exact displayed status was: “12 testers have currently been opted in for 9 days continuously”.
- Therefore the Console showed 9 of 14 continuous days completed and 5 days remaining at observation time, provided the same 12-testers eligibility is maintained without interruption. The projected threshold date is approximately 2026-12-12; this is an estimate from the displayed whole-day counter, not a guaranteed unlock timestamp. Recheck the Console on or after that date.
- The captured eligibility card confirmed 12 currently opted-in testers. It did not expose a separate daily-active tester metric; do not relabel the opted-in figure as daily-active users or infer an additional active count.
- No other outstanding prerequisite was visible in the captured eligibility section. Conditions outside that captured card remain unverified.
- The Console dashboard continued to show Production as Inactive. This observation was read-only.

### Google Play no-write guarantee
- Protected app identity remains 1.0.412 / versionCode 430. It remains frozen.
- No APK/AAB was uploaded, no release or draft was created or promoted, and no track, tester, opt-in, schedule, Production, or Console setting was changed during this inspection.
- Continue strict no-write mode until the 14 consecutive days are confirmed complete and the owner separately gives explicit approval for any later store operation.

### GitHub CLI status on BARAA
- GitHub CLI 2.106.1 is installed at C:\Program Files\GitHub CLI\gh.exe.
- The direct gh auth status command still reported “You are not logged into any GitHub hosts” even after the visible GitHub Device Activation page showed “Congratulations, you're all set!”. The first local device-flow process failed while exchanging the token because of a network timeout.
- A second gh auth login --web process was started, but local authentication was not verified. Do not claim gh is authenticated until a later direct gh auth status succeeds. Never store a device code or resulting token in project memory.
- GitHub connector profile access is separate from GitHub CLI authentication. The connector profile confirmed username baraagpt6-droid; this does not prove that local gh is authenticated.

### Public email masking audit
- Local git grep on tracked HEAD files found the exact account email only in PROJECT_MEMORY.md. That single occurrence was replaced with Baraa***@gmail.com in the public file.
- www/privacy-policy.html contains a different contact address, baraag6@gmail.com; it is not the same account address and was not changed as part of this account-email redaction.


## 2026-12-07 — Hubaish-only isolation, complete local checkout, and project shortcut

### Dedicated project isolation boundary
- This workspace and any conversation explicitly dedicated to Hubaish Smart Guide are limited to package `com.hubaish.guide` and the exact GitHub repository `baraagpt6-droid/hubaish-smart-guide.`.
- Do not open, enumerate, inspect, fetch, switch to, or modify any other app, package, repository, Google Play developer account, or project directory on GitHub, Google Play Console, or BARAA while this project context is active.
- Other apps and projects require a separate conversation and a separate dedicated folder/workspace, after the owner explicitly requests that project.
- Keep the canonical local path `C:\Projects\hubaish-smart-guide`; never move or rename the repository. The protected store identity remains `1.0.412 / versionCode 430`. No Google Play operation is authorized by this workspace record.

### Remote branch and file completeness audit
- Verified on BARAA that the repository root is `C:\Projects\hubaish-smart-guide`, the active branch is `main`, and `origin` points to the exact repository `https://github.com/baraagpt6-droid/hubaish-smart-guide..git` (the repository slug includes a final period before `.git`).
- GitHub CLI authentication was verified for `baraagpt6-droid`; the local device is authenticated and uses HTTPS.
- Executed `git fetch origin '+refs/heads/*:refs/remotes/origin/*' --prune` against this repository only. All 32 remote branch references, including `main`, were fetched into the local `.git` database.
- There were no open pull requests at the time of audit. Eighteen remote branches had commits not present in the `main` ancestry. Fifteen corresponded to pull requests already merged (squash merges can leave old branch histories divergent). Three corresponded to closed, unmerged gallery-video variants from PRs #12, #13, and #14. Do not merge those closed variants without a separate explicit review and request.
- The current `origin/main` tree contained 137 tracked files. Local `main` had no tracked-file deletions and `git diff origin/main` was empty at the time of the comparison. All tracked main-branch files were present in the working tree.
- Remote refs and branch commit objects are now stored locally in `.git`; their branch-specific files can be inspected with Git without fetching them again. The active working tree intentionally remains the `main` branch, not an automatic merge of every historical or closed branch.
- The only pre-existing untracked local file was `package-lock.json`, generated by the earlier npm install. Leave it uncommitted until separately reviewed. Do not stage it as part of documentation-only work.

### Android project on BARAA
- The repository intentionally excludes `android/` in `.gitignore`; the committed source consists of `capacitor.config.json`, `www/`, and the Android generation/patch scripts. CI regenerates the native Capacitor shell.
- Generated the local native project successfully with `npm run android:add`. Capacitor copied `www/` into `android/app/src/main/assets/public` and installed the configured Splash Screen and Status Bar plugins.
- Ran `python scripts/patch-android-config.py` successfully. It inserted the configured Maven Central mirror in two Gradle files, applied the Android app label/system-bar settings, permissions, notification bridge, and persistent 15-minute update job.
- The generated local `android/app/build.gradle` is configured with `applicationId com.hubaish.guide`, `versionName 1.0.412`, and `versionCode 430` to match the protected release identity. This directory remains ignored/untracked and must never be force-added to Git.
- No Gradle APK/AAB build, signing action, GitHub Release, Google Play upload, Play Console change, tester modification, or Production action was performed.

### Desktop shortcut
- Created and verified the Desktop shortcut `C:\Users\baraa\OneDrive\Desktop\مجلد مشروع دليل حبيش الذكي.lnk`.
- The shortcut points directly to `C:\Projects\hubaish-smart-guide`, with working directory `C:\Projects`. The original repository folder was not moved or renamed.

### Project folder map
- `www/`: frontend PWA source, page entry point, JavaScript feature modules, CSS, assets, icons, JSON data, manifests, and Service Worker/offline logic.
- `cloudflare-worker/`: Worker backend/API source, Wrangler configuration, and Worker tests.
- `.github/workflows/`: GitHub Actions for validation, Pages, Cloudflare Worker deployment, Android CI, and guarded Play automation.
- `scripts/`: build verification, tests, runtime audit, data exporters, Android generation/patching, and deployment helper scripts.
- `android/`: generated local Capacitor Android Studio/Gradle project. It is intentionally excluded from Git and recreated through `npm run android:add` plus `python scripts/patch-android-config.py`.
- `docs/`: setup and operating documentation.
- `fastlane/`: Fastlane configuration and Android Play listing metadata.
- `play-store/`: source graphics and store listing artwork.
- Root files such as `package.json`, `capacitor.config.json`, `README.md`, `AGENTS.md`, `PROJECT_MEMORY.md`, `.gitignore`, and `release-version.txt` define dependencies, app identity, build policy, project documentation, and release version source.

### Account vault location
- The restricted local account vault remains outside the repository at `C:\Projects\_Keys_Vault\GooglePlay\`. Account metadata is stored in `account_info.txt`; signing credentials and passwords must never be placed in source control.


## 2026-12-07 — Hubaish local workstation auto-sync

- Added scripts/auto_sync.ps1 as a pull-only helper for C:\Projects\hubaish-smart-guide.
- Safety gates: exact repository root, exact origin URL, branch main, valid local Git/GitHub CLI executables and GitHub CLI authentication, a clean git status --porcelain=v1 --untracked-files=all result, and git pull --ff-only origin main. It never pushes, stashes, resets, cleans, or removes files.
- Intended Windows Task Scheduler task: HubaishSmartGuide_AutoSync, at startup/logon and every 15 minutes. Intended manual Desktop shortcut: تحديث مجلد دليل حبيش الآن.
- Log location: %LOCALAPPDATA%\HubaishSmartGuide\auto-sync.log.
- Initial setup found package-lock.json as an untracked local file. The owner subsequently authorized adding that exact filename to .git/info/exclude only. The file remains on disk and is not staged or committed; the local-only exclusion made git status --porcelain empty.
- This workstation helper is limited to this repository. The protected app version remains 1.0.412 / versionCode 430; no Play Console or release-publishing operation is authorized by this helper.

## 2026-12-07 — Verified standard-user auto-sync setup

- Added package-lock.json to the local-only C:\Projects\hubaish-smart-guide\.git\info\exclude file. No repository .gitignore or other tracked file was changed for this exclusion. package-lock.json remains present and unmodified. git status --porcelain=v1 --untracked-files=all returned empty after applying the local exclusion.
- Silent runner: %LOCALAPPDATA%\HubaishSmartGuide\run_sync.vbs. It launches C:\Projects\hubaish-smart-guide\scripts\auto_sync.ps1 using Windows PowerShell with -WindowStyle Hidden.
- User Startup shortcut: %APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Hubaish Smart Guide Auto Sync.lnk. It targets wscript.exe with //B //Nologo and the exact VBS runner. This runs at the current user's logon.
- Task Scheduler task HubaishSmartGuide_AutoSync was created and updated with schtasks.exe as BARAA\baraa, the standard signed-in user. No administrator elevation and no RunLevel Highest were used. Query confirmed task Status Ready, Run As User baraa, and repetition every 15 minutes. Battery restrictions are disabled, StartWhenAvailable is enabled, the execution limit is PT5M, and multiple overlapping instances are ignored.
- The previous Access is denied result was from an earlier attempt using the PowerShell ScheduledTasks cmdlet. The later schtasks.exe creation succeeded; the earlier failure is superseded.
- scripts/auto_sync.ps1 remains pull-only, restricted to this exact repository/main/origin, clean status and git pull --ff-only. It never pushes or removes/rewrites local changes. Logs are at %LOCALAPPDATA%\HubaishSmartGuide\auto-sync.log.
- Final verification passed: PowerShell parser validation, direct run of run_sync.vbs, execution of the Startup-folder shortcut, and a scheduled-task run on battery power. Task Scheduler reported Status Ready and Last Result 0; the log records git pull --ff-only origin main, Already up to date, and Sync check finished. git status --porcelain is empty.
- Protected app identity remains 1.0.412 / versionCode 430. No Play Console or release publishing operation is authorized.

## Mandatory browser policy — current as of 2026-12-07

- Google Chrome is the primary and approved browser for every visible browser task, web-page inspection, and sign-in on BARAA because the owner's accounts and sessions are stored there. Use the connected Chrome window in visible/headed mode and confirm the active page with an actual desktop screenshot.
- Brave is the only approved fallback when Chrome is unavailable.
- Microsoft Edge is strictly prohibited for all future work. Never launch it, open it, navigate it, inspect it, use its DevTools, or automate it. Historical mentions of earlier Edge use are records only and do not override this rule.

## PowerShell 5.1 auto-sync compatibility fix

- The helper was corrected to capture Git stderr without treating normal fetch progress as a terminating error. The fix was committed and pushed as be547e1df832e6752e9c2656506642551521585a ([pages-only]); the subsequent direct and scheduled clean-tree tests completed successfully.

## Community and heritage web update — 2026-12-08

- The Pages-only community update adds the full community reference village lists for the 22 Hubaish sub-district names across the district chips, search index, catalogue, live-content snapshot, and district profile. These are provisional community references, not a certified administrative boundary or locality instrument; adjacency chips are navigation suggestions only.
- Arabic search normalizes ض and ظ to the same match form. Preserve the legacy district-name aliases for existing records.
- Heritage additions are tagged as community references requiring verification. Do not add unverified dates, building descriptions, coordinates, or sub-district assignments. New landmark records include the preventive conservation charter and a map-search link that uses the recorded place text only.
- `www/sw.js` cache identity: `hubaish-guide-v1.0.412-430-pages-community-offline-v2`.
- The worker deploy workflow now skips push commits carrying `[pages-only]`; manual dispatch is still independent and must not be used as part of a Pages-only update.
- Protected app identity remains `1.0.412 / versionCode 430`. No Play Console operation, APK/AAB build, release marker, tester change, or Production mutation is authorized.
- Automated checks for this change: 99 Node tests and `npm run build` (Worker unit tests, Android 15/SystemBars checks, and UI regressions) passed. A visible Chrome 390px screenshot was not confirmed because the connected Chrome profile was unavailable; do not record this as a visual pass until a real Chrome screenshot is captured.

## Verified Pages publication — 2026-12-08

- The web/community update was pushed on `main` as `03387ddf332488ccb9b27d996c5e871df5b0af68` with `[pages-only]`. GitHub Pages workflow run `47889095219` completed successfully: `build-website` and `deploy-website` passed; `build-android` and `publish-release` were skipped.
- The published site returned HTTP 200 at `https://baraagpt6-droid.github.io/hubaish-smart-guide./`. The deployed `sw.js` returned HTTP 200 and contains cache identity `hubaish-guide-v1.0.412-430-pages-community-offline-v2`. Repository data confirms 22 sub-district entries in both `district-profile.json` and `live-content.json`.
- The production Cloudflare Worker was not deployed. The first Pages-only push exposed a malformed Worker workflow file caused by a trailing `[exit=0]` line during the GitHub contents update; the failed run `47889092842` had no jobs, and no Worker deployment step ran. The stray line was removed on `main` in commit `dc462a35018bd585d26c2f818c7afee82c7cb9a0`. The Worker workflow now skips push commits carrying `[pages-only]`; manual dispatch remains separate and was not used.
- Chrome opened the published app URL and received HTTP 200, but the page snapshot timed out on the large app tab. Do not record a completed visual QA pass until a responsive screenshot or DOM snapshot is obtained.
- Final protected identity remains `1.0.412 / versionCode 430`. No Google Play write, APK/AAB release, tester/cohort change, or Production mutation occurred.
- Final local validation: 99/99 Node tests passed; `npm run build` passed with 41 Worker tests, 6 Android 15/SystemBars checks, 65 UI regressions, and 4 district/village tests. `git diff --check` passed.

## Mobile freeze diagnosis and fix — 2026-12-08

- The mobile blank-green/splash freeze was traced to www/assets/community-services.js: renderAtlasChips() unconditionally re-appended every district card during each enhancement pass. The body-wide MutationObserver observed those DOM moves and called enhanceCards() again, creating a feedback loop that blocked input and splash progression.
- Fix: compute the sorted card order and move cards only when their current order differs; use a DocumentFragment for the one-time reorder; coalesce MutationObserver enhancement work with requestAnimationFrame and a scheduling guard.
- Also repaired a missing closing > on the life-tools.css link in www/index.html.
- Cache identity advanced to hubaish-guide-v1.0.412-430-pages-community-offline-v3 so installed phones replace the cached v2 script set on the next visit.
- Chrome 390×844 verification of the fixed community script on the published Pages origin (with the corrected script injected for diagnosis) passed: HTTP 200, splash removed, five navigation tabs, home view present, expat and emergency cards present, jobs card present, body width 390px, no JavaScript errors, no failed HTTP requests, and no horizontal overflow.
- Final source checks for this fix: 101/101 Node tests passed. npm run build reported its success summary, including 41 Worker tests, 6 Android 15/SystemBars checks, 65 UI regressions, and 4 village/index tests. Protected identity remains 1.0.412 / versionCode 430.
- The freeze fix was published on main as [pages-only] commit 8a5fabcc0132db8da0ec62435b701bbdd6105110. GitHub Pages workflow run 47956257993 completed successfully: build-website and deploy-website passed; build-android and publish-release were skipped. The live sw.js now returns HTTP 200 and contains cache identity hubaish-guide-v1.0.412-430-pages-community-offline-v3.
- A clean Google Chrome mobile run against the published site without script interception passed at 390×844. The app loaded with five navigation tabs, no horizontal overflow, and no JavaScript, HTTP, or request failures. The new service worker installed, activated, controlled the page, and populated the v3 cache. Do not deploy Cloudflare Worker or touch Google Play as part of this repair.

## Ten-point live audit and fixes — 2026-12-08

- Diagnosed the blank expatriate placeholder on the published Services tab. createExpatCard() built the header, category selector, and order form but returned the card without appending those nodes. Fixed with card.append(head,kinds,form); the service-card insertion now replaces incomplete legacy placeholders and keeps the expat and emergency cards before the .ux-services-hub jobs tabs. Added ensureServicesCardOrder() with position checks so the body observer only moves cards when the order is wrong. Updated both www/ux-polish.js and the offline mirror www/assets/ux-polish.js; regression test requires identical mirrors.
- Found the main search mismatch: www/app.js and the knowledge search normalized ض and ظ, but the independent global search index in www/life-tools.js did not. Added .replace(/[ضظ]/g,'ظ') before indexing and query matching. On the live Pages origin with the patched file loaded in Chrome 390px, input ضلمه produced eight results including الجامع الكبير بظُلمة, and the direct global-search helper normalized to ظلمه.
- Dual WhatsApp live-origin visual check: dark green dialog, gold 1px border, 18px corner radius, no default browser buttons or sharp white frame. Exact ordered labels and single-line LTR isolated numbers were present: الإدارة والمتابعة — الخط الأول / +90 536 564 87 31, then الدعم الفني وخدمة المجتمع — الخط الثاني / +60 18-376 2776. Synthetic item message preview contained only the clean item title; no إزالة or ★ حفظ text. External WhatsApp destinations were blocked during test; no message was sent.
- Marketplace: empty listing announce action opened the market listing form. Book quick-add changed the form category to book and exposed book fields. Favorite button click kept the card present and did not bubble to the parent card. The live book marketplace currently has zero approved book cards, so adding an actual listed book to the basket could not be exercised against production data; basket summary behavior is covered by automated tests and existing UI assertions.
- Expat request form after fix: the order card contained the form and اطلب لعائلتك الآن; synthetic form submission opened the dual WhatsApp sheet with the entered test fields. No actual WhatsApp window or request was sent. Emergency card exposed tel:191, tel:199, duty-center data and the new-shift WhatsApp action. Final expected order is expat, emergency, then jobs portal.
- Currency summary: both مشاركة ملخص الحوالة عبر واتساب and نسخ الملخص are adjacent after the approximate result. The copy text includes active Sanaa/Ibb market, amount, currencies, approximate output, USD/SAR reference buy/sell and source update time. Share opens the WhatsApp sheet with the same summary.
- District atlas: 22 sub-district cards present; جبل عميقة exposes the 10 supplied village chips; ربع ظلمة exposes five chips. Clicking a village chip sets matched/pressed state. The root search and internal knowledge search both now map ض/ظ.
- Heritage: no raw school_record or status tokens in the rendered heritage screen; historical schools render Arabic labels. Live-origin DOM inspection found 32 conservation-rule panels and 32 map links.
- Legal/privacy: disclaimer button opens the dark/gold dialog with five terms and the offline-ready badge. Theme switch toggled from dark to light and back at 390px; both document and body widths stayed at or below 390px.
- Final post-deployment clean Chrome run completed against the public Pages origin at 390×844 with no script injection or resource overrides. HTTP 200; five navigation tabs; document width 390px, body width 374px in dark mode and 390px in light mode; no horizontal overflow, JavaScript errors, HTTP errors, or failed requests. Service Worker v4 is activated, controls the page, and the v4 cache exists.
- The post-deployment Services screenshot shows the expat request form in the first card; emergency card and jobs portal are verified in DOM order expat → emergency → jobs. The expat order form was submitted with synthetic test data, opening the dual WhatsApp sheet with all fields; external WhatsApp routes were blocked and no message was sent.
- Main search was tested by typing ضلمه in #globalSearchInput. It remained in the field and kept eight visible matching results after 1.8 seconds, including الجامع الكبير بظُلمة. Direct global-search helper also returns the same set.
- Dual WhatsApp, market listing quick action, book quick-add, favorite stopPropagation, FX copy/share summary, 22 district cards and village chips, Arabic heritage labels, 32 conservation panels / 32 map links, five legal terms and Offline Ready badge were all rechecked on the published site. The live book catalogue contains zero approved book cards, so a real basket add against a live listing was not possible; quick-add form and favorite behavior were tested.
- Pages-only deployment commit: b1992dcde8cb6d4d32f8469d5bdeba209f47cc80. GitHub Pages workflow run 47962512678 completed successfully. Website build, verify and upload succeeded; build-android and publish-release were skipped. Cache identity is hubaish-guide-v1.0.412-430-pages-community-offline-v4.
- The production app remains 1.0.412 / versionCode 430. No Play Console, APK/AAB, tester/cohort, Production, or Cloudflare Worker deployment was performed.
- Automated tests and validation before publication: 105/105 Node tests passed; npm run build completed successfully with 41 Worker tests, 6 Android 15/SystemBars checks, 65 UI regression checks, and 4 district/village checks. node --check passed for modified JS. All JSON data parsed. www/ux-polish.js and www/assets/ux-polish.js hashes match. git diff --check passed. Cache identity is hubaish-guide-v1.0.412-430-pages-community-offline-v4.
- Protected release identity remains 1.0.412 / versionCode 430. Pages-only publication only. No Play Console, APK/AAB, tester/cohort, Production, or Cloudflare Worker deployment is authorized by this audit.

## Pages-only HDX and live Chrome audit — 2026-12-09

- The 2026-12-09 site audit fixed invalid nested media-form markup in www/index.html. The gallery-only hidden value is now a standalone input; cloudMediaType is a valid select. scripts/verify-build.mjs rejects nested input/select elements inside select tags.
- GitHub Actions initially failed at OCHA export because the previous HDX GeoJSON resource returned HTTP 404. Refreshed the official HDX COD-AB Yemen GeoJSON resource to 459e6961-fe89-47e4-ae26-2c3ef3a5c2cc. The current source stores the Yemen stable Admin-2 code in adm2_srcid (YE1108) while adm2_pcode uses YEM.* identifiers. scripts/export-hubaish-boundary.py and both services map mirrors now prefer adm2_srcid and fall back to adm2_pcode for legacy source files.
- Export validation found exactly one YE1108 feature named Hobeish / حبيش and five directly adjacent polygons from shared boundary intersections. The output retains original OCHA geometry with no generated points, snapping, buffering, or manual boundary edits. HDX metadata states reviewed through 2026-09-30 and boundary source edit date 2023-10-09.
- Pages-only commit c7c2d05a3bd7c0097d096134eae58429a70efef6 was pushed successfully. GitHub Actions run 48169833377 completed build-website and deploy-website successfully; build-android and publish-release were skipped. The post-deployment live endpoint verification run 48170025052 also succeeded.
- Published live Chrome smoke audit passed at 390x844 and 1440x900: five tabs, valid media form controls, no horizontal overflow, no raw school_record label, no console errors/warnings, and no failed requests. Service Worker v5 cache is present: hubaish-guide-v1.0.412-430-pages-community-offline-v5. Offline reload at 390x844 loaded the app shell and all five tabs from cache.
- Live Worker checks returned HTTP 200 for 14 paths: health, setup status, API status, live content, updates, weather, prayer times, exchange rates, services, marketplace, jobs, job seekers, daily rates, and bulletins. Home displayed five prayer times, Qibla bearing 331.6 degrees, currency result 7.1378 SAR, and weather 18 degrees / mostly clear. Copy and WhatsApp share controls were present.
- Heritage search for ضلمه matched ربع ظلمة; 23 filter options represent the all-items choice plus the 22 reference districts. The heritage pane had no raw school_record label and exposed 31 map links. The official book shelf displayed three covers and three add-to-cart actions; the live user-submitted marketplace book list had no approved listings. The Services tab exposed the expatriate order form (8 fields) before the emergency card, including tel:191 and tel:199. Legal dialog showed five terms and Offline Ready badge. Dual WhatsApp order and exact LTR numbers remained correct.
- Protected store identity is still 1.0.412 / versionCode 430. No Google Play Console, APK/AAB build, store release, production promotion, or Cloudflare Worker deployment was performed.

## 2026-12-09 — Security, API caching and high-traffic hardening (Pages-only source preparation)

### Frontend request control
- Added www/api-client.js to the early script load and Service Worker shell. It centralizes public GET requests with bounded concurrency (six in-flight requests per tab), local TTL storage, same-key request deduplication, stale-while-revalidate, and a 30-second retry cooldown after failed refreshes.
- TTL policy currently covers exchange/local market rates, commodity rates, weather, prayer times, ReliefWeb, public community listings, jobs/candidates, public direct requests, public updates, bulletins, and the gold-partner public configuration. The longer-lived local prayer reference uses six hours; frequently changing feeds use 30–120 seconds.
- Public POSTs are never cached. The shared client applies a four-second per-route cooldown to public submissions and invalidates the affected local public GET cache after a successful POST.
- The client adds an invisible website honeypot to public contribution forms (including dynamically inserted visitor media forms). The Worker rejects non-empty honeypot values before persistence on direct requests, gold partner intake, community submissions, and visitor photo/video submissions.
- Updated app, market, services, jobs, community, life tools, ReliefWeb, notifications, knowledge, CMS publication and ambassador/direct-request paths to use the shared client when loaded. Existing fallback behavior remains for isolated legacy contexts. Admin/session calls remain no-store and outside public cache rules.
- The Service Worker cache key is now hubaish-guide-v1.0.412-430-pages-community-offline-v7; api-client.js is included in the app shell.

### Cloudflare Worker source preparation
- Public GET allowlist has explicit TTL values for weather (15m), prayer reference (30m), exchange/local rates (10–15m), ReliefWeb (30m), jobs (5m), public approved listings (2m), bulletins (2m), updates (30s), live content (15m), direct public requests (30s), and optional gold-partner configuration (30m).
- Switched to native Cloudflare Workers Cache configuration using [cache] enabled = true in cloudflare-worker/wrangler.toml; Wrangler 4.69.0+ is required by this cache configuration. The Worker deployment workflow still uses cloudflare/wrangler-action@v3; do not manually dispatch Worker deployment until a separately authorized workflow update guarantees Wrangler 4.69.0+.
- Public cacheable responses now distinguish browser and edge policy: Cache-Control: public, max-age=0; Cloudflare-CDN-Cache-Control: public, max-age=<TTL>, stale-while-revalidate=<2x TTL>; and Vary: Origin. Do not add s-maxage while relying on stale-while-revalidate, because Cloudflare disables stale-while-revalidate when s-maxage is present.
- Requests carrying Authorization or Cookie, private wallet/session responses, admin/review endpoints, and non-GET methods are not assigned the public cache policy. CORS allowlist remains exactly GitHub Pages, https://localhost, and capacitor://localhost.
- Native Workers Cache checks the cache before invoking the Worker after deployment. Local Node unit tests can prove returned headers and route behavior but do not model Cloudflare's distributed edge cache. The 1,000-request Node stress test intentionally demonstrates handler concurrency and correct response policy; it does not prove a live edge hit ratio or globally collapsed misses.
- Existing KV counters remain best-effort because KV is eventually consistent; do not treat them as atomic limits under concurrent traffic.

### Security and input review
- Reviewed public HTML sinks. The only innerHTML assignment found in the searched web scripts is a fixed internal UI fragment, not user or API content. Market, services, jobs, and community data render through DOM nodes/textContent.
- Searched public JS/HTML assets for recognizable GitHub PAT, private-key, AWS access-key, and Slack token patterns; no matches were found. This is a pattern scan, not a formal secret-scanner attestation.
- Reconfirmed exact CORS origin matching, worker security headers, administrator-session gating, body-size validation, content-type/JSON parsing, safe public submission shaping, approval-only moderation for protected categories, and existing hashed-IP KV submission/login limits.
- Added noopener,noreferrer to the previously identified external window-opening exception. Other inspected external links use rel=noopener noreferrer.
- Personal-contact privacy remains unchanged: the two official WhatsApp numbers stay in their exact approved order and are not paired with personal or family names in public code/labels.

### Test and browser status
- Final npm run build passed after the Cloudflare-CDN-Cache-Control correction and no-store default was added for every unlisted response. Test groups: Worker 48/48, Android SystemBars 6/6, UI regression 65/65, and district/favorites 4/4; the shared API-client suite adds 5/5, for 128 unique passing test cases. A combined regression run also executes the UI, API-client, Android and district suites together. The two Node MODULE_TYPELESS_PACKAGE_JSON notices are informational; no test failed.
- Visible headed Google Chrome preview used a dedicated temporary profile on the local Pages preview server. Mobile 390×844 and desktop 1440×900 showed no horizontal overflow; the five navigation tabs switched without horizontal overflow. Local preview CORS failures for 127.0.0.1 are expected because that origin is intentionally excluded from production CORS; they do not verify live Worker functionality.
- Search and feature interactions still require a final live Pages check after deployment, with CORS requests tested from the actual GitHub Pages origin. Do not relax production CORS for local development.
- The Worker source, Wrangler config and workflow changes are prepared for independent deployment only. A [pages-only] commit must skip Worker deployment. Until separately deployed, do not represent the new Worker cache policy or server-side media honeypot as active in production.
- Protected Google Play app identity remains 1.0.412 / versionCode 430. This audit did not open Play Console, build APK/AAB, edit signing material, or change testers/tracks/Production.

- Native Worker caching must default to no-store for responses that are not on the explicit public GET allowlist. Preserve explicit cache headers only for audited public media endpoints; do not rely on Cloudflare's heuristic default TTL for any route.


- Every Worker response now carries Vary: Origin, including requests that arrive without an Origin header. This is required because Workers Cache keys on response Vary dimensions; it protects CORS correctness across allowed origins, including explicitly cacheable immutable quick-add images and videos.
- Explicit public immutable media endpoints keep their own public Cache-Control TTL and now also vary by Origin. Unlisted JSON and error routes remain no-store. The no-Origin response and immutable image case are unit-tested.


## Final verification update — 2026-12-09

- Final full npm run build passed after the last Worker cache safeguards and shared API client integration.
- Test groups: Worker 51/51; Android SystemBars 6/6 (static checks only); UI regressions 65/65; district/favorites 4/4; the combined regression suite 81/81 (UI + API client + Android + district/favorites). The API client has six direct tests, including a dedicated cooldown test for public direct-request reports. There are 132 unique passing test cases across these gates; no failures or skipped tests.
- Worker cache response hardening: every response now adds Vary: Origin while preserving existing Vary values. Allowlisted public GET responses receive Cache-Control: public, max-age=0 and Cloudflare-CDN-Cache-Control with their explicit TTL plus stale-while-revalidate. Unlisted responses default to no-store. Any request with Authorization, Cookie, or a non-GET method is forced to no-store, and any prior Cloudflare-CDN-Cache-Control is removed for those bypassed requests.
- Explicit public immutable-media routes retain their own reviewed Cache-Control TTL while varying on Origin; tests prove the response changes to no-store when Cookie or Authorization is present.
- New tests verify no-Origin Vary behavior, public image headers, credential bypass, and honeypot rejection before KV writes. The 1,000-request test runs locally against the Node Worker handler and does not emulate Cloudflare's geographically distributed Workers Cache or real network load.
- The local Chrome profile and preview server were closed after headed visual checks. Temporary screenshot, profile, diagnostic and Python cache files created for this audit were removed. No personal Chrome processes were intentionally stopped.
- This remains a Pages-only source change. Worker deployment has not run, so the new native Workers Cache headers and Worker honeypot checks are not active in production until separately deployed and verified through Cloudflare. Do not claim 100k capacity from local tests. Existing KV counters remain best-effort under high concurrency; configure and measure Cloudflare Rate Limiting/WAF or an atomic coordination mechanism before making strict high-volume abuse-resistance claims.
- Protected store identity remains 1.0.412 / versionCode 430. No APK/AAB build, Google Play Console session, signing edit, tester/track change, release publish, or Production action occurred.


## Native Worker Cache credential isolation — 2026-12-09

- Live verification after the first production deployment of source commit `9b1b041c8778382a3867f6f1b1c6fae7502147b6` found all 14 API health/public routes returning HTTP 200 and exact GitHub Pages CORS. Anonymous cacheable GETs returned `Cf-Cache-Status: MISS` on first requests and could be served from cache.
- The same live check exposed a cache-key gap: because Workers Cache executes before the Worker `fetch` handler, a cached public response was also served with `Cf-Cache-Status: HIT` to requests carrying Cookie and Authorization. The JavaScript no-store guard cannot protect a cache hit that prevents the Worker from running.
- Fixed `cloudflare-worker/worker.js` so every response's `Vary` dimensions include `Origin`, `Cookie`, and `Authorization`. This partitions anonymous entries from credential-bearing requests. Credential-bearing requests then reach the Worker under a distinct variant and receive `Cache-Control: no-store`, with `Cloudflare-CDN-Cache-Control` removed. Non-GET requests remain no-store.
- Added regression test `public cache variants isolate Cookie and Authorization request headers` to `cloudflare-worker/public-api-cache.test.mjs`. It failed before the fix and passed after it. Full `npm run build` passed: Worker 52/52, Android SystemBars 6/6, UI 65/65, district/favorites 4/4, combined suite 81/81; 133 unique tests across the gates, no failures or skips. Node emitted informational `MODULE_TYPELESS_PACKAGE_JSON` warnings only.
- The source fix requires a second direct production Worker deployment, followed by live tests proving anonymous MISS/HIT and Cookie/Authorization BYPASS. Do not report credential isolation as live-fixed until the second deployment and those header checks succeed.
- No `.github/workflows/` files, app version metadata, Play Console state, APK/AAB, tester cohort, or Production track were changed. Preserve `1.0.412 / versionCode 430`.


## Production Worker cache hardening — deployed and verified 2026-12-09

- User completed the Cloudflare OAuth consent in Chrome using `baraagpt6@gmail.com`. Local Wrangler authentication confirmed the same Cloudflare account. Wrangler 4.69.0 was installed outside the repository under `%LOCALAPPDATA%\Hubaish\wrangler-4.69.0`; app package manifests and lockfile were not changed.
- Initial production Worker deployment from `9b1b041c8778382a3867f6f1b1c6fae7502147b6` created version `50bff138-15d7-4f0f-8f43-3e5879daaed2` (#344). It exposed all 14 API routes at HTTP 200 but live testing found that public cached variants were also served to Cookie/Authorization requests before Worker JavaScript executed.
- Wrote a regression test first; it failed against the prior response `Vary: Origin`. Added Cookie and Authorization to the Vary set in `cloudflare-worker/worker.js`, preserving Origin. The new `public cache variants isolate Cookie and Authorization request headers` test then passed.
- Hotfix commit `322827fbfb911a3f182fd1d8cd9d09ef4bbcca27` was pushed to `main` with `[pages-only]`; only `AGENTS.md`, `PROJECT_MEMORY.md`, `cloudflare-worker/worker.js` and `cloudflare-worker/public-api-cache.test.mjs` were included. No workflow files were modified and no workflow was dispatched. Direct Wrangler deploy used `--keep-vars` and created version `f85fa01e-5842-450e-baa5-5a7993fdbe60` (#345), production deployment record `5166662c-f2de-4b6f-8a9c-6a102ccd9542`.
- Cloudflare later reported current production deployment record `838be3c9-a885-4c6d-8b24-5d0588703629` at 100% version `633a01b5-0c3b-4675-a70e-bd0e5d0a8985` (#346). This version's Worker script ETag is exactly the same as #345 (`bedfbfa861050845d1978410cb146b82a790f21b5b2907ffa5ab1001e151d0a8`); its `ADMINS` namespace, `ALLOWED_ORIGIN`, `GITHUB_TOKEN`/`SESSION_SECRET` bindings, compatibility date and native Workers Cache options also match. Thus the active production deployment serves the exact same Worker script as the approved hotfix, even though it has a later untagged version number.
- Live credential-cache test on production: unique anonymous public weather URL returned `Cf-Cache-Status: MISS`, then `HIT`; the same URL carrying a synthetic Cookie returned `BYPASS` and `Cache-Control: no-store`; with a synthetic Authorization header it also returned `BYPASS` and `no-store`. No-Origin requests varied correctly and returned MISS then HIT. A disallowed origin was rejected with HTTP 403, no-store, BYPASS. Public cache responses expose `Vary: Origin, Cookie, Authorization`.
- Rechecked the 14 live endpoints `/health`, `/setup/status`, `/api/status`, `/api/live-content`, `/api/updates`, `/api/weather`, `/api/prayer-times`, `/api/exchange-rates`, `/api/services`, `/api/marketplace`, `/api/jobs`, `/api/job-seekers`, `/api/daily-rates`, `/api/bulletins`: 14/14 HTTP 200; all carry the exact GitHub Pages CORS origin. `/health`: `ok=true`, `status=healthy`, `kvGetOk=true`. Production POST honeypot smoke requests to `/api/direct-requests` and `/public/photo-submissions` both returned HTTP 400. Unit tests prove the honeypot handler rejects before KV writes.
- Published GitHub Pages origin `https://baraagpt6-droid.github.io/hubaish-smart-guide./` returned HTTP 200; `api-client.js` returned HTTP 200 (11,048 bytes). Weather endpoint responds with the expected Pages CORS header and cache policy.
- Full `npm run build` after the fix passed: Worker 52/52, Android SystemBars 6/6 static checks, UI 65/65, district/favorites 4/4, combined regression 81/81; 133 unique tests across gates, no failures or skips. Node emitted only informational MODULE_TYPELESS_PACKAGE_JSON notices.
- Wrangler 4.69.0 continues to warn that top-level `[previews]` is an unrecognized field; production deploy, KV binding and runtime cache configuration succeeded. Preview config remains unapplied in this CLI run; no production impact was observed.
- Protected Android/store identity remains `1.0.412 / versionCode 430`. No Play Console, APK/AAB, signing, testers/cohort, Production-track, or workflow edits/dispatches occurred. The local `git status` only contains known pre-existing untracked `.audit-*` files; do not stage or remove them.

## Optional D1 and Web Push services — 9 December 2026

- New Worker module: cloudflare-worker/smart-systems.js. It is imported by cloudflare-worker/worker.js and uses an optional env.DB D1 binding.
- D1 schema: cloudflare-worker/schema.sql. Tables cover listings, jobs, contributions, alerts, verified entities, push subscriptions and submission limits, with indexes and verification metadata.
- KV remains the compatibility store. Do not remove ADMINS; missing D1 bindings, missing tables and D1 errors fall back to KV. Public listing reads merge older approved KV records with D1 records. Successful D1 writes keep best-effort KV shadow records for read and moderation fallback during a later D1 outage.
- VAPID configuration is optional until the owner adds VAPID_PRIVATE_KEY as a Worker secret plus VAPID_PUBLIC_KEY and VAPID_SUBJECT as variables. Device push stays disabled when keys are absent; in-app alerts still work.
- New browser modules: www/assets/image-compressor.js, www/assets/smart-systems.js, and www/assets/smart-systems.css. Service Worker cache identity is hubaish-guide-v1.0.412-430-pages-community-offline-v8.
- Market and service public responses must omit contact fields unless the contributor explicitly consented to public contact. Push endpoints are restricted to known push-service hosts.
- Moderation endpoints are super-admin protected. Heritage contributions use /admin/contributions; D1 listings use /admin/smart-listings; alerts and verification use /admin/alerts and /admin/verified.
- Web-only changes continue to use [pages-only]. The Android release remains frozen at 1.0.412 / 430; no Play Console mutation is permitted during the testing freeze.
- Cloudflare provisioning steps and required variable names are documented in docs/cloudflare-d1-push-setup.md.


## Production D1 and Web Push activation — deployed and verified 2026-12-09

- Created Cloudflare D1 database `hubaish-smart-guide` in APAC. Database ID: `137b141b-3a49-4dd3-b455-1e41523a07c3`.
- Applied `cloudflare-worker/schema.sql` remotely with Wrangler 4.69.0. Wrangler reported 22 SQL statements executed; Cloudflare read-back confirmed the application tables `listings`, `jobs`, `contributions`, `alerts`, `verified_entities`, `push_subscriptions`, `submission_limits`, and `submission_cooldowns`.
- Bound the production Worker `hubaish-cms` to D1 as `DB`. Existing `ADMINS` KV, `GITHUB_TOKEN`, `SESSION_SECRET`, and `ALLOWED_ORIGIN` remained present.
- Generated a P-256 VAPID key pair locally on BARAA. Uploaded only the private scalar to the Cloudflare Worker secret `VAPID_PRIVATE_KEY` via Wrangler stdin. The public key and `mailto:support@hubaish-guide.app` subject are configured as Worker variables and recorded in `cloudflare-worker/wrangler.toml`. Never copy the private key into Git, docs, logs, or this memory file.
- GitHub commit `6dc265fa5afeae3a75b677bf78df3fc67338e8c9` updated only `cloudflare-worker/wrangler.toml` and triggered Cloudflare workflow run `48260130464`. Deployment and the workflow's live verification completed successfully.
- Live read-back: `/api/push/public-key` returned HTTP 200 and `configured: true`; `/api/alerts` returned HTTP 200 and `source: d1-kv`, proving the Worker can query the D1 alerts table while retaining the KV compatibility layer; `/health` returned `ok: true`, `status: healthy`.
- D1 contribution write/read smoke test inserted a temporary test-only row, read it back with status `pending`, deleted it, and verified zero remaining rows. No user contribution or rate-limit counter was created by this direct D1 test.
- Current table counts at verification: contributions 0, alerts 0, push_subscriptions 0, verified_entities 0. There are no registered browser push subscriptions yet. End-to-end notification delivery therefore still requires a visitor to press the notification-enable button, grant browser permission, and register a subscription; do not report a delivered device notification before that occurs.
- Published GitHub Pages app, `sw.js`, `assets/image-compressor.js`, `assets/smart-systems.js`, and `index.html` all returned HTTP 200. The live Service Worker cache name is `hubaish-guide-v1.0.412-430-pages-community-offline-v8` and includes push and notification-click handlers. The live image compressor contains WebP encoding support; smart-systems contains PushManager registration and `/api/push/subscribe`; the heritage contribution modal is present.
- The Worker-only deployment was the only GitHub Actions run for commit `6dc265f`. No Android build or Google Play workflow was dispatched. Keep `1.0.412 / versionCode 430` frozen and do not build APK/AAB or modify Google Play during the freeze.
## 2026-12-10 — Unified Community and Gulf Career Portal

- Added the six-section `unifiedCommunityGulf` portal inside the existing Services and Jobs view. The five primary navigation tabs and the frozen Android identity remain unchanged.
- Frontend assets: `www/assets/unified-community-gulf.js` and `www/assets/unified-community-gulf.css`. The UI uses safe DOM text rendering, the shared WebP image compressor, an offline submission outbox, local four-second cooldown, English speech synthesis, a ready-to-work WhatsApp card, a five-question assessment, a printable completion certificate, trader/sponsor cards, and creator profile views.
- Worker source: `cloudflare-worker/gulf-community.js`, imported by `cloudflare-worker/worker.js`. It accepts `fazaa`, `harvest`, `trader`, and `creator` records; validates the reference Hubaish district list; sanitizes text; verifies WebP image data; enforces a honeypot and a server-side four-second/six-per-day submission limit; keeps new records pending; and returns only approved records publicly. Contact numbers are projected publicly only when the submitter explicitly consents.
- Added `gulf_records` and `gulf_certificates` to the end of `cloudflare-worker/schema.sql`; all pre-existing tables are retained. Certificate answers are validated server-side, passing requires at least 4/5, and issued codes use `HB-CERT-YYYYMMDD-XXXXXXXX`. Certificates are application training completion records, not government licenses or academic qualifications.
- Worker moderation endpoints require the `super_admin` role. The browser adds a review panel only when a super administrator has an active session.
- Service Worker cache: `hubaish-guide-v1.0.412-430-pages-community-offline-v10`, including the new assets.
- Deployment constraint: `[pages-only]` skips Android and Google Play only. Production D1 schema was applied successfully through the connected Cloudflare API to database `hubaish-smart-guide`; a read-back query confirmed the ten expected tables, including `gulf_records` and `gulf_certificates`. The GitHub Actions Cloudflare token lacks D1 Write permission (Wrangler error 10000), so the CI D1 step is non-blocking after this verified direct migration; the job proceeds to deploy `hubaish-cms` and verify live endpoints. Report Worker as deployed only after the deployment and health-check steps succeed.
- Google Play remains frozen at versionName `1.0.412`, versionCode `430`. Do not build/sign/upload Android artifacts or modify Play Console.

- Final hardening: creator submissions require server-validated `rightsConsent=true`; the frontend queues submissions on network loss or a 404 while the Worker route is not yet live. The first Pages build identified an over-escaped regex in the new UI regression test; it was replaced with literal `includes` checks before rerunning the pipeline.


## 2026-12-10 — compact home and unified portal UX polish

- Added `www/assets/ux-compact.js` and `www/assets/ux-compact.css` as additive UI adapters. Existing app modules, public record APIs, Cloudflare Worker routes, and D1 schema remain the data owners.
- Reworked the assistant launcher at runtime into one 46px circular SVG control at left 16px / bottom 78px. Text and minimize/restore controls are removed; focus and form-entry hiding remain.
- Grouped daily weather, daily rates, prayer/Qibla, and exchange tools into one four-tab home card. Original DOM IDs remain in place so refresh, chart, weather, and prayer modules continue to work. Added swipe rails for the 12 community shortcuts and season/gallery cards, and set the spotlight/progress pair to two balanced mobile columns.
- The unified portal now renders gold/emerald inline SVG tab and verification icons, keeps Gulf country flags, and moves the four public contribution forms into accessible bottom-sheet modals. Each form uses a two-step category/district chip picker, title templates, and local-only name/district/WhatsApp autofill with a clear action. Existing honeypot, WebP checks, consent, offline queue, Worker moderation, and public visibility rules remain.
- The career quiz now presents one radio-option card at a time. Answer scoring and the 4/5 threshold remain exclusively on the Worker; certificate issue animation is client-side presentation only.
- Service Worker cache identity is `hubaish-guide-v1.0.412-430-pages-community-offline-v11`; new compact assets are included in the offline shell. Build and UI tests assert the v11 cache, modal/wizard behavior, compact FAB sizing, and all ten existing D1 table declarations.
- Release identity remains versionName `1.0.412`, versionCode `430`. This is a `[pages-only]` web update. Do not build Android artifacts, sign, open or modify Google Play, deploy the Worker, or change the D1 schema as part of this revision.


## 2026-12-10 — unified SVG icon rollout and cache v12

- Replaced the community weather symbols, verified-state check, Smart Win-Win pinned star, and service/admin shortcuts with inline SVG paths using `currentColor` and `stroke-width=1.8`. Gulf country flags remain as country markers.
- Kept both mirrored Smart Win-Win JavaScript/CSS assets and UX polish JavaScript/CSS assets byte-identical.
- Added `www/assets/ux-compact.js` to the JavaScript syntax audit list; all offline and cache assertions now use `hubaish-guide-v1.0.412-430-pages-community-offline-v13`.
- Preserved the 10-table D1 schema and Worker routes. No Worker deployment or D1 migration was performed in this UI revision.
- Release remains `1.0.412 / versionCode 430`. The update is `[pages-only]`; Android signing, builds, Google Play and release metadata remain frozen.


## 2026-12-10 — prevent duplicate daily tools initialization

- The compact home card is the only owner of daily tools. The legacy `ux-polish.js` initializer now exits when `.home-daily-tools` already exists, so it cannot re-parent prayer, Qibla, weather, or exchange controls into a second widget after DOMContentLoaded.
- Service Worker cache identity advances to `hubaish-guide-v1.0.412-430-pages-community-offline-v13`; all current cache assertions are aligned.
- Verified the community contribution forms use a shared name and district field; WhatsApp remains optional and consent-gated for public display. The wizard's local profile only auto-fills values on the same device.
- Release identity and D1/Worker contract remain unchanged.



## 2026-12-10 — Smart Admin Command Center, daily-rate safeguards and Worker hardening

- Service Worker cache identity is now `hubaish-guide-v1.0.412-430-pages-community-offline-v14`. The offline shell includes `www/assets/admin-command-center.js`.
- Added a unified super-admin moderation queue across heritage contributions, Gulf records and marketplace/service/job submissions. It supports pending/all/published/rejected/verified filters, instant search, per-section counts, quick edit, approve, reject, permanent delete, and gold verification. Permanent deletion requires the `super_admin` role, validates record IDs, uses parameter-bound D1 `DELETE ... WHERE id=?` statements where the record exists, removes KV mirrors, and records best-effort moderation audit events in KV.
- Added admin diagnostics for D1/KV, push subscriber count, official daily-rate snapshot state, last source-fetch attempt, manual refresh and a test notification to the active device. Admin alert form displays a preview before publishing.
- Official daily rates use `cloudflare-worker/official-rates.js`, dated Central Bank report parsing, a 48-hour report-age gate, a 12-hour fetch-age gate, a 6-hour refresh cadence, and storage in D1 `daily_market_rates` plus KV. Wrangler cron is `0 */6 * * *`. Public `/api/daily-rates` and `/api/prices` read validated stored snapshots and do not block on an upstream request; first reads can schedule a background refresh.
- Current source limitation: the configured Central Bank endpoint timed out at `2026-12-10T13:18:39.743Z`. The latest publicly visible report was dated 02/12/2026, older than the 48-hour acceptance window. Production D1 currently has the `daily_market_rates` table but no saved snapshot rows; KV has a failed-attempt diagnostic and no official snapshot. Thus `/api/daily-rates` and `/api/prices` return HTTP 200 with zero official rows and status `unavailable`; the UI must keep prices hidden until a fresh dated report is fetched. Do not populate a rate from a stale report or infer a value.
- The separate `/api/rates` local market feed is not the Central Bank daily reference feed. It remains distinct and displays only source-dated Sanaa/Ibb and Aden quotes that pass its own freshness check; no old hard-coded fallback values are allowed.
- Security checks: admin login lockout remains 8 failures per IP+username and 30 per IP within 15 minutes; exact-origin CORS remains allowlisted; admin passwords, session secrets, GitHub token and VAPID private key stay in Cloudflare secrets, not in `www/`. Public-key route exposes only the VAPID public key. User-controlled text is sanitized and unsafe URL schemes are rejected.
- Worker suite now runs `node --test cloudflare-worker/*.test.mjs`; latest full run passed 94/94 tests, including D1/KV moderation delete coverage. Worker deploy and production checks succeeded on commit `3651e026d2be7fe53a0cb0aa3f959d81fa0a1476`; latest Worker health check run `48562973905` succeeded. Live Pages/Worker check run `48561599560` verified Pages HTTP 200, Worker `/health`, `/api/rates`, `/api/daily-rates` and `/api/prices` HTTP 200 with valid CORS and source provenance checks.
- Latest Pages deployment run `48561366835` built and deployed the website successfully. `build-android` and `publish-release` were `skipped`; no Android package or Play release was created. Release identity remains `1.0.412 / versionCode 430`. Keep Play production frozen and use `[pages-only]` for web/Worker changes.



## 2026-12-10 — follow-up after official print-endpoint retry

- Replaced the daily report URL with the Central Bank's print view: `https://centralbank.gov.ye/Home/ExchangeRateReport?page=&print=1&tmpl=component`. The parser still validates the canonical Central Bank host and `/Home/ExchangeRateReport` path, requires dated USD and SAR bid/ask rows, and enforces the 48-hour source-age / 12-hour fetch-age limits.
- Production retry against the print view also timed out at `2026-12-10T14:09:02.636Z`. Live web indexing still shows the official daily report date as `02/12/2026`, outside the freshness window. D1 `daily_market_rates` has zero saved rows; KV has only the failed-attempt diagnostic. Public `/api/daily-rates` and `/api/prices` must continue returning an unavailable status with no displayed rate rows until a new dated official report can be retrieved. Do not replace this source with an unrelated market feed or infer missing bid/ask quotes.
- Latest full Worker test run on commit `6bd3339bed35cf77536d8da48a3c249fca15a95c`: `98/98` passed. Cloudflare deployment/production verification run `48564221951` succeeded; Worker health/KV/GitHub/session/first-admin check `48564401589` succeeded. Pages shell and the v14 Service Worker/Admin Center were previously deployed successfully in Pages run `48561366835`; later commits changed only Worker tests/source, workflow checks, and project notes.
- Current protected application release remains `1.0.412 / versionCode 430`. The Pages build workflow's Android and Play release jobs remain skipped; no Google Play or Production changes were made.


## 2026-12-11 — owner-authorized 1.0.413 / 431 preparation

- Release freeze lifted by explicit owner instruction. The web source and privacy policy were updated to 1.0.413; the source library metadata was advanced to v19; developer contact was normalized to baraagpt6@gmail.com.
- Current candidate permissions include approximate and precise location in the Android manifest through scripts/patch-android-config.py. Runtime location is only requested after the user's explicit nearby-sort action, and is used locally.
- The existing closed-testing automation is the supported signed-AAB route because the Play upload keystore remains in GitHub Actions secrets. Do not use the debug keystore or generate a replacement upload key.
- Pages-only deployment may publish the web shell while leaving the Android and Google Play jobs skipped. The Play candidate must be built separately through the manual closed-testing workflow, which calculates the next version from live Play state and fails closed on an unexpected release state.
- Do not claim the Google Play Data safety form, Crashes & ANRs, owner role, or Dashboard checklist was edited/read unless the live Console UI confirms it.


## 2026-12-12 — Play Console application submitted; App content ready

### Verified Console status
- The Account owner `snahi2020@gmail.com` submitted the Production-access application (owner-reported). Read-only Console confirmation shown to the Admin account `baraagpt6@gmail.com`: "We have your application for production access", "We're reviewing your application form", and "Applied today, 12:52 AM." The Console says the review usually takes 7 days or less.
- App content `Need attention` tab: "You're all caught up" (no declarations need attention).
- App content `Actioned` tab: 11 declarations. `Data safety` is marked `In review`, last edited 11 Dec 2026. Ten other declarations are actioned: Privacy policy, Advertising ID, Health apps, Content ratings, App-level trader status and Terms of Service, Financial features, Government apps, Target audience and content, Ads, and Sign in details. Do not edit or resubmit any in-review declaration.
- Store listings: Default listing card is present and showed 19 visitors. The Console provides both Edit default listing and View default listing links.
- Production track: the page explicitly states "You don't have access to production yet." No draft can be created before Google grants Production access. No draft or release was created.

### Current release constraint
- Android remains at the tested stable `1.0.412 / versionCode 430`. Do not build, sign, upload or replace APK/AAB.
- Do not change GitHub Pages, Worker, app source, testers/cohort, Play workflows, Data safety, or any declaration with status `In review`.

### Next action after Google approval
- Once Play Console confirms Production access, use the Admin account `baraagpt6@gmail.com` to select the already-uploaded, completed Closed Test artifact `1.0.412 (430)` and create/submit its Production rollout in the Console.
- This is a promotion/release action using the existing artifact only. No new Android build, versionCode increment, or new AAB upload is required or authorized.
- Before submitting, verify the selected artifact is exactly `1.0.412 (430)` and the destination is exactly `Production`; after submission, verify the Console's resulting rollout status.
- Until Google's approval is received, the only remaining external gate is the Production-access decision.

### Documentation sync
- This status was recorded in `AGENTS.md` and `PROJECT_MEMORY.md` only, using `[pages-only]` documentation commits. No site, Worker, Android, release workflow, or Play Console state was changed by the documentation update.


## 2026-12-13 — Production release 1.0.412 (430) submitted for final review

- Google granted Production access.
- Production country targeting was saved as 178 countries/regions (177 selected country/region rows plus `Rest of World`).
- Created the Production release using the existing Play Console library App Bundle `1.0.412` / versionCode `430`. This reused the tested bundle; no APK/AAB was built or uploaded.
- Added the supplied Arabic release notes and submitted the Production rollout for Google's final review.
- Verified Console status: Production track `Active`; `Release 430 (1.0.412) in review`; `178 countries / regions`; `14 installs`. Publishing overview shows `Changes in review`.
- The submitted batch contained three changes: Production release `430 (1.0.412)` with `Start full rollout`, addition of 177 countries/regions, and addition of `Rest of World`.
- `Managed publishing` is `off`, so the release is configured to publish automatically after Google approves the Production release review. Until approval and rollout completion are confirmed, do not describe the app as publicly released.
- Data safety was not changed or resubmitted during the Production release submission.
- One non-blocking warning remains: no deobfuscation file is associated with the existing bundle. Preserve the bundle; do not make a replacement build or upload.
- Keep versionName `1.0.412` and versionCode `430`. No new Android build/upload or app/site/Worker/CI changes are part of this status update.


## 2026-12-13 — Production 1.0.413 / 431 submitted to Google Play review
- Owner-authorized Production candidate: `com.hubaish.guide`, versionName `1.0.413`, versionCode `431`, target SDK 36, minimum SDK 24.
- Artifact-only signed build succeeded in GitHub Actions run `49015582484` from commit `92606c65a328c884521adba007c516d044759b43`: https://github.com/baraagpt6-droid/hubaish-smart-guide./actions/runs/49015582484 . AAB size 9,245,809 bytes; SHA-256 `1112957e985c90a2966eb848485574fda5e53c648967fc9899e679281abea1cd`. CI and local signer checks matched the existing Play upload certificate.
- Verified local file: `C:\Users\baraa\Downloads\app-release.aab`.
- Play Console accepted the Production upload as `431 (1.0.413)`; supplied Arabic release notes were entered. Release was saved and `Send changes for review` was confirmed.
- Last verified Console status: Publishing overview = `Changes in review`; Production row shows `431 (1.0.413)`; `Managed publishing off`. Automated quick checks still displayed `Running quick checks for commonly found issues` at last read. Do not state that Google approval, public rollout, or release completion has occurred.
- App Content `Need attention` showed `You're all caught up`; `Actioned` contained 11 declarations. Data safety remained `In review` (last edited 11 Dec 2026); it was not modified or resubmitted in this release operation.
- Two non-blocking Play warnings: 8 devices lose support (2 phones and 6 tablets), all with 0 current installs, due to `android.hardware.location` being treated as required; and no deobfuscation file is attached (R8/ProGuard obfuscation is not enabled). Phone models shown: DSIC DS50 / DSIC Mobilebase DS50 and vivo PD1718 / Vivo vivo Y75A. The app requests geolocation only after an explicit location-sorting action. Any future optional-location fix requires a new, higher versionCode; do not replace uploaded code 431.
- Next checkpoint: verify automated quick checks finish and then await the actual Google review/rollout state. Do not claim 1.0.413 is public before Play Console confirms rollout.


## Web-only mobile shell and castle identity update — 2026-12-13

- Web/PWA shell updated on `main`; app release metadata remains `1.0.413 / versionCode 431`. No Android AAB build, signing, upload, or new Production release was performed.
- Removed the duplicate global top bar. The home view now starts with one responsive brand heading and the owner-supplied castle logo. The former language, theme, favorites, and notification controls were relocated into an app settings card in the More tab; preserve their existing DOM IDs and event wiring.
- Floating assistant visibility depends only on the splash lifecycle. It is hidden during `HUBAISH HERITAGE ARCHIVE` and becomes visible to all visitors after the splash is removed. It must never depend on admin login, `/auth/me`, or an authenticated session.
- Splash uses the castle logo and emits `hubaish:splashhidden` only after removing the overlay. `www/mobile-shell.css` provides phone breakpoints, `object-fit: contain`, and top/bottom safe-area handling; main content uses a compact 16px bottom pad.
- New logo source: `www/icons/hubaish-logo-source.webp`. Run `python scripts/generate-icons.py` to regenerate the PWA favicon, 192/512, maskable, Apple touch, Capacitor, and splash artwork. `scripts/apply-android-icons.py` writes future Android mipmap/adaptive resources but does not build an APK/AAB.
- Service Worker cache is now `hubaish-guide-v1.0.413-431-pages-community-offline-v22`. Keep offline shell, version guard, build verifier, and test expectations in sync when updating it.
- Locally prepared Google Play icon (512x512 RGBA) and feature graphic (1024x500 RGB) in the Arabic and English Fastlane listing asset folders. Seven Arabic phone screenshots were captured at 1080x2400: Home, Heritage, Digital Library, Market, Assistant, Services/Facilities, and Gold Partner. The Play Store asset validator accepts all seven screenshots.
- Google Play Console Main store listing has not been updated or submitted as part of this local preparation. Do not claim old screenshots were deleted or new assets saved/published until the authenticated Console workflow is completed.
- Build verification: `npm run build` passed on 2026-12-13. Focused `scripts/mobile-shell.test.mjs` passed 6/6; `scripts/ui-regression.test.mjs` passed 78/78; Play Store metadata/icon/feature/screenshot checks passed.


## Live facility duty and Gold Partner administration — 2026-12-13

- Added production D1-backed facility-duty APIs in the Cloudflare Worker. Public readers receive phone, current duty state, category, location, and last update only; they never receive PIN hashes or private report details.
- Facility owners update through the in-app modal using an administrator-issued 4-digit PIN. The Worker validates Yemeni mobile and landline formats (local and international), limits PIN attempts, writes to D1 with a `first-primary` session, and returns immediately visible updates. The modal requires an explicit duty-state selection and never defaults to “available”. Visitor number reports are stored privately and exposed only to a super administrator for review.
- `/admin` now includes a facility manager: add a health facility or pharmacy, edit location/category/phone/status, assign or rotate the owner PIN, inspect configured PIN state, and review incorrect-number reports. Existing seven health facilities remain `unknown` until an owner supplies a real number and duty status; do not infer availability.
- Confirmed the current production D1 tables and columns directly: `facility_duty`, `facility_duty_attempts`, `facility_duty_reports`, and `app_settings`. The seven seeded facility records all have empty phone/PIN and `unknown` duty status.
- Official administration WhatsApp default is the published administration/follow-up channel `+90 536 564 87 31` (`905365648731`). It is stored in D1 `app_settings`, returned through `/api/gold-partner/config`, displayed in the Gold Partner card with copy, and editable by super admin in `/admin`. Empty/invalid values are rejected.
- Gold Partner card now offers a direct WhatsApp request with a prepared message and retains the separate internal form.
- Worker commits: `6240976b6b62fb0ea312cf298ce0917a1cd3c623` (facility APIs) and `797849e4b3b23bca6a4ddfa0cf1a4b0d0d95aa84` (reject availability without a phone). Production Worker health, `/api/gold-partner/config`, and `/api/facility-duty` returned HTTP 200 after deployment; official WhatsApp value matched the setting.
- Build verification: `npm run build` passed; worker unit tests include the four facility-duty tests; facility/community integration tests passed 21/21; UI regression tests passed 78/78. App version remains `1.0.413 / versionCode 431`.
- Captured seven Arabic store screenshots at 1080x2400, including Home, Heritage, Digital Library, Market, Assistant, Services/Facilities, and Gold Partner. Play listing assets passed local verification: 512x512 RGBA icon, 1024x500 feature graphic, and all seven phone screenshots.
- Google Play Console Main store listing has not yet been changed or submitted. The available remote browser tab is signed out; only claim screenshots were uploaded or changes sent after confirmation in the authenticated Console session.
- No `.github/workflows` file was modified. No AAB was built or uploaded. No Data Safety form or Production release was changed.


## Google Play Store listing assets submitted — 2026-12-13

- Updated the authenticated Google Play Console Default store listing (Arabic) under the owner Chrome session. Replaced the Main store listing app icon with the current castle logo (512x512), replaced the feature graphic (1024x500), and added the new facility-duty and Gold Partner screenshots (1080x1920 each) to Phone screenshots while retaining the existing screenshots.
- The two new phone screenshots were regenerated at the accepted 9:16 ratio after checking the Play Console requirement. Facility screenshot has an empty phone and PIN and shows the default duty state as “available” only inside the owner update form; no facility number or real availability was invented. Gold Partner screenshot displays the verified administration channel +90 536 564 87 31.
- Saved the Default store listing and submitted exactly 2 store-listing changes from Publishing overview. Console now displays “Changes in review”. This records submission only, not approval or publication.
- The submission was for Store listings only. No Production rollout, release artifact, Play App Content, or Data safety form was changed in this step. Existing app release identity remains 1.0.413 / versionCode 431.
- Worker production endpoints remained healthy (HTTP 200). Production D1 has the four facility-duty/settings tables and seven facility records with empty public phone/PIN values and `unknown` duty status. No real facility contacts were invented.
- Final local validation: `npm run build` passed (163 verification tests); facility/community focused tests passed 26/26. The current form defaults to `available` only as an initial selectable form value when no persisted duty state exists; the public record remains `unknown` until the facility owner submits a verified update using the admin-issued PIN.
- Current pending checkpoint: wait for the Store listing review result in Publishing overview. Do not report that the new listing assets are live/approved until the Console status confirms it. Do not initiate an Android build or Production rollout without a separate explicit request.

## Android 1.0.414 / 432 release preparation — 2026-12-13 (current checkpoint)

- Updated the canonical Android/web release identity to 1.0.414 / versionCode 432 and the Service Worker cache to v23. The native Android project was synchronized locally using Capacitor 8. The castle logo is now generated into PWA icons, all Android mipmap densities, adaptive icon resources, and native Android splash resources for portrait, landscape and night variants. Native Splash images were visually inspected after running the same `npx capacitor-assets generate --android` step used by the Play workflow; this replaced the old blue Capacitor mark and white background.
- The feature graphic is generated from the new castle icon at 1024x500. Play metadata has eight 1080x1920 RGB phone screenshots for each of Arabic and English (16 files total): Home, heritage, digital library, market, assistant, services/facilities, the facility PIN update form, and the Gold Partner package. The screenshots use synthetic display-only public facilities with empty phones and `unknown` status; no real facility number or PIN is shown. The Gold Partner card displays the approved administration WhatsApp number +90 536 564 87 31.
- Local validation passed on 2026-12-13: `npm run build` (163/163), `node scripts/verify-play-store.mjs --require-screenshots` (bilingual 512x512 icon, 1024x500 feature graphic, and all 16 phone screenshots), and `python scripts/verify-android-web-assets.py` (52/52 mirrored assets). Android Gradle/manifest synchronization and generated launcher/Splash resources completed locally. These local checks are not an AAB signing/build result.
- Read-only Google Play API monitor run 49039435079 (checked 2026-12-12 23:21 UTC) confirmed: Hubaish Closed Test has exactly one completed release at versionCode 430 / versionName 1.0.412 and zero versioned drafts; Production has exactly one completed release at versionCode 431; highest uploaded/bundled code is 431; versionCode 432 was not present at that read. The version resolver now requires this exact split-track state, zero Closed Test drafts, no in-progress rollout on either track, and 432 unused before allowing a 1.0.414 preview draft.
- An earlier `preview_draft` attempt (run 49039209015) was rejected before build/upload because the initial 432 guard incorrectly expected Closed Test 431 and empty Production. The monitor exposed that 431 is already in Production, while Closed Test remains 430. No Play upload or track mutation occurred in that attempt.
- A general Android side-build run 49039179171 used the GitHub run number (614) instead of the Play API resolved versionCode and therefore was not a valid Play release artifact. Its artifact 16644433316 was deleted. It was never uploaded to Google Play and must not be reused.
- Current next step: run the corrected `preview_draft` workflow and confirm it resolves/signs/uploads exact versionCode 432 as a draft on Hubaish Closed Test only. After a fresh API read-back of that exact draft, it may be promoted to completed on the same Closed Test using `publish_approved_release` and `expected_version_code=432`.
- Production remains at completed versionCode 431. Production upload/rollout and Apply for production remain Account-owner-only per the release policy above; no Production change, Data safety update, or Play App content change was made in this preparation checkpoint.
- GitHub Pages and Cloudflare Worker were previously verified at HTTP 200 for the current 1.0.414 web deployment; the Worker public facility-duty API still returned seven `unknown` records with blank phone numbers, and the Gold Partner config returned the official administration number. Recheck after the next pushed commit.

## Home spacing and floating utility controls — 2026-12-15

- Tightened the mobile home content gap below the sticky global header by removing the duplicated top safe-area padding from `.container`. The header remains responsible for the status-bar safe area.
- Moved the daily utility launcher to the same left-side floating-control stack, directly above the Hubaish AI assistant. Its menu opens as a compact 2×2 grid for Weather, Exchange Rates, Prayer Times, and Qibla.
- Utility shortcuts now target the actual live `حبيش الآن` panels: weather, exchange/local rates, and prayer. Qibla scrolls to the separate additional-tools compass card.
- Both floating controls hide while the page is moving (scroll, touchmove, or wheel) and return after scrolling settles. Reduced-motion preferences are respected by the CSS transitions.
- Service Worker cache is `hubaish-guide-v1.0.418-436-pages-community-offline-v35` so users do not retain the previous quick-launch routing.
- Validation on 2026-12-15: focused UI tests 22/22, full repository test suite 329/329, `npm run build` verification 198/198, Capacitor Android sync passed, and Gradle `assembleDebug` succeeded. Pixel_7 emulator smoke checks confirmed all four shortcut destinations and the floating-control hide/restore behavior.
- Release guard for this task: project metadata remains 1.0.418 / Build 436. Debug APK only was installed on the emulator. No AAB was generated, and no Play Console upload or Production rollout was performed.

## UI, services and marketplace QA continuation — 2026-12-15

- Reordered the six Hubaish service shortcuts to appear at the top of the Services hub after the tab container is initialized. The mobile grid uses two columns and expands to three columns on wider screens.
- Advanced the offline asset cache to hubaish-guide-v1.0.418-436-pages-community-offline-v41.
- Corrected Light Mode so the page canvas stays ivory (#F6F8F7) while the launch splash retains its dark emerald surface. Active gold exchange, tab and transfer-share controls use dark emerald text for contrast.
- Reworked the public market filter row into a horizontally scrollable five-category rail with a permanently visible «الموثّقون فقط» control. Removed the duplicate market verification button while preserving the central /api/verified registry and its badges/filtering behavior. The Services page keeps its separate verification control.
- Emulator checks covered Home, Services, Market, Heritage, More, the account dialog, and the Exchange Rates tool sheet. Checked both Light and Dark themes, account tab switching, opening/closing the daily-tools sheet, market category scrolling, and the single verification control. The final emulator state was restored to Home in Light Mode.
- npm run build passed all 200 repository tests. npx cap sync android succeeded. android/gradlew.bat assembleDebug --no-daemon completed successfully and the Debug APK was installed on the emulator.
- Verified installed Android package com.hubaish.guide, version 1.0.418, versionCode 436, target SDK 36. The recent emulator log check contained no FATAL EXCEPTION, Chromium error, or Capacitor console error.
- Account login, signup and password-reset tabs render and switch. Email OTP remains unavailable until the administration configures RESEND_API_KEY or BREVO_API_KEY and AUTH_EMAIL_FROM. Google sign-in remains unavailable until the server-side Google authentication configuration is supplied. No credentials were added to the repository.
- The seller-shop D1 migration remains local and unapplied. No Cloudflare Worker deployment, live D1 migration, Play Console action, AAB generation, Production change, or main branch update was performed.
- QA screenshots are retained locally under review-screenshots/. Generated .wrangler state and Python bytecode are excluded from source backup.



## Heritage gallery media, app sharing and Android QA — 2026-12-15

- Added the heritage image-frame renderer in \`www/heritage-frame.js\` and \`www/assets/heritage-frame.css\`. The composition uses a 1080×1350 Cairo canvas, antique-gold heritage styling and a full-image fit without cropping. Visitor photo contributions are composed as WebP before submission; the client caps the resulting image at 380 KiB.
- Added visitor video submission with multipart upload, XMLHttpRequest progress, MP4/WebM validation and a 20 MiB limit. The review workflow keeps new photo/video submissions pending until a super administrator approves them. The gallery and moderator review show photographer and village/location credit.
- The Worker supports an optional \`MEDIA_BUCKET\` R2 binding for larger video files. The binding remains commented out in \`cloudflare-worker/wrangler.toml\`. Without R2, the compatible KV path is limited to videos up to 10 MiB; larger files return an explicit unavailable response. The repository changes do not create a bucket, activate a binding, run a D1 migration or deploy the Worker.
- Added one «مشاركة التطبيق» control to the Home portals heading without changing the nine portal cards. It shares the official Google Play URL \`https://play.google.com/store/apps/details?id=com.hubaish.guide\` through Web Share where available, then falls back to Clipboard API and a legacy copy path. The Arabic, English, Turkish and French labels/messages are localized.
- Advanced the Service Worker cache to \`hubaish-guide-v1.0.418-436-pages-community-offline-v47\`; the build verifier and cache tests now use v47.
- Validation on 2026-12-15: \`npm run build\` passed 209/209 tests; \`scripts/ui-regression.test.mjs\` passed 89/89; \`scripts/heritage-gallery-media.test.mjs\` passed 6/6; \`npx cap sync android\` passed. Android Debug compiled successfully with Temurin JDK 21 and the installed APK launched on \`emulator-5554\`.
- The installed package was confirmed as \`com.hubaish.guide\`, versionName \`1.0.418\`, versionCode \`436\`, targetSdk \`36\`. The Debug APK is \`android/app/build/outputs/apk/debug/app-debug.apk\` (22,078,123 bytes). Tapping the home share control on the emulator showed «تم نسخ رابط التطبيق.» because this WebView did not expose \`navigator.share\`; the clipboard fallback path worked. No app-process fatal exception or Capacitor error was found in the post-test log.
- The comprehensive \`scripts/audit-runtime.mjs\` Playwright run did not complete successfully. Several legacy test assumptions were corrected (splash timing, current library placement/contents, atlas placement and More-panel ownership), but the latest run still exited after about two minutes without a useful diagnostic beyond its first output line. Do not mark the full runtime audit as passed until it completes with exit code 0.
- Android output is Debug only. No AAB, Play Console upload, Production rollout, Worker deployment, D1 migration, or live R2 binding was performed. Work remains on branch \`dev\`; \`main\` was not changed.

- This update supersedes older entries stating the active work remained on branch dev or that main was untouched. The verified starting branch for this task was main and it was synchronized with origin/main before edits.
## Release and Zero-AAB Live Ops update — 2026-12-22

- Owner-requested candidate: `1.0.424 / 442`. Last confirmed Production release before this candidate: `1.0.423 / 441`, completed at 100% (owner supplied state). Do not mark 442 released before the Google Play API read-back confirms it.
- Worker `hubaish-cms` was deployed with `--keep-vars` as version `e80a238a-8d21-4010-ab61-c1ca754f79fa`. D1 `config_version` advanced from 4 to 5 after adding only the existing advisory emergency numbers 191 and 199 in `app_content_items.section='emergency_numbers'`. D1 `latest_version` remains `1.0.421`; `feature_flags={}`; preserve `PLAY_REVIEW_ENABLED=1`.
- D1 remote backup before emergency number update: `C:\Users\baraa\AppData\Local\Hubaish-D1-Backups\hubaish-smart-guide-20261222-022714-before-emergency-numbers.sql`; 36,369 bytes; SHA-256 `C80668CE9810275D425DB5F657F1C43CE5C1A192CC71369A19E08C56B4AC7DF5`.
- Live Worker smoke tests returned HTTP 200 for `/public/app-content`, `/public/app-config`, `/public/app-content?section=emergency_numbers`, `/api/daily-rates`, `/api/exchange-rates`, `/api/status`, `/identity/public/media-directory`, `/api/services`, `/api/lost-found`, and `/api/service-faults`. Public app-content returned 7 records; protected internal note not present; emergency section returned exactly the two current numbers.
- Current Service Worker cache: `hubaish-guide-v1.0.424-442-self-healing-v98`. It includes the 15 local font subsets, library artwork, application icons, runtime guard, feature visibility CSS and last-known-good recovery paths.
- Final `npm run build`: exit code 0; 444/444 main JavaScript and Worker regression tests passed. OCHA, Android TTS, Keystore storage, Debug CSP, Google Credential Manager and Install Referrer checks passed.
- `npx cap sync android` succeeded. `scripts/verify-android-web-assets.py` confirmed 55/55 canonical web assets match the generated Android WebView bundle. `git diff --check` passed.
- Local Debug APK: `android/app/build/outputs/apk/debug/app-debug.apk`, 16,315,495 bytes, SHA-256 `0BC7E96FC1F1C39EBAC1B603DDD57EFDFCEE8733299C6C882A0D364B796A4619`. Package `com.hubaish.guide`, versionCode 442, versionName 1.0.424; APK Signature Scheme v2 verified. Debug certificate is not the Play Upload key and must never be used for Production.
- Both `.github/workflows/build-production-aab.yml` and `.github/workflows/publish-production-442.yml` parsed as YAML. Build preflight checks Production 441 and Closed Test 430 before building, uses the Play Upload keystore secrets, exports certificate fingerprints and provenance, and produces an artifact without publishing. The publisher consumes that exact artifact and uses `ERROR_IF_IN_REVIEW`.
- No 442 AAB has yet been built by GitHub Actions, uploaded to Google Play, or published. Keep D1 `latest_version=1.0.421` and reviewer access enabled until public Play Store availability is verified.
- Cloudflare KV list/read for telemetry aggregates was blocked by the free daily usage limit (`10048`); do not retry until quota resets. The telemetry endpoint itself passed its Worker regression tests.
- Google Play App access, Data safety, App signing certificate SHA-1, and Android Vitals were not confirmed because no visible headed Chrome session for the owner's Google Play Console was connected. Do not replace that with a background browser session.
- See `AGENTS.md` and `docs/LIVE_OPS_PLAYBOOK.md` for current durable Zero-AAB procedures.

## Production 1.0.424 / Build 442 publication — 2026-12-22

- GitHub commit `c18beaaa3e8ffdd19d3d91bcac8a9813b268c556` was pushed to `origin/main` by an ordinary fast-forward push. Repository status was clean immediately after the push.
- Artifact build workflow run `50878976345` completed successfully. Its read-only Play preflight confirmed Production 441 and preserved Closed Test 430 before building. The workflow emitted a signed artifact only and did not publish to Play.
- AAB: `hubaish-smart-guide-1.0.424-442.aab`, 8,387,248 bytes, SHA-256 `b1d03c8004369b869258c713eafbef1a71e4f997e8080c32da7060d883fdb48e`. Signed artifact Upload certificate: SHA-1 `e0295d1191222324fd3f282718f83f148835e400`; SHA-256 `f45f803ce24e3428af262ec0e3669bb758d4647ce3d59bf62fd0fb1840a6b45b`. The signer matches the existing Play Upload key.
- Publisher workflow run `50879743222` completed successfully with result `production_completed_100`, `production442Completed=true`, review guard `ERROR_IF_IN_REVIEW`, and `closedTest430Preserved=true`. The workflow read the Production track after commit and confirmed one completed release at versionCode 442. No in-review cancellation was performed.
- Following the successful Play track read-back, a fresh D1 export was saved before changing `latest_version`: `C:\Users\baraa\AppData\Local\Hubaish-D1-Backups\hubaish-smart-guide-20261222-032438-before-latest-442.sql`; 38,432 bytes; SHA-256 `EB6B465421C9208D1E71BAAD6048F12ED53E55E0C296329855C66A67792DFECC`. The conditional update changed `config_version` 5 to 6 and `latest_version` 1.0.421 to 1.0.424; minimum versions stayed 1.0.420 and flags stayed empty.
- Live Worker read-back after the D1 change returned HTTP 200 for `/public/app-config`, `/public/app-content`, `/public/app-content?section=emergency_numbers`, `/api/daily-rates`, `/api/exchange-rates`, and `/api/status`. Public content contained seven items and did not expose the protected note.
- A public Play Store page fetch was not available in the web client. Google Play Publishing API track commit and read-back confirmed Production `completed` at 100%; the D1 version promotion was based on that authoritative track state.
- The Play Console UI screens for App access, Data safety, Play App Signing certificate SHA-1 and Android Vitals were not inspected because no visible headed Chrome session was connected. Do not substitute a background browser for those authenticated UI checks.

## Live Ops / release continuation — 2026-12-22

- Completed a pre-write remote D1 export before updating live public content. Backup path, byte count and SHA-256 are recorded in AGENTS.md; it is outside the repository.
- Deployed Worker hubaish-cms version 91442ce1-e6ec-43b8-a753-670331aae301. Production D1 ended at config_version=10; latest_version intentionally stays 1.0.424; minimum app/support versions stay 1.0.420. /public/app-config and /public/app-content returned HTTP 200 with ETags hubaish-app-config-v1-10 and hubaish-app-content-v1-all-10.
- Published/updated seven target profile/merchant records in D1 without duplicates; live public collection returned nine items. Added Zaid.Ai and Tareq Al-Namnam (15 services), completed Ali Ahmed Abd Qasim's biography/books/memberships/judging lists, completed Mohammed Ali Mohammed Al-Shater's public biography and contact links, cleaned Mohammed Ahmed Muqbil Rafiq, and completed Judge Ezzadin Al-Omawi's positions/specialties. Alzogri's duplicate location text was removed and its verified WhatsApp channel label corrected.
- Historical publication-consent booleans for Rafiq and the judge remain false; written owner authorization is separately recorded with date 2026-12-22. Do not backfill or forge a historical consent event.
- The shared Turkish number was found on the earlier Al-Shater row as well as Ali's; no evidence confirmed the Sheikh's ownership. It is now linked only to Ali. Five Ali photo files were not found in accessible local project assets/R2; no URL or placeholder is invented.
- Public media profile cards now use a full-profile dialog for nested profile fields/lists. hubaish_pen is separate from the image archive. merchants_creators_services has its own card section. www/references.html is read-only with the 13-reference/four-category registry; editor preserved under tools/sources-editor.html, not in www/ or the public app shell.
- Central public sanitizer added to Worker and client publish CLI. It strips finance tier/bucket keys, editor/owner notes, forbidden badge phrases, undefined/null display strings and tracking query params. International numbers render isolated LTR and tel:/wa.me links have LTR direction.
- Release candidate is 1.0.425 / 443; cache v99. npm run build passed 446/446; focused Worker/content/source/phone tests passed 33/33; Capacitor sync succeeded; root and offline CSS copy matched byte-for-byte. Debug APK installed on Pixel_7 and reports versionCode 443, versionName 1.0.425, targetSdk 36; it is not a Play artifact.
- AAB build/publisher workflows and scripts for 443 use existing Play upload-signing fingerprint checks, exact build provenance, baseline Production 442, protected Closed Test 430 and ERROR_IF_IN_REVIEW. No GitHub build/publish run has been dispatched yet. No AAB is yet available and no Production rollout for 443 is claimed. Keep D1 latest_version=1.0.424 until the publisher confirms a 100% Production release; never cancel an in-review change.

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


## 2026-12-22 — Ali / Tareq relocation preflight (no mutation performed)

- Owner requested moving Ali Ahmed Abd Qasim from `hubaish_pen` and Tareq Al-Namnam Design from `merchants_creators_services` into `media_directory` (إعلاميو حبيش), preserving all existing media-directory, gallery, references, and consent data.
- Read-only D1 inspection found the move is not applied: Ali currently has the D1 row UUID `42200000-0000-4000-8000-000000000005` in `hubaish_pen` with slug `ali-ahmed-abd-qasim-poet`; Tareq has UUID `42200000-0000-4000-8000-000000000007` in `merchants_creators_services` with slug `merchant-tareq-al-namnam-design`. Both contain the full requested biography/profile arrays and social links. Both have empty attachments. The five requested Ali image filenames were not verified as available assets; do not invent image URLs.
- D1 before any write: `config_version=10`, `latest_version=1.0.424`, `min_app_version=1.0.420`, `min_supported_version=1.0.420`. Section counts: `hubaish_pen=1`, `merchants_creators_services=1`, `media_directory=5`.
- A pre-write D1 export completed with bookmark `00000281-00000000-00005149-da086a18cb670c2321d123ecdfc23471`; export object filename `137b141b-3a49-4dd3-b455-1e41523a07c3-00000281-00000000-00005149-da086a18cb670c2321d123ecdfc23471.sql`. The export is retained by Cloudflare; no local copy was confirmed because no authorized device was connected.
- Public read snapshot: `/public/app-config` advertises config version 10 and ETag `W/"hubaish-app-config-v1-10"`; `/public/app-content` advertises config version 10 and ETag `W/"hubaish-app-content-v1-all-10"`. The public JSON read still shows Ali under `hubaish_pen` and Tareq under `merchants_creators_services`.
- Verified client behavior: `www/media-directory.js` consumes the live `media_directory` section and exposes a full-profile dialog; the phone renderer uses LTR BDI and the stylesheet declares `unicode-bidi:isolate`. `www/live-app-config.js` empties and hides a live section when it has no records. `www/references.html` remains a standalone searchable references registry with no editing controls.
- Important current Worker discrepancy: the deployed `hubaish-cms` script's `itemFromRow` currently assigns `data = parseStored(row.data_json) || {}` and returns that object without a public-data denylist. The public JSON read included `owner_publication_authorized`, `owner_publication_authorized_at`, and `owner_publication_basis` on existing media records. Therefore the previously documented public sanitizer cannot be considered verified on the currently deployed Worker. Do not deploy the protected local `cloudflare-worker/` source over this live deployment; prepare and test an isolated patch against the live source before any future Worker publish.
- Rafiq and Judge historical `consent_published=0` values were only read; they were not changed. No D1 writes, Worker deploy, Play changes, or app-code changes were performed in this preflight.
- Execution blocker: Bridge Control Delegate failed internally and Remote Desktop Commander reported no connected devices; Browser access also had no originating browser context. Therefore the prescribed `publish-live-content.mjs` command could not be run with the owner's authenticated super-admin session, and the visible Play Console review state could not be checked. Do not claim the relocation or Play release completed. Keep `latest_version=1.0.424` until Production availability is independently confirmed.
- Repository checkpoint at the start of this audit was `aeaccb042c410f7b0f2ea1082d22cfe4a7b18d15`. Pages workflow run `50974298795` completed successfully. Signed artifact-only AAB workflow run `50974369424` completed successfully for `1.0.425 / 443`; that artifact was not submitted to Play.


## Production 1.0.426 / Build 444 — completed — 2026-12-22

- Final tracked repository commit: `5e69956c0a5656e6850517149ca33c4723589b80` on `main`, pushed by ordinary fast-forward. Repository status was clean after the push. This commit follows `ff5e853aff34fe521c84efd45d48fbc4cb9e41a0` (core release) and `1f379f93f9c8df9d6a065d7a1356d00fb9550be9` (CI version verification fix).
- The public Worker sanitizer is deployed to `hubaish-cms` version **560**, active at 100%. Active deployment ID: `dcf3ebc4-a372-4ff9-a9ea-015ae2a5de27`; Worker version ID: `08b76b9f-3e3f-4c5e-8e02-45ae8b9929e9`. `/health` returns `ok=true` and `kvGetOk=true`. Public sanitizer unit test is included in the passing Worker suite.
- D1 media relocation was executed as a guarded single D1 batch after a pre-write export. Ali Ahmed Abd Qasim is published in `media_directory` with 4 memberships, 6 solo books, 5 shared books, 4 judging entries and his supplied Facebook/WhatsApp links. Tareq Al-Namnam Design is published in `media_directory` with all 15 services and the clean Facebook, Instagram and Telegram links. The old source rows are retained as inactive drafts; neither legacy section contains an active published record. No duplicate media-directory entry was created.
- Both relocated rows have no image/logo attachments. The five named Ali image files were not found in the repository or accessible Downloads locations; no placeholder or invented URL was added. His supplied WhatsApp number remains LTR in the existing isolated phone renderer.
- Rafiq and Judge historical `consent_published` values remain `0`; no historic consent boolean was backfilled. The existing source rows and attachments were preserved.
- Public JSON verification after Worker deployment and again after version promotion returned HTTP 200 for `/public/app-config`, `/public/app-content`, `/public/app-content?section=media_directory`, and `/public/app-content?section=hubaish_pen`. The recursive scanner found **0 internal field/text leaks**. After promotion, ETags were `W/"hubaish-app-config-v1-12"`, `W/"hubaish-app-content-v1-all-12"`, `W/"hubaish-app-content-v1-media_directory-12"`, and `W/"hubaish-app-content-v1-hubaish_pen-12"`. Public content contained 9 records: 7 media-directory records and 2 emergency-number records.
- D1 after Play confirmation: `config_version=12`, `latest_version=1.0.426`, `min_app_version=1.0.420`, `min_supported_version=1.0.420`. The latest-version promotion was a conditional single-row update from config version 11 / latest 1.0.424 only after the Play publisher report confirmed Production 444 at 100%.
- D1 export immediately before latest-version promotion: `C:\Users\baraa\AppData\Local\Hubaish-D1-Backups\hubaish-smart-guide-2026-12-22-before-latest-426.sql`; 55,612 bytes; SHA-256 `FCFD89C593135508557225A9EB79EBBC9E62CB3623D34C7A528642F8340D37D6`. Earlier pre-migration backup remains separately preserved as `C:\Users\baraa\AppData\Local\Hubaish-D1-Backups\hubaish-smart-guide-2026-12-22-before-media-migration.sql`; 48,155 bytes; SHA-256 `9AE526D23801DEF3B7B6475DED38776C03F9CCD3FA440D8EC78122FC82E5B407`.
- Release workflow run **50990098861** completed successfully for the exact commit above. Signed AAB: `hubaish-smart-guide-1.0.426-444.aab`, 8,381,303 bytes, SHA-256 `671d16ed86b27a6e18a5c00daf2175071eb252794c2551564d07239a4adbe36c`. Upload certificate matched the existing Play Upload key: SHA-1 `e0295d1191222324fd3f282718f83f148835e400`; SHA-256 `f45f803ce24e3428af262ec0e3669bb758d4647ce3d59bf62fd0fb1840a6b45b`. `build-source.json` recorded repository `baraagpt6-droid/hubaish-smart-guide.`, branch `main`, commit `5e69956c0a5656e6850517149ca33c4723589b80`, and run ID `50990098861`.
- Publisher workflow run **50990660036** completed successfully. Its saved report `play-production-444-report.json` confirms `result=production_completed_100`, `production444Completed=true`, `reviewGuard=ERROR_IF_IN_REVIEW`, `productionPreflight442Confirmed=true`, and `closedTest430Preserved=true`. No in-review change was cancelled.
- GitHub Release `v1.0.426`: `https://github.com/baraagpt6-droid/hubaish-smart-guide./releases/tag/v1.0.426`. APK asset `Daleel-Hubaish-v1.0.426-build444.apk` is 13,852,927 bytes, SHA-256 `ea7b6ba3285f9818571382d0010705c2fe9550d3f77f8137201c43eb4eae14da`; APK signature verifies and package metadata is `com.hubaish.guide`, versionCode 444, versionName 1.0.426, targetSdk 36.
- The first AAB attempt (run 50986704742) failed only because Maven Central returned HTTP 429 for Android dependencies. The follow-up fix is in commit `5e69956`: the Maven mirror helper now scans generated Android files plus installed Capacitor Android modules and covers each module-level `mavenCentral()` repository. New regression suite `scripts/test-android-gradle-repositories.py` passed 4/4; the successful AAB run confirmed the mirror step completed before Gradle.
- Final `npm run build` passed **451/451** tests. Complete Worker suite passed **190/190**; focused sanitizer/media-directory tests passed; Capacitor sync succeeded; `scripts/verify-android-web-assets.py` verified **55/55** Android WebView assets; `git diff --check`, release-script Python compilation, and YAML parsing passed.
- Service Worker cache: `hubaish-guide-v1.0.426-444-self-healing-v100`.
- GitHub Pages workflow run **50986713214** reports successful build/deploy, but the official Pages URL `https://baraagpt6-droid.github.io/hubaish-smart-guide./` still returned HTTP 404 in direct external probes (including the index URL). Do not describe Pages as publicly accessible until a direct HTTP 200 is observed. Repository name was not changed.
- Browser-based visual QA at 390×844 could not be completed because local Chromium was not installed and the connected browser profile was unavailable. Automated UI/content tests passed, but this is not a substitute for visual review.
- Manual follow-up only: Play Console App access/Data safety/Android Vitals screens were not visually inspected; Ali's five requested image files remain unavailable; historical source does not confirm ownership of the shared Turkish phone for Sheikh Mohammed Ali Al-Shater. Do not alter Rafiq/Judge historical consent values.


## 2026-12-22 — Mobile gallery separation, store asset preparation, and live Play/Pages verification

- Local repository remains on `main`, based on `b8fd7aa3898498178a3e7703e64ed6486156e76e`; no commit or push was made during this continuation. No Cloudflare Worker or D1 writes were made.
- Fixed the More-pane routing so the media gallery contains only media/archive content. The read-only references shortcut and its reference list now live under Explore; the community join section now lives under Contribute. The community join CTA is a full-width, 46px-minimum touch target with responsive text wrapping and explicit light-mode styling. Updated the mirrored `www/assets/app.js` to remain byte-identical with `www/app.js`.
- Added regression coverage in `scripts/more-gallery-separation.test.mjs`. Focused UI/source regression batch passed 184/184. Full `npm run build` completed with exit code 0 and 451/451 checks; Android TTS, Keystore/Debug CSP, Credential Manager, Install Referrer, OCHA and Worker checks also passed. `git diff --check` passed. Service-worker cache identity was advanced consistently from v100 to `hubaish-guide-v1.0.426-444-self-healing-v101` in `www/sw.js`, build verification and dependent tests.
- Local Chrome/Playwright viewport verification at 390x844, Arabic RTL, against the local repository server confirmed: gallery has no sources card or community CTA; Ali and Tareq are absent from gallery; references appear under Explore; the community CTA appears under Contribute at 46px height and full container width. The public app's earlier read-only audit showed 19 media-directory results with Ali Ahmed Abd Qasim and Tareq Al-Namnam each exactly once and their complete profile dialogs available. No new images were fabricated.
- Live public D1 read-only snapshot remains `config_version=12`, with 9 public records: 7 in `media_directory`, 0 in `hubaish_pen`, and 0 in `merchants_creators_services`. No D1 edits were made.
- Before modifying store image files, preserved seven original source/listing assets with their original SHA-256 values under `play-store/assets/original-backup-2026-12-22/` (AR/EN icon and feature graphic, source icon-only, source foreground icon, approved Android launcher icon). The backup set was hash-verified.
- Prepared deterministic local Play-store artwork only; these files have not been uploaded to Play Console and no `ic_launcher`/Android launcher assets were changed. New AR and en-US icons are opaque PNG 512x512 and byte-identical (122,675 bytes; SHA-256 `9eccb311eab2a987db2ec7637188f5d37df39181d2a178cabfff1a985301511e`). New AR feature graphic is opaque PNG 1024x500 (128,809 bytes; SHA-256 `c5fd0749d2e575a8195a04c3ce385b38c7bf95ab40beebdcb59448255a0c896e`); new English graphic is opaque PNG 1024x500 (134,092 bytes; SHA-256 `26d597fc37f975b35a85f780f65c319d9d58095d943985126cf158fe86a3675b`). Previews were checked at 48px and 96px against dark and light backdrops; the crimson wordmark spans about 75% of icon width and 65% of icon height. The same logo elements and emerald/crimson/gold palette were retained.
- Visible Play Console account verified as `baraagpt6@gmail.com` / `baraa gpt`. Test and release page showed Production `1.0.426`, rollout `100%`, and the Closed Test entry `1.0.412`; no testing track was changed. Production > Releases showed version `1.0.426` available on Google Play as one version code, released on Dec 22 at 2:58 PM. Home previously showed one publishing submission in review, Publishing overview showed Managed publishing off and a blank body, and Home showed 0 open policy tasks. No new release was started.
- The Default store listing was opened read-only. Current app name is `دليل حبيش الذكي`; short description is `دليل رقمي لمعالم حبيش وتاريخها ومدارسها وحصونها وقراها وجغرافيتها.`. Current uploaded `icon-512.png` and `feature-graphic-1024x500.png` were visually confirmed to be the older small-logo designs. Six existing phone screenshots were listed in the editor. No text, assets, screenshots or store listing changes were saved. The release-note “What’s new?” text/date was not inspected in this continuation.
- Play asset upload and any `1.0.427 / 445` release were deliberately left pending while a submission was visible as in-review. App access reviewer email, Data safety form, Android Vitals, Inbox, and full Policy status screens were not confirmed. Do not claim these checks were completed. `PLAY_REVIEW_ENABLED=1` and the approved reviewer email were not changed in this continuation.
- GitHub Pages API still reports repository `baraagpt6-droid/hubaish-smart-guide.` (public, Pages enabled, source `main`, workflow build type, no CNAME). Latest Pages deployment for commit `5e69956c0a5656e6850517149ca33c4723589b80` reports success (workflow run `50990076835`). Repeated direct `curl.exe` reads returned HTTP 200 with 212,814 bytes and Hubaish title/content for both `https://baraagpt6-droid.github.io/hubaish-smart-guide./` and `/index.html`. Worker privacy policy and data-deletion pages returned HTTP 200 (55,284 and 16,008 bytes). PowerShell `Invoke-WebRequest` intermittently returned 404 for Pages earlier in the same session while `curl.exe` returned 200; keep the direct-curl verification as the confirmed result and do not assert a resolved root-cause beyond this observed client/path discrepancy. Repository name and Pages configuration were not modified.
- Only outstanding owner decisions recorded here: (1) no historical consent event was backfilled for Rafiq or Judge Ezzaldeen; (2) available source evidence still does not confirm ownership of the shared Turkish number by Sheikh Mohammed Ali Al-Shater; (3) the five requested Ali profile photographs remain unavailable in verified project assets, so no image URL was invented.
- Working tree contains the local code, tests, cache-version, asset script, optimized store images and original backups described above. No release AAB, Google Play submission, production deployment, or D1 version promotion was performed in this continuation.


## 2026-12-22 — Final correction after Play store asset submission and Android vitals review

- **Store artwork is now uploaded and submitted to Play review** (the prior entry above was a pre-upload snapshot). Both Arabic `ar` and English `en-US` Default store listings now associate exactly one optimized 512x512 icon and one optimized 1024x500 feature graphic. The older asset associations were removed from the listing after confirming the Dec 22 uploads; original bytes remain in `play-store/assets/original-backup-2026-12-22/`. The improved icon uses the unchanged existing logo artwork; the visible crimson wordmark spans approximately 75% of icon width and 65% of height. No pre-rounded corners were added. 48px and 96px previews were checked on dark and light backdrops. Both languages retain the same logo and palette.
- **Short descriptions saved to the listing in both languages**: AR `خدمات حبيش وسوقها وأخبارها ومعالمها وتراثها وذاكرتها المحلية.` (61 chars); EN `Explore Hubaish services, shops, news, heritage, landmarks and local life.` (74 chars). Existing six phone screenshots remain unchanged.
- The listing AI-asset disclosure was set to “Don’t label assets” because these are edits to the existing owner-supplied brand emblem using deterministic cropping, sharpening and compositing; no AI-generated emblem or artwork was introduced. The two-language listing was saved and the six listing changes (AR short description/icon/feature graphic; EN short description/icon/feature graphic) were submitted via Publishing overview. Latest observed Play state: **Changes in review / 1 app in review**, quick checks running, **0 policy tasks**. This is not yet approval or public availability of the new artwork.
- Current app/release state remains **Production 1.0.426 / 444 at 100%**. Closed Test `Hubaish Closed Test` remains `1.0.412 / 430`. No AAB, new APK, `1.0.427 / 445`, production rollout, or `ic_launcher` synchronization was performed.
- **Release notes / “What’s new?”** remain unchanged. Console indicated release notes are present for both supported listing languages (2 of 2); the actual text was not exposed in the read-only release detail view during this session, so do not claim that the release-note copy/date was refreshed. The active release remains `1.0.426 / 444` (published Dec 22, 2026, 2:58 PM).
- **Play compliance:** Policy status for the app showed “No issues found”; App content “Needs attention” showed “You’re all caught up”; 11 actioned declarations were present. App access sign-in details group `Google Play reviewer (non-admin)` contains the exact reviewer email `hubaishguidesupport+playreview@gmail.com`. Password values were not accessed for reporting or changed. Data safety declares 6 data types collected/shared and encryption in transit. It also simultaneously displays an account-deletion URL and the label “Data deletion not supported”; this is a genuine declaration inconsistency to reconcile with the app’s deletion implementation before changing the form.
- **Legal URLs:** the exact Worker hostname found in tracked source and in the Play declaration is `hubaish-cms.baraagpt6.workers.dev`. Repeated direct `curl.exe` reads returned HTTP 200 for `/privacy-policy.html` and `/data-deletion.html`. GitHub Pages homepage and `/index.html` likewise returned HTTP 200 with Hubaish content. An earlier DNS failure was caused by testing a visually misread hostname ending `baraag6`; that was not the canonical source host.
- **Android vitals:** Overview shows two recommended improvements: deprecated edge-to-edge APIs/parameters and an 8KB optimization recommendation. Stability rate cards show “Data unavailable”. Crashes & ANRs lists one historical issue, `com.hubaish.guide.MainActivity.onCreate` / `android.view.InflateException`, associated with version `1.0.418` / code `436`, 3 affected users and 18 events in the 28-day view; last occurrence shown as about 39 hours before review. The current Production release `1.0.426 / 444` is not listed among the affected versions. No new release was produced for this legacy issue. Inbox was not fully inspected.
- **Live data / screen QA:** public D1 read snapshot remains config version 12 and 9 records: 7 in `media_directory`, 0 `hubaish_pen`, 0 `merchants_creators_services`. The earlier read-only directory view shows 19 media-directory entries, with Ali Ahmed Abd Qasim and Tareq Al-Namnam each present once and their detailed profile views accessible. Local Playwright 390x844 RTL verification confirms the gallery no longer contains the references card or community join block; references are under Explore, and the join CTA is under Contribute at full width and 46px minimum height. These code changes remain local and are not yet deployed.
- Final validation after all code/cache changes: `npm run build` exit 0, **451/451** tests, `git diff --check` exit 0. The service-worker revision remains `hubaish-guide-v1.0.426-444-self-healing-v101`.
- Repository remains on `main` with no commit or push in this continuation. `HEAD` was not advanced; local app/gallery fixes, regression test, icon/feature generator, optimized store assets and original backups remain in the working tree. No Worker secrets, reviewer passwords, OAuth fingerprints, Cloudflare Worker/D1 data or app-release versions were changed.
- Owner decisions still required, unchanged: historical consent evidence for Rafiq/Judge Ezzaldeen; confirmation of ownership for the shared Turkish WhatsApp number; the five verified Ali profile photos. No guesses or fabricated assets were added.


## 2026-12-22 — Android SplashScreen compatibility crash and Debug verification

- Read-only Android Vitals inspection found a new `com.hubaish.guide.MainActivity.onCreate` crash: `RuntimeException` caused by `android.view.InflateException`; the stack proceeds through `TypedArray.getLayoutDimension`, `FrameLayout.LayoutParams`, `androidx.core.splashscreen.SplashScreenViewProvider`, and `SplashScreen.setOnExitAnimationListener`. The Console report showed 3 affected users and 18 events in the previous 28 days. The report's exact OS-version breakdown was not established in this run.
- The stack signature matches a known AndroidX SplashScreen compatibility-path inflation failure before native Android 12 SplashScreen. The local source used the compatibility exit-animation listener unconditionally. Treat pre-Android-12 SplashScreen compatibility as the likely root cause, not as a verified OS breakdown for these particular affected users.
- Applied a narrowly scoped generator-source fix in `scripts/patch-android-config.py`: added `android.os.Build`; retained `SplashScreen.installSplashScreen(this)` and the `setKeepOnScreenCondition` readiness gate on all supported APIs; restricted only `setOnExitAnimationListener` and its fade/remove callback to `Build.VERSION.SDK_INT >= Build.VERSION_CODES.S`. Android 12+ keeps the 220ms fade; pre-12 uses the platform/compatibility default dismissal rather than constructing the failing custom exit view.
- Added regression assertions to the existing `scripts/android-edge-to-edge.test.mjs` test, first verified it fails without the guard, then verified the updated test passes. `python -m py_compile scripts/patch-android-config.py` passed and `node --test scripts/android-edge-to-edge.test.mjs` passed 17/17. Ran `python scripts/patch-android-config.py` successfully to regenerate `android/app/src/main/java/com/hubaish/guide/MainActivity.java`; generated source contains the API-31 guard and leaves the readiness gate outside it.
- Debug APK build completed with `.\android\gradlew.bat -p android :app:assembleDebug --offline --console=plain --no-daemon`; result `BUILD SUCCESSFUL in 39s`, 166 actionable tasks (2 executed, 164 up-to-date). Output: `android/app/build/outputs/apk/debug/app-debug.apk`, 16,308,279 bytes, SHA-256 `20313A293931AA7C20606C8D4A170605BD9721ECE5E10DA6F206461096D62DA7`. Output metadata verifies package `com.hubaish.guide`, versionCode 444, versionName 1.0.426, minSdk 24, targetSdk 36. `aapt dump badging` and `apksigner verify --print-certs` both succeeded; this is a Debug-signed APK (Android Debug certificate SHA-256 `f8ea15343acdbc93973f550d5aee5f8f06c5a6127c369229e5623315b11b5111`).
- Full `npm run build` after the source change passed **451/451** tests. Existing Node `MODULE_TYPELESS_PACKAGE_JSON` and Gradle `flatDir` warnings remain non-fatal. Python compilation for the Android generator and store-asset script passed; `git diff --check` passed. `www/app.js` and `www/assets/app.js` are hash-identical. SW cache identity remains consistently `hubaish-guide-v1.0.426-444-self-healing-v101`.
- The connected Pixel_7 AVD (emulator-5554) was read-only inspected before any install. `com.hubaish.guide/.MainActivity` was already the foreground app. To avoid interrupting a possible active user/other ChatGPT session, this Debug APK was **not installed**, the foreground app was not closed, and no emulator action changed app state. Installation and visual/runtime validation of the new APK remain pending.
- The Play Console Default store listing's Arabic and en-US localizations were refreshed after updating assets. Each localization still displayed exactly one icon and one feature graphic, with the new Dec 22 assets visible after a fresh reload. No screenshots, listing text, testing track, release artifact, or production rollout were changed. No `Next`, `Review`, submit, or publish action was taken.
- Production remains 1.0.426 / 444 at 100%; no AAB, Release APK, Play submission, commit, push, Pages deploy, Worker deploy, D1 write, or latest-version promotion was performed in this continuation. Working tree remains local on `main` at `b8fd7aa3898498178a3e7703e64ed6486156e76e`.

- Post-build bytecode verification: `javap -c -p com.hubaish.guide.MainActivity` from the Debug compile intermediates confirms `setKeepOnScreenCondition` is invoked before the branch, `Build.VERSION.SDK_INT` is compared with `31`, and `setOnExitAnimationListener` is called only on the `SDK_INT >= 31` branch. The generated APK hash remained `20313A293931AA7C20606C8D4A170605BD9721ECE5E10DA6F206461096D62DA7` after this check.

## 2026-12-22 — Visitor media queue, private ImageKit adapter, and local 1.0.427 / 445 candidate

- Current repository is C:\Projects\hubaish-smart-guide, branch main, HEAD b1cf2afa84338fc47ebcf8c18f0d8e73fac998da. Working tree is intentionally uncommitted with 49 changed paths at the last status check. No commit, push, GitHub release, APK/AAB artifact, or Google Play submission was created in this continuation.
- Local candidate identity is now release-version.txt=1.0.427, Android versionCode=445, versionName=1.0.427, web application-release=1.0.427, web application-version-code=445, and Service Worker cache hubaish-guide-v1.0.427-445-self-healing-v104. The build-production-aab-445.yml, publish-production-445.yml, preflight-production-445.py, and publish-production-445.py guards were added. Candidate preflight expects Production 444 and Closed Test 430. Publisher uses ERROR_IF_IN_REVIEW and refuses to cancel an existing review. The Play Console state was not freshly queried in this continuation; earlier visible state documented Production 1.0.426/444 at 100%, Closed Test 1.0.412/430, and store-listing changes in review. Do not run the 445 publisher until current Play tracks and review state are confirmed. The workflows are not dispatched.
- D1 backup created locally before the visitor-media storage migration: backups/hubaish-smart-guide-before-media-20261222.sql, 56,292 bytes, SHA-256 B158F0EB8B8800C24BB0C0D6970692F0DA1F37B0EBBDCD7E84BD86C3BDC27C5E. Migration cloudflare-worker/migrations/20261222_visitor_media_storage.sql adds visitor_media_submissions as metadata-only rows (no binary BLOBs). The migration was applied remotely and the immediate table query reported zero rows. A later count-only probe stalled in Wrangler and was stopped; no further D1 writes occurred.
- Visitor media work in local Worker source: a mediaStorage adapter isolates ImageKit-specific work; it issues a short-lived HMAC-SHA1 upload signature server-side, restricts files to private ImageKit storage under /hubaish/review/pending/, validates provider file ID/path/private flag/MIME/size before acceptance, stores only metadata plus provider references in D1/KV, proxies moderator/public media reads through Worker with signed URLs, and deletes files on rejection. Visitor photo/video submissions are included in the unified moderation queue with the photosAndVideos count. Admin preview fetches a Blob with Bearer authorization and uses an object URL.
- Worker deployment was performed in this continuation; deployment output reported ID e390d241-0a65-44ff-9bd0-77d8468c115b. Live /health returned ok=true, kv=true, GitHub contents read true, session secret true, admin index ready; /api/status returned connected. ImageKit is not configured in Cloudflare secrets: /public/photo-submissions/upload-auth returns HTTP 503 as designed. No ImageKit key or upload credential was added. Therefore direct-to-ImageKit video uploads are not operational yet. The video client fails closed when ImageKit is unavailable and directs the contributor to send the file manually over administration WhatsApp; manual WhatsApp files do not enter the moderation queue automatically. The current in-app video cap remains 10 MiB. Photo upload retains the existing fallback if ImageKit is unconfigured. Do not describe live ImageKit uploads as tested or enabled.
- Authorization update (2026-12-22): the owner explicitly overrode the historical cloudflare-worker/ read-only boundary in this conversation and authorized continued Worker edits, tests and deployments for release 1.0.427 / 445. The older no-edit instruction is superseded for this project task. Continue with normal change control: take and verify a fresh D1 backup before every schema migration, never delete real user data or existing records, never put SQL backups or credentials in Git, and verify local Worker source against live deployment before publishing.
- node scripts/verify-build.mjs completed with exit code 0 after the 445 identity and media-storage tests were wired into the verifier. Focused results included ui-regression.test.mjs 141/141, smart favorites/village filters 4/4, account UI/access 32/32, and the added combined media/queue suite 38/38; Android Google Sign-In source tests and Play Install Referrer source tests passed. Python syntax, JavaScript syntax and git diff --check passed. www/app.js and www/assets/app.js were byte-identical at verification time. The verifier's final success text now identifies 1.0.427/445.
- scripts/verify-android-web-assets.py currently reports 11 stale generated Android assets, including index.html, app.js, gallery.js, knowledge.js, github-cms.js, styles.css, live-app-content.css, live-app-config.js, sw.js, and mirrored app/style assets. npx cap copy android was not run. Process inspection found an active ADB command against emulator-5554 plus VS Code Gradle/Java server processes; the Android project/assets were left untouched to avoid interrupting another active session. Do not claim Android WebView assets are synchronized or a 445 APK/AAB exists.
- Local visual check captured the standalone community-guidelines page at 390x844. Main app and Hudhud/admin screens were not visually validated: Chrome headless did not complete DOMContentLoaded on the main app; the local server responded HTTP 200, and an automated viewport attempt timed out. No app, browser, or emulator session was stopped to force the screenshots.
- The current publish-production-445.yml is manual-dispatch only and has the no-cancel review guard. Do not trigger it before live Play confirmation and a verified signed 445 artifact. No Release/AAB build, Gradle build, APK install, or emulator interaction occurred in this continuation.

- Final follow-up on 2026-12-22: the first final npm run build exposed one outdated Worker test that still expected a Base64 video to be accepted without private storage. Updated only that test's contract: inline video returns 503/PRIVATE_MEDIA_STORAGE_REQUIRED; direct HTTPS MP4/WebM links remain reviewable; private uploaded media streaming remains covered by media-storage-worker.test.mjs. The focused regression passed 1/1.
- Re-ran npm run build after the test correction: exit code 0. The integrated verifier reported 455/455; Worker admin-index/public API cache suite 169/169; media-storage/smart-systems suite 39/39; UI regression 141/141; smart favorites 4/4; account UI/access 32/32; additional 8/8, 27/27, and 17/17 suites also passed. Android Google Sign-In and Install Referrer checks passed.
- Final git diff --check and JS syntax checks passed. www/app.js equals www/assets/app.js byte-for-byte, and www/styles.css equals www/assets/styles.css byte-for-byte. Active identity remains 1.0.427 / 445 and SW v104.
- No Android asset copy, APK/AAB build, emulator interaction, commit, push, Play Console submission, or 445 workflow dispatch was performed. 11 generated Android WebView assets remain out of sync, so 445 is still a local candidate rather than a deployable Android package.

- Late UI/release follow-up (2026-12-22): the profile dialog and Media Directory close buttons now include a visible Arabic "إغلاق" label with 40px touch target and reserved title space. Profile and Media Directory link styling uses flex-wrapped pills with no underline and at least 42–44px touch height. The references action has an explicit `sources-more-shortcut-link` class and a matching 44px no-underline pill rule in hudhud-integration.css. The More-tab and gallery navigation strings were updated to mention videos in Arabic, English, Turkish and French, including the app.js and assets/app.js mirrors; their final edit-block SHA-256 values match exactly (ed400dce0f2ee4cb7ca87efd2d74350a63055e89dedad36884ab65ed5dedd35e). The general photo/video contribution form now explains that it adds public archive content after review, while "رفع صورة لمعلم سياحي" associates media with a specific landmark.
- Gulf portal heading was corrected to "منظومة الخليج — مجتمع حبيش والمسار المهني". Its loading, empty and failed states now differ, with a visible retry action and dedicated high-contrast error styles. The unified moderation queue error state is also distinct and high-contrast. CSS keeps the portal hero overflow visible; the Gulf certificate retains a 5px double gold frame. Source-level focused tests for media-directory and Gulf portal passed 26/26 before the final translation-mirror edit; they need rerunning after the last source edit.
- Community consent now reads 1.0.427 / 445 from HTML metadata, displays a retryable server-unavailable message, and uses the active app/build headers. Live Worker /health and /api/status previously returned 200/connected; an unauthenticated /identity/ugc-consent request returned 401 as expected because it requires a logged-in session. A consent acceptance using an authenticated app session has not been exercised.
- The standard GitHub Pages API reports Pages source type "workflow", URL https://baraagpt6-droid.github.io/hubaish-smart-guide./, no CNAME/custom domain, and the deployment workflow uploads ./www. www/index.html exists. That reported Pages URL and the path without the trailing dot were both observed returning 404. The repository's official name is exactly "hubaish-smart-guide." (with a terminal dot); no repository rename was attempted. The prior pages artifact was not fully extracted/inspected, so root-index presence in the packaged artifact and the 404 root cause remain unverified.
- .github/workflows/build-and-deploy.yml was updated from the old 1.0.426 / 444 release label/guards to 1.0.427 / 445. The versionCode assignment itself was also corrected to 445 after finding a stale hardcoded "444". That Workflow has not been run or syntax-validated.
- Local shell execution on BARAA became unresponsive even for a simple Write-Output/cmd echo command, including from a newly-created BCD WorkSession; remote file reads and edits still worked. A Desktop Commander device was not connected. The isolated Chrome/CDP attempts timed out without producing visual evidence; do not claim app/Gulf/admin/upload/Hoopoe screens were visually verified. The seven-step tour's replay and enable/disable controls were confirmed in source earlier, but 2–3 visual tour screenshots were not captured.
- Because the latest index/app strings changed after the prior successful npx cap copy, Android's generated WebView bundle may be stale again. Re-run npx cap copy android and verify 55/55 only after shell execution recovers. No final npm run build/test suite, full Git review, commit, push, APK/AAB build, GitHub release, or Play Production submission was completed after these late UI changes. Treat 1.0.427 / 445 as a local uncommitted candidate.
