import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { openChromiumPage } from './chrome-cdp.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const svg = resolve(root, 'play-store/feature-graphic.svg');
const output = resolve(root, 'play-store/feature-graphic.png');
const page = await openChromiumPage({
  url: pathToFileURL(svg).href,
  width: 1024,
  height: 500,
  deviceScaleFactor: 1,
  mobile: false
});
try {
  await page.waitFor('document.readyState === "complete" && document.documentElement.clientWidth >= 1024', 10000);
  await page.evaluate('document.fonts.ready.then(() => true)');
  await page.screenshot(output);
} finally {
  await page.close();
}
console.log('Rendered Google Play feature graphic at 1024x500.');
