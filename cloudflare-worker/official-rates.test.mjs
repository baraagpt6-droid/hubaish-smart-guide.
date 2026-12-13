import test from "node:test";
import assert from "node:assert/strict";
import { parseOfficialCentralBankReport, officialRateSnapshotStatus, buildPublicDailyRates } from "./official-rates.js";
import worker from "./worker.js";

class MemoryKV {
  constructor(seed = {}) {
    this.values = new Map(Object.entries(seed).map(([key, value]) => [key, JSON.stringify(value)]));
  }
  async get(key, type) {
    const value = this.values.get(key);
    if (value === undefined) return null;
    return type === "json" ? JSON.parse(value) : value;
  }
  async put(key, value) { this.values.set(key, String(value)); }
}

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

test("public daily rates API returns dated official prices and marks a stale D1 snapshot as fallback", async () => {
  const now = new Date();
  const formatReportDate = value => {
    const day = String(value.getUTCDate()).padStart(2, "0");
    const month = String(value.getUTCMonth() + 1).padStart(2, "0");
    return `${day}/${month}/${value.getUTCFullYear()}`;
  };
  const currentReportDate = formatReportDate(now);
  const currentReport = report.replace("10/12/2026", currentReportDate);
  const current = parseOfficialCentralBankReport(currentReport, new Date().toISOString());
  const fresh = await buildPublicDailyRates({ ADMINS: { get: async () => current } });
  assert.equal(fresh.schemaVersion, 1);
  assert.equal(fresh.marketRates.status, "fresh");
  assert.equal(fresh.marketRates.fallback, false);
  assert.ok(fresh.rates.some(row => row.name.includes("Ø§Ù„Ø¯ÙˆÙ„Ø§Ø± ØØ£Ù„Ø£Ù…Ø±ÙŠÙƒÙŠ")));

  const staleReportDate = formatReportDate(new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000));
  const staleReport = currentReport.replace(currentReportDate, staleReportDate);
  const staleSnapshot = parseOfficialCentralBankReport(staleReport, new Date().toISOString());
  const env = {
    DB: {
      prepare() {
        return {
          bind(id) {
            return {
              all: async () => ({
                results: id === "current" ? [{ data_json: JSON.stringify(staleSnapshot) }] : []
              })
            };
          }
        };
      }
    },
    ADMINS: { get: async () => null }
  };
  const stale = await buildPublicDailyRates(env);
  assert.equal(stale.schemaVersion, 1);
  assert.equal(stale.marketRates.status, "stale_fallback");
  assert.equal(stale.marketRates.fallback, true);
  assert.equal(stale.marketRates.fallbackType, "official_snapshot");
  assert.equal(stale.marketRates.sourceDate, staleSnapshot.sourceDate);
  assert.ok(stale.rates.some(row => row.value === 250.5 && row.sourceDate === staleSnapshot.sourceDate));
});
test("public daily rates API falls back to dated /api/rates market snapshots when no official D1 record exists", async () => {
  const sourceTime = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
  const localMarketSnapshot = {
    source: "Yemen Local Market Feed",
    sourceUrl: "https://ye-rial.com/currencies/",
    sourceUpdatedAt: sourceTime,
    sourceDate: sourceTime.slice(0, 10),
    updatedAt: new Date().toISOString(),
    stale: false,
    storage: { d1: true, kv: true },
    markets: {
      sanaa: {
        name: "Sanaa / Ibb",
        rates: {
          USD: { buy: 530, sell: 533, updatedAt: sourceTime, buyUpdatedAt: sourceTime, sellUpdatedAt: sourceTime },
          SAR: { buy: 139.5, sell: 140.2, updatedAt: sourceTime, buyUpdatedAt: sourceTime, sellUpdatedAt: sourceTime }
        }
      },
      aden: {
        name: "Aden",
        rates: {
          USD: { buy: 1568, sell: 1579, updatedAt: sourceTime, buyUpdatedAt: sourceTime, sellUpdatedAt: sourceTime },
          SAR: { buy: 410, sell: 413, updatedAt: sourceTime, buyUpdatedAt: sourceTime, sellUpdatedAt: sourceTime }
        }
      }
    }
  };
  const result = await buildPublicDailyRates(
    { ADMINS: { get: async () => null } },
    { localMarketSnapshot }
  );
  assert.equal(result.marketRates.status, "market_fallback");
  assert.equal(result.marketRates.fallback, true);
  assert.equal(result.marketRates.fallbackType, "local_market");
  assert.equal(result.marketRates.sourceName, "Yemen Local Market Feed");
  assert.ok(result.rates.some(row => row.value === 530 && row.quoteSide === "buy"));
  assert.ok(result.rates.some(row => row.value === 1579 && row.quoteSide === "sell"));
  assert.ok(result.rates.every(row => row.updatedAt === sourceTime && row.sourceDate === sourceTime.slice(0, 10)));
});

