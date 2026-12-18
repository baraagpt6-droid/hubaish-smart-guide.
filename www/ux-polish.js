'use strict';

(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const create = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };


  const UX_ICON_PATHS={"heart":"M20.8 4.8a5.5 5.5 0 0 0-7.8 0L12 5.9l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.3 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z","home":"M3 11 12 4l9 7M5 10v10h14V10M9 20v-6h6v6","tools":"M14 7l3-3 4 4-3 3M3 21l9-9m-5-5 5 5m-4 4 5 5","book":"M4 4h16v16H4zM8 8h8M8 12h8M8 16h5","sparkles":"M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Zm7 10 .9 2.1L22 16l-2.1.9L19 19l-.9-2.1L16 16l2.1-.9L19 13Z","list":"M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01","plus":"M12 3v18M3 12h18","grid":"M3 4h8v7H3zM13 4h8v7h-8zM3 13h8v7H3zM13 13h8v7h-8z","settings":"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4","flag":"M5 21V4m0 0h13l-3 4 3 4H5","trend":"M4 17 10 11l4 4 6-8m-6 0h6v6","search":"M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15ZM16 16l5 5","refresh":"M20 11a8 8 0 0 0-14-5L4 8m0-5v5h5M4 13a8 8 0 0 0 14 5l2-2m0 5v-5h-5","activity":"M3 12h4l3-8 4 16 3-8h4","badge":"M12 2 4.5 5v6.5c0 4.8 3.2 8.7 7.5 10.5 4.3-1.8 7.5-5.7 7.5-10.5V5L12 2Zm-3.2 10 2.1 2.1 4.5-4.7","network":"M5 5h4v4H5zM15 5h4v4h-4zM10 15h4v4h-4zM7 9v3h10V9m-5 3v3","gallery":"M3 5h18v14H3zM7 15l3-3 2 2 3-4 3 5M8 9h.01"};
  function iconNode(name,className='ux-inline-icon'){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class',className);svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',UX_ICON_PATHS[name]||UX_ICON_PATHS.grid);path.setAttribute('fill','none');
    path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
    svg.append(path);return svg;
  }

  function setupHeaderHeightVariable() {
    const header = $('#appHeader');
    if (!header) return;
    const root = document.documentElement;
    const update = () => {
      const height = Math.ceil(header.getBoundingClientRect().height);
      if (height > 0) root.style.setProperty('--app-header-height', height + 'px');
    };
    update();
    if (header.dataset.uxHeaderHeightReady === 'true') return;
    header.dataset.uxHeaderHeightReady = 'true';
    if ('ResizeObserver' in window) {
      const observer = new ResizeObserver(update);
      observer.observe(header);
      header.uxHeaderHeightObserver = observer;
    } else {
      window.addEventListener('resize', update, { passive: true });
      window.addEventListener('orientationchange', update, { passive: true });
    }
  }
  function applyResponsiveTabGrid(nav, className) {
    if (!nav || className !== 'ux-admin-tabs') return;
    const updateColumns = () => {
      const columns = window.innerWidth <= 700 ? 2 : 3;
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
      tab.addEventListener('click', () => select(item.id, true));
    });
    function select(id, shouldScroll = false) {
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
      if (shouldScroll && className === 'ux-services-tabs') requestAnimationFrame(() => window.HubaishScrollServicesTo?.(host));
    }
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
      { id: 'expat', label: 'أضف خدمتك', icon: 'heart' },
      { id: 'facilities', label: 'المرافق والخدمات', icon: 'home' },
      { id: 'requests', label: 'الحرفيون والطلبات', icon: 'tools' },
      { id: 'jobs', label: 'الوظائف والمهارات', icon: 'book' },
      { id: 'community', label: 'المقترحات والمبادرات', icon: 'sparkles' },
      { id: 'lost', label: 'المفقودات والموجودات', icon: 'search' },
      { id: 'unified', label: 'المنظومة الموحدة', icon: 'network' }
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
    move('#communityLostHub', 'lost');
    move('#reliefwebUpdates', 'community');
    move('#unifiedCommunityGulf', 'unified');
    const communityPanel=tabs.panels.get('community');
    const communityContent={
      news:[communityPanel.querySelector('.community-bulletins')],
      activity:[communityPanel.querySelector('.community-activity'),communityPanel.querySelector('.community-initiatives'),communityPanel.querySelector('#reliefwebUpdates')],
      contribute:[communityPanel.querySelector('#communityContributePanel')]
    };
    const communityNav=create('div','ux-services-community-tabs');communityNav.setAttribute('role','tablist');communityNav.setAttribute('aria-label','أقسام المبادرات والأخبار');
    const communityPanels=create('div','ux-services-community-panels');
    const communityLabels={news:['الإعلانات والأخبار','Notices & News'],activity:['النشاط والمبادرات','Activities & Initiatives'],contribute:['ساهم معنا','Contribute']};
    Object.entries(communityContent).forEach(([id,nodes],index)=>{
      const tab=create('button','ux-services-community-tab',communityLabels[id][0]);tab.type='button';tab.dataset.communityServiceTab=id;tab.setAttribute('role','tab');tab.setAttribute('aria-selected',String(index===0));tab.tabIndex=index===0?0:-1;
      const panel=create('section','ux-services-community-panel');panel.dataset.communityServicePanel=id;panel.hidden=index!==0;panel.setAttribute('role','tabpanel');
      nodes.filter(Boolean).forEach(node=>panel.append(node));communityNav.append(tab);communityPanels.append(panel);
      tab.addEventListener('click',()=>{communityNav.querySelectorAll('[data-community-service-tab]').forEach(item=>{const active=item===tab;item.classList.toggle('is-active',active);item.setAttribute('aria-selected',String(active));item.tabIndex=active?0:-1});communityPanels.querySelectorAll('[data-community-service-panel]').forEach(item=>{item.hidden=item.dataset.communityServicePanel!==id})});
    });
    communityNav.querySelector('[data-community-service-tab="news"]')?.classList.add('is-active');communityPanel.replaceChildren(communityNav,communityPanels);
    tabs.nav.hidden = true;
    tabs.nav.setAttribute('aria-hidden', 'true');
    const entry = create('section', 'ux-services-entry');
    entry.setAttribute('aria-label', 'الخدمات والوظائف');
    const emergencyBar = create('div', 'ux-services-emergency');
    emergencyBar.append(create('strong', '', 'اتصال طوارئ'));
    [['191','اتصال سريع 191'],['199','اتصال سريع 199']].forEach(([number,label])=>{
      const link=create('a','ux-services-emergency-link',number);link.href='tel:'+number;link.setAttribute('aria-label',label);emergencyBar.append(link);
    });
    const cardGrid=create('div','ux-services-entry-grid');
    const entryItems=[
      ['facilities','المرافق والخدمات','صحة، نقل، تعليم، الدليل والخريطة','home','Facilities & Services','Health, transport, education, directory and map'],
      ['jobs','الوظائف والمهارات','فرص العمل، بوابات التوظيف والمهارات','book','Jobs & Skills','Job listings, portals and skills'],
      ['requests','الحرفيون والطلبات','فنيون وخدمات أهلية وطلبات محلية','tools','Trades & Requests','Local tradespeople, services and requests'],
      ['lost','المفقودات والموجودات','بلاغات المفقودات والمعثورات','search','Lost & Found','Report lost and found items'],
      ['community','المبادرات والأخبار','إعلانات وأنشطة ومبادرات المجتمع','activity','Initiatives & News','Community notices, activities and initiatives'],
      ['unified','المنظومة الموحدة','مسار يجمع مبادرات المجتمع وخيرات حبيش والتأهيل المهني وفرص المشاركة والرعاية.','network','Unified Community','A hub for community initiatives, Hubaish products, career training and participation.']
    ];
    const screensRoot=create('div','ux-services-screens');
    const screens=new Map();
    entryItems.concat([['expat','أضف خدمتك','أرسل خدمة أو مساهمة للمراجعة','plus']]).forEach(([id,title,description,icon])=>{
      const screen=create('section','ux-services-screen');screen.dataset.serviceScreen=id;screen.hidden=true;
      const pageHead=create('header','ux-services-screen-head');
      const back=create('button','ux-services-back','← رجوع');back.type='button';back.setAttribute('data-services-back','');
      const pageTitle=create('h2','ux-services-screen-title',title);pageHead.append(back,pageTitle);screen.append(pageHead);
      const panel=tabs.panels.get(id);if(panel){panel.classList.add('ux-services-screen-content');screen.append(panel)}
      screensRoot.append(screen);screens.set(id,{screen,pageTitle,title});
      if(id==='expat')return;
      const button=create('button','ux-services-entry-card');button.type='button';button.dataset.servicesOpen=id;
      const badge=create('span','ux-services-entry-icon');badge.append(iconNode(icon));
      const copy=create('span','ux-services-entry-copy');copy.append(create('strong','',title),create('small','',description));
      button.append(badge,copy,create('span','ux-services-entry-arrow','‹'));
      if(id==='jobs'){
        const count=document.getElementById('jobListingsCount');const badgeCount=create('span','ux-services-live-count');badgeCount.hidden=true;button.append(badgeCount);
        const updateCount=()=>{const value=Number(count?.textContent||0);badgeCount.hidden=!(value>0);badgeCount.textContent=value>0?value.toLocaleString()+' فرصة متاحة الآن':''};
        if(count){new MutationObserver(updateCount).observe(count,{childList:true,characterData:true,subtree:true});updateCount()}
      }
      button.addEventListener('click',()=>openServiceScreen(id));cardGrid.append(button);
    });
    const addService=create('button','ux-services-add','+ أضف خدمتك أو مساهمتك');addService.type='button';addService.addEventListener('click',()=>openServiceScreen('expat'));
    entry.append(emergencyBar,cardGrid,addService);
    tabs.nav.remove();stage.append(entry,screensRoot);
    let activeServiceScreen=null;
    const serviceTitles={
      AR:{facilities:'المرافق والخدمات',jobs:'الوظائف والمهارات',requests:'الحرفيون والطلبات',lost:'المفقودات والموجودات',community:'المبادرات والأخبار',unified:'المنظومة الموحدة',expat:'أضف خدمتك'},
      EN:{facilities:'Facilities & Services',jobs:'Jobs & Skills',requests:'Trades & Requests',lost:'Lost & Found',community:'Initiatives & News',unified:'Unified Community',expat:'Add a service'}
    };
    const localizeServiceScreen=()=>{if(!activeServiceScreen)return;const target=screens.get(activeServiceScreen);if(target)target.pageTitle.textContent=/^en(?:-|$)/i.test(document.documentElement.lang||'')?(serviceTitles.EN[activeServiceScreen]||target.title):(serviceTitles.AR[activeServiceScreen]||target.title)};
    function openServiceScreen(id){
      const target=screens.get(id);if(!target)return;
      activeServiceScreen=id;entry.hidden=true;
      screens.forEach((item,key)=>{
        item.screen.hidden=key!==id;
        const panel=item.screen.querySelector(':scope > .ux-tab-panel');
        if(panel){panel.hidden=key!==id;panel.setAttribute('aria-hidden',String(key!==id))}
      });
      localizeServiceScreen();
      window.history.pushState({hubaishServices:id},'','#services-'+id);
      requestAnimationFrame(()=>window.HubaishScrollServicesTo?.(stage));
    }
    function showServicesEntry(){
      if(!activeServiceScreen)return false;
      const details=[...screens.get(activeServiceScreen).screen.querySelectorAll('details[open]')].pop();
      if(details){details.open=false;return true}
      const activePanel=screens.get(activeServiceScreen).screen.querySelector(':scope > .ux-tab-panel');
      if(activePanel){activePanel.hidden=true;activePanel.setAttribute('aria-hidden','true')}
      screens.get(activeServiceScreen).screen.hidden=true;activeServiceScreen=null;entry.hidden=false;
      if(location.hash.startsWith('#services-'))history.replaceState({},'',location.pathname+location.search);
      requestAnimationFrame(()=>window.HubaishScrollServicesTo?.(stage));return true;
    }
    stage.addEventListener('click',event=>{if(event.target.closest('[data-services-back]'))showServicesEntry()});
    stage.addEventListener('toggle',event=>{
      const details=event.target;
      if(!details.matches?.('details')||!details.open||!details.closest('.ux-services-screen'))return;
      if(details.querySelector(':scope > [data-services-details-close]'))return;
      const close=create('button','ux-services-details-close',/^en(?:-|$)/i.test(document.documentElement.lang||'')?'Close ✕':'إغلاق ✕');
      close.type='button';close.dataset.servicesDetailsClose='';close.addEventListener('click',()=>{details.open=false});
      details.insertBefore(close,details.children[1]||null);
    },true);
    stage.addEventListener('click',event=>{if(event.target.closest('[data-services-details-close]')){event.preventDefault();event.stopPropagation()}});
    window.HubaishUXServicesBack=showServicesEntry;
    window.HubaishUXOpenServices=id=>openServiceScreen(id||'facilities');
    window.addEventListener('hubaish:languagechange',()=>{
      const english=/^en(?:-|$)/i.test(document.documentElement.lang||'');
      const backText=english?'← Back':'← رجوع';stage.querySelectorAll('[data-services-back]').forEach(button=>button.textContent=backText);localizeServiceScreen();
      emergencyBar.querySelector('strong').textContent=english?'Emergency':'اتصال طوارئ';
      addService.textContent=english?'+ Add a service or contribution':'+ أضف خدمتك أو مساهمتك';
      entryItems.forEach(([id,ar,desc,,enTitle,enDesc])=>{const button=cardGrid.querySelector('[data-services-open="'+id+'"]');if(button){button.querySelector('strong').textContent=english?enTitle:ar;button.querySelector('small').textContent=english?enDesc:desc;button.querySelector('.ux-services-entry-arrow').textContent=english?'›':'‹';}});
      communityNav.setAttribute('aria-label',english?'Initiatives and news sections':'أقسام المبادرات والأخبار');communityNav.querySelectorAll('[data-community-service-tab]').forEach(tab=>{tab.textContent=communityLabels[tab.dataset.communityServiceTab][english?1:0]});
    });
    const points=$('#wwhPoints');
    const wallet=points?.closest('.wwh-wallet');
    if(points&&wallet){const syncWallet=()=>{wallet.hidden=!(Number(points.textContent||0)>0)};new MutationObserver(syncWallet).observe(points,{childList:true,characterData:true,subtree:true});syncWallet()}
    const lostHub = $('#communityLostHub');
    if (lostHub) lostHub.dataset.servicesSection = 'lost';
    uxServicesTabs = tabs;
    window.HubaishScrollServicesTo = node => {
      const target = stage || node;
      if (!target) return;
      const headerBar = $('#appHeader');
      const offset = Math.max(52, headerBar?.getBoundingClientRect().height || 0) + 10;
      window.scrollTo({
        top: Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset),
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
      });
    };
    tabs.select('facilities');
    const localizeServices = () => {
      const english = /^en(?:-|$)/i.test(document.documentElement.lang || '');
      const labels = english
        ? {expat:'For Your Family',facilities:'Facilities & Services',requests:'Trades & Requests',jobs:'Jobs & Skills',community:'Community Initiatives',lost:'Lost & Found',unified:'Unified Community'}
        : {expat:'أضف خدمتك',facilities:'المرافق والخدمات',requests:'الحرفيون والطلبات',jobs:'الوظائف والمهارات',community:'المقترحات والمبادرات',lost:'المفقودات والموجودات',unified:'المنظومة الموحدة'};
      tabs.nav.querySelectorAll('[data-ux-tab]').forEach(tab => {
        const label = tab.querySelector('.ux-tab-label');
        if (label) label.textContent = labels[tab.dataset.uxTab] || label.textContent;
      });
      const title = header.querySelector('h2');
      if (title) title.textContent = english ? 'Services & Jobs' : 'الخدمات والوظائف';
      const descriptions = header.querySelectorAll('p');
      if (descriptions[0]) descriptions[0].textContent = english
        ? 'Local services, jobs, education and community notices.'
        : 'دليل الخدمات، فرص العمل، التعليم والبلاغات المجتمعية';
      if (descriptions[1]) descriptions[1].textContent = english
        ? 'Choose one shortcut to view its section without stacking inactive forms.'
        : 'ابدأ من الاختصار المناسب، وتبدّل الأقسام دون تكديس النماذج فوق بعضها.';
      tabs.nav.setAttribute('aria-label', english ? 'Services and jobs sections' : 'اختصارات الخدمات والوظائف');
    };
    localizeServices();
    window.addEventListener('hubaish:languagechange', localizeServices);
  }

  function buildFacilitiesExperience() {
    const field = $('#hubaishFieldServices');
    const servicePanel = $('#hubaishServicesPanel');
    const stage = $('#view-services .ux-services-hub');
    if (!field || !servicePanel || !stage || field.dataset.facilitiesExperience === 'true') return;
    const emergency = field.querySelector('.hubaish-emergency-panel');
    const emergencyTitle = emergency?.querySelector('h4');
    const numbers = emergency?.querySelector('.hubaish-emergency-numbers');
    const headings = emergency ? [...emergency.querySelectorAll('h4')] : [];
    const healthTitle = headings[1] || null;
    const healthNote = emergency?.querySelector('.hubaish-data-note') || null;
    const healthList = emergency?.querySelector('#hubaishEmergencyList') || null;
    const headNote = field.querySelector('.hubaish-community-card-head > p');
    const routes = field.querySelector('.hubaish-routes-panel');
    const offline = $('#hubaishOfflineReady');
    const education = servicePanel.querySelector('.services-community-cta');
    const students = stage.querySelector('[data-services-action="students"]');
    const intro = servicePanel.querySelector('.services-intro');
    const mapCard = servicePanel.querySelector('.services-map-card');
    const directory = servicePanel.querySelector('.services-list-card');

    const emergencyTop = create('section', 'hubaish-emergency-top');
    if (emergencyTitle) emergencyTop.append(emergencyTitle);
    if (numbers) emergencyTop.append(numbers);
    if (emergency) emergency.remove();
    field.append(emergencyTop);

    const tabs = create('nav', 'hubaish-facilities-tabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', 'مجموعات المرافق والخدمات');
    const panels = create('div', 'hubaish-facilities-panels');
    const definitions = [
      ['health', 'صحة ومناوبة', 'Health and on-call'],
      ['transport', 'نقل وفرزات', 'Transport'],
      ['education', 'تعليم ومدارس', 'Education and schools'],
      ['directory', 'الدليل والخريطة', 'Directory and map']
    ];
    const panelMap = new Map();
    definitions.forEach(([key, ar, en], index) => {
      const button = create('button', 'hubaish-facilities-tab', /^en(?:-|$)/i.test(document.documentElement.lang || '') ? en : ar);
      button.type = 'button';
      button.dataset.facilitiesTab = key;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-selected', String(index === 0));
      button.tabIndex = index === 0 ? 0 : -1;
      const panel = create('section', 'hubaish-facilities-panel');
      panel.dataset.facilitiesPanel = key;
      panel.id = 'hubaish-facilities-' + key;
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', 'hubaish-facilities-tab-' + key);
      panel.hidden = index !== 0;
      button.id = 'hubaish-facilities-tab-' + key;
      button.setAttribute('aria-controls', panel.id);
      button.addEventListener('click', () => selectFacilitiesPanel(key, true));
      tabs.append(button);
      panels.append(panel);
      panelMap.set(key, panel);
    });
    const healthPanel = panelMap.get('health');
    if (healthTitle) healthPanel.append(healthTitle);
    if (healthNote) healthPanel.append(healthNote);
    if (healthList) healthPanel.append(healthList);
    if (headNote) {
      const sourceDetails = create('details', 'hubaish-health-source-note');
      sourceDetails.append(create('summary', '', 'حدود معلومات المناوبة'), headNote);
      healthPanel.append(sourceDetails);
    }
    if (routes) panelMap.get('transport').append(routes);
    if (education) panelMap.get('education').append(education);
    if (students) panelMap.get('education').append(students);
    if (intro) {
      const longDescription = [...intro.querySelectorAll('p')].find(node => node.id !== 'hubaishServicesStatus');
      if (longDescription) {
        const about = create('details', 'services-intro-details');
        about.append(create('summary', '', /^en(?:-|$)/i.test(document.documentElement.lang || '') ? 'About this directory' : 'عن دليل الخدمات'), longDescription);
        intro.append(about);
      }
    }
    if (mapCard) {
      const mapDetails = create('details', 'services-map-details');
      const mapHeading = mapCard.querySelector('h4');
      mapDetails.append(create('summary', '', mapHeading?.textContent || 'الخريطة ومصدرها'), mapCard);
      servicePanel.append(mapDetails);
    }
    if (directory) servicePanel.append(directory);
    panelMap.get('directory').append(servicePanel);
    field.append(tabs, panels);
    if (offline) {
      const morePanel = $('#view-more [data-more-panel="gallery"]');
      if (morePanel) {
        const offlineSection = create('section', 'hubaish-offline-section');
        const titleId = 'hubaishOfflineSectionTitle';
        const title = create('h3', 'hubaish-offline-section-title', /^en(?:-|$)/i.test(document.documentElement.lang || '') ? 'Local data and offline status' : 'حالة البيانات المحلية والأوفلاين');
        title.id = titleId;
        offlineSection.setAttribute('aria-labelledby', titleId);
        offlineSection.append(title, create('p', 'hubaish-offline-section-description', /^en(?:-|$)/i.test(document.documentElement.lang || '') ? 'Availability of saved guide data and network connection.' : 'حالة توفر بيانات الدليل المحفوظة واتصال الشبكة.'), offline);
        morePanel.append(offlineSection);
      }
    }
    field.dataset.facilitiesExperience = 'true';
    const localize = () => {
      const english = /^en(?:-|$)/i.test(document.documentElement.lang || '');
      tabs.setAttribute('aria-label', english ? 'Facilities and services groups' : 'مجموعات المرافق والخدمات');
      definitions.forEach(([key, ar, en]) => {
        const button = tabs.querySelector('[data-facilities-tab="' + key + '"]');
        if (button) button.textContent = english ? en : ar;
      });
      const aboutSummary = servicePanel.querySelector('.services-intro-details > summary');
      if (aboutSummary) aboutSummary.textContent = english ? 'About this directory' : 'عن دليل الخدمات';
      const mapSummary = servicePanel.querySelector('.services-map-details > summary');
      if (mapSummary && mapCard?.querySelector('h4')) mapSummary.textContent = mapCard.querySelector('h4').textContent;
      const offlineTitle = $('#hubaishOfflineSectionTitle');
      if (offlineTitle) offlineTitle.textContent = english ? 'Local data and offline status' : 'حالة البيانات المحلية والأوفلاين';
      const offlineDescription = $('.hubaish-offline-section-description');
      if (offlineDescription) offlineDescription.textContent = english ? 'Availability of saved guide data and network connection.' : 'حالة توفر بيانات الدليل المحفوظة واتصال الشبكة.';
    };
    window.addEventListener('hubaish:languagechange', localize);
    localize();
    selectFacilitiesPanel('health', false);

    function selectFacilitiesPanel(key, shouldScroll) {
      if (!panelMap.has(key)) return;
      tabs.querySelectorAll('[data-facilities-tab]').forEach(button => {
        const active = button.dataset.facilitiesTab === key;
        button.classList.toggle('is-active', active);
        button.setAttribute('aria-selected', String(active));
        button.tabIndex = active ? 0 : -1;
      });
      panelMap.forEach((panel, panelKey) => {
        const active = key === panelKey;
        panel.hidden = !active;
        panel.setAttribute('aria-hidden', String(!active));
        panel.classList.toggle('ux-tab-enter', active);
      });
      if (shouldScroll) requestAnimationFrame(() => window.HubaishScrollServicesTo?.(stage));
    }
  }

  function localizeJobContributionTrigger() {
    const trigger = $('#uxOpenSeekerForm');
    if (!trigger) return;
    const english = /^en(?:-|$)/i.test(document.documentElement.lang || '');
    trigger.textContent = english ? 'Submit your skills' : 'سجّل سيرتك ومهاراتك';
  }

  function buildGalleryShortcuts() {
    const openGallery = () => window.HubaishGallery?.open?.();
    const homeGrid = $('#view-home .flagship-shortcuts-grid');
    if (homeGrid && !$('#homeGalleryQuickShortcut')) {
      const button = create('button', 'flagship-shortcut ux-gallery-shortcut');
      button.type = 'button'; button.id = 'homeGalleryQuickShortcut';
      const icon = create('span', 'flagship-shortcut-icon');
      icon.append(iconNode('gallery', 'hero-shortcut-svg'));
      button.append(icon, create('strong', '', 'معرض الصور'), create('small', '', 'صور المعالم والعُزل'));
      button.addEventListener('click', openGallery); homeGrid.prepend(button);
    }
    const heritageNav = $('#view-heritage .heritage-subnav');
    if (heritageNav && !$('#heritageGalleryQuickShortcut')) {
      const button = create('button', 'heritage-gallery-quick-tab');
      button.type = 'button'; button.id = 'heritageGalleryQuickShortcut';
      button.append(iconNode('gallery', 'hero-shortcut-svg'), create('span', '', 'معرض الصور'));
      button.addEventListener('click', openGallery); heritageNav.prepend(button);
    }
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
      { id: 'review', label: 'طابور المراجعة الموحّد', icon: 'list' },
      { id: 'rates', label: 'أسعار حبيش اليومية', icon: 'trend' },
      { id: 'alerts', label: 'التنبيهات والإشعارات الفورية', icon: 'activity' },
      { id: 'publish', label: 'نشر إعلان أو محتوى', icon: 'plus' },
      { id: 'verified', label: 'التوثيق بالشارة الذهبية', icon: 'badge' },
      { id: 'system', label: 'فحص النظام والصلاحيات', icon: 'settings' }
    ], 'ux-admin-tabs');
    const panels = tabs.panels;
    const move = (selector, tab, root = admin) => {
      const node = $(selector, root);
      if (node) panels.get(tab)?.append(node);
      return node;
    };
    const smartSystems = $('#smartAdminSystems', admin);
    if (smartSystems) {
      smartSystems.classList.remove('hidden');
      move('.smart-admin-command-center', 'review', smartSystems);
      const diagnostics = move('.smart-admin-diagnostics-panel', 'system', smartSystems);
      const rateControls = diagnostics?.querySelector('.smart-admin-rate-controls');
      if (rateControls) panels.get('rates').append(rateControls);
      move('#smartAdminAlertForm', 'alerts', smartSystems);
      move('#smartAdminVerifiedForm', 'verified', smartSystems);
      smartSystems.querySelector(':scope > .item-title')?.remove();
      smartSystems.remove();
    }
    const superAdminGate = move('#cloudSuperAdminPanel', 'system');
    const dailyRatesAdmin = move('#dailyRatesAdmin', 'rates');
    move('#communityBulletinAdmin', 'publish');
    move('#cloudQuickAddStudio', 'publish');
    move('#cloudContentEditor', 'publish');
    const manager = admin.querySelector('.cloud-manager-section');
    if (manager) panels.get('publish').append(manager);
    const overview = admin.querySelector('.cloud-dashboard-overview');
    if (overview) panels.get('system').append(overview);
    [
      '#communitySubmissionReview',
      '#communityReportReview',
      '#communityAutoPublishedReview',
      '#cloudPhotoReviewPanel',
      '#smartAdminReviewQueues',
      '.ux-admin-quick-actions',
      '.smart-admin-quick-actions'
    ].forEach(selector => admin.querySelectorAll(selector).forEach(node => node.remove()));
    admin.querySelector('.cloud-admin-tabs')?.remove();
    admin.querySelectorAll('h3,h4,strong').forEach(node => {
      if (node.textContent.trim() === 'مهام المشرف السريعة') {
        node.closest('section,article,.card,.item-card')?.remove();
      }
    });
    const syncRatesAccess = () => {
      if (dailyRatesAdmin) dailyRatesAdmin.hidden = !superAdminGate ||
        superAdminGate.classList.contains('hidden') || role() !== 'super_admin';
    };
    const restrictedTabs = ['review', 'rates', 'alerts', 'verified', 'system'];
    const syncRole = () => {
      const currentRole = role();
      const isSuperAdmin = currentRole === 'super_admin';
      const canEdit = isSuperAdmin || currentRole === 'editor';
      tabs.nav.querySelectorAll('[data-ux-tab]').forEach(button => {
        const key = button.dataset.uxTab;
        button.hidden = key === 'publish' ? !canEdit : restrictedTabs.includes(key) ? !isSuperAdmin : false;
      });
      syncRatesAccess();
      if (isSuperAdmin && tabs.nav.dataset.activeTab === 'publish') tabs.select('review');
      else if (canEdit && !isSuperAdmin) tabs.select('publish');
    };
    window.HubaishSyncAdminTabs = syncRole;
    window.HubaishUpdateAdminShortcutCounts = payload => {
      const badge = tabs.nav.querySelector('[data-admin-shortcut-count="review"]');
      if (!badge) return;
      const keys = ['contributions', 'fazaa', 'harvest', 'trader', 'creator', 'listingsAndJobs'];
      const known = keys.every(key => typeof payload?.[key] === 'number' && Number.isFinite(payload[key]));
      badge.textContent = known ? String(keys.reduce((sum,key) => sum + payload[key],0)) : '—';
      badge.setAttribute('aria-label', known ? badge.textContent + ' طلبات معلقة' : 'عدد الطلبات غير متاح');
    };
    const reviewTab = tabs.nav.querySelector('[data-ux-tab="review"]');
    if (reviewTab) {
      const count = create('span', 'ux-live-count', '—');
      count.dataset.adminShortcutCount = 'review';
      count.setAttribute('aria-live', 'polite');
      reviewTab.append(count);
    }
    if (superAdminGate) new MutationObserver(() => { syncRatesAccess(); syncRole(); })
      .observe(superAdminGate, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(syncRole).observe(admin, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('storage', syncRole);
    syncRole();
    tabs.select(role() === 'super_admin' ? 'review' : 'publish');
  }
  function role() {
    try {
      const raw = sessionStorage.getItem('hubaish_worker_user') ||
        localStorage.getItem('hubaish_worker_user') || 'null';
      return JSON.parse(raw)?.role || '';
    } catch { return ''; }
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
      const actions = $('#hubaishJobsPanel')?.querySelector('.job-add-actions, .job-section-actions');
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

  function setupFooterAssistantVisibility() {
    const footer = $('.site-footer');
    const assistant = $('#aiFabWrap');
    if (!footer || !assistant || footer.dataset.uxAssistantObserver === 'true') return;
    footer.dataset.uxAssistantObserver = 'true';
    const setFooterVisible = visible => {
      document.body.classList.toggle('is-footer-visible', Boolean(visible));
    };
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.target === footer) setFooterVisible(entry.isIntersecting && entry.intersectionRatio > 0);
        });
      }, { threshold: [0, 0.01], rootMargin: '0px' });
      observer.observe(footer);
      return;
    }
    const update = () => {
      const rect = footer.getBoundingClientRect();
      setFooterVisible(rect.top < window.innerHeight && rect.bottom > 0);
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    update();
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
    setupHeaderHeightVariable();
    buildServicesTabs();
    buildFacilitiesExperience();
    buildGalleryShortcuts();
    buildDailyTools();
    buildAdminTabs();
    setupDrawers();
    setupCurrencyPresets();
    setupAdminAdvancedFields();
    setupFooterAssistantVisibility();
    setupMotion();
    localizeJobContributionTrigger();
    window.addEventListener('hubaish:languagechange', localizeJobContributionTrigger);
  }
  // Base app.js re-parents the legacy panels during DOMContentLoaded.
  // Wait for that pass before building the new service tabs, otherwise app.js
  // can move a panel back out of its newly-created tab after this initializer.
  if (document.readyState === 'complete') initialize();
  else document.addEventListener('DOMContentLoaded', initialize, { once: true });
})();
