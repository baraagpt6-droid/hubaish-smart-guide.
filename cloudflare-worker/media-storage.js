const encoder = new TextEncoder();

function readConfig(env) {
  let value;
  try { value = JSON.parse(String(env?.IMAGEKIT_CONFIG || "")); } catch { return null; }
  const publicKey = String(value?.publicKey || "").trim();
  const privateKey = String(value?.privateKey || "").trim();
  let urlEndpoint = String(value?.urlEndpoint || "").trim().replace(/\/$/, "");
  try {
    const url = new URL(urlEndpoint);
    if (url.protocol !== "https:" || !/^ik\.imagekit\.io$/i.test(url.hostname) || url.username || url.password) return null;
  } catch { return null; }
  if (!/^public_[A-Za-z0-9_-]{8,}$/.test(publicKey) || !/^private_[A-Za-z0-9_-]{8,}$/.test(privateKey)) return null;
  return { publicKey, privateKey, urlEndpoint };
}

async function hmacHex(secret, value) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
  return [...signature].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

function basicAuth(privateKey) {
  return "Basic " + btoa(privateKey + ":");
}

export function imageKitConfigured(env) {
  return !!readConfig(env);
}

export async function createImageKitUploadAuth(env, { mediaType, fileName, mimeType, size } = {}) {
  const config = readConfig(env);
  if (!config) return null;
  const type = mediaType === "video" ? "video" : mediaType === "photo" ? "photo" : "";
  const allowed = type === "video"
    ? ["video/mp4", "video/webm"]
    : ["image/jpeg", "image/png", "image/webp"];
  const maximum = 10 * 1024 * 1024;
  if (!type || !allowed.includes(String(mimeType || "")) || !Number.isSafeInteger(Number(size)) || Number(size) <= 0 || Number(size) > maximum) {
    const error = new Error("نوع الملف أو حجمه غير مسموح به. الحد الأعلى 10 ميغابايت.");
    error.status = 413;
    throw error;
  }
  const token = crypto.randomUUID();
  const expire = Math.floor(Date.now() / 1000) + 300;
  const signature = await hmacHex(config.privateKey, token + expire);
  const submissionId = crypto.randomUUID();
  const extension = type === "video" ? (mimeType === "video/webm" ? "webm" : "mp4") : (mimeType === "image/png" ? "png" : mimeType === "image/webp" ? "webp" : "jpg");
  const safeName = String(fileName || ("hubaish-" + type + "." + extension))
    .replace(/[^\p{L}\p{N}._-]/gu, "_").slice(0, 100) || ("hubaish-" + type + "." + extension);
  return {
    provider: "imagekit",
    publicKey: config.publicKey,
    token,
    expire,
    signature,
    uploadUrl: "https://upload.imagekit.io/api/v1/files/upload",
    folder: "/hubaish/review/pending/" + submissionId,
    fileName: safeName,
    isPrivateFile: true,
    useUniqueFileName: true,
    submissionId,
    maxBytes: maximum
  };
}

export async function getImageKitFileDetails(env, fileId) {
  const config = readConfig(env);
  const id = String(fileId || "").trim();
  if (!config || !/^[A-Za-z0-9_-]{6,160}$/.test(id)) return null;
  const response = await fetch("https://api.imagekit.io/v1/files/" + encodeURIComponent(id), {
    headers: { Authorization: basicAuth(config.privateKey), Accept: "application/json" },
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) return null;
  const file = await response.json().catch(() => null);
  if (!file || typeof file !== "object") return null;
  return {
    fileId: String(file.fileId || id),
    filePath: String(file.filePath || ""),
    url: String(file.url || ""),
    fileType: String(file.fileType || ""),
    mimeType: String(file.mimeType || file.mime || ""),
    size: Number(file.size || 0),
    isPrivateFile: file.isPrivateFile === true
  };
}

export async function signedImageKitUrl(env, filePath, ttlSeconds = 300) {
  const config = readConfig(env);
  const path = String(filePath || "");
  if (!config || !/^\/hubaish\/review\/pending\/[A-Za-z0-9_./-]{1,240}$/.test(path) || path.includes("..")) return null;
  const expire = Math.floor(Date.now() / 1000) + Math.min(3600, Math.max(30, Number(ttlSeconds) || 300));
  const signature = await hmacHex(config.privateKey, path + expire);
  const url = new URL(config.urlEndpoint + path);
  url.searchParams.set("ik-t", String(expire));
  url.searchParams.set("ik-s", signature);
  return url.toString();
}

export async function deleteImageKitFile(env, fileId) {
  const config = readConfig(env);
  const id = String(fileId || "").trim();
  if (!config || !/^[A-Za-z0-9_-]{6,160}$/.test(id)) return false;
  const response = await fetch("https://api.imagekit.io/v1/files/" + encodeURIComponent(id), {
    method: "DELETE",
    headers: { Authorization: basicAuth(config.privateKey), Accept: "application/json" },
    signal: AbortSignal.timeout(12000)
  });
  return response.status === 204 || response.status === 200;
}

export async function fetchImageKitPrivateMedia(env, attachment, request) {
  const url = await signedImageKitUrl(env, attachment?.filePath, 300);
  if (!url) return new Response(JSON.stringify({ error: "Private media is unavailable." }), { status: 404, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  const requestHeaders = {};
  const range = request.headers.get("Range");
  if (range && /^bytes=\d*-\d*$/.test(range)) requestHeaders.Range = range;
  let upstream;
  try {
    upstream = await fetch(url, { headers: requestHeaders, signal: AbortSignal.timeout(30000) });
  } catch {
    return new Response(JSON.stringify({ error: "Media provider is temporarily unavailable." }), { status: 503, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
  if (![200, 206, 416].includes(upstream.status)) {
    return new Response(JSON.stringify({ error: "Media provider could not serve this file." }), { status: upstream.status === 404 ? 404 : 503, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
  }
  const headers = new Headers();
  for (const name of ["Content-Type", "Content-Length", "Content-Range", "Accept-Ranges", "Last-Modified"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("Cache-Control", "private, no-store");
  headers.set("Content-Disposition", "inline");
  return new Response(upstream.body, { status: upstream.status, headers });
}


// Stable adapter contract: routes depend on these methods, not a vendor SDK.
export const mediaStorage = Object.freeze({
  configured: imageKitConfigured,
  createUploadAuth: createImageKitUploadAuth,
  getFileDetails: getImageKitFileDetails,
  signedPrivateUrl: signedImageKitUrl,
  deleteFile: deleteImageKitFile,
  fetchPrivateMedia: fetchImageKitPrivateMedia
});
