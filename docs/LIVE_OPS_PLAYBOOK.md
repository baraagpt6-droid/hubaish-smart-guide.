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
