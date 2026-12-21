'use strict';
(() => {
  let WORKER = window.HUBAISH_WORKER_BASE || 'https://hubaish-cms.baraagpt6.workers.dev';
  window.addEventListener('hubaish:worker-base-ready', event => {
    const next = String(event.detail?.base || '');
    try {
      const url = new URL(next);
      if (url.protocol === 'https:' && url.hostname === 'hubaish-cms.baraagpt6.workers.dev') WORKER = url.origin;
      else if (url.protocol === 'http:' && ['10.0.2.2','127.0.0.1','localhost'].includes(url.hostname) && url.port === '8787') WORKER = url.origin;
    } catch {}
  });
  const API_PATH = '/api/marketplace';
  const CACHE_KEY = 'hubaish.marketplace.approved.v1';
  const LABELS = {
    coffee: 'البن الحبيشي',
    honey: 'العسل البلدي',
    family: 'الأسر المنتجة',
    shop: 'المحلات التجارية',
    artisan: 'الحرف اليدوية',
    all: 'كل السوق',
    weekly_market: 'السوق الأسبوعي',
    driver: 'النقل والسائقون',
    service: 'الخدمات',
    electronics: 'الإلكترونيات',
    phones: 'الهواتف الذكية',
    solar: 'الطاقة الشمسية',
    sale: 'للبيع',
    wanted: 'للطلب',
    book: 'كتب ومراجع',
    book_sale: 'بيع كتب',
    book_exchange: 'تبادل كتب'
  };
  const VERIFIED_PLACES = {
    'hubaish-place-grocery-jahmah': {
      placeId:'ChIJV1OqA8nHHBYRXLAIFJ7iZbw', phone:'+967 715 370 400', rating:4.2, reviewCount:10
    },
    'hubaish-place-ali-fatimi': {
      placeId:'ChIJ440_h565HBYRWJ6mjlk6dO0', phone:'+967 777 262 936', rating:4.5, reviewCount:19
    },
    'hubaish-place-pharmacy-taawun': {
      placeId:'ChIJA4Gt21brHBYR4P0IpWyoc_8', phone:'+967 771 381 926', rating:5.0, reviewCount:4
    },
    'hubaish-place-pharmacy-noor': {
      placeId:'ChIJGwKiO_jHHBYRrdL7CuHbWvw', phone:'+967 773 544 529', rating:4.5, reviewCount:8
    },
    'hubaish-place-supplies-zahra': {
      placeId:'ChIJcdJuKMrHHBYRd8gL91LsqBA', phone:'+967 714 543 854', rating:4.4, reviewCount:45
    },
    'hubaish-place-fakhri-electronics': {
      placeId:'ChIJ8_2QB2TPHBYRIHmFQv672lg', phone:'+967 774 323 168', rating:5.0, reviewCount:4
    },
    'hubaish-place-workshop-mustafa': {
      placeId:'ChIJwRtAw7_HHBYR_3xeJSzR8Ik', phone:'+967 713 547 937', rating:4.5, reviewCount:13
    },
    'hubaish-place-agri-faqih': {
      placeId:'ChIJU8nJIwDHHBYRnL29c-29iiM', phone:'+967 713 540 857', rating:5.0, reviewCount:1
    }
  };
  const LOCAL_DIRECTORY = [
    {
      id:'hubaish-place-grocery-taha',name:'بقالة طه الشنيني',title:'بقالة طه الشنيني',
      marketCategory:'shop',location:'23MM+X5Q · مديرية حبيش',
      body:'بقالة ومواد غذائية. رقم الاتصال منشور في بطاقة المكان العامة. يُرجى التأكد من ساعات العمل قبل الزيارة.',
      tags:'grocery supermarket grocery shop food store متجر بقالة سوبر ماركت مواد غذائية',
      contactPublic:true,contactPublicValue:'+967 717 226 607',
      mapsQuery:'بقالة طه الشنيني 23MM+X5Q, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-saad',name:'بقالة وسوبر سعد الرعوي',title:'بقالة وسوبر سعد الرعوي',
      marketCategory:'shop',location:'3368+275 · مديرية حبيش',
      body:'بقالة وسوبر ماركت. لا يظهر رقم هاتف عام في بطاقة المكان التي جرى العثور عليها.',
      tags:'grocery supermarket mini market shop بقالة سوبر ماركت',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'بقالة وسوبر سعد الرعوي 3368+275, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-souq-ruboo',name:'سوق الربوع حبيش',title:'سوق الربوع حبيش',
      marketCategory:'weekly_market',location:'خط مفرق حبيش · مديرية حبيش',
      body:'سوق محلي ورد في بيانات الأماكن العامة. تأكد من يوم النشاط ومواعيد السوق محلياً قبل التوجه.',
      tags:'weekly market local market souq market souk سوق اسبوعي سوق محلي بيع شراء',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'سوق الربوع حبيش خط مفرق حبيش, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-jahmah',name:'بقالة الجهمه',title:'بقالة الجهمه',
      marketCategory:'shop',location:'44CJ+R58 · مديرية حبيش',
      body:'بقالة محلية. رقم الاتصال منشور في بطاقة المكان العامة.',
      tags:'grocery convenience store shop food بقالة مواد غذائية',
      contactPublic:true,contactPublicValue:'+967 715 370 400',
      mapsQuery:'بقالة الجهمه 44CJ+R58, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-ali-fatimi',name:'مجمع علي الفاطمي',title:'مجمع علي الفاطمي',
      marketCategory:'shop',location:'43JV+PM9 · مديرية حبيش',
      body:'مجمع تسوق وفق تصنيف بطاقة المكان العامة. يُرجى التأكد من المحلات والخدمات الموجودة داخله عند الزيارة.',
      tags:'shopping center shopping mall stores retail مجمع تسوق محلات',
      contactPublic:true,contactPublicValue:'+967 777 262 936',
      mapsQuery:'مجمع علي الفاطمي 43JV+PM9, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-pharmacy-taawun',name:'صيدلية التعاون',title:'صيدلية التعاون',
      marketCategory:'service',location:'23HX+XH8 · مديرية حبيش',
      body:'صيدلية بحسب بطاقة المكان العامة. تواصل هاتفياً للتحقق من الدوام وتوفر الدواء.',
      tags:'pharmacy chemist medicine healthcare صيدلية أدوية صحة',
      contactPublic:true,contactPublicValue:'+967 771 381 926',
      mapsQuery:'صيدلية التعاون 23HX+XH8, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-transport-yusuf',name:'يوسف أحمد ناجي الجحدري للنقل والترحيل والخدمات العامة',title:'يوسف أحمد ناجي الجحدري للنقل والترحيل',
      marketCategory:'driver',location:'35VF+Q3Q · مثلث القفر · مديرية حبيش',
      body:'خدمة نقل وترحيل وخدمات عامة بحسب بطاقة المكان العامة. يُرجى تأكيد تفاصيل الرحلة والسعر قبل الاتفاق.',
      tags:'transport delivery moving driver logistics public services نقل ترحيل سائق خدمات عامة',
      contactPublic:true,contactPublicValue:'+967 774 379 943',
      mapsQuery:'يوسف احمد ناجي الجحدري للنقل والترحيل 35VF+Q3Q, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-adeeb',name:'بقالة أديب الشجاع',title:'بقالة أديب الشجاع',
      marketCategory:'shop',location:'22JH+26 · عكثب · مديرية حبيش',
      body:'بقالة محلية. لم يظهر رقم هاتف عام في بطاقة المكان التي جرى العثور عليها.',
      tags:'grocery food store convenience shop عكثب بقالة مواد غذائية',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'بقالة اديب الشجاع 22JH+26 Akthab, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-pharmacy-noor',name:'صيدلية النور',title:'صيدلية النور',
      marketCategory:'service',location:'5547+8X2 · مديرية حبيش',
      body:'صيدلية مدرجة في بطاقة مكان عامة. تواصل للتحقق من الاسم الكامل والدوام وتوفر الأدوية.',
      tags:'pharmacy medicine chemist healthcare صيدلية أدوية',
      contactPublic:true,contactPublicValue:'+967 773 544 529',
      mapsQuery:'صيدلية النور 5547+8X2, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-supplies-zahra',name:'تموينات أبو الزهراء',title:'تموينات أبو الزهراء',
      marketCategory:'shop',location:'34XX+6CW · A4120 · مديرية حبيش',
      body:'تموينات ومواد غذائية. رقم الاتصال منشور في بطاقة المكان العامة.',
      tags:'grocery supermarket food supplies provisions shop تموينات بقالة مواد غذائية',
      contactPublic:true,contactPublicValue:'+967 714 543 854',
      mapsQuery:'تموينات ابو الزهراء 34XX+6CW A4120, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-supermarket-ibn-rawi',name:'سوبر ماركت ابن الرعوي',title:'سوبر ماركت ابن الرعوي للمواد الغذائية',
      marketCategory:'shop',location:'337Q+VRF · مديرية حبيش',
      body:'سوبر ماركت ومواد غذائية. لا يظهر رقم هاتف عام في بطاقة المكان التي جرى العثور عليها.',
      tags:'supermarket grocery food store market سوبر ماركت بقالة مواد غذائية',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'سوبر ماركت ابن الرعوي 337Q+VRF, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-fatimi-engineering',name:'مجمع الفاطمي الهندسي',title:'مجمع الفاطمي الهندسي',
      marketCategory:'shop',location:'6524+J4F · مديرية حبيش',
      body:'متجر قطع غيار ومستلزمات سيارات بحسب تصنيف بطاقة المكان العامة.',
      tags:'auto parts automotive engineering spare parts workshop vehicle قطع غيار سيارات هندسة',
      contactPublic:true,contactPublicValue:'+967 715 165 937',
      mapsQuery:'مجمع الفاطمي الهندسي 6524+J4F, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-honey-yousef-shihab',name:'يوسف شهاب للعسل اليمني',title:'يوسف شهاب للعسل اليمني',
      marketCategory:'honey',location:'43JX+FRH · مديرية حبيش',
      body:'متجر مدرج للعسل اليمني. تواصل للاستفسار عن الأنواع والأحجام والأسعار المتوفرة.',
      tags:'honey bees natural products عسل يمني عسل مناحل',
      contactPublic:true,contactPublicValue:'+967 711 048 866',
      mapsQuery:'يوسف شهاب للعسل اليمني 43JX+FRH, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-riyadh',name:'الرياض للمواد الغذائية',title:'الرياض للمواد الغذائية',
      marketCategory:'shop',location:'34J2+JJQ · مديرية حبيش',
      body:'متجر مواد غذائية مدرج في دليل الأماكن. لا يظهر رقم هاتف عام في البطاقة المتاحة.',
      tags:'grocery supermarket food groceries shop مواد غذائية تموينات بقالة',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'الرياض للمواد الغذائية 34J2+JJQ, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-ammar',name:'تموينات عمار',title:'تموينات عمار',
      marketCategory:'shop',location:'432W+WP9 · مديرية حبيش',
      body:'تموينات محلية مدرجة في خرائط الأماكن. بيانات الاتصال وساعات العمل غير منشورة.',
      tags:'grocery supermarket food store provisions تموينات بقالة',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'تموينات عمار 432W+WP9, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-rawi',name:'بقالة الرعوي',title:'بقالة الرعوي',
      marketCategory:'shop',location:'23WQ+Q85 · مديرية حبيش',
      body:'بقالة محلية مدرجة في دليل الأماكن. لا يوجد رقم هاتف عام ظاهر.',
      tags:'grocery supermarket convenience store shop بقالة مواد غذائية',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'بقالة الرعوي 23WQ+Q85, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-mashriqi',name:'بقالة المشرقي',title:'بقالة المشرقي',
      marketCategory:'shop',location:'33WM+67P · مديرية حبيش',
      body:'متجر بقالة محلي. معلومات الهاتف وساعات العمل غير متاحة في الدليل العام.',
      tags:'grocery store food supplies بقالة المشرقي',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'بقالة المشرقي 33WM+67P, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-ibrahim-faqih',name:'تموينات إبراهيم الفقيه',title:'تموينات إبراهيم الفقيه',
      marketCategory:'shop',location:'طريق A4120 · مديرية حبيش',
      body:'تموينات ومواد غذائية مدرجة على الطريق العام. رقم الهاتف يحتاج إلى تأكيد من المحل قبل عرضه للعامة.',
      tags:'grocery supermarket foods provisions تموينات مواد غذائية',
      contactPublic:false,contactPublicValue:'+967 713 547 463',
      mapsQuery:'تموينات ابراهيم الفقيه A4120, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-abdulkarim-saeed',name:'تموينات عبدالكريم بن سعيد',title:'تموينات عبدالكريم بن سعيد',
      marketCategory:'shop',location:'طريق A4120 · مديرية حبيش',
      body:'متجر مواد غذائية مدرج على الطريق العام. رقم الاتصال منشور في بطاقة المكان.',
      tags:'grocery food supermarket provisions تموينات بقالة',
      contactPublic:true,contactPublicValue:'+967 715 166 878',
      mapsQuery:'تموينات عبدالكريم بن سعيد A4120, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-bassri',name:'بقالة عبدالله حسين العت (البصري)',title:'بقالة عبدالله حسين العت (البصري)',
      marketCategory:'shop',location:'33RX+795 · مديرية حبيش',
      body:'بقالة محلية مدرجة في دليل الأماكن. لا يظهر رقم اتصال عام.',
      tags:'grocery store supermarket food بقالة البصري',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'بقالة عبدالله حسين العت البصري 33RX+795, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-nabil-hamadi',name:'محلات نبيل الحامدي للمواد الغذائية',title:'محلات نبيل الحامدي للمواد الغذائية',
      marketCategory:'shop',location:'433W+278 · مديرية حبيش',
      body:'متجر جملة للمواد الغذائية بحسب التصنيف المنشور. رقم الهاتف يحتاج إلى تأكيد من المحل قبل عرضه للعامة.',
      tags:'wholesale groceries food store محلات جملة مواد غذائية',
      contactPublic:false,contactPublicValue:'+967 773 740 177',
      mapsQuery:'محلات نبيل الحامدي للمواد الغذائية 433W+278, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-pharmacy-alalamia',name:'الصيدلية العالمية',title:'الصيدلية العالمية',
      marketCategory:'service',location:'الشارع العام · مديرية حبيش',
      body:'صيدلية مدرجة في دليل الأماكن. تحقق هاتفياً من الدوام وتوفر الدواء قبل الزيارة.',
      tags:'pharmacy medicine healthcare drugstore صيدلية أدوية',
      contactPublic:true,contactPublicValue:'+967 712 906 284',
      mapsQuery:'الصيدلية العالمية الشارع العام, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-pharmacy-dawai',name:'صيدلية دوائي',title:'صيدلية دوائي',
      marketCategory:'service',location:'433W+26Q · مديرية حبيش',
      body:'صيدلية محلية مدرجة في دليل الأماكن. رقم الاتصال منشور في بطاقة المكان.',
      tags:'pharmacy medicine healthcare drugstore صيدلية دوائي أدوية',
      contactPublic:true,contactPublicValue:'+967 771 034 773',
      mapsQuery:'صيدلية دوائي 433W+26Q, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-market-sharqi',name:'السوق الشرقي',title:'السوق الشرقي',
      marketCategory:'weekly_market',location:'433W+26Q · مديرية حبيش',
      body:'نقطة سوق محلية مدرجة في دليل الأماكن. لا تتوفر قائمة موثقة بالمحلات أو أرقام التجار داخلها.',
      tags:'market souq shopping public market السوق الشرقي سوق محلي',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'السوق الشرقي 433W+26Q, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-food-riyadh',name:'الرياض للمواد الغذائية',title:'الرياض للمواد الغذائية',
      marketCategory:'shop',location:'34J2+JJQ · مديرية حبيش',
      body:'سوبرماركت ومواد غذائية. بيانات المكان منشورة في دليل الأماكن العام. تحقق من توفر الصنف قبل الزيارة.',
      tags:'grocery supermarket food supplies متجر مواد غذائية سوبرماركت بقالة',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'الرياض للمواد الغذائية 34J2+JJQ, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-bin-saleh',name:'بقالة بن صالح الشتورة',title:'بقالة بن صالح الشتورة',
      marketCategory:'shop',location:'332R+84Q · مديرية حبيش',
      body:'بقالة محلية للمواد الغذائية والاحتياجات اليومية.',
      tags:'grocery food store shop بقالة مواد غذائية',
      contactPublic:true,contactPublicValue:'+967 777 619 254',
      mapsQuery:'بقالة بن صالح الشتورة 332R+84Q, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-food-saddam',name:'تموينات صدام الفقي',title:'تموينات صدام الفقي',
      marketCategory:'shop',location:'35X3+FJ4 · طريق الغراب · مديرية حبيش',
      body:'تموينات وبقالة محلية وفق تصنيف بطاقة المكان العامة. لا يظهر هاتف عام.',
      tags:'grocery provisions food supplies تموينات بقالة مواد غذائية',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'تموينات صدام الفقي 35X3+FJ4 طريق الغراب, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-pharmacy-global',name:'الصيدلية العالمية',title:'الصيدلية العالمية',
      marketCategory:'service',location:'الشارع العام · مديرية حبيش',
      body:'صيدلية مدرجة ضمن دليل الأماكن العام. تحقق هاتفياً من الدوام وتوفر الدواء.',
      tags:'pharmacy medicine healthcare drugstore صيدلية أدوية صحة',
      contactPublic:true,contactPublicValue:'+967 712 906 284',
      mapsQuery:'الصيدلية العالمية الشارع العام, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-market-central-west',name:'السوق المركزي الغربي',title:'السوق المركزي الغربي',
      marketCategory:'weekly_market',location:'432V+RGQ · مديرية حبيش',
      body:'سوق محلي مسجل في دليل الأماكن العام. لم تُنشر تفاصيل ساعات العمل.',
      tags:'market souq local market shopping سوق مركزي السوق الغربي',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'السوق المركزي الغربي 432V+RGQ, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-raawi',name:'بقالة الرعوي',title:'بقالة الرعوي',
      marketCategory:'shop',location:'23WQ+Q85 · مديرية حبيش',
      body:'بقالة محلية للمواد الغذائية والاحتياجات اليومية. لا يظهر رقم هاتف عام.',
      tags:'grocery supermarket food store بقالة الرعوي مواد غذائية',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'بقالة الرعوي 23WQ+Q85, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-food-ibrahim',name:'تموينات إبراهيم الفقيه',title:'تموينات إبراهيم الفقيه',
      marketCategory:'shop',location:'A4120 · مديرية حبيش',
      body:'تموينات وسوبرماركت محلي. رقم الهاتف منشور في بطاقة المكان العامة.',
      tags:'grocery supermarket provisions food supplies تموينات سوبرماركت',
      contactPublic:true,contactPublicValue:'+967 713 547 463',
      mapsQuery:'تموينات ابراهيم الفقيه A4120, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-pharmacy-dawai',name:'صيدلية دوائي',title:'صيدلية دوائي',
      marketCategory:'service',location:'433W+26Q · طريق غير مسمى · مديرية حبيش',
      body:'صيدلية محلية. اتصل قبل الزيارة للتأكد من توفر الدواء المطلوب.',
      tags:'pharmacy medicine healthcare drugstore صيدلية أدوية',
      contactPublic:true,contactPublicValue:'+967 771 034 773',
      mapsQuery:'صيدلية دوائي 433W+26Q, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-khams',name:'بقالة الخمس',title:'بقالة الخمس',
      marketCategory:'shop',location:'44QQ+CQ · مديرية حبيش',
      body:'بقالة محلية مدرجة ضمن فئة متاجر المواد الغذائية. لا يظهر هاتف عام.',
      tags:'grocery supermarket food store بقالة متجر مواد غذائية',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'بقالة الخمس 44QQ+CQ, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-pharmacy-qimmah',name:'صيدلية القمة',title:'صيدلية القمة',
      marketCategory:'service',location:'35W6+374 · مديرية حبيش',
      body:'صيدلية محلية بحسب بطاقة المكان العامة. لا يظهر رقم هاتف عام.',
      tags:'pharmacy medicine healthcare drugstore صيدلية أدوية',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'صيدلية القمة 35W6+374, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-fakhri-electronics',name:'الفخري فون للإلكترونيات',title:'الفخري فون للإلكترونيات',
      marketCategory:'service',location:'55MP+6F3 · مديرية حبيش',
      body:'متجر إلكترونيات ضمن مديرية حبيش. بيانات البطاقة العامة لا تعرض تفاصيل قائمة الأجهزة أو خدمات الصيانة.',
      tags:'electronics mobile phones phone shop devices accessories متجر إلكترونيات جوالات اكسسوارات',
      contactPublic:true,contactPublicValue:'+967 774 323 168',
      mapsQuery:'الفخري فون للإلكترونيات 55MP+6F3, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-workshop-mustafa',name:'ورشة وبنشر مصطفى الحمودي',title:'ورشة وبنشر مصطفى الحمودي',
      marketCategory:'service',location:'35W2+7VF · طريق A4120 · مديرية حبيش',
      body:'ورشة خدمة سيارات وتغيير زيوت بحسب تصنيف بطاقة المكان العامة. تحقق من نوع الخدمة والتوفر قبل التوجه.',
      tags:'car workshop oil change vehicle service mechanics repair ورشة سيارات بنشر تغيير زيوت صيانة',
      contactPublic:true,contactPublicValue:'+967 713 547 937',
      mapsQuery:'ورشة وبنشر مصطفى الحمودي 35W2+7VF A4120, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-agri-faqih',name:'الفقية للخدمات الزراعية',title:'الفقية للخدمات الزراعية',
      marketCategory:'service',location:'35W3+F9C · مديرية حبيش',
      body:'متجر وخدمات مرتبطة باحتياجات المزارعين. تفاصيل الأصناف والخدمات تحتاج إلى تأكيد مباشر قبل الطلب.',
      tags:'agriculture agricultural supplies farm services general store مستلزمات زراعية خدمات زراعية',
      contactPublic:true,contactPublicValue:'+967 713 540 857',
      mapsQuery:'الفقية للخدمات الزراعية 35W3+F9C, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-market-beit-al-oudi',name:'سوق بيت العودي',title:'سوق بيت العودي',
      marketCategory:'shop',location:'34XX+574 · A4120 · مديرية حبيش',
      body:'موقع تجاري مدرج على خرائط الأماكن ضمن مديرية حبيش. لم يظهر رقم هاتف عام، وتحتاج المحلات والخدمات داخله إلى تأكيد مباشر.',
      tags:'shopping center market retail local shops سوق بيت العودي مجمع تجاري محلات',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'سوق بيت العودي 34XX+574 A4120, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-supermarket-badani',name:'سوبر ماركت البعداني',title:'سوبر ماركت البعداني',
      marketCategory:'shop',location:'35W3+75Q · مديرية حبيش',
      body:'سوبر ماركت مصنف كمتجر مواد غذائية في خرائط الأماكن. رقم الاتصال المنشور في بطاقة المكان.',
      tags:'supermarket grocery food store متجر سوبر ماركت مواد غذائية البعداني',
      contactPublic:true,contactPublicValue:'+967 717 117 121',
      mapsQuery:'سوبر ماركت البعداني 35W3+75Q, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-abu-nasser',name:'بقالة أبو ناصر الحبيشي للمواد الغذائية',title:'بقالة أبو ناصر الحبيشي للمواد الغذائية',
      marketCategory:'shop',location:'55Q5+P39 · مديرية حبيش',
      body:'بقالة ومواد غذائية مدرجة في خرائط الأماكن. لم يظهر رقم هاتف عام في البطاقة المتاحة.',
      tags:'grocery store food supplies convenience shop بقالة مواد غذائية',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'بقالة ابو ناصر الحبيشي للمواد الغذائية 55Q5+P39, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-tabaq-central-station',name:'سوق الطباق المركزي وفرزة إب',title:'سوق الطباق المركزي وفرزة إب',
      marketCategory:'service',location:'مديرية حبيش · عنوان الخرائط العام',
      body:'موقع مدرج في خرائط الأماكن باسم السوق المركزي والفرزة. تحقق محلياً من نشاط المحلات وموقع مواقف النقل قبل الاعتماد على تفاصيل الرحلة. رقم الاتصال المنشور في بطاقة المكان.',
      tags:'market shopping center transport station bus stop سوق مركزي فرزة إب نقل',
      contactPublic:true,contactPublicValue:'+967 717 490 001',
      mapsQuery:'سوق الطباق المركزي وفرزة إب, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-almaqwat',name:'المقوات',title:'المقوات',
      marketCategory:'shop',location:'433V+3FC · مديرية حبيش',
      body:'موقع تجاري مصنف ضمن مراكز التسوق في خرائط الأماكن. لم تتوفر قائمة بالأنشطة داخله أو رقم اتصال عام.',
      tags:'shopping center retail market commercial shops المقوات',
      contactPublic:false,contactPublicValue:'',
      mapsQuery:'المقوات 433V+3FC, Hubaysh District, Yemen'
    },
    {
      id:'hubaish-place-grocery-sadiq-faqih',name:'بقالة صادق الفقي',title:'بقالة صادق الفقي',
      marketCategory:'shop',location:'مديرية حبيش · العنوان التفصيلي غير منشور',
      body:'اسم وارد ضمن عينة دليل متاجر البقالة في مديرية حبيش (أغسطس 2025). لم يتوفر عنوان دقيق أو رقم هاتف عام في المصدر المفتوح.',
      tags:'grocery food store shop بقالة مواد غذائية بقالة صادق الفقي',
      contactPublic:false,contactPublicValue:'',
      sourceUrl:'https://poidata.io/report/grocery-store/yemen/hubaysh-district',
      source:'عينة دليل أعمال · أغسطس 2025 · الموقع التفصيلي غير متاح',
      mapsQuery:'بقالة صادق الفقي, Hubaysh District, Ibb, Yemen'
    },
  ].map(item => ({
    ...item,
    type:'local-directory',
    isLocalDirectory: true,
    verified:false,
    placeVerified: Boolean(VERIFIED_PLACES[item.id]),
    contactVerified: Boolean(
      VERIFIED_PLACES[item.id]?.phone &&
      item.contactPublic === true &&
      item.contactPublicValue === VERIFIED_PLACES[item.id].phone
    ),
    ...(VERIFIED_PLACES[item.id] ? {
      rating: VERIFIED_PLACES[item.id].rating,
      reviewCount: VERIFIED_PLACES[item.id].reviewCount
    } : {}),
    source:item.source || (VERIFIED_PLACES[item.id]
      ? 'سجل مكان Google Maps · تمت المطابقة في 15 ديسمبر 2026'
      : 'سجل أو عينة دليل عام · يحتاج تأكيداً ميدانياً'),
    createdAt:'2026-12-15T00:00:00.000Z',
    mapsUrl:VERIFIED_PLACES[item.id]?.placeId
      ? 'https://www.google.com/maps/search/?api=1&query_place_id='+encodeURIComponent(VERIFIED_PLACES[item.id].placeId)
      : 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(item.mapsQuery),
    sourceUrl:item.sourceUrl || (VERIFIED_PLACES[item.id]?.placeId
      ? 'https://www.google.com/maps/search/?api=1&query_place_id='+encodeURIComponent(VERIFIED_PLACES[item.id].placeId)
      : '')
  }));
  const FILTER_LABELS = {
    AR: {coffee:'البن الحبيشي',honey:'العسل البلدي',family:'الأسر المنتجة',food:'المحلات والأسر',shop:'المحلات التجارية',artisan:'الحرف اليدوية',craft:'الحرف والمنتجات المحلية',all:'كل السوق',weekly_market:'السوق الأسبوعي',driver:'النقل والسائقون',service:'الخدمات',electronics:'الإلكترونيات',phones:'الهواتف الذكية',solar:'الطاقة الشمسية',sale:'للبيع',wanted:'للطلب',book:'كتب ومراجع',books:'الكتب والمراجع',book_sale:'بيع كتب',book_exchange:'تبادل كتب'},
    EN: {coffee:'Hubaish coffee',honey:'Local honey',family:'Home producers',food:'Shops and families',shop:'Local shops',artisan:'Handicrafts',craft:'Crafts and local products',all:'All market',weekly_market:'Weekly market',driver:'Transport',service:'Services',electronics:'Electronics',phones:'Smartphones',solar:'Solar energy',sale:'For sale',wanted:'Wanted',book:'Books',books:'Books and references',book_sale:'Books for sale',book_exchange:'Book exchange'},
    TR: {coffee:'Hubaish kahvesi',honey:'Yerel bal',family:'Ev üreticileri',food:'Dükkânlar ve aileler',shop:'Yerel dükkânlar',artisan:'El sanatları',craft:'El sanatları ve yerel ürünler',all:'Tüm pazar',weekly_market:'Haftalık pazar',driver:'Ulaşım',service:'Hizmetler',electronics:'Elektronik',phones:'Akıllı telefonlar',solar:'Güneş enerjisi',sale:'Satılık',wanted:'Aranıyor',book:'Kitaplar',books:'Kitap ve kaynaklar',book_sale:'Satılık kitaplar',book_exchange:'Kitap değişimi'},
    FR: {coffee:'Café de Hubaish',honey:'Miel local',family:'Producteurs familiaux',food:'Commerces et familles',shop:'Commerces locaux',artisan:'Artisanat',craft:'Artisanat et produits locaux',all:'Tout le marché',weekly_market:'Marché hebdomadaire',driver:'Transport',service:'Services',electronics:'Électronique',phones:'Smartphones',solar:'Énergie solaire',sale:'À vendre',wanted:'Recherché',book:'Livres',books:'Livres et références',book_sale:'Livres à vendre',book_exchange:'Échange de livres'}
  };
  const MARKET_FILTER_COPY = {
    AR:{all:'الكل',coffee_honey:'البن والعسل',family_shop:'المحلات والأسر',artisan_service:'الحرف والخدمات',book:'الكتب والمراجع',electronics:'الإلكترونيات',phones:'الهواتف',solar:'الطاقة الشمسية',verified:'الموثّقون فقط',hidden:'المحتوى المخفي',bookSale:'بيع الكتب',bookExchange:'تبادل الكتب',addBook:'+ اعرض كتاباً'},
    EN:{all:'All',coffee_honey:'Coffee and honey',family_shop:'Shops and families',artisan_service:'Crafts and services',book:'Books and references',electronics:'Electronics',phones:'Phones',solar:'Solar energy',verified:'Verified only',hidden:'Hidden content',bookSale:'Books for sale',bookExchange:'Book exchange',addBook:'+ List a book'},
    TR:{all:'Tümü',coffee_honey:'Kahve ve bal',family_shop:'Dükkânlar ve aileler',artisan_service:'El sanatları ve hizmetler',book:'Kitaplar ve kaynaklar',electronics:'Elektronik',phones:'Telefonlar',solar:'Güneş enerjisi',verified:'Yalnızca doğrulanmış',hidden:'Gizlenen içerik',bookSale:'Satılık kitaplar',bookExchange:'Kitap takası',addBook:'+ Kitap ekle'},
    FR:{all:'Tout',coffee_honey:'Café et miel',family_shop:'Commerces et familles',artisan_service:'Artisanat et services',book:'Livres et références',electronics:'Électronique',phones:'Téléphones',solar:'Énergie solaire',verified:'Vérifiés uniquement',hidden:'Contenu masqué',bookSale:'Livres à vendre',bookExchange:'Échange de livres',addBook:'+ Ajouter un livre'}
  };
  const CARD_COPY = {
    AR:{auto:'نُشر بعد فحص الحماية',verified:'موثّق ✓',hide:'إخفاء من عرضي',unhide:'إلغاء الإخفاء',hideFailed:'تعذر تحديث الإخفاء. حاول مرة أخرى.',hiddenEmpty:'لا توجد عناصر مخفية.',local:'إعلان محلي',title:'إعلان من المجتمع',owner:'معلن من المجتمع',body:'لا يوجد وصف إضافي.',source:'المصدر: ',call:'اتصال',private:'وسيلة التواصل غير منشورة',admin:'التواصل مع إدارة الدليل',inquiry:'استفسار أو ملاحظة بخصوص إعلان في سوق حبيش',id:'معرّف الإعلان: ',unavailable:'غير متاح',listingTitle:'العنوان: ',category:'التصنيف: ',location:'الموقع: ',published:'رقم المعلن المنشور: ',sale:'للبيع',exchange:'للتبادل',addBook:'أضف إلى سلة الكتب',share:'مشاركة الإعلان',shareTitle:'إعلان من سوق حبيش',copied:'تم نسخ تفاصيل الإعلان للمشاركة.',shareError:'تعذرت مشاركة الإعلان من هذا الجهاز.',qr:'بطاقة رقمية QR',report:'إبلاغ',sourceOpen:'فتح المصدر',dateUnavailable:'تاريخ النشر غير متوفر',count:'إعلان',noResults:'لا توجد نتائج مطابقة',noCategory:'لا توجد إعلانات في هذا التصنيف.',noListings:'سوق حبيش يبدأ بمساهمات أهله.',changeFilter:'غيّر التصنيف أو كلمة البحث.',emptyListings:'لا توجد إعلانات معتمدة حالياً. أرسل إعلانك، وسيظهر بعد فحصه واعتماده.',submitListing:'أعلن عن منتج أو خدمة',directoryBadge:'دليل الأماكن العام · يحتاج تأكيداً',directoryVerifiedBadge:'موقع مطابق لبيانات الخرائط',directoryContactUnavailable:'لا يوجد رقم هاتف منشور.',directoryContactPending:'رقم الاتصال يحتاج تأكيداً قبل عرضه.',placeCount:'مكان',rating:'تقييم خرائط Google',directoryCorrection:'طلب تصحيح بيانات مكان',map:'فتح خرائط Google'},
    EN:{auto:'Published after safety checks',verified:'Verified ✓',hide:'Hide from my view',unhide:'Show again',hideFailed:'Could not update hidden content.',hiddenEmpty:'No hidden items.',local:'Local listing',title:'Community listing',owner:'Community seller',body:'No additional description.',source:'Source: ',call:'Call',private:'Contact details are not published',admin:'Contact guide administration',inquiry:'Question or feedback about a Hubaish Market listing',id:'Listing ID: ',unavailable:'Not available',listingTitle:'Title: ',category:'Category: ',location:'Location: ',published:'Published seller phone: ',sale:'For sale',exchange:'For exchange',addBook:'Add to book basket',share:'Share listing',shareTitle:'Hubaish Market listing',copied:'Listing details copied for sharing.',shareError:'This device could not share the listing.',qr:'QR business card',report:'Report',sourceOpen:'Open source',dateUnavailable:'Publication date unavailable',count:'listings',noResults:'No matching results',noCategory:'No listings in this category.',noListings:'Hubaish Market starts with contributions from its community.',changeFilter:'Change the category or search term.',emptyListings:'There are no approved listings yet. Submit a listing to be reviewed for publication.',submitListing:'List a product or service',directoryBadge:'Public place directory · confirmation pending',directoryVerifiedBadge:'Matched public map listing',directoryContactUnavailable:'No public phone number is listed.',directoryContactPending:'The phone number is awaiting confirmation.',placeCount:'places',rating:'Google Maps rating',directoryCorrection:'Suggest a place-detail correction',map:'Open Google Maps'},
    TR:{auto:'Güvenlik kontrolünden sonra yayımlandı',verified:'Doğrulandı ✓',hide:'Görünümümden gizle',unhide:'Yeniden göster',hideFailed:'Gizleme güncellenemedi.',hiddenEmpty:'Gizlenen içerik yok.',local:'Yerel ilan',title:'Topluluk ilanı',owner:'Topluluk satıcısı',body:'Ek açıklama yok.',source:'Kaynak: ',call:'Ara',private:'İletişim bilgileri yayımlanmıyor',admin:'Rehber yönetimiyle iletişim',inquiry:'Hubaish Pazarı ilanı hakkında soru veya geri bildirim',id:'İlan kimliği: ',unavailable:'Mevcut değil',listingTitle:'Başlık: ',category:'Kategori: ',location:'Konum: ',published:'Yayımlanan satıcı telefonu: ',sale:'Satılık',exchange:'Takas',addBook:'Kitap sepetine ekle',share:'İlanı paylaş',shareTitle:'Hubaish Pazarı ilanı',copied:'İlan bilgileri kopyalandı.',shareError:'İlan bu cihazdan paylaşılamadı.',qr:'QR dijital kartı',report:'Bildir',sourceOpen:'Kaynağı aç',dateUnavailable:'Yayın tarihi yok',count:'ilan',noResults:'Eşleşen sonuç yok',noCategory:'Bu kategoride ilan yok.',noListings:'Hubaish Pazarı topluluk katkılarıyla başlar.',changeFilter:'Kategoriyi veya arama sözcüğünü değiştirin.',emptyListings:'Henüz onaylanmış ilan yok. İnceleme için ilan gönderin.',submitListing:'Ürün veya hizmet ekle',directoryBadge:'Genel yer rehberi · teyit bekliyor',directoryVerifiedBadge:'Harita kaydıyla eşleşti',directoryContactUnavailable:'Herkese açık telefon numarası yok.',directoryContactPending:'Telefon numarası doğrulama bekliyor.',placeCount:'yer',rating:'Google Haritalar puanı',directoryCorrection:'Yer bilgisi düzeltmesi öner',map:'Google Haritalar'},
    FR:{auto:'Publié après vérification de sécurité',verified:'Vérifié ✓',hide:'Masquer de ma vue',unhide:'Réafficher',hideFailed:'Impossible de modifier le masquage.',hiddenEmpty:'Aucun contenu masqué.',local:'Annonce locale',title:'Annonce communautaire',owner:'Vendeur communautaire',body:'Aucune description supplémentaire.',source:'Source : ',call:'Appeler',private:'Les coordonnées ne sont pas publiées',admin:'Contacter l’administration du guide',inquiry:'Question ou remarque sur une annonce du marché de Hubaish',id:'ID de l’annonce : ',unavailable:'Indisponible',listingTitle:'Titre : ',category:'Catégorie : ',location:'Lieu : ',published:'Téléphone du vendeur publié : ',sale:'À vendre',exchange:'À échanger',addBook:'Ajouter au panier de livres',share:'Partager l’annonce',shareTitle:'Annonce du marché de Hubaish',copied:'Les détails de l’annonce ont été copiés.',shareError:'Impossible de partager cette annonce depuis cet appareil.',qr:'Carte numérique QR',report:'Signaler',sourceOpen:'Ouvrir la source',dateUnavailable:'Date de publication indisponible',count:'annonces',noResults:'Aucun résultat correspondant',noCategory:'Aucune annonce dans cette catégorie.',noListings:'Le marché de Hubaish commence avec les contributions de sa communauté.',changeFilter:'Changez la catégorie ou le terme de recherche.',emptyListings:'Aucune annonce approuvée. Envoyez une annonce pour examen.',submitListing:'Publier un produit ou un service',directoryBadge:'Répertoire public · confirmation requise',directoryVerifiedBadge:'Fiche publique correspondante',directoryContactUnavailable:'Aucun téléphone public indiqué.',directoryContactPending:'Numéro en attente de confirmation.',placeCount:'lieux',rating:'Note Google Maps',directoryCorrection:'Proposer une correction',map:'Ouvrir Google Maps'}
  };
  function marketLanguage(){
    const value=String(document.documentElement.lang||'ar').toLowerCase();
    return value.startsWith('en')?'EN':value.startsWith('tr')?'TR':value.startsWith('fr')?'FR':'AR';
  }
  const marketCopy=()=>CARD_COPY[marketLanguage()]||CARD_COPY.AR;
  const localeForMarket=()=>({AR:'ar-YE',EN:'en',TR:'tr',FR:'fr'}[marketLanguage()]||'ar-YE');

  const $ = id => document.getElementById(id);
  let records = [];
  let activeCategory = 'all';
  let verifiedOnly = false;
  let showHiddenMarketplace = false;
  let hiddenMarketplaceIds = new Set();
  let loadingHiddenMarketplace = null;
  let initialized = false;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function setAutoDirection(node) {
    if (node) node.dir = 'auto';
    return node;
  }

  function normalizeArabic(value) {
    return String(value || '')
      .normalize('NFKD')
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[إأآٱ]/g, 'ا')
      .replace(/[ىي]/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[ؤئ]/g, 'ء')
      .replace(/[ًٌٍَُِّْ]/g, '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function editDistance(left, right, limit = 2) {
    const a=String(left||''),b=String(right||'');
    if(Math.abs(a.length-b.length)>limit)return limit+1;
    let previous=Array.from({length:b.length+1},(_,index)=>index);
    for(let i=1;i<=a.length;i++){
      const current=[i];
      let rowMinimum=i;
      for(let j=1;j<=b.length;j++){
        const cost=a[i-1]===b[j-1]?0:1;
        current[j]=Math.min(current[j-1]+1,previous[j]+1,previous[j-1]+cost);
        rowMinimum=Math.min(rowMinimum,current[j]);
      }
      if(rowMinimum>limit)return limit+1;
      previous=current;
    }
    return previous[b.length];
  }

  function matchesSearchQuery(searchable, query) {
    const source=normalizeArabic(searchable);
    const terms=normalizeArabic(query).split(' ').filter(Boolean);
    if(!terms.length)return true;
    const words=source.split(' ').filter(Boolean);
    return terms.every(term=>{
      if(source.includes(term))return true;
      if(term.length<4)return false;
      const allowed=term.length>=8?2:1;
      return words.some(word=>Math.abs(word.length-term.length)<=allowed&&editDistance(term,word,allowed)<=allowed);
    });
  }

  function deduplicateLocalDirectory(items) {
    const places = new Map();
    for (const item of Array.isArray(items) ? items : []) {
      const placeQuery = normalizeArabic(item.mapsQuery || [
        item.marketCategory, item.name || item.title, item.location
      ].filter(Boolean).join(' '));
      const key = [item.marketCategory || 'other', placeQuery].join('|');
      const current = places.get(key);
      if (!current) {
        places.set(key, { ...item, directorySourceIds: [String(item.id || '')], directorySourceCount: 1 });
        continue;
      }
      current.directorySourceCount = Number(current.directorySourceCount || 1) + 1;
      current.directorySourceIds = [...new Set([
        ...(current.directorySourceIds || []), String(item.id || '')
      ].filter(Boolean))];
      if (String(item.title || '').length > String(current.title || '').length) current.title = item.title;
      if (String(item.body || '').length > String(current.body || '').length) current.body = item.body;
      if (String(item.location || '').length > String(current.location || '').length) current.location = item.location;
      current.tags = [...new Set([
        String(current.tags || ''), String(item.tags || '')
      ].flatMap(value => normalizeArabic(value).split(' ')).filter(Boolean))].join(' ');
      current.placeVerified = current.placeVerified === true || item.placeVerified === true;
      current.verified = current.verified === true || item.verified === true;
      if (item.contactVerified === true && item.contactPublic === true && item.contactPublicValue) {
        current.contactVerified = true;
        current.contactPublic = true;
        current.contactPublicValue = item.contactPublicValue;
      } else if (current.contactVerified !== true) {
        current.contactPublic = false;
        current.contactPublicValue = '';
      }
    }
    return [...places.values()];
  }

  function marketRecords() {
    const localDirectory = deduplicateLocalDirectory(LOCAL_DIRECTORY);
    const duplicatePlaceCount = LOCAL_DIRECTORY.length - localDirectory.length;
    const status = $('marketDirectoryStatus');
    if (status) status.dataset.duplicatePlaces = String(duplicatePlaceCount);
    return [...localDirectory,...records];
  }

  function safeSourceUrl(value) {
    try {
      const url = new URL(String(value || '').trim());
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch {
      return '';
    }
  }

  function dateLabel(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return marketCopy().dateUnavailable;
    return new Intl.DateTimeFormat(localeForMarket(), {
      dateStyle: 'medium',
      timeZone: 'Asia/Aden'
    }).format(date);
  }

  function readCache() {
    try {
      const value = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
      return value && Array.isArray(value.items) ? value : null;
    } catch {
      return null;
    }
  }

  function writeCache(items, updatedAt) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify({
        items: items.slice(0, 250),
        updatedAt: updatedAt || new Date().toISOString()
      }));
    } catch {
      // Private browsing or exhausted storage must not block the public directory.
    }
  }

  async function refreshHiddenMarketplaceContent() {
    if(loadingHiddenMarketplace)return loadingHiddenMarketplace;
    const account=window.HubaishAccount;
    if(!account?.getCurrentUser?.()){hiddenMarketplaceIds=new Set();return;}
    loadingHiddenMarketplace=(async()=>{
      try{
        const result=await account.fetchWithSession(WORKER+'/identity/account/blocks',{headers:{Accept:'application/json'}});
        hiddenMarketplaceIds=new Set((Array.isArray(result.blocks)?result.blocks:[])
          .filter(row=>row.content_type==='marketplace'&&row.content_id)
          .map(row=>String(row.content_id)));
      }catch{}
      finally{loadingHiddenMarketplace=null;}
    })();
    await loadingHiddenMarketplace;
  }

  document.addEventListener('hubaish:account-change',()=>{
    loadingHiddenMarketplace=null;
    void refreshHiddenMarketplaceContent().then(render);
  });

  function visibleRecords() {
    const query = normalizeArabic($('marketSearchInput')?.value || '');
    return marketRecords().filter(item => {
      const searchable = [
        item.title, item.name, item.body, item.location, item.source,
        Array.isArray(item.tags) ? item.tags.join(' ') : item.tags,
        LABELS[item.marketCategory] || ''
      ].join(' ');
      let categoryMatch = true;
      if (activeCategory === 'coffee_honey') {
        const searchableTerms=normalizeArabic(searchable).split(/[^\u0621-\u064A\u0660-\u0669a-z0-9]+/i).filter(Boolean);
        categoryMatch = ['coffee','honey'].includes(item.marketCategory) || ['بن','قهو','قهوة','عسل','سدر','coffee','honey'].some(term=>searchableTerms.includes(term));
      } else if (activeCategory === 'family_shop') {
        categoryMatch = ['family','shop','food','weekly_market'].includes(item.marketCategory);
      } else if (activeCategory === 'artisan_service') {
        categoryMatch = ['artisan','craft','service','driver','weekly_market'].includes(item.marketCategory);
      } else if (['electronics','phones','solar'].includes(activeCategory)) {
        categoryMatch = item.marketCategory === activeCategory;
      } else if (activeCategory === 'book') {
        categoryMatch = ['book','books'].includes(item.marketCategory);
      } else if (activeCategory === 'book_sale') {
        categoryMatch = ['book','books'].includes(item.marketCategory) && item.bookMode !== 'exchange';
      } else if (activeCategory === 'book_exchange') {
        categoryMatch = ['book','books'].includes(item.marketCategory) && item.bookMode === 'exchange';
      }
      const verificationMatch = !verifiedOnly || (item.isLocalDirectory === true ? item.placeVerified === true : item.verified === true);
      const isHidden = item.isLocalDirectory !== true && hiddenMarketplaceIds.has(String(item.id || ''));
      const hiddenMatch = showHiddenMarketplace ? isHidden : !isHidden;
      return categoryMatch && verificationMatch && hiddenMatch && (!query || matchesSearchQuery(searchable,query));
    });
  }

  function renderFilters() {
    const root = $('marketCategoryFilters');
    if (!root) return;
    const bookActions = document.querySelector('.market-book-quick-actions');
    root.replaceChildren();
    const translated = MARKET_FILTER_COPY[marketLanguage()] || MARKET_FILTER_COPY.AR;
    const filters = ['all','coffee_honey','family_shop','artisan_service','electronics','phones','solar','book'];
    const bookSelected = ['book','book_sale','book_exchange'].includes(activeCategory);
    const categoryRail = element('div','market-category-scroll');
    categoryRail.setAttribute('role','group');
    categoryRail.setAttribute('aria-label',translated.all);
    filters.forEach(value => {
      const button = element('button', 'market-filter' + ((activeCategory === value || (value === 'book' && bookSelected)) ? ' active' : ''), translated[value]);
      button.type = 'button';
      button.dataset.marketFilter = value;
      button.setAttribute('aria-pressed', String(activeCategory === value || (value === 'book' && bookSelected)));
      categoryRail.append(button);
    });
    root.append(categoryRail);
    const verified = element('button', 'market-filter market-verified-filter' + (verifiedOnly ? ' active' : ''), translated.verified);
    verified.type = 'button';
    verified.dataset.marketVerified = 'true';
    verified.setAttribute('aria-pressed', String(verifiedOnly));
    root.append(verified);
    const hiddenButton=element('button','market-filter market-hidden-filter'+(showHiddenMarketplace?' active':''),translated.hidden);
    hiddenButton.type='button';hiddenButton.dataset.marketHidden='true';hiddenButton.setAttribute('aria-pressed',String(showHiddenMarketplace));
    hiddenButton.addEventListener('click',()=>{showHiddenMarketplace=!showHiddenMarketplace;renderFilters();render();});
    root.append(hiddenButton);

    const controls = root.parentElement;
    const search = $('marketSearchInput');
    if (bookActions) {
      bookActions.hidden = !bookSelected;
      if (bookSelected) {
        $('marketQuickBookSale')?.replaceChildren(translated.bookSale);
        $('marketQuickBookExchange')?.replaceChildren(translated.bookExchange);
        $('marketAddBookButton')?.replaceChildren(translated.addBook);
        root.append(bookActions);
      } else if (controls && search) {
        controls.insertBefore(bookActions, search);
      }
    }
    const bookShelf = document.querySelector('#view-market > .library-section');
    if (bookShelf) bookShelf.hidden = !bookSelected;
    $('marketQuickBookSale')?.setAttribute('aria-pressed', String(activeCategory === 'book_sale'));
    $('marketQuickBookExchange')?.setAttribute('aria-pressed', String(activeCategory === 'book_exchange'));
  }

  async function setMarketplaceImage(image, id) {
    try {
      const response = await fetch(WORKER + '/identity/media?id=' + encodeURIComponent(id), {
        method: 'GET', headers: { Accept: 'application/json' }, cache: 'no-store'
      });
      const result = await response.json().catch(() => ({}));
      if (response.ok && typeof result.dataUrl === 'string' && result.dataUrl.startsWith('data:image/')) {
        image.src = result.dataUrl;
      } else image.remove();
    } catch { image.remove(); }
  }

  function renderCard(item) {
    const copy = marketCopy();
    const categoryLabels = FILTER_LABELS[marketLanguage()] || FILTER_LABELS.AR;
    const card = element('article', 'market-card');
    card.dataset.marketId = String(item.id || '');
    if (item.ownerId) card.dataset.ownerUserId = String(item.ownerId);
    card.dataset.marketStatus = item.isLocalDirectory
      ? (item.placeVerified === true ? 'place-verified' : 'needs-confirmation')
      : (item.verified === true ? 'seller-verified' : 'community-listing');
    card.dataset.marketSource = item.isLocalDirectory === true ? 'directory' : 'community';
    if (Number(item.directorySourceCount) > 1) {
      card.dataset.directoryMergedCount = String(item.directorySourceCount);
    }
    const imageIds = Array.isArray(item.imageIds) ? item.imageIds : [];
    if (imageIds.length && typeof imageIds[0] === 'string') {
      const image = element('img', 'market-card-image');
      image.alt = item.title || item.name || copy.title;
      image.loading = 'lazy'; image.decoding = 'async';
      setMarketplaceImage(image, imageIds[0]);
      card.append(image);
    }
    const head = element('div', 'market-card-head');
    const category = element('span', 'market-card-category', categoryLabels[item.marketCategory] || copy.local);
    head.append(category);
    if (!item.isLocalDirectory) head.append(element('time', 'market-card-date', dateLabel(item.createdAt)));
    if (item.autoPublished === true) head.append(element('span', 'market-card-publish-state', copy.auto));
    if (item.verified === true) head.append(element('span', 'market-card-verified', copy.verified));
    const title = setAutoDirection(element('h3', 'market-card-title', item.title || item.name || copy.title));
    const owner = setAutoDirection(element('p', 'market-card-owner', item.isLocalDirectory
      ? (item.placeVerified === true ? copy.directoryVerifiedBadge : copy.directoryBadge)
      : item.name || copy.owner));
    const body = setAutoDirection(element('p', 'market-card-body', item.body || copy.body));
    const meta = element('div', 'market-card-meta');
    if (item.location) meta.append(setAutoDirection(element('bdi', 'market-card-location', item.location)));
    if (item.marketPrice > 0) meta.append(element('strong', 'market-card-price', Number(item.marketPrice).toLocaleString(localeForMarket(), { maximumFractionDigits: 2 }) + ' ' + (item.marketCurrency || 'YER')));
    if (item.discountPercent > 0) meta.append(element('span', 'market-card-discount', String(item.discountPercent) + '% ' + (marketLanguage()==='AR'?'خصم':marketLanguage()==='EN'?'off':marketLanguage()==='TR'?'indirim':'de réduction')));
    if (item.source) {
      const sourceLabel = element('span', 'market-card-source-label', copy.source);
      const sourceValue = setAutoDirection(element('bdi', 'market-card-source-value', item.source));
      meta.append(sourceLabel, sourceValue);
    }
    if (Number(item.rating) > 0) {
      const reviewCount = Number(item.reviewCount) > 0
        ? ' · ' + Number(item.reviewCount).toLocaleString(localeForMarket())
        : '';
      meta.append(element('span', 'market-card-rating', copy.rating + ': ' + Number(item.rating).toFixed(1) + reviewCount));
    }
    card.append(head, title, owner, body);
    if (meta.childElementCount) card.append(meta);

    const departmentContacts = (Array.isArray(item.contacts) ? item.contacts : []).filter(entry => {
      const phone=String(entry?.phone||'').replace(/[^\d+]/g,'');
      return /^\+?[0-9]{7,15}$/.test(phone) && String(entry?.label||'').trim();
    }).slice(0,5);
    const contactIsDisplayable = item.contactPublic === true &&
      item.contactPublicValue &&
      (!item.isLocalDirectory || (item.contactVerified === true && item.placeVerified === true)) &&
      !departmentContacts.some(entry=>String(entry.phone||'').replace(/[^\d]/g,'')===String(item.contactPublicValue||'').replace(/[^\d]/g,''));
    if (departmentContacts.length) {
      const group=element('section','market-shop-department-contact');
      group.append(element('strong','market-shop-department-title','أقسام التواصل'));
      const actions=element('div','market-card-actions');
      departmentContacts.forEach(entry=>{
        const digits=String(entry.phone).replace(/\D/g,'');
        const link=element('a','market-contact-link market-shop-department-link',entry.label);
        link.href='tel:+'+digits;link.rel='nofollow';
        link.setAttribute('aria-label','اتصال '+entry.label);
        actions.append(link);
      });
      group.append(actions);card.append(group);
    }
    const shopSocialLinks = (Array.isArray(item.socialLinks) ? item.socialLinks : []).filter(entry => {
      const platform=String(entry?.platform||'').toLowerCase(),raw=String(entry?.url||'');
      const hosts={facebook:['facebook.com','m.facebook.com','fb.com'],instagram:['instagram.com'],whatsapp:['whatsapp.com','whatsapp.net']};
      if(!hosts[platform]||raw.length>500)return false;
      try{
        const url=new URL(raw);
        return url.protocol==='https:'&&!url.username&&!url.password&&(!url.port||url.port==='443')&&
          hosts[platform].includes(url.hostname.toLowerCase().replace(/^www\./,''))&&
          (platform!=='whatsapp'||url.pathname.startsWith('/channel/'));
      }catch{return false}
    }).slice(0,3);
    if(shopSocialLinks.length){
      const group=element('section','market-shop-social-links');
      group.append(element('strong','market-shop-department-title','حسابات المتجر الرسمية'));
      const links=element('div','market-card-actions');
      const labels={facebook:'فيسبوك',instagram:'إنستغرام',whatsapp:'قناة واتساب'};
      shopSocialLinks.forEach(entry=>{
        const link=element('a','market-contact-link market-shop-social-link',labels[entry.platform]);
        link.href=entry.url;link.target='_blank';link.rel='noopener noreferrer nofollow';
        links.append(link);
      });
      group.append(links);card.append(group);
    }
    if (contactIsDisplayable) {
      const contact = String(item.contactPublicValue).trim();
      const actions = element('div', 'market-card-actions');
      if (/^\+?[0-9\s().-]{7,24}$/.test(contact)) {
        const digits = contact.replace(/\D/g, '');
        const link = element('a', 'market-contact-link', copy.call);
        link.href = 'tel:+' + digits;
        link.setAttribute('rel', 'nofollow');
        actions.append(link);
        if (digits.length >= 7 && digits.length <= 15) {
          const whatsapp = element('a', 'market-contact-link market-whatsapp-link', 'WhatsApp');
          whatsapp.href = 'https://wa.me/' + digits;
          whatsapp.target = '_blank'; whatsapp.rel = 'noopener noreferrer nofollow';
          actions.append(whatsapp);
        }
      } else {
        actions.append(setAutoDirection(element('span', 'market-card-contact-text', contact)));
      }
      card.append(actions);
    } else if (!departmentContacts.length) {
      card.append(element('p', 'market-private-note', item.isLocalDirectory
        ? (item.contactPublic ? copy.directoryContactPending : copy.directoryContactUnavailable)
        : copy.private));
    }

    const actions = element('div', 'market-card-actions');
    const adminContact = element('button', 'market-report-button market-admin-contact-button', item.isLocalDirectory ? copy.directoryCorrection : copy.admin);
    adminContact.type = 'button';
    adminContact.addEventListener('click', () => {
      const details = [
        item.isLocalDirectory ? copy.directoryCorrection : copy.inquiry,
        copy.id + String(item.id || copy.unavailable),
        copy.listingTitle + String(item.title || item.name || copy.unavailable),
        copy.category + String(categoryLabels[item.marketCategory] || copy.local),
        copy.location + String(item.location || copy.unavailable),
        contactIsDisplayable ? copy.published + String(item.contactPublicValue) : ''
      ].filter(Boolean).join('\n');
      if (item.isLocalDirectory) {
        window.HubaishAdminContact?.open(copy.directoryCorrection, details);
      } else {
        window.HubaishAdminContact?.open(copy.admin, details);
      }
    });
    actions.append(adminContact);
    if (!item.isLocalDirectory && item.id) {
      const blocked=hiddenMarketplaceIds.has(String(item.id));
      const visibility=element('button','market-hide-content-button',blocked?copy.unhide:copy.hide);
      visibility.type='button';visibility.setAttribute('aria-pressed',String(blocked));
      visibility.addEventListener('click',async()=>{
        const account=window.HubaishAccount;
        if(!account?.getCurrentUser?.()){account?.requireLogin?.();return;}
        visibility.disabled=true;
        try{
          await account.fetchWithSession(WORKER+'/identity/account/blocks',{
            method:blocked?'DELETE':'POST',
            headers:{'Content-Type':'application/json'},
            body:JSON.stringify({contentType:'marketplace',contentId:String(item.id)})
          });
          if(blocked)hiddenMarketplaceIds.delete(String(item.id));else hiddenMarketplaceIds.add(String(item.id));
          render();
        }catch(error){
          visibility.disabled=false;
          window.HubaishToast?.show?.(copy.hideFailed);
        }
      });
      actions.append(visibility);
    }
    if (item.mapsUrl) {
      try {
        const mapUrl=new URL(item.mapsUrl);
        if (mapUrl.protocol==='https:' && ['google.com','www.google.com','maps.google.com','maps.app.goo.gl'].includes(mapUrl.hostname)) {
          const mapLink=element('a','market-contact-link market-map-link',copy.map);
          mapLink.href=mapUrl.href;mapLink.target='_blank';mapLink.rel='noopener noreferrer nofollow';
          actions.append(mapLink);
        }
      } catch {}
    }
    if (['book','books'].includes(item.marketCategory)) {
      const mode = item.bookMode === 'exchange' ? copy.exchange : copy.sale;
      meta.append(element('span', '', mode));
      if (Number(item.bookPrice) > 0) meta.append(element('span', '', Number(item.bookPrice).toLocaleString(localeForMarket()) + ' ' + (item.bookCurrency || 'YER')));
      const addBook = element('button', 'market-qr-button', copy.addBook);
      addBook.type = 'button';
      addBook.addEventListener('click', () => window.HubaishLibrary?.addBook(item));
      actions.append(addBook);
    }
    const share = element('button', 'market-share-button', copy.share);
    share.type = 'button';
    share.addEventListener('click', async () => {
      const text = [item.title || item.name, item.body, item.location, contactIsDisplayable ? item.contactPublicValue : '', item.mapsUrl || ''].filter(Boolean).join('\n');
      try {
        if (navigator.share) await navigator.share({ title: item.title || copy.shareTitle, text });
        else if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          setStatus(copy.copied, 'success');
        } else setStatus(text, 'info');
      } catch (error) {
        if (error?.name !== 'AbortError') setStatus(copy.shareError, 'error');
      }
    });
    actions.append(share);
    if (!item.isLocalDirectory) {
      const qr = element('button', 'market-qr-button', copy.qr);
      qr.type = 'button';
      qr.addEventListener('click', () => window.HubaishLifeTools?.showBusinessCard(item));
      actions.append(qr);
      const report = element('button', 'market-report-button', copy.report);
      report.type = 'button';
      report.addEventListener('click', () => window.HubaishLifeTools?.reportRecord('marketplace', item.id));
      actions.append(report);
      if (item.ownerId) {
        const reportUser = element('button', 'market-report-button', 'إبلاغ عن المستخدم');
        reportUser.type = 'button';
        reportUser.addEventListener('click', () => window.HubaishUserModeration?.reportUser(item.ownerId));
        const blockUser = element('button', 'market-report-button', 'حظر المستخدم');
        blockUser.type = 'button';
        blockUser.addEventListener('click', async () => {
          blockUser.disabled = true;
          try {
            const done = await window.HubaishUserModeration?.blockUser(item.ownerId, item.name || item.title);
            if (!done) blockUser.disabled = false;
          } catch {
            blockUser.disabled = false;
            window.HubaishToast?.show?.('تعذر حظر المستخدم حالياً.');
          }
        });
        actions.append(reportUser, blockUser);
      }
    }
    const sourceUrl = safeSourceUrl(item.sourceUrl);
    if (sourceUrl && sourceUrl !== item.mapsUrl) {
      const source = element('a', 'market-source-link', copy.sourceOpen);
      source.href = sourceUrl;
      source.target = '_blank';
      source.rel = 'noopener noreferrer';
      actions.append(source);
    }
    card.append(actions);
    return card;
  }

  function setStatus(message, state = 'info') {
    const status = $('marketDirectoryStatus');
    if (!status) return;
    status.textContent = message;
    status.dir = 'auto';
    status.dataset.state = state;
  }

  function render() {
    const root = $('marketDirectory');
    if (!root) return;
    root.replaceChildren();
    const results = visibleRecords();
    const copy = marketCopy();
    const count = $('marketDirectoryCount');
    if (count) {
      const localCount = results.filter(item => item.isLocalDirectory === true).length;
      const communityCount = results.length - localCount;
      const formatCount = value => value.toLocaleString(localeForMarket());
      const formatPlaceCount = value => marketLanguage()==='AR' ? (value===1?'مكان واحد':value===2?'مكانان':value>=3&&value<=10?value.toLocaleString('ar-YE')+' أماكن':value.toLocaleString('ar-YE')+' مكاناً') : formatCount(value)+' '+copy.placeCount;
      count.textContent = results.length
        ? [
            localCount ? formatPlaceCount(localCount) : '',
            communityCount ? formatCount(communityCount) + ' ' + copy.count : ''
          ].filter(Boolean).join(' · ')
        : copy.noResults;
      count.dataset.placeCount = String(localCount);
      count.dataset.communityCount = String(communityCount);
    }
    if (!results.length) {
      const empty = element('div', 'market-empty');
      const hasDirectory=marketRecords().length>0;
      empty.append(
        element('strong', '', showHiddenMarketplace ? copy.hiddenEmpty : hasDirectory ? copy.noCategory : copy.noListings),
        element('p', '', hasDirectory ? copy.changeFilter : copy.emptyListings)
      );
      const add = element('button', 'btn-primary', copy.submitListing);
      add.type = 'button';
      add.dataset.marketSubmit = 'true';
      empty.append(add);
      root.append(empty);
      return;
    }
    const grid = element('div', 'market-card-grid');
    results.slice(0, 120).forEach((item,index) => {
      const card=renderCard(item);
      card.style.setProperty('--market-card-index',String(index));
      grid.append(card);
    });
    root.append(grid);
  }

  function moveSubmissionForm() {
    const form = $('marketListingForm');
    const target = $('marketFormContent');
    const card = form?.closest('.knowledge-submission-panel');
    if (card && target && card.parentElement !== target) target.append(card);
    if (card) card.hidden = true;
    return { form, card };
  }

  function setSubmissionStatus(form, message, state) {
    const note = form.querySelector('[aria-live]');
    if (!note) return;
    note.textContent = message;
    if (state) note.dataset.state = state;
    else delete note.dataset.state;
  }

  async function submitListing(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (form.dataset.submitting === 'true') return;
    const account = window.HubaishAccount;
    if (!account?.requireLogin?.()) {
      setSubmissionStatus(form, 'يمكنك تصفح السوق كزائر. سجّل الدخول بحساب بائع لإرسال إعلان.', 'error');
      return;
    }
    const currentUser = account.getCurrentUser?.();
    if (currentUser?.role !== 'seller') {
      setSubmissionStatus(form, 'إرسال الإعلانات مخصص لحسابات البائعين. افتح حسابك واختر «ترقية حسابي إلى بائع»، ثم أعد المحاولة.', 'error');
      account.open?.();
      return;
    }
    const button = form.querySelector('button[type="submit"]');
    form.dataset.submitting = 'true';
    if (button) button.disabled = true;

    const value = (name, max) => String(form.querySelector('[name="' + name + '"]')?.value || '').trim().slice(0, max);
    const payload = {
      type: 'marketplace',
      website: value('website', 200),
      name: value('name', 120),
      title: value('title', 180),
      marketCategory: value('marketCategory', 40),
      bookMode: value('bookMode', 20) || 'sale',
      bookPrice: Number(value('bookPrice', 24)) || 0,
      bookCurrency: value('bookCurrency', 6) || 'YER',
      location: value('location', 120),
      body: value('body', 3000),
      source: value('source', 1000),
      contact: value('contact', 160),
      publicContact: form.querySelector('[name="publicContact"]')?.checked === true,
      publishConsent: form.querySelector('[name="publishConsent"]')?.checked === true
    };

    let timer = 0;
    try {
      if (!payload.name || !payload.title || !payload.body || !payload.location || !payload.contact) {
        throw new Error('أكمل اسم المعلن والعنوان والتفاصيل والموقع ووسيلة التواصل.');
      }
      if (!Object.prototype.hasOwnProperty.call(LABELS, payload.marketCategory) || payload.marketCategory === 'all') {
        throw new Error('اختر تصنيفاً صالحاً للإعلان.');
      }
      if (payload.marketCategory === 'book' && (!['sale','exchange'].includes(payload.bookMode) || !Number.isFinite(payload.bookPrice) || payload.bookPrice < 0 || !['YER','SAR','USD'].includes(payload.bookCurrency))) {
        throw new Error('تحقق من نوع عرض الكتاب والسعر والعملة.');
      }
      if (!payload.publishConsent) {
        throw new Error('يلزم تأكيد صحة بيانات الإعلان وامتلاك حق نشرها.');
      }

      const controller = new AbortController();
      timer = window.setTimeout(() => controller.abort(), 20000);
      setSubmissionStatus(form, 'يجري إرسال الإعلان إلى فحص الحماية…', 'loading');
      if (!window.HubaishAccount?.fetchWithSession) {
        throw new Error('سجّل الدخول بالبريد الإلكتروني لإرسال إعلان السوق.');
      }
      const result = await window.HubaishAccount.fetchWithSession(WORKER + API_PATH, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal
      }, 20000);
      if (result.status !== 'pending' || result.autoPublished === true) throw new Error('لم يؤكد الخادم إدراج الإعلان في قائمة مراجعة المشرف.');
      form.reset();
      setSubmissionStatus(form, 'تم استلام طلب الإعلان. لن يظهر للعامة قبل مراجعته واعتماده من المشرف.', 'success');
      window.dispatchEvent(new CustomEvent('hubaish:marketplace-updated'));
    } catch (error) {
      const message = error?.name === 'AbortError'
        ? 'انتهت مهلة الاتصال. حاول إرسال الإعلان مرة أخرى.'
        : error?.message || 'تعذر إرسال الإعلان. حاول مرة أخرى.';
      setSubmissionStatus(form, message, 'error');
    } finally {
      if (timer) window.clearTimeout(timer);
      delete form.dataset.submitting;
      if (button) button.disabled = false;
    }
  }

  function bindSubmissionForm(form) {
    if (!form || form.dataset.marketSubmitReady === 'true') return;
    form.dataset.marketSubmitReady = 'true';
    const category = form.querySelector('[name="marketCategory"]');
    const bookFields = $('bookListingFields');
    const syncBookFields = () => {
      if (bookFields) bookFields.hidden = category?.value !== 'book';
    };
    category?.addEventListener('change', syncBookFields);
    syncBookFields();
    form.addEventListener('reset', () => window.setTimeout(syncBookFields, 0));
    form.addEventListener('submit', submitListing);
  }

  function openBookSubmissionForm() {
    const form = $('marketListingForm');
    const category = form?.querySelector('[name="marketCategory"]');
    if (category) {
      category.value = 'book';
      category.dispatchEvent(new Event('change', { bubbles: true }));
    }
    openSubmissionForm();
  }

  function setBookFilter(category) {
    activeCategory = category;
    renderFilters();
    render();
    const button = $('marketCategoryFilters')?.querySelector('[data-market-filter="' + category + '"]');
    button?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    $('marketDirectoryTitle')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openSubmissionForm() {
    const { form, card } = moveSubmissionForm();
    if (!form || !card) return;
    card.hidden = false;
    card.classList.add('market-form-is-open');
    card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    form.querySelector('input[name="title"]')?.focus({ preventScroll: true });
  }

  function openItem(id) {
    const item = marketRecords().find(row => String(row.id) === String(id));
    if (!item) return false;
    document.querySelector('.nav-btn[data-tab="market"]')?.click();
    render();
    window.requestAnimationFrame(() => {
      const card = Array.from(document.querySelectorAll('#marketDirectory [data-market-id]')).find(node => node.dataset.marketId === String(id));
      card?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card?.classList.add('market-card-highlight');
    });
    return true;
  }

  function normalizeSellerCategory(value) {
    const category = String(value || '').toLowerCase();
    if (['coffee','honey','food','craft','service','books','book','electronics','phones','solar'].includes(category)) return category === 'books' ? 'book' : category;
    if (['shop','family','family_shop'].includes(category)) return category === 'family_shop' ? 'family' : category;
    if (['artisan','crafts'].includes(category)) return 'craft';
    return 'service';
  }

  function sellerMarketRecords(shops) {
    const output = [];
    (Array.isArray(shops) ? shops : []).forEach(shop => {
      const products = Array.isArray(shop.products) ? shop.products : [];
      const discounts = Array.isArray(shop.discounts) ? shop.discounts : [];
      const base = {
        type:'marketplace',name:shop.name||'',location:shop.uzlahName||'',
        contactPublic:Boolean(shop.contact),contactPublicValue:shop.contact||'',
        verified:shop.verified===true,mapsUrl:shop.mapsUrl||'',
        shopDescription:shop.description||'',shopId:shop.id,
        contacts:Array.isArray(shop.contacts)?shop.contacts.slice(0,5):[],
        socialLinks:Array.isArray(shop.socialLinks)?shop.socialLinks.slice(0,3):[]
      };
      if (!products.length) {
        output.push({
          ...base,id:shop.id,title:shop.name||'',body:shop.description||'',
          marketCategory:normalizeSellerCategory(shop.category),
          imageIds:Array.isArray(shop.images)?shop.images:[]
        });
        return;
      }
      products.forEach(product => {
        const relatedDiscounts = discounts.filter(item => item.product_id===product.id || item.productId===product.id);
        output.push({
          ...base,id:product.id,title:product.title||shop.name||'',
          body:product.description||shop.description||'',
          marketCategory:normalizeSellerCategory(product.category||shop.category),
          imageIds:Array.isArray(product.imageIds)&&product.imageIds.length?product.imageIds:(Array.isArray(shop.images)?shop.images:[]),
          marketPrice:Number(product.price)||0,marketCurrency:product.currency||'YER',
          discountPercent:relatedDiscounts.length?Math.max(...relatedDiscounts.map(item=>Number(item.percent)||0)):0,
          discounts:relatedDiscounts,bookMode:'sale'
        });
      });
    });
    return output;
  }

  async function fetchWorkerJson(url) {
    const account=window.HubaishAccount,currentUser=account?.getCurrentUser?.();
    if(['buyer','seller'].includes(String(currentUser?.type||''))&&account?.fetchWithSession){
      return account.fetchWithSession(url,{method:'GET',headers:{Accept:'application/json'},cache:'no-store'},10000);
    }
    if (window.HubaishApi?.fetchJSON) {
      return window.HubaishApi.fetchJSON(url,{
        method:'GET',headers:{Accept:'application/json'},cache:'no-store'
      },10000);
    }
    const response=await fetch(url,{method:'GET',headers:{Accept:'application/json'},cache:'no-store'});
    const body=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(body.error||'تعذر تحميل البيانات.');
    return body;
  }

  async function load({ silent = false } = {}) {
    const cached = readCache();
    if (cached && !records.length) {
      records = cached.items.filter(item => item && item.type === 'marketplace');
      renderFilters();
      render();
      if (cached.updatedAt) setStatus('عرض نسخة محفوظة من ' + dateLabel(cached.updatedAt), 'stale');
    }
    if (!silent && !records.length && !LOCAL_DIRECTORY.length) {
      const root = $('marketDirectory');
      if (root) {
        root.replaceChildren();
        const skeleton = element('div', 'market-skeleton');
        for (let i = 0; i < 3; i++) skeleton.append(element('span', 'market-skeleton-card'));
        root.append(skeleton);
      }
      setStatus(/^en(?:-|$)/i.test(document.documentElement.lang||'')?'Loading approved listings…':'يجري تحميل الإعلانات المعتمدة…');
    }

    try {
      const [marketResult, sellerResult] = await Promise.allSettled([
        fetchWorkerJson(WORKER + API_PATH),
        fetchWorkerJson(WORKER + '/identity/public/shops')
      ]);
      if (marketResult.status === 'rejected' && sellerResult.status === 'rejected') {
        throw marketResult.reason || sellerResult.reason || new Error('Market data is unavailable.');
      }
      const payload = marketResult.status === 'fulfilled' ? marketResult.value : { submissions: [], listDegraded: true };
      const items = Array.isArray(payload.submissions) ? payload.submissions : [];
      const communityRecords = items.filter(item =>
        item && item.type === 'marketplace' &&
        typeof item.title === 'string' &&
        typeof item.body === 'string'
      );
      const sellerShops = sellerResult.status === 'fulfilled' && Array.isArray(sellerResult.value.shops)
        ? sellerResult.value.shops : [];
      records = [...communityRecords, ...sellerMarketRecords(sellerShops)];
      writeCache(records, new Date().toISOString());
      renderFilters();
      render();
      window.dispatchEvent(new CustomEvent('hubaish:marketplace-loaded'));
      window.HubaishLibrary?.refresh?.();
      const degraded = payload.listDegraded === true || marketResult.status === 'rejected' || sellerResult.status === 'rejected';
      const english = /^en(?:-|$)/i.test(document.documentElement.lang||'');
      setStatus(
        degraded
          ? (english ? 'Some market sources are temporarily unavailable. Showing the data that loaded.' : 'بعض مصادر السوق غير متاحة مؤقتاً. عُرضت البيانات التي تم تحميلها.')
          : (english ? 'Approved community listings and seller shops updated.' : 'تم تحديث إعلانات المجتمع والمتاجر المعتمدة.'),
        degraded ? 'warning' : 'success'
      );
      window.dispatchEvent(new CustomEvent('hubaish:marketplace-updated'));
    } catch (error) {
      if (records.length) {
        render();
        setStatus(/^en(?:-|$)/i.test(document.documentElement.lang||'')?'Connection unavailable. Showing listings saved on this device.':'الاتصال غير متاح. تعرض القائمة المحفوظة على هذا الجهاز.', 'stale');
      } else {
        render();
        setStatus(/^en(?:-|$)/i.test(document.documentElement.lang||'')?(error?.name==='AbortError'?'The request timed out. Try refreshing.':'The market is temporarily unavailable.'):(error?.name==='AbortError'?'انتهت مهلة الاتصال. حاول التحديث.':'تعذر الوصول إلى السوق الآن.'),'error');
      }
    }
  }

  function bindMarketActionDelegation() {
    if (document.documentElement.dataset.marketActionDelegation === 'ready') return;
    document.documentElement.dataset.marketActionDelegation = 'ready';
    document.addEventListener('click', event => {
      const drawerTrigger = document.getElementById('marketAddButton');
      const bookButton = event.target?.closest?.('#marketAddBookButton');
      if (bookButton) {
        event.preventDefault();
        event.stopImmediatePropagation();
        openBookSubmissionForm();
        if (drawerTrigger) drawerTrigger.click();
        return;
      }
      const listingButton = event.target?.closest?.('#marketAddButton,#uxOpenMarketForm,[data-market-submit]');
      if (!listingButton) return;
      openSubmissionForm();
      if (listingButton.dataset.marketSubmit === 'true' && drawerTrigger) {
        event.preventDefault();
        event.stopImmediatePropagation();
        drawerTrigger.click();
      }
    }, true);
  }

  function init() {
    if (initialized || !$('marketDirectory')) return;
    initialized = true;
    $('marketSearchInput')?.addEventListener('input', render);
    $('marketCategoryFilters')?.addEventListener('click', event => {
      if(event.target.closest('[data-market-hidden]')){showHiddenMarketplace=!showHiddenMarketplace;renderFilters();render();return;}
      const verifiedButton = event.target.closest('[data-market-verified]');
      if (verifiedButton) {
        verifiedOnly = !verifiedOnly;
        renderFilters();
        render();
        window.dispatchEvent(new CustomEvent('hubaish:market-verified-filter-change',{detail:{enabled:verifiedOnly}}));
        return;
      }
      const button = event.target.closest('[data-market-filter]');
      if (!button) return;
      activeCategory = button.dataset.marketFilter || 'all';
      renderFilters();
      render();
    });
    $('marketQuickBookSale')?.addEventListener('click', () => setBookFilter('book_sale'));
    $('marketQuickBookExchange')?.addEventListener('click', () => setBookFilter('book_exchange'));
    $('marketExchangeShortcut')?.addEventListener('click', () => {
      if (typeof window.HubaishOpenDailyTool === 'function') window.HubaishOpenDailyTool('exchange');
      else {
        document.querySelector('[data-community-action="exchange"]')?.click();
        document.getElementById('exchangeTitle')?.scrollIntoView({behavior:'smooth',block:'start'});
      }
    });
    bindMarketActionDelegation();
    const { form } = moveSubmissionForm();
    bindSubmissionForm(form);
    $('marketRefreshButton')?.addEventListener('click', () => load());
    document.addEventListener('hubaish:marketplace-updated', () => load({ silent: true }));
    window.addEventListener('hubaish:languagechange',renderFilters);
    renderFilters();
    void refreshHiddenMarketplaceContent().then(render);
    render();
    setStatus(marketLanguage()==='EN'?'Showing public Hubaish places while approved listings load.':'يظهر دليل الأماكن العامة أثناء تحميل إعلانات السوق المعتمدة.','info');
    load();
  }

  window.HubaishMarket = {
    init,
    refresh: load,
    openSubmissionForm,
    openBookSubmissionForm,
    setBookFilter,
    openItem,
    getRecords: () => records.slice()
  };
})();
