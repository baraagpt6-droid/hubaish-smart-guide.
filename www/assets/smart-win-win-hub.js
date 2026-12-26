'use strict';

(() => {
  const ROOT_ID = 'smartWinWinHub';
  const WORKER_URL = 'https://hubaish-cms.baraagpt6.workers.dev';
  const DISTRICT_URL = './data/district-profile.json';
  const STORAGE = {
    wallet: 'hubaish:win-win:wallet-id',
    walletSnapshot: 'hubaish:win-win:wallet-snapshot',
    requests: 'hubaish:win-win:requests-cache',
    districts: 'hubaish:win-win:districts-cache',
    outbox: 'hubaish:win-win:outbox',
    goldMessage: 'hubaish:win-win:gold-message'
  };
  const CATEGORY_LABELS = {
    craft: 'صيانة وحرف',
    delivery: 'توصيل وطلبات مغتربين',
    book: 'كتب ومكتبة',
    general: 'خدمات عامة'
  };
  const root = document.getElementById(ROOT_ID);
  if (!root) return;

  const $ = (selector, parent = root) => parent.querySelector(selector);
  const make = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) node.textContent = String(value);
    return node;
  };
  const readStore = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  };
  const writeStore = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  };
  const createId = () => {
    if (window.crypto?.randomUUID) return window.crypto.randomUUID();
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    const hex = [...bytes].map(value => value.toString(16).padStart(2, '0')).join('');
    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' + hex.slice(16, 20) + '-' + hex.slice(20);
  };
  let walletId = readStore(STORAGE.wallet, '');
  if (!/^[0-9a-f-]{36}$/i.test(walletId)) {
    walletId = createId();
    writeStore(STORAGE.wallet, walletId);
  }

  let districts = readStore(STORAGE.districts, []);
  let requests = readStore(STORAGE.requests, []);
  let wallet = readStore(STORAGE.walletSnapshot, {
    walletId,
    points: 0,
    earnedPoints: 0,
    referralCode: 'HB-' + walletId.replace(/-/g, '').slice(-6).toUpperCase(),
    level: 'مساهم جديد',
    levelProgress: 0,
    dailyRewardAvailable: false
  });
  let activeCategory = 'all';
  let activeTab = 'requests';
  let fuseIndex = null;
  let adminWhatsapp = null;
  let lastAssistantQuery = '';
  let goldCopyMessage = '';

  const setStatus = (selector, message, kind) => {
    const target = $(selector);
    if (!target) return;
    target.textContent = message || '';
    target.dataset.state = kind || 'info';
  };
  const toast = (message, celebrate = false) => {
    const target = document.getElementById('toast');
    if (!target) return;
    target.textContent = message;
    target.classList.toggle('wwh-toast-celebrate', Boolean(celebrate));
    target.classList.add('show');
    window.clearTimeout(toast.timer);
    toast.timer = window.setTimeout(() => {
      target.classList.remove('show', 'wwh-toast-celebrate');
    }, 2800);
  };
  const normalize = value => {
    if (window.HubaishSearch?.normalize) return window.HubaishSearch.normalize(value);
    return String(value || '').toLocaleLowerCase('ar')
      .replace(/[إأآٱا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[\u064B-\u065F\u0670ـ]/g, '').replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ').trim();
  };
  const escapePhone = value => String(value || '').replace(/\D/g, '');
  const validPhone = value => /^\d{8,15}$/.test(escapePhone(value));
  const openWhatsapp = (phone, message) => {
    const digits = escapePhone(phone);
    if (!validPhone(digits)) {
      toast('رقم واتساب غير صالح.');
      return;
    }
    const url = 'https://wa.me/' + digits + '?text=' + encodeURIComponent(message || '');
    window.open(url, '_blank', 'noopener,noreferrer');
  };
  const copyText = async value => {
    const text = String(value || '');
    if (!text) return false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        toast('تم النسخ.');
        return true;
      }
    } catch {
      // Continue with the editable fallback.
    }
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    field.remove();
    if (copied) toast('تم النسخ.');
    return copied;
  };
  const api = async (path, options = {}) => {
    const request = {
      method: options.method || 'GET',
      cache: 'no-store',
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {})
      },
      ...(options.body ? { body: JSON.stringify(options.body) } : {})
    };
    if (window.HubaishApi?.fetchJSON) {
      return window.HubaishApi.fetchJSON(WORKER_URL + path, request, 15000);
    }
    const response = await fetch(WORKER_URL + path, request);
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(body.error || 'تعذر الاتصال بالخدمة.');
      error.status = response.status;
      throw error;
    }
    return body;
  };

  function updateWallet(next) {
    if (!next || next.walletId !== walletId) return;
    wallet = next;
    writeStore(STORAGE.walletSnapshot, wallet);
    renderWallet();
  }

  function renderWallet() {
    $('#wwhPoints').textContent = String(Math.max(0, Number(wallet.points) || 0));
    $('#wwhLevel').textContent = wallet.level || 'مساهم جديد';
    $('#wwhProgressText').textContent = String(wallet.levelProgress || 0) + '%';
    $('#wwhProgressBar').style.width = Math.max(0, Math.min(100, Number(wallet.levelProgress) || 0)) + '%';
    $('#wwhNextLevel').textContent = Number(wallet.pointsToNextLevel) > 0
      ? 'باقي ' + wallet.pointsToNextLevel + ' نقاط للمستوى التالي'
      : 'وصلت إلى مستوى سفير دليل حبيش';
    $('#wwhReferralCode').textContent = wallet.referralCode || 'HB-———';
    const daily = $('#wwhDailyReward');
    daily.disabled = wallet.dailyRewardAvailable !== true;
    daily.textContent = daily.disabled ? 'تم جمع مكافأة اليوم' : 'مكافأة الدخول اليومي (+1 نقطة)';
    const pin = $('#wwhPinRequest');
    const available = Number(wallet.points) >= 5;
    pin.disabled = !available;
    if (!available) pin.checked = false;
    $('#wwhPinHint').textContent = available
      ? 'متاح لديك ' + wallet.points + ' نقاط. سيُخصم 5 عند نشر الطلب فقط.'
      : 'تحتاج إلى 5 نقاط مجانية. يمكنك جمع نقطة يومياً.';
  }

  function fillDistrictSelect(select, includeAll) {
    if (!select) return;
    const oldValue = select.value;
    const placeholder = includeAll ? 'كل عزل حبيش' : 'اختر عزلة من القائمة';
    select.replaceChildren();
    const first = make('option', '', placeholder);
    first.value = '';
    select.append(first);
    districts.forEach(name => {
      const option = make('option', '', name);
      option.value = name;
      select.append(option);
    });
    if (districts.includes(oldValue)) select.value = oldValue;
  }

  async function loadDistricts() {
    try {
      const response = await fetch(DISTRICT_URL, { cache: 'default', headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      if (data.schemaVersion !== 1 || data.scope !== 'مديرية حبيش، محافظة إب، الجمهورية اليمنية' ||
          !Array.isArray(data.subDistricts) || data.subDistricts.length !== 22) {
        throw new Error('قائمة العزل المرجعية غير مكتملة.');
      }
      districts = [...new Set(data.subDistricts.map(name => String(name).trim()).filter(Boolean))];
      if (districts.length !== 22) throw new Error('تكرار في قائمة العزل المرجعية.');
      writeStore(STORAGE.districts, districts);
    } catch (error) {
      if (districts.length !== 22) {
        setStatus('#wwhRequestsStatus', 'تعذر تحميل قائمة العزل. حاول تحديث الاتصال.', 'error');
      }
    }
    fillDistrictSelect($('#wwhDistrictFilter'), true);
    fillDistrictSelect($('#wwhRequestDistrict'), false);
    fillDistrictSelect($('#wwhGoldDistrict'), false);
  }

  function rebuildFuse() {
    const items = requests.filter(item => item && item.status !== 'pending-sync').map(item => ({
      ...item,
      categoryLabel: CATEGORY_LABELS[item.category] || ''
    }));
    fuseIndex = typeof window.Fuse === 'function'
      ? new window.Fuse(items, {
        keys: ['title', 'ownerName', 'district', 'categoryLabel'],
        threshold: 0.36,
        ignoreLocation: true,
        minMatchCharLength: 2
      })
      : null;
  }

  function filteredRequests(term = '') {
    let rows = requests.filter(item => item && (item.status === 'active' || item.status === 'pending-sync'));
    if (activeCategory !== 'all') rows = rows.filter(item => item.category === activeCategory);
    const district = $('#wwhDistrictFilter').value;
    if (district) rows = rows.filter(item => item.district === district);
    if (term.trim()) {
      if (fuseIndex) {
        const allowed = new Set(fuseIndex.search(term).map(result => result.item.id));
        rows = rows.filter(item => allowed.has(item.id));
      } else {
        const needle = normalize(term);
        rows = rows.filter(item => normalize([item.title, item.ownerName, item.district, CATEGORY_LABELS[item.category]].join(' ')).includes(needle));
      }
    }
    return rows.sort((a, b) => {
      const aPinned = a.status !== 'pending-sync' && a.pinned && Date.parse(a.pinnedUntil || '') > Date.now();
      const bPinned = b.status !== 'pending-sync' && b.pinned && Date.parse(b.pinnedUntil || '') > Date.now();
      return Number(bPinned) - Number(aPinned) || Date.parse(b.createdAt || 0) - Date.parse(a.createdAt || 0);
    });
  }

  function createRequestCard(item) {
    const card = make('article', 'wwh-request-card' + (item.status === 'pending-sync' ? ' is-pending' : ''));
    card.dataset.requestId = item.id;
    const head = make('div', 'wwh-request-head');
    head.append(make('span', 'wwh-category-label', CATEGORY_LABELS[item.category] || 'خدمات عامة'));
    if (item.status === 'pending-sync') head.append(make('span', 'wwh-pending-tag', 'بانتظار الاتصال'));
    else if (item.pinned && Date.parse(item.pinnedUntil || '') > Date.now()) {
      const badge = make('span', 'wwh-pinned-tag');
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('class', 'wwh-pin-icon'); icon.setAttribute('aria-hidden', 'true');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'm12 2.8 2.8 5.7 6.3.9-4.6 4.5 1.1 6.3-5.6-3-5.6 3 1.1-6.3L3 9.4l6.3-.9L12 2.8Z');
      path.setAttribute('fill', 'none'); path.setAttribute('stroke', 'currentColor'); path.setAttribute('stroke-width', '1.8'); path.setAttribute('stroke-linejoin', 'round');
      icon.append(path); badge.append(icon, document.createTextNode('مثبّت')); head.append(badge);
    }
    card.append(head);
    card.append(make('h5', 'wwh-request-title', item.title || 'طلب من حبيش'));
    card.append(make('p', 'wwh-request-location', 'الموقع: ' + (item.district || 'غير محدد')));
    card.append(make('p', 'wwh-request-owner', 'صاحب الطلب: ' + (item.ownerName || 'غير محدد')));
    const actions = make('div', 'wwh-request-actions');
    if (item.status === 'pending-sync') {
      actions.append(make('span', 'wwh-status-inline', 'سيُنشر بعد عودة الاتصال'));
    } else {
      const whatsapp = make('a', 'wwh-whatsapp-link', 'تواصل واتساب مباشر');
      whatsapp.href = 'https://wa.me/' + escapePhone(item.whatsapp) + '?text=' +
        encodeURIComponent('السلام عليكم، وصلتني عبر بوابة الطلبات المباشرة في دليل حبيش. بخصوص طلبك: ' + item.title);
      whatsapp.target = '_blank';
      whatsapp.rel = 'noopener noreferrer';
      whatsapp.referrerPolicy = 'no-referrer';
      actions.append(whatsapp);
      const report = make('button', 'wwh-report-button', 'إبلاغ');
      report.type = 'button';
      report.addEventListener('click', () => showReportForm(card, item));
      actions.append(report);
    }
    card.append(actions);
    return card;
  }

  function showReportForm(card, item) {
    if (card.querySelector('.wwh-report-form')) {
      card.querySelector('.wwh-report-form').remove();
      return;
    }
    const form = make('form', 'wwh-report-form');
    const label = make('label', 'wwh-field');
    label.append(make('span', '', 'سبب الإبلاغ'));
    const field = make('textarea', 'wwh-control');
    field.maxLength = 240;
    field.required = true;
    field.rows = 2;
    field.placeholder = 'اكتب سبباً واضحاً للإبلاغ';
    label.append(field);
    const submit = make('button', 'wwh-secondary-button', 'إرسال البلاغ');
    submit.type = 'submit';
    const status = make('p', 'wwh-form-status');
    status.setAttribute('role', 'status');
    form.append(label, submit, status);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const reason = field.value.trim();
      if (reason.length < 4) {
        status.textContent = 'اكتب سبباً من أربع حروف على الأقل.';
        return;
      }
      submit.disabled = true;
      try {
        await api('/api/direct-requests/report', {
          method: 'POST',
          body: { requestId: item.id, reason }
        });
        status.textContent = 'تم استلام البلاغ للمراجعة.';
        toast('وصل البلاغ إلى فريق الحماية المجتمعية.');
      } catch (error) {
        status.textContent = error.message;
        submit.disabled = false;
      }
    });
    card.append(form);
    field.focus();
  }

  function renderRequests() {
    const host = $('#wwhRequestList');
    const rows = filteredRequests($('#wwhSearch')?.value || '');
    host.replaceChildren();
    if (!rows.length) {
      const empty = make('div', 'wwh-empty');
      empty.append(make('strong', '', 'لا توجد طلبات مطابقة الآن'));
      empty.append(make('p', '', 'يمكنك تغيير العزلة أو التصنيف، أو إضافة طلب جديد ليصل إلى أهالي حبيش.'));
      const action = make('button', 'wwh-secondary-button', 'أضف طلباً الآن');
      action.type = 'button';
      action.addEventListener('click', () => setTab('submit'));
      empty.append(action);
      host.append(empty);
      return;
    }
    rows.forEach(item => host.append(createRequestCard(item)));
  }

  function setTab(next) {
    const allowed = ['requests', 'submit', 'ambassadors'];
    if (!allowed.includes(next)) return;
    activeTab = next;
    const tabs = [...root.querySelectorAll('[data-wwh-tab]')];
    tabs.forEach((button, index) => {
      const active = button.dataset.wwhTab === next;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
      if (active) $('#wwhTabIndicator').style.transform = 'translateX(' + (-index * 100) + '%)';
    });
    const panels = {
      requests: '#wwhPanelRequests',
      submit: '#wwhPanelSubmit',
      ambassadors: '#wwhPanelAmbassadors'
    };
    Object.entries(panels).forEach(([key, selector]) => {
      $(selector).hidden = key !== next;
    });
  }

  async function loadWallet() {
    try {
      const result = await api('/api/direct-wallet?walletId=' + encodeURIComponent(walletId));
      updateWallet(result.wallet);
      return true;
    } catch {
      renderWallet();
      return false;
    }
  }

  async function loadRequests(showSkeleton = false) {
    const host = $('#wwhRequestList');
    if (showSkeleton) {
      host.replaceChildren(make('article', 'wwh-skeleton'), make('article', 'wwh-skeleton'));
      setStatus('#wwhRequestsStatus', 'يجري تحديث الطلبات الحية...', 'loading');
    }
    try {
      const result = await api('/api/direct-requests');
      requests = Array.isArray(result.requests) ? result.requests : [];
      writeStore(STORAGE.requests, requests);
      rebuildFuse();
      renderRequests();
      setStatus('#wwhRequestsStatus', requests.length + ' طلب متاح في بوابة حبيش', 'success');
    } catch (error) {
      requests = Array.isArray(readStore(STORAGE.requests, [])) ? readStore(STORAGE.requests, []) : [];
      rebuildFuse();
      renderRequests();
      setStatus('#wwhRequestsStatus', navigator.onLine
        ? 'تعذر تحديث الطلبات. تظهر آخر نسخة محفوظة على الجهاز.'
        : 'أنت دون اتصال. تظهر آخر الطلبات المحفوظة على الجهاز.', 'warning');
    }
  }

  async function syncOutbox() {
    if (!navigator.onLine) return;
    const queued = readStore(STORAGE.outbox, []);
    if (!Array.isArray(queued) || !queued.length) return;
    const remaining = [];
    for (const item of queued) {
      try {
        const result = await api('/api/direct-requests', { method: 'POST', body: item });
        if (result.wallet) updateWallet(result.wallet);
        requests = requests.filter(row => row.id !== item.clientRequestId);
        requests.unshift(result.request);
        toast('تم نشر طلبك المحفوظ بعد عودة الاتصال.');
      } catch (error) {
        if (error.status === 409 && item.pinWithPoints === true) {
          try {
            const fallbackItem = { ...item, pinWithPoints: false };
            const fallbackResult = await api('/api/direct-requests', {
              method: 'POST',
              body: fallbackItem
            });
            if (fallbackResult.wallet) updateWallet(fallbackResult.wallet);
            requests = requests.filter(row => row.id !== item.clientRequestId);
            requests.unshift(fallbackResult.request);
            toast('تم نشر طلبك بعد عودة الاتصال دون تثبيت؛ رصيد النقاط لم يعد كافياً.');
          } catch {
            remaining.push(item);
          }
        } else {
          remaining.push(item);
        }
      }
    }
    writeStore(STORAGE.outbox, remaining);
    writeStore(STORAGE.requests, requests);
    rebuildFuse();
    renderRequests();
  }

  async function submitRequest(event) {
    event.preventDefault();
    const form = $('#wwhRequestForm');
    if (!form.reportValidity()) return;
    const title = $('#wwhRequestTitle').value.trim();
    const whatsapp = $('#wwhWhatsapp').value.trim();
    if (!validPhone(whatsapp)) {
      setStatus('#wwhRequestFormStatus', 'أدخل رقم واتساب مع مفتاح الدولة، مثل +967 أو +60.', 'error');
      $('#wwhWhatsapp').focus();
      return;
    }
    const payload = {
      clientRequestId: createId(),
      website: form.querySelector('[name="website"]')?.value || '',
      walletId,
      title,
      category: $('#wwhRequestCategory').value,
      district: $('#wwhRequestDistrict').value,
      ownerName: $('#wwhOwnerName').value.trim(),
      whatsapp,
      consentToPublishContact: $('#wwhPublishConsent').checked,
      pinWithPoints: $('#wwhPinRequest').checked
    };
    if (!payload.consentToPublishContact) {
      setStatus('#wwhRequestFormStatus', 'وافق على نشر وسيلة التواصل حتى يستطيع مقدم الخدمة التواصل معك.', 'error');
      return;
    }
    const submit = $('#wwhSubmitRequest');
    submit.disabled = true;
    setStatus('#wwhRequestFormStatus', 'يجري التحقق من الطلب وإرساله...', 'loading');
    try {
      if (!navigator.onLine) throw new Error('offline');
      const result = await api('/api/direct-requests', { method: 'POST', body: payload });
      if (result.wallet) updateWallet(result.wallet);
      requests = requests.filter(row => row.id !== result.request.id);
      requests.unshift(result.request);
      writeStore(STORAGE.requests, requests);
      rebuildFuse();
      renderRequests();
      form.reset();
      setStatus('#wwhRequestFormStatus', 'تم نشر طلبك في بوابة حبيش. يمكنك استقبال التواصل مباشرة عبر واتساب.', 'success');
      toast(payload.pinWithPoints ? 'نُشر طلبك وثُبّت 24 ساعة.' : 'تم نشر طلبك بنجاح.', true);
      setTab('requests');
    } catch (error) {
      if (error.message === 'offline' || !navigator.onLine || !error.status) {
        const outbox = readStore(STORAGE.outbox, []);
        if (!outbox.some(item => item.clientRequestId === payload.clientRequestId)) outbox.push(payload);
        writeStore(STORAGE.outbox, outbox);
        requests.unshift({
          id: payload.clientRequestId,
          title: payload.title,
          category: payload.category,
          district: payload.district,
          ownerName: payload.ownerName,
          whatsapp: payload.whatsapp,
          createdAt: new Date().toISOString(),
          status: 'pending-sync',
          pinned: false
        });
        writeStore(STORAGE.requests, requests);
        rebuildFuse();
        renderRequests();
        form.reset();
        setStatus('#wwhRequestFormStatus', 'حُفظ طلبك على هذا الجهاز. سيُرسل تلقائياً عند عودة الاتصال.', 'warning');
        setTab('requests');
      } else {
        setStatus('#wwhRequestFormStatus', error.message, 'error');
      }
    } finally {
      submit.disabled = false;
      renderWallet();
    }
  }

  async function claimDailyReward() {
    const button = $('#wwhDailyReward');
    if (button.disabled || !navigator.onLine) {
      setStatus('#wwhDailyStatus', 'تحتاج إلى اتصال بالإنترنت لجمع المكافأة.', 'warning');
      return;
    }
    button.disabled = true;
    try {
      const day = new Date().toISOString().slice(0, 10);
      const result = await api('/api/direct-wallet/daily-reward', {
        method: 'POST',
        body: { walletId, idempotencyKey: 'daily-' + day }
      });
      updateWallet(result.wallet);
      setStatus('#wwhDailyStatus', 'أضيفت نقطة مجانية إلى رصيدك. عُد بعد 24 ساعة للمكافأة التالية.', 'success');
      toast('وصلت نقطة اليوم إلى رصيدك.', true);
    } catch (error) {
      await loadWallet();
      setStatus('#wwhDailyStatus', error.message, 'warning');
    } finally {
      renderWallet();
    }
  }

  function buildAmbassadorInvite() {
    const code = wallet.referralCode || 'HB-' + walletId.replace(/-/g, '').slice(-6).toUpperCase();
    const inviteConfig = window.HubaishLiveAppConfig?.getConfig?.()?.ambassador || {};
    const storeUrl = /^https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.hubaish\.guide(?:&|$)/i.test(String(inviteConfig.play_store_url || ''))
      ? String(inviteConfig.play_store_url)
      : 'https://play.google.com/store/apps/details?id=com.hubaish.guide';
    const encodedReferrer = encodeURIComponent('ref=' + encodeURIComponent(code));
    const link = storeUrl + (storeUrl.includes('?') ? '&' : '?') + 'referrer=' + encodedReferrer;
    const template = typeof inviteConfig.invite_template === 'string' && inviteConfig.invite_template.length <= 2000
      ? inviteConfig.invite_template
      : 'دليل حبيش الذكي\nكود السفير: {code}\nرابط التطبيق: {app_link}';
    let message = template
      .replace(/\{code\}/g, code)
      .replace(/\{app_link\}/g, link)
      .replace(/\{app_name\}/g, 'دليل حبيش الذكي');
    if (!message.includes('كود السفير: ' + code)) message = 'كود السفير: ' + code + '\n' + message;
    if (!message.includes(link)) message += '\nرابط التطبيق: ' + link;
    return { code, link, message };
  }
  async function shareAmbassadorCode() {
    const invite = buildAmbassadorInvite();
    const whatsappUrl = 'https://wa.me/?text=' + encodeURIComponent(invite.message);
    const shareWindow = window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    if (!shareWindow) await copyText(invite.message);
  }

  function formatAdminWhatsapp(value) {
    const digits = escapePhone(value);
    if (digits === '905365648731') return '+90 536 564 87 31';
    if (digits === '60183762776') return '+60 18-376 2776';
    return digits ? '+' + digits : 'غير متاح';
  }
  async function loadGoldConfig() {
    const bundledAdminWhatsapp = '905365648731';
    const liveAdminWhatsapp = window.HubaishLiveAppConfig?.getConfig?.()?.admin_whatsapp || '';
    const defaultAdminWhatsapp = validPhone(liveAdminWhatsapp) ? escapePhone(liveAdminWhatsapp) : bundledAdminWhatsapp;
    try {
      const config = await api('/api/gold-partner/config');
      adminWhatsapp = validPhone(liveAdminWhatsapp)
        ? escapePhone(liveAdminWhatsapp)
        : validPhone(config.adminWhatsapp) ? escapePhone(config.adminWhatsapp) : defaultAdminWhatsapp;
      $('#wwhGoldAdminWhatsapp').textContent = formatAdminWhatsapp(adminWhatsapp);
      $('#wwhGoldAction').disabled = false;
      setStatus('#wwhGoldRouteStatus', 'قناة واتساب الإدارة الرسمية متاحة. يمكنك إرسال طلب الباقة مباشرة.', 'success');
    } catch {
      adminWhatsapp = defaultAdminWhatsapp;
      $('#wwhGoldAdminWhatsapp').textContent = formatAdminWhatsapp(adminWhatsapp);
      $('#wwhGoldAction').disabled = false;
      setStatus('#wwhGoldRouteStatus', 'تعذر تحديث إعداد الرقم من الخادم الآن. يعرض التطبيق رقم الإدارة المسجل في قنوات التواصل.', 'warning');
    }
  }

  async function submitGoldRequest(event) {
    event.preventDefault();
    const form = $('#wwhGoldForm');
    if (!form.reportValidity()) return;
    const whatsapp = $('#wwhTraderWhatsapp').value.trim();
    if (!validPhone(whatsapp)) {
      setStatus('#wwhGoldStatus', 'أدخل رقماً دولياً صالحاً لواتساب.', 'error');
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const result = await api('/api/gold-partner/requests', {
        method: 'POST',
        body: {
          traderName: $('#wwhTraderName').value.trim(),
          storeName: $('#wwhStoreName').value.trim(),
          district: $('#wwhGoldDistrict').value,
          whatsapp,
          consent: $('#wwhGoldConsent').checked,
          website: form.querySelector('[name="website"]')?.value || ''
        }
      });
      goldCopyMessage = result.copyMessage || '';
      writeStore(STORAGE.goldMessage, goldCopyMessage);
      $('#wwhCopyGoldMessage').disabled = !goldCopyMessage;
      await copyText(goldCopyMessage);
      setStatus('#wwhGoldStatus', 'وصل طلب الشراكة إلى سجل الإدارة الخاص. لا يظهر في قائمة الطلبات العامة.', 'success');
      toast('تم حفظ طلب الشراكة. رسالة الطلب جاهزة للنسخ.');
      form.reset();
    } catch (error) {
      setStatus('#wwhGoldStatus', error.message, 'error');
    } finally {
      button.disabled = false;
    }
  }

  function routeToExistingMarketForm() {
    const marketTab = document.querySelector('.nav-btn[data-tab="market"]');
    marketTab?.click();
    window.setTimeout(() => {
      const existingFormButton = document.getElementById('marketAddButton');
      existingFormButton?.click();
      existingFormButton?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
  }

  function appendRequestSearchResults(host, query, mode) {
    const needle = String(query || '').trim();
    if (!needle || !requests.length || !host) return;
    let matches = [];
    if (fuseIndex) matches = fuseIndex.search(needle).slice(0, 4).map(row => row.item);
    else {
      const normalized = normalize(needle);
      matches = requests.filter(item => normalize([item.title, item.district, item.ownerName, CATEGORY_LABELS[item.category]].join(' ')).includes(normalized)).slice(0, 4);
    }
    const section = make('section', 'wwh-search-results');
    section.dataset.wwhSearch = mode;
    section.dataset.query = normalize(needle);
    if (!matches.length) return;
    section.append(make('h3', 'wwh-search-title', 'طلبات مباشرة مطابقة'));
    matches.forEach(item => {
      const row = make('button', 'wwh-search-row');
      row.type = 'button';
      row.setAttribute('aria-label', 'فتح طلب ' + item.title);
      row.append(
        make('strong', '', item.title),
        make('small', '', item.district + ' · ' + (CATEGORY_LABELS[item.category] || 'خدمات عامة')),
        make('span', 'wwh-search-action', 'عرض الطلبات')
      );
      row.addEventListener('click', () => window.HubaishWinWinHub?.open('requests'));
      section.append(row);
    });
    host.querySelectorAll('.wwh-search-results[data-wwh-search="' + mode + '"]').forEach(item => item.remove());
    host.append(section);
  }

  function bindSearchIntegrations() {
    const globalSearch = document.getElementById('globalSearchInput');
    const globalResults = document.getElementById('globalSearchResults');
    globalSearch?.addEventListener('input', () => {
      window.setTimeout(() => appendRequestSearchResults(globalResults, globalSearch.value, 'global'), 90);
    });
    const aiForm = document.getElementById('aiForm');
    const aiInput = document.getElementById('aiInput');
    const aiLog = document.getElementById('aiChatLog');
    if (aiForm && aiInput && aiLog) {
      const addAssistantResults = query => {
        const clean = String(query || '').trim();
        const key = normalize(clean);
        if (!key || key.length < 2 || key === lastAssistantQuery) return;
        lastAssistantQuery = key;
        appendRequestSearchResults(aiLog, clean, 'assistant');
      };
      aiForm.addEventListener('submit', () => {
        const query = aiInput.value;
        window.setTimeout(() => addAssistantResults(query), 180);
      });
      const observer = new MutationObserver(() => {
        const userRows = aiLog.querySelectorAll('.chat-msg.user');
        const last = userRows[userRows.length - 1];
        if (last) addAssistantResults(last.textContent);
      });
      observer.observe(aiLog, { childList: true, subtree: true });
    }
  }

  root.addEventListener('click', event => {
    const tab = event.target.closest('[data-wwh-tab]');
    if (tab && root.contains(tab)) {
      setTab(tab.dataset.wwhTab);
      return;
    }
    const category = event.target.closest('[data-wwh-category]');
    if (category) {
      activeCategory = category.dataset.wwhCategory;
      root.querySelectorAll('[data-wwh-category]').forEach(button => {
        const selected = button.dataset.wwhCategory === activeCategory;
        button.classList.toggle('is-active', selected);
        button.setAttribute('aria-pressed', String(selected));
      });
      renderRequests();
    }
  });
  document.getElementById('wwhHomeShortcut')?.addEventListener('click', () => {
    document.querySelector('.nav-btn[data-tab="services"]')?.click();
    setTab('requests');
    root.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.querySelectorAll('[data-wwh-open]').forEach(button => button.addEventListener('click', () => {
    document.getElementById('wwhHomeShortcut')?.click();
    setTab(button.dataset.wwhOpen || 'requests');
    document.querySelector('#aiModal [data-close="aiModal"]')?.click();
  }));
  $('#wwhDistrictFilter').addEventListener('change', renderRequests);
  $('#wwhRefreshRequests').addEventListener('click', () => loadRequests(true));
  $('#wwhRequestForm').addEventListener('submit', submitRequest);
  $('#wwhDailyReward').addEventListener('click', claimDailyReward);
  $('#wwhShareApp').addEventListener('click', shareAmbassadorCode);
  $('#wwhCopyInvite')?.addEventListener('click', () => copyText(buildAmbassadorInvite().message));
  $('#wwhCopyCode').addEventListener('click', () => copyText(wallet.referralCode));
  $('#wwhOpenExistingMarket').addEventListener('click', routeToExistingMarketForm);
  $('#wwhGoldAction').addEventListener('click', () => {
    if (!adminWhatsapp) {
      setStatus('#wwhGoldRouteStatus', 'رقم واتساب الإدارة غير متاح حالياً. استخدم نموذج الطلب الداخلي.', 'warning');
      return;
    }
    const message = [
      'السلام عليكم ورحمة الله وبركاته،',
      'أرغب في طلب الباقة الذهبية للتجار وشركاء النجاح في دليل حبيش الذكي.',
      'أرجو إرسال تفاصيل المزايا وآلية الاشتراك.',
      'اسم النشاط:'
    ].join('\n');
    openWhatsapp(adminWhatsapp, message);
  });
  $('#wwhGoldFormOpen').addEventListener('click', () => {
    $('#wwhGoldForm').hidden = false;
    $('#wwhGoldForm').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  $('#wwhCopyGoldAdminWhatsapp').addEventListener('click', () => {
    if (adminWhatsapp) copyText(formatAdminWhatsapp(adminWhatsapp));
    else toast('رقم واتساب الإدارة غير متاح حالياً.');
  });
  $('#wwhGoldForm').addEventListener('submit', submitGoldRequest);
  $('#wwhCopyGoldMessage').addEventListener('click', () => copyText(goldCopyMessage || readStore(STORAGE.goldMessage, '')));
  $('#wwhPinRequest').addEventListener('change', () => {
    if ($('#wwhPinRequest').checked && Number(wallet.points) < 5) {
      $('#wwhPinRequest').checked = false;
      toast('تحتاج إلى خمس نقاط مجانية لتثبيت الطلب.');
    }
  });

  bindSearchIntegrations();
  renderWallet();
  if (districts.length === 22) {
    fillDistrictSelect($('#wwhDistrictFilter'), true);
    fillDistrictSelect($('#wwhRequestDistrict'), false);
    fillDistrictSelect($('#wwhGoldDistrict'), false);
  }
  setTab('requests');

  Promise.allSettled([loadDistricts(), loadWallet(), loadGoldConfig(), loadRequests(true)])
    .then(syncOutbox);
  window.addEventListener('hubaish:live-content-updated', () => {
    const value = window.HubaishLiveAppConfig?.getConfig?.()?.admin_whatsapp || '';
    if (!validPhone(value)) return;
    adminWhatsapp = escapePhone(value);
    $('#wwhGoldAdminWhatsapp').textContent = formatAdminWhatsapp(adminWhatsapp);
    $('#wwhGoldAction').disabled = false;
  });
  window.addEventListener('online', () => {
    setStatus('#wwhRequestsStatus', 'عاد الاتصال. يجري مزامنة طلباتك المحفوظة...', 'loading');
    syncOutbox().then(() => loadRequests(false));
    loadWallet();
    loadGoldConfig();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' &&
        document.getElementById('view-services')?.classList.contains('active') &&
        navigator.onLine) loadRequests(false);
  });
  window.setInterval(() => {
    if (document.visibilityState === 'visible' && navigator.onLine &&
        document.getElementById('view-services')?.classList.contains('active')) {
      loadRequests(false);
    }
  }, 60000);
  window.addEventListener('hubaish:languagechange', () => {
    fillDistrictSelect($('#wwhDistrictFilter'), true);
    fillDistrictSelect($('#wwhRequestDistrict'), false);
    fillDistrictSelect($('#wwhGoldDistrict'), false);
  });
  window.HubaishWinWinHub = {
    refresh: loadRequests,
    open: tab => {
      document.querySelector('.nav-btn[data-tab="services"]')?.click();
      // Let the service tab transition settle before opening its nested screen.
      // This prevents request cards from remaining inside a hidden parent view.
      window.setTimeout(() => {
        window.HubaishUXOpenServices?.('requests');
        setTab(tab || 'requests');
        root.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    },
    search: query => fuseIndex ? fuseIndex.search(query).map(result => result.item) : []
  };
})();
