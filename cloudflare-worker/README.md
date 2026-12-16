# Cloudflare Worker — Hubaish Smart Guide CMS

This Worker protects the administration endpoints for the GitHub JSON CMS at `www/data/live-content.json`.

- Worker name: `hubaish-cms`
- Worker URL: `https://hubaish-cms.baraagpt6.workers.dev`
- Wrangler explicitly sets `workers_dev = true`; the deployment workflow resolves the account subdomain through Cloudflare's Workers API, verifies that the script route is enabled, and checks both CMS status endpoints against that resolved URL.
- KV namespace: `hubaish-admins`
- KV binding name expected by the code: `ADMINS`

The Worker stores administrator records, password hashes, login throttling counters and audit events in Cloudflare KV. The GitHub token remains in Cloudflare Secrets. Published content remains in the GitHub JSON file. The frontend has no direct GitHub-token sign-in path.

## 1. Production KV binding (automated)

On every push to `main`, the **Deploy Cloudflare Worker** GitHub Actions workflow calls Cloudflare's API, finds the exact namespace title `hubaish-admins`, injects its ID into `[[kv_namespaces]]` as `binding = "ADMINS"`, deploys `hubaish-cms`, then requires `/health` to return HTTP 200 with KV read/write/delete, GitHub CMS and session-secret checks passing.

The committed Wrangler file contains a deployment-time marker, not a guessed ID. The workflow replaces it on its runner before every deployment. The resolved namespace ID is not committed to the repository.

Required GitHub Actions configuration:
- `CLOUDFLARE_API_TOKEN` as a repository secret. It must be allowed to list Account Workers KV namespaces and deploy/edit Workers.
- `CLOUDFLARE_ACCOUNT_ID` as a repository variable or secret.

These credentials are not stored in source files. Existing Worker secrets `GITHUB_TOKEN`, `SESSION_SECRET` and optional `BOOTSTRAP_KEY` remain configured on the Worker.

## 2. Create the GitHub token and Worker secrets

Create a Fine-grained GitHub Personal Access Token limited to `baraagpt6-droid/hubaish-smart-guide.` with:

- `Contents: Read and write`
- `Metadata: Read-only`

Create the token here: https://github.com/settings/personal-access-tokens/new

In **Settings → Variables and Secrets**, add these as Secrets:

- `GITHUB_TOKEN`: the Fine-grained GitHub token.
- `SESSION_SECRET`: a random secret of at least 32 bytes.
- `BOOTSTRAP_KEY`: a separate one-time random secret.

Never put secret values in this repository, in frontend JavaScript, or in GitHub Pages.

## 3. CORS setting and automated deployment

The Wrangler configuration restricts browser access to the GitHub Pages site origin:

```toml
[vars]
ALLOWED_ORIGIN = "https://baraagpt6-droid.github.io,http://localhost,http://localhost:4173"
```

The Worker code also permits Capacitor's `capacitor://localhost` and `https://localhost` origins by default. The configured allowlist above explicitly includes the published GitHub Pages origin, `http://localhost`, and the repository preview origin `http://localhost:4173`. If you move the website to a custom domain, add that exact origin to `ALLOWED_ORIGIN` (comma-separated) in the Worker settings.

Push changes to `main` to deploy through GitHub Actions. Confirm the deployed URL is:

```
https://hubaish-cms.baraagpt6.workers.dev
```

## 4. Create the first super administrator

Before first setup, confirm the Production Worker has the `ADMINS` KV binding and temporarily add the `BOOTSTRAP_KEY` secret. The application checks `GET /setup/status` automatically.

When KV contains no administrator and `BOOTSTRAP_KEY` is configured, the app displays a one-time setup form under **More → Smart Admin Gateway**. Enter:

- The temporary `BOOTSTRAP_KEY`
- A username
- A password of at least 12 characters

The app sends `POST /setup`, creates the first `super_admin` in KV, then signs in through `POST /auth/login` and verifies the session with `GET /auth/me`.

Immediately after successful setup, remove the `BOOTSTRAP_KEY` secret from the Production Worker. The admin panel displays a reminder while that secret remains configured.

If `/api/health` reports `ADMINS binding missing`, do not retry setup. Open **Workers & Pages → hubaish-cms → Settings → Bindings** and bind the `hubaish-admins` namespace to the variable name `ADMINS` in the Production environment.

## 5. Administrator index and safe migration

