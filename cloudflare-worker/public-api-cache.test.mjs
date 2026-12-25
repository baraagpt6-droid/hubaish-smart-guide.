import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

function makeRequest(path, origin = "https://baraagpt6-droid.github.io") {
  return new Request("https://worker.test" + path, {
    method: "GET",
    headers: origin ? { Origin: origin } : {}
  });
}

test("public API responses expose Workers Cache TTL and origin-separated CORS variants", async () => {
  let reads = 0;
  const env = { ADMINS: { async get() { reads += 1; return null; } } };

  const primary = await worker.fetch(makeRequest("/api/weather"), env);
  assert.equal(primary.status, 200);
  assert.equal(primary.headers.get("Access-Control-Allow-Origin"), "https://baraagpt6-droid.github.io");
  assert.match(primary.headers.get("Cache-Control") || "", /public.*max-age=0/);
  assert.match(primary.headers.get("Cloudflare-CDN-Cache-Control") || "", /max-age=900.*stale-while-revalidate=1800/);
  assert.match(primary.headers.get("Vary") || "", /Origin/i);

  const alternate = await worker.fetch(makeRequest("/api/weather", "https://localhost"), env);
  assert.equal(alternate.status, 200);
  assert.equal(alternate.headers.get("Access-Control-Allow-Origin"), "https://localhost");
  assert.match(alternate.headers.get("Vary") || "", /Origin/i);
  assert.equal(reads, 2, "the Worker unit test runs the handler directly; Cloudflare Workers Cache serves hits before invoking it");
});

test("public cache variants isolate Cookie and Authorization request headers", async () => {
  const response = await worker.fetch(makeRequest("/api/weather"), {
    ADMINS: { async get() { return null; } }
  });
  const vary = response.headers.get("Vary") || "";
  assert.match(vary, /Origin/i);
  assert.match(vary, /Cookie/i, "cookie-bearing requests must not reuse an anonymous public cache entry");
  assert.match(vary, /Authorization/i, "authorization-bearing requests must not reuse an anonymous public cache entry");
});

test("a thousand concurrent public cache misses return safe, cacheable responses", async () => {
  let reads = 0;
  const env = {
    ADMINS: {
      async get() {
        reads += 1;
        await new Promise(resolve => setTimeout(resolve, 1));
        return null;
      }
    }
  };

  const responses = await Promise.all(Array.from({ length: 1000 }, () =>
    worker.fetch(makeRequest("/api/weather"), env)
  ));

  assert.equal(responses.length, 1000);
  assert.equal(responses.filter(response => response.status === 200).length, 1000);
  assert.equal(responses.filter(response => /max-age=900.*stale-while-revalidate=1800/.test(response.headers.get("Cloudflare-CDN-Cache-Control") || "")).length, 1000);
  assert.equal(responses.filter(response => /Origin/i.test(response.headers.get("Vary") || "")).length, 1000);
  assert.equal(reads, 1000, "direct Node handler calls bypass Cloudflare's edge cache; live edge hits are verified only after Worker deployment");
});

test("private wallet reads bypass the public response-cache policy", async () => {
  const walletId = "123e4567-e89b-42d3-a456-426614174000";
  const env = {
    ADMINS: {
      async get(key) {
        if (key.startsWith("direct-wallet:")) return { walletId, points: 3, earnedPoints: 3 };
        return null;
      }
    }
  };

  const response = await worker.fetch(makeRequest("/api/direct-wallet?walletId=" + walletId), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
});

test("unsupported origins are rejected before routing", async () => {
  let reads = 0;
  const response = await worker.fetch(makeRequest("/api/weather", "https://attacker.example"), {
    ADMINS: { async get() { reads += 1; return null; } }
  });
  assert.equal(response.status, 403);
  assert.equal(reads, 0);
});

test("honeypot submissions are rejected before KV persistence", async () => {
  let writes = 0;
  const env = {
    ADMINS: {
      async get() { return null; },
      async put() { writes += 1; },
      async list() { return { keys: [], list_complete: true }; }
    }
  };

  const direct = await worker.fetch(new Request("https://worker.test/api/direct-requests", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://baraagpt6-droid.github.io" },
    body: JSON.stringify({ website: "bot-filled", clientRequestId: "123e4567-e89b-42d3-a456-426614174000" })
  }), env);
  assert.equal(direct.status, 400);

  const listing = await worker.fetch(new Request("https://worker.test/api/marketplace", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://baraagpt6-droid.github.io" },
    body: JSON.stringify({ website: "bot-filled", type: "marketplace" })
  }), env);
  assert.equal(listing.status, 400);
  assert.equal(writes, 0, "honeypot checks run before any write to KV");
});


