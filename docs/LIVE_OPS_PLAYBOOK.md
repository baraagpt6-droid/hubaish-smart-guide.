# Hubaish Live Ops Playbook

## Purpose and release boundary

Use this runbook for routine updates to the Hubaish Smart Guide production Worker and D1 database. It separates data/configuration operations from app-code releases.

The live data channel is data-only. It may publish approved records, safe configuration, and validated media. It must never download or execute JavaScript, HTML, CSS, DEX, JAR, SO, APK, or AAB from the Worker. A change to app code, Capacitor plugins, Android permissions, native bridges, or the Service Worker shell requires a signed Android release through Google Play.

Keep the current store review account enabled until the replacement release is actually published and available. Do not advance D1 `latest_version` before that publication is verified.

## Routine content changes

Use stable IDs and idempotent API/SQL operations. Prefer the existing super-admin CMS APIs and `scripts/publish-live-content.mjs` over manual SQL.

Examples:

- Add or update an item in the media directory with a stable section and slug.
- Add a Hubaish initiative with a stable slug.
- Add or update a poet, book, or author record in the Hubaish Pen section.
- Add a lost-and-found report or a service fault through its dedicated endpoint.
- Update a daily market quote only when its source and quote date are recorded.

For SQL, use an explicit stable primary key and `INSERT ... ON CONFLICT ... DO UPDATE` (or `INSERT OR IGNORE` for immutable seed records). Never use an unbounded append operation for a logical record that already has a stable ID. Keep the operation scoped to the intended table and row.

## Required change sequence

1. Confirm the target Worker and D1 database before writing. Check the current branch, clean Git state, current `config_version`, and current `latest_version`.
2. Export a D1 backup before a schema or production-data write. Store it outside Git and record the timestamp and checksum in the release record.
3. Apply only additive, reviewed D1 migrations. Check `d1_migrations` afterward; do not reapply an already recorded migration.
4. Apply the idempotent API/SQL write. For app configuration, use the protected admin config endpoint; it increments the shared `config_version` automatically.
5. Confirm the configuration version advanced by exactly one for a single config change. Do not change `latest_version` as a substitute for `config_version`.
6. Fetch the public endpoint twice. Require HTTP 200, valid JSON, the expected new version, stable record IDs, no duplicate records, and no private notes or contact fields that are not explicitly public.
7. Verify the client-error endpoint and the relevant public health endpoints.
8. Record the D1 backup path, migration name (if any), API result, configuration version, and smoke-test results.

Suggested read-only smoke checks:

- `GET /public/app-content`
- `GET /public/app-config`
- `GET /api/daily-rates`
- `GET /api/exchange-rates`
- `GET /api/status`
- `POST /api/client-error` with a synthetic allowlisted event in a non-production test environment

Do not place user email addresses, phone numbers, OTPs, session tokens, API keys, or private contact details in Git, telemetry, or test fixtures.

## Feature flags and fallback behaviour

The live configuration accepts a `feature_flags` object. Use only feature keys that the checked-in client actually reads. A flag may disable an existing section or capability that already has a client-side gate; it cannot create new executable behaviour. Keep defaults compatible with previously released clients and use a flag as a reversible kill-switch, not as a way to conceal a data-integrity failure.

The Worker and client keep safe fallbacks for unavailable external sources and malformed live configuration. The client retains the last validated local configuration and bundled assets. A bad or incomplete remote response must never replace a known-good local snapshot.

## Client error telemetry

The public `POST /api/client-error` endpoint accepts only these fields:

- `kind`: `javascript`, `promise`, or `resource`
- `code`: the matching fixed code emitted by the checked-in client
- `appVersion`: a numeric dotted version
- `platform`: `android`, `ios`, or `web`

It rejects free-form message, URL, email, phone, token, and other unknown fields. It stores no raw IP address. The rate-limit key uses a server-secret-salted digest of the connecting IP and expires after one hour. The endpoint caps each IP at 10 reports per hour and all clients at 500 reports per day. Individual event keys expire automatically after 14 days in the existing `ADMINS` KV namespace. The endpoint returns no event details to the client.

Telemetry is best-effort. A failed or rate-limited telemetry request must never block navigation, authentication, offline use, or the original application flow.

## Worker deployment

Review the diff and test the Worker before deployment. Use the intended `cloudflare-worker/wrangler.toml` configuration and preserve the existing variables and secrets during deployment:

```powershell
npx --yes wrangler@4 deploy --keep-vars --config cloudflare-worker/wrangler.toml
```

After deployment, inspect a short `wrangler tail` window and repeat the endpoint smoke checks. Verify that the reviewer-login gate remains enabled and that D1 `latest_version` is unchanged unless a store release has completed publication.

## Android and Google Play release gate

Any change to `www/`, the Service Worker shell, `src/`, `android/`, Capacitor configuration, native code, CSP, or app permissions changes the shipped app and requires a new signed build. Run all project tests, build verification, web build, Capacitor sync, Android debug build, and the release workflow's upload-key certificate checks.

Use the next unused Play version code, verify both the Play App Signing certificate and Upload key as separate identities, and upload only the signed AAB. Review Play Console Notifications, Activity log, App access, Data safety, and the active Production submission before rollout. Do not halt or replace an existing Production rollout as part of routine recovery.

