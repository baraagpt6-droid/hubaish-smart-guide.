'use strict';
(() => {
  const copy = {
    AR:{morning:'صباح الخير',evening:'مساء الخير',subtitle:'دليل حُبيش الذكي • ٢٢ عُزلة في القائمة المرجعية • متاح دون إنترنت',
      quick:'وصول سريع',memory:'إطار الذكرى',media:'إعلاميو حُبيش',health:'الطوارئ والصحة',transport:'المواصلات',
      crafts:'الحرفيون',education:'التعليم',library:'المكتبة',add:'أضف نشاطك',gallery:'معرض الصور والمرئيات',favorites:'المفضلة السريعة',share:'مشاركة التطبيق'},
    EN:{morning:'Good morning',evening:'Good evening',subtitle:'Hubaish Smart Guide • 22 reference sub-districts • Available offline',
      quick:'Quick access',memory:'Memory frame',media:'Hubaish media',health:'Health & emergency',transport:'Transport',
      crafts:'Craftspeople',education:'Education',library:'Library',add:'Add a business',gallery:'Photos and media',favorites:'Quick favorites',share:'Share the app'},
    TR:{morning:'Günaydın',evening:'İyi akşamlar',subtitle:'Akıllı Hubaish Rehberi • 22 referans bölge • Çevrimdışı kullanılabilir',
      quick:'Hızlı erişim',memory:'Anı çerçevesi',media:'Hubaish medyası',health:'Sağlık ve acil',transport:'Ulaşım',
      crafts:'Ustalar',education:'Eğitim',library:'Kütüphane',add:'İşletme ekle',gallery:'Fotoğraflar ve medya',favorites:'Hızlı favoriler',share:'Uygulamayı paylaş'},
    FR:{morning:'Bonjour',evening:'Bonsoir',subtitle:'Guide intelligent de Hubaish • 22 sous-districts de référence • Disponible hors ligne',
      quick:'Accès rapide',memory:'Cadre souvenir',media:'Médias Hubaish',health:'Santé et urgences',transport:'Transport',
      crafts:'Artisans',education:'Éducation',library:'Bibliothèque',add:'Ajouter une activité',gallery:'Photos et médias',favorites:'Favoris rapides',share:'Partager l’application'}
  };
  // Each icon uses a primary metallic stroke and a quieter second set of details.
  const artwork = {
    memory:['M12 12h40v40H12Z M16 16h32v32H16Z M12 20q-5-3-2-8 4-3 7 0m35 8q5-3 2-8-4-3-7 0M12 44q-5 3-2 8 4 3 7 0m35-8q5 3 2 8-4 3-7 0',
      'M38 23a11 11 0 1 0 0 18 9 9 0 0 1 0-18Z M30 42l10-11m-6 7 1-6m1 3 6-1'],
    media:['M32 5l5 3 6 1 3 5 4 4-1 6 1 6-4 5-3 5-6 1-5 3-5-3-6-1-3-5-4-5 1-6-1-6 4-4 3-5 6-1Z M22 39l-5 17 9-5 6 8 3-15m7-5 5 17-9-5-4 6',
      'M32 12a15 15 0 1 0 0 30 15 15 0 0 0 0-30Z M29 20a3 3 0 0 1 6 0v9a3 3 0 0 1-6 0Z M25 26v3a7 7 0 0 0 14 0v-3m-7 10v5m-5 0h10'],
    health:['M32 5 51 12v17c0 13-8 23-19 29-11-6-19-16-19-29V12Z M32 10l14 5v14c0 10-5 18-14 24-9-6-14-14-14-24V15Z',
      'M34 19a12 12 0 1 0 0 21 11 11 0 0 1 0-21Z M40 23v10m-5-5h10'],
    transport:['M17 10q15-5 30 0l3 5v32H14V15Z M17 47v7h6v-7m18 0v7h6v-7 M14 19h-4v12h4m36-12h4v12h-4',
      'M19 16h26v18H19Z M24 12h16 M20 40h6m12 0h6 M26 46l3-4h6l3 4 M22 30l9-10'],
    crafts:['M27 8l2-4h6l2 5 5 2 5-2 4 5-3 5 2 5 5 3v6l-5 2-2 5 2 5-5 4-5-3-5 2-3 6h-6l-2-5-5-2-5 2-4-5 3-5-2-5-5-3v-6l5-2 2-5-2-5 5-4 5 3Z',
      'M17 44 43 17l5 5-26 27Z M18 16l7-4 8 8-4 4-4-3-4 4-5-5Z M30 32l15 15-5 5-14-15 M25 41l3 3m1-8 3 3m2-8 3 3m1-8 3 3'],
    education:['M8 25l24-12 24 12-24 11Z M18 31v9q14 10 28 0v-9 M8 25v13m44-11v12',
      'M8 39v14q12-3 24 3 12-6 24-3V39 M13 39v9q10 0 19 5 9-5 19-5v-9 M32 9V5m-9 6-3-5m21 5 3-5'],
    library:['M7 15h5v35q10-4 20 3 10-7 20-3V15h5v40q-14-4-25 3-11-7-25-3Z M15 11q9-2 17 5v33q-8-6-17-4Z M49 11q-9-2-17 5v33q8-6 17-4Z',
      'M19 20q5 0 9 3m-9 4 9 3m-9 4 9 3m9-14 8-3m-8 10 8-3m-8 10 8-3 M41 12v13l4-3 4 2'],
    add:['M11 26h42v27H11Z M8 25l5-12h38l5 12 M8 25q0 8 8 8t8-8q0 8 8 8t8-8q0 8 8 8t8-8 M8 25h48',
      'M17 38h15v11H17Z M39 53V38h9v15 M32 7a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z M32 11v8m-4-4h8'],
    gallery:['M8 12h48v40H8Z M12 46l13-17 10 12 7-9 10 14', 'M20 18a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z'],
    favorites:['M17 8h30v48L32 45 17 56Z','M23 14h18 M23 22h18'],
    share:['M45 10a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z M17 26a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z M45 42a6 6 0 1 0 0 12 6 6 0 0 0 0-12Z','M22 29l17-10 M22 35l17 10']
  };
  const ns='http://www.w3.org/2000/svg';
  function medallion(key) {
    const holder=document.createElement('span');
    holder.className='home-gold-medallion';
    const svg=document.createElementNS(ns,'svg');
    svg.setAttribute('viewBox','0 0 64 64');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('focusable','false');
    const id='home-gold-'+key;
    const defs=document.createElementNS(ns,'defs'), gradient=document.createElementNS(ns,'linearGradient');
    for(const [k,v] of Object.entries({id,x1:'0%',y1:'0%',x2:'100%',y2:'100%'}))gradient.setAttribute(k,v);
    for(const [offset,color] of [['0%','#FFF0B1'],['45%','#E5BF69'],['100%','#A77B30']]){
      const stop=document.createElementNS(ns,'stop');stop.setAttribute('offset',offset);stop.setAttribute('stop-color',color);gradient.append(stop);
    }
    defs.append(gradient);svg.append(defs);
    for(const [index,d] of (artwork[key]||[]).entries()){
      const path=document.createElementNS(ns,'path');
      path.setAttribute('d',d);path.setAttribute('fill','none');
      path.setAttribute('stroke',index?'#E9CD82':'url(#'+id+')');
      path.setAttribute('stroke-width',index?'1.25':'1.9');
      path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
      svg.append(path);
    }
    holder.append(svg);return holder;
  }
  const element=(tag,cls,text)=>{
    const node=document.createElement(tag);node.className=cls;
    if(text!==undefined)node.textContent=text;return node;
  };
  const language=()=>({ar:'AR',en:'EN',tr:'TR',fr:'FR'}[String(document.documentElement.lang).slice(0,2).toLowerCase()]||'AR');
  const greetingForHour=hour=>hour>=5&&hour<12?'morning':'evening';
  let dashboard;
  function localize(){
    const c=copy[language()];
    const greeting=document.getElementById('homeGreeting'), subtitle=document.getElementById('homeWelcomeSubtitle');
    if(greeting)greeting.textContent=c[greetingForHour(new Date().getHours())];
    if(subtitle)subtitle.textContent=c.subtitle;
    if(!dashboard)return;
    dashboard.querySelectorAll('[data-home-label]').forEach(n=>{n.textContent=c[n.dataset.homeLabel]||'';});
  }
  const afterNavigation=fn=>window.requestAnimationFrame(()=>window.requestAnimationFrame(fn));
  function route(key){
    if(key==='memory')return window.HubaishMemoryStudio?.open();
    if(key==='media')return window.HubaishMediaDirectory?.open();
    if(key==='library')return window.HubaishOpenHeritagePane?.('library');
    if(key==='transport'||key==='crafts'){
      window.HubaishNavigateToTab?.('services');
      afterNavigation(()=>{
        window.HubaishUXOpenServices?.('requests');
        document.querySelector('[data-wwh-tab="requests"]')?.click();
        document.querySelector('[data-wwh-category="'+(key==='transport'?'delivery':'craft')+'"]')?.click();
        document.getElementById('smartWinWinHub')?.scrollIntoView({block:'start',behavior:motion()});
      });return;
    }
    if(key==='add'){
      window.HubaishNavigateToTab?.('market');
      afterNavigation(()=>{
        const trigger=document.getElementById('uxOpenMarketForm')||document.getElementById('marketAddButton');
        trigger?.click();
      });return;
    }
  }
  const motion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
  function init(){
    const hero=document.querySelector('#view-home > .hero-card');
    if(!hero||document.getElementById('homeDashboard'))return;
    // Keep the contextual return action reachable in the sticky header without
    // covering cards. The original button and its listener are preserved.
    const returnButton=document.getElementById('navigationReturn');
    if(returnButton)document.getElementById('appHeader')?.append(returnButton);
    dashboard=element('section','home-dashboard');dashboard.id='homeDashboard';
    const headingRow=element('div','home-dashboard-heading-row');
    const heading=element('h2','home-dashboard-heading');heading.dataset.homeLabel='quick';
    const share=element('button','home-share-action');share.type='button';
    const shareLabel=element('span');shareLabel.dataset.homeLabel='share';
    share.append(medallion('share'),shareLabel);
    share.addEventListener('click',()=>document.querySelector('[data-home-share]')?.click());
    headingRow.append(heading,share);
    const grid=element('div','home-quick-grid');
    for(const key of ['memory','media','health','transport','crafts','education','library','add']){
      const button=element('button','home-quick-card');button.type='button';button.dataset.homeDestination=key;
      const label=element('span','home-quick-label');label.dataset.homeLabel=key;
      button.append(medallion(key),label);
      if(key==='health'||key==='education')button.dataset.communityAction=key;
      else button.addEventListener('click',()=>route(key));
      grid.append(button);
    }
    const utilities=element('nav','home-utility-links');
    const actions={
      gallery:()=>window.HubaishGallery?.open?.(),
      favorites:()=>document.getElementById('favOpenBtn')?.click()
    };
    Object.entries(actions).forEach(([key,action])=>{
      const button=element('button','home-utility-button');button.type='button';
      const label=element('span');label.dataset.homeLabel=key;
      button.append(medallion(key),label);
      button.addEventListener('click',action);utilities.append(button);
    });
    dashboard.append(headingRow,grid,utilities);hero.after(dashboard);
    if('IntersectionObserver'in window){
      const floatingGuard=new IntersectionObserver(entries=>{
        const visible=entries.some(entry=>entry.isIntersecting&&entry.intersectionRatio>0.02);
        const onHome=document.getElementById('view-home')?.classList.contains('active')===true;
        document.body.classList.toggle('is-home-utilities-visible',visible&&onHome);
        if(visible&&onHome){
          const quick=document.getElementById('hubaishQuickFabWrap');
          quick?.classList.remove('is-open');
          document.getElementById('hubaishQuickFabToggle')?.setAttribute('aria-expanded','false');
        }
      },{threshold:[0,0.02]});
      floatingGuard.observe(utilities);
      document.addEventListener('hubaish:tab-change',event=>{
        if(event.detail?.tab!=='home')document.body.classList.remove('is-home-utilities-visible');
      });
    }
    localize();
    window.addEventListener('hubaish:languagechange',localize);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)localize();});
    window.setInterval(localize,60000);
  }
  if(document.readyState==='complete')init();
  else document.addEventListener('DOMContentLoaded',init,{once:true});
})();
