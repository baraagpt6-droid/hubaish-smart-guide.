import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const community = await readFile(new URL('../www/assets/community-services.js', import.meta.url), 'utf8');
const index = await readFile(new URL('../www/index.html', import.meta.url), 'utf8');
const worker = await readFile(new URL('../cloudflare-worker/live-app-config.js', import.meta.url), 'utf8');
const client = await readFile(new URL('../www/live-app-config.js', import.meta.url), 'utf8');

test('emergency number cards use server records first and retain the existing 191/199 local fallback', () => {
  assert.match(community, /getItems\?\.\('emergency_numbers'\)/);
  assert.match(community, /const EMERGENCY_NUMBERS_FALLBACK = Object\.freeze\(\[/);
  assert.match(community, /number: '191'/);
  assert.match(community, /number: '199'/);
  assert.match(community, /replace\(\/\\D\/g, ''\)/);
  assert.match(community, /!\/\^\\d\{2,6\}\$\/\.test\(number\)/);
  assert.match(community, /link\.href = 'tel:' \+ number/);
  assert.match(community, /HubaishLiveAppConfig\?\.subscribe\?\.\(refreshEmergencyNumbers\)/);
  assert.match(index, /id="communityEmergencyNumbersList" class="hubaish-emergency-numbers"/);
});

test('emergency_numbers is an allowlisted live content section and has its own remote kill switch', () => {
  assert.match(worker, /"emergency_numbers"/);
  assert.match(client, /'emergency_numbers'/);
  assert.match(client, /emergency_numbers: \['#hubaishFieldServices \.hubaish-emergency-numbers', '#communityEmergencyNumbersList'/);
});
