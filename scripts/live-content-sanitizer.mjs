const TRACKING_PARAM = /^(utm_[a-z0-9_]+|fbclid|gclid|dclid|msclkid|mc_cid|mc_eid|igshid)$/i;
const fail = message => { throw new Error(message); };

export function sanitizePublicUrl(value, { allowMailto = false } = {}) {
  const raw = String(value || '').trim();
  if (!raw) return '';
  if (/^mailto:/i.test(raw)) {
    if (!allowMailto || !/^mailto:[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i.test(raw)) {
      fail('mailto: is allowed only for a validated email link. Other links must use HTTPS.');
    }
    return raw;
  }
  let url;
  try { url = new URL(raw); } catch { fail('Public links must be valid HTTPS URLs.'); }
  if (url.protocol !== 'https:' || url.username || url.password) fail('Public links must use HTTPS and cannot contain credentials.');
  for (const key of [...url.searchParams.keys()]) if (TRACKING_PARAM.test(key)) url.searchParams.delete(key);
  return url.href;
}

export function sanitizePublicData(value, key = '') {
  if (key && /private|internal|secret|moderator|admin.?note/i.test(key)) return undefined;
  if (Array.isArray(value)) return value.map(item => sanitizePublicData(item)).filter(item => item !== undefined);
  if (value && typeof value === 'object') {
    const result = {};
    for (const [childKey, child] of Object.entries(value)) {
      const safe = sanitizePublicData(child, childKey);
      if (safe !== undefined) result[childKey] = safe;
    }
    return result;
  }
  if (typeof value === 'string' && /^https?:\/\//i.test(value.trim())) return sanitizePublicUrl(value);
  if (typeof value === 'string' && /^mailto:/i.test(value.trim())) fail('mailto: is allowed only in links where platform=email.');
  return value;
}

export function sanitizeLinks(value) {
  if (!Array.isArray(value)) fail('--links must be a JSON array.');
  return value.map(link => {
    if (!link || typeof link !== 'object' || Array.isArray(link)) fail('Each public link must be an object.');
    const platform = String(link.platform || '').trim().toLowerCase();
    const url = sanitizePublicUrl(link.url, { allowMailto: platform === 'email' });
    const { url: _ignoredUrl, ...metadata } = link;
    return { ...sanitizePublicData(metadata), platform, url };
  });
}

export function sanitizeAttachments(value) {
  if (!Array.isArray(value)) fail('--attachments must be a JSON array.');
  return value.map(attachment => {
    if (!attachment || typeof attachment !== 'object' || Array.isArray(attachment)) fail('Each attachment must be an object.');
    const clean = sanitizePublicData(attachment);
    if (clean?.url) clean.url = sanitizePublicUrl(clean.url);
    return clean;
  });
}
