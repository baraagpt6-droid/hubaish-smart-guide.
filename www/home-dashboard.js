'use strict';
(() => {
  const copy = {
    AR:{morning:'صباح الخير',evening:'مساء الخير',subtitle:'دليل حُبيش الذكي • جولة في المعالم المرجعية • متاح دون إنترنت',
      quick:'وصول سريع',memory:'إطار الذكرى',media:'إعلاميو حُبيش',health:'الطوارئ والصحة',transport:'المواصلات',
      crafts:'الحرفيون',education:'التعليم',library:'المكتبة',add:'أضف نشاطك',gallery:'معرض الصور',share:'مشاركة التطبيق',
      initiatives:'المبادرات',nabd:'نبض حبيش',atlas:'ملف المديرية',weather:'الطقس',exchange:'حاسبة الصرف',prayer:'مواقيت الصلاة',qibla:'اتجاه القبلة'},
    EN:{morning:'Good morning',evening:'Good evening',subtitle:'Hubaish Smart Guide • A tour of local landmarks • Available offline',
      quick:'Quick access',memory:'Memory frame',media:'Hubaish media',health:'Health & emergency',transport:'Transport',
      crafts:'Craftspeople',education:'Education',library:'Library',add:'Add an activity',gallery:'Photo gallery',share:'Share the app',
      initiatives:'Initiatives',nabd:'Nabd Hubaish',atlas:'District profile',weather:'Weather',exchange:'Currency converter',prayer:'Prayer times',qibla:'Qibla direction'},
    TR:{morning:'Günaydın',evening:'İyi akşamlar',subtitle:'Akıllı Hubaish Rehberi • Yerel simgeleri keşfedin • Çevrimdışı kullanılabilir',
      quick:'Hızlı erişim',memory:'Anı çerçevesi',media:'Hubaish medyası',health:'Sağlık ve acil',transport:'Ulaşım',
      crafts:'Ustalar',education:'Eğitim',library:'Kütüphane',add:'Etkinlik ekle',gallery:'Fotoğraf galerisi',share:'Uygulamayı paylaş',
      initiatives:'Girişimler',nabd:'Nabd Hubaish',atlas:'İlçe profili',weather:'Hava durumu',exchange:'Döviz çevirici',prayer:'Namaz vakitleri',qibla:'Kıble yönü'},
    FR:{morning:'Bonjour',evening:'Bonsoir',subtitle:'Guide intelligent de Hubaish • Découvrez les lieux locaux • Disponible hors ligne',
      quick:'Accès rapide',memory:'Cadre souvenir',media:'Médias de Hubaish',health:'Santé et urgences',transport:'Transport',
      crafts:'Artisans',education:'Éducation',library:'Bibliothèque',add:'Ajouter une activité',gallery:'Galerie photos',share:'Partager l’application',
      initiatives:'Initiatives',nabd:'Nabd Hubaish',atlas:'Profil du district',weather:'Météo',exchange:'Convertisseur',prayer:'Horaires de prière',qibla:'Direction de la qibla'}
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
    dashboard?.querySelectorAll('[data-home-label]').forEach(node=>{
      node.textContent=c[node.dataset.homeLabel]||'';
    });
  }

  const afterNavigation=fn=>window.requestAnimationFrame(()=>window.requestAnimationFrame(fn));
  function route(key){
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
    window.addEventListener('hubaish:languagechange',localize);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)localize();});
    window.setInterval(localize,60000);
  }

  if(document.readyState==='complete')init();
  else document.addEventListener('DOMContentLoaded',init,{once:true});
})();
