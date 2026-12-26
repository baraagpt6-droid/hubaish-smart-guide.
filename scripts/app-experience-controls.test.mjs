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
test('media suggestions preserve local drafts and submit approved-only remote requests through the Worker', () => {
  assert.match(media, /1HeEGDocc9/);
  assert.match(media, /localStorage\.setItem/);
  assert.match(media, /validUrl\(url\)/);
  assert.match(media, /identity\/public\/media-directory/);
  assert.match(media, /identity\/media-directory/);
  assert.match(media, /publishConsent:true/);
  assert.match(media, /status:'local_draft'/);
  assert.match(media, /احتفظنا بالمسودة على هذا الجهاز/);
  assert.match(media, /facebook\.com\/share\/g\/1JMCzDUsdZ/);
  assert.match(media, /جروب مديرية حُبيش/);
  assert.match(media, /صفحات وإعلاميو حُبيش/);
  assert.match(media, /الانضمام إلى الجروب/);
  assert.doesNotMatch(media, /الكروب|مجموعة حبيش|مجموعة حبيش/);
  assert.match(media, /linearGradient/);
  assert.match(media, /feDropShadow/);
  assert.ok(media.includes("toDataURL('image/webp'"));
});
test('media directory lists the verified guide, founder and technical partner social channels with independent filters',()=>{
  for(const url of ['whatsapp.com/channel/0029VbEEnV9DuMRfM2Mn1H1n','youtube.com/@hubaish_district','instagram.com/hubaishguide','facebook.com/share/154riUJN65N/','facebook.com/share/1ZoAGWTdq2/','instagram.com/sadeq_alnahi','facebook.com/share/1Cmq2koW29/','youtube.com/@sntechnologiesai'])assert.ok(media.includes(url),'Missing official social destination: '+url);
  for(const label of ['دليل حبيش الذكي','حساب رسمي للدليل','حساب المؤسس','الشريك التقني','قناة واتساب','فيسبوك','إنستغرام','يوتيوب'])assert.ok(media.includes(label),'Missing social ownership or channel label: '+label);
  for(const filter of ['whatsapp','facebook','instagram','youtube','group','page','local'])assert.ok(media.includes("['"+filter+"'" )||media.includes("'"+filter+"'"),'Missing media filter: '+filter);
  assert.match(media,/bindExternalDestination\(action,destination\.url\)/);
  assert.match(media,/bridge\.open\(url\)/);
  assert.match(media,/noopener noreferrer/);
  assert.match(media,/instagram\.com/);
  assert.match(media,/youtube\.com/);
  assert.match(media,/whatsapp\.com/);
});
test('media directory includes the three reviewed founder records with safe actions and complete searchable aliases', () => {
  for (const id of ['page-suwar-min-biladi','creator-dhu-alkalaa-alshahab','craft-soliman-alhaimdi']) assert.ok(media.includes(id), 'Missing record id: '+id);
  for (const value of ['صور من بلادي من كل جبل وتل ووادي','ذو الكلاع الشهاب','ذؤ الكلاع الشهاب','سليمان هاشم راوش المليحي','سليمان هاشم رواش المليحي','سليمان راوش','قرية مروحة','عزلة شباع','تشطيبات راقية','دهانات','86,383','6.2K','+967 714526883','صفحة مجتمعية','صانع محتوى رقمي']) assert.ok(media.includes(value), 'Missing searchable record detail: '+value);
  for (const host of ['tiktok.com/@.soliman75','instagram.com/slymnrwsh','facebook.com/share/1T22KoQ7cy','facebook.com/share/1Fc992pD98']) assert.ok(media.includes(host), 'Missing social destination: '+host);
  assert.match(media, /رابط الصفحة قيد الإضافة/);
  assert.match(media, /phone/);
  assert.match(media, /wa\.me/);
  assert.match(media, /hubaish-directory-card-actions/);
  assert.match(media, /filter === 'local'/);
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


test('media directory derives every action icon from its own destination URL and uses the requested short artisan description', () => {
  assert.match(media, /function destinationPlatformFor\(destination\)/);
  assert.match(media, /const destinationPlatform=destinationPlatformFor\(destination\)/);
  assert.match(media, /topic:'فني دهانات وديكورات حديثة — تشطيبات راقية، ألوان عصرية، وشغل نظيف بإتقان\.'/);
  assert.doesNotMatch(media, /topic:'في دهانات وديكورات حديثة'/);
});

test('quick access 3D icon files remain WebP files with a real alpha chunk', async () => {
  for (const name of ['districts','landmarks','library','market','services','gallery','media','initiatives','nabd','memory','schools']) {
    const asset = await readFile(new URL('../www/assets/icons-3d-webp/' + name + '.webp', import.meta.url));
    assert.equal(asset.toString('ascii', 0, 4), 'RIFF', name + ' must be a RIFF file');
    assert.equal(asset.toString('ascii', 8, 12), 'WEBP', name + ' must be WebP');
    assert.ok(asset.includes(Buffer.from('ALPH')), name + ' must keep a real WebP alpha channel.');
  }
});