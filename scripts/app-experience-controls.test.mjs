import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read = p => readFile(new URL('../'+p,import.meta.url),'utf8');
const [back,media,studio,html,sw,pkg] = await Promise.all([
  'www/app-experience-controls.js','www/media-directory.js','www/memory-studio.js',
  'www/index.html','www/sw.js','package.json'
].map(read));
test('Android and browser back use one dismiss path with a guarded exit', () => {
  assert.match(pkg, /"@capacitor\/app": "8\./);
  assert.match(back, /addListener\('backButton'/);
  assert.match(back, /addEventListener\('popstate'/);
  assert.match(back, /dismissTop\(\)/);
  assert.match(back, /exitApp/);
  assert.match(back, /اضغط مرة أخرى للخروج من التطبيق/);
});
test('local media suggestions validate Facebook URLs and do not use a remote API', () => {
  assert.match(media, /1HeEGDocc9/);
  assert.match(media, /localStorage\.setItem/);
  assert.match(media, /validUrl\(url\)/);
  assert.doesNotMatch(media, /\bfetch\(|workers\.dev/);
  assert.match(media, /facebook\.com\/share\/g\/1JMCzDUsdZ/);
  assert.match(media, /جروب مديرية حُبيش/);
  assert.match(media, /صفحات وإعلاميو حُبيش/);
  assert.match(media, /الانضمام إلى الجروب/);
  assert.doesNotMatch(media, /الكروب|مجموعة حبيش|مجموعة حبيش/);
  assert.match(media, /linearGradient/);
  assert.match(media, /feDropShadow/);
  assert.ok(media.includes("toDataURL('image/webp'"));
});
test('memory studio supports four themes, local villages and native PNG actions', () => {
  for (const name of ['ذهبي ملكي','زمردي تراثي','ليلي فاخر','أبيض كلاسيكي']) assert.ok(studio.includes(name));
  assert.match(studio, /HubaishDistrictVillages\?\.buildIndex/);
  assert.match(studio, /setPointerCapture/);
  assert.match(studio, /savePoster/);
  assert.match(studio, /sharePoster/);
  assert.match(studio, /image\/png/);
});
test('new interface modules are included in the shell and offline cache', () => {
  for (const name of ['app-experience-controls.js','app-experience-controls.css','media-directory.js','memory-studio.js']) {
    assert.ok(html.includes(name),name);
    assert.ok(sw.includes(name),name);
  }
});
test('visual refresh keeps the media preview scoped and caches the static home shortcut styling', async () => {
  const [css,home] = await Promise.all(['www/visual-refresh.css','www/home-dashboard.css'].map(read));
  assert.ok(html.includes('visual-refresh.css') && sw.includes('visual-refresh.css'));
  assert.match(css, /\.hubaish-directory-dialog \.hubaish-directory-mark/);
  assert.match(css, /#F7F8F5/);
  assert.match(css, /prefers-reduced-motion/);
  assert.match(home, /home-quick-grid/);
  assert.ok(sw.includes('home-dashboard.js') && sw.includes('home-dashboard.css'));
});
