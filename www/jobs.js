'use strict';
(() => {
  const WORKER = 'https://hubaish-cms.baraagpt6.workers.dev';
  const CACHE_KEY = 'hubaish.jobs.community.v1';
  const OPEN_JOBS_CACHE_KEY = 'hubaish.jobs.open-sources.v1';
  const JOBS_SECURITY_NOTE = 'تُعرض الفرص المحددة حتى تاريخ إغلاقها مع رابط المصدر وتاريخ النشر. روابط البوابات صفحات بحث وليست ضماناً باستمرار الشاغر أو ملاءمة شروطه. تحقق من الإعلان الأصلي ولا تدفع رسوماً مقابل وعد بالتوظيف.';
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
  const LOCAL_SAVED_KEY = 'hubaish.jobs.saved.v1';
  const UI_TEXT = {
    AR: {
      tabJobs:'تصفح الفرص', tabSkills:'المهارات والباحثون', tabAdd:'أضف فرصة أو مهارة',
      jobsIntro:'فرص المجتمع والمصادر المنشورة', skillsIntro:'ملفات المهارات المعتمدة', addIntro:'اختر النموذج المناسب؛ يبقى الإرسال قيد المراجعة.',
      searchJobs:'ابحث في الفرص', searchSkills:'ابحث في المهارات', region:'المنطقة', category:'المجال',
      reset:'إعادة ضبط الفلاتر', details:'عرض التفاصيل والتواصل', hideDetails:'إخفاء التفاصيل',
      save:'حفظ', saved:'محفوظ', removeSaved:'إزالة من المحفوظات',
      noJobs:'لا توجد فرص مطابقة الآن', noSkills:'لا توجد مهارات مطابقة الآن',
      emptyJobs:'جرّب تغيير البحث أو المنطقة أو المجال، أو انتقل إلى المهارات.',
      emptySkills:'غيّر البحث أو الفلاتر، أو سجّل مهارتك لتظهر بعد المراجعة.',
      browseSkills:'تصفح المهارات', browseJobs:'تصفح الفرص', addJob:'أعلن عن وظيفة', addSkill:'سجّل مهارتك',
      portalGroup:'بوابات توظيف خارجية', portalDescription:'روابط بحث إلى مصادر خارجية؛ تحقق من الإعلان وشروطه قبل التقديم.',
      sourceDetails:'تفاصيل الفرصة والمصدر', privateContact:'بيانات التواصل محفوظة لدى المشرف ولا تظهر للعامة.',
      jobRegionLabel:'مكان العمل', seekerRegionLabel:'مكان الباحث عن عمل', allRegions:'كل المناطق',
      hubaishRegion:'داخل حبيش وإب', otherRegion:'صنعاء وبقية المحافظات', saudiRegion:'السعودية', gulfRegion:'قطر ودول الخليج', remoteRegion:'عن بُعد والعمل الحر',
      allCategories:'كل المجالات',
      categories:{construction:'المقاولات والبناء',hospitality:'المطاعم والمقاهي',sales:'التجارة والمبيعات',transport:'القيادة والنقل',education_health:'التعليم والصحة',technology:'التقنية',trades:'الحرف والمهن'},
      titleJob:'الوظائف الشاغرة',titleSkills:'باحثون عن عمل ومهارات',refresh:'تحديث',jobAction:'أعلن عن وظيفة',skillAction:'سجّل سيرتك ومهاراتك'
    },
    EN: {
      tabJobs:'Browse jobs', tabSkills:'Skills and candidates', tabAdd:'Add an opportunity or skill',
      jobsIntro:'Community listings and published sources', skillsIntro:'Approved skill profiles', addIntro:'Choose a form. Submissions remain under review.',
      searchJobs:'Search opportunities', searchSkills:'Search skills', region:'Region', category:'Field',
      reset:'Reset filters', details:'Details and contact', hideDetails:'Hide details',
      save:'Save', saved:'Saved', removeSaved:'Remove from saved',
      noJobs:'No matching opportunities', noSkills:'No matching skill profiles',
      emptyJobs:'Change the search or filters, or browse skills.',
      emptySkills:'Change the search or filters, or submit a skill for review.',
      browseSkills:'Browse skills', browseJobs:'Browse jobs', addJob:'Post a job', addSkill:'Submit a skill',
      portalGroup:'External job portals', portalDescription:'Search links to external sources. Verify each listing and its terms.',
      sourceDetails:'Opportunity and source details', privateContact:'Contact details are private and visible to moderators only.',
      jobRegionLabel:'Work location', seekerRegionLabel:'Candidate location', allRegions:'All regions',
      hubaishRegion:'Hubaish and Ibb', otherRegion:'Sanaa and other governorates', saudiRegion:'Saudi Arabia', gulfRegion:'Qatar and Gulf', remoteRegion:'Remote and freelance',
      allCategories:'All fields',
      categories:{construction:'Construction',hospitality:'Hospitality',sales:'Sales',transport:'Transport',education_health:'Education and health',technology:'Technology',trades:'Trades and professions'},
      titleJob:'Open opportunities',titleSkills:'Candidates and skills',refresh:'Refresh',jobAction:'Post a job',skillAction:'Submit your skills'
    },
    TR: { tabJobs:'İş fırsatları', tabSkills:'Beceriler ve adaylar', tabAdd:'Fırsat veya beceri ekle', reset:'Filtreleri sıfırla', details:'Ayrıntılar ve iletişim', save:'Kaydet', saved:'Kaydedildi' },
    FR: { tabJobs:'Offres', tabSkills:'Compétences et profils', tabAdd:'Ajouter une offre ou compétence', reset:'Réinitialiser les filtres', details:'Détails et contact', save:'Enregistrer', saved:'Enregistré' }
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
    }
  ];

  const JOB_PORTALS = [
    {
      id: 'portal-yemenhr',
      title: 'YemenHR — وظائف اليمن',
      region: 'حبيش وإب وصنعاء وبقية المحافظات',
      detail: 'منصة تعرض إعلانات وظائف ومناقصات في اليمن. استخدم البحث باسم المدينة أو المجال.',
      source: 'YemenHR',
      titleEN: 'YemenHR — Yemen jobs', regionEN: 'Hubaish, Ibb, Sanaa and other governorates', detailEN: 'Jobs and tenders in Yemen. Search by city or field.',
      url: 'https://yemenhr.com/jobs'
    },
    {
      id: 'portal-unicef-yemen',
      title: 'UNICEF — فرص العمل في اليمن',
      region: 'اليمن والفرص الدولية',
      detail: 'صفحة فرص العمل الرسمية لليونيسف. راجع شروط كل إعلان وموقعه.',
      source: 'UNICEF',
      titleEN: 'UNICEF — Yemen job opportunities', regionEN: 'Yemen and international roles', detailEN: 'Official UNICEF opportunities. Check each role’s location and requirements.',
      url: 'https://www.unicef.org/yemen/job-opportunities'
    },
    {
      id: 'portal-saudi-bayt',
      title: 'وظائف المملكة العربية السعودية',
      region: 'السعودية',
      detail: 'بوابة بحث عن وظائف منشورة في مدن المملكة؛ لا تمثل إعلاناً محدداً.',
      source: 'Bayt',
      titleEN: 'Jobs in Saudi Arabia', regionEN: 'Saudi Arabia', detailEN: 'Search jobs by city. This is not a specific vacancy.',
      url: 'https://www.bayt.com/en/saudi-arabia/jobs/'
    },
    {
      id: 'portal-qatar-moi',
      title: 'بوابة التوظيف — وزارة الداخلية القطرية',
      region: 'قطر',
      detail: 'بوابة حكومية للبحث عن الشواغر وإرسال طلبات التوظيف عند توفرها.',
      source: 'وزارة الداخلية القطرية',
      titleEN: 'Qatar Ministry of Interior careers', regionEN: 'Qatar', detailEN: 'Official government career portal. Applications depend on available vacancies.', sourceEN: 'Qatar Ministry of Interior',
      url: 'https://portal.moi.gov.qa/careers/guest/home_home.do?request_locale=en'
    },
    {
      id: 'portal-gulf-bayt',
      title: 'وظائف الخليج والدول العربية',
      region: 'الخليج',
      detail: 'بوابة بحث إقليمية. حدّد الدولة والإقامة والخبرة قبل التقديم.',
      source: 'Bayt',
      titleEN: 'Gulf and Arab jobs', regionEN: 'Gulf region', detailEN: 'Regional job search. Check country, residency and experience requirements.',
      url: 'https://www.bayt.com/en/international/jobs/'
    },
    {
      id: 'portal-upwork-remote',
      title: 'وظائف ومشاريع عن بُعد',
      region: 'العمل عن بُعد والعمل الحر',
      detail: 'مشاريع مستقلة في التقنية والتصميم والكتابة والإدارة. راجع شروط المنصة والرسوم والقيود الجغرافية.',
      source: 'Upwork',
      titleEN: 'Remote jobs and projects', regionEN: 'Remote and freelance', detailEN: 'Freelance projects. Review platform terms, fees and geographic restrictions.',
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
  const readOpenJobsCache = () => {
    try {
      const cached = JSON.parse(localStorage.getItem(OPEN_JOBS_CACHE_KEY) || 'null');
      return cached && Array.isArray(cached.items) ? cached : { items: [], updatedAt: '' };
    } catch { return { items: [], updatedAt: '' }; }
  };
  const writeOpenJobsCache = payload => {
    try { localStorage.setItem(OPEN_JOBS_CACHE_KEY, JSON.stringify(payload)); } catch { /* Keep the live view usable when storage is unavailable. */ }
  };
  async function fetchJson(path, options = {}) {
    const request = {
      ...options,
      cache: 'no-store',
      headers: { Accept: 'application/json', ...(options.headers || {}) }
    };
    if (window.HubaishApi?.fetchJSON) return window.HubaishApi.fetchJSON(WORKER + path, request, 10000);
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(WORKER + path, { ...request, signal: controller.signal });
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
    jobRegion: 'all',
    jobCategory: 'all',
    jobQuery: '',
    seekerRegion: 'all',
    seekerCategory: 'all',
    seekerQuery: '',
    activeView: 'jobs'
  };
  let jobViewTabs = null;
  const language = () => {
    const key = String(document.documentElement.lang || 'ar').slice(0, 2).toUpperCase();
    return key;
  };
  const text = key => UI_TEXT[language()]?.[key] || UI_TEXT.AR[key] || UI_TEXT.EN[key] || key;
  const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function scrollServicesTo(node) {
    if (window.HubaishScrollServicesTo) return window.HubaishScrollServicesTo(node);
    const target = node || $('hubaishJobsPanel');
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top: Math.max(0, top), behavior: reduceMotion() ? 'auto' : 'smooth' });
  }
  function createJobViewNavigation(root) {
    if (!root || root.dataset.jobViewsReady === 'true') return;
    const filters = root.querySelector('.jobs-filter-grid');
    const titles = [...root.querySelectorAll('.jobs-section-title')];
    const listings = $('jobListings');
    const seekers = $('jobSeekers');
    const seekerRegionLabel = $('jobSeekerRegionFilter')?.closest('label');
    const sourcePanel = root.querySelector('.job-open-source-panel');
    const actions = root.querySelector('.job-section-actions');
    const refresh = $('jobsRefreshButton');
    const addJob = $('jobAddButton');

    const nav = make('div', 'job-view-tabs');
    nav.setAttribute('role', 'tablist');
    nav.setAttribute('aria-label', language() === 'EN' ? 'Job portal sections' : 'أقسام بوابة الوظائف');
    const panels = make('div', 'job-view-panels');
    const definitions = [
      ['jobs', 'tabJobs', 'browse-jobs'],
      ['skills', 'tabSkills', 'browse-skills'],
      ['add', 'tabAdd', 'add-opportunity']
    ];
    const panelMap = new Map();
    definitions.forEach(([key, labelKey], index) => {
      const button = make('button', 'job-view-tab');
      button.type = 'button';
      button.dataset.jobView = key;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', String(index === 0));
      button.tabIndex = index === 0 ? 0 : -1;
      const title = make('span', 'job-view-tab-title', text(labelKey));
      button.append(title);
      const panel = make('section', 'job-view-panel');
      panel.dataset.jobViewPanel = key;
      panel.setAttribute('role', 'tabpanel');
      panel.hidden = index !== 0;
      const panelId = 'job-view-panel-' + key;
      panel.id = panelId;
      button.setAttribute('aria-controls', panelId);
      nav.append(button);
      panels.append(panel);
      panelMap.set(key, panel);
      button.addEventListener('click', () => selectJobView(key, true));
    });
    const jobsPanel = panelMap.get('jobs');
    const skillsPanel = panelMap.get('skills');
    const addPanel = panelMap.get('add');
    const jobsIntro = make('p', 'job-view-description', text('jobsIntro'));
    const skillsIntro = make('p', 'job-view-description', text('skillsIntro'));
    jobsPanel.append(jobsIntro);
    const jobsHeading = titles[0];
    const seekersHeading = titles[1];
    if (filters) jobsPanel.append(filters);
    if (jobsHeading) jobsPanel.append(jobsHeading);
    if (listings) jobsPanel.append(listings);

    const seekerFilters = make('div', 'jobs-filter-grid jobs-seeker-filter-grid');
    const seekerQueryLabel = make('label', 'job-field', text('searchSkills'));
    const seekerQuery = document.createElement('input');
    seekerQuery.type = 'search';
    seekerQuery.id = 'jobSeekerSearchInput';
    seekerQuery.maxLength = 100;
    seekerQuery.autocomplete = 'off';
    seekerQuery.placeholder = language() === 'EN' ? 'Example: electrician, driver, designer' : 'مثال: كهربائي، سائق، مصمم';
    seekerQuery.setAttribute('aria-label', text('searchSkills'));
    seekerQueryLabel.append(seekerQuery);
    const seekerCategoryLabel = make('label', 'job-field', text('category'));
    const seekerCategory = document.createElement('select');
    seekerCategory.id = 'jobSeekerCategoryFilter';
    seekerCategory.setAttribute('aria-label', text('category'));
    const sourceCategory = $('jobCategoryFilter');
    if (sourceCategory) [...sourceCategory.options].forEach(option => seekerCategory.append(option.cloneNode(true)));
    seekerCategoryLabel.append(seekerCategory);
    const seekerReset = make('button', 'job-filter-reset', text('reset'));
    seekerReset.type = 'button';
    seekerReset.dataset.jobReset = 'skills';
    seekerReset.hidden = true;
    seekerFilters.append(seekerQueryLabel, seekerCategoryLabel, seekerReset);
    skillsPanel.append(skillsIntro, seekerFilters);
    if (seekerRegionLabel) skillsPanel.append(seekerRegionLabel);
    if (seekersHeading) skillsPanel.append(seekersHeading);
    if (seekers) skillsPanel.append(seekers);
    if (sourcePanel) {
      const sourceSection = make('section', 'job-source-details');
      sourceSection.append(make('h3', 'job-source-heading', language() === 'EN' ? 'Published opportunities and trusted sources' : 'الفرص المنشورة ومصادر التوظيف'), sourcePanel);
      jobsPanel.append(sourceSection);
    }

    const jobsReset = make('button', 'job-filter-reset', text('reset'));
    jobsReset.type = 'button';
    jobsReset.dataset.jobReset = 'jobs';
    jobsReset.hidden = true;
    filters?.append(jobsReset);
    addPanel.append(make('p', 'job-add-intro', text('addIntro')));
    const addActions = make('div', 'job-add-actions');
    if (addJob) addActions.append(addJob);
    addPanel.append(addActions);
    if (refresh) root.querySelector('.job-section-heading')?.append(refresh);
    if (actions) actions.remove();
    root.dataset.jobViewsReady = 'true';
    root.append(nav, panels);
    jobViewTabs = { nav, panels, panelMap, seekerQuery, seekerCategory, jobsReset, seekerReset };
    window.HubaishJobsSwitchView = key => selectJobView(key, true);
    selectJobView('jobs', false);
    localizeJobViews();
  }
  function selectJobView(key, shouldScroll) {
    if (!jobViewTabs || !jobViewTabs.panelMap.has(key)) return;
    state.activeView = key;
    jobViewTabs.nav.querySelectorAll('[data-job-view]').forEach(button => {
      const active = button.dataset.jobView === key;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    jobViewTabs.panelMap.forEach((panel, panelKey) => {
      panel.hidden = panelKey !== key;
      panel.setAttribute('aria-hidden', String(panelKey !== key));
    });
    if (shouldScroll) requestAnimationFrame(() => scrollServicesTo($('hubaishJobsPanel')));
  }
  function localizeJobViews() {
    if (!jobViewTabs) return;
    const names = { jobs: 'tabJobs', skills: 'tabSkills', add: 'tabAdd' };
    jobViewTabs.nav.querySelectorAll('[data-job-view]').forEach(button => {
      const title = button.querySelector('.job-view-tab-title');
      if (title) title.textContent = text(names[button.dataset.jobView]);
    });
    jobViewTabs.nav.setAttribute('aria-label', language() === 'EN' ? 'Job portal sections' : 'أقسام بوابة الوظائف');
    jobViewTabs.jobsReset.textContent = text('reset');
    jobViewTabs.seekerReset.textContent = text('reset');
    const qLabel = jobViewTabs.seekerQuery.closest('label');
    if (qLabel) qLabel.firstChild.textContent = text('searchSkills');
    const cLabel = jobViewTabs.seekerCategory.closest('label');
    if (cLabel) cLabel.firstChild.textContent = text('category');
    jobViewTabs.seekerQuery.placeholder = language() === 'EN' ? 'Example: electrician, driver, designer' : 'مثال: كهربائي، سائق، مصمم';
    jobViewTabs.seekerQuery.setAttribute('aria-label', text('searchSkills'));
    jobViewTabs.seekerCategory.setAttribute('aria-label', text('category'));
    const addIntro = jobViewTabs.panelMap.get('add')?.querySelector('.job-add-intro');
    if (addIntro) addIntro.textContent = text('addIntro');
    jobViewTabs.panelMap.get('jobs')?.querySelector('.job-view-description')?.replaceChildren(document.createTextNode(text('jobsIntro')));
    jobViewTabs.panelMap.get('skills')?.querySelector('.job-view-description')?.replaceChildren(document.createTextNode(text('skillsIntro')));
    const jobRegionLabel = $('jobRegionFilter')?.closest('label');
    const seekerRegionLabel = $('jobSeekerRegionFilter')?.closest('label');
    if (jobRegionLabel) jobRegionLabel.firstChild.textContent = text('jobRegionLabel');
    if (seekerRegionLabel) seekerRegionLabel.firstChild.textContent = text('seekerRegionLabel');
    const regionOptions = {all:'allRegions',hubaish_ibb:'hubaishRegion',sanaa_other:'otherRegion',saudi:'saudiRegion',gulf:'gulfRegion',remote:'remoteRegion'};
    [$('jobRegionFilter'),$('jobSeekerRegionFilter')].filter(Boolean).forEach(select => [...select.options].forEach(option => {
      if (regionOptions[option.value]) option.textContent = text(regionOptions[option.value]);
    }));
    const categoryOptions = {all:'allCategories',construction:'construction',hospitality:'hospitality',sales:'sales',transport:'transport',education_health:'education_health',technology:'technology',trades:'trades'};
    [$('jobCategoryFilter'),jobViewTabs.seekerCategory].filter(Boolean).forEach(select => [...select.options].forEach(option => {
      if (option.value === 'all') option.textContent = text('allCategories');
      else if (categoryOptions[option.value]) option.textContent = UI_TEXT[language()]?.categories?.[option.value] || UI_TEXT.AR.categories[option.value] || option.textContent;
    }));
    const jobsTitle = jobViewTabs.panelMap.get('jobs')?.querySelector('.jobs-section-title');
    const skillsTitle = jobViewTabs.panelMap.get('skills')?.querySelector('.jobs-section-title');
    if (jobsTitle) jobsTitle.firstChild.textContent = text('titleJob') + ' ';
    if (skillsTitle) skillsTitle.firstChild.textContent = text('titleSkills') + ' ';
    const refreshButton = $('jobsRefreshButton'); if (refreshButton) refreshButton.textContent = language() === 'EN' ? 'Refresh now' : 'تحديث الآن';
    const addJobButton = $('jobAddButton'); if (addJobButton) addJobButton.textContent = text('jobAction');
    const addSkillButton = $('uxOpenSeekerForm'); if (addSkillButton) addSkillButton.textContent = text('skillAction');
    const sourceSummary = $('.job-source-details > summary');
    if (sourceSummary) sourceSummary.textContent = language() === 'EN' ? 'Published opportunities and trusted sources' : 'الفرص المنشورة ومصادر التوظيف';
  }
  function savedJobs() {
    try {
      const value = JSON.parse(localStorage.getItem(LOCAL_SAVED_KEY) || '[]');
      return new Set(Array.isArray(value) ? value.filter(item => typeof item === 'string' && item.length <= 240) : []);
    } catch { return new Set(); }
  }
  function toggleSaved(button, type, id) {
    const key = type + ':' + clean(id, 180);
    const saved = savedJobs();
    if (saved.has(key)) saved.delete(key); else saved.add(key);
    try { localStorage.setItem(LOCAL_SAVED_KEY, JSON.stringify([...saved])); } catch { /* Keep the current UI usable when storage is unavailable. */ }
    const active = saved.has(key);
    button.classList.toggle('is-saved', active);
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute('aria-label', active ? text('removeSaved') : text('save'));
    button.textContent = active ? text('saved') : text('save');
    window.showToast?.(active ? 'تم حفظ الفرصة على هذا الجهاز.' : 'أزيلت من المحفوظات المحلية.');
  }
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
    const meta = make('p', 'job-card-meta', [item.name, item.location, formatDate(item.createdAt)].filter(Boolean).join(' · '));
    const key = type + ':' + clean(item.id || '', 180);
    const initiallySaved = savedJobs().has(key);
    const save = make('button', 'job-save-action' + (initiallySaved ? ' is-saved' : ''), initiallySaved ? text('saved') : text('save'));
    save.type = 'button';
    save.setAttribute('aria-pressed', String(initiallySaved));
    save.setAttribute('aria-label', initiallySaved ? text('removeSaved') : text('save'));
    save.addEventListener('click', () => toggleSaved(save, type, item.id));
    const details = make('details', 'job-card-details');
    const summary = make('summary', '', text('details'));
    const body = make('div', 'job-card-details-body');
    body.append(make('p', 'job-card-body', item.body || ''));
    if (type === 'candidate') body.append(make('span', 'job-candidate-note', 'ملف باحث عن عمل'));
    contactActions(body, item);
    details.append(summary, body);
    if (type === 'candidate' || item.jobCategory === 'transport') {
      const qr = make('button', 'job-business-qr', 'بطاقة رقمية QR'); qr.type = 'button';
      qr.addEventListener('click', () => window.HubaishLifeTools?.showBusinessCard({ ...item, type }));
      const report = make('button', 'job-business-report', 'إبلاغ'); report.type = 'button';
      report.addEventListener('click', () => window.HubaishLifeTools?.reportRecord(type, item.id));
      const actions = make('div', 'job-card-actions'); actions.append(qr, report); body.append(actions);
    }
    const heading = make('div', 'job-card-compact-heading');
    heading.append(title, save);
    card.append(badges, heading, meta, details);
    return card;
  }
  function renderList(targetId, items, type, filtersActive) {
    const root = $(targetId);
    if (!root) return;
    root.replaceChildren();
    if (!items.length) {
      const empty = make('div', 'job-empty-state');
      empty.append(
        make('strong', '', type === 'job' ? text('noJobs') : text('noSkills')),
        make('p', '', type === 'job' ? text('emptyJobs') : text('emptySkills'))
      );
      const actions = make('div', 'job-empty-actions');
      if (filtersActive) {
        const reset = make('button', 'btn-sm job-empty-action', text('reset'));
        reset.type = 'button'; reset.dataset.jobEmptyAction = type === 'job' ? 'reset-jobs' : 'reset-skills';
        actions.append(reset);
      }
      const switchView = make('button', 'btn-secondary job-empty-action', type === 'job' ? text('browseSkills') : text('browseJobs'));
      switchView.type = 'button'; switchView.dataset.jobEmptyAction = type === 'job' ? 'skills' : 'jobs';
      actions.append(switchView);
      const add = make('button', 'btn-primary job-empty-action', type === 'job' ? text('addJob') : text('addSkill'));
      add.type = 'button'; add.dataset.jobEmptyAction = type === 'job' ? 'add-job' : 'add-skill';
      actions.append(add);
      empty.append(actions);
      root.append(empty);
      return;
    }
    items.slice(0, 30).forEach(item => root.append(createCard(item, type)));
  }
  function render() {
    const filter = (rows, region, category, rawQuery) => {
      const query = normalizeArabic(rawQuery);
      return rows.filter(item => {
      const regionMatch = region === 'all' || item.jobRegion === region;
      const categoryMatch = category === 'all' || item.jobCategory === category;
      const searchable = normalizeArabic([item.title, item.body, item.name, item.location, REGION_LABELS[item.jobRegion], CATEGORY_LABELS[item.jobCategory]].join(' '));
      return regionMatch && categoryMatch && (!query || searchable.includes(query));
      });
    };
    const jobRows = filter(state.jobs, state.jobRegion, state.jobCategory, state.jobQuery);
    const seekerRows = filter(state.candidates, state.seekerRegion, state.seekerCategory, state.seekerQuery);
    const jobFiltersActive = state.jobRegion !== 'all' || state.jobCategory !== 'all' || Boolean(state.jobQuery.trim());
    const seekerFiltersActive = state.seekerRegion !== 'all' || state.seekerCategory !== 'all' || Boolean(state.seekerQuery.trim());
    renderList('jobListings', jobRows, 'job', jobFiltersActive);
    renderList('jobSeekers', seekerRows, 'candidate', seekerFiltersActive);
    const count = $('jobListingsCount');
    if (count) count.textContent = String(jobRows.length);
    const candidateCount = $('jobSeekersCount');
    if (candidateCount) candidateCount.textContent = String(seekerRows.length);
    if (jobViewTabs) {
      jobViewTabs.jobsReset.hidden = !jobFiltersActive;
      jobViewTabs.seekerReset.hidden = !seekerFiltersActive;
    }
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
    return renderOpenJobsState(payload, false);
  }
  function renderOpenJobsState(payload, refreshFailed) {
    const root = $('officialJobListings');
    const status = $('officialJobsStatus');
    if (!root) return;
    root.replaceChildren();

    const today = new Date();
    const activeSeed = VERIFIED_YEMEN_OPPORTUNITIES.filter(item =>
      new Date(item.deadline + 'T23:59:59+03:00').getTime() >= today.getTime()
    );
    const cachedOpenJobs = readOpenJobsCache();
    const externalSource = Array.isArray(payload?.items) ? payload.items : cachedOpenJobs.items;
    const external = externalSource
      .filter(item => item.title && item.sourceUrl && /^https:\/\//i.test(item.sourceUrl));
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
          make('p', 'job-card-meta', [
            item.location,
            item.publishedAt ? 'النشر: ' + formatDate(item.publishedAt) : '',
            item.deadline ? 'آخر موعد: ' + formatDate(item.deadline) : ''
          ].filter(Boolean).join(' · '))
        );
        const details = make('details', 'job-card-details');
        details.append(make('summary', '', text('sourceDetails')));
        const body = make('div', 'job-card-details-body');
        body.append(make('p', 'job-card-body', item.detail || item.organization));
        const link = make('a', 'job-contact-link', 'فتح المصدر والتحقق من الإعلان');
        link.href = item.sourceUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.referrerPolicy = 'no-referrer';
        body.append(link);
        details.append(body);
        card.append(details);
        root.append(card);
      });
    }

    const portalDetails = make('section', 'job-portal-group');
    portalDetails.append(make('h4', 'job-portal-heading', text('portalGroup')));
    portalDetails.append(make('p', 'job-portal-description', text('portalDescription')));
    const portalGrid = make('div', 'job-portal-list');
    JOB_PORTALS.forEach(item => {
      const card = make('article', 'job-card job-portal-card');
      card.append(
        make('span', 'job-source-badge', language() === 'EN' ? item.regionEN : item.region),
        make('h4', 'job-card-title', language() === 'EN' ? item.titleEN : item.title),
        make('p', 'job-card-body', language() === 'EN' ? item.detailEN : item.detail),
        make('p', 'job-card-meta', (language() === 'EN' ? 'Source: ' : 'المصدر: ') + (language() === 'EN' ? item.sourceEN || item.source : item.source))
      );
      const link = make('a', 'job-contact-link', language() === 'EN' ? 'Open job portal' : 'فتح بوابة الوظائف');
      link.href = item.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.referrerPolicy = 'no-referrer';
      card.append(link);
      portalGrid.append(card);
    });
    portalDetails.append(portalGrid);
    portalDetails.append(make('p', 'job-security-note', JOBS_SECURITY_NOTE));
    root.append(portalDetails);
    let updated = $('officialJobsUpdated');
    if (!updated) { updated = make('p', 'job-open-updated'); updated.id = 'officialJobsUpdated'; root.prepend(updated); }
    const updatedAt = payload?.updatedAt || cachedOpenJobs.updatedAt;
    updated.textContent = updatedAt
      ? (language() === 'EN' ? 'Last updated: ' : 'آخر تحديث: ') + formatDate(updatedAt)
      : (language() === 'EN' ? 'No successful update recorded yet' : 'لم يُسجل تحديث ناجح بعد');
    let sourceState=$('officialSourceState');
    if(!sourceState){sourceState=make('p','job-source-state');sourceState.id='officialSourceState';root.prepend(sourceState)}
    sourceState.dataset.state=refreshFailed?'error':payload?.status==='external_source_deferred'?'deferred':'ready';
    sourceState.textContent=refreshFailed
      ? (language()==='EN'?'Could not refresh now — retry.':'تعذّر التحديث الآن — أعد المحاولة.')
      : payload?.status==='external_source_deferred'
        ? (language()==='EN'?'External source temporarily deferred.':'المصدر الخارجي مؤجّل مؤقتاً.')
        : (language()==='EN'?'External source status updated.':'تم تحديث حالة المصدر الخارجي.');

    if (!activeSeed.length && !external.length) {
      root.prepend(make('p', 'job-empty-state',language()==='EN'
        ? 'No specific opportunities are currently available. Browse the six portals or approved community listings.'
        : 'لا توجد فرص محددة حالياً. تصفح بوابات التوظيف الست أو إعلانات المجتمع المعتمدة.'));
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
  async function refreshOpenJobs() {
    try {
      const payload = await fetchJson('/api/open-jobs');
      if (!payload || !Array.isArray(payload.items)) throw new Error('Invalid jobs feed');
      const cached = readOpenJobsCache();
      const deferredWithoutResults = payload.status === 'external_source_deferred' && payload.items.length === 0;
      if (!deferredWithoutResults) writeOpenJobsCache({ items: payload.items, updatedAt: payload.updatedAt || new Date().toISOString() });
      renderOpenJobs(deferredWithoutResults ? { ...payload, items: cached.items, updatedAt: cached.updatedAt } : payload);
    } catch {
      renderOpenJobsState(null,true);
      if ($('officialJobsStatus')) $('officialJobsStatus').textContent = language() === 'EN'
        ? 'Saved listings and all six portals remain available.'
        : 'تبقى الفرص المحفوظة والبوابات الست متاحة.';
    }
  }
  async function refreshAllJobs() { await Promise.all([refresh(), refreshOpenJobs()]); }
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
      website: value('website'),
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
      if (type === 'job') { state.jobRegion = 'all'; state.jobCategory = 'all'; state.jobQuery = ''; }
      else { state.seekerRegion = 'all'; state.seekerCategory = 'all'; state.seekerQuery = ''; }
      if (type === 'job') {
        if ($('jobRegionFilter')) $('jobRegionFilter').value = 'all';
        if ($('jobCategoryFilter')) $('jobCategoryFilter').value = 'all';
        if ($('jobSearchInput')) $('jobSearchInput').value = '';
      } else {
        if ($('jobSeekerRegionFilter')) $('jobSeekerRegionFilter').value = 'all';
        if (jobViewTabs?.seekerCategory) jobViewTabs.seekerCategory.value = 'all';
        if (jobViewTabs?.seekerQuery) jobViewTabs.seekerQuery.value = '';
      }
      render();
    } catch (error) {
      setStatus(form, error.message || 'تعذر إرسال الطلب. تحقق من الاتصال ثم أعد المحاولة.', 'error');
    } finally {
      if (button) button.disabled = false;
    }
  }
  function openJobListingForm() {
    selectJobView('add', false);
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
    createJobViewNavigation(root);
    $('jobRegionFilter')?.addEventListener('change', event => { state.jobRegion = event.target.value; render(); });
    $('jobCategoryFilter')?.addEventListener('change', event => { state.jobCategory = event.target.value; render(); });
    $('jobSearchInput')?.addEventListener('input', event => { state.jobQuery = clean(event.target.value, 100); render(); });
    $('jobSeekerRegionFilter')?.addEventListener('change', event => { state.seekerRegion = event.target.value; render(); });
    jobViewTabs?.seekerCategory.addEventListener('change', event => { state.seekerCategory = event.target.value; render(); });
    jobViewTabs?.seekerQuery.addEventListener('input', event => { state.seekerQuery = clean(event.target.value, 100); render(); });
    $('jobsRefreshButton')?.addEventListener('click', refreshAllJobs);
    $('jobAddButton')?.addEventListener('click', openJobListingForm);
    $('jobListingForm')?.addEventListener('submit', event => submitForm(event, 'job'));
    $('jobSeekerForm')?.addEventListener('submit', event => submitForm(event, 'candidate'));
    root.addEventListener('click', event => {
      if (event.target.closest('#uxOpenSeekerForm')) selectJobView('add', false);
      const reset = event.target.closest('[data-job-reset], [data-job-empty-action^="reset-"]');
      if (reset) {
        const kind = reset.dataset.jobReset || reset.dataset.jobEmptyAction.slice(6);
        if (kind === 'jobs') {
          state.jobRegion = 'all'; state.jobCategory = 'all'; state.jobQuery = '';
          if ($('jobRegionFilter')) $('jobRegionFilter').value = 'all';
          if ($('jobCategoryFilter')) $('jobCategoryFilter').value = 'all';
          if ($('jobSearchInput')) $('jobSearchInput').value = '';
        } else {
          state.seekerRegion = 'all'; state.seekerCategory = 'all'; state.seekerQuery = '';
          if ($('jobSeekerRegionFilter')) $('jobSeekerRegionFilter').value = 'all';
          if (jobViewTabs?.seekerCategory) jobViewTabs.seekerCategory.value = 'all';
          if (jobViewTabs?.seekerQuery) jobViewTabs.seekerQuery.value = '';
        }
        render();
        return;
      }
      const action = event.target.closest('[data-job-empty-action]')?.dataset.jobEmptyAction;
      if (action === 'jobs' || action === 'skills') { selectJobView(action, true); return; }
      if (action === 'add-job') { $('jobAddButton')?.click(); return; }
      if (action === 'add-skill') $('uxOpenSeekerForm')?.click();
    });
    document.addEventListener('hubaish:languagechange', localizeJobViews);
    root.addEventListener('input', event => {
      if (event.target.matches('input,textarea,select')) clearFieldError(event.target);
    });
    window.addEventListener('online', refreshAllJobs);
    refreshAllJobs();
  }
  window.HubaishJobsRefresh = refreshAllJobs;
  window.HubaishJobsOpenForm = openJobListingForm;
  window.HubaishJobsSwitchView = key => selectJobView(key, true);
  window.setInterval(() => { if (!document.hidden) refreshAllJobs(); }, 6 * 60 * 60 * 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshAllJobs(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
