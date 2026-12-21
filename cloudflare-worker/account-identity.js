const ACCOUNT_ROLES = new Set(["buyer","seller"]);
const ADMIN_ROLES = new Set(["super_admin","editor"]);
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OTP_KEY = "identity:otp:v1:";
const OTP_RATE_KEY = "identity:otp-rate:v1:";
const SESSION_KEY = "identity:session:v1:";
const MEDIA_KEY = "identity:media:v1:";
const PLAY_REVIEW_ACCOUNT_KEY = "identity:play-review-account:v1";
const RETIRED_BOUNCED_EMAILS = new Set(["play-review@sntechnologiesai.com"]);
const SESSION_TTL = 30 * 86400;
const UGC_TERMS_VERSION = "2026-12-09";

const json = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), {
  status,
  headers: {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    ...headers
  }
});

function clean(value, max = 180) {
  return String(value ?? "").replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}
function normalizeEmail(value) { return String(value || "").trim().toLowerCase().slice(0, 254); }
function randomBytes(size) { return crypto.getRandomValues(new Uint8Array(size)); }
function randomHex(size) { return [...randomBytes(size)].map(x => x.toString(16).padStart(2, "0")).join(""); }
function b64u(bytes) {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, Math.min(i + 0x8000, bytes.length)));
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function unb64u(value) {
  const raw = String(value || "").replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(raw + "===".slice((raw.length + 3) % 4)), ch => ch.charCodeAt(0));
}
async function digest(value) { return b64u(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value)))); }
async function hmac(value, secret) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64u(new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value))));
}
async function sign(payload, secret) {
  const body = b64u(encoder.encode(JSON.stringify(payload)));
  return body + "." + await hmac(body, secret);
}
async function verifySigned(token, secret) {
  try {
    const parts = String(token || "").split(".");
    if (parts.length !== 2) return null;
    const expected = await hmac(parts[0], secret);
    const left = encoder.encode(expected), right = encoder.encode(parts[1]);
    if (left.length !== right.length) return null;
    let diff = 0; for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
    if (diff !== 0) return null;
    const payload = JSON.parse(decoder.decode(unb64u(parts[0])));
    return Number(payload.exp) > Date.now() ? payload : null;
  } catch { return null; }
}
async function passwordHash(password, salt, iterations = 120000) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations, hash: "SHA-256" }, key, 256);
  return b64u(new Uint8Array(bits));
}
async function readBody(request, max = 16384) {
  const type = (request.headers.get("Content-Type") || "").toLowerCase();
  if (!type.startsWith("application/json")) throw Object.assign(new Error("Content-Type must be application/json."), { status: 415 });
  const length = Number(request.headers.get("Content-Length") || 0);
  if (length > max) throw Object.assign(new Error("Request body is too large."), { status: 413 });
  if (!request.body) throw Object.assign(new Error("JSON body required."), { status: 400 });
  const reader = request.body.getReader(), chunks = []; let size = 0;
  try {
    while (true) {
      const item = await reader.read(); if (item.done) break;
      size += item.value.byteLength;
      if (size > max) { await reader.cancel().catch(() => {}); throw Object.assign(new Error("Request body is too large."), { status: 413 }); }
      chunks.push(item.value);
    }
  } finally { try { reader.releaseLock(); } catch {} }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  try { return JSON.parse(decoder.decode(bytes)); }
  catch { throw Object.assign(new Error("Invalid UTF-8 JSON body."), { status: 400 }); }
}
function d1(env) {
  const database = env.IDENTITY_DB || env.DB;
  return database && typeof database.prepare === "function" ? database : null;
}
async function first(env, sql, params = []) {
  const db = d1(env); if (!db) throw Object.assign(new Error("Account database is not configured."), { status: 503 });
  return db.prepare(sql).bind(...params).first();
}
async function all(env, sql, params = []) {
  const db = d1(env); if (!db) throw Object.assign(new Error("Account database is not configured."), { status: 503 });
  const result = await db.prepare(sql).bind(...params).all();
  return Array.isArray(result?.results) ? result.results : [];
}
async function run(env, sql, params = []) {
  const db = d1(env); if (!db) throw Object.assign(new Error("Account database is not configured."), { status: 503 });
  return db.prepare(sql).bind(...params).run();
}
async function kvGet(env, key) {
  if (!env.ADMINS?.get) throw Object.assign(new Error("Identity KV storage is not configured."), { status: 503 });
  return env.ADMINS.get(key, "json");
}
async function kvPut(env, key, value, ttl) {
  if (!env.ADMINS?.put) throw Object.assign(new Error("Identity KV storage is not configured."), { status: 503 });
  return env.ADMINS.put(key, JSON.stringify(value), { expirationTtl: ttl });
}
function emailReady(env) {
  const senderEmail = String(env.AUTH_EMAIL_FROM || "").trim();
  return Boolean((env.RESEND_API_KEY || env.BREVO_API_KEY) && EMAIL.test(senderEmail));
}
function localTestAllowed(request, env) {
  if (String(env.AUTH_LOCAL_TEST_MODE || "").toLowerCase() !== "true") return false;
  const origin = request.headers.get("Origin") || "";
  try { const url = new URL(origin); return ["localhost", "127.0.0.1", "::1"].includes(url.hostname); }
  catch { return false; }
}
function publicUser(user) {
  return {
    id: user.id, email: user.email, displayName: user.display_name,
    role: user.role, emailVerified: Boolean(user.email_verified),
    status: user.status, createdAt: user.created_at
  };
}
async function loadUserByEmail(env, email) {
  return first(env, "SELECT * FROM account_users WHERE email = ? LIMIT 1", [email]);
}
async function loadUserById(env, id) {
  return first(env, "SELECT * FROM account_users WHERE id = ? LIMIT 1", [id]);
}
function playReviewEnabled(env) {
  const email = normalizeEmail(env.PLAY_REVIEW_EMAIL);
  const password = String(env.PLAY_REVIEW_PASSWORD || "");
  return String(env.PLAY_REVIEW_ENABLED || "") === "1" && EMAIL.test(email) && password.length >= 32;
}
function constantTimeTextEqual(leftValue, rightValue) {
  const left = encoder.encode(String(leftValue ?? ""));
  const right = encoder.encode(String(rightValue ?? ""));
  let difference = left.length ^ right.length;
  const length = Math.max(left.length, right.length);
  for (let index = 0; index < length; index++) difference |= (left[index] || 0) ^ (right[index] || 0);
  return difference === 0;
}
async function readPlayReviewMarker(env) {
  if (!env.ADMINS?.get) return null;
  try { return await env.ADMINS.get(PLAY_REVIEW_ACCOUNT_KEY, "json"); }
  catch { return null; }
}
function isPlayReviewAccountRow(user, email, marker) {
  return Boolean(user && marker && marker.email === email && marker.userId === user.id &&
    user.email === email && user.display_name === "Google Play Review Account" &&
    ACCOUNT_ROLES.has(user.role) && Number(user.email_verified) === 0 &&
    user.status === "active" && !user.password_hash && !user.password_salt && !user.google_subject);
}
async function isReservedPlayReviewEmail(env, email) {
  if (RETIRED_BOUNCED_EMAILS.has(email)) return true;
  if (normalizeEmail(env.PLAY_REVIEW_EMAIL) === email && EMAIL.test(email)) return true;
  const marker = await readPlayReviewMarker(env);
  return marker?.email === email;
}
async function ensurePlayReviewAccount(env, email) {
  if (!env.ADMINS?.get || !env.ADMINS?.put) throw Object.assign(new Error("Identity storage is not configured."), { status: 503 });
  let marker;
  try { marker = await env.ADMINS.get(PLAY_REVIEW_ACCOUNT_KEY, "json"); }
  catch { throw Object.assign(new Error("Identity storage is temporarily unavailable."), { status: 503 }); }

  const credentialDigest = await digest(env.PLAY_REVIEW_PASSWORD);
  if (marker && (marker.email !== email || !UUID.test(String(marker.userId || "")))) {
    throw Object.assign(new Error("The configured review account conflicts with its reserved identity."), { status: 409 });
  }
  if (marker && marker.passwordDigest !== credentialDigest) {
    marker.passwordDigest = credentialDigest;
    try { await env.ADMINS.put(PLAY_REVIEW_ACCOUNT_KEY, JSON.stringify(marker)); }
    catch { throw Object.assign(new Error("The review credentials could not be rotated safely."), { status: 503 }); }
  }
  if (!marker) {
    const existing = await loadUserByEmail(env, email);
    if (existing) throw Object.assign(new Error("The configured review email already belongs to another account."), { status: 409 });
    const id = crypto.randomUUID(), now = new Date().toISOString();
    await run(env, "INSERT INTO account_users(id,email,display_name,role,email_verified,status,google_subject,password_salt,password_hash,hash_iterations,created_at,updated_at) VALUES(?,?,?,'buyer',0,'active',NULL,NULL,NULL,120000,?,?) ON CONFLICT(email) DO NOTHING",
      [id, email, "Google Play Review Account", now, now]);
    const created = await loadUserByEmail(env, email);
    if (!created || created.id !== id || created.role !== "buyer" || Number(created.email_verified) !== 0 ||
        created.status !== "active" || created.password_hash || created.password_salt || created.google_subject) {
      throw Object.assign(new Error("The review account could not be provisioned safely."), { status: 409 });
    }
    marker = { email, userId: id, passwordDigest: credentialDigest };
    try {
      await env.ADMINS.put(PLAY_REVIEW_ACCOUNT_KEY, JSON.stringify(marker));
      const saved = await env.ADMINS.get(PLAY_REVIEW_ACCOUNT_KEY, "json");
      if (saved?.email !== email || saved?.userId !== id) throw new Error("Review marker verification failed.");
    } catch {
      await run(env, "DELETE FROM account_users WHERE id=? AND email=? AND email_verified=0", [id, email]).catch(() => {});
      throw Object.assign(new Error("The review account could not be reserved safely."), { status: 503 });
    }
    return created;
  }

  const byId = await loadUserById(env, marker.userId);
  const byEmail = await loadUserByEmail(env, email);
  if (byId && byEmail && byId.id !== byEmail.id) {
    throw Object.assign(new Error("The configured review email is attached to a different account."), { status: 409 });
  }
  let user = byId || byEmail;
  if (user && !isPlayReviewAccountRow(user, email, marker)) {
    throw Object.assign(new Error("The reserved review identity no longer matches its isolated account."), { status: 409 });
  }
  if (!user) {
    const now = new Date().toISOString();
    await run(env, "INSERT INTO account_users(id,email,display_name,role,email_verified,status,google_subject,password_salt,password_hash,hash_iterations,created_at,updated_at) VALUES(?,?,?,'buyer',0,'active',NULL,NULL,NULL,120000,?,?)",
      [marker.userId, email, "Google Play Review Account", now, now]);
    user = await loadUserById(env, marker.userId);
    if (!isPlayReviewAccountRow(user, email, marker)) {
      throw Object.assign(new Error("The deleted review account could not be recreated safely."), { status: 409 });
    }
  }
  return user;
}
async function issueSession(env, user, options = {}) {
  const id = crypto.randomUUID(), now = new Date().toISOString();
  const expiresAtMs = Date.now() + SESSION_TTL * 1000;
  const expiresAt = new Date(expiresAtMs).toISOString();
  const token = await sign({ typ: "hubaish-account", sub: user.id, role: user.role, sid: id, exp: expiresAtMs }, env.SESSION_SECRET);
  const tokenHash = await digest(token);
  const kvRecord = { userId: user.id, role: user.role, tokenHash, expiresAt, revokedAt: null, ...(options.playReview === true ? { playReview: true } : {}) };
  await kvPut(env, SESSION_KEY + id, kvRecord, SESSION_TTL);
  try {
    await run(env, "INSERT INTO account_sessions(id,user_id,token_hash,created_at,expires_at,revoked_at) VALUES(?,?,?,?,?,NULL)", [id, user.id, tokenHash, now, expiresAt]);
  } catch (error) {
    await env.ADMINS.delete(SESSION_KEY + id).catch(() => {});
    throw error;
  }
  return { token, expiresAt, user: publicUser(user) };
}
async function accountActor(request, env) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const payload = await verifySigned(token, env.SESSION_SECRET || "");
  if (!payload || payload.typ !== "hubaish-account" || !UUID.test(String(payload.sub || "")) || !UUID.test(String(payload.sid || ""))) return null;
  const tokenHash = await digest(token);
  const kvSession = await kvGet(env, SESSION_KEY + payload.sid).catch(() => null);
  if (!kvSession || kvSession.revokedAt || kvSession.userId !== payload.sub || kvSession.role !== payload.role ||
      kvSession.tokenHash !== tokenHash || Date.parse(kvSession.expiresAt) <= Date.now()) return null;
  const session = await first(env, "SELECT s.id, s.token_hash, s.expires_at, s.revoked_at, u.* FROM account_sessions s JOIN account_users u ON u.id=s.user_id WHERE s.id=? AND s.user_id=? LIMIT 1", [payload.sid, payload.sub]).catch(() => null);
  if (!session || session.revoked_at || session.status !== "active" || Date.parse(session.expires_at) <= Date.now()) return null;
  if (session.role !== payload.role || session.token_hash !== tokenHash) return null;
  if (kvSession.playReview === true) {
    if (!playReviewEnabled(env)) return null;
    const marker = await readPlayReviewMarker(env);
    const configuredEmail = normalizeEmail(env.PLAY_REVIEW_EMAIL);
    const credentialDigest = await digest(env.PLAY_REVIEW_PASSWORD);
    if (!marker || marker.userId !== session.id || marker.email !== configuredEmail ||
        marker.passwordDigest !== credentialDigest) return null;
  }
  return { ...publicUser(session), token, sessionId: payload.sid };
}
export async function resolveIdentityAccount(request, env) {
  return accountActor(request, env);
}
function isAdmin(actor) { return Boolean(actor && ADMIN_ROLES.has(actor.role)); }
async function adminActor(request, resolveAdmin) {
  try { const actor = await resolveAdmin?.(request); return isAdmin(actor) ? actor : null; } catch { return null; }
}
async function sendOtpEmail(env, email, code, purpose) {
  const senderEmail = String(env.AUTH_EMAIL_FROM || "").trim();
  const subject = purpose === "reset" ? "رمز استعادة كلمة المرور | دليل حبيش الذكي" : purpose === "register" ? "رمز التحقق لتأكيد حسابك | دليل حبيش الذكي" : "رمز تسجيل الدخول | دليل حبيش الذكي";
  const heading = purpose === "reset" ? "استعادة كلمة المرور" : purpose === "register" ? "تأكيد البريد الإلكتروني" : "تسجيل الدخول";
  const html = "<!doctype html><html lang=\"ar\" dir=\"rtl\"><head><meta charset=\"utf-8\"></head><body dir=\"rtl\" style=\"margin:0;background:#f7f5ef;padding:28px 12px;font-family:Arial,Tahoma,sans-serif;color:#0a2e24;direction:rtl;unicode-bidi:plaintext;text-align:right\">" +
    "<main dir=\"rtl\" style=\"max-width:520px;margin:0 auto;background:#fff;border:1px solid #e6d8ad;border-radius:20px;padding:28px;text-align:center;direction:rtl;unicode-bidi:plaintext\">" +
    "<div style=\"display:inline-block;padding:9px 15px;border-radius:14px;background:#082f24;color:#e8ca70;font-weight:700\">دليل حبيش الذكي</div>" +
    "<h1 dir=\"rtl\" style=\"font-size:22px;margin:22px 0 10px;color:#0a2e24;direction:rtl;unicode-bidi:plaintext;text-align:center\">" + heading + "</h1>" +
    "<p dir=\"rtl\" style=\"font-size:15px;line-height:1.9;color:#38584e;direction:rtl;unicode-bidi:embed;text-align:right\">استخدم رمز التحقق التالي لإكمال العملية. لا تشارك هذا الرمز مع أي شخص.&rlm;</p>" +
    "<div style=\"margin:22px auto;padding:18px 12px;border:1px solid #d4af37;border-radius:16px;background:#fbf8f0;direction:ltr\"><strong style=\"font-size:34px;letter-spacing:9px;color:#0a2e24\">" + code + "</strong></div>" +
    "<p dir=\"rtl\" style=\"font-size:13px;line-height:1.8;color:#52675f;direction:rtl;unicode-bidi:embed;text-align:right\">تنتهي صلاحية الرمز خلال 10 دقائق. إذا لم تطلب هذا الرمز، فتجاهل الرسالة.&rlm;</p>" +
    "<div dir=\"rtl\" style=\"margin-top:24px;padding-top:16px;border-top:1px solid #eee7d5;color:#7a887f;font-size:11px;direction:rtl;unicode-bidi:plaintext;text-align:center\">رسالة آلية من دليل حبيش الذكي</div></main></body></html>";
  const text = "دليل حبيش الذكي\n" + heading + "\nرمز التحقق: " + code + "\nتنتهي صلاحية الرمز خلال 10 دقائق. لا تشاركه مع أي شخص.";
  if (env.RESEND_API_KEY) {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", headers: { Authorization: "Bearer " + env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ from: senderEmail, to: [email], subject, html, text })
    });
    if (!response.ok) throw Object.assign(new Error("Email provider rejected the OTP message."), { status: 502 });
    return;
  }
  if (env.BREVO_API_KEY) {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST", headers: { "api-key": env.BREVO_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ sender: { name: "دليل حبيش الذكي", email: senderEmail }, to: [{ email }], subject, htmlContent: html, textContent: text })
    });
    if (!response.ok) {
      const providerText = await response.text().catch(() => "");
      let providerError = null;
      try { providerError = providerText ? JSON.parse(providerText) : null; } catch {}
      const providerMessage = String(providerError?.message || providerError?.error || "").replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]").slice(0, 180);
      console.error("Brevo OTP request rejected", JSON.stringify({ status: response.status, code: String(providerError?.code || "unknown").slice(0, 80), senderSyntaxValid: EMAIL.test(senderEmail), senderHasOuterWhitespace: senderEmail !== String(env.AUTH_EMAIL_FROM || ""), message: providerMessage || undefined }));
      throw Object.assign(new Error("Email provider rejected the OTP message."), { status: 502 });
    }
    return;
  }
  throw Object.assign(new Error("Email OTP is not configured on this Worker."), { status: 503 });
}
async function startOtp(request, env) {
  const body = await readBody(request), email = normalizeEmail(body.email);
  const purpose = String(body.purpose || "login");
  if (!EMAIL.test(email)) return json({ error: "Enter a valid email address." }, 400);
  if (await isReservedPlayReviewEmail(env, email)) return json({ error: "This review account uses the dedicated password sign-in method." }, 403);
  if (!["login", "register", "reset"].includes(purpose)) return json({ error: "Invalid OTP purpose." }, 400);
  if (purpose === "register" && !ACCOUNT_ROLES.has(String(body.role || "buyer"))) return json({ error: "Invalid account role." }, 400);
  if (purpose === "register" && !clean(body.displayName, 80)) return json({ error: "Name is required." }, 400);
  const user = await loadUserByEmail(env, email);
  if (purpose === "register" && user) return json({ error: "An account already exists for this email." }, 409);
  if (purpose !== "register" && (!user || user.status !== "active")) {
    return json({ ok: true, message: "If the account is eligible, a code will be sent." });
  }
  const localTest = localTestAllowed(request, env), hasProvider = emailReady(env);
  if (!hasProvider && !localTest) return json({ error: "Email verification is not configured yet. The administrator must configure RESEND_API_KEY or BREVO_API_KEY and AUTH_EMAIL_FROM." }, 503);
  const rateHash = await digest(email), rateKey = OTP_RATE_KEY + purpose + ":" + rateHash;
  let rate;
  try { rate = await kvGet(env, rateKey); }
  catch { return json({ error: "Identity storage is temporarily unavailable. Try again shortly." }, 503); }
  const now = Date.now();
  const cooldownRemaining = rate ? 60_000 - (now - Number(rate.lastSent || 0)) : 0;
  if (cooldownRemaining > 0) {
    const retryAfter = Math.max(1, Math.ceil(cooldownRemaining / 1000));
    return json({ error: "Wait before requesting another code.", retryAfter }, 429, { "Retry-After": String(retryAfter) });
  }
  const windowStart = rate && now - Number(rate.windowStart || 0) < 86400_000 ? Number(rate.windowStart) : now;
  const count = rate && windowStart === Number(rate.windowStart) ? Number(rate.count || 0) : 0;
  if (count >= 5) {
    const retryAfter = Math.max(1, Math.ceil((86400_000 - (now - windowStart)) / 1000));
    return json({ error: "Daily email-code limit reached.", retryAfter }, 429, { "Retry-After": String(retryAfter) });
  }
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, "0");
  const key = OTP_KEY + purpose + ":" + rateHash;
  const record = { email, purpose, role: purpose === "register" ? String(body.role || "buyer") : user?.role, displayName: clean(body.displayName, 80), codeHash: await hmac(email + ":" + purpose + ":" + code, env.SESSION_SECRET), attempts: 0, expiresAt: now + 600_000 };
  const nextRate = { count: count + 1, windowStart, lastSent: now };
  await kvPut(env, rateKey, nextRate, 86400);
  await kvPut(env, key, record, 600);
  if (hasProvider) {
    try { await sendOtpEmail(env, email, code, purpose); }
    catch (error) {
      await env.ADMINS.delete(key).catch(() => {});
      // A failed delivery must not lock out the user for the full resend cooldown.
      // Preserve the daily quota while resetting only the short cooldown timestamp.
      await kvPut(env, rateKey, { ...nextRate, lastSent: 0 }, 86400).catch(() => {});
      throw error;
    }
  }
  const debugDelivery = localTest && !hasProvider;
  return json({
    ok: true, expiresIn: 600, resendAfter: 60,
    message: debugDelivery ? "Local test code only. Do not use this mode in production." : "Verification code sent.",
    ...(debugDelivery ? { debugCode: code, debugLabel: "رمز تجريبي محلي" } : {})
  }, 200);
}
async function verifyOtp(request, env) {
  const body = await readBody(request), email = normalizeEmail(body.email), purpose = String(body.purpose || "login"), code = String(body.code || "").trim();
  if (!EMAIL.test(email) || !["login", "register", "reset"].includes(purpose) || !/^\d{6}$/.test(code)) return json({ error: "Enter the email address and six-digit code." }, 400);
  const key = OTP_KEY + purpose + ":" + await digest(email), record = await kvGet(env, key);
  if (!record || record.expiresAt < Date.now()) { await env.ADMINS?.delete(key); return json({ error: "The code expired. Request a new one." }, 410); }
  if (record.attempts >= 5) { await env.ADMINS?.delete(key); return json({ error: "Too many incorrect attempts. Request a new code." }, 429); }
  const actual = await hmac(email + ":" + purpose + ":" + code, env.SESSION_SECRET);
  if (actual !== record.codeHash) {
    record.attempts += 1;
    if (record.attempts >= 5) {
      await env.ADMINS.delete(key);
      return json({ error: "Too many incorrect attempts. Request a new code." }, 429);
    }
    await kvPut(env, key, record, Math.max(1, Math.ceil((record.expiresAt - Date.now()) / 1000)));
    return json({ error: "The verification code is incorrect." }, 401);
  }
  await env.ADMINS?.delete(key);
  if (purpose === "reset") {
    const resetToken = await sign({ typ: "hubaish-password-reset", email, exp: Date.now() + 600_000 }, env.SESSION_SECRET);
    return json({ ok: true, resetToken, expiresIn: 600 });
  }
  let user = await loadUserByEmail(env, email);
  if (purpose === "register") {
    if (user) return json({ error: "An account already exists for this email." }, 409);
    const id = crypto.randomUUID(), now = new Date().toISOString();
    user = { id, email, display_name: record.displayName || email.split("@")[0], role: record.role, email_verified: 1, status: "active", password_salt: null, password_hash: null, hash_iterations: 120000, created_at: now, updated_at: now };
    try {
      await run(env, "INSERT INTO account_users(id,email,display_name,role,email_verified,status,password_salt,password_hash,hash_iterations,created_at,updated_at) VALUES(?,?,?,?,1,'active',NULL,NULL,120000,?,?)", [id, email, user.display_name, user.role, now, now]);
    } catch { return json({ error: "Account creation failed. The email may already be registered." }, 409); }
    user = await loadUserById(env, id);
  } else if (!user || user.status !== "active") {
    return json({ error: "Account is not available." }, 403);
  }
  const session = await issueSession(env, user);
  return json({ ok: true, ...session });
}
async function resetPassword(request, env) {
  const body = await readBody(request), token = await verifySigned(body.resetToken, env.SESSION_SECRET || "");
  const password = String(body.password || "");
  if (!token || token.typ !== "hubaish-password-reset" || !EMAIL.test(token.email || "")) return json({ error: "Password-reset verification expired. Request a new code." }, 401);
  if (password.length < 12) return json({ error: "Password must contain at least 12 characters." }, 400);
  const salt = randomBytes(16), iterations = 120000, hash = await passwordHash(password, salt, iterations);
  const result = await run(env, "UPDATE account_users SET password_salt=?, password_hash=?, hash_iterations=?, updated_at=? WHERE email=? AND status='active'", [b64u(salt), hash, iterations, new Date().toISOString(), token.email]);
  if (!Number(result?.meta?.changes || 0)) return json({ error: "Account not found." }, 404);
  return json({ ok: true, message: "Password updated. Sign in with a new email code or password." });
}
async function passwordLogin(request, env) {
  const body = await readBody(request), email = normalizeEmail(body.email), password = String(body.password || "");
  if (!EMAIL.test(email) || password.length < 1) return json({ error: "Enter email and password." }, 400);

  const marker = await readPlayReviewMarker(env);
  const configuredEmail = normalizeEmail(env.PLAY_REVIEW_EMAIL);
  const isReviewEmail = email === configuredEmail || marker?.email === email;
  if (isReviewEmail) {
    if (!playReviewEnabled(env) || configuredEmail !== email ||
        !constantTimeTextEqual(password, env.PLAY_REVIEW_PASSWORD)) {
      return json({ error: "Email or password is incorrect." }, 401);
    }
    const user = await ensurePlayReviewAccount(env, email);
    return json({ ok: true, ...await issueSession(env, user, { playReview: true }) });
  }

  const user = await loadUserByEmail(env, email);
  if (!user || user.status !== "active" || !user.password_hash || !user.password_salt) return json({ error: "Email or password is incorrect." }, 401);
  const hash = await passwordHash(password, unb64(user.password_salt), Number(user.hash_iterations || 120000));
  if (hash !== user.password_hash) return json({ error: "Email or password is incorrect." }, 401);
  return json({ ok: true, ...await issueSession(env, user) });
}
function unb64(value) { return Uint8Array.from(atob(String(value || "").replace(/-/g, "+").replace(/_/g, "/") + "===".slice((String(value || "").length + 3) % 4)), ch => ch.charCodeAt(0)); }
async function googleLogin(request, env) {
  if (!env.GOOGLE_CLIENT_ID) return json({ error: "Google Sign-In is not configured on this Worker." }, 503);
  const body = await readBody(request), idToken = String(body.idToken || "");
  if (!idToken || idToken.length > 12000) return json({ error: "Google ID token is required." }, 400);
  const response = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken));
  if (!response.ok) return json({ error: "Google token verification failed." }, 401);
  const claims = await response.json(), email = normalizeEmail(claims.email);
  if (claims.aud !== env.GOOGLE_CLIENT_ID || claims.email_verified !== "true" || !EMAIL.test(email) || !claims.sub) return json({ error: "Google account verification failed." }, 401);
  let user = await loadUserByEmail(env, email);
  if (!user) {
    const now = new Date().toISOString(), id = crypto.randomUUID();
    await run(env, "INSERT INTO account_users(id,email,display_name,role,email_verified,status,google_subject,password_salt,password_hash,hash_iterations,created_at,updated_at) VALUES(?,?,?,'buyer',1,'active',?,NULL,NULL,120000,?,?)", [id, email, clean(claims.name || email.split("@")[0], 80), String(claims.sub), now, now]);
    user = await loadUserById(env, id);
  } else {
    if (user.status !== "active") return json({ error: "Account is not available." }, 403);
    if (user.google_subject && user.google_subject !== claims.sub) return json({ error: "Google account does not match this profile." }, 403);
    if (!user.google_subject) await run(env, "UPDATE account_users SET google_subject=?, email_verified=1, updated_at=? WHERE id=?", [String(claims.sub), new Date().toISOString(), user.id]);
    user = await loadUserById(env, user.id);
  }
  return json({ ok: true, ...await issueSession(env, user) });
}
async function requireAccount(request, env, allowed) {
  const actor = await accountActor(request, env);
  if (!actor) throw Object.assign(new Error("Account session expired. Sign in again."), { status: 401 });
  if (allowed && !allowed.includes(actor.role)) throw Object.assign(new Error("This feature is not available for this account role."), { status: 403 });
  return actor;
}
async function favoriteRoutes(request, env, path, actor) {
  if (path === "/identity/buyer/favorites" && request.method === "GET") {
    const rows = await all(env, "SELECT item_id,item_type,item_json,created_at FROM account_favorites WHERE user_id=? ORDER BY created_at DESC LIMIT 1000", [actor.id]);
    return json({ favorites: rows.map(row => ({ id: row.item_id, type: row.item_type, item: safeJson(row.item_json), createdAt: row.created_at })) });
  }
  if (path === "/identity/buyer/favorites" && request.method === "POST") {
    const body = await readBody(request, 64000), id = clean(body.id, 120), type = clean(body.type || "place", 40);
    if (!id) return json({ error: "Favorite item id is required." }, 400);
    if (body.remove === true) {
      await run(env, "DELETE FROM account_favorites WHERE user_id=? AND item_id=? AND item_type=?", [actor.id, id, type]);
      return json({ ok: true, removed: true });
    }
    const now = new Date().toISOString(), item = JSON.stringify(body.item && typeof body.item === "object" ? body.item : {});
    await run(env, "INSERT INTO account_favorites(user_id,item_id,item_type,item_json,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,item_id,item_type) DO UPDATE SET item_json=excluded.item_json,updated_at=excluded.updated_at", [actor.id, id, type, item, now, now]);
    return json({ ok: true });
  }
  return null;
}
function safeJson(value) { try { return JSON.parse(value || "{}"); } catch { return {}; } }
const SHOP_CONTACT_KEYS = new Set(["customer_service","inquiries","mobiles","accessories","solar_energy"]);
function normalizeShopContacts(value) {
  if (!Array.isArray(value) || value.length > 5) return null;
  const seen = new Set(), result = [];
  for (const entry of value) {
    const key = clean(entry?.key, 32), label = clean(entry?.label, 48);
    const phone = String(entry?.phone || "").replace(/[^+0-9]/g, "");
    const digits = phone.replace(/\D/g, "");
    if (!SHOP_CONTACT_KEYS.has(key) || seen.has(key) || !label ||
        !/^\+?[0-9]{7,15}$/.test(phone) || digits.length < 7 || digits.length > 15) return null;
    seen.add(key);
    result.push({ key, label, phone });
  }
  return result;
}
const SHOP_SOCIAL_HOSTS = Object.freeze({
  facebook: new Set(["facebook.com","m.facebook.com","fb.com"]),
  instagram: new Set(["instagram.com"]),
  whatsapp: new Set(["whatsapp.com","whatsapp.net"])
});
function normalizeShopSocialLinks(value) {
  if (!Array.isArray(value) || value.length > 3) return null;
  const seen = new Set(), result = [];
  for (const entry of value) {
    const platform = clean(entry?.platform, 24).toLowerCase();
    const raw = String(entry?.url || "").trim();
    if (!SHOP_SOCIAL_HOSTS[platform] || seen.has(platform) || !raw || raw.length > 500) return null;
    let url;
    try { url = new URL(raw); } catch { return null; }
    if (url.protocol !== "https:" || url.username || url.password ||
        (url.port && url.port !== "443") || !SHOP_SOCIAL_HOSTS[platform].has(url.hostname.toLowerCase().replace(/^www\./,""))) return null;
    if (platform === "whatsapp" && !url.pathname.startsWith("/channel/")) return null;
    if (platform === "facebook" && url.pathname === "/") return null;
    if (platform === "instagram" && url.pathname === "/") return null;
    seen.add(platform);
    result.push({
      platform,
      label: platform === "facebook" ? "فيسبوك" : platform === "instagram" ? "إنستغرام" : "قناة واتساب",
      url: url.href
    });
  }
  return result;
}
async function accountUserSafetyRoutes(request, env, path, actor) {
  if (path !== "/identity/account/user-blocks") return null;
  if (!actor) return json({ error: "Account session expired." }, 401);
  if (request.method === "GET") {
    const rows = await all(env, "SELECT b.blocked_user_id,b.created_at,u.display_name FROM account_user_blocks b INNER JOIN account_users u ON u.id=b.blocked_user_id WHERE b.blocker_user_id=? ORDER BY b.created_at DESC LIMIT 500", [actor.id]);
    return json({ blocks: rows.map(row => ({ userId: row.blocked_user_id, displayName: row.display_name || "", createdAt: row.created_at })) });
  }
  if (!["POST", "DELETE"].includes(request.method)) return json({ error: "Method not allowed." }, 405);
  const body = await readBody(request, 4096);
  const blockedUserId = String(body.blockedUserId || "").trim();
  if (!UUID.test(blockedUserId) || blockedUserId === actor.id) return json({ error: "User identifier is invalid." }, 400);
  const target = await first(env, "SELECT id FROM account_users WHERE id=? AND status='active'", [blockedUserId]);
  if (!target) return json({ error: "User account was not found." }, 404);
  if (request.method === "POST") {
    await run(env, "INSERT INTO account_user_blocks(blocker_user_id,blocked_user_id,created_at) VALUES(?,?,?) ON CONFLICT(blocker_user_id,blocked_user_id) DO NOTHING",
      [actor.id, blockedUserId, new Date().toISOString()]);
    return json({ ok: true, blocked: true, userId: blockedUserId });
  }
  await run(env, "DELETE FROM account_user_blocks WHERE blocker_user_id=? AND blocked_user_id=?", [actor.id, blockedUserId]);
  return json({ ok: true, blocked: false, userId: blockedUserId });
}
async function ugcConsentRoutes(request, env, path, actor) {
  if (path !== "/identity/ugc-consent") return null;
  if (!actor) return json({ error: "Account session expired." }, 401);
  if (request.method === "GET") {
    const consent = await first(env, "SELECT terms_version,accepted_at,accepted_client_version,accepted_client_code FROM account_ugc_consents WHERE user_id=?", [actor.id]);
    return json({ accepted: consent?.terms_version === UGC_TERMS_VERSION, termsVersion: UGC_TERMS_VERSION, consent: consent || null });
  }
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const body = await readBody(request, 4096);
  if (body.accept !== true || String(body.termsVersion || "") !== UGC_TERMS_VERSION) {
    return json({ error: "Review and accept the current community terms before contributing." }, 400);
  }
  const acceptedAt = new Date().toISOString();
  const clientVersion = clean(request.headers.get("X-Hubaish-App-Version") || "", 32);
  const clientCode = Number(request.headers.get("X-Hubaish-App-Code") || 0);
  await run(env, "INSERT INTO account_ugc_consents(user_id,terms_version,accepted_at,accepted_client_version,accepted_client_code) VALUES(?,?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET terms_version=excluded.terms_version,accepted_at=excluded.accepted_at,accepted_client_version=excluded.accepted_client_version,accepted_client_code=excluded.accepted_client_code",
    [actor.id, UGC_TERMS_VERSION, acceptedAt, clientVersion, Number.isInteger(clientCode) && clientCode > 0 ? clientCode : null]);
  return json({ ok: true, accepted: true, termsVersion: UGC_TERMS_VERSION, acceptedAt });
}
async function accountBlockRoutes(request, env, path, actor) {
  if (path !== "/identity/account/blocks") return null;
  if (!actor) return json({ error: "Account session expired." }, 401);
  if (request.method === "GET") {
    const rows = await all(env, "SELECT content_type,content_id,created_at FROM account_content_blocks WHERE user_id=? ORDER BY created_at DESC LIMIT 500", [actor.id]);
    return json({ blocks: rows });
  }
  const body = await readBody(request, 4096);
  const contentType = String(body.contentType || "").trim();
  const contentId = clean(body.contentId, 100);
  if (!["marketplace","shop","product","service","job","media_directory","landmark","library"].includes(contentType) || !contentId) {
    return json({ error: "Content type or identifier is invalid." }, 400);
  }
  if (request.method === "POST") {
    await run(env, "INSERT INTO account_content_blocks(user_id,content_type,content_id,created_at) VALUES(?,?,?,?) ON CONFLICT(user_id,content_type,content_id) DO NOTHING",
      [actor.id, contentType, contentId, new Date().toISOString()]);
    return json({ ok: true, hidden: true });
  }
  if (request.method === "DELETE") {
    await run(env, "DELETE FROM account_content_blocks WHERE user_id=? AND content_type=? AND content_id=?", [actor.id, contentType, contentId]);
    return json({ ok: true, hidden: false });
  }
  return json({ error: "Method not allowed." }, 405);
}
async function sellerRoutes(request, env, path, actor) {
  if (path === "/identity/seller/shop" && request.method === "GET") {
    const shop = await first(env, "SELECT * FROM seller_shops WHERE seller_id=? LIMIT 1", [actor.id]);
    const contacts = Array.isArray(safeJson(shop?.contacts_json)) ? safeJson(shop.contacts_json) : [];
    const socialLinks = Array.isArray(safeJson(shop?.social_links_json)) ? safeJson(shop.social_links_json) : [];
    return json({ shop: shop ? { ...shop, images: safeJson(shop.images_json), mapsUrl: shop.maps_url, contacts, socialLinks } : null });
  }
  if (path === "/identity/seller/shop" && request.method === "POST") {
    const body = await readBody(request), name = clean(body.name, 100), uzlah = clean(body.uzlahName, 80), mapsUrl = String(body.mapsUrl || "");
    if (body.publishConsent !== true) return json({ error: "Confirm that the shop profile may be reviewed and published after approval." }, 400);
    const category = clean(body.category, 60), description = clean(body.description, 1000), contact = clean(body.contact, 40);
    const allowedShopCategories = new Set(["coffee","honey","food","shop","family","craft","artisan","service","books","book","electronics","phones","solar"]);
    if (category && !allowedShopCategories.has(category)) return json({ error: "Shop category is not supported." }, 400);
    const contacts = body.contacts === undefined ? null : normalizeShopContacts(body.contacts);
    if (body.contacts !== undefined && !contacts) return json({ error: "Shop department contacts are invalid." }, 400);
    const socialLinks = body.socialLinks === undefined ? null : normalizeShopSocialLinks(body.socialLinks);
    if (body.socialLinks !== undefined && !socialLinks) return json({ error: "Shop social links are invalid." }, 400);
    const imagesJson = JSON.stringify(Array.isArray(body.images) ? body.images.slice(0, 5) : []);
    if (!name || !uzlah) return json({ error: "Shop name and sub-district are required." }, 400);
    if (mapsUrl && !validMapsUrl(mapsUrl)) return json({ error: "Use a valid Google Maps HTTPS link." }, 400);
    const now = new Date().toISOString();
    const existing = await first(env, "SELECT * FROM seller_shops WHERE seller_id=? LIMIT 1", [actor.id]);
    const contactsJson = JSON.stringify(contacts ?? (Array.isArray(safeJson(existing?.contacts_json)) ? safeJson(existing.contacts_json) : []));
    const socialLinksJson = JSON.stringify(socialLinks ?? (Array.isArray(safeJson(existing?.social_links_json)) ? safeJson(existing.social_links_json) : []));
    if (!existing) {
      const id = crypto.randomUUID();
      await run(env, "INSERT INTO seller_shops(id,seller_id,name,category,description,uzlah_name,maps_url,contact,images_json,contacts_json,social_links_json,status,is_verified,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,'pending',0,?,?)",
        [id, actor.id, name, category, description, uzlah, mapsUrl, contact, imagesJson, contactsJson, socialLinksJson, now, now]);
      return json({ ok: true, id, status: "pending", reviewRequired: true }, 201);
    }
    const existingContactsJson = JSON.stringify(Array.isArray(safeJson(existing.contacts_json)) ? safeJson(existing.contacts_json) : []);
    const existingSocialLinksJson = JSON.stringify(Array.isArray(safeJson(existing.social_links_json)) ? safeJson(existing.social_links_json) : []);
    const changedSensitive = name !== String(existing.name || "") || uzlah !== String(existing.uzlah_name || "") || contact !== String(existing.contact || "") || contactsJson !== existingContactsJson || socialLinksJson !== existingSocialLinksJson;
    if (existing.status === "approved" && changedSensitive) {
      const proposed = { name, category, description, uzlahName: uzlah, mapsUrl, contact, contacts: JSON.parse(contactsJson), socialLinks: JSON.parse(socialLinksJson), images: JSON.parse(imagesJson) };
      const pending = await first(env, "SELECT id FROM seller_shop_profile_reviews WHERE shop_id=? AND status='pending' ORDER BY created_at DESC LIMIT 1", [existing.id]);
      if (pending) {
        await run(env, "UPDATE seller_shop_profile_reviews SET proposed_json=?,created_at=? WHERE id=?", [JSON.stringify(proposed), now, pending.id]);
      } else {
        await run(env, "INSERT INTO seller_shop_profile_reviews(id,shop_id,seller_id,proposed_json,status,created_at) VALUES(?,?,?,?,'pending',?)",
          [crypto.randomUUID(), existing.id, actor.id, JSON.stringify(proposed), now]);
      }
      // Publish only non-sensitive edits immediately. The approved name, location and phone stay unchanged until review.
      await run(env, "UPDATE seller_shops SET category=?,description=?,maps_url=?,images_json=?,updated_at=? WHERE id=? AND seller_id=?",
        [category, description, mapsUrl, imagesJson, now, existing.id, actor.id]);
      return json({ ok: true, id: existing.id, status: "approved", profileReview: "pending", reviewRequired: true, visibleProfileUnchanged: true });
    }
    const nextStatus = existing.status === "rejected" ? "pending" : existing.status;
    await run(env, "UPDATE seller_shops SET name=?,category=?,description=?,uzlah_name=?,maps_url=?,contact=?,images_json=?,contacts_json=?,social_links_json=?,status=?,updated_at=? WHERE id=? AND seller_id=?",
      [name, category, description, uzlah, mapsUrl, contact, imagesJson, contactsJson, socialLinksJson, nextStatus, now, existing.id, actor.id]);
    return json({ ok: true, id: existing.id, status: nextStatus, reviewRequired: nextStatus === "pending" });
  }
  if (path === "/identity/seller/products" && request.method === "GET") {
    const products = await all(env, "SELECT id,shop_id,title,description,category,price,currency,image_ids_json,status,created_at,updated_at FROM seller_products WHERE seller_id=? ORDER BY created_at DESC LIMIT 300", [actor.id]);
    return json({ products: products.map(item => ({ ...item, imageIds: safeJson(item.image_ids_json) })) });
  }
  if (path === "/identity/seller/products" && request.method === "POST") {
    const body = await readBody(request), title = clean(body.title, 120), description = clean(body.description, 1000), price = Number(body.price), shopId = String(body.shopId || "");
    if (body.publishConsent !== true) return json({ error: "Confirm that this product may be reviewed and published after approval." }, 400);
    if (!title || !Number.isFinite(price) || price < 0 || price > 100000000 || !UUID.test(shopId)) return json({ error: "Product details are invalid." }, 400);
    const shop = await first(env, "SELECT id FROM seller_shops WHERE id=? AND seller_id=?", [shopId, actor.id]);
    if (!shop) return json({ error: "Create your shop before adding products." }, 409);
    const id = crypto.randomUUID(), now = new Date().toISOString();
    await run(env, "INSERT INTO seller_products(id,shop_id,seller_id,title,description,category,price,currency,image_ids_json,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,'pending',?,?)", [id, shopId, actor.id, title, description, clean(body.category, 60), price, String(body.currency || "YER"), JSON.stringify(Array.isArray(body.imageIds) ? body.imageIds.slice(0, 5) : []), now, now]);
    return json({ ok: true, id, status: "pending" }, 201);
  }
  if (path === "/identity/seller/discounts" && request.method === "GET") {
    const discounts = await all(env, "SELECT id,product_id,title,percent,valid_from,valid_until,status,created_at,updated_at FROM seller_discounts WHERE seller_id=? ORDER BY created_at DESC LIMIT 300", [actor.id]);
    return json({ discounts });
  }
  if (path === "/identity/seller/discounts" && request.method === "POST") {
    const body = await readBody(request), productId = String(body.productId || ""), title = clean(body.title, 120), percent = Number(body.percent);
    if (body.publishConsent !== true) return json({ error: "Confirm that this discount may be reviewed and published after approval." }, 400);
    if (!UUID.test(productId) || !title || !Number.isFinite(percent) || percent <= 0 || percent >= 90) return json({ error: "Discount details are invalid." }, 400);
    const product = await first(env, "SELECT id FROM seller_products WHERE id=? AND seller_id=?", [productId, actor.id]);
    if (!product) return json({ error: "Product was not found." }, 404);
    const id = crypto.randomUUID(), now = new Date().toISOString();
    await run(env, "INSERT INTO seller_discounts(id,product_id,seller_id,title,percent,valid_from,valid_until,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,'pending',?,?)", [id, productId, actor.id, title, percent, clean(body.validFrom, 40), clean(body.validUntil, 40), now, now]);
    return json({ ok: true, id, status: "pending" }, 201);
  }
  return null;
}
function validMapsUrl(value) {
  try { const url = new URL(value); return url.protocol === "https:" && ["google.com", "www.google.com", "maps.google.com", "maps.app.goo.gl"].includes(url.hostname); }
  catch { return false; }
}
async function publicRoutes(request, env, path) {
  if (path === "/identity/public/media-directory" && request.method === "GET") {
    const rows = await all(env, "SELECT id,media_id,display_name,topic,platform,url,kind,created_at FROM media_directory_requests WHERE status='approved' ORDER BY created_at DESC LIMIT 300");
    const items = await Promise.all(rows.map(async row => {
      let photo = "";
      if (row.media_id) {
        const media = await first(env, "SELECT kv_key,status FROM account_media WHERE id=? LIMIT 1", [row.media_id]).catch(() => null);
        if (media?.status === "approved") photo = String((await kvGet(env, media.kv_key).catch(() => null))?.dataUrl || "");
      }
      return { id: row.id, name: row.display_name, topic: row.topic, platform: row.platform, url: row.url, kind: row.kind, photo, local: false, badge: "اقتراح معتمد", createdAt: row.created_at };
    }));
    return json({ items });
  }
  if (path === "/identity/public/shops" && request.method === "GET") {
    const rows = await all(env, "SELECT id,name,category,description,uzlah_name,maps_url,contact,images_json,contacts_json,social_links_json,is_verified FROM seller_shops WHERE status='approved' ORDER BY created_at DESC LIMIT 200");
    const products = await all(env, "SELECT p.id,p.shop_id,p.title,p.description,p.category,p.price,p.currency,p.image_ids_json FROM seller_products p INNER JOIN seller_shops s ON s.id=p.shop_id WHERE s.status='approved' AND p.status='approved' ORDER BY p.created_at DESC LIMIT 1000");
    const discounts = await all(env, "SELECT d.id,d.product_id,d.title,d.percent,d.valid_from,d.valid_until FROM seller_discounts d INNER JOIN seller_shops s ON s.seller_id=d.seller_id WHERE s.status='approved' AND d.status='approved' ORDER BY d.created_at DESC LIMIT 1000");
    const productsByShop = new Map(), discountsByProduct = new Map();
    for (const item of products) {
      const group = productsByShop.get(item.shop_id) || [];
      group.push({ ...item, imageIds: safeJson(item.image_ids_json) });
      productsByShop.set(item.shop_id, group);
    }
    for (const item of discounts) {
      const group = discountsByProduct.get(item.product_id) || [];
      group.push(item); discountsByProduct.set(item.product_id, group);
    }
    return json({ shops: rows.map(row => ({
      id: row.id, name: row.name, category: row.category, description: row.description,
      uzlahName: row.uzlah_name, mapsUrl: row.maps_url, contact: row.contact,
      contacts: Array.isArray(safeJson(row.contacts_json)) ? safeJson(row.contacts_json) : [],
      socialLinks: Array.isArray(safeJson(row.social_links_json)) ? safeJson(row.social_links_json) : [],
      images: safeJson(row.images_json), verified: Boolean(row.is_verified),
      products: productsByShop.get(row.id) || [],
      discounts: (productsByShop.get(row.id) || []).flatMap(item => discountsByProduct.get(item.id) || [])
    })) });
  }
  if (path === "/identity/public/shop" && request.method === "GET") {
    const id = new URL(request.url).searchParams.get("id") || "";
    if (!UUID.test(id)) return json({ error: "Shop id is invalid." }, 400);
    const shop = await first(env, "SELECT id,name,category,description,uzlah_name,maps_url,contact,images_json,contacts_json,social_links_json,is_verified FROM seller_shops WHERE id=? AND status='approved'", [id]);
    if (!shop) return json({ error: "Shop not found." }, 404);
    const products = await all(env, "SELECT id,title,description,category,price,currency,image_ids_json FROM seller_products WHERE shop_id=? AND status='approved' ORDER BY created_at DESC LIMIT 200", [id]);
    const discounts = await all(env, "SELECT id,product_id,title,percent,valid_from,valid_until FROM seller_discounts WHERE seller_id=(SELECT seller_id FROM seller_shops WHERE id=?) AND status='approved'", [id]);
    return json({ shop: { id: shop.id, name: shop.name, category: shop.category, description: shop.description, uzlahName: shop.uzlah_name, mapsUrl: shop.maps_url, contact: shop.contact, contacts: Array.isArray(safeJson(shop.contacts_json)) ? safeJson(shop.contacts_json) : [], socialLinks: Array.isArray(safeJson(shop.social_links_json)) ? safeJson(shop.social_links_json) : [], images: safeJson(shop.images_json), verified: Boolean(shop.is_verified) }, products: products.map(item => ({ ...item, imageIds: safeJson(item.image_ids_json) })), discounts });
  }
  return null;
}
function mediaPlatform(value) {
  try {
    const url = new URL(String(value || ""));
    if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return "";
    const host = url.hostname.toLowerCase().replace(/^www\./, "");
    if (["facebook.com", "m.facebook.com", "fb.com"].includes(host)) return "facebook";
    if (host === "instagram.com") return "instagram";
    if (host === "youtube.com" || host === "youtu.be") return "youtube";
    if (host === "whatsapp.com" || host === "whatsapp.net") return "whatsapp";
    return "";
  } catch { return ""; }
}
async function mediaDirectoryRoutes(request, env, path, actor) {
  if (path === "/identity/media-directory" && request.method === "GET") {
    const rows = await all(env, "SELECT id,media_id,display_name,topic,platform,url,kind,status,created_at FROM media_directory_requests WHERE owner_id=? ORDER BY created_at DESC LIMIT 100", [actor.id]);
    return json({ items: rows });
  }
  if (path === "/identity/media-directory" && request.method === "POST") {
    const body = await readBody(request, 8192);
    if (body.publishConsent !== true) return json({ error: "Confirm that the media-directory suggestion may be published after approval." }, 400);
    const name = clean(body.name, 120), topic = clean(body.topic, 160), url = String(body.url || "").trim();
    const kind = ["page", "group"].includes(String(body.kind || "")) ? String(body.kind) : "page";
    const platform = mediaPlatform(url);
    if (!name || !topic || !platform || (new URL(url).pathname === "/" && !new URL(url).search)) {
      return json({ error: "Enter a name, topic and a supported HTTPS social profile link." }, 400);
    }
    const mediaId = String(body.mediaId || "");
    if (mediaId) {
      if (!UUID.test(mediaId)) return json({ error: "Media id is invalid." }, 400);
      const media = await first(env, "SELECT id FROM account_media WHERE id=? AND owner_id=? AND status='pending' LIMIT 1", [mediaId, actor.id]);
      if (!media) return json({ error: "The uploaded image is not available for this account." }, 400);
    }
    const normalized = new URL(url); normalized.hash = "";
    const existing = await first(env, "SELECT id FROM media_directory_requests WHERE url=? AND status IN ('pending','approved') LIMIT 1", [normalized.toString()]);
    if (existing) return json({ error: "This social link is already submitted or published." }, 409);
    const id = crypto.randomUUID(), now = new Date().toISOString();
    await run(env, "INSERT INTO media_directory_requests(id,owner_id,media_id,display_name,topic,platform,url,kind,status,created_at,publish_consent,consented_at) VALUES(?,?,?,?,?,?,?,?, 'pending', ?,1,?)",
      [id, actor.id, mediaId || null, name, topic, platform, normalized.toString(), kind, now, now]);
    return json({ ok: true, id, status: "pending", message: "Your suggestion has been sent for review." }, 201);
  }
  return null;
}
async function mediaRoute(request, env, path, actor, admin = null) {
  if (path === "/identity/media" && request.method === "GET") {
    const id = new URL(request.url).searchParams.get("id") || "";
    if (!UUID.test(id)) return json({ error: "Media id is invalid." }, 400);
    const row = await first(env, "SELECT owner_id,status,kv_key,mime_type FROM account_media WHERE id=? LIMIT 1", [id]);
    if (!row) return json({ error: "Media not found." }, 404);
    if (row.status !== "approved" && (!actor || actor.id !== row.owner_id) && !isAdmin(admin)) return json({ error: "Media is awaiting review." }, 403);
    const stored = await kvGet(env, row.kv_key);
    if (!stored?.dataUrl) return json({ error: "Media storage is unavailable." }, 404);
    return json({ id, mimeType: row.mime_type, dataUrl: stored.dataUrl, status: row.status });
  }
  if (path === "/identity/media" && request.method === "POST") {
    if (!actor) return json({ error: "Sign in before uploading photos." }, 401);
    const body = await readBody(request, 300000), mime = String(body.mimeType || ""), data = String(body.dataUrl || "");
    if (!["image/jpeg", "image/png", "image/webp"].includes(mime) || !data.startsWith("data:" + mime + ";base64,")) return json({ error: "Only JPEG, PNG and WebP images are supported." }, 400);
    const base64 = data.slice(data.indexOf(",") + 1), approxBytes = Math.floor(base64.length * 3 / 4);
    if (!approxBytes || approxBytes > 180 * 1024 || !/^[A-Za-z0-9+/]+=*$/.test(base64)) return json({ error: "Compress the image below 180 KB before upload." }, 413);
    let binary; try { binary = atob(base64); } catch { return json({ error: "Image data is invalid." }, 400); }
    const bytes = Uint8Array.from(binary, ch => ch.charCodeAt(0));
    const png = mime === "image/png" && bytes.length >= 8 && [137,80,78,71,13,10,26,10].every((value,index) => bytes[index] === value);
    const jpeg = mime === "image/jpeg" && bytes.length >= 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    const webp = mime === "image/webp" && bytes.length >= 12 && decoder.decode(bytes.slice(0,4)) === "RIFF" && decoder.decode(bytes.slice(8,12)) === "WEBP";
    if (!png && !jpeg && !webp) return json({ error: "Image content does not match its MIME type." }, 400);
    const id = crypto.randomUUID(), now = new Date().toISOString(), type = ["tourism", "shop", "product", "memory", "contribution"].includes(body.mediaType) ? body.mediaType : "contribution";
    await kvPut(env, MEDIA_KEY + id, { mimeType: mime, dataUrl: data, ownerId: actor.id, createdAt: now }, 180 * 86400);
    await run(env, "INSERT INTO account_media(id,owner_id,media_type,mime_type,byte_size,status,kv_key,metadata_json,created_at) VALUES(?,?,?,?,?,'pending',?,?,?)", [id, actor.id, type, mime, approxBytes, MEDIA_KEY + id, JSON.stringify({ title: clean(body.title, 120), uzlahName: clean(body.uzlahName, 80), attribution: clean(body.attribution, 180), sourceUrl: clean(body.sourceUrl, 500) }), now]);
    return json({ ok: true, id, status: "pending", message: "Photo uploaded and held for administrator review." }, 201);
  }
  return null;
}
async function moderationRoutes(request, env, path, resolveAdmin) {
  if (path !== "/identity/admin/review" && path !== "/identity/admin/review-counts" && path !== "/identity/admin/accounts") return null;
  const admin = await adminActor(request, resolveAdmin);
  if (!admin) return json({ error: "Admin session required." }, 401);
  if (path === "/identity/admin/review-counts" && request.method === "GET") {
    const [shops,products,discounts,media,shopProfiles,mediaDirectory,reports] = await Promise.all([
      first(env,"SELECT COUNT(*) AS total FROM seller_shops WHERE status='pending'"),
      first(env,"SELECT COUNT(*) AS total FROM seller_products WHERE status='pending'"),
      first(env,"SELECT COUNT(*) AS total FROM seller_discounts WHERE status='pending'"),
      first(env,"SELECT COUNT(*) AS total FROM account_media WHERE status='pending'"),
      first(env,"SELECT COUNT(*) AS total FROM seller_shop_profile_reviews WHERE status='pending'"),
      first(env,"SELECT COUNT(*) AS total FROM media_directory_requests WHERE status='pending'"),
      first(env,"SELECT COUNT(*) AS total FROM community_reports WHERE status='open'")
    ]);
    const counts = { shops:Number(shops?.total||0),products:Number(products?.total||0),discounts:Number(discounts?.total||0),media:Number(media?.total||0),shopProfiles:Number(shopProfiles?.total||0),mediaDirectory:Number(mediaDirectory?.total||0),reports:Number(reports?.total||0) };
    return json({ counts, total:Object.values(counts).reduce((sum,value)=>sum+value,0), updatedAt:new Date().toISOString() });
  }
  if (path === "/identity/admin/review" && request.method === "GET") {
    const [shops, products, discounts, media, shopProfiles, mediaDirectory] = await Promise.all([
      all(env, "SELECT id,name AS title,uzlah_name AS location,status,created_at,'shop' AS type FROM seller_shops WHERE status='pending' ORDER BY created_at LIMIT 150"),
      all(env, "SELECT id,title,category,status,created_at,'product' AS type FROM seller_products WHERE status='pending' ORDER BY created_at LIMIT 150"),
      all(env, "SELECT id,title,product_id AS target,status,created_at,'discount' AS type FROM seller_discounts WHERE status='pending' ORDER BY created_at LIMIT 150"),
      all(env, "SELECT id,media_type AS type,status,created_at,metadata_json FROM account_media WHERE status='pending' ORDER BY created_at LIMIT 150"),
      all(env, "SELECT r.id,r.shop_id AS target,s.name AS title,s.uzlah_name AS location,r.status,r.created_at,'shop_profile' AS type,r.proposed_json FROM seller_shop_profile_reviews r JOIN seller_shops s ON s.id=r.shop_id WHERE r.status='pending' ORDER BY r.created_at LIMIT 150"),
      all(env, "SELECT id,media_id AS target,display_name AS title,topic,platform,url,kind,status,created_at,'media_directory' AS type FROM media_directory_requests WHERE status='pending' ORDER BY created_at LIMIT 150")
    ]);
    return json({ items: [...shops, ...products, ...discounts, ...media.map(item => ({ ...item, metadata: safeJson(item.metadata_json) })), ...shopProfiles.map(item => ({ ...item, proposed: safeJson(item.proposed_json) })), ...mediaDirectory] });
  }
  if (path === "/identity/admin/review" && request.method === "PATCH") {
    const body = await readBody(request), id = String(body.id || ""), type = String(body.type || ""), action = String(body.action || "");
    if (!UUID.test(id) || !["shop", "shop_profile", "product", "discount", "media", "media_directory"].includes(type) || !["approve", "reject", "hide"].includes(action)) return json({ error: "Review action is invalid." }, 400);
    if (action === "hide" && type !== "media_directory") return json({ error: "Hide is supported only for media-directory entries." }, 400);
    const status = action === "approve" ? "approved" : action === "hide" ? "hidden" : "rejected";
    const now = new Date().toISOString();
    if (type === "media_directory") {
      const requestRow = await first(env, "SELECT id,media_id FROM media_directory_requests WHERE id=? AND status='pending' LIMIT 1", [id]);
      if (!requestRow) return json({ error: "Pending media-directory suggestion was not found." }, 404);
      await run(env, "UPDATE media_directory_requests SET status=?,reviewed_at=?,reviewed_by=? WHERE id=?", [status,now,admin.username,id]);
      if (requestRow.media_id) await run(env, "UPDATE account_media SET status=?,reviewed_at=?,reviewed_by=? WHERE id=?", [action === "approve" ? "approved" : action === "hide" ? "archived" : "rejected",now,admin.username,requestRow.media_id]);
      return json({ ok:true,id,type,status });
    }
    if (type === "shop_profile") {
      const review = await first(env, "SELECT id,shop_id,seller_id,proposed_json FROM seller_shop_profile_reviews WHERE id=? AND status='pending' LIMIT 1", [id]);
      if (!review) return json({ error: "Pending shop profile review was not found." }, 404);
      if (action === "approve") {
        const proposed = safeJson(review.proposed_json);
        const approvedContacts = proposed.contacts === undefined ? [] : normalizeShopContacts(proposed.contacts);
        const approvedSocialLinks = proposed.socialLinks === undefined ? [] : normalizeShopSocialLinks(proposed.socialLinks);
        if (!clean(proposed.name,100) || !clean(proposed.uzlahName,80) || (proposed.mapsUrl && !validMapsUrl(proposed.mapsUrl)) ||
            !approvedContacts || !approvedSocialLinks) return json({ error: "The proposed shop profile is invalid." }, 400);
        await run(env, "UPDATE seller_shops SET name=?,category=?,description=?,uzlah_name=?,maps_url=?,contact=?,images_json=?,contacts_json=?,social_links_json=?,updated_at=? WHERE id=? AND seller_id=?",
          [clean(proposed.name,100),clean(proposed.category,60),clean(proposed.description,1000),clean(proposed.uzlahName,80),String(proposed.mapsUrl||""),clean(proposed.contact,40),JSON.stringify(Array.isArray(proposed.images)?proposed.images.slice(0,5):[]),JSON.stringify(approvedContacts),JSON.stringify(approvedSocialLinks),now,review.shop_id,review.seller_id]);
      }
      await run(env, "UPDATE seller_shop_profile_reviews SET status=?,reviewed_at=?,reviewed_by=? WHERE id=?", [status,now,admin.username,id]);
      return json({ ok: true, id, type, status, visibleProfileUpdated: action === "approve" });
    }
    const table = { shop: "seller_shops", product: "seller_products", discount: "seller_discounts", media: "account_media" }[type];
    const verified = body.verified === true ? 1 : 0;
    if (type === "media") await run(env, "UPDATE account_media SET status=?,reviewed_at=?,reviewed_by=? WHERE id=?", [status, now, admin.username, id]);
    else await run(env, "UPDATE " + table + " SET status=?, updated_at=?" + (type === "shop" ? ", is_verified=?" : "") + " WHERE id=?", type === "shop" ? [status, now, verified, id] : [status, now, id]);
    const row = await first(env, "SELECT id FROM " + table + " WHERE id=?", [id]);
    if (!row) return json({ error: "Review item not found." }, 404);
    return json({ ok: true, id, status });
  }
  if (path === "/identity/admin/accounts" && request.method === "GET") {
    const users = await all(env, "SELECT id,email,display_name,role,status,email_verified,created_at FROM account_users ORDER BY created_at DESC LIMIT 500");
    return json({ users });
  }
  if (path === "/identity/admin/accounts" && request.method === "PATCH") {
    if (admin.role !== "super_admin") return json({ error: "Only the super administrator may block accounts." }, 403);
    const body = await readBody(request), id = String(body.id || ""), status = String(body.status || "");
    if (!UUID.test(id) || !["active", "suspended"].includes(status)) return json({ error: "Account status is invalid." }, 400);
    const result = await run(env, "UPDATE account_users SET status=?,updated_at=? WHERE id=?", [status, new Date().toISOString(), id]);
    if (!Number(result?.meta?.changes || 0)) return json({ error: "Account not found." }, 404);
    return json({ ok: true, id, status });
  }
  return null;
}
async function handleAccount(request, env, path, resolveAdmin, beforeDeleteAccount) {
  const actor = await accountActor(request, env);
  if (path === "/identity/me" && request.method === "GET") return actor ? json({ user: publicUser(await loadUserById(env, actor.id)) }) : json({ error: "Account session expired." }, 401);
  if (path === "/identity/account/delete" && request.method === "POST") {
    if (!actor) return json({ error: "Account session expired." }, 401);
    const body = await readBody(request);
    if (normalizeEmail(body.confirmEmail) !== actor.email) return json({ error: "Type your account email exactly to confirm permanent deletion." }, 400);
    let relatedRecords={};
    try { relatedRecords=await beforeDeleteAccount?.(actor)||{}; }
    catch { return json({ error: "تعذر حذف سجلات الحساب المرتبطة. لم يتم حذف الحساب." }, 503); }
    const sessions = await all(env, "SELECT id FROM account_sessions WHERE user_id=?", [actor.id]);
    const media = await all(env, "SELECT id,kv_key FROM account_media WHERE owner_id=?", [actor.id]);
    for (const item of sessions) await env.ADMINS.delete(SESSION_KEY + item.id).catch(() => {});
    for (const item of media) if (item.kv_key) await env.ADMINS.delete(item.kv_key).catch(() => {});
    const result = await run(env, "DELETE FROM account_users WHERE id=? AND email=?", [actor.id, actor.email]);
    if (!Number(result?.meta?.changes || 0)) return json({ error: "Account could not be deleted. Refresh your session and try again." }, 409);
    return json({ ok: true, deleted: true, deletedAt: new Date().toISOString(), removed: { sessions:sessions.length, media:media.length, ...relatedRecords, cascadingIdentityRecords:true } });
  }
  const clientVersionParts = String(request.headers.get("X-Hubaish-App-Version") || "").split(".").map(Number);
  const clientBuildCode = Number(request.headers.get("X-Hubaish-App-Code") || 0);
  const clientIs420OrNewer = clientVersionParts.length === 3 && clientVersionParts.every(Number.isInteger) &&
    (clientVersionParts[0] > 1 ||
      (clientVersionParts[0] === 1 && clientVersionParts[1] > 0) ||
      (clientVersionParts[0] === 1 && clientVersionParts[1] === 0 && clientVersionParts[2] >= 420));
  const accountContribution = request.method === "POST" &&
    (path.startsWith("/identity/seller/") || path === "/identity/media" || path === "/identity/media-directory");
  if (accountContribution && String(env.REQUIRE_UGC_CONSENT || "") === "1" && clientIs420OrNewer && clientBuildCode >= 438) {
    if (!actor) return json({ error: "سجّل الدخول قبل المساهمة.", code: "UGC_ACCOUNT_REQUIRED" }, 401);
    if (!env.DB?.prepare) return json({ error: "خدمة حفظ موافقة المجتمع غير متاحة حالياً.", code: "UGC_CONSENT_STORAGE_UNAVAILABLE" }, 503);
    const accepted = await first(env, "SELECT terms_version FROM account_ugc_consents WHERE user_id=?", [actor.id]);
    if (accepted?.terms_version !== UGC_TERMS_VERSION) return json({ error: "يجب مراجعة شروط المجتمع والموافقة عليها قبل المساهمة.", code: "UGC_CONSENT_REQUIRED", termsVersion: UGC_TERMS_VERSION }, 428);
  }
  if (path === "/identity/account/blocks" && ["GET","POST","DELETE"].includes(request.method)) return await accountBlockRoutes(request, env, path, actor);
  if (path === "/identity/account/user-blocks" && ["GET","POST","DELETE"].includes(request.method)) return await accountUserSafetyRoutes(request, env, path, actor);
  if (path === "/identity/ugc-consent" && ["GET","POST"].includes(request.method)) return await ugcConsentRoutes(request, env, path, actor);
  if (path === "/identity/account/upgrade" && request.method === "POST") {
    if (!actor) return json({ error: "Account session expired." }, 401);
    if (actor.role === "seller") return json({ ok: true, alreadySeller: true, user: publicUser(await loadUserById(env, actor.id)) });
    if (actor.role !== "buyer") return json({ error: "Only buyer accounts may request seller access." }, 403);
    const now = new Date().toISOString();
    const changed = await run(env, "UPDATE account_users SET role='seller',updated_at=? WHERE id=? AND role='buyer' AND status='active'", [now, actor.id]);
    if (!Number(changed?.meta?.changes || 0)) return json({ error: "Account role could not be updated. Refresh your session and try again." }, 409);
    await run(env, "UPDATE account_sessions SET revoked_at=? WHERE user_id=? AND revoked_at IS NULL", [now, actor.id]);
    const user = await loadUserById(env, actor.id);
    if (!user || user.role !== "seller") return json({ error: "Seller role update could not be verified." }, 500);
    const previousSession = await kvGet(env, SESSION_KEY + actor.sessionId).catch(() => null);
    const session = await issueSession(env, user, { playReview: previousSession?.playReview === true });
    return json({ ok: true, upgraded: true, ...session }, 200);
  }
  if (path === "/identity/logout" && request.method === "POST") {
    if (!actor) return json({ ok: true });
    await env.ADMINS.delete(SESSION_KEY + actor.sessionId);
    await run(env, "UPDATE account_sessions SET revoked_at=? WHERE id=? AND revoked_at IS NULL", [new Date().toISOString(), actor.sessionId]);
    return json({ ok: true });
  }
  if (path.startsWith("/identity/buyer/")) {
    if (!actor) return json({ error: "Account session expired." }, 401);
    if (actor.role !== "buyer") return json({ error: "Buyer account required." }, 403);
    const favorite = await favoriteRoutes(request, env, path, actor);
    if (favorite) return favorite;
    if (path === "/identity/buyer/job-applications" && request.method === "POST") {
      const body = await readBody(request), jobId = clean(body.jobId, 100), message = clean(body.message, 1500);
      if (!jobId) return json({ error: "Job id is required." }, 400);
      const job = await first(env, "SELECT id FROM jobs WHERE id=? AND status='approved'", [jobId]);
      if (!job) return json({ error: "Only a published job can receive applications." }, 404);
      const id = crypto.randomUUID();
      await run(env, "INSERT INTO account_job_applications(id,user_id,job_id,message,status,created_at) VALUES(?,?,?,?,'submitted',?)", [id, actor.id, jobId, message, new Date().toISOString()]);
      return json({ ok: true, id }, 201);
    }
    return json({ error: "Identity route not found." }, 404);
  }
  if (path.startsWith("/identity/seller/")) {
    if (!actor) return json({ error: "Account session expired." }, 401);
    if (actor.role !== "seller") return json({ error: "Seller account required." }, 403);
    const result = await sellerRoutes(request, env, path, actor);
    return result || json({ error: "Identity route not found." }, 404);
  }
  if (path === "/identity/media-directory" && (request.method === "GET" || request.method === "POST")) {
    if (!actor) return json({ error: "Sign in before submitting a media-directory suggestion." }, 401);
    return await mediaDirectoryRoutes(request, env, path, actor);
  }
  if (path === "/identity/media" && (request.method === "GET" || request.method === "POST")) return mediaRoute(request, env, path, actor, await adminActor(request, resolveAdmin));
  return null;
}
export async function handleIdentityRoute(request, env, url, resolveAdmin, beforeDeleteAccount) {
  const path = url.pathname;
  if (!path.startsWith("/identity/")) return null;
  try {
    if (path === "/identity/config" && request.method === "GET") {
      return json({ emailEnabled: emailReady(env), googleEnabled: Boolean(env.GOOGLE_CLIENT_ID), googleClientId: env.GOOGLE_CLIENT_ID ? String(env.GOOGLE_CLIENT_ID) : "", localTestModeAvailable: localTestAllowed(request, env), roles: ["visitor", "buyer", "seller", "super_admin", "editor"] });
    }
    if (path === "/identity/auth/otp/start" && request.method === "POST") return await startOtp(request, env);
    if (path === "/identity/auth/otp/verify" && request.method === "POST") return await verifyOtp(request, env);
    if (path === "/identity/auth/password/login" && request.method === "POST") return await passwordLogin(request, env);
    if (path === "/identity/auth/password/reset" && request.method === "POST") return await resetPassword(request, env);
    if (path === "/identity/auth/google" && request.method === "POST") return await googleLogin(request, env);
    if (path.startsWith("/identity/public/")) return await publicRoutes(request, env, path);
    if (path === "/identity/admin/review" || path === "/identity/admin/review-counts" || path === "/identity/admin/accounts") return await moderationRoutes(request, env, path, resolveAdmin);
    return await handleAccount(request, env, path, resolveAdmin, beforeDeleteAccount);
  } catch (error) {
    const status = Number(error?.status) || 500;
    return json({ error: status < 500 ? clean(error.message, 180) : "Identity service temporarily unavailable." }, status);
  }
}
