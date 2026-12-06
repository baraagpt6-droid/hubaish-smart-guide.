'use strict';

const STORAGE_KEY = 'hubaish_pwa_state_v1';
const MAX_BACKUP_BYTES = 1024 * 1024;
const YEMEN_TIME_ZONE = 'Asia/Aden';
const YEMEN_LAT = 14.1167;
const YEMEN_LNG = 44.0833;
const YEMEN_UTC_OFFSET_HOURS = 3;

const UZAL_22 = [
  'ربع ظلمة', 'جبل عميقة', 'بني معين', 'بني الضاحيتين', 'صائر', 'جبل خضراء',
  'نقيل العقاب', 'الفراعي', 'السلق', 'وادي المعقاب', 'الجعافرة', 'شباع',
  'الذارحي', 'التفادي', 'كومان', 'الوطئة', 'قحزة', 'المشيرق', 'الصدر',
  'العارضة', 'بني شبيب', 'الناحية'
];

const DEFAULT_HISTORY = [
  { id: 'h1', era: 'ancient', period: 'قبل الإسلام • رواية تحتاج تدقيقاً أثرياً', title: 'الجذور القديمة والحصون والصهاريج', body: 'تربط بعض الكتابات المحلية اسم حبيش بأصول حميرية أو سبئية، وتتناقل روايات عن حصون وصهاريج ومدرجات قديمة. لا يتوفر حتى الآن مسح أثري منشور يؤرخ هذه المنشآت في كل مواقع المديرية؛ لذلك يعرض هذا الربط بوصفه فرضية بحثية لا حقيقة محسومة.', status: 'local', source: 'كتاب نفيس الثمن في أسباب مسميات مديريات ومحافظات اليمن، مع الحاجة إلى تحقق أثري مستقل', sourceUrl: 'https://www.nafsam.org/ar/wp-content/uploads/2022/05/2022-05-28_01-12-25_532941-nafsam.pdf' },
  { id: 'h2', era: 'ancient', period: 'القرن الرابع الهجري وما بعده • نص محقق وحاشية', title: 'حبيش في شروح كتب الهمداني', body: 'يقدم كتاب صفة جزيرة العرب إطاراً مهماً لجغرافية اليمن القديمة. وفي حاشية تحقيق محمد الأكوع ترد إحالات إلى اسم حبيش وجبل حبيش ضمن ضبط المواضع. ينبغي التمييز بين نص الهمداني نفسه وبين تعليقات المحقق، وعدم اعتبار الإحالة وحدها دليلاً على حدود المديرية الحديثة.', status: 'documented', source: 'صفة جزيرة العرب، حاشية التحقيق، صفحة 197 في النسخة الرقمية', sourceUrl: 'https://ablibrary.net/book_content/b/9942/205' },
  { id: 'h4', scope: 'unverified_location', era: 'ancient', period: 'العصور الإسلامية • رواية محلية', title: 'المساجد والمدارس والحركة العلمية', body: 'تتداول الذاكرة المحلية أخبار مساجد قديمة ومجالس تعليم في ظُلمة وبني سيف والأشعوب. لم تتوفر فهارس منشورة أو تواريخ تأسيس موثقة لهذه المواقع أثناء إعداد هذه النسخة؛ ويحتاج هذا المحور إلى مقابلات مع الأهالي، وتصوير النقوش والوثائق الوقفية إن وجدت.', status: 'local', source: 'روايات محلية أولية تحتاج جمع وثائق ومقابلات ميدانية' },
  { id: 'h5', era: 'modern', period: 'أبريل–مايو 1919م', title: 'انتفاضة حبيش ضد الحكم الإمامي', body: 'تورد دراسات صحفية تاريخية ومقتطفات من مذكرات وتقارير معاصرة مقاومة أبناء حبيش للحملة الإمامية سنة 1919م، وتذكر الشيخ محمد عائض العقاب ومواجهات في محيط حبيش. تختلف الروايات في بعض تفاصيل المعارك ومدتها؛ لذا يعرض الحدث مع إحالاته، لا بوصف كل رقم متداول حقيقة متفقاً عليها.', status: 'documented', source: 'دراسة الساحل الغربي عن انتفاضات إب، ومقال نشوان نيوز عن حبيش', sourceUrl: 'https://www.alsahil.net/news20987.html' },
  { id: 'h6', era: 'modern', period: '1357هـ / نحو 1938م وما بعده', title: 'التحول الإداري وظُلمة والعزل', body: 'تذكر مادة تاريخية عن مخلاف الحبيشية تغييرات إدارية سنة 1357هـ وربط المنطقة بلواء إب بعد أن كانت تتبع قضاء رداع. وتُعرّف البيانات الإدارية المتاحة ظُلمة مركزاً للمديرية، بينما تسجل قائمة الدليل 22 عزلة. وظلت المدرجات والبن والحبوب جزءاً من النشاط الزراعي المحلي، لكن قياس تطور الإنتاج الزراعي يحتاج إلى سلسلة إحصائية حديثة، كما تحتاج حدود العزل وقراها إلى مطابقة مع سجل رسمي.', status: 'documented', source: 'مادة تاريخية عن مخلاف الحبيشية والتقسيم الإداري', sourceUrl: 'https://www.thu-raein.com/index.php/ar/makhaleef-ar/hubaish-district-ar' }
];

const DEFAULT_PLACES = [
  { id: 'p2', cat: 'fort', title: 'حصن حبيش (جبل حبيش)', loc: 'جبل حبيش — الموقع الدقيق قيد التحقق', elevation: 'غير موثق ميدانياً', importance: 'معلم مرتبط باسم الجبل والمديرية في الرواية المحلية.', status: 'local', body: 'يرتبط اسم الحصن بجبل حبيش في الذاكرة المحلية. يحتاج وصف الأسوار والصهاريج، وتحديد موضعها وحدودها، إلى تصوير ميداني ومقارنة بالخرائط والسجلات الأثرية قبل اعتماد تفاصيل معمارية أو تاريخ بناء.' },
  { id: 'p3', cat: 'mosque', title: 'الجامع الكبير في ظُلمة', loc: 'مركز ظُلمة — العنوان التفصيلي قيد التوثيق', elevation: 'غير موثق ميدانياً', importance: 'معلم ديني واجتماعي في مركز المديرية.', status: 'local', body: 'يمثل الجامع الكبير نقطة مهمة في الحياة الدينية والاجتماعية في مركز ظُلمة. لا تتوفر في هذه النسخة وثيقة منشورة تثبت تاريخ البناء أو مراحل الترميم؛ يمكن إثراء البطاقة بصور الواجهة والنقوش وسجل الوقف بعد التحقق.' },
  { id: 'p4', cat: 'valley', title: 'وادي الدُّور ومدرجات البن', loc: 'وادي الدُّور — يحتاج تحديد حدوده', elevation: 'غير موثق ميدانياً', importance: 'مشهد زراعي مرتبط بالمدرجات والبن في الرواية المحلية.', status: 'local', body: 'تصف الروايات المحلية الوادي بمدرجاته الزراعية ومحاصيل البن والحبوب. تعتمد قيمة المكان على شبكة المدرجات ومصادر المياه والعمل الزراعي؛ وتحتاج أسماء القرى والروافد والارتفاعات إلى توثيق ميداني.' },
  { id: 'p5', cat: 'fort', title: 'حصن العارضة', loc: 'عزلة العارضة — الموضع الدقيق يحتاج تحققاً', elevation: 'غير موثق ميدانياً', importance: 'موقع حصني ضمن قائمة المعالم المقترحة للتوثيق.', status: 'local', body: 'يُدرج حصن العارضة ضمن أسماء المواقع التي يتداولها أبناء المنطقة. لم تتوفر إحداثيات أو دراسة منشورة تثبت تاريخ البناء أو مكوناته؛ ويستحسن توثيق مدخله وجدرانه وأي نقوش أو روايات مرتبطة به قبل كتابة تاريخ تفصيلي.' },
  { id: 'p6', cat: 'fort', title: 'حصن المنار', loc: 'الموقع والعزلة بحاجة إلى تأكيد', elevation: 'غير موثق ميدانياً', importance: 'موقع تراثي مقترح ضمن سجل الحصون.', status: 'local', body: 'تحتاج بطاقة حصن المنار إلى تحديد موضعه بالاسم المحلي والإحداثيات، ثم توثيق ما بقي من منشآته. لا تنسب إليه هذه النسخة تاريخاً أو ارتفاعاً غير مسند.' },
  { id: 'p7', cat: 'fort', title: 'حصن الشرف', loc: 'الموقع والعزلة بحاجة إلى تأكيد', elevation: 'غير موثق ميدانياً', importance: 'اسم حصن وارد في قائمة المواقع المقترحة.', status: 'local', body: 'يضاف حصن الشرف إلى سجل التراث المحلي بوصفه موقعاً يحتاج إلى التحقق. يمكن استكمال البطاقة بصور ميدانية ووصف التضاريس ومواد البناء وشهادات الأهالي.' },
  { id: 'p8', cat: 'mountain', title: 'جبل عميقة', loc: 'عميقة — يلزم تثبيت نقطة القمة', elevation: 'غير موثق ميدانياً', importance: 'مرتفع جبلي مرتبط بالذاكرة المحلية والمشهد الريفي.', status: 'local', body: 'يُعرف جبل عميقة ضمن أسماء المرتفعات المتداولة في حبيش. لا تعتمد هذه النسخة ارتفاعاً رقمياً أو مسار وصول؛ إذ يتطلب ذلك قياساً جغرافياً وتحديد نقطة القمة ومداخل الجبل.' },
  { id: 'p9', cat: 'mountain', title: 'جبل خضراء', loc: 'عزلة جبل خضراء — الارتفاع قيد التحقق', elevation: 'غير موثق ميدانياً', importance: 'مرتفع يحمل اسم إحدى العزل الواردة في قائمة الدليل.', status: 'local', body: 'يرتبط اسم جبل خضراء بالتقسيم المحلي وبالطبيعة الجبلية للمديرية. يمكن أن توثق البطاقة المدرجات والقرى القريبة ومصادر المياه بعد مراجعة الخرائط والزيارات الميدانية.' },
  { id: 'p10', cat: 'mountain', title: 'مرتفعات ظُلمة', loc: 'محيط مركز ظُلمة', elevation: 'غير موثق ميدانياً', importance: 'تطل على مركز المديرية ومحيطه العمراني والزراعي.', status: 'local', body: 'تجمع مرتفعات ظُلمة بين المشهد العمراني والحقول والمنحدرات. لا تعني التسمية قمة واحدة محددة؛ ويحتاج تحديد نطاقها وارتفاعاتها إلى طبقة تضاريس أو مسح GPS.' },
  { id: 'p11', cat: 'mountain', title: 'جبل بني شبيب', loc: 'بني شبيب — يلزم التحقق من الامتداد', elevation: 'غير موثق ميدانياً', importance: 'مرتفع مرتبط باسم عزلة بني شبيب.', status: 'local', body: 'يرتبط الجبل باسم بني شبيب في القائمة المحلية. توثق البطاقة حالياً الاسم فقط، وتنتظر تحديد القمم والقرى والطرق الزراعية ومصادر المياه من مصادر محلية معتمدة.' },
  { id: 'p13', cat: 'valley', title: 'وادي الشعيب', loc: 'الموقع التفصيلي قيد التحقق', elevation: 'غير موثق ميدانياً', importance: 'وادي محلي مقترح للتوثيق الطبيعي والزراعي.', status: 'local', body: 'تحتاج هذه البطاقة إلى تعيين حدود الوادي والقرى المحاذية وموسمية جريانه. يمكن إكمالها بصور للمنحدرات والمدرجات ومواقع عبور السيول.' },
  { id: 'p14', cat: 'valley', title: 'غيول حبيش الموسمية', loc: 'مواضع متعددة — تحتاج حصر مواقع', elevation: 'غير موثق ميدانياً', importance: 'مصادر مياه موسمية ذات صلة بالزراعة والغطاء النباتي.', status: 'local', body: 'تشير التسمية إلى عيون ومجاري مياه موسمية متفرقة. لا تمثل البطاقة غيلاً واحداً بإحداثيات معتمدة؛ وينبغي تسجيل كل موقع على حدة وقياس استمرارية جريانه وموسم ظهوره.' },
  { id: 'p16', cat: 'mosque', title: 'المساجد العلمية القديمة في بني سيف والأشعوب', loc: 'بني سيف والأشعوب — المواقع الفردية غير محصورة', elevation: 'غير موثق ميدانياً', importance: 'ذاكرة التعليم الديني ومجالس القراءة في القرى.', status: 'local', body: 'تتداول الذاكرة المحلية وجود مساجد ومجالس تعليم قديمة في بني سيف والأشعوب. هذه بطاقة تجميعية لا تمثل مسجداً واحداً، ويجب فصل كل مبنى في سجل مستقل بعد حصر الاسم والوقف والنقوش وتاريخ الترميم.' }
];

