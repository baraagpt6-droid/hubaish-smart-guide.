#!/usr/bin/env node
import { readFile } from 'node:fs/promises';
import { basename, extname, resolve } from 'node:path';

const worker = String(process.env.HUBAISH_WORKER_URL || 'https://hubaish-cms.baraagpt6.workers.dev').replace(/\/+$/, '');
const token = String(process.env.HUBAISH_ADMIN_TOKEN || '').trim();
const allowedSections = new Set([
  'initiatives','contributions','hubaish_pen','media_directory','news','ads',
  'digital_library','events','quick_access','service_cards','banners',
  'announcements','heritage','library','schools','campaigns','ambassadors'
]);
const usage = () => {
  process.stdout.write([
    'Usage:',
    '  node scripts/publish-live-content.mjs upsert --section initiatives --slug clean-village --title "..." --body "..."',
    '  node scripts/publish-live-content.mjs upload ./icon.webp',
    '  node scripts/publish-live-content.mjs config ./app-config.json',
    '  node scripts/publish-live-content.mjs delete --id <uuid>',
    '',
    'Required environment:',
    '  HUBAISH_ADMIN_TOKEN  super_admin bearer token',
    'Optional environment:',
    '  HUBAISH_WORKER_URL  defaults to the configured hubaish-cms Worker URL'
  ].join('\n') + '\n');
};
const fail = message => { throw new Error(message); };
const parseArgs = argv => {
  const result = {};
  for (let i = 0; i < argv.length; i += 1) {
    const item = argv[i];
    if (!item.startsWith('--')) continue;
    const key = item.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith('--')) { result[key] = next; i += 1; }
    else result[key] = true;
  }
  return result;
};
async function api(path, options = {}) {
  const response = await fetch(worker + path, {
    ...options,
    headers: {
      Accept: 'application/json',
      Authorization: 'Bearer ' + token,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(options.headers || {})
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) fail(body.error || ('Worker request failed: HTTP ' + response.status));
  return body;
}
const jsonValue = (value, fallback) => {
  if (value === undefined) return fallback;
  try { return JSON.parse(value); } catch { fail('Invalid JSON supplied for --' + value); }
};
async function main() {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === '--help' || command === 'help') { usage(); return; }
  if (!/^https:\/\//i.test(worker)) fail('HUBAISH_WORKER_URL must use HTTPS.');
  if (!token) fail('Set HUBAISH_ADMIN_TOKEN to a super_admin session token. The token is never printed.');
  if (command === 'upsert') {
    const args = parseArgs(rest);
    const section = String(args.section || '');
    const slug = String(args.slug || '');
    const title = String(args.title || '').trim();
    if (!allowedSections.has(section)) fail('Unknown section. See the supported sections in the runbook.');
    if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(slug) || !title) fail('--slug and --title are required.');
    const payload = {
      section, slug, title,
      type: String(args.type || 'custom'),
      body: String(args.body || ''),
      summary: String(args.summary || ''),
      icon_url: String(args['icon-url'] || ''),
      image_url: String(args['image-url'] || ''),
      status: String(args.status || 'published'),
      is_active: args.inactive === true || String(args.active).toLowerCase() === 'false' ? false : true,
      sort_order: Number(args['sort-order'] || 0),
      data: jsonValue(args.data, {}),
      links: jsonValue(args.links, []),
      attachments: jsonValue(args.attachments, [])
    };
    const listing = await api('/admin/app-content?section=' + encodeURIComponent(section));
    const existing = (listing.items || []).find(item => item.slug === slug);
    const saved = existing
      ? await api('/admin/app-content/' + encodeURIComponent(existing.id), { method: 'PATCH', body: JSON.stringify(payload) })
      : await api('/admin/app-content', { method: 'POST', body: JSON.stringify(payload) });
    process.stdout.write(JSON.stringify({
      ok: true,
      action: existing ? 'updated' : 'created',
      id: saved.id,
      version: saved.version,
      section,
      slug
    }, null, 2) + '\n');
    return;
  }
  if (command === 'config') {
    const file = rest[0];
    if (!file) fail('Pass a JSON config file path.');
    const config = JSON.parse(await readFile(resolve(file), 'utf8'));
    const saved = await api('/admin/app-config', { method: 'PUT', body: JSON.stringify({ config }) });
    process.stdout.write(JSON.stringify({ ok: true, version: saved.version, updated_at: saved.updated_at }, null, 2) + '\n');
    return;
  }
  if (command === 'upload') {
    const file = rest[0];
    if (!file) fail('Pass an image file path.');
    const path = resolve(file);
    const bytes = await readFile(path);
    if (bytes.byteLength > 350 * 1024) fail('Image must be 350 KB or smaller.');
    const mime = ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' })[extname(path).toLowerCase()];
    if (!mime) fail('Only JPEG, PNG or WebP files are accepted.');
    const saved = await api('/admin/app-media', {
      method: 'POST',
      body: JSON.stringify({ mime_type: mime, data_url: 'data:' + mime + ';base64,' + bytes.toString('base64') })
    });
    process.stdout.write(JSON.stringify({ ok: true, id: saved.id, url: saved.url, version: saved.version, file: basename(path) }, null, 2) + '\n');
    return;
  }
  if (command === 'delete') {
    const args = parseArgs(rest);
    const id = String(args.id || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) fail('Pass a valid content UUID with --id.');
    const result = await api('/admin/app-content/' + encodeURIComponent(id), { method: 'DELETE' });
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    return;
  }
  usage();
  fail('Unknown command: ' + command);
}
main().catch(error => {
  process.stderr.write(String(error?.message || 'Publish failed.') + '\n');
  process.exitCode = 1;
});
