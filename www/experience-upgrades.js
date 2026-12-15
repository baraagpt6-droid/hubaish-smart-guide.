'use strict';
(() => {
  const PLAY_URL = 'https://play.google.com/store/apps/details?id=com.hubaish.guide';
  const COPY = {
    AR: {
      portalsTitle:'بوابات حبيش', portalsSub:'اختر وجهتك مباشرة من مكان واحد',
      heritage:'التراث والآثار والعُزل', heritageSub:'العُزل والمعالم والتاريخ ومعرض الصور',
      gallery:'معرض الصور والمرئيات',gallerySub:'صور مؤطرة وفيديوهات حبيش الموثقة',
      market:'سوق حبيش', marketSub:'البن والعسل والمنتجات المحلية',
      library:'المكتبة الرقمية والكتب', librarySub:'كتب وإصدارات وطلب عبر الإدارة',
      services:'الخدمات والمرافق', servicesSub:'الصحة والتعليم والخدمات العامة',
      assistant:'مساعد حبيش الذكي', assistantSub:'اسأل عن حبيش مباشرة',
      memory:'المغتربون وبطاقة الذكرى', memorySub:'اصنع بطاقة من قريتك وشاركها',
      favorites:'المفضلة السريعة', favoritesSub:'افتح العناصر المحفوظة',
      contribute:'أضف نشاطك وتواصل معنا', contributeSub:'أرسل نشاطاً أو معلومة للدليل',
      bookRequest:'اطلب الكتاب عبر واتساب الإدارة', bookRequestText:'السلام عليكم، أود طلب نسخة من كتاب «{title}».\nالنبذة: {subtitle}\nيرجى تأكيد التوفر وحقوق النسخة وطريقة التسليم.',
      now:'أدوات حبيش', exchange:'أسعار الصرف والحاسبة', weather:'الطقس', prayer:'مواقيت الصلاة', qibla:'بوصلة القبلة', dailyToolsIntro:'اختر الأداة التي تحتاجها. تُفتح داخل نافذة مستقلة دون مغادرة الصفحة الحالية.',
      extra:'أدوات إضافية', serviceTitle:'الخدمات السريعة', communityTitle:'المجتمع والمساهمات', communityNews:'إعلانات وأخبار حبيش',
      qr:'رمز التطبيق', qrDesc:'امسح الرمز أو شارك رابط التطبيق', share:'مشاركة الرابط والرمز',
      shareApp:'مشاركة التطبيق', shareAppMessage:'حمّل دليل حبيش الذكي، دليلك إلى التراث والعزل والخدمات في مديرية حبيش.', shareCopied:'تم نسخ رابط التطبيق.',
      poster:'ملصق جاهز للطباعة', format:'مقاس الملصق', download:'تنزيل الملصق', print:'طباعة',
      close:'إغلاق', qrMissing:'تعذر تحميل مولّد رمز QR. تحقق من اتصال الإنترنت ثم أعد المحاولة.', qrLogoMissing:'تعذر تحميل شعار التطبيق. أعد فتح نافذة الرمز قبل تنزيل الملصق.',
      posterReady:'تم تجهيز الملصق بدقة الطباعة.', posterDownloaded:'تم حفظ الملصق في مجلد التنزيلات.', downloadUnavailable:'تعذر حفظ الملصق في التنزيلات. أعد المحاولة.', shareOpened:'تم فتح خيارات المشاركة.', printOpened:'تم فتح نافذة الطباعة.', printUnavailable:'تعذر فتح الطباعة على هذا الجهاز.', shareUnavailable:'المشاركة غير متاحة هنا. يمكنك تنزيل الملصق.',
      memoryTitle:'إطار الذكرى من حُبيش', memoryIntro:'شاركنا أجمل صورة لحُبيش مخزّنة في جوالك.',
      choosePhoto:'اختر صورة', photographer:'اسم صاحب الصورة', district:'العزلة', village:'القرية',
      villagePlaceholder:'اكتب اسم القرية', motto:'حُبيش.. ذاكرة الغيم وحكاية المكان',
      cardSave:'حفظ البطاقة', cardShare:'مشاركة البطاقة', sendReview:'أرسل الصورة لمراجعة المعرض',
      cardHint:'تظهر الصورة داخل إطار ذهبي. راجع بياناتك قبل الإرسال.',
      photoRequired:'اختر صورة واكتب اسم المصور والعزلة والقرية أولاً.',
      cardSaved:'تم حفظ بطاقة الذكرى.', reviewReady:'أُعدّت بيانات الصورة. راجع نموذج المساهمة ووافق على حقوق النشر قبل الإرسال.',
      districtNote:'قائمة مرجعية بانتظار اعتماد مديرية حبيش.',
      heritageStories:'حكايات وصور من حُبيش', heritageStoriesSub:'المحتوى التثقيفي ومعرض الصور في بوابة التراث',
      posterLine:'امسح الكود وحمّل دليل حبيش الذكي',
      posterSub:'دليلك الشامل للسوق، التراث، والخدمات',
      camera:'عدسة', location:'حُبيش', footer:'تطبيق دليل حُبيش — حمّل التطبيق وشاركنا صورة من قريتك',
      noImage:'لم يتم اختيار صورة بعد', appName:'دليل حبيش الذكي', cardDistrict:'عزلة', cardVillage:'قرية'
    },
    EN: {
      portalsTitle:'Explore Hubaish', portalsSub:'Open each destination from one place',
      heritage:'Heritage and districts', heritageSub:'Districts, landmarks, history and gallery',
      gallery:'Photo and video gallery',gallerySub:'Framed photos and reviewed Hubaish videos',
      market:'Hubaish Market', marketSub:'Coffee, honey and local products',
      library:'Digital library and books', librarySub:'Books, publications and admin requests',
      services:'Services and facilities', servicesSub:'Health, education and public services',
      assistant:'Hubaish smart assistant', assistantSub:'Ask about Hubaish',
      memory:'Diaspora and memory card', memorySub:'Create and share a village memory card',
      favorites:'Quick favorites', favoritesSub:'Open your saved items',
      contribute:'Add a listing or contact us', contributeSub:'Submit a listing or directory update',
      bookRequest:'Request via admin WhatsApp', bookRequestText:'Hello, I would like to request a copy of “{title}”.\nDescription: {subtitle}\nPlease confirm availability, copy rights and delivery method.',
      now:'Hubaish tools', exchange:'Exchange rates and converter', weather:'Weather', prayer:'Prayer times', qibla:'Qibla compass', dailyToolsIntro:'Choose a tool. It opens in a focused panel without leaving the current page.',
      extra:'More tools', serviceTitle:'Quick services', communityTitle:'Community and contributions', communityNews:'Hubaish announcements',
      qr:'App QR code', qrDesc:'Scan the code or share the app link', share:'Share link and QR',
      shareApp:'Share the app', shareAppMessage:'Get Hubaish Smart Guide for heritage, districts and local services.', shareCopied:'App link copied.',
      poster:'Printable poster', format:'Poster size', download:'Download poster', print:'Print',
      close:'Close', qrMissing:'The QR generator is unavailable. Check your connection and try again.', qrLogoMissing:'The app logo could not be loaded. Reopen the QR window before downloading.',
      posterReady:'Print-ready poster created.', posterDownloaded:'Poster saved to Downloads.', downloadUnavailable:'The poster could not be saved to Downloads. Try again.', shareOpened:'Android share options opened.', printOpened:'Print preview opened.', printUnavailable:'Printing is unavailable on this device.', shareUnavailable:'Sharing is unavailable here. Download the poster instead.',
      memoryTitle:'Hubaish Memory Frame', memoryIntro:'Share a favorite Hubaish photo saved on your phone.',
      choosePhoto:'Choose a photo', photographer:'Photographer name', district:'District', village:'Village',
      villagePlaceholder:'Enter village name', motto:'Hubaish… where clouds keep the memory of place',
      cardSave:'Save card', cardShare:'Share card', sendReview:'Submit photo for gallery review',
      cardHint:'Your image appears inside the gold frame. Review details before submitting.',
      photoRequired:'Choose a photo and enter the photographer, district and village.',
      cardSaved:'Memory card saved.', reviewReady:'Photo details are ready. Review the contribution form and confirm publication rights before submitting.',
      districtNote:'Reference list pending confirmation by the Hubaish district administration.',
      heritageStories:'Stories and photos from Hubaish', heritageStoriesSub:'Educational content and photos are now inside Heritage',
      posterLine:'Scan to download Hubaish Smart Guide',
      posterSub:'Your guide to the market, heritage and services',
      camera:'Photo by', location:'Hubaish', footer:'Hubaish Guide — install the app and share a photo from your village',
      noImage:'No photo selected', appName:'Hubaish Smart Guide', cardDistrict:'District', cardVillage:'Village'
    },
    TR: {
      portalsTitle:'Hubaish kapıları', portalsSub:'İstediğiniz bölüme tek yerden ulaşın',
      heritage:'Miras ve bölgeler', heritageSub:'Bölgeler, eserler, tarih ve fotoğraf galerisi',
      gallery:'Fotoğraf ve video galerisi',gallerySub:'Çerçeveli fotoğraflar ve onaylı videolar',
      market:'Hubaish Pazarı', marketSub:'Kahve, bal ve yerel ürünler',
      library:'Dijital kütüphane ve kitaplar', librarySub:'Kitaplar ve yönetim üzerinden talepler',
      services:'Hizmetler ve tesisler', servicesSub:'Sağlık, eğitim ve kamu hizmetleri',
      assistant:'Akıllı Hubaish asistanı', assistantSub:'Hubaish hakkında soru sorun',
      memory:'Diaspora ve anı kartı', memorySub:'Köyünüz için anı kartı oluşturun',
      favorites:'Hızlı favoriler', favoritesSub:'Kaydedilen öğeleri açın',
      contribute:'İşletme ekle ve iletişim', contributeSub:'Rehbere kayıt veya bilgi gönderin',
      bookRequest:'Yönetim WhatsApp üzerinden isteyin', bookRequestText:'Merhaba, “{title}” kitabından bir nüsha talep ediyorum.\nAçıklama: {subtitle}\nLütfen bulunabilirliği ve teslimat yöntemini doğrulayın.',
      now:'Hubaish araçları', exchange:'Döviz kurları ve hesaplama', weather:'Hava durumu', prayer:'Namaz vakitleri', qibla:'Kıble pusulası', dailyToolsIntro:'Bir araç seçin. Mevcut sayfadan ayrılmadan ayrı bir panelde açılır.',
      extra:'Ek araçlar', serviceTitle:'Hızlı hizmetler', communityTitle:'Topluluk ve katkılar', communityNews:'Hubaish duyuruları',
      qr:'Uygulama QR kodu', qrDesc:'Kodu tarayın veya uygulama bağlantısını paylaşın', share:'Bağlantıyı ve QR kodunu paylaş',
      shareApp:'Uygulamayı paylaş', shareAppMessage:'Hubaish mirası, bölgeleri ve yerel hizmetler için Akıllı Hubaish Rehberi’ni indirin.', shareCopied:'Uygulama bağlantısı kopyalandı.',
      poster:'Baskıya hazır afiş', format:'Afiş boyutu', download:'Afişi indir', print:'Yazdır',
      close:'Kapat', qrMissing:'QR kodu oluşturucu yüklenemedi. İnternet bağlantısını kontrol edin.', qrLogoMissing:'Uygulama logosu yüklenemedi. İndirmeden önce QR penceresini yeniden açın.',
      posterReady:'Baskıya hazır afiş oluşturuldu.', posterDownloaded:'Afiş İndirilenler klasörüne kaydedildi.', downloadUnavailable:'Afiş İndirilenler klasörüne kaydedilemedi. Yeniden deneyin.', shareOpened:'Android paylaşım seçenekleri açıldı.', printOpened:'Yazdırma önizlemesi açıldı.', printUnavailable:'Bu cihazda yazdırma kullanılamıyor.', shareUnavailable:'Paylaşım kullanılamıyor. Afişi indirin.',
      memoryTitle:'Hubaish Hatıra Çerçevesi', memoryIntro:'Telefonunuzdaki sevdiğiniz Hubaish fotoğrafını paylaşın.',
      choosePhoto:'Fotoğraf seçin', photographer:'Fotoğrafçının adı', district:'Bölge', village:'Köy',
      villagePlaceholder:'Köy adını yazın', motto:'Hubaish… bulutların ve yerin hatırası',
      cardSave:'Kartı kaydet', cardShare:'Kartı paylaş', sendReview:'Fotoğrafı galeri incelemesine gönder',
      cardHint:'Fotoğraf altın çerçevede görünür. Göndermeden önce bilgileri kontrol edin.',
      photoRequired:'Önce fotoğrafı, fotoğrafçıyı, bölgeyi ve köyü seçin.',
      cardSaved:'Anı kartı kaydedildi.', reviewReady:'Fotoğraf bilgileri hazır. Formu kontrol edin ve yayın iznini onaylayın.',
      districtNote:'Hubaish yönetiminin onayını bekleyen referans listesi.',
      heritageStories:'Hubaish hikâyeleri ve fotoğrafları', heritageStoriesSub:'Eğitici içerik ve fotoğraf galerisi Miras bölümünde',
      posterLine:'Taramak için kodu okutun ve uygulamayı indirin',
      posterSub:'Pazar, miras ve hizmetler için rehberiniz',
      camera:'Fotoğraf:', location:'Hubaish', footer:'Hubaish Rehberi — uygulamayı indirin ve köyünüzden fotoğraf paylaşın',
      noImage:'Henüz fotoğraf seçilmedi', appName:'Akıllı Hubaish Rehberi', cardDistrict:'Bölge', cardVillage:'Köy'
    },
    FR: {
      portalsTitle:'Explorer Hubaish', portalsSub:'Accédez à chaque section depuis un seul endroit',
      heritage:'Patrimoine et districts', heritageSub:'Districts, sites, histoire et galerie',
      gallery:'Galerie photo et vidéo',gallerySub:'Photos encadrées et vidéos vérifiées de Hubaish',
      market:'Marché de Hubaish', marketSub:'Café, miel et produits locaux',
      library:'Bibliothèque numérique et livres', librarySub:'Livres, éditions et demandes à l’administration',
      services:'Services et équipements', servicesSub:'Santé, éducation et services publics',
      assistant:'Assistant intelligent Hubaish', assistantSub:'Posez vos questions sur Hubaish',
      memory:'Diaspora et carte souvenir', memorySub:'Créez une carte souvenir de votre village',
      favorites:'Favoris rapides', favoritesSub:'Ouvrez les éléments enregistrés',
      contribute:'Ajouter une activité et nous contacter', contributeSub:'Envoyez une fiche ou une information',
      bookRequest:'Demander via WhatsApp administratif', bookRequestText:'Bonjour, je souhaite demander un exemplaire de « {title} ».\nDescription : {subtitle}\nMerci de confirmer la disponibilité, les droits et la livraison.',
      now:'Outils Hubaish', exchange:'Taux de change et convertisseur', weather:'Météo', prayer:'Horaires de prière', qibla:'Boussole de la qibla', dailyToolsIntro:'Choisissez un outil. Il s’ouvre dans un panneau dédié sans quitter la page.',
      extra:'Outils supplémentaires', serviceTitle:'Services rapides', communityTitle:'Communauté et contributions', communityNews:'Actualités de Hubaish',
      qr:'Code QR de l’application', qrDesc:'Scannez ou partagez le lien de l’application', share:'Partager le lien et le QR',
      shareApp:'Partager l’application', shareAppMessage:'Téléchargez le guide intelligent de Hubaish pour découvrir son patrimoine, ses districts et ses services.', shareCopied:'Lien de l’application copié.',
      poster:'Affiche prête à imprimer', format:'Format de l’affiche', download:'Télécharger l’affiche', print:'Imprimer',
      close:'Fermer', qrMissing:'Le générateur QR est indisponible. Vérifiez votre connexion.', qrLogoMissing:'Le logo de l’application est introuvable. Rouvrez la fenêtre QR avant le téléchargement.',
      posterReady:'Affiche prête pour l’impression.', posterDownloaded:'Affiche enregistrée dans Téléchargements.', downloadUnavailable:'Impossible d’enregistrer l’affiche dans Téléchargements. Réessayez.', shareOpened:'Les options de partage Android sont ouvertes.', printOpened:'L’aperçu avant impression est ouvert.', printUnavailable:'L’impression est indisponible sur cet appareil.', shareUnavailable:'Le partage est indisponible. Téléchargez l’affiche.',
      memoryTitle:'Cadre souvenir de Hubaish', memoryIntro:'Partagez une photo de Hubaish enregistrée sur votre téléphone.',
      choosePhoto:'Choisir une photo', photographer:'Nom du photographe', district:'District', village:'Village',
      villagePlaceholder:'Saisissez le nom du village', motto:'Hubaish… mémoire des nuages et du lieu',
      cardSave:'Enregistrer la carte', cardShare:'Partager la carte', sendReview:'Envoyer la photo pour examen',
      cardHint:'La photo apparaît dans un cadre doré. Vérifiez les informations avant l’envoi.',
      photoRequired:'Choisissez une photo, le photographe, le district et le village.',
      cardSaved:'Carte souvenir enregistrée.', reviewReady:'Les données sont prêtes. Vérifiez le formulaire et confirmez les droits avant envoi.',
      districtNote:'Liste de référence en attente de validation par le district de Hubaish.',
      heritageStories:'Histoires et photos de Hubaish', heritageStoriesSub:'Le contenu éducatif et la galerie sont dans Patrimoine',
      posterLine:'Scannez le code pour télécharger le guide Hubaish',
      posterSub:'Votre guide du marché, du patrimoine et des services',
      camera:'Photo de', location:'Hubaish', footer:'Guide Hubaish — installez l’application et partagez une photo de votre village',
      noImage:'Aucune photo sélectionnée', appName:'Guide intelligent Hubaish', cardDistrict:'District', cardVillage:'Village'
    }
  };
  const $ = (selector, root=document) => root.querySelector(selector);
  const $$ = (selector, root=document) => Array.from(root.querySelectorAll(selector));
  const lang = () => {
    const value = String(document.documentElement.lang || 'ar').toLowerCase();
    return value.startsWith('en') ? 'EN' : value.startsWith('tr') ? 'TR' : value.startsWith('fr') ? 'FR' : 'AR';
  };
  const t = key => COPY[lang()][key] || COPY.AR[key] || key;
  const SERVICE_CATEGORY_COPY = {
    AR:{
      count:'6 أقسام',
      jobs:['فرص العمل والمهارات','الوظائف والتدريب وفرص تطوير المهارات'],
      artisan:['الحرفيون وطلبات الصيانة','أعمال الحرف والصيانة المنزلية'],
      health:['الطوارئ والمراكز الصحية','المرافق الصحية والبلاغات العاجلة'],
      education:['المدارس وركن التعليم','المدارس والمواد والفرص التعليمية'],
      driver:['خطوط النقل والمواصلات','السائقون وخيارات التنقل المتاحة'],
      lost:['المفقودات والبلاغات المجتمعية','بلاغات المفقودات والموجودات']
    },
    EN:{
      count:'6 sections',
      jobs:['Jobs and skills','Employment, training and skill development'],
      artisan:['Craftspeople and maintenance','Local crafts and home maintenance'],
      health:['Emergency and health centres','Published health facilities and urgent reports'],
      education:['Schools and learning','Schools, resources and learning opportunities'],
      driver:['Transport routes','Available drivers and transport options'],
      lost:['Lost items and community reports','Lost and found reports from the community']
    },
    TR:{
      count:'6 bölüm',
      jobs:['İş ve beceriler','İş, eğitim ve beceri geliştirme'],
      artisan:['Ustalar ve bakım','Yerel ustalar ve ev bakım hizmetleri'],
      health:['Acil durum ve sağlık merkezleri','Yayımlanan sağlık merkezleri ve acil bildirimler'],
      education:['Okullar ve eğitim','Okullar, kaynaklar ve eğitim fırsatları'],
      driver:['Ulaşım hatları','Mevcut sürücüler ve ulaşım seçenekleri'],
      lost:['Kayıp eşyalar ve topluluk bildirimleri','Kayıp ve bulunan eşya bildirimleri']
    },
    FR:{
      count:'6 rubriques',
      jobs:['Emploi et compétences','Emplois, formations et développement des compétences'],
      artisan:['Artisans et maintenance','Artisans locaux et réparations à domicile'],
      health:['Urgences et centres de santé','Structures sanitaires publiées et signalements urgents'],
      education:['Écoles et apprentissage','Écoles, ressources et possibilités de formation'],
      driver:['Lignes et transports','Conducteurs et options de déplacement disponibles'],
      lost:['Objets perdus et signalements','Signalements d’objets perdus ou trouvés']
    }
  };
  const make = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const svgIcon = (kind) => {
    const paths = {
      heritage:'M3 20h18M5 20V9l7-5 7 5v11M9 20v-7h6v7M3 9l9-6 9 6',
      market:'M3 9h18l-2-5H5L3 9Zm2 0v11h14V9M9 20v-6h6v6',
      library:'M5 3h14v18H5zM8 7h8M8 11h8M8 15h6',
      services:'M4 21V6l8-3 8 3v15M8 21v-5h8v5M8 10h.01M16 10h.01',
      assistant:'M12 2.5 14.5 9l7 3-7 3-2.5 6.5L9.5 15 2.5 12l7-3L12 2.5Z',
      memory:'M4 5h16v14H4zM8 5v14M16 5v14M4 10h16M4 15h16',
      qr:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2z',
      favorites:'M6 3.5h12v17l-6-4-6 4v-17Z',
      contribute:'M12 3v18M3 12h18M5 5l14 14M19 5 5 19',
      share:'M18 8a3 3 0 1 0-2.8-4 3 3 0 0 0 0 1.4L8.7 9.3a3.5 3.5 0 1 0 0 5.4l6.5 3.9a3 3 0 1 0 1-1.7l-6.5-3.9a3.5 3.5 0 0 0 0-1.9l6.5-3.9A3 3 0 0 0 18 8Z'
    };
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');
    svg.setAttribute('aria-hidden','true');
    svg.setAttribute('focusable','false');
    const path = document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d', paths[kind] || paths.heritage);
    svg.append(path);
    return svg;
  };
  const openDialog = dialog => {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else dialog.setAttribute('open','');
  };
  const closeDialog = dialog => {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
  };
  function nav(tab) {
    if (typeof window.HubaishNavigateToTab === 'function') window.HubaishNavigateToTab(tab);
    else document.querySelector('.nav-btn[data-tab="' + tab + '"]')?.click();
  }
  function heritage(pane) {
    nav('heritage');
    window.HubaishSetHeritagePane?.(pane || 'history');
  }
  function more(panel) {
    nav('more');
    let attempts = 0;
    const openPanel = () => {
      const button = $('.more-tab-button[data-more-tab="' + panel + '"]');
      if (button) button.click();
      else if (++attempts < 15) window.setTimeout(openPanel, 70);
    };
    window.setTimeout(openPanel, 80);
  }

  function buildHome() {
    const view = $('#view-home');
    const oldGrid = $('.hero-shortcuts', view);
    if (!view || !oldGrid || oldGrid.dataset.experienceBuilt === 'true') return;
    const defs = [
      ['heritage','heritage','heritageSub','heritage'],
      ['market','market','marketSub','market'],
      ['library','library','librarySub','library'],
      ['services','services','servicesSub','services'],
      ['assistant','assistant','assistantSub','assistant'],
      ['memory','memory','memorySub','memory'],
      ['favorites','favorites','favoritesSub','favorites'],
      ['contribute','contribute','contributeSub','contribute'],
      ['gallery','gallery','gallerySub','gallery']
    ];
    const heading = make('div','experience-portals-head');
    const headingCopy = make('div','experience-portals-copy');
    const title = make('h2','',t('portalsTitle'));
    const subtitle = make('p','',t('portalsSub'));
    headingCopy.append(title,subtitle);
    const communityShare = make('button','experience-home-share');
    communityShare.type = 'button';
    communityShare.dataset.homeShare = 'true';
    communityShare.setAttribute('aria-label',t('shareApp'));
    communityShare.title = t('shareApp');
    communityShare.append(svgIcon('share'),make('span','',t('shareApp')));
    communityShare.addEventListener('click',async()=>{
      const payload = { title:t('appName'), text:t('shareAppMessage'), url:PLAY_URL };
      if(typeof navigator.share === 'function'){
        try { await navigator.share(payload); return; }
        catch(error){ if(error?.name === 'AbortError') return; }
      }
      const copyValue = PLAY_URL;
      try{
        if(navigator.clipboard?.writeText){
          await navigator.clipboard.writeText(copyValue);
          window.showToast?.(t('shareCopied'));
          return;
        }
        const field = make('textarea');
        field.value = copyValue;
        field.setAttribute('readonly','');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.append(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();
        window.showToast?.(copied ? t('shareCopied') : t('shareUnavailable'));
      }catch{
        window.showToast?.(t('shareUnavailable'));
      }
    });
    heading.append(headingCopy,communityShare);
    oldGrid.replaceChildren(heading);
    oldGrid.className = 'experience-portals hero-shortcuts';
    defs.forEach(([key,titleKey,subKey,icon]) => {
      const button = make('button','experience-portal');
      button.type = 'button';
      button.dataset.hubaishPortal = key;
      const iconBox = make('span','experience-portal-icon');
      iconBox.append(svgIcon(icon));
      const copy = make('span','experience-portal-copy');
      copy.append(make('strong','',t(titleKey)),make('small','',t(subKey)));
      button.append(iconBox,copy);
      oldGrid.append(button);
    });
    oldGrid.dataset.experienceBuilt = 'true';
    oldGrid.addEventListener('click', event => {
      const button = event.target.closest('[data-hubaish-portal]');
      if (!button) return;
      const action = button.dataset.hubaishPortal;
      if (action === 'heritage') heritage('history');
      else if (action === 'market') nav('market');
      else if (action === 'library') heritage('library');
      else if (action === 'services') nav('services');
      else if (action === 'assistant') {
        if ($('#openAiBtn')) $('#openAiBtn').click();
        else more('assistant');
      } else if (action === 'memory') openMemory();
      else if (action === 'favorites') $('#favOpenBtn')?.click();
      else if (action === 'contribute') more('contribute');
      else if (action === 'gallery') more('gallery');
    });
    const home = $('#view-home');
    const rates = $('.community-rates',home);
    const exchange = $('.exchange-card',home);
    const weather = $('.weather-card',home);
    const prayer = $('.prayer-card',home);
    const qibla = $('.qibla-card',home);
    const dailyDialog = make('dialog','experience-dialog hubaish-daily-tools-dialog');
    dailyDialog.id = 'hubaishDailyToolsDialog';
    dailyDialog.setAttribute('aria-labelledby','hubaishDailyToolsTitle');
    const dailyPanel = make('section','experience-dialog-panel hubaish-daily-tools-panel');
    const dailyHeading = make('header','hubaish-daily-tools-heading');
    const dailyTitle = make('h2','hubaish-daily-tools-title',t('extra'));
    dailyTitle.id = 'hubaishDailyToolsTitle';
    const dailyClose = make('button','experience-dialog-close','×');
    dailyClose.type = 'button';
    dailyClose.setAttribute('aria-label',t('close'));
    dailyClose.addEventListener('click',()=>closeDialog(dailyDialog));
    dailyHeading.append(dailyTitle,dailyClose);
    const dailyIntro = make('p','experience-dialog-intro hubaish-daily-tools-intro',t('dailyToolsIntro'));
    const dailyTabs = make('nav','hubaish-daily-tool-tabs');
    dailyTabs.setAttribute('role','tablist');
    dailyTabs.setAttribute('aria-label',t('extra'));
    const dailyContent = make('div','hubaish-daily-tools-content');
    const dailyPanels = {};
    [['exchange','exchange'],['weather','weather'],['prayer','prayer'],['qibla','qibla']].forEach(([key,label],index)=>{
      const tab = make('button','hubaish-now-tab'+(index===0?' is-active':''));
      tab.type = 'button';
      tab.dataset.dailyToolTab = key;
      tab.setAttribute('role','tab');
      tab.setAttribute('aria-selected',String(index===0));
      tab.textContent = t(label);
      const panel = make('section','hubaish-now-panel hubaish-daily-tool-panel');
      panel.dataset.dailyToolPanel = key;
      panel.hidden = index!==0;
      dailyPanels[key] = panel;
      tab.addEventListener('click',()=>activateDailyTool(key));
      dailyTabs.append(tab);
      dailyContent.append(panel);
    });
    function activateDailyTool(key){
      if(!dailyPanels[key])return;
      $$('.hubaish-now-tab',dailyTabs).forEach(tab=>{
        const active=tab.dataset.dailyToolTab===key;
        tab.classList.toggle('is-active',active);
        tab.setAttribute('aria-selected',String(active));
      });
      Object.entries(dailyPanels).forEach(([name,node])=>{node.hidden=name!==key;});
    }
    if(rates)dailyPanels.exchange.append(rates);
    if(exchange)dailyPanels.exchange.append(exchange);
    if(weather)dailyPanels.weather.append(weather);
    if(prayer)dailyPanels.prayer.append(prayer);
    if(qibla)dailyPanels.qibla.append(qibla);
    const liveRoot=$('.community-live',home);
    const liveHeading=$('.community-section-heading',liveRoot);
    const bulletinsHead=$('.community-bulletins .community-panel-head',liveRoot);
    const communityRefresh=$('#communityRefresh',liveRoot);
    if(communityRefresh&&bulletinsHead)bulletinsHead.append(communityRefresh);
    liveHeading?.remove();
    const liveGrid=$('.community-live-grid',liveRoot);
    if(liveGrid&&!liveGrid.children.length)liveGrid.remove();
    if(liveRoot){liveRoot.removeAttribute('aria-labelledby');liveRoot.setAttribute('aria-label',t('communityNews'));}
    dailyPanel.append(dailyHeading,dailyIntro,dailyTabs,dailyContent);
    dailyDialog.append(dailyPanel);
    dailyDialog.addEventListener('click',event=>{if(event.target===dailyDialog)closeDialog(dailyDialog);});
    document.body.append(dailyDialog);
    window.HubaishOpenDailyTool = key=>{
      const selected=['exchange','weather','prayer','qibla'].includes(key)?key:'exchange';
      activateDailyTool(selected);
      openDialog(dailyDialog);
      return true;
    };
    const emptyToolsGrid = $('.life-tools-grid',home);
    if (emptyToolsGrid && !emptyToolsGrid.children.length) emptyToolsGrid.remove();
    const extraBlocks = [
      $('.two-feature-grid.home-feature-grid',home),
      $('.stories-section',home),
      $('.pulse-bar',home),
      $('.home-did-you-know',home),
      $('.home-gallery-link',home),
      $('.season-card',home)
    ].filter(Boolean);
    const heritageView = $('#view-heritage');
    if (heritageView && extraBlocks.length) {
      let hub = $('#heritageStoriesHub');
      if (!hub) {
        hub = make('section','heritage-stories-hub');
        hub.id='heritageStoriesHub';
        const head=make('div','heritage-stories-head');
        head.append(make('h2','',t('heritageStories')),make('p','',t('heritageStoriesSub')));
        hub.append(head);
        const navNode=$('.heritage-subnav',heritageView);
        if (navNode) navNode.insertAdjacentElement('afterend',hub);
        else heritageView.append(hub);
      }
      extraBlocks.forEach(node=>hub.append(node));
    }
    const servicesView = $('#view-services');
    // This is a fixed overlay, not Home content. Keep it outside hidden tab views
    // so the health shortcut can open it after navigating to Services.
    const nearbyPanel = $('#communityNearbyPanel',home);
    if (nearbyPanel) document.body.append(nearbyPanel);
    const flagship = $('.flagship-shortcuts',home);
    if (servicesView && flagship) {
      flagship.classList.remove('home-swipe-rail');
      const h=make('div','experience-services-head');
      h.append(make('h2','',t('serviceTitle')));
      flagship.prepend(h);
      const stage=$('.ux-services-hub',servicesView);
      const serviceTabs=$('.ux-services-tabs',stage||servicesView);
      if(stage&&serviceTabs)stage.insertBefore(flagship,serviceTabs);
      else if(stage)stage.append(flagship);
      else servicesView.prepend(flagship);
      flagship.classList.add('experience-services-categories');
      const grid=$('.flagship-shortcuts-grid',flagship);
      const allowed=new Set(['jobs','artisan','health','education','driver','lost']);
      $$('.flagship-shortcut',grid).forEach(card=>{
        if(!allowed.has(card.dataset.communityAction))card.remove();
      });
      localizeServiceShortcuts();
      const placeServiceCategories=()=>{
        const serviceStage=$('.ux-services-hub',servicesView);
        const tabsNav=$('.ux-services-tabs',serviceStage||servicesView);
        if(serviceStage&&tabsNav&&flagship.parentElement!==serviceStage){
          serviceStage.insertBefore(flagship,tabsNav);
        }
      };
      if(document.readyState==='complete')placeServiceCategories();
      else window.addEventListener('load',placeServiceCategories,{once:true});
      requestAnimationFrame(()=>requestAnimationFrame(placeServiceCategories));
    }
    const community = $('.community-live',home);
    if (community) {
      const bulletins = $('.community-bulletins',community);
      const activity = $('.community-activity',home);
      const lost = $('#communityLostHub',home);
      if (bulletins && servicesView) servicesView.append(bulletins);
      if (activity && servicesView) servicesView.append(activity);
      if (lost && servicesView) servicesView.append(lost);
      community.remove();
    }
    $$('.experience-portal',oldGrid).forEach((node,index)=>node.style.setProperty('--portal-index',String(index)));
    view.dataset.experienceBuilt='true';
  }

  function localizeServiceShortcuts(){
    const root=$('.flagship-shortcuts');
    if(!root)return;
    const copy=SERVICE_CATEGORY_COPY[lang()]||SERVICE_CATEGORY_COPY.AR;
    const badge=$('.flagship-shortcuts-head .tag-gold',root);
    if(badge)badge.textContent=copy.count;
    $$('.flagship-shortcut',root).forEach(card=>{
      const entry=copy[card.dataset.communityAction];
      if(!entry)return;
      const title=$('strong',card),description=$('small',card);
      if(title)title.textContent=entry[0];
      if(description)description.textContent=entry[1];
    });
  }
  function updateLabels() {
    const portals = $('.experience-portals');
    if (portals) {
      const heading=$('.experience-portals-head',portals);
      if (heading) {
        $('h2',heading).textContent=t('portalsTitle');
        $('p',heading).textContent=t('portalsSub');
      }
      const keys=['heritage','market','library','services','assistant','memory','favorites','contribute','gallery'];
      $$('.experience-portal',portals).forEach((button,index)=>{
        const key=keys[index];
        const strong=$('strong',button),small=$('small',button);
        if(strong)strong.textContent=t(key);
        if(small)small.textContent=t(key+'Sub');
      });
    }
    const now=$('#hubaishNowExperience');
    if(now) {
      $('h2',now).textContent=t('now');
      $$('.hubaish-now-tab',now).forEach(tab=>tab.textContent=t(tab.dataset.nowTab));
      $('.hubaish-now-caption',now).textContent=t('now');
    }
    const hub=$('#heritageStoriesHub');
    if(hub) {
      $('h2',hub).textContent=t('heritageStories');
      $('p',hub).textContent=t('heritageStoriesSub');
    }
    const serviceHead=$('.experience-services-head');
    if(serviceHead) $('h2',serviceHead).textContent=t('serviceTitle');
    const dailyTitle=$('#hubaishDailyToolsTitle');
    if(dailyTitle)dailyTitle.textContent=t('extra');
    const dailyIntro=$('.hubaish-daily-tools-intro');
    if(dailyIntro)dailyIntro.textContent=t('dailyToolsIntro');
    const dailyDialog=$('#hubaishDailyToolsDialog');
    if(dailyDialog){
      dailyDialog.setAttribute('aria-label',t('extra'));
      $$('.hubaish-now-tab',dailyDialog).forEach(tab=>{tab.textContent=t(tab.dataset.dailyToolTab==='exchange'?'exchange':tab.dataset.dailyToolTab);});
    }
    localizeServiceShortcuts();
    const extra=$('.hubaish-extra-tools');
    if(extra) $('h2',extra).textContent=t('extra');
    const qrTitle=$('#hubaishQuickQrTitle');if(qrTitle)qrTitle.textContent=t('qr');
    const qrDesc=$('#hubaishQuickQrDesc');if(qrDesc)qrDesc.textContent=t('qrDesc');
    const memoryTitle=$('#hubaishMemoryTitle');if(memoryTitle)memoryTitle.textContent=t('memoryTitle');
    const memoryIntro=$('#hubaishMemoryIntro');if(memoryIntro)memoryIntro.textContent=t('memoryIntro');
    const posterLine=$('#hubaishPosterLine');if(posterLine)posterLine.textContent=t('posterLine');
    const posterSub=$('#hubaishPosterSub');if(posterSub)posterSub.textContent=t('posterSub');
  }

  let qrDialog, qrHost, posterCanvas, posterPrintImage, posterFormat, posterRenderAttempts=0;
  function makeQrDialog() {
    if(qrDialog) return qrDialog;
    qrDialog=make('dialog','experience-dialog quick-qr-dialog');
    qrDialog.id='hubaishQuickQrDialog';
    const panel=make('section','experience-dialog-panel');
    const close=make('button','experience-dialog-close','×');close.type='button';close.setAttribute('aria-label',t('close'));
    close.addEventListener('click',()=>closeDialog(qrDialog));
    const heading=make('h2','',t('qr'));heading.id='hubaishQuickQrTitle';
    const desc=make('p','experience-dialog-intro',t('qrDesc'));desc.id='hubaishQuickQrDesc';
    qrHost=make('div','quick-qr-code');qrHost.id='hubaishQuickQrCode';
    const url=make('p','quick-qr-url',PLAY_URL);
    const formatLabel=make('div','quick-qr-format-label');
    const formatTitle=make('span','quick-qr-format-title',t('format'));
    const formatSwitch=make('div','quick-qr-format-switch');
    formatSwitch.setAttribute('role','group');
    formatSwitch.setAttribute('aria-label',t('format'));
    posterFormat={value:'A4'};
    [['A4','A4'],['A5','A5']].forEach(([value,label])=>{
      const button=make('button','quick-qr-format-button',label);button.type='button';button.dataset.qrFormat=value;
      button.setAttribute('aria-pressed',String(value==='A4'));
      if(value==='A4')button.classList.add('is-active');
      button.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();setPosterFormat(value);});
      formatSwitch.append(button);
    });
    formatLabel.append(formatTitle,formatSwitch);
    const actions=make('div','experience-dialog-actions');
    const share=make('button','experience-primary',t('share'));share.type='button';share.addEventListener('click',shareQr);
    const download=make('button','experience-secondary',t('download'));download.type='button';download.addEventListener('click',downloadPoster);
    const print=make('button','experience-secondary',t('print'));print.type='button';print.addEventListener('click',printPoster);
    actions.append(share,download,print);
    const status=make('p','experience-status');status.id='hubaishQrStatus';status.setAttribute('role','status');
    posterCanvas=document.createElement('canvas');posterCanvas.className='quick-qr-poster-canvas';posterCanvas.hidden=true;
    panel.append(close,heading,desc,qrHost,url,formatLabel,actions,status,posterCanvas);
    qrDialog.append(panel);
    qrDialog.addEventListener('click',event=>{if(event.target===qrDialog)closeDialog(qrDialog);});
    document.body.append(qrDialog);
    posterPrintImage=make('img','quick-qr-print-image');
    const printRoot=make('div','quick-qr-print-root');printRoot.id='hubaishQuickQrPrintRoot';printRoot.append(posterPrintImage);document.body.append(printRoot);
    return qrDialog;
  }
  function setPosterFormat(value) {
    if(!posterFormat||!['A4','A5'].includes(value))return;
    posterFormat.value=value;
    $$('.quick-qr-format-button',qrDialog).forEach(button=>{
      const active=button.dataset.qrFormat===value;
      button.classList.toggle('is-active',active);
      button.setAttribute('aria-pressed',String(active));
    });
    renderPoster();
  }
  function makeQr() {
    if(!qrHost) return false;
    qrHost.replaceChildren();
    if(typeof window.QRCode!=='function') {
      const status=$('#hubaishQrStatus');if(status)status.textContent=t('qrMissing');
      return false;
    }
    new window.QRCode(qrHost,{text:PLAY_URL,width:320,height:320,colorDark:'#062C1E',colorLight:'#FFFFFF',correctLevel:window.QRCode.CorrectLevel.H});
    const logo=make('img','quick-qr-center-logo');
    logo.src='./icons/icon-192.png';logo.alt=t('appName');logo.draggable=false;
    qrHost.append(logo);
    window.setTimeout(renderPoster,100);
    return true;
  }
  function imageFromQr() {
    const canvas=$('canvas',qrHost);
    if(canvas) return canvas;
    const image=$('img',qrHost);
    return image && image.complete && image.naturalWidth ? image : null;
  }
  function roundedRect(ctx,x,y,w,h,r) {
    ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  }
  function canvasToBlob(canvas,type='image/png') {
    const dataUrl=canvas.toDataURL(type);
    const comma=dataUrl.indexOf(',');
    if(comma<0)throw new Error('Canvas export returned an invalid data URL.');
    const binary=atob(dataUrl.slice(comma+1));
    const bytes=new Uint8Array(binary.length);
    for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);
    return new Blob([bytes],{type});
  }
  function renderPoster() {
    if(!posterCanvas||!qrHost)return;
    const qr=imageFromQr();
    if(!qr){if(posterRenderAttempts++<25)window.setTimeout(renderPoster,120);return;}
    posterRenderAttempts=0;
    const size=posterFormat?.value==='A5'?{w:1748,h:2480}:{w:2480,h:3508};
    posterCanvas.width=size.w;posterCanvas.height=size.h;posterCanvas.dataset.ready='false';
    const ctx=posterCanvas.getContext('2d');
    const bg=ctx.createLinearGradient(0,0,size.w,size.h);
    bg.addColorStop(0,'#062C1E');bg.addColorStop(.55,'#0A3D2A');bg.addColorStop(1,'#031A12');
    ctx.fillStyle=bg;ctx.fillRect(0,0,size.w,size.h);
    const margin=size.w*.055;
    ctx.strokeStyle='#D4AF37';ctx.lineWidth=size.w*.008;roundedRect(ctx,margin,margin,size.w-margin*2,size.h-margin*2,size.w*.03);ctx.stroke();
    ctx.strokeStyle='rgba(212,175,55,.35)';ctx.lineWidth=size.w*.002;roundedRect(ctx,margin*1.4,margin*1.4,size.w-margin*2.8,size.h-margin*2.8,size.w*.02);ctx.stroke();
    ctx.textAlign='center';ctx.direction='rtl';ctx.fillStyle='#F7F5EE';
    ctx.font='700 '+Math.round(size.w*.052)+'px "IBM Plex Sans Arabic", Arial';
    ctx.fillText(t('appName'),size.w/2,size.h*.14);
    ctx.font='700 '+Math.round(size.w*.047)+'px "IBM Plex Sans Arabic", Arial';
    ctx.fillStyle='#E5C56C';ctx.fillText(t('poster'),size.w/2,size.h*.205);
    ctx.font='600 '+Math.round(size.w*.035)+'px "IBM Plex Sans Arabic", Arial';
    ctx.fillStyle='#F7F5EE';ctx.fillText(t('posterLine'),size.w/2,size.h*.275);
    ctx.font='500 '+Math.round(size.w*.026)+'px "IBM Plex Sans Arabic", Arial';
    ctx.fillStyle='#E8DFC2';ctx.fillText(t('posterSub'),size.w/2,size.h*.325);
    const qrSize=size.w*.58;
    const qrX=(size.w-qrSize)/2, qrY=size.h*.39;
    ctx.fillStyle='#FFFFFF';roundedRect(ctx,qrX-size.w*.022,qrY-size.w*.022,qrSize+size.w*.044,qrSize+size.w*.044,size.w*.025);ctx.fill();
    ctx.drawImage(qr,qrX,qrY,qrSize,qrSize);
    const centerLogoSide=qrSize*.19;
    const centerLogoX=(size.w-centerLogoSide)/2,centerLogoY=qrY+(qrSize-centerLogoSide)/2;
    ctx.fillStyle='#FFFFFF';roundedRect(ctx,centerLogoX-size.w*.009,centerLogoY-size.w*.009,centerLogoSide+size.w*.018,centerLogoSide+size.w*.018,size.w*.018);ctx.fill();
    ctx.font='600 '+Math.round(size.w*.021)+'px Arial';ctx.fillStyle='#F7F5EE';ctx.direction='ltr';ctx.fillText(PLAY_URL,size.w/2,size.h*.81);
    ctx.direction='rtl';ctx.font='700 '+Math.round(size.w*.026)+'px "IBM Plex Sans Arabic", Arial';ctx.fillStyle='#E5C56C';ctx.fillText(t('footer'),size.w/2,size.h*.875);
    const logo=new Image();
    logo.onload=()=>{
      const side=size.w*.11;ctx.drawImage(logo,(size.w-side)/2,size.h*.035,side,side);
      const centerSide=qrSize*.155;ctx.drawImage(logo,(size.w-centerSide)/2,qrY+(qrSize-centerSide)/2,centerSide,centerSide);
      updatePrintImage();
    };
    logo.onerror=()=>{const status=$('#hubaishQrStatus');if(status)status.textContent=t('qrLogoMissing');};
    logo.src='./icons/icon-512.png';
  }
  function updatePrintImage() {
    if(!posterCanvas||!posterPrintImage)return;
    posterCanvas.dataset.ready='false';
    try {
      const blob=canvasToBlob(posterCanvas,'image/png');
      if(!blob||!blob.size)throw new Error('The poster image is empty.');
      const url=URL.createObjectURL(blob);
      const old=posterPrintImage.dataset.objectUrl;
      posterPrintImage.src=url;posterPrintImage.dataset.objectUrl=url;
      posterCanvas.dataset.ready='true';
      const status=$('#hubaishQrStatus');if(status)status.textContent=t('posterReady');
      if(old)URL.revokeObjectURL(old);
    } catch(error) {
      const status=$('#hubaishQrStatus');if(status)status.textContent=t('shareUnavailable');
      console.error('Hubaish QR poster export failed:',error);
    }
  }
  function openQr() {
    makeQrDialog();
    makeQr();
    openDialog(qrDialog);
  }
  async function posterBlob() {
    if(!posterCanvas||!posterCanvas.width)renderPoster();
    for(let attempt=0;attempt<25&&posterCanvas?.dataset.ready!=='true';attempt++){
      if(!imageFromQr())makeQr();
      await new Promise(resolve=>window.setTimeout(resolve,80));
    }
    if(!posterCanvas?.width||posterCanvas.dataset.ready!=='true')return null;
    try {
      const blob=canvasToBlob(posterCanvas,'image/png');
      return blob?.size?blob:null;
    } catch(error) {
      const status=$('#hubaishQrStatus');if(status)status.textContent=t('shareUnavailable');
      console.error('Hubaish QR poster export failed:',error);
      return null;
    }
  }
  async function downloadPoster() {
    const blob=await posterBlob();if(!blob)return;
    const fileName='hubaish-guide-poster-'+(posterFormat.value.toLowerCase())+'.png';
    const status=$('#hubaishQrStatus');
    if(window.HubaishNativeFiles?.savePoster) {
      try {
        const dataUrl=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(String(reader.result||''));
          reader.onerror=()=>reject(reader.error||new Error('poster-read-failed'));
          reader.readAsDataURL(blob);
        });
        const result=JSON.parse(window.HubaishNativeFiles.savePoster(fileName,dataUrl));
        if(!result?.ok)throw new Error(result?.code||'poster-save-failed');
        if(status)status.textContent=t('posterDownloaded');
        return;
      } catch(error) {
        if(status)status.textContent=t('downloadUnavailable');
        console.error('Hubaish native poster download failed:',error);
        return;
      }
    }
    const url=URL.createObjectURL(blob);
    const anchor=make('a');anchor.href=url;anchor.download=fileName;
    document.body.append(anchor);anchor.click();anchor.remove();window.setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  async function printPoster() {
    const blob=await posterBlob();if(!blob)return;
    document.body.dataset.quickQrPrint=posterFormat.value.toLowerCase();
    let pageStyle=$('#hubaishQuickQrPrintPage');
    if(!pageStyle){pageStyle=make('style');pageStyle.id='hubaishQuickQrPrintPage';document.head.append(pageStyle);}
    pageStyle.textContent='@page{size:'+(posterFormat.value==='A5'?'A5':'A4')+' portrait;margin:0}';
    const status=$('#hubaishQrStatus');
    if(window.HubaishNativeFiles?.printPoster) {
      try {
        const dataUrl=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(String(reader.result||''));
          reader.onerror=()=>reject(reader.error||new Error('poster-read-failed'));
          reader.readAsDataURL(blob);
        });
        const result=JSON.parse(window.HubaishNativeFiles.printPoster(posterFormat.value,dataUrl));
        if(!result?.ok)throw new Error(result?.code||'print-failed');
        if(status)status.textContent=t('printOpened');
      } catch(error) {
        if(status)status.textContent=t('printUnavailable');
        console.error('Hubaish native print failed:',error);
      }
      return;
    }
    window.setTimeout(()=>window.print(),150);
  }
  async function shareQr() {
    const status=$('#hubaishQrStatus');
    try {
      const blob=await posterBlob();
      if(!blob)throw new Error('poster-not-ready');
      if(window.HubaishNativeFiles?.sharePoster) {
        const dataUrl=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(String(reader.result||''));
          reader.onerror=()=>reject(reader.error||new Error('poster-read-failed'));
          reader.readAsDataURL(blob);
        });
        const fileName='hubaish-guide-poster-'+posterFormat.value.toLowerCase()+'.png';
        const result=JSON.parse(window.HubaishNativeFiles.sharePoster(fileName,dataUrl,t('qrDesc')+' '+PLAY_URL));
        if(!result?.ok)throw new Error(result?.code||'share-failed');
        if(status)status.textContent=t('shareOpened');
        return;
      }
      if(navigator.share) {
        const files=[new File([blob],'hubaish-guide-qr.png',{type:'image/png'})];
        const data={title:t('appName'),text:t('qrDesc')+' '+PLAY_URL,url:PLAY_URL};
        if(navigator.canShare?.({files}))data.files=files;
        await navigator.share(data);
      } else {
        window.open('https://wa.me/?text='+encodeURIComponent(t('appName')+'\\n'+PLAY_URL),'_blank','noopener,noreferrer');
      }
    } catch(error) {
      if(error?.name!=='AbortError'&&status)status.textContent=t('shareUnavailable');
      if(error?.name!=='AbortError')console.error('Hubaish QR sharing failed:',error);
    }
  }

  let memoryDialog, memoryCanvas, memoryImage=null, memoryFile=null, memoryObjectUrl='';
  function memoryDistricts() {
    const source=window.hubayshOfficial22Uzlahs||window.HubaishCommunityServices?.districts||[];
    const rows=Array.isArray(source)?source:[];
    const names=rows.map(item=>typeof item==='string'?item:(item?.name||item?.title||item?.label||'')).filter(Boolean);
    return names.length?names:[
      'الناحية','بني شبيب','قحزة','العارضة','المشيرق','الصدر','ربع ظلمة','كومان','شباع','الوطئة','الدارحي','جبل عميقة','الجعافرة','التفادي','بني معين','صائر','بني الضاحتين','جبل خضراء','السلق','الفراعى','وادي المعقاب','تقيل العقاب'
    ];
  }
  function fillMemoryText(ctx,text,x,y,maxWidth,lineHeight,maxLines) {
    const words=String(text||'').trim().split(/\s+/);let line='',lines=0;
    for(const word of words){
      const next=line?line+' '+word:word;
      if(ctx.measureText(next).width>maxWidth&&line){
        ctx.fillText(line,x,y+lines*lineHeight);lines++;line=word;
        if(lines>=maxLines-1)break;
      }else line=next;
    }
    const remaining=words.slice(Math.max(0,words.indexOf(line)+1)).length>0;
    if(line&&lines<maxLines)ctx.fillText(line+(remaining?'…':''),x,y+lines*lineHeight);
  }
  function drawMemoryCard() {
    if(!memoryCanvas)return;
    const ctx=memoryCanvas.getContext('2d');
    const w=1080,h=1350;memoryCanvas.width=w;memoryCanvas.height=h;
    const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#062C1E');bg.addColorStop(1,'#0A3D2A');
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#D4AF37';ctx.lineWidth=15;roundedRect(ctx,24,24,w-48,h-48,34);ctx.stroke();
    ctx.strokeStyle='rgba(212,175,55,.45)';ctx.lineWidth=3;roundedRect(ctx,47,47,w-94,h-94,25);ctx.stroke();
    ctx.direction='rtl';ctx.textAlign='center';ctx.fillStyle='#F7F5EE';
    ctx.font='700 46px "IBM Plex Sans Arabic", Arial';ctx.fillText(t('appName'),w/2,116);
    ctx.font='600 34px "IBM Plex Sans Arabic", Arial';ctx.fillStyle='#E5C56C';ctx.fillText(t('motto'),w/2,165);
    const px=85,py=205,pw=910,ph=690;
    ctx.fillStyle='#F7F5EE';roundedRect(ctx,px,py,pw,ph,22);ctx.fill();
    if(memoryImage){
      const scale=Math.max(pw/memoryImage.width,ph/memoryImage.height);
      const sw=pw/scale,sh=ph/scale,sx=(memoryImage.width-sw)/2,sy=(memoryImage.height-sh)/2;
      ctx.save();roundedRect(ctx,px,py,pw,ph,18);ctx.clip();ctx.drawImage(memoryImage,sx,sy,sw,sh,px,py,pw,ph);ctx.restore();
    }else{
      ctx.fillStyle='#e7e3d5';ctx.fillRect(px,py,pw,ph);
      ctx.fillStyle='#52695c';ctx.font='600 34px Arial';ctx.fillText(t('noImage'),w/2,py+ph/2);
    }
    ctx.fillStyle='#C5A059';roundedRect(ctx,85,925,910,128,19);ctx.fill();
    const name=$('[data-memory-field="name"]',memoryDialog)?.value.trim()||'—';
    ctx.direction='rtl';ctx.textAlign='center';ctx.fillStyle='#062C1E';
    ctx.font='700 42px "IBM Plex Sans Arabic", Arial';ctx.fillText(t('camera')+' : '+name,w/2,1004);
    const district=$('[data-memory-field="district"]',memoryDialog)?.value||'—';
    const village=$('[data-memory-field="village"]',memoryDialog)?.value.trim()||'—';
    ctx.fillStyle='#F7F5EE';ctx.font='600 34px "IBM Plex Sans Arabic", Arial';
    ctx.fillText('⌖  '+t('cardDistrict')+' '+district+' - '+t('cardVillage')+' '+village+'، '+t('location'),w/2,1115);
    ctx.font='500 27px "IBM Plex Sans Arabic", Arial';ctx.fillStyle='#E5C56C';
    ctx.fillText(t('footer'),w/2,1248);
  }
  function memoryFields() {
    const fields=make('div','memory-fields');
    const fileLabel=make('label','memory-file-label',t('choosePhoto'));fileLabel.dataset.memoryLabel='photo';
    const file=document.createElement('input');file.type='file';file.accept='image/*';file.dataset.memoryField='photo';
    fileLabel.append(file);
    const nameLabel=make('label','',t('photographer'));nameLabel.dataset.memoryLabel='name';
    const name=document.createElement('input');name.type='text';name.maxLength=120;name.autocomplete='name';name.dataset.memoryField='name';name.placeholder=t('photographer');
    nameLabel.append(name);
    const districtLabel=make('label','',t('district'));districtLabel.dataset.memoryLabel='district';
    const district=document.createElement('select');district.dataset.memoryField='district';
    const empty=make('option','',t('district'));empty.value='';district.append(empty);
    memoryDistricts().forEach(value=>{const option=make('option','',value);option.value=value;district.append(option);});
    districtLabel.append(district);
    const villageLabel=make('label','',t('village'));villageLabel.dataset.memoryLabel='village';
    const village=document.createElement('input');village.type='text';village.maxLength=120;village.dataset.memoryField='village';village.placeholder=t('villagePlaceholder');
    villageLabel.append(village);
    fields.append(fileLabel,nameLabel,districtLabel,villageLabel);
    file.addEventListener('change',()=>{
      const selected=file.files?.[0];
      if(!selected)return;
      if(!selected.type.startsWith('image/'))return;
      memoryFile=selected;
      if(memoryObjectUrl)URL.revokeObjectURL(memoryObjectUrl);
      memoryObjectUrl=URL.createObjectURL(selected);
      const image=new Image();
      image.onload=()=>{memoryImage=image;drawMemoryCard();};
      image.onerror=()=>{memoryImage=null;drawMemoryCard();};
      image.src=memoryObjectUrl;
    });
    [name,district,village].forEach(input=>input.addEventListener('input',drawMemoryCard));
    return fields;
  }
  function makeMemoryDialog() {
    if(memoryDialog)return memoryDialog;
    memoryDialog=make('dialog','experience-dialog memory-dialog');
    memoryDialog.id='hubaishMemoryDialog';
    const panel=make('section','experience-dialog-panel memory-dialog-panel');
    const close=make('button','experience-dialog-close','×');close.type='button';close.setAttribute('aria-label',t('close'));
    close.addEventListener('click',()=>closeDialog(memoryDialog));
    const title=make('h2','',t('memoryTitle'));title.id='hubaishMemoryTitle';
    const intro=make('p','experience-dialog-intro',t('memoryIntro'));intro.id='hubaishMemoryIntro';
    panel.append(close,title,intro,memoryFields());
    memoryCanvas=document.createElement('canvas');memoryCanvas.className='memory-preview';memoryCanvas.setAttribute('aria-label',t('memoryTitle'));
    panel.append(memoryCanvas);
    const note=make('p','experience-dialog-intro',t('cardHint'));panel.append(note);
    const actions=make('div','experience-dialog-actions');
    const save=make('button','experience-primary',t('cardSave'));save.type='button';save.id='hubaishMemorySave';save.addEventListener('click',saveMemoryCard);
    const share=make('button','experience-secondary',t('cardShare'));share.type='button';share.id='hubaishMemoryShare';share.addEventListener('click',shareMemoryCard);
    const review=make('button','experience-secondary memory-review-button',t('sendReview'));review.type='button';review.id='hubaishMemoryReview';review.addEventListener('click',sendMemoryForReview);
    actions.append(save,share,review);
    const status=make('p','experience-status');status.id='hubaishMemoryStatus';status.setAttribute('role','status');
    panel.append(actions,status);
    memoryDialog.append(panel);
    memoryDialog.addEventListener('click',event=>{if(event.target===memoryDialog)closeDialog(memoryDialog);});
    document.body.append(memoryDialog);
    drawMemoryCard();
    return memoryDialog;
  }
  function openMemory() {
    makeMemoryDialog();drawMemoryCard();openDialog(memoryDialog);
  }
  function requiredMemory() {
    return Boolean(memoryFile && $('[data-memory-field="name"]',memoryDialog)?.value.trim() &&
      $('[data-memory-field="district"]',memoryDialog)?.value &&
      $('[data-memory-field="village"]',memoryDialog)?.value.trim());
  }
  async function memoryBlob() {
    if(!memoryCanvas)return null;
    return new Promise(resolve=>memoryCanvas.toBlob(resolve,'image/png'));
  }
  async function saveMemoryCard() {
    if(!requiredMemory()){const status=$('#hubaishMemoryStatus');if(status)status.textContent=t('photoRequired');return;}
    const blob=await memoryBlob();if(!blob)return;
    const url=URL.createObjectURL(blob);
    const anchor=make('a');anchor.href=url;anchor.download='hubaish-memory-card.png';
    document.body.append(anchor);anchor.click();anchor.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),30000);
    const status=$('#hubaishMemoryStatus');if(status)status.textContent=t('cardSaved');
  }
  async function shareMemoryCard() {
    if(!requiredMemory()){const status=$('#hubaishMemoryStatus');if(status)status.textContent=t('photoRequired');return;}
    const blob=await memoryBlob();if(!blob)return;
    const file=new File([blob],'hubaish-memory-card.png',{type:'image/png'});
    try {
      if(navigator.share&&navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:t('memoryTitle'),text:t('motto')});
      else await saveMemoryCard();
    } catch(error) {
      if(error?.name!=='AbortError')await saveMemoryCard();
    }
  }
  function sendMemoryForReview() {
    if(!requiredMemory()){const status=$('#hubaishMemoryStatus');if(status)status.textContent=t('photoRequired');return;}
    const form=$('#photoContributionForm');
    if(!form){const status=$('#hubaishMemoryStatus');if(status)status.textContent='نموذج مراجعة الصور غير متاح حالياً.';return;}
    const trigger=make('button');trigger.type='button';trigger.dataset.contributionOpen='photo';document.body.append(trigger);trigger.click();trigger.remove();
    const name=$('[data-memory-field="name"]',memoryDialog).value.trim();
    const district=$('[data-memory-field="district"]',memoryDialog).value;
    const village=$('[data-memory-field="village"]',memoryDialog).value.trim();
    const location='عزلة '+district+' - قرية '+village+'، حُبيش';
    form.elements.namedItem('mediaType').value='photo';
    form.elements.namedItem('name').value=name;
    form.elements.namedItem('title').value='صورة من حُبيش — '+village;
    form.elements.namedItem('landmarkName').value='قرية '+village;
    form.elements.namedItem('location').value=location;
    form.elements.namedItem('body').value='صورة من '+location+'. عبارة البطاقة: '+t('motto');
    form.elements.namedItem('source').value='أُرسلت عبر استوديو إطار الذكرى. يقر المرسل بأنه المصور أو يملك إذناً صريحاً بالنشر.';
    const attachment=form.elements.namedItem('attachment');
    try {
      const transfer=new DataTransfer();transfer.items.add(memoryFile);attachment.files=transfer.files;
      attachment.dispatchEvent(new Event('change',{bubbles:true}));
    } catch {}
    const consent=form.elements.namedItem('publishConsent');if(consent)consent.checked=false;
    const status=form.querySelector('p[aria-live="polite"]');if(status)status.textContent='راجع بيانات الصورة، وأكد امتلاك حق النشر أو إذن صاحب الصورة قبل الإرسال للمراجعة.';
    closeDialog(memoryDialog);
    window.setTimeout(()=>form.scrollIntoView({behavior:'smooth',block:'center'}),220);
    const memoryStatus=$('#hubaishMemoryStatus');if(memoryStatus)memoryStatus.textContent=t('reviewReady');
  }

  function bindHaptics() {
    document.addEventListener('pointerdown',event=>{
      if(!event.target.closest('.experience-portal,.hubaish-now-tab,.experience-primary,.experience-secondary,.quick-qr-open,.memory-review-button'))return;
      if(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        try{navigator.vibrate?.(8);}catch{}
      }
    },{passive:true});
  }
  function bindHeader() {
    const actions=$('.app-header-actions');
    if(!actions||$('#hubaishQuickQrButton'))return;
    const button=make('button','icon-pill app-header-control quick-qr-open');
    button.id='hubaishQuickQrButton';button.type='button';button.setAttribute('aria-label',t('qr'));button.title=t('qr');
    button.append(svgIcon('qr'));button.addEventListener('click',openQr);
    const notifications=$('#updatesCenter',actions);
    actions.insertBefore(button,notifications||actions.firstChild);
  }
  function buildServicesCollections() {
    const view=$('#view-services');
    if(!view||view.dataset.experienceCollections==='true')return;
    const panels=make('section','experience-service-collections');
    panels.append(make('h2','',t('communityTitle')));
    const targets=['.community-bulletins','.community-activity','#communityLostHub'];
    targets.forEach(selector=>{
      const node=$(selector,view.parentElement||document);
      if(node&&node.parentElement!==panels)panels.append(node);
    });
    if(panels.children.length>1)view.append(panels);
    view.dataset.experienceCollections='true';
  }
  function init() {
    buildHome();
    buildServicesCollections();
    bindHeader();
    bindHaptics();
    updateLabels();
    document.addEventListener('hubaish:languagechange',updateLabels);
    const languageObserver=new MutationObserver(()=>updateLabels());
    languageObserver.observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});
    window.addEventListener('resize',()=>{$$('.experience-portal').forEach(node=>node.style.setProperty('--portal-index',String($$('.experience-portal').indexOf(node))));},{passive:true});
    window.HubaishExperienceUpgrades=Object.freeze({openQr,openMemory,updateLabels});
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();