test("visitor photo and video honeypot submissions are rejected before KV persistence", async () => {
  let writes = 0;
  const env = {
    ADMINS: {
      async get() { return null; },
      async put() { writes += 1; },
      async list() { return { keys: [], list_complete: true }; }
    }
  };
  const response = await worker.fetch(new Request("https://worker.test/public/photo-submissions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: "https://baraagpt6-droid.github.io" },
    body: JSON.stringify({ website: "bot-filled", mediaType: "photo", publishConsent: true })
  }), env);
  assert.equal(response.status, 400);
  assert.equal(writes, 0);
});


test("unlisted GET endpoints default to no-store instead of heuristic edge caching", async () => {
  const env = { ADMINS: { async get() { return null; } } };
  const response = await worker.fetch(makeRequest("/api/refresh-status"), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.equal(response.headers.get("Cloudflare-CDN-Cache-Control"), null);
});


test("responses keep Origin as a cache variant even when the request has no Origin header", async () => {
  const response = await worker.fetch(makeRequest("/api/weather", null), {
    ADMINS: { async get() { return null; } }
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), null);
  assert.match(response.headers.get("Vary") || "", /Origin/i);
});

test("public immutable visitor images keep Origin variants and their explicit media TTL", async () => {
  const id = "quick-123e4567-e89b-42d3-a456-426614174000";
  const env = {
    ADMINS: {
      async get(key) {
        if (key === "quick-image:" + id) return {
          mimeType: "image/webp",
          dataUrl: "data:image/webp;base64,YQ=="
        };
        return null;
      }
    }
  };
  const response = await worker.fetch(makeRequest("/public/quick-add-image?id=" + id), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "public, max-age=86400, immutable");
  assert.match(response.headers.get("Vary") || "", /Origin/i);
});


test("public media requests carrying Cookie or Authorization are forced to no-store", async () => {
  const id = "quick-123e4567-e89b-42d3-a456-426614174001";
  const env = {
    ADMINS: {
      async get(key) {
        if (key === "quick-image:" + id) return {
          mimeType: "image/webp",
          dataUrl: "data:image/webp;base64,YQ=="
        };
        return null;
      }
    }
  };
  for (const headers of [
    { Origin: "https://baraagpt6-droid.github.io", Cookie: "session=private" },
    { Origin: "https://baraagpt6-droid.github.io", Authorization: "Bearer private" }
  ]) {
    const response = await worker.fetch(new Request("https://worker.test/public/quick-add-image?id=" + id, { headers }), env);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Cache-Control"), "no-store");
    assert.equal(response.headers.get("Cloudflare-CDN-Cache-Control"), null);
  }
});


test("consent preflight permits the app-version headers required by authenticated submissions", async () => {
  const origin = "https://baraagpt6-droid.github.io";
  const response = await worker.fetch(new Request("https://worker.test/identity/ugc-consent", {
    method: "OPTIONS",
    headers: {
      Origin: origin,
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "authorization,content-type,x-hubaish-app-version,x-hubaish-app-code"
    }
  }), { ADMINS: { async get() { return null; } } });

  assert.equal(response.status, 204);
  assert.equal(response.headers.get("Access-Control-Allow-Origin"), origin);
  const allowed = new Set((response.headers.get("Access-Control-Allow-Headers") || "")
    .split(",").map(value => value.trim().toLowerCase()));
  for (const header of ["authorization", "content-type", "x-hubaish-app-version", "x-hubaish-app-code"]) {
    assert.ok(allowed.has(header), "CORS must allow " + header);
  }
});
