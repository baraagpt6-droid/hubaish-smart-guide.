'use strict';
(() => {
  const host = document.getElementById('weather-himyar-widget');
  if (!host || host.dataset.himyarReady === '1') return;
  host.dataset.himyarReady = '1';

  const english = /^en(?:-|$)/i.test(document.documentElement.lang || '');
  const copy = english ? {
    heading: 'Himyarite heritage calendar · paired with Hubaish weather',
    loading: 'Loading calendar…',
    failed: 'Calendar is not available',
    retry: 'Check your connection and reopen Weather.',
    month: 'Month',
    recommendation: 'Season recommendation:',
    note: 'Note:',
    current: 'Current',
    show: 'Show all 12 months ▾',
    hide: 'Hide months ▴',
    noTime: 'Yemen local time',
    gregorian: ['January','February','March','April','May','June','July','August','September','October','November','December'],
    names: ['Dhu al-Hillah','Dhu al-Maʿin','Dhu al-Datha','Dhu al-Thabah','Dhu Mubakkir','Dhu al-Qiyaz','Dhu al-Midhraʿ','Dhu al-Kharif','Dhu Allan','Dhu al-Sirab','Dhu al-Muhlah','Dhu al-N / al-Al'],
    seasons: ['Winter peak','Late winter','Early spring','Mild spring','Late spring','Start of hot season','Hot summer','Autumn peak','Late autumn','Harvest season','Start of cold weather','Dry winter'],
    climates: ['Stable cold','Flowing water watch','Early rain','Cloud formation','First rains','Rising temperatures','Active winds','Heavy rain and fog','Lush vegetation','Mild and relatively dry','Quiet agricultural period','Clear skies and cold nights'],
    activities: [
      'Prune trees, maintain tools, and prepare organic compost.',
      'Inspect springs, dams and water reservoirs (karif) in preparation for the new Ditha cycle.',
      'Plough terraces, prepare soil, and inspect irrigation channels and reservoirs.',
      'Sow early crops and prepare irrigation channels for coming rain.',
      'Continue early sowing and planting, and care for seedlings.',
      'Weed fields, use irrigation carefully, and maintain terrace retaining walls.',
      'Protect growing crops from wind and drain unexpected rainfall or flash floods.',
      'Peak growth for rain-fed crops; prioritize flood drainage and soil-erosion protection.',
      'Protect pastures and vegetation, observing the local custom against cutting and grazing.',
      'Harvest grain, dry crops, winnow, and store produce.',
      'Rest the land, clean fields, and maintain stores and dams.',
      'Monitor irrigated crops and watch for frost in highland areas.'
    ],
    intro: 'A seasonal heritage framework linking the months to rain, wind and agriculture in the Hubaish highlands. It supports weather awareness and is not a definitive epigraphic identification.'
  } : {
    heading: 'التقويم الحميري التراثي • مدمج مع طقس حُبيش',
    loading: 'جارٍ تحميل التقويم...',
    failed: 'التقويم غير متاح حالياً',
    retry: 'تحقق من الاتصال ثم أعد فتح قسم الطقس.',
    month: 'الشهر',
    recommendation: 'توصية الموسم:',
    note: 'نبذة:',
    current: 'الحالي',
    show: 'عرض 12 شهراً ▾',
    hide: 'إخفاء الأشهر ▴',
    noTime: 'توقيت اليمن',
    gregorian: ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر']
  };

  const create = (tag, className, value, direction) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value != null) node.textContent = String(value);
    node.dir = direction || 'auto';
    return node;
  };
  const bdi = (value) => create('bdi','weather-himyar-bidi',value,'ltr');
  const getYemenMonth = (date = new Date()) => {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Aden', year: 'numeric', month: '2-digit', day: '2-digit'
      }).formatToParts(date);
      const month = Number(parts.find(part => part.type === 'month')?.value);
      if (month >= 1 && month <= 12) return month;
    } catch {}
    // Yemen observes UTC+03:00. This fallback avoids using the traveller's local timezone.
    return new Date(date.getTime() + 3 * 60 * 60 * 1000).getUTCMonth() + 1;
  };
  const formatYemenDate = (date = new Date()) => {
    try {
      return new Intl.DateTimeFormat(english ? 'en-GB' : 'ar-YE', {
        timeZone: 'Asia/Aden', month: 'long', year: 'numeric'
      }).format(date);
    } catch {
      const shifted = new Date(date.getTime() + 3 * 60 * 60 * 1000);
      return new Intl.DateTimeFormat(english ? 'en-GB' : 'ar-YE', {
        timeZone: 'UTC', month: 'long', year: 'numeric'
      }).format(shifted);
    }
  };

  const heading = create('div','weather-himyar-heading');
  const titleGroup = create('div','weather-himyar-title-group');
  titleGroup.append(
    create('span','weather-himyar-eyebrow',copy.heading),
    create('h2','',english ? 'Himyarite calendar' : 'التقويم الحميري')
  );
  const live = create('span','weather-himyar-status',copy.loading);
  live.setAttribute('role','status');
  live.setAttribute('aria-live','polite');
  heading.append(titleGroup,live);

  const currentPanel = create('div','weather-himyar-current');
  const currentHeader = create('div','weather-himyar-current-header');
  const currentMonth = create('strong','weather-himyar-current-month','—');
  const currentBadge = create('span','weather-himyar-current-badge',copy.current);
  currentBadge.hidden = true;
  currentHeader.append(currentMonth,currentBadge);
  const currentMeta = create('p','weather-himyar-current-meta','');
  currentPanel.append(currentHeader,currentMeta);

  const seasonLine = create('p','weather-himyar-season','');
  const recommendation = create('section','weather-himyar-recommendation');
  const recommendationTitle = create('strong','weather-himyar-recommendation-title',copy.recommendation);
  const recommendationText = create('p','weather-himyar-activity','');
  recommendation.append(recommendationTitle,recommendationText);
  const note = create('p','weather-himyar-note','');
  const actions = create('div','weather-himyar-actions');
  const toggle = create('button','weather-himyar-toggle',copy.show);
  toggle.type = 'button';
  toggle.setAttribute('aria-expanded','false');
  toggle.setAttribute('aria-controls','weatherHimyarMonthList');
  const list = create('ol','weather-himyar-month-list');
  list.id = 'weatherHimyarMonthList';
  list.hidden = true;
  actions.append(toggle);
  host.replaceChildren(heading,currentPanel,seasonLine,recommendation,note,actions,list);

  toggle.addEventListener('click', () => {
    const expanded = list.hidden;
    list.hidden = !expanded;
    toggle.setAttribute('aria-expanded',String(expanded));
    toggle.textContent = expanded ? copy.hide : copy.show;
  });

  const displayMonthName = (month,index) => english ? copy.names[index] : month.name;
  const displaySeason = (month,index) => english ? copy.seasons[index] : month.season;
  const displayClimate = (month,index) => english ? copy.climates[index] : month.climate;
  const displayActivity = (month,index) => english ? copy.activities[index] : month.agriculture;
  const buildMonthMeta = (month,index) => {
    const meta = document.createElement('span');
    meta.className = 'weather-himyar-month-meta';
    meta.append(
      create('span','weather-himyar-month-index',copy.month+' '),
      bdi(String(month.month)),
      create('span','weather-himyar-meta-separator',' · '),
      create('span','weather-himyar-gregorian',english ? copy.gregorian[index] : month.gregorianMonth),
      create('span','weather-himyar-meta-separator',' · '),
      create('span','weather-himyar-climate',displayClimate(month,index))
    );
    return meta;
  };

  async function load() {
    try {
      const response = await fetch('./data/himyar-calendar.json',{headers:{Accept:'application/json'}});
      if (!response.ok) throw new Error('HTTP '+response.status);
      const data = await response.json();
      if (!Array.isArray(data.months) || data.months.length !== 12 ||
          data.months.some((month,index) =>
            Number(month.month) !== index+1 ||
            Number(month.gregorianMonthNo) !== index+1 ||
            !month.name || !month.season || !month.climate || !month.agriculture
          )) throw new Error('Invalid calendar data');

      const currentMonthNumber = getYemenMonth(new Date());
      const selectedIndex = currentMonthNumber - 1;
      const selected = data.months[selectedIndex];
      if (!selected) throw new Error('Current month is not mapped');

      currentMonth.textContent = displayMonthName(selected,selectedIndex);
      currentBadge.hidden = false;
      currentMeta.replaceChildren(
        create('span','weather-himyar-gregorian',english ? copy.gregorian[selectedIndex] : selected.gregorianMonth),
        create('span','weather-himyar-meta-separator',' · '),
        bdi(String(selected.month)),
        create('span','weather-himyar-meta-separator',' · '),
        create('span','weather-himyar-climate',displayClimate(selected,selectedIndex))
      );
      seasonLine.textContent = (english ? 'Season and climate: ' : 'الفصل والمناخ: ') +
        displaySeason(selected,selectedIndex) + ' · ' + displayClimate(selected,selectedIndex);
      recommendationText.textContent = displayActivity(selected,selectedIndex);
      note.textContent = english ? copy.intro : data.note;
      live.textContent = (english ? 'Yemen time · ' : 'توقيت اليمن · ') + formatYemenDate(new Date());

      list.replaceChildren();
      data.months.forEach((month,index) => {
        const item = create('li','weather-himyar-month');
        if (index === selectedIndex) item.classList.add('is-current');
        const top = create('div','weather-himyar-month-top');
        top.append(create('strong','weather-himyar-month-name',displayMonthName(month,index)));
        if (index === selectedIndex) top.append(create('span','weather-himyar-month-badge',copy.current));
        const climate = create('p','weather-himyar-month-season',
          displaySeason(month,index)+' · '+displayClimate(month,index));
        const activity = create('p','weather-himyar-activity',displayActivity(month,index));
        item.append(top,buildMonthMeta(month,index),climate,activity);
        list.append(item);
      });
      host.dataset.loaded = 'true';
      host.dataset.currentMonth = String(currentMonthNumber);
      host.dataset.timeZone = 'Asia/Aden';
    } catch {
      currentMonth.textContent = copy.failed;
      currentBadge.hidden = true;
      currentMeta.textContent = copy.retry;
      seasonLine.textContent = copy.retry;
      recommendation.hidden = true;
      note.hidden = true;
      live.textContent = english ? 'Unable to load' : 'تعذر التحميل';
      host.dataset.loaded = 'false';
    }
  }

  window.HubaishHimyarCalendar = Object.freeze({
    getCurrentGregorianMonth: getYemenMonth,
    getCurrentYemenDate: formatYemenDate,
    getCalendarElement: () => host
  });
  load();
})();