const DEFAULT_SOCIALS = [{ name: 'مديرية حبيش HUBAISH DISTRICT', url: 'https://www.facebook.com/share/g/1JMCzDUsdZ/' }, { name: 'المركز الوطني للمعلومات اليمني', url: 'https://yemen-nic.info/contents/Brief/detail.php?ID=7617&phrase_id=1191776&print=Y' }];

const I18N = {
  AR: { dir: 'rtl', appName: 'دليل حبيش الذكي', appSub: 'دليل شامل لخدمات وتراث ومجتمع حبيش', govBadge: 'محافظة إب • الجمهورية اليمنية', statCenter: 'مركز المديرية', heroTitle: 'دليل حبيش', heroDesc: 'موسوعة رقمية لتاريخ حبيش وعزلها وقراها وحصونها ومعالمها ومواقيت الصلاة.', statUzal: 'عزلة إدارية', statArea: 'كم² المساحة', statPop: 'نسمة (تعداد)', spotlightTitle: 'معلم مختار من حبيش', navHome: 'الرئيسية', navHistory: 'التاريخ', navPlaces: 'المعالم', navUzal: 'العزل', navMore: 'المزيد', moreExplore: "الاستكشاف والاختبار", moreTools: "الأدوات والمقارنة", morePersonal: "المفضلة والإعدادات", moreAdmin: "بوابة المشرفين", moreJobs:"الوظائف والمهارات", moreServices:"خدمات حبيش", moreFavorites: "فتح المفضلة", moreDistrict: "حول المديرية", adminTabEdit: "إضافة / تعديل محتوى", adminTabList: "قائمة المحتوى الحالي", adminTabUsers: "المشرفون والصلاحيات", adminTabAudit: "سجل التدقيق والنسخ الاحتياطي", cloudLocaleSummary: "إضافة ترجمات EN / TR / FR", geoProfileTag: "ملف جغرافي", geoProfileTitle: "الموقع والحدود والطبيعة", geoProfileIntro: "تقع حبيش في الجزء الشمالي الغربي من محافظة إب. ويصف المرجع المحلي حدودها شمالاً بالقفر، وشرقاً بالمخادر، وغرباً بحزم العدين، وجنوباً بإب والعدين. يذكر المرجع نفسه مسافتين مختلفتين عن مدينة إب، 42 كم في مقدمة النص و27 كم في خاتمته؛ لذلك لا نعتمد مسافة ثابتة قبل مطابقتها بخريطة رسمية. هذه حدود وصفية من مرجع ثانوي وليست بديلاً عن الخريطة الإدارية المعتمدة.", geoTerrain: "التضاريس", geoTerrainText: "مرتفعات جبلية وسفوح ومدرجات زراعية؛ ومن أشهر الأسماء المحلية جبل الخضراء وجبل حبيش.", geoAgriculture: "الزراعة", geoAgricultureText: "مدرجات وحقول ريفية. وتشير مصادر محلية إلى البن والحبوب، بينما تعد الحبوب والخضروات من محاصيل محافظة إب الرئيسة.", geoWater: "المياه", geoWaterText: "تصف المصادر صهاريج وكروفاً محفورة في الصخر عند مواقع تاريخية مثل قلعة خدد ومصنعة وحاظة. لا تتوفر خريطة منشورة كاملة للغيول والأودية في هذه النسخة.", geoClimate: "المناخ", geoClimateText: "يتغير المشهد الزراعي والغطاء النباتي مع الارتفاع وموسم المطر. لا نعرض درجات حرارة أو معدلات أمطار محلية دون محطة أرصاد موثقة.", geoSourcesLabel: "مصادر الملف:", geoDataCaveat: "يورد جدول OCHA/HNRP 2025 مساحة 228 كم² وتعداداً تقديرياً 162,023 يشمل السكان والنازحين. أما 105,998 فهو رقم تعداد 2004، فلا يُعرضان بوصفهما القياس نفسه. بيانات الارتفاعات نطاق تقريبي وليست قياساً مساحياً.", storiesTitle: "استكشف حبيش في لحظات", storiesTag: "قصص بصرية", pulseTitle: "نبض حبيش الاستكشافي", pulseSubtitle: "اختر وجهتك التالية", westIbbMountains: "جبال إب الغربية", searchPlaceholder: "ابحث عن عزلة أو قرية أو حصن أو حدث...", dataSourceNote: "عدد السكان وفق تعداد 2004. تُستخدم مساحة 228 كم² في بيانات OCHA/Local Governance، بينما يذكر مرجع محلي آخر 330 كم²؛ لذلك يبقى رقم المساحة بحاجة إلى حسم رسمي. بيانات الارتفاعات نطاق تقريبي وليست قياساً مساحياً.", moreSections: "أقسام المزيد", openGeoProfile: "فتح الملف الجغرافي", galleryExploreCta:"معرض صور حبيش التراثي",galleryHomeDescription:"شاهد صوراً موثقة من حصون حبيش وقراها ووديانها.",galleryOpenLabel:"افتح المعرض",photoEditorTitle:"توثيق صورة المعلم",photoUploadLabel:"رفع صورة من الجهاز مع ضغط تلقائي",photoUploadHint:"يُضغط الملف قبل حفظه في سجل المحتوى. الحد الأقصى للنسخة المضغوطة 180 كيلوبايت.",photoUrlLabel:"أو رابط صورة موثق",photoCategoryLabel:"تصنيف الصورة في المعرض",photoCategoryForts:"الحصون والقلاع",photoCategoryValleys:"الوديان والمدرجات",photoCategoryVillages:"القرى والعزل",photoCategoryHeritage:"الآثار والمساجد",photoPhotographerLabel:"اسم المصور",photoAltArLabel:"النص البديل AR",photoAltEnLabel:"النص البديل EN",photoAltTrLabel:"النص البديل TR",photoAltFrLabel:"النص البديل FR",photoCaptionArLabel:"وصف الصورة AR",photoCaptionEnLabel:"وصف الصورة EN",photoCaptionTrLabel:"وصف الصورة TR",photoCaptionFrLabel:"وصف الصورة FR",photoCreditLabel:"نسبة الصورة / الجهة الناشرة",photoLicenseLabel:"الرخصة",photoSourceLabel:"رابط صفحة المصدر",photoVerifiedLabel:"أؤكد أن الصورة تخص مديرية حبيش وأن بيانات نسبها ومصدرها صحيحة" },
  EN: { dir: 'ltr', appName: 'Hubaish Guide', appSub: 'A local services, heritage and community guide', govBadge: 'Ibb Governorate • Yemen', statCenter: 'District center', heroTitle: 'Hubaish Guide', heroDesc: 'A local guide to Hubaish history, sub-districts, villages, forts, landmarks and prayer times.', statUzal: 'Sub-districts', statArea: 'Area in km²', statPop: 'Population', spotlightTitle: 'Featured landmark', navHome: 'Home', navHistory: 'History', navPlaces: 'Landmarks', navUzal: 'Sub-districts', navMore: 'More', moreExplore: "Explore and quiz", moreTools: "Tools and comparison", morePersonal: "Favorites and settings", moreAdmin: "Admin portal", moreJobs:"Jobs & Skills", moreServices:"Hubaish Services", moreFavorites: "Open favorites", moreDistrict: "About the district", adminTabEdit: "Add / edit content", adminTabList: "Current content", adminTabUsers: "Administrators and roles", adminTabAudit: "Audit log and backups", cloudLocaleSummary: "Add EN / TR / FR translations", geoProfileTag: "Geographic profile", geoProfileTitle: "Location, boundaries and nature", geoProfileIntro: "Hubaish lies in the northwestern part of Ibb Governorate. A local reference describes its borders as Al-Qafr to the north, Al-Makhadir to the east, Hazm Al-Udayn to the west, and Ibb and Al-Udayn to the south. The same reference gives two different distances from Ibb city, 42 km in its introduction and 27 km in its conclusion, so this guide does not adopt a fixed distance until it is checked against an official map. These are descriptive boundaries from a secondary source, not a substitute for the approved administrative map.", geoTerrain: "Terrain", geoTerrainText: "Mountain highlands, slopes and agricultural terraces. Local place names include Jabal Al-Khadra and Jabal Hubaish.", geoAgriculture: "Agriculture", geoAgricultureText: "Rural terraces and fields. Local sources mention coffee and grain, while grain and vegetables are among the main crops of Ibb Governorate.", geoWater: "Water", geoWaterText: "Sources describe cisterns and rock-cut reservoirs at historical sites such as Khudad Fort, Masna'a and Haza. This edition does not include a complete published map of springs and valleys.", geoClimate: "Climate", geoClimateText: "Agriculture and vegetation vary with elevation and the rainy season. Local temperatures and rainfall rates are not shown without a documented weather station.", geoSourcesLabel: "Profile sources:", geoDataCaveat: "The OCHA/HNRP 2025 table lists an area of 228 km² and an estimated population of 162,023 including residents and displaced people. The figure 105,998 is from the 2004 census; the two figures do not describe the same measurement. Elevation values are approximate ranges, not a land survey.", storiesTitle: "Explore Hubaish in moments", storiesTag: "Visual stories", pulseTitle: "Hubaish explorer pulse", pulseSubtitle: "Choose your next destination", westIbbMountains: "Western Ibb Mountains", searchPlaceholder: "Search a sub-district, village, fort or event...", dataSourceNote: "Population uses the 2004 census. The OCHA/Local Governance dataset lists 228 km², while another local reference lists 330 km², so the area still needs official confirmation. Elevations are approximate ranges, not survey measurements.", moreSections: "More sections", openGeoProfile: "Open geographic profile", galleryExploreCta:"Hubaish Heritage Photo Gallery",galleryHomeDescription:"Browse attributed photographs of Hubaish forts, villages and wadis.",galleryOpenLabel:"Open photo gallery",photoEditorTitle:"Document a landmark photo",photoUploadLabel:"Upload a photo with automatic compression",photoUploadHint:"The image is compressed before it is saved. Maximum compressed size: 180 KB.",photoUrlLabel:"Or provide a verified image URL",photoCategoryLabel:"Gallery category",photoCategoryForts:"Forts and castles",photoCategoryValleys:"Wadis and terraces",photoCategoryVillages:"Villages and sub-districts",photoCategoryHeritage:"Heritage and mosques",photoPhotographerLabel:"Photographer name",photoAltArLabel:"Alternative text AR",photoAltEnLabel:"Alternative text EN",photoAltTrLabel:"Alternative text TR",photoAltFrLabel:"Alternative text FR",photoCaptionArLabel:"Photo description AR",photoCaptionEnLabel:"Photo description EN",photoCaptionTrLabel:"Photo description TR",photoCaptionFrLabel:"Photo description FR",photoCreditLabel:"Photo credit / publisher",photoLicenseLabel:"Licence",photoSourceLabel:"Source page URL",photoVerifiedLabel:"I confirm that this photo depicts Hubaish District and its attribution and source details are correct" },
  TR: { dir: 'ltr', appName: 'Hubaish Akıllı Rehberi', appSub: 'Yerel hizmetler, miras ve topluluk rehberi', govBadge: 'İbb Valiliği • Yemen', statCenter: 'İlçe merkezi', heroTitle: 'Hubaish Rehberi', heroDesc: 'Hubeyş tarihi, bucakları, köyleri, kaleleri, tarihi yerleri ve namaz vakitleri için yerel rehber.', statUzal: 'Bucak', statArea: 'Alan km²', statPop: 'Nüfus', spotlightTitle: 'Öne çıkan eser', navHome: 'Ana Sayfa', navHistory: 'Tarih', navPlaces: 'Yerler', navUzal: 'Bucaklar', navMore: 'Daha Fazla', moreExplore: "Keşif ve bilgi testi", moreTools: "Araçlar ve karşılaştırma", morePersonal: "Favoriler ve ayarlar", moreAdmin: "Yönetici kapısı", moreJobs:"İşler ve Beceriler", moreServices:"Hubaish Hizmetleri", moreFavorites: "Favorileri aç", moreDistrict: "İlçe hakkında", adminTabEdit: "İçerik ekle / düzenle", adminTabList: "Mevcut içerik listesi", adminTabUsers: "Yöneticiler ve yetkiler", adminTabAudit: "Denetim kaydı ve yedekler", cloudLocaleSummary: "EN / TR / FR çevirilerini ekle", geoProfileTag: "Coğrafi profil", geoProfileTitle: "Konum, sınırlar ve doğa", geoProfileIntro: "Hubaish, İbb Valiliği'nin kuzeybatı bölümünde yer alır. Yerel bir kaynak sınırlarını kuzeyde El-Kafr, doğuda El-Mahadir, batıda Hazm El-Udeyn, güneyde ise İbb ve El-Udeyn olarak tanımlar. Aynı kaynak İbb şehrine uzaklık için girişte 42 km, sonuç bölümünde 27 km olmak üzere iki farklı değer verir. Bu nedenle resmî haritayla doğrulanmadan sabit bir mesafe kullanılmaz. Bunlar ikincil bir kaynaktan alınan betimleyici sınırlardır ve onaylı idarî haritanın yerine geçmez.", geoTerrain: "Yer şekilleri", geoTerrainText: "Dağlık yükseltiler, yamaçlar ve tarım terasları bulunur. Yerel adlar arasında Cebel el-Hadra ve Cebel Hubaish yer alır.", geoAgriculture: "Tarım", geoAgricultureText: "Kırsal teraslar ve tarlalar vardır. Yerel kaynaklar kahve ve tahıldan söz eder; tahıl ve sebzeler İbb Valiliği'nin başlıca ürünleri arasındadır.", geoWater: "Su kaynakları", geoWaterText: "Kaynaklarda Hudud Kalesi, Masna'a ve Haza gibi tarihî alanlarda sarnıçlar ve kayaya oyulmuş su depoları anlatılır. Bu sürümde pınarları ve vadileri gösteren eksiksiz bir yayımlanmış harita bulunmaz.", geoClimate: "İklim", geoClimateText: "Tarım ve bitki örtüsü yükseltiye ve yağış mevsimine göre değişir. Belgelenmiş bir meteoroloji istasyonu olmadan yerel sıcaklık ve yağış oranları gösterilmez.", geoSourcesLabel: "Profil kaynakları:", geoDataCaveat: "OCHA/HNRP 2025 tablosu 228 km² alan ve yerleşik nüfus ile yerinden edilmiş kişileri kapsayan 162.023 tahmini nüfus bildirir. 105.998 sayısı 2004 nüfus sayımındandır; bu iki sayı aynı ölçümü ifade etmez. Yükseklikler arazi ölçümü değil, yaklaşık aralıklardır.", storiesTitle: "Hubaish'i anlar içinde keşfedin", storiesTag: "Görsel hikâyeler", pulseTitle: "Hubaish keşif akışı", pulseSubtitle: "Bir sonraki hedefinizi seçin", westIbbMountains: "Batı İbb Dağları", searchPlaceholder: "Bucak, köy, kale veya olay arayın...", dataSourceNote: "Nüfus için 2004 sayımı kullanılmıştır. OCHA/Yerel Yönetim verileri 228 km², başka bir yerel kaynak ise 330 km² bildirir; bu nedenle alanın resmî olarak doğrulanması gerekir. Yükseklikler ölçüm değil, yaklaşık aralıklardır.", moreSections: "Diğer bölümler", openGeoProfile: "Coğrafi profili aç", galleryExploreCta:"Hubaish Miras Fotoğraf Galerisi",galleryHomeDescription:"Hubaish kaleleri, köyleri ve vadilerinden kaynaklı fotoğraflara göz atın.",galleryOpenLabel:"Fotoğraf galerisini aç",photoEditorTitle:"Yer fotoğrafını belgele",photoUploadLabel:"Otomatik sıkıştırmayla cihazdan fotoğraf yükle",photoUploadHint:"Dosya içerik kaydına eklenmeden önce sıkıştırılır. En yüksek sıkıştırılmış boyut 180 KB.",photoUrlLabel:"Veya doğrulanmış bir fotoğraf bağlantısı girin",photoCategoryLabel:"Galeri kategorisi",photoCategoryForts:"Kaleler",photoCategoryValleys:"Vadiler ve teraslar",photoCategoryVillages:"Köyler ve bucaklar",photoCategoryHeritage:"Miras ve camiler",photoPhotographerLabel:"Fotoğrafçı adı",photoAltArLabel:"Alternatif metin AR",photoAltEnLabel:"Alternatif metin EN",photoAltTrLabel:"Alternatif metin TR",photoAltFrLabel:"Alternatif metin FR",photoCaptionArLabel:"Fotoğraf açıklaması AR",photoCaptionEnLabel:"Fotoğraf açıklaması EN",photoCaptionTrLabel:"Fotoğraf açıklaması TR",photoCaptionFrLabel:"Fotoğraf açıklaması FR",photoCreditLabel:"Fotoğraf kredisi / yayıncı",photoLicenseLabel:"Lisans",photoSourceLabel:"Kaynak sayfası bağlantısı",photoVerifiedLabel:"Bu fotoğrafın Hubaish ilçesine ait olduğunu ve kaynak bilgilerinin doğru olduğunu onaylıyorum" },
  FR: { dir: 'ltr', appName: 'Guide intelligent de Hubaish', appSub: 'Services locaux, patrimoine et communauté', govBadge: 'Gouvernorat d’Ibb • Yémen', statCenter: 'Centre du district', heroTitle: 'Guide de Hubaish', heroDesc: 'Guide local de l’histoire, des sous-districts, villages, forts, monuments et horaires de prière de Hubaish.', statUzal: 'Sous-districts', statArea: 'Superficie km²', statPop: 'Population', spotlightTitle: 'Monument à la une', navHome: 'Accueil', navHistory: 'Histoire', navPlaces: 'Monuments', navUzal: 'Sous-districts', navMore: 'Plus', moreExplore: "Explorer et tester", moreTools: "Outils et comparaison", morePersonal: "Favoris et paramètres", moreAdmin: "Portail administrateur", moreJobs:"Emplois et compétences", moreServices:"Services de Hubaish", moreFavorites: "Ouvrir les favoris", moreDistrict: "À propos du district", adminTabEdit: "Ajouter / modifier le contenu", adminTabList: "Contenu actuel", adminTabUsers: "Administrateurs et rôles", adminTabAudit: "Journal d’audit et sauvegardes", cloudLocaleSummary: "Ajouter les traductions EN / TR / FR", geoProfileTag: "Profil géographique", geoProfileTitle: "Situation, limites et nature", geoProfileIntro: "Hubaish se situe dans la partie nord-ouest du gouvernorat d’Ibb. Une source locale décrit ses limites ainsi : Al-Qafr au nord, Al-Makhadir à l’est, Hazm Al-Udayn à l’ouest, et Ibb et Al-Udayn au sud. La même source donne deux distances différentes de la ville d’Ibb, 42 km dans son introduction et 27 km dans sa conclusion. Ce guide ne retient donc pas de distance fixe avant vérification sur une carte officielle. Il s’agit de limites descriptives issues d’une source secondaire, et non d’un remplacement de la carte administrative approuvée.", geoTerrain: "Relief", geoTerrainText: "Des hautes terres montagneuses, des versants et des terrasses agricoles. Parmi les noms locaux figurent Jabal Al-Khadra et Jabal Hubaish.", geoAgriculture: "Agriculture", geoAgricultureText: "Des terrasses et des champs ruraux. Des sources locales mentionnent le café et les céréales, tandis que les céréales et les légumes comptent parmi les principales cultures du gouvernorat d’Ibb.", geoWater: "Eau", geoWaterText: "Les sources décrivent des citernes et des réservoirs creusés dans la roche sur des sites historiques comme le fort de Khudad, Masna'a et Haza. Cette édition ne comprend pas de carte publiée complète des sources et des vallées.", geoClimate: "Climat", geoClimateText: "L’agriculture et la couverture végétale varient selon l’altitude et la saison des pluies. Aucune température ni moyenne pluviométrique locale n’est affichée sans station météorologique documentée.", geoSourcesLabel: "Sources du profil :", geoDataCaveat: "Le tableau OCHA/HNRP 2025 indique une superficie de 228 km² et une population estimée à 162 023 personnes, comprenant résidents et déplacés. Le chiffre de 105 998 provient du recensement de 2004 ; ces deux chiffres ne décrivent pas la même mesure. Les altitudes sont des fourchettes approximatives, pas un relevé topographique.", storiesTitle: "Explorer Hubaish en quelques instants", storiesTag: "Récits visuels", pulseTitle: "Parcours exploratoire de Hubaish", pulseSubtitle: "Choisissez votre prochaine destination", westIbbMountains: "Montagnes de l’ouest d’Ibb", searchPlaceholder: "Rechercher un sous-district, village, fort ou événement...", dataSourceNote: "La population indiquée provient du recensement de 2004. Les données OCHA/administration locale indiquent 228 km², tandis qu’une autre référence locale mentionne 330 km² ; la superficie doit donc être confirmée officiellement. Les altitudes sont approximatives et non issues d’un relevé.", moreSections: "Autres rubriques", openGeoProfile: "Ouvrir le profil géographique", galleryExploreCta:"Galerie photo patrimoniale de Hubaish",galleryHomeDescription:"Consultez des photos attribuées des forts, villages et vallées de Hubaish.",galleryOpenLabel:"Ouvrir la galerie",photoEditorTitle:"Documenter une photo de site",photoUploadLabel:"Téléverser une photo avec compression automatique",photoUploadHint:"L’image est compressée avant son enregistrement. Taille compressée maximale : 180 Ko.",photoUrlLabel:"Ou saisir une URL d’image vérifiée",photoCategoryLabel:"Catégorie de la galerie",photoCategoryForts:"Forts et châteaux",photoCategoryValleys:"Vallées et terrasses",photoCategoryVillages:"Villages et sous-districts",photoCategoryHeritage:"Patrimoine et mosquées",photoPhotographerLabel:"Nom du photographe",photoAltArLabel:"Texte alternatif AR",photoAltEnLabel:"Texte alternatif EN",photoAltTrLabel:"Texte alternatif TR",photoAltFrLabel:"Texte alternatif FR",photoCaptionArLabel:"Description de la photo AR",photoCaptionEnLabel:"Description de la photo EN",photoCaptionTrLabel:"Description de la photo TR",photoCaptionFrLabel:"Description de la photo FR",photoCreditLabel:"Crédit photo / éditeur",photoLicenseLabel:"Licence",photoSourceLabel:"URL de la page source",photoVerifiedLabel:"Je confirme que cette photo représente le district de Hubaish et que sa source et son attribution sont exactes" }
};

