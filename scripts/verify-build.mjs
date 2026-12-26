import { access, readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const required = [
  'cloudflare-worker/live-app-config.js','cloudflare-worker/live-app-config.test.mjs','cloudflare-worker/media-storage.js','cloudflare-worker/media-storage.test.mjs','cloudflare-worker/media-storage-worker.test.mjs','cloudflare-worker/migrations/20261221_live_app_config.sql','cloudflare-worker/migrations/20261222_visitor_media_storage.sql',
  'scripts/live-app-config.test.mjs','scripts/live-app-visibility.test.mjs','scripts/welcome-audio.test.mjs','scripts/android_install_referrer.py','scripts/test-android-install-referrer.py','scripts/publish-live-content.mjs','docs/live-app-content-runbook.md','docs/LIVE_OPS_PLAYBOOK.md',
  'www/live-app-config.js','www/live-app-content.css','www/data/app-config.default.json',
  'www/experience-upgrades.js','www/assets/experience-upgrades.css','www/haptics.js','scripts/experience-upgrades.test.mjs',
  'www/heritage-frame.js','www/memory-studio.js','www/assets/heritage-frame.css','scripts/heritage-gallery-media.test.mjs',
  'www/index.html','cloudflare-worker/migrations/20261226_gallery_media_tombstones.sql','www/media-directory.js','www/phone-direction.js','scripts/phone-direction.test.mjs','scripts/media-directory-links.test.mjs','www/runtime-guard.js','www/runtime-guard.css','www/remote-feature-controls.css','scripts/runtime-guard.test.mjs','scripts/service-worker-self-healing.test.mjs','scripts/account-otp-ux.test.mjs','scripts/live-content-cli.test.mjs','scripts/live-content-sanitizer.mjs','scripts/live-content-sanitizer.test.mjs','scripts/emergency-numbers.test.mjs','scripts/preflight-production-444.py','scripts/publish-production-444.py','.github/workflows/publish-production-444.yml','.github/workflows/build-production-aab.yml','scripts/preflight-production-445.py','scripts/publish-production-445.py','.github/workflows/publish-production-445.yml','.github/workflows/build-production-aab-445.yml','scripts/preflight-production-446.py','scripts/publish-production-446.py','.github/workflows/publish-production-446.yml','.github/workflows/build-production-aab-446.yml','www/light-mode-refinement.css','scripts/light-mode-contrast.test.mjs','scripts/android_tts_audio.py','scripts/test-android-tts-audio.py','scripts/android_secure_storage.py','scripts/test-android-secure-storage.py','scripts/local-auth-worker-smoke.mjs','scripts/auth-market-access.test.mjs','cloudflare-worker/wrangler.auth-local.toml','www/home-dashboard.js','www/home-dashboard.css','www/assets/home-icons/district-map.svg','www/assets/home-icons/fort.svg','www/assets/home-icons/briefcase.svg','www/assets/home-icons/megaphone.svg','www/assets/home-icons/sprout.svg','www/assets/home-icons/memory-frame.svg','www/hudhud-integration.js','www/hudhud-integration.css','www/hudhud-v15-splash.js','www/hudhud-v15-splash.css','www/assets/images/hudhud-v15-logo.png','www/assets/images/hudhud-v15-logo-transparent.png','www/assets/images/hudhud-v15-logo-header.png','www/assets/images/hudhud-v15-atlas.png','www/assets/images/hudhud-mascot.webp','scripts/hudhud-v15.test.mjs','scripts/hoopoe-copilot.test.mjs','scripts/home-dashboard.test.mjs','www/assets/lucide/README.md','www/assets/lucide/LICENSE','www/assets/lucide/image.svg','www/assets/lucide/radio.svg','www/assets/lucide/heart-pulse.svg','www/assets/lucide/bus.svg','www/assets/lucide/hammer.svg','www/assets/lucide/graduation-cap.svg','www/assets/lucide/book-open.svg','www/assets/lucide/images.svg','www/assets/lucide/store.svg','www/assets/lucide/share-2.svg','www/account.js','www/account.css','www/ugc-consent.js','www/user-moderation.js','www/community-guidelines.html','www/mobile-shell.css','cloudflare-worker/migrations/20261220_ugc_user_safety.sql','cloudflare-worker/migrations/20261220_ugc_user_safety_push_subscriptions.sql','scripts/release-420-regression.test.mjs','www/api-client.js','www/library.js','www/library.css','www/ux-polish.js','www/ux-polish.css','www/assets/ux-polish.js','www/assets/ux-polish.css','www/reliefweb.js','www/lifecycle.js','www/styles.css','www/flagship.css','www/life-hub.css','www/market.css','www/market.js','www/jobs.js','www/app.js','www/smart-favorites.js','www/district-villages.js','www/upgrade-400.js','www/catalog.js','www/features.js','www/district-atlas.js','www/district-atlas.css','www/services.js','www/services.css','www/smart-win-win-hub.js','www/smart-win-win-hub.css','www/data/services.json','www/data/hubaish-boundaries.geojson','www/data/district-profile.json','www/data/hoopoe-knowledge.json',
  'www/github-cms.js','www/gallery.js','www/library.js','www/library.css','www/reliefweb.js','www/knowledge.js','www/notifications.js','www/splash.js','www/data/live-content.json','www/data/heritage-knowledge.json','www/data/citations-registry.json','www/references.html','tools/sources-editor.html','www/athar_hobeish_book.html','www/hobeish_book.html','www/contribution-form-fix.css','www/contribution-form-fix.js','www/assets/images/library/book-athar-hobeish.svg','scripts/sources-library-regression.test.mjs','www/data/geography-review.json','www/sw.js','www/schools-hub.js','www/schools-hub.css','www/data/schools-hub.json','scripts/schools-hub.test.mjs',
  'www/manifest.json','www/manifest.webmanifest','www/icons/icon.svg',
  'www/icons/icon-192.png','www/icons/icon-512.png','www/icons/icon-512-maskable.png','www/icons/apple-touch-icon.png',
  'www/icons/favicon-32.png','www/icons/hubaish-logo-source.webp','www/icons/photo-fallback.svg','www/assets/app.js','www/assets/smart-favorites.js','www/assets/district-villages.js',
  'www/assets/catalog.js','www/assets/features.js','www/assets/styles.css','www/assets/district-atlas.js','www/assets/district-atlas.css','www/assets/services.js','www/assets/services.css','www/assets/smart-win-win-hub.js','www/assets/smart-win-win-hub.css','www/assets/community-services.js','www/assets/community-services.css',
  'www/assets/image-compressor.js','www/assets/smart-systems.js','www/assets/smart-systems.css','www/assets/unified-community-gulf.js','www/assets/unified-community-gulf.css','www/assets/ux-compact.js','www/assets/ux-compact.css',
  'cloudflare-worker/worker.js','cloudflare-worker/account-identity.js','cloudflare-worker/account-identity.sql','cloudflare-worker/account-identity.test.mjs','cloudflare-worker/client-error.test.mjs','cloudflare-worker/facility-duty.test.mjs','cloudflare-worker/official-rates.js','cloudflare-worker/official-rates.test.mjs','cloudflare-worker/smart-systems.js','cloudflare-worker/gulf-community.js','cloudflare-worker/gulf-community.test.mjs','cloudflare-worker/schema.sql','cloudflare-worker/smart-systems.test.mjs','cloudflare-worker/admin-index.test.mjs','cloudflare-worker/public-api-cache.test.mjs','cloudflare-worker/wrangler.toml',
  'capacitor.config.json','package.json','scripts/android_debug_csp.py','scripts/test-android-debug-csp.py','scripts/generate-icons.py',
  'scripts/apply-android-icons.py','scripts/patch-android-config.py','scripts/android_gradle_repositories.py','scripts/test-android-gradle-repositories.py',
  'scripts/serve.mjs','scripts/mobile-shell.test.mjs','scripts/chrome-cdp.mjs','scripts/ui-regression.test.mjs','scripts/unified-community-gulf.test.mjs','scripts/api-client.test.mjs','scripts/android-edge-to-edge.test.mjs','scripts/smart-favorites-villages.test.mjs','scripts/smart-win-win-hub.playwright.mjs','scripts/verify-android-web-assets.py','scripts/configure-cloudflare-kv.mjs','scripts/resolve-cloudflare-worker-url.mjs','.github/workflows/deploy-cloudflare-worker.yml','.github/workflows/build-and-deploy.yml',
  '.github/workflows/worker-production-health.yml','.github/workflows/deploy-cloudflare-worker.yml','scripts/configure-cloudflare-kv.mjs','README.md','cloudflare-worker/README.md','docs/cloudflare-d1-push-setup.md',
  'assets/icon-only.png','assets/hubaish-launcher-foreground.png','assets/hubaish-launcher-background.png',
  'assets/splash.png','assets/splash-dark.png',
  'Gemfile','fastlane/Appfile','fastlane/Fastfile',
  'fastlane/metadata/android/ar/title.txt','fastlane/metadata/android/ar/short_description.txt','fastlane/metadata/android/ar/full_description.txt','fastlane/metadata/android/ar/changelogs/default.txt',
  'fastlane/metadata/android/en-US/title.txt','fastlane/metadata/android/en-US/short_description.txt','fastlane/metadata/android/en-US/full_description.txt','fastlane/metadata/android/en-US/changelogs/default.txt',
  'play-store/assets/ar/feature-graphic-1024x500.png','scripts/render-play-feature-graphic.mjs','scripts/prepare-play-store-assets.py','scripts/normalize-play-screenshots.py','scripts/capture-play-screenshots.mjs','scripts/normalize-play-screenshots.py','scripts/verify-play-store.mjs','scripts/prepare-android-release.py','scripts/resolve-play-release.py','scripts/publish-production-441.py','scripts/retire-obsolete-play-draft.py','scripts/retire-preview-419-draft.py','scripts/cleanup-430-draft.py',
  '.github/workflows/google-play-closed-testing.yml','.github/workflows/play-status-monitor.yml','.github/workflows/build-production-aab.yml','.github/workflows/publish-production-441.yml',
  'scripts/monitor-play-status.py','scripts/audit-runtime.mjs','docs/google-play-setup.md',
  'www/weather-himyar.js','www/weather-himyar.css','www/data/himyar-calendar.json',
  'scripts/hubaish-v130-regression.test.mjs','scripts/ask-me-v132-regression.test.mjs'
];
for (const file of required) await access(resolve(root,file));
for (const file of ['www/ux-polish.js','www/ux-polish.css','www/assets/ux-polish.js','www/assets/ux-polish.css']) await access(resolve(root,file));
const read = file => readFile(resolve(root,file),'utf8');
const apiClient = await read('www/api-client.js');
if(!apiClient.includes('MAX_ACTIVE_REQUESTS = 6')||
   !apiClient.includes('FAILURE_COOLDOWN_MS = 30000')||
   !apiClient.includes('POST_COOLDOWN_MS = 4000')||
   !apiClient.includes('stale-while-revalidate')||
   !apiClient.includes('prayer-times')||
   !apiClient.includes('public/community-submissions')||
   !apiClient.includes('deduplicated')||
   !apiClient.includes('attachHoneypot')||
   !apiClient.includes('invalidate(String(url))')) {
  throw new Error('Shared API client must enforce bounded concurrency, TTL cache, single-flight GET, retry cooldown, POST cooldown and public honeypot checks.');
}
const marketJs = await read('www/market.js');
const prepareAndroid = await read('scripts/prepare-android-release.py');
const productionAabWorkflow = await read('.github/workflows/build-production-aab.yml');
const androidRepositories = await read('scripts/android_gradle_repositories.py');
const notifications = await read('www/notifications.js');
const upgrade400 = await read('www/upgrade-400.js');
const releaseVersion = (await read('release-version.txt')).trim();
const [html,css,app,catalog,features,cms,sw,worker,wrangler,workflow,readme,workerReadme,androidPatch,cloudflareDeployWorkflow,kvSetupScript,gallery,knowledgeJs,playMonitorWorkflow,playMonitorScript,runtimeAudit,workerHealthWorkflow,workerUrlResolver,serve,libraryJs,libraryCss,reliefwebJs] = await Promise.all([
  read('www/index.html'),read('www/styles.css'),read('www/app.js'),read('www/catalog.js'),
  read('www/features.js'),read('www/github-cms.js'),read('www/sw.js'),
  read('cloudflare-worker/worker.js'),read('cloudflare-worker/wrangler.toml'),
  read('.github/workflows/build-and-deploy.yml'),read('README.md'),
  read('cloudflare-worker/README.md'),read('scripts/patch-android-config.py'),read('.github/workflows/deploy-cloudflare-worker.yml'),read('scripts/configure-cloudflare-kv.mjs'),read('www/gallery.js'),read('www/knowledge.js'),
  read('.github/workflows/play-status-monitor.yml'),read('scripts/monitor-play-status.py'),read('scripts/audit-runtime.mjs'),
  read('.github/workflows/worker-production-health.yml'),read('scripts/resolve-cloudflare-worker-url.mjs'),read('scripts/serve.mjs'),read('www/library.js'),read('www/library.css'),read('www/reliefweb.js')
]);
const gulfPortalJs = await read('www/assets/unified-community-gulf.js');
const gulfPortalCss = await read('www/assets/unified-community-gulf.css');
const compactUxJs = await read('www/assets/ux-compact.js');
const compactUxCss = await read('www/assets/ux-compact.css');
const adminCommandCenter = await read('www/assets/admin-command-center.js');
const gulfWorker = await read('cloudflare-worker/gulf-community.js');
const gulfSchema = await read('cloudflare-worker/schema.sql');
const homeDashboardJs = await read('www/home-dashboard.js');
const homeDashboardCss = await read('www/home-dashboard.css');
const homeIconMap = [['districts','map'],['places','landmark'],['library','book-open'],['market','store'],['services','briefcase'],['gallery','images'],['media','megaphone'],['initiatives','sprout'],['nabd','radio'],['memory','frame'],['schools-hub','graduation-cap']];
const homeIconFiles = ['districts.webp','landmarks.webp','library.webp','market.webp','services.webp','gallery.webp','media.webp','initiatives.webp','nabd.webp','memory.webp','schools.webp'];
const homeIconAssets = await Promise.all(homeIconFiles.map(file=>readFile(resolve(root,'www/assets/icons-3d-webp/'+file))));
const homeIconMetadata = await Promise.all(homeIconAssets.map(asset=>sharp(asset).metadata()));
const hoopoeMascotAsset = await readFile(resolve(root,'www/assets/images/hudhud-mascot.webp'));
const hoopoeMascotMetadata = await sharp(hoopoeMascotAsset).metadata();
const homeLucideAssets = await Promise.all(['book-open','images','radio','store','graduation-cap','share-2'].map(name=>read('www/assets/lucide/'+name+'.svg')));
const accountClient = await read('www/account.js');
const accountCss = await read('www/account.css');
const identityModule = await read('cloudflare-worker/account-identity.js');
const lifecycleRuntime = await read('www/lifecycle.js');
const runtimeGuard = await read('www/runtime-guard.js');
const runtimeGuardTests = await read('scripts/runtime-guard.test.mjs');
const liveContentCliTests = await read('scripts/live-content-cli.test.mjs');
const emergencyNumberTests = await read('scripts/emergency-numbers.test.mjs');
const serviceWorkerRecoveryTests = await read('scripts/service-worker-self-healing.test.mjs');
const otpUxTests = await read('scripts/account-otp-ux.test.mjs');
const publisher444 = await read('scripts/publish-production-444.py');
const preflight444 = await read('scripts/preflight-production-444.py');
const buildWorkflow444 = await read('.github/workflows/build-production-aab.yml');
const publishWorkflow444 = await read('.github/workflows/publish-production-444.yml');
const clientErrorTelemetryTests = await read('cloudflare-worker/client-error.test.mjs');
const liveOpsPlaybook = await read('docs/LIVE_OPS_PLAYBOOK.md');
const identitySchema = await read('cloudflare-worker/account-identity.sql');
const schoolsHubJs = await read('www/schools-hub.js');
const schoolsHubCss = await read('www/schools-hub.css');
const schoolsHubData = JSON.parse(await read('www/data/schools-hub.json'));
const homeDashboardMarkup = html.match(/<section id="homeDashboard"[\s\S]*?<\/section>/)?.[0]||'';
const homeShortcutCards = [...homeDashboardMarkup.matchAll(/<button class="home-quick-card"[\s\S]*?<\/button>/g)].map(([markup])=>markup);
if(!homeDashboardMarkup||!homeDashboardMarkup.includes('home-share-action')||
   (homeDashboardMarkup.match(/class="home-quick-card"/g)||[]).length!==11||
   homeShortcutCards.length!==11||homeIconMap.some(([destination,icon],index)=>!homeShortcutCards[index]?.includes('data-home-destination="'+destination+'"')||!homeShortcutCards[index]?.includes('data-lucide="'+icon+'"'))||
   !homeDashboardCss.includes('grid-template-columns:repeat(12,minmax(0,1fr))')||
   !homeDashboardCss.includes('grid-column:span 3')||!homeDashboardCss.includes('grid-column:span 4')||
   !homeDashboardJs.includes('window.HubaishOpenSchoolsHub?.()')||
   !homeDashboardCss.includes('padding-bottom:78px!important')||
   !homeDashboardCss.includes('padding-bottom:48px!important')||
   !sw.includes('hubaish-guide-v1.0.428-446-self-healing-v145')||
   !sw.includes("'assets/images/hudhud-mascot.webp'")||!hoopoeMascotMetadata.hasAlpha||hoopoeMascotMetadata.width<160||hoopoeMascotMetadata.height<160||
    homeIconAssets.some((asset,index)=>asset.length<2000||asset.length>(homeIconFiles[index]==='memory.webp'?24576:12288)||asset.subarray(0,4).toString()!=='RIFF'||asset.subarray(8,12).toString()!=='WEBP'||homeIconMetadata[index].width!==160||homeIconMetadata[index].height!==160||homeIconMetadata[index].hasAlpha!==true)||
   homeLucideAssets.some(asset=>!asset.includes('@license lucide-static v1.92.0 - ISC'))||
    homeIconFiles.some(file=>!sw.includes("'assets/icons-3d-webp/"+file+"'"))||
   homeDashboardJs.includes('createElementNS')||!homeDashboardJs.includes('guardSpeedDialCardOverlap')||
   homeDashboardJs.includes("classList.toggle('is-home-card-obstructed'")||homeDashboardCss.includes('body.is-home-card-obstructed .hubaish-quick-fab-wrap')||!homeDashboardJs.includes("classList.remove('is-home-card-obstructed')")||!accountClient.includes("wrap.id='hubaishQuickFabWrap'")||
   !accountClient.includes("makeToolItem('weather'")||!accountClient.includes("makeToolItem('exchange'")||
   !accountClient.includes("makeToolItem('prayer'")||!accountClient.includes("makeToolItem('qibla'")||
   !accountClient.includes("makeAssistantItem(labels.assistant)")||!homeDashboardJs.includes('navigator.onLine')||
   !homeDashboardJs.includes("addEventListener('offline'")||!homeDashboardJs.includes("addEventListener('online'")) {
  throw new Error('The Home shortcut grid, distinct transparent 160px WebP icon assets, connectivity badge, or measured bottom clearance is incomplete.');
}
if(!html.includes('assets/admin-command-center.js')||!sw.includes("'assets/admin-command-center.js'")||!adminCommandCenter.includes('/admin/moderation')||!adminCommandCenter.includes('/admin/market-rates/refresh')){
  throw new Error('Admin command center must be linked, offline-cached, and wired to protected moderation and price-refresh APIs.');
}
if(schoolsHubData.schools.length!==16||schoolsHubData.schools.filter(school=>school.scope==='local').length!==14||schoolsHubData.schools.filter(school=>school.scope==='guest').length!==2||
   !schoolsHubData.schoolAliases?.['تقيل العقاب']?.includes('نقيل العقاب')||
   !html.includes('id="view-schools-hub"')||!html.includes('./schools-hub.css')||!html.includes('./schools-hub.js')||
   !html.includes('data-services-action="students"')||!html.includes('data-community-action="education"')||
   !sw.includes("'schools-hub.js'")||!sw.includes("'schools-hub.css'")||!sw.includes("'data/schools-hub.json'")||
   !schoolsHubJs.includes('HubaishOffline')||!schoolsHubJs.includes('root.HubaishHudHud')||!app.includes("classList.toggle('is-schools-hub', nextTab === 'schools-hub')")||!schoolsHubCss.includes('body.is-schools-hub #hubaishQuickFabWrap')||
   schoolsHubJs.includes('.innerHTML')||schoolsHubJs.includes('onclick=')||schoolsHubJs.includes('confirm(')||schoolsHubJs.includes('alert(')||
   !schoolsHubJs.includes('new URL(')||!schoolsHubCss.includes("'IBM Plex Sans Arabic'")||
   !schoolsHubCss.includes("font-family:'Reem Kufi'")||!schoolsHubCss.includes('var(--shadow)')||
   !schoolsHubCss.includes('var(--r-xl')||!schoolsHubCss.includes('var(--surface)')) {
  throw new Error('Schools Hub data, nine-tab offline bundle, safe rendering, navigation or native Hubaish theme integration is incomplete.');
}
if(!html.includes('id="unifiedCommunityGulf"')||!html.includes('./assets/unified-community-gulf.js')||!html.includes('./assets/unified-community-gulf.css')||!html.includes('./assets/ux-compact.js')||!html.includes('./assets/ux-compact.css')||!compactUxJs.includes('ug-modal-backdrop')||!compactUxJs.includes('hb_unified_gulf_profile_v1')||!compactUxCss.includes('ai-fab-wrap')||
   !sw.includes('hubaish-guide-v1.0.428-446-self-healing-v145')||
   !sw.includes("'assets/unified-community-gulf.js'")||!sw.includes("'assets/unified-community-gulf.css'")||
   !gulfPortalJs.includes('/public/gulf-community')||!gulfPortalJs.includes('/public/gulf-certificates')||
   !gulfPortalJs.includes('SpeechSynthesisUtterance')||!gulfPortalJs.includes('window.print')||
   gulfPortalJs.includes('innerHTML')||!gulfPortalCss.includes('cubic-bezier(.16,1,.3,1)')||
   !worker.includes('handleGulfCommunityRoute')||!worker.includes('["/api/gulf-community",90]')||
   !gulfSchema.includes('CREATE TABLE IF NOT EXISTS gulf_records')||!gulfSchema.includes('CREATE TABLE IF NOT EXISTS gulf_certificates')) {
  throw new Error('Unified community and Gulf career portal, WebP submission path, certificate API, print styles, D1 schema, or release v30 offline shell is incomplete.');
}

if(!worker.includes('body.website')||!worker.includes('b.website')) {
  throw new Error('Cloudflare Worker must reject non-empty honeypot fields on public and direct submission paths before persistence.');
}
if(!wrangler.includes('[cache]')||!wrangler.includes('enabled = true')||
   !worker.includes('Cloudflare-CDN-Cache-Control')||!worker.includes('headers.set("Cache-Control","no-store")')||!worker.includes('vary.add("Origin")')||
   !workflow.includes("contains(github.event.head_commit.message || '', '[pages-only]')")) {
  throw new Error('Public Worker routes must use origin-separated Workers Cache and preserve the Pages-only deployment guard.');
}
const manifest=JSON.parse(await read('www/manifest.webmanifest'));
const manifestJson=JSON.parse(await read('www/manifest.json'));
const capacitor=JSON.parse(await read('capacitor.config.json'));
const splashJs=await read('www/splash.js');
if(capacitor.plugins.SplashScreen.launchAutoHide!==false||capacitor.plugins.SplashScreen.launchFadeOutDuration!==220||!androidPatch.includes('AtomicBoolean hubaishStartupReady')||!androidPatch.includes('hubaishStartupReady.get()')||!androidPatch.includes('HubaishStartupBridge')||!androidPatch.includes('addJavascriptInterface(new HubaishStartupBridge(), "HubaishStartup")')||!androidPatch.includes('onPageLoaded(WebView loadedWebView)')||!androidPatch.includes('postVisualStateCallback(')||!androidPatch.includes('Startup splash released after first WebView frame')||!androidPatch.includes('setOnExitAnimationListener')||!androidPatch.includes('getView().animate()')||!androidPatch.includes('setDuration(220L)')||!androidPatch.includes('withEndAction(splashView::remove)')||!splashJs.includes('window.HubaishStartup.ready();')||!splashJs.includes('window.Capacitor?.Plugins?.SplashScreen?.hide')||!splashJs.includes('Release Android\'s native splash only after the first welcome frame is ready')||splashJs.includes('nativeSplash.hide')||!splashJs.includes("event.animationName !== 'introEmblemIn'")||!splashJs.includes('nativeStartupReadyTimer = window.setTimeout(releaseNativeSplashAfterPaint, 1400)')||!splashJs.includes("document.addEventListener('DOMContentLoaded', beginWhenVisible"))throw new Error('Android native splash must remain until the original-logo HTML welcome has painted, with a reliable native hide fallback and 220ms fade.');
const pkg=JSON.parse(await read('package.json'));
const data=JSON.parse(await read('www/data/live-content.json'));
const knowledge=JSON.parse(await read('www/data/heritage-knowledge.json'));
const geographyReview=JSON.parse(await read('www/data/geography-review.json'));
const districtProfile=JSON.parse(await read('www/data/district-profile.json'));
const districtAtlasJs=await read('www/district-atlas.js');
const districtAtlasCss=await read('www/district-atlas.css');
const servicesJs=await read('www/services.js');
const servicesCss=await read('www/services.css');
const servicesProfile=JSON.parse(await read('www/data/services.json'));
const hubaishBoundaries=JSON.parse(await read('www/data/hubaish-boundaries.geojson'));
const boundaryExporter=await read('scripts/export-hubaish-boundary.py');
if (!boundaryExporter.includes('5111a5a4-9f4d-4af1-af57-9ef779af287e') || !boundaryExporter.includes('properties.get("adm2_srcid") or properties.get("adm2_pcode")') || boundaryExporter.includes('c79a3728-44cd-4d20-8ea4-ecfab88c1450')) throw new Error('The official OCHA Admin-2 export must use the active HDX GeoJSON resource and resolve both current and legacy source-code fields.');
const playReleaseWorkflow=await read('.github/workflows/google-play-closed-testing.yml');
const geographyPayload=JSON.stringify(data)+"\\n"+JSON.stringify(knowledge)+"\\n"+readme;
if (html.includes('<select <input') || html.includes('<select <select')) throw new Error('HTML form markup must not nest an input or another select element inside a select.');

if(servicesProfile.schemaVersion!==1||!Array.isArray(servicesProfile.categories)||servicesProfile.categories.length!==9||!Array.isArray(servicesProfile.evidenceTiers)||servicesProfile.evidenceTiers.length!==5||!Array.isArray(servicesProfile.services))throw new Error('Hubaish services catalogue schema or evidence tiers are incomplete.');
const serviceCategories=new Set(['health','education','food','shopping','maintenance','transport','agriculture_water','finance','public_services']);
const evidenceTiers=new Set(['official_data','historical_ref','dated_project','public_map','unverified']);
if(servicesProfile.categories.some(item=>!serviceCategories.has(item.id))||servicesProfile.evidenceTiers.some(item=>!evidenceTiers.has(item.id)))throw new Error('Hubaish services contains an unrecognized category or evidence tier.');
if(hubaishBoundaries.type!=='FeatureCollection'||hubaishBoundaries.metadata?.source!=='OCHA Yemen / HDX COD-AB'||hubaishBoundaries.metadata?.admin_level!==2||hubaishBoundaries.metadata?.target_pcode!=='YE1108'||!String(hubaishBoundaries.metadata?.license||'').includes('CC BY')||!String(hubaishBoundaries.metadata?.dataset_url||'').startsWith('https://data.humdata.org/'))throw new Error('OCHA Hubaish Admin-2 GeoJSON provenance or metadata is invalid.');
if(!boundaryExporter.includes('5111a5a4-9f4d-4af1-af57-9ef779af287e')||!boundaryExporter.includes('properties.get("adm2_srcid")')||!boundaryExporter.includes('properties.get("adm2_pcode")'))throw new Error('OCHA boundary exporter must use the current HDX GeoJSON resource and prefer the stable Yemen Admin-2 source code.');
const hubaishBoundaryFeatures=hubaishBoundaries.features.filter(feature=>String(feature.properties?.adm2_srcid||feature.properties?.adm2_pcode||'').toUpperCase()==='YE1108');
if(hubaishBoundaryFeatures.length!==1||!['Polygon','MultiPolygon'].includes(hubaishBoundaryFeatures[0].geometry?.type))throw new Error('GeoJSON must contain exactly one Hubaish YE1108 Admin-2 polygon.');
if(hubaishBoundaries.features.some(feature=>!['Polygon','MultiPolygon'].includes(feature.geometry?.type)))throw new Error('Only original Admin-2 polygon geometries are permitted in the Hubaish boundary layer.');
if(!Array.isArray(hubaishBoundaries.metadata?.adjacent_pcodes)||hubaishBoundaries.metadata.adjacent_pcodes.length<1)throw new Error('OCHA adjacency list is missing.');
function pointInRing(longitude,latitude,ring){
  if(!Array.isArray(ring)||ring.length<4)return false;
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [xi,yi]=ring[i],[xj,yj]=ring[j];
    if(((yi>latitude)!==(yj>latitude))&&longitude<((xj-xi)*(latitude-yi))/(yj-yi)+xi)inside=!inside;
  }
  return inside;
}
function pointInAdmin2(longitude,latitude,geometry){
  const polygons=geometry?.type==='Polygon'?[geometry.coordinates]:geometry?.type==='MultiPolygon'?geometry.coordinates:[];
  return polygons.some(polygon=>Array.isArray(polygon)&&polygon.length&&pointInRing(longitude,latitude,polygon[0])&&!polygon.slice(1).some(hole=>pointInRing(longitude,latitude,hole)));
}
const facilityIds=new Set();
for(const service of servicesProfile.services){
  if(!service.id||facilityIds.has(service.id)||!service.title||!service.body||!service.source||!service.serviceCategory||!evidenceTiers.has(service.evidenceTier))throw new Error('A static Hubaish service record is missing a unique identity, evidence or source.');
  facilityIds.add(service.id);
  if(service.sourceUrl&&!String(service.sourceUrl).startsWith('https://'))throw new Error('A service source URL must use HTTPS.');
  const hasLatitude=Number.isFinite(service.latitude),hasLongitude=Number.isFinite(service.longitude);
  if(hasLatitude!==hasLongitude)throw new Error('A service coordinate must contain both latitude and longitude.');
  if(hasLatitude&&!pointInAdmin2(service.longitude,service.latitude,hubaishBoundaryFeatures[0].geometry))throw new Error('A published service coordinate falls outside Hubaish Admin-2.');
  if(service.operatingStatus==='current'&&!service.currentStatusSource)throw new Error('A current operating-status claim requires a dated source.');
}
const expectedFacilityIds=[
 'wb-ehcp-hobeish-district-center-hc-2022',
 'geonames-7447548-markaz-sihhi-hubaysh',
 'geonames-7448590-wahdah-sihhiyah-suq-ar-rubu',
 'geonames-7448587-wahdah-sihhiyah-milkan',
 'health-jaafara-2025','saeed-medical-2024','dhulmah-health-2026','aisha-school-2026','zawahi-school-historical','wuhaza-historical-centre'
];
for(const id of expectedFacilityIds)if(!facilityIds.has(id))throw new Error('A source-backed Hubaish health facility record is missing: '+id);
if(servicesProfile.services.length!==expectedFacilityIds.length)throw new Error('Hubaish health facilities must be sourced and reviewed individually; unexpected or duplicate records were found.');
if(servicesProfile.services.filter(item=>item.evidenceTier==='public_map').length!==3||servicesProfile.services.filter(item=>item.evidenceTier==='dated_project').length!==5||servicesProfile.services.filter(item=>item.evidenceTier==='historical_ref').length!==2)throw new Error('Service evidence tiers do not match their source records.');
if(servicesProfile.services.length!==expectedFacilityIds.length||servicesProfile.services.filter(item=>item.serviceCategory==='health').length!==7||servicesProfile.services.filter(item=>item.serviceCategory==='education').length!==3)throw new Error('The expanded health and education catalogue is incomplete.');
if(!servicesJs.includes('/api/services')||!servicesJs.includes('/public/community-submissions')||!servicesJs.includes('evidenceTier')||!servicesJs.includes('YE1108')||servicesJs.includes('innerHTML')||!worker.includes('"/api/services":"service"')||!worker.includes('path==="/public/community-submissions"'))throw new Error('Services portal must use safe DOM rendering and preserve both the D1 public read and KV-compatible submission route.');


