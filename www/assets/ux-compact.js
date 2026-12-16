'use strict';
(() => {
  const PROFILE_KEY = 'hb_unified_gulf_profile_v1';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const make = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = String(value);
    return node;
  };
  const DAILY_TAB_LABELS = {
    ar:{weather:'الطقس',rates:'أسعار اليوم',prayer:'مواقيت الصلاة',exchange:'حاسبة الصرف'},
    en:{weather:'Weather',rates:'Today’s rates',prayer:'Prayer times',exchange:'Currency converter'},
    tr:{weather:'Hava durumu',rates:'Günlük fiyatlar',prayer:'Namaz vakitleri',exchange:'Döviz çevirici'},
    fr:{weather:'Météo',rates:'Cours du jour',prayer:'Horaires de prière',exchange:'Convertisseur de devises'}
  };
  function localizeDailyTabs() {
    const language = String(document.documentElement.lang || 'ar').slice(0,2).toLowerCase();
    const labels = DAILY_TAB_LABELS[language] || DAILY_TAB_LABELS.ar;
    $$('.home-daily-tab[data-daily-tab]').forEach(tab => {
      const text = $('span', tab);
      const label = labels[tab.dataset.dailyTab];
      if (text && label) text.textContent = label;
    });
  }
  const iconPaths = {
    weather:'M7 18h10a4 4 0 0 0 .5-8A5.5 5.5 0 0 0 7 8.5 4.7 4.7 0 0 0 7 18Zm-1-8 1-1m10-3 1-2',
    rates:'M4 7h16M4 12h10M4 17h16m-3-3 3 3-3 3',
    prayer:'M4 20h16M6 20V9l6-5 6 5v11m-9-5h6',
    exchange:'M4 7h15m0 0-4-4m4 4-4 4M20 17H5m0 0 4-4m-4 4 4 4',
    districts:'M3 4h18v16H3zM8 4v16m8-16v16M3 12h18',
    places:'M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11Zm0-8a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    library:'M4 4h16v16H4zM8 8h8M8 12h8M8 16h5',
    history:'M4 7h16M4 12h11M4 17h16m-1-13 3 3-3 3'
  };
  function svg(name, className = 'home-daily-icon') {
    const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    node.setAttribute('viewBox', '0 0 24 24');
    node.setAttribute('aria-hidden', 'true');
    node.setAttribute('focusable', 'false');
    node.setAttribute('class', className);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', iconPaths[name] || iconPaths.weather);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '1.8');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    node.append(path);
    return node;
  }
  function compactAssistant() {
    const wrap = $('#aiFabWrap');
    if (!wrap || wrap.dataset.compactReady === 'true') return;
    wrap.dataset.compactReady = 'true';
    const launcher = $('#aiFabOpen', wrap);
    if (!launcher) return;
    $$('.ai-fab-minimize,.ai-fab-restore', wrap).forEach(control => control.remove());
    const label = $('.ai-fab-label', launcher);
    if (label) { label.setAttribute('aria-hidden', 'true'); label.textContent = ''; }
    const returnButton = $('#navigationReturn');
    if (returnButton && wrap.contains(returnButton)) wrap.parentElement.insertBefore(returnButton, wrap);
    launcher.setAttribute('aria-label', 'فتح مساعد حبيش الذكي');
    launcher.setAttribute('title', 'مساعد حبيش الذكي');
    launcher.classList.add('ai-fab-compact');
    let interactionTimer = 0;
    const markInteraction = () => {
      wrap.classList.add('is-interacting');
      window.clearTimeout(interactionTimer);
      interactionTimer = window.setTimeout(() => wrap.classList.remove('is-interacting'), 850);
    };
    ['pointerdown', 'touchstart', 'focusin'].forEach(type => wrap.addEventListener(type, markInteraction, { passive: true }));
    wrap.addEventListener('pointerup', markInteraction, { passive: true });
  }
  function compactDailyTools() {
    const home = $('#view-home');
    const hero = $('.smart-hero', home);
    const live = $('.community-live', home);
    if (!home || !hero || !live || $('.home-daily-tools', home)) return;
    const oldHeading = $('.community-section-heading', live);
    const card = make('section', 'home-daily-tools');
    card.setAttribute('aria-label', 'أدوات حبيش اليومية');
    const heading = make('div', 'home-daily-head');
    if (oldHeading) heading.append(oldHeading);
    const tabBar = make('div', 'home-daily-tabs');
    tabBar.setAttribute('role', 'tablist');
    tabBar.setAttribute('aria-label', 'أدوات اليوم');
    const panels = make('div', 'home-daily-panels');
    const definitions = [
      { id:'weather', label:'الطقس', icon:'weather', nodes:[$('.community-weather', live), $('.weather-card', home)] },
      { id:'rates', label:'أسعار اليوم', icon:'rates', nodes:[$('.community-rates', live)] },
      { id:'prayer', label:'مواقيت الصلاة', icon:'prayer', nodes:[$('.prayer-card', home), $('.qibla-card', home)] },
      { id:'exchange', label:'حاسبة الصرف', icon:'exchange', nodes:[$('.exchange-card', home)] }
    ];
    definitions.forEach((definition, index) => {
      const tab = make('button', 'home-daily-tab');
      tab.type = 'button';
      tab.id = 'home-daily-tab-' + definition.id;
      tab.dataset.dailyTab = definition.id;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', 'home-daily-panel-' + definition.id);
      tab.setAttribute('aria-selected', String(index === 0));
      tab.append(svg(definition.icon), make('span', '', definition.label));
      const panel = make('section', 'home-daily-panel');
      panel.id = 'home-daily-panel-' + definition.id;
      panel.dataset.dailyPanel = definition.id;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', tab.id);
      panel.hidden = index !== 0;
      definition.nodes.filter(Boolean).forEach(node => panel.append(node));
      tabBar.append(tab);
      panels.append(panel);
      tab.addEventListener('click', () => {
        $$('.home-daily-tab', tabBar).forEach(item => {
          const active = item === tab;
          item.setAttribute('aria-selected', String(active));
          item.classList.toggle('is-active', active);
        });
        $$('.home-daily-panel', panels).forEach(item => { item.hidden = item !== panel; });
        window.dispatchEvent(new Event('resize'));
      });
    });
    const liveGrid = $('.community-live-grid', live);
    if (liveGrid && !liveGrid.children.length) liveGrid.remove();
    const toolGrid = $('.life-tools-grid', home);
    if (toolGrid && !toolGrid.children.length) toolGrid.remove();
    const legacyDailyWidget = $('.ux-daily-tools', home);
    if (legacyDailyWidget && !$('.life-tool-card', legacyDailyWidget)) legacyDailyWidget.remove();
    $('[data-daily-tab="weather"]', tabBar)?.classList.add('is-active');
    card.append(heading, tabBar, panels);
    hero.after(card);
    live.classList.add('community-live-compact');
  }
  function makeSwipeRails() {
    const home = $('#view-home');
    if (!home) return;
    const shortcuts = $('.flagship-shortcuts-grid', home);
    if (shortcuts) {
      shortcuts.classList.add('home-swipe-rail');
      shortcuts.setAttribute('aria-label', 'اسحب لتصفح بوابات حبيش الاثنتي عشرة');
    }
    const gallery = $('.home-gallery-link', home);
    const season = $('.season-card', home);
    if (gallery && season && !$('.home-discover-rail', home)) {
      const rail = make('section', 'home-discover-rail');
      rail.setAttribute('aria-label', 'المواسم الزراعية ومعرض الصور');
      rail.append(gallery, season);
      const anchor = $('.home-did-you-know', home) || $('.two-feature-grid', home);
      if (anchor) anchor.after(rail); else home.append(rail);
    }
    $('.home-feature-grid', home)?.classList.add('home-balanced-features');
    const heroShortcuts = $('.hero-shortcuts', home);
    if (heroShortcuts) {
      $$('.hero-shortcut-icon', heroShortcuts).forEach(icon => {
        const button = icon.closest('.hero-shortcut');
        if (!button || icon.querySelector('svg')) return;
        const key = button.dataset.heroTab === 'uzal' ? 'districts'
          : button.dataset.heroTab === 'places' ? 'places'
          : button.dataset.heroTab === 'history' ? 'history'
          : button.dataset.heroPane === 'library' ? 'library'
          : button.id === 'openDistrictAtlasHome' ? 'districts' : 'history';
        icon.replaceChildren(svg(key, 'hero-shortcut-svg'));
      });
    }
  }
  function readProfile() {
    try {
      const value = JSON.parse(localStorage.getItem(PROFILE_KEY) || '{}');
      return value && typeof value === 'object' ? value : {};
    } catch { return {}; }
  }
  function writeProfile(profile) { try { localStorage.setItem(PROFILE_KEY, JSON.stringify(profile)); } catch {} }
  function safeValue(value, max = 120) {
    return String(value || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
  }
  const categoryLabel = (select, value) => [...(select?.options || [])].find(option => option.value === value)?.textContent || value;
  function setupRecordWizard(form, config) {
    if (!form || form.dataset.wizardReady === 'true') return;
    const categoryLabelNode = $('select[name="category"]', form)?.closest('.ug-field');
    const districtLabelNode = $('select[name="uzlahName"]', form)?.closest('.ug-field');
    if (!categoryLabelNode || !districtLabelNode) return;
    form.dataset.wizardReady = 'true';
    const categorySelect = $('select[name="category"]', categoryLabelNode);
    const districtSelect = $('select[name="uzlahName"]', districtLabelNode);
    const categoryOptions = [...categorySelect.options].filter(option => option.value).map(option => ({ value:option.value, label:option.textContent }));
    const districtOptions = [...districtSelect.options].filter(option => option.value).map(option => ({ value:option.value, label:option.textContent }));
    const originalChildren = [...form.children];
    const contentChildren = originalChildren.filter(node => node !== categoryLabelNode && node !== districtLabelNode);
    const categoryInput = make('input'); categoryInput.type = 'hidden'; categoryInput.name = 'category';
    const districtInput = make('input'); districtInput.type = 'hidden'; districtInput.name = 'uzlahName';
    const progress = make('div', 'ug-wizard-progress');
    progress.setAttribute('role', 'progressbar'); progress.setAttribute('aria-valuemin', '1'); progress.setAttribute('aria-valuemax', '2'); progress.setAttribute('aria-valuenow', '1');
    const progressLabel = make('strong', 'ug-wizard-progress-label', 'الخطوة 1 من 2');
    const progressTrack = make('span', 'ug-wizard-progress-track');
    const progressFill = make('span', 'ug-wizard-progress-fill'); progressTrack.append(progressFill); progress.append(progressLabel, progressTrack);
    const stepOne = make('section', 'ug-wizard-step is-active');
    stepOne.setAttribute('aria-label', 'اختيار نوع الإضافة والعزلة');
    const categoryChips = make('div', 'ug-quick-chips ug-category-chips');
    const districtChips = make('div', 'ug-quick-chips ug-district-chips');
    const stepError = make('p', 'ug-wizard-error'); stepError.setAttribute('role', 'status'); stepError.setAttribute('aria-live', 'polite');
    const nextButton = make('button', 'ug-submit ug-wizard-next', 'التالي'); nextButton.type = 'button';
    stepOne.append(make('div', 'ug-chip-heading', 'اختر نوع الإضافة'), categoryChips, make('div', 'ug-chip-heading', 'اختر العزلة أو القرية'), districtChips, stepError, nextButton);
    const stepTwo = make('section', 'ug-wizard-step'); stepTwo.hidden = true; stepTwo.setAttribute('aria-label', 'تفاصيل الإضافة');
    const memoryRow = make('div', 'ug-memory-row');
    memoryRow.append(make('span', '', 'تُعبّأ بياناتك السابقة على هذا الجهاز.'));
    const clearProfile = make('button', 'ug-clear-profile', 'مسح بياناتي المحفوظة'); clearProfile.type = 'button'; memoryRow.append(clearProfile);
    const templates = make('div', 'ug-template-area');
    const templateChips = make('div', 'ug-quick-chips ug-template-chips');
    templates.append(make('div', 'ug-chip-heading', 'قوالب عنوان جاهزة — اختر وعدّل'), templateChips);
    const backButton = make('button', 'ug-secondary ug-wizard-back', 'رجوع للخطوة الأولى'); backButton.type = 'button';
    stepTwo.append(backButton, memoryRow, templates, ...contentChildren);
    form.replaceChildren(categoryInput, districtInput, progress, stepOne, stepTwo);
    let selectedCategory = ''; let selectedDistrict = '';
    const categoryButtons = new Map(); const districtButtons = new Map();
    function setSelected(kind, value) {
      if (kind === 'category') {
        selectedCategory = value; categoryInput.value = value;
        categoryButtons.forEach((button, key) => {
          const active = key === value; button.classList.toggle('is-active', active); button.setAttribute('aria-pressed', String(active));
        });
      } else {
        selectedDistrict = value; districtInput.value = value;
        districtButtons.forEach((button, key) => {
          const active = key === value; button.classList.toggle('is-active', active); button.setAttribute('aria-pressed', String(active));
        });
      }
      persistProfile();
    }
    categoryOptions.forEach(option => {
      const chip = make('button', 'ug-choice-chip', option.label); chip.type = 'button'; chip.setAttribute('aria-pressed', 'false');
      chip.addEventListener('click', () => setSelected('category', option.value)); categoryButtons.set(option.value, chip); categoryChips.append(chip);
    });
    districtOptions.forEach(option => {
      const chip = make('button', 'ug-choice-chip ug-district-chip', option.label); chip.type = 'button'; chip.setAttribute('aria-pressed', 'false');
      chip.addEventListener('click', () => setSelected('district', option.value)); districtButtons.set(option.value, chip); districtChips.append(chip);
    });
    const nameInput = $('input[name="name"]', form) || $('input[name="creatorName"]', form);
    let phoneInput = $('input[name="contactWhatsapp"]', form);
    if (!phoneInput && config.type === 'creator') {
      const contactField = make('label', 'ug-field'); contactField.append(make('span', '', 'رقم واتساب اختياري'));
      phoneInput = make('input', 'ug-control'); phoneInput.type = 'tel'; phoneInput.name = 'contactWhatsapp'; phoneInput.inputMode = 'tel'; phoneInput.dir = 'ltr'; phoneInput.maxLength = 24; phoneInput.placeholder = '+967 أو +966'; contactField.append(phoneInput);
      const consent = make('label', 'ug-check'); const check = make('input'); check.type = 'checkbox'; check.name = 'contactPublic';
      consent.append(check, make('span', '', 'أوافق على إظهار هذا الرقم للعامة بعد اعتماد الملف.'));
      const rights = $('[name="rightsConsent"]', form)?.closest('.ug-check');
      if (rights) { stepTwo.insertBefore(contactField, rights); stepTwo.insertBefore(consent, rights); }
      else { stepTwo.insertBefore(contactField, stepTwo.firstChild); stepTwo.insertBefore(consent, stepTwo.firstChild); }
    }
    function persistProfile() {
      const existing = readProfile();
      writeProfile({
        name: safeValue(nameInput?.value || existing.name, 100),
        uzlahName: safeValue(selectedDistrict || districtInput.value || existing.uzlahName, 80),
        contactWhatsapp: safeValue(phoneInput?.value || existing.contactWhatsapp, 24)
      });
    }
    function applyProfile() {
      const profile = readProfile();
      if (nameInput && !nameInput.value && profile.name) nameInput.value = profile.name;
      if (profile.uzlahName && districtButtons.has(profile.uzlahName) && !selectedDistrict) setSelected('district', profile.uzlahName);
      if (phoneInput && !phoneInput.value && profile.contactWhatsapp) phoneInput.value = profile.contactWhatsapp;
    }
    [nameInput, phoneInput].filter(Boolean).forEach(input => {
      input.addEventListener('input', persistProfile); input.addEventListener('change', persistProfile);
    });
    clearProfile.addEventListener('click', () => {
      try { localStorage.removeItem(PROFILE_KEY); } catch {}
      [nameInput, phoneInput].filter(Boolean).forEach(input => { input.value = ''; });
      setSelected('district', '');
      stepError.textContent = 'تم مسح البيانات المحفوظة من هذا الجهاز.';
    });
    function makeTemplates() {
      templateChips.replaceChildren();
      const label = categoryLabel(categorySelect, selectedCategory);
      const district = selectedDistrict || 'حبيش';
      const templatesByType = {
        fazaa:['طلب مساعدة: ' + label, 'مبادرة مجتمعية: ' + label, 'بلاغ بخصوص ' + label + ' في ' + district],
        harvest:[label + ' من حبيش', 'عرض ' + label + ' في ' + district, 'طلب ' + label + ' إلى دول الخليج'],
        trader:['عرض ' + label + ' في ' + district, 'إعلان ' + label + ' جديد', 'فرصة ' + label + ' في حبيش'],
        creator:['عمل ' + label + ' من حبيش', 'ملف ' + label + ': ' + district, 'توثيق ' + label + ' في حبيش']
      };
      (templatesByType[config.type] || templatesByType.fazaa).forEach(value => {
        const chip = make('button', 'ug-choice-chip ug-template-chip', value); chip.type = 'button';
        chip.addEventListener('click', () => {
          const title = $('input[name="title"]', form);
          if (title) { title.value = value; title.dispatchEvent(new Event('input', { bubbles:true })); title.focus(); }
        });
        templateChips.append(chip);
      });
    }
    function showStep(step) {
      const first = step === 1;
      stepOne.hidden = !first; stepTwo.hidden = first;
      stepOne.classList.toggle('is-active', first); stepTwo.classList.toggle('is-active', !first);
      progressLabel.textContent = first ? 'الخطوة 1 من 2' : 'الخطوة 2 من 2';
      progress.setAttribute('aria-valuenow', first ? '1' : '2'); progressFill.style.width = first ? '50%' : '100%'; stepError.textContent = '';
      if (!first) makeTemplates();
      const modal = form.closest('.ug-modal-backdrop');
      if (modal) $('.ug-modal-sheet', modal)?.scrollTo({ top:0, behavior:'smooth' });
    }
    nextButton.addEventListener('click', () => {
      if (!selectedCategory) { stepError.textContent = 'اختر نوع الإضافة أولاً.'; return; }
      if (!selectedDistrict) { stepError.textContent = 'اختر العزلة أو القرية أولاً.'; return; }
      persistProfile(); showStep(2);
    });
    backButton.addEventListener('click', () => showStep(1));
    form.addEventListener('ug:submitted', () => {
      showStep(1); setSelected('category', ''); setSelected('district', '');
      const modal = form.closest('.ug-modal-backdrop'); if (modal) closeModal(modal);
    });
    form.addEventListener('ug:autofill', () => {
      const profile = readProfile();
      if (nameInput && !nameInput.value && profile.name) nameInput.value = profile.name;
      if (phoneInput && !phoneInput.value && profile.contactWhatsapp) phoneInput.value = profile.contactWhatsapp;
      if (profile.uzlahName && districtButtons.has(profile.uzlahName)) setSelected('district', profile.uzlahName);
    });
    applyProfile(); showStep(1);
  }
  function closeModal(modal) { modal.hidden = true; document.body.classList.remove('ug-modal-open'); }
  function installModal(form, config) {
    const panel = form.closest('.ug-panel');
    if (!panel) return;
    const list = $('.ug-list', panel);
    const typeSelect = $('select[name="category"]', form);
    if (config.quickFilters && typeSelect && list) {
      const filters = make('div', 'ug-public-filters'); filters.setAttribute('aria-label', 'تصفية المنشورات');
      const options = [{ value:'', label:'الكل' }, ...[...typeSelect.options].filter(option => option.value).map(option => ({ value:option.value, label:option.textContent }))];
      options.forEach((option, index) => {
        const chip = make('button', 'ug-filter-chip' + (index === 0 ? ' is-active' : ''), option.label); chip.type = 'button';
        chip.setAttribute('aria-pressed', String(index === 0));
        chip.addEventListener('click', () => {
          $$('.ug-filter-chip', filters).forEach(item => {
            const active = item === chip; item.classList.toggle('is-active', active); item.setAttribute('aria-pressed', String(active));
          });
          $$('.ug-card', list).forEach(card => { card.hidden = Boolean(option.value) && card.dataset.category !== option.value; });
        });
        filters.append(chip);
      });
      if (list.parentElement === panel) panel.insertBefore(filters, list);
    }
    form.remove();
    const add = make('button', 'ug-submit ug-add-record', config.button); add.type = 'button'; add.setAttribute('aria-haspopup', 'dialog');
    const backdrop = make('div', 'ug-modal-backdrop'); backdrop.hidden = true; backdrop.setAttribute('role', 'dialog'); backdrop.setAttribute('aria-modal', 'true'); backdrop.setAttribute('aria-labelledby', 'ug-modal-title-' + config.type);
    const sheet = make('section', 'ug-modal-sheet'); sheet.tabIndex = -1;
    const top = make('header', 'ug-modal-head');
    const title = make('h3', '', config.title); title.id = 'ug-modal-title-' + config.type;
    const close = make('button', 'ug-modal-close', 'إغلاق'); close.type = 'button'; close.setAttribute('aria-label', 'إغلاق النموذج'); close.addEventListener('click', () => closeModal(backdrop));
    top.append(title, close); sheet.append(top, form); backdrop.append(sheet);
    backdrop.addEventListener('click', event => { if (event.target === backdrop) closeModal(backdrop); });
    add.addEventListener('click', () => {
      backdrop.hidden = false; document.body.classList.add('ug-modal-open'); form.dispatchEvent(new Event('ug:autofill')); sheet.focus();
      $('.ug-category-chips button', form)?.focus({ preventScroll:true });
    });
    form.addEventListener('input', event => {
      if (!event.target.matches('input[name="name"],input[name="creatorName"],input[name="contactWhatsapp"]')) return;
      const name = $('input[name="name"]', form) || $('input[name="creatorName"]', form);
      const district = $('input[name="uzlahName"]', form);
      const phone = $('input[name="contactWhatsapp"]', form);
      const profile = readProfile();
      writeProfile({
        name:safeValue(name?.value || profile.name,100),
        uzlahName:safeValue(district?.value || profile.uzlahName,80),
        contactWhatsapp:safeValue(phone?.value || profile.contactWhatsapp,24)
      });
    });
    if (list && list.parentElement === panel) panel.insertBefore(add, list.nextSibling);
    else panel.append(add);
    panel.append(backdrop);
    setupRecordWizard(form, config);
  }
  function installPortalWizards() {
    const definitions = [
      { id:'ug-fazaa-form', type:'fazaa', title:'إضافة بلاغ للفزعة', button:'+ أضف بلاغاً', quickFilters:true },
      { id:'ug-harvest-form', type:'harvest', title:'إضافة منتج أو خدمة', button:'+ أضف منتجك أو عرضك', quickFilters:true },
      { id:'ug-trader-form', type:'trader', title:'إضافة نشاط أو عرض تجاري', button:'+ أضف محلك أو عرضك', quickFilters:true },
      { id:'ug-creator-form', type:'creator', title:'إضافة ملف مبدع أو باحث', button:'+ أضف عملاً أو ملفاً', quickFilters:true }
    ];
    definitions.forEach(config => { const form = $('#' + config.id); if (form) installModal(form, config); });
  }
  function installQuizCards() {
    const form = $('#ug-certificate-form');
    if (!form || form.dataset.quizCardsReady === 'true') return;
    const questions = $$('.ug-question', form);
    if (!questions.length) return;
    form.dataset.quizCardsReady = 'true';
    const submit = $('button[type="submit"]', form);
    const status = $('.ug-status', form);
    const firstIndex = [...form.children].indexOf(questions[0]);
    const initialFields = [...form.children].slice(0, firstIndex);
    const tail = [...form.children].slice(firstIndex + questions.length);
    const profile = make('section', 'ug-quiz-profile'); profile.append(make('h4', '', 'بيانات المتدرب'));
    initialFields.forEach(node => profile.append(node));
    const quiz = make('section', 'ug-quiz-step'); quiz.hidden = true;
    const progress = make('div', 'ug-wizard-progress'); progress.setAttribute('role', 'progressbar'); progress.setAttribute('aria-valuemin', '1'); progress.setAttribute('aria-valuemax', String(questions.length));
    const label = make('strong', 'ug-wizard-progress-label', 'السؤال 1 من ' + questions.length);
    const track = make('span', 'ug-wizard-progress-track'); const fill = make('span', 'ug-wizard-progress-fill'); track.append(fill); progress.append(label, track);
    const questionStack = make('div', 'ug-quiz-question-stack');
    questions.forEach(question => {
      question.classList.add('ug-quiz-card'); question.hidden = true; questionStack.append(question);
      question.querySelectorAll('.ug-radio').forEach(option => {
        const radio = $('input[type="radio"]', option);
        radio?.addEventListener('change', () => question.querySelectorAll('.ug-radio').forEach(item => {
          const input = $('input[type="radio"]', item); item.classList.toggle('is-selected', Boolean(input?.checked));
        }));
      });
    });
    const nav = make('div', 'ug-quiz-navigation');
    const back = make('button', 'ug-secondary', 'السؤال السابق'); back.type = 'button';
    const next = make('button', 'ug-submit', 'السؤال التالي'); next.type = 'button'; nav.append(back, next);
    quiz.append(progress, questionStack, nav);
    const start = make('button', 'ug-submit ug-quiz-start', 'ابدأ التقييم'); start.type = 'button';
    let current = 0;
    function updateQuestion() {
      questions.forEach((question, index) => { question.hidden = index !== current; });
      label.textContent = 'السؤال ' + (current + 1) + ' من ' + questions.length;
      progress.setAttribute('aria-valuenow', String(current + 1)); fill.style.width = (((current + 1) / questions.length) * 100) + '%';
      back.hidden = current === 0; next.hidden = current === questions.length - 1;
      if (submit) submit.hidden = current !== questions.length - 1;
      if (status) status.textContent = '';
    }
    start.addEventListener('click', () => {
      for (const field of $$('input[required],select[required]', profile)) {
        if (!field.value) { field.focus(); if (status) status.textContent = 'أكمل بيانات المتدرب قبل بدء الأسئلة.'; return; }
      }
      profile.hidden = true; start.hidden = true; quiz.hidden = false; current = 0; updateQuestion();
    });
    back.addEventListener('click', () => { if (current > 0) { current -= 1; updateQuestion(); } });
    next.addEventListener('click', () => {
      if (!$('input[type="radio"]:checked', questions[current])) { if (status) status.textContent = 'اختر إجابة للمتابعة.'; return; }
      current = Math.min(current + 1, questions.length - 1); updateQuestion();
    });
    submit?.addEventListener('click', event => {
      if (current !== questions.length - 1 || !$('input[type="radio"]:checked', questions[current])) {
        event.preventDefault(); if (status) status.textContent = 'اختر إجابة السؤال الحالي.';
      }
    });
    form.replaceChildren(profile, start, quiz, ...tail); updateQuestion();
  }
  function init() {
    compactAssistant(); compactDailyTools(); localizeDailyTabs(); makeSwipeRails(); installPortalWizards(); installQuizCards();
    window.addEventListener('hubaish:languagechange', localizeDailyTabs);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') $$('.ug-modal-backdrop:not([hidden])').forEach(closeModal);
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once:true });
  else init();
})();