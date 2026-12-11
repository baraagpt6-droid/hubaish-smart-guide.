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

test("public local market rates endpoint never invents or serves a stale fallback snapshot", async () => {
  const kv = new MemoryKV();
  const response = await worker.fetch(makeRequest("/api/rates"), { ADMINS: kv });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.fallback, false);
  assert.equal(body.status, "unavailable");
  assert.equal(body.stale, true);
  assert.equal(body.markets, null);
  assert.equal(body.sourceUpdatedAt, null);
  assert.equal(body.sourceAgeHours, null);
});

test("public endpoint prefers the last validated KV snapshot and preserves actual source quote timestamps", async () => {
  const sourceTimestamp = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const snapshot = {
    schemaVersion: 1,
    source: "Test source",
    sourceUrl: "https://example.test/rates",
    sourceUpdatedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    fallback: false,
    markets: {
      sanaa: { name: "صنعاء / إب", rates: { USD: { buy: 531, sell: 534, updatedAt: sourceTimestamp }, SAR: { buy: 140, sell: 141, updatedAt: sourceTimestamp } } },
      aden: { name: "عدن", rates: { USD: { buy: 1569, sell: 1580, updatedAt: sourceTimestamp }, SAR: { buy: 411, sell: 414, updatedAt: sourceTimestamp } } }
    }
  };
  const kv = new MemoryKV({ [KEY]: snapshot });
  const response = await worker.fetch(makeRequest("/api/rates"), { ADMINS: kv });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.fallback, false);
  assert.equal(body.status, "live");
  assert.equal(body.stale, false);
  assert.equal(body.sourceUpdatedAt, sourceTimestamp);
  assert.equal(body.sourceAgeHours, 1);
  assert.equal(body.source, "Test source");
  assert.equal(body.markets.sanaa.rates.USD.buy, 531);
  assert.equal(body.markets.aden.rates.SAR.sell, 414);
});

test("recent source verification keeps unchanged Sanaa and Aden quotes live while preserving the original price-change time", async () => {
  const quoteTimestamp = new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString();
  const verifiedTimestamp = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const snapshot = currentMarketSnapshot();
  for (const market of Object.values(snapshot.markets)) {
    for (const rate of Object.values(market.rates)) {
      rate.updatedAt = quoteTimestamp;
      rate.verifiedAt = verifiedTimestamp;
    }
  }
  snapshot.sourceUpdatedAt = quoteTimestamp;

  const kv = new MemoryKV({ [KEY]: snapshot });
  const response = await worker.fetch(makeRequest("/api/rates"), { ADMINS: kv });
  const body = await response.json();

  assert.equal(response.status, 200);
  assert.equal(body.status, "live");
  assert.equal(body.stale, false);
  assert.equal(body.sourceUpdatedAt, verifiedTimestamp);
  assert.equal(body.sourceAgeHours, 0);
  assert.equal(body.markets.sanaa.rates.USD.updatedAt, quoteTimestamp);
  assert.equal(body.markets.sanaa.rates.USD.verifiedAt, verifiedTimestamp);
  assert.equal(body.markets.aden.rates.SAR.updatedAt, quoteTimestamp);
  assert.equal(body.markets.aden.rates.SAR.verifiedAt, verifiedTimestamp);
});

