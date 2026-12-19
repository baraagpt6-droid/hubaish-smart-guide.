'use strict';
(() => {
  const copy = {
    AR:{morning:'صباح الخير',evening:'مساء الخير',subtitle:'مديرية حُبيش • محافظة إب',offline:'دون اتصال',
      quick:'وصول سريع',districts:'العزل والتراث',places:'المعالم',library:'المكتبة',market:'سوق حبيش',
      services:'الخدمات والوظائف',gallery:'معرض الصور',media:'صفحات وإعلاميو حبيش',initiatives:'المبادرات',
      nabd:'نبض حبيش',memory:'إطار الذكرى',schools:'مدارس حُبيش الذكية',share:'مشاركة التطبيق'},
    EN:{morning:'Good morning',evening:'Good evening',subtitle:'Hubaish District • Ibb Governorate',offline:'Offline',
      quick:'Quick access',districts:'Districts & heritage',places:'Landmarks',library:'Library',market:'Hubaish Market',
      services:'Services & jobs',gallery:'Photo gallery',media:'Hubaish pages & media',initiatives:'Initiatives',
      nabd:'Nabd Hubaish',memory:'Memory frame',schools:'Hubaish Smart Schools',share:'Share the app'},
    TR:{morning:'Günaydın',evening:'İyi akşamlar',subtitle:'Hubaish İlçesi • İbb Valiliği',offline:'Çevrimdışı',
      quick:'Hızlı erişim',districts:'Bölgeler ve miras',places:'Yerler',library:'Kütüphane',market:'Hubaish Pazarı',
      services:'Hizmetler ve işler',gallery:'Fotoğraf galerisi',media:'Hubaish sayfaları ve medya',initiatives:'Girişimler',
      nabd:'Nabd Hubaish',memory:'Anı çerçevesi',schools:'Hubaish Akıllı Okulları',share:'Uygulamayı paylaş'},
    FR:{morning:'Bonjour',evening:'Bonsoir',subtitle:'District de Hubaish • Gouvernorat d’Ibb',offline:'Hors ligne',
      quick:'Accès rapide',districts:'Districts et patrimoine',places:'Monuments',library:'Bibliothèque',market:'Marché de Hubaish',
      services:'Services et emplois',gallery:'Galerie photos',media:'Pages et médias de Hubaish',initiatives:'Initiatives',
      nabd:'Nabd Hubaish',memory:'Cadre souvenir',schools:'Écoles intelligentes de Hubaish',share:'Partager l’application'}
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

  function guardSpeedDialCardOverlap(){
    const clearObsoleteOverlapState=()=>{
      document.body.classList.remove('is-home-card-obstructed');
    };
    clearObsoleteOverlapState();
    document.addEventListener('hubaish:tab-change',clearObsoleteOverlapState);
    document.addEventListener('scroll',clearObsoleteOverlapState,{capture:true,passive:true});
    window.addEventListener('resize',clearObsoleteOverlapState,{passive:true});
    window.addEventListener('pageshow',clearObsoleteOverlapState,{passive:true});
  }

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
    if(key==='schools-hub'){
      window.HubaishOpenSchoolsHub?.();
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
    guardSpeedDialCardOverlap();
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
