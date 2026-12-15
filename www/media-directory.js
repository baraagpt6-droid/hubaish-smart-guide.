'use strict';
(() => {
  const KEY = 'hubaish_local_media_directory_v1';
  const groupUrl = 'https://www.facebook.com/share/g/1JMCzDUsdZ/';
  const reference = [
    {name:'مديرية حبيش', url:groupUrl, topic:'مجموعة حبيش على فيسبوك', kind:'group'},
    {name:'مرجع إعلامي من مالك الدليل', url:'https://www.facebook.com/share/1HeEGDocc9/',
      topic:'صفحة فيسبوك · مرجع المالك', kind:'page'}
  ];
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const icon = (node, name) => {
    const glyph = window.HubaishLineIcon?.(name);
    if (glyph) node.prepend(glyph);
    return node;
  };
  const validUrl = value => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password &&
        ['facebook.com','www.facebook.com','m.facebook.com','fb.com','www.fb.com'].includes(url.hostname) &&
        (!url.port || url.port === '443');
    } catch { return false; }
  };
  const canonical = value => {
    const url = new URL(value);
    url.hostname = 'www.facebook.com';
    url.hash = '';
    for (const key of [...url.searchParams.keys()]) if (/^(utm_|fbclid$|ref$|mibextid$)/i.test(key)) url.searchParams.delete(key);
    return url.origin + url.pathname.replace(/\/+$/,'') + url.search;
  };
  const normalize = text => String(text || '').toLocaleLowerCase('ar')
    .replace(/[\u064B-\u065F\u0670ـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').trim();
  const photoValid = value => typeof value === 'string' && value.length < 100000 &&
    /^data:image\/webp;base64,[A-Za-z0-9+/=]+$/.test(value);
  const stored = () => {
    const rows = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (!Array.isArray(rows)) throw Error('invalid storage');
    return rows;
  };
  const read = () => {
    try {
      return stored().filter(r => r && typeof r.name === 'string' && validUrl(r.url))
        .map(r => ({...r,kind:r.kind || 'page'}));
    } catch { return []; }
  };
  let dialog, list, search, form, status, add, count, filters, filter = 'all', photo = '', photoVersion = 0;
  function render() {
    const q = normalize(search.value);
    const rows = [...reference, ...read()].filter(r =>
      (filter === 'all' || (filter === 'local' ? r.local : r.kind === filter)) &&
      normalize([r.name,r.topic,r.url].join(' ')).includes(q));
    count.textContent = 'النتائج ' + rows.length;
    list.replaceChildren();
    if (!rows.length) {
      const empty = el('div','hubaish-directory-empty');
      empty.append(el('p','','لم نجد نتائج مطابقة. جرّب اسماً آخر أو اعرض الكل.'));
      const reset = el('button','hubaish-outline-action','عرض الكل'); reset.type = 'button';
      reset.onclick = () => { search.value = ''; setFilter('all'); };
      empty.append(reset); list.append(empty); return;
    }
    rows.forEach(row => {
      const card = el('article','hubaish-directory-card' + (row.kind === 'group' ? ' is-group' : ''));
      const head = el('div','hubaish-directory-card-head');
      const mark = el('span','hubaish-directory-mark');
      if (photoValid(row.photo)) {
        const img = el('img'); img.src = row.photo; img.alt = ''; mark.append(img);
      } else {
        icon(mark,row.kind === 'group' ? 'group' : 'frame');
      }
      const copy = el('div','hubaish-directory-card-copy');
      copy.append(el('small','hubaish-directory-badge',row.local ? 'اقتراح على هذا الجهاز' : row.kind === 'group' ? 'مجموعة فيسبوك' : 'مرجع المالك'),
        el('h3','',row.name), el('p','',row.topic));
      head.append(mark,copy);
      const link = el('a','hubaish-gold-action',row.kind === 'group' ? 'الانضمام إلى الكروب' : 'فتح الصفحة');
      icon(link,row.kind === 'group' ? 'group' : 'external');
      link.href = row.url; link.rel = 'noopener noreferrer';
      // Capacitor handles top-level external navigation with an Android intent.
      link.target = window.Capacitor?.getPlatform?.() === 'android' ? '_self' : '_blank';
      card.append(head,link); list.append(card);
    });
  }
  function setFilter(value) {
    filter = value;
    filters.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed',String(b.dataset.filter === value)));
    render();
  }
  async function readPhoto(file, preview, message, version) {
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 8 * 1024 * 1024) {
      message.textContent = 'اختر صورة لا يتجاوز حجمها 8 ميغابايت.'; return;
    }
    const url = URL.createObjectURL(file);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 256;
      const ctx = canvas.getContext('2d');
      const size = Math.min(img.width,img.height);
      if (!size) throw Error('image');
      ctx.drawImage(img,(img.width-size)/2,(img.height-size)/2,size,size,0,0,256,256);
      const result = canvas.toDataURL('image/webp',.78);
      if (!photoValid(result)) throw Error('image');
      if (version !== photoVersion) return;
      photo = result; preview.src = photo; preview.hidden = false;
      message.textContent = 'الصورة جاهزة للحفظ على هذا الجهاز.';
    } catch {
      if (version === photoVersion) message.textContent = 'تعذر قراءة الصورة. جرّب صورة أخرى.';
    } finally { URL.revokeObjectURL(url); }
  }
  function create() {
    if (dialog) return;
    dialog = el('dialog','experience-dialog hubaish-directory-dialog');
    dialog.id = 'hubaishMediaDirectory'; dialog.dir = 'rtl'; dialog.lang = 'ar';
    dialog.setAttribute('aria-labelledby','hubaishMediaTitle');
    const panel = el('section','hubaish-directory-panel');
    const close = el('button','experience-dialog-close','×');
    close.type = 'button'; close.setAttribute('aria-label','إغلاق'); close.onclick = () => dialog.close();
    const title = el('h2','','صفحات وإعلاميو حبيش'); title.id = 'hubaishMediaTitle';
    const intro = el('p','hubaish-directory-intro','اختر المجموعة للانضمام، أو ابحث عن صفحة إعلامية من حبيش.');
    search = el('input','hubaish-styled-input'); search.type = 'search'; search.placeholder = 'ابحث بالاسم أو التخصص أو العزلة';
    search.setAttribute('aria-label','بحث في صفحات وإعلاميي حبيش'); search.oninput = render;
    filters = el('div','hubaish-directory-filters'); filters.setAttribute('aria-label','تصفية الدليل');
    for (const [key,label] of [['all','الكل'],['group','المجموعة'],['page','الصفحات'],['local','اقتراحاتي']]) {
      const b = el('button','',label); b.type = 'button'; b.dataset.filter = key;
      b.setAttribute('aria-pressed',String(key === filter)); b.onclick = () => setFilter(key); filters.append(b);
    }
    count = el('p','hubaish-directory-count'); count.setAttribute('role','status');
    list = el('div','hubaish-directory-grid');
    add = el('button','hubaish-gold-action','أضف أو اقترح صفحة / إعلامياً من حبيش');
    icon(add,'frame'); add.type = 'button'; add.setAttribute('aria-expanded','false');
    form = el('form','hubaish-directory-form'); form.hidden = true;
    form.append(el('p','hubaish-directory-intro','اكتب بيانات الصفحة كما تظهر على فيسبوك. يُحفظ الاقتراح على هذا الجهاز فقط.'));
    const field = (label, name, type, max, help) => {
      const wrap = el('label','',label), input = el('input','hubaish-styled-input');
      input.name = name; input.type = type; input.maxLength = max; input.required = true;
      if (type === 'url') { input.dir = 'ltr'; input.placeholder = 'https://www.facebook.com/…'; }
      wrap.append(input,el('small','hubaish-field-help',help)); form.append(wrap);
    };
    field('اسم الصفحة أو الإعلامي','name','text',120,'مثلاً اسم الصفحة الظاهر على فيسبوك.');
    field('رابط فيسبوك','url','url',500,'انسخ رابط الصفحة أو المجموعة من زر المشاركة.');
    field('التخصص أو العزلة','topic','text',120,'اكتب مجال الإعلام أو اسم العزلة.');
    const photoLabel = el('div','hubaish-photo-field');
    photoLabel.append(el('strong','','صورة الحساب الاختيارية'));
    const file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
    file.dataset.skipImageCompression = 'true';
    const preview = el('img','hubaish-photo-preview'); preview.hidden = true; preview.alt = 'معاينة الصورة المحلية';
    const photoStatus = el('small','hubaish-field-help','اختر صورة لديك، حتى 8 ميغابايت.');
    const choosePhoto = el('button','hubaish-outline-action','اختر صورة'); choosePhoto.type = 'button';
    icon(choosePhoto,'camera'); choosePhoto.onclick = () => file.click();
    photoLabel.append(file,choosePhoto,preview,photoStatus); form.append(photoLabel);
    file.onchange = () => {
      const version = ++photoVersion; photo = ''; preview.hidden = true; preview.removeAttribute('src');
      save.disabled = true;
      void readPhoto(file.files?.[0],preview,photoStatus,version).finally(() => {
        if (version === photoVersion) save.disabled = false;
      });
    };
    const save = el('button','hubaish-gold-action','حفظ الاقتراح محلياً'); save.type = 'submit'; icon(save,'save');
    const cancel = el('button','hubaish-outline-action','إغلاق النموذج'); cancel.type = 'button';
    cancel.onclick = () => { form.hidden = true; add.setAttribute('aria-expanded','false'); add.focus(); };
    const actions = el('div','hubaish-directory-form-actions'); actions.append(save,cancel); form.append(actions);
    status = el('p','hubaish-directory-status'); status.setAttribute('role','status');
    add.onclick = () => {
      form.hidden = !form.hidden; add.setAttribute('aria-expanded',String(!form.hidden));
      if (!form.hidden) { form.elements.name.focus(); form.scrollIntoView({block:'nearest',behavior:'smooth'}); }
    };
    form.onsubmit = event => {
      event.preventDefault();
      const data = new FormData(form), name = String(data.get('name') || '').trim(),
        url = String(data.get('url') || '').trim(), topic = String(data.get('topic') || '').trim();
      if (!name || !topic || !validUrl(url) || (new URL(url).pathname === '/' && !new URL(url).search)) {
        status.textContent = 'أدخل اسماً وتخصصاً ورابط فيسبوك صالحاً.'; return;
      }
      if (save.disabled) { status.textContent = 'انتظر اكتمال تجهيز الصورة.'; return; }
      try {
        const rows = stored();
        if ([...reference,...rows].some(r => r && validUrl(r.url) && canonical(r.url) === canonical(url))) {
          status.textContent = 'هذا الرابط موجود في القائمة.'; return;
        }
        localStorage.setItem(KEY,JSON.stringify([...rows,{name,url,topic,photo,local:true,kind:'page'}]));
      }
      catch { status.textContent = 'تعذر الحفظ على هذا الجهاز. جرّب دون صورة.'; return; }
      ++photoVersion; photo = ''; preview.hidden = true; preview.removeAttribute('src'); form.reset(); form.hidden = true;
      save.disabled = false;
      photoStatus.textContent = 'اختر صورة لديك، حتى 8 ميغابايت.';
      add.setAttribute('aria-expanded','false'); search.value = ''; setFilter('all');
      status.textContent = 'تم حفظ الاقتراح على هذا الجهاز.';
    };
    panel.append(close,title,intro,search,filters,count,list,add,form,status);
    dialog.append(panel); document.body.append(dialog);
  }
  function open(goHome = false) {
    create();
    if (goHome && typeof window.switchTab === 'function') window.switchTab('home');
    if (dialog.open) return;
    search.value = ''; form.hidden = true; add.setAttribute('aria-expanded','false');
    setFilter('all'); status.textContent = '';
    dialog.showModal(); dialog.scrollTop = 0;
  }
  function init() {
    const header = $('hubaishFacebookHeader');
    if (header) {
      header.setAttribute('aria-label','صفحات وإعلاميو حبيش'); header.title = 'صفحات وإعلاميو حبيش';
      header.addEventListener('click', event => { event.preventDefault(); open(true); });
    }
    const social = $('socialLinksList');
    if (social && !$('hubaishMediaDirectoryOpen')) {
      const button = el('button','hubaish-gold-action','صفحات وإعلاميو حبيش');
      button.id = 'hubaishMediaDirectoryOpen'; button.type = 'button'; button.onclick = () => open(); social.before(button);
    }
  }
  window.HubaishMediaDirectory = {open};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
