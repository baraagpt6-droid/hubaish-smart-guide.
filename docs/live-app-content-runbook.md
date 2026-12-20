# Hubaish Live App Content Runbook

## Scope

This system updates approved data, configuration and images for installed app builds without downloading or executing remote code. It does not update HTML templates, CSS, JavaScript, DEX, JAR, SO, APK or AAB.

Public read endpoints:

- GET /public/app-config — versioned config with ETag and 304 support.
- GET /public/app-content — published records, optionally filtered with ?section=...
- GET /public/app-media?id=UUID&v=1 — immutable image from the existing KV media store.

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

The media directory merges server records with the bundled reference directory. A matching slug overrides its local reference entry. A new published slug is appended automatically.

## Upload an icon or image

JPEG, PNG and WebP are supported. The upload limit is 350 KB. SVG is rejected.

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
- Media uploads accept only JPEG, PNG and WebP; images are not treated as executable code.
- Published records are filtered by status, is_active, publish_at and expires_at.
- Text is rendered using textContent. The client does not accept remote HTML or evaluate remote JavaScript.
- A malformed, incomplete, empty or older response never replaces the last valid local snapshot.
- The app loads bundled JSON and assets when offline.
- The config and content version increments when a change is published. The open app revalidates when returning to the foreground or online, and every two minutes while visible. ETag/304 reduces repeat transfer and keeps unchanged payloads small.
- A remote image URL should include a content-specific version parameter. Replace it with a new URL/version when the image changes.

## Local migration and release gate

Apply migrations only to the local D1 database for testing:

~~~powershell
npx --no-install wrangler d1 migrations apply hubaish-smart-guide --local --config cloudflare-worker/wrangler.toml
~~~

Do not use --remote. Production D1 migration and Worker deployment remain separate approval steps after review. Do not build or upload AAB until explicitly approved.
