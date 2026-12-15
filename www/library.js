'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const SETTINGS = 'hubaish.library.reader.v1';
  const CART = 'hubaish.library.book-cart.v1';
  const IMPRESSIONS = 'hubaish.library.reader-impressions.v1';
  const SECTIONS = [
    { id: 'landmarks', title: 'المعالم والمساجد', keys: ['landmarkRecords', 'additionalMosques'] },
    { id: 'schools', title: 'المدارس وهجر العلم', keys: ['schools'] },
    { id: 'works', title: 'الكتب والمؤلفات', keys: ['works'] },
    { id: 'people', title: 'الأعلام والسير', keys: ['people', 'honorRoll'] },
    { id: 'families', title: 'الأسر والذاكرة المجتمعية', keys: ['families'] },
    { id: 'archives', title: 'الأرشيف والوثائق', keys: ['archives'] },
    { id: 'research', title: 'البحوث والمراجع', keys: ['researchNotes'] }
  ];
  const COVERS = [
    {
      id: 'memory-clouds',
      title: 'حبيش.. ذاكرة الغيم وحكاية المكان',
      subtitle: 'من حصون ذي الكلاع إلى نبض الحاضر والتنمية',
      credit: 'م. صادق محمد محمد الناهي',
      type: 'إصدار مرجعي',
      file: 'book-memory-of-clouds.webp',
      sectionId: 'landmarks',
      fileUrl: 'hobeish_book.html'
    },
    {
      id: 'athar-hobeish',
      title: 'آثار حُبيش المنسية',
      subtitle: 'دراسة تاريخية وميدانية في الموروث الحضاري ومنهجية الصون الوقائي وحماية المعالم دون هدم أو تعديل أو استحداث.',
      credit: 'وحدة التوثيق التراثي — مشروع دليل حُبيش للكتب',
      type: 'إصدار بحثي رقمي',
      file: 'book-athar-hobeish.svg',
      sectionId: 'landmarks',
      fileUrl: 'athar_hobeish_book.html'
    },
    {
      id: 'atlas-22',
      title: 'أطلس العزل الـ22 والأسواق الشعبية في حبيش',
      subtitle: 'أسماء العزل والقرى والأسواق في القائمة المرجعية',
      credit: 'منظومة دليل حبيش الرقمي',
      type: 'أطلس محلي',
      file: 'book-atlas-22.webp',
      sectionId: 'families'
    },
    {
      id: 'coffee-terraces',
      title: 'مدرجات البن في حبيش',
      subtitle: 'مشهد بصري للمرتفعات الزراعية والمدرجات',
      credit: 'صورة توضيحية (ليست صورة فوتوغرافية حقيقية)',
      type: 'إصدار بصري',
      file: 'book-coffee-terraces.webp',
      sectionId: 'research'
    }
  ];
  const AUTHOR = {
    name: 'م. صادق محمد محمد الناهي',
    role: 'يعمل في قطاع النفط والغاز، وأطلق مبادرة مديرية حبيش الطبيعة والإنسان',
    role_en: 'Oil and gas professional and founder of the Hubaish Nature and People initiative',
    bio: 'من أبناء قرية حضار في عزلة جبل عميقة بمديرية حبيش. يعمل في قطاع النفط والغاز منذ عام 2000، وأطلق في أكتوبر 2020 مبادرة «مديرية حبيش الطبيعة والإنسان» لتوثيق التراث وخدمة المجتمع المحلي عبر الحلول الرقمية والمعرفية.',
    bio_en: 'From Hadhar village in Jabal Amiqa sub-district, Hubaish District. He has worked in the oil and gas sector since 2000. In October 2020, he launched the “Hubaish District: Nature and People” initiative to document heritage and serve the local community through digital and knowledge-based solutions.',
    source: 'https://www.adngad.net/articles/499738'
  };
  const SECTION_INDEX = new Map(SECTIONS.map((section, index) => [section.id, index]));
  let active = 'all';
  let query = '';
  let covered = false;
  let readerPage = 0;
  let readerShowAll = false;
  const READER_PAGE_SIZE = 6;
  let cart = loadCart();
  let impressions = loadImpressions();
  let started = false;
  const txt = (value, max = 1200) => String(value ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
  const norm = value => txt(value, 4000).toLocaleLowerCase('ar')
    .normalize('NFKD')
    .replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ؤئ]/g, 'ء')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  function el(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = String(value);
    return node;
  }
  function button(label, className, action) {
    const node = el('button', className, label);
    node.type = 'button';
    if (action) node.addEventListener('click', action);
    return node;
  }
  function safeUrl(value) {
    try {
      const url = new URL(String(value));
      return url.protocol === 'https:' ? url.href : '';
    } catch {
      return '';
    }
  }
  function settings() {
    try {
      const value = JSON.parse(localStorage.getItem(SETTINGS) || '{}');
      return {
        scale: Math.min(1.25, Math.max(.9, Number(value.scale) || 1)),
        spacing: Math.min(2.35, Math.max(1.55, Number(value.spacing) || 1.85))
      };
    } catch {
      return { scale: 1, spacing: 1.85 };
    }
  }
  function loadCart() {
    try {
      const value = JSON.parse(localStorage.getItem(CART) || '[]');
      return Array.isArray(value)
        ? value.filter(item => item && item.id && item.title).slice(0, 40)
        : [];
    } catch {
      return [];
    }
  }
  function saveCart() {
    try {
      localStorage.setItem(CART, JSON.stringify(cart));
    } catch {
      if ($('bookBasketStatus')) $('bookBasketStatus').textContent = 'تعذر حفظ السلة على هذا الجهاز.';
    }
    window.dispatchEvent(new CustomEvent('hubaish:book-cart-updated', { detail: { count: cart.length } }));
  }
  function loadImpressions() {
    try {
      const value = JSON.parse(localStorage.getItem(IMPRESSIONS) || '[]');
      return Array.isArray(value) ? value.filter(item => item && typeof item.text === 'string').slice(0, 30) : [];
    } catch {
      return [];
    }
  }
  function saveImpressions() {
    try {
      localStorage.setItem(IMPRESSIONS, JSON.stringify(impressions.slice(0, 30)));
    } catch {
      if ($('libraryImpressionStatus')) $('libraryImpressionStatus').textContent = 'تعذر الحفظ المحلي. مساحة التخزين غير متاحة.';
    }
  }
  function data() {
    return window.HubaishKnowledge?.getData?.() || {};
  }
  const PUBLIC_STATUS_ALLOWLIST = Object.freeze({
    families: new Set(['approved', 'approved_community', 'verified', 'documented', 'family_verified']),
    archives: new Set(['approved', 'approved_community', 'verified', 'documented', 'original_verified', 'documented_original', 'archive_verified']),
    honorRoll: new Set(['attributed_in_report', 'contribution_confirmed', 'approved', 'approved_community', 'verified'])
  });
  const METHODOLOGY_COPY = /^en(?:-|$)/i.test(document.documentElement.lang||'') ? 'Documentation is based on published references, original documents and verifiable citations. It distinguishes established facts from local accounts and records awaiting review.' : 'منهج التوثيق: يعتمد الدليل على المراجع المنشورة والوثائق الأصلية والإحالات القابلة للتحقق، ويميّز بين المعلومة المثبتة والرواية المحلية وما ينتظر المراجعة.';
  function isPubliclyApprovedRecord(record, collection) {
    const status = txt(record?.status, 60).toLowerCase();
    return PUBLIC_STATUS_ALLOWLIST[collection]?.has(status) === true;
  }
  function ensureMethodologyNote(root) {
    if (!root || root.previousElementSibling?.classList.contains('library-methodology-note')) return;
    root.before(el('p', 'library-methodology-note', METHODOLOGY_COPY));
  }
  function records() {
    const source = data();
    const output = [];
    SECTIONS.forEach(section => {
      section.keys.forEach(key => {
        const rows = Array.isArray(source[key]) ? source[key] : [];
        rows
          .filter(record => !PUBLIC_STATUS_ALLOWLIST[key] || isPubliclyApprovedRecord(record, key))
          .forEach(record => output.push({ section, ...record }));
      });
    });
    return output;
  }
  function title(record) {
    return txt(record.title || record.name || 'سجل معرفي', 200);
  }
  function body(record) {
    return txt(
      record.summary || record.body || record.bio || record.description ||
      record.note || record.contribution || record.period || record.kind ||
      'لا يتوفر وصف إضافي في المصدر المحلي.',
      1800
    );
  }
  function renderAuthorCard() {
    const root = $('libraryAuthorCard');
    if (!root) return;
    root.replaceChildren();
    const person = (Array.isArray(data().people) ? data().people : [])
      .find(item => /صادق محمد محمد الناهي/.test(String(item.name || '')));
    const card = el('article', 'library-author-card library-author-card-official');
    const image = document.createElement('img');
    image.src = './assets/images/library/author-sadeq-alnahi.webp';
    image.alt = 'الصورة المرفقة للمهندس صادق محمد محمد الناهي';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.referrerPolicy = 'no-referrer';
    image.addEventListener('error', () => {
      const fallback = el('div', 'library-author-fallback', 'ص');
      fallback.setAttribute('role', 'img');
      fallback.setAttribute('aria-label', 'صورة المؤلف غير متاحة على هذا الجهاز');
      image.replaceWith(fallback);
    }, { once: true });
    const copy = el('div', 'library-author-copy');
    const english=/^en(?:-|$)/i.test(document.documentElement.lang||'');
    copy.append(
      el('span', 'library-eyebrow', english?'Author profile':'بطاقة المؤلف'),
      el('strong', '', AUTHOR.name),
      el('p', '', english?(person?.role_en||AUTHOR.role_en):(person?.role||AUTHOR.role)),
      el('p', '', english?(person?.bio_en||AUTHOR.bio_en):(person?.bio||AUTHOR.bio))
    );
    const sourceUrl = safeUrl(person?.sourceUrl || AUTHOR.source);
    if (sourceUrl) {
      const source = el('a', 'library-source-link', english?'Biography source':'مصدر السيرة');
      source.href = sourceUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.referrerPolicy = 'no-referrer';
      copy.append(source);
    }
    copy.append(el('p', 'library-rights-note',
      'حقوق الملكية الفكرية محفوظة لأصحابها. عرض الأغلفة والبيانات التعريفية لا يمنح إذناً لنسخ النصوص أو إعادة توزيعها أو استغلالها تجارياً.'));
    card.append(image, copy);
    root.append(card);
  }
  function addBook(item) {
    if (!item?.id) return false;
    const row = {
      id: String(item.id),
      title: txt(item.title || item.name, 180),
      mode: txt(item.bookMode || 'request', 20),
      price: Number(item.bookPrice) || 0,
      currency: txt(item.bookCurrency || 'YER', 6),
      location: txt(item.location || 'مكتبة دليل حبيش الرسمية', 120)
    };
    const exists = cart.some(value => value.id === row.id);
    if (!exists) cart.push(row);
    cart = cart.slice(0, 40);
    saveCart();
    renderBasket();
    const message = exists ? 'هذا الإصدار موجود في سلة الكتب.' : 'أُضيف الإصدار إلى سلة الكتب.';
    const status = $('bookBasketStatus');
    if (status) status.textContent = message;
    window.showToast?.(message);
    return !exists;
  }
  function makeCoverImage(item, className) {
    const image = document.createElement('img');
    image.src = './assets/images/library/' + item.file;
    image.alt = 'غلاف ' + item.title;
    image.loading = 'lazy';
    image.decoding = 'async';
    image.width = 600;
    image.height = 800;
    image.addEventListener('error', () => {
      const fallback = el('div', 'library-cover-fallback');
      fallback.append(
        el('span', '', 'HUBAISH DIGITAL LIBRARY'),
        el('strong', '', item.title),
        el('span', '', 'حبيش · اليمن')
      );
      image.replaceWith(fallback);
    }, { once: true });
    if (className) image.className = className;
    return image;
  }
  function libraryLanguage(){
    const value=String(document.documentElement.lang||'ar').toLowerCase();
    return value.startsWith('en')?'EN':value.startsWith('tr')?'TR':value.startsWith('fr')?'FR':'AR';
  }
  function requestOfficialBook(item){
    const language=libraryLanguage();
    const labels={
      AR:{title:'طلب الكتاب عبر واتساب الإدارة',request:'السلام عليكم، أود طلب نسخة من الكتاب التالي:',description:'النبذة:',rights:'يرجى تأكيد التوفر وحقوق النسخة وطريقة التسليم.'},
      EN:{title:'Request a book via admin WhatsApp',request:'Hello, I would like to request a copy of this book:',description:'Description:',rights:'Please confirm availability, copy rights and delivery method.'},
      TR:{title:'Yönetim WhatsApp üzerinden kitap talebi',request:'Merhaba, aşağıdaki kitabın bir nüshasını talep ediyorum:',description:'Açıklama:',rights:'Lütfen bulunabilirliği ve teslimat yöntemini doğrulayın.'},
      FR:{title:'Demander un livre via WhatsApp administratif',request:'Bonjour, je souhaite demander un exemplaire de ce livre :',description:'Description :',rights:'Merci de confirmer la disponibilité, les droits et la livraison.'}
    }[language];
    const details=[labels.request,item.title,labels.description,item.subtitle||'',labels.rights].filter(Boolean).join('\\n');
    if(window.HubaishAdminContact?.open){
      window.HubaishAdminContact.open(labels.title,details);
      return;
    }
    const status=$('libraryStatus')||$('libraryReaderStatus')||$('bookBasketStatus');
    if(status)status.textContent=language==='EN'?'The official administration contact is unavailable.':language==='TR'?'Resmî yönetim iletişim kanalı şu anda kullanılamıyor.':language==='FR'?'Le contact officiel de l’administration est indisponible.':'قناة واتساب الإدارة الرسمية غير متاحة حالياً.';
  }
  function addCoverActions(card, item, options = {}) {
    const actions = el('div', 'library-cover-actions');
    const language=libraryLanguage();
    const copy={
      AR:{locked:'🔒 مقفلة حالياً',read:'🔒 اقرأ الآن — مقفلة حالياً',preview:'🔒 معاينة الغلاف — مقفلة حالياً',request:'اطلب الكتاب عبر واتساب الإدارة'},
      EN:{locked:'🔒 Currently locked',read:'🔒 Read now — locked',preview:'🔒 Cover preview — locked',request:'Request via admin WhatsApp'},
      TR:{locked:'🔒 Şu anda kilitli',read:'🔒 Şimdi oku — kilitli',preview:'🔒 Kapak önizlemesi — kilitli',request:'Yönetim WhatsApp üzerinden isteyin'},
      FR:{locked:'🔒 Actuellement verrouillé',read:'🔒 Lire — verrouillé',preview:'🔒 Aperçu — verrouillé',request:'Demander via WhatsApp administratif'}
    }[language];
    const read=button(copy.read,'btn-primary');
    const preview=button(copy.preview,'btn-sm');
    [read,preview].forEach(control=>{control.disabled=true;control.setAttribute('aria-disabled','true');control.title=copy.locked;});
    const request=button(copy.request,'btn-secondary',()=>requestOfficialBook(item));
    request.classList.add('library-admin-request');
    actions.append(read,preview,request);
    card.append(actions);
    return actions;
  }
  function addSourcesShortcut() {
    const head = $('libraryCoverGrid')?.closest('.library-section')?.querySelector('.library-section-head');
    if (!head || head.querySelector('[data-library-sources-link]')) return;
    const link = el('a', 'btn-secondary', 'المصادر والمراجع');
    link.href = './more-sources-references.html';
    link.dataset.librarySourcesLink = 'true';
    link.style.display = 'inline-flex';
    link.style.marginTop = '10px';
    head.append(link);
  }
  function renderCovers() {
    addSourcesShortcut();
    const root = $('libraryCoverGrid');
    if (!root) return;
    root.replaceChildren();
    COVERS.forEach(item => {
      const card = el('article', 'library-cover-card');
      card.dataset.bookId = item.id;
      card.append(makeCoverImage(item));
      const copy = el('div', 'library-cover-copy');
      copy.append(
        el('span', 'library-eyebrow', item.type),
        el('h4', 'library-cover-title', item.title),
        el('p', 'library-cover-subtitle', item.subtitle),
        el('small', 'library-cover-attribution', item.credit)
      );
      card.append(copy);
      if (window.HubaishSmartFavorites?.createButton) card.append(window.HubaishSmartFavorites.createButton('library:' + item.id, item.title, 'library'));
      addCoverActions(card, item);
      root.append(card);
    });
  }
  function renderOfficialShelf() {
    const root = $('officialBookShelf');
    if (!root) return;
    root.replaceChildren();
    const head = el('header', 'official-book-shelf-head');
    head.append(
      el('span', 'library-eyebrow', 'إصدارات حبيش'),
      el('h3', '', 'رف إصدارات مكتبة دليل حبيش الرسمية'),
      el('p', '', 'إصدارات المكتبة الرقمية والمواد المرجعية. الكتب مقفلة حالياً.')
    );
    root.append(head);
    const grid = el('div', 'official-book-shelf-grid');
    COVERS.forEach(item => {
      const card = el('article', 'official-book-card');
      card.dataset.bookId = item.id;
      card.append(makeCoverImage(item));
      const copy = el('div', 'official-book-copy');
      copy.append(el('h4', '', item.title), el('small', '', item.type),el('p','official-book-summary',item.subtitle));
      card.append(copy);
      if (window.HubaishSmartFavorites?.createButton) card.append(window.HubaishSmartFavorites.createButton('library:' + item.id, item.title, 'library'));
      const english=/^en(?:-|$)/i.test(document.documentElement.lang||'');
      const locked=button(english?'🔒 Currently locked':'🔒 مقفلة حالياً','btn-secondary');
      locked.disabled=true;locked.setAttribute('aria-disabled','true');
      const requestLabels={AR:'اطلب الكتاب عبر واتساب الإدارة',EN:'Request via admin WhatsApp',TR:'Yönetim WhatsApp üzerinden isteyin',FR:'Demander via WhatsApp administratif'};
      const request=button(requestLabels[libraryLanguage()],'btn-primary',()=>requestOfficialBook(item));
      request.classList.add('library-admin-request');
      card.append(locked,request);
      grid.append(card);
    });
    root.append(grid);
  }
  function previewCover(item) {
    const dialog = document.createElement('dialog');
    dialog.className = 'library-cover-dialog';
    dialog.setAttribute('aria-label', 'معاينة غلاف ' + item.title);
    const panel = el('section', 'library-cover-dialog-panel');
    const close = button('إغلاق المعاينة', 'btn-sm', () => dialog.close());
    const image = makeCoverImage(item, 'library-cover-dialog-image');
    panel.append(close, image, el('h3', '', item.title), el('p', '', item.subtitle));
    dialog.append(panel);
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }
  function renderTabs() {
    const root = $('librarySectionTabs');
    if (!root) return;
    root.replaceChildren();
    [{ id: 'all', title: 'الأبواب السبعة' }, ...SECTIONS].forEach(section => {
      const item = button(section.title, 'library-section-tab' + (active === section.id ? ' active' : ''), () => {
        active = section.id;
        renderTabs();
        renderReader();
        updateProgress();
      });
      item.dataset.librarySection = section.id;
      item.setAttribute('aria-pressed', String(active === section.id));
      root.append(item);
    });
  }
  function updateProgress(resultCount) {
    const progress = $('libraryProgress');
    const label = $('libraryProgressLabel');
    if (!progress || !label) return;
    const index = SECTION_INDEX.get(active);
    if (active === 'all') {
      progress.value = 7;
      label.textContent = 'الأبواب السبعة · ' + (resultCount === undefined ? records().length : resultCount).toLocaleString('ar-YE') + ' سجل';
      return;
    }
    progress.value = (index ?? 0) + 1;
    label.textContent = 'الباب ' + ((index ?? 0) + 1).toLocaleString('ar-YE') + ' من ٧ · ' + SECTIONS[index ?? 0].title;
  }
  function renderReader() {
    const root = $('libraryRecords');
    if (!root) return;
    ensureMethodologyNote(root);
    root.replaceChildren();
    const all = records().filter(record =>
      (active === 'all' || record.section.id === active) &&
      (!query || norm([
        title(record), body(record), record.source, record.location,
        record.cuzla, record.category, record.source_year_ar
      ].join(' ')).includes(norm(query)))
    );
    const pageCount = Math.max(1, Math.ceil(all.length / READER_PAGE_SIZE));
    readerPage = Math.min(readerPage, pageCount - 1);
    const visible = readerShowAll ? all : all.slice(readerPage * READER_PAGE_SIZE, (readerPage + 1) * READER_PAGE_SIZE);
    visible.forEach(record => {
      const card = el('article', 'library-record-card');
      const head = el('div', 'library-record-head');
      head.append(el('span', 'library-record-section', record.section.title));
      const status = txt(record.status || record.evidence || '', 180);
      if (status) head.append(el('span', 'library-record-status', status));
      card.append(
        head,
        el('h4', 'library-record-title', title(record)),
        el('p', 'library-record-body', body(record))
      );
      const meta = el('div', 'library-record-meta');
      const location = txt(record.location || record.cuzla || record.subdistrict || '', 180);
      const source = txt(record.source || record.source_year_ar || record.evidence || 'الموسوعة المحلية', 260);
      if (location) meta.append(el('span', '', location));
      meta.append(el('span', '', source));
      card.append(meta);
      if (record.section.id === 'works') {
        const locked=el('span','library-locked-badge',/^en(?:-|$)/i.test(document.documentElement.lang||'')?'🔒 Currently locked':'🔒 مقفلة حالياً');
        locked.setAttribute('aria-label',/^en(?:-|$)/i.test(document.documentElement.lang||'')?'Book currently locked':'الكتاب مقفل حالياً');
        card.append(locked);
      }
      root.append(card);
    });
    const count = $('libraryResultCount');
    if (count) count.textContent = all.length.toLocaleString('ar-YE') + ' سجل' + (readerShowAll || all.length <= READER_PAGE_SIZE ? '' : ' · الصفحة ' + (readerPage + 1).toLocaleString('ar-YE') + ' من ' + pageCount.toLocaleString('ar-YE'));
    renderPagination(all.length, pageCount);
    if (!all.length) {
      root.append(el('p', 'library-empty',
        Object.keys(data()).length
          ? 'لا توجد نتائج مطابقة في هذا الباب.'
          : 'يجري تحميل بيانات الموسوعة. أعد فتح القسم بعد الاتصال.'
      ));
    }
    updateProgress(all.length);
  }
  function renderPagination(total, pageCount) {
    const nav = $('libraryPagination');
    if (!nav) return;
    nav.replaceChildren();
    if (total <= READER_PAGE_SIZE) { nav.hidden = true; return; }
    nav.hidden = false;
    const add = (label, handler, disabled, active) => {
      const control = document.createElement('button');
      control.type = 'button';
      control.className = 'btn-sm' + (active ? ' is-active' : '');
      control.textContent = label;
      control.disabled = !!disabled;
      control.addEventListener('click', handler);
      nav.append(control);
    };
    add('السابق', () => { readerShowAll = false; readerPage = Math.max(0, readerPage - 1); renderReader(); }, readerShowAll || readerPage === 0, false);
    add(readerShowAll ? 'عرض 6 سجلات' : 'عرض الكل', () => { readerShowAll = !readerShowAll; readerPage = 0; renderReader(); }, false, readerShowAll);
    add('التالي', () => { readerShowAll = false; readerPage = Math.min(pageCount - 1, readerPage + 1); renderReader(); }, readerShowAll || readerPage >= pageCount - 1, false);
  }
  function renderDistricts() {
    const root = $('libraryDistrictGrid');
    if (!root) return;
    root.replaceChildren();
    const rows = window.HubaishCatalog?.districts || [];
    rows.forEach((district, index) => {
      const card = el('article', 'library-district-card');
      card.append(
        el('span', 'library-district-index', String(index + 1).padStart(2, '0')),
        el('h4', '', district[0] || 'اسم غير متاح'),
        el('p', '', district[4] || 'لا يوجد وصف إضافي في القائمة المرجعية.')
      );
      const open = button('فتح في دليل العزل', 'btn-sm', () => {
        document.querySelector('.nav-btn[data-tab="heritage"]')?.click();
        window.HubaishSetHeritagePane?.('districts');
        const input = $('uzalSearchInput');
        if (input) {
          input.value = district[0] || '';
          input.dispatchEvent(new Event('input', { bubbles: true }));
        }
      });
      card.append(open);
      root.append(card);
    });
    if (rows.length !== 22) {
      root.append(el('p', 'library-data-note',
        'عدد الأسماء المتاح في المصدر الحالي ' + rows.length.toLocaleString('ar-YE') +
        '. القائمة المرجعية بانتظار اعتماد مديرية حبيش.'
      ));
    }
  }
  function renderBasket() {
    const root = $('bookBasketItems');
    const count = $('bookBasketCount');
    if (!root || !count) return;
    root.replaceChildren();
    count.textContent = cart.length.toLocaleString('ar-YE');
    if (!cart.length) {
      root.append(el('p', 'library-empty', 'السلة فارغة. أضف إصداراً رسمياً أو كتاباً من إعلانات السوق.'));
    }
    cart.forEach(item => {
      const row = el('div', 'book-basket-row');
      const titleNode=el('span','',item.title);
      titleNode.dataset.title=String(item.title||'').trim();
      row.append(titleNode);
      const remove = button('إزالة', 'book-basket-remove', () => {
        cart = cart.filter(value => value.id !== item.id);
        saveCart();
        renderBasket();
      });
      row.append(remove);
      root.append(row);
    });
    if ($('bookBasketTotal')) {
      $('bookBasketTotal').textContent = cart.length.toLocaleString('ar-YE') + ' كتب';
    }
    if ($('bookBasketWhatsapp')) $('bookBasketWhatsapp').disabled = !cart.length;
  }
  function sendBasket() {
    if (!cart.length) return;
    const lines = cart.map((item, index) => {
      const kind = item.mode === 'request'
        ? 'طلب نسخة'
        : item.mode === 'exchange'
          ? 'تبادل'
          : 'للبيع';
      return (index + 1) + '. ' + item.title + ' — ' + kind +
        (item.price ? ' — ' + item.price + ' ' + item.currency : '') +
        (item.location ? ' — ' + item.location : '');
    });
    const message = [
      'طلب كتب من سوق حبيش',
      'أرغب في الاستفسار عن الإصدارات التالية:',
      ...lines,
      'يرجى تأكيد التوفر وحقوق النسخة والسعر وطريقة التسليم.'
    ].join('\n');
    window.open('https://wa.me/?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
  }
  function privacy(value) {
    covered = Boolean(value);
    const reader = $('libraryReader');
    const veil = $('libraryPrivacyCover');
    const toggle = $('libraryPrivacyToggle');
    reader?.classList.toggle('is-covered', covered);
    if (veil) veil.hidden = !covered;
    if (toggle) {
      toggle.textContent = covered ? 'إيقاف ستار الخصوصية' : 'تشغيل ستار الخصوصية';
      toggle.setAttribute('aria-pressed', String(covered));
    }
  }
  function openReader(sectionId, bookId) {
    if (sectionId && SECTION_INDEX.has(sectionId)) active = sectionId;
    else active = 'all';
    query = '';
    if ($('librarySearchInput')) $('librarySearchInput').value = '';
    renderTabs();
    renderReader();
    privacy(false);
    const titleNode = $('libraryReaderTitle');
    if (titleNode && bookId) {
      const item = COVERS.find(cover => cover.id === bookId);
      if (item) titleNode.textContent = 'القارئ التفاعلي · ' + item.title;
    }
    $('libraryReader')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    $('librarySearchInput')?.focus({ preventScroll: true });
  }
  function renderImpressions() {
    const root = $('libraryImpressions');
    if (!root) return;
    root.replaceChildren();
    if (!impressions.length) {
      root.append(el('p', 'library-empty', 'لا توجد انطباعات محفوظة على هذا الجهاز بعد.'));
      return;
    }
    impressions.forEach(item => {
      const card = el('article', 'library-impression-card');
      const date = new Date(item.createdAt);
      const formatted = Number.isFinite(date.getTime())
        ? new Intl.DateTimeFormat('ar-YE', { dateStyle: 'medium', timeStyle: 'short' }).format(date)
        : 'وقت غير محدد';
      card.append(el('p', '', item.text), el('small', '', formatted));
      root.append(card);
    });
  }
  function bindImpressions() {
    const form = $('libraryImpressionForm');
    if (!form || form.dataset.ready === 'true') return;
    form.dataset.ready = 'true';
    form.addEventListener('submit', event => {
      event.preventDefault();
      const input = $('libraryImpressionInput');
      const value = txt(input?.value, 500);
      if (!value) {
        if ($('libraryImpressionStatus')) $('libraryImpressionStatus').textContent = 'اكتب انطباعاً قبل الحفظ.';
        input?.focus();
        return;
      }
      impressions.unshift({ text: value, createdAt: new Date().toISOString() });
      impressions = impressions.slice(0, 30);
      saveImpressions();
      form.reset();
      if ($('libraryImpressionStatus')) $('libraryImpressionStatus').textContent = 'حُفظ الانطباع على هذا الجهاز فقط.';
      renderImpressions();
    });
  }
  function bind() {
    const entryHub = $('heritageLibraryContent');
    if (entryHub && entryHub.dataset.entryHubReady !== 'true') {
      entryHub.dataset.entryHubReady = 'true';
      entryHub.addEventListener('click', event => {
        const trigger = event.target.closest('[data-library-entry]');
        if (!trigger) return;
        const destination = trigger.dataset.libraryEntry;
        if (destination === 'districts') {
          window.HubaishOpenHeritagePane?.('districts');
          return;
        }
        if (destination !== 'catalog' && destination !== 'reader') return;
        const target = destination === 'reader' ? $('libraryReader') : $('libraryCoverGrid');
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        target?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      });
    }
    $('librarySearchInput')?.addEventListener('input', event => {
      query = event.target.value;
      readerPage = 0;
      readerShowAll = false;
      renderReader();
    });
    $('librarySectionTabs')?.addEventListener('click', event => {
      const tab = event.target.closest('[data-library-section]');
      if (!tab) return;
      active = tab.dataset.librarySection || 'all';
      readerPage = 0;
      readerShowAll = false;
      renderTabs();
      renderReader();
    });
    $('libraryPrivacyToggle')?.addEventListener('click', () => privacy(!covered));
    $('libraryPrivacyReveal')?.addEventListener('click', () => privacy(false));
    const config = settings();
    const reader = $('libraryReader');
    const apply = () => {
      reader?.style.setProperty('--library-font-scale', String(config.scale));
      reader?.style.setProperty('--library-line-spacing', String(config.spacing));
      if ($('libraryFontScale')) $('libraryFontScale').value = String(config.scale);
      if ($('libraryLineSpacing')) $('libraryLineSpacing').value = String(config.spacing);
      try {
        localStorage.setItem(SETTINGS, JSON.stringify(config));
      } catch {
        // Local reading controls remain usable without persistent browser storage.
      }
    };
    $('libraryFontScale')?.addEventListener('input', event => {
      config.scale = Number(event.target.value) || 1;
      apply();
    });
    $('libraryFontIncrease')?.addEventListener('click', () => {
      config.scale = Math.min(1.25, Math.round((config.scale + .05) * 100) / 100);
      apply();
    });
    $('libraryFontDecrease')?.addEventListener('click', () => {
      config.scale = Math.max(.9, Math.round((config.scale - .05) * 100) / 100);
      apply();
    });
    $('libraryLineSpacing')?.addEventListener('input', event => {
      config.spacing = Number(event.target.value) || 1.85;
      apply();
    });
    document.addEventListener('click', event => {
      const trigger = event.target?.closest?.('[data-official-book-add]');
      if (!trigger) return;
      event.preventDefault();
      event.stopPropagation();
      const item = COVERS.find(row => row.id === trigger.dataset.officialBookAdd);
      if (!item) return;
      addBook({
        id: 'official-' + item.id,
        title: item.title,
        bookMode: 'request',
        bookPrice: 0,
        bookCurrency: 'YER',
        location: 'مكتبة دليل حبيش الرسمية'
      });
    }, true);
    $('bookBasketWhatsapp')?.addEventListener('click', sendBasket);
    $('bookBasketClear')?.addEventListener('click', () => {
      cart = [];
      saveCart();
      renderBasket();
    });
    document.addEventListener('hubaish:marketplace-loaded', refreshBooks);
    document.addEventListener('hubaish:marketplace-loaded', renderOfficialShelf);
    window.addEventListener('hubaish:languagechange',()=>{renderCovers();renderOfficialShelf();});
    document.addEventListener('hubaish:marketplace-updated', renderOfficialShelf);
    window.addEventListener('hubaish:knowledge-ready', () => {
      renderReader();
      renderAuthorCard();
    });
    bindImpressions();
    apply();
    renderImpressions();
    privacy(false);
  }
  function refreshBooks() {
    const root = $('bookStoreGrid');
    if (!root) return;
    root.replaceChildren();
    const rows = (window.HubaishMarket?.getRecords?.() || [])
      .filter(item => item.marketCategory === 'book');
    if ($('bookStoreStatus')) {
      $('bookStoreStatus').textContent = rows.length
        ? 'إعلانات الكتب المعتمدة: ' + rows.length.toLocaleString('ar-YE')
        : 'لا توجد إعلانات كتب معتمدة حالياً.';
    }
    if (!rows.length) {
      root.append(el('p', 'library-empty', 'لا توجد كتب مجتمعية معروضة. الإصدارات الرسمية متاحة في الرف أدناه.'));
      return;
    }
    rows.forEach(item => {
      const card = el('article', 'book-store-card');
      card.append(
        el('span', 'library-record-section', item.bookMode === 'exchange' ? 'للتبادل' : 'للبيع'),
        el('h4', '', item.title || item.name),
        el('p', '', item.body || 'لا يوجد وصف إضافي.')
      );
      if (item.bookPrice) {
        card.append(el('strong', 'book-store-price',
          Number(item.bookPrice).toLocaleString('ar-YE') + ' ' + (item.bookCurrency || 'YER')));
      }
      if (item.location) card.append(el('small', 'book-store-location', item.location));
      card.append(button('أضف إلى سلة الكتب', 'btn-primary', () => addBook(item)));
      root.append(card);
    });
  }
  function init() {
    if (started || !$('hubaishDigitalLibrary')) return;
    started = true;
    renderCovers();
    renderAuthorCard();
    renderTabs();
    renderReader();
    renderDistricts();
    renderBasket();
    renderOfficialShelf();
    renderImpressions();
    bind();
  }
  window.HubaishLibrary = {
    init,
    addBook,
    refresh: refreshBooks,
    refreshReader: renderReader,
    openReader,
    coverItems: () => COVERS.map(item => ({ ...item })),
    sections: () => SECTIONS.map(item => ({ ...item }))
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();