Administrator account enumeration uses the KV value `admins:index`. The Worker reads this value with `ADMINS.get()`; once the index is complete, setup status and account-management requests do not call `ADMINS.list()`.

The first read after deployment performs a bounded migration from the existing `user:` keys. The migration follows KV cursors and writes a versioned index without rewriting or changing any administrator record, password hash, role, session version, or permission. If KV listing fails, the Worker stores an incomplete index and a short retry window, then uses direct reads for known usernames from a validated active session or these optional Worker variables: `ADMIN_USERNAME`, `SUPER_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_USERNAME`, and comma-separated `ADMIN_USERNAMES`. It also checks the corresponding legacy `admin:<username>` key.

When administrator existence cannot be proven because migration is unavailable, `GET /setup/status` still returns HTTP 200 with `setupRequired: false` and `adminIndexReady: false`. This is deliberately fail-closed: `POST /setup` returns HTTP 409 until the index can be verified. It never interprets a KV-list error as an empty administrator store.

New, edited, password-reset, disabled/enabled, and deleted administrator accounts synchronize `admins:index`. The index stores usernames only; it does not copy credentials or permission data. If the index is incomplete, the account listing identifies that state with `adminIndexReady: false` and `listingDegraded: true`.

`GET /health` adds safe diagnostics:
- `kvGetOk` — KV read check.
- `kvListOk` — result of the most recent migration list attempt, or `null` before one has been recorded. Health checks never run a KV list.
- `adminIndexReady` — whether a complete versioned index exists.

The migration change is limited to administrator discovery. Separate public-submission and moderation routes retain their own submission-listing behavior.

## 7. Scheduled public data snapshots

The Worker refreshes the Open-Meteo weather forecast, Aladhan prayer-time reference and Fawazahmed0 exchange-rate snapshot every six hours. Visitor endpoints read the latest validated KV snapshot; they do not call these providers directly.

ReliefWeb Read/Search is intentionally gated. ReliefWeb requires a pre-approved `appname` on every API request. Do not invent one or reuse a generic project name. After ReliefWeb approves an application name, add it as the non-secret Worker environment variable `RELIEFWEB_APPNAME` for the Production environment. Until then, the scheduled job skips ReliefWeb and the site explains why the report feed is unavailable. The other scheduled data sources continue independently.

The application only links to original ReliefWeb reports; it does not mirror full report bodies. Follow ReliefWeb's API terms and the source publishers' rights.

## 6. Use the administration panel

Administrators sign in with their Worker username and password. The Worker URL is built into the application; the login form does not accept a custom endpoint or a GitHub token. Enable **Remember me** only on a device you control. Remembered sessions last up to 30 days; other sessions last up to 8 hours.

- `super_admin`: publish content, create, update or delete administrator accounts, view the audit log and restore the shared content backup.
- `editor`: publish CMS content but cannot manage administrator accounts.

Changing an administrator's password, role, or enabled state rotates that account's session version and invalidates its previously issued login tokens. Existing sessions for other accounts remain unaffected.

The frontend uses Worker sessions only. GitHub credentials remain in Cloudflare Worker Secrets and are never entered in the browser.

## Worker endpoints

- `GET /health` and `GET /api/health` — safely test KV read/write/delete, GitHub CMS file read and SESSION_SECRET availability. Both return HTTP 200 only when all three checks pass and never return secret values. Returns HTTP 200 only when all three checks pass; never returns secret values.
- `GET /setup/status` — check whether first-admin setup is required and whether BOOTSTRAP_KEY is configured.
- `POST /setup` — create the first super administrator once.
- `POST /auth/login` — username/password login.
- `GET /auth/me` — validate the current session.
- `PUT /content` — publish validated CMS JSON to GitHub `main`.
- `GET /admin/users`, `POST /admin/users`, `PATCH /admin/users`, `PUT /admin/users`, `DELETE /admin/users`, `POST /admin/users/password` — manage administrator accounts.
- `GET /admin/audit` — read the latest audit events.

A Cloudflare KV binding named `ADMINS` and the secrets `GITHUB_TOKEN`, `SESSION_SECRET` and (only during first setup) `BOOTSTRAP_KEY` are required. This design uses Workers and KV; usage remains subject to Cloudflare's plan limits and current service terms.


## 8. Direct requests, free points and gold partner intake

The public direct-request feed uses these routes:

- `GET /api/direct-requests` — list only active, non-expired public requests. Optional `district` and `category` filters are validated against the Worker allowlists.
- `POST /api/direct-requests` — publish a request after validating the client idempotency UUID, title, category, district, name, international WhatsApp number and explicit public-contact consent. Unsafe markup and URLs are rejected. Request submissions have a per-IP daily limit.
- `POST /api/direct-requests/report` — submit a community report to a private KV prefix.
- `GET /api/direct-wallet?walletId=<uuid>` — read a locally generated wallet's free-point balance and ambassador status.
- `POST /api/direct-wallet/daily-reward` — claim one free point after the rolling 24-hour interval. The Worker applies both a wallet interval check and a per-IP daily limit.
- `POST /api/direct-wallet/pin` — spend five free points to pin an existing request for 24 hours. Publishing a new request can also request this operation in the same transaction.
- `GET /api/gold-partner/config` — return the configured administrative WhatsApp destination, or `null` when it is not configured.
- `POST /api/gold-partner/requests` — store a trader's private partnership request in KV and return a copyable request message. These records are never returned by the public request feed.
- `GET /admin/gold-partner/requests` and `PATCH /admin/gold-partner/requests` — list and review private partner leads. Both operations require a `super_admin` session.

The Worker environment variable `ADMIN_WHATSAPP` is optional. When unset, the public configuration returns `null` and the app uses its in-app private partnership form. When set, use a valid international WhatsApp number in the Cloudflare Worker environment; do not commit the number to this repository and do not add a placeholder to `wrangler.toml`.

The point wallet is anonymous and device-scoped, using a UUID stored by the client. It is a lightweight community-engagement feature, not a cash balance or identity-verified account. KV-based rate limits are per-IP best effort and may be eventually consistent. Do not advertise point redemption for cash, payments, contact unlocking or paid point top-ups.


## D1, community contributions and Web Push (v8 web service layer)

The Worker can use an optional D1 binding named `DB`. Until D1 is provisioned and the schema from `schema.sql` is applied, data writes continue through the existing KV compatibility path. See `docs/cloudflare-d1-push-setup.md` for provisioning, VAPID secret names, and the admin endpoints.


The optional D1 module keeps best-effort KV shadow records after successful D1 writes. The existing ADMINS binding remains required for backward-compatible reads, moderation queues and recovery during a later database outage. See docs/cloudflare-d1-push-setup.md before binding DB or adding VAPID variables.


## Production verification of the new systems

The Cloudflare production workflow also checks the public alert feed, verified-entity registry and VAPID public-key configuration. It logs only the active alert source and whether VAPID is configured; it never logs public or private key material. It verifies that unauthenticated visitors receive HTTP 401 from all new moderation endpoints. The D1 binding is optional and must be added as `DB` after applying `schema.sql`.

## Heritage gallery media and optional R2 video storage

Visitor photo and video contributions use POST /public/photo-submissions and remain pending until a super_admin approves them from the visitor-media review panel.

- Photos are composed in the app as a 1080 × 1350 Cairo/emerald/gold heritage card before submission. The resulting WebP is capped at 380 KiB and is stored in the existing KV moderation record. Approval publishes the framed image and the photographer/location credit into the live heritage gallery.
- MP4 and WebM video files use multipart/form-data with real upload progress and a 20 MiB client/server validation limit. The review preview and public player use HTTP byte ranges.
- The R2 storage path is optional and is selected only when the Worker has an R2 bucket binding named MEDIA_BUCKET. R2 object keys are generated by the Worker under visitor-media/; original filenames are sanitized and are never used as object keys.
- Without R2, the backward-compatible KV fallback accepts video files up to 10 MiB. Videos above 10 MiB are explicitly rejected with HTTP 503 until R2 is configured. They are never converted to Base64 or written to KV.
- The repository intentionally leaves the MEDIA_BUCKET declaration commented in wrangler.toml. Before enabling larger uploads, create the bucket, bind it as MEDIA_BUCKET in a separately approved Cloudflare operation, verify the binding in a non-production test Worker, and test upload, private review preview, approval, public range playback and rejection/deletion. Do not add credentials or bucket secrets to source control.
- R2 objects use the same pending-review gate as image submissions. Pending media is served only through the authenticated review endpoint; the public media endpoint requires an approved KV record. Deleting a pending submission removes its R2 object.

This repository change only prepares and tests the optional implementation. It does not create an R2 bucket, apply a production binding, run a D1 migration, deploy the Worker, or change the live Worker.