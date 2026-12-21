# Hubaish Live App Content Runbook

## Scope

This system updates approved data, configuration and images for installed app builds without downloading or executing remote code. It does not update HTML templates, CSS, JavaScript, DEX, JAR, SO, APK or AAB.

Public read endpoints:

- GET /public/app-config — versioned config with ETag and 304 support.
- GET /public/app-content — published records, optionally filtered with ?section=...
- GET /public/app-media?id=UUID&v=1 — immutable image or compressed welcome-audio file from the existing KV media store (maximum 350 KiB).

Protected super_admin endpoints:

- GET/PUT /admin/app-config
- GET/POST /admin/app-content
- PATCH/DELETE /admin/app-content/{uuid}
- POST /admin/app-media

## Secure CLI setup

Obtain a valid super_admin session token through the existing CMS. Set it only in the current PowerShell process; do not echo it or save it in the repository:

~~~powershell
$env:HUBAISH_WORKER_URL = "https://hubaish-cms.baraagpt6.workers.dev"
$secure = Read-Host "Paste super_admin bearer token" -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try {
  $env:HUBAISH_ADMIN_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
} finally {
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
}
~~~

The CLI does not print or persist the token. Clear it from the current shell when finished with:

~~~powershell
Remove-Item Env:HUBAISH_ADMIN_TOKEN
~~~

## Add or update a record

~~~powershell
node scripts/publish-live-content.mjs upsert --section initiatives --slug clean-village --type initiative --title "مبادرة نظافة القرية" --summary "تنظيف الممرات العامة" --body "تفاصيل المبادرة..." --status published --sort-order 10
~~~

The upsert command creates a record or updates the record with the same section and slug. Set --status draft to save without public display. The public endpoint returns only published and active records whose publication and expiry dates allow display.

Supported section keys:

- initiatives
- contributions
- hubaish_pen
- media_directory
- news, ads, announcements
- digital_library, library
- events
- quick_access, service_cards
- banners
- ambassadors, schools, heritage, campaigns

For a page or media profile, use a stable slug such as creator-dhu-alkalaa-alshahab or craft-soliman-alhaimdi. Put links into a JSON array:

~~~powershell
node scripts/publish-live-content.mjs upsert --section media_directory --slug creator-dhu-alkalaa-alshahab --type media_profile --title "ذو الكلل الشهاب" --summary "منشئ محتوى رقمي" --links '[{"platform":"facebook","url":"https://www.facebook.com/example"}]' --data '{"kind":"page","platform":"facebook","badge":"منشئ محتوى"}'
~~~

The media directory merges server records with the bundled reference directory. A matching slug overrides its local reference entry. A new published slug is appended automatically. Store the public profile fields in --data, especially name, platform, kind, badge, location, serviceArea, aliases, phone and links. Use --links for the list of external HTTPS destinations; the app validates each destination and renders it inside the existing «صفحات وإعلاميو حُبيش» dialog.

## Upload an icon or image

JPEG, PNG and WebP images are supported. The upload limit is 350 KB. SVG is rejected.

## Change one of the 11 quick-access icons

Use the icon command to upload one approved image and atomically update the corresponding dynamic_icons entry in app-config:

~~~powershell
node scripts/publish-live-content.mjs icon --key services .\services.webp
~~~

Supported keys are districts, places, library, market, services, gallery, media, initiatives, nabd, memory and schools. Files must be JPEG, PNG or WebP and no larger than 350 KiB. The bundled icon remains visible until the new image loads successfully.

## Publish or disable the welcome audio

Use one command to upload the compressed recording, create an immutable KV media URL, update the server app-config and enable playback:

~~~powershell
node scripts/publish-live-content.mjs welcome-audio .\welcome-ar.mp3
~~~

The command also accepts .m4a, .ogg and .webm. Files must be 350 KiB or smaller. It assigns a content hash as the audio version so clients refresh the cache when the file changes. To mute the server-controlled greeting for everyone:

