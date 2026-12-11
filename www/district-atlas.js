'use strict';

(() => {
  const ROOT_ID = 'districtAtlas';
  const DATA_URL = './data/district-profile.json';
  const CATEGORY_LABELS = {
    overview: 'نظرة عامة',
    heritage: 'المعالم والتراث',
    health: 'الصحة',
    education: 'التعليم',
    roads: 'الطرق',
    water: 'المياه',
    agriculture: 'الزراعة',
    administration: 'الإدارة والمجتمع',
    sources: 'المصادر'
  };
  const CATEGORY_ICONS = {
    heritage: '⌂',
    health: '+',
    education: '▤',
    roads: '↗',
    water: '◌',
    agriculture: '⌁',
    administration: '▦'
  };

  const root = document.getElementById(ROOT_ID);
  if (!root) return;

  const panel = root.querySelector('#districtAtlasPanel');
  const search = root.querySelector('#districtAtlasSearch');
  const status = root.querySelector('#districtAtlasStatus');
  const tabButtons = [...root.querySelectorAll('[data-atlas-tab]')];
  const numberFormat = new Intl.NumberFormat('ar-YE');
  let data = null;
  let activeTab = 'overview';
  let query = '';
  let loading = false;

  const safe = value => String(value ?? '').trim();
  const create = (tag, className = '', value = '') => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined && value !== null) node.textContent = String(value);
    return node;
  };
  const normalize = value => safe(value)
    .toLocaleLowerCase('ar')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[ًٌٍَُِّْـٰ]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  function setStatus(message, kind = 'info') {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = kind;
  }

  function renderLoading() {
    if (!panel) return;
    panel.replaceChildren();
    const loadingCard = create('div', 'ha-loading');
    const spinner = create('span', 'ha-spinner');
    spinner.setAttribute('aria-hidden', 'true');
    const copy = create('p', '', 'يجري تحميل ملف المديرية من النسخة المحلية...');
    copy.setAttribute('role', 'status');
    loadingCard.append(spinner, copy);
    panel.append(loadingCard);
  }

  function renderError(message) {
    if (!panel) return;
    panel.replaceChildren();
    const box = create('section', 'ha-error');
    box.append(
      create('strong', '', 'تعذر تحميل ملف حبيش'),
      create('p', '', message || 'قد تكون البيانات غير متاحة مؤقتاً. تحقق من الاتصال ثم أعد المحاولة.')
    );
    const retry = create('button', 'ha-retry', 'إعادة المحاولة');
    retry.type = 'button';
    retry.addEventListener('click', load);
    box.append(retry);
    panel.append(box);
    setStatus('تعذر تحميل البيانات', 'error');
  }

  function getSource(sourceId) {
    return (data?.sources || []).find(source => source.id === sourceId) || null;
  }

  function isSafeHttpUrl(value) {
    try {
      const parsed = new URL(String(value || ''));
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch {
      return false;
    }
  }

  function createSourceDetails(sourceId) {
    const source = getSource(sourceId);
    const details = create('details', 'ha-source-details');
    details.append(create('summary', '', 'المصدر وطريقة التحقق'));
    if (!source) {
      details.append(create('p', 'ha-source-missing', 'بيانات المصدر غير متاحة في هذه النسخة.'));
      return details;
    }
    const metadata = create('div', 'ha-source-meta');
    metadata.append(
      create('strong', '', source.title),
      create('span', '', [source.organization, source.date, source.type].filter(Boolean).join(' · '))
    );
    details.append(metadata);
    if (isSafeHttpUrl(source.url)) {
      const anchor = create('a', 'ha-source-link', 'فتح المصدر الأصلي');
      anchor.href = source.url;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      anchor.referrerPolicy = 'no-referrer';
      details.append(anchor);
    }
    return details;
  }

  function createRecordCard(record) {
    const card = create('article', 'ha-record-card');
    card.dataset.recordId = safe(record.id);
    card.dataset.category = safe(record.category);

    const top = create('div', 'ha-record-top');
    const icon = create('span', 'ha-record-icon', CATEGORY_ICONS[record.category] || '•');
    icon.setAttribute('aria-hidden', 'true');
    const meta = create('div', 'ha-record-meta');
    meta.append(
      create('span', 'ha-category-label', CATEGORY_LABELS[record.category] || 'سجل محلي'),
      create('span', 'ha-record-date', safe(record.period || record.publishedAt))
    );
    top.append(icon, meta);

    const title = create('h4', 'ha-record-title', record.title);
    const location = create('p', 'ha-record-location', record.location || 'الموقع التفصيلي غير محدد في المصدر');
    const description = create('p', 'ha-record-summary', record.summary);
    const state = create('span', 'ha-evidence ha-evidence-' + (record.statusType || 'caution'), record.status || 'قيد المراجعة');

    card.append(top, title, location, description, state);

    if (record.limitation) {
      card.append(create('p', 'ha-record-caveat', record.limitation));
    }
    card.append(createSourceDetails(record.sourceId));
    return card;
  }

  function renderStats() {
    const wrap = create('div', 'ha-stat-grid');
    (data.statistics || []).forEach(stat => {
      const tile = create('article', 'ha-stat-card');
      tile.append(
        create('strong', 'ha-stat-value', stat.value),
        create('span', 'ha-stat-unit', stat.unit),
        create('span', 'ha-stat-label', stat.label),
        create('small', 'ha-stat-period', stat.period),
        create('small', 'ha-stat-evidence', stat.evidence)
      );
      if (stat.note) tile.append(create('p', 'ha-stat-note', stat.note));
      tile.append(createSourceDetails(stat.sourceId));
      wrap.append(tile);
    });
    return wrap;
  }

  function renderSubDistricts() {
    const section = create('section', 'ha-subdistrict-section');
    const header = create('div', 'ha-section-head');
    header.append(
      create('div', 'ha-section-kicker', 'الفهرس الإداري المرجعي'),
      create('h4', '', 'أسماء العزل الـ22')
    );
    const note = create('p', 'ha-section-note', 'هذه قائمة مرجعية واردة في بيانات المشروع. لم نعثر على قرار إداري حديث منشور يحسم الاسم والتهجئة والحدود لكل عزلة؛ لذلك لا نقدمها كقائمة مصدقة.');
    const chips = create('div', 'ha-subdistrict-chips');
    const subDistrictNames = Array.isArray(data?.subDistricts) ? Array.from(data.subDistricts) : [];
    chips.dataset.sourceCount = String(subDistrictNames.length);
    chips.dataset.profileVersion = safe(data?.profileVersion || data?.updatedAt || '');
    const chipFragment = document.createDocumentFragment();
    const chipNodes = subDistrictNames.map((name, index) => {
      const chip = document.createElement('span');
      chip.className = 'ha-subdistrict-chip';
      const number = document.createElement('b');
      number.textContent = numberFormat.format(index + 1);
      const label = document.createElement('span');
      label.textContent = safe(name);
      chip.append(number, label);
      return chip;
    });
    chipFragment.append(...chipNodes);
    chips.replaceChildren(chipFragment);
    chips.dataset.renderedCount = String(chips.childElementCount);
    section.append(header, note, chips);
    return section;
  }

  function renderOverview() {
    const fragment = document.createDocumentFragment();
    const intro = create('section', 'ha-intro-panel');
    intro.append(
      create('span', 'ha-intro-eyebrow', 'HUBAISH DISTRICT · FACTBOOK'),
      create('h3', '', 'مديرية حبيش في بيانات موثقة'),
      create('p', '', 'ملف واحد يجمع أرقام المديرية ومراجعها التاريخية والمشاريع التي نُشرت عنها أخبار مؤرخة. كل معلومة مرتبطة بمصدر وحدود تحققها.')
    );
    fragment.append(intro, renderStats());

    const geography = create('section', 'ha-geography-panel');
    const geoHead = create('div', 'ha-section-head');
    geoHead.append(create('div', 'ha-section-kicker', 'الموقع الإداري'), create('h4', '', data.geography.administrativeCenter + ' · ' + data.geography.governorate));
    geography.append(geoHead);
    const geoGrid = create('div', 'ha-geography-grid');
    geoGrid.append(
      create('div', 'ha-geography-item', 'الدولة: ' + data.geography.country),
      create('div', 'ha-geography-item', 'المركز الإداري: ' + data.geography.administrativeCenter),
      create('div', 'ha-geography-item', 'المحافظة: ' + data.geography.governorate)
    );
    geography.append(geoGrid, create('p', 'ha-caution-note', data.geography.note), create('p', 'ha-caution-note', data.geography.boundaryNote));
    fragment.append(geography, renderSubDistricts());

    const limits = create('section', 'ha-limits-panel');
    limits.append(
      create('div', 'ha-section-kicker', 'حدود ما نعرفه'),
      create('h4', '', 'ما لا ندّعي معرفته'),
      create('p', '', 'لم نضع أسماء محلات أو أرقام هواتف أو ساعات عمل أو حالات تشغيل لمرافق لا تثبتها المصادر المنشورة. هذه البيانات لا تصبح مؤكدة لمجرد ظهور اسم في خريطة عامة أو خبر قديم.')
    );
    const list = create('ul', 'ha-limit-list');
    (data.unknowns || []).slice(0, 4).forEach(item => list.append(create('li', '', item)));
    limits.append(list);
    fragment.append(limits);

    const latest = [...(data.records || [])]
      .filter(record => record.publishedAt && /^\d{4}-\d{2}-\d{2}$/.test(record.publishedAt))
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
      .slice(0, 3);
    if (latest.length) {
      const latestSection = create('section', 'ha-latest-section');
      latestSection.append(create('div', 'ha-section-kicker', 'آخر المشاريع المنشورة'), create('h4', '', 'ماذا حدث في حبيش؟'));
      const cards = create('div', 'ha-record-grid');
      latest.forEach(record => cards.append(createRecordCard(record)));
      latestSection.append(cards);
      fragment.append(latestSection);
    }
    return fragment;
  }

  function renderRecordList(records) {
    const grid = create('div', 'ha-record-grid');
    if (!records.length) {
      const empty = create('div', 'ha-empty');
      empty.append(
        create('span', 'ha-empty-mark', '⌕'),
        create('strong', '', 'لا توجد نتائج مطابقة'),
        create('p', '', 'جرّب كلمة أقصر أو اختر تصنيفاً آخر. لن نعرض سجلات غير موجودة لمجرد ملء الصفحة.')
      );
      grid.append(empty);
      return grid;
    }
    records.forEach(record => grid.append(createRecordCard(record)));
    return grid;
  }

  function renderSourceList() {
    const grid = create('div', 'ha-source-grid');
    (data.sources || []).forEach(source => {
      const card = create('article', 'ha-source-card');
      card.append(
        create('span', 'ha-source-type', source.type),
        create('h4', '', source.title),
        create('p', '', [source.organization, source.date].filter(Boolean).join(' · '))
      );
      if (isSafeHttpUrl(source.url)) {
        const anchor = create('a', 'ha-source-link', 'فتح المرجع');
        anchor.href = source.url;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.referrerPolicy = 'no-referrer';
        card.append(anchor);
      }
      grid.append(card);
    });
    return grid;
  }

  function matchingRecords(records, searchText) {
    if (!searchText) return records;
    const term = normalize(searchText);
    return records.filter(record => normalize([
      record.title, record.location, record.period, record.status,
      record.summary, record.limitation, CATEGORY_LABELS[record.category]
    ].filter(Boolean).join(' ')).includes(term));
  }

  function render() {
    if (!panel || !data) return;
    panel.replaceChildren();

    if (query) {
      const results = matchingRecords(data.records || [], query);
      const section = create('section', 'ha-search-results');
      section.append(
        create('div', 'ha-section-kicker', 'نتائج البحث في قاعدة المديرية'),
        create('h4', '', numberFormat.format(results.length) + ' نتيجة')
      );
      section.append(renderRecordList(results));
      panel.append(section);
      setStatus('البحث في ' + numberFormat.format(data.records.length) + ' سجلاً موثق المصدر', 'ready');
      return;
    }

    if (activeTab === 'overview') {
      panel.append(renderOverview());
      setStatus('آخر مراجعة للبيانات: ' + data.updatedAt, 'ready');
      return;
    }

    if (activeTab === 'sources') {
      panel.append(renderSourceList());
      setStatus(numberFormat.format((data.sources || []).length) + ' مرجعاً مرتبطاً بالسجلات', 'ready');
      return;
    }

    const records = (data.records || []).filter(record => record.category === activeTab);
    const heading = create('section', 'ha-record-section');
    heading.append(
      create('div', 'ha-section-kicker', CATEGORY_LABELS[activeTab] || 'سجلات المديرية'),
      create('h4', '', numberFormat.format(records.length) + ' سجلاً'),
      create('p', 'ha-section-note', 'تاريخ الخبر أو المرجع يوضح متى نُشرت المعلومة، ولا يعني أن الخدمة أو المشروع ما زال بالحالة نفسها اليوم.')
    );
    heading.append(renderRecordList(records));
    panel.append(heading);
    setStatus(numberFormat.format(records.length) + ' سجلاً في هذا القسم', 'ready');
  }

  function setActiveTab(tab) {
    if (!Object.prototype.hasOwnProperty.call(CATEGORY_LABELS, tab)) return;
    activeTab = tab;
    tabButtons.forEach(button => {
      const selected = button.dataset.atlasTab === tab;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    if (search) search.value = '';
    query = '';
    render();
  }

  async function load() {
    if (loading || !panel) return;
    loading = true;
    renderLoading();
    setStatus('تحميل قاعدة حبيش...', 'loading');
    try {
      const response = await fetch(DATA_URL, {
        cache: 'no-store',
        headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' }
      });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const payload = await response.json();
      if (payload.schemaVersion !== 1 || !Array.isArray(payload.records) || !Array.isArray(payload.statistics) || !Array.isArray(payload.sources)) {
        throw new Error('بنية ملف البيانات غير متوقعة.');
      }
      data = payload;
      render();
    } catch (error) {
      renderError('تعذر قراءة ملف البيانات. ' + safe(error?.message));
    } finally {
      loading = false;
    }
  }

  tabButtons.forEach(button => button.addEventListener('click', () => setActiveTab(button.dataset.atlasTab)));
  if (search) {
    search.addEventListener('input', () => {
      query = safe(search.value);
      render();
    });
    search.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        search.value = '';
        query = '';
        render();
      }
    });
  }

  const homeButton = document.getElementById('openDistrictAtlasHome');
  if (homeButton) {
    homeButton.addEventListener('click', () => {
      window.HubaishNavigateToTab?.('heritage');
      window.HubaishSetHeritagePane?.('districts');
      window.setTimeout(() => root.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load, { once: true });
  } else {
    load();
  }
})();
