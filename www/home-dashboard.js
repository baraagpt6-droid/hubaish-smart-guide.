'use strict';
(() => {
  const copy = {
    AR:{morning:'صباح الخير',evening:'مساء الخير',subtitle:'مديرية حُبيش • محافظة إب',offline:'دون اتصال',
      quick:'وصول سريع',districts:'العزل والتراث',places:'المعالم',library:'المكتبة',market:'سوق حبيش',
      services:'الخدمات والوظائف',gallery:'معرض الصور',media:'صفحات وإعلاميو حبيش',initiatives:'المبادرات',
      nabd:'نبض حبيش',memory:'إطار الذكرى',share:'مشاركة التطبيق'},
    EN:{morning:'Good morning',evening:'Good evening',subtitle:'Hubaish District • Ibb Governorate',offline:'Offline',
      quick:'Quick access',districts:'Districts & heritage',places:'Landmarks',library:'Library',market:'Hubaish Market',
      services:'Services & jobs',gallery:'Photo gallery',media:'Hubaish pages & media',initiatives:'Initiatives',
      nabd:'Nabd Hubaish',memory:'Memory frame',share:'Share the app'},
    TR:{morning:'Günaydın',evening:'İyi akşamlar',subtitle:'Hubaish İlçesi • İbb Valiliği',offline:'Çevrimdışı',
      quick:'Hızlı erişim',districts:'Bölgeler ve miras',places:'Yerler',library:'Kütüphane',market:'Hubaish Pazarı',
      services:'Hizmetler ve işler',gallery:'Fotoğraf galerisi',media:'Hubaish sayfaları ve medya',initiatives:'Girişimler',
      nabd:'Nabd Hubaish',memory:'Anı çerçevesi',share:'Uygulamayı paylaş'},
    FR:{morning:'Bonjour',evening:'Bonsoir',subtitle:'District de Hubaish • Gouvernorat d’Ibb',offline:'Hors ligne',
      quick:'Accès rapide',districts:'Districts et patrimoine',places:'Monuments',library:'Bibliothèque',market:'Marché de Hubaish',
      services:'Services et emplois',gallery:'Galerie photos',media:'Pages et médias de Hubaish',initiatives:'Initiatives',
      nabd:'Nabd Hubaish',memory:'Cadre souvenir',share:'Partager l’application'}
  };
  const language=()=>({ar:'AR',en:'EN',tr:'TR',fr:'FR'}[String(document.documentElement.lang).slice(0,2).toLowerCase()]||'AR');
  const greetingForHour=hour=>hour>=5&&hour<12?'morning':'evening';
  const motion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
  let dashboard;

  function localize(){
    const c=copy[language()];
    const greeting=document.getElementById('homeGreeting');
    const subtitle=document.getElementById('homeWelcomeSubtitle');
    if(greeting)greeting.textContent=c[greetingForHour(new Date().getHours())];
    if(subtitle)subtitle.textContent=c.subtitle;
    const offlineStatus=document.getElementById('homeOfflineStatus');
    if(offlineStatus){offlineStatus.textContent=c.offline;offlineStatus.hidden=navigator.onLine;}
    dashboard?.querySelectorAll('[data-home-label]').forEach(node=>{
      node.textContent=c[node.dataset.homeLabel]||'';
    });
  }

  const afterNavigation=fn=>window.requestAnimationFrame(()=>window.requestAnimationFrame(fn));
  function route(key){
    if(key==='districts'||key==='places'){
      window.HubaishNavigateToTab?.('heritage');
      afterNavigation(()=>window.HubaishOpenHeritagePane?.(key));
      return;
    }
    if(key==='market'){
      window.HubaishNavigateToTab?.('market');
      return;
    }
    if(key==='services'){
      window.HubaishNavigateToTab?.('services');
      return;
    }
    if(key==='memory')return window.HubaishMemoryStudio?.open();
    if(key==='media')return window.HubaishMediaDirectory?.open();
    if(key==='gallery')return window.HubaishGallery?.open?.();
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
    if(key==='initiatives'){
      window.HubaishNavigateToTab?.('services');
      afterNavigation(()=>{
        const view=document.getElementById('view-services');
        if(!view?.classList.contains('active'))window.HubaishNavigateToTab?.('services');
        if(typeof window.HubaishUXOpenServices==='function')window.HubaishUXOpenServices('community');
        else view?.querySelector('.ux-tab-button[data-ux-tab="community"]')?.click();
        afterNavigation(()=>{
          const initiatives=view?.querySelector('.community-initiatives');
          if(!initiatives)return;
          initiatives.dataset.homeInitiativesDestination='true';
          initiatives.scrollIntoView({block:'center',behavior:motion()});
          initiatives.focus?.({preventScroll:true});
        });
      });return;
    }
    if(key==='nabd'){
      const link=document.createElement('a');
      link.href='https://whatsapp.com/channel/0029VbEEnV9DuMRfM2Mn1H1n';
      link.rel='noopener noreferrer';
      link.target=window.Capacitor?.getPlatform?.()==='android'?'_self':'_blank';
      link.hidden=true;document.body.append(link);link.click();link.remove();return;
    }
    if(key==='atlas'){
      document.getElementById('openDistrictAtlasHome')?.click();return;
    }
    if(['weather','exchange','prayer','qibla'].includes(key)){
      window.HubaishOpenDailyTool?.(key);return;
    }
    if(key==='add'){
      window.HubaishNavigateToTab?.('market');
      afterNavigation(()=>{
        const trigger=document.getElementById('uxOpenMarketForm')||document.getElementById('marketAddButton');
        trigger?.click();
      });
    }
  }

  function guardFloatingCardOverlap(){
    if(!('IntersectionObserver'in window))return;
    const cards=[...dashboard.querySelectorAll('.home-quick-card')];
    const floating=['aiFabWrap','hubaishQuickFabWrap'].map(id=>document.getElementById(id)).filter(Boolean);
    if(!cards.length||!floating.length)return;
    let observer=null;
    const overlapping=new Set();
    const closeTools=()=>{
      document.getElementById('hubaishQuickFabWrap')?.classList.remove('is-open');
      document.getElementById('hubaishQuickFabToggle')?.setAttribute('aria-expanded','false');
    };
    const refresh=()=>{
      observer?.disconnect();overlapping.clear();document.body.classList.remove('is-home-card-obstructed');
      const boxes=floating.map(node=>node.getBoundingClientRect()).filter(rect=>rect.width>0&&rect.height>0);
      if(!boxes.length)return;
      const left=Math.min(...boxes.map(rect=>rect.left));
      const top=Math.min(...boxes.map(rect=>rect.top));
      const right=Math.max(...boxes.map(rect=>rect.right));
      const bottom=Math.max(...boxes.map(rect=>rect.bottom));
      const margin=`-${Math.max(0,top)}px -${Math.max(0,window.innerWidth-right)}px -${Math.max(0,window.innerHeight-bottom)}px -${Math.max(0,left)}px`;
      observer=new IntersectionObserver(entries=>{
        for(const entry of entries){
          if(entry.isIntersecting)overlapping.add(entry.target);
          else overlapping.delete(entry.target);
        }
        const onHome=document.getElementById('view-home')?.classList.contains('active')===true;
        const blocked=onHome&&overlapping.size>0;
        document.body.classList.toggle('is-home-card-obstructed',blocked);
        if(blocked)closeTools();
      },{rootMargin:margin,threshold:0});
      cards.forEach(card=>observer.observe(card));
    };
    let refreshQueued=false;
    window.addEventListener('resize',()=>{
      if(refreshQueued)return;refreshQueued=true;
      window.requestAnimationFrame(()=>{refreshQueued=false;refresh();});
    },{passive:true});
    document.addEventListener('hubaish:tab-change',event=>{
      if(event.detail?.tab==='home')refresh();
      else{overlapping.clear();document.body.classList.remove('is-home-card-obstructed');}
    });
    refresh();
  }

  function init(){
    dashboard=document.getElementById('homeDashboard');
    if(!dashboard)return;
    const returnButton=document.getElementById('navigationReturn');
    if(returnButton)document.getElementById('appHeader')?.append(returnButton);
    dashboard.querySelector('.home-share-action')?.addEventListener('click',()=>document.querySelector('[data-home-share]')?.click());
    dashboard.querySelectorAll('[data-home-destination]').forEach(button=>{
      if(button.hasAttribute('data-community-action'))return;
      button.addEventListener('click',()=>route(button.dataset.homeDestination));
    });
    guardFloatingCardOverlap();
    localize();
    window.addEventListener('online',()=>{const status=document.getElementById('homeOfflineStatus');if(status)status.hidden=true;});
    window.addEventListener('offline',()=>{const status=document.getElementById('homeOfflineStatus');if(status){status.textContent=copy[language()].offline;status.hidden=false;}});
    window.addEventListener('hubaish:languagechange',localize);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)localize();});
    window.setInterval(localize,60000);
  }

  if(document.readyState==='complete')init();
  else document.addEventListener('DOMContentLoaded',init,{once:true});
})();
