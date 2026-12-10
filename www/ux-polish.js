'use strict';

(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const create = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };


  const UX_ICON_PATHS={"heart":"M20.8 4.8a5.5 5.5 0 0 0-7.8 0L12 5.9l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.3 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z","home":"M3 11 12 4l9 7M5 10v10h14V10M9 20v-6h6v6","tools":"M14 7l3-3 4 4-3 3M3 21l9-9m-5-5 5 5m-4 4 5 5","book":"M4 4h16v16H4zM8 8h8M8 12h8M8 16h5","sparkles":"M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 10 .9 2.1L22 16l-2.1.9L19 19l-.9-2.1L16 16l2.1-.9L19 13Z","list":"M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01","plus":"M12 3v18M3 12h18","grid":"M3 4h8v7H3zM13 4h8v7h-8zM3 13h8v7H3zM13 13h8v7h-8z","settings":"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4","flag":"M5 21V4m0 0h13l-3 4 3 4H5","trend":"M4 17 10 11l4 4 6-8m-6 0h6v6","search":"M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15ZM16 16l5 5","refresh":"M20 11a8 8 0 0 0-14-5L4 8m0-5v5h5M4 13a8 8 0 0 0 14 5l2-2m0 5v-5h-5","activity":"M3 12h4l3-8 4 16 3-8h4"};
  function iconNode(name,className='ux-inline-icon'){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class',className);svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',UX_ICON_PATHS[name]||UX_ICON_PATHS.grid);path.setAttribute('fill','none');
    path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
    svg.append(path);return svg;
  }

  function applyResponsiveTabGrid(nav, className) {
    if (!nav || className !== 'ux-admin-tabs') return;
    const updateColumns = () => {
      const columns = window.innerWidth <= 700 ? 2 : 4;
      nav.style.setProperty('display', 'grid', 'important');
      nav.style.setProperty('grid-template-columns', 'repeat(' + columns + ', minmax(0, 1fr))', 'important');
      nav.style.setProperty('overflow', 'visible', 'important');
      nav.style.setProperty('scroll-snap-type', 'none', 'important');
      nav.style.setProperty('grid-auto-flow', 'row', 'important');
      nav.style.setProperty('grid-auto-columns', 'auto', 'important');
      nav.style.setProperty('grid-auto-rows', 'auto', 'important');
      nav.dataset.responsiveGridColumns = String(columns);
    };
    updateColumns();
    window.addEventListener('resize', updateColumns, { passive: true });
  }

  function buildTabs(host, items, className) {
    const nav = create('div', className, '');
    nav.setAttribute('role', 'tablist');
    const panels = new Map();
    items.forEach((item, index) => {
      const tab = create('button', 'ux-tab-button');
      tab.type = 'button';
      tab.dataset.uxTab = item.id;
      if (item.icon) {
        const icon = create('span', 'ux-tab-icon');
        icon.append(iconNode(item.icon));
        const label = create('span', 'ux-tab-label', item.label);
        tab.append(icon, label);
      } else {
        tab.textContent = item.label;
      }
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-selected', String(index === 0));
      tab.tabIndex = index === 0 ? 0 : -1;
      const panel = create('section', 'ux-tab-panel');
      panel.dataset.uxPanel = item.id;
      panel.setAttribute('role', 'tabpanel');
      panel.hidden = index !== 0;
      panel.id = 'ux-panel-' + item.id;
      tab.setAttribute('aria-controls', panel.id);
      nav.append(tab);
      host.append(panel);
      panels.set(item.id, panel);
      tab.addEventListener('click', () => select(item.id));
    });
    function select(id) {
      if (!panels.has(id)) return;
      items.forEach(item => {
        const tab = nav.querySelector('[data-ux-tab="' + item.id + '"]');
        const panel = panels.get(item.id);
        const active = item.id === id;
        tab.classList.toggle('is-active', active);
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panel.hidden = !active;
        panel.setAttribute('aria-hidden', String(!active));
        if (active) requestAnimationFrame(() => panel.classList.add('ux-tab-enter'));
      });
      nav.dataset.activeTab = id;
    }
    nav.addEventListener('click', event => {
      const tab = event.target.closest('[data-ux-tab]');
      if (!tab || !nav.contains(tab)) return;
      select(tab.dataset.uxTab);
    });
    nav.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      const tabs = [...nav.querySelectorAll('[role="tab"]')];
      const current = tabs.indexOf(document.activeElement);
      if (current < 0) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
        : (current + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
      tabs[next].focus();
      tabs[next].click();
    });
    host.prepend(nav);
    applyResponsiveTabGrid(nav, className);
    return { nav, panels, select };
  }

  let uxServicesTabs = null;

  function buildServicesTabs() {
    const view = $('#view-services');
    if (!view || view.dataset.uxOrganized === 'true') return;
    view.dataset.uxOrganized = 'true';
    let header = view.querySelector(':scope > .life-hub-heading, :scope > .section-header') ||
      view.querySelector('.life-hub-heading, .section-header');
    if (!header) {
      header = create('div', 'life-hub-heading ux-services-page-heading');
      const headingCopy = create('div');
      headingCopy.append(
        create('h2', 'section-title', 'الخدمات والوظائف'),
        create('p', 'section-sub', 'دليل الخدمات، فرص العمل، التعليم والبلاغات المجتمعية'),
        create('p', 'small muted', 'ابدأ من الاختصار المناسب، وتبدّل الأقسام دون تكديس النماذج فوق بعضها.')
      );
      header.append(headingCopy);
    } else {
      header.classList.add('ux-services-page-heading');
      if (!header.querySelector('h2')) {
        header.prepend(create('h2', 'section-title', 'الخدمات والوظائف'));
      }
    }
    if (!header.id) header.id = 'servicesPageHeading';
    const stage = create('div', 'ux-services-hub');
    stage.setAttribute('aria-labelledby', header.id);
    view.insertBefore(stage, header.parentElement === view ? header : view.firstChild);
    stage.append(header);
    const tabs = buildTabs(stage, [
      { id: 'expat', label: 'اطلب لعائلتك', icon: 'heart' },
      { id: 'facilities', label: 'المرافق والخدمات', icon: 'home' },
      { id: 'requests', label: 'الحرفيون والطلبات', icon: 'tools' },
      { id: 'jobs', label: 'الوظائف والمهارات', icon: 'book' },
      { id: 'community', label: 'المفقودات والمبادرات', icon: 'sparkles' }
    ], 'ux-services-tabs');
    tabs.nav.before(header);
    tabs.nav.setAttribute('aria-label', 'اختصارات الخدمات والوظائف');
    tabs.nav.dataset.servicesShortcutBar = 'true';
    const move = (selector, tab) => {
      const node = $(selector);
      if (node) tabs.panels.get(tab)?.append(node);
      return node;
    };
    move('#expatHub', 'expat');
    move('#hubaishFieldServices', 'facilities');
    move('#smartWinWinHub', 'requests');
    move('#hubaishJobsPanel', 'jobs');
    move('#hubaishServicesPanel', 'facilities');
    move('[data-services-action="students"]', 'facilities');
    move('#servicesContent', 'facilities');
    move('.community-bulletins', 'community');
    move('.community-activity', 'community');
    move('#communityContributePanel', 'community');
    move('.community-initiatives', 'community');
    move('#communityLostFormCard', 'community');
    move('#reliefwebUpdates', 'community');
    const lost = $('#communityLostFormCard');
    if (lost) {
      const trigger = create('button', 'btn-primary ux-form-launch', 'إرسال بلاغ مفقودات أو معثورات');
      trigger.type = 'button';
      trigger.id = 'uxOpenLostForm';
      lost.before(trigger);
      openDrawer(lost, 'بلاغ المفقودات والمعثورات', [trigger]);
    }
    uxServicesTabs = tabs;
    window.HubaishUXOpenServices = id => uxServicesTabs?.select(id || 'facilities');
    tabs.select('facilities');
  }

  function buildDailyTools() {
    const view = $('#view-home');
    if (!view || view.dataset.uxDailyTools === 'true' || view.querySelector('.home-daily-tools')) return;
    const prayer = $('.prayer-card', view);
    const qibla = $('.qibla-card', view);
    const exchange = $('.exchange-card', view);
    const weather = $('.weather-card', view);
    if (![prayer, qibla, exchange, weather].every(Boolean)) return;
    view.dataset.uxDailyTools = 'true';
    const widget = create('section', 'ux-daily-tools');
    const heading = create('header', 'ux-daily-heading');
    heading.append(
      create('strong', 'ux-daily-heading-copy', 'أدوات حبيش اليومية'),
      create('p', 'ux-daily-subtitle', 'الصلاة والقبلة والطقس وتحويل العملات في مساحة واحدة')
    );
    widget.append(heading);
    const tabs = buildTabs(widget, [
      { id: 'prayer', label: 'الصلاة' },
      { id: 'qibla', label: 'القبلة' },
      { id: 'weather', label: 'الطقس' },
      { id: 'exchange', label: 'الصرف' }
    ], 'ux-daily-tabs');
    tabs.panels.get('prayer').append(prayer);
    tabs.panels.get('qibla').append(qibla);
    tabs.panels.get('weather').append(weather);
    tabs.panels.get('exchange').append(exchange);
    const emptyGrid = $('.life-tools-grid', view);
    if (emptyGrid && !emptyGrid.children.length) emptyGrid.remove();
    const searchHelp = $('#unifiedSearchHelp', view);
    const shortcuts = $('.flagship-shortcuts', view);
    if (searchHelp) searchHelp.before(widget);
    else if (shortcuts) shortcuts.before(widget);
    else view.append(widget);
    const quick = $('.flagship-shortcuts-grid', view);
    if (quick) {
      quick.classList.add('ux-quick-pills');
      quick.setAttribute('aria-label', 'اختصارات سريعة لأقسام الدليل');
    }
    tabs.select('prayer');
  }

  function buildAdminTabs() {
    const admin = $('#cloudAdminPanel');
    if (!admin || admin.dataset.uxTabsReady === 'true') return;
    admin.dataset.uxTabsReady = 'true';
    const header = admin.querySelector('.cloud-admin-top');
    const stage = create('div', 'ux-admin-hub');
    if (header?.nextSibling) admin.insertBefore(stage, header.nextSibling);
    else admin.prepend(stage);
    const tabs = buildTabs(stage, [
      { id: 'requests', label: 'الطلبات والبلاغات', icon: 'list' },
      { id: 'publish', label: 'نشر إعلان سريع', icon: 'plus' },
      { id: 'encyclopedia', label: 'إدارة الموسوعة', icon: 'grid' },
      { id: 'system', label: 'حالة النظام', icon: 'settings' }
    ], 'ux-admin-tabs');
    const panels = tabs.panels;
    const move = (selector, tab) => {
      const node = $(selector, admin);
      if (node) panels.get(tab)?.append(node);
      return node;
    };
    move('#communitySubmissionReview', 'requests');
    const direct = create('section', 'cloud-editor ux-direct-requests-review');
    direct.id = 'directRequestsReview';
    const title = create('h4', 'item-title', 'طلبات الزبائن والمغتربين والطلبات المباشرة');
    title.id = 'directRequestsReviewTitle';
    const actions = create('div', 'card-actions');
    const refresh = create('button', 'btn-secondary', 'تحديث الطلبات');
    refresh.type = 'button';
    refresh.id = 'directRequestsRefresh';
    const status = create('span', 'small muted', 'تُحمّل الطلبات بعد التحقق من جلسة المشرف.');
    status.id = 'directRequestsStatus';
    status.setAttribute('role', 'status');
    const list = create('div', 'cloud-list');
    list.id = 'directRequestReviewList';
    list.setAttribute('aria-live', 'polite');
    actions.append(refresh, status);
    direct.append(title, actions, list);
    panels.get('requests').append(direct);
    move('#communityReportReview', 'requests');
    move('#communityAutoPublishedReview', 'requests');
    move('#cloudPhotoReviewPanel', 'requests');
    const superAdminGate = move('#cloudSuperAdminPanel', 'requests');
    move('#communityBulletinAdmin', 'publish');
    const dailyRatesAdmin = move('#dailyRatesAdmin', 'publish');
    if (dailyRatesAdmin) {
      const syncRatesAccess = () => { dailyRatesAdmin.hidden = !superAdminGate || superAdminGate.classList.contains('hidden'); };
      syncRatesAccess();
      if (superAdminGate) new MutationObserver(syncRatesAccess).observe(superAdminGate, { attributes: true, attributeFilter: ['class'] });
    }
    const overview = admin.querySelector('.cloud-dashboard-overview');
    if (overview) panels.get('encyclopedia').append(overview);
    move('#cloudQuickAddStudio', 'encyclopedia');
    move('#cloudContentEditor', 'encyclopedia');
    const manager = admin.querySelector('.cloud-manager-section');
    if (manager) panels.get('encyclopedia').append(manager);
    // The new four-panel admin hub owns every editor and review queue. Remove
    // the now-empty legacy subtab shell so administrators see one navigation system.
    admin.querySelector('.cloud-admin-tabs')?.remove();
    const system = create('section', 'ux-system-status');
    system.innerHTML = '<div class="ux-system-row"><div><strong>اتصال Cloudflare Worker</strong><p id="uxWorkerStatus" role="status">لم يُجرَ الفحص بعد.</p></div><button type="button" class="btn-secondary" id="uxWorkerCheck">فحص الاتصال</button></div><div class="ux-system-row"><div><strong>قناة واتساب الإدارية</strong><p id="uxAdminWhatsappStatus" role="status">يجري التحقق من إعداد ADMIN_WHATSAPP.</p></div><span class="ux-system-state">إعداد اختياري</span></div><p class="small muted">لا يُعرض رقم الإدارة في لوحة الحالة. تُقرأ حالة التهيئة من إعداد Worker العام.</p>';
    panels.get('system').append(system);
    $('#uxWorkerCheck')?.addEventListener('click', () => $('#workerHealthRefresh')?.click());
    const updateSystem = () => {
      const worker = $('#workerHealthStatus')?.textContent || $('#cloudStatus')?.textContent || 'لم يُجرَ الفحص بعد.';
      const workerNode = $('#uxWorkerStatus');
      if (workerNode) workerNode.textContent = worker;
      const routeStatus = $('#wwhGoldRouteStatus')?.textContent || '';
      const whatsappNode = $('#uxAdminWhatsappStatus');
      if (whatsappNode) {
        if (/قناة التواصل الإدارية متاحة/.test(routeStatus)) whatsappNode.textContent = 'مفعّلة في إعداد Worker.';
        else if (/لم تُفعّل الإدارة رقم واتساب/.test(routeStatus)) whatsappNode.textContent = 'غير مفعّلة. تبقى نماذج التواصل الخاصة متاحة.';
        else whatsappNode.textContent = 'لم يُتحقق من الإعداد بعد.';
      }
    };
    updateSystem();
    ['workerHealthStatus', 'cloudStatus', 'wwhGoldRouteStatus'].forEach(id => {
      const node = $('#' + id);
      if (node) new MutationObserver(updateSystem).observe(node, { childList: true, subtree: true, characterData: true });
    });
    refresh.addEventListener('click', () => window.HubaishAdminRequests?.refresh?.());

    const quickActions = create('section', 'ux-admin-quick-actions');
    quickActions.setAttribute('aria-label', 'الاختصارات السريعة للمشرف');
    const quickHeading = create('div', 'ux-admin-quick-heading');
    quickHeading.append(
      create('strong', '', 'مهام المشرف السريعة'),
      create('span', 'small muted', 'اختصارات لوحة المفاتيح: Alt + 1 إلى 4 · / للبحث')
    );
    const quickGrid = create('div', 'ux-admin-quick-grid');
    const quickAction = (id, label, shortcut, icon, handler, ariaShortcut = shortcut) => {
      const button = create('button', 'ux-admin-quick-action');
      button.type = 'button';
      button.dataset.adminQuick = id;
      if (ariaShortcut) button.setAttribute('aria-keyshortcuts', ariaShortcut);
      button.title = shortcut ? label + ' · ' + shortcut : label;
      const glyph = create('span', 'ux-admin-quick-icon');
      glyph.append(iconNode(icon));
      const copy = create('span', 'ux-admin-quick-copy');
      copy.append(create('strong', '', label));
      if (shortcut) copy.append(create('kbd', 'ux-admin-shortcut', shortcut));
      button.append(glyph, copy);
      button.addEventListener('click', handler);
      quickGrid.append(button);
      return button;
    };
    const goToAdmin = (tab, target) => {
      tabs.select(tab);
      requestAnimationFrame(() => {
        target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    };
    quickAction('review', 'مراجعة الطلبات', 'Alt+1', 'list', () => goToAdmin('requests', $('#communitySubmissionReview')));
    quickAction('reports', 'إدارة البلاغات', '', 'flag', () => goToAdmin('requests', $('#communityReportReview')));
    const ratesShortcut = quickAction('rates', 'تحديث أسعار الصرف', 'Alt+2', 'trend', () => goToAdmin('publish', dailyRatesAdmin));
    quickAction('search', 'البحث في المحتوى', 'Alt+3 · /', 'search', () => {
      goToAdmin('encyclopedia', $('#cloudAdminStats'));
      requestAnimationFrame(() => $('#cloudContentSearch')?.focus({ preventScroll: true }));
    }, 'Alt+3');
    quickAction('refresh', 'تحديث القوائم', '', 'refresh', () => $('#cloudRefreshBtn')?.click());
    quickAction('system', 'حالة الاتصال', 'Alt+4', 'activity', () => goToAdmin('system', $('#uxWorkerStatus')));
    quickActions.append(quickHeading, quickGrid);
    tabs.nav.before(quickActions);

    const syncRatesShortcut = () => {
      ratesShortcut.hidden = !superAdminGate || superAdminGate.classList.contains('hidden');
    };
    syncRatesShortcut();
    if (superAdminGate) new MutationObserver(syncRatesShortcut).observe(superAdminGate, { attributes: true, attributeFilter: ['class'] });

    const keyboardHandler = event => {
      const activeMoreTab = $('#view-more')?.dataset.activeMoreTab;
      if (activeMoreTab !== 'admin' && !admin.contains(document.activeElement)) return;
      const target = event.target;
      const typing = target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (!event.ctrlKey && !event.metaKey && !event.shiftKey && event.altKey) {
        const shortcuts = { '1': 'requests', '2': 'publish', '3': 'encyclopedia', '4': 'system' };
        const tab = shortcuts[event.key];
        if (tab) {
          event.preventDefault();
          const anchors = {
            requests: $('#communitySubmissionReview'),
            publish: dailyRatesAdmin?.hidden ? $('#communityBulletinAdmin') : dailyRatesAdmin,
            encyclopedia: $('#cloudAdminStats'),
            system: $('#uxWorkerStatus')
          };
          goToAdmin(tab, anchors[tab]);
          return;
        }
      }
      if (!typing && !event.altKey && !event.ctrlKey && !event.metaKey && event.key === '/') {
        event.preventDefault();
        goToAdmin('encyclopedia', $('#cloudAdminStats'));
        requestAnimationFrame(() => $('#cloudContentSearch')?.focus({ preventScroll: true }));
      }
    };
    document.addEventListener('keydown', keyboardHandler);

    const countRows = (listId, pendingOnly = false) => {
      const listNode = $('#' + listId);
      if (!listNode) return 0;
      return [...listNode.children].filter(node =>
        node.matches('article, .cloud-admin-row') &&
        (!pendingOnly || !node.dataset.status || node.dataset.status === 'pending')
      ).length;
    };
    const counters = [
      ['communitySubmissionList', 'communitySubmissionReviewTitle', true],
      ['directRequestReviewList', 'directRequestsReviewTitle', true],
      ['communityReportList', 'communityReportReviewTitle', true],
      ['communityAutoPublishedList', 'communityAutoPublishedReviewTitle', false],
      ['cloudPhotoReviewList', 'cloudPhotoReviewTitle', true],
      ['goldPartnerRequestList', 'goldPartnerRequestTitle', true]
    ];
    counters.forEach(([listId, titleId, pendingOnly]) => {
      const listNode = $('#' + listId);
      const titleNode = $('#' + titleId);
      if (!listNode || !titleNode) return;
      let badge = titleNode.querySelector('[data-ux-counter="' + listId + '"]');
      if (!badge) {
        badge = create('span', 'ux-live-count', '0');
        badge.dataset.uxCounter = listId;
        titleNode.append(badge);
      }
      const update = () => {
        const count = countRows(listId, pendingOnly);
        badge.textContent = String(count);
        badge.setAttribute('aria-label', pendingOnly ? count + ' طلبات معلقة' : count + ' عناصر منشورة');
        badge.dataset.count = String(count);
      };
      new MutationObserver(update).observe(listNode, { childList: true, subtree: true });
      update();
    });
    const tabCounters = [
      {
        id: 'requests',
        nodes: ['communitySubmissionList', 'directRequestReviewList', 'communityReportList', 'cloudPhotoReviewList'],
        value: () => ['communitySubmissionList', 'directRequestReviewList', 'communityReportList', 'cloudPhotoReviewList']
          .reduce((sum, id) => sum + countRows(id, true), 0)
      },
      {
        id: 'publish',
        nodes: ['communityBulletinsList'],
        value: () => [...($('#communityBulletinsList')?.children || [])].filter(node => node.matches('.community-bulletin')).length
      },
      {
        id: 'encyclopedia',
        nodes: ['cloudAdminStats'],
        value: () => [...($('#cloudAdminStats')?.querySelectorAll('.cloud-stat-tile strong') || [])]
          .reduce((sum, node) => sum + (Number(node.textContent) || 0), 0)
      },
      {
        id: 'system',
        nodes: ['workerHealthStatus', 'wwhGoldRouteStatus'],
        value: () => /متصل|connected|جاهز/i.test($('#workerHealthStatus')?.textContent || '') ? 1 : 0
      }
    ];
    tabCounters.forEach(counter => {
      const tab = tabs.nav.querySelector('[data-ux-tab="' + counter.id + '"]');
      if (!tab) return;
      const badge = create('span', 'ux-live-count', '0');
      badge.dataset.uxTabCount = counter.id;
      tab.append(badge);
      const update = () => {
        const count = Math.max(0, counter.value());
        badge.textContent = String(count);
        badge.setAttribute('aria-label', count + ' عناصر');
      };
      counter.nodes.forEach(id => {
        const node = $('#' + id);
        if (node) new MutationObserver(update).observe(node, { childList: true, subtree: true, characterData: true });
      });
      update();
    });
    tabs.select('requests');
  }

  function openDrawer(node, title, triggers) {
    if (!node || node.dataset.uxDrawerReady === 'true') return null;
    node.dataset.uxDrawerReady = 'true';
    const placeholder = document.createComment('ux-drawer-placeholder');
    node.parentNode?.insertBefore(placeholder, node);
    const dialog = create('dialog', 'ux-drawer');
    dialog.setAttribute('aria-label', title);
    const shell = create('div', 'ux-drawer-shell');
    const head = create('header', 'ux-drawer-head');
    head.append(create('h3', '', title));
    const close = create('button', 'ux-drawer-close', 'إغلاق');
    close.type = 'button';
    close.setAttribute('aria-label', 'إغلاق النافذة');
    head.append(close);
    shell.append(head, node);
    dialog.append(shell);
    document.body.append(dialog);
    const open = () => {
      shell.append(node);
      node.hidden = false;
      if (node.matches('details')) node.open = true;
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      close.focus({ preventScroll: true });
    };
    const restore = () => {
      if (node.matches('details')) node.open = false;
      else node.hidden = true;
      placeholder.parentNode?.insertBefore(node, placeholder.nextSibling);
    };
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('cancel', event => { event.preventDefault(); dialog.close(); });
    dialog.addEventListener('close', restore);
    (triggers || []).filter(Boolean).forEach(trigger => trigger.addEventListener('click', event => {
      event.preventDefault();
      open();
    }));
    return { open, dialog, node };
  }

  function setupDrawers() {
    const listing = $('#jobListingForm')?.closest('details');
    if (listing) openDrawer(listing, 'أعلن عن وظيفة شاغرة', [$('#jobAddButton')]);
    const seeker = $('#jobSeekerForm')?.closest('details');
    if (seeker) {
      const actions = $('#hubaishJobsPanel')?.querySelector('.job-section-actions');
      const trigger = create('button', 'btn-secondary ux-form-launch', 'سجّل سيرتك ومهاراتك');
      trigger.type = 'button';
      trigger.id = 'uxOpenSeekerForm';
      actions?.append(trigger);
      openDrawer(seeker, 'تسجيل السيرة والمهارات', [trigger]);
    }
    const serviceCard = $('#serviceContributionForm')?.closest('.service-form-card');
    if (serviceCard) openDrawer(serviceCard, 'إضافة مدرسة أو صيدلية أو محل أو خدمة', [$('#openServiceContribution')]);
    const marketForm = $('#marketListingForm');
    const marketContent = $('#marketFormContent');
    const marketView = $('#view-market');
    if (marketForm && marketContent && marketView) {
      const trigger = create('button', 'btn-primary ux-form-launch', 'أضف محلاً أو إعلاناً للسوق');
      trigger.type = 'button';
      trigger.id = 'uxOpenMarketForm';
      (marketView.querySelector('.section-header') || marketView.firstElementChild)?.after(trigger);
      const marketDrawer = openDrawer(marketContent, 'إضافة محل أو إعلان بيع وشراء', [trigger, $('#marketAddButton')]);
      if (marketDrawer) {
        window.addEventListener('hubaish:marketplace-updated', () => {
          if (marketDrawer.dialog.open) marketDrawer.dialog.close();
        });
      }
    }
  }

  function setupCurrencyPresets() {
    const amount = $('#currencyAmount');
    if (!amount) return;
    document.querySelectorAll('[data-currency-preset]').forEach(button => button.addEventListener('click', () => {
      amount.value = button.dataset.currencyPreset;
      amount.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelectorAll('[data-currency-preset]').forEach(item => item.classList.toggle('is-active', item === button));
    }));
  }

  function setupAdminAdvancedFields() {
    const form = $('#cloudContentForm');
    if (!form || form.dataset.uxAdvancedReady === 'true') return;
    form.dataset.uxAdvancedReady = 'true';
    const details = create('details', 'ux-admin-advanced');
    details.append(create('summary', '', 'خيارات متقدمة · الترجمات والإحداثيات والارتفاع'));
    const grid = create('div', 'ux-admin-advanced-grid');
    [...form.querySelectorAll('input[id], textarea[id], select[id]')]
      .filter(control => /(?:En|Tr|Fr|Elevation|Latitude|Longitude)$/.test(control.id))
      .forEach(control => {
        const label = control.closest('label');
        if (label?.parentNode) grid.append(label);
      });
    details.append(grid);
    form.append(details);
  }

  function setupMotion() {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const elements = [...document.querySelectorAll('.item-card, .life-tool-card, .library-record-card, .cloud-editor, .wwh-request-card, .book-cover-card')]
      .filter(node => !node.closest('.ux-drawer') && !node.matches('.knowledge-submission-panel') && !node.querySelector('#marketListingForm'));
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('ux-entered');
      observer.unobserve(entry.target);
    }), { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    elements.forEach((node, index) => {
      node.style.setProperty('--ux-stagger', Math.min(index % 6, 5) * 55 + 'ms');
      observer.observe(node);
    });
  }

  function initialize() {
    buildServicesTabs();
    buildDailyTools();
    buildAdminTabs();
    setupDrawers();
    setupCurrencyPresets();
    setupAdminAdvancedFields();
    setupMotion();
  }
  // Base app.js re-parents the legacy panels during DOMContentLoaded.
  // Wait for that pass before building the new service tabs, otherwise app.js
  // can move a panel back out of its newly-created tab after this initializer.
  if (document.readyState === 'complete') initialize();
  else document.addEventListener('DOMContentLoaded', initialize, { once: true });
})();