test("public endpoint reports stale source quotes even when the Worker snapshot was fetched recently", async () => {
  const oldQuote = "2026-12-05T20:30:17.000Z";
  const snapshot = {
    schemaVersion: 1,
    source: "Test source",
    updatedAt: new Date().toISOString(),
    sourceUpdatedAt: new Date().toISOString(),
    fallback: false,
    markets: {
      sanaa: { name: "صنعاء / إب", rates: { USD: { buy: 531, sell: 534, updatedAt: oldQuote }, SAR: { buy: 140, sell: 141, updatedAt: oldQuote } } },
      aden: { name: "عدن", rates: { USD: { buy: 1569, sell: 1580, updatedAt: oldQuote }, SAR: { buy: 411, sell: 414, updatedAt: oldQuote } } }
    }
  };
  const kv = new MemoryKV({ [KEY]: snapshot });
  const body = await (await worker.fetch(makeRequest("/api/rates"), { ADMINS: kv })).json();
  assert.equal(body.updatedAt, snapshot.updatedAt);
  assert.equal(body.sourceUpdatedAt, oldQuote);
  assert.equal(body.status, "stale");
  assert.equal(body.stale, true);
  assert.ok(body.sourceAgeHours >= 24);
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


const SESSION_SECRET = "local-market-rate-test-session-secret-32-bytes";
const encoder = new TextEncoder();

class MemoryD1 {
  constructor() { this.rows = new Map(); this.failWrites = false; }
  prepare(sql) {
    const db = this;
    return {
      bind(...params) {
        return {
          async all() {
            if (/SELECT data_json FROM daily_market_rates/i.test(sql)) {
              const row = db.rows.get(String(params[0]));
              return { results: row ? [{ data_json: row.data_json }] : [] };
            }
            return { results: [] };
          },
          async run() {
            if (db.failWrites) throw new Error("D1 write unavailable");
            if (/INSERT INTO daily_market_rates/i.test(sql)) {
              const [id, source_name, source_url, source_date, fetched_at, status, data_json] = params;
              db.rows.set(String(id), { id, source_name, source_url, source_date, fetched_at, status, data_json });
            }
            return { success: true };
          }
        };
      }
    };
  }
}

function rootUser() {
  return {
    username: "root",
    displayName: "Root",
    role: "super_admin",
    disabled: false,
    sessionVersion: "root-session-v1"
  };
}

async function adminToken() {
  const payload = {
    sub: "root",
    role: "super_admin",
    ver: "root-session-v1",
    exp: Date.now() + 60 * 60 * 1000
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return body + "." + Buffer.from(signature).toString("base64url");
}

function authorizedRequest(path, method, body, token) {
  return new Request("https://worker.test" + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token
    },
    body: JSON.stringify(body)
  });
}

function currentMarketSnapshot() {
  const stamp = new Date().toISOString();
  return {
    schemaVersion: 1,
    source: "Fixture source",
    sourceUrl: "https://example.test/rates",
    sourceUpdatedAt: stamp,
    updatedAt: stamp,
    fallback: false,
    markets: {
      sanaa: {
        name: "صنعاء / إب",
        rates: {
          USD: { buy: 530, sell: 533, updatedAt: stamp },
          SAR: { buy: 140, sell: 142, updatedAt: stamp }
        }
      },
      aden: {
        name: "عدن",
        rates: {
          USD: { buy: 1568, sell: 1579, updatedAt: stamp },
          SAR: { buy: 410, sell: 413, updatedAt: stamp }
        }
      }
    }
  };
}

test("manual local-market updates persist the same current snapshot in D1 and KV and bypass edge cache", async () => {
  const kv = new MemoryKV({
    "user:root": rootUser(),
    [KEY]: currentMarketSnapshot()
  });
  const d1 = new MemoryD1();
  const token = await adminToken();
  const response = await worker.fetch(authorizedRequest("/api/admin/rates", "POST", {
    market: "sanaa",
    source: "Verified daily market sheet",
    sourceUrl: "https://example.test/verified-yemen-rates",
    rates: {
      USD: { buy: 532, sell: 535 },
      SAR: { buy: 141, sell: 143 }
    }
  }, token), {
    ADMINS: kv,
    DB: d1,
    SESSION_SECRET,
    GITHUB_TOKEN: "test-github-token"
  });

  const result = await response.json();
  assert.equal(response.status, 200);
  assert.deepEqual(result.storage, { d1: true, kv: true });
  const kvSnapshot = await kv.get(KEY, "json");
  const d1Snapshot = JSON.parse(d1.rows.get("local-market").data_json);
  assert.equal(kvSnapshot.markets.sanaa.rates.USD.buy, 532);
  assert.equal(d1Snapshot.markets.sanaa.rates.USD.buy, 532);
  assert.equal(d1Snapshot.updatedAt, kvSnapshot.updatedAt);

  const publicResponse = await worker.fetch(makeRequest("/api/rates"), { ADMINS: kv, DB: d1 });
  const publicBody = await publicResponse.json();
  assert.equal(publicResponse.status, 200);
  assert.equal(publicBody.status, "live");
  assert.equal(publicBody.markets.sanaa.rates.USD.buy, 532);
  assert.equal(publicBody.markets.aden.rates.SAR.sell, 413);
  assert.equal(publicResponse.headers.get("Cache-Control"), "no-store");
  assert.equal(publicResponse.headers.get("Cloudflare-CDN-Cache-Control"), null);
});

test("super-admin market refresh fetches Sanaa and Aden and persists matching snapshots to D1 and KV", async () => {
  const kv = new MemoryKV({ "user:root": rootUser() });
  const d1 = new MemoryD1();
  const token = await adminToken();
  const changedAt = new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString();
  const verifiedAt = new Date(Date.now() - 15 * 60 * 1000).toISOString();
  const fetchMarkets = [];
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async input => {
    const url = new URL(typeof input === "string" ? input : input.url);
    const market = url.searchParams.get("market");
    fetchMarkets.push(market);
    const values = market === "sanaa"
      ? { usd: { buy: 530, sell: 533 }, sar: { buy: 139.5, sell: 140.2 } }
      : { usd: { buy: 1568, sell: 1579 }, sar: { buy: 410, sell: 413 } };
    const payload = {
      status: "success",
      last_price_change_iso: changedAt,
      last_verified_at_iso: verifiedAt,
      data: {
        [market]: {
          edition: "runtime verified fixture",
          items: {
            usd: { ...values.usd, updated_at_iso: changedAt, last_verified_at_iso: verifiedAt },
            sar: { ...values.sar, updated_at_iso: changedAt, last_verified_at_iso: verifiedAt }
          }
        }
      }
    };
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  };

  try {
    const response = await worker.fetch(authorizedRequest("/admin/local-market-rates/refresh", "POST", {}, token), {
      ADMINS: kv,
      DB: d1,
      SESSION_SECRET,
      GITHUB_TOKEN: "test-github-token"
    });
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(fetchMarkets, ["sanaa", "aden"]);
    assert.deepEqual(body.markets, ["sanaa", "aden"]);
    assert.deepEqual(body.storage, { d1: true, kv: true });
    assert.equal(body.sourceUpdatedAt, verifiedAt);

    const kvSnapshot = await kv.get(KEY, "json");
    const d1Snapshot = JSON.parse(d1.rows.get("local-market").data_json);
    assert.deepEqual(d1Snapshot, kvSnapshot);
    assert.equal(d1.rows.get("local-market").status, "fresh");
    assert.equal(kvSnapshot.markets.sanaa.rates.USD.updatedAt, changedAt);
    assert.equal(kvSnapshot.markets.sanaa.rates.USD.verifiedAt, verifiedAt);
    assert.equal(kvSnapshot.markets.aden.rates.SAR.updatedAt, changedAt);
    assert.equal(kvSnapshot.markets.aden.rates.SAR.verifiedAt, verifiedAt);

    const publicResponse = await worker.fetch(makeRequest("/api/rates"), { ADMINS: kv, DB: d1 });
    const publicBody = await publicResponse.json();
    assert.equal(publicResponse.status, 200);
    assert.equal(publicBody.status, "live");
    assert.equal(publicBody.stale, false);
    assert.equal(publicBody.markets.sanaa.rates.USD.buy, 530);
    assert.equal(publicBody.markets.aden.rates.USD.buy, 1568);
    assert.equal(publicBody.sourceUpdatedAt, verifiedAt);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("local-market manual refresh is rejected without an authenticated super-admin", async () => {
  const response = await worker.fetch(makeRequest("/admin/local-market-rates/refresh", "POST", {}), {
    ADMINS: new MemoryKV(),
    DB: new MemoryD1(),
    SESSION_SECRET,
    GITHUB_TOKEN: "test-github-token"
  });
  assert.equal(response.status, 401);
});

test("manual daily-rate form updates both D1 and KV before returning success", async () => {
  const kv = new MemoryKV({ "user:root": rootUser() });
  const d1 = new MemoryD1();
  const token = await adminToken();
  const response = await worker.fetch(authorizedRequest("/admin/daily-rates", "POST", {
    rates: [{
      type: "currency",
      name: "الدولار الأمريكي USD",
      market: "صنعاء",
      quoteSide: "both",
      value: 540,
      unit: "ريال يمني",
      source: "Daily source",
      sourceUrl: "https://example.test/daily-rates"
    }]
  }, token), {
    ADMINS: kv,
    DB: d1,
    SESSION_SECRET,
    GITHUB_TOKEN: "test-github-token"
  });

  const result = await response.json();
  assert.equal(response.status, 201);
  assert.deepEqual(result.storage, { d1: true, kv: true });
  const kvSnapshot = await kv.get("community:daily-rates:v1", "json");
  const d1Snapshot = JSON.parse(d1.rows.get("manual").data_json);
  assert.equal(kvSnapshot.rates[0].value, 540);
  assert.equal(d1Snapshot.rates[0].value, 540);
  assert.equal(kvSnapshot.updatedAt, d1Snapshot.updatedAt);
});

test("manual price updates fail closed when configured D1 storage is unavailable", async () => {
  const kv = new MemoryKV({ "user:root": rootUser(), [KEY]: currentMarketSnapshot() });
  const d1 = new MemoryD1();
  d1.failWrites = true;
  const token = await adminToken();
  const response = await worker.fetch(authorizedRequest("/api/admin/rates", "POST", {
    market: "aden",
    source: "Verified daily market sheet",
    sourceUrl: "https://example.test/verified-yemen-rates",
    rates: {
      USD: { buy: 1569, sell: 1580 },
      SAR: { buy: 411, sell: 414 }
    }
  }, token), {
    ADMINS: kv,
    DB: d1,
    SESSION_SECRET,
    GITHUB_TOKEN: "test-github-token"
  });

  assert.equal(response.status, 503);
  assert.equal((await kv.get(KEY, "json")).markets.aden.rates.USD.buy, 1568);
  assert.equal(d1.rows.has("local-market"), false);
});

test("manual price updates fail when the KV mirror cannot be refreshed", async () => {
  const kv = new MemoryKV({ "user:root": rootUser(), [KEY]: currentMarketSnapshot() });
  const d1 = new MemoryD1();
  const token = await adminToken();
  kv.put = async () => { throw new Error("KV write unavailable"); };
  const response = await worker.fetch(authorizedRequest("/api/admin/rates", "POST", {
    market: "aden",
    source: "Verified daily market sheet",
    sourceUrl: "https://example.test/verified-yemen-rates",
    rates: {
      USD: { buy: 1569, sell: 1580 },
      SAR: { buy: 411, sell: 414 }
    }
  }, token), {
    ADMINS: kv,
    DB: d1,
    SESSION_SECRET,
    GITHUB_TOKEN: "test-github-token"
  });

  assert.equal(response.status, 503);
  assert.ok(d1.rows.has("local-market"), "D1 write is retained and the API reports the incomplete KV mirror");
});

test("daily rates API is not edge cached", async () => {
  const response = await worker.fetch(makeRequest("/api/daily-rates"), {
    ADMINS: new MemoryKV()
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("Cloudflare-CDN-Cache-Control"), null);
});


test("a fresh manual Sanaa quote cannot make stale Aden buy/sell quotes appear live", async () => {
  const staleTimestamp = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
  const snapshot = currentMarketSnapshot();
  snapshot.markets.aden.rates.USD = {
    buy: 1568, sell: 1579, updatedAt: staleTimestamp,
    buyUpdatedAt: staleTimestamp, sellUpdatedAt: staleTimestamp
  };
  snapshot.markets.aden.rates.SAR = {
    buy: 410, sell: 413, updatedAt: staleTimestamp,
    buyUpdatedAt: staleTimestamp, sellUpdatedAt: staleTimestamp
  };
  snapshot.sourceUpdatedAt = staleTimestamp;
  const kv = new MemoryKV({
    "user:root": rootUser(),
    [KEY]: snapshot
  });
  const d1 = new MemoryD1();
  const token = await adminToken();
  const update = await worker.fetch(authorizedRequest("/api/admin/rates", "POST", {
    market: "sanaa",
    source: "Verified daily market sheet",
    sourceUrl: "https://example.test/verified-yemen-rates",
    rates: {
      USD: { buy: 531, sell: 534 },
      SAR: { buy: 140, sell: 142 }
    }
  }, token), {
    ADMINS: kv, DB: d1, SESSION_SECRET, GITHUB_TOKEN: "test-github-token"
  });
  assert.equal(update.status, 200);
  const publicResponse = await worker.fetch(makeRequest("/api/rates"), { ADMINS: kv, DB: d1 });
  const publicBody = await publicResponse.json();
  assert.equal(publicResponse.status, 200);
  assert.equal(publicBody.status, "stale");
  assert.equal(publicBody.stale, true);
  assert.equal(publicBody.markets, null);
  assert.ok(publicBody.sourceAgeHours >= 24);
  assert.equal(d1.rows.get("local-market").status, "stale");
});
