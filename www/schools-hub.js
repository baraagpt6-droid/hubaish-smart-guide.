(function (root) {
  'use strict';

  const STORAGE_KEY = 'hubaish_schools_hub_v1';
  const TAB_DEFS = [
    ['league', 'الدوري والمنافسة'],
    ['schools', 'دليل المدارس'],
    ['study', 'الجدول والنتائج'],
    ['parents', 'أولياء الأمور والأنشطة'],
    ['teachers', 'المعلمون وتأهيلهم'],
    ['academy', 'أكاديمية SN والكتب'],
    ['voices', 'حناجر حُبيش'],
    ['needs', 'الاحتياجات والتنسيق'],
    ['pride', 'الفخر والامتنان']
  ];
  const VOICE_CATEGORIES = ['تلاوة القرآن الكريم', 'حفظ القرآن الكريم', 'الشعر والقصيد', 'الزامل والإنشاد'];
  const NEED_STATUSES = ['مفتوح', 'قيد التنسيق', 'تم التنفيذ'];
  const HUDHUD_TEXTS = Object.freeze({
    league: 'يا أهل حُبيش ومغتربيها.. أنا الهدهد! هنا تتلاقى مدارسنا في مكان واحد؛ شجّع مدرستك وتابع تقدمها نحو لقب المدرسة النموذجية.',
    schools: 'بطاقة واحدة لكل مدرسة؛ حدّث بيانات الإدارة والكادر والروابط لترتفع جاهزية مدرستك وتظهر بأبهى صورة.',
    study: 'من أي مكان — وحتى من الغربة — تابع الجدول والاختبارات والنتائج وتنبيهات المدرسة بوضوح وسهولة.',
    parents: 'من أي مكان — وحتى من الغربة — تابع الجدول والاختبارات والنتائج وتنبيهات المدرسة بوضوح وسهولة.',
    academy: 'واكب العصر بالذكاء الاصطناعي والمهارات الناعمة، وشارك موهبتك في حناجر حُبيش واحصل على شهادتك!',
    voices: 'واكب العصر بالذكاء الاصطناعي والمهارات الناعمة، وشارك موهبتك في حناجر حُبيش واحصل على شهادتك!'
  });

  const asText = value => String(value == null ? '' : value);
  const isSchoolAdmin = () => root.HubaishCloud?.isAdmin?.() === true;
  const ADMIN_ACTIONS = new Set([
    'open-school-form', 'edit-school', 'open-teacher-form', 'edit-teacher',
    'delete-item', 'jury-voice', 'advance-need', 'complete-course',
    'export-data', 'open-import', 'apply-import'
  ]);
  const isAdminAction = action => ADMIN_ACTIONS.has(action) || String(action || '').startsWith('add-');
  const normalDigits = value => asText(value).replace(/[٠-٩۰-۹]/g, digit => {
    const arabic = '٠١٢٣٤٥٦٧٨٩';
    const persian = '۰۱۲۳۴۵۶۷۸۹';
    const char = digit;
    const a = arabic.indexOf(char);
    if (a >= 0) return String(a);
    const p = persian.indexOf(char);
    return p >= 0 ? String(p) : char;
  });

  function normalizePhone(value) {
    let digits = normalDigits(value).replace(/\D/g, '');
    if (!digits) return null;
    if (digits.startsWith('00967')) digits = digits.slice(5);
    else if (digits.startsWith('967')) digits = digits.slice(3);
    else if (digits.startsWith('0')) digits = digits.slice(1);
    if (!/^\d{9}$/.test(digits)) return null;
    return {
      tel: 'tel:+967' + digits,
      whatsapp: 'https://wa.me/967' + digits
    };
  }

  function safeExternalUrl(value) {
    const source = asText(value).trim();
    if (!source) return null;
    try {
      const parsed = new URL(source);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null;
    } catch {
      return null;
    }
  }

  function calcReadiness(school) {
    const record = school || {};
    const valid = [
      Boolean(asText(record.manager).trim() && record.manager !== 'بانتظار الاستكمال'),
      Boolean(asText(record.vice).trim()),
      Boolean(asText(record.specialist).trim()),
      Boolean(asText(record.council).trim()),
      Boolean(normalizePhone(record.phone)),
      Boolean(safeExternalUrl(record.map) || safeExternalUrl(record.fb))
    ];
    const done = valid.filter(Boolean).length;
    return { done, total: 6, percent: Math.round(done / 6 * 100) };
  }

  function canonicalArea(value, aliases) {
    const area = asText(value).trim();
    if (area === 'نقيل العقاب') return 'تقيل العقاب';
    const map = aliases || {};
    const match = Object.keys(map).find(key => (map[key] || []).includes(area));
    return match || area;
  }

  function getSchool(database, schoolId) {
    return (database.schools || []).find(school => school.id === schoolId) || null;
  }

  function addPoints(database, schoolId, amount) {
    const school = getSchool(database, schoolId);
    if (!school) return false;
    school.points = Math.max(0, Number(school.points) || 0) + Number(amount || 0);
    return true;
  }

  function addSchool(database, input) {
    const data = Object.assign({}, input || {});
    const duplicate = (database.schools || []).some(school =>
      asText(school.name).trim().toLowerCase() === asText(data.name).trim().toLowerCase()
    );
    if (!asText(data.name).trim() || duplicate) return null;
    const id = data.id || ('school_' + Date.now().toString(36));
    const school = Object.assign({
      id,
      name: '',
      type: 'حكومية',
      scope: 'local',
      district: 'مديرية حُبيش – إب',
      area: '',
      system: 'بانتظار الاستكمال',
      manager: 'بانتظار الاستكمال',
      vice: '',
      specialist: '',
      council: '',
      phone: '',
      showPhone: false,
      map: '',
      fb: '',
      fbNote: '',
      points: 0,
      status: 'بانتظار الاستكمال',
      dataAwarded: false
    }, data, { id });
    school.areaCanonical = canonicalArea(school.area, database.schoolAliases);
    school.points = Number(school.points) || 0;
    if (calcReadiness(school).percent === 100 && !school.dataAwarded) {
      school.points += 20;
      school.dataAwarded = true;
    }
    database.schools.push(school);
    return school;
  }

  function updateSchool(database, schoolId, changes) {
    const school = getSchool(database, schoolId);
    if (!school) return false;
    Object.assign(school, changes || {});
    school.areaCanonical = canonicalArea(school.area, database.schoolAliases);
    if (calcReadiness(school).percent === 100 && !school.dataAwarded) {
      school.points = (Number(school.points) || 0) + 20;
      school.dataAwarded = true;
    }
    return school;
  }

  function completionKey(schoolId, itemId) {
    return asText(schoolId) + ':' + asText(itemId);
  }

  function completeBook(database, bookId, schoolId) {
    const book = (database.books || []).find(item => item.id === bookId);
    if (!book) return false;
    const targetSchoolId = book.schoolId || schoolId || 'osama';
    if (!getSchool(database, targetSchoolId)) return false;
    database.bookCompletions = Array.isArray(database.bookCompletions) ? database.bookCompletions : [];
    const key = completionKey(targetSchoolId, bookId);
    if (database.bookCompletions.includes(key)) return false;
    database.bookCompletions.push(key);
    return addPoints(database, targetSchoolId, 10);
  }

  function completeCourse(database, courseId, schoolId) {
    if (!getSchool(database, schoolId)) return false;
    const course = (database.courses || []).find(item => item.id === courseId);
    if (!course) return false;
    database.courseCompletions = Array.isArray(database.courseCompletions) ? database.courseCompletions : [];
    const key = completionKey(schoolId, courseId);
    if (database.courseCompletions.includes(key)) return false;
    database.courseCompletions.push(key);
    return addPoints(database, schoolId, Math.max(25, Math.min(30, Number(course.pts) || 25)));
  }

  function voteVoice(database, voiceId) {
    const voice = (database.voices || []).find(item => item.id === voiceId);
    if (!voice) return false;
    database.votedVoices = Array.isArray(database.votedVoices) ? database.votedVoices : [];
    if (database.votedVoices.includes(voiceId)) return false;
    database.votedVoices.push(voiceId);
    voice.votes = (Number(voice.votes) || 0) + 1;
    return addPoints(database, voice.schoolId, 10);
  }

  function contactActions(record, subject) {
    if (!record || record.showPhone !== true) return [];
    const phone = normalizePhone(record.phone);
    if (!phone) return [];
    const label = subject === 'teacher' ? 'المعلم' : 'المدرسة';
    return [
      { label: 'واتساب', href: phone.whatsapp, ariaLabel: 'فتح واتساب ' + label },
      { label: 'اتصال', href: phone.tel, ariaLabel: 'الاتصال بـ ' + label }
    ];
  }

  function parseImport(value) {
    let parsed;
    try {
      parsed = typeof value === 'string' ? JSON.parse(value) : value;
    } catch {
      return { ok: false, error: 'invalid-json' };
    }
    const required = ['schools', 'schedule', 'exams', 'results', 'notices', 'activities', 'teachers', 'courses', 'books', 'voices', 'needs', 'pride'];
    if (!parsed || typeof parsed !== 'object' || required.some(key => !Array.isArray(parsed[key])) || parsed.schools.length === 0) {
      return { ok: false, error: 'invalid-shape' };
    }
    return { ok: true, value: Object.assign({}, parsed, {
      schemaVersion: 1,
      courseCompletions: Array.isArray(parsed.courseCompletions) ? parsed.courseCompletions : [],
      bookCompletions: Array.isArray(parsed.bookCompletions) ? parsed.bookCompletions : [],
      votedVoices: Array.isArray(parsed.votedVoices) ? parsed.votedVoices : [],
      settings: parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : { showPhone: true }
    }) };
  }

  const api = Object.freeze({
    TAB_DEFS,
    HUDHUD_TEXTS,
    normalizePhone,
    safeExternalUrl,
    calcReadiness,
    canonicalArea,
    addPoints,
    addSchool,
    updateSchool,
    completeBook,
    completeCourse,
    voteVoice,
    contactActions,
    parseImport
  });

  root.HubaishSchoolsHub = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  if (!root.document) return;

  let database = null;
  let previousTab = 'home';
  let activeTab = 'league';
  let modalSubmit = null;
  let currentCertificate = null;
  let lastAdminState = null;

  const doc = root.document;
  const byId = id => doc.getElementById(id);

  function element(tag, className, label) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (label != null) node.textContent = asText(label);
    return node;
  }

  function notify(message) {
    if (typeof root.showToast === 'function') {
      root.showToast(message);
      return;
    }
    const status = byId('schoolsHubStatus');
    if (status) status.textContent = message;
  }

  function clear(node) {
    if (node) node.replaceChildren();
  }

  function makeButton(label, className, action, id) {
    const button = element('button', className || 'btn-sm', label);
    button.type = 'button';
    if (action) button.dataset.shAction = action;
    if (id != null) button.dataset.id = asText(id);
    return button;
  }

  function makeAnchor(label, rawUrl, className) {
    const url = safeExternalUrl(rawUrl);
    if (!url) return null;
    const anchor = element('a', className || 'btn-sm', label);
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.addEventListener('click', event => {
      if (!root.Capacitor?.isNativePlatform?.()) return;
      event.preventDefault();
      try {
        const opened = root.open(url, '_blank', 'noopener,noreferrer');
        if (!opened) root.location.href = url;
      } catch {
        notify('تعذر فتح الرابط الخارجي. تحقق من وجود متصفح أو تطبيق مناسب.');
      }
    });
    return anchor;
  }

  function makeContactLinks(record, subject) {
    const host = element('div', 'sh-contact-actions');
    contactActions(record, subject).forEach(item => {
      const anchor = element('a', 'btn-sm sh-contact-button', item.label);
      anchor.href = item.href;
      anchor.setAttribute('aria-label', item.ariaLabel);
      anchor.rel = item.href.startsWith('https:') ? 'noopener noreferrer' : 'nofollow';
      if (item.href.startsWith('https:')) anchor.target = '_blank';
      host.append(anchor);
    });
    return host.childNodes.length ? host : null;
  }

  function readLocal() {
    if (root.HubaishOffline?.readJSON) return root.HubaishOffline.readJSON(STORAGE_KEY, null);
    try {
      const raw = root.localStorage.getItem(STORAGE_KEY);
      return raw == null ? null : JSON.parse(raw);
    } catch {
      return null;
    }
  }

  function writeLocal(value) {
    if (root.HubaishOffline?.writeJSON) return root.HubaishOffline.writeJSON(STORAGE_KEY, value);
    try {
      root.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function normalizeDatabase(data) {
    const result = Object.assign({}, data || {});
    ['schools', 'schedule', 'exams', 'results', 'notices', 'activities', 'teachers', 'courses', 'books', 'voices', 'needs', 'pride', 'courseCompletions', 'bookCompletions', 'votedVoices'].forEach(key => {
      if (!Array.isArray(result[key])) result[key] = [];
    });
    if (!result.schoolAliases) result.schoolAliases = { 'تقيل العقاب': ['نقيل العقاب'] };
    if (!result.settings) result.settings = { showPhone: true };
    result.schools.forEach(school => {
      school.showPhone = school.showPhone === true;
      school.areaCanonical = canonicalArea(school.area, result.schoolAliases);
    });
    result.teachers.forEach(teacher => { teacher.showPhone = teacher.showPhone === true; });
    return result;
  }

  function saveDatabase(message) {
    const saved = writeLocal(database);
    if (!saved) {
      notify('تعذر الحفظ المحلي. تحقق من مساحة الجهاز أو إعدادات التخزين.');
      return false;
    }
    if (message) notify(message + ' — حُفظ محلياً على هذا الجهاز.');
    return true;
  }

  function schoolName(schoolId) {
    const school = getSchool(database, schoolId);
    return school ? school.name : 'مدارس حُبيش الذكية';
  }

  function getScopeLabel(school) {
    return school.scope === 'guest' ? 'مدرسة ضيفة' : 'داخل مديرية حُبيش';
  }

  function addActions(card, actions) {
    const row = element('div', 'card-actions');
    (actions || []).forEach(action => row.append(action));
    if (row.childNodes.length) card.append(row);
  }

  function schoolSelect(selected) {
    return database.schools.map(school => ({ value: school.id, label: school.name + (school.scope === 'guest' ? ' (ضيفة)' : '') }))
      .map(option => Object.assign(option, { selected: option.value === selected }));
  }

  function fieldNode(field, currentValue) {
    const isCheckbox = field.type === 'checkbox';
    const wrapper = isCheckbox ? element('label', 'sh-field') : element('label', 'sh-field', field.label);
    let control;
    if (field.type === 'textarea') {
      control = element('textarea', 'input-field');
      control.rows = field.rows || 3;
    } else if (field.type === 'select') {
      control = element('select', 'input-field');
      (field.options || []).forEach(option => {
        const opt = element('option', '', option.label);
        opt.value = option.value;
        control.append(opt);
      });
    } else {
      control = element('input', 'input-field');
      control.type = field.type || 'text';
      if (field.type === 'number') control.step = field.step || '1';
      if (field.type === 'tel') {
        control.inputMode = 'tel';
        control.dir = 'ltr';
      }
      if (field.type === 'url') control.dir = 'ltr';
    }
    control.name = field.key;
    control.id = 'sh-field-' + field.key;
    if (field.required) control.required = true;
    if (field.maxLength) control.maxLength = field.maxLength;
    if (field.placeholder) control.placeholder = field.placeholder;
    if (field.type === 'checkbox') {
      control.checked = Boolean(currentValue);
      control.className = 'sh-check-input';
      wrapper.classList.add('sh-check-field');
      wrapper.append(control, element('span', '', field.label));
      return wrapper;
    }
    const storedValue = asText(currentValue);
    const needsCompletion = storedValue === 'بانتظار الاستكمال';
    if (needsCompletion) control.placeholder = field.placeholder || 'بانتظار الاستكمال';
    if (field.type === 'select') control.value = storedValue === 'بانتظار الاستكمال' ? '' : asText(currentValue == null ? field.value || '' : currentValue);
    else control.value = needsCompletion ? '' : storedValue;
    wrapper.append(control);
    return wrapper;
  }

  function openForm(title, fields, initial, onSave) {
    if (!isSchoolAdmin()) { notify('تسجيل دخول المشرف مطلوب لإجراء التعديلات.'); return; }
    const modal = byId('schoolsHubModal');
    const titleNode = byId('shModalTitle');
    const body = byId('shModalContent');
    if (!modal || !titleNode || !body) return;
    titleNode.textContent = title;
    clear(body);
    const form = element('form', 'sh-form');
    const grid = element('div', 'sh-form-grid');
    (fields || []).forEach(field => grid.append(fieldNode(field, initial ? initial[field.key] : field.value)));
    form.append(grid);
    const actions = element('div', 'card-actions sh-form-actions');
    const submit = element('button', 'btn-primary', 'حفظ');
    submit.type = 'submit';
    const cancel = makeButton('إلغاء', 'btn-sm', 'close-modal');
    actions.append(submit, cancel);
    form.append(actions);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const values = {};
      (fields || []).forEach(field => {
        const input = form.elements.namedItem(field.key);
        values[field.key] = field.type === 'checkbox' ? Boolean(input?.checked) : asText(input?.value).trim();
      });
      if ((fields || []).some(field => field.required && !asText(values[field.key]).trim())) {
        notify('أكمل الحقول المطلوبة أولاً.');
        return;
      }
      try {
        const saved = onSave(values);
        if (saved !== false) closeModal();
      } catch (error) {
        notify('تعذر حفظ البيانات. تحقق من الحقول وحاول مرة أخرى.');
      }
    });
    body.append(form);
    showModal();
  }

  function openMessage(title, message, onConfirm) {
    const body = element('div', 'sh-dialog-body');
    body.append(element('p', 'item-body', message));
    const actions = element('div', 'card-actions sh-form-actions');
    const cancel = makeButton('إلغاء', 'btn-sm', 'close-modal');
    const confirm = makeButton('تأكيد', 'btn-danger', 'dialog-confirm');
    confirm.addEventListener('click', () => {
      const result = onConfirm ? onConfirm() : true;
      if (result === false) return;
      closeModal();
    });
    actions.append(cancel, confirm);
    body.append(actions);
    const modal = byId('schoolsHubModal');
    if (byId('shModalTitle')) byId('shModalTitle').textContent = title;
    if (byId('shModalContent')) {
      clear(byId('shModalContent'));
      byId('shModalContent').append(body);
    }
    showModal();
  }

  function showModal() {
    const modal = byId('schoolsHubModal');
    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    root.document.body.classList.add('schools-hub-modal-open');
    modal.querySelector('.modal-sheet')?.scrollTo(0, 0);
  }

  function closeModal() {
    const modal = byId('schoolsHubModal');
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    root.document.body.classList.remove('schools-hub-modal-open');
  }

  function showCertificate(title, name, detail) {
    const modal = byId('schoolsHubModal');
    if (!modal) return;
    const body = element('div', 'sh-certificate');
    body.append(element('span', 'sh-certificate-kicker', 'مدارس حُبيش الذكية × SN Technologies'));
    body.append(element('h2', '', title));
    body.append(element('p', '', 'تثمّن بوابة مدارس حُبيش الذكية المشاركة في منافساتها وبرامجها التعليمية، وتقدّم هذه الشهادة تقديراً للإنجاز.'));
    body.append(element('strong', 'sh-certificate-name', name));
    body.append(element('p', '', detail || 'تقديراً للمشاركة والإنجاز.'));
    body.append(element('span', 'sh-certificate-sign', 'دليل حُبيش الذكي • مرشد الهدهد'));
    const actions = element('div', 'card-actions sh-form-actions no-print');
    actions.append(makeButton('طباعة / حفظ PDF', 'btn-primary', 'print-certificate'));
    const request = makeButton('طلب إصدار شهادة رسمية عبر واتساب الإدارة', 'btn-sm', 'request-official-certificate');
    request.dataset.certificateTitle = title;
    request.dataset.certificateName = name;
    actions.append(request);
    body.append(actions);
    byId('shModalTitle').textContent = 'شهادة تقدير';
    clear(byId('shModalContent'));
    byId('shModalContent').append(body);
    currentCertificate = body;
    showModal();
  }

  function createCard(title, description, meta, className) {
    const card = element('article', 'item-card sh-card' + (className ? ' ' + className : ''));
    if (meta) card.append(element('div', 'item-meta sh-card-meta', meta));
    if (title) card.append(element('h3', 'item-title', title));
    if (description) card.append(element('p', 'item-body', description));
    return card;
  }

  function emptyState(message) {
    const node = element('div', 'empty-state sh-empty', message);
    return node;
  }

  function renderStats() {
    const host = byId('shQuickStats');
    if (!host) return;
    clear(host);
    const local = database.schools.filter(school => school.scope !== 'guest').length;
    const guest = database.schools.filter(school => school.scope === 'guest').length;
    const teachers = database.teachers.length;
    const courses = database.courses.length;
    const avg = database.schools.length
      ? Math.round(database.schools.reduce((sum, school) => sum + calcReadiness(school).percent, 0) / database.schools.length)
      : 0;
    [
      [local + ' مدرسة', 'داخل حُبيش'],
      [guest === 2 ? 'مدرستان' : guest + ' مدارس', guest === 2 ? 'ضيفتان' : 'ضيفة'],
      [teachers, 'أفراد الكادر'],
      [courses, 'دورات أكاديمية SN'],
      [avg + '%', 'متوسط الجاهزية']
    ].forEach(([number, label]) => {
      const tile = element('div', 'stat-tile sh-stat');
      tile.append(element('strong', 'stat-num', number), element('span', 'stat-word', label));
      host.append(tile);
    });
  }

  function makeSchoolCard(school, rank, withEdit) {
    const isGuest = school.scope === 'guest';
    const readiness = calcReadiness(school);
    const card = createCard(school.name, '', isGuest ? 'مدرسة ضيفة • ' + school.district : school.area, isGuest ? 'sh-guest-card' : '');
    const badges = element('div', 'sh-badge-row');
    badges.append(element('span', 'tag', school.type));
    badges.append(element('span', 'tag tag-gold', getScopeLabel(school)));
    if (rank) badges.append(element('span', 'tag', 'المركز ' + rank));
    card.prepend(badges);
    const detail = element('div', 'sh-school-details');
    if (school.system) detail.append(element('p', 'small muted', 'النظام: ' + school.system));
    if (school.manager && school.manager !== 'بانتظار الاستكمال') detail.append(element('p', 'small muted', 'المدير: ' + school.manager));
    if (school.vice) detail.append(element('p', 'small muted', 'الوكيل: ' + school.vice));
    if (school.specialist) detail.append(element('p', 'small muted', 'الأخصائي: ' + school.specialist));
    if (school.council) detail.append(element('p', 'small muted', 'مجلس الآباء: ' + school.council));
    const progress = element('div', 'sh-progress');
    const progressFill = element('span', 'sh-progress-fill');
    progressFill.style.width = readiness.percent + '%';
    progress.append(progressFill);
    const readinessLabel = element('p', 'small muted', 'جاهزية البيانات: ' + readiness.done + ' من 6 (' + readiness.percent + '%)');
    card.append(detail, progress, readinessLabel);
    const actions = [];
    actions.push(makeButton('تشجيع (+10)', 'btn-primary', 'cheer-school', school.id));
    if (school.points >= 100 || isGuest) actions.push(makeButton('شهادة المدرسة', 'btn-sm', 'school-certificate', school.id));
    if (withEdit && isSchoolAdmin()) actions.push(makeButton('تعديل البيانات', 'btn-sm', 'edit-school', school.id));
    const map = makeAnchor('خرائط', school.map, 'btn-sm');
    const facebook = makeAnchor('فيسبوك', school.fb, 'btn-sm');
    if (map) actions.push(map);
    if (facebook) actions.push(facebook);
    const contact = makeContactLinks(school, 'school');
    if (contact) actions.push(contact);
    addActions(card, actions);
    return card;
  }

  function renderLeague() {
    if (!database) return;
    renderStats();
    const scope = byId('shLeagueScope')?.value || 'all';
    const list = database.schools
      .filter(school => scope === 'all' || school.scope === scope)
      .slice()
      .sort((a, b) => (Number(b.points) || 0) - (Number(a.points) || 0));
    const podium = byId('shPodium');
    const schools = byId('shLeagueList');
    clear(podium);
    clear(schools);
    list.slice(0, 3).forEach((school, index) => {
      const card = createCard(school.name, getScopeLabel(school), 'المركز ' + (index + 1) + ' • ' + (Number(school.points) || 0) + ' نقطة', 'sh-podium-item');
      card.append(element('strong', 'sh-podium-rank', ['الأول', 'الثاني', 'الثالث'][index]));
      if (school.points >= 100) card.append(element('span', 'tag tag-gold', 'مدرسة نموذجية'));
      if (school.scope === 'guest') card.append(element('span', 'tag', 'نطاق ضيف'));
      addActions(card, [makeButton('عرض الشهادة', 'btn-sm', 'school-certificate', school.id)]);
      podium.append(card);
    });
    list.forEach((school, index) => schools.append(makeSchoolCard(school, index + 1, false)));
    if (!list.length) schools.append(emptyState('لا توجد مدارس ضمن هذا النطاق.'));
  }

  function renderSchools() {
    const host = byId('shSchoolsGrid');
    if (!host) return;
    clear(host);
    const query = asText(byId('shSchoolSearch')?.value).trim().toLocaleLowerCase();
    const scope = byId('shSchoolScope')?.value || 'all';
    const type = byId('shSchoolType')?.value || 'all';
    const list = database.schools.filter(school => {
      const scopeOk = scope === 'all' || school.scope === scope;
      const typeOk = type === 'all' || school.type === type;
      const searchText = [school.name, school.area, school.areaCanonical, school.district, school.manager, school.vice].join(' ').toLocaleLowerCase();
      return scopeOk && typeOk && (!query || searchText.includes(query));
    });
    list.forEach(school => host.append(makeSchoolCard(school, null, true)));
    if (!list.length) host.append(emptyState('لا توجد مدرسة مطابقة لبحثك.'));
  }

  function renderSchedule() {
    const host = byId('shSchedule');
    if (!host) return;
    clear(host);
    const table = element('table', 'sh-table');
    const head = element('thead');
    const header = element('tr');
    ['اليوم', 'الحصة 1', 'الحصة 2', 'الحصة 3', 'الحصة 4', 'الإجراء'].forEach(label => header.append(element('th', '', label)));
    head.append(header);
    const body = element('tbody');
    database.schedule.forEach(row => {
      const tr = element('tr');
      [row.day, row.p1, row.p2, row.p3, row.p4].forEach(value => tr.append(element('td', '', value || '—')));
      const actionCell = element('td');
      if (isSchoolAdmin()) actionCell.append(makeButton('حذف', 'btn-danger sh-tiny-button', 'delete-item', row.id));
      else actionCell.textContent = '—';
      tr.append(actionCell);
      body.append(tr);
    });
    table.append(head, body);
    host.append(table);
    if (!database.schedule.length) host.append(emptyState('لم تتم إضافة جدول أسبوعي بعد.'));
  }

  function renderRecordGrid(hostId, collection, config) {
    const host = byId(hostId);
    if (!host) return;
    clear(host);
    const list = database[collection] || [];
    list.forEach(record => {
      const card = createCard(config.title(record), config.body(record), config.meta ? config.meta(record) : '', config.cardClass || '');
      const actions = [];
      if (config.extraActions) config.extraActions(record, actions, card);
      if (isSchoolAdmin()) actions.push(makeButton('حذف', 'btn-danger', 'delete-item', record.id));
      addActions(card, actions);
      host.append(card);
    });
    if (!list.length) host.append(emptyState(config.empty || 'لا توجد عناصر محفوظة في هذا القسم.'));
  }

  function renderStudy() {
    renderSchedule();
    renderRecordGrid('shExams', 'exams', {
      title: item => item.title,
      body: item => item.note,
      meta: item => item.type + ' • ' + schoolName(item.schoolId) + ' • ' + item.grade + ' • ' + item.date,
      extraActions: (item, actions) => {}
    });
    renderRecordGrid('shResults', 'results', {
      title: item => item.term,
      body: item => item.summary,
      meta: item => schoolName(item.schoolId) + ' • ' + item.grade + ' • ' + item.date
    });
  }

  function renderParents() {
    renderRecordGrid('shNotices', 'notices', {
      title: item => item.title,
      body: item => item.body,
      meta: item => 'تنبيه ولي أمر • ' + schoolName(item.schoolId) + ' • ' + item.date
    });
    renderRecordGrid('shActivities', 'activities', {
      title: item => item.title,
      body: item => item.desc,
      meta: item => 'نشاط مدرسي • ' + schoolName(item.schoolId) + ' • ' + item.date
    });
  }

  function renderTeachers() {
    const host = byId('shTeachers');
    if (!host) return;
    clear(host);
    database.teachers.forEach(teacher => {
      const card = createCard(teacher.name, teacher.role + ' • ' + teacher.subject, schoolName(teacher.schoolId), '');
      const links = [
        ['فيسبوك', teacher.fb],
        ['إنستغرام', teacher.ig],
        ['يوتيوب', teacher.yt],
        ['تيليجرام', teacher.tg],
        ['تيك توك', teacher.tt]
      ];
      const actions = isSchoolAdmin()
        ? [makeButton('تعديل', 'btn-sm', 'edit-teacher', teacher.id), makeButton('حذف', 'btn-danger', 'delete-item', teacher.id)]
        : [];
      links.forEach(([label, href]) => {
        const anchor = makeAnchor(label, href, 'btn-sm');
        if (anchor) actions.push(anchor);
      });
      const contact = makeContactLinks(teacher, 'teacher');
      if (contact) actions.push(contact);
      addActions(card, actions);
      host.append(card);
    });
    if (!database.teachers.length) host.append(emptyState('لا يوجد كادر مسجل بعد.'));
  }

  function renderAcademy() {
    renderRecordGrid('shCourses', 'courses', {
      title: item => item.title,
      body: item => item.desc,
      meta: item => item.category + ' • ' + item.pts + ' نقطة عند الإتمام',
      extraActions: (item, actions, card) => {
        if (isSchoolAdmin()) {
          const select = element('select', 'input-field sh-school-picker');
          select.setAttribute('aria-label', 'اختر المدرسة لإتمام الدورة');
          select.dataset.courseSchool = item.id;
          schoolSelect('').forEach(option => {
            const node = element('option', '', option.label);
            node.value = option.value;
            select.append(node);
          });
          card.append(element('label', 'sh-field sh-inline-field', 'المدرسة التي أنجزت الدورة'), select);
          actions.push(makeButton('إتمام الدورة وإصدار شهادة', 'btn-primary', 'complete-course', item.id));
        }
        const anchor = makeAnchor('المورد الكامل على SN', item.url, 'btn-sm');
        if (anchor) actions.push(anchor);
      }
    });
    renderRecordGrid('shBooks', 'books', {
      title: item => item.title,
      body: item => item.summary,
      meta: item => 'الصف: ' + item.grade + ' • ملخص محلي',
      extraActions: (item, actions) => {
        const targetSchool = getSchool(database, item.schoolId || 'osama');
        actions.push(element('span', 'sh-book-credit', 'النقاط لمدرسة ' + (targetSchool ? targetSchool.name : 'أسامة بن زيد')));
        actions.push(makeButton('أتممت المذاكرة (+10)', 'btn-primary', 'complete-book', item.id));
        const anchor = makeAnchor('المورد الكامل على SN', item.url, 'btn-sm');
        if (anchor) actions.push(anchor);
      }
    });
  }

  function renderVoices() {
    const host = byId('shVoices');
    if (!host) return;
    clear(host);
    const scope = byId('shVoiceScope')?.value || 'all';
    const category = byId('shVoiceCategory')?.value || 'all';
    const list = database.voices.filter(voice => {
      const school = getSchool(database, voice.schoolId);
      return (scope === 'all' || (school && school.scope === scope)) &&
        (category === 'all' || voice.category === category);
    });
    list.forEach(voice => {
      const card = createCard(voice.title, voice.name, schoolName(voice.schoolId) + ' • ' + voice.category + ' • ' + (Number(voice.votes) || 0) + ' تصويت', '');
      if (voice.juryNote) card.append(element('p', 'small muted', 'تقييم اللجنة: ' + voice.juryNote));
      const actions = [makeButton('تصويت (+10)', 'btn-primary', 'vote-voice', voice.id)];
      if (isSchoolAdmin()) {
        actions.push(makeButton('تقييم اللجنة', 'btn-sm', 'jury-voice', voice.id));
        actions.push(makeButton('حذف', 'btn-danger', 'delete-item', voice.id));
      }
      actions.push(makeButton('معاينة شهادة حنجرة ذهبية', 'btn-sm', 'voice-certificate', voice.id));
      const anchor = makeAnchor('فتح التسجيل', voice.url, 'btn-sm');
      if (anchor) actions.push(anchor);
      addActions(card, actions);
      host.append(card);
    });
    if (!list.length) host.append(emptyState('لا توجد مشاركة ضمن الفلاتر المختارة.'));
  }

  function renderNeeds() {
    const host = byId('shNeeds');
    if (!host) return;
    clear(host);
    database.needs.forEach(need => {
      const card = createCard(need.title, '', schoolName(need.schoolId) + ' • ' + need.status, '');
      const priority = element('span', 'sh-priority-tag' + (need.priority === 'عاجل' ? ' is-urgent' : ''), 'الأولوية: ' + need.priority);
      card.append(priority);
      const actions = [makeButton('نسخ رسالة التنسيق', 'btn-primary', 'copy-need', need.id)];
      if (isSchoolAdmin()) {
        actions.unshift(makeButton('تحديث الحالة', 'btn-sm', 'advance-need', need.id));
        actions.push(makeButton('حذف', 'btn-danger', 'delete-item', need.id));
      }
      addActions(card, actions);
      host.append(card);
    });
    if (!database.needs.length) host.append(emptyState('لا توجد احتياجات مسجلة حالياً.'));
  }

  function renderPride() {
    renderRecordGrid('shPride', 'pride', {
      title: item => item.author,
      body: item => item.text,
      meta: item => item.role
    });
  }

  function renderAll() {
    renderLeague();
    renderSchools();
    renderStudy();
    renderParents();
    renderTeachers();
    renderAcademy();
    renderVoices();
    renderNeeds();
    renderPride();
    updateHudHud();
  }

  function refreshAdminControls(force = false) {
    const admin = isSchoolAdmin();
    if (!force && lastAdminState === admin) return;
    lastAdminState = admin;
    doc.querySelectorAll('#view-schools-hub [data-sh-admin-only]').forEach(node => {
      node.hidden = !admin;
      node.setAttribute('aria-hidden', String(!admin));
    });
    const localNote = byId('shAdminLocalNote');
    if (localNote) localNote.hidden = !admin;
    if (database) renderAll();
  }

  function updateHudHud() {
    const message = HUDHUD_TEXTS[activeTab] || HUDHUD_TEXTS.league;
    const target = byId('shHudMessage');
    if (target) target.textContent = message;
    const apiLanguage = root.HubaishHudHud?.normalizeLanguage?.(doc.documentElement.lang || 'ar') || 'AR';
    const card = byId('schoolsHubHudHud');
    if (card) card.dataset.language = apiLanguage;
  }

  function switchHubTab(tab) {
    if (!TAB_DEFS.some(item => item[0] === tab)) return;
    activeTab = tab;
    doc.querySelectorAll('[data-sh-tab]').forEach(button => {
      const active = button.dataset.shTab === tab;
      button.classList.toggle('active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    doc.querySelectorAll('[data-sh-panel]').forEach(panel => {
      const active = panel.dataset.shPanel === tab;
      panel.hidden = !active;
      panel.classList.toggle('active', active);
    });
    updateHudHud();
  }

  function openHub() {
    const current = doc.querySelector('.view-section.active');
    if (current && current.id !== 'view-schools-hub') previousTab = current.id.replace(/^view-/, '');
    if (!['home', 'services', 'market', 'heritage', 'more', 'history', 'places', 'uzal'].includes(previousTab)) previousTab = 'home';
    if (typeof root.HubaishNavigateToTab === 'function') root.HubaishNavigateToTab('schools-hub');
    else {
      doc.querySelectorAll('.view-section').forEach(section => section.classList.toggle('active', section.id === 'view-schools-hub'));
    }
    switchHubTab(activeTab);
    doc.getElementById('schoolsHubView')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }

  function closeHub() {
    const target = previousTab || 'home';
    if (typeof root.HubaishNavigateToTab === 'function') root.HubaishNavigateToTab(target);
  }

  function formSchool(school) {
    if (!isSchoolAdmin()) { notify('تسجيل دخول المشرف مطلوب لإضافة المدارس أو تعديلها.'); return; }
    const current = school || {};
    const fields = [
      { key: 'name', label: 'اسم المدرسة', required: true, maxLength: 180 },
      { key: 'scope', label: 'النطاق', type: 'select', options: [{ value: 'local', label: 'داخل مديرية حُبيش' }, { value: 'guest', label: 'مدرسة ضيفة' }] },
      { key: 'type', label: 'النوع', type: 'select', options: [{ value: 'حكومية', label: 'حكومية' }, { value: 'خاصة', label: 'خاصة' }] },
      { key: 'district', label: 'المديرية والمحافظة' },
      { key: 'area', label: 'المنطقة أو العزلة' },
      { key: 'system', label: 'النظام والفترة', placeholder: 'بانتظار الاستكمال' },
      { key: 'manager', label: 'المدير', placeholder: 'بانتظار الاستكمال' },
      { key: 'vice', label: 'الوكيل' },
      { key: 'specialist', label: 'الأخصائي' },
      { key: 'council', label: 'مجلس الآباء' },
      { key: 'phone', label: 'الهاتف (اختياري)', type: 'tel' },
      { key: 'showPhone', label: 'إظهار زرّي واتساب واتصال', type: 'checkbox' },
      { key: 'map', label: 'رابط خرائط (اختياري)', type: 'url' },
      { key: 'fb', label: 'رابط فيسبوك (اختياري)', type: 'url' },
      { key: 'fbNote', label: 'ملاحظة الرابط' }
    ];
    openForm(school ? 'تعديل بطاقة المدرسة' : 'إضافة مدرسة', fields, Object.assign({
      scope: 'local', type: 'حكومية', district: 'مديرية حُبيش – إب', manager: 'بانتظار الاستكمال',
      system: 'بانتظار الاستكمال', showPhone: false
    }, current), values => {
      if (values.phone && !normalizePhone(values.phone)) {
        notify('صيغة الهاتف غير صالحة. أدخل رقم يمنياً من 9 أرقام أو مع مفتاح 967.');
        return false;
      }
      if (values.map && !safeExternalUrl(values.map)) {
        notify('رابط الخرائط يجب أن يبدأ بـ https:// أو http://');
        return false;
      }
      if (values.fb && !safeExternalUrl(values.fb)) {
        notify('رابط فيسبوك يجب أن يبدأ بـ https:// أو http://');
        return false;
      }
      values.showPhone = Boolean(values.showPhone && values.phone);
      if (school) {
        const updated = updateSchool(database, school.id, values);
        if (!updated) return;
        saveDatabase('تم تحديث بطاقة المدرسة');
      } else {
        const created = addSchool(database, values);
        if (!created) {
          notify('اسم المدرسة فارغ أو مسجل من قبل.');
          return;
        }
        saveDatabase('تمت إضافة المدرسة');
      }
      renderAll();
    });
  }

  function formTeacher(teacher) {
    if (!isSchoolAdmin()) { notify('تسجيل دخول المشرف مطلوب لإضافة المعلمين أو تعديلهم.'); return; }
    const current = teacher || {};
    const fields = [
      { key: 'name', label: 'اسم المعلم', required: true, maxLength: 160 },
      { key: 'schoolId', label: 'المدرسة', type: 'select', options: schoolSelect(current.schoolId) },
      { key: 'role', label: 'الصفة أو الدور' },
      { key: 'subject', label: 'التخصص' },
      { key: 'phone', label: 'الهاتف (اختياري)', type: 'tel' },
      { key: 'showPhone', label: 'إظهار زرّي واتساب واتصال', type: 'checkbox' },
      { key: 'fb', label: 'فيسبوك', type: 'url' },
      { key: 'ig', label: 'إنستغرام', type: 'url' },
      { key: 'yt', label: 'يوتيوب', type: 'url' },
      { key: 'tg', label: 'تيليجرام', type: 'url' },
      { key: 'tt', label: 'تيك توك', type: 'url' }
    ];
    openForm(teacher ? 'تعديل بيانات المعلم' : 'إضافة معلم', fields, Object.assign({ role: 'معلم', subject: '', showPhone: false }, current), values => {
      if (values.phone && !normalizePhone(values.phone)) {
        notify('صيغة الهاتف غير صالحة. استخدم رقم يمنياً من 9 أرقام أو مع مفتاح 967.');
        return false;
      }
      for (const key of ['fb', 'ig', 'yt', 'tg', 'tt']) {
        if (values[key] && !safeExternalUrl(values[key])) {
          notify('تحقق من الرابط. الروابط المقبولة تبدأ بـ https:// أو http://');
          return false;
        }
      }
      values.showPhone = Boolean(values.showPhone && values.phone);
      if (teacher) Object.assign(teacher, values);
      else database.teachers.push(Object.assign({ id: 'teacher_' + Date.now() }, values));
      saveDatabase(teacher ? 'تم تحديث بيانات المعلم' : 'تمت إضافة المعلم');
      renderAll();
    });
  }

  function openCollectionForm(title, fields, collection, transform) {
    if (!isSchoolAdmin()) { notify('تسجيل دخول المشرف مطلوب لإضافة البيانات.'); return; }
    openForm(title, fields, null, values => {
      const result = transform ? transform(values) : values;
      database[collection].unshift(Object.assign({ id: collection.slice(0, 3) + '_' + Date.now() }, result));
      saveDatabase('تمت إضافة العنصر');
      renderAll();
    });
  }

  function actionDelete(action, id) {
    if (!isSchoolAdmin()) { notify('الحذف متاح للمشرف بعد تسجيل الدخول فقط.'); return; }
    const mapping = {
      schedule: ['schedule', 'جدول'],
      exams: ['exams', 'اختبار أو واجب'],
      results: ['results', 'نتيجة'],
      notices: ['notices', 'تنبيه'],
      activities: ['activities', 'نشاط'],
      teachers: ['teachers', 'معلم'],
      courses: ['courses', 'دورة'],
      voices: ['voices', 'مشاركة'],
      needs: ['needs', 'احتياج'],
      pride: ['pride', 'كلمة شكر']
    };
    const entry = mapping[action];
    if (!entry) return;
    const collection = entry[0];
    const record = (database[collection] || []).find(item => item.id === id);
    if (!record) return;
    const title = record.title || record.name || record.day || record.author || entry[1];
    openMessage('تأكيد الحذف', 'هل تريد حذف «' + title + '» من هذا الجهاز؟', () => {
      database[collection] = database[collection].filter(item => item.id !== id);
      saveDatabase('تم الحذف');
      renderAll();
    });
  }

  function copyText(value) {
    const textValue = asText(value);
    if (root.navigator?.clipboard?.writeText) {
      return root.navigator.clipboard.writeText(textValue).then(() => true).catch(() => fallbackCopy(textValue));
    }
    return Promise.resolve(fallbackCopy(textValue));
  }

  function fallbackCopy(value) {
    const field = element('textarea', 'sh-copy-fallback');
    field.value = value;
    field.setAttribute('readonly', '');
    doc.body.append(field);
    field.select();
    let copied = false;
    try { copied = doc.execCommand('copy'); } catch {}
    field.remove();
    return copied;
  }

  function exportDatabase() {
    if (!isSchoolAdmin()) { notify('النسخ الاحتياطي متاح للمشرف بعد تسجيل الدخول فقط.'); return; }
    const content = JSON.stringify(database, null, 2);
    if (typeof root.HubaishNativeFiles?.saveTextFile === 'function') {
      try {
        const raw = root.HubaishNativeFiles.saveTextFile(
          'hubaish-schools-local-backup.json', 'application/json', content
        );
        const result = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (result?.ok) {
          notify(String(result.location || '').includes('share chooser')
            ? 'تم تجهيز النسخة الاحتياطية وفتح خيارات حفظها.'
            : 'تم حفظ النسخة الاحتياطية في مجلد التنزيلات.');
          return;
        }
        copyText(content).then(ok => notify(ok
          ? 'تعذر الحفظ في التنزيلات؛ نُسخت النسخة الاحتياطية إلى الحافظة.'
          : 'تعذر حفظ النسخة أو نسخها. حاول مرة أخرى.'));
        return;
      } catch (error) {
        notify('تعذر حفظ النسخة الاحتياطية على الجهاز. حاول مرة أخرى.');
        return;
      }
    }
    try {
      const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
      const url = root.URL.createObjectURL(blob);
      const anchor = element('a', '', '');
      anchor.href = url;
      anchor.download = 'hubaish-schools-local-backup.json';
      anchor.rel = 'noopener';
      doc.body.append(anchor);
      anchor.click();
      anchor.remove();
      root.setTimeout(() => root.URL.revokeObjectURL(url), 1500);
      notify('تم تجهيز النسخة الاحتياطية للتنزيل.');
    } catch (error) {
      copyText(content).then(ok => notify(ok
        ? 'تعذر التنزيل المباشر؛ نُسخت النسخة الاحتياطية إلى الحافظة.'
        : 'تعذر التنزيل والنسخ من هذا المتصفح.'));
    }
  }

  function showImportForm() {
    if (!isSchoolAdmin()) { notify('استعادة النسخة متاحة للمشرف بعد تسجيل الدخول فقط.'); return; }
    const body = element('div', 'sh-import-body');
    body.append(element('p', 'small muted', 'الصق محتوى النسخة الاحتياطية أو اختر ملفها. سيتم استبدال بيانات هذه البوابة على هذا الجهاز فقط بعد تأكيدك.'));
    const textarea = element('textarea', 'input-field');
    textarea.rows = 7;
    textarea.placeholder = 'الصق بيانات النسخة هنا';
    textarea.id = 'shImportText';
    const fileLabel = element('label', 'sh-field', 'اختر ملف النسخة الاحتياطية');
    const file = element('input', 'input-field');
    file.type = 'file';
    file.accept = '.json,application/json,text/json';
    file.addEventListener('change', async () => {
      const selected = file.files && file.files[0];
      if (!selected) return;
      try {
        textarea.value = await selected.text();
      } catch {
        notify('تعذر قراءة الملف. استخدم لصق محتوى JSON.');
      }
    });
    fileLabel.append(file);
    const actions = element('div', 'card-actions sh-form-actions');
    const apply = makeButton('فحص واستعادة النسخة', 'btn-primary', 'apply-import');
    actions.append(apply);
    body.append(textarea, fileLabel, actions);
    byId('shModalTitle').textContent = 'استعادة نسخة';
    clear(byId('shModalContent'));
    byId('shModalContent').append(body);
    showModal();
  }

  function applyImport() {
    if (!isSchoolAdmin()) { notify('استعادة النسخة متاحة للمشرف بعد تسجيل الدخول فقط.'); return; }
    const content = asText(byId('shImportText')?.value).trim();
    const parsed = parseImport(content);
    if (!parsed.ok) {
      notify(parsed.error === 'invalid-json' ? 'تعذر قراءة JSON. تحقق من محتوى الملف.' : 'الملف لا يحتوي على مجموعات بيانات مدارس حُبيش المطلوبة.');
      return;
    }
    const nextDatabase = normalizeDatabase(parsed.value);
    const previousDatabase = database;
    openMessage(
      'تأكيد استعادة النسخة',
      'سيتم استبدال بيانات بوابة المدارس المحفوظة على هذا الجهاز بالنسخة المختارة. لا يمكن التراجع عن هذه الخطوة تلقائياً. هل تؤكد الاستعادة؟',
      () => {
        database = nextDatabase;
        if (!saveDatabase('تمت استعادة النسخة الاحتياطية')) {
          database = previousDatabase;
          return false;
        }
        renderAll();
        return true;
      }
    );
  }

  function addSchoolActions() {
    const fields = {
      schedule: [
        { key: 'day', label: 'اليوم', required: true },
        { key: 'p1', label: 'الحصة الأولى' }, { key: 'p2', label: 'الحصة الثانية' },
        { key: 'p3', label: 'الحصة الثالثة' }, { key: 'p4', label: 'الحصة الرابعة' }
      ],
      exam: [
        { key: 'type', label: 'النوع', type: 'select', options: [{ value: 'اختبار', label: 'اختبار' }, { value: 'واجب', label: 'واجب' }] },
        { key: 'title', label: 'عنوان الاختبار أو الواجب', required: true },
        { key: 'grade', label: 'الصف أو المرحلة' }, { key: 'date', label: 'التاريخ', type: 'date' },
        { key: 'note', label: 'تفاصيل للمراجعة', type: 'textarea' }
      ],
      result: [
        { key: 'schoolId', label: 'المدرسة', type: 'select', options: schoolSelect('') },
        { key: 'term', label: 'الفصل أو الاختبار', required: true },
        { key: 'grade', label: 'الصف' }, { key: 'summary', label: 'ملخص النتيجة', type: 'textarea' }
      ],
      notice: [
        { key: 'schoolId', label: 'المدرسة', type: 'select', options: schoolSelect('') },
        { key: 'title', label: 'عنوان التنبيه', required: true },
        { key: 'body', label: 'نص التنبيه', type: 'textarea', required: true }
      ],
      activity: [
        { key: 'schoolId', label: 'المدرسة', type: 'select', options: schoolSelect('') },
        { key: 'title', label: 'عنوان النشاط أو الإذاعة', required: true },
        { key: 'date', label: 'التاريخ', type: 'date' },
        { key: 'desc', label: 'تفاصيل النشاط', type: 'textarea' }
      ],
      course: [
        { key: 'title', label: 'اسم الدورة', required: true },
        { key: 'category', label: 'الفئة', type: 'select', options: [{ value: 'طلاب', label: 'طلاب' }, { value: 'معلمون', label: 'معلمون' }] },
        { key: 'pts', label: 'نقاط الإتمام (25–30)', type: 'number', value: 25, step: '1' },
        { key: 'desc', label: 'وصف الدورة', type: 'textarea' },
        { key: 'url', label: 'رابط المورد الخارجي', type: 'url', value: 'https://sntechnologiesai.com' }
      ],
      voice: [
        { key: 'name', label: 'اسم المشارك', required: true },
        { key: 'schoolId', label: 'المدرسة', type: 'select', options: schoolSelect('') },
        { key: 'category', label: 'الفئة', type: 'select', options: VOICE_CATEGORIES.map(value => ({ value, label: value })) },
        { key: 'title', label: 'عنوان المشاركة', required: true },
        { key: 'url', label: 'رابط صوت أو فيديو (اختياري)', type: 'url' }
      ],
      need: [
        { key: 'schoolId', label: 'المدرسة', type: 'select', options: schoolSelect('') },
        { key: 'title', label: 'وصف الاحتياج', required: true },
        { key: 'priority', label: 'الأولوية', type: 'select', options: [{ value: 'عاجل', label: 'عاجل' }, { value: 'متوسط', label: 'متوسط' }, { value: 'منخفض', label: 'منخفض' }] }
      ],
      pride: [
        { key: 'author', label: 'الاسم أو الجهة', required: true },
        { key: 'role', label: 'الصفة أو نوع التكريم' },
        { key: 'text', label: 'كلمة الشكر أو نص الدرع', type: 'textarea', required: true }
      ]
    };

    return fields;
  }

  function addCollection(action) {
    if (!isSchoolAdmin()) { notify('تسجيل دخول المشرف مطلوب لإضافة البيانات.'); return; }
    const fields = addSchoolActions();
    const config = {
      'add-schedule': ['إضافة حصة للجدول', fields.schedule, 'schedule', values => values],
      'add-exam': ['إضافة اختبار أو واجب', fields.exam, 'exams', values => Object.assign({ type: values.type, title: values.title, grade: values.grade || 'عام', date: values.date || 'قريباً', note: values.note })],
      'add-result': ['إضافة نتيجة أو تقدير', fields.result, 'results', values => Object.assign({ schoolId: values.schoolId, term: values.term, grade: values.grade || 'عام', summary: values.summary, date: new Date().toISOString().slice(0, 10) })],
      'add-notice': ['إضافة تنبيه لأولياء الأمور', fields.notice, 'notices', values => Object.assign({ schoolId: values.schoolId, title: values.title, body: values.body, date: new Date().toISOString().slice(0, 10) })],
      'add-activity': ['إضافة نشاط أو إذاعة', fields.activity, 'activities', values => Object.assign({ schoolId: values.schoolId, title: values.title, date: values.date || new Date().toISOString().slice(0, 10), desc: values.desc })],
      'add-course': ['إضافة دورة في أكاديمية SN', fields.course, 'courses', values => {
        if (values.url && !safeExternalUrl(values.url)) throw new Error('url');
        return Object.assign({ title: values.title, category: values.category, pts: Math.max(25, Math.min(30, Number(values.pts) || 25)), desc: values.desc, url: values.url });
      }],
      'add-voice': ['إضافة مشاركة في حناجر حُبيش', fields.voice, 'voices', values => {
        if (values.url && !safeExternalUrl(values.url)) throw new Error('url');
        addPoints(database, values.schoolId, 30);
        return Object.assign({ name: values.name, schoolId: values.schoolId, category: values.category, title: values.title, url: values.url, votes: 0, juryNote: 'بانتظار تقييم لجنة التحكيم' });
      }],
      'add-need': ['إضافة احتياج مدرسي', fields.need, 'needs', values => Object.assign({ schoolId: values.schoolId, title: values.title, priority: values.priority, status: 'مفتوح' })],
      'add-pride': ['إضافة كلمة شكر أو درع', fields.pride, 'pride', values => values]
    }[action];
    if (!config) return;
    openCollectionForm(config[0], config[1], config[2], config[3]);
  }

  function printCertificate() {
    if (!currentCertificate || !currentCertificate.isConnected) {
      notify('تعذر العثور على الشهادة المطلوبة للطباعة. افتح الشهادة وحاول مرة أخرى.');
      return;
    }
    const title = currentCertificate.querySelector('h2')?.textContent || 'شهادة مدارس حُبيش';
    const restore = restoreCertificatePrintState;
    doc.querySelectorAll('.sh-print-ancestor').forEach(node => node.classList.remove('sh-print-ancestor'));
    for (let ancestor = currentCertificate.parentElement; ancestor && ancestor !== doc.body; ancestor = ancestor.parentElement) {
      ancestor.classList.add('sh-print-ancestor');
    }
    doc.body.classList.add('schools-hub-printing');
    const beginPrint = () => {
      if (typeof root.HubaishNativeFiles?.printWebViewPage === 'function') {
        try {
          const raw = root.HubaishNativeFiles.printWebViewPage(title);
          const result = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (result?.ok) {
            notify('تم فتح شاشة الطباعة. اختر «حفظ بصيغة PDF» لحفظ الشهادة.');
            return;
          }
          restore();
          notify('تعذر فتح شاشة طباعة الشهادة على هذا الجهاز. تحقق من خدمة الطباعة وحاول مرة أخرى.');
          return;
        } catch (error) {
          restore();
          notify('تعذر تجهيز الشهادة للطباعة. أعد المحاولة بعد إغلاق النافذة وفتحها.');
          return;
        }
      }
      if (typeof root.print === 'function') {
        root.addEventListener('afterprint', restore, { once: true });
        try {
          root.print();
          notify('تم إرسال الشهادة إلى نافذة الطباعة.');
        } catch (error) {
          restore();
          notify('الطباعة غير متاحة في هذا المتصفح. افتح الصفحة في متصفح يدعم الطباعة.');
        }
        return;
      }
      restore();
      notify('الطباعة غير متاحة في هذا المتصفح. استخدم جهازاً يدعم حفظ PDF.');
    };
    // Allow WebView to apply @page and certificate layout before Android captures it.
    if (typeof root.requestAnimationFrame === 'function') {
      root.requestAnimationFrame(() => root.requestAnimationFrame(beginPrint));
    } else {
      root.setTimeout(beginPrint, 80);
    }
  }

  function restoreCertificatePrintState() {
    doc.body.classList.remove('schools-hub-printing');
    doc.querySelectorAll('.sh-print-ancestor').forEach(node => node.classList.remove('sh-print-ancestor'));
    const button = currentCertificate?.querySelector('[data-sh-action="print-certificate"]');
    if (button) {
      button.textContent = 'طباعة / حفظ PDF';
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }

  function handleAction(action, id, trigger) {
    if (!isSchoolAdmin() && isAdminAction(action)) {
      notify('هذه العملية متاحة للمشرف بعد تسجيل الدخول. يمكنك طلب التحديث عبر واتساب الإدارة.');
      return;
    }
    if (action === 'close-modal') { closeModal(); return; }
    if (action === 'open-school-form') { formSchool(null); return; }
    if (action === 'edit-school') { formSchool(getSchool(database, id)); return; }
    if (action === 'open-teacher-form') { formTeacher(null); return; }
    if (action === 'edit-teacher') { formTeacher(database.teachers.find(item => item.id === id)); return; }
    if (action === 'delete-item') {
      const collection = trigger?.closest('[data-collection]')?.dataset.collection;
      actionDelete(collection || inferCollection(id), id);
      return;
    }
    if (action.startsWith('add-')) { addCollection(action); return; }
    if (action === 'cheer-school') {
      const school = getSchool(database, id);
      if (!school) return;
      addPoints(database, id, 10);
      saveDatabase('أضفت 10 نقاط تشجيع إلى ' + school.name);
      renderAll();
      return;
    }
    if (action === 'school-certificate') {
      const school = getSchool(database, id);
      if (school) showCertificate(school.scope === 'guest' ? 'شهادة مدرسة ضيفة' : 'شهادة المدرسة النموذجية', school.name, 'تقديراً للمشاركة في منافسات مدارس حُبيش الذكية.');
      return;
    }
    if (action === 'complete-book') {
      if (!completeBook(database, id)) { notify('سبق تسجيل هذا الملخص لمدرسة أسامة بن زيد أو لم تعد المدرسة متاحة.'); return; }
      saveDatabase('تم تسجيل المذاكرة وإضافة 10 نقاط لمدرسة أسامة بن زيد');
      renderAll();
      return;
    }
    if (action === 'complete-course') {
      const select = [...doc.querySelectorAll('[data-course-school]')].find(node => node.dataset.courseSchool === id);
      if (!select?.value) { notify('اختر المدرسة لإتمام الدورة.'); return; }
      const course = database.courses.find(item => item.id === id);
      if (!completeCourse(database, id, select.value)) { notify('سبق تسجيل هذه الدورة لهذه المدرسة أو لم تعد متاحة.'); return; }
      saveDatabase('تم إتمام الدورة وإضافة نقاطها');
      showCertificate('شهادة إتمام دورة', schoolName(select.value), course ? course.title : 'أكاديمية SN');
      renderAll();
      return;
    }
    if (action === 'vote-voice') {
      if (!voteVoice(database, id)) { notify('سبق تسجيل تصويتك لهذه المشاركة على هذا الجهاز.'); return; }
      saveDatabase('تم تسجيل التصويت وإضافة 10 نقاط لمدرسة المشارك');
      renderAll();
      return;
    }
    if (action === 'jury-voice') {
      const voice = database.voices.find(item => item.id === id);
      if (!voice) return;
      openForm('تقييم لجنة التحكيم', [{ key: 'juryNote', label: 'ملاحظات اللجنة والتقييم', type: 'textarea', required: true }], voice, values => {
        voice.juryNote = values.juryNote;
        saveDatabase('تم حفظ تقييم لجنة التحكيم');
        renderVoices();
      });
      return;
    }
    if (action === 'voice-certificate') {
      const voice = database.voices.find(item => item.id === id);
      if (voice) showCertificate('شهادة حنجرة ذهبية', voice.name, voice.title + ' • ' + voice.category);
      return;
    }
    if (action === 'advance-need') {
      const need = database.needs.find(item => item.id === id);
      if (!need) return;
      const index = NEED_STATUSES.indexOf(need.status);
      need.status = NEED_STATUSES[(index + 1) % NEED_STATUSES.length];
      saveDatabase('تم تحديث حالة الاحتياج إلى ' + need.status);
      renderNeeds();
      return;
    }
    if (action === 'copy-need') {
      const need = database.needs.find(item => item.id === id);
      if (!need) return;
      const message = 'السلام عليكم، ننسق بخصوص احتياج ' + need.title + ' في ' + schoolName(need.schoolId) + '. الأولوية: ' + need.priority + '. الحالة الحالية: ' + need.status + '. نرجو من الجهات القادرة التواصل للتنسيق. شكراً لكم.';
      copyText(message).then(ok => notify(ok ? 'تم نسخ رسالة التنسيق.' : 'تعذر النسخ في هذا المتصفح.'));
      return;
    }
    if (action === 'apply-import') { applyImport(); return; }
    if (action === 'open-import') { showImportForm(); return; }
    if (action === 'export-data') { exportDatabase(); return; }
    if (action === 'request-official-certificate') {
      const button = trigger;
      const certificateName = button?.dataset.certificateName || currentCertificate?.querySelector('.sh-certificate-name')?.textContent || '';
      const certificateTitle = button?.dataset.certificateTitle || currentCertificate?.querySelector('h2')?.textContent || 'شهادة تقدير';
      root.HubaishAdminContact?.open?.('طلب إصدار شهادة رسمية عبر واتساب الإدارة', [
        'اسم المدرسة أو المستفيد: ' + certificateName,
        'نوع الشهادة المطلوبة: ' + certificateTitle,
        'يرجى مراجعة الطلب وإبلاغي بمتطلبات الاعتماد.'
      ].join('\n'));
      return;
    }
    if (action === 'print-certificate') {
      printCertificate();
      return;
    }
    if (action === 'open-sn') {
      const url = safeExternalUrl('https://sntechnologiesai.com');
      if (url) root.open(url, '_blank', 'noopener,noreferrer');
    }
  }

  function inferCollection(id) {
    if (!database) return '';
    const candidates = ['schedule', 'exams', 'results', 'notices', 'activities', 'teachers', 'courses', 'voices', 'needs', 'pride'];
    return candidates.find(key => database[key].some(item => item.id === id)) || '';
  }

  function bindEvents() {
    byId('schoolsHubView')?.addEventListener('click', event => {
      const tab = event.target.closest('[data-sh-tab]');
      if (tab) { switchHubTab(tab.dataset.shTab); return; }
      const actionButton = event.target.closest('[data-sh-action]');
      if (actionButton) {
        handleAction(actionButton.dataset.shAction, actionButton.dataset.id, actionButton);
      }
    });
    byId('shLeagueScope')?.addEventListener('change', renderLeague);
    byId('shSchoolSearch')?.addEventListener('input', renderSchools);
    byId('shSchoolScope')?.addEventListener('change', renderSchools);
    byId('shSchoolType')?.addEventListener('change', renderSchools);
    byId('shVoiceScope')?.addEventListener('change', renderVoices);
    byId('shVoiceCategory')?.addEventListener('change', renderVoices);
    byId('schoolsHubBack')?.addEventListener('click', closeHub);
    byId('shRequestUpdate')?.addEventListener('click', () => {
      root.HubaishAdminContact?.open?.('طلب إضافة أو تعديل بيانات مدارس حُبيش', [
        'أرغب في إضافة أو تعديل بيانات ضمن بوابة مدارس حُبيش الذكية.',
        'نوع البيانات: مدرسة أو معلم أو جدول أو اختبار أو نشاط أو احتياج.',
        'التفاصيل: يرجى التواصل معي لتحديد السجل والبيانات المطلوب تحديثها.'
      ].join('\n'));
    });
    byId('shExport')?.addEventListener('click', exportDatabase);
    byId('shImport')?.addEventListener('click', showImportForm);
    byId('shHudToggle')?.addEventListener('click', () => {
      const textNode = byId('shHudMessage');
      if (!textNode) return;
      textNode.hidden = !textNode.hidden;
      byId('shHudToggle').textContent = textNode.hidden ? 'توسيع المرشد' : 'تصغير المرشد';
    });
    byId('shHudClose')?.addEventListener('click', () => {
      byId('schoolsHubHudHud').hidden = true;
      byId('shHudRestore').hidden = false;
    });
    byId('shHudRestoreButton')?.addEventListener('click', () => {
      byId('schoolsHubHudHud').hidden = false;
      byId('shHudRestore').hidden = true;
    });
    byId('shAddSchool')?.addEventListener('click', () => formSchool(null));
    byId('shAddTeacher')?.addEventListener('click', () => formTeacher(null));
    byId('shAddSchedule')?.addEventListener('click', () => addCollection('add-schedule'));
    byId('shAddExam')?.addEventListener('click', () => addCollection('add-exam'));
    byId('shAddResult')?.addEventListener('click', () => addCollection('add-result'));
    byId('shAddNotice')?.addEventListener('click', () => addCollection('add-notice'));
    byId('shAddActivity')?.addEventListener('click', () => addCollection('add-activity'));
    byId('shAddCourse')?.addEventListener('click', () => addCollection('add-course'));
    byId('shAddVoice')?.addEventListener('click', () => addCollection('add-voice'));
    byId('shAddNeed')?.addEventListener('click', () => addCollection('add-need'));
    byId('shAddPride')?.addEventListener('click', () => addCollection('add-pride'));
    byId('schoolsHubModalClose')?.addEventListener('click', closeModal);
    byId('schoolsHubModal')?.addEventListener('click', event => {
      if (event.target.id === 'schoolsHubModal') closeModal();
    });
    doc.addEventListener('keydown', event => {
      if (event.key === 'Escape' && byId('schoolsHubModal')?.classList.contains('open')) closeModal();
    });
    root.addEventListener('appStateChange', event => {
      if (event.detail?.isActive === true) restoreCertificatePrintState();
    });
    root.addEventListener('focus', restoreCertificatePrintState);
    doc.addEventListener('visibilitychange', () => { if (!doc.hidden) restoreCertificatePrintState(); });
  }

  async function loadDatabase() {
    const stored = readLocal();
    if (stored && Array.isArray(stored.schools) && stored.schemaVersion === 1) {
      database = normalizeDatabase(stored);
      return;
    }
    try {
      const response = await root.fetch('./data/schools-hub.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('data');
      database = normalizeDatabase(await response.json());
    } catch {
      database = normalizeDatabase({
        schemaVersion: 1,
        schools: [],
        schedule: [], exams: [], results: [], notices: [], activities: [],
        teachers: [], courses: [], books: [], voices: [], needs: [], pride: []
      });
      notify('تعذر تحميل بيانات المدارس المحفوظة في حزمة التطبيق. تحقق من اتصالك ثم أعد فتح البوابة.');
      return;
    }
    saveDatabase();
  }

  async function initialize() {
    const view = byId('schoolsHubView');
    if (!view || view.dataset.initialized) return;
    view.dataset.initialized = 'true';
    bindEvents();
    root.HubaishOpenSchoolsHub = openHub;
    root.HubaishCloseSchoolsHub = closeHub;
    root.addEventListener('hubaish:admin-session-changed', () => refreshAdminControls(true));
    await loadDatabase();
    renderAll();
    refreshAdminControls(true);
    switchHubTab('league');
    const appPlugin = root.Capacitor?.Plugins?.App;
    if (appPlugin && typeof appPlugin.addListener === 'function') {
      try {
        await appPlugin.addListener('backButton', () => {
          if (!byId('view-schools-hub')?.classList.contains('active')) return;
          if (byId('schoolsHubModal')?.classList.contains('open')) closeModal();
          else closeHub();
        });
      } catch {}
    }
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();

  root.addEventListener('hubaish:languagechange', updateHudHud);
})(typeof window !== 'undefined' ? window : globalThis);