if(districtProfile.schemaVersion!==1||districtProfile.scope!=="مديرية حبيش، محافظة إب، الجمهورية اليمنية")throw new Error('District factbook schema or geography scope is invalid.');
if(!Array.isArray(districtProfile.statistics)||districtProfile.statistics.length<5||!Array.isArray(districtProfile.subDistricts)||districtProfile.subDistricts.length!==22||!Array.isArray(districtProfile.records)||!Array.isArray(districtProfile.sources)||districtProfile.records.length<12||districtProfile.sources.length<10)throw new Error('District factbook is missing statistics, reference districts, records or sources.');
if(districtProfile.administrativeCounts?.currentReferenceListCount!==22||districtProfile.administrativeCounts?.historicalReferenceCount!==27)throw new Error('The contemporary 22-name reference and separate historical 27-name count must remain distinct.');
const atlasSourceIds=new Set(districtProfile.sources.map(x=>x.id));
for(const record of districtProfile.records){
  if(!record.id||!record.title||!record.summary||!record.sourceId||!atlasSourceIds.has(record.sourceId))throw new Error('District factbook record has incomplete content or a missing source: '+String(record.id||record.title));
  if(!['heritage','health','education','roads','water','agriculture','administration'].includes(record.category))throw new Error('District factbook contains an unsupported category: '+record.category);
  if(!['documented','caution','dated'].includes(record.statusType))throw new Error('District factbook record is missing a truthful evidence status: '+record.id);
}
for(const source of districtProfile.sources){
  if(!source.id||!source.title||!String(source.url||'').startsWith('https://'))throw new Error('District factbook source is incomplete or not HTTPS: '+String(source.id||source.title));
}
if(districtProfile.statistics.some(x=>!x.sourceId||!atlasSourceIds.has(x.sourceId)))throw new Error('A displayed district statistic has no source.');
if(districtProfile.subDistricts.some(x=>!String(x).trim())||new Set(districtProfile.subDistricts).size!==22)throw new Error('Reference district names must be 22 non-empty unique entries.');
if(districtProfile.records.some(x=>x.phone||x.whatsapp||x.openNow||x.hours||x.businessStatus))throw new Error('Unverified operational business/contact fields must not be included in the factbook.');
if(!districtProfile.unknowns?.some(x=>x.includes('محلات'))||!districtProfile.geography?.boundaryNote)throw new Error('Factbook must disclose missing commercial data and geographic boundary limits.');
if(!districtAtlasJs.includes("fetch(DATA_URL")||!districtAtlasJs.includes("renderError")||!districtAtlasJs.includes("setActiveTab")||!districtAtlasJs.includes("noopener noreferrer"))throw new Error('District atlas must use local fetch, error handling, navigation tabs and safe external links.');
if(!html.includes('id="districtAtlas"')||!html.includes('id="districtAtlasPanel"')||!html.includes('id="districtAtlasSearch"')||!html.includes('id="openDistrictAtlasHome"'))throw new Error('District atlas interface or Home shortcut is incomplete.');
if(!sw.includes("'flagship.css'")||!sw.includes("'jobs.js'")||!sw.includes("'smart-favorites.js'")||!sw.includes("'district-villages.js'")||!sw.includes("'assets/smart-favorites.js'")||!sw.includes("'assets/district-villages.js'")||!sw.includes("'assets/image-compressor.js'")||!sw.includes("'assets/smart-systems.js'")||!sw.includes("'assets/smart-systems.css'")||!sw.includes("'assets/unified-community-gulf.js'")||!sw.includes("'assets/unified-community-gulf.css'")||!sw.includes("'haptics.js'")||!sw.includes("hubaish-guide-v1.0.428-446-self-healing-v145")||
   !sw.includes("'remote-feature-controls.css'")||
   !sw.includes("'runtime-guard.js'")||
   !sw.includes("'live-app-config.js'")||!sw.includes("'live-app-content.css'")||!sw.includes("'data/app-config.default.json'")||!sw.includes("'assets/images/library/book-memory-of-clouds.webp'")||!sw.includes("'assets/images/library/book-atlas-22.webp'")||!sw.includes("'assets/images/library/book-coffee-terraces.webp'")||sw.includes("'assets/images/library/author-sadeq-alnahi.webp'")||!sw.includes("'library.css'")||!sw.includes("'library.js'")||!sw.includes("'reliefweb.js'")||!sw.includes("'life-hub.css'")||!sw.includes("'market.css'")||!sw.includes("'market.js'")||!sw.includes("'district-atlas.js'")||!sw.includes("'district-atlas.css'")||!sw.includes("'data/district-profile.json'")||!sw.includes("'services.js'")||!sw.includes("'services.css'")||!sw.includes("'data/services.json'")||!sw.includes("'data/hubaish-boundaries.geojson'")||!sw.includes("'smart-win-win-hub.js'")||!sw.includes("'smart-win-win-hub.css'")||!sw.includes("'assets/smart-win-win-hub.js'")||!sw.includes("'assets/smart-win-win-hub.css'")||!sw.includes("'ux-polish.js'")||!sw.includes("'ux-polish.css'")||!sw.includes("'assets/ux-polish.js'")||!sw.includes("'assets/ux-polish.css'"))throw new Error('Five-tab, marketplace, district atlas, services and smart win-win portal resources must be cached offline under the current cache identity.');

const dataDeletionPage = await read('www/data-deletion.html');
if(!dataDeletionPage.includes('mailto:baraagpt6@gmail.com')||
   !dataDeletionPage.includes('up to 90 days')||
   !dataDeletionPage.includes('up to 365 days')||
   !html.includes('./data-deletion.html')||
   !sw.includes("'data-deletion.html'")||
   !(await read('www/privacy-policy.html')).includes('./data-deletion.html')) {
  throw new Error('The public data deletion request route must be linked from the app, privacy policy and offline shell.');
}
const verifiedSources = JSON.parse(await read('www/data/citations-registry.json'));
const sourcesPage = await read('www/references.html');
const sourcesEditor = await read('tools/sources-editor.html');
const sourcesIndexHtml = await read('www/index.html');
const sourcesServiceWorker = await read('www/sw.js');
if(verifiedSources.items?.length!==13||verifiedSources.replacements?.length!==7||Object.keys(verifiedSources.sections||{}).length!==4||verifiedSources.meta?.registryStatus!==undefined||verifiedSources.meta?.originalRegistrySupplied!==undefined||
   !sourcesPage.includes('منهج التوثيق')||!sourcesPage.includes('طلب تصحيح أو بلاغ حقوق')||
   !sourcesEditor.includes('localStorage')||sourcesServiceWorker.includes("'sources-editor.html'")||sourcesServiceWorker.includes("'tools/sources-editor.html'")||!libraryJs.includes('references.html')||!sourcesIndexHtml.includes('phone-direction.js')||!sourcesServiceWorker.includes("'phone-direction.js'")||!sourcesIndexHtml.includes('contribution-form-fix.css')||
   !sourcesIndexHtml.includes('contribution-form-fix.js')||!sourcesServiceWorker.includes("'data/citations-registry.json'")||
   !sourcesServiceWorker.includes("'athar_hobeish_book.html'")) {
 throw new Error('Verified sources registry, editor or offline integration is incomplete.');
}
const forbiddenExternalLabels=["صهبان","وادي بناء","جبل هران","المحويت","سفيان","سحار","مخلاف الحبيشية","ذو حبيش","بنو حبيش"];
for(const label of forbiddenExternalLabels)if(geographyPayload.includes(label))throw new Error('Out-of-scope geographic label found in public guide data: '+label);
if(/(?:^|[\\s،؛/])دمت(?=$|[\\s،؛/])/u.test(geographyPayload)||/(?:^|[\\s،؛/])رداع(?=$|[\\s،؛/])/u.test(geographyPayload))throw new Error('Out-of-scope locality label found in public guide data.');
if(!Array.isArray(data.subDistricts)||data.subDistricts.length!==22||data.subDistricts.some(x=>x.district_name_ar==null))throw new Error('The Hubaish reference district list must contain exactly 22 named entries.');
const assets = {
  app: await read('www/assets/app.js'),
  smartFavorites: await read('www/assets/smart-favorites.js'),
  districtVillages: await read('www/assets/district-villages.js'),
  catalog: await read('www/assets/catalog.js'),
  features: await read('www/assets/features.js'),
  styles: await read('www/assets/styles.css'),
  districtAtlas: await read('www/assets/district-atlas.js'),
  districtAtlasCss: await read('www/assets/district-atlas.css'),
  services: await read('www/assets/services.js'),
  servicesCss: await read('www/assets/services.css'),
  smartWinWin: await read('www/assets/smart-win-win-hub.js'),
  smartWinWinCss: await read('www/assets/smart-win-win-hub.css')
};
const smartWinWinJs = await read('www/smart-win-win-hub.js');
const smartWinWinCss = await read('www/smart-win-win-hub.css');
const communityServicesJs = await read('www/assets/community-services.js');
const communityServicesCss = await read('www/assets/community-services.css');
const uxPolishJs = await read('www/ux-polish.js');
const uxPolishCss = await read('www/ux-polish.css');
const uxPolishAssetsJs = await read('www/assets/ux-polish.js');
const uxPolishAssetsCss = await read('www/assets/ux-polish.css');
if (uxPolishJs!==uxPolishAssetsJs || uxPolishCss!==uxPolishAssetsCss || !html.includes('./ux-polish.js') || !html.includes('./ux-polish.css')) {
  throw new Error('Interactive UX assets must be linked from index.html and byte-identical in www/assets/.');
}
const smartFavoritesJs = await read('www/smart-favorites.js');
const districtVillagesJs = await read('www/district-villages.js');
if (!html.includes('./assets/community-services.js') || !html.includes('./assets/community-services.css') ||
    !sw.includes("'assets/community-services.js'") || !sw.includes("'assets/community-services.css'") ||
    !communityServicesJs.includes('window.HubaishAdminContact') ||
    !communityServicesJs.includes('expatOrderForm') ||
    !communityServicesCss.includes('prefers-reduced-motion') ||
    !communityServicesCss.includes('env(safe-area-inset-bottom,')) {
  throw new Error('Community support UI must be linked, syntax-checked and cached in the offline shell.');
}
if (assets.app!==app || assets.smartFavorites!==smartFavoritesJs || assets.districtVillages!==districtVillagesJs || assets.catalog!==catalog || assets.features!==features || assets.styles!==css || assets.districtAtlas!==districtAtlasJs || assets.districtAtlasCss!==districtAtlasCss || assets.services!==servicesJs || assets.servicesCss!==servicesCss || assets.smartWinWin!==smartWinWinJs || assets.smartWinWinCss!==smartWinWinCss) {
  throw new Error('Android duplicate web assets do not match the current web sources.');
}
for (const file of ['www/weather-himyar.js','www/live-app-config.js','www/api-client.js','scripts/publish-live-content.mjs','cloudflare-worker/live-app-config.js','www/lifecycle.js','www/app.js','www/smart-favorites.js','www/district-villages.js','www/market.js','www/catalog.js','www/features.js','www/district-atlas.js','www/services.js','www/smart-win-win-hub.js','www/ux-polish.js','www/jobs.js','scripts/smart-win-win-hub.playwright.mjs','www/assets/community-services.js','www/github-cms.js','www/gallery.js','www/knowledge.js','www/notifications.js','www/library.js','www/reliefweb.js','www/sw.js','www/upgrade-400.js','cloudflare-worker/worker.js','cloudflare-worker/official-rates.js','cloudflare-worker/official-rates.test.mjs','www/assets/image-compressor.js','www/assets/smart-systems.js','www/assets/ux-compact.js','www/assets/unified-community-gulf.js','cloudflare-worker/gulf-community.js','cloudflare-worker/gulf-community.test.mjs','scripts/unified-community-gulf.test.mjs','cloudflare-worker/admin-index.test.mjs','cloudflare-worker/public-api-cache.test.mjs','cloudflare-worker/smart-systems.test.mjs','scripts/api-client.test.mjs','scripts/audit-runtime.mjs','scripts/resolve-cloudflare-worker-url.mjs','scripts/android-edge-to-edge.test.mjs','scripts/smart-favorites-villages.test.mjs']) {
  const result=spawnSync(process.execPath,['--check',resolve(root,file)],{encoding:'utf8'});
  if(result.status!==0)throw new Error('JavaScript syntax error in '+file+': '+(result.stderr||result.stdout));
}

