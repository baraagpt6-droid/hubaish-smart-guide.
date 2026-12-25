'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const DATA_WORKER = 'https://hubaish-cms.baraagpt6.workers.dev';
  const CACHE_RATES = 'hubaish.exchange.cache.v1';
  const CACHE_MARKET_RATES = 'hubaish.yemen-market-rates.v1';
  const CACHE_SEARCH_FAVORITES = 'hubaish.search-favorites.v1';
  const CACHE_COMPASS = 'hubaish.qibla.manual-heading.v1';
  const HUBAISH = { latitude: 14.1167, longitude: 44.0833 };
  const KAABA = { latitude: 21.4225, longitude: 39.8262 };
  const QIBLA = bearing(HUBAISH.latitude, HUBAISH.longitude, KAABA.latitude, KAABA.longitude);
  let currentHeading = 0;
  let compassMode = 'manual';
  let orientationActive = false;
  let rates = null;
  let localMarketRates = null;
  let activeMarket = 'sanaa';
  let chart = null;
  let searchIndex = null;
  let searchRecords = [];
  let searchTimer = 0;
  let glightboxInstance = null;

  function bearing(lat1, lon1, lat2, lon2) {
    const rad = Math.PI / 180;
    const a = lat1 * rad, b = lat2 * rad, delta = (lon2 - lon1) * rad;
    return (Math.atan2(Math.sin(delta) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(delta)) / rad + 360) % 360;
  }
  function normalizeArabic(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/\u0640/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[ؤئ]/g, 'ء')
      .replace(/[ضظ]/g, 'ظ')
      .replace(/[^0-9a-z\u0600-\u06FF\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .split(' ')
      .map(token => token.startsWith('ال') && token.length > 3 ? token.slice(2) : token)
      .join(' ');
  }
  const synonymGroups = [
    ['ظلمه', 'ظلما'],
    ['صيدليه', 'صيدلية', 'علاج', 'مركز صحي', 'مستوصف'],
    ['عمار', 'بناء', 'بناءات', 'بناء'],
    ['مرنج', 'دهان', 'صباغ'],
    ['سعوديه', 'السعوديه', 'سفر', 'سائق', 'نقل'],
    ['شغل', 'وظيفه', 'وظائف', 'عمل', 'فرصه عمل'],
    ['اسره منتجه', 'منتجات منزليه', 'مخبوزات', 'حلويات']
  ];
  const synonymMap = new Map();
  synonymGroups.forEach(group => group.forEach(term => synonymMap.set(normalizeArabic(term), group.map(normalizeArabic))));
  function expandSearch(query) {
    const base = normalizeArabic(query);
    const variants = new Set([base]);
    const tokens = base.split(' ').filter(Boolean);
    tokens.forEach((token, index) => {
      const values = synonymMap.get(token) || [];
      values.forEach(value => {
        const next = tokens.slice(); next[index] = value; variants.add(next.join(' '));
      });
    });
    synonymGroups.forEach(group => {
      const normalized = group.map(normalizeArabic);
      if (normalized.some(term => tokens.includes(term))) normalized.forEach(term => variants.add(term));
    });
    return Array.from(variants).filter(Boolean);
  }
  function safeText(value, max = 700) {
    return String(value || '').replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  }
  function readExternalFavorites() {
    try {
      const value = JSON.parse(localStorage.getItem(CACHE_SEARCH_FAVORITES) || '[]');
      return Array.isArray(value) ? value.filter(item => item && typeof item.key === 'string').slice(0, 100) : [];
    } catch { return []; }
  }
  function isExternalFavorite(key) {
    return readExternalFavorites().some(item => item.key === key);
  }
  function toggleExternalFavorite(item) {
    if (!item || !item.key) return false;
    const saved = readExternalFavorites();
    const exists = saved.some(entry => entry.key === item.key);
    const next = exists ? saved.filter(entry => entry.key !== item.key) : [{ ...item, savedAt: new Date().toISOString() }, ...saved].slice(0, 100);
    localStorage.setItem(CACHE_SEARCH_FAVORITES, JSON.stringify(next));
    const counter = $('favCount');
    const appState = window.HubaishGetAppState?.() || {};
    const total = (Array.isArray(appState.favs) ? appState.favs.length : 0) + next.length;
    if (counter) { counter.textContent = String(total); counter.hidden = total <= 0; }
    return !exists;
  }
  function renderExternalFavorites(target) {
    if (!target) return 0;
    target.querySelectorAll('.external-favorite-card').forEach(node => node.remove());
    const entries = readExternalFavorites();
    entries.forEach(item => {
      const card = document.createElement('article');
      card.className = 'item-card external-favorite-card';
      const title = document.createElement('h3');
      title.className = 'item-title';
      title.textContent = item.title;
      const detail = document.createElement('p');
      detail.className = 'item-body';
      detail.textContent = [item.category, item.location].filter(Boolean).join(' · ');
      const actions = document.createElement('div');
      actions.className = 'card-actions';
      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'btn-sm';
      open.textContent = 'فتح النتيجة';
      open.addEventListener('click', () => {
        document.querySelector('.nav-btn[data-tab="' + item.tab + '"]')?.click();
        if (item.targetId) {
          const node = Array.from(document.querySelectorAll('[data-market-id],[data-service-id],[data-knowledge-id],[data-explore-id]'))
            .find(entry => [entry.dataset.marketId, entry.dataset.serviceId, entry.dataset.knowledgeId, entry.dataset.exploreId].some(value => value && value === item.targetId));
          node?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      });
      if (item.phone) {
        const call = document.createElement('a');
        call.className = 'btn-sm';
        call.href = 'tel:' + item.phone;
        call.textContent = 'اتصال مباشر';
        actions.append(call);
      }
      if (item.whatsapp) {
        const digits = item.whatsapp.replace(/\D/g, '');
        if (digits.length >= 7) {
          const whatsapp = document.createElement('a');
          whatsapp.className = 'btn-sm';
          whatsapp.href = 'https://wa.me/' + digits;
          whatsapp.target = '_blank';
          whatsapp.rel = 'noopener noreferrer';
          whatsapp.textContent = 'واتساب';
          actions.append(whatsapp);
        }
      }
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'btn-sm';
      remove.textContent = 'إزالة من المفضلة';
      remove.addEventListener('click', () => {
        const next = readExternalFavorites().filter(entry => entry.key !== item.key);
        localStorage.setItem(CACHE_SEARCH_FAVORITES, JSON.stringify(next));
        const counter = $('favCount');
        const appState = window.HubaishGetAppState?.() || {};
        const total = (Array.isArray(appState.favs) ? appState.favs.length : 0) + next.length;
        if (counter) { counter.textContent = String(total); counter.hidden = total <= 0; }
        renderExternalFavorites(target);
      });
      actions.append(open, remove);
      card.append(title, detail, actions);
      target.append(card);
    });
    return entries.length;
  }
  function normalizePublicPhone(value) {
    const clean = String(value || '').replace(/^tel:/i, '').replace(/[^+0-9]/g, '');
    const digits = clean.replace(/\D/g, '');
    return digits.length >= 7 && digits.length <= 18 ? clean : '';
  }
  function extractPublicPhone(card) {
    const node = card.querySelector('a[href^="tel:"],a[href*="wa.me/"],a[href*="api.whatsapp.com/send"]');
    if (!node) return '';
    const href = node.getAttribute('href') || '';
    if (/^tel:/i.test(href)) return normalizePublicPhone(href);
    try {
      const url = new URL(href, location.href);
      const pathNumber = url.hostname === 'wa.me' ? url.pathname.replace(/^\//, '') : url.searchParams.get('phone');
      return normalizePublicPhone(pathNumber);
    } catch { return ''; }
  }
  function addSearchRecord(target, row) {
    const title = safeText(row.title || row.name, 180);
    if (!title) return;
    const body = safeText(row.body || row.summary || row.description || '', 1000);
    const location = safeText(row.location || row.place || '', 180);
    const category = safeText(row.categoryLabel || row.category || '', 80);
    const key = normalizeArabic([title, body, location, category].join(' '));
    if (!key || target.some(item => item.key === key)) return;
    target.push({
      title, body, location, category, key,
      tab: row.tab || 'heritage',
      targetId: row.targetId || '',
      phone: normalizePublicPhone(row.phone),
      whatsapp: normalizePublicPhone(row.whatsapp || row.phone),
      recordType: row.recordType || category || 'directory'
    });
  }
  function extractCards(target, selector, tab, categoryLabel, headingSelector) {
    document.querySelectorAll(selector).forEach(card => {
      const heading = card.querySelector(headingSelector || 'h1,h2,h3,h4,strong');
      const phone = extractPublicPhone(card);
      addSearchRecord(target, {
        title: heading?.textContent || card.textContent.slice(0, 90),
        body: card.textContent,
        location: card.querySelector('[data-location],.market-card-meta,.market-card-location,.job-card-meta,.service-card-location')?.textContent || '',
        categoryLabel, tab, phone, whatsapp: phone,
        targetId: card.dataset.marketId || card.dataset.serviceId || card.dataset.knowledgeId || ''
      });
    });
  }
  async function buildSearchIndex() {
    const rows = [];
    const appState = window.HubaishGetAppState?.() || {};
    (Array.isArray(appState.places) ? appState.places : [])
      .filter(item => item.scope === 'hubaish_district')
      .forEach(item => addSearchRecord(rows, {
      title: item.title,
      body: item.body,
      location: item.location || item.loc,
      categoryLabel: 'معلم',
      tab: 'heritage',
      targetId: item.id
    }));
    (Array.isArray(appState.history) ? appState.history : [])
      .filter(item => item.scope === 'hubaish_district')
      .forEach(item => addSearchRecord(rows, {
      title: item.title,
      body: item.body,
      location: item.location || item.loc,
      categoryLabel: 'تاريخ',
      tab: 'heritage',
      targetId: item.id
    }));
    const knowledgeRecords = window.HubaishKnowledge?.allRecords?.() || [];
    knowledgeRecords.forEach(item => {
      const categoryLabel = {
        landmarkRecords: 'معلم وتراث',
        additionalMosques: 'مسجد',
        schools: 'مدرسة وتعليم',
        works: 'مشاريع وأعمال',
        people: 'شخصيات',
        families: 'أسر وعائلات',
        archives: 'أرشيف ووثائق',
        researchNotes: 'بحوث ومراجع',
        districtUpdates: 'العزل والقرى',
        district: 'عزلة وقرية'
      }[item.category] || 'الموسوعة';
      addSearchRecord(rows, {
        title: item.title,
        body: [item.body, item.meta, item.source].filter(Boolean).join(' '),
        location: item.location || item.cuzla,
        categoryLabel,
        tab: ['schools', 'works'].includes(item.category) ? 'services' : 'heritage',
        targetId: item.id,
        recordType: item.category
      });
    });
    try {
      const [profileResponse, servicesResponse] = await Promise.all([
        fetch('./data/district-profile.json', { cache: 'force-cache' }),
        fetch('./data/services.json', { cache: 'force-cache' })
      ]);
      if (profileResponse.ok) {
        const profile = await profileResponse.json();
        (profile.subDistricts || []).forEach(name => addSearchRecord(rows, {
          title: 'عزلة ' + name,
          body: 'قائمة العزل المرجعية في مديرية حبيش',
          location: name,
          categoryLabel: 'عزلة وقرية',
          tab: 'heritage',
          targetId: 'district:' + name,
          recordType: 'district'
        }));
        (profile.records || []).forEach(item => addSearchRecord(rows, {
          title: item.title,
          body: item.summary,
          location: item.place,
          categoryLabel: item.category === 'education' ? 'مدرسة وتعليم' : item.category === 'health' ? 'صحة' : 'تراث',
          tab: ['education', 'health'].includes(item.category) ? 'services' : 'heritage',
          targetId: item.id
        }));
      }
      if (servicesResponse.ok) {
        const payload = await servicesResponse.json();
        (payload.services || []).forEach(item => addSearchRecord(rows, {
          title: item.title,
          body: item.body,
          location: item.location,
          categoryLabel: item.serviceCategory === 'education' ? 'مدرسة' : item.serviceCategory === 'health' ? 'مرفق صحي' : 'خدمة',
          tab: 'services',
          targetId: item.id
        }));
      }
    } catch {}
    extractCards(rows, '#marketDirectory .market-card', 'market', 'سوق حبيش', '.market-card-title');
    extractCards(rows, '#hubaishServicesList .service-card', 'services', 'خدمات', '.service-card-title');
    extractCards(rows, '#jobListings .job-card, #jobSeekers .job-card', 'services', 'وظائف ومهارات', '.job-card-title');
    extractCards(rows, '#communityActivityList .community-activity-card', 'services', 'المفقودات والخدمات', 'h3');
    extractCards(rows, '#historyList .timeline-item, #placesList .item-card, #knowledgeLandmarkList .knowledge-card, #knowledgePublicPlacesList .knowledge-card', 'heritage', 'تراث ومعالم');
    searchRecords = rows;
    if (typeof window.Fuse === 'function') {
      searchIndex = new window.Fuse(rows, {
        keys: [
          { name: 'title', weight: 0.42 },
          { name: 'body', weight: 0.24 },
          { name: 'location', weight: 0.24 },
          { name: 'category', weight: 0.10 },
          { name: 'key', weight: 0.35 }
        ],
        includeScore: true,
        ignoreLocation: true,
        threshold: 0.30,
        minMatchCharLength: 3,
        findAllMatches: true
      });
    } else searchIndex = null;
    return rows;
  }
  function fallbackSearch(query) {
    const tokens = normalizeArabic(query).split(' ').filter(Boolean);
    const variants = expandSearch(query).map(value => value.split(' ').filter(Boolean));
    return searchRecords.map(item => {
      const score = Math.max(0, ...variants.map(group => group.reduce((sum, token) => sum + (item.key.includes(token) ? 1 : 0), 0) / Math.max(1, group.length)));
      return { item, score };
    }).filter(row => row.score > 0 || tokens.some(token => row.item.title.includes(token)))
      .sort((a, b) => b.score - a.score).slice(0, 8).map(row => row.item);
  }
  function search(query) {
    const normalizedQuery = normalizeArabic(query);
    if (normalizedQuery === 'عزله') {
      const districts = searchRecords.filter(item => item.category === 'عزلة وقرية');
      if (districts.length) return districts.slice(0, 40);
    }
    const variants = expandSearch(query);
    if (!variants.length) return [];

    const tokens = normalizedQuery.split(' ').filter(Boolean);
    const strictSingleToken = tokens.length === 1 && tokens[0].length <= 6;
    const singleTokenScoreLimit = strictSingleToken ? 0.24 : 1;
    const ranked = new Map();
    const addPriorityMatches = (rows, score) => rows.forEach(item => {
      if (item?.key && !ranked.has(item.key)) ranked.set(item.key, { item, score });
    });

    const exactTitles = searchRecords.filter(item => normalizeArabic(item.title) === normalizedQuery);
    addPriorityMatches(exactTitles, -2);

    const knowledgeMatches = window.HubaishKnowledge?.search?.(query) || [];
    const knowledgeTitles = new Set(knowledgeMatches.map(item => normalizeArabic(item.title)));
    const directKnowledgeRows = searchRecords.filter(item =>
      knowledgeTitles.has(normalizeArabic(item.title)) &&
      (!strictSingleToken || normalizeArabic([item.title, item.body, item.location].join(' ')).includes(normalizedQuery))
    );
    addPriorityMatches(directKnowledgeRows, -1);

    if (searchIndex) {
      variants.forEach(variant => searchIndex.search(variant, { limit: 10 }).forEach(row => {
        if (strictSingleToken && row.score > singleTokenScoreLimit) return;
        const existing = ranked.get(row.item.key);
        if (!existing || row.score < existing.score) ranked.set(row.item.key, { item: row.item, score: row.score });
      }));
      return Array.from(ranked.values()).sort((a, b) => a.score - b.score).slice(0, 8).map(row => row.item);
    }

    const fallbackRows = fallbackSearch(query);
    if (strictSingleToken) {
      addPriorityMatches(fallbackRows.filter(item =>
        normalizeArabic([item.title, item.body, item.location].join(' ')).includes(normalizedQuery)
      ), 0);
    } else {
      addPriorityMatches(fallbackRows, 1);
    }
    return Array.from(ranked.values()).sort((a, b) => a.score - b.score).slice(0, 8).map(row => row.item);
  }
  function renderSearch(query) {
    const host = $('globalSearchResults');
    if (!host) return;
    host.replaceChildren();
    if (!String(query || '').trim()) {
      host.hidden = true;
      return;
    }
    if (!searchRecords.length) {
      buildSearchIndex().then(() => renderSearch(query));
      return;
    }
    const matches = search(query);
    if (!matches.length) {
      host.hidden = false;
      const empty = document.createElement('p');
      empty.className = 'unified-search-empty';
      empty.textContent = 'لا توجد نتيجة مطابقة. جرّب اسماً قريباً أو اسم القرية.';
      host.append(empty);
      return;
    }

    host.hidden = false;
    const list = document.createElement('div');
    list.className = 'unified-search-results';
    const closeSearch = () => {
      host.hidden = true;
      $('globalSearchInput')?.blur();
    };
    const findTarget = item => {
      const candidates = Array.from(document.querySelectorAll(
        '[data-market-id],[data-service-id],[data-knowledge-id],[data-explore-id]'
      ));
      return candidates.find(node => [
        node.dataset.marketId,
        node.dataset.serviceId,
        node.dataset.knowledgeId,
        node.dataset.exploreId
      ].some(value => value && value === item.targetId)) || null;
    };

    matches.forEach(item => {
      const card = document.createElement('article');
      card.className = 'item-card search-result-card unified-search-result';
      card.dataset.searchTab = item.tab;
      card.dataset.searchTitle = item.title;

      const title = document.createElement('h3');
      title.className = 'item-title';
      title.textContent = item.title;

      const detail = document.createElement('p');
      detail.className = 'item-body';
      detail.textContent = [item.category, item.location].filter(Boolean).join(' · ');

      const body = document.createElement('p');
      body.className = 'item-body';
      body.textContent = item.body;

      const actions = document.createElement('div');
      actions.className = 'search-result-actions';

      const ask = document.createElement('button');
      ask.type = 'button';
      ask.className = 'btn-sm';
      ask.dataset.ask = item.title;
      ask.textContent = 'اسأل المساعد';
      actions.append(ask);

      const open = document.createElement('button');
      open.type = 'button';
      open.className = 'btn-sm';
      open.textContent = item.recordType === 'district' ? 'عرض العزلة' : 'عرض النتيجة';
      open.addEventListener('click', () => {
        closeSearch();
        if (item.recordType === 'district' && item.targetId) {
          if (typeof window.HubaishNavigateToRecord === 'function') {
            window.HubaishNavigateToRecord(item.targetId, 'district', item.title);
          } else {
            document.querySelector('.nav-btn[data-tab="heritage"]')?.click();
            document.querySelector('[data-heritage-pane="districts"]')?.click();
          }
          return;
        }
        document.querySelector('.nav-btn[data-tab="' + item.tab + '"]')?.click();
        if (item.targetId) {
          window.setTimeout(() => findTarget(item)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 220);
        }
      });
      actions.append(open);
      if (item.phone) {
        const call = document.createElement('a');
        call.className = 'btn-sm';
        call.href = 'tel:' + item.phone;
        call.textContent = 'اتصال مباشر';
        actions.append(call);
      }
      if (item.whatsapp) {
        const digits = item.whatsapp.replace(/\D/g, '');
        if (digits.length >= 7) {
          const whatsapp = document.createElement('a');
          whatsapp.className = 'btn-sm';
          whatsapp.href = 'https://wa.me/' + digits + '?text=' + encodeURIComponent('مرحباً، تواصلت معك عبر دليل حبيش بخصوص ' + item.title);
          whatsapp.target = '_blank';
          whatsapp.rel = 'noopener noreferrer';
          whatsapp.textContent = 'واتساب';
          actions.append(whatsapp);
        }
      }
      const favorite = document.createElement('button');
      favorite.type = 'button';
      favorite.className = 'btn-sm';
      favorite.setAttribute('aria-pressed', String(isExternalFavorite(item.key)));
      favorite.textContent = isExternalFavorite(item.key) ? 'إزالة من المفضلة' : 'حفظ في المفضلة';
      favorite.addEventListener('click', () => {
        const saved = toggleExternalFavorite(item);
        favorite.textContent = saved ? 'إزالة من المفضلة' : 'حفظ في المفضلة';
        favorite.setAttribute('aria-pressed', String(saved));
      });
      actions.append(favorite);

      card.append(title, detail);
      if (item.body && item.body !== detail.textContent) card.append(body);
      card.append(actions);
      list.append(card);
    });
    host.append(list);
  }
  function initSearch() {
    const input = $('globalSearchInput');
    if (!input || input.dataset.unifiedBound === 'true') return;
    input.dataset.unifiedBound = 'true';
    buildSearchIndex();
    input.addEventListener('input', () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => renderSearch(input.value), 60);
    });
    input.addEventListener('search', () => renderSearch(input.value));
    window.addEventListener('hubaish:knowledge-ready', async () => {
      await buildSearchIndex();
      if (input.value.trim()) renderSearch(input.value);
    });
    document.addEventListener('click', event => {
      if (!event.target.closest('.search-box') && !event.target.closest('#globalSearchResults')) {
        const host = $('globalSearchResults');
        if (host) host.hidden = true;
      }
    });
    const observer = new MutationObserver(() => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => buildSearchIndex(), 280);
    });
    ['historyList','placesList','uzalList','hubaishServicesList','marketDirectory','jobListings','jobSeekers','communityActivityList'].forEach(id => {
      const root = $(id);
      if (root) observer.observe(root, { childList: true, subtree: true });
    });
  }
  function qiblaNeedleUpdate() {
    const needle = $('qiblaNeedle');
    if (needle) needle.style.transform = 'rotate(' + (QIBLA - currentHeading) + 'deg)';
    const heading = $('qiblaHeadingText');
    if (heading) heading.textContent = compassMode === 'sensor'
      ? 'اتجاه الجهاز ' + Math.round(currentHeading) + '° · صوب الهاتف حتى تتجه الإبرة إلى القبلة'
      : 'الوضع اليدوي · اتجاه الشمال ' + Math.round(currentHeading) + '°';
    const mode = $('qiblaModeLabel');
    if (mode) mode.textContent = compassMode === 'sensor' ? 'مستشعر الجهاز' : 'وضع يدوي';
    const manual = $('qiblaManualHeading');
    const manualValue = $('qiblaManualValue');
    if (manual && document.activeElement !== manual) manual.value = String(Math.round(currentHeading));
    if (manualValue) manualValue.textContent = Math.round(currentHeading) + '°';
  }
  function onOrientation(event) {
    let heading = null;
    if (Number.isFinite(event.webkitCompassHeading)) heading = event.webkitCompassHeading;
    else if (Number.isFinite(event.alpha)) heading = (360 - event.alpha) % 360;
    if (!Number.isFinite(heading)) return;
    const screenAngle = Number(window.screen?.orientation?.angle ?? window.orientation ?? 0);
    currentHeading = ((heading + screenAngle) % 360 + 360) % 360;
    compassMode = 'sensor';
    orientationActive = true;
    qiblaNeedleUpdate();
  }
  async function startCompass() {
    const label = $('qiblaHeadingText');
    try {
      if (!('DeviceOrientationEvent' in window)) throw new Error('unsupported');
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const permission = await DeviceOrientationEvent.requestPermission();
        if (permission !== 'granted') throw new Error('denied');
      }
      window.addEventListener('deviceorientationabsolute', onOrientation, true);
      window.addEventListener('deviceorientation', onOrientation, true);
      if (label) label.textContent = 'بانتظار قراءة مستشعر الاتجاه… حرّك الهاتف ببطء.';
      window.setTimeout(() => {
        if (!orientationActive && compassMode !== 'sensor') {
          compassMode = 'manual';
          $('qiblaManualControls') && ($('qiblaManualControls').hidden = false);
          if (label) label.textContent = 'لم تصل قراءة من المستشعر. استخدم الوضع اليدوي.';
          qiblaNeedleUpdate();
        }
      }, 3500);
    } catch {
      compassMode = 'manual';
      const controls = $('qiblaManualControls');
      if (controls) controls.hidden = false;
      if (label) label.textContent = 'المستشعر غير متاح أو لم تسمح بالإذن. استخدم الوضع اليدوي.';
      qiblaNeedleUpdate();
    }
  }
  function initCompass() {
    const saved = Number(localStorage.getItem(CACHE_COMPASS));
    currentHeading = Number.isFinite(saved) ? ((saved % 360) + 360) % 360 : 0;
    $('qiblaBearingValue') && ($('qiblaBearingValue').textContent = QIBLA.toFixed(1) + '°');
    $('qiblaStartButton')?.addEventListener('click', startCompass);
    $('qiblaManualButton')?.addEventListener('click', () => {
      compassMode = 'manual';
      $('qiblaManualControls').hidden = false;
      qiblaNeedleUpdate();
    });
    $('qiblaManualHeading')?.addEventListener('input', event => {
      currentHeading = Number(event.target.value) || 0;
      localStorage.setItem(CACHE_COMPASS, String(currentHeading));
      compassMode = 'manual';
      qiblaNeedleUpdate();
    });
    qiblaNeedleUpdate();
  }
  function normalizeOfficialReferenceRates(value) {
    if (!value || value.source !== 'Banca d’Italia') return null;
    let sourceUrl;
    try { sourceUrl = new URL(String(value.sourceUrl || '')); } catch { return null; }
    if (sourceUrl.protocol !== 'https:' || sourceUrl.hostname !== 'tassidicambio.bancaditalia.it') return null;
    const date = String(value.date || '');
    const stamp = Date.parse(date + 'T12:00:00Z');
    const age = Date.now() - stamp;
    const eur = Number(value.rates?.eur), tryRate = Number(value.rates?.try);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(stamp) || age < -86400000 || age > 7 * 86400000 ||
      !Number.isFinite(eur) || eur <= 0 || !Number.isFinite(tryRate) || tryRate <= 0) return null;
    return { ...value, base: 'USD', date, rates: { eur, try: tryRate } };
  }
  function loadCachedRates() {
    try {
      const value = JSON.parse(localStorage.getItem(CACHE_RATES) || 'null');
      if (!value || !value.yer || Number(value.yer.usd) <= 0 || Number(value.yer.sar) <= 0) return null;
      const referenceRates = normalizeOfficialReferenceRates(value.referenceRates);
      if (referenceRates) {
        value.referenceRates = referenceRates;
        value.usd = { ...(value.usd || {}), eur: referenceRates.rates.eur, try: referenceRates.rates.try };
      } else {
        value.referenceRates = null;
      }
      return value;
    } catch { return null; }
  }
  function parseRatePayload(payload) {
    const root = payload?.yer || payload?.data?.yer || payload?.rates?.yer;
    if (!root || !Number(root.usd) || !Number(root.sar)) return null;
    const cross=payload?.usd||payload?.data?.usd||payload?.rates?.usd||{};
    const usd={};
    if(Number.isFinite(Number(cross.eur))&&Number(cross.eur)>0)usd.eur=Number(cross.eur);
    if(Number.isFinite(Number(cross.try))&&Number(cross.try)>0)usd.try=Number(cross.try);
    return { date: String(payload.date || payload.updatedAt || new Date().toISOString().slice(0,10)), yer: root, usd };
  }
  async function getRates() {
    try {
      const url=DATA_WORKER + '/api/exchange-rates';
      const json=window.HubaishApi?.fetchJSON
        ? await window.HubaishApi.fetchJSON(url,{cache:'no-store'},5000)
        : window.HubaishOffline?.fetchJSON
          ? await window.HubaishOffline.fetchJSON(url,{cache:'no-store'},5000)
          : await fetch(url,{cache:'no-store'}).then(async response=>{if(!response.ok)throw new Error('HTTP '+response.status);return response.json();});
      const parsed = parseRatePayload(json.rates || json);
      if (parsed) {
        const referenceRates = normalizeOfficialReferenceRates(json.referenceRates);
        if (referenceRates) parsed.usd = { ...parsed.usd, eur: referenceRates.rates.eur, try: referenceRates.rates.try };
        return { ...parsed, history: Array.isArray(json.history) ? json.history : [], source: json.source || 'Fawazahmed0 Currency API', referenceRates };
      }
    } catch {}
    return null;
  }  function validateLocalMarketSnapshot(payload) {
    if (!payload || !payload.markets || payload.stale === true) return false;
    const sourceStamp=Date.parse(payload.sourceUpdatedAt||'');
    if(!Number.isFinite(sourceStamp)||Date.now()-sourceStamp<0||Date.now()-sourceStamp>24*60*60*1000)return false;
    return ['sanaa', 'aden'].every(market => ['USD', 'SAR'].every(currency => {
      const row = payload.markets?.[market]?.rates?.[currency];
      const buyStamp=Date.parse(row?.buyUpdatedAt||row?.updatedAt||''),sellStamp=Date.parse(row?.sellUpdatedAt||row?.updatedAt||'');
      const fresh=stamp=>Number.isFinite(stamp)&&Date.now()-stamp>=0&&Date.now()-stamp<=24*60*60*1000;
      return row && Number.isFinite(Number(row.buy)) && Number.isFinite(Number(row.sell)) &&
        Number(row.buy)>0 && Number(row.sell)>0 && fresh(buyStamp) && fresh(sellStamp);
    }));
  }
  function loadCachedLocalMarketRates() {
    try {
      const value = JSON.parse(localStorage.getItem(CACHE_MARKET_RATES) || 'null');
      return validateLocalMarketSnapshot(value) ? value : null;
    } catch { return null; }
  }
  async function getLocalMarketRates(refreshKey='') {
    const url=DATA_WORKER + '/api/rates' + (refreshKey ? '?refresh=' + encodeURIComponent(String(refreshKey)) : '');
    try {
      const payload = window.HubaishApi?.fetchJSON
        ? await window.HubaishApi.fetchJSON(url,{cache:'no-store'},5000)
        : window.HubaishOffline?.fetchJSON
          ? await window.HubaishOffline.fetchJSON(url,{cache:'no-store'},5000)
          : await fetch(url,{cache:'no-store'}).then(async response=>{if(!response.ok)throw new Error('HTTP '+response.status);return response.json();});
      if (!validateLocalMarketSnapshot(payload)) throw new Error('Invalid local market rates');
      localMarketRates = payload;
      localStorage.setItem(CACHE_MARKET_RATES, JSON.stringify(payload));
    } catch {
      localMarketRates = loadCachedLocalMarketRates() || null;
    }
    renderLocalMarketRates();
    return localMarketRates;
  }
  function selectedMarketRates() {
    return localMarketRates?.markets?.[activeMarket]?.rates || null;
  }
  function formatMarketRate(value) {
    return Number(value).toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  function renderLocalMarketRates() {
    const market = localMarketRates?.markets?.[activeMarket];
    const rows = market?.rates;
    $('marketUsdBuy') && ($('marketUsdBuy').textContent = rows?.USD?.buy ? formatMarketRate(rows.USD.buy) : '—');
    $('marketUsdSell') && ($('marketUsdSell').textContent = rows?.USD?.sell ? formatMarketRate(rows.USD.sell) : '—');
    $('marketSarBuy') && ($('marketSarBuy').textContent = rows?.SAR?.buy ? formatMarketRate(rows.SAR.buy) : '—');
    $('marketSarSell') && ($('marketSarSell').textContent = rows?.SAR?.sell ? formatMarketRate(rows.SAR.sell) : '—');
    document.querySelectorAll('[data-exchange-market]').forEach(button => {
      const active = button.dataset.exchangeMarket === activeMarket;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    const sourceTimes = ['USD', 'SAR'].flatMap(currency => {
      const row=rows?.[currency];
      return [row?.buyUpdatedAt||row?.updatedAt,row?.sellUpdatedAt||row?.updatedAt]
        .map(value=>Date.parse(value||'')).filter(Number.isFinite);
    });
    const sourceTimestamp = sourceTimes.length ? Math.min(...sourceTimes) : Date.parse(localMarketRates?.sourceUpdatedAt || '');
    const syncTimestamp = Date.parse(localMarketRates?.updatedAt || '');
    const sourceAgeHours = Number.isFinite(sourceTimestamp) ? Math.max(0, (Date.now() - sourceTimestamp) / 3600000) : NaN;
    const sourceStale = localMarketRates?.stale === true || !Number.isFinite(sourceAgeHours) || sourceAgeHours > 24;
    const status = !rows ? 'لا توجد أسعار حديثة' : sourceStale ? 'مصدر الأسعار متأخر' : 'سعر مؤرخ';
    const sourceStamp = Number.isFinite(sourceTimestamp) ? new Date(sourceTimestamp).toLocaleString('ar-YE', { dateStyle: 'short', timeStyle: 'short' }) : 'تاريخ المصدر غير متاح';
    const syncStamp = Number.isFinite(syncTimestamp) ? new Date(syncTimestamp).toLocaleString('ar-YE', { dateStyle: 'short', timeStyle: 'short' }) : 'وقت المزامنة غير متاح';
    $('exchangeUpdateLabel') && ($('exchangeUpdateLabel').textContent = status + ' · ' + (market?.name || 'السوق المحلي'));
    const localSourceNote = rows
      ? 'أسعار سوق محلية استرشادية · ' + (localMarketRates?.source || 'المصدر') + ' · آخر تحديث لدى المصدر: ' + sourceStamp + ' · آخر مزامنة للخادم: ' + syncStamp
      : 'لا توجد أسعار سوق حديثة موثقة. لا تُستخدم أي قيمة محفوظة قديمة.';
    const reference = rates?.referenceRates;
    const referenceNote = reference
      ? ' · مرجع دولي يومي من ' + reference.source + ' بتاريخ ' + reference.date + ' · 1 USD = ' + Number(reference.rates.eur).toLocaleString('en-US',{maximumFractionDigits:4}) + ' EUR / ' + Number(reference.rates.try).toLocaleString('en-US',{maximumFractionDigits:4}) + ' TRY · أسعار إرشادية غير لحظية.'
      : ' · لا تتوفر حالياً قراءة دولية موثقة لليورو والليرة التركية.';
    $('currencySourceNote') && ($('currencySourceNote').textContent = localSourceNote + referenceNote);
    convertCurrency();
  }
  async function refreshLocalMarketRates(refreshKey='') {
    return getLocalMarketRates(refreshKey);
  }
  function convertCurrency() {
    const amount = Number($('currencyAmount')?.value);
    const from = $('currencyFrom')?.value || 'YER';
    const to = $('currencyTo')?.value || 'SAR';
    const output = $('currencyResult');
    if (!output) return;
    const marketRates = selectedMarketRates();
    const allowed=['YER','SAR','USD','EUR','TRY'];
    const needsLocal=['YER','SAR'].includes(from)||['YER','SAR'].includes(to);
    if (!Number.isFinite(amount) || amount < 0 || !allowed.includes(from) || !allowed.includes(to) || (needsLocal&&!marketRates)) {
      output.textContent = '—';
      return;
    }
    let value = amount;
    if (from !== to) {
      if (!['EUR','TRY'].includes(from) && !['EUR','TRY'].includes(to)) {
        if (from === 'YER') value = amount / Number(marketRates[to].sell);
        else if (to === 'YER') value = amount * Number(marketRates[from].buy);
        else value = amount * Number(marketRates[from].buy) / Number(marketRates[to].sell);
      } else {
        const usdRates=rates?.usd||{};
        const toUsd=(amount,currency)=>{
          if(currency==='USD')return amount;
          if(currency==='EUR'||currency==='TRY'){
            const rate=Number(usdRates[currency.toLowerCase()]);
            return rate>0?amount/rate:NaN;
          }
          if(currency==='YER')return amount/Number(marketRates.USD.sell);
          if(currency==='SAR')return amount*Number(marketRates.SAR.buy)/Number(marketRates.USD.sell);
          return NaN;
        };
        const fromUsd=(usdAmount,currency)=>{
          if(currency==='USD')return usdAmount;
          if(currency==='EUR'||currency==='TRY'){
            const rate=Number(usdRates[currency.toLowerCase()]);
            return rate>0?usdAmount*rate:NaN;
          }
          if(currency==='YER')return usdAmount*Number(marketRates.USD.buy);
          if(currency==='SAR')return usdAmount*Number(marketRates.USD.buy)/Number(marketRates.SAR.sell);
          return NaN;
        };
        value=fromUsd(toUsd(amount,from),to);
      }
    }
    output.textContent = Number.isFinite(value) && value>=0
      ? value.toLocaleString('ar-YE', { maximumFractionDigits: 4 }) + ' ' + to
      : 'لا يتوفر سعر مرجعي لهذه العملة حالياً';
  }
  function drawFallbackChart(history) {
    const root = $('currencyChartFallback');
    if (!root) return;
    root.hidden = false;
    root.replaceChildren();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 640 190');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'مرجع تغير الصرف');
    const points = history.slice(-30).map((item, index) => {
      const x = 20 + index * (600 / Math.max(1, history.length - 1));
      const yVal = Number(item.yerPerUsd || 0);
      return { x, yVal };
    }).filter(item => item.yVal > 0);
    if (!points.length) {
      const label = document.createElement('text');
      label.setAttribute('x', '320'); label.setAttribute('y', '95'); label.setAttribute('text-anchor', 'middle');
      label.textContent = 'سيظهر الرسم بعد توفر سجل تاريخي موثق.';
      svg.append(label);
    } else {
      const vals = points.map(item => item.yVal), min = Math.min(...vals), max = Math.max(...vals), spread = max - min || 1;
      const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
      polyline.setAttribute('fill', 'none'); polyline.setAttribute('stroke', '#C59B3A'); polyline.setAttribute('stroke-width', '4'); polyline.setAttribute('stroke-linecap', 'round'); polyline.setAttribute('stroke-linejoin', 'round');
      polyline.setAttribute('points', points.map((p,i)=>p.x+','+(160-((p.yVal-min)/spread)*120)).join(' '));
      svg.append(polyline);
    }
    root.append(svg);
  }
  function renderChart() {
    const history = Array.isArray(rates?.history) ? rates.history.slice(-30) : [];
    const canvas = $('currencyHistoryChart');
    if (!canvas) return;
    const labels = history.map(item => item.date || '');
    const data = history.map(item => Number(item.yerPerUsd || 0));
    if (typeof window.Chart === 'function' && labels.length > 1) {
      $('currencyChartFallback') && ($('currencyChartFallback').hidden = true);
      if (chart) chart.destroy();
      chart = new window.Chart(canvas, {
        type: 'line',
        data: { labels, datasets: [{ label: 'ريال يمني لكل دولار (مرجع)', data, borderColor: '#C59B3A', backgroundColor: 'rgba(197,155,58,.14)', borderWidth: 2, tension: .25, fill: true, pointRadius: 2 }] },
        options: { responsive: true, maintainAspectRatio: false, animation: { duration: 350 }, plugins: { legend: { display: false } }, scales: { x: { ticks: { maxTicksLimit: 5, color: '#A6B3A9' }, grid: { display: false } }, y: { ticks: { color: '#A6B3A9' }, grid: { color: 'rgba(150,165,155,.14)' } } } }
      });
    } else drawFallbackChart(history);
  }
  function renderRates() {
    if (!rates) return;
    renderChart();
  }
  async function refreshRates() {
    const fresh = await getRates();
    if (fresh) {
      const old = loadCachedRates();
      if (!fresh.history?.length && old?.history?.length) fresh.history = old.history.slice();
      const rate = 1 / Number(fresh.yer.usd);
      const date = fresh.date || new Date().toISOString().slice(0,10);
      if (!fresh.history.some(item => item.date === date)) fresh.history.push({ date, yerPerUsd: rate });
      fresh.history = fresh.history.slice(-90);
      rates = fresh;
      localStorage.setItem(CACHE_RATES, JSON.stringify(fresh));
      renderRates();
      renderLocalMarketRates();
    } else {
      rates = loadCachedRates();
      renderRates();
      renderLocalMarketRates();
    }
  }
  function initRates() {
    rates = loadCachedRates();
    localMarketRates = loadCachedLocalMarketRates();
    renderRates();
    renderLocalMarketRates();
    refreshRates();
    refreshLocalMarketRates();
    ['currencyAmount','currencyFrom','currencyTo'].forEach(id => $(id)?.addEventListener('input', convertCurrency));
    document.querySelectorAll('[data-exchange-market]').forEach(button => button.addEventListener('click', () => {
      if (!['sanaa', 'aden'].includes(button.dataset.exchangeMarket)) return;
      activeMarket = button.dataset.exchangeMarket;
      renderLocalMarketRates();
    }));
    document.querySelectorAll('[data-currency-preset]').forEach(button => button.addEventListener('click', () => {
      const amount = $('currencyAmount');
      if (!amount) return;
      amount.value = String(Number(button.dataset.currencyPreset) || '');
      convertCurrency();
    }));
    $('currencySwapButton')?.addEventListener('click', () => {
      const from = $('currencyFrom'), to = $('currencyTo');
      const value = from.value; from.value = to.value; to.value = value; convertCurrency();
    });
    $('exchangeRefreshButton')?.addEventListener('click', () => {
      refreshRates();
      refreshLocalMarketRates();
    });
    window.addEventListener('hubaish:daily-rates-updated',event=>{
      void refreshLocalMarketRates(event.detail?.updatedAt||Date.now());
    });
  }
  function showBusinessCard(item) {
    if (!item || !item.id) return;
    const existing = $('lifeBusinessQrModal');
    existing?.remove();
    const overlay = document.createElement('div');
    overlay.id = 'lifeBusinessQrModal';
    overlay.className = 'life-tools-overlay';
    const dialog = document.createElement('section');
    dialog.className = 'life-tools-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'life-tool-close'; close.textContent = 'إغلاق';
    close.addEventListener('click', () => overlay.remove());
    const title = document.createElement('h2'); title.textContent = safeText(item.title || item.name || 'بطاقة من سوق حبيش', 180);
    const detail = document.createElement('p'); detail.textContent = [item.name,item.location,item.body].filter(Boolean).join(' · ');
    const qrBox = document.createElement('div'); qrBox.id = 'lifeBusinessQr'; qrBox.className = 'life-business-qr';
    const status = document.createElement('p'); status.className = 'small muted'; status.textContent = 'ينشئ التطبيق رمزاً يفتح بطاقة الإعلان في سوق حبيش.';
    const targetKind = ['job','candidate'].includes(item.type) ? 'work' : 'market';
    const link = location.origin + location.pathname + '#' + targetKind + '=' + encodeURIComponent(String(item.id));
    const actions = document.createElement('div'); actions.className = 'life-tool-actions';
    const save = document.createElement('button'); save.type='button'; save.className='life-tool-primary'; save.textContent='حفظ رمز QR';
    save.addEventListener('click', () => {
      const canvas = qrBox.querySelector('canvas');
      const image = qrBox.querySelector('img');
      const url = canvas?.toDataURL('image/png') || image?.src;
      if (!url) { status.textContent = 'تعذر حفظ رمز QR لأن المكتبة غير متاحة.'; return; }
      const a = document.createElement('a'); a.href=url; a.download='hubaish-business-card-qr.png'; a.click();
    });
    const whatsapp = document.createElement('a'); whatsapp.className='life-tool-secondary'; whatsapp.textContent='مشاركة عبر واتساب'; whatsapp.target='_blank'; whatsapp.rel='noopener noreferrer';
    whatsapp.href='https://wa.me/?text='+encodeURIComponent(title.textContent+'\n'+detail.textContent+'\n'+link);
    const copy = document.createElement('button'); copy.type='button'; copy.className='life-tool-secondary'; copy.textContent='نسخ رابط البطاقة';
    copy.addEventListener('click', async () => { try { await navigator.clipboard.writeText(link); status.textContent='تم نسخ رابط البطاقة.'; } catch { status.textContent=link; } });
    actions.append(save, whatsapp, copy);
    dialog.append(close,title,detail,qrBox,status,actions); overlay.append(dialog);
    overlay.addEventListener('click',event=>{if(event.target===overlay)overlay.remove()});
    document.body.append(overlay);
    if (typeof window.QRCode === 'function') new window.QRCode(qrBox,{text:link,width:220,height:220,colorDark:'#0B1F17',colorLight:'#FFFFFF',correctLevel:window.QRCode.CorrectLevel?.M||0});
    else status.textContent='مكتبة رمز QR غير متاحة حالياً. يمكنك نسخ رابط البطاقة ومشاركته.';
    close.focus();
  }
  async function reportRecord(type,id) {
    const targetType=String(type||'').trim(),targetId=String(id||'').trim();
    if(!targetType||!targetId)return;
    const heritageTarget=['landmark','library'].includes(targetType);
    const userTarget=targetType==='user';
    const dialog=document.createElement('dialog');
    dialog.className='community-report-dialog';
    dialog.dir=document.documentElement.dir==='ltr'?'ltr':'rtl';
    const panel=document.createElement('section');panel.className='community-report-panel';
    const heading=document.createElement('h2');heading.textContent=userTarget?'الإبلاغ عن مستخدم':heritageTarget?'إبلاغ أو طلب تصحيح':'الإبلاغ عن محتوى';
    const intro=document.createElement('p');intro.textContent=userTarget?'أرسل بلاغاً مستقلاً عن سلوك الحساب إلى فريق الإشراف. الحظر والإبلاغ إجراءان منفصلان.':heritageTarget?'اشرح التصحيح أو بلاغ حقوق الملكية، وأضف المصدر الصحيح عند توفره.':'اختر سبباً واضحاً يساعد فريق الإشراف على مراجعة المحتوى.';
    const form=document.createElement('form');form.className='community-report-form';
    const label=document.createElement('label');label.className='community-report-label';label.textContent='سبب البلاغ';
    const textarea=document.createElement('textarea');textarea.name='reason';textarea.required=true;textarea.minLength=4;textarea.maxLength=240;textarea.rows=4;textarea.placeholder=heritageTarget?'اكتب التصحيح المقترح أو مصدر المعلومة.':'صف المحتوى المخالف أو سبب الإبلاغ.';textarea.setAttribute('aria-label','سبب البلاغ');
    label.append(textarea);
    const consentLabel=document.createElement('label');consentLabel.className='community-report-consent';
    const consent=document.createElement('input');consent.type='checkbox';consent.required=true;
    const consentText=document.createElement('span');consentText.textContent='أؤكد أن البلاغ حقيقي ويخص المحتوى المحدد، وأوافق على إرساله للمراجعة.';
    consentLabel.append(consent,consentText);
    const status=document.createElement('p');status.className='community-report-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const actions=document.createElement('div');actions.className='community-report-actions';
    const close=document.createElement('button');close.type='button';close.className='community-report-cancel';close.textContent='إلغاء';
    const submit=document.createElement('button');submit.type='submit';submit.className='community-report-submit';submit.textContent='إرسال للمراجعة';
    actions.append(close,submit);form.append(label,consentLabel,status,actions);panel.append(heading,intro,form);dialog.append(panel);
    const remove=()=>dialog.remove();dialog.addEventListener('close',remove,{once:true});close.addEventListener('click',()=>dialog.close());
    document.body.append(dialog);dialog.showModal();textarea.focus();
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      const reason=safeText(textarea.value,240);
      if(reason.length<4||!consent.checked){status.textContent='اكتب سبباً لا يقل عن 4 أحرف وأكد صحة البلاغ.';return;}
      submit.disabled=true;submit.textContent='يجري إرسال البلاغ…';status.textContent='يتم إرسال البلاغ إلى قائمة مراجعة المشرفين.';
      try{
        const request={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({targetType,targetId,reason})};
        if(userTarget){
          const account=window.HubaishAccount;
          if(!account?.requireLogin?.()||!account.fetchWithSession)throw new Error('سجّل الدخول قبل الإبلاغ عن مستخدم.');
          await account.fetchWithSession(DATA_WORKER+'/api/community-reports',request,10000);
        }
        else if(window.HubaishApi?.fetchJSON)await window.HubaishApi.fetchJSON('/api/community-reports',request,10000);
        else{
          const response=await fetch(DATA_WORKER+'/api/community-reports',request);
          const payload=await response.json().catch(()=>({}));
          if(!response.ok)throw new Error(payload.error||'تعذر إرسال البلاغ.');
        }
        status.textContent='تم استلام البلاغ وإرساله إلى مراجعة المشرفين.';
        submit.textContent='تم الإرسال';close.textContent='إغلاق';close.focus();
      }catch(error){status.textContent=error.message||'تعذر إرسال البلاغ الآن. حاول مرة أخرى.';submit.disabled=false;submit.textContent='إرسال للمراجعة';}
    });
  }
  function handleDeepLink() {
    const hash = String(location.hash || '');
    const market = hash.match(/^#market=(.+)$/);
    const work = hash.match(/^#work=(.+)$/);
    if (market) {
      const id = decodeURIComponent(market[1]);
      const tryOpen = () => window.HubaishMarket?.openItem?.(id);
      if (!tryOpen()) window.setTimeout(tryOpen, 1400);
      return;
    }
    if (work) {
      const id = decodeURIComponent(work[1]);
      const tryOpen = () => {
        const card = Array.from(document.querySelectorAll('#jobListings [data-business-id],#jobSeekers [data-business-id]')).find(node => node.dataset.businessId === id);
        if (!card) return false;
        document.querySelector('.nav-btn[data-tab="services"]')?.click();
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.classList.add('market-card-highlight');
        return true;
      };
      if (!tryOpen()) window.setTimeout(tryOpen, 1400);
    }
  }
  async function initCommodityHistory() {
    const status=$('commodityPriceStatus'),canvas=$('commodityHistoryChart');
    if(!canvas)return;
    try{
      const payload=window.HubaishApi?.fetchJSON
        ? await window.HubaishApi.fetchJSON(DATA_WORKER + '/api/daily-rates',{cache:'no-store'},5000)
        : await fetch(DATA_WORKER + '/api/daily-rates',{cache:'no-store'}).then(async response=>{if(!response.ok)throw new Error('HTTP '+response.status);return response.json();});
      const items=Array.isArray(payload.rates)?payload.rates.filter(row=>['fuel','gas','grain','commodity','metal','gold'].includes(row.type)):[];
      const goldTerms=items.filter(row=>Number.isFinite(Number(row.value))&&Number(row.value)>0&&String(row.source||'').trim()&&/(?:gold|ذهب)/i.test(String(row.name||row.code||'')));
      const goldPurity={24:/(?:24\s?(?:k|قيراط|عيار)|عيار\s?24)/i,21:/(?:21\s?(?:k|قيراط|عيار)|عيار\s?21)/i,18:/(?:18\s?(?:k|قيراط|عيار)|عيار\s?18)/i};
      [24,21,18].forEach(purity=>{
        const row=goldTerms.find(item=>goldPurity[purity].test(String(item.name||'')+' '+String(item.code||'')));
        const value=$('gold'+purity+'Price'),source=$('gold'+purity+'Source');
        if(!row||!value||!source)return;
        value.textContent=Number(row.value).toLocaleString('ar-YE',{maximumFractionDigits:2})+' '+String(row.unit||'');
        source.textContent=String(row.source)+' · '+String(row.updatedAt||'تاريخ التحديث غير متاح').slice(0,16);
      });
      if(!items.length){
        if(status)status.textContent='لا توجد أسعار سلع موثقة بعد. يضيف المشرف السعر مع الوحدة والمصدر وتاريخ التحديث.';
        if($('commodityChartFallback')){$('commodityChartFallback').hidden=false;$('commodityChartFallback').textContent='لا توجد سلسلة أسعار منشورة حتى الآن.';}
        return;
      }
      const series=items.map(row=>({...row,history:Array.isArray(row.history)&&row.history.length?row.history:[{date:String(row.updatedAt||'').slice(0,10),value:row.value}]}));
      const labels=Array.from(new Set(series.flatMap(row=>row.history.map(point=>point.date).filter(Boolean)))).sort().slice(-30);
      if(status)status.textContent=items.map(row=>row.name+': '+Number(row.value).toLocaleString('ar-YE')+' '+row.unit+' · '+row.source).join(' | ');
      if(typeof window.Chart!=='function'||!labels.length){if($('commodityChartFallback')){$('commodityChartFallback').hidden=false;$('commodityChartFallback').textContent='السجل متاح نصياً؛ الرسم غير متاح على هذا الجهاز.';}return;}
      if(window.HubaishCommodityChart)window.HubaishCommodityChart.destroy();
      window.HubaishCommodityChart=new window.Chart(canvas,{type:'line',data:{labels,datasets:series.slice(0,6).map(row=>({label:row.name+' ('+row.unit+')',data:labels.map(date=>row.history.find(point=>point.date===date)?.value??null),tension:.25,spanGaps:false}))},options:{responsive:true,maintainAspectRatio:false,animation:{duration:300},plugins:{legend:{display:true,labels:{color:'#9cac9f',font:{size:9}}}},scales:{x:{ticks:{maxTicksLimit:5,color:'#9cac9f'},grid:{display:false}},y:{ticks:{color:'#9cac9f'},grid:{color:'rgba(150,165,155,.14)'}}}}});
    }catch{if(status)status.textContent='تعذر تحميل أسعار السلع. لا تُعرض بيانات غير موثقة.';}
  }
  const weatherDescriptions={0:'سماء صافية',1:'غالباً صافٍ',2:'غائم جزئياً',3:'غائم',45:'ضباب',48:'ضباب متجمد',51:'رذاذ خفيف',53:'رذاذ متوسط',55:'رذاذ كثيف',61:'مطر خفيف',63:'مطر متوسط',65:'مطر غزير',71:'ثلوج خفيفة',73:'ثلوج متوسطة',75:'ثلوج كثيفة',80:'زخات مطر خفيفة',81:'زخات مطر',82:'زخات غزيرة',95:'عاصفة رعدية',96:'عاصفة رعدية وبَرَد',99:'عاصفة رعدية وبَرَد كثيف'};
  const weatherDescriptionsEn={0:'Clear sky',1:'Mainly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Freezing fog',51:'Light drizzle',53:'Moderate drizzle',55:'Dense drizzle',61:'Slight rain',63:'Moderate rain',65:'Heavy rain',71:'Slight snow',73:'Moderate snow',75:'Heavy snow',80:'Slight rain showers',81:'Rain showers',82:'Violent rain showers',95:'Thunderstorm',96:'Thunderstorm with hail',99:'Severe thunderstorm with hail'};
  const weatherEnglish=()=>/^en(?:-|$)/i.test(document.documentElement.lang||'');
  const CACHE_WEATHER = 'hubaish.weather.open-meteo.v1';
  function renderWeatherSnapshot(payload, cached = false) {
    if (!payload?.current || !payload?.daily) return false;
    const time = value => {
      if (!value) return '—';
      const raw = String(value);
      const marker = raw.indexOf('T');
      const wallClock = marker >= 0 ? raw.slice(marker + 1, marker + 6) : '';
      const zoneMarker = raw.slice(-6, -5);
      const hasExplicitTimezone = raw.endsWith('Z') || zoneMarker === '+' || zoneMarker === '-';
      // Open-Meteo timestamps without an offset already represent Yemen local time.
      // Keep their wall-clock value so devices in other timezones do not shift sunrise.
      if (wallClock.length === 5 && wallClock[2] === ':' && !hasExplicitTimezone) return wallClock;
      const parsed = new Date(raw);
      return Number.isFinite(parsed.getTime()) ? parsed.toLocaleTimeString(weatherEnglish()?'en-MY':'ar-YE', { timeZone: 'Asia/Aden', hour: '2-digit', minute: '2-digit' }) : raw.slice(11, 16);
    };
    $('weatherTemperature') && ($('weatherTemperature').textContent = Math.round(Number(payload.current.temperature_2m)) + '°');
    $('weatherDescription') && ($('weatherDescription').textContent = weatherEnglish()?(weatherDescriptionsEn[Number(payload.current.weather_code)]||'Variable conditions'):(weatherDescriptions[Number(payload.current.weather_code)]||'حالة جوية متغيرة'));
    const sourceTime = payload.current.time || payload.updatedAt || '';
    const updated = sourceTime ? time(sourceTime) : (weatherEnglish()?'Source time unavailable':'وقت المصدر غير متاح');
    $('weatherUpdatedAt') && ($('weatherUpdatedAt').textContent = weatherEnglish()?'Last updated '+updated+(cached||payload.sourceStatus==='stale_cache'?' · Cached copy':''):'آخر تحديث '+updated+(cached||payload.sourceStatus==='stale_cache'?' · نسخة محفوظة':''));
    const setWeatherMetric = (id, label, value, unit) => {
      const target = $(id);
      if (!target) return;
      const labelNode = document.createElement('span');
      labelNode.className = 'weather-metric-label';
      labelNode.textContent = label;
      const valueNode = document.createElement('bdi');
      valueNode.className = 'weather-value-bidi';
      valueNode.setAttribute('dir', 'ltr');
      valueNode.textContent = String(value ?? '—') + unit;
      target.replaceChildren(labelNode, document.createTextNode(' '), valueNode);
    };
    setWeatherMetric('weatherHigh', weatherEnglish()?'High':'العظمى', Math.round(Number(payload.daily.temperature_2m_max?.[0] ?? 0)), '°');
    setWeatherMetric('weatherLow', weatherEnglish()?'Low':'الصغرى', Math.round(Number(payload.daily.temperature_2m_min?.[0] ?? 0)), '°');
    setWeatherMetric('weatherRainChance', weatherEnglish()?'Rain chance':'احتمال المطر', payload.daily.precipitation_probability_max?.[0] ?? '—', '%');
    setWeatherMetric('weatherHumidity', weatherEnglish()?'Humidity':'الرطوبة', payload.current.relative_humidity_2m ?? '—', '%');
    $('weatherSunrise') && ($('weatherSunrise').textContent = (weatherEnglish()?'Sunrise ':'الشروق ') + time(payload.daily.sunrise?.[0]));
    $('weatherSunset') && ($('weatherSunset').textContent = (weatherEnglish()?'Sunset ':'الغروب ') + time(payload.daily.sunset?.[0]));
    return true;
  }
  async function initWeather() {
    let cached = null;
    try {
      cached = JSON.parse(localStorage.getItem(CACHE_WEATHER) || 'null');
      if (cached) renderWeatherSnapshot(cached, true);
    } catch {}
    try {
      const payload = window.HubaishApi?.fetchJSON
        ? await window.HubaishApi.fetchJSON(DATA_WORKER + '/api/weather', { cache: 'no-store' }, 5000)
        : await fetch(DATA_WORKER + '/api/weather', { cache: 'no-store' }).then(async response => {
            if (!response.ok) throw new Error('HTTP ' + response.status);
            return response.json();
          });
      if (!renderWeatherSnapshot(payload)) throw new Error('Weather snapshot is incomplete');
      localStorage.setItem(CACHE_WEATHER, JSON.stringify(payload));
    } catch {
      if (!cached || !renderWeatherSnapshot(cached, true)) {
        $('weatherDescription') && ($('weatherDescription').textContent = weatherEnglish()?'No cached weather reading yet':'لا توجد قراءة طقس محفوظة بعد');
        $('weatherUpdatedAt') && ($('weatherUpdatedAt').textContent = weatherEnglish()?'Waiting for the first scheduled update':'بانتظار أول تحديث مجدول');
      }
    }
  }
  async function initPrayerReference(){
    const list=$('prayerReferenceList');if(!list)return;
    try{
      const payload=window.HubaishApi?.fetchJSON
        ? await window.HubaishApi.fetchJSON(DATA_WORKER + '/api/prayer-times',{cache:'no-store'},5000)
        : await fetch(DATA_WORKER + '/api/prayer-times',{cache:'no-store'}).then(async response=>{if(!response.ok)throw new Error('HTTP '+response.status);return response.json();});
      if(!payload.timings){$('prayerReferenceStatus')&&($('prayerReferenceStatus').textContent='لا توجد نسخة مخزنة من مرجع المواقيت حتى الآن. تبقى المواقيت التقريبية في البطاقة الأساسية.');return;}
      list.replaceChildren();
      [['Fajr','الفجر'],['Dhuhr','الظهر'],['Asr','العصر'],['Maghrib','المغرب'],['Isha','العشاء']].forEach(([key,label])=>{
        const item=document.createElement('div');item.className='prayer-reference-item';
        const name=document.createElement('span');name.textContent=label;
        const time=document.createElement('strong');time.textContent=String(payload.timings[key]||'—').split(' ')[0];
        item.append(name,time);list.append(item);
      });
      $('prayerReferenceStatus')&&($('prayerReferenceStatus').textContent='مرجع محفوظ · '+payload.date+' · '+(payload.calculationMethodName||'طريقة الحساب غير محددة')+(payload.sourceStatus==='stale_cache'?' · النسخة قديمة':'')+' · قد يختلف عن تقويم المسجد المحلي.');
    }catch{$('prayerReferenceStatus')&&($('prayerReferenceStatus').textContent='مرجع المواقيت اليومية مؤجل حتى اعتماد مصدر موثق. تبقى المواقيت التقريبية في البطاقة الأساسية.');}
  }

  function init() {
    initCompass();
    initRates();
    initSearch();
    initWeather();
    initPrayerReference();
    initCommodityHistory();
    $('openServiceContribution')?.addEventListener('click', () => {
      if (!document.querySelector('#view-services.active')) {
        document.querySelector('.nav-btn[data-tab="services"]')?.click();
      }
      window.setTimeout(() => {
        const form = $('serviceContributionForm');
        // The UX drawer owns focus and scrolling after it moves this form.
        // Do not let the legacy page-level helper steal focus from the drawer.
        if (form?.closest('dialog.ux-drawer[open]')) return;
        form?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        $('serviceName')?.focus({ preventScroll: true });
      }, 250);
    });
    handleDeepLink();
    window.addEventListener('hashchange', handleDeepLink);
    if (typeof window.GLightbox === 'function') {
      window.addEventListener('hubaish:galleryready', () => {
        try { glightboxInstance?.destroy(); glightboxInstance = window.GLightbox({ selector: '#heritageGalleryGrid a[data-glightbox]', touchNavigation: true, loop: true }); } catch {}
      });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
  window.HubaishLifeTools = { normalizeArabic, search, refreshSearch: buildSearchIndex, refreshRates, refreshLocalMarketRates, showBusinessCard, reportRecord, toggleExternalFavorite, renderExternalFavorites, qiblaBearing: QIBLA };
})();
