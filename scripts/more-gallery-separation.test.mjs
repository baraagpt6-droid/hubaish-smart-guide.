import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL('../' + path, import.meta.url), 'utf8');

test('sources and references remain in the knowledge area, outside the gallery panel', async () => {
  const app = await read('www/app.js');
  assert.match(app, /move\('\.sources-more-shortcut',\s*pane\('explore'\)\)/);
  assert.match(app, /move\('#referenceList',\s*pane\('explore'\),\s*'article'\)/);
  assert.doesNotMatch(app, /move\('#referenceList',\s*pane\('gallery'\)/);
});

test('community join block belongs to community participation, not the empty media gallery', async () => {
  const app = await read('www/app.js');
  const html = await read('www/index.html');
  const css = await read('www/assets/community-services.css');
  assert.match(app, /move\('\.community-links-note',\s*pane\('contribute'\)\)/);
  assert.match(html, /class="btn-primary community-join"[^>]*id="communityJoinLink"/);
  assert.match(css, /\.community-links-note\s+\.community-join\s*\{[^}]*min-height:\s*46px/s);
  assert.match(css, /\.community-links-note\s+\.community-join\s*\{[^}]*width:\s*100%/s);
});