Never publish a new D1 `latest_version` until the corresponding release is fully published and available from Google Play. Server-side content/config updates can reach installed clients without an AAB; executable or native changes cannot.

## Zero-AAB content map — 2026-12-22

The public data channel is `/public/app-content` and the shared configuration channel is `/public/app-config`. The content response now includes `config_version`, `feature_flags`, and `sections`; the ETag is based on the same monotonic version. A changed version must cause a request carrying the old ETag to receive HTTP 200 with the current payload instead of a stale 304.

| Section | Live source | Release boundary |
|---|---|---|
| إعلاميو حبيش | Hybrid: approved `/identity/public/media-directory` records and `app_content_items.media_directory`; the checked-in reference directory remains a fallback | New/edited approved records are server-only; changing the renderer requires an AAB |
| أقلام حبيش | `app_content_items.hubaish_pen` | Server-only |
| المبادرات | `app_content_items.initiatives` | Server-only |
| المفقودات | `/api/lost-found` public community submissions, with local last-known-good cache | Server-side submission/review is server-only; UI or permission changes require an AAB |
| أعطال الخدمات | `/api/service-faults` public community submissions, with local last-known-good cache | Same boundary as lost-and-found |
| الأسعار المحلية | `/api/daily-rates`, based on local-market and validated manual snapshots; returns freshness/fallback metadata | Server-only when updating a sourced quote; no invented or undated prices |
| أسعار الصرف الدولية | `/api/exchange-rates`, external last-known-good snapshot | Server-only; the existing snapshot/source policy remains authoritative |
| أرقام الطوارئ | `app_content_items.emergency_numbers`; the existing 191/199 pair remains the offline fallback | Number/label changes are server-only after source verification |
| الإعلانات والبنرات | `app_config.banners` and `app_content_items.banners/ads` | Server-only |
| الإعدادات والتحكم | `/public/app-config`, `feature_flags`, `sections`; user language/theme preferences remain local | Existing remote flags/config are server-only; a new UI capability still requires an AAB |

The current public content inventory contained five published records before the emergency-number migration: three media-directory items, one Hubaish Pen item, and one initiative. The owner-protected IDs must not be edited/deleted by bulk operations. Always count or inspect only the relevant table/section before mutation; do not infer that IDs from another store are D1 UUIDs.

## Unified idempotent publishing CLI

Use one command for an item. The stable key is `section + slug`; existing records are patched, missing records are inserted. The CLI verifies the shared version increment and the public read-back. For example:

```powershell
node scripts/publish-live-content.mjs upsert --section emergency_numbers --slug police --title "الشرطة" --data '{"number":"199","label":"الشرطة"}' --backup
node scripts/publish-live-content.mjs upsert --section emergency_numbers --slug ambulance --title "الإسعاف والدفاع المدني" --data '{"number":"191","label":"الإسعاف والدفاع المدني"}' --backup
```

For config replacement or deletion, `--backup` is mandatory. The CLI exports D1 remotely to a directory outside Git before the write and reports the path, byte count, and SHA-256. URL tracking parameters (`utm_*`, `fbclid`, `gclid`, and related keys) are removed before publication. `mailto:` is accepted only on validated email-platform links. Private/internal object keys are stripped, and the protected note `معاذ الزوقري 1` is explicitly rejected.

A normal item mutation follows this invariant:

1. Read `config_version` from `/public/app-config`.
2. Upsert the stable section/slug using the super-admin API.
3. Require the version to advance by exactly one.
4. Fetch `/public/app-content?section=…` without a conditional ETag and require HTTP 200, one matching slug, the expected title, and the same `config_version` as public app-config.
5. Do not build/upload an AAB for data-only operations.

## Config-version and kill-switch proof

The isolated Worker regression test now verifies: version 4 + an original ETag returns 304 when unchanged; an admin config write advances to version 5; the same old ETag then returns HTTP 200, a new ETag, and the new boolean flags/section state. No production D1 record or test flag is written by this test.

Client-side feature flags map to actual DOM elements. Current gates include `media_directory`, `hubaish_pen`, `initiatives`, `banners`, `lost_found`, `service_faults`, `daily_rates`, `exchange_rates`, `emergency`, `emergency_numbers`, and `settings`. Only literal booleans are accepted. Keep production `feature_flags={}` unless an owner-authorized live incident switch is being applied.

## Reading anonymous client-error aggregates

The PowerShell reader prints grouped counts only; it does not print raw KV key names or individual records:

```powershell
.\scripts\read-client-error-telemetry.ps1 -Date ([DateTime]::UtcNow.ToString('yyyy-MM-dd'))
```

It reads the remote `ADMINS` KV namespace with Wrangler, caps the daily scan at the configured 500-event limit, and groups by `kind/code/appVersion/platform`. It never prints IPs, emails, message text, filenames, URLs, stack traces, or event IDs.

## Browser runtime and Service Worker recovery

The early `www/runtime-guard.js` listener reports only fixed allowlisted event codes. `www/lifecycle.js` retains bounded local recovery state and delegates anonymous reporting to the guard to avoid duplicate senders. The Worker rejects unknown fields. The Service Worker retries precache asset-by-asset after a failed bulk add, refuses to activate an incomplete shell, preserves the prior cache until successful activation, retries network requests, returns last-known-good resources, and displays a static Arabic offline recovery page when no cached index exists. A new Service Worker version is required for these shipped behaviours; config-only flags do not download or execute code.
