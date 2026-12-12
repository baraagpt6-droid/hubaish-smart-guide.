import test from "node:test";
import assert from "node:assert/strict";
import worker from "./worker.js";

const SESSION_SECRET = "unit-test-session-secret-with-at-least-32-bytes";
const encoder = new TextEncoder();

class MemoryKV {
  constructor(seed = {}) {
    this.values = new Map(Object.entries(seed).map(([key, value]) => [
      key, typeof value === "string" ? value : JSON.stringify(value)
    ]));
  }
  async get(key, type) {
    const value = this.values.get(key);
    if (value === undefined) return null;
    return type === "json" ? JSON.parse(value) : value;
  }
  async put(key, value) { this.values.set(key, String(value)); }
  async delete(key) { this.values.delete(key); }
}

class MemoryD1 {
  constructor() {
    this.facilities = new Map();
    this.settings = new Map();
    this.attempts = new Map();
    this.reports = new Map();
  }
  withSession() { return this; }
  prepare(sql) { return new MemoryStatement(this, sql); }
}

class MemoryStatement {
  constructor(db, sql) { this.db = db; this.sql = sql; this.params = []; }
  bind(...params) { this.params = params; return this; }
  async first() {
    const p = this.params;
    if (this.sql.includes("FROM facility_duty WHERE facility_id = ?")) {
      return this.db.facilities.get(p[0]) || null;
    }
    if (this.sql.includes("FROM app_settings WHERE setting_key = ?")) {
      const value = this.db.settings.get(p[0]);
      return value ? { setting_value: value.setting_value } : null;
    }
    if (this.sql.includes("INSERT INTO facility_duty_attempts")) {
      const [key, windowStart, maxCount] = p;
      const current = this.db.attempts.get(key);
      const next = !current || current.window_start !== windowStart
        ? { scope_key: key, window_start: windowStart, hit_count: 1 }
        : current.hit_count < maxCount
          ? { scope_key: key, window_start: windowStart, hit_count: current.hit_count + 1 }
          : null;
      if (next) this.db.attempts.set(key, next);
      return next ? { hit_count: next.hit_count } : null;
    }
    if (this.sql.includes("FROM facility_duty_reports WHERE id = ?")) {
      return this.db.reports.get(p[0]) || null;
    }
    return null;
  }
  async all() {
    if (this.sql.includes("FROM facility_duty ORDER BY facility_name")) {
      return { results: [...this.db.facilities.values()] };
    }
    if (this.sql.includes("FROM facility_duty_reports")) {
      const status = this.params[0];
      return { results: [...this.db.reports.values()]
        .filter(row => !status || row.status === status)
        .sort((a, b) => b.created_at.localeCompare(a.created_at)) };
    }
    return { results: [] };
  }
  async run() {
    const p = this.params;
    if (this.sql.includes("INSERT INTO facility_duty (")) {
      const [id, name, category, location, phone, dutyStatus, pinHash, pinUpdatedAt, pinUpdatedBy, createdAt] = p;
      const current = this.db.facilities.get(id);
      this.db.facilities.set(id, current
        ? {
            ...current, facility_name: name, facility_category: category, facility_location: location,
            phone: phone || current.phone, duty_status: dutyStatus === "unknown" ? current.duty_status : dutyStatus,
            pin_hash: pinHash, pin_updated_at: pinUpdatedAt, pin_updated_by: pinUpdatedBy
          }
        : {
            facility_id: id, facility_name: name, facility_category: category, facility_location: location,
            phone, duty_status: dutyStatus, pin_hash: pinHash, updated_at: null, updated_by: "",
            pin_updated_at: pinUpdatedAt, pin_updated_by: pinUpdatedBy, created_at: createdAt
          });
      return { success: true, meta: { changes: 1 } };
    }
    if (this.sql.includes("UPDATE facility_duty SET phone =")) {
      const [phone, dutyStatus, updatedAt, updatedBy, id] = p;
      const current = this.db.facilities.get(id);
      if (current) this.db.facilities.set(id, {
        ...current, phone, duty_status: dutyStatus, updated_at: updatedAt, updated_by: updatedBy
      });
      return { success: true, meta: { changes: current ? 1 : 0 } };
    }
    if (this.sql.includes("DELETE FROM facility_duty_attempts")) {
      this.db.attempts.delete(p[0]);
      return { success: true, meta: { changes: 1 } };
    }
    if (this.sql.includes("INSERT INTO facility_duty_reports")) {
      const [id, facilityId, facilityName, reason, reportedPhone, createdAt] = p;
      this.db.reports.set(id, {
        id, facility_id: facilityId, facility_name: facilityName, reason,
        reported_phone: reportedPhone, created_at: createdAt, status: "open",
        reviewed_at: null, reviewed_by: null
      });
      return { success: true, meta: { changes: 1 } };
    }
    if (this.sql.includes("UPDATE facility_duty_reports SET status")) {
      const [reviewedAt, reviewedBy, id] = p;
      const current = this.db.reports.get(id);
      if (current) this.db.reports.set(id, {
        ...current, status: "reviewed", reviewed_at: reviewedAt, reviewed_by: reviewedBy
      });
      return { success: true, meta: { changes: current ? 1 : 0 } };
    }
    if (this.sql.includes("INSERT INTO app_settings")) {
      const [key, value, updatedAt, updatedBy] = p;
      this.db.settings.set(key, { setting_key: key, setting_value: value, updated_at: updatedAt, updated_by: updatedBy });
      return { success: true, meta: { changes: 1 } };
    }
    throw new Error("Unhandled SQL in MemoryD1: " + this.sql);
  }
}

