import { readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const read = path => readFile(resolve(root, path), 'utf8');
const app = JSON.parse(await read('capacitor.config.json'));
if (app.appId !== 'com.hubaish.guide') throw new Error('Package ID must be com.hubaish.guide.');

for (const locale of ['ar', 'en-US']) {
  const base = `fastlane/metadata/android/${locale}`;
  const fields = await Promise.all([
    'title.txt',
    'short_description.txt',
    'full_description.txt',
    'changelogs/default.txt'
  ].map(name => read(`${base}/${name}`)));
  const [title, short, full, notes] = fields.map(value => value.trim());
  if (!title || [...title].length > 30) throw new Error(`${locale} title must be 1-30 chars.`);
  if (!short || [...short].length > 80) throw new Error(`${locale} short description must be 1-80 chars.`);
  if (!full || [...full].length > 4000) throw new Error(`${locale} full description must be 1-4000 chars.`);
  if (!notes || [...notes].length > 500) throw new Error(`${locale} release notes must be 1-500 chars.`);
}

async function checkPng(path, width, height, colorType) {
  const data = await readFile(resolve(root, path));
  if (
    data.toString('hex', 0, 8) !== '89504e470d0a1a0a' ||
    data.readUInt32BE(16) !== width ||
    data.readUInt32BE(20) !== height ||
    data[25] !== colorType
  ) {
    throw new Error(`Invalid Google Play graphic: ${path}`);
  }
  if (path.endsWith('/icon.png') && data.length > 1024 * 1024) {
    throw new Error(`${path} exceeds Google Play's 1 MB icon limit.`);
  }
}

const screenshots = [
  '01-home.png',
  '02-heritage.png',
  '03-digital-library.png',
  '04-market.png',
  '05-assistant.png',
  '06-services-facilities.png',
  '07-facility-duty.png',
  '08-gold-partner.png'
];
for (const locale of ['ar', 'en-US']) {
  const base = `fastlane/metadata/android/${locale}/images`;
  await checkPng(`${base}/icon.png`, 512, 512, 6);
  await checkPng(`${base}/featureGraphic.png`, 1024, 500, 2);
  if (process.argv.includes('--require-screenshots')) {
    const dir = `${base}/phoneScreenshots`;
    for (const name of screenshots) {
      const path = `${dir}/${name}`;
      await stat(resolve(root, path));
      await checkPng(path, 1080, 1920, 2);
    }
  }
}
console.log(
  'PASS: bilingual listing limits, 512x512 RGBA icon, 1024x500 RGB feature graphic' +
  (process.argv.includes('--require-screenshots') ? ', and eight Arabic/English 1080x1920 phone screenshots.' : '.')
);
