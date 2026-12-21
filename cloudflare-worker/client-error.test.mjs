import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

class MemoryKV {
  constructor() {
    this.values = new Map();
    this.options = new Map();
  }
  async get(key, type) {
    const value = this.values.get(key);
    if (value === undefined) return null;
    return type === "json" ? JSON.parse(value) : value;
  }
  async put(key, value, options = {}) {
    this.values.set(key, String(value));
    this.options.set(key, options);
  }
  async delete(key) {
    this.values.delete(key);
    this.options.delete(key);
  }
}

function makeEnv() {
  return {
    ADMINS: new MemoryKV(),
    SESSION_SECRET: "client-error-test-session-secret"
  };
}

function reportRequest(payload, ip = "198.51.100.20") {
  return new Request("https://worker.test/api/client-error", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://localhost",
      "CF-Connecting-IP": ip
    },
    body: JSON.stringify(payload)
  });
}

const validReport = {
  kind: "javascript",
  code: "JS_RUNTIME_ERROR",
  appVersion: "1.0.423",
  platform: "android"
};

test("client error endpoint stores only allowlisted metadata with automatic retention", async () => {
  const env = makeEnv();
  const response = await worker.fetch(reportRequest(validReport), env);
  assert.equal(response.status, 202);

  const events = [...env.ADMINS.values.entries()].filter(([key]) => key.startsWith("client-error:event:v1:"));
  assert.equal(events.length, 1);
  const [eventKey, raw] = events[0];
  const stored = JSON.parse(raw);
  assert.deepEqual(
    Object.keys(stored).sort(),
    ["appVersion", "code", "createdAt", "kind", "platform"].sort()
  );
  assert.equal(stored.kind, "javascript");
  assert.equal(stored.code, "JS_RUNTIME_ERROR");
  assert.equal(stored.appVersion, "1.0.423");
  assert.equal(stored.platform, "android");
  assert.doesNotMatch(raw, /@|phone|email|token|message|url|198\.51\.100\.20/i);
  assert.equal(env.ADMINS.options.get(eventKey).expirationTtl, 14 * 86400);
});

test("client error endpoint rejects raw messages and unknown personal-data fields", async () => {
  const env = makeEnv();
  const response = await worker.fetch(reportRequest({
    ...validReport,
    message: "Customer email person@example.test"
  }), env);
  assert.equal(response.status, 400);
  assert.equal([...env.ADMINS.values.keys()].filter(key => key.startsWith("client-error:event:v1:")).length, 0);
});

test("client error endpoint rejects unrecognized codes and platforms", async () => {
  const env = makeEnv();
  const badCode = await worker.fetch(reportRequest({ ...validReport, code: "ARBITRARY_TEXT" }), env);
  const badPlatform = await worker.fetch(reportRequest({ ...validReport, platform: "unknown" }, "198.51.100.21"), env);
  assert.equal(badCode.status, 400);
  assert.equal(badPlatform.status, 400);
  assert.equal([...env.ADMINS.values.keys()].filter(key => key.startsWith("client-error:event:v1:")).length, 0);
});

test("client error endpoint enforces ten reports per IP per hour", async () => {
  const env = makeEnv();
  const results = [];
  for (let index = 0; index < 11; index += 1) {
    results.push(await worker.fetch(reportRequest(validReport), env));
  }
  assert.deepEqual(results.slice(0, 10).map(response => response.status), Array(10).fill(202));
  assert.equal(results[10].status, 204);
  assert.equal([...env.ADMINS.values.keys()].filter(key => key.startsWith("client-error:event:v1:")).length, 10);
});

test("client error endpoint answers preflight without writing telemetry", async () => {
  const env = makeEnv();
  const response = await worker.fetch(new Request("https://worker.test/api/client-error", {
    method: "OPTIONS",
    headers: {
      Origin: "https://localhost",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "content-type"
    }
  }), env);
  assert.equal(response.status, 204);
  assert.equal(env.ADMINS.values.size, 0);
});
