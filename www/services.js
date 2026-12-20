'use strict';

(() => {
  const ROOT_ID = 'hubaishServicesPanel';
  const WORKER_URL = 'https://hubaish-cms.baraagpt6.workers.dev';
  const DATA_URL = './data/services.json';
  const BOUNDARY_URL = './data/hubaish-boundaries.geojson';
  const CATEGORIES = {
    health: 'الصحة',
    education: 'التعليم',
    food: 'الطعام',
    shopping: 'التسوق',
    maintenance: 'الصيانة',
    transport: 'النقل',
    agriculture_water: 'الزراعة والمياه',
    finance: 'المال',
    public_services: 'الخدمات العامة'
  };
  const EVIDENCE = {
    official_data: 'موثق من جهة رسمية',
    historical_ref: 'مرجع تاريخي',
    dated_project: 'مشروع مؤرخ',
    public_map: 'بيانات خرائط مفتوحة',
    unverified: 'غير متحقق'
  };
  const root = document.getElementById(ROOT_ID);
  if (!root) return;
  const filters = root.querySelector('#serviceCategoryFilters');
  const list = root.querySelector('#hubaishServicesList');
  const status = root.querySelector('#hubaishServicesStatus');
  const search = root.querySelector('#hubaishServicesSearch');
  const districtFilter = root.querySelector('#serviceDistrictFilter');
  const villageReset = root.querySelector('#serviceVillageReset');
  const form = root.querySelector('#serviceContributionForm');
  const formStatus = root.querySelector('#serviceContributionStatus');
  const mapHost = root.querySelector('#hubaishServicesMap');
  const submit = form?.querySelector('button[type="submit"]');
  let seed = { categories: [], evidenceTiers: [], services: [] };
  let approved = [];
  let activeCategory = 'all';
  let selectedDistrict = 'all';
  let selectedVillageFilter = '';
  let query = '';
  let loading = false;

  const safeText = (value, max) => String(value == null ? '' : value)
    .replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, max || 500);
  const create = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = String(value);
    return node;
  };
  const normalize = value => safeText(value, 500).toLocaleLowerCase('ar')
    .normalize('NFKD').replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
    .replace(/\u0640/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  function populateDistrictFilter() {
    if (!districtFilter || districtFilter.dataset.ready === 'true') return;
    const names = (window.HubaishCatalog?.districts || []).map(item => Array.isArray(item) ? item[0] : item).filter(Boolean);
    names.forEach(name => {
      const option = document.createElement('option');
      option.value = name;
      option.textContent = name;
      districtFilter.append(option);
    });
    districtFilter.dataset.ready = 'true';
  }
  const validHttps = value => {
    try {
      const url = new URL(String(value || ''));
      return url.protocol === 'https:' && !url.username && !url.password;
    } catch {
      return false;
    }
  };
  const setStatus = (message, kind) => {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = kind || 'info';
  };
  const setFormStatus = (message, kind) => {
    if (!formStatus) return;
    formStatus.textContent = message;
    formStatus.dataset.state = kind || 'info';
  };

  function setFieldError(fieldId, message) {
    const control = form?.querySelector('#' + fieldId);
    if (!control) return;
    const wrapper = control.closest('.service-field, .service-consent') || control.parentElement;
    if (!wrapper) return;
    let error = wrapper.querySelector('[data-service-error-for="' + fieldId + '"]');
    if (!error) {
      error = create('p', 'service-field-error');
      error.dataset.serviceErrorFor = fieldId;
      error.id = fieldId + 'Error';
      error.setAttribute('role', 'alert');
      wrapper.append(error);
    }
    error.textContent = message;
    control.setAttribute('aria-invalid', 'true');
    const describedBy = new Set((control.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    describedBy.add(error.id);
    control.setAttribute('aria-describedby', [...describedBy].join(' '));
  }

  function clearFieldError(fieldId) {
    const control = form?.querySelector('#' + fieldId);
    if (!control) return;
    const errorId = fieldId + 'Error';
    form.querySelector('[data-service-error-for="' + fieldId + '"]')?.remove();
    control.removeAttribute('aria-invalid');
    const remaining = (control.getAttribute('aria-describedby') || '')
      .split(/\s+/).filter(token => token && token !== errorId);
    if (remaining.length) control.setAttribute('aria-describedby', remaining.join(' '));
    else control.removeAttribute('aria-describedby');
  }

  function clearAllFieldErrors() {
    if (!form) return;
    const fieldIds = [...form.querySelectorAll('[data-service-error-for]')]
      .map(node => safeText(node.dataset.serviceErrorFor, 80));
    fieldIds.forEach(clearFieldError);
  }

  function deduplicateServices(items) {
    const seenIds = new Set();
    const seenKeys = new Set();
    const output = [];
    for (const item of Array.isArray(items) ? items : []) {
      if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
      const id = safeText(item.id, 100);
      const key = safeText(item.id || item.title, 180);
      if (!id || seenIds.has(id) || (key && seenKeys.has(key))) continue;
      seenIds.add(id);
      if (key) seenKeys.add(key);
      output.push(item);
    }
    return output;
  }

  function renderFilters() {
    if (!filters) return;
    filters.replaceChildren();
    const all = create('button', 'service-filter is-active', 'كل الخدمات');
    all.type = 'button';
    all.dataset.category = 'all';
    all.setAttribute('aria-pressed', String(activeCategory === 'all'));
    filters.append(all);
    (seed.categories || []).forEach(category => {
      const button = create('button', 'service-filter', category.label);
      button.type = 'button';
      button.dataset.category = category.id;
      button.setAttribute('aria-pressed', String(activeCategory === category.id));
      button.classList.toggle('is-active', activeCategory === category.id);
      filters.append(button);
    });
  }

  function createServiceCard(item) {
    const card = create('article', 'service-card');
    card.dataset.serviceId = safeText(item.id, 100);
    if(item.ownerId)card.dataset.ownerUserId=String(item.ownerId);
    const head = create('div', 'service-card-head');
    const category = create('span', 'service-category', CATEGORIES[item.serviceCategory] || 'خدمة محلية');
    const evidence = create('span', 'service-evidence service-evidence-' + (EVIDENCE[item.evidenceTier] ? item.evidenceTier : 'unverified'), EVIDENCE[item.evidenceTier] || EVIDENCE.unverified);
    head.append(category, evidence);
    const title = create('h4', 'service-card-title', item.title || item.name || 'خدمة حبيش');
    const location = create('p', 'service-card-location', item.location || 'الموقع التفصيلي غير محدد');
    const description = create('p', 'service-card-body', item.body || '');
    card.append(head, title, location, description);
    if (window.HubaishSmartFavorites?.createButton) {
      card.append(window.HubaishSmartFavorites.createButton('service:' + safeText(item.id, 100), item.title || item.name || 'خدمة حبيش', 'service'));
    }
    if (item.source || validHttps(item.sourceUrl)) {
      const sourceRow = create('p', 'service-card-source');
      sourceRow.append(document.createTextNode('المصدر: '));
      if (item.source && !validHttps(item.source)) {
        sourceRow.append(document.createTextNode(safeText(item.source, 300)));
        sourceRow.append(document.createTextNode(' · '));
      }
      const sourceUrl = validHttps(item.sourceUrl) ? item.sourceUrl : validHttps(item.source) ? item.source : '';
      if (sourceUrl) {
        const sourceLink = create('a', 'service-card-link', 'فتح الوثيقة الأصلية');
        sourceLink.href = sourceUrl;
        sourceLink.target = '_blank';
        sourceLink.rel = 'noopener noreferrer';
        sourceLink.referrerPolicy = 'no-referrer';
        sourceRow.append(sourceLink);
      }
      card.append(sourceRow);
    }
    const latitude = Number(item.latitude);
    const longitude = Number(item.longitude);
    if (Number.isFinite(latitude) && Number.isFinite(longitude) &&
        latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180) {
      const coordinateRow = create('p', 'service-card-source');
      coordinateRow.append(document.createTextNode(
        'الإحداثيات المنشورة: ' + latitude.toFixed(6) + ', ' + longitude.toFixed(6) + ' · '
      ));
      const mapLink = create('a', 'service-card-link', 'عرض الموقع على الخريطة');
      mapLink.href = 'https://www.openstreetmap.org/?mlat=' + latitude.toFixed(6) +
        '&mlon=' + longitude.toFixed(6) + '#map=17/' + latitude.toFixed(6) + '/' + longitude.toFixed(6);
      mapLink.target = '_blank';
      mapLink.rel = 'noopener noreferrer';
      mapLink.referrerPolicy = 'no-referrer';
      coordinateRow.append(mapLink);
      card.append(coordinateRow);
    }
    const evidenceNote = {
      historical_ref: 'هذا مرجع تاريخي، ولا يثبت استمرار الخدمة حالياً.',
      dated_project: 'هذا سجل مشروع مؤرخ، ولا يؤكد أن الخدمة ما زالت تعمل.',
      public_map: 'هذه إشارة خريطة عامة، وليست إثباتاً مستقلاً للتشغيل الحالي.',
      unverified: 'هذه المعلومة غير متحققة بعد، ولا تُعد خدمة مؤكدة.'
    }[item.evidenceTier];
    if (evidenceNote) card.append(create('p', 'service-card-evidence-note', evidenceNote));
    if (validHttps(item.serviceUrl)) {
      const link = create('a', 'service-card-link', 'فتح الموقع أو صفحة الخدمة');
      link.href = item.serviceUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.referrerPolicy = 'no-referrer';
      card.append(link);
    }
    const publicContact = typeof item.contactPublic === 'string'
      ? item.contactPublic
      : item.contactPublic === true ? item.contactPublicValue : '';
    if (publicContact) {
      const contact = create('p', 'service-card-contact', 'التواصل المنشور: ' + safeText(publicContact, 100));
      contact.dir = 'auto';
      card.append(contact);
    }
    if (item.verified === true) card.append(create('span', 'service-evidence service-evidence-official_data', 'موثّق ✓'));
    const recordId = safeText(item.id, 100);
    if (/^[0-9a-f-]{20,40}$/i.test(recordId)) {
      const actions=create('div','service-card-actions');
      const report=create('button','service-card-report','إبلاغ عن الخدمة');
      report.type='button';report.addEventListener('click',()=>window.HubaishLifeTools?.reportRecord('service',recordId));actions.append(report);
      if(item.ownerId){
        const reportUser=create('button','service-card-report','إبلاغ عن المستخدم');
        reportUser.type='button';reportUser.addEventListener('click',()=>window.HubaishUserModeration?.reportUser(item.ownerId));
        const blockUser=create('button','service-card-report','حظر المستخدم');
        blockUser.type='button';blockUser.addEventListener('click',async()=>{blockUser.disabled=true;try{const done=await window.HubaishUserModeration?.blockUser(item.ownerId,item.name||item.title);if(!done)blockUser.disabled=false;}catch{blockUser.disabled=false;}});
        actions.append(reportUser,blockUser);
      }
      card.append(actions);
    }
    card.append(create('small', 'service-card-reviewed', 'آخر مراجعة: ' + safeText(item.createdAt || item.reviewedAt || 'غير محدد', 40)));
    return card;
  }

  function renderServices() {
    if (!list) return;
    const term = normalize(query);
    const rows = deduplicateServices([...(Array.isArray(seed.services) ? seed.services : []), ...approved].filter(item => item.type === 'service'))
      .filter(item => activeCategory === 'all' || item.serviceCategory === activeCategory)
      .filter(item => selectedDistrict === 'all' || (window.HubaishDistrictVillages?.matchesRecordLocation?.(item, selectedDistrict, 'district') ?? normalize([item.location, item.subdistrict, item.district, item.cuzla].join(' ')).includes(normalize(selectedDistrict))))
      .filter(item => !selectedVillageFilter || (window.HubaishDistrictVillages?.matchesRecordLocation?.(item, selectedVillageFilter, 'village') ?? normalize([item.location, item.subdistrict, item.district, item.cuzla].join(' ')).includes(normalize(selectedVillageFilter))))
      .filter(item => !term || normalize([item.name, item.title, item.body, item.location, item.source, CATEGORIES[item.serviceCategory], EVIDENCE[item.evidenceTier]].join(' ')).includes(term));
    list.replaceChildren();
    if (!rows.length) {
      const empty = create('div', 'service-empty');
      empty.append(
        create('strong', '', selectedVillageFilter ? 'لا توجد خدمة معتمدة مرتبطة بموقع قرية ' + selectedVillageFilter + ' بعد' : 'لا توجد خدمات معتمدة في هذا التصنيف بعد'),
        create('p', '', selectedVillageFilter ? 'تظهر هنا الخدمات التي يرتبط موقعها صراحة بهذه القرية فقط. يمكنك إرسال خدمة أو تصحيح بيانات لتُراجع قبل النشر.' : query ? 'جرّب كلمة بحث أخرى.' : 'يمكنك إرسال خدمة أو تصحيح بيانات. ستبقى المساهمة خاصة حتى يراجعها المشرف ويعتمدها.')
      );
      list.append(empty);
      return;
    }
    rows.forEach(item => list.append(createServiceCard(item)));
  }

  function setVillageFilter(value) {
    selectedVillageFilter = safeText(value, 90);
    if (search) { search.value = selectedVillageFilter; query = ''; }
    if (villageReset) villageReset.hidden = !selectedVillageFilter;
    renderServices();
  }

  function resetDirectoryFilters() {
    selectedVillageFilter = '';
    selectedDistrict = 'all';
    query = '';
    if (search) search.value = '';
    if (districtFilter) districtFilter.value = 'all';
    if (villageReset) villageReset.hidden = true;
    renderServices();
  }

  populateDistrictFilter();
  window.HubaishServicesSetLocationFilter = setVillageFilter;
  window.HubaishServicesResetFilters = resetDirectoryFilters;

  function collectCoordinates(value, output) {
    if (!Array.isArray(value)) return;
    if (value.length >= 2 && typeof value[0] === 'number' && typeof value[1] === 'number') {
      output.push(value);
      return;
    }
    value.forEach(item => collectCoordinates(item, output));
  }

  function ringPath(ring, project) {
    if (!Array.isArray(ring) || ring.length < 4) return '';
    const values = [];
    ring.forEach((point, index) => {
      const p = project(point);
      values.push((index ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2));
    });
    return values.join(' ') + ' Z';
  }

  function geometryPath(geometry, project) {
    if (!geometry || !geometry.coordinates) return '';
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] :
      geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
    return polygons.map(polygon => polygon.map(ring => ringPath(ring, project)).filter(Boolean).join(' ')).filter(Boolean).join(' ');
  }

  function featureName(feature) {
    const properties = feature.properties || {};
    return safeText(properties.adm2_name1 || properties.adm2_name || properties.adm2_ref_name || properties.adm2_pcode, 90);
  }

  function pointInRing(longitude, latitude, ring) {
    if (!Array.isArray(ring) || ring.length < 4) return false;
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      const crosses = (yi > latitude) !== (yj > latitude);
      if (crosses && longitude < ((xj - xi) * (latitude - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function pointInHubaishGeometry(longitude, latitude, geometry) {
    if (!geometry || !geometry.coordinates) return false;
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] :
      geometry.type === 'MultiPolygon' ? geometry.coordinates : [];
    return polygons.some(polygon =>
      Array.isArray(polygon) && polygon.length &&
      pointInRing(longitude, latitude, polygon[0]) &&
      !polygon.slice(1).some(hole => pointInRing(longitude, latitude, hole))
    );
  }

  async function renderBoundaryMap() {
    if (!mapHost) return;
    try {
      const response = await fetch(BOUNDARY_URL, { cache: 'default', headers: { Accept: 'application/geo+json, application/json' } });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const geo = await response.json();
      const meta = geo.metadata || {};
      if (geo.type !== 'FeatureCollection' || meta.target_pcode !== 'YE1108' || meta.admin_level !== 2 ||
          !Array.isArray(geo.features)) throw new Error('بنية حدود OCHA غير متوقعة.');
      const hobeish = geo.features.filter(feature => String(feature.properties?.adm2_srcid || feature.properties?.adm2_pcode || '').toUpperCase() === 'YE1108');
      if (hobeish.length !== 1) throw new Error('لم يتم التحقق من مضلع حبيش YE1108.');
      const allCoordinates = [];
      geo.features.forEach(feature => collectCoordinates(feature.geometry?.coordinates, allCoordinates));
      if (!allCoordinates.length) throw new Error('ملف الحدود لا يحتوي إحداثيات مضلعات.');
      const longitudes = allCoordinates.map(point => point[0]);
      const latitudes = allCoordinates.map(point => point[1]);
      const minX = Math.min(...longitudes), maxX = Math.max(...longitudes);
      const minY = Math.min(...latitudes), maxY = Math.max(...latitudes);
      if (!(maxX > minX && maxY > minY && minX > 40 && maxX < 56 && minY > 11 && maxY < 20)) {
        throw new Error('امتداد خريطة OCHA خارج النطاق الجغرافي المتوقع لليمن.');
      }
      const width = 720, height = 420, pad = 24;
      const sx = (width - pad * 2) / (maxX - minX);
      const sy = (height - pad * 2) / (maxY - minY);
      const scale = Math.min(sx, sy);
      const usedWidth = (maxX - minX) * scale;
      const usedHeight = (maxY - minY) * scale;
      const offsetX = (width - usedWidth) / 2;
      const offsetY = (height - usedHeight) / 2;
      const project = point => [offsetX + (point[0] - minX) * scale, height - offsetY - (point[1] - minY) * scale];
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
      svg.setAttribute('role', 'img');
      svg.setAttribute('aria-label', 'حدود مديرية حبيش ومديريات الجوار وفق طبقة OCHA Admin 2');
      const description = document.createElementNS('http://www.w3.org/2000/svg', 'desc');
      description.textContent = 'مضلع YE1108 هو مديرية حبيش. المضلعات الأخرى مديريات ملامسة. تظهر فقط نقاط المرافق التي لها إحداثيات منشورة ومصدر مؤرخ وتقع هندسياً داخل مضلع حبيش.';
      svg.append(description);
      const background = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      background.setAttribute('x', '0'); background.setAttribute('y', '0');
      background.setAttribute('width', String(width)); background.setAttribute('height', String(height));
      background.setAttribute('rx', '18'); background.setAttribute('class', 'service-map-bg');
      svg.append(background);
      geo.features.forEach(feature => {
        const pcode = String(feature.properties?.adm2_srcid || feature.properties?.adm2_pcode || '').toUpperCase();
        const pathData = geometryPath(feature.geometry, project);
        if (!pathData) return;
        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', pathData);
        path.setAttribute('class', pcode === 'YE1108' ? 'service-map-region is-hubaish' : 'service-map-region');
        path.setAttribute('data-pcode', pcode);
        path.setAttribute('fill-rule', 'evenodd');
        const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
        title.textContent = featureName(feature) + ' · ' + pcode;
        path.append(title);
        svg.append(path);
      });

      const hubaishGeometry = hobeish[0].geometry;
      const mappedServices = (seed.services || []).filter(item => {
        const latitude = Number(item.latitude);
        const longitude = Number(item.longitude);
        return !!item && typeof item === 'object' &&
          Number.isFinite(latitude) && Number.isFinite(longitude) &&
          validHttps(item.sourceUrl) &&
          pointInHubaishGeometry(longitude, latitude, hubaishGeometry);
      });
      mappedServices.forEach(item => {
        const point = project([Number(item.longitude), Number(item.latitude)]);
        const marker = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        marker.setAttribute('cx', point[0].toFixed(2));
        marker.setAttribute('cy', point[1].toFixed(2));
        marker.setAttribute('r', '7');
        marker.setAttribute('class', 'service-map-facility-point');
        marker.setAttribute('data-service-id', safeText(item.id, 100));
        marker.setAttribute('aria-label', safeText(item.title || item.name, 120));
        const title = document.createElementNS('http://www.w3.org/2000/svg', 'title');
        title.textContent = safeText(item.title || item.name, 120) + ' · ' +
          Number(item.latitude).toFixed(6) + ', ' + Number(item.longitude).toFixed(6) +
          ' · زيارة مؤرخة ' + safeText(item.visitDate || '', 20);
        marker.append(title);
        svg.append(marker);
      });

      const legend = create('div', 'service-map-legend');
      legend.append(create('span', 'service-map-legend-main', 'مديرية حبيش (YE1108)'));
      legend.append(create('span', 'service-map-legend-neighbour', 'حدود المديريات الملامسة'));
      if (mappedServices.length) legend.append(create('span', 'service-map-legend-facility', 'مرفق موثق من سجل مؤرخ'));
      const neighbourNames = create('div', 'service-map-neighbour-names');
      geo.features.filter(feature => String(feature.properties?.adm2_srcid || feature.properties?.adm2_pcode || '').toUpperCase() !== 'YE1108')
        .forEach(feature => {
          const pcode = String(feature.properties?.adm2_srcid || feature.properties?.adm2_pcode || '').toUpperCase();
          const chip = create('span', 'service-map-neighbour-chip', featureName(feature));
          chip.title = pcode;
          neighbourNames.append(chip);
        });
      mapHost.replaceChildren(svg, legend, neighbourNames);
      const note = create('p', 'service-map-attribution',
        'المصدر: OCHA Yemen / HDX · Admin 2 · مراجعة 30 سبتمبر 2026 · CC BY-IGO');
      const source = create('a', 'service-map-source', 'بيانات الحدود الأصلية');
      source.href = meta.dataset_url;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      source.referrerPolicy = 'no-referrer';
      note.append(document.createTextNode(' · '), source);
      mapHost.append(note);
    } catch (error) {
      mapHost.replaceChildren(create('div', 'service-map-unavailable',
        'تعذر تحميل طبقة حدود OCHA الموثقة. لم نعرض حدوداً تقريبية أو نقاطاً غير مؤكدة.'));
    }
  }

  async function load() {
    if (loading) return;
    loading = true;
    setStatus('تحميل تصنيفات الخدمات والحدود...', 'loading');
    try {
      const response = await fetch(DATA_URL, { cache: 'default', headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      seed = await response.json();
      if (seed.schemaVersion !== 1 || !Array.isArray(seed.categories) || !Array.isArray(seed.evidenceTiers)) {
        throw new Error('بنية دليل الخدمات غير متوقعة.');
      }
      renderFilters();
      renderServices();
      try {
        const account=window.HubaishAccount,currentUser=account?.getCurrentUser?.();
        const authenticated=account?.fetchWithSession&&['buyer','seller'].includes(String(currentUser?.type||''));
        const payload = authenticated
          ? await account.fetchWithSession(WORKER_URL + '/api/services',{cache:'no-store',headers:{Accept:'application/json'}},10000)
          : window.HubaishApi?.fetchJSON
            ? await window.HubaishApi.fetchJSON(WORKER_URL + '/api/services', {
              cache: 'no-store',
              headers: { Accept: 'application/json' }
            }, 10000)
          : await (async () => {
              const remote = await fetch(WORKER_URL + '/api/services', {
                cache: 'no-store',
                headers: { Accept: 'application/json' }
              });
              if (!remote.ok) throw new Error('HTTP ' + remote.status);
              return remote.json();
            })();
        approved = deduplicateServices(payload.submissions).filter(item => item.type === 'service');
        renderServices();
        setStatus('السجلات المرجعية المؤرخة والخرائط العامة تظهر مع مصدرها، والإضافات المجتمعية بعد اعتماد المشرف · ' + (approved.length + (seed.services || []).length) + ' سجل', 'ready');
      } catch {
        approved = []; renderServices(); setStatus('تعذر الاتصال بالمساهمات الجديدة. تبقى السجلات المحلية المؤرخة ظاهرة بمصادرها.', 'warning');
      }
      await renderBoundaryMap();
    } catch (error) {
      setStatus('تعذر تحميل دليل الخدمات. ' + safeText(error.message, 150), 'error');
    } finally {
      loading = false;
    }
  }

  function updateCategory(next) {
    activeCategory = next;
    renderFilters();
    renderServices();
  }

  filters?.addEventListener('click', event => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    updateCategory(button.dataset.category);
  });
  search?.addEventListener('input', () => {
    query = safeText(search.value, 100);
    if (villageReset) villageReset.hidden = !selectedVillageFilter;
    renderServices();
  });
  districtFilter?.addEventListener('change', () => {
    selectedDistrict = safeText(districtFilter.value, 90) || 'all';
    renderServices();
  });
  villageReset?.addEventListener('click', resetDirectoryFilters);

  form?.addEventListener('input', event => {
    const fieldId = event.target?.id;
    if (fieldId) clearFieldError(fieldId);
  });
  form?.addEventListener('change', event => {
    const fieldId = event.target?.id;
    if (fieldId) clearFieldError(fieldId);
  });

  form?.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit?.disabled) return;
    clearAllFieldErrors();
    const value = id => form.querySelector('#' + id)?.value || '';
    const name = safeText(value('serviceName'), 120);
    const category = value('serviceCategory');
    const location = safeText(value('serviceLocation'), 120);
    const description = safeText(value('serviceDescription'), 3000);
    const tier = value('serviceEvidence');
    const source = safeText(value('serviceSource'), 1000);
    const serviceUrl = safeText(value('serviceUrl'), 600);
    const contact = safeText(value('serviceContact'), 160);
    const publicContact = !!form.querySelector('#servicePublicContact')?.checked;
    const consent = !!form.querySelector('#servicePublishConsent')?.checked;
    const invalidControls = [];
    const validate = (fieldId, isValid, message) => {
      const control = form.querySelector('#' + fieldId);
      if (isValid) {
        clearFieldError(fieldId);
        return;
      }
      setFieldError(fieldId, message);
      if (control) invalidControls.push(control);
    };

    validate('serviceName', !!name, 'أدخل اسم الخدمة.');
    validate('serviceCategory', !!CATEGORIES[category], 'اختر تصنيف الخدمة.');
    validate('serviceLocation', !!location, 'حدد العزلة أو الموقع.');
    validate('serviceDescription', !!description, 'اكتب وصفاً مختصراً للخدمة.');
    validate('serviceEvidence', !!EVIDENCE[tier], 'اختر درجة الدليل.');
    validate('servicePublishConsent', consent, 'يجب الموافقة على مراجعة المعلومات قبل إرسالها.');

    if (tier !== 'unverified' && !source && !serviceUrl) {
      validate('serviceSource', false, 'أضف مرجعاً أو رابطاً يثبت المعلومة.');
    } else {
      clearFieldError('serviceSource');
    }
    if (serviceUrl && !validHttps(serviceUrl)) {
      validate('serviceUrl', false, 'استخدم رابط HTTPS صالحاً من دون بيانات دخول.');
    } else {
      clearFieldError('serviceUrl');
    }
    if (publicContact && !contact) {
      validate('serviceContact', false, 'أدخل وسيلة التواصل قبل الموافقة على نشرها.');
    } else {
      clearFieldError('serviceContact');
    }

    if (invalidControls.length) {
      setFormStatus('راجع الحقول المحددة ثم أعد الإرسال.', 'error');
      const firstInvalid = invalidControls[0];
      firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
      firstInvalid.focus({ preventScroll: true });
      return;
    }
    const payload = {
      type: 'service', website: form.querySelector('[name="website"]')?.value || '', name, title: name, body: description, source, location,
      serviceCategory: category, evidenceTier: tier, serviceUrl, contact,
      publicContact, publishConsent: true
    };
    if (submit) submit.disabled = true;
    setFormStatus('إرسال المساهمة إلى قائمة المراجعة...', 'loading');
    try {
      if (window.HubaishApi?.fetchJSON) {
        await window.HubaishApi.fetchJSON(WORKER_URL + '/public/community-submissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        }, 15000);
      } else {
        const response = await fetch(WORKER_URL + '/public/community-submissions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload)
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || 'HTTP ' + response.status);
      }
      form.reset();
      clearAllFieldErrors();
      setFormStatus('تم استلام المساهمة. ستظهر للعامة بعد اعتماد المشرف.', 'success');
    } catch (error) {
      setFormStatus('لم يتم إرسال المساهمة. ' + safeText(error.message, 160), 'error');
    } finally {
      if (submit) submit.disabled = false;
    }
  });

  document.addEventListener('hubaish:languagechange', () => {
    renderFilters();
    renderServices();
  });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load, { once: true });
  } else {
    load();
  }
  window.HubaishServicesRefresh = load;
})();