function makeEnv(db = new MemoryD1(), extra = {}) {
  const root = {
    username: "root", displayName: "Root", role: "super_admin",
    disabled: false, sessionVersion: "root-v1"
  };
  const kv = new MemoryKV({ "user:root": root });
  return {
    ADMINS: kv,
    DB: db,
    GITHUB_TOKEN: "unit-test-github-token",
    SESSION_SECRET,
    ...extra
  };
}

async function makeToken() {
  const payload = { sub: "root", role: "super_admin", ver: "root-v1", exp: Date.now() + 3600000 };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return body + "." + Buffer.from(signature).toString("base64url");
}

function request(path, method = "GET", body, token, ip = "192.0.2.8") {
  const headers = { "CF-Connecting-IP": ip };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  return new Request("https://worker.test" + path, {
    method, headers, ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
}

const FACILITY_ID = "saeed-medical-2024";

test("facility duty updates require an admin-created PIN and publish Yemeni numbers consistently", async () => {
  const env = makeEnv();
  const token = await makeToken();

  const publicEmpty = await worker.fetch(request("/api/facility-duty"), env);
  assert.equal(publicEmpty.status, 200);
  assert.deepEqual((await publicEmpty.json()).facilities, []);

  const unauthenticated = await worker.fetch(request("/admin/facility-duty", "POST", {
    facilityId: FACILITY_ID, facilityName: "مركز السعيد الطبي", pin: "4826"
  }), env);
  assert.equal(unauthenticated.status, 401);

  const unconfigured = await worker.fetch(request("/api/facility-duty/update", "POST", {
    facilityId: FACILITY_ID, phone: "771234567", dutyStatus: "on_duty", pin: "4826"
  }), env);
  assert.equal(unconfigured.status, 409);

  const invalidAvailability = await worker.fetch(request("/admin/facility-duty", "POST", {
    facilityId: FACILITY_ID, facilityName: "مركز السعيد الطبي", phone: "", dutyStatus: "available", pin: "4826"
  }, token), env);
  assert.equal(invalidAvailability.status, 400);
  const configure = await worker.fetch(request("/admin/facility-duty", "POST", {
    facilityId: FACILITY_ID, facilityName: "مركز السعيد الطبي", pin: "4826"
  }, token), env);
  assert.equal(configure.status, 200);

  const invalidNumber = await worker.fetch(request("/api/facility-duty/update", "POST", {
    facilityId: FACILITY_ID, phone: "12345", dutyStatus: "on_duty", pin: "4826"
  }), env);
  assert.equal(invalidNumber.status, 400);

  const wrongPin = await worker.fetch(request("/api/facility-duty/update", "POST", {
    facilityId: FACILITY_ID, phone: "771234567", dutyStatus: "on_duty", pin: "1111"
  }), env);
  assert.equal(wrongPin.status, 401);

  const update = await worker.fetch(request("/api/facility-duty/update", "POST", {
    facilityId: FACILITY_ID, phone: "0771234567", dutyStatus: "on_duty", pin: "4826"
  }), env);
  const updateBody = await update.json();
  assert.equal(update.status, 200);
  assert.equal(updateBody.facility.phone, "967771234567");
  assert.equal(updateBody.facility.dutyStatus, "on_duty");
  assert.ok(Date.parse(updateBody.facility.updatedAt));

  const publicAfter = await worker.fetch(request("/api/facility-duty"), env);
  const publicBody = await publicAfter.json();
  assert.equal(publicBody.facilities.length, 1);
  assert.equal(publicBody.facilities[0].phone, "967771234567");
  assert.doesNotMatch(JSON.stringify(publicBody), /pin_hash|4826/);

  const adminList = await worker.fetch(request("/admin/facility-duty", "GET", undefined, token), env);
  const adminRows = (await adminList.json()).facilities;
  assert.equal(adminRows.find(row => row.id === FACILITY_ID).pinConfigured, true);
});

test("facility duty PIN attempts are bounded and a configured PIN can be rotated", async () => {
  const env = makeEnv();
  const token = await makeToken();

  const configured = await worker.fetch(request("/admin/facility-duty", "POST", {
    facilityId: FACILITY_ID, facilityName: "مركز السعيد الطبي", pin: "4826"
  }, token), env);
  assert.equal(configured.status, 200);

  for (let index = 0; index < 5; index += 1) {
    const bad = await worker.fetch(request("/api/facility-duty/update", "POST", {
      facilityId: FACILITY_ID, phone: "771234567", dutyStatus: "available", pin: "0000"
    }, undefined, "198.51.100.4"), env);
    assert.equal(bad.status, 401);
  }

  const limited = await worker.fetch(request("/api/facility-duty/update", "POST", {
    facilityId: FACILITY_ID, phone: "771234567", dutyStatus: "available", pin: "4826"
  }, undefined, "198.51.100.4"), env);
  assert.equal(limited.status, 429);

  const rotate = await worker.fetch(request("/admin/facility-duty", "POST", {
    facilityId: FACILITY_ID, facilityName: "مركز السعيد الطبي", pin: "7391"
  }, token), env);
  assert.equal(rotate.status, 200);
  const update = await worker.fetch(request("/api/facility-duty/update", "POST", {
    facilityId: FACILITY_ID, phone: "771234567", dutyStatus: "available", pin: "7391"
  }, undefined, "203.0.113.10"), env);
  assert.equal(update.status, 200);
});

test("facility phone reports are private until reviewed by a super administrator", async () => {
  const env = makeEnv();
  const token = await makeToken();
  const report = await worker.fetch(request("/api/facility-duty/report", "POST", {
    facilityId: FACILITY_ID, facilityName: "مركز السعيد الطبي", reason: "رقم الهاتف لا يجيب منذ عدة أيام", reportedPhone: "771234567"
  }), env);
  const reportBody = await report.json();
  assert.equal(report.status, 201);

  const adminList = await worker.fetch(request("/admin/facility-duty/reports", "GET", undefined, token), env);
  const rows = (await adminList.json()).reports;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].id, reportBody.id);
  assert.equal(rows[0].status, "open");

  const close = await worker.fetch(request("/admin/facility-duty/reports", "PATCH", {
    id: reportBody.id, action: "review"
  }, token), env);
  assert.equal(close.status, 200);
  assert.equal((await env.DB.reports.get(reportBody.id)).status, "reviewed");
});

