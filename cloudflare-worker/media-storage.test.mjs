import assert from "node:assert/strict";
import test from "node:test";
import { createImageKitUploadAuth, imageKitConfigured, signedImageKitUrl } from "./media-storage.js";

const env = {
  IMAGEKIT_CONFIG: JSON.stringify({
    publicKey: "public_testkey123456",
    privateKey: "private_testkey123456",
    urlEndpoint: "https://ik.imagekit.io/hubaish"
  })
};

test("ImageKit configuration is accepted only for valid HTTPS ImageKit endpoints and key shapes", () => {
  assert.equal(imageKitConfigured(env), true);
  assert.equal(imageKitConfigured({ IMAGEKIT_CONFIG: "not-json" }), false);
  assert.equal(imageKitConfigured({ IMAGEKIT_CONFIG: JSON.stringify({
    publicKey: "public_testkey123456", privateKey: "private_testkey123456",
    urlEndpoint: "http://ik.imagekit.io/hubaish"
  }) }), false);
  assert.equal(imageKitConfigured({ IMAGEKIT_CONFIG: JSON.stringify({
    publicKey: "public_testkey123456", privateKey: "private_testkey123456",
    urlEndpoint: "https://example.com"
  }) }), false);
});

test("ImageKit upload auth is signed server-side and forces private files", async () => {
  const auth = await createImageKitUploadAuth(env, {
    mediaType: "video", fileName: "وادي.mp4", mimeType: "video/mp4", size: 1024
  });
  assert.equal(auth.provider, "imagekit");
  assert.equal(auth.isPrivateFile, true);
  assert.equal(auth.maxBytes, 10 * 1024 * 1024);
  assert.match(auth.folder, /^\/hubaish\/review\/pending\/[0-9a-f-]{36}$/);
  assert.equal(auth.uploadUrl, "https://upload.imagekit.io/api/v1/files/upload");
  assert.equal(auth.signature.length, 40);
  assert.ok(auth.expire > Math.floor(Date.now() / 1000));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("private_testkey123456"), {name:"HMAC",hash:"SHA-1"}, false, ["sign"]);
  const bytes = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(auth.token + auth.expire)));
  assert.equal(auth.signature, [...bytes].map(value=>value.toString(16).padStart(2,"0")).join(""));
});

test("ImageKit upload auth rejects unsupported media types and files over the configured cap", async () => {
  await assert.rejects(
    createImageKitUploadAuth(env,{mediaType:"video",fileName:"movie.mov",mimeType:"video/quicktime",size:100}),
    error=>error.status===413
  );
  await assert.rejects(
    createImageKitUploadAuth(env,{mediaType:"video",fileName:"large.mp4",mimeType:"video/mp4",size:10*1024*1024+1}),
    error=>error.status===413
  );
});

test("ImageKit signed URL keeps private paths within the Hubaish pending namespace", async () => {
  const url = await signedImageKitUrl(env, "/hubaish/review/pending/123/movie.mp4", 90);
  const parsed = new URL(url);
  assert.equal(parsed.origin, "https://ik.imagekit.io");
  assert.equal(parsed.pathname, "/hubaish/hubaish/review/pending/123/movie.mp4");
  assert.match(parsed.searchParams.get("ik-s"), /^[a-f0-9]{40}$/);
  assert.ok(Number(parsed.searchParams.get("ik-t")) > Math.floor(Date.now()/1000));
  assert.equal(await signedImageKitUrl(env, "/other/private.mp4", 90), null);
  assert.equal(await signedImageKitUrl(env, "/hubaish/review/pending/../other.mp4", 90), null);
});
