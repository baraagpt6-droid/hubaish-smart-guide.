import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../www/live-app-config.js', import.meta.url), 'utf8');

test('shared news container remains visible while at least one of news, ads or announcements is enabled', () => {
  assert.match(source, /news:\s*sectionEnabled\('news'\)\s*\|\|\s*sectionEnabled\('ads'\)\s*\|\|\s*sectionEnabled\('announcements'\)/);
  assert.match(source, /sectionEnabled\('ads'\)\s*\?\s*bySection\('ads'\)\s*:\s*\[\]/);
  assert.match(source, /sectionEnabled\('announcements'\)\s*\?\s*bySection\('announcements'\)\s*:\s*\[\]/);
});

test('shared digital library container independently respects digital_library and library flags', () => {
  assert.match(source, /digital_library:\s*sectionEnabled\('digital_library'\)\s*\|\|\s*sectionEnabled\('library'\)/);
  assert.match(source, /sectionEnabled\('library'\)\s*\?\s*bySection\('library'\)\s*:\s*\[\]/);
});

test('initiative and banner content honour their independent visibility settings', () => {
  assert.match(source, /sectionEnabled\('initiatives'\) \? bySection\('initiatives'\)/);
  assert.match(source, /sectionEnabled\('banners'\) && Array\.isArray\(config\.banners\)/);
});

test('the media directory section remains a single route for home shortcut and header megaphone', () => {
  assert.match(source, /media_directory:\s*\['#hubaishMediaDirectoryOpen',\s*'#hubaishFacebookHeader'\]/);
  assert.match(source, /if \(name === 'media_directory' && node\.id === 'hubaishFacebookHeader'\) return/);
});