test("official administration WhatsApp can be configured securely from the admin panel", async () => {
  const env = makeEnv();
  const token = await makeToken();

  const publicInitial = await worker.fetch(request("/api/gold-partner/config"), env);
  assert.equal((await publicInitial.json()).adminWhatsapp, "905365648731");

  const denied = await worker.fetch(request("/admin/app-settings", "POST", {
    adminWhatsapp: "+60183762776"
  }), env);
  assert.equal(denied.status, 401);

  const invalid = await worker.fetch(request("/admin/app-settings", "POST", {
    adminWhatsapp: "123"
  }, token), env);
  assert.equal(invalid.status, 400);

  const saved = await worker.fetch(request("/admin/app-settings", "POST", {
    adminWhatsapp: "+60183762776"
  }, token), env);
  assert.equal(saved.status, 200);

  const publicAfter = await worker.fetch(request("/api/gold-partner/config"), env);
  assert.equal((await publicAfter.json()).adminWhatsapp, "60183762776");

  const clear = await worker.fetch(request("/admin/app-settings", "POST", {
    adminWhatsapp: ""
  }, token), env);
  assert.equal(clear.status, 400);
  const publicAfterRejectedClear = await worker.fetch(request("/api/gold-partner/config"), env);
  assert.equal((await publicAfterRejectedClear.json()).adminWhatsapp, "60183762776");
});

test("facility duty updates accept Yemeni fixed-line numbers in local and international format", async () => {
  for (const phone of ["04123456", "+967 4 123 456"]) {
    const env = makeEnv();
    const token = await makeToken();
    const configured = await worker.fetch(request("/admin/facility-duty", "POST", {
      facilityId: FACILITY_ID, facilityName: "مركز السعيد الطبي", pin: "4826"
    }, token), env);
    assert.equal(configured.status, 200);

    const response = await worker.fetch(request("/api/facility-duty/update", "POST", {
      facilityId: FACILITY_ID, phone, dutyStatus: "available", pin: "4826"
    }), env);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.equal(body.facility.phone, "9674123456");
    assert.equal(body.facility.dutyStatus, "available");
  }
});
