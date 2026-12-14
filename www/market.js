'use strict';
(() => {
  const WORKER = 'https://hubaish-cms.baraagpt6.workers.dev';
  const API_PATH = '/api/marketplace';
  const CACHE_KEY = 'hubaish.marketplace.approved.v1';
  const LABELS = {
    all: 'كل الإعلانات',
    shop: 'محلات',
    artisan: 'حرفيون',
    family: 'أسر منتجة',
    driver: 'سائقون ونقل',
    service: 'خدمات',
    weekly_market: 'السوق الأسبوعي',
    sale: 'للبيع',
    wanted: 'للطلب',
    book: 'كتب ومراجع',
    book_sale: 'بيع كتب',
    book_exchange: 'تبادل كتب'
  };
  const $ = id => document.getElementById(id);
  let records = [];
  let activeCategory = 'all';
  let initialized = false;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function normalizeArabic(value) {
    return String(value || '')
      .normalize('NFKD')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/[ىي]/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[ؤئ]/g, 'ء')
      .replace(/[ًٌٍَُِّْ]/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function safeSourceUrl(value) {
    try {
      const url = new URL(String(value || '').trim());
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch {
      return '';
    }
  }

  function dateLabel(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return 'تاريخ النشر غير متوفر';
    return new Intl.DateTimeFormat('ar-YE', {
      dateStyle: 'medium',
      timeZone: 'Asia/Aden'
    }).format(date);
  }

  function readCache() {
    try {
      const value = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      return value && Array.isArray(value.items) ? value : null;
    } catch {
      return null;
    }
  }

  function writeCache(items, updatedAt) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        items: items.slice(0, 250),
        updatedAt: updatedAt || new Date().toISOString()
      }));
    } catch {
      // Private browsing or exhausted storage must not block the public directory.
    }
  }

  function visibleRecords() {
    const query = normalizeArabic($('marketSearchInput')?.value || '');
    return records.filter(item => {
      const categoryMatch = activeCategory === 'all' ||
        item.marketCategory === activeCategory ||
        (activeCategory === 'book_sale' && item.marketCategory === 'book' && item.bookMode !== 'exchange') ||
        (activeCategory === 'book_exchange' && item.marketCategory === 'book' && item.bookMode === 'exchange');
      const searchable = normalizeArabic([
        item.title, item.name, item.body, item.location, item.source,
        LABELS[item.marketCategory] || ''
      ].join(' '));
      return categoryMatch && (!query || searchable.includes(query));
    });
  }

  function renderFilters() {
    const root = $('marketCategoryFilters');
    if (!root) return;
    root.replaceChildren();
    Object.entries(LABELS).forEach(([value, label]) => {
      const button = element('button', 'market-filter' + (activeCategory === value ? ' active' : ''), label);
      button.type = 'button';
      button.dataset.marketFilter = value;
      button.setAttribute('aria-pressed', String(activeCategory === value));
      root.append(button);
    });
    $('marketQuickBookSale')?.setAttribute('aria-pressed', String(activeCategory === 'book_sale'));
    $('marketQuickBookExchange')?.setAttribute('aria-pressed', String(activeCategory === 'book_exchange'));
  }

  function renderCard(item) {
    const card = element('article', 'market-card');
    card.dataset.marketId = String(item.id || '');
    const head = element('div', 'market-card-head');
    const category = element('span', 'market-card-category', LABELS[item.marketCategory] || 'إعلان محلي');
    const date = element('time', 'market-card-date', dateLabel(item.createdAt));
    head.append(category, date);
    if (item.autoPublished === true) head.append(element('span', 'market-card-publish-state', 'نُشر بعد فحص الحماية'));
    if (item.verified === true) head.append(element('span', 'market-card-verified', 'موثّق ✓'));
    const title = element('h3', 'market-card-title', item.title || item.name || 'إعلان من المجتمع');
    const owner = element('p', 'market-card-owner', item.name || 'معلن من المجتمع');
    const body = element('p', 'market-card-body', item.body || 'لا يوجد وصف إضافي.');
    const meta = element('div', 'market-card-meta');
    if (item.location) meta.append(element('span', '', item.location));
    if (item.source) meta.append(element('span', '', 'المصدر: ' + item.source));
    card.append(head, title, owner, body);
    if (meta.childElementCount) card.append(meta);

    if (item.contactPublic === true && item.contactPublicValue) {
      const contact = String(item.contactPublicValue).trim();
      const actions = element('div', 'market-card-actions');
      if (/^\+?[0-9\s().-]{7,24}$/.test(contact)) {
        const link = element('a', 'market-contact-link', 'اتصال');
        link.href = 'tel:' + contact.replace(/[^+0-9]/g, '');
        link.setAttribute('rel', 'nofollow');
        actions.append(link);
      } else {
        actions.append(element('span', 'market-contact-text', contact));
      }
      card.append(actions);
    } else {
      card.append(element('p', 'market-private-note', 'وسيلة التواصل غير منشورة'));
    }

    const actions = element('div', 'market-card-actions');
    const adminContact = element('button', 'market-report-button market-admin-contact-button', 'التواصل مع إدارة الدليل');
    adminContact.type = 'button';
    adminContact.addEventListener('click', () => {
      const details = [
        'استفسار أو ملاحظة بخصوص إعلان في سوق حبيش',
        'معرّف الإعلان: ' + String(item.id || 'غير متاح'),
        'العنوان: ' + String(item.title || item.name || 'غير متاح'),
        'التصنيف: ' + String(LABELS[item.marketCategory] || 'إعلان محلي'),
        'الموقع: ' + String(item.location || 'غير محدد'),
        item.contactPublic === true && item.contactPublicValue ? 'رقم المعلن المنشور: ' + String(item.contactPublicValue) : ''
      ].filter(Boolean).join('\n');
      window.HubaishAdminContact?.open('إدارة إعلانات سوق حبيش', details);
    });
    actions.append(adminContact);
    if (item.marketCategory === 'book') {
      const mode = item.bookMode === 'exchange' ? 'للتبادل' : 'للبيع';
      meta.append(element('span', '', mode));
      if (Number(item.bookPrice) > 0) meta.append(element('span', '', Number(item.bookPrice).toLocaleString('ar-YE') + ' ' + (item.bookCurrency || 'YER')));
      const addBook = element('button', 'market-qr-button', 'أضف إلى سلة الكتب');
      addBook.type = 'button';
      addBook.addEventListener('click', () => window.HubaishLibrary?.addBook(item));
      actions.append(addBook);
    }
    const share = element('button', 'market-share-button', 'مشاركة الإعلان');
    share.type = 'button';
    share.addEventListener('click', async () => {
      const text = [item.title || item.name, item.body, item.location, item.contactPublic === true ? item.contactPublicValue : ''].filter(Boolean).join('\n');
      try {
        if (navigator.share) await navigator.share({ title: item.title || 'إعلان من سوق حبيش', text });
        else if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          setStatus('تم نسخ تفاصيل الإعلان للمشاركة.', 'success');
        } else setStatus(text, 'info');
      } catch (error) {
        if (error?.name !== 'AbortError') setStatus('تعذرت مشاركة الإعلان من هذا الجهاز.', 'error');
      }
    });
    actions.append(share);
    const qr = element('button', 'market-qr-button', 'بطاقة رقمية QR');
    qr.type = 'button';
    qr.addEventListener('click', () => window.HubaishLifeTools?.showBusinessCard(item));
    actions.append(qr);
    const report = element('button', 'market-report-button', 'إبلاغ');
    report.type = 'button';
    report.addEventListener('click', () => window.HubaishLifeTools?.reportRecord('marketplace', item.id));
    actions.append(report);
    const sourceUrl = safeSourceUrl(item.source);
    if (sourceUrl) {
      const source = element('a', 'market-source-link', 'فتح المصدر');
      source.href = sourceUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      actions.append(source);
    }
    card.append(actions);
    return card;
  }

  function setStatus(message, state = 'info') {
    const status = $('marketDirectoryStatus');
    if (!status) return;
    status.textContent = message;
    status.dataset.state = state;
  }

  function render() {
    const root = $('marketDirectory');
    if (!root) return;
    root.replaceChildren();
    const results = visibleRecords();
    const count = $('marketDirectoryCount');
    if (count) count.textContent = results.length ? results.length.toLocaleString('ar-YE') + ' إعلان' : 'لا توجد نتائج مطابقة';
    if (!results.length) {
      const empty = element('div', 'market-empty');
      empty.append(
        element('strong', '', records.length ? 'لا توجد إعلانات في هذا التصنيف.' : 'سوق حبيش يبدأ بمساهمات أهله.'),
        element('p', '', records.length
          ? 'غيّر التصنيف أو كلمة البحث.'
          : 'لا توجد إعلانات معتمدة حالياً. أرسل إعلانك، وسيظهر بعد فحصه واعتماده.')
      );
      const add = element('button', 'btn-primary', 'أعلن عن منتج أو خدمة');
      add.type = 'button';
      add.dataset.marketSubmit = 'true';
      empty.append(add);
      root.append(empty);
      return;
    }
    const grid = element('div', 'market-card-grid');
    results.slice(0, 120).forEach(item => grid.append(renderCard(item)));
    root.append(grid);
  }

  function moveSubmissionForm() {
    const form = $('marketListingForm');
    const target = $('marketFormContent');
    const card = form?.closest('.knowledge-submission-panel');
    if (card && target && card.parentElement !== target) target.append(card);
    if (card) card.hidden = true;
    return { form, card };
  }

  function setSubmissionStatus(form, message, state) {
    const note = form.querySelector('[aria-live]');
    if (!note) return;
    note.textContent = message;
    if (state) note.dataset.state = state;
    else delete note.dataset.state;
  }

  async function submitListing(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (form.dataset.submitting === 'true') return;
    const button = form.querySelector('button[type="submit"]');
    form.dataset.submitting = 'true';
    if (button) button.disabled = true;

    const value = (name, max) => String(form.querySelector('[name="' + name + '"]')?.value || '').trim().slice(0, max);
    const payload = {
      type: 'marketplace',
      website: value('website', 200),
      name: value('name', 120),
      title: value('title', 180),
      marketCategory: value('marketCategory', 40),
      bookMode: value('bookMode', 20) || 'sale',
      bookPrice: Number(value('bookPrice', 24)) || 0,
      bookCurrency: value('bookCurrency', 6) || 'YER',
      location: value('location', 120),
      body: value('body', 3000),
      source: value('source', 1000),
      contact: value('contact', 160),
      publicContact: form.querySelector('[name="publicContact"]')?.checked === true,
      publishConsent: form.querySelector('[name="publishConsent"]')?.checked === true
    };

    let timer = 0;
    try {
      if (!payload.name || !payload.title || !payload.body || !payload.location || !payload.contact) {
        throw new Error('أكمل اسم المعلن والعنوان والتفاصيل والموقع ووسيلة التواصل.');
      }
      if (!Object.prototype.hasOwnProperty.call(LABELS, payload.marketCategory) || payload.marketCategory === 'all') {
        throw new Error('اختر تصنيفاً صالحاً للإعلان.');
      }
      if (payload.marketCategory === 'book' && (!['sale','exchange'].includes(payload.bookMode) || !Number.isFinite(payload.bookPrice) || payload.bookPrice < 0 || !['YER','SAR','USD'].includes(payload.bookCurrency))) {
        throw new Error('تحقق من نوع عرض الكتاب والسعر والعملة.');
      }
      if (!payload.publishConsent) {
        throw new Error('يلزم تأكيد صحة بيانات الإعلان وامتلاك حق نشرها.');
      }

      const controller = new AbortController();
      timer = window.setTimeout(() => controller.abort(), 20000);
      setSubmissionStatus(form, 'يجري إرسال الإعلان إلى فحص الحماية…', 'loading');
      const result = window.HubaishApi?.fetchJSON
        ? await window.HubaishApi.fetchJSON(WORKER + API_PATH, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
            cache: 'no-store',
            signal: controller.signal
          }, 20000)
        : await (async () => {
            const response = await fetch(WORKER + API_PATH, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify(payload),
              cache: 'no-store',
              signal: controller.signal
            });
            const body = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(body.error || 'تعذر إرسال الإعلان.');
            return body;
          })();
      if (result.autoPublished !== true) throw new Error('لم يؤكد الخادم إتمام فحص الإعلان ونشره.');
      form.reset();
      setSubmissionStatus(form, 'تم نشر الإعلان بعد فحص الحماية الآلي. لا تظهر وسيلة التواصل إلا بموافقتك.', 'success');
      window.dispatchEvent(new CustomEvent('hubaish:marketplace-updated'));
    } catch (error) {
      const message = error?.name === 'AbortError'
        ? 'انتهت مهلة الاتصال. حاول إرسال الإعلان مرة أخرى.'
        : error?.message || 'تعذر إرسال الإعلان. حاول مرة أخرى.';
      setSubmissionStatus(form, message, 'error');
    } finally {
      if (timer) window.clearTimeout(timer);
      delete form.dataset.submitting;
      if (button) button.disabled = false;
    }
  }

  function bindSubmissionForm(form) {
    if (!form || form.dataset.marketSubmitReady === 'true') return;
    form.dataset.marketSubmitReady = 'true';
    const category = form.querySelector('[name="marketCategory"]');
    const bookFields = $('bookListingFields');
    const syncBookFields = () => {
      if (bookFields) bookFields.hidden = category?.value !== 'book';
    };
    category?.addEventListener('change', syncBookFields);
    syncBookFields();
    form.addEventListener('reset', () => window.setTimeout(syncBookFields, 0));
    form.addEventListener('submit', submitListing);
  }

  function openBookSubmissionForm() {
    const form = $('marketListingForm');
    const category = form?.querySelector('[name="marketCategory"]');
    if (category) {
      category.value = 'book';
      category.dispatchEvent(new Event('change', { bubbles: true }));
    }
    openSubmissionForm();
  }

  function setBookFilter(category) {
    activeCategory = category;
    renderFilters();
    render();
    const button = $('marketCategoryFilters')?.querySelector('[data-market-filter="' + category + '"]');
    button?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    $('marketDirectoryTitle')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openSubmissionForm() {
    const { form, card } = moveSubmissionForm();
    if (!form || !card) return;
    card.hidden = false;
    card.classList.add('market-form-is-open');
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.querySelector('input[name="title"]')?.focus({ preventScroll: true });
  }

  function openItem(id) {
    const item = records.find(row => String(row.id) === String(id));
    if (!item) return false;
    document.querySelector('.nav-btn[data-tab="market"]')?.click();
    render();
    window.requestAnimationFrame(() => {
      const card = Array.from(document.querySelectorAll('#marketDirectory [data-market-id]')).find(node => node.dataset.marketId === String(id));
      card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card?.classList.add('market-card-highlight');
    });
    return true;
  }

  async function load({ silent = false } = {}) {
    const cached = readCache();
    if (cached && !records.length) {
      records = cached.items.filter(item => item && item.type === 'marketplace');
      renderFilters();
      render();
      if (cached.updatedAt) setStatus('عرض نسخة محفوظة من ' + dateLabel(cached.updatedAt), 'stale');
    }
    if (!silent && !records.length) {
      const root = $('marketDirectory');
      if (root) {
        root.replaceChildren();
        const skeleton = element('div', 'market-skeleton');
        for (let i = 0; i < 3; i++) skeleton.append(element('span', 'market-skeleton-card'));
        root.append(skeleton);
      }
      setStatus(/^en(?:-|$)/i.test(document.documentElement.lang||'')?'Loading approved listings…':'يجري تحميل الإعلانات المعتمدة…');
    }

    let timer = 0;
    try {
      const payload = window.HubaishApi?.fetchJSON
        ? await window.HubaishApi.fetchJSON(WORKER + API_PATH, { method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-store' }, 10000)
        : await (async () => {
            const controller = new AbortController();
            timer = window.setTimeout(() => controller.abort(), 10000);
            const response = await fetch(WORKER + API_PATH, { method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-store', signal: controller.signal });
            const body = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(body.error || 'تعذر تحميل السوق.');
            return body;
          })();
      const items = Array.isArray(payload.submissions) ? payload.submissions : [];
      records = items.filter(item =>
        item && item.type === 'marketplace' &&
        typeof item.title === 'string' &&
        typeof item.body === 'string'
      );
      writeCache(records, new Date().toISOString());
      renderFilters();
      render();
      window.dispatchEvent(new CustomEvent('hubaish:marketplace-loaded'));
      window.HubaishLibrary?.refresh?.();
      setStatus(
        payload.listDegraded
          ? (/^en(?:-|$)/i.test(document.documentElement.lang||'')?'The market list is temporarily partial. Try again later.':'قائمة السوق جزئية مؤقتاً. أعد المحاولة لاحقاً.')
          : (/^en(?:-|$)/i.test(document.documentElement.lang||'')?'Approved listings updated.':'تم تحديث الإعلانات المعتمدة الآن.'),
        payload.listDegraded ? 'warning' : 'success'
      );
      window.dispatchEvent(new CustomEvent('hubaish:marketplace-updated'));
    } catch (error) {
      if (records.length) {
        render();
        setStatus(/^en(?:-|$)/i.test(document.documentElement.lang||'')?'Connection unavailable. Showing listings saved on this device.':'الاتصال غير متاح. تعرض القائمة المحفوظة على هذا الجهاز.', 'stale');
      } else {
        render();
        setStatus(/^en(?:-|$)/i.test(document.documentElement.lang||'')?(error?.name==='AbortError'?'The request timed out. Try refreshing.':'The market is temporarily unavailable.'):(error?.name==='AbortError'?'انتهت مهلة الاتصال. حاول التحديث.':'تعذر الوصول إلى السوق الآن.'),'error');
      }
    } finally {
      window.clearTimeout(timer);
    }
  }

  function bindMarketActionDelegation() {
    if (document.documentElement.dataset.marketActionDelegation === 'ready') return;
    document.documentElement.dataset.marketActionDelegation = 'ready';
    document.addEventListener('click', event => {
      const drawerTrigger = document.getElementById('uxOpenMarketForm');
      const bookButton = event.target?.closest?.('#marketAddBookButton');
      if (bookButton) {
        event.preventDefault();
        event.stopImmediatePropagation();
        openBookSubmissionForm();
        if (drawerTrigger) drawerTrigger.click();
        return;
      }
      const listingButton = event.target?.closest?.('#marketAddButton,#uxOpenMarketForm,[data-market-submit]');
      if (!listingButton) return;
      openSubmissionForm();
      if (listingButton.dataset.marketSubmit === 'true' && drawerTrigger) {
        event.preventDefault();
        event.stopImmediatePropagation();
        drawerTrigger.click();
      }
    }, true);
  }

  function init() {
    if (initialized || !$('marketDirectory')) return;
    initialized = true;
    $('marketSearchInput')?.addEventListener('input', render);
    $('marketCategoryFilters')?.addEventListener('click', event => {
      const button = event.target.closest('[data-market-filter]');
      if (!button) return;
      activeCategory = button.dataset.marketFilter || 'all';
      renderFilters();
      render();
    });
    $('marketQuickBookSale')?.addEventListener('click', () => setBookFilter('book_sale'));
    $('marketQuickBookExchange')?.addEventListener('click', () => setBookFilter('book_exchange'));
    bindMarketActionDelegation();
    const { form } = moveSubmissionForm();
    bindSubmissionForm(form);
    $('marketRefreshButton')?.addEventListener('click', () => load());
    document.addEventListener('hubaish:marketplace-updated', () => load({ silent: true }));
    renderFilters();
    load();
  }

  window.HubaishMarket = {
    init,
    refresh: load,
    openSubmissionForm,
    openBookSubmissionForm,
    setBookFilter,
    openItem,
    getRecords: () => records.slice()
  };
})();
