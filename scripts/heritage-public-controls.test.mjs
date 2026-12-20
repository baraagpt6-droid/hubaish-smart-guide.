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

test("unverified family, archive and honor records are omitted from public source data", () => {
  assert.equal(heritage.families.length, 0);
  assert.equal(heritage.archives.length, 0);
  assert.ok(heritage.honorRoll.every(row => row.status !== "contribution_confirmation_required"));
  assert.ok(heritage.people.every(row => String(row.source || row.source_text || "").trim()));

  assert.ok(knowledge.includes("HIDDEN_PUBLIC_STATUS"));
  assert.ok(knowledge.includes("scrubHiddenPublicData"));
  assert.match(library, /function isPubliclyApprovedRecord\s*\(/);
  assert.match(library, /isPubliclyApprovedRecord\(record,\s*key\)/);
});

test("heritage and library retain attribution guidance and the shared correction/rights-report action", () => {
  for (const source of [knowledge, library]) assert.ok(source.includes("منهج التوثيق"));
  assert.match(lifeTools, /async function reportRecord\(type,id\)/);
  assert.match(lifeTools, /window\.HubaishLifeTools = \{[^}]*reportRecord/);
  assert.match(lifeTools, /intro\.textContent=userTarget\?[\s\S]*:heritageTarget\?/);
  assert.equal(appAssets, app);
});

test("same-title school and heritage records retain their distinct public identities", () => {
  const school = heritage.schools.find(row => row.id === "al-zawahi-school");
  const landmark = live.landmarks.find(row => row.id === "zawahi-islamic-school");
  assert.ok(school, "the school record must exist in the base collection");
  assert.ok(landmark, "the related heritage landmark must exist in live data");
  assert.equal(school.title, "مدرسة الزواحي");
  assert.equal(landmark.title_ar, "مدرسة الزواحي");
  assert.match(knowledge, /norm\(row\.title_ar\|\|row\.title\)\+'\|'\+row\.category/);
  assert.match(knowledge, /function getRecord\(id\)\{return allRecords\(\)\.find\(x=>x\.id===String\(id\)\)\|\|null;\}/);
});

test("verified fort smart intent matches Arabic and English titles and both published status values", () => {
  const wuhazaBase = heritage.landmarkRecords.find(row => row.id === "wuhaza-fortress");
  const wuhazaLive = live.landmarks.find(row => row.id === "wuhaza-fortress");
  assert.equal(wuhazaBase.status, "documented_reference");
  assert.equal(wuhazaLive.status, "documented");
  assert.equal(wuhazaBase.cuzla, "شباع");
  assert.match(app, /item\.title,item\.title_ar,item\.title_en,item\.kind,item\.category/);
  assert.match(app, /\['documented_reference','documented'\]\.includes\(String\(item\.status\|\|''\)\.toLowerCase\(\)\)/);
  assert.ok(app.includes('const title=String(item.title_ar||item.title||\'\')'));
});

test("visitor photo credits never expose Photo: undefined or the removed family surname", () => {
  assert.doesNotMatch(JSON.stringify(live), /النهمي/);
  assert.equal(live.landmarks.filter(row => row.image_credit === "Photo: undefined").length, 0);
  assert.ok(gallery.includes("photo:\\s*undefined"));
  assert.ok(gallery.includes("t().unknown"));
});

test("coffee terraces cover is explicitly labeled as an illustrative image", () => {
  assert.match(library, /id:\s*'coffee-terraces'[\s\S]*?credit:\s*'صورة توضيحية[^']*'/);
});

test("all 23 source-year labels use the shorter wording", () => {
  const raw = read("www/data/live-content.json");
  assert.equal(raw.split("سنة النشر الأصلية غير مثبتة في التقرير المتاح").length - 1, 0);
  assert.equal(raw.split("سنة النشر غير محددة").length - 1, 23);
});
