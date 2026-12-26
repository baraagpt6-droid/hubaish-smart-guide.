import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('heritage photo frame renders a 1080x1350 application font canvas and fits the full image', async () => {
  const frame = await read('www/heritage-frame.js');
  const html = await read('www/index.html');
  const knowledge = await read('www/knowledge.js');
  assert.match(frame, /const WIDTH\s*=\s*1080/);
  assert.match(frame, /HEIGHT\s*=\s*1350/);
  assert.match(frame, /document\.fonts\?\.ready/);
  assert.match(frame, /const appFont=getComputedStyle\(document\.body\)\.fontFamily/);
  assert.doesNotMatch(frame, /fonts\?\.load|Cairo/);
  assert.match(frame, /#0A1F18/);
  assert.match(frame, /#D4AF37/);
  assert.match(frame, /حُبيش\.\. ذاكرة الغيم وحكاية المكان/);
  assert.match(frame, /تطبيق دليل حبيش الذكي/);
  assert.match(frame, /عدسة:/);
  assert.match(frame, /حمّل التطبيق وشاركنا صورة من قريتك/);
  assert.match(frame, /Math\.min/);
  assert.doesNotMatch(frame, /Math\.max\(.*(?:image|bitmap)\.width/);
  assert.match(frame, /navigator\.share/);
  assert.match(frame, /wa\.me/);
  assert.match(frame, /HubaishHeritageFrame/);
  assert.match(knowledge, /HubaishHeritageFrame/);
  assert.match(knowledge, /photographer/);
  assert.match(html, /heritage-frame\.js/);
  assert.match(html, /heritage-frame\.css/);
  assert.doesNotMatch(html, /fonts\.(?:googleapis|gstatic)\.com/);
});

test('memory card canvas uses the app font, avoids outlined text, and swatches replace emoji',async()=>{
  const memory=await read('www/memory-studio.js');
  const controls=await read('www/app-experience-controls.css');
  assert.match(memory,/getComputedStyle\(document\.body\)\.fontFamily/);
  assert.match(memory,/await document\.fonts\?\.ready;draw\(\)/);
  assert.doesNotMatch(memory,/strokeText/);
  assert.match(memory,/hubaish-theme-swatch/);
  assert.match(controls,/\.hubaish-theme-swatch\{[^}]*border-radius:50%/);
  for(const file of ['index.html','hobeish_book.html','references.html'])
    assert.doesNotMatch(await read('www/'+file),/fonts\.(?:googleapis|gstatic)\.com/);
  assert.doesNotMatch(await read('tools/sources-editor.html'),/fonts\.(?:googleapis|gstatic)\.com/);
});

test('visitor media dialog has an accessible close control and a live branded-frame preview', async () => {
  const html = await read('www/index.html');
  const css = await read('www/assets/heritage-frame.css');
  const frame = await read('www/heritage-frame.js');
  assert.match(html, /id="contributionModalClose"[^>]*aria-label="إغلاق/);
  assert.match(html, /id="photoContributionForm"/);
  assert.match(html, /accept="image\/\*,video\/mp4,video\/webm"/);
  assert.match(html, /name="photographer"/);
  assert.match(frame, /id='photoUploadProgress'/);
  assert.match(frame, /data-heritage-frame-preview/);
  assert.match(frame, /dataset\.heritageFrameShare/);
  assert.match(frame, /heading\.textContent='معاينة الفيديو قبل الإرسال'/);
  assert.match(frame, /share\.hidden=true/);
  const formFix = await read('www/contribution-form-fix.js');
  const app = await read('www/app.js');
  const gallery = await read('www/gallery.js');
  const legacy = await read('www/upgrade-400.js');
  assert.match(formFix, /video\/mp4,video\/webm/);
  assert.match(legacy, /gallery\?\.querySelectorAll\('\.visitor-photo-tools'\)\.forEach/);
  assert.doesNotMatch(legacy, /new MutationObserver\(\(\)=>makeVisitorForm/);
  assert.match(formFix, /image\/jpeg,image\/png,image\/webp/);
  assert.match(app, /HubaishOpenPhotoContribution/);
  assert.match(gallery, /window\.HubaishOpenPhotoContribution/);
  assert.doesNotMatch(app, /more-gallery-add/);
  assert.match(app, /HubaishOpenPhotoContribution/);
  assert.match(gallery, /data-gallery-add-media/);
  assert.match(frame, /requestAnimationFrame/);
  assert.match(css, /heritage-frame-preview/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(css, /heritage-frame-canvas\[hidden\][\s\S]*display:none!important/);
  assert.match(css, /heritage-frame-preview\.is-video \.heritage-frame-actions/);
  const upgradeCss = await read('www/assets/experience-upgrades.css');
  assert.match(upgradeCss, /#contributionModal\.modal-backdrop\{\s*z-index:1400/);
  assert.match(upgradeCss, /community-contribution-close/);
  assert.match(upgradeCss, /btn-primary\[type=submit\]\{\s*position:static!important/);
  assert.match(upgradeCss, /#aiFabWrap/);
});

test('visitor photos and videos use the private R2 bucket and enter D1 moderation with explicit consent', async () => {
  const cms = await read('www/github-cms.js');
  const knowledge = await read('www/knowledge.js');
  const worker = await read('cloudflare-worker/worker.js');
  const wrangler = await read('cloudflare-worker/wrangler.toml');
  assert.match(cms, /uploadVisitorMediaToR2/);
  assert.match(cms, /new FormData\(\)/);
  assert.match(cms, /XMLHttpRequest/);
  assert.match(cms, /xhr\.upload/);
  assert.match(cms, /onProgress/);
  assert.match(cms, /publishConsent/);
  assert.match(knowledge, /submitVisitorVideo/);
  assert.match(knowledge, /mediaFile\.size>20\*1024\*1024/);
  assert.match(worker, /visitorMediaMultipart/);
  assert.match(worker, /const maxBytes=mediaType==="video"\?20\*1024\*1024:10\*1024\*1024/);
  assert.match(worker, /INSERT INTO visitor_media_submissions/);
  assert.match(worker, /storage_provider/);
  assert.match(worker, /visitor-media\//);
  assert.match(worker, /attachment\.storage\s*===?\s*["']r2["']/);
  assert.match(wrangler, /^\s*\[\[r2_buckets\]\]/m);
  assert.match(wrangler, /bucket_name\s*=\s*["']hubaish-images["']/);
});

test('approved gallery cards and admin review show photographer and village credit for images and videos', async () => {
  const gallery = await read('www/gallery.js');
  const cms = await read('www/github-cms.js');
  const worker = await read('cloudflare-worker/worker.js');
  const html = await read('www/index.html');
  assert.match(html, /img-src[^\"]+https:\/\/hubaish-cms\.baraagpt6\.workers\.dev/);
  assert.match(html, /img-src[^\"]+https:\/\/\*\.workers\.dev/);
  assert.match(gallery, /photographer/);
  assert.match(gallery, /image_photographer/);
  assert.match(gallery, /letterCount<2/);
  assert.match(gallery, /localized\(row,'title'\)\|\|row\?\.\['image_title_'/);
  assert.match(gallery, /data-gallery-refresh/);
  assert.match(gallery, /cache\s*:\s*['"]no-store['"]|sync\(true,true\)/);
  assert.match(gallery, /refreshCooldownUntil/);
  assert.match(gallery, /heritage-gallery-image-fallback/);
  assert.doesNotMatch(gallery, /button\.remove\(\);\s*items=items\.filter/);
  assert.doesNotMatch(gallery, /📍/);
  assert.match(gallery, /العزلة:/);
  assert.match(cms, /item\.photographer/);
  assert.match(cms, /item\.location/);
  assert.match(worker, /submission\.photographer/);
});

test('unified moderation queue labels gallery photos, videos and memory frames', async () => {
  const html = await read('www/index.html');
  const admin = await read('www/assets/admin-command-center.js');
  const cms = await read('www/github-cms.js');
  assert.ok(html.includes('قوائم المراجعة الموحدة') && html.includes('وسائط معرض الصور والفيديوهات، بما فيها إطارات الذكرى'));
  assert.match(admin, /photosAndVideos:'الصور والفيديوهات'/);
  assert.ok(admin.includes("if(category==='photosAndVideos')return item.section==='media'"));
  assert.match(cms, /loadVisitorMedia/);
});

test('more settings contain account profile, policies and footer, with focused quick navigation', async () => {
  const app = await read('www/app.js');
  const account = await read('www/account.js');
  const html = await read('www/index.html');
  assert.ok(app.includes("'settings','moreSettings'"));
  assert.match(app, /panel\.dataset\.morePanel=def\[0\]/);
  assert.match(app, /site-footer/);
  assert.match(app, /more-account-profile/);
  assert.match(app, /move\('\.related-region-panel',pane\('explore'\)\)/);
  assert.match(app, /HubaishAccount\?\.getCurrentUser/);
  assert.match(app,/community-modal-open/);
  assert.match(account, /HubaishAccount/);
  assert.match(account, /getCurrentUser/);
  assert.match(account, /hubaish:account-change/);
  assert.match(html, /id="contributionModalClose"[^>]*aria-label="إغلاق/);
});

test('service and heritage shortcuts navigate to their existing destination panels', async () => {
  const app = await read('www/app.js');
  const experience = await read('www/experience-upgrades.js');
  const html = await read('www/index.html');
  const community = await read('www/community.js');
  const ux = await read('www/assets/ux-polish.js');
  assert.match(community, /HubaishUXOpenServices/);
  assert.match(ux,/move\('#communityLostHub', 'lost'\)/);
  assert.match(ux,/openDrawer\(marketContent, 'الانضمام إلى سوق حبيش'/);
  assert.match(ux,/const primaryTrigger = \$\('#marketAddButton'\)/);
  assert.ok(!ux.includes('uxOpenMarketForm'));
  assert.ok(app.includes("moveToMainView('#communityLostFormCard', 'communityLostHub')"));
  assert.ok(app.includes("drawerTrigger?.click()"));
  assert.ok(html.includes('id="marketAddButton" type="button" class="btn-primary">انضم إلى سوق حبيش</button>'));
  assert.ok(!ux.includes("uxOpenMarketForm"));
  assert.match(experience,/const keys=\[[^\]]*'gallery'\]/);
  for (const action of ['jobs','artisan','health','education','driver','lost']) {
    assert.ok(experience.includes("'" + action + "'") || html.includes('data-community-action="' + action + '"'));
  }
  assert.match(app, /HubaishOpenHeritagePane/);
  for (const pane of ['library','history','places','districts']) assert.ok(app.includes("'" + pane + "'"));
});


test('memory studio stores saved cards as persistent IndexedDB blobs and restores a deletable memories shelf',async()=>{
  const memory=await read('www/memory-studio.js');
  assert.match(memory,/indexedDB\.open\(/);
  assert.match(memory,/createObjectStore\(['"]cards['"]/);
  assert.match(memory,/database\.transaction\(['"]cards['"],\s*['"]readwrite['"]\)/);
  assert.match(memory,/transaction\.objectStore\(['"]cards['"]\)\.put\(/);
  assert.match(memory,/objectStore\(['"]cards['"]\)\.getAll\(/);
  assert.match(memory,/transaction\.objectStore\(['"]cards['"]\)\.delete\(/);
  assert.match(memory,/ذكرياتي/);
  assert.match(memory,/لا توجد ذكريات محفوظة/);
  assert.match(memory,/range\.dir\s*=\s*['"]rtl['"]/);
  assert.match(memory,/saving/);
  assert.doesNotMatch(memory,/localStorage\.(?:setItem|getItem)\([^)]*(?:memory|ذكريات)/i);
  assert.doesNotMatch(memory,/dataUrl\.slice\(\s*0\s*,\s*120\s*\)/);
});

test('golden theme and empty-frame prompt remain legible in both preview and exported canvas',async()=>{
  const memory=await read('www/memory-studio.js');
  assert.match(memory,/\{name:'ذهبي ملكي',\s*base:'#(?:[0-9a-f]{6})',\s*mid:'#(?:[0-9a-f]{6})'/i);
  assert.match(memory,/hubaish-memory-empty-prompt/);
  assert.match(memory,/themeName/);
  assert.match(memory,/HubaishMemoryStudio/);
});

test('Himyar seasonal calendar is a single twelve-month source mounted below weather and cached offline',async()=>{
  const data=JSON.parse(await read('www/data/himyar-calendar.json'));
  const script=await read('www/weather-himyar.js');
  const html=await read('www/index.html');
  const sw=await read('www/sw.js');
  const css=await read('www/weather-himyar.css');
  assert.equal(data.months.length,12);
  assert.equal(data.months[11].name,'ذو الن / الآل');
  assert.ok(data.months.every(month => month.agriculture && month.climate && month.gregorianMonthNo === month.month));
  assert.equal(data.months[11].month,12);
  assert.match(script,/timeZone: 'Asia\/Aden'/);
  assert.match(script,/new Date\(date\.getTime\(\) \+ 3 \* 60 \* 60 \* 1000\)/);
  assert.match(script,/weather-himyar-widget/);
  assert.match(script,/عرض 12 شهراً/);
  assert.match(script,/إخفاء الأشهر/);
  assert.match(data.note,/إرشاد مساند للطقس وليس تطابقاً نقشياً قطعياً/);
  assert.match(html,/id="weather-himyar-widget"/);
  assert.match(html,/weather-himyar\.js/);
  assert.match(html,/weather-himyar\.css/);
  assert.match(sw,/weather-himyar\.js/);
  assert.match(sw,/himyar-calendar\.json/);
  assert.match(sw,/weather-himyar\.css/);
  assert.match(css,/\.weather-himyar-widget/);
});

test('memory photo picker rejects unsupported formats and files above the shared 10 MiB upload limit',async()=>{
  const memory=await read('www/memory-studio.js');
  assert.match(memory,/MAX_MEMORY_PHOTO_BYTES\s*=\s*10\s*\*\s*1024\s*\*\s*1024/);
  assert.match(memory,/image\/jpeg/);
  assert.match(memory,/image\/png/);
  assert.match(memory,/image\/webp/);
  assert.match(memory,/selected\.size\s*>\s*MAX_MEMORY_PHOTO_BYTES/);
  assert.match(memory,/accept\s*=\s*['"]image\/jpeg,image\/png,image\/webp['"]/);
});


test('heritage frame falls back to an object-URL Image when createImageBitmap cannot decode the selected Android file', async () => {
  const frame = await read('www/heritage-frame.js');
  const start = frame.indexOf('async function loadImage(file){');
  const end = frame.indexOf('\n  function drawFrame', start);
  assert.ok(start >= 0 && end > start, 'loadImage must remain a bounded helper');
  const loader = frame.slice(start, end);
  assert.match(loader, /try\s*\{\s*return await createImageBitmap\(file(?:,\s*\{imageOrientation:'from-image'\})?\)/);
  assert.match(loader, /catch\s*\{[\s\S]*?const url=URL\.createObjectURL\(file\)/);
  assert.match(loader, /const image=new Image\(\)/);
  assert.match(loader, /image\.onload=resolve/);
  assert.match(loader, /finally\{URL\.revokeObjectURL\(url\)\}/);
});


test('Android heritage frame export saves a PNG through the native Downloads bridge before opening the share chooser', async () => {
  const frame = await read('www/heritage-frame.js');
  const bridge = await read('scripts/patch-android-config.py');
  const start = frame.indexOf("share.addEventListener('click'");
  const end = frame.indexOf("form.addEventListener('hubaish:upload-progress'", start);
  assert.ok(start >= 0 && end > start);
  const handler = frame.slice(start, end);
  assert.match(handler, /window\.HubaishNativeFiles/);
  assert.match(handler, /canvas\.toDataURL\('image\/png'\)/);
  assert.match(handler, /nativeFiles\.savePoster\(nativeName,pngDataUrl\)/);
  assert.match(handler, /nativeFiles\.sharePoster\(nativeName,pngDataUrl/);
  assert.match(handler, /Downloads\/Hubaish Guide/);
  assert.ok(handler.indexOf('nativeFiles.savePoster') < handler.indexOf('navigator.share'));
  assert.match(bridge, /download_bridge_source = r\"\"\"__PACKAGE__/);
  assert.match(bridge, /MediaStore\.Downloads\.EXTERNAL_CONTENT_URI/);
  assert.match(bridge, /Environment\.DIRECTORY_DOWNLOADS\s*\+\s*"\/Hubaish Guide"/);
  assert.match(bridge, /public synchronized String savePoster\(/);
  assert.match(bridge, /public synchronized String sharePoster\(/);
});

test('visitor photo data URLs decode locally into a Blob without fetching a data URL', async () => {
  const cms = await read('www/github-cms.js');
  assert.match(cms, /function dataUrlToBlob\(value\)/);
  assert.match(cms, /const match=\/\^data:/);
  assert.match(cms, /const binary=atob\(match\[2\]\)/);
  assert.match(cms, /const bytes=new Uint8Array\(binary\.length\)/);
  assert.match(cms, /new Blob\(\[bytes\],\{type:match\[1\]\}\)/);
  assert.match(cms, /const blob=dataUrlToBlob\(payload\.attachment\.dataUrl\)/);
  assert.doesNotMatch(cms, /fetch\(payload\.attachment\.dataUrl\)/);

  const start = cms.indexOf('function dataUrlToBlob(value){');
  const end = cms.indexOf('\n  let documentData=', start);
  assert.ok(start >= 0 && end > start, 'the local data URL decoder must remain a bounded helper');
  const decode = runInNewContext(cms.slice(start, end) + '\ndataUrlToBlob', {
    atob: globalThis.atob,
    Blob: globalThis.Blob,
    Uint8Array,
    Error,
    String
  });
  const blob = decode('data:image/webp;base64,AAECAwQ=');
  assert.equal(blob.type, 'image/webp');
  assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())], [0, 1, 2, 3, 4]);
  assert.throws(() => decode('not-a-data-url'), /تعذر قراءة ملف الصورة المجهز/);
});

test('memory studio hands off the final framed WebP without reframing and isolates an existing contribution draft', async () => {
  const memory = await read('www/memory-studio.js');
  const frame = await read('www/heritage-frame.js');
  const formFix = await read('www/contribution-form-fix.js');
  const reviewStart = memory.indexOf('async function review()');
  const reviewEnd = memory.indexOf('\n  function create()', reviewStart);
  assert.ok(reviewStart >= 0 && reviewEnd > reviewStart);
  const review = memory.slice(reviewStart, reviewEnd);
  assert.match(memory, /async function fileForReview\(/);
  assert.match(memory, /image\/webp/);
  assert.match(memory, /MAX_MEMORY_PHOTO_BYTES/);
  assert.match(review, /await fileForReview\(\)/);
  assert.match(review, /photographer/);
  assert.match(review, /field\('quote'\)/);
  assert.match(review, /beginMemoryHandoff/);
  assert.match(review, /publishConsent[\s\S]*checked=false/);
  assert.doesNotMatch(review, /transfer\.items\.add\(file\)/);
  assert.match(frame, /memoryFrameTransferred/);
  assert.match(frame, /return Promise\.resolve\(selected\)/);
  assert.match(formFix, /beginMemoryHandoff/);
  assert.match(formFix, /photo-contribution-memory-staging/);
  assert.ok(formFix.includes('cancel: async () =>') && formFix.includes('form.reset();'));
  assert.ok(formFix.includes('const resetDraftKey = activeDraftKey'));
  assert.ok(formFix.includes('removeDraft(resetDraftKey)'));
});

test("direct HTTPS video previews remain permitted by the page media-src policy",async()=>{
  const html=await read("www/index.html");
  const match=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
  assert.ok(match,"Content Security Policy meta tag is present");
  assert.match(match[1],/media-src 'self' blob: https:/);
  assert.match(match[1],/script-src 'self' https:\/\/cdn\.jsdelivr\.net https:\/\/accounts\.google\.com/);
  assert.match(match[1],/img-src 'self' data: blob: https:\/\/hubaish-cms\.baraagpt6\.workers\.dev https:\/\/\*\.workers\.dev/);
});


test("the gallery requests a fresh live snapshot when opened instead of trusting the 15-minute local cache",async()=>{
  const cms=await read('www/github-cms.js');
  const gallery=await read('www/gallery.js');
  const knowledge=await read('www/knowledge.js');
  assert.match(cms,/const LIVE_FEED_TTL=30000/);
  assert.match(cms,/async function publicFetch\(forceFresh=false\)/);
  assert.match(cms,/async function sync\(silent,forceFresh=false\)/);
  assert.match(cms,/publicFetch\(forceFresh\)/);
  assert.match(gallery,/function open\(\)\{[\s\S]*?refreshGallery\(\{automatic:true\}\)/);
  assert.match(gallery,/const ok=await sync\(true,true\)/);
  assert.match(knowledge,/result\?\.message_en/);
  assert.match(knowledge,/result\?\.description_en/);
  assert.match(knowledge,/window\.showToast\?\.\(confirmation\)/);
});


test('gallery refresh avoids the non-allowed Cache-Control request header and remains no-store', async () => {
  const cms = await read('www/github-cms.js');
  const fetchFresh = cms.slice(cms.indexOf('async function fetchPublicFresh'), cms.indexOf('async function publicFetch'));
  assert.match(fetchFresh, /cache:\s*'no-store'/);
  assert.doesNotMatch(fetchFresh, /['"]Cache-Control['"]\s*:/);
});

test('all gallery photos and videos use the branded lightbox with safe-area close and Android back', async () => {
  const gallery = await read('www/gallery.js');
  const styles = await read('www/styles.css');
  const cardClick = gallery.slice(gallery.indexOf('button.addEventListener'), gallery.indexOf('});grid.append(button)'));
  assert.doesNotMatch(cardClick, /GLightbox/);
  assert.match(cardClick, /openAt\(i\)/);
  assert.match(gallery, /history\.pushState/);
  assert.match(gallery, /popstate/);
  assert.match(gallery, /history\.back\(\)/);
  assert.match(gallery, /image_date|created_at|submitted_at/);
  assert.match(styles, /safe-area-inset-top/);
  assert.match(styles, /\.heritage-lightbox-close\{position:relative;z-index:10010/);
  assert.match(styles, /min-width:48px/);
  assert.match(styles, /gallery-lightbox-open[^}]*overflow:\s*hidden/s);
  assert.match(styles, /\.heritage-lightbox-info\{min-height:0;max-height:[^}]*overflow-y:auto/s);
});

test('moderator photo review and published media use branded confirmations and D1-backed delete controls', async () => {
  const cms = await read('www/github-cms.js');
  const html = await read('www/index.html');
  const worker = await read('cloudflare-worker/worker.js');
  assert.match(cms, /HubaishConfirmAction/);
  const mediaReview=cms.slice(cms.indexOf('async function loadVisitorMedia'),cms.indexOf('async function loadPublishedVisitorMedia'));
  assert.doesNotMatch(mediaReview, /window\.confirm\(/);
  assert.match(html, /id="cloudPublishedMediaPanel"/);
  assert.match(html, /id="cloudPublishedMediaRefresh"/);
  assert.match(html, /id="cloudPublishedMediaList"/);
  assert.match(cms, /\/admin\/gallery-media/);
  assert.match(worker, /visitor_media_tombstones/);
  assert.match(worker, /DELETE\s+FROM\s+visitor_media_submissions|UPDATE\s+visitor_media_submissions/);
  assert.match(worker, /visitorMediaTombstone|gallery_item_id/);
});

test('memory frame requires a real owner and photographer before moving the framed image to review', async () => {
  const memory = await read('www/memory-studio.js');
  const knowledge = await read('www/knowledge.js');
  const review = memory.slice(memory.indexOf('async function review()'), memory.indexOf('\n  function create()', memory.indexOf('async function review()')));
  assert.match(review, /isMeaningfulPersonName\(owner\)/);
  assert.match(review, /isMeaningfulPersonName\(photographer\)/);
  assert.doesNotMatch(review, /owner\s*\|\|\s*photographer/);
  assert.match(knowledge, /isMeaningfulPersonName/);
});

test('legacy gallery uploader separates owner and photographer and shows server confirmation only in the sender form', async () => {
  const legacy = await read('www/upgrade-400.js');
  assert.match(legacy, /galleryPhotoOwner/);
  assert.match(legacy, /galleryPhotoPhotographer/);
  assert.match(legacy, /name:ownerName/);
  assert.match(legacy, /photographer:photographerName/);
  assert.match(legacy, /isMeaningfulPersonName\(ownerName\)/);
  assert.match(legacy, /isMeaningfulPersonName\(photographerName\)/);
  assert.match(legacy, /window\.HubaishCloud\?\.submitVisitorMedia/);
  assert.match(legacy, /window\.HubaishCloud\?\.submitVisitorVideo/);
  assert.match(legacy, /result\.message_en/);
  assert.match(legacy, /result\.description_en/);
  assert.match(legacy, /status\.textContent=\[message,description\]/);
  assert.doesNotMatch(legacy, /window\.HubaishCloud\?\.recordPublishedUpdate|broadcastConfirmation/);
});

test('gallery Playwright fixture isolates its QA photo and video from preserved visitor media', async () => {
  const audit = await read('scripts/audit-runtime.mjs');
  assert.ok(audit.includes("!/^visitor-(?:photo|video)-/i.test(String(row?.id || ''))"));
  assert.ok(audit.includes("id: 'runtime-gallery-photo-test'"));
  assert.ok(audit.includes("id: 'runtime-gallery-video-test'"));
});
