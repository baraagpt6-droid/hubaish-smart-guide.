import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const read = path => readFileSync(resolve(path), 'utf8');
const index = read('www/index.html');
const app = read('www/app.js');
const library = read('www/library.js');
const gallery = read('www/gallery.js');
const experience = read('www/experience-upgrades.js');
const back = read('www/app-experience-controls.js');
const css = read('www/heritage-navigation.css');
const fontCss = read('www/fonts.css');
const sw = read('www/sw.js');

test('heritage landing has six direct routes and no visible legacy pane bar', () => {
  const landing = index.match(/<section id="heritageLanding"[\s\S]*?<\/section>/)?.[0] || '';
  assert.deepEqual([...landing.matchAll(/data-heritage-route="([^"]+)"/g)].map(match => match[1]), [
    'stories', 'history', 'places', 'districts', 'library', 'gallery'
  ]);
  assert.match(index, /class="heritage-subnav"[^>]*hidden/);
  assert.match(css, /\.heritage-subnav\[hidden\]\{display:none!important\}/);
  assert.match(app, /const storiesHub = document\.getElementById\('heritageStoriesHub'\);\s*if \(storiesHub && !storyMount\.contains\(storiesHub\)\) storyMount\.append\(storiesHub\);/);
  assert.match(css, /grid-template-columns:\s*repeat\(2,minmax\(0,1fr\)\)/);
});

test('heritage routes preserve inner panels, library paths, atlas, and Android back', () => {
  for (const route of ['stories','history','places','districts','atlas','library','library-catalog','library-reader','library-districts','gallery']) {
    assert.ok(app.includes(`'${route}'`), `missing route ${route}`);
  }
  assert.match(app, /function backHeritageRoute\(\)/);
  assert.match(app, /window\.addEventListener\('hubaish:languagechange', updateHeritageNavigationLabels\)/);
  assert.match(app, /screen\?\.querySelector\('\[data-heritage-back\]'\)/);
  assert.match(app, /window\.HubaishOpenLibraryRoute/);
  assert.match(library, /HubaishOpenLibraryRoute\?\.\(destination\)/);
  assert.match(experience, /\$\('#heritageStoriesContent', heritageView\)/);
  assert.match(back, /HubaishHeritageNavigation\?\.back\?\.\(\)/);
});

test('gallery shortcuts remain inside Heritage while the More gallery keeps its own opener', () => {
  assert.match(gallery, /addEventListener\('click',openHeritage\)/);
  assert.match(gallery, /function openHeritage\(\).*HubaishOpenHeritageRoute\('gallery'\)/);
  assert.match(gallery, /function open\(\).*switchTab\('more'\)/);
  assert.match(app, /mountHeritageGallery\(\)/);
  assert.match(app, /restoreHeritageGallery\(\)/);
});

test('official font subsets are local, licensed and included in offline precache', () => {
  assert.equal((fontCss.match(/@font-face/g) || []).length, 18);
  assert.doesNotMatch(fontCss, /https?:\/\//);
  assert.match(fontCss, /font-family:\s*'IBM Plex Sans Arabic'/);
  assert.match(fontCss, /font-family:\s*'Reem Kufi'/);
  assert.match(index, /font-src 'self'/);
  const fontFiles = readdirSync(resolve('www/fonts')).filter(name => name.endsWith('.woff2'));
  assert.equal(fontFiles.length, 15);
  for (const file of fontFiles) assert.ok(sw.includes(`'fonts/${file}'`), `font not precached: ${file}`);
  assert.ok(existsSync(resolve('www/fonts/OFL-IBM-Plex-Sans-Arabic.txt')));
  assert.ok(existsSync(resolve('www/fonts/OFL-Reem-Kufi.txt')));
  assert.match(sw, /header-controls-v65/);
  assert.match(index, /application-release" content="1\.0\.420"/);
  assert.match(index, /application-version-code" content="438"/);
});

test('heritage bottom clearance and night active navigation respect reduced motion', () => {
  assert.match(css, /\.heritage-internal-body\{min-width:0;padding-bottom:12px\}/);
  assert.match(css, /html:not\(\[data-theme="light"\]\) \.bottom-nav \.nav-btn\.active/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
  assert.equal((index.match(/class="heritage-shortcut-icon"/g)||[]).length, 6);
  assert.match(css, /#view-heritage>\.life-hub-heading\[hidden\]\{display:none!important\}/);
});

test('sub-district filter labels and selected values update with the app language', () => {
  assert.match(index, /id="uzalDistrictFilterLabel"/);
  assert.match(index, /id="uzalTypeFilterLabel"/);
  for (const label of ['All sub-districts','All records','Tous les sous-districts','Tüm kayıtlar']) {
    assert.ok(read('www/features.js').includes(label), `missing filter translation: ${label}`);
  }
  assert.match(read('www/features.js'), /function applyLanguage\(\)[\s\S]*?const filterText = UI_TEXT\[state\.lang\][\s\S]*?window\.HubaishRefreshCustomSelects\?\.\(\)/);
  assert.match(app, /\['uzalDistrictFilter','uzalTypeFilter'\]\.includes\(select\.id\) && option\.value === 'all'\) return option\.textContent/);
});
