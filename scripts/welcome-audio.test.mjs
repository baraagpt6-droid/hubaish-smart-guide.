import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const read = path => readFile(resolve(process.cwd(), path), 'utf8');

test('welcome audio is server-controlled and disabled in the bundled defaults', async () => {
  const client = await read('www/live-app-config.js');
  const worker = await read('cloudflare-worker/live-app-config.js');
  const defaults = JSON.parse(await read('www/data/app-config.default.json'));
  assert.equal(defaults.welcome_audio_enabled, false);
  assert.equal(defaults.welcome_audio_url, '');
  assert.equal(defaults.welcome_audio_text, 'مَرْحَباً بِكُمْ فِي دَلِيلِ حُبَيْش الذَّكِيّ');
  assert.match(client, /welcome_audio_enabled:\s*false/);
  assert.match(client, /welcome_audio_url:\s*''/);
  assert.match(worker, /welcome_audio_enabled:false/);
  assert.match(worker, /welcome_audio_url:""/);
});

test('welcome audio prefers the server recording and falls back to local Arabic TTS when unavailable', async () => {
  const integration = await read('www/hudhud-integration.js');
  const playerStart = integration.indexOf('function playWelcomeAudio(');
  const playerEnd = integration.indexOf('function toggleWelcomeAudio(', playerStart);
  assert.ok(playerStart >= 0 && playerEnd > playerStart);
  const player = integration.slice(playerStart, playerEnd);
  assert.match(player, /welcome_audio_enabled/);
  assert.match(player, /welcome_audio_url/);
  assert.match(player, /loadWelcomeAudioBlob/);
  assert.ok(player.includes('const fallback = () => speakText('));
  assert.ok(player.includes('if (config.welcome_audio_enabled !== true) return fallback()'));
  assert.ok(player.includes('if (!blob || !root.Audio || !root.URL?.createObjectURL) return fallback()'));
  assert.ok(player.includes('مَرْحَباً بِكُمْ فِي دَلِيلِ حُبَيْش الذَّكِيّ'));
  assert.ok(player.includes('return fallback()'));
  assert.ok(integration.includes("createObjectStore('welcome-audio')"));
  assert.ok(integration.includes("indexedDB.open('hubaish-hudhud-offline-v1', 2)"));
});

test('welcome audio is limited to one startup playback and retains a user mute preference', async () => {
  const integration = await read('www/hudhud-integration.js');
  const splash = await read('www/hudhud-v15-splash.js');
  assert.match(splash, /welcomeAudioAutoPlayed/);
  assert.match(splash, /core\.playWelcomeAudio/);
  assert.match(integration, /STORAGE\.welcomeAudioEnabled/);
  assert.match(integration, /if \(!enabled\) stopSpeech\(\)/);
});

test('Worker app-media accepts only supported compressed audio formats within the 350 KiB limit', async () => {
  const worker = await read('cloudflare-worker/live-app-config.js');
  assert.match(worker, /audio\/mpeg/);
  assert.match(worker, /audio\/mp4/);
  assert.match(worker, /audio\/ogg/);
  assert.match(worker, /audio\/webm/);
  assert.match(worker, /350\s*\*\s*1024/);
  assert.match(worker, /Access-Control-Allow-Origin/);
});

test('quick icon publishing is restricted to the existing 11 home icon slots', async () => {
  const cli = await read('scripts/publish-live-content.mjs');
  assert.match(cli, /const allowedQuickIcons = new Set/);
  for (const key of ['districts','places','library','market','services','gallery','media','initiatives','nabd','memory','schools']) {
    assert.match(cli, new RegExp("'" + key + "'"));
  }
  assert.match(cli, /if \(command === 'icon'\)/);
  assert.match(cli, /config\.dynamic_icons = \{ \.\.\.\(config\.dynamic_icons \|\| \{\}\)/);
  assert.match(cli, /allowedQuickIcons\.has\(key\)/);
  assert.match(cli, /Only JPEG, PNG or WebP icon files are accepted/);
});

test('the publishing CLI can upload and enable welcome audio in one command', async () => {
  const cli = await read('scripts/publish-live-content.mjs');
  assert.match(cli, /welcome-audio/);
  assert.match(cli, /\.mp3/);
  assert.match(cli, /\.m4a/);
  assert.match(cli, /\.ogg/);
  assert.match(cli, /\.webm/);
  assert.match(cli, /config\.welcome_audio_enabled\s*=\s*true/);
  assert.match(cli, /welcome_audio_url/);
  assert.match(cli, /welcome_audio_version/);
});
