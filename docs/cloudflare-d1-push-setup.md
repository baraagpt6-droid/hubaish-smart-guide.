# Cloudflare D1 and Web Push setup — Hubaish Smart Guide

The new data layer is deliberately optional. The production Worker continues to use its existing ADMINS KV binding while D1 is being provisioned. Successful D1 writes also keep best-effort KV shadow copies for the supported community datasets. The Worker uses D1 automatically when env.DB is bound and the schema is present. A missing binding, missing table or transient D1 error falls back to KV for the supported community datasets.

## 1. Create and bind D1

1. Open Cloudflare Dashboard → Storage & databases → D1 SQL Database.
2. Create a database named hubaish-smart-guide.
3. Apply cloudflare-worker/schema.sql to that database. From a configured local Wrangler session, run:

   npx wrangler d1 execute hubaish-smart-guide --remote --file=cloudflare-worker/schema.sql

4. Open Workers & Pages → hubaish-cms → Settings → Bindings → Add → D1 database.
5. Set the binding variable name to exactly DB, then select the database created above.
6. Save the binding. The next Worker deployment will use D1 automatically.

The equivalent Wrangler configuration is in cloudflare-worker/wrangler.toml as a commented block. Only uncomment it after replacing the placeholder database ID with the actual ID shown by Cloudflare. Do not commit a placeholder ID. Keep the existing ADMINS KV binding; it is the no-interruption fallback.

## 2. Configure Web Push

Generate a VAPID pair locally, for example with npx web-push generate-vapid-keys. Keep the private key out of GitHub source and logs.

In Workers & Pages → hubaish-cms → Settings → Variables and Secrets, add:

- Secret VAPID_PRIVATE_KEY: base64url-encoded 32-byte P-256 private scalar.
- Variable VAPID_PUBLIC_KEY: base64url-encoded uncompressed 65-byte P-256 public point.
- Variable VAPID_SUBJECT: a monitored mailto: contact URI or HTTPS contact URI.

The Worker returns only the public key from /api/push/public-key. The private key remains a Worker secret. Subscriptions are stored in D1 when available and in the existing KV namespace otherwise. Push endpoints are restricted to supported push-service hosts.

Visitors are not asked for permission during first launch or when opening the notification bell. The browser prompt appears only after the visitor presses تفعيل الإشعارات. Without VAPID settings, the in-app alert feed still works; device push is reported as not configured.

## 3. Moderation and verification

- Heritage contributions arrive as pending records. A super-admin can review them in the community review queue or through GET /admin/contributions and PATCH /admin/contributions.
- Service and job records enter the D1 review queue. The super-admin review endpoints are GET /admin/smart-listings and PATCH /admin/smart-listings.
- Market listings retain the existing approved-publication behavior, input checks, and consent requirement. Contact details are omitted from public API responses unless the submitter opted in to publish them.
- Alerts are published by the super-admin through POST /admin/alerts. Publishing attempts Web Push delivery to saved subscriptions.
- Verified records use POST /admin/verified and the entity's stable catalogue ID. The public feed is GET /api/verified.

The four alert categories are emergency/weather, health services, exchange rates, and community updates. Each contribution and listing endpoint sanitizes text, limits field lengths, validates request shapes, checks the honeypot where applicable, and applies a four-second submission cooldown and a daily per-IP limit.

## 4. Web-only release and cache

The Service Worker shell cache uses hubaish-guide-v1.0.412-430-pages-community-offline-v8. The Android release identity remains 1.0.412 / versionCode 430. Use a commit message containing [pages-only]: the website workflow deploys Pages, its Android job remains skipped, and the dedicated Cloudflare Worker workflow deploys when files under cloudflare-worker/ change.

No Google Play Console action, Android build, signing file, release version, track or tester setting is required to configure D1 or VAPID.
