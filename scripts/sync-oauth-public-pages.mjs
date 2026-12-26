import { readFileSync, writeFileSync } from 'node:fs';

const privacyPath = 'www/privacy-policy.html';
const deletionPath = 'www/data-deletion.html';
const workerPath = 'cloudflare-worker/oauth-public-pages.js';

let privacy = readFileSync(privacyPath, 'utf8');
const privacyUrl = 'https://hubaish-cms.baraagpt6.workers.dev/privacy-policy.html';
privacy = privacy.replace(/<link rel="canonical" href="[^"]*">/i, '<link rel="canonical" href="' + privacyUrl + '">');
privacy = privacy.replace(/<meta property="og:url" content="[^"]*">/i, '<meta property="og:url" content="' + privacyUrl + '">');
if (!privacy.includes('rel="canonical"')) {
  privacy = privacy.replace(/(<meta charset="utf-8">\s*)/i,
    '$1  <link rel="canonical" href="' + privacyUrl + '">\n  <meta property="og:url" content="' + privacyUrl + '">\n');
}
if (!privacy.includes('baraagpt6@gmail.com')) throw new Error('Privacy support address is not the approved address.');
writeFileSync(privacyPath, privacy, 'utf8');

let deletion = readFileSync(deletionPath, 'utf8');
const deletionUrl = 'https://hubaish-cms.baraagpt6.workers.dev/data-deletion.html';
 deletion = deletion.replace(/<link rel="canonical" href="[^"]*">/i, '<link rel="canonical" href="' + deletionUrl + '">');
 deletion = deletion.replace(/<meta property="og:url" content="[^"]*">/i, '<meta property="og:url" content="' + deletionUrl + '">');
if (!deletion.includes('application-release')) {
  deletion = deletion.replace(/(<meta charset="utf-8">\s*)/i,
    '$1  <meta name="application-release" content="1.0.428">\n  <meta name="application-version-code" content="446">\n  <meta name="application-release-label" content="v1.0.428 (Build 446)">\n');
}
if (!deletion.includes('name="description"')) {
  deletion = deletion.replace(/(<meta name="viewport"[^>]*>\s*)/i,
    '$1  <meta name="description" content="طريقة طلب حذف حسابك وبياناتك من تطبيق دليل حبيش الذكي، مع وسائل التواصل مع فريق الدعم.">\n');
}
if (!deletion.includes('rel="canonical"')) {
  deletion = deletion.replace(/(<meta name="viewport"[^>]*>\s*)/i,
    '$1  <link rel="canonical" href="' + deletionUrl + '">\n  <meta property="og:url" content="' + deletionUrl + '">\n');
}
if (!deletion.includes('baraagpt6@gmail.com')) throw new Error('Data deletion support address is not the approved address.');
writeFileSync(deletionPath, deletion, 'utf8');

let workerPages = readFileSync(workerPath, 'utf8');
for (const [name, html] of [
  ['OAUTH_PRIVACY_POLICY_HTML', privacy],
  ['OAUTH_DATA_DELETION_HTML', deletion]
]) {
  const start = workerPages.indexOf('export const ' + name);
  if (start < 0) throw new Error('Missing Worker export: ' + name);
  const end = workerPages.indexOf('\n', start);
  const lineEnd = end < 0 ? workerPages.length : end;
  const line = workerPages.slice(start, lineEnd);
  const match = line.match(/atob\('([A-Za-z0-9+/=]+)'\)/);
  if (!match) throw new Error('Could not find base64 payload for ' + name);
  const encoded = Buffer.from(html, 'utf8').toString('base64');
  const updated = line.replace(match[0], "atob('" + encoded + "')");
  workerPages = workerPages.slice(0, start) + updated + workerPages.slice(lineEnd);
}
writeFileSync(workerPath, workerPages, 'utf8');
console.log(JSON.stringify({
  privacyBytes: Buffer.byteLength(privacy),
  deletionBytes: Buffer.byteLength(deletion),
  privacyCanonical: privacyUrl,
  deletionCanonical: deletionUrl,
  workerEmbeddedPagesUpdated: 2
}, null, 2));
