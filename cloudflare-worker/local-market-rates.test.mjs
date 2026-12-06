import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

const KEY = "external:yemen-market-rates:v1";
class MemoryKV {
  constructor(seed = {}) {
    this.values = new Map(Object.entries(seed).map(([key, value]) => [key, typeof value === "string" ? value : JSON.stringify(value)]));
  }
  async get(key, type) {
    const value = this.values.get(key);
    if (value === undefined) return null;
    return type === "json" ? JSON.parse(value) : value;
  }
  async put(key, value) { this.values.set(key, String(value)); }
  async delete(key) { this.values.delete(key); }
}
const makeRequest = (path, method = "GET", body) => new Request("https://worker.test" + path, {
  method,
  ...(body === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
});

test("public local market rates endpoint serves labelled Sanaa and Aden fallback values", async () => {
  const kv = new MemoryKV();
  const response = await worker.fetch(makeRequest("/api/rates"), { ADMINS: kv });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.fallback, true);
  assert.equal(body.status, "fallback");
  assert.equal(body.markets.sanaa.name, "صنعاء / إب");
  assert.equal(body.markets.aden.name, "عدن");
  assert.deepEqual(
    [body.markets.sanaa.rates.USD.buy, body.markets.sanaa.rates.USD.sell, body.markets.sanaa.rates.SAR.buy, body.markets.sanaa.rates.SAR.sell],
    [530, 533, 139.5, 140.2]
  );
  assert.deepEqual(
    [body.markets.aden.rates.USD.buy, body.markets.aden.rates.USD.sell, body.markets.aden.rates.SAR.buy, body.markets.aden.rates.SAR.sell],
    [1568, 1579, 410, 413]
  );
});

test("public endpoint prefers the last validated KV snapshot over fallback values", async () => {
  const snapshot = {
    schemaVersion: 1,
    source: "Test source",
    sourceUrl: "https://example.test/rates",
    updatedAt: "2026-12-07T00:00:00.000Z",
    fallback: false,
    markets: {
      sanaa: { name: "صنعاء / إب", rates: { USD: { buy: 531, sell: 534 }, SAR: { buy: 140, sell: 141 } } },
      aden: { name: "عدن", rates: { USD: { buy: 1569, sell: 1580 }, SAR: { buy: 411, sell: 414 } } }
    }
  };
  const kv = new MemoryKV({ [KEY]: snapshot });
  const response = await worker.fetch(makeRequest("/api/rates"), { ADMINS: kv });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.fallback, false);
  assert.equal(body.status, "live");
  assert.equal(body.source, "Test source");
  assert.equal(body.markets.sanaa.rates.USD.buy, 531);
  assert.equal(body.markets.aden.rates.SAR.sell, 414);
});

test("local market rate administration rejects unauthenticated writes", async () => {
  const kv = new MemoryKV();
  const response = await worker.fetch(makeRequest("/api/admin/rates", "POST", {
    market: "sanaa",
    source: "Unauthorized",
    sourceUrl: "https://example.test/rates",
    rates: { USD: { buy: 530, sell: 533 }, SAR: { buy: 139, sell: 140 } }
  }), { ADMINS: kv, SESSION_SECRET: "test-session-secret-that-is-at-least-32-bytes", GITHUB_TOKEN: "test-github-token" });
  assert.ok(response.status === 401 || response.status === 403);
  assert.equal(await kv.get(KEY), null);
});
