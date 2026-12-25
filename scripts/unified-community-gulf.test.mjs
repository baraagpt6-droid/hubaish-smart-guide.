import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("unified portal exposes the six required sections and safe DOM-only rendering", async () => {
  const client=await read("www/assets/unified-community-gulf.js");
  for(const feature of ["fazaa","harvest","career","certificate","traders","creators"])assert.ok(client.includes(feature));
  assert.match(client,/createElement/);
  assert.doesNotMatch(client,/\.innerHTML\s*=/);
  assert.match(client,/escapeHTML\s*=\s*value/);
  assert.match(client,/const safe\s*=/);
  assert.match(client,/website/);
  assert.match(client,/Cooldown|postTimes|انتظر قليلاً/);
  const submission=client.slice(client.indexOf("async function bindRecordForm"),client.indexOf("function fileToDataUrl"));
  assert.ok(submission.indexOf("waitForForm(form)")<submission.indexOf("const data=new FormData(form);"));
  assert.match(client,/remaining\.push\(\.\.\.items\.slice\(items\.indexOf\(item\)\)\)/);
});
test("Gulf career countries, English speech, ready-to-work WhatsApp and legal notice are present", async () => {
  const client=await read("www/assets/unified-community-gulf.js");
  for(const code of ["SA","AE","QA","KW","OM","BH"])assert.ok(client.includes("code:'"+code+"'"));
  assert.match(client,/SpeechSynthesisUtterance/);
  assert.match(client,/Could you repeat that, please/);
  assert.match(client,/legalConsent/);
  assert.match(client,/sendOfficial\(message,0\)/);
  assert.match(client,/sendOfficial\(message,1\)/);
  assert.match(client,/sendOfficial\(sponsorMessage,1\)/);
});
test("certificate issuance is connected to a five-question practical assessment and print output", async () => {
  const client=await read("www/assets/unified-community-gulf.js");
  const worker=await read("cloudflare-worker/gulf-community.js");
  assert.match(client,/QUIZ/);assert.match(client,/ug-certificate-output/);assert.match(client,/window\.print/);
  assert.match(client,/\/public\/gulf-certificates/);
  assert.match(worker,/QUIZ_ANSWERS = \[1,0,0,1,1\]/);
  assert.match(worker,/score<4/);
  assert.match(worker,/HB-CERT-/);
});
test("public submissions use compressed WebP, offline outbox, server routes and moderation queues", async () => {
  const client=await read("www/assets/unified-community-gulf.js");
  const worker=await read("cloudflare-worker/gulf-community.js");
  assert.match(client,/HubaishImageCompressor\?\.waitForForm/);
  assert.match(client,/image\/webp/);
  assert.match(client,/hb_unified_gulf_outbox_v1/);
  assert.match(client,/addEventListener\('online',flushQueue\)/);
  assert.match(client,/error\.status===404/);
  assert.match(client,/\/public\/gulf-community/);
  assert.match(client,/\/admin\/gulf-community/);
  assert.match(worker,/body\.website/);
  assert.match(worker,/body\.rightsConsent!==true/);
  assert.match(worker,/pending/);
  assert.match(worker,/status==="approved"/);
});
test("D1 schema adds moderated records and certificates while retaining KV fallback", async () => {
  const schema=await read("cloudflare-worker/schema.sql");
  const worker=await read("cloudflare-worker/gulf-community.js");
  for(const table of ["gulf_records","gulf_certificates"])assert.match(schema,new RegExp("CREATE TABLE IF NOT EXISTS "+table));
  assert.match(worker,/gulf-record:/);assert.match(worker,/gulf-certificate:/);
  assert.match(worker,/ON CONFLICT\(id\) DO NOTHING/);
  assert.match(worker,/status==="approved"/);
});
test("official support numbers are not prefixed by personal names and stay separate official contact channels", async () => {
  const client=await read("www/assets/unified-community-gulf.js");
  assert.match(client,/digits:'905365648731'/);
  assert.match(client,/digits:'60183762776'/);
  assert.doesNotMatch(client,/Baraa[\s\S]{0,20}905365648731|Alnahi[\s\S]{0,20}60183762776/i);
});

test("Gulf portal distinguishes loading, empty and failed fetch states and offers retry", async () => {
  const client = await read("www/assets/unified-community-gulf.js");
  const css = await read("www/assets/unified-community-gulf.css");
  const refresh = client.slice(client.indexOf("async function refreshRecords"), client.indexOf("function renderRecords"));
  const renderEmpty = client.slice(client.indexOf("function renderRecords"), client.indexOf("function bindAdminReview"));
  assert.match(refresh, /ug-loading/);
  assert.match(refresh, /ug-error/);
  assert.match(refresh, /إعادة المحاولة/);
  assert.match(renderEmpty, /ug-empty/);
  assert.match(css, /\.ug-loading/);
  assert.match(css, /\.ug-error/);
  assert.match(css, /\.ug-load-error/);
});

test("Gulf portal heading uses the corrected visible Arabic منظومة الخليج label", async () => {
  const client = await read("www/assets/unified-community-gulf.js");
  assert.match(client, /منظومة الخليج — مجتمع حبيش والمسار المهني/);
  assert.doesNotMatch(client, /منظومة الخلج/);
});

