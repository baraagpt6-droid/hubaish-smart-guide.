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