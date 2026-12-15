'use strict';
(() => {
  const KEY = 'hubaish_local_media_directory_v1';
  const reference = [{name:'مرجع إعلامي من مالك الدليل', url:'https://www.facebook.com/share/1HeEGDocc9/',
    topic:'صفحة فيسبوك · مرجع المالك', local:false}];
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const validUrl = value => {
    try {
      const url = new URL(value);
      return url.protocol === 'https:' && !url.username && !url.password &&
        ['facebook.com','www.facebook.com','m.facebook.com','fb.com','www.fb.com'].includes(url.hostname) &&
        (!url.port || url.port === '443');
    } catch { return false; }
  };
  const read = () => {
    try {
      const rows = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(rows) ? rows.filter(r => r && typeof r.name === 'string' && validUrl(r.url)) : [];
    } catch { return []; }
  };
  let dialog, list, search, form, status, add;
  function render() {
    const q = search.value.trim().toLocaleLowerCase('ar');
    const rows = [...reference, ...read()].filter(r => [r.name,r.topic,r.url].join(' ').toLocaleLowerCase('ar').includes(q));
    list.replaceChildren();
    if (!rows.length) { list.append(el('p','hubaish-directory-empty','لا توجد صفحات تطابق البحث.')); return; }
    rows.forEach(row => {
      const card = el('article','hubaish-directory-card');
      card.append(el('span','hubaish-directory-mark','f'), el('h3','',row.name), el('p','',row.topic));
      if (row.local) card.append(el('small','hubaish-directory-local','اقتراح محفوظ على هذا الجهاز'));
      const link = el('a','hubaish-gold-action','فتح الصفحة');
      if (window.HubaishLineIcon) link.prepend(window.HubaishLineIcon('share'));
      link.href = row.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
      card.append(link); list.append(card);
    });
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
    search = el('input','hubaish-styled-input'); search.type = 'search'; search.placeholder = 'ابحث بالاسم أو التخصص أو العزلة';
    search.setAttribute('aria-label','بحث في صفحات وإعلاميي حبيش'); search.oninput = render;
    list = el('div','hubaish-directory-grid'); list.setAttribute('aria-live','polite');
    add = el('button','hubaish-gold-action','أضف أو اقترح صفحة / إعلامياً من حبيش');
    add.type = 'button'; add.setAttribute('aria-expanded','false');
    form = el('form','hubaish-directory-form'); form.hidden = true;
    const field = (label, name, type, max) => {
      const wrap = el('label','',label), input = el('input','hubaish-styled-input');
      input.name = name; input.type = type; input.maxLength = max; input.required = true;
      if (type === 'url') { input.dir = 'ltr'; input.placeholder = 'https://www.facebook.com/…'; }
      wrap.append(input); form.append(wrap);
    };
    field('اسم الصفحة أو الإعلامي','name','text',120);
    field('رابط فيسبوك','url','url',500);
    field('التخصص أو العزلة','topic','text',120);
    const save = el('button','hubaish-gold-action','حفظ الاقتراح محلياً'); save.type = 'submit'; form.append(save);
    status = el('p','hubaish-directory-status'); status.setAttribute('role','status');
    add.onclick = () => {
      form.hidden = !form.hidden; add.setAttribute('aria-expanded',String(!form.hidden));
      if (!form.hidden) form.elements.name.focus();
    };
    form.onsubmit = event => {
      event.preventDefault();
      const data = new FormData(form), name = String(data.get('name') || '').trim(),
        url = String(data.get('url') || '').trim(), topic = String(data.get('topic') || '').trim();
      if (!name || !topic || !validUrl(url)) { status.textContent = 'أدخل اسماً وتخصصاً ورابط فيسبوك صالحاً.'; return; }
      const rows = read();
      if ([...reference,...rows].some(r => r.url === url)) { status.textContent = 'هذا الرابط موجود في القائمة.'; return; }
      try { localStorage.setItem(KEY, JSON.stringify([...rows,{name,url,topic,local:true}])); }
      catch { status.textContent = 'تعذر الحفظ على هذا الجهاز.'; return; }
      form.reset(); form.hidden = true; add.setAttribute('aria-expanded','false'); search.value = '';
      status.textContent = 'تم حفظ الاقتراح على هذا الجهاز.'; render();
    };
    panel.append(close,title,el('p','hubaish-directory-intro','دليل محلي للصفحات والاقتراحات الإعلامية.'),search,list,add,form,status);
    dialog.append(panel); document.body.append(dialog);
  }
  function open(goHome = false) {
    create();
    if (goHome && typeof window.switchTab === 'function') window.switchTab('home');
    render(); status.textContent = '';
    if (!dialog.open) dialog.showModal();
  }
  function init() {
    const header = $('hubaishFacebookHeader');
    if (header) {
      header.setAttribute('aria-label','صفحات وإعلاميو حبيش'); header.title = 'صفحات وإعلاميو حبيش';
      header.addEventListener('click', event => { event.preventDefault(); open(true); });
    }
    const social = $('socialLinksList');
    if (social && ! $('hubaishMediaDirectoryOpen')) {
      const button = el('button','hubaish-gold-action','صفحات وإعلاميو حبيش');
      button.id = 'hubaishMediaDirectoryOpen'; button.type = 'button'; button.onclick = () => open(); social.before(button);
    }
  }
  window.HubaishMediaDirectory = {open};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
