import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const media = readFileSync('www/media-directory.js', 'utf8');
const liveContent = readFileSync('www/live-app-config.js', 'utf8');
const gallery = readFileSync('www/gallery.js', 'utf8');
const references = readFileSync('www/references.html', 'utf8');

test('media directory recognizes clean WhatsApp and Telegram HTTPS links', () => {
  assert.ok(media.includes("host === 'whatsapp.com' || host === 'whatsapp.net' || host === 'wa.me'"));
  assert.ok(media.includes("host === 't.me' || host === 'telegram.me'"));
  assert.ok(media.includes("telegram:'تيليغرام'"));
  assert.ok(media.includes("['telegram','تيليغرام']"));
});

test('phone and WhatsApp destinations do not render a duplicate action for one number', () => {
  assert.ok(media.includes("const phoneDigits = String(row.phone || '').replace(/[^0-9]/g,'')"));
  assert.ok(media.includes("destinationPlatform === 'whatsapp' && phoneDigits && destinationDigits.endsWith(phoneDigits)"));
  assert.ok(media.includes("el('bdi','phone-ltr',text)"));
  assert.ok(media.includes("bdi.dir = 'ltr'"));
});

test('empty live content sections do not leave a blank parent container', () => {
  assert.ok(liveContent.includes("if (!rows.length) {"));
  assert.ok(liveContent.includes("hub.hidden = [...hub.children].every(section => section.hidden || !section.childElementCount)"));
});

test('media archive contains only verified photo and safe video records', () => {
  assert.ok(gallery.includes('image_verified===true'));
  assert.ok(gallery.includes('safeVideo(r.video_url)'));
  assert.ok(gallery.includes("const rows=window.HubaishCloud?.exportData?.()?.landmarks"));
  assert.ok(!gallery.includes('media_directory'));
});