const LEGACY_TAB_MAP = Object.freeze({ history: 'heritage', places: 'heritage', uzal: 'heritage' });
const LEGACY_HERITAGE_PANE = Object.freeze({ history: 'history', places: 'places', uzal: 'districts' });

let currentEra = 'all';
let currentPlaceCategory = 'all';
let state = loadState();
window.HubaishGetAppState = () => state;
window.HubaishSetAppState = value => {
  state = normalizeState(value);
  return state;
};
let toastTimer = 0;
let navigationReturnState = null;

function cleanText(value, max = 700) {
  return String(value ?? '')
    .replace(/بحماية مالية/g, 'بحماية مائية')
    .replace(/أنظمة المالية/g, 'أنظمة الحماية')
    .replace(/بيانات كونية مشتقة/g, 'بيانات مكانية وإنسانية مشتقة')
    .replace(/بيانات كونية/g, 'بيانات مكانية وإنسانية مشتقة')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim().slice(0, max);
}

function validHttpUrl(value) {
  try {
    const url = new URL(String(value));
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}

function makeId(prefix) {
  const suffix = globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${suffix}`;
}

function validatePlace(item, index = 0) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const title = cleanText(item.title, 90);
  const body = cleanText(item.body, 700);
  const loc = cleanText(item.loc, 120);
  const cat = ['fort', 'mosque', 'valley', 'mountain', 'market', 'school'].includes(item.cat) ? item.cat : 'fort';
  const scope = ['hubaish_district', 'adjacent_area', 'unverified_location'].includes(item.scope) ? item.scope : 'hubaish_district';
  if (!title || !body) return null;
  const sourceUrl = validHttpUrl(item.sourceUrl) ? cleanText(item.sourceUrl, 500) : '';
  return {
    id: /^[a-zA-Z0-9_-]{1,100}$/.test(String(item.id || '')) ? String(item.id) : makeId('p' + index),
    scope, cat, title, body, loc: loc || 'مديرية حبيش',
    elevation: cleanText(item.elevation, 60) || 'غير موثق ميدانياً',
    importance: cleanText(item.importance, 300),
    source: cleanText(item.source, 300),
    sourceUrl,
    sourceTitle: cleanText(item.sourceTitle, 180),
    sourceAuthor: cleanText(item.sourceAuthor, 140),
    sourcePage: Number.isInteger(Number(item.sourcePage)) && Number(item.sourcePage) > 0 ? Number(item.sourcePage) : null,
    evidenceLevel: cleanText(item.evidenceLevel, 80),
    status: ['documented', 'local', 'unverified'].includes(item.status) ? item.status : 'unverified',
    ...(Number.isFinite(Number(item.distKm)) && Number(item.distKm) >= 0 && Number(item.distKm) <= 1000 ? { distKm: Number(item.distKm) } : {}),
    dir: cleanText(item.dir, 40)
  };
}

function validateHistory(item, index = 0) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) return null;
  const title = cleanText(item.title, 100);
  const body = cleanText(item.body, 700);
  if (!title || !body) return null;
  return {
    id: /^[a-zA-Z0-9_-]{1,100}$/.test(String(item.id || '')) ? String(item.id) : makeId('h' + index),
    scope: ['hubaish_district', 'adjacent_area', 'unverified_location'].includes(item.scope) ? item.scope : 'hubaish_district',
    era: item.era === 'modern' ? 'modern' : 'ancient',
    period: cleanText(item.period, 70), title, body,
    status: ['documented', 'local', 'unverified'].includes(item.status) ? item.status : 'unverified',
    source: cleanText(item.source, 300),
    sourceUrl: validHttpUrl(item.sourceUrl) ? cleanText(item.sourceUrl, 500) : ''
  };
}

function normalizeState(value) {
  const source = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  let places = Array.isArray(source.places) ? source.places.slice(0, 200).map(validatePlace).filter(Boolean) : [];
  let history = Array.isArray(source.history) ? source.history.slice(0, 100).map(validateHistory).filter(Boolean) : [];
  // Restore missing built-in records without overwriting saved edits.
  const excludedLegacyIds = new Set(['p1','p12','p15','al-dhuhrah-historic-settlement','\u006a\u0061\u0062\u0061\u006c-\u0064\u0068\u0069-\u0068\u0061\u0072\u0072\u0061\u006e']);
  const excludedLegacyHistoryIds = new Set(['h3']);
  const excludedLocation = /\u0645\u062f\u064a\u0646\u0629\s*\u0627\u0644\u0638\u0627\u0647\u0631\u0629|\u0635\u0647\u0628\u0627\u0646|\u0073\u0061\u0068\u0062\u0061\u006e|\u0648\u0627\u062f\u064a\s*\u0628\u0646\u0627\u0621|\u0077\u0061\u0064\u0069\s*\u0062\u0069\u006e\u0061|\u062c\u0628\u0644(?:\s*\u0630\u064a)?\s*\u0647\u0631\u0651?\u0627\u0646|\u006a\u0061\u0062\u0061\u006c\s*(?:\u0064\u0068\u0069\s*)?\u0068\u0061\u0072\u0072\u0061\u006e/i;
  places = places.filter(item => !excludedLegacyIds.has(item.id) && !excludedLocation.test([item.title,item.loc,item.body].join(' ')));
  history = history.filter(item => !excludedLegacyHistoryIds.has(item.id) && !excludedLocation.test([item.title,item.period,item.body].join(' ')));
  const basePlaceIds = new Set(DEFAULT_PLACES.map(item => item.id));
  const baseHistoryIds = new Set(DEFAULT_HISTORY.map(item => item.id));
  places = [
    ...DEFAULT_PLACES.map(base => places.find(item => item.id === base.id) || { ...base }),
    ...places.filter(item => !basePlaceIds.has(item.id))
  ];
  history = [
    ...DEFAULT_HISTORY.map(base => history.find(item => item.id === base.id) || { ...base }),
    ...history.filter(item => !baseHistoryIds.has(item.id))
  ];
  const socials = Array.isArray(source.socials) ? source.socials.slice(0, 50).map(item => {
    if (!item || typeof item !== 'object') return null;
    const name = cleanText(item.name, 70);
    const url = cleanText(item.url, 500);
    return name && validHttpUrl(url) ? { name, url } : null;
  }).filter(Boolean) : DEFAULT_SOCIALS.map(item => ({ ...item }));
  const ids = new Set([...places, ...history].map(item => item.id));
  const favs = Array.isArray(source.favs) ? source.favs.filter(id => typeof id === 'string' && ids.has(id)).slice(0, 300) : [];
  return {
    contentVersion: 4,
    theme: source.theme === 'light' ? 'light' : 'dark',
    lang: I18N[source.lang] ? source.lang : 'AR',
    tab: ['home', 'heritage', 'market', 'services', 'more'].includes(source.tab)
      ? source.tab
      : (LEGACY_TAB_MAP[source.tab] || 'home'),
    heritagePane: ['library', 'history', 'places', 'districts'].includes(source.heritagePane)
      ? source.heritagePane
      : (LEGACY_HERITAGE_PANE[source.tab] || 'history'),
    favs, places, history, socials
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeState(JSON.parse(raw)) : normalizeState({});
  } catch {
    return normalizeState({});
  }
}

function saveState() {
  try {
    const persistentState = {
      ...state,
      places: state.places.filter(item => !String(item.id || '').startsWith('cloud-')),
      history: state.history.filter(item => !String(item.id || '').startsWith('cloud-')),
      socials: state.socials.filter(item => !item.cloudId)
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persistentState));
    window.HubaishFeatures?.touchSaved?.();
    const status = document.getElementById('saveStatusChip');
    if (status) status.textContent = document.documentElement.lang === 'ar' ? 'محفوظ على هذا الجهاز' : 'Saved on this device';
  } catch {
    showToast('تعذر الحفظ. قد تكون مساحة التخزين ممتلئة.');
  }
}

function showToast(message) {
  const element = document.getElementById('toast');
  element.textContent = String(message);
  element.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => element.classList.remove('show'), 2400);
}

function syncNativeStatusBar() {
  const dark = document.documentElement.dataset.theme !== 'light';
  const color = dark ? '#071711' : '#f7f5ee';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  const statusBar = window.Capacitor?.Plugins?.StatusBar;
  if (!statusBar) return;
  Promise.resolve(statusBar.setBackgroundColor?.({ color })).catch(() => {});
  Promise.resolve(statusBar.setStyle?.({ style: dark ? 'LIGHT' : 'DARK' })).catch(() => {});
}
function applyTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = state.theme;
  const themeToggle = document.getElementById('themeToggleBtn');
  const themeGlyph = themeToggle?.querySelector('#themeGlyph');
  if (themeGlyph) themeGlyph.setAttribute('d', state.theme === 'dark'
    ? 'M12 3v2m0 14v2M3 12h2m14 0h2M5.64 5.64l1.42 1.42m9.88 9.88 1.42 1.42m0-12.72-1.42 1.42m-9.88 9.88-1.42 1.42M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z'
    : 'M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5Z');
  if (themeToggle) themeToggle.setAttribute('aria-label', ({AR:state.theme==='dark'?'التبديل إلى المظهر النهاري':'التبديل إلى المظهر الليلي',EN:state.theme==='dark'?'Switch to light theme':'Switch to dark theme',TR:state.theme==='dark'?'Açık temaya geç':'Koyu temaya geç',FR:state.theme==='dark'?'Passer au thème clair':'Passer au thème sombre'})[state.lang]||'Change theme');
  syncNativeStatusBar();
  saveState();
}

function applyLang(lang) {
  state.lang = I18N[lang] ? lang : 'AR';
  const dictionary = I18N[state.lang];
  document.documentElement.lang = state.lang.toLowerCase();
  document.documentElement.dir = dictionary.dir;
  const languageCode = document.getElementById('langCode');
  if (languageCode) languageCode.textContent = state.lang;
  const languageSelect = document.getElementById('langSelect');
  if (languageSelect) languageSelect.value = state.lang;
  const offlineLabel=document.getElementById('offlineIndicator');
  if(offlineLabel)offlineLabel.textContent=({AR:'أنت دون اتصال. المحتوى المحفوظ متاح.',EN:'You are offline. Cached content is available.',TR:'Çevrimdışısınız. Önbellekteki içerik kullanılabilir.',FR:'Vous êtes hors ligne. Le contenu en cache reste disponible.'})[state.lang];
  const loginUser=document.getElementById('workerUsername'),loginPass=document.getElementById('workerPassword');
  if(loginUser)loginUser.placeholder=({AR:'اسم المستخدم',EN:'Username',TR:'Kullanıcı adı',FR:'Nom d’utilisateur'})[state.lang];
  if(loginPass)loginPass.placeholder=({AR:'كلمة المرور',EN:'Password',TR:'Şifre',FR:'Mot de passe'})[state.lang];
  const remember=document.querySelector('#workerRemember')?.parentElement;
  if(remember)remember.lastChild.textContent=' '+({AR:'تذكرني لمدة 30 يوماً',EN:'Remember me for 30 days',TR:'30 gün boyunca beni hatırla',FR:'Se souvenir de moi pendant 30 jours'})[state.lang];
  const loginButton=document.querySelector('#workerLoginForm button[type="submit"]');
  if(loginButton&&!loginButton.disabled)loginButton.textContent=({AR:'دخول آمن',EN:'Secure sign in',TR:'Güvenli giriş',FR:'Connexion sécurisée'})[state.lang];
  const code = document.getElementById('languageCurrentCode');
  if (code) code.textContent = state.lang;
  const trigger = document.getElementById('languagePickerButton');
  if (trigger) trigger.setAttribute('aria-label', ({AR:'اختر اللغة',EN:'Choose language',TR:'Dil seçin',FR:'Choisir la langue'})[state.lang]);
  const menu = document.getElementById('languagePickerMenu');
  if (trigger) trigger.setAttribute('aria-expanded', 'false');
  if (menu) menu.hidden = true;
  document.querySelectorAll('[data-language]').forEach(button => button.setAttribute('aria-selected', String(button.dataset.language === state.lang)));
  document.querySelectorAll('[data-i18n]').forEach(element => {
    const key = element.dataset.i18n;
    if (dictionary[key]) element.textContent = dictionary[key];
  });
  window.HubaishCatalog?.applyUi?.();
  window.HubaishFeatures?.applyLanguage?.();
  localizeHomeStaticContent();
  window.dispatchEvent(new Event('hubaish:languagechange'));
  saveState();
}

function normalizeArabic(value) {
  return String(value ?? '').toLocaleLowerCase()
    .replace(/[إأآٱا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06EDـ]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
}
const ARABIC_SEARCH_STOP_WORDS = new Set(['ابحث','اعطني','اعطيني','اعرض','وين','فين','ايش','ماذا','ما','هي','هو','عن','لي','من','في','هل','قصة','صورة','افتح','انتقل','اذهب','روح','اريد','اريدك','لو','سمحت','ممكن','فضلا','رجاء','اخبرني','عرفني','علمني','عزله','عزل','عز','قريه','قر','معلم','معالم','حصن','حصون','مسجد','مساجد','مدرسه','مدرس','مدارس','اعلام','علم']);
function normalizeSearchQuery(value) {
  const parts=normalizeArabic(value).split(/\s+/).filter(Boolean);
  return parts.filter(x=>!ARABIC_SEARCH_STOP_WORDS.has(x)).join(' ');
}
function editDistanceAtMostOne(a,b) {
  if(a===b)return 0;
  if(Math.abs(a.length-b.length)>1)return 2;
  let i=0,j=0,edits=0;
  while(i<a.length&&j<b.length){
    if(a[i]===b[j]){i++;j++;continue;}
    if(++edits>1)return 2;
    if(a.length>b.length)i++;else if(b.length>a.length)j++;else{i++;j++;}
  }
  if(i<a.length||j<b.length)edits++;
  return edits;
}
function fuzzyArabicMatch(haystack,query) {
  const h=normalizeArabic(haystack),q=normalizeSearchQuery(query);
  if(!h||!q)return false;
  if(h.includes(q))return true;
  const words=h.split(/\s+/).filter(Boolean);
  return q.split(/\s+/).filter(Boolean).every(term=>words.some(word=>word.includes(term)));
}
window.normalizeArabicText=normalizeArabic;
window.HubaishSearch={normalize:normalizeArabic,query:normalizeSearchQuery,matches:fuzzyArabicMatch};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = String(text);
  return node;
}

function makeTag(text, gold = false) {
  return element('span', gold ? 'tag tag-gold' : 'tag', text);
}

function createAction(label, datasetKey, datasetValue, className = 'btn-sm') {
  const button = element('button', className, label);
  button.type = 'button';
  button.dataset[datasetKey] = datasetValue;
  return button;
}

function appendEmpty(container, text) {
  container.replaceChildren(element('div', 'empty-state', text));
}

function findDirectoryItem(id) {
  return [...state.places, ...state.history].find(item => item.id === id);
}

function isSaved(id) {
  return state.favs.includes(id);
}

function heritageIcon(kind = 'fort', className = 'heritage-icon') {
  const paths = {
    fort: 'M3 21h18M5 21V9l3-2 4 2 4-2 3 2v12M9 21v-5h6v5M8 11h.01M16 11h.01',
    mountain: 'm2 20 7-12 4 7 3-5 6 10H2ZM9 8l2-4 3 5',
    valley: 'M2 7c5 0 5 10 10 10S17 7 22 7M3 21h18M7 13h10',
    mosque: 'M3 21h18M5 21V10h14v11M9 10V7a3 3 0 0 1 6 0v3M12 4V2M8 14v3M16 14v3',
    market: 'M3 10h18l-2-6H5l-2 6ZM5 10v10h14V10M9 20v-6h6v6M3 10a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0',
    scroll: 'M7 4h11a2 2 0 0 1 2 2v13H7a3 3 0 0 1 0-6h13M7 13V4a2 2 0 0 0-2-2',
    bookmark: 'M6 3h12v18l-6-4-6 4V3Z',
    compass: 'm12 2 3 8-3 12-3-12 3-8ZM12 10l8-3-8 3-8-3 8 3ZM12 10v4'
  };
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.65');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', paths[kind] || paths.fort);
  svg.append(path);
  return svg;
}

window.HubaishIcon = heritageIcon;

function localizedDirectoryItem(item) {
  const lang = state.lang || 'AR';
  const translated = window.HubaishCatalog?.localizeItem?.(item, lang) || item;
  return { ...translated, title: item.titleI18n?.[lang] || translated.title || item.title, body: item.bodyI18n?.[lang] || translated.body || item.body, loc: item.locI18n?.[lang] || translated.loc || item.loc };
}

function createContentCard(item, options = {}) {
  const view = localizedDirectoryItem(item);
  const isHistory = state.history.some(entry => entry.id === item.id);
  const card = element('article', 'item-card');
  card.dataset.exploreId = item.id;
  card.dataset.exploreKind = isHistory ? 'history' : 'place';
  const category = ({
    AR:{fort:'حصون وقلاع',mountain:'جبال ومرتفعات',valley:'أودية ومياه',mosque:'مساجد',school:'مدارس تاريخية',market:'أسواق شعبية',history:'محطة تاريخية',place:'معلم'},
    EN:{fort:'Forts and castles',mountain:'Mountains',valley:'Valleys and water',mosque:'Mosques',school:'Historic schools',market:'Local markets',history:'History stop',place:'Landmark'},
    TR:{fort:'Kaleler',mountain:'Dağlar',valley:'Vadiler ve su',mosque:'Camiler',school:'Tarihî okullar',market:'Yerel pazarlar',history:'Tarih durağı',place:'Yer'},
    FR:{fort:'Forts et châteaux',mountain:'Montagnes',valley:'Vallées et eau',mosque:'Mosquées',school:'Écoles historiques',market:'Marchés locaux',history:'Étape historique',place:'Monument'}
  }[state.lang]||{})[item.cat] || (isHistory ? ({AR:'محطة تاريخية',EN:'History stop',TR:'Tarih durağı',FR:'Étape historique'}[state.lang]||'History stop') : ({AR:'معلم',EN:'Landmark',TR:'Yer',FR:'Monument'}[state.lang]||'Landmark'));
  card.classList.add(item.cat ? ('category-' + item.cat) : 'category-history');
  const meta = element('div', 'item-meta');
  const genericMeta = {AR:isHistory?'محطة تاريخية':'معلم',EN:isHistory?'History stop':'Landmark',TR:isHistory?'Tarih durağı':'Yer',FR:isHistory?'Étape historique':'Monument'}[state.lang] || 'Landmark';
  meta.append(heritageIcon(isHistory ? 'scroll' : (item.cat || 'fort')), makeTag(options.meta || genericMeta, true));
  meta.append(makeTag(category, false));
  if (item.scope === 'unverified_location') {
    const scopeLabels = { AR:'النطاق الجغرافي قيد التحقق', EN:'Geographic scope under review', TR:'Coğrafi kapsam doğrulanıyor', FR:'Portée géographique à vérifier' };
    meta.append(makeTag(scopeLabels[state.lang] || scopeLabels.AR));
  }
  if (options.extraMeta) meta.append(makeTag(options.extraMeta));
  card.append(meta);
  if (item.imageUrl && validHttpUrl(item.imageUrl)) {
    const figure = element('figure', 'content-photo');
    const photo = element('img', 'content-photo-image');
    photo.src = item.imageUrl;
    photo.alt = cleanText(item.imageAlt || view.title, 180);
    photo.loading = 'lazy';
    photo.decoding = 'async';
    photo.referrerPolicy = 'no-referrer';
    photo.dataset.lightboxSrc = item.imageUrl;
    photo.dataset.lightboxAlt = photo.alt;
    photo.addEventListener('error', () => figure.classList.add('photo-unavailable'), { once: true });
    figure.append(photo);
    if (item.imageCredit) {
      const credit = element('figcaption', 'photo-credit', item.imageCredit);
      if (item.imageSourceUrl && validHttpUrl(item.imageSourceUrl)) {
        const link = element('a', 'photo-credit-link', 'المصدر');
        link.href = item.imageSourceUrl; link.target = '_blank'; link.rel = 'noopener noreferrer'; link.referrerPolicy = 'no-referrer';
        credit.append(' · ', link);
      }
      figure.append(credit);
    }
    card.append(figure);
  }
  card.append(element('h3', 'item-title', view.title));
  const fullBody=String(view.body||'');
  if(fullBody.length>280){
    card.append(element('p','item-body',fullBody.slice(0,250).trimEnd()+'…'));
    const disclosure=element('details','content-details');
    disclosure.append(element('summary','content-details-summary','اقرأ التفاصيل الكاملة'),element('p','item-body',fullBody));
    card.append(disclosure);
  }else card.append(element('p','item-body',fullBody));
  const actions = element('div', 'card-actions');
  const favButton = createAction(isSaved(item.id) ? 'محفوظ' : 'حفظ', 'favId', item.id);
  if (isSaved(item.id)) favButton.classList.add('saved');
  actions.append(
    favButton,
    createAction('مشاركة', 'share', item.id),
    createAction('اسأل المساعد', 'ask', view.title),
    createAction('التفاصيل', 'detail', item.id)
  );
  card.append(actions);
  return card;
}

function renderSpotlight() {
  const target = document.getElementById('spotlightContainer');
  if (!target) return;
  target.replaceChildren();
  const live = window.HubaishKnowledge?.getLiveData?.();
  const verifiedPhotos = (Array.isArray(live?.landmarks) ? live.landmarks : [])
    .filter(item => item && item.image_verified === true &&
      /CC BY 4\.0/i.test(String(item.image_license || '')) &&
      /حصن|قلعة|جبل|وادي|جامع|مسجد|مدرجات|سد/.test(String(item.title_ar || '')) &&
      (item.scope === 'hubaish_district' ||
        /مديرية حبيش|حبيش/.test(String(item.location_ar || item.importance_ar || item.description_ar || ''))) &&
      validHttpUrl(item.image_url));
  if (verifiedPhotos.length) {
    const date = getYemenDateParts();
    const day = dayOfYear(date.year, date.month, date.day);
    const item = verifiedPhotos[day % verifiedPhotos.length];
    const card = element('article', 'spotlight-feature-card');
    const photo = element('img', 'spotlight-feature-image');
    photo.src = item.image_url;
    photo.alt = cleanText(item.image_alt_ar || item.title_ar || 'معلم موثق من حبيش', 180);
    photo.loading = 'lazy';
    photo.decoding = 'async';
    photo.referrerPolicy = 'no-referrer';
    photo.addEventListener('error', () => photo.classList.add('is-unavailable'), { once: true });
    const copy = element('div', 'spotlight-feature-copy');
    copy.append(
      element('span', 'tag tag-gold', 'معلم موثق من حبيش'),
      element('h3', 'spotlight-feature-title', item.title_ar || 'معلم من حبيش'),
      element('p', 'spotlight-feature-description', item.description_ar || item.importance_ar || 'سجل موثق ضمن بيانات المعالم المحلية.')
    );
    const credit = element('p', 'spotlight-feature-credit', 'الصورة: ' + cleanText(item.image_credit || item.image_photographer || 'المصور غير محدد', 160) + ' · ' + cleanText(item.image_license, 60));
    const actions = element('div', 'card-actions');
    const detailsButton = element('button', 'btn-sm', 'فتح التفاصيل');
    detailsButton.type = 'button';
    const source = element('a', 'btn-sm', 'المصدر');
    source.href = item.image_source_url || item.source_url;
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    source.referrerPolicy = 'no-referrer';
    actions.append(detailsButton, source);
    copy.append(credit, actions);
    card.append(photo, copy);
    const dialog = element('dialog', 'spotlight-detail-dialog');
    dialog.setAttribute('aria-label', item.title_ar || 'تفاصيل المعلم');
    const panel = element('section', 'spotlight-detail-panel');
    const close = element('button', 'btn-sm', 'إغلاق');
    close.type = 'button';
    close.addEventListener('click', () => dialog.close());
    panel.append(close, element('h3', 'item-title', item.title_ar || 'معلم من حبيش'),
      element('p', 'item-body', item.description_ar || item.importance_ar || ''),
      element('p', 'small muted', item.location_ar || item.cuzla || 'الموقع ضمن مديرية حبيش؛ الموضع التفصيلي حسب المصدر.'),
      element('p', 'small muted', 'المصدر: ' + cleanText(item.source_text || item.source_url || '', 600)),
      element('p', 'small muted', 'حقوق الصورة: ' + cleanText(item.image_credit || '', 160) + ' · ' + cleanText(item.image_license || '', 80)));
    dialog.append(panel);
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    detailsButton.addEventListener('click', () => dialog.showModal());
    target.append(card, dialog);
    return;
  }
  const candidates = [...state.places, ...state.history].filter(item => item.scope === 'hubaish_district');
  if (!candidates.length) return appendEmpty(target, 'لا توجد محطات مسجلة.');
  const date = getYemenDateParts();
  const day = dayOfYear(date.year, date.month, date.day);
  const item = candidates[day % candidates.length];
  const view = localizedDirectoryItem(item);
  const isHistory = state.history.some(entry => entry.id === item.id);
  const labels = { AR:'محطة اليوم', EN:'Today’s feature', TR:'Günün seçkisi', FR:'À la une du jour' };
  const meta = isHistory ? (view.period || 'محطة تاريخية') : (view.loc || 'معلم من حبيش');
  target.append(createContentCard(item, { meta, extraMeta: labels[state.lang] || labels.AR }));
}

function renderHistory(era = currentEra, query = '') {
  const target = document.getElementById('historyList');
  const needle = normalizeSearchQuery(query);
  const items = state.history.filter(item => item.scope === 'hubaish_district').filter(item => {
    const view = localizedDirectoryItem(item);
    return (era === 'all' || item.era === era) && (!needle || normalizeArabic(`${item.title} ${item.period} ${item.body} ${view.title} ${view.period} ${view.body}`).includes(needle));
  });
  target.replaceChildren();
  if (!items.length) return appendEmpty(target, state.lang==='EN'?'No matching history entries.':state.lang==='TR'?'Eşleşen tarih kaydı yok.':state.lang==='FR'?'Aucun événement correspondant.':'لا توجد نتائج مطابقة.');
  items.forEach(item => { const view = localizedDirectoryItem(item); const historyLabel={AR:'محطة تاريخية',EN:'History',TR:'Tarih',FR:'Histoire'}[state.lang]||'History'; target.append(createContentCard(item,{meta:view.period||item.period,extraMeta:historyLabel})); });
}

function renderPlaces(category = currentPlaceCategory, query = '') {
  const target = document.getElementById('placesList');
  if (target) {
    target.hidden = category === 'school';
    if (category === 'school') {
      target.replaceChildren();
      return;
    }
  }
  const needle = normalizeSearchQuery(query);
  const items = state.places.filter(item => item.scope === 'hubaish_district').filter(item => {
    const view = localizedDirectoryItem(item);
    return (category === 'all' || item.cat === category) &&
      (!needle || normalizeArabic(`${item.title} ${item.loc} ${item.body} ${view.title} ${view.loc} ${view.body}`).includes(needle));
  });
  target.replaceChildren();
  const empty = { AR:'لا توجد معالم مطابقة.', EN:'No matching landmarks.', TR:'Eşleşen yer bulunamadı.', FR:'Aucun monument correspondant.' };
  if (!items.length) return appendEmpty(target, empty[state.lang] || empty.AR);
  items.forEach(item => {
    const view = localizedDirectoryItem(item);
    const distance = Number.isFinite(item.distKm) ? ({
      AR:`مسافة تقديرية ${item.distKm} كم • ${item.dir || ''}`,
      EN:`Approx. distance ${item.distKm} km • ${item.dir || ''}`,
      TR:`Yaklaşık ${item.distKm} km • ${item.dir || ''}`,
      FR:`Distance approx. ${item.distKm} km • ${item.dir || ''}`
    }[state.lang] || '') : '';
    target.append(createContentCard(item, { meta: view.loc || item.loc, extraMeta: distance }));
  });
}

function renderUnverifiedHistoricalRecords() {
  const target = document.getElementById('unverifiedHistoricalRecordsList');
  if (!target) return;
  target.replaceChildren();
  const items = [
    ...state.places.filter(item => item.scope === 'unverified_location'),
    ...state.history.filter(item => item.scope === 'unverified_location')
  ];
  if (!items.length) return appendEmpty(target, state.lang === 'EN' ? 'No records awaiting geographic verification.' : state.lang === 'TR' ? 'Coğrafi doğrulama bekleyen kayıt yok.' : state.lang === 'FR' ? 'Aucun document en attente de vérification géographique.' : 'لا توجد سجلات تنتظر التحقق الجغرافي.');
  items.forEach(item => {
    const view = localizedDirectoryItem(item);
    const meta = state.history.some(entry => entry.id === item.id) ? (view.period || item.period || '') : (view.loc || item.loc || '');
    target.append(createContentCard(item, { meta, extraMeta: state.lang === 'EN' ? 'Geographic scope under review' : state.lang === 'TR' ? 'Coğrafi kapsam doğrulanıyor' : state.lang === 'FR' ? 'Portée géographique à vérifier' : 'النطاق الجغرافي قيد التحقق' }));
  });
}

function renderUzal(query = '') {
  const target = document.getElementById('uzalList');
  const needle = normalizeSearchQuery(query);
  const directoryNames = window.HubaishFeatures?.getUzal?.() || UZAL_22;
  if (window.HubaishCatalog?.renderDistricts) return window.HubaishCatalog.renderDistricts(target, directoryNames, needle, state.lang);
  const labels = {
    AR:{district:'عزلة',number:'عزلة',explore:'استكشف',question:'في مديرية حبيش'},
    EN:{district:'Sub-district',number:'Sub-district',explore:'Explore',question:'in Hubaish District'},
    TR:{district:'Bucak',number:'Bucak',explore:'Keşfet',question:'Hubaish ilçesinde'},
    FR:{district:'Sous-district',number:'Sous-district',explore:'Explorer',question:'dans le district de Hubaish'}
  }[state.lang] || {district:'Sub-district',number:'Sub-district',explore:'Explore',question:'in Hubaish District'};
  const items = directoryNames.map((name, index) => ({ name, number: index + 1 })).filter(item => !needle || normalizeArabic(item.name).includes(needle));
  target.replaceChildren();
  if (!items.length) return appendEmpty(target, state.lang==='EN'?'No matching sub-district.':state.lang==='TR'?'Eşleşen bucak yok.':state.lang==='FR'?'Aucun sous-district correspondant.':'لا توجد عزلة مطابقة.');
  items.forEach(item => {
    const card = element('article', 'item-card uzal-card');
    const row = element('div', 'item-meta');
    row.append(makeTag(labels.number+' #'+item.number, true));
    card.dataset.exploreId = item.name;
    card.dataset.exploreKind = 'uzal';
    card.append(heritageIcon('mountain'), row, element('h3', 'item-title', labels.district+' '+item.name), createAction(labels.explore, 'ask', labels.district+' '+item.name+' '+labels.question));
    target.append(card);
  });
}

function renderSocials() {
  const target = document.getElementById('socialLinksList');
  target.replaceChildren();
  if (!state.socials.length) return appendEmpty(target, 'لا توجد روابط مضافة.');
  state.socials.forEach(item => {
    if (!validHttpUrl(item.url)) return;
    const link = element('a', 'btn-sm', `↗ ${window.HubaishCatalog?.localizeSocial?.(item, state.lang) || item.name}`);
    link.href = item.url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.referrerPolicy = 'no-referrer';
    target.append(link);
  });
}

function renderAll() {
  renderSpotlight();
  renderHistory(currentEra, document.getElementById('histSearchInput').value);
  renderPlaces(currentPlaceCategory, document.getElementById('placeSearchInput').value);

  renderUnverifiedHistoricalRecords();
  renderUzal(document.getElementById('uzalSearchInput').value);
  window.HubaishGallery?.render?.();
  renderSocials();
  updateFavCount();
}

function updateFavCount() {
  document.getElementById('favCount').textContent = String(state.favs.length);
  const trigger = document.getElementById('favOpenBtn');
  if (trigger) { trigger.classList.remove('fav-count-pulse'); void trigger.offsetWidth; trigger.classList.add('fav-count-pulse'); }
}

function renderFavorites() {
  const target = document.getElementById('favListContainer');
  target.replaceChildren();
  const items = state.favs.map(findDirectoryItem).filter(Boolean);
  items.forEach(item => {
    const card = createContentCard(item);
    card.dataset.kind = state.history.some(entry => entry.id === item.id) ? 'history' : 'place';
    card.append(createAction('فتح البطاقة', 'navigateId', item.id, 'btn-primary'));
    target.append(card);
  });
  const externalCount = window.HubaishLifeTools?.renderExternalFavorites?.(target) || 0;
  if (!items.length && !externalCount) appendEmpty(target, 'لا توجد عناصر محفوظة بعد.');
}

function toggleFavorite(id) {
  if (!findDirectoryItem(id)) return;
  state.favs = isSaved(id) ? state.favs.filter(value => value !== id) : [...state.favs, id].slice(0, 300);
  saveState();
  renderAll();
  renderFavorites();
  showToast(isSaved(id) ? 'تمت الإضافة إلى المحفوظات' : 'تمت الإزالة من المحفوظات');
}

function switchHeritagePane(key) {
  const valid = ['library', 'history', 'places', 'districts'];
  if (!valid.includes(key)) return;
  const root = document.getElementById('view-heritage');
  if (!root) return;
  root.querySelectorAll('[data-heritage-pane]').forEach(button => {
    const active = button.dataset.heritagePane === key;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  const panels = {
    library: document.getElementById('heritageLibraryContent'),
    history: document.getElementById('heritageHistoryContent'),
    places: document.getElementById('heritagePlacesContent'),
    districts: document.getElementById('heritageDistrictsContent')
  };
  Object.entries(panels).forEach(([name, panel]) => {
    if (panel) {
      panel.hidden = name !== key;
      const subview = panel.querySelector('.heritage-subview');
      subview?.classList.toggle('active', name === key);
    }
  });
  state.heritagePane = key;
  saveState();
  window.dispatchEvent(new CustomEvent('hubaish:heritage-pane-change', { detail: { pane: key } }));
}

function moveToMainView(selector, targetId, closestSelector) {
  const source = document.querySelector(selector);
  const target = document.getElementById(targetId);
  if (!source || !target) return null;
  const moving = closestSelector ? source.closest(closestSelector) : source;
  if (!moving) return null;
  target.append(moving);
  return moving;
}

function initFiveTabArchitecture() {
  const main = document.querySelector('main.container');
  if (!main || main.dataset.fiveTabReady === 'true') return;

  const legacyViews = [
    ['#view-history', 'heritageHistoryContent'],
    ['#view-places', 'heritagePlacesContent'],
    ['#view-uzal', 'heritageDistrictsContent']
  ];
  legacyViews.forEach(([selector, targetId]) => {
    const node = document.querySelector(selector);
    const target = document.getElementById(targetId);
    if (!node || !target) return;
    node.classList.remove('view-section', 'active');
    node.classList.add('heritage-subview');
    target.append(node);
  });

  moveToMainView('#districtAtlas', 'heritageDistrictsContent');
  moveToMainView('#hubaishJobsPanel', 'servicesContent');
  moveToMainView('#hubaishServicesPanel', 'servicesContent');
  moveToMainView('#communityLostFormCard', 'servicesContent');
  moveToMainView('#knowledgeFridayMarket', 'marketFridayContent', '.knowledge-section');
  moveToMainView('#marketListingForm', 'marketFormContent', '.knowledge-submission-panel');

  document.querySelectorAll('[data-heritage-pane]').forEach(button => {
    button.addEventListener('click', () => switchHeritagePane(button.dataset.heritagePane));
  });
  document.querySelector('[data-services-action="students"]')?.addEventListener('click', event => {
    event.preventDefault();
    switchTab('heritage');
    switchHeritagePane('districts');
    window.setTimeout(() => {
      document.querySelector('#districtAtlas [data-atlas-tab="education"]')?.click();
      document.getElementById('districtAtlas')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  });

  window.HubaishNavigateToTab = tab => switchTab(tab);
  window.HubaishSetHeritagePane = key => switchHeritagePane(key);
  main.dataset.fiveTabReady = 'true';
  switchHeritagePane(state.heritagePane || 'history');
}

function switchTab(tab) {
  const legacyPane = LEGACY_HERITAGE_PANE[tab] || null;
  const nextTab = LEGACY_TAB_MAP[tab] || tab;
  const valid = ['home', 'heritage', 'market', 'services', 'more'];
  if (!valid.includes(nextTab)) return;
  if (legacyPane) state.heritagePane = legacyPane;
  state.tab = nextTab;
  document.querySelectorAll('.view-section').forEach(section => {
    section.classList.toggle('active', section.id === `view-${nextTab}`);
  });
  document.querySelectorAll('.nav-btn').forEach(button => {
    const active = button.dataset.tab === nextTab;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  if (nextTab === 'heritage') switchHeritagePane(state.heritagePane || 'history');
  saveState();
  window.dispatchEvent(new CustomEvent('hubaish:tab-change', { detail: { tab: nextTab, heritagePane: state.heritagePane } }));
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  if (modal._closeTimer) window.clearTimeout(modal._closeTimer);
  modal.classList.remove('is-closing');
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  const firstInput = modal.querySelector('input:not([type=file]), button');
  firstInput?.focus({ preventScroll: true });
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal || !modal.classList.contains('open')) return;
  modal.classList.remove('open');
  modal.classList.add('is-closing');
  modal.setAttribute('aria-hidden', 'true');
  if (modal._closeTimer) window.clearTimeout(modal._closeTimer);
  modal._closeTimer = window.setTimeout(() => {
    modal.classList.remove('is-closing');
    modal._closeTimer = null;
  }, 230);
}

function navigateByVoiceIntent(command) {
  const q=normalizeArabic(command);
  if(!/(افتح|انتقل|اذهب|روح|اعرض)/.test(q))return false;
  let tab=null,target=null,label='';
  if(/بوابه المشرفين|المشرفين|لوحه الاداره/.test(q)){tab='more';target='cloudAdminCard';label='بوابة المشرفين';}
  else if(/المعرض|معرض الصور|الصور/.test(q)){tab='more';target='hubaishGallery';label='معرض الصور';}
  else if(/المدارس|مدرسه|هجر العلم/.test(q)){tab='more';target='knowledgeSchoolsList';label='المدارس وهجر العلم';}
  else if(/الاعلام|الشخصيات|السير/.test(q)){tab='more';target='knowledgePeopleList';label='الأعلام والسير';}
  else if(/العزل|عزله/.test(q)){tab='uzal';label='العزل';}
  else if(/المعالم|الحصون|القلاع|المساجد/.test(q)){tab='places';label='المعالم';}
  if(!tab)return false;
  if(document.getElementById('aiModal')?.classList.contains('open'))closeModal('aiModal');
  switchTab(tab);
  const nestedPanel=target==='cloudAdminCard'?'admin':target==='hubaishGallery'||target==='knowledgePeopleList'||target==='knowledgeSchoolsList'?'gallery':null;
  if(nestedPanel)switchMoreTab(nestedPanel);
  if(target)window.setTimeout(()=>{
    const node=document.getElementById(target);
    node?.scrollIntoView({behavior:'smooth',block:'center'});
    if(target==='cloudAdminCard')document.getElementById('workerUsername')?.focus({preventScroll:true});
  },180);
  window.showToast?.('تم فتح '+label+'.');
  return true;
}
function applyVoiceTranscript(input, transcript) {
  const text=cleanText(transcript,500);
  if(!text)return;
  if(navigateByVoiceIntent(text)){
    if(input.id==='aiInput'){appendChatMessage('user',text);appendChatMessage('assistant','فتحت لك القسم المطلوب.');}
    if(input.id==='globalSearchInput'){input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));}
    return;
  }
  input.value=text;
  input.dispatchEvent(new Event('input',{bubbles:true}));
  input.focus({preventScroll:true});
  if(input.id==='aiInput')window.setTimeout(sendAiMessage,140);
}
function bindVoiceMic(buttonId, inputId) {
  const button = document.getElementById(buttonId);
  const input = document.getElementById(inputId);
  if (!button || !input) return;
  button.addEventListener('click', () => {
    const language = state.lang === 'AR' ? 'ar-YE' : state.lang === 'TR' ? 'tr-TR' : state.lang === 'FR' ? 'fr-FR' : 'en-US';
    const nativeSpeech = window.HubaishNativeSpeech;
    if (nativeSpeech && typeof nativeSpeech.startListening === 'function' && window.Capacitor?.getPlatform?.() === 'android') {
      const requestId = window.crypto?.randomUUID?.() || ('speech-' + Date.now() + '-' + Math.random().toString(36).slice(2));
      const receive = event => {
        const result = event.detail || {};
        if (result.requestId !== requestId) return;
        window.removeEventListener('hubaish:native-speech', receive);
        button.classList.remove('listening');
        button.disabled = false;
        if (result.error) {
          const messages = {
            'permission-denied': 'لم يتم منح إذن الميكروفون. يمكنك تفعيله من إعدادات التطبيق ثم المحاولة مرة أخرى.',
            'unavailable': 'خدمة التعرف الصوتي غير متاحة على هذا الجهاز حالياً.',
            'no-speech': 'لم نسمع صوتاً. تحدث ثم أعد المحاولة.',
            'network': 'تعذر الوصول إلى خدمة التعرف الصوتي. تحقق من الاتصال أو اكتب النص.',
            'busy': 'الميكروفون قيد الاستخدام. أغلق التطبيق الذي يستخدمه ثم حاول.',
            'cancelled': 'تم إيقاف الاستماع.'
          };
          showToast(messages[result.error] || 'تعذر التقاط الصوت. يمكنك كتابة النص بدلاً من ذلك.');
          return;
        }
        const transcript = cleanText(result.transcript || '', 500);
        if (transcript) applyVoiceTranscript(input, transcript);
        else showToast('لم تتضح الكلمات. حاول مرة أخرى.');
      };
      window.addEventListener('hubaish:native-speech', receive);
      button.classList.add('listening');
      button.disabled = true;
      try { nativeSpeech.startListening(requestId, language); }
      catch {
        window.removeEventListener('hubaish:native-speech', receive);
        button.classList.remove('listening');
        button.disabled = false;
        showToast('تعذر تشغيل الميكروفون. تحقق من إذن التسجيل في إعدادات التطبيق.');
      }
      return;
    }
    const SpeechRecognitionApi = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognitionApi) {
      showToast('الإملاء الصوتي غير متاح في هذا المتصفح. استخدم لوحة المفاتيح للبحث.');
      return;
    }
    let recognition;
    try { recognition = new SpeechRecognitionApi(); }
    catch {
      showToast('تعذر تجهيز الإملاء الصوتي. تحقق من إعدادات الميكروفون أو استخدم لوحة المفاتيح.');
      return;
    }
    recognition.lang = language;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    button.classList.add('listening');
    button.disabled = true;
    recognition.onresult = event => {
      const transcript = cleanText(event.results?.[0]?.[0]?.transcript, 500);
      if (transcript) applyVoiceTranscript(input, transcript);
    };
    recognition.onnomatch = () => showToast('لم تتضح الكلمات. حاول التحدث بوضوح وبالقرب من الميكروفون.');
    recognition.onerror = event => {
      const messages = {
        'not-allowed': 'لم يُسمح للمتصفح باستخدام الميكروفون. راجع إذن الميكروفون من إعدادات التطبيق.',
        'service-not-allowed': 'خدمة الإملاء الصوتي غير متاحة لهذا التطبيق. يمكنك كتابة البحث بدلاً من ذلك.',
        'audio-capture': 'لم يعثر الجهاز على ميكروفون متاح. تحقق من توصيله وأذوناته.',
        'no-speech': 'لم نسمع صوتاً. قرّب الهاتف وتحدث ثم أعد المحاولة.',
        'network': 'تعذر الوصول إلى خدمة الإملاء. تحقق من الإنترنت أو اكتب البحث.',
        'aborted': 'تم إيقاف الإملاء الصوتي.'
      };
      showToast(messages[event?.error] || 'تعذر التقاط الصوت. تحقق من إذن الميكروفون وحاول مرة أخرى.');
    };
    recognition.onend = () => { button.classList.remove('listening'); button.disabled = false; };
    try { recognition.start(); }
    catch (error) {
      button.classList.remove('listening');
      button.disabled = false;
      showToast(error?.name === 'NotAllowedError'
        ? 'لم يُسمح باستخدام الميكروفون. فعّل الإذن من إعدادات التطبيق.'
        : 'تعذر بدء الإملاء الصوتي. استخدم لوحة المفاتيح أو تحقق من أذونات الجهاز.');
    }
  });
}

function clearNavigationHighlight() {
  document.querySelectorAll('.navigation-highlight').forEach(node => node.classList.remove('navigation-highlight'));
}

function restoreNavigationPosition() {
  if (!navigationReturnState) return;
  const previous = navigationReturnState;
  navigationReturnState = null;
  clearNavigationHighlight();
  const button = document.getElementById('navigationReturn');
  if (button) button.hidden = true;
  switchTab(previous.tab || 'home');
  if (previous.tab === 'more' && previous.moreTab) switchMoreTab(previous.moreTab);
  (previous.openModals || []).forEach(id => openModal(id));
  window.requestAnimationFrame(() => window.scrollTo({ top: previous.scrollY || 0, behavior: 'smooth' }));
}

function navigateToRecord(id, preferredCategory = '', fallbackTitle = '') {
  const key = String(id || '');
  const record = window.HubaishKnowledge?.getRecord?.(key) ||
    (window.HubaishKnowledge?.allRecords?.() || []).find(item => String(item.id) === key) || null;
  const localPlace = state.places.find(item => String(item.id) === key) || null;
  let localHistory = state.history.find(item => String(item.id) === key) || null;
  const title = String(record?.title || fallbackTitle || localPlace?.title || localHistory?.title || '');
  if (!localHistory && record && (record.category === 'historyEvents' || preferredCategory === 'history')) {
    localHistory = {
      id: key,
      era: /1919|1915|1938|حديث|معاصر/.test(String(record.meta||record.era||'')) ? 'modern' : 'ancient',
      period: String(record.meta||record.era||'محطة تاريخية'),
      title: record.title,
      body: String(record.body||''),
      source: String(record.source||''),
      status: String(record.status||''),
      scope: 'hubaish_district'
    };
    state.history = [...state.history.filter(item=>String(item.id)!==key), localHistory];
  }
  const category = String(record?.category || preferredCategory || '');
  const districtName = category === 'district' || key.startsWith('district:')
    ? String(title || key.slice('district:'.length)).replace(/^عزل(?:ة|ه)\s*/, '').trim()
    : '';
  let tab = 'places';
  let moreTab = '';
  if (districtName) tab = 'uzal';
  else if (localHistory || category === 'historyEvents' || preferredCategory === 'history') tab = 'history';
  else if (localPlace || ['landmarkRecords','additionalMosques','schools','school','landmark'].includes(category)) tab = 'places';
  else if (['people','works','families','archives','researchNotes','community_link','marketplace','author','figure','archive','photo','districtUpdates'].includes(category)) {
    tab = 'more';
    moreTab = 'gallery';
  } else if (!record && !localPlace && !localHistory) {
    showToast('لم يتم العثور على البطاقة المطلوبة في الفهرس الحالي.');
    return false;
  } else {
    tab = 'more';
    moreTab = 'gallery';
  }

  clearNavigationHighlight();
  navigationReturnState = {
    tab: state.tab || 'home',
    moreTab: document.getElementById('view-more')?.dataset.activeMoreTab || 'explore',
    scrollY: window.scrollY,
    openModals: [...document.querySelectorAll('.modal-backdrop.open')].map(modal => modal.id)
  };
  const back = document.getElementById('navigationReturn');
  if (back) back.hidden = true;
  document.querySelectorAll('.modal-backdrop.open').forEach(modal => closeModal(modal.id));
  switchTab(tab);
  if (moreTab) switchMoreTab(moreTab);

  if (tab === 'places') {
    const search = document.getElementById('placeSearchInput');
    if (search) search.value = '';
    currentPlaceCategory = 'all';
    document.querySelectorAll('#placeFilters [data-pcat]').forEach(button => button.classList.toggle('active', button.dataset.pcat === 'all'));
    renderPlaces('all', '');
    window.HubaishKnowledge?.setPublicPlaceFilter?.('all');
  } else if (tab === 'history') {
    const search = document.getElementById('histSearchInput');
    if (search) search.value = '';
    currentEra = 'all';
    document.querySelectorAll('#histFilters [data-era]').forEach(button => button.classList.toggle('active', button.dataset.era === 'all'));
    renderHistory('all', '');
  } else if (tab === 'uzal') {
    const search = document.getElementById('uzalSearchInput');
    if (search) search.value = '';
    renderUzal('');
  }

  const findTarget = () => {
    const titleKey = normalizeArabic(title);
    const byTitle = node => {
      const heading = node.querySelector('.item-title, h2, h3, h4');
      return !!heading && normalizeArabic(heading.textContent) === titleKey;
    };
    if (tab === 'uzal') {
      const candidates = [...document.querySelectorAll('#uzalList [data-explore-id]')];
      return candidates.find(node => normalizeArabic(node.dataset.exploreId) === normalizeArabic(districtName)) ||
        candidates.find(node => normalizeArabic(node.querySelector('.item-title, h2, h3')?.textContent || '') === normalizeArabic('عزلة ' + districtName));
    }
    if (tab === 'history') {
      const candidates = [...document.querySelectorAll('#historyList [data-explore-id]')];
      return candidates.find(node => node.dataset.exploreId === key) || candidates.find(byTitle);
    }
    if (tab === 'places') {
      const candidates = [...document.querySelectorAll('#placesList [data-explore-id], #knowledgePublicPlacesList [data-knowledge-id]')];
      return candidates.find(node => node.dataset.exploreId === key || node.dataset.knowledgeId === key) || candidates.find(byTitle);
    }
    const candidates = [...document.querySelectorAll('#view-more [data-knowledge-id]')];
    return candidates.find(node => node.dataset.knowledgeId === key) || candidates.find(byTitle);
