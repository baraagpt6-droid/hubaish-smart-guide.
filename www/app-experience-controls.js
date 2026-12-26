'use strict';
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const visible = n => !!(n && !n.hidden && n.getClientRects().length &&
    getComputedStyle(n).visibility !== 'hidden' && getComputedStyle(n).display !== 'none');
  const arabic = () => !document.documentElement.lang || /^ar\b/i.test(document.documentElement.lang);
  let lastExit = 0, toastTimer;
  const files = new WeakMap(), opened = new WeakMap();
  let order = 0, scheduled = false, previousOverlays = new Set();
  const dirtyRoots = new Set();
  const translatedText = new Map(), translatedAttrs = new Map();
  const overlays = 'dialog[open],.ux-drawer[open],.modal-backdrop.open,.ug-modal-backdrop:not([hidden]),' +
    '.ug-profile-backdrop:not([hidden]),.heritage-lightbox:not([hidden]),' +
    '#communityNearbyPanel:not([hidden]),#updatesPanel:not([hidden]),' +
    '#languagePickerMenu:not([hidden]),.custom-select-backdrop:not([hidden]),.hubaish-quick-fab-wrap.is-open';
  const labels = new Map([
    ['HUBAISH', 'حُبيش'], ['HUBAISH DISTRICT', 'مديرية حُبيش'],
    ['Sub-districts', 'العُزل'], ['Sub-district', 'العزلة'], ['Services', 'الخدمات'],
    ['Choose File', 'اختر ملفاً'], ['Choose Files', 'اختر ملفات'],
    ['No file chosen', 'لم يُختر ملف'], ['Facebook', 'فيسبوك'],
    ['Home', 'الرئيسية'], ['Settings', 'الإعدادات'], ['Close', 'إغلاق'],
    ['Search', 'بحث'], ['Cancel', 'إلغاء'],
    ['HUBAISH BOOK EXCHANGE', 'تبادل كتب حُبيش'], ['RELIEFWEB • YEMEN', 'ريليف ويب · اليمن'],
    ['VERIFIED SOURCES', 'المصادر الموثقة'], ['HUBAISH JOBS & SKILLS', 'وظائف ومهارات حُبيش'],
    ['HUBAISH DISTRICT FACTBOOK', 'حقائق مديرية حُبيش'], ['HUBAISH SERVICES DIRECTORY', 'دليل خدمات حُبيش'],
    ['HUBAISH EXPLORER', 'مستكشف حُبيش'], ['HUBAISH SMART GUIDE', 'دليل حُبيش الذكي'],
    ['Hubaish Guide', 'دليل حُبيش'], ['Facebook Hubaish community', 'مجتمع حُبيش على فيسبوك'],
    ['المركز الصحي حبيش (Markaz Sihhi Hubaysh)', 'المركز الصحي حُبيش']
  ]);
  const iconPaths = {
    group:'M16 20v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2z M14 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M17 4a4 4 0 0 1 0 8 M18 14a4 4 0 0 1 4 4v2',
    external:'M13 4h7v7 M20 4l-9 9 M10 5H5v15h15v-5',
    camera:'M4 8h4l2-3h4l2 3h4v12H4z M15.5 14a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
    crown:'M3 8l5 4 4-7 4 7 5-4-2 10H5z M6 21h12',
    leaf:'M20 4C9 4 4 8 5 15c5 5 14 2 15-11z M4 21L16 9',
    moon:'M19 15A8 8 0 0 1 9 5a8 8 0 1 0 10 10z M17 3v5 M14.5 5.5h5',
    frame:'M4 4h16v16H4z M7 7h10v10H7z M4 9l5-5 M15 20l5-5',
    search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0z M14.5 14.5L21 21',
    save:'M5 3h12l4 4v14H3V3z M7 3v7h9V3 M7 21v-7h10v7',
    share:'M8 12l9-6 M8 12l9 6 M8 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0 M21 5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0 M21 19a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
    bookmark:'M6 3h12v18l-6-4-6 4z', close:'M6 6l12 12 M18 6L6 18',
    book:'M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3z M12 7v14',
    refresh:'M20 8a8 8 0 0 0-14-3L3 8 M3 3v5h5 M4 16a8 8 0 0 0 14 3l3-3 M21 21v-5h-5'
  };
  function makeIcon(name) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('class','hb-line-icon');
    svg.setAttribute('aria-hidden','true');
    const path = document.createElementNS(ns,'path');
    path.setAttribute('d',iconPaths[name] || iconPaths.frame);
    svg.append(path); return svg;
  }
  window.HubaishLineIcon = makeIcon;
  const actionIcons = new Map([
    ['بحث','search'], ['المحفوظات','bookmark'], ['المفضلة','bookmark'],
    ['المكتبة','book'], ['إغلاق','close'], ['إلغاء','close'], ['حفظ','save'],
    ['مشاركة','share'], ['تصدير','share'], ['تحديث','refresh']
  ]);
  function decorateActions(root = document.body) {
    const buttons = [...(root.matches?.('button') ? [root] : []), ...$$('button',root)];
    buttons.forEach(button => {
      if (button.querySelector('svg,img,span') || button.hasAttribute('data-action-icon')) return;
      const icon = actionIcons.get(button.textContent.trim());
      if (icon) { button.dataset.actionIcon = icon; button.prepend(makeIcon(icon)); }
    });
  }
  function translate(text) {
    if (!arabic() || !text) return text;
    const trimmed = text.trim();
    if (labels.has(trimmed)) return text.replace(trimmed, labels.get(trimmed));
    return text.replace(/\bHUBAISH DISTRICT\b/g, 'مديرية حُبيش').replace(/\bHUBAISH\b/g, 'حُبيش');
  }
  function localize(root = document.body) {
    if (!arabic()) {
      translatedText.forEach((entry,node) => { if (node.isConnected && node.nodeValue === entry.next) node.nodeValue=entry.old; });
      translatedAttrs.forEach((entries,node) => entries.forEach((entry,attr) => {
        if (node.isConnected && node.getAttribute(attr) === entry.next) node.setAttribute(attr,entry.old);
      }));
      translatedText.clear(); translatedAttrs.clear(); return;
    }
    const translateNode = node => {
      if (node.parentElement?.closest('script,style,textarea,code,select,#appSplash,[contenteditable],[data-user-content]')) return;
      const next = translate(node.nodeValue);
      if (next !== node.nodeValue) { translatedText.set(node,{old:node.nodeValue,next}); node.nodeValue = next; }
    };
    if (root.nodeType === Node.TEXT_NODE) { translateNode(root); return; }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) translateNode(node);
    const selector = '[placeholder],[aria-label],[title]';
    const elements = [...(root.matches?.(selector) ? [root] : []), ...$$(selector,root)];
    elements.forEach(el => {
      if (el.closest('#appSplash')) return;
      for (const attr of ['placeholder', 'aria-label', 'title']) {
        const value = el.getAttribute(attr), next = translate(value);
        if (value && next !== value) {
          if (!translatedAttrs.has(el)) translatedAttrs.set(el,new Map());
          translatedAttrs.get(el).set(attr,{old:value,next}); el.setAttribute(attr, next);
        }
      }
    });
  }
  function enhanceFile(input) {
    if (files.has(input) || input.hidden || getComputedStyle(input).display === 'none') return;
    const wrap = make('span', 'hubaish-file-control');
    const button = make('button', 'hubaish-file-button', 'اختر صورة من الاستوديو');
    button.type = 'button';
    const status = make('span', 'hubaish-file-status', 'لم تُختر صورة');
    input.classList.add('hubaish-native-choice'); input.tabIndex = -1;
    input.insertAdjacentElement('afterend', wrap); wrap.append(button, status); files.set(input, wrap);
    button.addEventListener('click', event => { event.preventDefault(); event.stopPropagation(); input.click(); });
    input.addEventListener('change', () => { status.textContent = [...(input.files || [])].map(f=>f.name).join('، ') || 'لم يُختر ملف'; });
    if (!input.accept.includes('image')) {
      button.textContent = 'اختر ملفاً'; status.textContent = 'لم يُختر ملف';
    } else button.prepend(makeIcon('camera'));
  }
  function activeOverlays() {
    return $$(overlays).filter(visible);
  }
  function refreshOverlayState() {
    const list = activeOverlays();
    list.forEach(n => { if (!previousOverlays.has(n)) opened.set(n, ++order); });
    previousOverlays = new Set(list);
    const hide = list.some(n => !n.matches('.hubaish-quick-fab-wrap'));
    if (document.body.classList.contains('hubaish-overlay-open') !== hide) document.body.classList.toggle('hubaish-overlay-open',hide);
  }
  function dismiss(node) {
    if (!node) return false;
    if (node.matches('.custom-select-backdrop')) { $('.custom-select-close', node)?.click(); return true; }
    if (node.matches('dialog')) { node.close(); return true; }
    if (node.id === 'updatesPanel') { $('#updatesBell')?.click(); return true; }
    if (node.id === 'languagePickerMenu') { $('#languagePickerButton')?.click(); return true; }
    if (node.id === 'communityNearbyPanel') { $('#communityNearbyClose')?.click(); return true; }
    if (node.matches('.hubaish-quick-fab-wrap')) { $('#hubaishQuickFabToggle')?.click(); return true; }
    if (node.matches('.heritage-lightbox')) { window.HubaishGallery?.close?.(); return true; }
    const close = $('[data-close],[data-smart-close],.ug-modal-close,.account-close,.experience-dialog-close,.heritage-lightbox-close,[aria-label*="إغلاق"],.ug-profile-sheet button', node);
    if (close) { close.click(); return true; }
    if (node.matches('.ug-profile-backdrop')) { node.hidden = true; return true; }
    if (node.id && typeof window.closeModal === 'function') { window.closeModal(node.id); return true; }
    return false;
  }
  function dismissTop() {
    const choice = $('.custom-select-backdrop:not([hidden])');
    if (visible(choice)) return dismiss(choice);
    const list = activeOverlays().sort((a,b) => {
      const topA = a.matches('dialog:modal') ? 1 : 0, topB = b.matches('dialog:modal') ? 1 : 0;
      return topB - topA || (opened.get(b)||0) - (opened.get(a)||0);
    });
    if (list.length && dismiss(list[0])) return true;
    const details = $$('details[open]').filter(n => n.dataset.hubaishOpened === 'true' && visible(n)).pop();
    if (details) { details.open = false; return true; }
    return false;
  }
  function hint(message) {
    let toast = $('#hubaishBackHint');
    if (!toast) { toast = make('div', 'hubaish-back-hint'); toast.id = 'hubaishBackHint'; toast.setAttribute('role','status'); document.body.append(toast); }
    toast.textContent = message; toast.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2200);
  }
  function back(native = false) {
    if (window.HubaishCloseQuickFab?.()) { lastExit=0; return; }
    if (dismissTop()) { lastExit = 0; return; }
    if (window.HubaishHoopoeGuide?.back?.()) { lastExit = 0; return; }
    if (window.HubaishUXMoreBack?.()) { lastExit = 0; return; }
    if (window.HubaishUXServicesBack?.()) { lastExit = 0; return; }
    if (window.HubaishHeritageNavigation?.back?.()) { lastExit = 0; return; }
    const home = $('#view-home');
    if (home && !home.classList.contains('active')) {
      if (typeof window.switchTab === 'function') window.switchTab('home');
      else $('.nav-btn[data-tab="home"]')?.click();
      window.scrollTo({top:0, behavior:'smooth'}); lastExit = 0; return;
    }
    if (native && Date.now() - lastExit < 2200) {
      lastExit = 0; window.Capacitor?.Plugins?.App?.exitApp?.(); return;
    }
    lastExit = Date.now();
    hint('اضغط مرة أخرى للخروج من التطبيق');
  }
  function scan() {
    scheduled = false;
    $$('input[type="file"]').forEach(enhanceFile);
    dirtyRoots.forEach(root => {
      if (!root.isConnected) return;
      localize(root);
      if (root.nodeType === Node.ELEMENT_NODE) decorateActions(root);
    });
    dirtyRoots.clear();
    refreshOverlayState();
  }
  function schedule(records) {
    for (const record of records) for (const node of record.addedNodes) {
      if (node.nodeType === Node.ELEMENT_NODE || node.nodeType === Node.TEXT_NODE) dirtyRoots.add(node);
    }
    if (!scheduled) { scheduled = true; requestAnimationFrame(scan); }
  }
  function init() {
    localize(); decorateActions(); scan();
    window.addEventListener('hubaish:languagechange', () => localize());
    new MutationObserver(schedule).observe(document.body, {subtree:true, childList:true, attributes:true,
      attributeFilter:['open','hidden','class','aria-expanded','disabled','selected','lang']});
    document.addEventListener('toggle', event => {
      if (event.target.matches?.('details')) event.target.dataset.hubaishOpened = String(event.target.open);
    }, true);
    document.addEventListener('click', event => {
      const target = event.target;
      if (target.matches?.('dialog[open]')) {
        const r = target.getBoundingClientRect();
        if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) {
          target.close(); event.preventDefault(); event.stopImmediatePropagation();
        }
      } else if (target.matches?.('.modal-backdrop.open,.ug-modal-backdrop,.ug-profile-backdrop,.heritage-lightbox')) {
        if (dismiss(target)) { event.preventDefault(); event.stopImmediatePropagation(); }
      }
    }, true);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && dismissTop()) { event.preventDefault(); event.stopImmediatePropagation(); }
    }, true);
    const guard = () => {
      if (!history.state?.hubaishBackGuard) history.pushState({...history.state, hubaishBackGuard:true}, '', location.href);
    };
    try { guard(); } catch {}
    window.addEventListener('popstate', () => { try { guard(); } catch {} back(false); });
    const app = window.Capacitor?.Plugins?.App;
    if (window.Capacitor?.getPlatform?.() === 'android' && app?.addListener) {
      try {
        const registration = app.addListener('backButton', () => back(true));
        registration?.catch?.(() => {});
      } catch {}
    }
  }
  window.HubaishBackNavigation = {back, dismissTop};
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true}); else init();
})();
