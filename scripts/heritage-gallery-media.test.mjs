import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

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
  assert.match(formFix, /image\/\*/);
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

test('video upload exposes XMLHttpRequest progress and a 20 MiB R2 path', async () => {
  const cms = await read('www/github-cms.js');
  const knowledge = await read('www/knowledge.js');
  const worker = await read('cloudflare-worker/worker.js');
  const wrangler = await read('cloudflare-worker/wrangler.toml');
  assert.match(cms, /submitVisitorVideo/);
  assert.match(cms, /XMLHttpRequest/);
  assert.match(cms, /xhr\.upload/);
  assert.match(cms, /onProgress/);
  assert.match(knowledge, /submitVisitorVideo/);
  assert.match(knowledge, /20\s*\*\s*1024\s*\*\s*1024/);
  assert.match(worker, /MEDIA_BUCKET/);
  assert.match(worker, /multipart\/form-data/);
  assert.match(worker, /visitor-media\//);
  assert.match(worker, /20\s*\*\s*1024\s*\*\s*1024/);
  assert.match(worker, /attachment\.storage\s*===?\s*["']r2["']/);
  assert.match(wrangler, /binding\s*=\s*["']MEDIA_BUCKET["']/);
});

test('approved gallery cards and admin review show photographer and village credit for images and videos', async () => {
  const gallery = await read('www/gallery.js');
  const cms = await read('www/github-cms.js');
  const worker = await read('cloudflare-worker/worker.js');
  assert.match(gallery, /photographer/);
  assert.match(gallery, /image_photographer/);
  assert.doesNotMatch(gallery, /📍/);
  assert.match(gallery, /العزلة:/);
  assert.match(cms, /item\.photographer/);
  assert.match(cms, /item\.location/);
  assert.match(worker, /submission\.photographer/);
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

test('gallery Playwright fixture isolates its QA photo and video from preserved visitor media', async () => {
  const audit = await read('scripts/audit-runtime.mjs');
  assert.ok(audit.includes("!/^visitor-(?:photo|video)-/i.test(String(row?.id || ''))"));
  assert.ok(audit.includes("id: 'runtime-gallery-photo-test'"));
  assert.ok(audit.includes("id: 'runtime-gallery-video-test'"));
});