const smartHubHtml = html.includes('id="smartWinWinHub"') && html.includes('data-wwh-tab="requests"') &&
  html.includes('data-wwh-tab="submit"') && html.includes('data-wwh-tab="ambassadors"') &&
  html.includes('id="wwhHomeShortcut"') && html.includes('data-wwh-open="requests"');
const smartHubJs = smartWinWinJs.includes("'/api/direct-requests'") &&
  smartWinWinJs.includes("'/api/direct-wallet/daily-reward'") &&
  smartWinWinJs.includes("'/api/gold-partner/config'") &&
  smartWinWinJs.includes("window.Fuse") && smartWinWinJs.includes("localStorage");
const smartHubWorker = worker.includes('const WIN_WIN_DISTRICTS = new Set([') &&
  worker.includes('env.ADMIN_WHATSAPP') && worker.includes('/admin/gold-partner/requests');
const smartHubMirror = smartWinWinJs === assets.smartWinWin && smartWinWinCss === assets.smartWinWinCss;
const districtList = JSON.parse(await read('www/data/district-profile.json')).subDistricts;
if (!smartHubHtml || !smartHubJs || !smartHubWorker || !smartHubMirror || !worker.includes('path==="/admin/direct-requests"') ||
    !Array.isArray(districtList) || districtList.length !== 22 ||
    !sw.includes("hubaish-guide-v1.0.428-446-self-healing-v145") ||
    !sw.includes("'assets/smart-win-win-hub.js'") ||
    !sw.includes("'assets/smart-win-win-hub.css'") ||
    smartWinWinJs.includes("967770000000") || html.includes("967770000000") ||
    /(?:10\s*points?\s*=\s*1|point top.?up|recharge points)/i.test(smartWinWinJs)) {
  throw new Error('Smart win-win portal must stay mirrored, offline-cached, confined to 22 reference districts, free from point sales, and use only optional ADMIN_WHATSAPP configuration.');
}

if(!worker.startsWith('import { handleSmartSystemsRoute, deleteAccountPushSubscriptions, deleteAccountSmartJobs } from "./smart-systems.js";')||
   !worker.includes('const smartSystemsResponse=await handleSmartSystemsRoute')||
   !worker.includes('["/api/alerts",20]')||!worker.includes('["/api/verified",30]')||
   !worker.includes('value.publicContact===true')||!worker.includes('value.contactPublic===true')||
   !html.includes('id="smartAdminAlertForm"')||!html.includes('id="smartAdminVerifiedForm"')||
   !sw.includes("hubaish-guide-v1.0.428-446-self-healing-v145")) {
  throw new Error('D1 smart routes, alert/verification admin controls, or Service Worker v9 integration is incomplete.');
}

if(!html.includes('<link rel="stylesheet" href="./account.css">')||!html.includes('<script src="./account.js" defer></script>')||!sw.includes("'account.js'")||!sw.includes("'account.css'")||!worker.includes('handleIdentityRoute')||!identityModule.includes('RESEND_API_KEY')||!identityModule.includes('BREVO_API_KEY')||!identityModule.includes('GOOGLE_CLIENT_ID')||!identityModule.includes('/identity/admin/review')||!identityModule.includes('status: "pending"')||!identitySchema.includes('CREATE TABLE IF NOT EXISTS account_users')||!identitySchema.includes('CREATE TABLE IF NOT EXISTS seller_shops')||!identitySchema.includes('CREATE TABLE IF NOT EXISTS account_media')||!accountClient.includes('hubaishAccountDialog')||!accountClient.includes('data-hubaish-quick')||!accountClient.includes('function openAdminPortal')||!accountClient.includes('function addQuickFab')||!accountClient.includes('loadDistrictOptions')||!accountCss.includes('#062C1E')||!accountCss.includes('.hubaish-quick-fab-wrap')||!identityModule.includes('new Uint8Array(await crypto.subtle.digest')||!identityModule.includes('new Uint8Array(await crypto.subtle.sign')||!identityModule.includes('new Uint8Array(bits)'))throw new Error('Account UI, OTP/Google auth contracts, cryptographic byte encoding, seller moderation schema or offline cache integration is incomplete.');
const workerUnitTests=spawnSync(process.execPath,['--test',resolve(root,'cloudflare-worker/media-storage-worker.test.mjs'),resolve(root,'cloudflare-worker/account-identity.test.mjs'),resolve(root,'cloudflare-worker/client-error.test.mjs'),resolve(root,'cloudflare-worker/official-rates.test.mjs'),resolve(root,'cloudflare-worker/admin-index.test.mjs'),resolve(root,'cloudflare-worker/public-api-cache.test.mjs'),resolve(root,'cloudflare-worker/smart-systems.test.mjs'),resolve(root,'cloudflare-worker/gulf-community.test.mjs'),resolve(root,'cloudflare-worker/facility-duty.test.mjs')],{encoding:'utf8'});
if(workerUnitTests.status!==0)throw new Error('Cloudflare Worker administrator-index and public API cache tests failed: '+(workerUnitTests.stdout||'')+(workerUnitTests.stderr||''));
console.log(workerUnitTests.stdout.trim());
const smartSystemsClientTests=spawnSync(process.execPath,['--test',resolve(root,'scripts/smart-systems-client.test.mjs')],{encoding:'utf8'});
if(smartSystemsClientTests.status!==0)throw new Error('Smart system client regression tests failed: '+(smartSystemsClientTests.stdout||'')+(smartSystemsClientTests.stderr||''));
console.log(smartSystemsClientTests.stdout.trim());
const schoolsHubTests=spawnSync(process.execPath,['--test',resolve(root,'scripts/schools-hub.test.mjs')],{encoding:'utf8'});
if(schoolsHubTests.status!==0)throw new Error('Schools Hub data, scoring, privacy and navigation tests failed: '+(schoolsHubTests.stdout||'')+(schoolsHubTests.stderr||''));
console.log(schoolsHubTests.stdout.trim());
const edgeToEdgeTests=spawnSync(process.execPath,['--test',resolve(root,'scripts/android-edge-to-edge.test.mjs')],{encoding:'utf8'});
if(edgeToEdgeTests.status!==0)throw new Error('Android 15 edge-to-edge regression tests failed: '+(edgeToEdgeTests.stdout||'')+(edgeToEdgeTests.stderr||''));
console.log(edgeToEdgeTests.stdout.trim());
const uiRegressionTests=spawnSync(process.execPath,['--test',resolve(root,'scripts/ui-regression.test.mjs')],{encoding:'utf8'});
if(uiRegressionTests.status!==0)throw new Error('UI and service regression tests failed: '+(uiRegressionTests.stdout||'')+(uiRegressionTests.stderr||''));
console.log(uiRegressionTests.stdout.trim());
const smartFavoritesTests=spawnSync(process.execPath,['--test',resolve(root,'scripts/smart-favorites-villages.test.mjs')],{encoding:'utf8'});
if(smartFavoritesTests.status!==0)throw new Error('Smart favorites and village-filter tests failed: '+(smartFavoritesTests.stdout||'')+(smartFavoritesTests.stderr||''));
console.log(smartFavoritesTests.stdout.trim());
const accountUiTests=spawnSync(process.execPath,['--test',resolve(root,'scripts/account-identity-ui.test.mjs'),resolve(root,'scripts/auth-market-access.test.mjs')],{encoding:'utf8'});
if(accountUiTests.status!==0)throw new Error('Account identity and marketplace authorization tests failed: '+(accountUiTests.stdout||'')+(accountUiTests.stderr||''));
console.log(accountUiTests.stdout.trim());
if(!worker.includes('const ADMIN_INDEX_KEY="admins:index"')||
   !worker.includes('async function listAllAdminUsernames')||
   !worker.includes('adminIndexReady')||!worker.includes('kvGetOk')||!worker.includes('kvListOk')||
   worker.includes('env.ADMINS.list({prefix:UP,limit:1})')||
   worker.includes('env.ADMINS.list({prefix:UP,limit:100})')) {
  throw new Error('Cloudflare admin/setup routes must use admins:index and must not depend on direct KV list calls.');
}

for (const fragment of ['./lifecycle.js','./styles.css','./smart-favorites.js','./district-villages.js','./district-atlas.css','./district-atlas.js','./services.css','./services.js','./community.css','./community.js','./splash.js','./app.js','./catalog.js','./features.js','./github-cms.js','./gallery.js','./knowledge.js','./manifest.webmanifest']) {
  if(!html.includes(fragment))throw new Error('Missing app reference: '+fragment);
}
const splashStart=html.indexOf('<div id="appSplash"'),splashEnd=html.indexOf('<header id="appHeader"',splashStart);
const splashMarkup=splashStart>=0&&splashEnd>splashStart?html.slice(splashStart,splashEnd):'';
if (!html.includes('id="appSplash"') || !html.includes('id="welcomeSkipBtn"') || !splashMarkup.includes('class="welcome-visual"') || !splashMarkup.includes('class="hudhud-v15-stage"') || !splashMarkup.includes('class="hudhud-v15-logo"') || !splashMarkup.includes('./assets/images/hudhud-v15-logo-transparent.png') || !splashMarkup.includes('welcome-audio-icon') || !html.includes('id="offlineIndicator"') ||
    !html.includes('id="privacyPolicyText"') || !html.includes('id="languagePickerMenu"') ||
    !html.includes('id="readerFontIncrease"') || !html.includes('id="readerOpenFavorites"') || !html.includes('id="welcomeGreeting"') || splashMarkup.includes('class="welcome-current-logo"') || splashMarkup.includes('>استمع<')) {
  throw new Error('Splash parent emblem, icon-only audio control, entry CTA, offline, privacy, custom language or reading controls are missing.');
}
const headerStart=html.indexOf('<header id="appHeader"'),headerEnd=html.indexOf('</header>',headerStart);
const headerMarkup=headerStart>=0&&headerEnd>headerStart?html.slice(headerStart,headerEnd):'';
const moreStart=html.indexOf('id="view-more"'),moreEnd=html.indexOf('id="aiModal"',moreStart);
const moreMarkup=moreStart>=0&&moreEnd>moreStart?html.slice(moreStart,moreEnd):'';
const hudhudSource=await read('www/hudhud-integration.js');
const hudhudSplash=await read('www/hudhud-v15-splash.js');
const mobileShell=await read('www/mobile-shell.css');
const glassBadgeStyle=mobileShell.match(/\/\* HudaHud identity seal[\s\S]*?\.app-header-logo-button \{([\s\S]*?)\n\}/)?.[1] || '';
if (!headerMarkup.includes('src="./assets/images/ali-ahmad-qasim/hubaish-new-logo.webp"') || headerMarkup.includes('icons/icon-512.png') ||
    !glassBadgeStyle.includes('width: 42px') || !glassBadgeStyle.includes('height: 42px') ||
    !glassBadgeStyle.includes('border: 1px solid rgba(212, 175, 55, .45)') ||
    !glassBadgeStyle.includes('border-radius: 12px') ||
    !glassBadgeStyle.includes('rgba(10, 46, 36, .88)') ||
    /#fff|white|255,\s*253,\s*246/i.test(glassBadgeStyle) ||
    !mobileShell.includes('hubaishLogoSealSheen') || !mobileShell.includes('hubaishHeaderBadgeIn')) {
  throw new Error('The global header must use a compact dark-emerald glass HudaHud badge with a thin gold frame and no white backing.');
}
if (!moreMarkup.includes('id="hudhudWelcomeAudioEnabled"') || !moreMarkup.includes('صوت الترحيب عند فتح التطبيق') ||
    /HUDHUD SETTINGS|hudhudVoiceSettings|hudhudGreetingName|hudhudGreetingAudio|hudhudSetupVoice|hudhudDeleteGreeting|hudhudPlayGreeting/.test(moreMarkup)) {
  throw new Error('More settings must expose only the Arabic welcome-audio switch.');
}
if (!hudhudSource.includes('function isWelcomeAudioEnabled()') || !hudhudSource.includes('bindWelcomeAudioPreference();') ||
    !hudhudSplash.includes('autoWelcomeAudio') || !androidPatch.includes('webSettings.setMediaPlaybackRequiresUserGesture(false)') ||
    !androidPatch.includes('import android.webkit.WebSettings;')) {
  throw new Error('Automatic local welcome audio must be wired to the preference and Android WebView media settings.');
}
const loginStart=html.indexOf('<form id="workerLoginForm"'),loginEnd=html.indexOf('</form>',loginStart);
const login=loginStart>=0&&loginEnd>loginStart?html.slice(loginStart,loginEnd):'';
if(!login.includes('workerUsername')||!login.includes('workerPassword')||!login.includes('workerRemember')||
   login.includes('workerBootstrapKey')||login.includes('workerEndpoint')||
   html.includes('id="adminPanelToggle"')||html.includes('id="adminAuthGate"')) {
  throw new Error('Public login must only show username, password and 30-day remember-me.');
}
const setupStart=html.indexOf('<form id="workerSetupForm"');
const setupEnd=html.indexOf('</form>',setupStart);
const setup=setupStart>=0&&setupEnd>setupStart?html.slice(setupStart,setupEnd):'';
if(!setup.includes('workerBootstrapKey')||!setup.includes('workerSetupUsername')||
   !setup.includes('workerSetupPassword')||!setup.includes('minlength="12"')||
   setup.includes('workerEndpoint')||setup.includes('GITHUB_TOKEN')||
   !html.includes('id="workerBootstrapCleanupNotice"')) {
  throw new Error('One-time first-admin setup form or bootstrap cleanup notice is missing.');
}
if(!html.includes('id="cloudAdminPanel" class="hidden"')||!html.includes('id="cloudSuperAdminPanel"')||
   !html.includes('id="cloudContentForm"')||!html.includes('id="cloudAdminUsersList"')||
   !html.includes('id="cloudAuditList"')||!html.includes('id="exportJsonBtn"')||
   !html.includes('id="importJsonInput"')) {
  throw new Error('Authenticated admin dashboard, content editor, audit or backup interface is incomplete.');
}
if(!app.includes('function initFloatingAssistant()')||app.includes("wrap.id = 'aiFabWrap'")||app.includes("id = 'aiFabOpen'")||
   !accountClient.includes("wrap.id='hubaishQuickFabWrap'")||
   !accountClient.includes("makeAssistantItem(labels.assistant)")||!accountClient.includes("window.openModal('aiModal')")||
   !html.includes('id="openAiBtn"'))throw new Error('The single Speed Dial, its assistant action or More-tab assistant is missing.');