test("admin queue failures use a distinct high-contrast state while empty results remain neutral", async () => {
  const admin = await read("www/assets/admin-command-center.js");
  const css = await read("www/assets/smart-systems.css");
  const styles = await read("www/styles.css");
  assert.match(admin, /smart-admin-queue-error/);
  assert.match(admin, /إعادة المحاولة/);
  assert.match(css, /\.smart-admin-queue-error/);
  assert.match(styles, /\.smart-admin-stat-card small\{[^}]*color:var\(--sub\)!important/);
  assert.match(styles, /\.smart-admin-diagnostic-row\{color:var\(--sub\)!important/);
});


test("unified portal uses inline SVG icons and retains country flags", async () => {
  const client = await read("www/assets/unified-community-gulf.js");
  const html = await read("www/index.html");
  assert.match(client, /stroke-width','1\.8'/);
  assert.match(client, /stroke','currentColor'/);
  assert.match(client, /\['fazaa','droplet'/);
  assert.match(client, /\['harvest','sprout'/);
  assert.match(client, /\['certificate','certificate'/);
  assert.doesNotMatch(client.slice(client.indexOf('const specs=['), client.indexOf('specs.forEach')), /\p{Extended_Pictographic}/u);
  assert.doesNotMatch(html, /⭐|📲|🖨️|💧|🌱|🚀|🎓|🏪|🏅/u);
  assert.match(client, /svgIcon\('verified'\)/);
});

test("public contribution forms are content-first two-step modal wizards with local autofill", async () => {
  const wizard = await read("www/assets/ux-compact.js");
  const portal = await read("www/assets/unified-community-gulf.js");
  for (const form of ["ug-fazaa-form","ug-harvest-form","ug-trader-form","ug-creator-form"]) assert.ok(wizard.includes(form));
  for (const button of ["+ أضف بلاغاً","+ أضف منتجك أو عرضك","+ أضف محلك أو عرضك","+ أضف عملاً أو ملفاً"]) assert.ok(wizard.includes(button));
  assert.match(wizard, /ug-modal-backdrop/);
  assert.match(wizard, /ug-wizard-progress/);
  assert.match(wizard, /ug-category-chips/);
  assert.match(wizard, /ug-district-chips/);
  assert.match(wizard, /ug-template-chips/);
  assert.match(wizard, /hb_unified_gulf_profile_v1/);
  assert.match(wizard, /localStorage\.removeItem\(PROFILE_KEY\)/);
  assert.match(wizard, /contactWhatsapp/);
  assert.match(portal, /form\.dispatchEvent\(new Event\('ug:submitted'\)\)/);
  assert.match(portal, /\/public\/gulf-community/);
  assert.match(portal, /\/api\/gulf-community\?kind=all/);
});

test("career assessment shows one question card at a time while scoring remains on the Worker", async () => {
  const wizard = await read("www/assets/ux-compact.js");
  const client = await read("www/assets/unified-community-gulf.js");
  const worker = await read("cloudflare-worker/gulf-community.js");
  assert.match(wizard, /installQuizCards/);
  assert.match(wizard, /ug-quiz-card/);
  assert.match(wizard, /السؤال/);
  assert.match(client, /\/public\/gulf-certificates/);
  assert.match(worker, /QUIZ_ANSWERS = \[1,0,0,1,1\]/);
  assert.match(worker, /score<4/);
  assert.match(client, /is-issued/);
});

test("compact home preserves existing service hooks and provides horizontal content rails", async () => {
  const compact = await read("www/assets/ux-compact.js");
  const css = await read("www/assets/ux-compact.css");
  const html = await read("www/index.html");
  assert.match(compact, /home-daily-tools/);
  assert.match(compact, /community-weather/);
  assert.match(compact, /community-rates/);
  assert.match(compact, /prayer-card/);
  assert.match(compact, /exchange-card/);
  assert.match(compact, /home-discover-rail/);
  assert.match(compact, /home-swipe-rail/);
  assert.match(css, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)!important/);
  assert.match(html, /application-version-code" content="445"/);
});

test("all ten existing D1 application tables remain intact", async () => {
  const schema = await read("cloudflare-worker/schema.sql");
  for (const table of ["listings","jobs","contributions","alerts","verified_entities","push_subscriptions","submission_limits","submission_cooldowns","gulf_records","gulf_certificates"]) {
    assert.match(schema, new RegExp("CREATE TABLE IF NOT EXISTS " + table));
  }
});


test("contribution form source contains real line breaks rather than escaped newline tokens", async () => {
  const client = await read("www/assets/unified-community-gulf.js");
  assert.doesNotMatch(client, /\\n\s+nodeField\(form/);
  assert.match(client, /nodeField\(form,'اسمك للتواصل'[\s\S]*?nodeField\(form,'العنوان'/);
});


test("weather, pinned, verified and service/admin shortcut icons use inline SVG without emoji", async () => {
  const community = await read("www/community.js");
  const smartHub = await read("www/smart-win-win-hub.js");
  const ux = await read("www/ux-polish.js");
  assert.match(community, /weatherIcon\(weather\[1\]\)/);
  assert.match(community, /community-verified-icon/);
  assert.doesNotMatch(community, /\p{Extended_Pictographic}/u);
  assert.match(smartHub, /wwh-pin-icon/);
  assert.doesNotMatch(smartHub, /⭐|\p{Extended_Pictographic}/u);
  assert.match(ux, /UX_ICON_PATHS/);
  assert.match(ux, /iconNode\(item\.icon\)/);
  assert.doesNotMatch(ux, /⚒|⚙|↗|⚑/u);
  assert.equal(ux, await read("www/assets/ux-polish.js"));
  assert.equal(smartHub, await read("www/assets/smart-win-win-hub.js"));
});