test("recognizes the official Central Bank endpoint with canonical host and lower-case route", () => {
  const snapshot = parseOfficialCentralBankReport(report, "2026-12-10T06:00:00.000Z", "https://centralbank.gov.ye/Home/exchangeratereport?lang=en");
  assert.equal(new URL(snapshot.sourceUrl).hostname, "centralbank.gov.ye");
  assert.equal(new URL(snapshot.sourceUrl).pathname.toLowerCase(), "/home/exchangeratereport");
});

test("GET /api/daily-rates serves the dated local-market snapshot when the official report is unavailable", async () => {
  const sourceTime = new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString();
  const localMarketSnapshot = {
    source: "Yemen Local Market Feed",
    sourceUrl: "https://ye-rial.com/currencies/",
    sourceUpdatedAt: sourceTime,
    sourceDate: sourceTime.slice(0, 10),
    updatedAt: new Date().toISOString(),
    markets: {
      sanaa: {
        name: "Sanaa / Ibb",
        rates: {
          USD: { buy: 530, sell: 533, updatedAt: sourceTime, buyUpdatedAt: sourceTime, sellUpdatedAt: sourceTime },
          SAR: { buy: 139.5, sell: 140.2, updatedAt: sourceTime, buyUpdatedAt: sourceTime, sellUpdatedAt: sourceTime }
        }
      },
      aden: {
        name: "Aden",
        rates: {
          USD: { buy: 1568, sell: 1579, updatedAt: sourceTime, buyUpdatedAt: sourceTime, sellUpdatedAt: sourceTime },
          SAR: { buy: 410, sell: 413, updatedAt: sourceTime, buyUpdatedAt: sourceTime, sellUpdatedAt: sourceTime }
        }
      }
    }
  };
  const env = {
    ADMINS: new MemoryKV({ "external:yemen-market-rates:v1": localMarketSnapshot }),
    DB: { prepare() { return { bind() { return { all: async () => ({ results: [] }) }; } }; } }
  };
  for (const path of ["/api/daily-rates", "/api/prices"]) {
    const response = await worker.fetch(new Request("https://worker.test" + path), env);
    const body = await response.json();
    assert.equal(response.status, 200, path);
    assert.equal(body.marketRates.status, "market_fallback", path);
    assert.equal(body.marketRates.fallback, true, path);
    assert.equal(body.marketRates.fallbackType, "local_market", path);
    assert.equal(body.marketRates.sourceName, "Yemen Local Market Feed", path);
    assert.equal(body.rates.find(row => row.id === "market-sanaa-USD-buy")?.value, 530, path);
    assert.equal(body.rates.find(row => row.id === "market-sanaa-USD-buy")?.updatedAt, sourceTime, path);
    assert.equal(body.rates.find(row => row.id === "market-sanaa-USD-buy")?.sourceDate, sourceTime.slice(0, 10), path);
  }
});

test("GET /api/daily-rates and /api/prices serve the last dated official D1 snapshot when the upstream report is stale", async () => {
  const staleSnapshot = parseOfficialCentralBankReport(
    report.replace("10/12/2026", "02/12/2026"),
    new Date().toISOString()
  );
  const env = {
    DB: {
      prepare() {
        return {
          bind(id) {
            return {
              all: async () => ({
                results: id === "current" ? [{ data_json: JSON.stringify(staleSnapshot) }] : []
              })
            };
          }
        };
      }
    }
  };
  for (const path of ["/api/daily-rates", "/api/prices"]) {
    const response = await worker.fetch(new Request("https://worker.test" + path), env);
    const body = await response.json();
    assert.equal(response.status, 200, path);
    assert.equal(body.marketRates.status, "stale_fallback", path);
    assert.equal(body.marketRates.fallback, true, path);
    assert.equal(body.marketRates.fallbackType, "official_snapshot", path);
    assert.equal(body.marketRates.sourceDate, "2026-12-02", path);
    assert.ok(body.rates.some(row => row.sourceDate === "2026-12-02" && row.value === 250.5), path);
  }
});

test("uses the lightweight official Central Bank print report URL with query parameters", () => {
  const configured = new URL("https://centralbank.gov.ye/Home/ExchangeRateReport?page=&print=1&tmpl=component");
  assert.equal(configured.hostname, "centralbank.gov.ye");
  assert.equal(configured.pathname.toLowerCase(), "/home/exchangeratereport");
  assert.equal(configured.searchParams.get("print"), "1");
  assert.equal(configured.searchParams.get("tmpl"), "component");
});
