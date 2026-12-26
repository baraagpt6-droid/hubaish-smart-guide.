'use strict';
(() => {
  const APP_VERSION = '1.0.428';
  const CONFIG_URL = '/public/app-config';
  const CONTENT_URL = '/public/app-content';
  const CONFIG_KEY = 'hubaish.live-app-config.v1';
  const CONTENT_KEY = 'hubaish.live-app-content.v1';
  const ALLOWED_SECTIONS = new Set([
    'initiatives','contributions','hubaish_pen','media_directory','news','ads',
    'digital_library','events','quick_access','service_cards','banners',
    'announcements','heritage','library','schools','campaigns','ambassadors','emergency_numbers',
    'merchants_creators_services'
  ]);
  const FALLBACK_CONFIG = {
    schema_version: 1,
    min_app_version: '1.0.420',
    latest_version: '1.0.426',
    min_supported_version: '1.0.420',
    store_url: 'https://play.google.com/store/apps/details?id=com.hubaish.guide',
    ambassador: {
      play_store_url: 'https://play.google.com/store/apps/details?id=com.hubaish.guide',
      invite_template: 'دليل حبيش الذكي\nكود السفير: {code}\nرابط التطبيق: {app_link}'
    },
    admin_whatsapp: '',
    copy: {},
    feature_flags: {},
    sections: {},
    banners: [],
    dynamic_icons: {},
    welcome_audio_enabled: false,
    welcome_audio_url: '',
    welcome_audio_version: '',
    welcome_audio_text: 'مَرْحَباً بِكُمْ فِي دَلِيلِ حُبَيْش الذَّكِيّ'
  };
  let config = FALLBACK_CONFIG;
  let configVersion = 0;
  let content = { schema_version: 1, version: 0, config_version: 0, feature_flags: {}, sections: {}, items: [] };
  let readyResolve;
  const ready = new Promise(resolve => { readyResolve = resolve; });
  const listeners = new Set();

  const safeParse = value => {
    try { return JSON.parse(value); } catch { return null; }
  };
  const storageGet = key => {
    try { return safeParse(localStorage.getItem(key) || ''); } catch { return null; }
  };
  const storageSet = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  };
  const versionParts = value => String(value || '0.0.0').split('.').map(part => {
    const n = Number.parseInt(part, 10);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  });
  const compareVersion = (left, right) => {
    const a = versionParts(left), b = versionParts(right);
    for (let i = 0; i < 3; i += 1) {
      if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) - (b[i] || 0);
    }
    return 0;
  };
  const isHttps = value => {
    if (!value) return true;
    try {
      const url = new URL(String(value));
      return url.protocol === 'https:' && !url.username && !url.password;
    } catch { return false; }
  };
  const isSafeMailto = value => {
    const raw = String(value || '').trim();
    if (raw.length > 254 || !/^mailto:[A-Z0-9.!#$%&'*+/=?{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i.test(raw)) return false;
    try {
      const url = new URL(raw);
      return url.protocol === 'mailto:' && !url.search && !url.hash && !url.username && !url.password;
    } catch { return false; }
  };
  const validateConfig = payload => {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return null;
    if (Number(payload.schema_version) !== 1 || !payload.config || typeof payload.config !== 'object' || Array.isArray(payload.config)) return null;
    const value = { ...FALLBACK_CONFIG, ...payload.config };
    value.ambassador = { ...FALLBACK_CONFIG.ambassador, ...(value.ambassador || {}) };
    if (value.schema_version !== 1 ||
        !['min_app_version', 'latest_version', 'min_supported_version'].every(key => /^\d+\.\d+\.\d+$/.test(String(value[key] || ''))) ||
        !isHttps(value.store_url) ||
        !isHttps(value.ambassador.play_store_url) ||
        (value.admin_whatsapp && !/^\+?[0-9]{8,15}$/.test(String(value.admin_whatsapp).replace(/[\s()-]/g, ''))) ||
        typeof value.feature_flags !== 'object' || !value.feature_flags || Array.isArray(value.feature_flags) ||
        Object.entries(value.feature_flags).some(([key, enabled]) => !/^[a-z0-9_-]{1,60}$/.test(key) || typeof enabled !== 'boolean') ||
        typeof value.sections !== 'object' || !value.sections || Array.isArray(value.sections) ||
        typeof value.copy !== 'object' || !value.copy ||
        !Array.isArray(value.banners) ||
        typeof value.dynamic_icons !== 'object' || !value.dynamic_icons ||
        typeof value.welcome_audio_enabled !== 'boolean' ||
        !isHttps(value.welcome_audio_url) ||
        !/^[a-zA-Z0-9._-]{0,80}$/.test(String(value.welcome_audio_version || '')) ||
        typeof value.welcome_audio_text !== 'string' || value.welcome_audio_text.length > 160 ||
        (value.welcome_audio_enabled && !value.welcome_audio_url)) return null;
    for (const [key, icon] of Object.entries(value.dynamic_icons)) {
      if (!/^[a-z0-9_-]{1,60}$/.test(key) || !icon || typeof icon !== 'object' || !isHttps(icon.url)) return null;
    }
    for (const banner of value.banners) {
      if (!banner || typeof banner !== 'object' || !isHttps(banner.url) || !isHttps(banner.image_url)) return null;
    }
    return { value, version: Math.max(0, Number(payload.config_version) || 0), updatedAt: payload.updated_at || null };
  };
  const validateContent = payload => {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
        Number(payload.schema_version) !== 1 || !Array.isArray(payload.items)) return null;
    const rows = [];
    for (const row of payload.items) {
      if (!row || typeof row !== 'object' || Array.isArray(row) ||
          !ALLOWED_SECTIONS.has(String(row.section || '')) ||
          typeof row.title !== 'string' || !row.title.trim() ||
          typeof row.slug !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(row.slug) ||
          !['published'].includes(String(row.status || '')) ||
          row.is_active !== true ||
          !isHttps(row.icon_url) || !isHttps(row.image_url)) return null;
      const links = Array.isArray(row.links) ? row.links : [];
      const attachments = Array.isArray(row.attachments) ? row.attachments : [];
      if (links.some(item => !item || typeof item !== 'object' || Array.isArray(item) ||
          (item.url && (String(item.platform || '').toLowerCase() === 'email'
            ? !isSafeMailto(item.url)
            : !isHttps(item.url)))) ||
          attachments.some(item => !item || typeof item !== 'object' || Array.isArray(item) ||
            (item.url && !isHttps(item.url)))) return null;
      rows.push(row);
    }
    const version = Math.max(0, Number(payload.version) || 0);
    const configVersion = Math.max(0, Number(payload.config_version) || 0);
    const featureFlags = payload.feature_flags === undefined ? null : payload.feature_flags;
    const sections = payload.sections === undefined ? null : payload.sections;
    if ((featureFlags !== null && (!featureFlags || typeof featureFlags !== 'object' || Array.isArray(featureFlags) || Object.entries(featureFlags).some(([key, value]) => !/^[a-z0-9_-]{1,60}$/.test(key) || typeof value !== 'boolean'))) ||
        (sections !== null && (!sections || typeof sections !== 'object' || Array.isArray(sections)))) return null;
    return { schema_version: 1, version, config_version: configVersion, feature_flags: featureFlags, sections, updated_at: payload.updated_at || null, items: rows };
  };
  const workerBase = () => {
    try {
      const value = window.HubaishAccount?.getWorkerBase?.() || window.HUBAISH_WORKER_BASE || '';
      return String(value).replace(/\/+$/, '');
    } catch { return ''; }
  };
  const cachedEnvelope = (key, validate) => {
    const saved = storageGet(key);
    return saved && typeof saved === 'object' && typeof saved.etag === 'string' &&
      validate(saved.payload) ? saved : null;
  };
  const emit = () => {
    applyConfig();
    renderContent();
    applySectionVisibility();
    for (const listener of listeners) {
      try { listener(api); } catch {}
    }
    window.dispatchEvent(new CustomEvent('hubaish:live-content-updated', {
      detail: { config, content, version: content.version }
    }));
  };
  const cacheHeaders = saved => {
    const headers = { Accept: 'application/json' };
    if (saved?.etag) headers['If-None-Match'] = saved.etag;
    return headers;
  };
  async function loadBundledConfig() {
    try {
      const response = await fetch('./data/app-config.default.json', { cache: 'force-cache' });
      if (!response.ok) return FALLBACK_CONFIG;
      const raw = await response.json();
      const candidate = validateConfig({ schema_version: 1, config_version: 0, config: raw });
      return candidate?.value || FALLBACK_CONFIG;
    } catch { return FALLBACK_CONFIG; }
  }
  async function refreshConfig(base) {
    const saved = cachedEnvelope(CONFIG_KEY, validateConfig);
    try {
      const response = await fetch(base + CONFIG_URL, {
        method: 'GET', headers: cacheHeaders(saved), cache: 'no-store'
      });
      if (response.status === 304 && saved) return;
      if (!response.ok) throw new Error('app-config HTTP ' + response.status);
      const raw = await response.json();
      const checked = validateConfig(raw);
      if (!checked) throw new Error('Invalid app-config payload');
      if (raw.source === 'bundled' && saved?.payload?.config_version > 0) return;
      if (saved && checked.version < Number(saved.payload.config_version || 0)) return;
      if (checked.version < configVersion) return;
      storageSet(CONFIG_KEY, { etag: response.headers.get('ETag') || '', payload: raw });
      config = checked.value;
      configVersion = checked.version;
      emit();
    } catch {
      // Last-known-good local config remains active.
    }
  }
  async function refreshContent(base) {
    const saved = cachedEnvelope(CONTENT_KEY, validateContent);
    try {
      const response = await fetch(base + CONTENT_URL, {
        method: 'GET', headers: cacheHeaders(saved), cache: 'no-store'
      });
      if (response.status === 304 && saved) return;
      if (!response.ok) throw new Error('app-content HTTP ' + response.status);
      const raw = await response.json();
      const checked = validateContent(raw);
      if (!checked) throw new Error('Invalid app-content payload');
      if ((raw.source === 'bundled' || checked.version === 0) &&
          saved?.payload?.items?.length) return;
      if (saved && checked.version < Number(saved.payload.version || 0)) return;
      const retainLastKnownItems = !checked.items.length && !!saved?.payload?.items?.length;
      if (retainLastKnownItems && (!checked.config_version || checked.config_version <= configVersion || raw.source !== 'd1')) return;
      if (checked.config_version > 0 && checked.config_version >= configVersion) {
        config = {
          ...config,
          ...(checked.feature_flags ? { feature_flags: checked.feature_flags } : {}),
          ...(checked.sections ? { sections: checked.sections } : {})
        };
        configVersion = checked.config_version;
      }
      const retainedItems = retainLastKnownItems ? saved.payload.items : checked.items;
      storageSet(CONTENT_KEY, {
        etag: response.headers.get('ETag') || '',
        payload: { ...raw, version: retainLastKnownItems ? Number(saved.payload.version || 0) : checked.version, items: retainedItems }
      });
      content = { ...checked, version: retainLastKnownItems ? Number(saved.payload.version || 0) : checked.version, items: retainedItems };
      emit();
    } catch {
      // Malformed or unavailable payloads never replace the last valid snapshot.
    }
  }
  function sectionEnabled(name) {
    const setting = config.sections?.[name];
    if (setting === false) return false;
    if (setting && typeof setting === 'object' && (setting.enabled === false || setting.is_active === false)) return false;
    const flag = config.feature_flags?.[name];
    return flag !== false;
  }
  function applySectionVisibility() {
    const mappings = {
      home: ['#homeDashboard'],
      quick_access: ['#homeDashboard'],
      daily_tools: ['.life-tools-grid'],
      prayer: ['.prayer-card'],
      weather: ['.weather-card'],
      initiatives: ['#liveAppInitiatives'],
      contributions: ['#liveAppContributions'],
      media_directory: ['#hubaishMediaDirectoryOpen', '#hubaishFacebookHeader'],
      lost_found: ['#communityLostFormCard', '#communityLostReports', '#communityLostHub [data-report-mode="lost_found"]', '#lostKindField', '#lostStatusField', '#lostSerialField'],
      service_faults: ['#communityServiceFaultReports', '#communityLostHub [data-report-mode="service_fault"]', '#serviceFaultCategoryField'],
      daily_rates: ['#communityRatesList', '#communityRatesUpdated'],
      exchange_rates: ['.exchange-card'],
      emergency: ['#hubaishFieldServices'],
      emergency_numbers: ['#hubaishFieldServices .hubaish-emergency-numbers', '#communityEmergencyNumbersList', '.community-emergency-note'],
      settings: ['.reading-settings', '[data-more-tab="settings"]', '#moreAccountProfile'],
      hubaish_pen: ['#liveAppPen'],
      merchants_creators_services: ['#liveAppMerchants'],
      digital_library: ['#liveAppLibrary'],
      events: ['#liveAppEvents'],
      news: ['#liveAppNews'],
      banners: ['#liveAppBanners']
    };
    const sharedVisibility = {
      digital_library: sectionEnabled('digital_library') || sectionEnabled('library'),
      news: sectionEnabled('news') || sectionEnabled('ads') || sectionEnabled('announcements')
    };
    for (const [name, selectors] of Object.entries(mappings)) {
      const enabled = Object.prototype.hasOwnProperty.call(sharedVisibility, name)
        ? sharedVisibility[name] : sectionEnabled(name);
      for (const selector of selectors) {
        document.querySelectorAll(selector).forEach(node => {
          if (name === 'media_directory' && node.id === 'hubaishFacebookHeader') return;
          node.hidden = !enabled;
        });
      }
    }
    const communityHub = document.getElementById('communityLostHub');
    if (communityHub) communityHub.hidden = !(sectionEnabled('lost_found') || sectionEnabled('service_faults'));
    const quickOrder = config.sections?.quick_access?.order;
    if (Array.isArray(quickOrder)) {
      const grid = document.querySelector('.home-quick-grid');
      if (grid) {
        const cards = [...grid.querySelectorAll('.home-quick-card')];
        cards.sort((left, right) => {
          const a = quickOrder.indexOf(left.dataset.homeDestination);
          const b = quickOrder.indexOf(right.dataset.homeDestination);
          return (a < 0 ? 1000 : a) - (b < 0 ? 1000 : b);
        });
        cards.forEach(card => grid.append(card));
      }
    }
  }
  function applyQuickIcons() {
    const mapping = {
      districts: 'districts', places: 'landmarks', library: 'library',
      market: 'market', services: 'services', gallery: 'gallery',
      media: 'media', initiatives: 'initiatives', nabd: 'nabd',
      memory: 'memory', 'schools-hub': 'schools'
    };
    for (const [destination, key] of Object.entries(mapping)) {
      const record = config.dynamic_icons?.[key];
      if (!record || !isHttps(record.url)) continue;
      const card = document.querySelector('.home-quick-card[data-home-destination="' + destination + '"]');
      const holder = card?.querySelector('.home-icon-disc');
      if (!holder) continue;
      holder.querySelectorAll('.live-app-dynamic-icon').forEach(old => old.remove());
      const fallback = holder.querySelector('.home-lucide-icon');
      if (fallback) fallback.hidden = false;
      const img = document.createElement('img');
      img.className = 'live-app-dynamic-icon';
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.hidden = true;
      img.addEventListener('load', () => {
        img.hidden = false;
        if (fallback) fallback.hidden = true;
      }, { once: true });
      img.addEventListener('error', () => {
        img.remove();
        if (fallback) fallback.hidden = false;
      }, { once: true });
      img.src = record.url + (record.url.includes('?') ? '&' : '?') + 'v=' + encodeURIComponent(String(record.version || 1));
      holder.append(img);
    }
  }
  function applyCopy() {
    for (const node of document.querySelectorAll('[data-live-copy]')) {
      const value = config.copy?.[node.dataset.liveCopy];
      if (typeof value === 'string' && value.length <= 500) node.textContent = value;
    }
  }
  function showUpdateNotice() {
    let notice = document.getElementById('liveAppUpdateBanner');
    if (!notice) {
      notice = document.createElement('aside');
      notice.id = 'liveAppUpdateBanner';
      notice.className = 'live-app-update-banner';
      notice.setAttribute('role', 'status');
      notice.hidden = true;
      const top = document.getElementById('swUpdateBanner') || document.getElementById('homeDashboard');
      top?.before(notice);
    }
    const latest = String(config.latest_version || APP_VERSION);
    const minimum = String(config.min_supported_version || APP_VERSION);
    const minimumApp = String(config.min_app_version || APP_VERSION);
    const updateAvailable = compareVersion(latest, APP_VERSION) > 0;
    const forceRecommended = compareVersion(minimum, APP_VERSION) > 0 ||
      compareVersion(minimumApp, APP_VERSION) > 0;
    if (!updateAvailable && !forceRecommended) {
      notice.hidden = true;
      notice.replaceChildren();
      return;
    }
    const copy = document.createElement('span');
    copy.textContent = forceRecommended
      ? 'هذا الإصدار لم يعد مدعوماً. حدّث التطبيق للمتابعة.'
      : 'يتوفر تحديث جديد للتطبيق ' + latest + '.';
    const link = document.createElement('a');
    link.href = isHttps(config.store_url) ? config.store_url : FALLBACK_CONFIG.store_url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'فتح Google Play';
    notice.replaceChildren(copy, link);
    notice.hidden = false;
  }
  function applyConfig() {
    applySectionVisibility();
    applyQuickIcons();
    applyCopy();
    showUpdateNotice();
  }
  const make = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = String(value);
    return node;
  };
  function safeCardUrl(value) {
    if (!isHttps(value)) return '';
    return String(value);
  }
  function safeCardLink(value) {
    const url = safeCardUrl(value);
    if (url) return url;
    const mail = String(value || '').trim();
    return /^mailto:[A-Z0-9.!#$%&'*+/=?^_\u0060{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i.test(mail) ? mail : '';
  }
  function renderAttachmentGallery(card, row) {
    const sources = [
      row.image_url,
      ...(Array.isArray(row.attachments) ? row.attachments.map(item => item?.url || item?.image_url || item?.src) : [])
    ].map(safeCardUrl).filter(Boolean);
    const urls = [...new Set(sources)].slice(0, 6);
    if (!urls.length) return false;
    const gallery = make('div', 'live-app-content-gallery');
    for (const [index, url] of urls.entries()) {
      const image = make('img', 'live-app-content-image');
      image.alt = urls.length > 1 ? (row.title || '') + ' · ' + (index + 1) : '';
      image.loading = 'lazy';
      image.decoding = 'async';
      image.addEventListener('error', () => {
        image.remove();
        if (!gallery.childElementCount) gallery.remove();
      }, { once: true });
      image.src = url;
      gallery.append(image);
    }
    card.append(gallery);
    return true;
  }
  function showFullContentProfile(title, profile, links = []) {
    const labels = {
      bio:'النبذة', slogan:'الشعار', category:'التصنيف', background:'الخلفية',
      contact_page:'صفحة التواصل', instagram_handle:'معرّف إنستغرام',
      role:'المسمى الوظيفي', birth:'الميلاد والمنشأ', birth_place:'الميلاد والمنشأ',
      residence:'الإقامة', education:'التعليم', journalism:'النشاط الصحفي',
      experience:'الخبرة', positions:'المناصب والجهات', services:'الخدمات',
      memberships:'العضويات', books_solo:'الكتب المنفردة', books_shared:'الكتب المشتركة',
      judging:'التحكيم', specialties:'التخصصات', interests:'الاهتمامات',
      vision:'الرؤية', profession:'المهنة', hobbies:'الهوايات',
      phone:'الهاتف', whatsapp_phone:'واتساب', email:'البريد الإلكتروني'
    };
    const dialog = make('dialog','live-app-details-dialog');
    dialog.dir = 'rtl';
    dialog.lang = 'ar';
    const panel = make('section','live-app-details-panel');
    const header = make('header','live-app-details-header');
    const heading = make('h2','', 'الملف الكامل · ' + title);
    const close = make('button','live-app-details-close','×');
    close.type = 'button';
    close.setAttribute('aria-label','إغلاق الملف الكامل');
    close.addEventListener('click',()=>dialog.close());
    header.append(heading,close);
    const body = make('div','live-app-details-list');
    const appendValue = (target,value,key) => {
      if (value === null || value === undefined || value === '') return false;
      if (Array.isArray(value)) {
        const ul = make('ul','live-app-details-items');
        value.forEach(item => {
          if (item === null || item === undefined || item === '') return;
          const li = document.createElement('li');
          if (typeof item === 'object') {
            const parts = Object.entries(item)
              .filter(([,v]) => v !== null && v !== undefined && String(v).trim() !== '')
              .map(([k,v]) => (labels[k] || k.replace(/_/g,' ')) + ': ' + String(v));
            li.textContent = parts.join(' · ');
          } else {
            li.textContent = String(item);
          }
          if (li.textContent.trim() && !/^(?:undefined|null)$/i.test(li.textContent.trim())) ul.append(li);
        });
        if (!ul.childElementCount) return false;
        target.append(ul);
        return true;
      }
      const text = String(value).trim();
      if (!text || /^(?:undefined|null)$/i.test(text)) return false;
      if (/(?:phone|whatsapp|mobile|telephone)/i.test(key) && /^\+?[0-9\s().-]{7,20}$/.test(text)) {
        const number = make('bdi','phone-ltr',text);
        number.dir = 'ltr';
        number.style.unicodeBidi = 'isolate';
        target.append(number);
      } else {
        target.append(make('p','',text));
      }
      return true;
    };
    Object.entries(profile || {}).forEach(([key,value]) => {
      if (value === null || value === undefined || value === '' ||
          /^(?:tier|finance_bucket|internal|private|admin_note)$/i.test(key)) return;
      const field = make('section','live-app-detail-field');
      field.append(make('h3','',labels[key] || key.replace(/_/g,' ')));
      if (!appendValue(field,value,key)) return;
      body.append(field);
    });
    if (Array.isArray(links) && links.length) {
      const field = make('section','live-app-detail-field');
      field.append(make('h3','','روابط التواصل'));
      const actions = make('div','live-app-details-links');
      links.forEach(item => {
        const url = safeCardLink(item?.url);
        if (!url && !isSafeMailto(item?.url)) return;
        const link = make('a','live-app-content-link',item.label || item.title || 'فتح الرابط');
        link.href = url || item.url;
        link.rel = 'noopener noreferrer';
        if (url) link.target = '_blank';
        actions.append(link);
      });
      if (actions.childElementCount) {
        field.append(actions);
        body.append(field);
      }
    }
    if (!body.childElementCount) body.append(make('p','live-app-content-summary','لا توجد تفاصيل إضافية منشورة.'));
    panel.append(header,body);
    dialog.append(panel);
    document.body.append(dialog);
    dialog.addEventListener('close',()=>dialog.remove(),{once:true});
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close()});
    dialog.showModal();
  }

  function renderCards(root, title, rows) {
    root.replaceChildren();
    if (!rows.length) {
      root.hidden = true;
      return;
    }
    root.hidden = false;
    root.append(make('h3', 'live-app-section-title', title));
    const grid = make('div', 'live-app-content-grid');
    if (rows.length === 1) grid.classList.add('is-single');
    rows.forEach(row => {
      const card = make('article', 'live-app-content-card');
      const hasGallery = renderAttachmentGallery(card, row);
      if (!hasGallery && safeCardUrl(row.icon_url)) {
        const image = make('img', 'live-app-content-icon');
        image.alt = '';
        image.loading = 'lazy';
        image.src = row.icon_url;
        image.addEventListener('error', () => image.remove(), { once: true });
        card.append(image);
      }
      card.append(make('strong', 'live-app-content-title', row.title));
      const summary = row.summary || row.body || '';
      if (summary) card.append(make('p', 'live-app-content-summary', summary));
      const data = row.data && typeof row.data === 'object' && !Array.isArray(row.data) ? row.data : {};
      const whatsapp = String(data.whatsapp_phone || data.phone || '').trim();
      if (/^\+?[0-9][0-9\s().-]{6,18}[0-9]$/.test(whatsapp)) {
        const digits = whatsapp.replace(/\D/g, '');
        if (digits.length >= 7 && digits.length <= 15) {
          const contact = make('a', 'live-app-content-link live-app-content-contact', 'واتساب · ' + whatsapp);
          contact.href = 'https://wa.me/' + digits;
          contact.target = '_blank';
          contact.rel = 'noopener noreferrer';
          card.append(contact);
        }
      }
      const email = String(data.contact_email || data.email || '').trim();
      if (/^[A-Z0-9.!#$%&'*+/=?^_\u0060{|}~-]+@[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?(?:\.[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?)+$/i.test(email)) {
        const contact = make('a', 'live-app-content-link live-app-content-contact', 'البريد الإلكتروني · ' + email);
        contact.href = 'mailto:' + email;
        contact.rel = 'noopener noreferrer';
        card.append(contact);
      }
      const links = Array.isArray(row.links) ? row.links : [];
      for (const item of links.slice(0, 3)) {
        const url = safeCardLink(item?.url);
        if (!url) continue;
        const link = make('a', 'live-app-content-link', item.label || item.title || 'فتح الرابط');
        link.href = url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        card.append(link);
      }
      const profile = data.profile && typeof data.profile === 'object' && !Array.isArray(data.profile) ? data.profile : null;
      if (profile && Object.keys(profile).length) {
        const details = make('button','live-app-detail-button','عرض الملف الكامل');
        details.type = 'button';
        details.addEventListener('click',()=>showFullContentProfile(row.title,profile,links));
        card.append(details);
      }
      grid.append(card);
    });
    root.append(grid);
  }
  function renderBanners() {
    const root = document.getElementById('liveAppBanners');
    if (!root) return;
    const banners = (sectionEnabled('banners') && Array.isArray(config.banners) ? config.banners : [])
      .filter(item => item && item.is_active !== false && typeof item.title === 'string')
      .slice(0, 4);
    renderCards(root, '', banners.map((item, index) => ({
      ...item, slug: item.slug || 'banner-' + index,
      summary: item.body || item.summary || '',
      links: item.url ? [{ url: item.url, label: item.button_label || 'التفاصيل' }] : []
    })));
  }
  function renderContent() {
    const rows = content.items || [];
    const bySection = name => rows.filter(row => row.section === name);
    const home = document.getElementById('liveAppInitiatives');
    if (home) renderCards(home, 'مبادرات حبيش', sectionEnabled('initiatives') ? bySection('initiatives').slice(0, 6) : []);
    const hub = document.getElementById('liveAppContentHub');
    if (hub) {
      renderCards(document.getElementById('liveAppPen'), 'قلم حبيش', sectionEnabled('hubaish_pen') ? bySection('hubaish_pen') : []);
      renderCards(document.getElementById('liveAppMerchants'), 'التجار والخدمات والمبدعون', sectionEnabled('merchants_creators_services') ? bySection('merchants_creators_services') : []);
      const libraryItems = [
        ...(sectionEnabled('digital_library') ? bySection('digital_library') : []),
        ...(sectionEnabled('library') ? bySection('library') : [])
      ];
      renderCards(document.getElementById('liveAppLibrary'), 'إضافات المكتبة الرقمية', libraryItems);
      renderCards(document.getElementById('liveAppEvents'), 'فعاليات حبيش', sectionEnabled('events') ? bySection('events') : []);
      const newsItems = [
        ...(sectionEnabled('news') ? bySection('news') : []),
        ...(sectionEnabled('ads') ? bySection('ads') : []),
        ...(sectionEnabled('announcements') ? bySection('announcements') : [])
      ];
      renderCards(document.getElementById('liveAppNews'), 'الأخبار والإعلانات', newsItems);
      renderCards(document.getElementById('liveAppContributions'), 'مساهمات المجتمع المنشورة', sectionEnabled('contributions') ? bySection('contributions') : []);
      renderCards(document.getElementById('liveAppBanners'), '', []);
      hub.hidden = [...hub.children].every(section => section.hidden || !section.childElementCount);
    }
    renderBanners();
  }
  let refreshPromise = null;
  async function refresh() {
    if (refreshPromise) return refreshPromise;
    const base = workerBase();
    if (!base || !isHttps(base)) return;
    refreshPromise = Promise.all([refreshConfig(base), refreshContent(base)])
      .finally(() => { refreshPromise = null; });
    return refreshPromise;
  }
  function refreshWhenActive() {
    if (document.visibilityState !== 'visible' || navigator.onLine === false) return;
    void refresh();
  }
  let dynamicVisibilityObserver = null;
  function watchDynamicallyCreatedSections() {
    if (dynamicVisibilityObserver || typeof MutationObserver !== 'function' || !document.body) return;
    try {
      dynamicVisibilityObserver = new MutationObserver(records => {
        const addedDynamicSection = records.some(record => [...(record.addedNodes || [])].some(node =>
          node?.nodeType === 1 && (node.id === 'hubaishFieldServices' || node.querySelector?.('#hubaishFieldServices'))
        ));
        if (addedDynamicSection) applySectionVisibility();
      });
      dynamicVisibilityObserver.observe(document.body, { childList: true, subtree: true });
    } catch { dynamicVisibilityObserver = null; }
  }
  async function init() {
    watchDynamicallyCreatedSections();
    const localConfig = await loadBundledConfig();
    const savedConfig = cachedEnvelope(CONFIG_KEY, validateConfig);
    const checkedConfig = savedConfig ? validateConfig(savedConfig.payload) : null;
    config = checkedConfig?.value || localConfig;
    configVersion = checkedConfig?.version || 0;
    const savedContent = cachedEnvelope(CONTENT_KEY, validateContent);
    if (savedContent) {
      content = validateContent(savedContent.payload);
      if (content.config_version > 0 && content.config_version >= configVersion) {
        config = { ...config, ...(content.feature_flags ? { feature_flags: content.feature_flags } : {}), ...(content.sections ? { sections: content.sections } : {}) };
        configVersion = content.config_version;
      }
    }
    emit();
    readyResolve(api);
    await refresh();
  }
  const installReferralStorageKey = 'hubaish.pending-referral-code.v1';
  const acceptedReferral = code => {
    const normalized = String(code || '').trim().toUpperCase();
    if (!/^HB-[A-F0-9]{6}$/.test(normalized)) return '';
    let current = '';
    try { current = localStorage.getItem(installReferralStorageKey) || ''; } catch {}
    if (!/^HB-[A-F0-9]{6}$/.test(current)) {
      try { localStorage.setItem(installReferralStorageKey, normalized); } catch {}
      current = normalized;
    }
    window.dispatchEvent(new CustomEvent('hubaish:referral-code-available', {
      detail: { code: current, source: current === normalized ? 'captured' : 'existing' }
    }));
    return current;
  };
  window.addEventListener('hubaish:install-referrer', event => {
    acceptedReferral(event?.detail?.code);
  });
  window.HubaishInstallReferrer = Object.freeze({
    getCode: () => {
      try {
        const value = localStorage.getItem(installReferralStorageKey) || '';
        return /^HB-[A-F0-9]{6}$/.test(value) ? value : '';
      } catch { return ''; }
    },
    setManualCode: value => acceptedReferral(value),
    clearCode: () => {
      try { localStorage.removeItem(installReferralStorageKey); return true; } catch { return false; }
    }
  });
  const api = Object.freeze({
    ready,
    refresh,
    getConfig: () => config,
    getItems: section => content.items.filter(item => !section || item.section === section),
    getVersion: () => content.version,
    subscribe: listener => {
      if (typeof listener !== 'function') return () => {};
      listeners.add(listener);
      return () => listeners.delete(listener);
    }
  });
  window.HubaishLiveAppConfig = api;
  window.addEventListener('online', refreshWhenActive);
  document.addEventListener('visibilitychange', refreshWhenActive);
  if (typeof window.setInterval === 'function') {
    window.setInterval(refreshWhenActive, 120000);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { void init(); }, { once: true });
  } else {
    void init();
  }
})();