if(!app.includes('function initMoreSmartTabs()')||!app.includes('function initAdminSubtabs()')||!app.includes('function switchTab(tab) {'))throw new Error('More and administrator smart tabs are missing.');
if(!app.includes('function resolveSmartIntent(question, entityIdentity = null)')||!app.includes('function appendAssistantActionRow(actions)')||!app.includes('function openDistrictProfile(name)')||!app.includes("['content','adminTabEdit','✎',false]")||!app.includes("['media','adminTabQuick','▣',false]")||!app.includes("['community','adminTabRequests','◫',false]")||!app.includes("['admins','adminTabUsers','♙',true]"))throw new Error('Smart Intent coverage or four-section admin routing is incomplete.');
if(!app.includes("const explicitDistrictName=identityDistrictName||window.HubaishDistrictVillages?.resolveDistrictName?.(question,districtNames)||''")||!app.includes("const explicitDistrictPhrase=!!identityDistrictName||q.includes('عزله ')||q.includes('ناحيه ')")||!app.includes("kind:'district-not-found'")||!knowledgeJs.includes("const districtName=window.HubaishDistrictVillages?.resolveDistrictName?.(query)")||!districtVillagesJs.includes("function resolveDistrictName("))throw new Error('Exact district-type retrieval, unknown-name rejection or district normalization is missing.');
if(!app.includes("String(title || key.slice('district:'.length)).replace(/^عزل(?:ة|ه)\\s*/, '').trim()")||!app.includes("String(name || '').replace(/^عزل(?:ة|ه)\\s*/, '').trim()")||!app.includes("navigateToRecord('district:' + cleanName, 'district', 'عزلة ' + cleanName)"))throw new Error('Direct district search must normalize both Arabic spellings of the district prefix before card navigation.');
if(!app.includes("item.scope==='hubaish_district'&&item.status!=='local'")||!app.includes("const normalizedTitle=normalizeArabic([")||!app.includes("item.title,item.title_ar,item.title_en,item.kind,item.category"))throw new Error('Assistant fort and district-history results must use normalized Arabic/English titles and district-scoped evidence.');
if(!cms.includes('const ADMIN_PAGE_SIZE=10')||!cms.includes('dataset.pageControl')||!cms.includes('dataset.adminPage')||!cms.includes('adminListPage=1')||!cms.includes('pageRows=rows.slice(pageStart,pageStart+ADMIN_PAGE_SIZE)'))throw new Error('Published content must use ten-item pagination.');
if(!html.includes('data-ai-question="اقترح جولة من المعالم المنشورة"')||!html.includes('data-ai-question="ما الحصون الموثقة؟"')||!html.includes('data-ai-question="ماذا نعرف عن تاريخ حبيش؟"')||!css.includes('#aiModal .modal-head #aiTitle{color:var(--text-primary')||!css.includes('#aiForm{flex-wrap:wrap}')||!css.includes('#aiForm .hubaish-admin-form-contact{flex:1 0 100%')||!css.includes('#aiSuggestions.quick-searches{display:flex;flex-wrap:wrap'))throw new Error('Assistant chips, theme-aware title contrast or feedback-button layout are incomplete.');
if(!knowledgeJs.includes('knowledge-read-more')||!catalog.includes('reference-full-details')||!gallery.includes('أرشيف صور وفيديوهات حبيش التراثي'))throw new Error('Long knowledge records or heritage photo archive title are not updated.');
if(!app.includes('function initCustomSelects()')||!css.includes('.custom-select-sheet')||!css.includes('.custom-select-option.selected'))throw new Error('The emerald/gold custom select sheet is missing.');
if(!app.includes('state.tab = \'home\'')||!app.includes('function localizeHomeStaticContent()'))throw new Error('Default Home startup or static home translations are missing.');
if(!html.includes('id="cloudLatitude"')||!html.includes('id="cloudLongitude"')||!html.includes('id="cloudElevation"')||
   !html.includes('id="cloudPreviewBtn"')||!cms.includes('function renderContentPreview()')||
   !html.includes('id="itineraryList"')||!html.includes('id="comparePlaceA"')||
   !features.includes('function renderSmartItineraries')||!features.includes('function compareSelectedPlaces')||
   !features.includes('shareExplorerBadge')||!features.includes('quizBest')) {
  throw new Error('Smart routes, comparison or explorer gamification are incomplete.');
}
if (!['AR','EN','TR','FR'].every(lang=>app.includes('appName:') && features.includes(lang+': {')) ||
    !features.includes('#globalSearchInput') || !features.includes('#dataSourceNote') ||
    !features.includes('Politique de confidentialité') || !features.includes('Gizlilik Politikası')) {
  throw new Error('Four-language labels, search, statistics or privacy translations are missing.');
}
if (features.includes('adminUnlocked')||features.includes('ADMIN_PIN_KEY')||
    features.includes('initAdminLock')||features.includes('adminPinEntry')) {
  throw new Error('The legacy device-local PIN admin path must remain removed.');
}
if(cms.includes('githubToken')||cms.includes('API_URL')||cms.includes('readRepositoryFile')||
   cms.includes('cloudAdminForm')||
   !cms.includes('function adminStatus()')||!cms.includes('async function restoreWorkerSession')||
   !cms.includes("readWorkerJson(await workerRequest('/auth/me')")||
   !cms.includes("localStorage.removeItem('hubaish_direct_github_token')")||
   !cms.includes("function isAdmin(){return !!workerToken&&!!workerUser?.username}")) {
  throw new Error('Admin login must use Worker sessions only and validate /auth/me.');
}
if(!cms.includes("fetchWithTimeout(DEFAULT_WORKER_URL+'/auth/login'")||!cms.includes("String($('workerUsername')?.value||'').trim()")||
   !cms.includes("DEFAULT_WORKER_URL+'/setup/status'")||!cms.includes("DEFAULT_WORKER_URL+'/setup'")||
   !cms.includes('async function firstAdminSetup')||!cms.includes('async function refreshSetupStatus')||
   !cms.includes("await workerRequest('/content'")||!cms.includes('data-user-role')||
   !cms.includes('data-user-password')||!cms.includes('data-user-delete')||
   !cms.includes('BOOTSTRAP_KEY')||!cms.includes('workerBootstrapCleanupNotice')) {
  throw new Error('Worker login, one-time setup, cleanup reminder or super-admin account controls are incomplete.');
}
if(!worker.includes('ITER=100000')||!worker.includes('hashIterations:ITER')||
   !worker.includes('function passwordMatches')||!worker.includes('path==="/auth/login"')||
   !worker.includes('path==="/auth/me"')||!worker.includes('path==="/admin/users/password"')||
   !worker.includes('req.method==="DELETE"')||!worker.includes('req.method==="PUT"')||
   !worker.includes('changes:changes.slice(0,100)')||
   !worker.includes('X-Content-Type-Options')||!worker.includes('Content-Security-Policy')||
   !worker.includes('microphone=(self)')||
   !worker.includes('sessionVersion=()=>b64u(random(16))')||
   !worker.includes('String(p.ver||"legacy")!==versionOf(u)')||
   !worker.includes('ver:versionOf(user)')||
   !worker.includes('user.sessionVersion=sessionVersion()')) {
  throw new Error('Worker authentication, RBAC, audit log or security headers are incomplete.');
}
if(!cms.includes('function fetchWithTimeout(')||!cms.includes("'/auth/login'")||!worker.includes('path==="/health"')) {
  throw new Error('Worker login timeouts or the public production health endpoint are missing.');
}
// Permit only the exact Android WebView origins requested; localhost ports and loopback IPs remain prohibited.
const stripAndroidWebViewOrigins=value=>value.replace(/https?:\/\/localhost(?=["',\s])/gi,"");
if(/https?:\/\/localhost|127\.0\.0\.1/i.test(stripAndroidWebViewOrigins(worker))||
   /https?:\/\/localhost|127\.0\.0\.1/i.test(stripAndroidWebViewOrigins(wrangler))) {
  throw new Error('Production Worker CORS must not allow arbitrary loopback origins or localhost ports.');
}
if(!worker.includes('"https://localhost"')||!worker.includes('"http://localhost"')||
   !wrangler.includes('https://localhost')||!wrangler.includes('http://localhost')) {
  throw new Error('Production Worker CORS must explicitly allow the exact Android WebView origins.');
}
const setupStatusRouteIndex=worker.indexOf('if(req.method==="GET"&&path==="/setup/status")');
const workerSecretsGuardIndex=worker.indexOf('if(!env.ADMINS||!env.GITHUB_TOKEN||!env.SESSION_SECRET)');
const setupPostRouteIndex=worker.indexOf('if(req.method==="POST"&&path==="/setup")');
const loginRouteIndex=worker.indexOf('if(req.method==="POST"&&path==="/auth/login")');
const adminUsersRouteIndex=worker.indexOf('if(path==="/admin/users"&&actor.role==="super_admin"&&req.method==="GET")');
const auditRouteIndex=worker.indexOf('if(path==="/admin/audit"');
const setupStatusRoute=worker.slice(setupStatusRouteIndex,workerSecretsGuardIndex);
const setupPostRoute=worker.slice(setupPostRouteIndex,loginRouteIndex);
const adminUsersRoutes=worker.slice(adminUsersRouteIndex,auditRouteIndex);
if(setupStatusRouteIndex<0||workerSecretsGuardIndex<setupStatusRouteIndex||
   setupPostRouteIndex<0||loginRouteIndex<setupPostRouteIndex||
   adminUsersRouteIndex<0||auditRouteIndex<adminUsersRouteIndex||
   !worker.includes('const ADMIN_INDEX_KEY="admins:index"')||!worker.includes('async function loadAdminIndex')||
   !setupStatusRoute.includes('loadAdminIndex(env,req)')||!setupPostRoute.includes('loadAdminIndex(env,req)')||
   !adminUsersRoutes.includes('loadAdminIndex(env,req,[actor.username])')||
   (setupStatusRoute+setupPostRoute+adminUsersRoutes).includes('env.ADMINS.list(')) {
  throw new Error('Setup status, first-admin setup and administrator account-management routes must use admins:index and must not call KV list directly.');
}
if(!runtimeAudit.includes("page.route(workerUrl + '/setup/status'")||
   !runtimeAudit.includes('const setupStatusFixture = {')||
   !runtimeAudit.includes('setupRequired: false')||
   !runtimeAudit.includes("page.route(workerUrl + '/api/status'")||
   !runtimeAudit.includes("checkWorker('/health')")||
   !runtimeAudit.includes("checkWorker('/api/status')")||
   runtimeAudit.includes("checkWorker('/setup/status')"))throw new Error('Runtime UI audit must use deterministic setup state, retain live Worker health/connectivity tests, and leave real setup-status validation to the production Worker workflow.');
if(!worker.includes('path.startsWith("/review/")&&actor.role!=="super_admin"')||worker.includes('path.startsWith("/review/community-submissions")&&actor.role!=="super_admin"'))throw new Error('Every review endpoint must require super_admin; editor roles must never change moderation state.');
if(!worker.includes('community-submit-rate:')||!worker.includes('Number(rate.count||0)>=6')||!worker.includes('expirationTtl:86400'))throw new Error('Public community intake must have the hashed-IP daily rate limit.');
if(!runtimeAudit.includes("const assistantReplyText = await assistantReply.innerText();")||!runtimeAudit.includes("assistantReply: assistantReplyText,"))throw new Error('The runtime audit must snapshot the assistant reply before offline reload.');
if(!catalog.includes("id:'h8'")||!catalog.includes("17 مايو 1919م")||!catalog.includes('الشيخ عبدالعزيز بن عبدالكريم الحداد'))throw new Error('The seventh evidence-led Hubaish history station is missing.');
if(!serve.includes("'.webp':'image/webp'")||!knowledgeJs.includes("canvas.dataset.sourceLoaded='true'")||!knowledgeJs.includes("canvas.dataset.sourceError='true'"))throw new Error('The local archive viewer must serve WebP correctly and expose image load state.');

if(!css.includes('env(safe-area-inset-top')||!css.includes('calc(env(safe-area-inset-top,0px) + 12px)')||!css.includes('var(--status-bar-height')||
   !css.includes('env(safe-area-inset-bottom')||!css.includes('.ai-fab-launcher')||!css.includes('bottom:calc(84px + env(safe-area-inset-bottom,0px))')) {
  throw new Error('Safe-area CSS or floating assistant removal is missing.');
}
const systemBarsConfig=capacitor.plugins?.SystemBars||{};
if(capacitor.appName!=='دليل حبيش'||
   systemBarsConfig.style!=='DARK'||
   systemBarsConfig.insetsHandling!=='native'||
   systemBarsConfig.initialViewportFitValueHint!=='cover'||
   systemBarsConfig.hidden!==false||
   'overlaysWebView' in (capacitor.plugins?.StatusBar||{})||
   manifest.short_name!=='دليل حبيش'||manifest.name!=='دليل حبيش'||
   manifestJson.short_name!=='دليل حبيش'||manifestJson.name!=='دليل حبيش'||
   !pkg.dependencies?.['@capacitor/status-bar']||
   !html.includes('<title>دليل حبيش | Hubaish Guide</title>')||
   app.includes('Hubaish Smart Guide')||
   features.includes('Hubaish Smart Guide')) {
  throw new Error('Unified app branding or native SystemBars edge-to-edge configuration is inconsistent.');
}
if(!app.includes("systemBars.setStyle({ style: 'DARK' })")||
   !app.includes("const color = '#0E3B2E'")||
   !app.includes('const systemBars = window.Capacitor?.Plugins?.SystemBars;')||
   app.includes("style: dark ? 'DARK' : 'LIGHT'")||
   app.includes('setOverlaysWebView')||!app.includes('setReaderScale')||
   !app.includes('languagePickerButton')) {
  throw new Error('Runtime SystemBars style, reader settings or custom language picker wiring is missing.');
}
if(!css.includes('padding-top:max(9px,env(safe-area-inset-top')||
   !css.includes('padding-bottom:max(6px,env(safe-area-inset-bottom')) {
  throw new Error('Android 15/16 top and bottom safe-area padding is missing.');
}
if(app.includes('innerHTML'))throw new Error('The app must build DOM nodes with textContent instead of innerHTML.');
if(!androidRepositories.includes('maven-central.storage-download.googleapis.com/maven2/')||!androidRepositories.includes('mavenCentral')||!androidRepositories.includes('.gradle.kts')||!prepareAndroid.includes('ensure_android_gradle_mirrors')||!androidPatch.includes('ensure_android_gradle_mirrors')||!androidPatch.includes('"android:windowSplashScreenBackground": "#063B2C"')||!androidPatch.includes('"android:windowBackground": "#063B2C"')||!androidPatch.includes('Theme.AppCompat.DayNight.NoActionBar')||!androidPatch.includes('postSplashScreenTheme')||!androidPatch.includes('android:windowSplashScreenAnimatedIcon')||!androidPatch.includes('hubaish_splash_heritage_mark')||!androidPatch.includes('android:src="@mipmap/hubaish_launcher_foreground_layer"')||!androidPatch.includes('legacy_blank_splash_icon.unlink()')||androidPatch.includes('copy2(splash_icon_source'))throw new Error('Android builds must use a blank dark-green system splash before the single animated welcome screen and must not show the app icon twice.');
if(!sw.includes('hubaish-guide-v1.0.428-446')||!sw.includes('self.skipWaiting()')||!sw.includes('self.clients.claim()')||sw.includes("1183-wood-inscription.webp")||!sw.includes("'splash.js'")||
   !sw.includes("'github-cms.js'")||!sw.includes("'gallery.js'")||!sw.includes("'notifications.js'")||!sw.includes("'data/live-content.json'")||!sw.includes("'data/geography-review.json'")) {
  throw new Error('The service-worker cache does not include the updated app shell.');
}
if(!worker.includes('LIVE_KEY="live-content:published"')||!worker.includes('/api/live-content')||!worker.includes('s-maxage=10')||!worker.includes('Cloudflare-CDN-Cache-Control":"public, max-age=10, stale-while-revalidate=5')||!cms.includes('LIVE_FEED_TTL=30000')||!cms.includes('LIVE_FEED_CACHE_KEY')||!cms.includes('async function publicFetch(forceFresh=false)')||!cms.includes('async function sync(silent,forceFresh=false)')||!worker.includes('/admin/quick-add')||!worker.includes('publishLiveContent(env,live)'))throw new Error('Cloudflare live KV feed, short gallery cache or Quick Add endpoint is missing.');
if(!cms.includes("DEFAULT_WORKER_URL+'/api/live-content'")||!cms.includes("workerRequest('/admin/quick-add'")||!cms.includes('function stampQuickImage')||!cms.includes("setInterval(()=>{if(document.visibilityState==='visible'){sync(true);refreshSetupStatus();window.HubaishKnowledge?.load?.()}},15000)"))throw new Error('Client live-feed polling, offline refresh or Quick Add publishing path is incomplete.');
if(!knowledgeJs.includes("setInterval(()=>{if(document.visibilityState==='visible')refreshPublished()},15000)"))throw new Error('Approved archive/family/market content is not refreshed while the app is open.');
if(!html.includes('id="cloudQuickAddForm"')||!html.includes('id="cloudQuickImageFile"')||!html.includes('id="cloudQuickRights"')||!html.includes('id="cloudQuickPreviewBtn"'))throw new Error('Admin Quick Add Studio or rights confirmation is missing.');
if(!html.includes('value="figure"')||!html.includes('value="work"')||!worker.includes('"figure","work"')||!knowledgeJs.includes("published.filter(x=>x.type==='figure')")||!knowledgeJs.includes("published.filter(x=>x.type==='work')"))throw new Error('Quick Add historical-figure or library records are not connected to the knowledge index.');
if(!androidPatch.includes('android.permission.RECORD_AUDIO')||!androidPatch.includes('HubaishSpeechBridge.java')||!androidPatch.includes('SpeechRecognizer')||!androidPatch.includes('HubaishNativeSpeech'))throw new Error('Native Android microphone permission or SpeechRecognizer bridge is missing.');
const androidNativeGuardChecks = {
  onStart: androidPatch.includes('public void onStart()'),
  startupHelper: androidPatch.includes('initializeHubaishNativeFeatures()'),
  noEagerWebViewBridge: !androidPatch.includes('getBridge().getWebView().addJavascriptInterface'),
  channelFailSafe: androidPatch.includes('Notification channel init error'),
  permissionFailSafe: !androidPatch.includes('requestPermissionIfNeeded') &&
    !androidPatch.includes('Notification permission init error') &&
    androidPatch.includes('@JavascriptInterface') && androidPatch.includes('public void requestPermission()') &&
    notifications.includes("$('notificationsPermissionBtn')?.addEventListener('click',requestPermission);") &&
    !androidPatch.includes('permission.equals("not-requested") requestPermissionOnUiThread()'),
  schedulerFailSafe: androidPatch.includes('Background update job scheduling error'),
  speechBridgeFailSafe: androidPatch.includes('Speech bridge registration error'),
  immutablePendingIntent: androidPatch.includes('PendingIntent.FLAG_IMMUTABLE'),
  launcherIconFallback: androidPatch.includes('R.mipmap.ic_launcher'),
  privateComponents: androidPatch.includes('"{" + ANDROID_NS + "}exported": "false"'),
  protectedJobService: androidPatch.includes('android.permission.BIND_JOB_SERVICE'),
  explicitAndroidxCoreDependency: androidPatch.includes('implementation "androidx.core:core:$androidxCoreVersion"'),
  noWorkManagerNeeded: androidPatch.includes('platform JobScheduler, so WorkManager is intentionally not required'),
  asyncForegroundNotificationFailSafe: androidPatch.includes('Foreground notification delivery error')
};
if(Object.values(androidNativeGuardChecks).some(value=>!value)) {
  throw new Error('Android native startup verification failed: '+JSON.stringify(androidNativeGuardChecks));
}
if(!app.includes('window.HubaishNativeSpeech')||!app.includes("hubaish:native-speech")||!app.includes('permission-denied'))throw new Error('Search/assistant controls are not wired to the native Android speech bridge.');
if(!html.includes('data-query="حصن بريس"')||!html.includes('data-query="عزلة شباع"')||!html.includes('data-query="مسجد بين الدور"')||!html.includes('data-query="مصنعة وحاظة"')||
   html.includes('data-query="صهبان"')||html.includes('data-query="وادي بناء"'))throw new Error('Home quick-search chips must stay within documented Hubaish localities.');
if(!html.includes('<meta name="application-release" content="1.0.428">')||!html.includes('<meta name="application-version-code" content="446">')||!html.includes('v1.0.428 • Build 446')||!html.includes('data-build="446"')||!html.includes('data-version-name="1.0.428"')||html.includes('data-build="427"')||!html.includes('id="appVersion" data-build="446" data-version-name="1.0.428"')||!html.includes('id="welcomeAudioToggle"')||!html.includes('id="hubaishGallery"')||!html.includes('id="galleryFromPlaces"')||
   !html.includes('id="galleryHomeOpen"')||!html.includes('id="cloudImageFile"')||
   !html.includes('id="cloudImageVerified"')||!app.includes("window.HubaishGallery?.render?.()")||
   !app.includes("move('#hubaishGallery',pane('gallery'))")||
   !gallery.includes("const categories=['all','photos','videos']")||!gallery.includes('video.controls=true')||!gallery.includes('video.playsInline=true')||
   !gallery.includes('heritage-gallery-video-badge')||!gallery.includes('heritage-lightbox-thumb')||
   !gallery.includes('pointerdown')||!gallery.includes('navigator.share')||!gallery.includes('heritage-lightbox-watermark')) {
  throw new Error('The photo/video gallery filters, responsive video lightbox or admin photo provenance form is incomplete.');
}
if(data.historyEvents.length!==12||!html.includes('data-count="17"')||!html.includes('17 محطة تاريخية من 12 سجلاً حياً و5 سجلات أساسية'))throw new Error('The 17 historical stations total must equal the 12 live records plus five core records.');
if(!uxPolishJs.includes("label: 'طابور المراجعة الموحّد'")||
   !uxPolishJs.includes("label: 'أسعار حبيش اليومية'")||
   !uxPolishJs.includes("label: 'التنبيهات والإشعارات الفورية'")||
   !uxPolishJs.includes("label: 'نشر إعلان أو محتوى'")||
   !uxPolishJs.includes("label: 'التوثيق بالشارة الذهبية'")||
   !uxPolishJs.includes("label: 'فحص النظام والصلاحيات'")||
   !uxPolishJs.includes("window.HubaishSyncAdminTabs")||
   !uxPolishJs.includes("window.HubaishUpdateAdminShortcutCounts")||
   !uxPolishJs.includes("restrictedTabs = ['review', 'rates', 'alerts', 'verified', 'system']")) {
  throw new Error('The six focused Admin Hub shortcuts, live review count or role restrictions are incomplete.');
}
if(!app.includes("AR:{content:'المحتوى',media:'الوسائط',community:'المجتمع',admins:'المشرفون'}")||!app.includes("EN:{content:'Content',media:'Media',community:'Community',admins:'Administrators'}")||!app.includes("TR:{content:'İçerik',media:'Medya',community:'Topluluk',admins:'Yöneticiler'}")||!app.includes("FR:{content:'Contenu',media:'Médias',community:'Communauté',admins:'Administrateurs'}"))throw new Error('The four admin sections must have Arabic, English, Turkish and French labels.');
if(!cms.includes("scrollIntoView({behavior:'smooth',block:'start'})")||!html.includes('id="cloudBackToContentList"')||!cms.includes("switchAdminTab('content')"))throw new Error('Editing published content must return to the current content section and scroll to its list.');
const marwahaLive=data.landmarks.find(row=>row.id==='marwaha-mosque');
if(!marwahaLive||Object.keys(marwahaLive).some(key=>key.startsWith('image_'))||/نقش مسجد مروحة الأثري/.test(JSON.stringify(marwahaLive))) {
  throw new Error('The Marwaha landmark must remain published while its withdrawn wood-inscription image is absent.');
}
if(knowledge.archives?.some(row=>row.id==='marwaha-wood-inscription-1183')||
   JSON.stringify(knowledge).includes('1183-wood-inscription.webp')||
   html.includes('1183-wood-inscription.webp')||sw.includes('1183-wood-inscription.webp')) {
  throw new Error('The inaccurate Marwaha wood-inscription image or archive card remains referenced.');
}
if(!gallery.includes('isWithdrawnMarwahaInscription')||!gallery.includes('heritage-gallery-image-fallback')||gallery.includes('button.remove()')||!gallery.includes("openItem")) {
  throw new Error('The withdrawn Marwaha image must stay excluded, while a broken gallery image keeps its card and shows an accessible fallback.');
}
const verifiedPhotoRows=data.landmarks.filter(row=>row.image_url&&row.image_verified===true);
const removedGalleryPhotoIds=new Set(["akthab-wadi-muqabab","hisn-azan-salq","jabal-dihran","wadi-al-maqab"]);
if(data.landmarks.some(row=>removedGalleryPhotoIds.has(row.id)&&row.image_url)) {
  throw new Error('A withdrawn gallery photo is still present in the published landmark data.');
}
if(verifiedPhotoRows.some(row=>!row.image_source_url||!row.image_photographer||!row.image_license)) {
  throw new Error('Any remaining published photo must retain complete source, photographer and licence metadata.');
}
if(!html.includes('name="mediaType"')||!html.includes('name="landmarkName"')||!worker.includes('landmarkName=clean(b.landmarkName,160)')||!html.includes('name="videoUrl"')||!html.includes('id="cloudQuickImageFile"')||!html.includes('accept="image/*,video/*"')||
   !cms.includes("submitVisitorMedia")||!cms.includes("async function loadVisitorMedia")||!knowledgeJs.includes("submitVisitorMedia")||!knowledgeJs.includes("landmarkName:value('landmarkName')")||
   !knowledgeJs.includes("file.type.startsWith('video/')")||!cms.includes("file.type.startsWith('video/')")||
   !worker.includes('path==="/public/photo-submissions"')||!worker.includes('/public/photo-submissions/media')||
   !worker.includes('/public/quick-add-video')||!worker.includes('media_type:"video"')||!cms.includes("videoAttachment")) {
  throw new Error('Visitor/admin image and video uploads must share a MIME-aware path; videos must bypass canvas compression.');
}
if((html.match(/id="communityJoinLink"/g)||[]).length!==1||
   !html.includes('class="community-links-note"')||!html.includes('id="communityJoinLink"')||
   html.includes('class="community-card hub-community"')||html.includes('id="copyCommunityBtn"')) {
  throw new Error('The More tab must keep one simple Facebook group link and must not restore the duplicate Facebook card.');
}
if(!worker.includes('const SUBMISSIONS_INDEX_KEY="submissions:index"')||!worker.includes('VISITOR_PHOTOS_INDEX_KEY="visitor_photos:index"')||
   !worker.includes('async function indexedRecords')||!worker.includes('async function mutateRecordIndex')||
   !worker.includes('listDegraded:result.listDegraded')||
   !cms.includes('cloudPhotoReviewRefresh')||!cms.includes('communitySubmissionRefresh')||
   !cms.includes('const extraMediaRows=documentData.landmarks')||!cms.includes('...extraMediaRows')||!cms.includes('filter(x=>x.gallery_only!==true)')||!worker.includes('gallery_only:true')||!html.includes('id="cloudGalleryOnly"')||
   !cms.includes("path.startsWith('/review/photo-submissions/media?')")||!worker.includes('path==="/review/photo-submissions/media"')) {
  throw new Error('Indexed KV review queues, safe empty responses or moderation refresh controls are incomplete.');
}
const blockedImageTerms=['Ibb_1987_01.jpg','Yemen_-_Ibb_IMG_2929A1-1600.jpg','Wide-angle_view_of_Ibb_city','جبلة – محافظة إب'];
const serializedData=JSON.stringify(data);
if(blockedImageTerms.some(term=>html.includes(term)||serializedData.includes(term))) {
  throw new Error('A regional photo that is not identified as Hubaish remains in the gallery or data file.');
}
if(!cms.includes('safeImageSource')||!cms.includes('bundledHeritageImage')||!cms.includes("image_verified:v.mediaType==='video'?false:!!v.imageVerified")||
   !cms.includes('cloudImageFile')||!cms.includes('180*1024')||
   !cms.includes("localeFields(row,'image_caption',v.imageCaption)")) {
  throw new Error('Verified image upload, compression, attribution or locale fields are incomplete.');
}
const hubaishAdminsNamespaceId = 'c34ad73bd79444119bd6884856516cf2';
if(!wrangler.includes('workers_dev = true')||
   !wrangler.includes('[[kv_namespaces]]')||
   !wrangler.includes('binding = "ADMINS"')||
   !wrangler.includes('id = "'+hubaishAdminsNamespaceId+'"')||
   wrangler.includes('__HUBAISH_ADMINS_KV_NAMESPACE_ID__')||
   !kvSetupScript.includes("const namespaceId = '"+hubaishAdminsNamespaceId+"'")||
   kvSetupScript.includes('writeFile')||kvSetupScript.includes('CLOUDFLARE_API_TOKEN')||
   !cloudflareDeployWorkflow.includes('Validate the fixed hubaish-admins ADMINS binding')||
   !cloudflareDeployWorkflow.includes('run: node scripts/configure-cloudflare-kv.mjs')||
   !cloudflareDeployWorkflow.includes('wrangler-action@v3')||
   !cloudflareDeployWorkflow.includes("env.CLOUDFLARE_API_TOKEN != ''")||
   !cloudflareDeployWorkflow.includes("check('/health')")||
    !cloudflareDeployWorkflow.includes("setup.body.setupRequired !== false")||
    !cloudflareDeployWorkflow.includes("const safeIndexIssues = new Set(")||
    !cloudflareDeployWorkflow.includes("validateAdminIndex(health.body, '/health')")||
    !cloudflareDeployWorkflow.includes("health.body.kvGetOk !== true")||
    cloudflareDeployWorkflow.includes("JSON.stringify(body, null, 2")||
    !cloudflareDeployWorkflow.includes("validateAdminIndex(setup.body, '/setup/status')")||
    cloudflareDeployWorkflow.indexOf("const setup = await check('/setup/status')") > cloudflareDeployWorkflow.indexOf("const health = await check('/health')")) {
  throw new Error('The fixed ADMINS KV namespace, credential-independent validation, conditional deployment or production health check is incomplete.');
}
if(!workflow.includes('actions/checkout@v7')||!workflow.includes('actions/setup-node@v7')||
   !workflow.includes('actions/setup-java@v6')||!workflow.includes('actions/configure-pages@v6')||
   !workflow.includes('actions/upload-pages-artifact@v5')||!workflow.includes('actions/deploy-pages@v5')||
   !workflow.includes('actions/upload-artifact@v7')||!workflow.includes('actions/download-artifact@v7')||
   !workflow.includes('assembleRelease')||workflow.includes('bundleRelease')||
   !workflow.includes('Daleel-Hubaish-v')||!workflow.includes('build${VERSION_CODE}.apk')||
   workflow.includes('.aab')||!workflow.includes('patch-android-config.py')) {
  throw new Error('The signed APK-only and Node 24 Pages release workflow is incomplete.');
}
if(androidPatch.includes('android:windowOptOutEdgeToEdgeEnforcement')||
   !androidPatch.includes('WindowCompat.enableEdgeToEdge(getWindow());')||
   !androidPatch.includes('WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView())')||
   !androidPatch.includes('"android:windowLightStatusBar": "false"')||
   !androidPatch.includes('legacy_system_bar_items = ("android:statusBarColor", "android:navigationBarColor")')||
   !androidPatch.includes('"android:windowSplashScreenBackground": "#063B2C"')||
   !androidPatch.includes('"android:windowBackground": "#063B2C"')||
   !androidPatch.includes('Theme.AppCompat.DayNight.NoActionBar')||
   !androidPatch.includes('SplashScreen.installSplashScreen(this);')||
   !androidPatch.includes('androidx.core:core-splashscreen:$coreSplashScreenVersion')||
   !androidPatch.includes('@style/AppTheme.NoActionBar')||
   !androidPatch.includes('postSplashScreenTheme')||
   !androidPatch.includes('android:windowSplashScreenAnimatedIcon')||
   !androidPatch.includes('hubaish_splash_heritage_mark')||
   !androidPatch.includes('android:src=\"@mipmap/hubaish_launcher_foreground_layer\"')||
   !androidPatch.includes('WindowInsetsControllerCompat')||
   !androidPatch.includes('دليل حبيش')) {
  throw new Error('Android 15/16 edge-to-edge safe-area and app-name patch is incomplete.');
}
const districtStart=catalog.indexOf('const D=['),districtEnd=catalog.indexOf('const PN=',districtStart);
const districtBlock=districtStart>=0&&districtEnd>districtStart?catalog.slice(districtStart,districtEnd):'';
if([...districtBlock.matchAll(/^\s*\['/gm)].length!==22)throw new Error('The core district list must contain 22 names.');
const districtLines=districtBlock.split('\n');
const watnahLine=districtLines.find(line=>line.includes("['الوطئة'"));
const qahzahLine=districtLines.find(line=>line.includes("['قحزة'"));
if(!watnahLine||!watnahLine.trimEnd().endsWith('],')||!qahzahLine)throw new Error("The district array must separate Al-Wat'ah and Qahzah as distinct entries.");
const quizStart=catalog.indexOf('const QUIZ=['),quizEnd=catalog.indexOf('  ];',quizStart);
const quizBlock=quizStart>=0&&quizEnd>quizStart?catalog.slice(quizStart,quizEnd):'';
if([...quizBlock.matchAll(/^\s*\[\[/gm)].length!==10)throw new Error('The ten-question quiz catalogue is incomplete.');
const liveKeys=['landmarks','historyEvents','subDistrictUpdates','subDistricts','historicalFigures','communityLinks'];
if(data.schemaVersion!==1||!liveKeys.every(key=>Array.isArray(data[key])))throw new Error('The live content JSON schema is invalid.');
const zawahi=data.landmarks.find(item=>item.id==='zawahi-islamic-school');
if(!zawahi||zawahi.category!=='school'||zawahi.scope!=='hubaish_district'||zawahi.source_page!==431||zawahi.source_author!=='بهاء الدين الجندي')throw new Error('Al-Zawahi school record is missing its classification, scope or page-level source.');
if(!cms.includes("scope:item.scope||'hubaish_district'")||!cms.includes('source_title:item.sourceTitle||'))throw new Error('CMS conversion of local base landmarks must preserve geographic scope and source metadata.');
if(!cms.includes('Number.isInteger(Number(v.sourcePage))')||!cms.includes('Number(v.sourcePage)<=0'))throw new Error('Historical school source-page validation is too permissive.');
const expectedSubdistricts=["الناحية","بني شبيب","قحزة","العارضة","المشيرق","الصدر","ربع ظلمة","كومان","شباع","الوطئة","الدارحي","جبل عميقة","الجعافرة","التفادي","بني معين","صائر","بني الضاحتين","جبل خضراء","السلق","الفراعى","وادي المعقاب","تقيل العقاب"];
const uzalStart=app.indexOf('const UZAL_22 = ['),uzalEnd=app.indexOf('];',uzalStart),uzalBlock=uzalStart>=0&&uzalEnd>uzalStart?app.slice(uzalStart,uzalEnd):'';
const catalogDistrictBlock=catalog.slice(catalog.indexOf('const D=['),catalog.indexOf('const PN='));
const appDistrictNames=[...uzalBlock.matchAll(/'([^']+)'/g)].map(x=>x[1]);
const catalogDistrictNames=[...catalogDistrictBlock.matchAll(/^\s*\['([^']+)'/gm)].map(x=>x[1]);
if(JSON.stringify(appDistrictNames)!==JSON.stringify(expectedSubdistricts)||JSON.stringify(catalogDistrictNames)!==JSON.stringify(expectedSubdistricts))throw new Error('App and catalog must use the exact 22-name reference list from the attached report.');
if(JSON.stringify(data.subDistricts.map(x=>x.district_name_ar))!==JSON.stringify(expectedSubdistricts)||data.districtProfile.subdistrict_list_status!=='reference_list_pending_district_approval')throw new Error('Live district list must be the report list and disclose pending district confirmation.');
if(data.relatedHistoricalRegions!==undefined||data.landmarks.some(x=>['p1','p12','p15','jabal-dhi-harran','al-dhuhrah-historic-settlement'].includes(x.id))||data.historyEvents.some(x=>x.id==='h3'))throw new Error('Excluded historic region or removed landmark remains in live content.');
if(knowledge.landmarkRecords.some(x=>x.id==='al-dhuhrah-historic-settlement')||JSON.stringify(knowledge).includes('مدينة الظاهرة')||JSON.stringify(data).includes('مدينة الظاهرة')||JSON.stringify(data).includes('قرب قرية ملكان')||geographyReview.records?.some(x=>x.id==='dhuhrah-historical-geographic-review')||JSON.stringify(geographyReview).includes('مدينة الظاهرة'))throw new Error('The removed Dhuhrah / مدينة الظاهرة record must not remain in public or review data.');
if(!app.includes('al-dhuhrah-historic-settlement')||!cms.includes('al-dhuhrah-historic-settlement')||!app.includes('excludedLegacyIds')||!cms.includes('LEGACY_EXCLUDED_IDS'))throw new Error('Legacy cached Dhuhrah records are not excluded from local or CMS snapshots.');
if(/صهبان|Sahban|وادي بناء|Wadi Bina|جبل ذي هران|Jabal Dhi Harran/i.test([app,catalog,features,html,cms].join(' ')))throw new Error('Removed geographic records remain in runtime interface or assistant.');
if(!app.includes('excludedLegacyIds')||!app.includes('excludedLegacyHistoryIds')||!cms.includes('LEGACY_EXCLUDED_IDS'))throw new Error('Saved local and CMS legacy content is not sanitized.');
if(!html.includes('id="unverifiedHistoricalRecordsList"')||html.includes('relatedHistoricalRegionsList')||!html.includes('id="knowledgeResearchNotesList"'))throw new Error('Unverified geography and source research sections must remain separated.');
if(!html.includes('id="knowledgeLandmarksList"')||!html.includes('id="knowledgeSchoolsList"')||!html.includes('id="knowledgeWorksList"')||!html.includes('id="knowledgePeopleList"')||!html.includes('id="knowledgeFamiliesList"')||!html.includes('id="knowledgeArchiveList"')||!html.includes('id="knowledgeMarketList"'))throw new Error('Knowledge archive panels are incomplete.');
if(!app.includes('bootReport.landmarks < 13'))throw new Error('Boot integrity threshold must match the 13 active core place cards.');
if(knowledge.landmarkRecords?.length!==26||!Array.isArray(knowledge.additionalMosques)||!Array.isArray(knowledge.schools)||!Array.isArray(knowledge.people)||!Array.isArray(knowledge.families)||!Array.isArray(knowledge.archives))throw new Error('Knowledge content must include all 26 heritage landmark records plus schools, people, families and archive records.');
if(!html.includes('id="authorSubmissionForm"')||!html.includes('id="familyCvForm"')||!html.includes('id="archiveSubmissionForm"')||!html.includes('name="ownerName"')||!html.includes('id="marketListingForm"')||!html.includes('id="communitySubmissionReview"'))throw new Error('Community submission or admin review forms are incomplete.');
if(!cms.includes('/public/community-submissions')||!cms.includes('/review/community-submissions')||!cms.includes('DEFAULT_WORKER_URL+item.attachmentUrl')||!worker.includes('/public/community-submissions')||!worker.includes('/review/community-submissions')||!worker.includes('ownerName:type==="archive"?ownerName:type==="photo"?(ownerName||name):""')||!worker.includes('actor.role!=="super_admin"'))throw new Error('Community submissions must use the Worker review queue.');
if(!app.includes("window.HubaishKnowledge?.answer?.(question)")||!catalog.includes('window.HubaishKnowledge?.answer?.(question)')||!knowledgeJs.includes('archive-watermarked-canvas'))throw new Error('Knowledge assistant and document viewer are not integrated.');
if(!features.includes('const mergedUzal = baseUzal.slice()'))throw new Error('Stale local storage must not reintroduce obsolete sub-districts.');
if(!html.includes('name="marketCategory"'))throw new Error('Marketplace category control is missing.');
if(!worker.includes('(value.type!=="archive"&&value.type!=="photo")')||!worker.includes('image/svg+xml; charset=utf-8')||!worker.includes('actor.role!=="super_admin"')||!worker.includes('marketCategory:type==="marketplace"?marketCategory:""')||!worker.includes('value.status==="approved"'))throw new Error('Archive watermark, approved-only publication, marketplace category or super-admin review control is missing.');
if(!knowledgeJs.includes("ctx.fillText('أرشيف دليل حبيش الذكي'")||!knowledgeJs.includes("ctx.fillText(item.imageOwner||'صاحب الوثيقة غير محدد',x,y+")||!knowledgeJs.includes('payload.attachment=await filePayload(form,type)')||!knowledgeJs.includes("marketCategory:value('marketCategory')")||knowledgeJs.includes('فتح المرفق المعتمد'))throw new Error('The archive image watermark, second viewer watermark, or protected submission form is incomplete.');
if(!cms.includes('DEFAULT_WORKER_URL+item.attachmentUrl')||!cms.includes('item.marketCategory'))throw new Error('Published archive URL or marketplace category mapping is missing.');
const liveWorkerUrl=cms.match(/const DEFAULT_WORKER_URL\s*=\s*['"]([^'"]+)['"]/);
const liveWorkerHost=liveWorkerUrl?.[1]?.split('://')[1]?.split('/')[0];
if(!liveWorkerHost||!sw.includes(liveWorkerHost))throw new Error('Service Worker does not cache approved archive media from the configured Cloudflare Worker host: '+(liveWorkerHost||'missing Worker URL')+'.');

for(const [file,expected] of [['www/icons/icon-192.png',192],['www/icons/icon-512.png',512]]) {
  const image=await readFile(resolve(root,file));
  if(image.toString('hex',0,8)!=='89504e470d0a1a0a'||image.readUInt32BE(16)!==expected||image.readUInt32BE(20)!==expected)
    throw new Error(file+' must be a valid '+expected+'x'+expected+' PNG.');
}
if(readme.includes('الدخول المباشر الاحتياطي باستخدام GitHub Token')||workerReadme.includes('emergency fallback')||workerReadme.includes('GitHub Personal Access Token login'))throw new Error('Documentation still advertises the removed direct-token login.');
if(!html.includes('upgrade-400.js')||!css.includes('F7F5EE')||!css.includes('0D2B22')||!app.includes("['content','adminTabEdit','✎',false]")||!app.includes("['media','adminTabQuick','▣',false]")||!app.includes("['community','adminTabRequests','◫',false]")||!app.includes("['admins','adminTabUsers','♙',true]")||!app.includes("photoReview.dataset.adminRoleRequired = 'true'")||!app.includes('if (def[3]) paneNode.dataset.adminRoleRequired = \'true\'')||!worker.includes('/public/photo-submissions')||!worker.includes('/review/photo-submissions')||!html.includes('cloudPhotoReviewPanel')||!worker.includes('community-submit-rate:')||!worker.includes('visitor-media-rate:')||!html.includes('id="cloudQuickVideoWrap"')||!html.includes('communitySubmissionReview')||!sw.includes("'upgrade-400.js'"))throw new Error('v1.0.400 theme, four-section admin role separation, offline app shell or visitor photo moderation queue is incomplete.');

const playWorkflow = await read('.github/workflows/google-play-closed-testing.yml');
const androidVerifyWorkflow = await read('.github/workflows/verify-pr-build.yml');
const androidEmulatorTestScript = await read('scripts/test-android-emulator.sh');
const deployWorkflow = await read('.github/workflows/build-and-deploy.yml');
const websiteBuildWorkflow = deployWorkflow.split(/\r?\n  build-website:\r?\n/)[1]?.split(/\r?\n  deploy-website:\r?\n/)[0] ?? '';
const boundarySetupIndex = websiteBuildWorkflow.indexOf("python-version: '3.12'");
const boundaryExportIndex = websiteBuildWorkflow.indexOf('python3 scripts/export-hubaish-boundary.py --output www/data');
const boundaryBuildIndex = websiteBuildWorkflow.indexOf('run: npm run build');
if (boundarySetupIndex < 0 || boundaryExportIndex < 0 || boundaryBuildIndex < 0 ||
    boundaryExportIndex > boundaryBuildIndex || !websiteBuildWorkflow.includes('shapely==2.0.7')) {
  throw new Error('The GitHub Pages build job must generate the official OCHA boundary asset before npm run build.');
}
const deployPushDisabled = !/^\s{2}push:/m.test(deployWorkflow.split('permissions:')[0] ?? '');
const deployPathsIgnore = deployWorkflow.split('paths-ignore:')[1]?.split('workflow_dispatch:')[0] ?? '';
if (!deployPushDisabled && !deployPathsIgnore.includes("'scripts/test-android-emulator.sh'")) {
  throw new Error('Android emulator CI-only script changes must not trigger APK, GitHub Release or Pages deployment workflows.');
}
const emulatorWorkflowChecks = {
  kvmFallbackStep: androidVerifyWorkflow.includes('Enable KVM or allow Android Emulator TCG fallback'),
  tcgOptIn: androidVerifyWorkflow.includes('ANDROID_I_WANT_MY_TCG=yes'),
  bothBootTimeouts: (androidVerifyWorkflow.match(/emulator-boot-timeout: 1200/g)||[]).length >= 2,
  stagedDebugApk: androidVerifyWorkflow.includes('Stage generated debug APK for emulator installation'),
  runnerTempApkCopy: androidVerifyWorkflow.includes('RUNNER_TEMP/hubaish-guide-debug.apk'),
  bothEmulatorsUseStagedApk: (androidVerifyWorkflow.match(/HUBAISH_DEBUG_APK/g)||[]).length >= 2,
  eachEmulatorUsesOneBashProcess: (androidVerifyWorkflow.split('bash "$GITHUB_WORKSPACE/scripts/test-android-emulator.sh"').length - 1) >= 2,
  emulatorScriptInstallsApk: androidEmulatorTestScript.includes('adb install -r "$APK_PATH"'),
  emulatorScriptLaunchesPackage: androidEmulatorTestScript.includes('adb shell monkey -p "$PACKAGE_NAME" 1'),
  emulatorScriptWaitsTenSeconds: androidEmulatorTestScript.includes('sleep 10'),
  emulatorScriptChecksPid: androidEmulatorTestScript.includes('pidof "$PACKAGE_NAME"'),
  emulatorScriptWaitsForPackageManager: androidEmulatorTestScript.includes('cmd package list packages') && androidEmulatorTestScript.includes('INSTALLED=0') && androidEmulatorTestScript.includes('for attempt in 1 2 3'),
  emulatorScriptChecksPackageScopedCrash: androidEmulatorTestScript.includes('AndroidRuntime: Process: com\\.hubaish\\.guide'),
  emulatorScriptChecksLogcatFatal: androidEmulatorTestScript.includes('FATAL EXCEPTION') && androidEmulatorTestScript.includes('adb logcat -d -v threadtime')
};
if(Object.values(emulatorWorkflowChecks).some(value=>!value)) {
  throw new Error('Android emulator CI must enable KVM where available and opt into TCG with extended boot timeouts when KVM is unavailable: '+JSON.stringify(emulatorWorkflowChecks));
}
const playFastfile = await read('fastlane/Fastfile');
const playResolver = await read('scripts/resolve-play-release.py');
const playStoreVerifier = await read('scripts/verify-play-store.mjs');
const playPromoter = await read('scripts/promote-play-draft.py');
const playRetirer = await read('scripts/retire-obsolete-play-draft.py');
const play420Retirer = await read('scripts/retire-preview-419-draft.py');
const play423Workflow = await read('.github/workflows/google-play-closed-testing.yml');
const playPushTrigger = playWorkflow.split('  workflow_dispatch:')[0];
const playPushPaths = playPushTrigger.split(String.fromCharCode(10)).filter(line => line.startsWith('      - ')).map(line => line.trim().slice(2));
if (!playWorkflow.includes('workflow_dispatch:') ||
    playWorkflow.includes('pull_request:') ||
    !playWorkflow.includes('  push:') || !playWorkflow.includes('branches: [main]') ||
    !playWorkflow.includes("if: github.ref == 'refs/heads/main'") ||
    !playWorkflow.includes("github.event_name == 'push' && 'verify_only'") ||
     !playPushTrigger.includes('    paths:') ||
     JSON.stringify(playPushPaths) !== JSON.stringify(["'.publish-*'"]) ||
     playPushTrigger.includes('paths-ignore:') ||
     !playWorkflow.includes('if [[ "$mode" == "verify_only" && -f ".publish-426" ]]') ||
     !playWorkflow.includes('if [[ "$mode" == "verify_only" && -f ".publish-427" ]]') ||
     !playWorkflow.includes('if [[ "$mode" == "verify_only" && -f ".publish-428" ]]') ||
     !playWorkflow.includes('if [[ "$mode" == "verify_only" && -f ".publish-429" ]]') ||
     playWorkflow.includes('if [[ "$mode" == "preview_draft" && -f ".retire-421" ]]') ||
     playWorkflow.includes('if [[ "$mode" == "preview_draft" && ( -f ".promote-416"') ||
    !playWorkflow.includes("inputs.mode || 'verify_only'") ||
    !playWorkflow.includes('google-github-actions/auth@v3') || playWorkflow.includes('google-github-actions/auth@v2') ||
    !playWorkflow.includes('projects/28058491662/locations/global/workloadIdentityPools/github-pool/providers/github-provider') ||
    !playWorkflow.includes('dalilna-play-automation@dalilna-play-automation-516000.iam.gserviceaccount.com') ||
    !playWorkflow.includes('npm run build') ||
    !playWorkflow.includes('node scripts/verify-play-store.mjs --require-screenshots') ||
    !playWorkflow.includes('scripts/resolve-play-release.py') ||
    !playWorkflow.includes('PLAY_RELEASE_STATUS: draft') ||
    !playWorkflow.includes('python3 scripts/resolve-play-release.py --verify-upload') ||
    !playWorkflow.includes('bundle exec fastlane android upload_closed_testing') ||
    !playWorkflow.includes("PLAY_TRACK: Hubaish Closed Test") ||
    !playWorkflow.includes("- preview_draft") ||
    !playWorkflow.includes("- publish_approved_release") ||
    !playWorkflow.includes("PLAY_RELEASE_STATUS: draft") ||
    !playWorkflow.includes("python3 scripts/promote-play-draft.py") ||
    !playWorkflow.includes("git cat-file -e") ||
    !playWorkflow.includes("PLAY_EXPECTED_VERSION_CODE") ||
    !playWorkflow.includes("publish_new_release") ||
    !playWorkflow.includes(".publish-418") ||
    !playWorkflow.includes("PLAY_ALLOWED_EXISTING_DRAFT_VERSION_CODE") ||
    !playWorkflow.includes("scripts/retire-obsolete-play-draft.py") ||
    !playWorkflow.includes("Verify completed 418, zero pending drafts") ||
    !playWorkflow.includes(".publish-420") ||
    !playWorkflow.includes("publish_420_release") ||
    !playWorkflow.includes("Verify completed 420, zero pending drafts and unchanged Production") ||
    !playWorkflow.includes("steps.publish-420-release.outputs.release_status") ||
    !playWorkflow.includes("retire-preview-419-draft.py") ||
    !playWorkflow.includes("Retire only an exact 419 preview draft after the clean 420 bundle is signed") ||
    !playResolver.includes("allowed_highest = 419 if draft_records") ||
    !play420Retirer.includes("PREVIEW_CODE = 419") ||
    !play420Retirer.includes("ACTIVE_CODE = 418") ||
    !play420Retirer.includes("No tester list, opt-in configuration, or other track was modified.") ||
    !playResolver.includes('release_mode == "publish_420_release"') ||
    !playResolver.includes("version_code != 420") ||
    !playResolver.includes("may clean up only one exact 419 preview draft") ||
    !playPromoter.includes("prior_completed_codes != [418]") ||
    !playWorkflow.includes(".publish-420") ||
    !playWorkflow.includes("publish_420_release") ||
    !playWorkflow.includes("Verify completed 420, zero pending drafts and unchanged Production") ||
    !playResolver.includes('release_mode == "publish_420_release"') ||
    !playResolver.includes("version_code != 420") ||
    !playResolver.includes("may clean up only one exact 419 preview draft") ||
    !playPromoter.includes("prior_completed_codes != [418]") ||
    !playWorkflow.includes("steps.publish-420-release.outputs.release_status") ||
    !playRetirer.includes("OBSOLETE_DRAFT_CODE = 417") ||
    !playRetirer.includes("EXPECTED_COMPLETED_CODE = 416") ||
    !playRetirer.includes("No testers resource, tester list, opt-in configuration, or other track was read or modified.") ||
    !playRetirer.includes("if production_codes(rows):") ||
    !playPromoter.includes("draft_codes != [expected]") ||
    !playPromoter.includes("prior_completed_codes") ||
    !playPromoter.includes("prior_completed_codes != [416]") ||
    !playPromoter.includes("Replacing the previous completed assignment") ||
    !playPromoter.includes("updated_releases.append(promoted_release)") ||
    !playPromoter.includes("Post-commit read-back") ||
    !playPromoter.includes('actual_status != "completed"') ||
    !playPromoter.includes("completed_after") ||
    playWorkflow.includes("publish_closed_testing") ||
    playWorkflow.includes("approve_draft")) {
  throw new Error('Google Play workflow must run automatically on main only for explicit .publish-* markers, preserve manual dispatch, require explicit release approval, use WIF, verify signing and read back the release.');
}
const pythonSyntax = spawnSync('python3', ['-m','py_compile','scripts/android_gradle_repositories.py','scripts/test-android-gradle-repositories.py','scripts/android_tts_audio.py','scripts/test-android-tts-audio.py','scripts/android_secure_storage.py','scripts/test-android-secure-storage.py','scripts/android_debug_csp.py','scripts/test-android-debug-csp.py','scripts/patch-android-config.py','scripts/prepare-android-release.py','scripts/resolve-play-release.py','scripts/publish-production-441.py','scripts/promote-play-draft.py','scripts/retire-obsolete-play-draft.py','scripts/retire-preview-419-draft.py','scripts/cleanup-430-draft.py','scripts/verify-android-web-assets.py','scripts/export-hubaish-boundary.py','scripts/test-export-hubaish-boundary.py'], { encoding: 'utf8' });
if(pythonSyntax.status!==0)throw new Error('Python release/native build script syntax error: '+(pythonSyntax.stderr||pythonSyntax.stdout));
const ochaBoundaryFallbackTests = spawnSync('python3', ['scripts/test-export-hubaish-boundary.py'], { encoding: 'utf8' });
if(ochaBoundaryFallbackTests.status!==0)throw new Error('OCHA boundary fallback tests failed: '+(ochaBoundaryFallbackTests.stdout||'')+(ochaBoundaryFallbackTests.stderr||''));
console.log(ochaBoundaryFallbackTests.stdout.trim());
const androidRepositoryTests = spawnSync('python3', ['scripts/test-android-gradle-repositories.py'], { encoding: 'utf8' });
if(androidRepositoryTests.status!==0)throw new Error('Android Maven mirror regression tests failed: '+(androidRepositoryTests.stdout||'')+(androidRepositoryTests.stderr||''));
console.log(androidRepositoryTests.stdout.trim());
const androidTtsAudioTests = spawnSync('python3', ['scripts/test-android-tts-audio.py'], { encoding: 'utf8' });
if(androidTtsAudioTests.status!==0)throw new Error('Android TTS audio configuration tests failed: '+(androidTtsAudioTests.stdout||'')+(androidTtsAudioTests.stderr||''));
console.log(androidTtsAudioTests.stdout.trim());
const androidSecureStorageTests = spawnSync('python3', ['scripts/test-android-secure-storage.py'], { encoding: 'utf8' });
if(androidSecureStorageTests.status!==0)throw new Error('Android Keystore account storage tests failed: '+(androidSecureStorageTests.stdout||'')+(androidSecureStorageTests.stderr||''));
console.log(androidSecureStorageTests.stdout.trim());
const androidDebugCspTests = spawnSync('python3', ['scripts/test-android-debug-csp.py'], { encoding: 'utf8' });
if(androidDebugCspTests.status!==0)throw new Error('Android Debug CSP isolation tests failed: '+(androidDebugCspTests.stdout||'')+(androidDebugCspTests.stderr||''));
console.log(androidDebugCspTests.stdout.trim());
if(!playResolver.includes('version_code = 420')||!playResolver.includes('allowed_highest = 419 if draft_records')||!playPromoter.includes('expected == 420'))throw new Error('One-shot versionCode 420 must skip unused 419, require bundle history to end at 418, and replace only completed 418.');
if (!playWorkflow.includes('status code 429') ||
    !playWorkflow.includes('Too Many Requests') ||
    !playWorkflow.includes('Gradle remained rate-limited after 4 attempts') ||
    !playWorkflow.includes('No AAB was uploaded')) {
  throw new Error('The signed AAB build must retry only Maven Central HTTP 429 and fail safely after bounded retries.');
}
if (!playFastfile.includes('google_play_track_version_codes') ||
    !playFastfile.includes('PLAY_RELEASE_STATUS') ||
    !playFastfile.includes('release_status: release_status') ||
    !playFastfile.includes('closed_testing_track!') ||
    !playFastfile.includes('Only the exact Hubaish Closed Test track is allowed') ||
    !playFastfile.includes('Automated uploads to Hubaish Closed Test must always use draft status.') ||
    !playFastfile.includes('metadata_path: "fastlane/metadata/android"')) {
  throw new Error('Fastlane Play upload lane or Closed-testing-only safeguards are incomplete.');
}
if (!playResolver.includes('/tracks') ||
    !playResolver.includes('/bundles') ||
    !playResolver.includes('nextVersionCode') ||
    !playResolver.includes('selectedClosedTestingTrack') ||
    !playResolver.includes('RELEASED_STATUSES') ||
    !playResolver.includes('release_status = "preflight_only" if release_mode in {"preflight_429", "preflight_430", "preflight_production_435", "preflight_production_436", "preflight_production_438"} else "draft"') ||
    !playResolver.includes('EXPECTED_TRACK = "Hubaish Closed Test"') ||
    !playResolver.includes('--verify-upload') ||
    !playResolver.includes('production_version_codes') ||
    !playResolver.includes('preflight_429') ||
    !playResolver.includes('"playTrackWritePerformed": False') ||
    !playResolver.includes('"bundleUploadPerformed": False') ||
    !playResolver.includes('"promotionPerformed": False')) {
  throw new Error('Google Play track discovery and versionCode resolver is incomplete.');
}

if (!playMonitorWorkflow.includes('workflow_dispatch:') ||
    !playMonitorWorkflow.includes("cron: '0 1 * * *'") ||
    !playMonitorWorkflow.includes('workflow_run:') ||
    !playMonitorWorkflow.includes('Google Play Closed Testing') ||
    !playMonitorWorkflow.includes('google-github-actions/auth@v3') && !playMonitorWorkflow.includes('google-github-actions/auth@v2') ||
    !playMonitorWorkflow.includes('projects/28058491662/locations/global/workloadIdentityPools/github-pool/providers/github-provider') ||
    !playMonitorWorkflow.includes('dalilna-play-automation@dalilna-play-automation-516000.iam.gserviceaccount.com') ||
    !playMonitorWorkflow.includes('scripts/monitor-play-status.py')) {
  throw new Error('Google Play status monitor must be scheduled, manually runnable and WIF-authenticated.');
}
if (!playMonitorScript.includes('EXPECTED_PACKAGE = "com.hubaish.guide"') ||
    !playMonitorScript.includes('EXPECTED_TRACK = "Hubaish Closed Test"') ||
    !playMonitorScript.includes('"latestActiveRelease"') ||
    !playMonitorScript.includes('"latestDraftRelease"') ||
    !playMonitorScript.includes("latest_active = max(active_releases") ||
    !playMonitorScript.includes("latest_draft = max(draft_releases") ||
    playMonitorScript.includes('"versionCode413"') ||
    playMonitorScript.includes('"versionCode414"') ||
    !playMonitorScript.includes('"alternateTracksWithVersionCodes"') ||
    !playMonitorScript.includes('production_codes') ||
    playMonitorScript.includes('session.put(') ||
    playMonitorScript.includes(':commit')) {
  throw new Error('Google Play monitor must inspect release states and alternate tracks without modifying releases.');
}
if (!runtimeAudit.includes('context.setOffline(true)') ||
    !runtimeAudit.includes('navigator.serviceWorker.ready') ||
    !runtimeAudit.includes('[360, 375, 390, 414, 600, 768, 820, 1024, 1440]') ||
    !runtimeAudit.includes('if (overflow > 0)') ||
    !runtimeAudit.includes('unexpectedRequestFailures.length') ||
    !runtimeAudit.includes('unexpectedConsoleErrors.length') ||
    !runtimeAudit.includes('expectedExternalAssetFailures') ||
    !runtimeAudit.includes('mockedSubmissions.length !== 7')||!runtimeAudit.includes('mockedMarketplaceSubmissions.length).toBe(1)')||!runtimeAudit.includes('mockedVisitorMedia')||!runtimeAudit.includes("selectOption('video')")||!runtimeAudit.includes('تم إرسال طرحك للمراجعة')||!runtimeAudit.includes('Visitor video must be submitted as an attributed, rights-cleared item for moderator review.')||!runtimeAudit.includes("page.route(workerUrl + '/api/status'")||!runtimeAudit.includes('morePanelKeys') ||
    !runtimeAudit.includes('remainingArchiveButtons') ||
    !runtimeAudit.includes('knowledgeCached') ||
    !runtimeAudit.includes('https://hubaish-cms.baraagpt6.workers.dev') ||
    !runtimeAudit.includes('/health') ||
    !runtimeAudit.includes('/setup/status')) {
  throw new Error('Runtime audit must enforce zero horizontal overflow, zero JS/network errors, interactive search/assistant/forms/archive, offline knowledge assets and Worker health.');
}

if(!workerHealthWorkflow.includes("const safeIndexIssues = new Set(")||
    !workerHealthWorkflow.includes("validateAdminIndex(healthResult.body, '/health')")||
    !workerHealthWorkflow.includes("validateAdminIndex(setupResult.body, '/setup/status')")||
    !workerHealthWorkflow.includes("setupIndexState !== 'ready' && setupResult.body.setupRequired !== false")||
    workerHealthWorkflow.includes("JSON.stringify(body, null, 2")) {
   throw new Error('Production Worker health monitoring must accept only known safe index diagnostics and keep first-admin setup closed during index failures.');
 }

if (!cms.includes("https://hubaish-cms.baraagpt6.workers.dev") ||
    !runtimeAudit.includes('attempt <= 6') ||
    !workerUrlResolver.includes('/workers/subdomain') ||
    !workerUrlResolver.includes('/workers/scripts/') ||
    !workerUrlResolver.includes("method: 'POST'") ||
    !workerUrlResolver.includes('process.env.GITHUB_OUTPUT') ||
    !cloudflareDeployWorkflow.includes('scripts/resolve-cloudflare-worker-url.mjs') ||
    !cloudflareDeployWorkflow.includes('steps.worker-url.outputs.base_url') ||
    !workerHealthWorkflow.includes('scripts/resolve-cloudflare-worker-url.mjs') ||
    !workerHealthWorkflow.includes('steps.worker-url.outputs.base_url')) {
  throw new Error('Cloudflare endpoint source, account-subdomain discovery, workers.dev activation or retry safeguards are incomplete.');
}

const profile=data.districtProfile;
if(!profile||profile.area_km2?.value!==228||profile.population?.find(x=>x.year===2004)?.value!==105998||profile.population?.find(x=>x.year===2025)?.value!==162023)throw new Error('District area and year-specific population values are missing.');
if(!profile.population.find(x=>x.year===2025).type.includes('HNRP'))throw new Error('2025 population must remain an HNRP estimate, not a census.');
if(profile.weekly_market?.day_ar!=='الجمعة'||!profile.weekly_market?.verification_note_ar)throw new Error('Weekly market day or local confirmation note is missing.');
if(profile.subdistrict_count!==22||data.subDistricts.length!==22)throw new Error('Hubaish must retain exactly 22 administrative sub-districts.');
if(profile.tribal_context||profile.geographic_disambiguation?.length!==1||profile.geographic_disambiguation[0]?.name_ar!=='مديرية حبيش'||profile.name_origin_hypotheses?.status!=='research_hypotheses')throw new Error('Hubaish-only geographic scope or name-origin caveat is missing.');
const requiredHeritage=['khudad-fort','wuhaza-fortress','yaris-fortress','dahran-fort-bani-wail','jabal-khadra-terraces','al-udadi-fort','musaynia-fort','bayt-al-batul-fort','maghram-khair-fort','bayn-al-dur-dome','al-farawi-mosque-dome','marwaha-mosque','al-jami-mosque','dhulmah-grand-mosque','qubbat-al-zum'];
for(const id of requiredHeritage)if(!data.landmarks.some(x=>x.id===id))throw new Error('A required historical landmark record is missing: '+id);
for(const id of ['p1','p12','p15'])if(app.includes("id: '"+id+"'"))throw new Error('Excluded legacy landmark was reintroduced: '+id);
if(app.includes("id: 'h3'"))throw new Error('Excluded legacy history event was reintroduced.');
if(!data.landmarks.some(x=>x.id==='zawahi-islamic-school'&&x.category==='school'&&x.subject_claims_pending_verification?.length===3))throw new Error('Al-Zawahi attributed curriculum claims must remain provisional.');
const wuhaza=data.landmarks.find(x=>x.id==='hijra-wuhaza-learning-centre');
if(!wuhaza||wuhaza.category!=='school'||wuhaza.status!=='documented'||wuhaza.scope!=='hubaish_district'||!wuhaza.source_text.includes('ص 2329'))throw new Error('Wuhaza learning centre record is invalid.');
if(!Array.isArray(data.educationalRecords)||data.educationalRecords.length<7)throw new Error('Educational evidence catalogue is incomplete.');
for(const id of ['isa-al-rubai-wuhazi','ismail-al-wuhazi','zayd-al-faishi','asad-ibn-wa-il','qasim-ibn-humayr-al-waili','sadiq-mohammed-al-nahi','muhammad-mansur-al-junaid-al-futuhi'])if(!data.historicalFigures.some(x=>x.id===id))throw new Error('A required historical figure profile is missing: '+id);
if(!catalog.includes('162,023')||!catalog.includes('Engineer Sadiq Mohammed')||!catalog.includes('Shaykh Qasim ibn Humayr')||!catalog.includes('Al-Hajri cites Hamdan'))throw new Error('Assistant answers or additional profiles were not added to the catalog.');
const zawahiRecord=data.landmarks.find(x=>x.id==='zawahi-islamic-school');
const sadiq=data.historicalFigures.find(x=>x.id==='sadiq-mohammed-al-nahi');
if(!zawahiRecord?.description_ar.includes('عبد الرحمن بن عمران')||!zawahiRecord?.description_ar.includes('يوسف بن علي بن عبيد الله بن الهيثم'))throw new Error('Al-Zawahi student evidence is incomplete.');
const approvedSadiqBio='من أبناء قرية حضار في عزلة جبل عميقة بمديرية حبيش. يعمل في قطاع النفط والغاز منذ عام 2000، وأطلق في أكتوبر 2020 مبادرة «مديرية حبيش الطبيعة والإنسان» لتوثيق التراث وخدمة المجتمع المحلي عبر الحلول الرقمية والمعرفية.';
if(sadiq?.biography_ar!==approvedSadiqBio||sadiq?.lineage_research_status||sadiq?.lineage_caveat_ar||JSON.stringify(sadiq).includes('بيت الناهي السعيدي'))throw new Error('Sadiq al-Nahi profile must use the approved biography exactly and contain no genealogy claims.');

if(!html.includes('id="geoAdminContext"')||!html.includes('id="geoTribalContext"')||!app.includes('geoAdminContext')||!app.includes('geoTribalContext'))throw new Error('Administrative and tribal profile panels are missing.');

const uniqueLandmarkIds=new Set(knowledge.landmarkRecords.map(x=>x.id));
if(uniqueLandmarkIds.size!==knowledge.landmarkRecords.length||knowledge.landmarkRecords.some(x=>!x.title||!x.category||!x.source||!x.era_year_ar||!x.cuzla||!x.source_year_ar||JSON.stringify(x).includes('undefined')||JSON.stringify(x).includes('null')))throw new Error('Heritage records must have unique IDs and complete title/category/source/era/cuzla/source-year metadata.');
if(!knowledge.researchNotes?.some(x=>x.id==='al-hajri-tribal-reference-scope')||knowledge.researchNotes?.some(x=>x.id==='al-nahi-family-disambiguation'))throw new Error('Historical references must remain intact while the removed author-family genealogy note stays absent.');
if(app.includes('editDistanceAtMostOne(word,term)')||!app.includes('words.some(word=>word.includes(term))'))throw new Error('Arabic search must avoid one-character edit-distance matches that can mix geographically distinct names.');
if(!html.includes('class="search-results-dock"')||!html.includes('id="knowledgePublicPlacesList"')||!html.includes('id="knowledgePublicPlaceFilters"')||!knowledgeJs.includes('renderPublicPlaces')||!app.includes('window.HubaishOpenKnowledgeRecord')||!app.includes('fuzzyArabicMatch')||!app.includes('navigateByVoiceIntent')||!app.includes('assistant-action-row')||!knowledgeJs.includes('getLiveData')||!knowledgeJs.includes('getReviewRecords'))throw new Error('Instant search, voice intent, assistant actions or live/review knowledge wiring is missing.');
if(!playReleaseWorkflow.includes('.publish-422')||!playReleaseWorkflow.includes('publish_422_release')||!playReleaseWorkflow.includes('Validate guarded 422 release helpers')||!playReleaseWorkflow.includes('id: google-auth')||!playReleaseWorkflow.includes('id: play-release')||!playReleaseWorkflow.includes('id: signed-release')||!playReleaseWorkflow.includes('Verify completed 422, zero pending drafts and unchanged Production')||!playResolver.includes('version_code = 422')||!playResolver.includes('highest_code != 421')||!playPromoter.includes('expected == 422'))throw new Error('Guarded Google Play versionCode 422 is missing validation, auth, discovery, signing, upload or promotion wiring.');
if(!play423Workflow.includes('.publish-423')||!play423Workflow.includes('publish_423_release')||!play423Workflow.includes('Verify completed 423, zero pending drafts and unchanged Production')||!playResolver.includes('version_code = 423')||!playResolver.includes('highest_code != 422')||!playPromoter.includes('expected == 423'))throw new Error('Guarded Google Play versionCode 423 release path is incomplete.');
if(!play423Workflow.includes('.publish-424')||!play423Workflow.includes('publish_424_release')||!play423Workflow.includes('Verify completed 424, zero pending drafts and unchanged Production')||!playResolver.includes('version_code = 424')||!playResolver.includes('highest_code != 423')||!playPromoter.includes('expected == 424')||!playPromoter.includes('prior_completed_codes != [423]'))throw new Error('Guarded Google Play versionCode 424 release path is incomplete.');
if(!playWorkflow.includes('.publish-426')||!playWorkflow.includes('publish_426_release')||
   !playWorkflow.includes('Validate guarded 426 release helpers')||
   !playWorkflow.includes('steps.publish-426-release.outputs.release_status')||
   !playWorkflow.includes('Verify completed 426, zero pending drafts and unchanged Production')||
   !playResolver.includes('release_mode == "publish_426_release"')||
   !playResolver.includes('version_code = 426')||!playResolver.includes('highest_code != 425')||
   !playResolver.includes('versionName 1.0.408')||
   !playPromoter.includes('expected == 426')||!playPromoter.includes('prior_completed_codes != [425]')||
   playWorkflow.indexOf('Discover actual Closed-testing track and next Play versionCode')>playWorkflow.indexOf('Run project build and verification')||
   playWorkflow.indexOf('Authenticate to Google Cloud using GitHub OIDC and WIF')>playWorkflow.indexOf('Install icon rendering dependencies')) {
  throw new Error('VersionCode 426 must require live Play preflight for completed 425, zero numbered drafts, bundle history ending at 425 and empty Production before any app build.');
}
if(!playWorkflow.includes('.publish-427')||!playWorkflow.includes('publish_427_release')||
   !playWorkflow.includes('Validate guarded 427 release helpers')||
   !playWorkflow.includes('steps.publish-427-release.outputs.release_status')||
   !playWorkflow.includes('Verify completed 427, zero pending drafts and unchanged Production')||
   !playResolver.includes('release_mode == "publish_427_release"')||
   !playResolver.includes('version_code = 427')||!playResolver.includes('highest_code != 426')||
   !playResolver.includes('versionName 1.0.409')||
   !playPromoter.includes('expected == 427')||!playPromoter.includes('prior_completed_codes != [426]')||
   !prepareAndroid.includes('version_code != "427"')||!prepareAndroid.includes('version_name != "1.0.409"')||
   !playWorkflow.includes('PLAY_RELEASE_MODE: ${{ steps.release-mode.outputs.mode }}')||
   playWorkflow.indexOf('Discover actual Closed-testing track and next Play versionCode')>playWorkflow.indexOf('Run project build and verification')||
   playWorkflow.indexOf('Authenticate to Google Cloud using GitHub OIDC and WIF')>playWorkflow.indexOf('Install icon rendering dependencies')) {
  throw new Error('VersionCode 427 must require live Play preflight for completed 426, zero numbered drafts, bundle history ending at 426 and empty Production before any app build.');
}
if(!playWorkflow.includes('.publish-428')||!playWorkflow.includes('publish_428_release')||
   !playWorkflow.includes('Validate guarded 428 release helpers')||
   !playWorkflow.includes('steps.publish-428-release.outputs.release_status')||
   !playWorkflow.includes('Verify completed 428, zero pending drafts and unchanged Production')||
   !playResolver.includes('release_mode == "publish_428_release"')||
   !playResolver.includes('version_code = 428')||!playResolver.includes('highest_code != 427')||
   !playResolver.includes('versionName 1.0.410')||
   !playPromoter.includes('expected == 428')||!playPromoter.includes('prior_completed_codes != [427]')||
   !prepareAndroid.includes('version_code != "428"')||!prepareAndroid.includes('version_name != "1.0.410"')||
   !playWorkflow.includes('PLAY_RELEASE_MODE: ${{ steps.release-mode.outputs.mode }}')||
   !playWorkflow.includes('steps.publish-428-release.outputs.release_status')||
   playWorkflow.indexOf('Discover actual Closed-testing track and next Play versionCode')>playWorkflow.indexOf('Run project build and verification')||
   playWorkflow.indexOf('Authenticate to Google Cloud using GitHub OIDC and WIF')>playWorkflow.indexOf('Install icon rendering dependencies')) {
  throw new Error('VersionCode 428 must require completed 427, zero versioned drafts, bundle history ending at 427 and empty Production before any app build.');
}
if(!playWorkflow.includes('.publish-429')||!playWorkflow.includes('publish_429_release')||
   !playWorkflow.includes('Validate guarded 429 release helpers')||
   !playWorkflow.includes('steps.publish-429-release.outputs.release_status')||
   !playWorkflow.includes('Verify completed 429, zero pending drafts and unchanged Production')||
   !playResolver.includes('release_mode in {"publish_429_release", "preflight_429"}')||
   !playResolver.includes('version_code = 429')||!playResolver.includes('highest_code != 428')||
   !playResolver.includes('versionName 1.0.411')||
   !playPromoter.includes('expected == 429')||!playPromoter.includes('prior_completed_codes != [428]')||
   !prepareAndroid.includes('version_code != "429"')||!prepareAndroid.includes('version_name != "1.0.411"')||
   !playWorkflow.includes('PLAY_RELEASE_MODE: ${{ steps.release-mode.outputs.mode }}')||
   !playWorkflow.includes('steps.publish-429-release.outputs.release_status')||
   playWorkflow.indexOf('Discover actual Closed-testing track and next Play versionCode')>playWorkflow.indexOf('Run project build and verification')||
   playWorkflow.indexOf('Authenticate to Google Cloud using GitHub OIDC and WIF')>playWorkflow.indexOf('Install icon rendering dependencies')) {
  throw new Error('VersionCode 429 must require completed 428, zero versioned drafts, bundle history ending at 428 and empty Production before any app build.');
}
if(releaseVersion !== '1.0.428' ||
   !html.includes('<meta name="application-release" content="1.0.428">') ||
   !html.includes('<meta name="application-version-code" content="446">') ||
   !html.includes('data-build="446" data-version-name="1.0.428"')) {
  throw new Error('App metadata must consistently identify release 1.0.428 / versionCode 446.');
}
if(!worker.includes('requestedPath==="/api/client-error"')||
   !worker.includes('expirationTtl:14*86400')||
   !runtimeGuard.includes("const ERROR_ENDPOINT = 'https://hubaish-cms.baraagpt6.workers.dev/api/client-error'")||
   !runtimeGuard.includes("javascript: 'JS_RUNTIME_ERROR'")||
   !runtimeGuard.includes("promise: 'PROMISE_REJECTION'")||
   !runtimeGuard.includes("resource: 'RESOURCE_LOAD_ERROR'")||
   !runtimeGuard.includes("credentials: 'omit'")||
   !runtimeGuardTests.includes('never serializes the rejection reason')||
   !clientErrorTelemetryTests.includes('client error endpoint enforces ten reports per IP per hour')||
   !liveOpsPlaybook.includes('D1 backup')||
   !liveOpsPlaybook.includes('14 days')) {
  throw new Error('Sanitized client-error telemetry, bounded retention, or Zero-AAB live-operations documentation is incomplete.');
}
if(!upgrade400.includes("galleryAddVisitor:'أضف صورتك أو فيديوك من حبيش'") ||
   !upgrade400.includes("gallerySubmitHint:'ارفع صورة أو فيديو تملك حقوقه أو لديك إذن بنشره. سيضغط التطبيق الصور تلقائياً قبل الإرسال.'") ||
   !upgrade400.includes("galleryPhotoFile:'الصورة أو الفيديو'") ||
   !upgrade400.includes("galleryPhotoConsent:'أملك الصورة أو الفيديو أو أملك إذناً بنشره، وأوافق على نشره برخصة CC BY 4.0 مع ذكر اسمي.'") ||
   !upgrade400.includes("file.setAttribute('accept','image/*,video/*')") ||
   !upgrade400.includes("if(selected.type.startsWith('video/'))") ||
   !upgrade400.includes("mediaType='video'") ||
   !upgrade400.includes("const dataUrl=await compress(selected)") ||
   upgrade400.includes("const share=el('button'")) {
  throw new Error('The live visitor gallery form must accept video, bypass Canvas for video, show the requested rights text and create only one Facebook share action.');
}
if(!runtimeAudit.includes("await expect(communityShare).toHaveCount(1)") ||
   !runtimeAudit.includes("await expect(galleryVisitorForm.locator('input[name=\"attachment\"]')).toHaveAttribute('accept', 'video/mp4,video/webm')") ||
   !runtimeAudit.includes("أضف صورتك أو فيديوك من حبيش") ||
   !runtimeAudit.includes("permissionRequestsBeforeBell") ||
   !runtimeAudit.includes("updatesBeforeManualRefresh")) {
  throw new Error('Playwright must assert the exact home share count, gallery file accept/title, bell permission and manual update refresh.');
}

const uncovered430WorkflowGates = playWorkflow.split(/\\r?\\n/).filter(line =>
  /^\\s*if:/.test(line) &&
  line.includes("steps.release-mode.outputs.mode == 'publish_429_release'") &&
  line.includes('||') &&
  !line.includes("steps.release-mode.outputs.mode == 'publish_430_release'")
);
if(uncovered430WorkflowGates.length) {
  throw new Error('Every shared Google Play build/upload gate containing 429 must include publish_430_release. Missing gates: '+uncovered430WorkflowGates.join(' | '));
}
const playDraftCleanup = await read('scripts/cleanup-430-draft.py');
if(!playDraftCleanup.includes('DRAFT_CODE = 430') ||
   !playDraftCleanup.includes('PREVIOUS_CODE = 429') ||
   !playDraftCleanup.includes('TRACK = "Hubaish Closed Test"') ||
   !playDraftCleanup.includes('Production must remain empty') ||
   !playDraftCleanup.includes('Tester configuration was not accessed; no other track was modified.') ||
   !playWorkflow.includes('id: upload-closed-testing') ||
   !playWorkflow.includes('Remove only a failed 430 draft and verify the exact Closed Test state') ||
   !playWorkflow.includes('steps.google-auth.outcome == \'success\'')) {
  throw new Error('Failed 430 uploads must remove only the exact 430 draft, preserve completed 429, keep Production empty and leave testers and every other track untouched.');
}
if(!playWorkflow.includes('.publish-430')||!playWorkflow.includes('publish_430_release')||
   !playWorkflow.includes('Validate guarded 430 release helpers')||
   !playWorkflow.includes('steps.publish-430-release.outputs.release_status')||
   !playWorkflow.includes('Verify completed 430, zero pending drafts and unchanged Production')||
   !playWorkflow.includes('Independently verify 430, zero drafts and empty Production')||
   !playResolver.includes('release_mode in {"publish_430_release", "preflight_430"}')||
   !playResolver.includes('version_code = 430')||!playResolver.includes('highest_code != 429')||
   !playResolver.includes('versionName 1.0.412')||
   !playPromoter.includes('expected == 430')||!playPromoter.includes('prior_completed_codes != [429]')||
   !prepareAndroid.includes('version_code != "430"')||!prepareAndroid.includes('version_name != "1.0.412"')||
   !(await read('.github/workflows/google-play-preflight.yml')).includes('preflight_430')||
   !(await read('.github/workflows/google-play-preflight.yml')).includes('.play-preflight/430.json')) {
  throw new Error('Guarded 430 release must require sole completed 429, zero drafts, bundle history ending 429, 1.0.412 identity, empty Production and independent API read-back.');
}
const localTestApkMode = process.argv.includes('--local-test-apk');
if(localTestApkMode) console.log('Local debug APK mode: Google Play track-history preflight is skipped; no Play API or publishing command is called.');
if(!localTestApkMode && (!playResolver.includes('version_name == "1.0.413"')||
   !playResolver.includes('completed_target_releases')||
   !playResolver.includes('codes_for_release([completed_target_releases[0]]) != [430]')||
   !playResolver.includes('version_name == "1.0.417"')||
   !playResolver.includes('len(completed_production_releases) != 1')||
   !playResolver.includes('codes_for_release([completed_production_releases[0]]) != [432]')||
   !playResolver.includes('highest_code >= 435')||
   !playResolver.includes('435 in all_codes')||
   !playResolver.includes('Production has an in-progress rollout. Refusing to prepare the 435 candidate.')||
   !playResolver.includes('release_mode == "preflight_production_435"')||
   !playResolver.includes('version_code = 435')||
   !playPromoter.includes('expected == 431')||
   !playPromoter.includes('prior_completed_codes != [430]')||
   !prepareAndroid.includes('version_code != "431"')||
   !prepareAndroid.includes('version_name != "1.0.413"')||
   !prepareAndroid.includes('build_only_production_435')||
   !prepareAndroid.includes('version_code != "435"')||
   !prepareAndroid.includes('version_name != "1.0.417"'))) {
  throw new Error('The 1.0.417 / 435 Production candidate must require one completed Production 432, zero Production drafts, no in-progress rollout, and an unused versionCode 435 greater than all uploaded bundles; the historical 1.0.413 / 431 lock must remain intact.');
}
const workflow441 = await read('.github/workflows/build-production-aab-441.yml');
if(!workflow441.includes("github.ref == 'refs/heads/main'")||
   !workflow441.includes("ANDROID_VERSION_CODE: '441'")||
   !workflow441.includes("ANDROID_VERSION_NAME: '1.0.423'")||
   !workflow441.includes('refs/heads/main')||
   !workflow441.includes('build_only_production_441')||
   !workflow441.includes('Upload signed AAB artifact (no Play publishing)')||
   !workflow441.includes('hubaish-smart-guide-1.0.423-441.aab')||
   !workflow441.includes("(r'(?m)^\\s*versionName\\s*(?:=\\s*)?[\"\\']1\\.0\\.423[\"\\']\\s*$', \"versionName\"),")||
   workflow441.includes('1.0.422')||
   !prepareAndroid.includes('build_only_production_441')||
   !prepareAndroid.includes('version_code != "441"')||
   !prepareAndroid.includes('version_name != "1.0.423"')) {
  throw new Error('The fixed 1.0.423 / 441 artifact-only workflow must run on main and enforce the matching Android release identity.');
}
const productionPublishWorkflow = await read('.github/workflows/publish-production-441.yml');
const productionPublishScript = await read('scripts/publish-production-441.py');
if(!productionPublishWorkflow.includes('refs/heads/main')||
   !productionPublishWorkflow.includes('actions/download-artifact@v4')||
   !productionPublishWorkflow.includes('run-id: ${{ inputs.build_run_id }}')||
   !productionPublishWorkflow.includes('google-github-actions/auth@v3')||
   !productionPublishWorkflow.includes('scripts/publish-production-441.py')||
   !productionPublishScript.includes('EXPECTED_BUILD_RUN_ID = "50856102984"')||
   !productionPublishScript.includes('EXPECTED_AAB_SHA256 = "3bea5afb2b618be75599eda1f3a06d3f462d3e75da411649afb2a516de269b17"')||
   !productionPublishScript.includes('"changesInReviewBehavior": "ERROR_IF_IN_REVIEW"')||
   !productionPublishScript.includes('CHANGES_ALREADY_IN_REVIEW')||
   !productionPublishScript.includes('PREVIOUS_PRODUCTION_CODE = 439')||
   !productionPublishScript.includes('EXPECTED_CLOSED_CODE = 430')||
   !productionPublishScript.includes('discard_edit(session, edit_url)')||
   productionPublishScript.includes('CANCEL_IN_REVIEW_AND_SUBMIT')) {
  throw new Error('Production 441 publishing must use the pinned signed artifact, lock the current Play track identities, and refuse to cancel any existing Google Play review.');
}
if(!workflow.includes('assembleRelease')||
   workflow.includes('bundleRelease')||
   workflow.includes('outputs/bundle')||
   workflow.includes('.aab')||
   !workflow.includes('APK_NAME="Daleel-Hubaish-v${VERSION_NAME}-build${VERSION_CODE}.apk"')||
   !workflow.includes('files: |')||
   !workflow.includes('release/*.apk')||
   !workflow.includes('release/SHA256SUMS.txt')||
   !workflow.includes('cp "$APK_SOURCE" "release-out/hubaish-smart-guide.apk"')||
   !workflow.includes('versionCode\\s*(?:=\\s*)?')||
   !workflow.includes('VERSION_CODE=445')||
   !workflow.includes('versionName "1.0.427"')||
   !workflow.includes('This direct-download release workflow is locked to versionCode 445.')||
   !workflow.includes('secrets.KEYSTORE_BASE64')||
   !workflow.includes('APKSIGNER="$(find "$ANDROID_HOME/build-tools"')||
   !workflow.includes('"$APKSIGNER" verify --verbose --print-certs')||
   !workflow.includes('The persistent release signing secrets are required')||
   workflow.includes('fastlane supply')||
   workflow.includes('upload-google-play')) {
  throw new Error('Direct-download build must produce exactly a signed APK and GitHub Release artifact; it must not build an AAB or invoke Google Play publishing.');
}
if (!productionAabWorkflow.includes("ANDROID_VERSION_CODE: '444'")||
    !productionAabWorkflow.includes("ANDROID_VERSION_NAME: '1.0.426'")||
    !productionAabWorkflow.includes('workflow_dispatch:')||
    !productionAabWorkflow.includes("github.ref == 'refs/heads/main'")||
    !productionAabWorkflow.includes('refs/heads/main')||
    !productionAabWorkflow.includes('KEYSTORE_BASE64')||
    !productionAabWorkflow.includes('build_only_production_444')||
    !prepareAndroid.includes('version_code != "444"')||
    !prepareAndroid.includes('version_name != "1.0.426"')||
    !prepareAndroid.includes('signingConfig signingConfigs.hubaishPlayRelease')||
    !productionAabWorkflow.includes('scripts/preflight-production-444.py')||
    !productionAabWorkflow.includes('id-token: write')||
    !productionAabWorkflow.includes('google-github-actions/auth@v3')||
    !productionAabWorkflow.includes('release-out/hubaish-smart-guide-1.0.426-444.aab')||
    !productionAabWorkflow.includes('release-out/release-certificate.txt')||
    !productionAabWorkflow.includes('release-out/build-source.json')||
    !productionAabWorkflow.includes('scripts/android_gradle_repositories.py')||
    !productionAabWorkflow.includes('scripts/test-android-gradle-repositories.py')||
    !productionAabWorkflow.includes('1.0.426')||
    !productionAabWorkflow.includes('1\\.0\\.426')||
    productionAabWorkflow.includes('fastlane supply')||
    productionAabWorkflow.includes('upload-google-play')) {
  throw new Error('Production 444 build workflow must preflight Play, use the existing Upload key, and emit a signed artifact without publishing.');
}
if(!preflight444.includes('PREVIOUS_PRODUCTION_CODE = 442')||
   !preflight444.includes('CLOSED_CODE = 430')||
   !preflight444.includes('CANDIDATE_CODE = 444')||
   !preflight444.includes('workflow_dispatch')||
   !preflight444.includes('trackWrites')||
   !preflight444.includes('bundleUploads')||
   !buildWorkflow444.includes('scripts/preflight-production-444.py')||
   !buildWorkflow444.includes('release-out/build-source.json')||
   !buildWorkflow444.includes('release-out/release-certificate.txt')||
   !publishWorkflow444.includes('refs/heads/main')||
   !publishWorkflow444.includes('actions/download-artifact@v4')||
   !publishWorkflow444.includes('run-id: ${{ inputs.build_run_id }}')||
   !publishWorkflow444.includes('scripts/publish-production-444.py')||
   !publisher444.includes('PREVIOUS_PRODUCTION_CODE = 442')||
   !publisher444.includes('EXPECTED_VERSION_CODE = 444')||
   !publisher444.includes('EXPECTED_CLOSED_CODE = 430')||
   !publisher444.includes('changesInReviewBehavior": "ERROR_IF_IN_REVIEW"')||
   !publisher444.includes('CHANGES_ALREADY_IN_REVIEW')||
   !publisher444.includes('production444Completed')||
   !publisher444.includes('The current review was not cancelled')||
   !publisher444.includes('نقل ملفات الإعلاميين والمبدعين إلى دليل موحد')||
   publisher444.includes('CANCEL_IN_REVIEW_AND_SUBMIT')||
   publisher444.includes('GITHUB_TOKEN')||
   publisher444.includes('requests.get(')) {
  throw new Error('444 publishing must verify the exact signed artifact, preserve the 442/430 baselines, use ERROR_IF_IN_REVIEW, and never cancel an existing review.');
}
const mediaStorageSource = await read('cloudflare-worker/media-storage.js');
const mediaStorageWorkerTests = await read('cloudflare-worker/media-storage-worker.test.mjs');
const mediaStorageMigration = await read('cloudflare-worker/migrations/20261222_visitor_media_storage.sql');
const memoryStudio = await read('www/memory-studio.js');
const preflight445 = await read('scripts/preflight-production-445.py');
const publisher445 = await read('scripts/publish-production-445.py');
const buildWorkflow445 = await read('.github/workflows/build-production-aab-445.yml');
const publishWorkflow445 = await read('.github/workflows/publish-production-445.yml');
const preflight446 = await read('scripts/preflight-production-446.py');
const publisher446 = await read('scripts/publish-production-446.py');
const buildWorkflow446 = await read('.github/workflows/build-production-aab-446.yml');
const publishWorkflow446 = await read('.github/workflows/publish-production-446.yml');
const smartSystemsSource = await read('cloudflare-worker/smart-systems.js');
if (!mediaStorageSource.includes('export const mediaStorage') ||
    !mediaStorageSource.includes('isPrivateFile: true') ||
    !mediaStorageSource.includes('signedPrivateUrl: signedImageKitUrl') ||
    !mediaStorageSource.includes('deleteFile: deleteImageKitFile') ||
    !mediaStorageMigration.includes('CREATE TABLE IF NOT EXISTS visitor_media_submissions') ||
    !mediaStorageMigration.includes('metadata_json TEXT NOT NULL') ||
    mediaStorageMigration.includes('BLOB') ||
    !mediaStorageWorkerTests.includes('D1 as metadata only') && !mediaStorageWorkerTests.includes('metadata only') ||
    !worker.includes('mediaStorage.createUploadAuth') ||
    !worker.includes('mediaStorage.fetchPrivateMedia') ||
    !worker.includes('mediaStorage.deleteFile') ||
    !smartSystemsSource.includes('recordKind:"visitor_media"') ||
    !adminCommandCenter.includes("apiBlob(previewPath)")) {
  throw new Error('Private ImageKit Storage Adapter, metadata-only D1 records, private preview, or reject deletion wiring is incomplete.');
}
if (!preflight445.includes('CANDIDATE_CODE = 445') ||
    !preflight445.includes('CANDIDATE_NAME = "1.0.427"') ||
    !preflight445.includes('PREVIOUS_PRODUCTION_CODE = 444') ||
    !preflight445.includes('CLOSED_CODE = 430') ||
    !buildWorkflow445.includes("ANDROID_VERSION_CODE: '445'") ||
    !buildWorkflow445.includes("ANDROID_VERSION_NAME: '1.0.427'") ||
    !buildWorkflow445.includes('scripts/preflight-production-445.py') ||
    !buildWorkflow445.includes('build_only_production_445') ||
    !buildWorkflow445.includes('release-out/hubaish-smart-guide-1.0.427-445.aab') ||
    !buildWorkflow445.includes('release-out/hubaish-smart-guide-1.0.427-445.apk') ||
    !prepareAndroid.includes('version_code != "445"') ||
    !prepareAndroid.includes('version_name != "1.0.427"') ||
    !publisher445.includes('PREVIOUS_PRODUCTION_CODE = 444') ||
    !publisher445.includes('EXPECTED_VERSION_CODE = 445') ||
    !publisher445.includes('changesInReviewBehavior": "ERROR_IF_IN_REVIEW"') ||
    !publisher445.includes('CHANGES_ALREADY_IN_REVIEW') ||
    !publisher445.includes('The current review was not cancelled') ||
    !publishWorkflow445.includes('scripts/publish-production-445.py') ||
    publishWorkflow445.includes('CANCEL_IN_REVIEW_AND_SUBMIT')) {
  throw new Error('Production 445 build and publish gates must preserve the 444/430 baselines and refuse to cancel any existing review.');
}
if (!preflight446.includes('CANDIDATE_CODE = 446') ||
    !preflight446.includes('CANDIDATE_NAME = "1.0.428"') ||
    !preflight446.includes('PREVIOUS_PRODUCTION_CODE = 445') ||
    !preflight446.includes('CLOSED_CODE = 430') ||
    !buildWorkflow446.includes("ANDROID_VERSION_CODE: '446'") ||
    !buildWorkflow446.includes("ANDROID_VERSION_NAME: '1.0.428'") ||
    !buildWorkflow446.includes("github.ref == 'refs/heads/release/1.0.428-build446'") ||
    !buildWorkflow446.includes('build_only_production_446') ||
    !buildWorkflow446.includes('release-out/hubaish-smart-guide-1.0.428-446.aab') ||
    !prepareAndroid.includes('version_code != "446"') ||
    !prepareAndroid.includes('version_name != "1.0.428"') ||
    !publisher446.includes('PREVIOUS_PRODUCTION_CODE = 445') ||
    !publisher446.includes('EXPECTED_VERSION_CODE = 446') ||
    !publisher446.includes('EXPECTED_VERSION_NAME = "1.0.428"') ||
    !publisher446.includes('changesInReviewBehavior": "ERROR_IF_IN_REVIEW"') ||
    !publisher446.includes('CHANGES_ALREADY_IN_REVIEW') ||
    !publisher446.includes('The current review was not cancelled') ||
    !publishWorkflow446.includes('scripts/publish-production-446.py') ||
    publishWorkflow446.includes('CANCEL_IN_REVIEW_AND_SUBMIT')) {
  throw new Error('Production 446 build and publish gates must preserve the 445 baseline and refuse to cancel any existing Google Play review.');
}
if (!cms.includes('cache:\'no-store\'') ||
    !cms.includes('headers:{Accept:\'application/json\'}') ||
    /['"]Cache-Control['"]\s*:/.test(cms.slice(cms.indexOf('async function fetchPublicFresh'),cms.indexOf('async function publicFetch'))) ||
    !gallery.includes('history.pushState') ||
    !gallery.includes('popstate') ||
    !gallery.includes('history.back()') ||
    gallery.includes('window.GLightbox') ||
    !gallery.includes('image_photographer') ||
    gallery.includes('row.image_photographer||row.image_credit') ||
    !html.includes('id="cloudPublishedMediaPanel" class="cloud-editor hidden"') ||
    !cms.includes('async function loadPublishedVisitorMedia') ||
    !cms.includes('window.HubaishConfirmAction=confirmBranded') ||
    !worker.includes('visitor-media/pending/') ||
    !worker.includes('visitor-media/published/') ||
    !worker.includes('visitor_media_tombstones') ||
    !worker.includes('readVisitorMediaTombstones') ||
    !memoryStudio.includes('isMeaningfulPersonName(owner)') ||
    !knowledgeJs.includes('isMeaningfulPersonName(payload.name)')) {
  throw new Error('Gallery refresh/CORS, safe-area lightbox, contributor validation, D1/R2 moderation or super-admin published-media controls are incomplete.');
}
if(!app.includes("'مدرسه'")||!app.includes("'قريه'")||!app.includes("'حصن'")||!app.includes("'مسجد'")||!app.includes("'عزله'")||!knowledgeJs.includes("kind==='school'"))throw new Error('Generic Arabic search must restore complete district, landmark, school, mosque and fort catalogues.');
if(!html.includes('id="globalSearchResults"')||!html.includes('aria-live="polite"'))throw new Error('Live search result region is missing.');
if(!html.includes('id="workerHealthStatus"')||!html.includes('id="workerHealthRefresh"')||!html.includes('data-contribution-open="landmark"')||!html.includes('data-contribution-open="figure"')||!html.includes('data-contribution-open="photo"')||!html.includes('data-contribution-open="initiative"'))throw new Error('Live Worker status controls or one of the four quick contribution entry points is missing.');
const primaryTabs=[...html.matchAll(/<button class="nav-btn(?: active)?" data-tab="([^"]+)"/g)].map(match=>match[1]);
if(JSON.stringify(primaryTabs)!==JSON.stringify(['home','heritage','market','services','more']))throw new Error('Primary navigation must expose the five approved life-centred tabs.');
if(!html.includes('id="view-heritage"')||!html.includes('id="view-market"')||!html.includes('id="view-services"'))throw new Error('A primary life-hub view is missing.');
if(!app.includes("const defs=[['assistant','moreAssistant'],['explore','moreExplore'],['gallery','moreGallery'],['contribute','moreContribute'],['settings','moreSettings'],['offline','moreOffline'],['admin','moreAdmin']]")||
   !app.includes("move('#hubaishGallery',pane('gallery'))")||
   !app.includes("move('#assistantMoreTitle',pane('assistant'),'article')")||
   !app.includes("move('.reading-settings',pane('settings'))")||
   !app.includes("moveToMainView('#hubaishJobsPanel', 'servicesContent')")||
   !app.includes("moveToMainView('#hubaishServicesPanel', 'servicesContent')")||
   !app.includes("const valid=['gallery','assistant','explore','contribute','admin','settings','offline'];")||
   !app.includes("refreshAdminConnection"))throw new Error('Five-tab content ownership or More subnavigation is incomplete.');
if(!html.includes('id="hubaishDigitalLibrary"')||!html.includes('id="libraryReader"')||!html.includes('id="libraryPrivacyCover"')||!html.includes('id="librarySearchInput"')||!html.includes('id="libraryFontScale"')||!html.includes('id="libraryLineSpacing"')||!html.includes('id="libraryDistrictGrid"')||!html.includes('id="bookStoreGrid"')||!html.includes('id="bookBasketWhatsapp"')||!html.includes('id="reliefwebItems"'))throw new Error('Digital library reader, privacy curtain, book basket or ReliefWeb panel is incomplete.');
if(!libraryJs.includes("landmarkRecords")||!libraryJs.includes("additionalMosques")||!libraryJs.includes("researchNotes")||!libraryJs.includes("bookMode")||!libraryJs.includes("marketplace-loaded")||!libraryJs.includes("let covered = false")||!libraryJs.includes("privacy(false);")||libraryJs.includes("window.addEventListener('blur'")||!libraryCss.includes(".library-reader-stage{position:relative"))throw new Error('Library seven-section catalogue, book listing shelf, default-visible reader or manual contained privacy curtain behavior is incomplete.');
if(!reliefwebJs.includes("'/api/reliefweb'")&&!reliefwebJs.includes("+'/api/reliefweb'"))throw new Error('ReliefWeb cached-feed client route is missing.');
if(!worker.includes('async scheduled(event,env,ctx)')||!worker.includes('EXTERNAL_RELIEFWEB_KEY')||!worker.includes('EXTERNAL_WEATHER_KEY')||!worker.includes('EXTERNAL_PRAYER_KEY')||!worker.includes('EXTERNAL_RATES_KEY')||!wrangler.includes('0 */6 * * *'))throw new Error('Six-hour scheduled source snapshot ingestion is incomplete.');
if(!marketJs.includes("LABELS")||!marketJs.includes("bookMode")||!worker.includes('bookCurrency')||!marketJs.includes("hubaish:marketplace-loaded"))throw new Error('Book listing metadata and store refresh events are incomplete.');
if(!marketJs.includes("API_PATH = '/api/marketplace'")||!marketJs.includes('contactPublicValue')||marketJs.includes('innerHTML'))throw new Error('Market must read the public approved-only endpoint and render without unsafe HTML sinks.');
if(!worker.includes('path==="/api/status"')||!cms.includes("DEFAULT_WORKER_URL+'/api/status'")||!cloudflareDeployWorkflow.includes("check('/api/status')"))throw new Error('A no-store direct Cloudflare connection ping is missing from the app or production verification.');
if(!html.includes('id="updatesBell"')||!html.includes('id="updatesPanel"')||!html.includes('id="updatesUnreadCount"')||!html.includes('id="notificationsPermissionBtn"')||!html.includes('id="notificationSettingsBtn"')||!html.includes('id="updatesRefreshBtn"')||
   !notifications.includes("hubaish-cms.baraagpt6.workers.dev/api/updates")||!notifications.includes('localStorage')||!notifications.includes('HubaishNativeNotify')||
   !worker.includes('UPDATES_KEY="updates:latest"')||!worker.includes('path==="/api/updates"')||!worker.includes('async function recordPublishedUpdate')||
   !worker.includes('await recordPublishedUpdate(env')||!worker.includes('targetKind:"gallery"')||
   !androidPatch.includes('android.permission.POST_NOTIFICATIONS')||!androidPatch.includes('HubaishNotificationBridge.java')||
   !androidPatch.includes('HubaishUpdatesJobService.java')||
   !androidPatch.includes('setPeriodic(15 * 60 * 1000L)')||
   !androidPatch.includes('android.permission.RECEIVE_BOOT_COMPLETED')||
   !notifications.includes('isNotified')||!notifications.includes('openNotificationSettings')||!notifications.includes('updatesRefreshBtn')||
   !androidPatch.includes('NotificationChannel')||!androidPatch.includes('"HubaishNativeNotify"')||
   !androidPatch.includes('Settings.ACTION_APP_NOTIFICATION_SETTINGS')||!css.includes('.updates-panel')||!sw.includes('notificationclick')) {
  throw new Error('Smart moderator update feed, notification bell, Android notification channel/permission bridge or notification click routing is incomplete.');
}
if(!html.includes('id="contributionModal"')||!html.includes('id="landmarkContributionForm"')||!html.includes('id="figureContributionForm"')||!html.includes('id="photoContributionForm"')||!html.includes('id="initiativeContributionForm"')||!worker.includes('"landmark","figure","photo","initiative"')||!knowledgeJs.includes("bindForm('landmarkContributionForm','landmark')")||!knowledgeJs.includes("bindForm('figureContributionForm','figure')")||!knowledgeJs.includes("bindForm('photoContributionForm','photo')")||!knowledgeJs.includes("bindForm('initiativeContributionForm','initiative')")||!knowledgeJs.includes("type==='photo'"))throw new Error('Moderated landmark, person, photo and initiative submission handling is incomplete.');
const mobileShellCssForGuard = await read('www/mobile-shell.css');
if(!css.includes('.ai-fab-wrap.is-scroll-muted{opacity:.12;pointer-events:none')||
   !mobileShellCssForGuard.includes('html body main.container{padding-bottom:calc(104px + env(safe-area-inset-bottom,0px))!important}')||
   !mobileShellCssForGuard.includes('html body main.container>.view-section.active{padding-bottom:12px!important}')||
   !mobileShellCssForGuard.includes('.site-footer{margin:8px auto 12px!important}')||
   !html.includes('id="appHeader"')||!html.includes('class="app-header-logo"')||
   html.includes('class="home-brand-heading"')||html.includes('id="appQuickSettings"')) {
  throw new Error('Mobile bottom spacing, visitor assistant, single global castle header or duplicate controls are incorrect.');
}
if(!html.includes('aria-label="إحصاءات دليل حبيش"')||
   !html.includes('data-count="22"')||!html.includes('data-count="54"')||!html.includes('data-count="17"')||!html.includes('data-count="105998"')||
   !html.includes('data-open-assistant="true"')||!html.includes('id="navigationReturn"')||
   !app.includes('window.HubaishNavigateToRecord')||!app.includes("scrollIntoView({ behavior: 'smooth', block: 'center' })")||
   !app.includes("move('.community-links-accordion',pane('contribute'))")||
   !knowledgeJs.includes('window.HubaishKnowledgeSetPublicPlaceFilter')||!knowledgeJs.includes("x.category==='school'")||
   !catalog.includes('rows.slice(0,8)')||!catalog.includes('عرض باقي المعالم')||
   !css.includes('.view-section{display:none;animation:none!important}')||!css.includes('padding-bottom:calc(96px')||
   !css.includes('min-width:46px!important')||!css.includes('.navigation-highlight')) {
  throw new Error('1.0.410 home layout, school-first filter, eight-place compass, instant tabs, deep navigation/return or floating-assistant safe area is incomplete.');
}
const prVerificationWorkflow = await read('.github/workflows/verify-pr.yml');
if(!prVerificationWorkflow.includes('name: Verify Build')||!prVerificationWorkflow.includes('name: Playwright Google Chrome 360px–1440px')||!prVerificationWorkflow.includes('node scripts/audit-runtime.mjs'))throw new Error('Pull requests must run credential-free Verify Build and Playwright 360px–1024px checks.');
const androidVerificationWorkflow = await read('.github/workflows/verify-pr-build.yml');
if(!androidVerificationWorkflow.includes('python3 scripts/verify-android-web-assets.py'))throw new Error('Generated Android web assets must be compared with canonical www sources after Capacitor sync.');
const gradleMirrorCommand = 'python3 scripts/android_gradle_repositories.py android';
if (!androidRepositories.includes('https://maven-central.storage-download.googleapis.com/maven2/') ||
    !androidRepositories.includes('ensure_android_gradle_mirrors') ||
    !androidRepositories.includes('node_modules/@capacitor/android/capacitor') ||
    !androidRepositories.includes('def main():') ||
    !androidVerificationWorkflow.includes(gradleMirrorCommand) ||
    !workflow.includes(gradleMirrorCommand)) {
  throw new Error('Every Android Gradle build path must apply the free Google-hosted Maven Central mirror before dependency resolution.');
}
if (prVerificationWorkflow.includes('android-14-15:')) {
  throw new Error('Android 14/15 emulator launches must run once in the comprehensive verification workflow to avoid competing TCG instances.');
}
if ((androidVerificationWorkflow.match(/api-level: 35/g)||[]).length !== 1 ||
    (androidVerificationWorkflow.match(/api-level: 34/g)||[]).length !== 1 ||
    (androidVerificationWorkflow.match(/emulator-boot-timeout: 1200/g)||[]).length !== 2) {
  throw new Error('The comprehensive Android verification workflow must launch both API 34 and API 35 emulators with the extended boot timeout.');
}
const facilityDutyClient = await read('www/assets/community-services.js');
const goldPartnerClient = await read('www/smart-win-win-hub.js');
const facilityDutySchema = await read('cloudflare-worker/schema.sql');
if (!html.includes('id="facilityDutyAdminForm"') ||
    !html.includes('id="adminWhatsappForm"') ||
    !html.includes('id="facilityDutyReportsList"') ||
    !facilityDutyClient.includes('/api/facility-duty/update') ||
    !facilityDutyClient.includes('/api/facility-duty/report') ||
    !facilityDutyClient.includes("status.value = ['on_duty','available','closed'].includes(current?.dutyStatus) ? current.dutyStatus : 'available'") ||
    !worker.includes('function handleFacilityDutyPublicApi') ||
    !worker.includes('function handleFacilityDutyAdminApi') ||
    !worker.includes('DEFAULT_ADMIN_WHATSAPP="905365648731"') ||
    !facilityDutySchema.includes('CREATE TABLE IF NOT EXISTS facility_duty') ||
    !facilityDutySchema.includes('CREATE TABLE IF NOT EXISTS facility_duty_reports') ||
    !facilityDutySchema.includes("'adminWhatsapp', '905365648731'") ||
    !goldPartnerClient.includes('openWhatsapp(adminWhatsapp, message)') ||
    !goldPartnerClient.includes('905365648731')) {
  throw new Error('Live facility duty, owner PIN, visitor reports, official admin WhatsApp or gold partner CTAs are incomplete.');
}
const mobileShellCss = await read('www/mobile-shell.css');
const splashRuntime = await read('www/splash.js');
if (!html.includes('<link rel="stylesheet" href="./mobile-shell.css">') ||
    !html.includes('<body class="is-splash-active">') ||
    html.includes('class="home-brand-heading"') ||
    html.includes('id="appQuickSettings"') ||
    !html.includes('id="appHeader"') ||
    !html.includes('class="app-header-logo"') ||
    !mobileShellCss.includes('env(safe-area-inset-top, 0px)') ||
    !mobileShellCss.includes('env(safe-area-inset-bottom, 0px)') ||
    !mobileShellCss.includes('object-fit: contain') ||
    !mobileShellCss.includes('html body main.container{padding-bottom:calc(104px + env(safe-area-inset-bottom,0px))!important}')||
    !mobileShellCss.includes('html body main.container>.view-section.active{padding-bottom:12px!important}')||
    !mobileShellCss.includes('.site-footer{margin:8px auto 12px!important}') ||
    !splashRuntime.includes("hubaish:splashhidden") ||
    !accountClient.includes("wrap.id='hubaishQuickFabWrap'") ||
    !app.includes('function initFloatingAssistant()') ||
    app.includes("wrap.id = 'aiFabWrap'") || app.includes("id = 'aiFabOpen'") ||
    !accountClient.includes("makeAssistantItem(labels.assistant)") ||
    !accountCss.includes('body.is-splash-active .hubaish-quick-fab-wrap')) {
  throw new Error('The responsive mobile shell, safe-area spacing, splash-only assistant gate or visitor access rule is incomplete.');
}
const regressionSuite = spawnSync(process.execPath, [
  '--test',
  'scripts/mobile-shell.test.mjs',
  'scripts/media-directory-links.test.mjs',
  'scripts/home-dashboard.test.mjs',
  'scripts/district-display.test.mjs',
  'scripts/light-mode-contrast.test.mjs',
  'scripts/hudhud-v15.test.mjs',
  'scripts/hoopoe-copilot.test.mjs',
  'scripts/hudhud-v128-regression.test.mjs',
  'scripts/hubaish-v130-regression.test.mjs',
  'scripts/ask-me-v132-regression.test.mjs',
  'scripts/ui-regression.test.mjs',
  'scripts/sources-library-regression.test.mjs',
  'scripts/experience-upgrades.test.mjs',
  'scripts/app-experience-controls.test.mjs',
  'scripts/heritage-gallery-media.test.mjs',
  'scripts/api-client.test.mjs',
  'scripts/android-edge-to-edge.test.mjs',
  'scripts/smart-favorites-villages.test.mjs',
  'scripts/unified-community-gulf.test.mjs',
  'cloudflare-worker/admin-index.test.mjs',
  'cloudflare-worker/oauth-public-pages.test.mjs',
  'cloudflare-worker/live-app-config.test.mjs',
  'scripts/live-app-config.test.mjs',
  'scripts/live-app-visibility.test.mjs',
  'scripts/welcome-audio.test.mjs',
  'scripts/release-420-regression.test.mjs',
  'scripts/release-427-regression.test.mjs',
  'scripts/runtime-guard.test.mjs',
  'scripts/service-worker-self-healing.test.mjs',
  'scripts/account-otp-ux.test.mjs',
  'scripts/live-content-cli.test.mjs',
  'scripts/live-content-sanitizer.test.mjs',
  'scripts/emergency-numbers.test.mjs',
  'cloudflare-worker/live-app-config.test.mjs',
  'cloudflare-worker/account-identity.test.mjs',
  'cloudflare-worker/client-error.test.mjs'
], { cwd: root, encoding: 'utf8' });
if (regressionSuite.status !== 0) {
  throw new Error('UI, Android 15 and favorites regression tests failed:\\n' +
    String(regressionSuite.stdout || '') + '\\n' + String(regressionSuite.stderr || ''));
}
console.log(regressionSuite.stdout.trim());
const mediaStorageSuite = spawnSync(process.execPath, ['--test',
  'cloudflare-worker/smart-systems.test.mjs',
  'cloudflare-worker/media-storage.test.mjs',
  'cloudflare-worker/media-storage-worker.test.mjs'
], { cwd: root, encoding: 'utf8' });
if (mediaStorageSuite.status !== 0) {
  throw new Error('Unified visitor media storage tests failed:\\n' +
    String(mediaStorageSuite.stdout || '') + '\\n' + String(mediaStorageSuite.stderr || ''));
}
console.log(mediaStorageSuite.stdout.trim());
const googleSignInPython = process.platform === 'win32' ? 'python' : 'python3';
const googleSignInSuite = spawnSync(googleSignInPython, ['scripts/test-android-google-sign-in.py'], { cwd: root, encoding: 'utf8' });
if (googleSignInSuite.status !== 0) {
  throw new Error('Android Google sign-in source tests failed:\\n' +
    String(googleSignInSuite.stdout || '') + '\\n' + String(googleSignInSuite.stderr || ''));
}
console.log(String(googleSignInSuite.stdout || '').trim());
const installReferrerSuite = spawnSync(googleSignInPython, ['scripts/test-android-install-referrer.py'], { cwd: root, encoding: 'utf8' });
if (installReferrerSuite.status !== 0) {
  throw new Error('Android Play Install Referrer source tests failed:\\n' +
    String(installReferrerSuite.stdout || '') + '\\n' + String(installReferrerSuite.stderr || ''));
}
console.log(String(installReferrerSuite.stdout || '').trim());
console.log('Build check passed: Hubaish 1.0.428/446 metadata, private visitor media pending-to-published R2 flow, D1 tombstone protection, branded gallery and moderator UX, Android and web release guards, and UI/native regression suites.');