test('references page remains a read-only public page, separate from the editor', () => {
  assert.ok(references.includes('المصادر والمراجع'));
  assert.ok(!/<form\b/i.test(references));
  assert.ok(!/contenteditable\s*=\s*["']true/i.test(references));
});

test('full profile close control keeps the X and visible Arabic label inside the RTL header', () => {
  const css = readFileSync('www/live-app-content.css', 'utf8');
  assert.match(media, /el\('button','experience-dialog-close hubaish-profile-close','×'\)/);
  assert.match(media, /el\('span','hubaish-profile-close-label','إغلاق'\)/);
  assert.match(css, /hubaish-profile-close[\s\S]*?width:auto/);
  assert.match(css, /hubaish-profile-links \.hubaish-directory-action[^{]*\{[^}]*text-decoration:none!important/);
});

test('community consent uses the active Play build metadata and shows a retryable Arabic server error', () => {
  const consent = readFileSync('www/ugc-consent.js', 'utf8');
  assert.match(consent, /meta\[name="application-release"\]/);
  assert.match(consent, /meta\[name="application-version-code"\]/);
  assert.match(consent, /تعذر الاتصال بالخادم/);
  assert.match(consent, /stateError/);
  assert.doesNotMatch(consent, /1\.0\.420|438/);
});

test('media directory dialog close control includes a visible Arabic action label', () => {
  const css = readFileSync('www/app-experience-controls.css', 'utf8');
  assert.match(media, /hubaish-directory-close/);
  assert.match(media, /hubaish-directory-close-label','إغلاق'/);
  assert.match(css, /\.hubaish-directory-panel h2[\s\S]*?padding-inline-end:100px/);
  assert.match(css, /\.hubaish-directory-panel \.hubaish-directory-close[\s\S]*?min-width:86px/);
});

test('media directory and reference actions are pill buttons without underlines', () => {
  const directoryCss = readFileSync('www/app-experience-controls.css', 'utf8');
  const hudhudCss = readFileSync('www/hudhud-integration.css', 'utf8');
  assert.match(directoryCss, /\.hubaish-directory-card-actions a[\s\S]*?text-decoration:none/);
  assert.match(hudhudCss, /\.sources-more-shortcut-link[\s\S]*?text-decoration:none!important/);
  assert.match(hudhudCss, /\.sources-more-shortcut-link[\s\S]*?min-height:44px/);
  const html = readFileSync('www/index.html', 'utf8');
  assert.match(html, /class="btn-primary sources-more-shortcut-link" href="\.\/references\.html"/);
});

test('archive and upload wording identifies photos and videos and separates landmark uploads', () => {
  const html = readFileSync('www/index.html', 'utf8');
  const app = readFileSync('www/app.js', 'utf8');
  const galleryJs = readFileSync('www/gallery.js', 'utf8');
  assert.match(html, /معرض الصور والفيديوهات الموثقة/);
  assert.match(app, /المعرض والإعلام والفيديوهات/);
  assert.match(html, /رفع صورة لمعلم سياحي/);
  assert.match(html, /أما «رفع صورة لمعلم سياحي» في صفحة المعلم/);
  assert.match(app, /المعرض والإعلام والفيديوهات/);
  assert.match(galleryJs, /المصدر والرخصة/);
  assert.match(galleryJs, /؛ تُنشر بعد مراجعتها/);
  assert.doesNotMatch(html+galleryJs, /التُقطت/);
});

test('official pages and the founder/technical partner are consolidated without duplicate cards', () => {
  const card = (id, nextId) => {
    const start = media.indexOf("id:'" + id + "'");
    const end = media.indexOf("id:'" + nextId + "'", start + 1);
    assert.ok(start >= 0 && end > start, id + ' card boundaries');
    return media.slice(start, end);
  };
  const guide = card('official-hubaish-guide','founder-sadeq-alnahi');
  const founder = card('founder-sadeq-alnahi','partner-sn-technologies');
  const partner = card('partner-sn-technologies','page-suwar-min-biladi');
  assert.equal((media.match(/id:'official-hubaish-guide'/g) || []).length, 1);
  assert.equal((media.match(/id:'founder-sadeq-alnahi'/g) || []).length, 1);
  assert.equal((media.match(/id:'partner-sn-technologies'/g) || []).length, 1);
  for (const item of [
    "whatsapp.com/channel/0029VbEEnV9DuMRfM2Mn1H1n",
    "youtube.com/@hubaish_district",
    "instagram.com/hubaishguide",
    "facebook.com/share/154riUJN65N/"
  ]) assert.ok(guide.includes(item), item);
  assert.ok(guide.includes("name:'دليل حبيش الذكي'"));
  for (const item of ["facebook.com/share/1ZoAGWTdq2/","instagram.com/sadeq_alnahi"]) assert.ok(founder.includes(item),item);
  assert.ok(founder.includes('مستقل عن الصفحات والقنوات الرسمية'));
  for (const item of ["facebook.com/share/1Cmq2koW29/","youtube.com/@sntechnologiesai"]) assert.ok(partner.includes(item),item);
  assert.equal((media.match(/name:'حبيش مباشر'/g) || []).length, 0);
});

test('Ali Ahmad Qasim has one verified profile with the new number, five local images and the supplied bibliography', () => {
  const start = media.indexOf("id:'author-ali-ahmad-qasim'");
  const end = media.indexOf("id:'creator-dhu-alkalaa-alshahab'",start);
  assert.ok(start >= 0 && end > start);
  const ali = media.slice(start,end);
  assert.equal((media.match(/id:'author-ali-ahmad-qasim'/g) || []).length,1);
  assert.ok(ali.includes("name:'علي أحمد قاسم'"));
  assert.ok(ali.includes("full_name:'علي أحمد عبده قاسم'"));
  assert.ok(ali.includes('+967 770 265 454'));
  assert.ok(ali.includes('wa.me/967770265454'));
  assert.doesNotMatch(ali,/905365648731/);
  assert.equal((ali.match(/ali-ahmad-qasim-(?:main|side|alternate|group-event|platform-event)\.webp/g) || []).length,5);
  for (const title of ['حداثة النص الأدبي','فضاءات النص الأدبي','books_shared','تحكيم القصة القصيرة']) assert.ok(ali.includes(title),title);
  assert.ok(media.includes("books_shared:'الكتب المشتركة'"));
  const sw = readFileSync('www/sw.js','utf8');
  for (const name of ['hubaish-new-logo','ali-ahmad-qasim-main','ali-ahmad-qasim-side','ali-ahmad-qasim-alternate','ali-ahmad-qasim-group-event','ali-ahmad-qasim-platform-event']) {
    assert.equal((sw.match(new RegExp('assets/images/ali-ahmad-qasim/'+name+'\\.webp','g')) || []).length,1,name);
  }
});


test('media directory keeps reviewed people as separate visible records with canonical names and approved contact actions', () => {
  const card = id => {
    const marker = "id:'" + id + "'";
    const start = media.indexOf(marker);
    assert.notEqual(start, -1, 'missing ' + id);
    const end = media.indexOf("\n    {id:'", start + marker.length);
    return media.slice(start, end < 0 ? media.length : end);
  };
  const dhu = card('creator-dhu-alkalaa-alshahab');
  assert.match(dhu, /name:'ذو الكلاع الشهاب'/);
  assert.match(dhu, /aliases:\['ذؤ الكلاع الشهاب'\]/);
  assert.doesNotMatch(dhu, /السهاب|ذو الكلل/);
  assert.match(dhu, /facebook\.com\/profile\.php\?id=100008630493905/);
  assert.match(dhu, /youtube\.com\/@-zulkala/);
  assert.equal((dhu.match(/profile\.php\?id=100008630493905/g)||[]).length, 1);
  assert.equal((dhu.match(/youtube\.com\/@-zulkala/g)||[]).length, 1);
  assert.equal((media.match(/id:'creator-dhu-alkalaa-alshahab'/g)||[]).length, 1);

  const judge = card('judge-ezzadin-amin-marai-alomawi');
  assert.match(judge, /badge:'إعلامي'/);
  assert.doesNotMatch(judge, /photo:/);

  const tariq = card('media-tariq-ziad-alnamnam');
  assert.match(tariq, /name:'طارق زياد النمنم'/);
  assert.match(tariq, /platform:'whatsapp',url:'https:\/\/wa\.me\/967711308578'/);
  assert.ok(tariq.includes("phone:'+967 711 308 578'"));
  assert.match(media, /bindExternalDestination\(call,'tel:' \+ phone\)/);
  assert.match(media, /bindExternalDestination\(whatsapp,'https:\/\/wa\.me\/' \+ phone\.replace/);

  const amin = card('media-mohammed-amin-alhumairi');
  const abdu = card('media-mohammed-abdu-qasim-alhaj');
  assert.match(amin, /name:'محمد أمين الحميري'/);
  assert.match(abdu, /name:'محمد عبده قاسم الحاج'/);
  assert.match(amin, /facebook\.com\/share\/14ynrPkW8Wn\//);
  assert.match(abdu, /facebook\.com\/share\/1D22i3i3B1\//);
  assert.doesNotMatch(amin+abdu, /wa\.me|whatsapp|photo:|showWithoutLinks:true/);
  assert.doesNotMatch(media, /showWithoutLinks/);
  assert.equal((media.match(/id:'media-mohammed-amin-alhumairi'/g)||[]).length,1);
  assert.equal((media.match(/id:'media-mohammed-abdu-qasim-alhaj'/g)||[]).length,1);

  const soliman = card('craft-soliman-alhaimdi');
  assert.match(soliman, /name:'سليمان هاشم راوش المليحي'/);
  assert.match(soliman, /aliases:\[[^\]]*'رواش'/);
  assert.ok(soliman.includes("phone:'+967 714526883'"));
});
