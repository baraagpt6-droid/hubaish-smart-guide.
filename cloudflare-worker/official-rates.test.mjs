import test from "node:test";
import assert from "node:assert/strict";
import { parseOfficialCentralBankReport, officialRateSnapshotStatus, buildPublicDailyRates } from "./official-rates.js";

const report = `
<html><body>
<h3>THE OFFICIAL EXCHANGE RATES AGAINST YER 10/12/2026.</h3>
<table><tr><th>Currency Code</th><th>Bid</th><th>ASK</th></tr>
<tr><td>USD</td><td>250.5</td><td>250</td></tr>
<tr><td>Euro</td><td>272.0681</td><td>271.525</td></tr>
<tr><td>SAR</td><td>66.76439</td><td>66.63113</td></tr>
</table></body></html>`;

test("parses a dated official report and preserves bid/ask values", () => {
  const snapshot = parseOfficialCentralBankReport(report, "2026-12-10T06:00:00.000Z");
  assert.equal(snapshot.sourceDate, "2026-12-10");
  assert.equal(snapshot.rates.length, 3);
  assert.deepEqual(snapshot.rates[0], { currency: "USD", bid: 250.5, ask: 250 });
  assert.deepEqual(snapshot.rates[1], { currency: "EUR", bid: 272.0681, ask: 271.525 });
});

test("rejects an undated or incomplete official report", () => {
  assert.throws(() => parseOfficialCentralBankReport("<table><tr><td>USD</td><td>1</td><td>2</td></tr></table>"));
  assert.throws(() => parseOfficialCentralBankReport("<p>THE OFFICIAL EXCHANGE RATES AGAINST YER 10/12/2026.</p><p>USD 250 251</p>"));
});

test("marks a recently fetched but old daily report stale", () => {
  const snapshot = parseOfficialCentralBankReport(
    report.replace("10/12/2026", "02/12/2026"),
    "2026-12-10T06:00:00.000Z"
  );
  assert.equal(officialRateSnapshotStatus(snapshot, Date.parse("2026-12-10T12:00:00.000Z")), "stale");
});

test("accepts a current report only while both source date and sync age are valid", () => {
  const snapshot = parseOfficialCentralBankReport(report, "2026-12-10T06:00:00.000Z");
  assert.equal(officialRateSnapshotStatus(snapshot, Date.parse("2026-12-10T12:00:00.000Z")), "fresh");
  assert.equal(officialRateSnapshotStatus(snapshot, Date.parse("2026-12-11T00:30:00.000Z")), "stale");
});

test("public daily rates API always includes schemaVersion and hides stale reports", async () => {
  const fetchedAt = new Date().toISOString();
  const current = parseOfficialCentralBankReport(report, fetchedAt);
  const env = { ADMINS: { get: async () => current } };
  const fresh = await buildPublicDailyRates(env);
  assert.equal(fresh.schemaVersion, 1);
  assert.ok(fresh.rates.some(row => row.name.includes("الدولار الأمريكي")));
  const staleSnapshot = parseOfficialCentralBankReport(report.replace("10/12/2026", "02/12/2026"), fetchedAt);
  const stale = await buildPublicDailyRates({ ADMINS: { get: async () => staleSnapshot } });
  assert.equal(stale.schemaVersion, 1);
  assert.deepEqual(stale.rates, []);
});

test("recognizes the official Central Bank endpoint with canonical host and lower-case route", () => {
  const snapshot = parseOfficialCentralBankReport(report, "2026-12-10T06:00:00.000Z", "https://centralbank.gov.ye/Home/exchangeratereport?lang=en");
  assert.equal(new URL(snapshot.sourceUrl).hostname, "centralbank.gov.ye");
  assert.equal(new URL(snapshot.sourceUrl).pathname.toLowerCase(), "/home/exchangeratereport");
});

test("uses the lightweight official Central Bank print report URL with query parameters", () => {
  const configured = new URL("https://centralbank.gov.ye/Home/ExchangeRateReport?page=&print=1&tmpl=component");
  assert.equal(configured.hostname, "centralbank.gov.ye");
  assert.equal(configured.pathname.toLowerCase(), "/home/exchangeratereport");
  assert.equal(configured.searchParams.get("print"), "1");
  assert.equal(configured.searchParams.get("tmpl"), "component");
});
