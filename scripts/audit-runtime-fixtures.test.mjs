import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('runtime audit uses reproducible tracked fixtures instead of ignored qa-output files', async () => {
  const packageJson = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const imagePath = resolve(root, 'scripts/fixtures/gallery-runtime-photo.png');
  const image = await readFile(imagePath);

  assert.equal(packageJson.devDependencies?.glightbox, '3.3.1');
  assert.match(auditSource, /scripts\/fixtures\/gallery-runtime-photo\.png/);
  assert.match(auditSource, /node_modules\/glightbox\/dist\/js\/glightbox\.min\.js/);
  assert.match(auditSource, /node_modules\/glightbox\/dist\/css\/glightbox\.min\.css/);
  assert.doesNotMatch(auditSource, /qa-output\/(?:gallery-runtime-photo|glightbox-3\.3\.1)/);
  assert.deepEqual(image.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

  await Promise.all([
    access(resolve(root, 'node_modules/glightbox/dist/js/glightbox.min.js')),
    access(resolve(root, 'node_modules/glightbox/dist/css/glightbox.min.css'))
  ]);
});
