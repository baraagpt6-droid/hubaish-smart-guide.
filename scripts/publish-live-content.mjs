#!/usr/bin/env node
import { readFile, mkdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { basename, extname, resolve } from 'node:path';
import { homedir } from 'node:os';
import { spawnSync } from 'node:child_process';
import { sanitizePublicData, sanitizePublicText, sanitizePublicUrl, sanitizeLinks, sanitizeAttachments } from './live-content-sanitizer.mjs';

const worker = String(process.env.HUBAISH_WORKER_URL || 'https://hubaish-cms.baraagpt6.workers.dev').replace(/\/+$/, '');
const token = String(process.env.HUBAISH_ADMIN_TOKEN || '').trim();
const allowedSections = new Set([
  'initiatives','contributions','hubaish_pen','media_directory','news','ads',
  'digital_library','events','quick_access','service_cards','banners',
  'announcements','heritage','library','schools','campaigns','ambassadors','emergency_numbers',
  'merchants_creators_services'
]);
const allowedQuickIcons = new Set([
  'districts','places','library','market','services','gallery',
  'media','initiatives','nabd','memory','schools'
]);
const usage = () => {
  process.stdout.write([
    'Usage:',
    '  node scripts/publish-live-content.mjs upsert --section initiatives --slug clean-village --title "..." --body "..." [--backup]',
    '  node scripts/publish-live-content.mjs upload ./icon.webp',
    '  node scripts/publish-live-content.mjs welcome-audio ./welcome-ar.mp3',
    '  node scripts/publish-live-content.mjs welcome-audio --off',
    '  node scripts/publish-live-content.mjs icon --key services ./services.webp',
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
  try { return JSON.parse(value); } catch { fail('Invalid JSON supplied for command option.'); }
};
function samePublicRecord(existing, payload) {
  if (!existing) return false;
  const comparable = {
    title: existing.title || '',
    type: existing.type || 'custom',
    body: existing.body || '',
    summary: existing.summary || '',
    icon_url: existing.icon_url || '',
    image_url: existing.image_url || '',
    status: existing.status || 'published',
    is_active: existing.is_active === true,
    sort_order: Number(existing.sort_order || 0),
    data: existing.data || {},
    links: existing.links || [],
    attachments: existing.attachments || []
  };
  return JSON.stringify(comparable) === JSON.stringify(payload);
}
async function publicJson(path) {
  const response = await fetch(worker + path, {
    method: 'GET',
    headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
    cache: 'no-store',
    credentials: 'omit'
  });
  if (response.status !== 200) fail('Public verification requires HTTP 200; received ' + response.status + '.');
  return response.json();
}
async function backupD1(reason) {
  const base = process.env.HUBAISH_D1_BACKUP_DIR || process.env.LOCALAPPDATA || homedir();
  const folder = resolve(base, 'Hubaish-D1-Backups');
  await mkdir(folder, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const output = resolve(folder, 'hubaish-smart-guide-' + stamp + '-' + reason + '.sql');
  const args = [
    '--yes', 'wrangler@4', 'd1', 'export', 'hubaish-smart-guide',
    '--remote', '--config', 'cloudflare-worker/wrangler.toml',
    '--output', output, '--skip-confirmation'
  ];
  const command = process.platform === 'win32' ? 'npx.cmd' : 'npx';
  const result = spawnSync(command, args, { cwd: resolve('.'), encoding: 'utf8', windowsHide: true });
  if (result.status !== 0) fail('D1 backup failed. No data write was attempted. ' + String(result.stderr || result.stdout || '').slice(0, 600));
  const file = await readFile(output);
  if (!file.length) fail('D1 backup file is empty. No data write was attempted.');
  return { path: output, bytes: file.length, sha256: createHash('sha256').update(file).digest('hex') };
}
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
      section, slug, title: sanitizePublicText(title),
      type: String(args.type || 'custom'),
      body: sanitizePublicText(args.body || ''),
      summary: sanitizePublicText(args.summary || ''),
      icon_url: sanitizePublicUrl(args['icon-url']),
      image_url: sanitizePublicUrl(args['image-url']),
      status: String(args.status || 'published'),
      is_active: args.inactive === true || String(args.active).toLowerCase() === 'false' ? false : true,
      sort_order: Number(args['sort-order'] || 0),
      data: sanitizePublicData(jsonValue(args.data, {})),
      links: sanitizeLinks(jsonValue(args.links, [])),
      attachments: sanitizeAttachments(jsonValue(args.attachments, []))
    };
    const publicCopy = JSON.stringify({ title, body: payload.body, summary: payload.summary, data: payload.data, links: payload.links, attachments: payload.attachments });
    if (/معاذ الزوقري 1/i.test(publicCopy)) fail('The private seed note is not publishable.');
    const beforeConfig = await publicJson('/public/app-config');
    const versionBefore = Number(beforeConfig.config_version || 0);
    const listing = await api('/admin/app-content?section=' + encodeURIComponent(section));
    const existing = (listing.items || []).find(item => item.slug === slug);
    const unchanged = samePublicRecord(existing, payload);
    const backup = args.backup === true ? await backupD1('content-' + section + '-' + slug) : null;
    const saved = unchanged ? existing : existing
      ? await api('/admin/app-content/' + encodeURIComponent(existing.id), { method: 'PATCH', body: JSON.stringify(payload) })
      : await api('/admin/app-content', { method: 'POST', body: JSON.stringify(payload) });
    const configAfter = await publicJson('/public/app-config');
    const versionAfter = Number(configAfter.config_version || 0);
    if (!unchanged && versionAfter !== versionBefore + 1) {
      fail('Content was written but config_version did not advance by exactly one. Check the D1 and Worker state before retrying.');
    }
    const verification = await publicJson('/public/app-content?section=' + encodeURIComponent(section));
    const matches = (verification.items || []).filter(item => item.slug === slug);
    if (payload.status === 'published' && payload.is_active) {
      if (matches.length !== 1 || matches[0].title !== title) fail('Public verification failed: expected exactly one published record with the new title.');
      if (/معاذ الزوقري 1/i.test(JSON.stringify(matches[0]))) fail('Public verification detected the protected internal note.');
      if (Number(verification.config_version) !== versionAfter) fail('Public content config_version does not match public app-config.');
    } else if (matches.length !== 0) {
      fail('Public verification failed: an inactive/draft record appeared in the public section.');
    }
    process.stdout.write(JSON.stringify({
      ok: true,
      action: unchanged ? 'unchanged' : existing ? 'updated' : 'created',
      id: saved.id,
      section,
      slug,
      config_version_before: versionBefore,
      config_version_after: versionAfter,
      public_http: 200,
      public_matches: matches.length,
      backup: backup ? { path: backup.path, bytes: backup.bytes, sha256: backup.sha256 } : null
    }, null, 2) + '\n');
    return;
  }
  if (command === 'welcome-audio') {
    const args = parseArgs(rest);
    const current = await api('/admin/app-config');
    const config = { ...(current.config || {}) };
    const backup = await backupD1('welcome-audio');
    if (args.off === true) {
      config.welcome_audio_enabled = false;
      const saved = await api('/admin/app-config', { method: 'PUT', body: JSON.stringify({ config }) });
      process.stdout.write(JSON.stringify({ ok: true, enabled: false, version: saved.version, backup: { path: backup.path, bytes: backup.bytes, sha256: backup.sha256 } }, null, 2) + '\n');
      return;
    }
    const file = rest.find(value => !value.startsWith('--'));
    if (!file) fail('Pass welcome-ar.mp3, .m4a, .ogg or .webm, or use --off.');
    const path = resolve(file);
    const bytes = await readFile(path);
    if (!bytes.byteLength || bytes.byteLength > 350 * 1024) fail('Welcome audio must be between 1 byte and 350 KB.');
    const mime = ({ '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.webm': 'audio/webm' })[extname(path).toLowerCase()];
    if (!mime) fail('Only MP3, M4A, OGG or WebM compressed audio is accepted.');
    const uploaded = await api('/admin/app-media', {
      method: 'POST',
      body: JSON.stringify({ mime_type: mime, data_url: 'data:' + mime + ';base64,' + bytes.toString('base64') })
    });
    config.welcome_audio_enabled = true;
    config.welcome_audio_url = uploaded.url;
    config.welcome_audio_version = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
    config.welcome_audio_text = String(args.text || config.welcome_audio_text || 'مَرْحَباً بِكُمْ فِي دَلِيلِ حُبَيْش الذَّكِيّ').slice(0, 160);
    const saved = await api('/admin/app-config', { method: 'PUT', body: JSON.stringify({ config }) });
    process.stdout.write(JSON.stringify({
      ok: true,
      enabled: true,
      version: saved.version,
      media_version: config.welcome_audio_version,
      mime_type: mime,
      bytes: bytes.byteLength,
      file: basename(path),
      backup: { path: backup.path, bytes: backup.bytes, sha256: backup.sha256 }
    }, null, 2) + '\n');
    return;
  }
  if (command === 'icon') {
    const args = parseArgs(rest);
    const key = String(args.key || '');
    if (!allowedQuickIcons.has(key)) fail('Unknown icon key. Use one of the 11 quick-access keys.');
    const file = args.file || rest.find(value => !value.startsWith('--'));
    if (!file) fail('Pass a JPEG, PNG or WebP icon file.');
    const backup = await backupD1('quick-icon-' + key);
    const path = resolve(file);
    const bytes = await readFile(path);
    if (!bytes.byteLength || bytes.byteLength > 350 * 1024) fail('Quick-access icon must be between 1 byte and 350 KB.');
    const mime = ({ '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' })[extname(path).toLowerCase()];
    if (!mime) fail('Only JPEG, PNG or WebP icon files are accepted.');
    const uploaded = await api('/admin/app-media', {
      method: 'POST',
      body: JSON.stringify({ mime_type: mime, data_url: 'data:' + mime + ';base64,' + bytes.toString('base64') })
    });
    const current = await api('/admin/app-config');
    const config = { ...(current.config || {}) };
    config.dynamic_icons = { ...(config.dynamic_icons || {}), [key]: { url: uploaded.url, version: Number(uploaded.version || 1) } };
    const saved = await api('/admin/app-config', { method: 'PUT', body: JSON.stringify({ config }) });
    process.stdout.write(JSON.stringify({
      ok: true, key, config_version: saved.version, media_version: Number(uploaded.version || 1),
      mime_type: mime, bytes: bytes.byteLength, file: basename(path),
      backup: { path: backup.path, bytes: backup.bytes, sha256: backup.sha256 }
    }, null, 2) + '\\n');
    return;
  }
  if (command === 'config') {
    const args = parseArgs(rest);
    const file = rest.find(value => !value.startsWith('--'));
    if (!file) fail('Pass a JSON config file path.');
    if (args.backup !== true) fail('App-wide config changes require --backup.');
    const backup = await backupD1('app-config');
    const before = await publicJson('/public/app-config');
    const config = JSON.parse(await readFile(resolve(file), 'utf8'));
    const saved = await api('/admin/app-config', { method: 'PUT', body: JSON.stringify({ config }) });
    const after = await publicJson('/public/app-config');
    if (Number(after.config_version || 0) !== Number(before.config_version || 0) + 1) fail('Config saved but config_version did not advance by exactly one.');
    process.stdout.write(JSON.stringify({
      ok: true, version: saved.version, config_version: after.config_version, updated_at: saved.updated_at,
      backup: { path: backup.path, bytes: backup.bytes, sha256: backup.sha256 }
    }, null, 2) + '\n');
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
    const id = String(args.id || '').toLowerCase();
    const protectedIds = new Set([
      '42200000-0000-4000-8000-0001','42200000-0000-4000-8000-0002',
      '42200000-0000-4000-8000-0003','42200000-0000-4000-8000-0004',
      '42200000-0000-4000-8000-0005'
    ]);
    if (!/^[0-9a-f-]{36}$/i.test(id)) fail('Pass a valid content UUID with --id.');
    if (protectedIds.has(id)) fail('This is a protected Hubaish seed record and cannot be deleted by the live-content CLI.');
    if (args.backup !== true) fail('Content deletion requires --backup.');
    const backup = await backupD1('delete-content');
    const before = await publicJson('/public/app-config');
    const result = await api('/admin/app-content/' + encodeURIComponent(id), { method: 'DELETE' });
    const after = await publicJson('/public/app-config');
    if (Number(after.config_version || 0) !== Number(before.config_version || 0) + 1) fail('Delete completed but config_version did not advance by exactly one.');
    const publicContent = await publicJson('/public/app-content');
    if ((publicContent.items || []).some(item => item.id === id)) fail('Delete read-back still contains the public record.');
    process.stdout.write(JSON.stringify({
      ok: true, id, config_version: after.config_version, public_http: 200, backup: { path: backup.path, bytes: backup.bytes, sha256: backup.sha256 }, result
    }, null, 2) + '\n');
    return;
  }
  usage();
  fail('Unknown command: ' + command);
}
main().catch(error => {
  process.stderr.write(String(error?.message || 'Publish failed.') + '\n');
  process.exitCode = 1;
});
