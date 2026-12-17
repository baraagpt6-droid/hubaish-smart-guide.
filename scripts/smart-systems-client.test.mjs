import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = path => readFile(new URL("../" + path, import.meta.url), "utf8");

test("WebP image compression preserves aspect ratio, caps dimensions and previews real savings", async () => {
  const source = await read("www/assets/image-compressor.js");
  assert.match(source,/MAX_EDGE\s*=\s*1280/);
  assert.match(source,/QUALITY\s*=\s*0\.78/);
  assert.match(source,/canvas\.toBlob[\s\S]{0,180}image\/webp/);
  assert.match(source,/Math\.min\(1,\s*MAX_EDGE\s*\/\s*Math\.max\(width,\s*height\)\)/);
  assert.match(source,/new DataTransfer\(\)/);
  assert.match(source,/hubaish:image-compressed/);
  assert.match(source,/image-compression-preview/);
  assert.match(source,/waitForForm/);
  const knowledge=await read("www/knowledge.js");
  assert.match(knowledge,/await window\.HubaishImageCompressor\?\.waitForForm/);
  assert.match(source,/file\.compression\.savedPercent/);
});

test("browser push permission is not requested when the bell opens", async () => {
  const notifications = await read("www/notifications.js");
  const smart = await read("www/assets/smart-systems.js");
  const serviceWorker = await read("www/sw.js");
  const bell = notifications.match(/\$\('updatesBell'\)[\s\S]{0,220}/);
  assert.ok(bell);
  assert.doesNotMatch(bell[0],/requestPermission/);
  assert.match(notifications,/notificationsPermissionBtn[\s\S]{0,120}requestPermission/);
  assert.equal((notifications.match(/HUBAISH_PUSH_ALERT_OPEN/g)||[]).length,1);
  assert.match(notifications,/HUBAISH_PUSH_ALERT_OPEN/);
  assert.match(smart,/new URLSearchParams\(window\.location\.hash\.slice\(1\)\)/);
  assert.match(smart,/subscribePush/);
  assert.match(serviceWorker,/addEventListener\('push'/);
  assert.match(serviceWorker,/showNotification/);
  assert.match(serviceWorker,/addEventListener\('notificationclick'/);
});

test("manual notification refresh bypasses the shared API cache", async () => {
  const notifications = await read("www/notifications.js");
  const apiClient = await read("www/api-client.js");
  assert.ok(notifications.includes("async function refresh(forceRefresh = false)"));
  assert.ok(notifications.includes("forceRefresh:forceRefresh===true"));
  assert.ok(notifications.includes("await refresh(true)"));
  assert.ok(apiClient.includes("options.forceRefresh === true || options.cache === 'reload'"));
});

test("live alert feed includes all categories, unread counter and admin publishing", async () => {
  const client=await read("www/assets/smart-systems.js");
  const worker=await read("cloudflare-worker/smart-systems.js");
  const html=await read("www/index.html");
  for(const category of ["emergency","health","fx","community"]){assert.ok(client.includes(category));assert.ok(worker.includes(category))}
  assert.match(client,/\/api\/alerts/);assert.match(client,/\/admin\/alerts/);
  assert.match(worker,/path===\"\/admin\/alerts\"/);
  assert.match(client,/smartAlertsUnreadCount/);
  assert.match(html,/id="smartAdminAlertForm"/);
});

test("verified badges and filters target marketplace and services", async () => {
  const client=await read("www/assets/smart-systems.js");
  const worker=await read("cloudflare-worker/smart-systems.js");
  const market=await read("www/market.js");
  const services=await read("www/services.js");
  assert.match(client,/smart-verified-gold/);assert.match(client,/الموثّقون فقط/);
  assert.match(client,/if\(kind==='market'\|\|!root/);
  assert.match(client,/hubaish:market-verified-filter-change/);
  assert.match(market,/hubaish:market-verified-filter-change/);
  assert.match(market,/data-market-verified/);
  assert.match(client,/\/api\/verified/);assert.match(client,/\/admin\/verified/);
  assert.match(client,/#knowledgePublicPlacesList \[data-knowledge-id\]/);
  assert.match(worker,/"service","heritage"\]/);
  assert.match(worker,/VERIFIED_TYPES\.has\(verifiedType\)/);
  assert.match(market,/dataset\.marketId/);assert.match(services,/dataset\.serviceId/);
});

test("heritage contribution modal includes context, honeypot, offline queue and WhatsApp", async () => {
  const client=await read("www/assets/smart-systems.js");
  const worker=await read("cloudflare-worker/smart-systems.js");
  assert.match(client,/smartHeritageContributionModal/);
  assert.match(client,/uzlahChoice/);
  assert.match(client,/hb_contributions_queue/);
  assert.match(client,/data-smart-whatsapp/);
  assert.match(client,/HubaishAdminContact\?\.open/);
  assert.match(client,/data-smart-community-open/);
  assert.match(worker,/body\.website/);
  assert.match(worker,/\/api\/contributions/);
  assert.match(worker,/\/admin\/contributions/);
});

test("queued contributions reuse the client ID so retries are idempotent", async () => {
  const client=await read("www/assets/smart-systems.js");
  const worker=await read("cloudflare-worker/smart-systems.js");
  assert.match(client,/id:crypto\.randomUUID\(\)/);
  assert.match(worker,/body\.id/);
  assert.match(worker,/ON CONFLICT\(id\) DO NOTHING/);
});

test("web cache advances to v47 for the 1.0.419 / 437 live daily utility panel routing", async () => {
  const sw=await read("www/sw.js"),html=await read("www/index.html");
  const workflow=await read(".github/workflows/build-and-deploy.yml");
  assert.match(sw,/hubaish-guide-v1\.0\.419-437-pages-social-directory-qr-v59/);
  assert.match(sw,/assets\/unified-community-gulf\.js/);
  assert.match(html,/data-build="437"/);assert.match(html,/data-version-name="1\.0\.419"/);
  assert.match(workflow,/build-android:[\s\S]{0,180}contains\(github\.event\.head_commit\.message \|\| '', '\[pages-only\]'\)/);
});