'use strict';
(() => {
  const WORKER = 'https://hubaish-cms.baraagpt6.workers.dev';
  const CACHE_KEY = 'hubaish.jobs.community.v1';
  const REGION_LABELS = {
    hubaish_ibb: 'حبيش وإب',
    sanaa_other: 'صنعاء وبقية المحافظات',
    saudi: 'المملكة العربية السعودية',
    gulf: 'قطر ودول الخليج',
    remote: 'عمل عن بُعد'
  };
  const CATEGORY_LABELS = {
    construction: 'المقاولات والبناء',
    hospitality: 'المطاعم والمقاهي',
    sales: 'التجارة والمبيعات',
    transport: 'القيادة والنقل',
    education_health: 'التعليم والصحة',
    technology: 'التقنية',
    trades: 'الحرف والمهن'
  };

  const VERIFIED_YEMEN_OPPORTUNITIES = [
    {
      id: 'yemenhr-msf-construction-ibb-2026-12',
      title: 'مدير إنشاءات — أطباء بلا حدود (MSF)',
      organization: 'MSF',
      location: 'إب — مشروع الكيلو / مستشفى القاعدة',
      region: 'hubaish_ibb',
      publishedAt: '2026-12-01',
      deadline: '2026-12-09',
      source: 'YemenHR',
      sourceUrl: 'https://humanitairejobs.org/ar/job/yemenhr-15463-construction-manager/',
      detail: 'إشراف هندسي على أنشطة البناء والتأهيل في مشروع الكيلو بمستشفى القاعدة في إب. نُشر 1 ديسمبر 2026، وآخر موعد 9 ديسمبر 2026 الساعة 5 مساءً بتوقيت اليمن.'
    },
    {
      id: 'yemenhr-direct-aid-health-sanaa-2026-12',
      title: 'مشرف قسم تخصصي — الصحة والإغاثة',
      organization: 'Direct Aid',
      location: 'صنعاء',
      region: 'sanaa_other',
      publishedAt: '2026-12-02',
      deadline: '2026-12-10',
      source: 'YemenHR',
      sourceUrl: 'https://humanitairejobs.org/en/job/yemenhr-15474-/',
      detail: 'إشراف على تخطيط ومتابعة برامج الصحة والإغاثة في صنعاء. نُشر 2 ديسمبر 2026، وآخر موعد 10 ديسمبر 2026 الساعة 23:59 بتوقيت عدن.'
    },
    {
      id: 'yemenhr-zam-admin-sanaa-2026-12',
      title: 'منسق إداري — ZAM Law Firm',
      organization: 'ZAM Law Firm',
      location: 'صنعاء',
      region: 'sanaa_other',
      publishedAt: '2026-11-26',
      deadline: '2026-12-10',
      source: 'YemenHR',
      sourceUrl: 'https://5tawzeef.com/en/job/2057121/%D9%85%D9%86%D8%B3%D9%82-%D8%A5%D8%AF%D8%A7%D8%B1%D9%8A',
      detail: 'تنسيق العمليات الإدارية اليومية والمواعيد والملفات في مكتب ZAM Law Firm بصنعاء. نُشر 26 نوفمبر 2026، وآخر موعد 10 ديسمبر 2026.'
    }
  ];

  const JOB_PORTALS = [
    {
      id: 'portal-yemenhr',
      title: 'YemenHR — وظائف اليمن',
      region: 'حبيش وإب وصنعاء وبقية المحافظات',
      detail: 'منصة تعرض إعلانات وظائف ومناقصات في اليمن. استخدم البحث باسم المدينة أو المجال.',
      source: 'YemenHR',
      url: 'https://yemenhr.com/jobs'
    },
    {
      id: 'portal-unicef-yemen',
      title: 'UNICEF — فرص العمل في اليمن',
      region: 'اليمن والفرص الدولية',
      detail: 'صفحة فرص العمل الرسمية لليونيسف. راجع شروط كل إعلان وموقعه.',
      source: 'UNICEF',
      url: 'https://www.unicef.org/yemen/job-opportunities'
    },
    {
      id: 'portal-saudi-bayt',
      title: 'وظائف المملكة العربية السعودية',
      region: 'السعودية',
      detail: 'بوابة بحث عن وظائف منشورة في مدن المملكة؛ لا تمثل إعلاناً محدداً.',
      source: 'Bayt',
      url: 'https://www.bayt.com/en/saudi-arabia/jobs/'
    },
    {
      id: 'portal-qatar-moi',
      title: 'بوابة التوظيف — وزارة الداخلية القطرية',
      region: 'قطر',
      detail: 'بوابة حكومية للبحث عن الشواغر وإرسال طلبات التوظيف عند توفرها.',
      source: 'وزارة الداخلية القطرية',
      url: 'https://portal.moi.gov.qa/careers/guest/home_home.do?request_locale=en'
    },
    {
      id: 'portal-gulf-bayt',
      title: 'وظائف الخليج والدول العربية',
      region: 'الخليج',
      detail: 'بوابة بحث إقليمية. حدّد الدولة والإقامة والخبرة قبل التقديم.',
      source: 'Bayt',
      url: 'https://www.bayt.com/en/international/jobs/'
    },
    {
      id: 'portal-upwork-remote',
      title: 'وظائف ومشاريع عن بُعد',
      region: 'العمل عن بُعد والعمل الحر',
      detail: 'مشاريع مستقلة في التقنية والتصميم والكتابة والإدارة. راجع شروط المنصة والرسوم والقيود الجغرافية.',
      source: 'Upwork',
      url: 'https://www.upwork.com/freelance-jobs/remote/'
    }
  ];

  const YEMEN_JOB_LAST_UPDATED = '2026-12-06';
  const $ = id => document.getElementById(id);
  const make = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = String(value);
    return node;
  };
  const clean = (value, max = 500) => String(value == null ? '' : value)
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, max);
  const normalizeArabic = value => clean(value, 500)
    .toLocaleLowerCase('ar')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/^ال/, '');
  const readCache = () => {
    try {
      const data = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      return data && typeof data === 'object'
        ? { jobs: Array.isArray(data.jobs) ? data.jobs : [], candidates: Array.isArray(data.candidates) ? data.candidates : [] }
        : { jobs: [], candidates: [] };
    } catch {
      return { jobs: [], candidates: [] };
    }
  };
  const writeCache = data => {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(data)); } catch { /* Storage may be full or disabled. */ }
  };
  async function fetchJson(path, options = {}) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(WORKER + path, {
        ...options,
        signal: controller.signal,
        cache: 'no-store',
        headers: { Accept: 'application/json', ...(options.headers || {}) }
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || 'تعذر الاتصال بخدمة الوظائف.');
      return body;
    } finally {
      window.clearTimeout(timer);
    }
  }
  const state = {
    jobs: [],
    candidates: [],
    region: 'all',
    category: 'all',
    query: '',
    seekerRegion: 'all'
  };
  function formatDate(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return 'تاريخ النشر غير متاح';
    return new Intl.DateTimeFormat('ar-YE', { dateStyle: 'medium', timeZone: 'Asia/Aden' }).format(date);
  }
  function contactActions(card, item) {
    const contact = item.contactPublic === true ? clean(item.contactPublicValue, 160) : '';
    if (!contact) {
      card.append(make('p', 'job-private-contact', 'بيانات التواصل محفوظة لدى المشرف ولا تظهر للعامة.'));
      return;
    }
    const value = contact.replace(/[^\d+]/g, '');
    if (!value || !/\d{7,}/.test(value)) return;
    const actions = make('div', 'job-card-actions');
    const call = make('a', 'job-contact-link', 'اتصال');
    call.href = 'tel:' + value;
    call.rel = 'nofollow';
    actions.append(call);
    const digits = value.replace(/\D/g, '');
    if (digits.length >= 10) {
      const whatsapp = make('a', 'job-contact-link job-whatsapp-link', 'واتساب');
      whatsapp.href = 'https://wa.me/' + digits;
      whatsapp.target = '_blank';
      whatsapp.rel = 'noopener noreferrer';
      actions.append(whatsapp);
    }
    card.append(actions);
  }
  function createCard(item, type) {
    const card = make('article', 'job-card');
    card.dataset.businessId = String(item.id || '');
    card.dataset.businessType = type;
    const badges = make('div', 'job-card-badges');
    badges.append(
      make('span', 'job-source-badge', 'إعلان مجتمعي معتمد'),
      make('span', 'job-meta-badge', REGION_LABELS[item.jobRegion] || 'منطقة غير محددة'),
      make('span', 'job-meta-badge', CATEGORY_LABELS[item.jobCategory] || 'مجال مهني')
    );
    const title = make('h4', 'job-card-title', item.title || 'فرصة مجتمعية');
    const description = make('p', 'job-card-body', item.body || '');
    const meta = make('p', 'job-card-meta', [item.name, item.location, formatDate(item.createdAt)].filter(Boolean).join(' · '));
    card.append(badges, title, description, meta);
    if (type === 'candidate') card.append(make('span', 'job-candidate-note', 'ملف باحث عن عمل'));
    contactActions(card, item);
    if (type === 'candidate' || item.jobCategory === 'transport') {
      const qr = make('button', 'job-business-qr', 'بطاقة رقمية QR'); qr.type = 'button';
      qr.addEventListener('click', () => window.HubaishLifeTools?.showBusinessCard({ ...item, type }));
      const report = make('button', 'job-business-report', 'إبلاغ'); report.type = 'button';
      report.addEventListener('click', () => window.HubaishLifeTools?.reportRecord(type, item.id));
      const actions = make('div', 'job-card-actions'); actions.append(qr, report); card.append(actions);
    }
    return card;
  }
  function renderList(targetId, items, type) {
    const root = $(targetId);
    if (!root) return;
    root.replaceChildren();
    if (!items.length) {
      const empty = make('div', 'job-empty-state');
      empty.append(
        make('strong', '', type === 'job' ? 'لا توجد وظائف معتمدة في هذا التصفية بعد' : 'لا توجد ملفات باحثين معتمدة في هذا التصفية بعد'),
        make('p', '', 'أرسل إعلاناً أو سجّل مهارتك. ستبقى البيانات قيد المراجعة حتى يعتمدها المشرف.')
      );
      root.append(empty);
      return;
    }
    items.slice(0, 30).forEach(item => root.append(createCard(item, type)));
  }
  function render() {
    const query = normalizeArabic(state.query);
    const filter = (rows, region) => rows.filter(item => {
      const regionMatch = region === 'all' || item.jobRegion === region;
      const categoryMatch = state.category === 'all' || item.jobCategory === state.category;
      const searchable = normalizeArabic([item.title, item.body, item.name, item.location, REGION_LABELS[item.jobRegion], CATEGORY_LABELS[item.jobCategory]].join(' '));
      return regionMatch && categoryMatch && (!query || searchable.includes(query));
    });
    renderList('jobListings', filter(state.jobs, state.region), 'job');
    renderList('jobSeekers', filter(state.candidates, state.seekerRegion), 'candidate');
    const count = $('jobListingsCount');
    if (count) count.textContent = String(filter(state.jobs, state.region).length);
    const candidateCount = $('jobSeekersCount');
    if (candidateCount) candidateCount.textContent = String(filter(state.candidates, state.seekerRegion).length);
  }
  async function refresh() {
    const cached = readCache();
    state.jobs = cached.jobs;
    state.candidates = cached.candidates;
    render();
    const status = $('jobsSyncStatus');
    if (status) status.textContent = navigator.onLine ? 'يجري التحقق من الإعلانات المعتمدة…' : 'وضع دون اتصال · تعرض البيانات المحفوظة';
    try {
      const [jobs, candidates] = await Promise.all([
        fetchJson('/api/jobs'),
        fetchJson('/api/job-seekers')
      ]);
      state.jobs = Array.isArray(jobs.submissions) ? jobs.submissions : [];
      state.candidates = Array.isArray(candidates.submissions) ? candidates.submissions : [];
      writeCache({ jobs: state.jobs, candidates: state.candidates, cachedAt: new Date().toISOString() });
      render();
      if (status) status.textContent = 'تم تحديث الإعلانات المعتمدة · ' + new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' });
    } catch {
      if (status) status.textContent = cached.jobs.length || cached.candidates.length
        ? 'تعذر التحديث الآن · تعرض آخر نسخة محفوظة'
        : 'الاتصال غير متاح · لا توجد إعلانات محفوظة لهذا الجهاز بعد';
    }
  }
  function renderOpenJobs(payload) {
    const root = $('officialJobListings');
    const status = $('officialJobsStatus');
    if (!root) return;
    root.replaceChildren();

    const today = new Date();
    const activeSeed = VERIFIED_YEMEN_OPPORTUNITIES.filter(item =>
      new Date(item.deadline + 'T23:59:59+03:00').getTime() >= today.getTime()
    );
    const external = Array.isArray(payload?.items)
      ? payload.items.filter(item => item.title && item.sourceUrl && /^https:\/\//i.test(item.sourceUrl))
      : [];
    const externalTitles = new Set(external.map(item => normalizeArabic(item.title)));
    const currentItems = [
      ...external.map(item => ({
        id: String(item.id || item.title),
        title: clean(item.title, 180),
        organization: clean(item.source || item.organization || 'مصدر خارجي', 100),
        location: clean(item.location, 120),
        detail: clean(item.body || '', 900),
        source: clean(item.source || 'مصدر خارجي', 100),
        sourceUrl: item.sourceUrl,
        publishedAt: item.publishedAt || item.date || '',
        deadline: item.deadline || ''
      })),
      ...activeSeed.filter(item => !externalTitles.has(normalizeArabic(item.title)))
    ];

    if (currentItems.length) {
      const heading = make('p', 'job-source-group-heading', 'إعلانات منشورة — تحقق من الشاغر قبل التقديم');
      root.append(heading);
      currentItems.slice(0, 30).forEach(item => {
        const card = make('article', 'job-card job-open-source-card');
        card.dataset.jobSource = item.source || 'external';
        card.append(
          make('span', 'job-source-badge', 'فرصة منشورة · ' + clean(item.source, 60)),
          make('h4', 'job-card-title', item.title),
          make('p', 'job-card-body', item.detail || item.organization),
          make('p', 'job-card-meta', [
            item.location,
            item.publishedAt ? 'النشر: ' + formatDate(item.publishedAt) : '',
            item.deadline ? 'آخر موعد: ' + formatDate(item.deadline) : ''
          ].filter(Boolean).join(' · '))
        );
        const link = make('a', 'job-contact-link', 'فتح المصدر والتحقق من الإعلان');
        link.href = item.sourceUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.referrerPolicy = 'no-referrer';
        card.append(link);
        root.append(card);
      });
    }

    root.append(make('p', 'job-source-group-heading', 'بوابات توظيف حسب المنطقة'));
    JOB_PORTALS.forEach(item => {
      const card = make('article', 'job-card job-portal-card');
      card.append(
        make('span', 'job-source-badge', item.region),
        make('h4', 'job-card-title', item.title),
        make('p', 'job-card-body', item.detail),
        make('p', 'job-card-meta', 'المصدر: ' + item.source)
      );
      const link = make('a', 'job-contact-link', 'فتح بوابة الوظائف');
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.referrerPolicy = 'no-referrer';
      card.append(link);
      root.append(card);
    });

    if (!activeSeed.length && !external.length) {
      root.prepend(make('p', 'job-empty-state',
        'لا توجد حالياً فرصة محلية محددة مؤكدة داخل حبيش أو إب أو صنعاء في السجل الاحتياطي. استخدم بوابات البحث أعلاه، وتابع إعلانات المجتمع المعتمدة.'));
    } else {
      root.prepend(make('p', 'job-open-source-note',
        'تاريخ مراجعة الإعلانات الاحتياطية: 6 ديسمبر 2026. قد يُغلق الإعلان أو يتغير قبل تحديث الدليل. الروابط العامة تفتح صفحة المصدر، وليست رابط تقديم مضموناً.'));
    }
    if (status) {
      status.textContent = currentItems.length
        ? currentItems.length.toLocaleString('ar-YE') + ' فرص منشورة + ' + JOB_PORTALS.length.toLocaleString('ar-YE') + ' بوابات'
        : 'بوابات التوظيف متاحة · لا توجد فرص محددة نشطة في النسخة الاحتياطية';
    }
  }
  async function refreshOpenJobs(){
    try{const payload=await fetchJson('/api/open-jobs');renderOpenJobs(payload);}
    catch{if($('officialJobsStatus'))$('officialJobsStatus').textContent='تعذر تحديث مصدر الوظائف';}
  }
  function setStatus(form, message, kind = 'info') {
    const node = form.querySelector('[data-job-form-status]');
    if (!node) return;
    node.textContent = message;
    node.dataset.state = kind;
  }
  function clearFieldError(input) {
    input.removeAttribute('aria-invalid');
    const wrapper = input.closest('.job-field');
    const error = wrapper?.querySelector('.job-field-error');
    if (error) error.remove();
  }
  function validateForm(form) {
    let valid = true;
    const fields = [...form.querySelectorAll('[required]')];
    fields.forEach(input => {
      clearFieldError(input);
      if (input.type === 'checkbox' ? !input.checked : !clean(input.value, 500)) {
        valid = false;
        input.setAttribute('aria-invalid', 'true');
        const wrapper = input.closest('.job-field');
        if (wrapper) wrapper.append(make('small', 'job-field-error', input.type === 'checkbox' ? 'يلزم تأكيد الموافقة قبل الإرسال.' : 'هذا الحقل مطلوب.'));
      }
    });
    const publicContact = form.querySelector('[name="publicContact"]');
    const contact = form.querySelector('[name="contact"]');
    if (publicContact?.checked && !clean(contact?.value, 160)) {
      valid = false;
      contact?.setAttribute('aria-invalid', 'true');
      const wrapper = contact?.closest('.job-field');
      if (wrapper && !wrapper.querySelector('.job-field-error')) wrapper.append(make('small', 'job-field-error', 'أدخل وسيلة التواصل قبل الموافقة على نشرها.'));
    }
    const invalid = form.querySelector('[aria-invalid="true"]');
    invalid?.focus({ preventScroll: false });
    return valid;
  }
  async function submitForm(event, type) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!validateForm(form)) {
      setStatus(form, 'راجع الحقول التي تظهر أسفلها رسالة التحقق.', 'error');
      return;
    }
    const data = new FormData(form);
    const value = key => clean(data.get(key), key === 'body' ? 3000 : 500);
    const region = value('jobRegion');
    const category = value('jobCategory');
    const payload = {
      type,
      name: value('name'),
      title: value('title'),
      body: value('body'),
      location: value('location'),
      contact: value('contact'),
      source: type === 'job' ? 'إعلان وظيفة من المجتمع' : 'ملف باحث عن عمل من المجتمع',
      jobRegion: region,
      jobCategory: category,
      publicContact: data.get('publicContact') === 'on',
      publishConsent: data.get('publishConsent') === 'on'
    };
    const button = form.querySelector('button[type="submit"]');
    if (button) button.disabled = true;
    setStatus(form, 'يجري إرسال الطلب إلى مراجعة المشرف…');
    try {
      const route = type === 'job' ? '/api/jobs' : '/api/job-seekers';
      await fetchJson(route, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      form.reset();
      setStatus(form, 'تم استلام الطلب. سيظهر للعامة بعد مراجعة المشرف واعتماده.', 'success');
      if (type === 'job') state.region = 'all';
      else state.seekerRegion = 'all';
      render();
    } catch (error) {
      setStatus(form, error.message || 'تعذر إرسال الطلب. تحقق من الاتصال ثم أعد المحاولة.', 'error');
    } finally {
      if (button) button.disabled = false;
    }
  }
  function openJobListingForm() {
    const form = $('jobListingForm');
    const disclosure = form?.closest('details');
    if (!form || !disclosure) return;
    disclosure.open = true;
    disclosure.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => form.querySelector('[name="name"]')?.focus({ preventScroll: true }), 180);
  }
  function init() {
    const root = $('hubaishJobsPanel');
    if (!root || root.dataset.ready === 'true') return;
    root.dataset.ready = 'true';
    $('jobRegionFilter')?.addEventListener('change', event => { state.region = event.target.value; render(); });
    $('jobCategoryFilter')?.addEventListener('change', event => { state.category = event.target.value; render(); });
    $('jobSearchInput')?.addEventListener('input', event => { state.query = clean(event.target.value, 100); render(); });
    $('jobSeekerRegionFilter')?.addEventListener('change', event => { state.seekerRegion = event.target.value; render(); });
    $('jobsRefreshButton')?.addEventListener('click', refresh);
    $('jobAddButton')?.addEventListener('click', openJobListingForm);
    $('jobListingForm')?.addEventListener('submit', event => submitForm(event, 'job'));
    $('jobSeekerForm')?.addEventListener('submit', event => submitForm(event, 'candidate'));
    root.addEventListener('input', event => {
      if (event.target.matches('input,textarea,select')) clearFieldError(event.target);
    });
    window.addEventListener('online', refresh);
    refresh();
    refreshOpenJobs();
  }
  window.HubaishJobsRefresh = refresh;
  window.HubaishJobsOpenForm = openJobListingForm;
  window.setInterval(() => { if (!document.hidden) { refresh(); refreshOpenJobs(); } }, 6 * 60 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();