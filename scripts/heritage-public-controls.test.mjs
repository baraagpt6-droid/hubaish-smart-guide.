import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(path, "utf8");
const heritage = JSON.parse(read("www/data/heritage-knowledge.json"));
const live = JSON.parse(read("www/data/live-content.json"));
const knowledge = read("www/knowledge.js");
const library = read("www/library.js");
const gallery = read("www/gallery.js");
const lifeTools = read("www/life-tools.js");
const app = read("www/app.js");
const appAssets = read("www/assets/app.js");

test("Ameen al-Nahmi is removed from every public heritage collection", () => {
  const serialized = JSON.stringify(heritage);
  assert.doesNotMatch(serialized, /أمين\s+النهمي|amin-al-nahmi-community-reference/i);
  assert.ok(!heritage.people.some(row => row.name === "أ. أمين النهمي"));
  assert.ok(!heritage.honorRoll.some(row => row.name === "أ. أمين النهمي"));
});

test("unverified family, archive and honor records remain stored but are filtered from public lists", () => {
  assert.equal(heritage.families.length, 5);
  assert.ok(heritage.families.every(row => row.status === "family_record_required"));
  assert.equal(heritage.archives.length, 4);
  assert.equal(heritage.archives.filter(row => /^unverified_pending_original/.test(row.status)).length, 3);
  assert.ok(heritage.archives.every(row => !["approved", "verified", "documented", "original_verified", "documented_original", "archive_verified", "approved_community"].includes(row.status)));
  assert.equal(heritage.honorRoll.filter(row => row.status === "contribution_confirmation_required").length, 4);

  assert.match(knowledge, /function isPubliclyApprovedRecord\s*\(/);
  assert.match(knowledge, /data\.families\.filter\(x\s*=>\s*isPubliclyApprovedRecord\(x,\s*'families'\)\)/);
  assert.match(knowledge, /data\.archives\.filter\(x\s*=>\s*isPubliclyApprovedRecord\(x,\s*'archives'\)\)/);
  assert.match(knowledge, /data\.honorRoll\.filter\(x\s*=>\s*isPubliclyApprovedRecord\(x,\s*'honorRoll'\)\)/);
  assert.match(knowledge, /const publicRecords = \(data\[group\] \|\| \[\]\)\.filter/);
  assert.match(library, /function isPubliclyApprovedRecord\s*\(/);
  assert.match(library, /isPubliclyApprovedRecord\(record,\s*key\)/);
});

test("heritage records and library provide correction and rights-report actions with attribution guidance", () => {
  for (const source of [knowledge, library]) {
    assert.ok(source.includes("طلب تصحيح أو بلاغ حقوق"));
    assert.ok(source.includes("منهج التوثيق"));
    assert.ok(source.includes("نسبة المعلومات"));
  }
  assert.match(knowledge, /HubaishLifeTools\?\.reportRecord/);
  assert.match(library, /HubaishLifeTools\?\.reportRecord/);
  assert.ok(app.includes("طلب تصحيح أو بلاغ حقوق"));
  assert.ok(app.includes("منهج التوثيق"));
  assert.ok(app.includes("نسبة المعلومات"));
  assert.ok(app.includes("reportRecord('landmark'"));
  assert.equal(appAssets, app);
  assert.ok(lifeTools.includes("اشرح طلب التصحيح أو بلاغ حقوق الملكية"));
});

test("visitor photo credits never expose Photo: undefined or the removed family surname", () => {
  assert.doesNotMatch(JSON.stringify(live), /النهمي/);
  assert.equal(live.landmarks.filter(row => row.image_credit === "Photo: undefined").length, 0);
  assert.ok(gallery.includes("photo:\\s*undefined"));
  assert.ok(gallery.includes("t().unknown"));
});

test("coffee terraces cover is explicitly labeled as an illustrative image", () => {
  assert.match(library, /id:\s*'coffee-terraces'[\s\S]*?credit:\s*'صورة توضيحية'/);
});

test("all 23 source-year labels use the shorter wording", () => {
  const raw = read("www/data/live-content.json");
  assert.equal(raw.split("سنة النشر الأصلية غير مثبتة في التقرير المتاح").length - 1, 0);
  assert.equal(raw.split("سنة النشر غير محددة").length - 1, 23);
});