~~~powershell
node scripts/publish-live-content.mjs welcome-audio --off
~~~

The bundled TTS welcome fallback is disabled. A missing or invalid audio file never triggers automatic speech synthesis. Devices retain the last valid audio blob in IndexedDB for offline playback. The user can also mute welcome playback locally in More settings.

~~~powershell
node scripts/publish-live-content.mjs upload .\initiative-icon.webp
~~~

Copy the returned HTTPS URL into --icon-url or --image-url when upserting a record. Every upload receives a unique URL and an immutable cache header. The client retains its bundled icon as fallback until the remote image loads successfully.

Small images use the existing bound ADMINS KV namespace to avoid creating an R2 bucket or adding a new billable service. Revisit R2 only when media volume or image size makes it worthwhile.

## Update settings, feature flags or the invitation message

Copy www/data/app-config.default.json to a temporary JSON file outside Git. Edit the desired fields and publish the configuration:

~~~powershell
node scripts/publish-live-content.mjs config .\app-config.json
~~~

Useful settings:

- ambassador.play_store_url
- ambassador.invite_template with {code}, {app_link} and {app_name}
- admin_whatsapp
- feature_flags
- sections, including enabled and is_active
- sections.quick_access.order
- banners
- dynamic_icons, where each item has an HTTPS url and version
- latest_version, min_supported_version, min_app_version and store_url

The default invitation text keeps “كود السفير: {code}” above “رابط التطبيق: {app_link}”. Keep both placeholders in that order when changing the invitation.

## Safety and caching

- Every write requires a valid super_admin session.
- Public content URLs must use HTTPS.
- Image uploads accept JPEG, PNG and WebP. Audio uploads accept MPEG/MP3, MP4/M4A, OGG and WebM only. Both categories are limited to 350 KiB and are treated strictly as media, never executable code.
- Published records are filtered by status, is_active, publish_at and expires_at.
- Text is rendered using textContent. The client does not accept remote HTML or evaluate remote JavaScript.
- A malformed, incomplete, empty or older response never replaces the last valid local snapshot.
- The app loads bundled JSON and assets when offline.
- The config and content version increments when a change is published. The open app revalidates when returning to the foreground or online, and every two minutes while visible. ETag/304 reduces repeat transfer and keeps unchanged payloads small.
- A remote image URL should include a content-specific version parameter. Replace it with a new URL/version when the image changes.

## Additive production migration and release gate

The 20261221 migration creates the live app-config/content tables and their indexes only when absent, then inserts a default row with INSERT OR IGNORE. It does not drop or alter any existing 1.0.420 table. Check the migration list and review its SQL before applying it.

Apply the migration to the intended production D1 database:

~~~powershell
npx --no-install wrangler d1 migrations apply hubaish-smart-guide --remote --config cloudflare-worker/wrangler.toml
~~~

Deploy the Worker after the migration succeeds:

~~~powershell
npx --no-install wrangler deploy --config cloudflare-worker/wrangler.toml
~~~

Smoke-check GET /public/app-config and GET /public/app-content for HTTP 200, valid JSON and an ETag. Repeat each request with If-None-Match set to its ETag and confirm HTTP 304. Verify existing 1.0.420 routes still respond. Do not insert public test records into production.

Production verification on 2026-12-21: the additive migration 20261221_live_app_config.sql is applied to the remote hubaish-smart-guide D1 database and Worker hubaish-cms is deployed as version b653a209-ef30-4399-b789-09b9455d99ba. Live checks returned HTTP 200 and valid JSON for /public/app-config, /public/app-content, /identity/public/shops, /api/marketplace and /api/health. Both public app endpoints returned HTTP 304 when revalidated with their ETag.

The app's remote channel is data-only. It cannot replace HTML, CSS, JavaScript, DEX, JAR, SO, APK or AAB. Android releases still require a separately signed APK/AAB artifact and their normal store-review process.
