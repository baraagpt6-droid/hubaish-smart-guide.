(function attachHubaishHudHud(root) {
  'use strict';

  const LANGS = Object.freeze({ ar: 'AR', en: 'EN', tr: 'TR', fr: 'FR' });
  const LANGUAGE_TAGS = Object.freeze({ AR: 'ar-YE', EN: 'en-US', TR: 'tr-TR', FR: 'fr-FR' });
  const STORAGE = Object.freeze({
    name: 'hubaish-hudhud-name-v1',
    welcomeAudioEnabled: 'hubaishWelcomeAudioEnabled',
    readAloud: 'hubaish-hudhud-read-aloud-v1',
    quiet: 'hbQuiet9',
    motion: 'hubaish-hudhud-motion-v1'
  });

  const TIPS = Object.freeze({
    market: {
      AR: 'ابحث عن منتج أو محل أو قرية. جرّب العسل أو البن.',
      EN: 'Search by product, shop or village. Try honey or coffee.',
      TR: 'Ürün, mağaza veya köy adıyla arayın. Bal ya da kahveyi deneyin.',
      FR: 'Recherchez un produit, un commerce ou un village. Essayez le miel ou le café.'
    },
    shops: {
      AR: 'اكتب اسم المحل أو القرية، ثم افتح بطاقة المكان.',
      EN: 'Enter a shop or village name, then open its place card.',
      TR: 'Mağaza veya köy adını yazın, ardından yer kartını açın.',
      FR: 'Saisissez le nom du commerce ou du village, puis ouvrez sa fiche.'
    },
    families: {
      AR: 'افتح بطاقة المنتج لمعرفة تفاصيل المشروع المنزلي.',
      EN: 'Open a product card to read about the home business.',
      TR: 'Ev üretimi hakkında bilgi almak için ürün kartını açın.',
      FR: 'Ouvrez une fiche produit pour découvrir l’activité familiale.'
    },
    jobs: {
      AR: 'ابحث باسم المهنة واقرأ شروط فرصة العمل.',
      EN: 'Search by occupation and read the job requirements.',
      TR: 'Mesleğe göre arayın ve iş şartlarını okuyun.',
      FR: 'Recherchez un métier et consultez les conditions de l’offre.'
    },
    artisan: {
      AR: 'اختر الحرفة وتأكد من نطاق الخدمة قبل التواصل.',
      EN: 'Choose a trade and check its service area before contacting the provider.',
      TR: 'Bir zanaat seçin ve iletişimden önce hizmet alanını kontrol edin.',
      FR: 'Choisissez un métier et vérifiez la zone desservie avant de contacter.'
    },
    driver: {
      AR: 'راجع خط الرحلة ونقطة الانطلاق قبل التنسيق.',
      EN: 'Check the route and departure point before arranging a trip.',
      TR: 'Yolculuk ayarlamadan önce güzergâhı ve kalkış noktasını kontrol edin.',
      FR: 'Vérifiez l’itinéraire et le point de départ avant le trajet.'
    },
    exchange: {
      AR: 'تحقق من وقت آخر تحديث للسعر قبل الاعتماد عليه.',
      EN: 'Check when the rate was last updated before relying on it.',
      TR: 'Kuru kullanmadan önce son güncelleme zamanını kontrol edin.',
      FR: 'Vérifiez la date de mise à jour du taux avant de l’utiliser.'
    },
    health: {
      AR: 'ابحث باسم المستشفى أو الصيدلية أو المنطقة.',
      EN: 'Search by hospital, pharmacy or area name.',
      TR: 'Hastane, eczane veya bölge adına göre arayın.',
      FR: 'Recherchez par nom d’hôpital, de pharmacie ou de zone.'
    },
    education: {
      AR: 'ابحث باسم المدرسة أو المنطقة لعرض البيانات المتاحة.',
      EN: 'Search by school or area to view the available records.',
      TR: 'Mevcut kayıtları görmek için okul veya bölge adına göre arayın.',
      FR: 'Recherchez une école ou une zone pour voir les informations disponibles.'
    },
    lost: {
      AR: 'اختر نوع البلاغ ولا تكتب أرقاماً أو بيانات شخصية في الوصف.',
      EN: 'Choose a report type. Do not include private numbers or personal data.',
      TR: 'Bildirim türünü seçin. Açıklamaya özel numara veya kişisel bilgi yazmayın.',
      FR: 'Choisissez un type de signalement. N’ajoutez aucune donnée personnelle.'
    },
    uzal: {
      AR: 'اختر العزلة من القائمة أو اكتب اسمها في خانة البحث.',
      EN: 'Choose a sub-district or enter its name in the search field.',
      TR: 'Listeden bir bucak seçin veya adını arama alanına yazın.',
      FR: 'Choisissez un sous-district ou saisissez son nom dans la recherche.'
    },
    districts: {
      AR: 'اختر العزلة لعرض السجلات المرتبطة بها. الأسماء مرجعية وتحتاج اعتماداً رسمياً.',
      EN: 'Choose a sub-district to view related records. The reference names still need official confirmation.',
      TR: 'İlgili kayıtları görmek için bucak seçin. Referans adları resmî onay bekliyor.',
      FR: 'Choisissez un sous-district. Les noms de référence doivent encore être confirmés officiellement.'
    },
    places: {
      AR: 'اكتب اسم الحصن أو المعلم لعرض البطاقة والمعلومات المتاحة.',
      EN: 'Enter a fort or landmark name to view its card and available information.',
      TR: 'Kartı ve mevcut bilgileri görmek için kale veya tarihî yer adını yazın.',
      FR: 'Saisissez le nom d’un fort ou d’un site pour afficher sa fiche.'
    },
    library: {
      AR: 'ابحث بكلمة من عنوان المادة، ثم افتح السجل لقراءة التفاصيل والمراجع.',
      EN: 'Search for a word in the title, then open a record to read its details and references.',
      TR: 'Başlıktaki bir kelimeyle arayın; ayrıntılar ve kaynaklar için kaydı açın.',
      FR: 'Recherchez un mot du titre, puis ouvrez la notice pour consulter les détails et les sources.'
    },
    history: {
      AR: 'اختر محطة تاريخية أو ابحث بكلمة من عنوانها.',
      EN: 'Choose a historical entry or search for a word in its title.',
      TR: 'Bir tarihî kayıt seçin veya başlığından bir kelime arayın.',
      FR: 'Choisissez une étape historique ou recherchez un mot de son titre.'
    },
    map: {
      AR: 'كبّر الخريطة بإصبعين، واضغط على العلامة لعرض معلومات المكان.',
      EN: 'Pinch to zoom, then tap a marker to view place information.',
      TR: 'Haritayı iki parmakla yakınlaştırın ve yer bilgisi için işarete dokunun.',
      FR: 'Pincez pour zoomer, puis touchez un repère pour voir le lieu.'
    },
    atlas: {
      AR: 'راجع الإحصاءات والمراجع، وانتبه إلى الملاحظات التي تشير إلى بيانات قيد التحقق.',
      EN: 'Review the statistics and references. Check notes that mark data as unverified.',
      TR: 'İstatistikleri ve kaynakları inceleyin. Doğrulanmamış veri notlarına dikkat edin.',
      FR: 'Consultez les statistiques et les références. Vérifiez les mentions de données non confirmées.'
    },
    requests: {
      AR: 'افتح الطلب لقراءة التفاصيل والحالة قبل اتخاذ أي إجراء.',
      EN: 'Open a request to read its details and status before taking action.',
      TR: 'İşlem yapmadan önce ayrıntıları ve durumu görmek için talebi açın.',
      FR: 'Ouvrez une demande pour lire ses détails et son statut avant d’agir.'
    },
    home: {
      AR: 'ابحث في الدليل أو اختر أحد الأقسام. استخدم وسوم البحث لتجربة أمثلة جاهزة.',
      EN: 'Search the guide or choose a section. Use the search chips to try an example.',
      TR: 'Rehberde arayın veya bir bölüm seçin. Hazır örnekler için arama etiketlerini kullanın.',
      FR: 'Recherchez dans le guide ou choisissez une rubrique. Utilisez les suggestions pour essayer un exemple.'
    },
    heritage: {
      AR: 'اختر المكتبة أو التاريخ أو المعالم أو العزل لفتح المسار المطلوب.',
      EN: 'Choose the library, history, landmarks or sub-districts to open that section.',
      TR: 'İlgili bölümü açmak için kütüphane, tarih, yerler veya bucakları seçin.',
      FR: 'Choisissez la bibliothèque, l’histoire, les sites ou les sous-districts.'
    },
    services: {
      AR: 'ابحث باسم الخدمة أو المهنة، ثم راجع المصدر وبيانات التواصل المنشورة.',
      EN: 'Search by service or occupation, then review the listed source and contact details.',
      TR: 'Hizmet veya mesleğe göre arayın; kaynak ve yayımlanan iletişim bilgilerini inceleyin.',
      FR: 'Recherchez un service ou un métier, puis consultez la source et les coordonnées publiées.'
    },
    more: {
      AR: 'تجد هنا الاختبار والمراجع والمساهمات. افتح كل بطاقة لعرض تفاصيلها.',
      EN: 'The quiz, references and contributions are here. Open a card to view its details.',
      TR: 'Bilgi testi, kaynaklar ve katkılar burada. Ayrıntılar için bir kartı açın.',
      FR: 'Le quiz, les références et les contributions se trouvent ici. Ouvrez une carte pour les détails.'
    }
  });

  const SECTION_LABELS = Object.freeze({
    home: { AR: 'الرئيسية', EN: 'Home', TR: 'Ana sayfa', FR: 'Accueil' },
    heritage: { AR: 'التراث والعزل', EN: 'Heritage', TR: 'Miras', FR: 'Patrimoine' },
    market: { AR: 'سوق حبيش', EN: 'Hubaish market', TR: 'Hubaish pazarı', FR: 'Marché de Hubaish' },
    shops: { AR: 'المحلات', EN: 'Shops', TR: 'Mağazalar', FR: 'Commerces' },
    families: { AR: 'الأسر المنتجة', EN: 'Home businesses', TR: 'Ev üretimi', FR: 'Activités familiales' },
    jobs: { AR: 'الوظائف', EN: 'Jobs', TR: 'İşler', FR: 'Emplois' },
    artisan: { AR: 'الحرفيون', EN: 'Trades', TR: 'Zanaatlar', FR: 'Artisans' },
    driver: { AR: 'النقل', EN: 'Transport', TR: 'Ulaşım', FR: 'Transport' },
    exchange: { AR: 'الصرافة', EN: 'Exchange', TR: 'Döviz', FR: 'Change' },
    health: { AR: 'الصحة', EN: 'Health', TR: 'Sağlık', FR: 'Santé' },
    education: { AR: 'التعليم', EN: 'Education', TR: 'Eğitim', FR: 'Éducation' },
    lost: { AR: 'المفقودات', EN: 'Lost and found', TR: 'Kayıp eşya', FR: 'Objets perdus' },
    uzal: { AR: 'العزل', EN: 'Sub-districts', TR: 'Bucaklar', FR: 'Sous-districts' },
    districts: { AR: 'العزل والقرى', EN: 'Sub-districts and villages', TR: 'Bucaklar ve köyler', FR: 'Sous-districts et villages' },
    places: { AR: 'المعالم', EN: 'Landmarks', TR: 'Tarihî yerler', FR: 'Sites' },
    library: { AR: 'المكتبة الرقمية', EN: 'Digital library', TR: 'Dijital kütüphane', FR: 'Bibliothèque numérique' },
    history: { AR: 'التاريخ', EN: 'History', TR: 'Tarih', FR: 'Histoire' },
    map: { AR: 'الخريطة', EN: 'Map', TR: 'Harita', FR: 'Carte' },
    atlas: { AR: 'ملف المديرية', EN: 'District profile', TR: 'İlçe profili', FR: 'Profil du district' },
    requests: { AR: 'الطلبات', EN: 'Requests', TR: 'Talepler', FR: 'Demandes' },
    services: { AR: 'الخدمات', EN: 'Services', TR: 'Hizmetler', FR: 'Services' },
    more: { AR: 'المزيد', EN: 'More', TR: 'Diğer', FR: 'Plus' }
  });

  const DAILY_STORIES = Object.freeze([
    Object.freeze({
      question: {
        AR: 'لو قرأت «أحاظة» في كتاب قديم، فأيّ اسم آخر تبحث عنه؟',
        EN: 'If an old book uses “Ahaza”, which other name should you search for?',
        TR: 'Eski bir kitapta “Ahaza” yazıyorsa hangi diğer adı aramalısınız?',
        FR: 'Si un ancien livre mentionne « Ahaza », quel autre nom devez-vous rechercher ?'
      },
      answers: [
        { AR: 'وحاظة', EN: 'Wuhaza', TR: 'Wuhaza', FR: 'Wuhaza' },
        { AR: 'السحول', EN: 'Al-Suhul', TR: 'Al-Suhul', FR: 'Al-Suhul' }
      ],
      correct: 0,
      explanation: {
        AR: 'أحاظة ووحاظة اسمان للموضع نفسه في حبيش. جرّب البحث بالاسمين عند قراءة كتب التاريخ.',
        EN: 'Ahaza and Wuhaza are two names used for the same place in Hubaish. Search for both spellings when reading historical works.',
        TR: 'Ahaza ve Wuhaza, Hubaish’te aynı yer için kullanılan iki addır. Tarihî eserlerde iki yazımı da arayın.',
        FR: 'Ahaza et Wuhaza sont deux noms du même lieu à Hubaish. Recherchez les deux formes dans les ouvrages historiques.'
      },
      sourceLabel: {
        AR: 'دراسة عن الإمام العمراني، ص ٢٦، هامش ٦',
        EN: 'Study about Imam al-Umrani, p. 26, footnote 6',
        TR: 'İmam el-Umrani hakkında çalışma, s. 26, dipnot 6',
        FR: 'Étude sur l’imam al-Umrani, p. 26, note 6'
      },
      sourceUrl: 'https://journals.iu.edu.sa/ESS/File/DownloadJournalByFileIdAndFileType?fileId=35054&fileType=publicationFile#page=26'
    }),
    Object.freeze({
      question: {
        AR: 'ما الذي نُحت في الصخر الأسود عند قلعة خُديد؟',
        EN: 'What was carved into the black rock at Khudayd Castle?',
        TR: 'Khudayd Kalesi’ndeki siyah kayaya ne oyulmuştu?',
        FR: 'Qu’avait-on creusé dans la roche noire du château de Khudayd ?'
      },
      answers: [
        { AR: 'سوق', EN: 'A market', TR: 'Bir pazar', FR: 'Un marché' },
        { AR: 'خزّان ماء', EN: 'A water cistern', TR: 'Bir su sarnıcı', FR: 'Une citerne d’eau' }
      ],
      correct: 1,
      explanation: {
        AR: 'وصف الهمداني خزّانًا محفورًا في الصخر وسمّاه كريفًا. تخيّل كيف جمع الناس الماء فوق الجبل.',
        EN: 'Al-Hamdani described a reservoir carved into the rock and called it a karif. The account relates to collecting water on the mountain.',
        TR: 'El-Hemdani, kayaya oyulmuş ve “kerif” olarak adlandırılmış bir su haznesini anlatır.',
        FR: 'Al-Hamdani décrit une citerne creusée dans la roche et appelée « karif ».'
      },
      sourceLabel: {
        AR: 'الحجري، مجموع بلدان اليمن وقبائلها، نقلاً عن الهمداني',
        EN: 'Al-Hajri, Majmu‘ Buldan al-Yaman wa-Qabailiha, citing al-Hamdani',
        TR: 'El-Haceri, Mecmu‘ Buldan el-Yemen ve Kaba’iliha; el-Hemdani’den aktarım',
        FR: 'Al-Hajri, Majmu‘ Buldan al-Yaman wa-Qabailiha, citant al-Hamdani'
      },
      sourceUrl: 'https://www.jezaidia.com/storage/pdf/2022/07/مجموع%20بلدان%20اليمن%20وقبائلها%20للحجري-1658418711.pdf#page=51'
    }),
    Object.freeze({
      question: {
        AR: 'أيّ كتاب يذكر بناء مصنعة وحاظة؟',
        EN: 'Which book mentions the construction of Musnaat Wuhaza?',
        TR: 'Musnaat Wuhaza’nın inşasını hangi kitap anar?',
        FR: 'Quel livre mentionne la construction de Musnaat Wuhaza ?'
      },
      answers: [
        { AR: 'الإكليل', EN: 'Al-Iklil', TR: 'Al-Iklil', FR: 'Al-Iklil' },
        { AR: 'المقدمة', EN: 'Al-Muqaddimah', TR: 'Al-Muqaddimah', FR: 'Al-Muqaddimah' }
      ],
      correct: 0,
      explanation: {
        AR: 'ورد خبر بناء مصنعة وحاظة في الجزء الثاني من الإكليل للهمداني. والمصنعة هنا بناء حصين.',
        EN: 'The account of Musnaat Wuhaza appears in volume two of al-Iklil by al-Hamdani. Here, “musnaat” refers to a fortified structure.',
        TR: 'Musnaat Wuhaza’nın inşası, el-Hemdani’nin el-İklil eserinin ikinci cildinde anlatılır. Burada “musnaat” tahkim edilmiş yapıdır.',
        FR: 'Le récit de la construction de Musnaat Wuhaza figure dans le deuxième volume d’al-Iklil d’al-Hamdani. « Musnaat » désigne ici un ouvrage fortifié.'
      },
      sourceLabel: {
        AR: 'ذو رعين، حبيش، نقلاً عن الإكليل',
        EN: 'Dhu Rayn, Hubaish, citing al-Iklil',
        TR: 'Zu Rayn, Hubaish; el-İklil’den aktarım',
        FR: 'Dhu Rayn, Hubaish, citant al-Iklil'
      },
      sourceUrl: 'https://www.thu-raein.com/index.php/ar/makhaleef-ar/hubaish-district-ar?id=17&view=category'
    })
  ]);

  function normalizeLanguage(value) {
    const short = String(value || 'ar').toLowerCase().split('-')[0];
    return LANGS[short] || 'AR';
  }

  function normalizeText(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function yemenDateParts(date) {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Aden',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(date instanceof Date ? date : new Date(date || Date.now()));
    const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
    return { year: Number(values.year), month: Number(values.month), day: Number(values.day) };
  }

  function dailyStoryIndex(date) {
    const parts = yemenDateParts(date || new Date());
    const epochDay = Math.floor(Date.UTC(parts.year, parts.month - 1, parts.day) / 86400000);
    return ((epochDay % DAILY_STORIES.length) + DAILY_STORIES.length) % DAILY_STORIES.length;
  }

  function getOccasion(date) {
    const value = date instanceof Date ? date : new Date(date || Date.now());
    try {
      const hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
        timeZone: 'Asia/Aden',
        month: 'numeric',
        day: 'numeric'
      }).formatToParts(value);
      const parts = Object.fromEntries(hijri.map(part => [part.type, Number(part.value)]));
      if (parts.month === 10 && parts.day >= 1 && parts.day <= 3) return 'fitr';
      if (parts.month === 12 && parts.day >= 10 && parts.day <= 13) return 'adha';
      if (parts.month === 9) return 'ramadan';
    } catch {}

    const weekday = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Aden',
      weekday: 'short'
    }).format(value);
    return weekday === 'Fri' ? 'friday' : null;
  }

  function cleanName(value) {
    return String(value || '').trim().split(/\s+/)[0]
      .replace(/[^\p{L}\p{M}'’-]/gu, '')
      .slice(0, 22);
  }

  function getWelcomeGreeting(date, language, name) {
    const lang = normalizeLanguage(language);
    const person = cleanName(name);
    const greetings = {
      AR: {
        normal: 'مرحباً بك في دليل حبيش الذكي.',
        friday: 'جمعة مباركة. نسأل الله لك يوماً طيباً وأوقاتاً عامرة بالخير في حبيش.',
        ramadan: 'رمضان مبارك. تقبّل الله صيامكم وقيامكم.',
        fitr: 'عيد فطر مبارك. كل عام وأنتم بخير.',
        adha: 'عيد أضحى مبارك. تقبّل الله منا ومنكم.'
      },
      EN: {
        normal: 'Welcome to the Hubaish Smart Guide.',
        friday: 'Blessed Friday. May your day be peaceful and full of good.',
        ramadan: 'Ramadan Mubarak. May your fasting and prayers be accepted.',
        fitr: 'Eid al-Fitr Mubarak. Wishing you a blessed Eid.',
        adha: 'Eid al-Adha Mubarak. May your good deeds be accepted.'
      },
      TR: {
        normal: 'Hubaish Akıllı Rehberine hoş geldiniz.',
        friday: 'Hayırlı cumalar. Gününüz huzur ve iyilikle geçsin.',
        ramadan: 'Hayırlı Ramazanlar. Oruç ve ibadetleriniz kabul olsun.',
        fitr: 'Ramazan Bayramınız kutlu olsun.',
        adha: 'Kurban Bayramınız kutlu olsun.'
      },
      FR: {
        normal: 'Bienvenue dans le guide intelligent de Hubaish.',
        friday: 'Bon vendredi. Que votre journée soit paisible et heureuse.',
        ramadan: 'Bon ramadan. Que votre jeûne et vos prières soient acceptés.',
        fitr: 'Aïd al-Fitr Moubarak. Bonne fête à vous.',
        adha: 'Aïd al-Adha Moubarak. Que vos bonnes actions soient acceptées.'
      }
    };
    const occasion = getOccasion(date || new Date());
    let greeting = greetings[lang][occasion] || greetings[lang].normal;
    if (person) {
      if (lang === 'AR') greeting = greeting.replace(/[.!؟]$/, '') + '، ' + person + '.';
      else if (lang === 'TR') greeting = person + ', ' + greeting;
      else greeting = greeting.replace(/[.!?]$/, '') + ', ' + person + '.';
    }
    return greeting;
  }

  function getWelcomeSpeechText(date, language, name) {
    const lang = normalizeLanguage(language);
    const greeting = getWelcomeGreeting(date, lang, name);
    if (lang !== 'AR') return greeting;
    return greeting
      .replace(/^مرحباً بك في دليل حبيش الذكي/, 'مَرْحَبًا بِكَ فِي دَلِيلِ حُبَيْشْ الذَّكِيِّ')
      .replace(/حبيش/g, 'حُبَيْشْ');
  }

  function selectPreferredLocalVoice(voices, languageTag) {
    const requestedTag = String(languageTag || LANGUAGE_TAGS.AR).toLowerCase();
    const language = requestedTag.split(/[-_]/)[0];
    const candidates = (Array.isArray(voices) ? voices : []).filter(voice =>
      String(voice?.lang || '').toLowerCase().split(/[-_]/)[0] === language &&
      voice.localService !== false &&
      voice.networkConnectionRequired !== true
    );
    if (!candidates.length) return null;
    return candidates.sort((left, right) => {
      const qualityDifference = (Number(right.quality) || 0) - (Number(left.quality) || 0);
      if (qualityDifference) return qualityDifference;
      const leftTag = String(left.lang || '').toLowerCase();
      const rightTag = String(right.lang || '').toLowerCase();
      if (language === 'ar') {
        const preferredDifference = Number(rightTag === 'ar-xa') - Number(leftTag === 'ar-xa');
        if (preferredDifference) return preferredDifference;
      }
      const requestedDifference = Number(rightTag === requestedTag) - Number(leftTag === requestedTag);
      if (requestedDifference) return requestedDifference;
      const leftLatency = Number.isFinite(Number(left.latency)) ? Number(left.latency) : Number.MAX_SAFE_INTEGER;
      const rightLatency = Number.isFinite(Number(right.latency)) ? Number(right.latency) : Number.MAX_SAFE_INTEGER;
      return leftLatency - rightLatency;
    })[0] || null;
  }

  function getTip(section, language) {
    const entry = TIPS[String(section || '').toLowerCase()];
    if (!entry) return null;
    const lang = normalizeLanguage(language);
    return entry[lang] || entry.AR;
  }

  function localReply(question, language) {
    const lang = normalizeLanguage(language);
    const q = normalizeText(question);
    if (!q) return null;

    const privatePattern = /اختراق|اخترق|اهكر|سرق|كلمه المرور|كلمات المرور|بيانات خاصه|بيانات المستخدم|رقم خاص|معلومات شخصيه|ارقام المستخدم|hack|password|private data|steal|mot de passe|pirater|donnees privees|sifre|parola|kisisel veri|contrasena|datos privados/;
    if (privatePattern.test(q)) {
      return ({
        AR: 'أستطيع مساعدتك في استخدام الدليل أو الإبلاغ عن مشكلة. لا أشارك بيانات خاصة أو خطوات للإضرار بالتطبيق.',
        EN: 'I can help you use the guide or report a problem. I cannot share private data or instructions that could harm the app.',
        TR: 'Rehberi kullanmanıza veya sorun bildirmenize yardımcı olabilirim. Özel verileri ya da uygulamaya zarar verecek talimatları paylaşamam.',
        FR: 'Je peux vous aider à utiliser le guide ou à signaler un problème. Je ne partage pas de données privées ni d’instructions nuisibles.'
      })[lang];
    }

    if (/من انت|من انتم|من صاحب|من انشا|من صمم|عن التطبيق|عرفني بالتطبيق|who are you|who made|about the app|qui etes vous|qui a cree|kimsin|uygulama nedir|quien eres|quien creo/.test(q)) {
      return ({
        AR: 'أنا هدهد حبيش، دليل محلي يساعدك على استكشاف تاريخ المديرية ومعالمها وخدماتها وأسواقها. أعتمد على البيانات والمراجع المنشورة داخل التطبيق.',
        EN: 'I am the Hubaish hoopoe, a local guide to the district’s history, landmarks, services and market. I use the information and references published in this app.',
        TR: 'Ben Hubaish hüthüdüyüm. İlçenin tarihi, yerleri, hizmetleri ve pazarı hakkında uygulamada yayımlanan bilgi ve kaynaklarla yardımcı olurum.',
        FR: 'Je suis la huppe de Hubaish. Je vous guide dans l’histoire, les sites, les services et le marché à partir des informations publiées dans l’application.'
      })[lang];
    }

    if (/كم عدد عزل|كم عزله|عدد العزل|how many sub.?district|how many districts|combien de sous.?district|kac bucak|cuantos subdistritos/.test(q)) {
      return ({
        AR: 'تضم القائمة المرجعية في الدليل 22 اسماً للعزل. القائمة بانتظار اعتماد مديرية حبيش وتصويبها، ولا تمثل حدوداً إدارية مصدّقة.',
        EN: 'The guide’s reference list contains 22 sub-district names. The list is still awaiting confirmation and correction by the Hubaish district administration; it is not a certified administrative boundary record.',
        TR: 'Rehberin referans listesinde 22 bucak adı bulunur. Liste Hubaish yönetiminin onayını ve düzeltmesini beklemektedir; kesinleşmiş idari sınır kaydı değildir.',
        FR: 'La liste de référence du guide comprend 22 noms de sous-districts. Elle attend encore la validation et les corrections de l’administration de Hubaish et ne constitue pas un découpage certifié.'
      })[lang];
    }

    if (/مرحبا|هلا|السلام عليكم|hello|good morning|bonjour|merhaba|selam|hola|buenos dias/.test(q)) {
      const example = ({
        AR: 'جرّب أن تسأل عن التاريخ أو المعالم أو العزل أو المكتبة الرقمية.',
        EN: 'Try asking about history, landmarks, sub-districts or the digital library.',
        TR: 'Tarih, tarihî yerler, bucaklar veya dijital kütüphane hakkında soru sorabilirsiniz.',
        FR: 'Vous pouvez poser une question sur l’histoire, les sites, les sous-districts ou la bibliothèque numérique.'
      })[lang];
      return getWelcomeGreeting(new Date(), lang, '') + ' ' + example;
    }

    if (/بلاغ|مشكله|مشكلة|لا يعمل|ما يشتغل|اقتراح|bug|broken|problem|report an issue|signaler un probleme|sorun|hata|problema|error/.test(q)) {
      return ({
        AR: 'شكراً لتنبيهك. اذكر اسم القسم وما حدث فيه، وتجنب كتابة رقم هاتف أو أي بيانات شخصية. لن يرسل المساعد ملاحظتك تلقائياً إلى جهة خارجية.',
        EN: 'Thank you for reporting this. Name the section and describe what happened. Do not include phone numbers or personal details. The assistant does not send your note to an external service automatically.',
        TR: 'Bildiriminiz için teşekkürler. Bölümün adını ve yaşanan sorunu yazın. Telefon numarası veya kişisel bilgi eklemeyin. Notunuz otomatik olarak başka bir hizmete gönderilmez.',
        FR: 'Merci pour votre signalement. Indiquez la rubrique et décrivez le problème sans numéro de téléphone ni donnée personnelle. Votre note n’est pas envoyée automatiquement à un service externe.'
      })[lang];
    }

    const aliases = [
      ['market', ['سوق', 'عسل', 'بن', 'market', 'honey', 'coffee', 'marche', 'miel', 'cafe', 'pazar', 'kahve', 'mercado']],
      ['shops', ['محلات', 'محل', 'متجر', 'shops', 'shop', 'boutique', 'magaza', 'tienda']],
      ['families', ['اسر منتجه', 'اسر منتجة', 'مشاريع منزليه', 'home business', 'home businesses', 'ev uretimi', 'activites familiales']],
      ['jobs', ['وظائف', 'وظيفه', 'عمل', 'jobs', 'job', 'emploi', 'is ilan', 'trabajo']],
      ['artisan', ['حرفي', 'حرفيون', 'نجار', 'كهربائي', 'artisan', 'trade', 'usta', 'oficio']],
      ['driver', ['سائق', 'نقل', 'السفر', 'driver', 'transport', 'chauffeur', 'ulasim', 'viaje']],
      ['exchange', ['صرافه', 'صرافة', 'تحويلات', 'exchange', 'change', 'doviz', 'cambio']],
      ['health', ['مستشفى', 'صحه', 'صحة', 'صيدليه', 'health', 'hospital', 'pharmacy', 'pharmacie', 'hopital', 'eczane', 'saglik', 'farmacia']],
      ['education', ['مدرسه', 'مدرسة', 'مدارس', 'تعليم', 'school', 'education', 'ecole', 'okul', 'escuela']],
      ['lost', ['مفقود', 'ضائع', 'مفقودات', 'lost and found', 'lost item', 'perdu', 'kayip', 'perdido']],
      ['uzal', ['عزله', 'عزل', 'العزل', 'uzal', 'subdistrict', 'sub-district', 'bucak', 'sous-district']],
      ['districts', ['قرى', 'قريه', 'القرى', 'villages', 'pueblo', 'koyler']],
      ['places', ['حصن', 'حصون', 'معالم', 'معلم', 'fort', 'castle', 'landmark', 'lieu historique', 'kale', 'castillo']],
      ['library', ['مكتبه', 'مكتبة', 'كتاب', 'كتب', 'library', 'book', 'bibliotheque', 'kutuphane', 'biblioteca']],
      ['history', ['تاريخ', 'التاريخ', 'history', 'histoire', 'tarih', 'historia']],
      ['map', ['خريطه', 'خريطة', 'map', 'carte', 'harita', 'mapa']],
      ['atlas', ['احصاء', 'احصاءات', 'ملف المديريه', 'atlas', 'statistics', 'statistiques', 'istatistik', 'perfil del distrito']],
      ['requests', ['طلبات', 'طلب', 'requests', 'request', 'demande', 'talep', 'solicitud']],
      ['home', ['الرئيسيه', 'الرئيسية', 'home', 'accueil', 'ana sayfa', 'inicio']],
      ['heritage', ['تراث', 'heritage', 'patrimoine', 'miras', 'patrimonio']],
      ['services', ['خدمات', 'الخدمات', 'services', 'service', 'hizmet', 'servicios']],
      ['more', ['المزيد', 'more', 'plus', 'diger']]
    ];

    const entry = aliases.find(([, words]) => words.some(word => q.includes(normalizeText(word))));
    if (entry) {
      const key = entry[0];
      return (SECTION_LABELS[key]?.[lang] || SECTION_LABELS[key]?.AR) + ': ' + getTip(key, lang);
    }
    return null;
  }

  root.HubaishHudHud = Object.freeze({
    dailyStories: DAILY_STORIES,
    sectionTips: TIPS,
    dailyStoryIndex,
    getOccasion,
    getWelcomeGreeting,
    getWelcomeSpeechText,
    selectPreferredLocalVoice,
    getTip,
    localReply,
    normalizeLanguage,
    playWelcomeAudio,
    toggleWelcomeAudio,
    isWelcomeAudioEnabled,
    stopSpeech
  });

  if (typeof document === 'undefined' || !document.body) return;
  if (root.__hubaishHudHudInitialized) return;
  root.__hubaishHudHudInitialized = true;

  const doc = document;
  const $ = selector => doc.querySelector(selector);
  const byId = id => doc.getElementById(id);
  const reducedMotion = () => {
    try {
      if (root.localStorage.getItem(STORAGE.motion) === 'off') return true;
    } catch {}
    return root.HB?.motion === false ||
      Boolean(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  };
  const currentLanguage = () => normalizeLanguage(doc.documentElement.lang || 'ar');
  const currentView = () => {
    const active = $('.view-section.active');
    return active?.id?.replace(/^view-/, '') || 'home';
  };
  const textNode = (tag, className, text) => {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = String(text);
    return node;
  };
  const setStatus = (node, message) => {
    if (node) node.textContent = message;
  };

  function savedName() {
    try { return cleanName(root.localStorage.getItem(STORAGE.name)); } catch { return ''; }
  }

  function refreshWelcome() {
    const greeting = byId('welcomeGreeting');
    if (!greeting || !byId('appSplash')) return;
    greeting.textContent = getWelcomeGreeting(new Date(), currentLanguage());
  }

  function addWelcomeBird() {
    const svg = $('.welcome-visual svg');
    if (!svg || svg.querySelector('.hudhud-welcome-bird')) return;
    const ns = 'http://www.w3.org/2000/svg';
    const group = doc.createElementNS(ns, 'g');
    group.setAttribute('class', 'hudhud-welcome-bird');
    group.setAttribute('aria-hidden', 'true');
    group.setAttribute('transform', 'translate(252 52) scale(.88)');
    const paths = [
      'M-11 5 C-7 -4 2 -8 10 -2 C15 2 13 9 7 10 C3 10 0 7 2 3',
      'M0 0 C-2 -7 -7 -11 -12 -12 M2 -2 C7 -10 14 -10 18 -6',
      'M11 -2 L21 -4 M-5 7 L-14 13 M-2 6 L-10 14',
      'M-1 5 Q3 1 7 4'
    ];
    paths.forEach((data, index) => {
      const path = doc.createElementNS(ns, 'path');
      path.setAttribute('d', data);
      path.setAttribute('class', 'hudhud-bird-line hudhud-bird-line-' + index);
      group.append(path);
    });
    const eye = doc.createElementNS(ns, 'circle');
    eye.setAttribute('cx', '10');
    eye.setAttribute('cy', '-3');
    eye.setAttribute('r', '.8');
    eye.setAttribute('class', 'hudhud-bird-eye');
    group.append(eye);
    svg.append(group);
  }

  function renderDailyStory() {
    const host = byId('hudhudDailyStory');
    if (!host) return;
    const lang = currentLanguage();
    const index = host.dataset.storyIndex !== undefined && Number.isInteger(Number(host.dataset.storyIndex))
      ? Number(host.dataset.storyIndex)
      : dailyStoryIndex(new Date());
    const safeIndex = ((index % DAILY_STORIES.length) + DAILY_STORIES.length) % DAILY_STORIES.length;
    const story = DAILY_STORIES[safeIndex];
    host.replaceChildren();

    const header = textNode('div', 'hudhud-story-heading');
    header.append(
      textNode('span', 'hudhud-story-eyebrow', ({
        AR: 'حكاية الهدهد اليوم',
        EN: 'Hoopoe story of the day',
        TR: 'Günün hüthüt hikâyesi',
        FR: 'L’histoire du jour'
      })[lang]),
      textNode('span', 'hudhud-story-count', (safeIndex + 1) + ' / ' + DAILY_STORIES.length)
    );
    host.append(header);
    host.append(textNode('h4', 'hudhud-story-question', story.question[lang] || story.question.AR));

    const options = textNode('div', 'hudhud-story-options');
    story.answers.forEach((answer, answerIndex) => {
      const button = textNode('button', 'hudhud-story-option', answer[lang] || answer.AR);
      button.type = 'button';
      button.dataset.answer = String(answerIndex);
      button.addEventListener('click', () => revealStoryAnswer(host, story, safeIndex, answerIndex, lang));
      options.append(button);
    });
    host.append(options);

    const feedback = textNode('p', 'hudhud-story-feedback');
    feedback.id = 'hudhudStoryFeedback';
    feedback.setAttribute('aria-live', 'polite');
    host.append(feedback);

    const source = textNode('div', 'hudhud-story-source');
    source.append(textNode('span', 'hudhud-story-source-label', ({
      AR: 'المرجع المذكور في حزمة الهدهد 15',
      EN: 'Reference listed in Hudhud 15',
      TR: 'Hudhud 15 paketinde belirtilen kaynak',
      FR: 'Référence mentionnée dans le paquet Hudhud 15'
    })[lang]));
    const link = textNode('a', 'hudhud-story-source-link', story.sourceLabel[lang] || story.sourceLabel.AR);
    link.href = story.sourceUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    source.append(link);
    host.append(source);

    const actions = textNode('div', 'hudhud-story-actions');
    const next = textNode('button', 'btn-sm hudhud-story-next', ({
      AR: 'حكاية أخرى',
      EN: 'Another story',
      TR: 'Başka bir hikâye',
      FR: 'Une autre histoire'
    })[lang]);
    next.type = 'button';
    next.addEventListener('click', () => {
      host.dataset.storyIndex = String((safeIndex + 1) % DAILY_STORIES.length);
      renderDailyStory();
    });
    const today = textNode('button', 'btn-sm hudhud-story-today', ({
      AR: 'سؤال اليوم',
      EN: 'Today’s question',
      TR: 'Bugünün sorusu',
      FR: 'Question du jour'
    })[lang]);
    today.type = 'button';
    today.addEventListener('click', () => {
      delete host.dataset.storyIndex;
      renderDailyStory();
    });
    actions.append(next, today);
    host.append(actions);
  }

  function revealStoryAnswer(host, story, selected, answerIndex, lang) {
    const buttons = host.querySelectorAll('.hudhud-story-option');
    buttons.forEach(button => {
      const choice = Number(button.dataset.answer);
      button.disabled = true;
      if (choice === story.correct) button.classList.add('is-correct');
      if (choice === answerIndex && choice !== story.correct) button.classList.add('is-wrong');
    });
    const feedback = byId('hudhudStoryFeedback');
    const correct = answerIndex === story.correct;
    const prefix = ({
      AR: correct ? 'أحسنت. ' : 'الإجابة الصحيحة: ' + story.answers[story.correct].AR + '. ',
      EN: correct ? 'Correct. ' : 'The correct answer is ' + story.answers[story.correct].EN + '. ',
      TR: correct ? 'Doğru. ' : 'Doğru yanıt: ' + story.answers[story.correct].TR + '. ',
      FR: correct ? 'Bonne réponse. ' : 'La bonne réponse est « ' + story.answers[story.correct].FR + ' ». '
    })[lang];
    setStatus(feedback, prefix + (story.explanation[lang] || story.explanation.AR));
  }

  function populateHelpSelect() {
    const select = byId('hudhudHelpSection');
    if (!select) return;
    select.replaceChildren();
    Object.keys(TIPS).forEach(key => {
      const option = textNode('option', '', SECTION_LABELS[key]?.[currentLanguage()] || SECTION_LABELS[key]?.AR || key);
      option.value = key;
      select.append(option);
    });
    select.dataset.ready = '1';
    select.value = currentView() in TIPS ? currentView() : 'home';
  }

  function refreshHelpPanel() {
    const select = byId('hudhudHelpSection');
    const copy = byId('hudhudHelpText');
    if (!select || !copy) return;
    const lang = currentLanguage();
    const key = select.value || 'home';
    copy.textContent = getTip(key, lang) || getTip('home', lang);
    const label = byId('hudhudAskHelp');
    if (label) label.textContent = ({
      AR: 'اسأل المساعد عن هذا القسم',
      EN: 'Ask the assistant about this section',
      TR: 'Bu bölüm hakkında asistana sorun',
      FR: 'Interroger l’assistant sur cette rubrique'
    })[lang];
  }

  function openAssistantWithQuestion(question) {
    const modal = byId('aiModal');
    if (typeof root.openModal === 'function') root.openModal('aiModal');
    else if (modal) {
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    } else {
      byId('aiFabOpen')?.click();
      return;
    }
    const input = byId('aiInput');
    if (input && question) {
      input.value = question;
      root.sendAiMessage?.();
    }
  }

  function bindHelp() {
    const toggle = byId('hudhudHelpToggle');
    const panel = byId('hudhudHelpPanel');
    if (!toggle || !panel || toggle.dataset.bound) return;
    toggle.dataset.bound = '1';
    populateHelpSelect();
    refreshHelpPanel();

    toggle.addEventListener('click', () => {
      panel.hidden = !panel.hidden;
      toggle.setAttribute('aria-expanded', String(!panel.hidden));
      if (!panel.hidden) {
        populateHelpSelect();
        const current = currentView();
        const select = byId('hudhudHelpSection');
        if (select && current in TIPS) select.value = current;
        refreshHelpPanel();
      }
    });
    byId('hudhudHelpSection')?.addEventListener('change', refreshHelpPanel);
    byId('hudhudAskHelp')?.addEventListener('click', () => {
      const key = byId('hudhudHelpSection')?.value || 'home';
      const lang = currentLanguage();
      const label = SECTION_LABELS[key]?.[lang] || SECTION_LABELS[key]?.AR || key;
      const question = lang === 'EN'
        ? 'How do I use the ' + label + ' section?'
        : lang === 'TR'
          ? label + ' bölümü nasıl kullanılır?'
          : lang === 'FR'
            ? 'Comment utiliser la rubrique ' + label + ' ?'
            : 'كيف أستخدم قسم ' + label + '؟';
      openAssistantWithQuestion(question);
    });
    byId('hudhudHintsToggle')?.addEventListener('click', () => {
      const quiet = !isQuietHints();
      try { root.localStorage.setItem(STORAGE.quiet, quiet ? '1' : '0'); } catch {}
      updateHintsState();
      if (quiet) doc.querySelectorAll('.hudhud-search-tip').forEach(node => node.remove());
    });
    byId('hudhudMotionToggle')?.addEventListener('click', () => {
      let currentOff = false;
      try { currentOff = root.localStorage.getItem(STORAGE.motion) === 'off'; } catch {}
      try { root.localStorage.setItem(STORAGE.motion, currentOff ? 'on' : 'off'); } catch {}
      updateMotionState();
      clearFlight();
    });
  }

  function updateHintsState() {
    const button = byId('hudhudHintsToggle');
    if (!button) return;
    const quiet = isQuietHints();
    const lang = currentLanguage();
    button.textContent = quiet
      ? ({ AR: 'تفعيل التلميحات التلقائية', EN: 'Enable automatic tips', TR: 'Otomatik ipuçlarını aç', FR: 'Activer les conseils auto' })[lang]
      : ({ AR: 'إيقاف التلميحات التلقائية', EN: 'Pause automatic tips', TR: 'Otomatik ipuçlarını durdur', FR: 'Désactiver les conseils auto' })[lang];
    button.setAttribute('aria-pressed', String(quiet));
  }

  function updateMotionState() {
    let off = false;
    try { off = root.localStorage.getItem(STORAGE.motion) === 'off'; } catch {}
    doc.documentElement.dataset.hudhudMotion = off ? 'off' : 'on';
    const button = byId('hudhudMotionToggle');
    if (button) {
      const lang = currentLanguage();
      button.textContent = off
        ? ({ AR: 'تفعيل حركة الهدهد', EN: 'Enable hoopoe motion', TR: 'Hüthüt hareketini aç', FR: 'Activer le mouvement' })[lang]
        : ({ AR: 'تقليل حركة الهدهد', EN: 'Reduce hoopoe motion', TR: 'Hüthüt hareketini azalt', FR: 'Réduire le mouvement' })[lang];
      button.setAttribute('aria-pressed', String(off));
    }
  }

  function addSectionHelpButtons() {
    const entries = [
      ['#view-home .hero-title', 'home'],
      ['#view-heritage .life-hub-heading h2', 'heritage'],
      ['#view-market .life-hub-heading h2', 'market'],
      ['#view-services .life-hub-heading h2', 'services'],
      ['#view-more > .section-header .section-title', 'more'],
      ['#view-history > .section-header .section-title', 'history'],
      ['#view-places > .section-header .section-title', 'places'],
      ['#view-uzal > .section-header .section-title', 'uzal']
    ];
    entries.forEach(([selector, key]) => {
      const heading = $(selector);
      if (!heading || heading.querySelector('.hudhud-section-help')) return;
      const button = textNode('button', 'hudhud-section-help', '?');
      button.type = 'button';
      button.setAttribute('aria-label', ({
        AR: 'إرشادات قسم ' + (SECTION_LABELS[key]?.AR || key),
        EN: 'Help for ' + (SECTION_LABELS[key]?.EN || key),
        TR: (SECTION_LABELS[key]?.TR || key) + ' yardımı',
        FR: 'Aide : ' + (SECTION_LABELS[key]?.FR || key)
      })[currentLanguage()]);
      button.title = getTip(key, currentLanguage());
      button.addEventListener('click', () => {
        const existing = heading.parentElement?.querySelector('.hudhud-heading-hint');
        if (existing) {
          existing.remove();
          return;
        }
        heading.parentElement?.querySelectorAll('.hudhud-heading-hint').forEach(node => node.remove());
        const hint = textNode('aside', 'hudhud-heading-hint', getTip(key, currentLanguage()));
        hint.setAttribute('role', 'note');
        const ask = textNode('button', 'btn-sm', ({
          AR: 'اسأل الهدهد',
          EN: 'Ask the hoopoe',
          TR: 'Hüthüde sor',
          FR: 'Demander à la huppe'
        })[currentLanguage()]);
        ask.type = 'button';
        ask.addEventListener('click', () => openAssistantWithQuestion(getTip(key, currentLanguage())));
        hint.append(ask);
        heading.insertAdjacentElement('afterend', hint);
      });
      heading.append(button);
    });
  }

  function bindSearchHints() {
    const records = [
      ['globalSearchInput', 'globalSearchResults', 'home'],
      ['marketSearchInput', 'marketDirectory', 'market'],
      ['placeSearchInput', 'placesList', 'places'],
      ['histSearchInput', 'historyList', 'history'],
      ['uzalSearchInput', 'uzalList', 'uzal'],
      ['librarySearchInput', 'libraryRecords', 'library']
    ];
    records.forEach(([inputId, resultId, key]) => {
      const input = byId(inputId);
      if (!input || input.dataset.hudhudBound) return;
      input.dataset.hudhudBound = '1';
      let timer = 0;
      const update = () => {
        root.clearTimeout(timer);
        timer = root.setTimeout(() => {
          const old = byId('hudhud-search-tip-' + inputId);
          const result = byId(resultId);
          const query = input.value.trim();
          const empty = result && result.querySelector('.empty-state, .library-empty, [data-empty-state]');
          if (old) old.remove();
          if (!query || query.length < 2 || !empty || isQuietHints()) return;
          const tip = textNode('div', 'hudhud-search-tip', getTip(key, currentLanguage()));
          tip.id = 'hudhud-search-tip-' + inputId;
          tip.setAttribute('role', 'status');
          const ask = textNode('button', '', ({
            AR: 'اسأل الهدهد',
            EN: 'Ask the hoopoe',
            TR: 'Hüthüde sor',
            FR: 'Demander à la huppe'
          })[currentLanguage()]);
          ask.type = 'button';
          ask.addEventListener('click', () => openAssistantWithQuestion(getTip(key, currentLanguage())));
          tip.append(ask);
          input.closest('.search-box, .library-reader-controls, .market-directory-controls')?.insertAdjacentElement('afterend', tip);
        }, 450);
      };
      input.addEventListener('input', update);
      input.addEventListener('focus', update);
    });
  }

  function isQuietHints() {
    try { return root.localStorage.getItem(STORAGE.quiet) === '1'; } catch { return false; }
  }

  function addAssistantAnswer(question, answer) {
    const log = byId('aiChatLog');
    if (!log) return;
    const user = textNode('div', 'chat-msg user', question);
    user.dir = 'auto';
    const assistant = textNode('div', 'chat-msg assistant', answer);
    assistant.dir = 'auto';
    log.append(user, assistant);
    log.scrollTop = log.scrollHeight;
    attachSpeakButton(assistant);
    if (readAloud) speakText(answer, null);
  }

  function wrapLocalAssistant() {
    const original = root.localAssistantAnswer;
    if (typeof original !== 'function' || original.__hudhudWrapped) return;
    const wrapped = function hudhudLocalAssistant(question) {
      const enhanced = localReply(question, currentLanguage());
      if (enhanced) return enhanced;
      return original.call(this, question);
    };
    wrapped.__hudhudWrapped = true;
    wrapped.__hudhudOriginal = original;
    root.localAssistantAnswer = wrapped;
  }

  let activeUtterance = null;
  let activeSpeakButton = null;
  let activeGreetingAudio = null;
  let activeGreetingUrl = null;
  let activeNativeTts = false;
  let nativeSpeechToken = 0;
  let readAloud = false;

  function languageVoice(lang) {
    const synthesis = root.speechSynthesis;
    if (!synthesis || typeof synthesis.getVoices !== 'function') return null;
    const language = LANGUAGE_TAGS[lang] || LANGUAGE_TAGS.AR;
    const voices = synthesis.getVoices() || [];
    const matching = voices.filter(voice =>
      String(voice.lang || '').toLowerCase().split(/[-_]/)[0] === language.slice(0, 2)
    );
    return matching.find(voice => voice.localService && voice.lang === language) ||
      matching.find(voice => voice.localService) || null;
  }

  function stopSpeech() {
    try { root.speechSynthesis?.cancel(); } catch {}
    if (activeGreetingAudio) {
      activeGreetingAudio.pause();
      activeGreetingAudio.currentTime = 0;
      activeGreetingAudio = null;
    }
    if (activeGreetingUrl) {
      URL.revokeObjectURL(activeGreetingUrl);
      activeGreetingUrl = null;
    }
    nativeSpeechToken += 1;
    if (activeNativeTts) {
      try { Promise.resolve(nativeTtsPlugin()?.stop?.()).catch(() => {}); } catch {}
      activeNativeTts = false;
    }
    activeUtterance = null;
    if (activeSpeakButton) {
      setSpeechButtonState(activeSpeakButton, false);
      activeSpeakButton = null;
    }
  }

  function speechLabel(kind) {
    const lang = currentLanguage();
    const values = {
      listen: { AR: 'استمع', EN: 'Listen', TR: 'Dinle', FR: 'Écouter' },
      stop: { AR: 'إيقاف الصوت', EN: 'Stop audio', TR: 'Sesi durdur', FR: 'Arrêter' },
      unavailable: {
        AR: 'الصوت غير متاح. ثبّت صوتاً محلياً للغة المختارة في إعدادات الجهاز.',
        EN: 'Voice unavailable. Install a local voice for this language in device settings.',
        TR: 'Ses kullanılamıyor. Cihaz ayarlarından bu dil için yerel ses yükleyin.',
        FR: 'Voix indisponible. Installez une voix locale pour cette langue dans les réglages.'
      }
    };
    return values[kind]?.[lang] || values[kind]?.AR || '';
  }

  function setSpeechButtonState(button, playing) {
    if (!button) return;
    button.setAttribute('aria-pressed', String(Boolean(playing)));
    if (button.classList.contains('welcome-audio-toggle')) {
      const labels = {
        AR: { play: 'إعادة تشغيل صوت الترحيب', stop: 'كتم صوت الترحيب' },
        EN: { play: 'Play welcome audio', stop: 'Mute welcome audio' },
        TR: { play: 'Karşılama sesini yeniden oynat', stop: 'Karşılama sesini kapat' },
        FR: { play: 'Relancer l’accueil audio', stop: 'Couper le son d’accueil' }
      };
      button.setAttribute('aria-label', labels[currentLanguage()][playing ? 'stop' : 'play']);
      button.title = labels[currentLanguage()][playing ? 'stop' : 'play'];
      button.classList.toggle('is-speaking', Boolean(playing));
      return;
    }
    button.textContent = speechLabel(playing ? 'stop' : 'listen');
    button.classList.toggle('is-speaking', Boolean(playing));
  }

  function isWelcomeAudioEnabled() {
    try {
      return root.localStorage.getItem(STORAGE.welcomeAudioEnabled) !== 'false';
    } catch {
      return true;
    }
  }

  function bindWelcomeAudioPreference() {
    const toggle = byId('hudhudWelcomeAudioEnabled');
    if (!toggle || toggle.dataset.bound) return;
    toggle.dataset.bound = '1';
    toggle.checked = isWelcomeAudioEnabled();
    toggle.setAttribute('aria-checked', String(toggle.checked));
    toggle.addEventListener('change', () => {
      const enabled = Boolean(toggle.checked);
      try { root.localStorage.setItem(STORAGE.welcomeAudioEnabled, String(enabled)); } catch {}
      toggle.setAttribute('aria-checked', String(enabled));
      if (!enabled) stopSpeech();
    });
  }

  function nativeTtsPlugin() {
    if (!root.Capacitor?.isNativePlatform?.()) return null;
    const plugin = root.Capacitor?.Plugins?.TextToSpeech;
    return plugin && typeof plugin.speak === 'function' ? plugin : null;
  }

  async function speakNativeText(plugin, text, button) {
    const token = nativeSpeechToken;
    const lang = currentLanguage();
    const languageTag = LANGUAGE_TAGS[lang] || LANGUAGE_TAGS.AR;
    const language = languageTag.slice(0, 2).toLowerCase();
    const pause = milliseconds => new Promise(resolve => root.setTimeout(resolve, milliseconds));
    let voices = [];
    let candidates = [];

    // Capacitor registers the plugin before Android finishes its asynchronous TTS
    // initialization. Poll the voice catalogue instead of failing the first greeting.
    for (let attempt = 0; attempt < 24 && !candidates.length; attempt += 1) {
      if (token !== nativeSpeechToken) return false;
      try {
        const result = await plugin.getSupportedVoices();
        voices = Array.isArray(result?.voices) ? result.voices : [];
        candidates = voices.filter(voice =>
          String(voice.lang || '').toLowerCase().split(/[-_]/)[0] === language &&
          voice.localService !== false
        );
      } catch {}
      if (!candidates.length && attempt < 23) await pause(280);
    }

    if (token !== nativeSpeechToken) return false;
    if (!candidates.length) {
      if (button) setSpeechButtonState(button, false);
      setStatus(byId('hudhudVoiceStatus'), speechLabel('unavailable'));
      return false;
    }

    const selected = selectPreferredLocalVoice(voices, languageTag);
    if (!selected) {
      if (button) setSpeechButtonState(button, false);
      setStatus(byId('hudhudVoiceStatus'), speechLabel('unavailable'));
      return false;
    }
    const voiceIndex = voices.indexOf(selected);
    const options = {
      text: String(text || '').slice(0, 1800),
      lang: selected.lang || languageTag,
      rate: 0.90,
      pitch: 0.98,
      volume: 1,
      voice: voiceIndex,
      queueStrategy: 0
    };

    activeNativeTts = true;
    activeSpeakButton = button || null;
    if (button) setSpeechButtonState(button, true);
    setStatus(byId('hudhudVoiceStatus'), '');

    try {
      for (let attempt = 0; attempt < 20; attempt += 1) {
        if (token !== nativeSpeechToken) return false;
        try {
          await plugin.speak(options);
          if (token !== nativeSpeechToken) return true;
          activeNativeTts = false;
          if (activeSpeakButton) {
            setSpeechButtonState(activeSpeakButton, false);
            activeSpeakButton = null;
          }
          return true;
        } catch (error) {
          const message = String(error?.message || error || '');
          const initializing = /not yet initialized|not available on this device|initializ/i.test(message);
          if (!initializing || attempt === 19) throw error;
          await pause(280);
        }
      }
    } catch {
      if (token === nativeSpeechToken) {
        activeNativeTts = false;
        if (activeSpeakButton) {
          setSpeechButtonState(activeSpeakButton, false);
          activeSpeakButton = null;
        } else if (button) {
          setSpeechButtonState(button, false);
        }
        setStatus(byId('hudhudVoiceStatus'), speechLabel('unavailable'));
      }
      return false;
    }
    return false;
  }

  async function openNativeVoiceSetup() {
    const plugin = nativeTtsPlugin();
    if (!plugin || typeof plugin.openInstall !== 'function') {
      setStatus(byId('hudhudVoiceStatus'), speechLabel('unavailable'));
      return false;
    }
    try {
      await plugin.openInstall();
      setStatus(byId('hudhudVoiceStatus'), ({
        AR: 'افتح إعدادات النطق واختر محركاً وصوتاً عربياً محلياً، ثم ارجع إلى الدليل.',
        EN: 'Choose a speech engine and a local Arabic voice in Android settings, then return to the guide.',
        TR: 'Android ayarlarından bir konuşma motoru ve yerel Arapça ses seçip rehbere dönün.',
        FR: 'Choisissez un moteur vocal et une voix arabe locale dans les réglages Android, puis revenez au guide.'
      })[currentLanguage()]);
      return true;
    } catch {
      setStatus(byId('hudhudVoiceStatus'), speechLabel('unavailable'));
      return false;
    }
  }

  function speakText(text, button) {
    const nativePlugin = nativeTtsPlugin();
    if (nativePlugin) {
      if (button && activeSpeakButton === button && activeNativeTts) {
        stopSpeech();
        return true;
      }
      stopSpeech();
      return speakNativeText(nativePlugin, text, button);
    }
    const synthesis = root.speechSynthesis;
    const Utterance = root.SpeechSynthesisUtterance;
    if (!synthesis || typeof Utterance !== 'function') {
      setStatus(byId('hudhudVoiceStatus'), speechLabel('unavailable'));
      return false;
    }
    if (button && activeSpeakButton === button && activeUtterance) {
      stopSpeech();
      return true;
    }
    stopSpeech();
    const lang = currentLanguage();
    const voice = languageVoice(lang);
    if (!voice) {
      setStatus(byId('hudhudVoiceStatus'), speechLabel('unavailable'));
      return false;
    }
    const utterance = new Utterance(String(text || '').slice(0, 1800));
    utterance.lang = voice?.lang || LANGUAGE_TAGS[lang];
    if (voice) utterance.voice = voice;
    utterance.rate = 0.94;
    utterance.pitch = 1;
    activeUtterance = utterance;
    activeSpeakButton = button || null;
    if (button) setSpeechButtonState(button, true);
    utterance.onend = () => {
      if (activeUtterance !== utterance) return;
      activeUtterance = null;
      if (activeSpeakButton) {
        setSpeechButtonState(activeSpeakButton, false);
        activeSpeakButton = null;
      }
    };
    utterance.onerror = () => {
      if (activeUtterance !== utterance) return;
      activeUtterance = null;
      if (activeSpeakButton) {
        setSpeechButtonState(activeSpeakButton, false);
        activeSpeakButton = null;
      }
      setStatus(byId('hudhudVoiceStatus'), speechLabel('unavailable'));
    };
    setStatus(byId('hudhudVoiceStatus'), '');
    try {
      synthesis.resume?.();
      synthesis.speak(utterance);
      return true;
    } catch {
      setStatus(byId('hudhudVoiceStatus'), speechLabel('unavailable'));
      return false;
    }
  }

  function attachSpeakButton(message) {
    if (!message || message.dataset.hudhudVoiceBound) return;
    if (!message.classList.contains('assistant')) return;
    message.dataset.hudhudVoiceBound = '1';
    const button = textNode('button', 'hudhud-message-speak', speechLabel('listen'));
    button.type = 'button';
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', () => {
      const copy = message.cloneNode(true);
      copy.querySelectorAll('.hudhud-message-speak').forEach(node => node.remove());
      speakText(copy.textContent, button);
    });
    message.insertAdjacentElement('afterend', button);
    if (readAloud) button.click();
  }

  function refreshReadAloudButton() {
    const button = byId('hudhudReadReplies');
    if (!button) return;
    const lang = currentLanguage();
    const label = {
      AR: readAloud ? 'إيقاف القراءة التلقائية' : 'قراءة الردود صوتياً',
      EN: readAloud ? 'Stop auto reading' : 'Read replies aloud',
      TR: readAloud ? 'Otomatik okumayı durdur' : 'Yanıtları seslendir',
      FR: readAloud ? 'Arrêter la lecture auto' : 'Lire les réponses'
    };
    button.textContent = label[lang];
    button.setAttribute('aria-pressed', String(readAloud));
  }

  function bindAssistantVoice() {
    try { readAloud = root.localStorage.getItem(STORAGE.readAloud) === '1'; } catch {}
    const toggle = byId('hudhudReadReplies');
    if (toggle && !toggle.dataset.bound) {
      toggle.dataset.bound = '1';
      toggle.addEventListener('click', () => {
        readAloud = !readAloud;
        try { root.localStorage.setItem(STORAGE.readAloud, readAloud ? '1' : '0'); } catch {}
        refreshReadAloudButton();
        if (!readAloud) stopSpeech();
      });
    }
    refreshReadAloudButton();
    const log = byId('aiChatLog');
    if (log && !log.dataset.hudhudObserved) {
      log.dataset.hudhudObserved = '1';
      log.querySelectorAll('.chat-msg.assistant').forEach(attachSpeakButton);
      const observer = new MutationObserver(records => {
        records.forEach(record => record.addedNodes.forEach(node => {
          if (!(node instanceof Element)) return;
          if (node.matches('.chat-msg.assistant')) attachSpeakButton(node);
          node.querySelectorAll?.('.chat-msg.assistant').forEach(attachSpeakButton);
        }));
      });
      observer.observe(log, { childList: true, subtree: true });
    }
    byId('aiModal')?.addEventListener('transitionend', event => {
      if (event.target === event.currentTarget && event.target.getAttribute('aria-hidden') === 'true') stopSpeech();
    });
    root.addEventListener('pagehide', stopSpeech);
    root.speechSynthesis?.getVoices?.();
  }

  function openAudioDb() {
    if (!root.indexedDB) return Promise.reject(new Error('IndexedDB is unavailable'));
    return new Promise((resolve, reject) => {
      const request = root.indexedDB.open('hubaish-hudhud-offline-v1', 2);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains('greetings')) database.createObjectStore('greetings');
        if (!database.objectStoreNames.contains('welcome-audio')) database.createObjectStore('welcome-audio');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('Database open failed'));
      request.onblocked = () => reject(new Error('Database upgrade blocked'));
    });
  }

  async function storeGreetingAudio(file) {
    if (!file || !String(file.type || '').startsWith('audio/') || file.size <= 0 || file.size > 1024 * 1024) {
      throw new Error('file');
    }
    const lang = currentLanguage();
    const record = {
      blob: file.slice(0, file.size, file.type),
      text: currentWelcomeText(),
      lang,
      savedAt: Date.now()
    };
    const database = await openAudioDb();
    try {
      await new Promise((resolve, reject) => {
        const transaction = database.transaction('greetings', 'readwrite');
        transaction.objectStore('greetings').put(record, lang);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error || new Error('Save failed'));
        transaction.onabort = () => reject(transaction.error || new Error('Save aborted'));
      });
    } finally { database.close(); }
  }

  async function readGreetingAudio(lang) {
    const database = await openAudioDb();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction('greetings', 'readonly');
        const request = transaction.objectStore('greetings').get(lang);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error('Read failed'));
      });
    } finally { database.close(); }
  }

  async function deleteGreetingAudio(lang) {
    const database = await openAudioDb();
    try {
      await new Promise((resolve, reject) => {
        const transaction = database.transaction('greetings', 'readwrite');
        transaction.objectStore('greetings').delete(lang);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error || new Error('Delete failed'));
      });
    } finally { database.close(); }
  }

  function currentWelcomeText() {
    return getWelcomeSpeechText(new Date(), currentLanguage());
  }

  async function readWelcomeAudioCache(key) {
    const database = await openAudioDb();
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction('welcome-audio', 'readonly');
        const request = transaction.objectStore('welcome-audio').get(key);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error || new Error('Welcome audio cache read failed'));
      });
    } finally { database.close(); }
  }

  async function writeWelcomeAudioCache(key, record) {
    const database = await openAudioDb();
    try {
      await new Promise((resolve, reject) => {
        const transaction = database.transaction('welcome-audio', 'readwrite');
        transaction.objectStore('welcome-audio').put(record, key);
        transaction.oncomplete = resolve;
        transaction.onerror = () => reject(transaction.error || new Error('Welcome audio cache write failed'));
        transaction.onabort = () => reject(transaction.error || new Error('Welcome audio cache write aborted'));
      });
    } finally { database.close(); }
  }

  async function loadWelcomeAudioBlob(url, version) {
    const key = 'welcome:' + url + ':' + String(version || '1');
    let cached = null;
    try {
      cached = await readWelcomeAudioCache(key);
      if (cached?.blob instanceof Blob && cached.blob.size > 0 && cached.blob.size <= 350 * 1024) return cached.blob;
    } catch {}
    try {
      const response = await root.fetch(url, { method: 'GET', credentials: 'omit', cache: 'no-store' });
      if (!response.ok) throw new Error('Welcome audio HTTP ' + response.status);
      const mime = String(response.headers.get('Content-Type') || '').split(';')[0].toLowerCase();
      if (!['audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/webm'].includes(mime)) throw new Error('Unsupported welcome audio type');
      const blob = await response.blob();
      if (!blob.size || blob.size > 350 * 1024) throw new Error('Welcome audio exceeds the media limit');
      await writeWelcomeAudioCache(key, { url, version: String(version || '1'), mime, blob, savedAt: Date.now() }).catch(() => {});
      return blob;
    } catch {
      if (cached?.blob instanceof Blob && cached.blob.size > 0 && cached.blob.size <= 350 * 1024) return cached.blob;
      return null;
    }
  }

  async function playWelcomeAudio(button = null) {
    if (!isWelcomeAudioEnabled()) return false;
    if (button && activeSpeakButton === button && (activeGreetingAudio || activeNativeTts || activeUtterance)) {
      stopSpeech();
      return true;
    }
    stopSpeech();
    const live = root.HubaishLiveAppConfig;
    if (live?.refresh) {
      try {
        await Promise.race([live.refresh(), new Promise(resolve => root.setTimeout(resolve, 4000))]);
      } catch {}
    }
    const config = live?.getConfig?.() || {};
    const fallback = () => speakText(
      String(config.welcome_audio_text || 'مَرْحَباً بِكُمْ فِي دَلِيلِ حُبَيْش الذَّكِيّ').trim().slice(0, 1800),
      button
    );
    if (config.welcome_audio_enabled !== true) return fallback();
    const url = String(config.welcome_audio_url || '');
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return fallback();
    } catch { return fallback(); }
    const blob = await loadWelcomeAudioBlob(url, config.welcome_audio_version);
    if (!blob || !root.Audio || !root.URL?.createObjectURL) return fallback();
    let objectUrl = '';
    try {
      objectUrl = root.URL.createObjectURL(blob);
      const audio = new root.Audio(objectUrl);
      audio.preload = 'auto';
      audio.loop = false;
      audio.playsInline = true;
      activeGreetingAudio = audio;
      activeGreetingUrl = objectUrl;
      activeSpeakButton = button || null;
      if (button) setSpeechButtonState(button, true);
      const clear = () => {
        if (activeGreetingAudio !== audio) return;
        activeGreetingAudio = null;
        if (activeGreetingUrl) {
          root.URL.revokeObjectURL(activeGreetingUrl);
          activeGreetingUrl = null;
        }
        if (activeSpeakButton) {
          setSpeechButtonState(activeSpeakButton, false);
          activeSpeakButton = null;
        }
      };
      audio.addEventListener('ended', clear, { once: true });
      audio.addEventListener('error', clear, { once: true });
      await audio.play();
      return true;
    } catch {
      if (activeGreetingAudio) {
        try { activeGreetingAudio.pause(); } catch {}
        activeGreetingAudio = null;
      }
      if (activeGreetingUrl) {
        try { root.URL.revokeObjectURL(activeGreetingUrl); } catch {}
        activeGreetingUrl = null;
      } else if (objectUrl) {
        try { root.URL.revokeObjectURL(objectUrl); } catch {}
      }
      if (activeSpeakButton) {
        setSpeechButtonState(activeSpeakButton, false);
        activeSpeakButton = null;
      }
      return fallback();
    }
  }

  function toggleWelcomeAudio(button = null) {
    return playWelcomeAudio(button);
  }

  function createFlightBird() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = doc.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 52 36');
    svg.setAttribute('class', 'hudhud-flight-bird');
    svg.setAttribute('aria-hidden', 'true');
    const body = doc.createElementNS(ns, 'path');
    body.setAttribute('d', 'M4 21 C10 12 20 11 28 17 C33 21 39 19 44 12 M22 17 C20 10 14 6 10 5 M25 16 C29 9 36 8 41 11 M44 12 L51 10 M14 23 L6 30 M18 22 L13 30 M22 18 Q26 14 31 18');
    body.setAttribute('class', 'hudhud-flight-lines');
    svg.append(body);
    const eye = doc.createElementNS(ns, 'circle');
    eye.setAttribute('cx', '39');
    eye.setAttribute('cy', '13');
    eye.setAttribute('r', '1');
    eye.setAttribute('class', 'hudhud-flight-eye');
    svg.append(eye);
    return svg;
  }

  let flightFrame = 0;
  let flightNode = null;
  function clearFlight() {
    if (flightFrame) root.cancelAnimationFrame(flightFrame);
    flightFrame = 0;
    flightNode?.remove();
    flightNode = null;
  }

  function flyTo(target) {
    if (!target || reducedMotion() || doc.hidden || !target.isConnected) return;
    const origin = byId('aiFabOpen') || $('.ai-fab');
    if (!origin || !origin.getClientRects().length) return;
    clearFlight();
    const a = origin.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    if (b.bottom < 0 || b.top > root.innerHeight) return;
    const fromX = a.left + a.width / 2;
    const fromY = a.top + a.height / 2;
    const toX = Math.min(root.innerWidth - 26, Math.max(26, b.left + b.width / 2));
    const toY = b.top > 80 ? b.top - 20 : Math.min(root.innerHeight - 24, b.bottom + 20);
    flightNode = createFlightBird();
    doc.body.append(flightNode);
    const start = root.performance.now();
    const duration = 720;
    const ease = value => 0.5 - Math.cos(Math.PI * Math.max(0, Math.min(1, value))) / 2;
    const frame = now => {
      if (!flightNode || reducedMotion() || doc.hidden || !target.isConnected) {
        clearFlight();
        return;
      }
      const value = Math.max(0, Math.min(1, (now - start) / duration));
      const progress = ease(value);
      const x = fromX + (toX - fromX) * progress;
      const y = fromY + (toY - fromY) * progress - Math.sin(progress * Math.PI) * 36;
      const direction = toX >= fromX ? 1 : -1;
      flightNode.style.transform = 'translate3d(' + (x - 26) + 'px,' + (y - 18) + 'px,0) scaleX(' + direction + ')';
      flightNode.style.opacity = String(value < 0.9 ? 1 : Math.max(0, 1 - (value - 0.9) / 0.1));
      if (value >= 1) clearFlight();
      else flightFrame = root.requestAnimationFrame(frame);
    };
    flightFrame = root.requestAnimationFrame(frame);
  }

  function animateButton(target) {
    if (!target || reducedMotion() || target.disabled || !target.animate) return;
    const icon = target.querySelector('svg,img') || target;
    if (!icon.animate || icon.getAnimations?.().some(animation => animation.playState === 'running')) return;
    const id = target.id || target.dataset.featureAction || target.dataset.tab || '';
    const sequence = id.includes('fav') || target.hasAttribute('data-fav-id')
      ? ['scale(1.16)', 'scale(.96)', 'scale(1.06)']
      : id.toLowerCase().includes('share') || target.hasAttribute('data-share')
        ? ['translateY(-4px)', 'translateY(1px)']
        : id.toLowerCase().includes('mic') || target.hasAttribute('data-voice')
          ? ['scale(1.14)', 'scale(.96)', 'scale(1.05)']
          : ['translateY(-3px)', 'translateY(1px)'];
    icon.animate(['none', ...sequence, 'none'].map(transform => ({ transform })), {
      duration: 520,
      easing: 'ease-in-out'
    });
  }

  function bindMotionInteractions() {
    const targetSelector = [
      '.nav-btn', '.hero-shortcut', '.flagship-shortcut', '.quick-chip',
      '[data-feature-action]', '[data-heritage-pane]', '[data-fav-id]',
      '[data-share]', '#updatesBell', '#favOpenBtn', '#aiFabOpen',
      '.mic-btn', '.community-refresh', '#libraryFontIncrease',
      '#libraryFontDecrease', '#currencySwapButton'
    ].join(',');
    doc.addEventListener('click', event => {
      const target = event.target.closest?.(targetSelector);
      if (!target || target.closest('#appSplash, .hudhud-help-panel, .hudhud-daily-story') ||
          target.disabled || target.matches('input,textarea,select')) return;
      animateButton(target);
      if (target.matches('.nav-btn,.hero-shortcut,.flagship-shortcut,[data-feature-action],[data-heritage-pane],[data-fav-id],[data-share],#updatesBell,.quick-chip,.mic-btn,#libraryFontIncrease,#libraryFontDecrease,#currencySwapButton') && target.id !== 'aiFabOpen') {
        root.requestAnimationFrame(() => flyTo(target));
      }
    }, true);
    doc.addEventListener('visibilitychange', () => { if (doc.hidden) clearFlight(); });
    root.addEventListener('scroll', clearFlight, { passive: true, capture: true });
    root.addEventListener('resize', clearFlight, { passive: true });
    root.addEventListener('pagehide', clearFlight);
    doc.addEventListener('focusin', event => {
      if (event.target.matches?.('input,textarea,select,[contenteditable="true"]')) clearFlight();
    });
  }

  function refreshLanguage() {
    refreshWelcome();
    refreshReadAloudButton();
    populateHelpSelect();
    refreshHelpPanel();
    updateMotionState();
    updateHintsState();
    renderDailyStory();
    doc.querySelectorAll('.hudhud-message-speak').forEach(button => {
      button.textContent = speechLabel('listen');
      button.setAttribute('aria-pressed', 'false');
    });
  }

  function initialize() {
    refreshWelcome();
    addWelcomeBird();
    renderDailyStory();
    bindHelp();
    addSectionHelpButtons();
    bindSearchHints();
    wrapLocalAssistant();
    bindAssistantVoice();
    bindWelcomeAudioPreference();
    bindMotionInteractions();
    updateMotionState();
    updateHintsState();
    const observer = new MutationObserver(records => {
      if (records.some(record => record.attributeName === 'lang')) refreshLanguage();
    });
    observer.observe(doc.documentElement, { attributes: true, attributeFilter: ['lang'] });
    doc.addEventListener('hubaish:languagechange', refreshLanguage);
    doc.addEventListener('hubaish:splashhidden', () => {
      addWelcomeBird();
      refreshWelcome();
    }, { once: true });
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', initialize, { once: true });
  else initialize();
})(typeof window === 'object' ? window : globalThis);
