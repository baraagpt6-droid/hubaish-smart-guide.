'use strict';
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const make = (tag, className, value) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value !== undefined) { node.textContent = String(value); node.dir = 'auto'; }
    return node;
  };
  const LINES = Object.freeze([
    { id: '905365648731', label: 'الإدارة والمتابعة — الخط الأول', display: '+90 536 564 87 31' },
    { id: '60183762776', label: 'الدعم الفني وخدمة المجتمع — الخط الثاني', display: '+60 18-376 2776' }
  ]);
  const CONSERVATION_RULE = "ميثاق الصون التراثي: توثيق الحالة بالصور والقياسات أولاً، ثم تنفيذ صيانة وقائية بمواد متوافقة مع الأصل مثل النورة والقضاض المنفذ للرطوبة بعد تقييم مختص. تُمنع أعمال الهدم أو استبدال العناصر التاريخية بالإسمنت الحديث، ولا تُجرى معالجة قبل تشخيص سبب التلف ومراجعة مختص في صون المباني التراثية.";
  const DISTRICTS = Object.freeze([
    { name:'الناحية', count:20, aliases:[] },
    { name:'بني شبيب', count:13, aliases:[] },
    { name:'قحزة', count:1, aliases:[] },
    { name:'العارضة', count:10, aliases:[] },
    { name:'المشيرق', count:7, aliases:[] },
    { name:'الصدر', count:8, aliases:[] },
    { name:'ربع ظلمة', count:5, aliases:[] },
    { name:'كومان', count:3, aliases:[] },
    { name:'شباع', count:8, aliases:[] },
    { name:'الوطئة', count:3, aliases:[] },
    { name:'الدارحي', count:1, aliases:["الذارحي"] },
    { name:'جبل عميقة', count:10, aliases:[] },
    { name:'الجعافرة', count:5, aliases:[] },
    { name:'التفادي', count:4, aliases:[] },
    { name:'بني معين', count:10, aliases:[] },
    { name:'صائر', count:7, aliases:[] },
    { name:'بني الضاحتين', count:16, aliases:["بني الضاحيتين"] },
    { name:'جبل خضراء', count:13, aliases:[] },
    { name:'السلق', count:9, aliases:[] },
    { name:'الفراعى', count:4, aliases:["الفراعي"] },
    { name:'وادي المعقاب', count:11, aliases:[] },
    { name:'تقيل العقاب', count:8, aliases:["نقيل العقاب"] }
  ]);
    const KNOWN_VILLAGES = Object.freeze({
  "الناحية": [
    "الحمراء",
    "الشريف",
    "المحدادة",
    "الحيفان",
    "عسوف",
    "الظاهر",
    "سوادة",
    "بني مر",
    "شعب عربي",
    "السنايا",
    "نعت",
    "الجيوب",
    "العقندعة",
    "الكداف",
    "الأزخان",
    "المقراني",
    "الجربة",
    "النقطة",
    "الحجفة",
    "الكربة"
  ],
  "بني شبيب": [
    "المعشار",
    "النظاري",
    "العارضة",
    "المائمة",
    "الصائغ",
    "الربع",
    "حبران",
    "زاجر",
    "السحلة",
    "نجد السريع",
    "العدن العالي",
    "مؤتان",
    "مخيرعان"
  ],
  "قحزة": [
    "قحزة"
  ],
  "العارضة": [
    "العارضة العليا",
    "العارضة السفلى",
    "ذي وسطى",
    "الميدان",
    "نجد بعست",
    "المنزل",
    "عوض الروسة",
    "ذي راشد",
    "الحلة",
    "معاده"
  ],
  "المشيرق": [
    "الميتاء",
    "الشرف",
    "الخرفة",
    "النجر",
    "الخمس",
    "الزبيدي",
    "الفاقلة"
  ],
  "الصدر": [
    "جياء",
    "كرش",
    "نوعان",
    "الصدر",
    "محضار",
    "جرايش",
    "الفرأوى",
    "حسام الدين"
  ],
  "ربع ظلمة": [
    "ظلمة (مركز المديرية)",
    "ظلمة العليا",
    "القشاني",
    "الصوفي",
    "المدورة"
  ],
  "كومان": [
    "الزواحي",
    "نجمان",
    "حماحم"
  ],
  "شباع": [
    "العلاية",
    "شعب النجار",
    "النسائي",
    "قضاء",
    "مفارق",
    "مروحة",
    "المحلة",
    "المحجر"
  ],
  "الوطئة": [
    "العامر",
    "الحقامي",
    "المحجر"
  ],
  "الدارحي": [
    "الدارحي"
  ],
  "جبل عميقة": [
    "معدن",
    "حضار",
    "راجح",
    "المقداحة السفلى",
    "غلادس السفلى",
    "العريفة",
    "منزل عشي",
    "الحاج",
    "ذي ظاور",
    "العضادي"
  ],
  "الجعافرة": [
    "المثاني",
    "العيدان",
    "الشاقة",
    "العلوة",
    "العظيم"
  ],
  "التفادي": [
    "ذي شوح",
    "الجنات",
    "التفادي",
    "الجيرة"
  ],
  "بني معين": [
    "السلف",
    "ذي دومان",
    "المنزل",
    "الجيرة",
    "المعاجمة",
    "بركة",
    "الريسة",
    "بيت البتول",
    "الحصات",
    "الصفاء"
  ],
  "صائر": [
    "مكر",
    "المحضوبة",
    "السحولة",
    "القيولين",
    "ساقين",
    "العريض",
    "الزبدي"
  ],
  "بني الضاحتين": [
    "السحلة",
    "علاي",
    "تلبة",
    "المكافسة",
    "عائص",
    "الجمل",
    "المشراح",
    "الجلادس",
    "الصافية",
    "هجار",
    "بيت النمنم",
    "الحقيق",
    "الضبر",
    "عكب",
    "الشتورة",
    "الفرانع"
  ],
  "جبل خضراء": [
    "النسر",
    "المحرمه",
    "رأس حبيش",
    "وشير",
    "بين الأكاء",
    "الشعب",
    "ذي جبره",
    "الضباري",
    "الشوافي",
    "الثوماني",
    "المملحة",
    "المشرافة",
    "هجامه"
  ],
  "السلق": [
    "ماين",
    "عاش",
    "الجباة",
    "جبل الودنين",
    "المصينعة",
    "السحلة",
    "خير موقع",
    "عزان",
    "عميقة"
  ],
  "الفراعى": [
    "المحاق",
    "الصفاء",
    "السعنة",
    "ذي عقيل"
  ],
  "وادي المعقاب": [
    "الحجفة",
    "رأس العزلة",
    "الأطراف",
    "العدن",
    "عكثب",
    "العنيقي",
    "المرباخة",
    "المعقاب",
    "ذي عرام",
    "الجحار",
    "الرونه"
  ],
  "تقيل العقاب": [
    "مروة",
    "الجراجر",
    "عدن",
    "مسلّل",
    "الشعب",
    "وثبة",
    "الحوفة",
    "الأعساب"
  ]
});
    const CACHE = Object.freeze({
    directory: 'hubaish_community_directory_v1',
    services: 'hubaish_community_services_v1'
  });
  const FACILITY_WORKER_URL = 'https://hubaish-cms.baraagpt6.workers.dev';
  const DUTY_LABELS = Object.freeze({
    on_duty: 'مناوب الآن',
    available: 'متاح',
    closed: 'مغلق',
    unknown: 'المناوبة غير مؤكدة حالياً'
  });
  function localizeEmergencyCards(root=document) {
    const english=/^en(?:-|$)/i.test(document.documentElement.lang||'');
    const dutyEnglish={on_duty:'On call now',available:'Available',closed:'Closed',unknown:'Duty status is unverified'};
    root.querySelectorAll('.hubaish-health-row').forEach(row=>{
      const category=row.querySelector('.hubaish-facility-category');
      if(category)category.textContent=english?(category.dataset.category==='pharmacy'?'Pharmacy':'Health facility'):(category.dataset.category==='pharmacy'?'صيدلية':'منشأة صحية');
      const duty=row.querySelector('.hubaish-duty-state');
      if(duty)duty.textContent=english?(dutyEnglish[duty.dataset.dutyStatus]||dutyEnglish.unknown):(DUTY_LABELS[duty.dataset.dutyStatus]||DUTY_LABELS.unknown);
      const summary=row.querySelector('.hubaish-health-details>summary');
      if(summary)summary.textContent=english?'Source, status and updates':'المصدر والحالة والتحديثات';
      const updated=row.querySelector('.hubaish-duty-updated');
      if(updated){
        const date=updated.dataset.updatedAt;
        if(date){const parsed=new Date(date);updated.textContent=Number.isNaN(parsed.getTime())?(english?'Update time unavailable':'وقت التحديث غير متاح'):(english?'Last update: ':'آخر تحديث تلقائي: ')+parsed.toLocaleString(english?'en-GB':'ar-YE',{timeZone:'Asia/Aden',dateStyle:'short',timeStyle:'short'});}
        else updated.textContent=english?'No live duty update recorded yet':'لم يُسجل تحديث مناوبة مباشر بعد';
      }
      const call=row.querySelector('.hubaish-call-link');
      if(call){call.textContent=english?'Call':'اتصال مباشر';call.setAttribute('aria-label',(english?'Call ':'اتصال بـ ')+(call.dataset.facilityName||''));}
      const noPhone=row.querySelector('.hubaish-phone-unverified');if(noPhone)noPhone.textContent=english?'No verified phone number':'رقم اتصال غير منشور';
      const update=row.querySelector('.hubaish-facility-update');if(update)update.textContent=english?'Suggest a duty or contact update':'تحديث رقم المناوبة أو التواصل مباشرة';
      const report=row.querySelector('.hubaish-facility-report');if(report)report.textContent=english?'Report an incorrect number':'إبلاغ عن رقم غير صحيح';
    });
  }
  let facilityDutyById = Object.create(null);
  let sheet = null;
  let legalDialog = null;
  let serviceSnapshot = null;
  let directoryIndex = Object.create(null);
  let activeVillage = '';
  let activeDistrict = '';

  function normalize(value) {
    return String(value || '').normalize('NFKD')
      .replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
      .replace(/\u0640/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/[ضظ]/g, 'ظ')
      .replace(/[ؤئ]/g, 'ء')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ').trim().toLocaleLowerCase('ar');
  }
  function readJSON(key, fallback) {
    try {
      if (window.HubaishOffline?.readJSON) return window.HubaishOffline.readJSON(key, fallback);
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }
  function writeJSON(key, value) {
    try {
      if (window.HubaishOffline?.writeJSON) return window.HubaishOffline.writeJSON(key, value);
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch { return false; }
  }
  async function facilityRequest(path, body) {
    const response = await fetch(FACILITY_WORKER_URL + path, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: 'no-store'
    });
    let payload = {};
    try { payload = await response.json(); } catch { throw new Error('استجابة الخادم غير صالحة.'); }
    if (!response.ok) throw new Error(payload.error || 'تعذر تنفيذ الطلب.');
    return payload;
  }
  async function refreshFacilityDutyData() {
    try {
      const payload = await facilityRequest('/api/facility-duty');
      const rows = Array.isArray(payload.facilities) ? payload.facilities : [];
      facilityDutyById = Object.create(null);
      rows.forEach(item => {
        if (item?.id) facilityDutyById[String(item.id)] = item;
      });
      if (serviceSnapshot?.services) renderEmergencyList(serviceSnapshot.services);
      return true;
    } catch {
      return false;
    }
  }
  function closeFacilityDialog(dialog) {
    if (!dialog) return;
    if (dialog.open) dialog.close();
    dialog.remove();
  }
  function createFacilityDialog(item, heading) {
    const dialog = make('dialog', 'hubaish-facility-dialog');
    const panel = make('div', 'hubaish-facility-panel');
    const head = make('header', 'hubaish-contact-sheet-head');
    const title = make('h3', '', heading);
    const close = make('button', 'hubaish-community-close', 'إغلاق');
    close.type = 'button';
    close.addEventListener('click', () => closeFacilityDialog(dialog));
    head.append(title, close);
    panel.append(head, make('p', 'hubaish-facility-name', item.title || item.name || 'مرفق صحي'));
    dialog.append(panel);
    dialog.addEventListener('click', event => {
      if (event.target === dialog) closeFacilityDialog(dialog);
    });
    dialog.addEventListener('cancel', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    return { dialog, panel };
  }
  function facilityField(labelText, control) {
    const label = make('label', 'hubaish-facility-field');
    label.append(make('span', '', labelText), control);
    return label;
  }
  function showFacilityDutyDialog(item, current) {
    const { dialog, panel } = createFacilityDialog(item, 'تحديث رقم المناوبة أو التواصل مباشرة');
    const intro = make('p', 'hubaish-facility-hint', 'أدخل الرقم اليمني والحالة الحالية. يحمي رمز المنشأة المكوّن من 4 أرقام التعديل من التغييرات غير المصرّح بها.');
    const form = make('form', 'hubaish-facility-form');
    const phone = make('input', 'hubaish-facility-control');
    phone.type = 'tel'; phone.inputMode = 'tel'; phone.dir = 'ltr'; phone.autocomplete = 'tel';
    phone.placeholder = '+967 7XXXXXXXX'; phone.maxLength = 28;
    phone.value = current?.phone ? '+' + current.phone : '';
    const status = make('select', 'hubaish-facility-control');
    [['on_duty', 'مناوب الآن'], ['available', 'متاح'], ['closed', 'مغلق']].forEach(([value, label]) => {
      const option = make('option', '', label); option.value = value; status.append(option);
    });
    status.required = true;
    status.value = ['on_duty','available','closed'].includes(current?.dutyStatus) ? current.dutyStatus : 'available';
    const pin = make('input', 'hubaish-facility-control');
    pin.type = 'password'; pin.inputMode = 'numeric'; pin.autocomplete = 'one-time-code';
    pin.maxLength = 4; pin.minLength = 4; pin.pattern = '[0-9]{4}'; pin.placeholder = '••••'; pin.required = true;
    const feedback = make('p', 'hubaish-facility-feedback');
    feedback.setAttribute('role', 'status'); feedback.setAttribute('aria-live', 'polite');
    const submit = make('button', 'hubaish-community-primary', 'حفظ التحديث فوراً');
    submit.type = 'submit';
    const cancel = make('button', 'hubaish-community-secondary', 'إلغاء');
    cancel.type = 'button'; cancel.addEventListener('click', () => closeFacilityDialog(dialog));
    form.append(
      facilityField('رقم الهاتف اليمني', phone),
      facilityField('حالة المنشأة الآن', status),
      facilityField('رمز التحديث PIN', pin),
      submit, cancel, feedback
    );
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const raw = phone.value.trim();
      const digits = raw.replace(/[٠-٩۰-۹]/g, digit => String('٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹'.indexOf(digit) % 10));
      const normalizedDigits=digits.replace(/\D/g,'').replace(/^00/,'');
      const national=normalizedDigits.startsWith('967')?normalizedDigits.slice(3):(normalizedDigits.length===10&&normalizedDigits.startsWith('0')?normalizedDigits.slice(1):normalizedDigits);
      const yemeniMobile=/^7[01378]\d{7}$/.test(national);
      const yemeniLandline=/^0[1-7]\d{6}$/.test(national)||/^[1-7]\d{6}$/.test(national);
      if ((digits && !yemeniMobile && !yemeniLandline) || (!digits && status.value!=='closed')) {
        feedback.textContent = 'أدخل رقم هاتف يمنياً صحيحاً مع مفتاح اليمن +967. يمكن ترك الرقم فارغاً عند اختيار «مغلق».';
        return;
      }
      submit.disabled = true; submit.textContent = 'جارٍ الحفظ...';
      try {
        await facilityRequest('/api/facility-duty/update', {
          facilityId: item.id, phone: raw, dutyStatus: status.value, pin: pin.value.trim()
        });
        feedback.textContent = 'تم حفظ الرقم والحالة.';
        await refreshFacilityDutyData();
        toast('تم تحديث بيانات المنشأة.');
        closeFacilityDialog(dialog);
      } catch (error) {
        feedback.textContent = error.message;
        submit.disabled = false; submit.textContent = 'حفظ التحديث فوراً';
      }
    });
    panel.append(intro, form);
    phone.focus();
  }
  function showFacilityReportDialog(item, current) {
    const { dialog, panel } = createFacilityDialog(item, 'إبلاغ عن رقم غير صحيح');
    const form = make('form', 'hubaish-facility-form');
    const phone = make('input', 'hubaish-facility-control');
    phone.type = 'tel'; phone.inputMode = 'tel'; phone.dir = 'ltr'; phone.maxLength = 28;
    phone.value = current?.phone ? '+' + current.phone : '';
    phone.placeholder = 'الرقم الذي يحتاج إلى مراجعة';
    const reason = make('textarea', 'hubaish-facility-control');
    reason.rows = 3; reason.maxLength = 240; reason.required = true;
    reason.placeholder = 'اكتب سبب الإبلاغ باختصار';
    const feedback = make('p', 'hubaish-facility-feedback');
    feedback.setAttribute('role', 'status'); feedback.setAttribute('aria-live', 'polite');
    const submit = make('button', 'hubaish-community-primary', 'إرسال البلاغ');
    submit.type = 'submit';
    const cancel = make('button', 'hubaish-community-secondary', 'إلغاء');
    cancel.type = 'button'; cancel.addEventListener('click', () => closeFacilityDialog(dialog));
    form.append(
      facilityField('الرقم الذي أبلغت عنه (اختياري)', phone),
      facilityField('سبب الإبلاغ', reason), submit, cancel, feedback
    );
    form.addEventListener('submit', async event => {
      event.preventDefault();
      submit.disabled = true; submit.textContent = 'جارٍ الإرسال...';
      try {
        await facilityRequest('/api/facility-duty/report', {
          facilityId: item.id,
          facilityName: item.title || item.name || 'مرفق صحي',
          reportedPhone: phone.value.trim(),
          reason: reason.value.trim()
        });
        toast('تم استلام بلاغك لمراجعته.');
        closeFacilityDialog(dialog);
      } catch (error) {
        feedback.textContent = error.message;
        submit.disabled = false; submit.textContent = 'إرسال البلاغ';
      }
    });
    panel.append(make('p', 'hubaish-facility-hint', 'يصل البلاغ إلى لوحة المشرف العام لمراجعة الرقم.'), form);
  }
  function toast(message) {
    if (typeof window.showToast === 'function') window.showToast(message);
    else {
      let node = $('#hubaishCommunityToast');
      if (!node) {
        node = make('div', 'hubaish-community-toast');
        node.id = 'hubaishCommunityToast';
        node.setAttribute('role', 'status');
        document.body.append(node);
      }
      node.textContent = message;
      node.classList.add('is-visible');
      window.clearTimeout(node._hideTimer);
      node._hideTimer = window.setTimeout(() => node.classList.remove('is-visible'), 2600);
    }
  }
  async function copyText(value) {
    const text = String(value || '');
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else {
        const input = make('textarea', 'hubaish-copy-fallback');
        input.value = text;
        document.body.append(input);
        input.select();
        const copied = document.execCommand('copy');
        input.remove();
        if (!copied) throw new Error('copy failed');
      }
      toast('تم النسخ.');
      return true;
    } catch {
      toast('تعذر النسخ التلقائي. حدّد النص وانسخه.');
      return false;
    }
  }
  function makeWhatsAppMessage(section, details) {
    const body = String(details || '').trim();
    return [
      'السلام عليكم، لدي طلب بخصوص دليل حبيش الذكي.',
      'القسم: ' + String(section || 'تواصل عام'),
      body,
      'أرجو مراجعة الطلب وتوجيهي إلى الإجراء المناسب.'
    ].filter(Boolean).join('\n');
  }
  function ensureSheet() {
    if (sheet) return sheet;
    sheet = make('dialog', 'hubaish-contact-sheet');
    sheet.id = 'hubaishDualWhatsAppSheet';
    sheet.setAttribute('aria-labelledby', 'hubaishContactSheetTitle');
    const panel = make('section', 'hubaish-contact-sheet-panel');
    const head = make('header', 'hubaish-contact-sheet-head');
    const titleWrap = make('div', '');
    const title = make('h3', '', 'اختر قناة واتساب');
    title.id = 'hubaishContactSheetTitle';
    titleWrap.append(make('span', 'hubaish-community-eyebrow', 'قنوات التواصل الرسمية'), title);
    const close = make('button', 'hubaish-community-close', 'إغلاق');
    close.type = 'button';
    close.setAttribute('aria-label', 'إغلاق نافذة اختيار واتساب');
    close.addEventListener('click', () => closeAnimated(sheet));
    head.append(titleWrap, close);
    const preview = make('p', 'hubaish-contact-preview');
    preview.id = 'hubaishContactMessagePreview';
    const options = make('div', 'hubaish-contact-options');
    LINES.forEach((line, index) => {
      const card = make('article', 'hubaish-contact-option');
      const meta = make('div', 'hubaish-contact-option-meta');
      const availability = make('span', 'hubaish-contact-private-note', 'بيانات الرقم مخفية. استخدم زر واتساب أو انسخ الرقم عند الحاجة.');
      meta.append(make('strong', '', line.label), availability);
      const actions = make('div', 'hubaish-contact-option-actions');
      const open = make('a', 'hubaish-contact-open', 'فتح واتساب');
      open.href = 'https://wa.me/' + line.id;
      open.target = window.Capacitor?.getPlatform?.() === 'android' ? '_self' : '_blank';
      open.rel = 'noopener noreferrer';
      open.referrerPolicy = 'no-referrer';
      open.setAttribute('aria-label', 'فتح واتساب عبر ' + line.label);
      open.addEventListener('click', () => window.setTimeout(() => closeAnimated(sheet), 80));
      const copy = make('button', 'hubaish-contact-copy', 'نسخ الرقم');
      copy.type = 'button';
      copy.setAttribute('aria-label', 'نسخ رقم ' + line.label);
      copy.addEventListener('click', () => copyText(line.display));
      actions.append(open, copy);
      card.append(meta, actions);
      options.append(card);
    });
    panel.append(head, preview, options);
    sheet.append(panel);
    sheet.addEventListener('click', event => { if (event.target === sheet) closeAnimated(sheet); });
    sheet.addEventListener('cancel', event => { event.preventDefault(); closeAnimated(sheet); });
    document.body.append(sheet);
    return sheet;
  }
  function closeAnimated(dialog) {
    if(!dialog || !dialog.open || dialog.classList.contains('is-closing'))return;
    if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){dialog.close();return;}
    dialog.classList.add('is-closing');
    window.setTimeout(()=>{
      dialog.classList.remove('is-closing');
      if(dialog.open)dialog.close();
    },180);
  }
  function open(section, details) {
    const dialog = ensureSheet();
    const message = makeWhatsAppMessage(section, details);
    $('#hubaishContactMessagePreview', dialog).textContent = message;
    dialog.querySelectorAll('.hubaish-contact-open').forEach((link, index) => {
      link.href = 'https://wa.me/' + LINES[index].id + '?text=' + encodeURIComponent(message);
    });
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
      dialog.classList.add('is-open');
    }
    return message;
  }
  function getDistrictRow(value) {
    const key = normalize(value);
    return DISTRICTS.find(row => normalize(row.name) === key || row.aliases.some(alias => normalize(alias) === key)) || null;
  }
  function canonicalDistrict(value) {
    const row = getDistrictRow(value);
    if (!row) return String(value || '');
    const profileNames = window.HubaishKnowledge?.getData?.()?.subDistricts || [];
    const match = profileNames.find(name => {
      const normalized = normalize(name);
      return normalized === normalize(row.name) || row.aliases.some(alias => normalize(alias) === normalized);
    });
    return match || row.aliases[0] || row.name;
  }
  function updateDirectoryIndex() {
    const cached = readJSON(CACHE.directory, null);
    if(cached?.version===2&&cached.villages&&typeof cached.villages==='object') {
      directoryIndex = cached.villages;
    }
    const profile = window.HubaishKnowledge?.getData?.() || {};
    const live = window.HubaishKnowledge?.getLiveData?.() || {};
    const names = profile.subDistricts?.length === 22 ? profile.subDistricts : DISTRICTS.map(row => canonicalDistrict(row.name));
    const index = window.HubaishDistrictVillages?.buildIndex?.(names, profile, live) || {};
    const mergedIndex = Object.create(null);
    DISTRICTS.forEach(row => {
      const canonical = canonicalDistrict(row.name);
      const source = index[canonical] || index[row.name] || { villages: [] };
      const cachedVillages = directoryIndex[row.name] || [];
      const merged = [...(KNOWN_VILLAGES[row.name] || []), ...(source.villages || []), ...cachedVillages];
      mergedIndex[row.name] = [...new Map(merged.map(name => [normalize(name), String(name).trim()])).values()]
        .filter(Boolean);
    });
    if(Object.keys(mergedIndex).some(name=>mergedIndex[name].length))directoryIndex=mergedIndex;
    writeJSON(CACHE.directory, {
      version: 2,
      savedAt: new Date().toISOString(),
      districts: DISTRICTS,
      villages: directoryIndex
    });
  }
  function villagesFor(district) {
    if (!Object.keys(directoryIndex).length) updateDirectoryIndex();
    const row = getDistrictRow(district);
    return row ? directoryIndex[row.name] || [] : [];
  }
  function searchByVillageChip(village, district) {
    activeVillage = String(village || '').trim();
    activeDistrict = String(district || '').trim();
    document.querySelectorAll('[data-hubaish-village-chip]').forEach(button => {
      const matched = normalize(button.dataset.village || '') === normalize(activeVillage);
      button.classList.toggle('matched', matched);
      button.setAttribute('aria-pressed', String(matched));
    });
    const locationFilter = document.getElementById('serviceDistrictFilter');
    if (locationFilter && activeDistrict) {
      const canonical = canonicalDistrict(activeDistrict);
      const option = Array.from(locationFilter.options).find(item =>
        normalize(item.value) === normalize(canonical) || normalize(item.textContent) === normalize(activeDistrict));
      if (option) {
        locationFilter.value = option.value;
        locationFilter.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }
    window.HubaishKnowledge?.setLocationFilter?.(activeVillage);
    window.dispatchEvent(new CustomEvent('hubaish:village-selected', {
      detail: { village: activeVillage, district: activeDistrict }
    }));
    return activeVillage;
  }
  function buildDistrictChip(name) {
    const button = make('button', 'hubaish-district-chip', name);
    button.type = 'button';
    button.dataset.district = name;
    button.addEventListener('click', () => {
      const select = $('#expatDistrict');
      if (select) {
        select.value = name;
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
      $('#expatHub')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return button;
  }
  function renderAtlasChips() {
    const panel = $('#districtAtlasPanel');
    if (!panel) return;
    panel.querySelectorAll('.ha-subdistrict-chip:not([data-hubaish-enhanced])').forEach(original => {
      const children = Array.from(original.children);
      const number = original.querySelector('b')?.textContent || '';
      const name = children.find(child => child.tagName === 'SPAN')?.textContent?.trim() || '';
      if (!name) return;
      const row = getDistrictRow(name);
      if (!row) return;
      const displayName = row.name;
      const card = make('article', 'hubaish-uzlah-card');
      card.dataset.hubaishEnhanced = 'true';
      card.dataset.atlasSubdistrictCard = 'true';
      const head = make('div', 'hubaish-uzlah-head');
      head.append(make('span', 'hubaish-uzlah-number', number), make('strong', '', displayName), make('small', '', 'العدد المرجعي للقرى: ' + row.count));
      const villages = make('div', 'hubaish-village-chips');
      const names = villagesFor(displayName);
      if (names.length) {
        names.forEach(village => {
          const chip = make('button', 'hubaish-village-chip', village);
          chip.type = 'button';
          chip.dataset.hubaishVillageChip = 'true';
          chip.dataset.village = village;
          chip.dataset.district = displayName;
          chip.setAttribute('aria-pressed', 'false');
          chip.addEventListener('click', () => searchByVillageChip(village, displayName));
          villages.append(chip);
        });
      } else {
        villages.append(make('span', 'hubaish-village-empty', 'أسماء القرى التفصيلية غير متاحة في السجل الحالي.'));
      }
      const footer = make('div', 'hubaish-uzlah-footer');
      footer.append(make('span', 'hubaish-data-note', 'العدد مرجعي، والأسماء تحتاج مطابقة محلية.'));
      const quick = make('div', 'hubaish-district-quick-links');
      const currentIndex = DISTRICTS.findIndex(other => other.name === row.name);
      const linked = [-2,-1,1,2].map(offset => DISTRICTS[(currentIndex + offset + DISTRICTS.length) % DISTRICTS.length]).filter(Boolean);
      linked.forEach(other => quick.append(buildDistrictChip(other.name)));
      footer.append(make('span','hubaish-quick-links-label','العُزل المجاورة (روابط مرجعية)'),quick);
      card.append(head, villages, footer);
      original.replaceWith(card);
    });
    const grid=panel.querySelector('.ha-subdistrict-chips');
    if(grid){
      const rank=new Map(DISTRICTS.map((row,index)=>[normalize(canonicalDistrict(row.name)),index]));
      const cards=Array.from(grid.querySelectorAll('.hubaish-uzlah-card'));
      const sortedCards=[...cards].sort((a,b)=>{
        const nameA=normalize(a.querySelector('.hubaish-uzlah-head strong')?.textContent);
        const nameB=normalize(b.querySelector('.hubaish-uzlah-head strong')?.textContent);
        return (rank.get(nameA)??999)-(rank.get(nameB)??999);
      });
      const orderChanged=cards.some((card,index)=>card!==sortedCards[index]);
      if(orderChanged){
        const fragment=document.createDocumentFragment();
        sortedCards.forEach(card=>fragment.append(card));
        grid.append(fragment);
      }
    }
    if (!panel.querySelector('.hubaish-adjacency-note') && panel.querySelector('.ha-subdistrict-section')) {
      panel.querySelector('.ha-subdistrict-section').append(
        make('p','hubaish-adjacency-note','قائمة مرجعية مجتمعية قابلة للتحديث. شرائح التنقل روابط مقترحة ولا تمثل حدوداً جغرافية أو تبعية إدارية مثبتة.')
      );
    }
  }
  function formDetails(form, section) {
    const lines = [];
    const controls = Array.from(form?.elements || []);
    controls.forEach(field => {
      const type = String(field.type || '').toLowerCase();
      const name = String(field.name || '').trim();
      if (!name || field.disabled || field.hasAttribute?.('data-honeypot') ||
          ['password','file','hidden','submit','button','reset'].includes(type)) return;
      if (type === 'checkbox') {
        if (!field.checked) return;
        if (name === 'publishConsent') {
          lines.push('الموافقة على النشر: نعم');
          return;
        }
        const label = field.closest?.('label');
        const labelText = String(label?.querySelector?.('span')?.textContent || label?.textContent || '').replace(/[＊*]/g, '').replace(/\s+/g, ' ').trim();
        if (labelText) lines.push(labelText + ': نعم');
        return;
      }
      if (type === 'radio' && !field.checked) return;
      const rawValue = type === 'select-one' || type === 'select-multiple'
        ? String(field.selectedOptions?.[0]?.textContent || '').trim()
        : String(field.value || '').trim();
      if (!rawValue || /^(?:\.\.\.|…|—|-)+$/.test(rawValue)) return;
      const label = field.closest?.('label');
      const labelNode = label?.querySelector?.('.field-label,span');
      const title = String(labelNode?.textContent || label?.firstChild?.textContent || name)
        .replace(/[＊*]/g, '').replace(/\s+/g, ' ').replace(/[：:]+\s*$/, '').trim();
      const value = (name === 'mediaType' && rawValue === 'photo') ? 'صورة'
        : (name === 'mediaType' && rawValue === 'video') ? 'فيديو'
        : rawValue;
      lines.push(title + ': ' + value.slice(0, 800));
    });
    return lines.join('\n') || 'طلب تواصل من نموذج ' + String(section || 'الدليل');
  }
  function addFormContactButton(form, section) {
    if (!form || form.dataset.hubaishContactReady === 'true') return;
    form.dataset.hubaishContactReady = 'true';
    const button = make('button', 'hubaish-admin-form-contact', 'إرسال التفاصيل عبر واتساب الإدارة');
    button.type = 'button';
    button.addEventListener('click', () => open(section, formDetails(form, section)));
    form.append(button);
  }
  const FORM_CONTEXTS = [
    ['communityLostForm','بلاغ مفقود أو معثور عليه'],
    ['initiativeContributionForm','إرسال مبادرة مجتمعية'],
    ['libraryImpressionForm','انطباع أو ملاحظة على إصدارات المكتبة'],
    ['communityBulletinForm','إرسال إعلان أو تنويه للمجتمع'],
    ['marketListingForm','سوق حبيش — إعلان أو طلب تعديل'],
    ['serviceContributionForm','طلب إضافة أو تعديل خدمة'],
    ['jobListingForm','استفسار أو إعلان فرصة عمل'],
    ['jobSeekerForm','استفسار عن المهارات والباحثين عن عمل'],
    ['wwhRequestForm','طلب خدمة من المجتمع'],
    ['wwhGoldForm','استفسار الشراكات والسفراء'],
    ['landmarkContributionForm','بلاغ أو إضافة معلم'],
    ['figureContributionForm','إضافة أو تعديل سجل شخصية'],
    ['photoContributionForm','ملاحظة على صورة أو مادة أرشيفية'],
    ['authorSubmissionForm','إضافة كتاب أو مؤلف'],
    ['familyCvForm','طلب أو تعديل سجل مجتمعي'],
    ['archiveSubmissionForm','إرسال وثيقة أو مادة أرشيفية']
  ];
  function bindContextButtons() {
    FORM_CONTEXTS.forEach(([id,section]) => addFormContactButton(document.getElementById(id), section));
    const aiForm = $('#aiForm');
    if (aiForm && !aiForm.dataset.hubaishContactReady) {
      const button = make('button','hubaish-admin-form-contact','إرسال ملاحظة المساعد للإدارة');
      button.type = 'button';
      button.addEventListener('click', () => {
        const question = $('#aiInput')?.value || '';
        const lastMessages = Array.from($('#aiChatLog')?.querySelectorAll('.chat-msg') || []).slice(-2).map(x => x.textContent.trim());
        open('ملاحظات المساعد الذكي', [question, ...lastMessages].filter(Boolean).join('\n'));
      });
      aiForm.append(button);
      aiForm.dataset.hubaishContactReady = 'true';
    }
  }
  function createContactCard() {
    const card = make('section','hubaish-community-card hubaish-contact-card');
    card.id = 'hubaishOfficialContactCard';
    const head = make('header','hubaish-community-card-head');
    head.append(make('span','hubaish-community-eyebrow','قنوات التواصل'),make('h3','','تواصل مع إدارة الدليل'));
    const rows = make('div','hubaish-contact-lines');
    LINES.forEach((line,index) => {
      const row = make('article','hubaish-contact-line');
      const info = make('div','hubaish-contact-line-copy');
      const note=make('span','hubaish-contact-private-note','الرقم مخفي من العرض. يمكنك فتح واتساب أو نسخه عند الحاجة.');
      info.append(make('strong','',line.label), note);
      const actions=make('div','hubaish-contact-line-actions');
      const open=make('a','hubaish-contact-open','فتح واتساب');
      open.href='https://wa.me/'+line.id;
      open.target=window.Capacitor?.getPlatform?.()==='android'?'_self':'_blank';
      open.rel='noopener noreferrer';open.referrerPolicy='no-referrer';
      open.setAttribute('aria-label','فتح واتساب عبر '+line.label);
      const copy=make('button','hubaish-contact-copy','نسخ الرقم');
      copy.type='button';copy.setAttribute('aria-label','نسخ رقم '+line.label);
      copy.addEventListener('click',()=>copyText(line.display));
      actions.append(open,copy);
      row.append(info,actions);rows.append(row);
    });
    const action=make('button','hubaish-community-primary','اختيار قناة واتساب');
    action.type='button';action.addEventListener('click',()=>open('تواصل معنا','طلب تواصل عام'));
    const legal=make('button','hubaish-community-secondary','شروط الاستخدام والخصوصية');
    legal.type='button';legal.addEventListener('click',openLegal);
    card.append(head,rows,action,legal);
    return card;
  }
  function createExpatCard() {
    const card=make('section','hubaish-community-card hubaish-expat-card');
    card.id='expatHub';
    const head=make('header','hubaish-community-card-head');
    head.append(make('span','hubaish-community-eyebrow','بوابة المغتربين'),make('h3','','بوابة المغتربين: اطلب لعائلتك في حُبَيْش'));
    head.append(make('p','','تنسيق طلبات العائلات في عُزل وقرى المديرية دون وساطة مالية.'));
    const kinds=make('div','hubaish-expat-categories');
    kinds.setAttribute('role','group');
    kinds.setAttribute('aria-label','اختيار نوع طلب العائلة');
    const quickKinds=[
      ['food','السلال الغذائية والمقاضي المنزلية'],
      ['gift','الهدايا والمناسبات'],
      ['health','الأدوية والمستلزمات الصحية'],
      ['other','طلب خاص للعائلة']
    ];
    quickKinds.forEach(([value,label])=>{
      const button=make('button','hubaish-expat-category',label);
      button.type='button';
      button.dataset.expatKind=value;
      button.setAttribute('aria-pressed','false');
      kinds.append(button);
    });
    const form=make('form','hubaish-expat-form');form.id='expatOrderForm';
    const fields=make('div','hubaish-expat-grid');
    const nameField=make('label','hubaish-extra-field','اسمك');
    const name=make('input','');name.name='expatName';name.autocomplete='name';name.required=true;name.maxLength=100;nameField.append(name);
    const typeField=make('label','hubaish-extra-field','نوع الطلب');
    const type=make('select','');type.name='requestType';type.required=true;
    [['','اختر نوع الطلب'],['food','سلة غذائية أو مقاضي'],['gift','هدية أو مناسبة'],['health','أدوية أو مستلزمات صحية'],['other','طلب خاص']].forEach(([value,label])=>{const option=make('option','',label);option.value=value;type.append(option);});
    type.id='expatRequestType';
    typeField.append(type);
    kinds.addEventListener('click',event=>{
      const button=event.target.closest('[data-expat-kind]');
      if(!button||!kinds.contains(button))return;
      type.value=button.dataset.expatKind;
      type.dispatchEvent(new Event('change',{bubbles:true}));
      kinds.querySelectorAll('[data-expat-kind]').forEach(item=>{
        const active=item===button;
        item.classList.toggle('is-active',active);
        item.setAttribute('aria-pressed',String(active));
      });
    });
    const districtField=make('label','hubaish-extra-field','العزلة المستلمة');
    const district=make('select','');district.id='expatDistrict';district.name='district';district.required=true;
    const emptyDistrict=make('option','','اختر العزلة');emptyDistrict.value='';district.append(emptyDistrict);
    DISTRICTS.forEach(row=>{const option=make('option','',row.name);option.value=row.name;district.append(option);});
    districtField.append(district);
    const villageField=make('label','hubaish-extra-field','القرية المستلمة');
    const village=make('select','');village.id='expatVillage';village.name='village';village.required=true;
    const initialVillage=make('option','','اختر العزلة أولاً');initialVillage.value='';village.append(initialVillage);
    villageField.append(village);
    const recipientField=make('label','hubaish-extra-field','اسم المستلم');
    const recipient=make('input','');recipient.name='recipientName';recipient.required=true;recipient.maxLength=100;recipientField.append(recipient);
    const phoneField=make('label','hubaish-extra-field','رقم المستلم مع مفتاح الدولة');
    const phone=make('input','');phone.name='recipientPhone';phone.type='tel';phone.dir='ltr';phone.inputMode='tel';phone.required=true;phone.maxLength=24;phone.placeholder='+967…';phoneField.append(phone);
    fields.append(nameField,typeField,districtField,villageField,recipientField,phoneField);
    const detailsField=make('label','hubaish-extra-field hubaish-expat-details','تفاصيل الطلب');
    const details=make('textarea','');details.name='details';details.required=true;details.rows=4;details.maxLength=1800;details.placeholder='الكمية، النوع، الموعد، وأي تعليمات تسليم';detailsField.append(details);
    const manualField=make('label','hubaish-extra-field hubaish-village-manual','اسم القرية عند عدم ظهورها في القائمة');
    const manual=make('input','');manual.id='expatVillageManual';manual.name='villageManual';manual.maxLength=100;manual.placeholder='اكتب اسم القرية كما يعرفه أهلها';manualField.append(manual);
    const status=make('p','hubaish-expat-status');status.id='expatOrderStatus';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const submit=make('button','hubaish-community-primary','اطلب لعائلتك الآن');submit.type='submit';
    form.append(fields,detailsField,manualField,status,submit);
    district.addEventListener('change',()=>populateVillages(district.value,village,manual));
    form.addEventListener('submit',event=>{
      event.preventDefault();
      if(!form.reportValidity())return;
      const row=getDistrictRow(district.value);
      const selectedVillage=village.value==='other'?manual.value.trim():village.value;
      const villageName=manual.value.trim()||selectedVillage;
      const normalizedPhone=phone.value.replace(/[^\d+]/g,'');
      if(village.value==='other'&&!manual.value.trim()){
        manual.setCustomValidity('اكتب اسم القرية أولاً.');manual.reportValidity();manual.setCustomValidity('');return;
      }
      if(!/^\+?[1-9]\d{7,14}$/.test(normalizedPhone)){
        phone.setCustomValidity('أدخل رقماً دولياً صحيحاً مع مفتاح الدولة.');phone.reportValidity();phone.setCustomValidity('');return;
      }
      const message=[
        'بوابة المغتربين — اطلب لعائلتك في حُبَيْش',
        'اسم مقدم الطلب: '+name.value.trim(),
        'نوع الطلب: '+type.options[type.selectedIndex].textContent,
        'العزلة: '+(row?.name||district.value),
        'العدد المرجعي للقرى في العزلة: '+(row?.count||'غير محدد'),
        'القرية: '+villageName,
        'اسم المستلم: '+recipient.value.trim(),
        'رقم المستلم: '+normalizedPhone,
        'تفاصيل الطلب: '+details.value.trim()
      ].join('\n');
      status.textContent='اختر قناة التواصل لإرسال تفاصيل الطلب.';
      open('طلب للمغتربين — اطلب لعائلتك في حُبَيْش',message);
    });
    card.append(head,kinds,form);
    return card;
  }
  function populateVillages(district,village,manual) {
    village.replaceChildren();
    const names=villagesFor(district);
    if(names.length){
      const initial=make('option','','اختر القرية');initial.value='';village.append(initial);
      names.forEach(name=>{const option=make('option','',name);option.value=name;village.append(option);});
      const other=make('option','','قرية أخرى — اكتب الاسم');other.value='other';village.append(other);
      manual.required=false;
    }else{
      const other=make('option','','لا توجد أسماء منشورة لهذه العزلة — اكتب القرية');other.value='other';village.append(other);
      village.value='other';manual.required=true;
    }
    const row=getDistrictRow(district);
    village.setAttribute('aria-label',row?'قائمة قرى '+row.name:'قائمة القرى');
  }
  const EMERGENCY_NUMBERS_FALLBACK = Object.freeze([
    { number: '191', label: 'الإسعاف والدفاع المدني' },
    { number: '199', label: 'الشرطة' }
  ]);
  function emergencyNumbersFromServer() {
    const items = window.HubaishLiveAppConfig?.getItems?.('emergency_numbers') || [];
    return items.map(item => {
      const data = item?.data && typeof item.data === 'object' && !Array.isArray(item.data) ? item.data : {};
      const number = String(data.number || data.phone || '').replace(/\D/g, '');
      const label = String(data.label || item.title || '').trim().slice(0, 80);
      if (!/^\d{2,6}$/.test(number) || !label) return null;
      return { number, label };
    }).filter(Boolean).slice(0, 12);
  }
  function renderEmergencyNumbers(root) {
    if (!root) return;
    const serverRows = emergencyNumbersFromServer();
    const rows = serverRows.length ? serverRows : EMERGENCY_NUMBERS_FALLBACK;
    root.replaceChildren();
    rows.forEach(({ number, label }) => {
      const link = make('a', 'hubaish-emergency-number');
      link.href = 'tel:' + number;
      link.setAttribute('aria-label', label + ' ' + number);
      const copy = make('strong', '', label);
      const value = make('b', '', number);
      value.dir = 'ltr';
      value.style.unicodeBidi = 'isolate';
      value.style.whiteSpace = 'nowrap';
      link.append(copy, value);
      root.append(link);
    });
  }
  function refreshEmergencyNumbers() {
    document.querySelectorAll('.hubaish-emergency-numbers, #communityEmergencyNumbersList')
      .forEach(renderEmergencyNumbers);
  }
  function createFieldServicesCard() {
    const card=make('section','hubaish-community-card hubaish-field-card');
    card.id='hubaishFieldServices';
    const head=make('header','hubaish-community-card-head');
    head.append(make('span','hubaish-community-eyebrow','دليل ميداني'),make('h3','','دليل الطوارئ والمراكز الصحية المناوبة والفرزات'));
    head.append(make('p','','بيانات إرشادية للطوارئ والمرافق. لا تعني قائمة المنشآت أنها مناوبة الآن ما لم يظهر مصدر مؤرخ يؤكد المناوبة.'));
    const emergency=make('section','hubaish-emergency-panel');
    emergency.append(make('h4','','أرقام الطوارئ العامة'));
    const emergencyNumbers=make('div','hubaish-emergency-numbers');
    renderEmergencyNumbers(emergencyNumbers);
    emergency.append(emergencyNumbers,make('h4','','مراكز صحية وصيدليات مناوبة'),make('p','hubaish-data-note','تُعرض هنا المنشآت التي لها سجل محفوظ. حالة المناوبة غير مؤكدة ما لم تُرفق جهة النشر بتاريخ ووقت سريان.' ));
    const list=make('div','hubaish-emergency-list');list.id='hubaishEmergencyList';
    emergency.append(list);
    const routes=make('section','hubaish-routes-panel');
    routes.append(make('h4','','دليل الفرزات وخطوط السير'));
    const routeRows=[
      ['العُزل والقرى ⇄ ظُلمة','مركز المديرية ووجهة الخدمات الإدارية.'],
      ['ظُلمة ⇄ مدينة إب','الممر المرجعي للوصول إلى مدينة المحافظة.'],
      ['جبل خضراء ⇄ مروحة ⇄ نقيل العقاب','يرد هذا المسار ضمن سجل مشاريع الطرق في بيانات المديرية.']
    ];
    routeRows.forEach(([title,body])=>{const row=make('article','hubaish-route-row');row.append(make('strong','',title),make('p','',body));routes.append(row);});
    routes.append(make('p','hubaish-data-note','لا تتوفر مواعيد فرزات أو تعرفة أو أرقام سائقين موثقة في ملفات المشروع. تحقق محلياً من موعد الرحلة وحالة الطريق قبل التحرك.'));
    const offline=make('div','hubaish-offline-ready');offline.id='hubaishOfflineReady';
    offline.setAttribute('role','status');offline.setAttribute('aria-live','polite');
    card.append(emergency,routes,offline);
    return card;
  }
  function renderEmergencyList(rows) {
    const root=$('#hubaishEmergencyList');if(!root)return;
    root.replaceChildren();
    const byId=new Map();
    (rows||[]).filter(item=>['health','pharmacy'].includes(item.serviceCategory||item.category))
      .forEach(item=>byId.set(String(item.id),item));
    Object.values(facilityDutyById).forEach(item=>{
      const id=String(item.id||'');
      if(!id||byId.has(id))return;
      byId.set(id,{
        id,title:item.name||'منشأة صحية',name:item.name||'منشأة صحية',
        serviceCategory:item.category||'health',location:item.location||'حبيش، محافظة إب',
        source:'سجل منشآت مباشر من قاعدة بيانات الدليل.'
      });
    });
    const facilities=[...byId.values()]
      .sort((a,b)=>(a.id==='dhulmah-health-2026'?-1:0)-(b.id==='dhulmah-health-2026'?-1:0));
    if(!facilities.length){root.append(make('p','hubaish-village-empty','لا توجد سجلات صحية أو صيدليات محفوظة بعد. أرسل مساهمة موثقة لإضافتها.'));return;}
    facilities.forEach(item=>{
      const row=make('article','hubaish-health-row');
      row.dataset.serviceRecordId=String(item.id||'');
      const copy=make('div','hubaish-health-copy');
      const current=facilityDutyById[String(item.id)]||null;
      const statusKey=current?.dutyStatus||'unknown';
      const dutyLabel=DUTY_LABELS[statusKey]||DUTY_LABELS.unknown;
      const source=make('small','',item.source||'مرجع محفوظ في دليل الخدمات.');
      const statusNode=make('small','hubaish-duty-state',dutyLabel);
      const timestamp=make('small','hubaish-duty-updated');
      if(current?.updatedAt){
        const parsed=new Date(current.updatedAt);
        timestamp.textContent=Number.isNaN(parsed.getTime())?'وقت التحديث غير متاح':'آخر تحديث تلقائي: '+parsed.toLocaleString('ar-YE',{timeZone:'Asia/Aden',dateStyle:'short',timeStyle:'short'});
      }else{
        timestamp.textContent='لم يُسجل تحديث مناوبة مباشر بعد';
      }
      timestamp.dataset.updatedAt=current?.updatedAt||'';
      const category=current?.category||item.serviceCategory||item.category||'health';
      const categoryLabel=category==='pharmacy'?'صيدلية':'منشأة صحية';
      const categoryNode=make('small','hubaish-facility-category',categoryLabel);categoryNode.dataset.category=category;
      statusNode.dataset.dutyStatus=statusKey;
      copy.append(
        make('strong','',item.title||item.name||'مرفق صحي'),
        make('p','',item.location||current?.location||'الموقع بحاجة إلى مطابقة'),
        categoryNode,
        statusNode
      );
      const actions=make('div','hubaish-health-actions');
      const phone=String(current?.phone||item.phone||item.telephone||'').replace(/[^\d+]/g,'');
      if(/^\+?[1-9]\d{7,14}$/.test(phone)){
        const call=make('a','hubaish-call-link','اتصال مباشر');
        call.href='tel:'+(phone.startsWith('+')?phone:'+'+phone);
        call.dataset.facilityName=item.title||item.name||'المرفق الصحي';
        call.setAttribute('aria-label','اتصال بـ '+(item.title||item.name||'المرفق الصحي'));
        actions.append(call);
      }else{
        actions.append(make('span','hubaish-phone-unverified','رقم اتصال غير منشور'));
      }
      const details=document.createElement('details');
      details.className='hubaish-health-details';
      const english=/^en(?:-|$)/i.test(document.documentElement.lang||'');
      details.append(make('summary','',english?'Source, status and updates':'المصدر والحالة والتحديثات'));
      const detailsBody=make('div','hubaish-health-details-body');
      detailsBody.append(source,timestamp);
      const secondaryActions=make('div','hubaish-health-actions hubaish-health-details-actions');
      const update=make('button','hubaish-facility-update','تحديث رقم المناوبة أو التواصل مباشرة');
      update.type='button';update.addEventListener('click',()=>showFacilityDutyDialog(item,current));
      const report=make('button','hubaish-facility-report','إبلاغ عن رقم غير صحيح');
      report.type='button';report.addEventListener('click',()=>showFacilityReportDialog(item,current));
      secondaryActions.append(update,report);
      detailsBody.append(secondaryActions);
      details.append(detailsBody);
      row.append(copy,actions,details);
      root.append(row);
    });
    localizeEmergencyCards(root);
  }
  async function loadEmergencyData() {
    const cached=readJSON(CACHE.services,null);
    if(cached?.schemaVersion===1&&Array.isArray(cached.services)){
      serviceSnapshot=cached;renderEmergencyList(cached.services);
    }
    try{
      const fresh=window.HubaishOffline?.fetchJSON
        ? await window.HubaishOffline.fetchJSON('./data/services.json',{cache:'no-cache',headers:{Accept:'application/json'}},5000)
        : await fetch('./data/services.json',{cache:'no-cache'}).then(async response=>{if(!response.ok)throw new Error('HTTP '+response.status);return response.json();});
      if(fresh?.schemaVersion!==1||!Array.isArray(fresh.services))throw new Error('بيانات الخدمات غير مكتملة.');
      serviceSnapshot=fresh;writeJSON(CACHE.services,fresh);renderEmergencyList(fresh.services);
    }catch{
      if(!serviceSnapshot)renderEmergencyList([]);
    }
    if(navigator.onLine)await refreshFacilityDutyData();
    updateOfflineStatus();
  }
  function updateOfflineStatus() {
    const node=$('#hubaishOfflineReady');if(!node)return;
    const directory=readJSON(CACHE.directory,null);
    const services=serviceSnapshot||readJSON(CACHE.services,null);
    const districtsReady=Array.isArray(directory?.districts)&&directory.districts.length===22;
    const servicesReady=Array.isArray(services?.services);
    const english=/^en(?:-|$)/i.test(document.documentElement.lang||'');
    const network=navigator.onLine?(english?'Online':'متصل'):(english?'Offline':'دون اتصال');
    const signature=[districtsReady,servicesReady,network,english?'en':'ar'].join('|');
    if(node.dataset.snapshot===signature)return;
    node.dataset.snapshot=signature;
    node.replaceChildren(
      make('strong','',english?(districtsReady?'22 sub-districts are saved on this device':'Preparing sub-district data'):(districtsReady?'بيانات العُزل الـ22 محفوظة محلياً':'يجري تجهيز بيانات العُزل')),
      make('span','',english?(servicesReady?'Health facility directory is saved locally':'Facility data will be saved after a successful connection'):(servicesReady?'دليل المرافق الصحية محفوظ محلياً':'بيانات المرافق الصحية ستُحفظ بعد أول اتصال ناجح')),
      make('small','', (english?'Network status: ':'حالة الشبكة: ')+network)
    );
    node.classList.toggle('is-ready',districtsReady&&servicesReady);
  }
  function insertMoreCards() {
    const view=$('#view-more'),header=view?.querySelector('.section-header');
    if(!view||!header)return;
    const cards=[...view.querySelectorAll('.hubaish-contact-card')];
    const card=cards.shift()||createContactCard();
    cards.forEach(item=>item.remove());
    const settings=view.querySelector('[data-more-panel="settings"]');
    if(settings)settings.append(card);
    else if(card.parentElement!==view)header.after(card);
  }
  function insertServicesCards() {
    const view=$('#view-services');
    const header=view?.querySelector('.section-header,.life-hub-heading');
    if(!view||!header)return;

    let expat=$('#expatHub');
    const expatIsComplete=Boolean(
      expat?.querySelector('#expatOrderForm') &&
      expat.querySelector('h3')?.textContent.includes('بوابة المغتربين') &&
      expat.querySelector('#expatOrderForm button[type="submit"]')
    );
    if(!expatIsComplete){
      const replacement=createExpatCard();
      if(expat)expat.replaceWith(replacement);
      expat=replacement;
    }

    let field=$('#hubaishFieldServices');
    const fieldIsComplete=Boolean(
      field?.querySelector('a[href="tel:191"]') &&
      field.querySelector('a[href="tel:199"]') &&
      field.querySelector('#hubaishEmergencyList')
    );
    if(!fieldIsComplete){
      const replacement=createFieldServicesCard();
      if(field)field.replaceWith(replacement);
      field=replacement;
    }

    const stage=view.querySelector(':scope > .ux-services-hub');
    const expatPanel=stage?.querySelector('[data-ux-panel="expat"]');
    const facilitiesPanel=stage?.querySelector('[data-ux-panel="facilities"]');
    if(expatPanel)expatPanel.prepend(expat);
    else view.insertBefore(expat,stage||header.nextSibling||null);
    if(facilitiesPanel)facilitiesPanel.prepend(field);
    else view.insertBefore(field,expat.parentElement===view?expat.nextSibling:(stage||header.nextSibling||null));

    const jobs=$('#hubaishJobsPanel');
    const hub=$('#smartWinWinHub');
    if(jobs&&hub&&jobs.parentElement===view&&hub.parentElement===view)view.insertBefore(jobs,hub);
  }
  function openLegal() {
    if(!legalDialog){
      legalDialog=make('dialog','hubaish-legal-dialog');
      legalDialog.id='legalModal';
      legalDialog.setAttribute('aria-labelledby','hubaishLegalTitle');
      const panel=make('section','hubaish-legal-panel');
      const head=make('header','hubaish-community-card-head');
      const heading=make('h3','','إخلاء المسؤولية وشروط الاستخدام والخصوصية');heading.id='hubaishLegalTitle';
      head.append(make('span','hubaish-community-eyebrow','الوثيقة القانونية'),heading);
      const close=make('button','hubaish-community-close','إغلاق');close.type='button';close.addEventListener('click',()=>closeAnimated(legalDialog));
      panel.append(head);
      const offline=make('span','hubaish-legal-offline-badge','الجاهزية الكاملة بدون إنترنت (Offline Ready)');
      const list=make('ol','hubaish-legal-list');
      [
        'المبادرة مستقلة ولا تمثل أي جهة حكومية أو سياسية أو عسكرية، ولا تتحدث باسم أي جهة.',
        'المعلومات إرشادية وتعريفية ومجتمعية، وقد تتغير حالة المواقع والخدمات والفرص. تحقّق من الجهة المختصة قبل اتخاذ قرار.',
        'التعامل على السلع والخدمات يتم مباشرة بين المستخدم ومقدم الخدمة. لا يتولى الدليل الوساطة المالية ولا يستلم الأموال أو يحولها أو يضمن إتمام الاتفاق.',
        'يحفظ التطبيق بعض التفضيلات والبيانات على الجهاز لدعم التصفح دون اتصال. لا يتتبع التطبيق الموقع الحي للمستخدم ولا يجمع سجل تحركات GPS.',
        'يحق لصاحب المعلومة طلب تعديلها أو حذفها بعد مراجعة الطلب عبر قنوات واتساب الإدارة المزدوجة، وتُراجع المساهمة قبل اعتمادها أو إزالتها.'
      ].forEach(text=>list.append(make('li','',text)));
      const contact=make('button','hubaish-community-primary','طلب تعديل أو حذف معلومة');contact.type='button';contact.addEventListener('click',()=>{closeAnimated(legalDialog);open('طلب تعديل أو حذف معلومة','أرجو مراجعة طلب تعديل أو حذف معلومة من دليل حبيش.');});
      panel.append(offline,list,make('p','hubaish-data-note','قد تتطلب الروابط والخدمات الخارجية اتصالاً بالإنترنت، أما ملفات الدليل المحلية المحفوظة فتظل متاحة دون اتصال.'),contact,close);
      legalDialog.append(panel);
      legalDialog.addEventListener('click',event=>{if(event.target===legalDialog)closeAnimated(legalDialog);});
      legalDialog.addEventListener('cancel',event=>{event.preventDefault();closeAnimated(legalDialog);});
      document.body.append(legalDialog);
    }
    if(!legalDialog.open)legalDialog.showModal();
  }
  function addLegalEntryPoints() {
    const title='إخلاء المسؤولية وشروط الاستخدام والخصوصية';
    const policy=$('#privacyPolicyTitle')?.closest('details');
    if(policy&&!policy.querySelector('[data-open-legal]')){
      const button=make('button','hubaish-community-secondary',title);
      button.type='button';button.dataset.openLegal='true';button.addEventListener('click',openLegal);
      policy.append(button);
    }
    const footer=$('.site-footer');
    if(footer&&!footer.querySelector('[data-open-legal]')){
      const button=make('button','hubaish-footer-legal',title);
      button.type='button';button.dataset.openLegal='true';button.addEventListener('click',openLegal);footer.append(button);
    }
  }
    function buildCurrencySummary() {
    const amount=$('#currencyAmount')?.value||'—';
    const from=$('#currencyFrom');const to=$('#currencyTo');
    const fromLabel=from?.selectedOptions?.[0]?.textContent?.trim()||from?.value||'—';
    const toLabel=to?.selectedOptions?.[0]?.textContent?.trim()||to?.value||'—';
    const converted=$('#currencyResult')?.textContent?.trim()||'—';
    const selected=document.querySelector('[data-exchange-market].active,[data-exchange-market][aria-pressed="true"]');
    const marketKey=selected?.dataset.exchangeMarket||'sanaa';
    const marketName=marketKey==='aden'?'عدن':'صنعاء / إب';
    const rate=(id)=>$('#'+id)?.textContent?.trim()||'غير متاح';
    const source=$('#currencySourceNote')?.textContent?.trim()||'مصدر سعر الصرف غير متاح';
    const update=$('#exchangeUpdateLabel')?.textContent?.trim()||'وقت تحديث السعر غير متاح';
    const time=new Date().toLocaleString('ar-YE',{timeZone:'Asia/Aden',dateStyle:'short',timeStyle:'short'});
    return [
      'ملخص حوالة من حاسبة الصرف — دليل حبيش الذكي',
      'السوق المختار: '+marketName,
      'المبلغ: '+amount+' '+fromLabel,
      'العملة المستلمة: '+toLabel,
      'الناتج التقريبي: '+converted,
      'أسعار الشراء المرجعية — الدولار: '+rate('marketUsdBuy')+'؛ السعودي: '+rate('marketSarBuy'),
      'أسعار البيع المرجعية — الدولار: '+rate('marketUsdSell')+'؛ السعودي: '+rate('marketSarSell'),
      'حالة التحديث: '+update,
      'تفاصيل المصدر والتوقيت: '+source,
      'وقت إنشاء الملخص: '+time,
      'الأسعار استرشادية وتتغير حسب السوق والوقت.'
    ].join('\n');
  }
  function addCurrencyShare() {
    const root=$('.exchange-result');
    if(!root||$('#currencyTransferShare')||$('#currencyTransferCopy'))return;
    const actions=make('div','hubaish-currency-actions');
    actions.id='currencyTransferActions';
    const share=make('button','hubaish-community-primary','مشاركة ملخص الحوالة عبر واتساب');
    share.id='currencyTransferShare';share.type='button';
    share.addEventListener('click',()=>open('ملخص الحوالة — حاسبة الصرف',buildCurrencySummary()));
    const copy=make('button','hubaish-community-secondary','نسخ الملخص');
    copy.id='currencyTransferCopy';copy.type='button';
    copy.addEventListener('click',()=>copyText(buildCurrencySummary()));
    actions.append(share,copy);
    root.insertAdjacentElement('afterend',actions);
  }
    function decorateHeritageCards() {
    const data=window.HubaishKnowledge?.getData?.();
    const profile=window.HubaishKnowledge?.getData?.()||{};
    if(!data)return;
    const byId=new Map();
    ['landmarkRecords','schools','additionalMosques'].forEach(key=>(data[key]||[]).forEach(item=>{if(item.id)byId.set(String(item.id),item);}));
    const atlasById=new Map((profile.records||[]).map(item=>[String(item.id),item]));
    const decorate=(card,item)=>{
      if(!item)return;
      const rule=item.conservation_rule||CONSERVATION_RULE;
      if(!card.querySelector('.hubaish-conservation-rule')){
        const box=make('aside','hubaish-conservation-rule');
        box.append(make('strong','','ميثاق الصون التراثي'),make('p','',rule));
        card.append(box);
      }
      const location=item.location||item.place;
      if(location&&!card.querySelector('.hubaish-map-link')){
        const link=make('a','hubaish-map-link','الموقع على الخريطة');
        link.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent([item.title||item.name||'',location,'مديرية حبيش، محافظة إب، اليمن'].filter(Boolean).join(' '));
        link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';card.append(link);
      }
    };
    ['#knowledgeLandmarksList','#knowledgeSchoolsList','#knowledgeAdditionalMosquesList','#knowledgePublicPlacesList'].forEach(selector=>{
      document.querySelectorAll(selector+' .knowledge-card[data-knowledge-id]').forEach(card=>decorate(card,byId.get(card.dataset.knowledgeId)));
    });
    document.querySelectorAll('#districtAtlasPanel .ha-record-card[data-record-id]').forEach(card=>{
      const item=atlasById.get(card.dataset.recordId);
      if(item?.category==='heritage')decorate(card,item);
    });
  }
  function staggerNewCards() {
    const selector=[
      '.market-card','.knowledge-card','.service-card','.ha-record-card',
      '.wwh-request-card','.job-card','.official-book-card',
      '.hubaish-community-card','.hubaish-uzlah-card'
    ].join(',');
    document.querySelectorAll(selector).forEach((node,index)=>{
      if(node.dataset.hubaishStaggered==='true')return;
      node.dataset.hubaishStaggered='true';
      node.style.setProperty('--hubaish-stagger',Math.min(index,9)*35+'ms');
      node.classList.add('hubaish-stagger-in');
    });
  }
  function ensureServicesCardOrder() {
    const view=$('#view-services');
    const expat=$('#expatHub');
    const field=$('#hubaishFieldServices');
    const stage=view?.querySelector(':scope > .ux-services-hub');
    if(!view||!stage)return;
    const expatPanel=stage.querySelector('[data-ux-panel="expat"]');
    const facilitiesPanel=stage.querySelector('[data-ux-panel="facilities"]');
    if(expatPanel&&facilitiesPanel){
      if(expat&&expat.parentElement!==expatPanel)expatPanel.prepend(expat);
      if(field&&field.parentElement!==facilitiesPanel)facilitiesPanel.prepend(field);
      return;
    }
    if(!expat||!field||expat===field||expat.parentElement!==view||field.parentElement!==view)return;
    const expatBeforeField=(expat.compareDocumentPosition(field)&4)!==0;
    const fieldBeforeStage=(field.compareDocumentPosition(stage)&4)!==0;
    if(expatBeforeField&&fieldBeforeStage)return;
    view.insertBefore(expat,stage);
    view.insertBefore(field,stage);
  }
  function enhanceCards() {
    ensureServicesCardOrder();
    staggerNewCards();
    bindContextButtons();
    renderAtlasChips();
    decorateHeritageCards();
    updateOfflineStatus();
  }
  function init() {
    refreshEmergencyNumbers();
    window.HubaishLiveAppConfig?.subscribe?.(refreshEmergencyNumbers);
    const tasks = [
      insertMoreCards,
      insertServicesCards,
      addLegalEntryPoints,
      addCurrencyShare,
      updateDirectoryIndex,
      loadEmergencyData,
      enhanceCards
    ];
    tasks.forEach(task=>{
      try { task(); }
      catch(error){ console.error('Hubaish community setup failed:', error); }
    });
    localizeEmergencyCards();
    let enhancementScheduled=false;
    const observer=new MutationObserver(records=>{
      if(!records.some(record=>record.addedNodes.length>0)||enhancementScheduled)return;
      enhancementScheduled=true;
      window.requestAnimationFrame(()=>{
        enhancementScheduled=false;
        enhanceCards();
      });
    });
    observer.observe(document.body,{childList:true,subtree:true});
    document.addEventListener('hubaish:knowledge-ready',()=>{updateDirectoryIndex();enhanceCards();});
    window.addEventListener('hubaish:languagechange',()=>localizeEmergencyCards());
    window.addEventListener('hubaish:languagechange',updateOfflineStatus);
    window.addEventListener('online',()=>{loadEmergencyData();});
    window.addEventListener('offline',updateOfflineStatus);
  }
  function bindBookBasketContact() {
    document.addEventListener('click',event=>{
      const button=event.target?.closest?.('#bookBasketWhatsapp');
      if(!button)return;
      event.preventDefault();
      event.stopImmediatePropagation();
      const basket=$('#bookBasketList')||$('#bookBasketItems')||$('.book-basket-list');
      const titles=Array.from(basket?.querySelectorAll('[data-title]')||[])
        .map(node=>String(node.dataset.title||'').trim()).filter(Boolean);
      const details=titles.length?['العناصر المطلوبة:',...titles.map((title,index)=>(index+1)+'. '+title)].join('\n'):'أرغب في الاستفسار عن الكتب المحددة في سلة المكتبة.';
      open('طلب كتب من مكتبة دليل حبيش',details);
    },true);
  }
  bindBookBasketContact();
  window.HubaishAdminContact=Object.freeze({open,copy:copyText,lines:LINES,formatFormDetails:formDetails});
  window.searchByVillageChip=searchByVillageChip;
  window.hubayshOfficial22Uzlahs = DISTRICTS;
  window.HubaishCommunityServices=Object.freeze({
    districts:DISTRICTS,
    official22:DISTRICTS,
    searchByVillageChip,
    villagesFor,
    openLegal,
    conservationRule:CONSERVATION_RULE
  });
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();
