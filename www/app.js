'use strict';

const STORAGE_KEY = 'hubaish_pwa_state_v1';
const MAX_BACKUP_BYTES = 1024 * 1024;
const YEMEN_TIME_ZONE = 'Asia/Aden';
const YEMEN_LAT = 14.1167;
const YEMEN_LNG = 44.0833;
const YEMEN_UTC_OFFSET_HOURS = 3;

const UZAL_22 = [
  'الناحية', 'بني شبيب', 'قحزة', 'العارضة', 'المشيرق', 'الصدر', 'ربع ظلمة', 'كومان', 'شباع', 'الوطئة', 'الدارحي', 'جبل عميقة', 'الجعافرة', 'التفادي', 'بني معين', 'صائر', 'بني الضاحتين', 'جبل خضراء', 'السلق', 'الفراعى', 'وادي المعقاب', 'تقيل العقاب'
];

const DEFAULT_HISTORY = [
  { id: 'h1', era: 'ancient', period: 'قبل الإسلام • رواية تحتاج تدقيقاً أثرياً', title: 'الجذور القديمة والحصون والصهاريج', body: 'تربط بعض الكتابات المحلية اسم حبيش بأصول حميرية أو سبئية، وتتناقل روايات عن حصون وصهاريج ومدرجات قديمة. لا يتوفر حتى الآن مسح أثري منشور يؤرخ هذه المنشآت في كل مواقع المديرية؛ لذلك يعرض هذا الربط بوصفه فرضية بحثية لا حقيقة محسومة.', status: 'local', source: 'كتاب نفيس الثمن في أسباب مسميات مديريات ومحافظات اليمن، مع الحاجة إلى تحقق أثري مستقل', sourceUrl: 'https://www.nafsam.org/ar/wp-content/uploads/2022/05/2022-05-28_01-12-25_532941-nafsam.pdf' , titleI18n: {"EN": "Early Origins, Forts and Cisterns"}, periodI18n: {"EN": "Pre-Islamic period • Account requiring archaeological verification"}, bodyI18n: {"EN": "Some local writings connect the name Hubaish with Himyarite or Sabaean origins and recount stories about old forts, cisterns and terraces. No published archaeological survey has dated these structures across the district. This connection is therefore presented as a research hypothesis, not an established fact."}, },
  { id: 'h2', era: 'ancient', period: 'القرن الرابع الهجري وما بعده • نص محقق وحاشية', title: 'حبيش في شروح كتب الهمداني', body: 'يقدم كتاب صفة جزيرة العرب إطاراً مهماً لجغرافية اليمن القديمة. وفي حاشية تحقيق محمد الأكوع ترد إحالات إلى اسم حبيش وجبل حبيش ضمن ضبط المواضع. ينبغي التمييز بين نص الهمداني نفسه وبين تعليقات المحقق، وعدم اعتبار الإحالة وحدها دليلاً على حدود المديرية الحديثة.', status: 'documented', source: 'صفة جزيرة العرب، حاشية التحقيق، صفحة 197 في النسخة الرقمية', sourceUrl: 'https://ablibrary.net/book_content/b/9942/205' , titleI18n: {"EN": "Hubaish in the Commentaries on al-Hamdani"}, periodI18n: {"EN": "From the 4th century AH onward • Edited text and commentary"}, bodyI18n: {"EN": "Sifat Jazirat al-Arab provides an important framework for the historical geography of Yemen. Muhammad Ali al-Akwa‘’s editorial notes refer to Hubaish and Jabal Hubaish when identifying locations. The author’s text must be distinguished from the editor’s notes; this reference alone does not establish the boundaries of the modern district."}, },
  { id: 'h4', scope: 'unverified_location', era: 'ancient', period: 'العصور الإسلامية • رواية محلية', title: 'المساجد والمدارس والحركة العلمية', body: 'تتداول الذاكرة المحلية أخبار مساجد قديمة ومجالس تعليم في ظُلمة وبني سيف والأشعوب. لم تتوفر فهارس منشورة أو تواريخ تأسيس موثقة لهذه المواقع أثناء إعداد هذه النسخة؛ ويحتاج هذا المحور إلى مقابلات مع الأهالي، وتصوير النقوش والوثائق الوقفية إن وجدت.', status: 'local', source: 'روايات محلية أولية تحتاج جمع وثائق ومقابلات ميدانية' , titleI18n: {"EN": "Mosques, Schools and Scholarly Activity"}, periodI18n: {"EN": "Islamic period • Local accounts"}, bodyI18n: {"EN": "Local memory preserves accounts of old mosques and study circles in Dhulmah, Bani Saif and Al-Ash‘ub. No published catalogues or verified founding dates were available for these sites when this edition was prepared. Further documentation requires local interviews and photographs of inscriptions and endowment records where available."}, },
  { id: 'h5', era: 'modern', period: 'أبريل–مايو 1919م', title: 'انتفاضة حبيش ضد الحكم الإمامي', body: 'تورد دراسات صحفية تاريخية ومقتطفات من مذكرات وتقارير معاصرة مقاومة أبناء حبيش للحملة الإمامية سنة 1919م، وتذكر الشيخ محمد عائض العقاب ومواجهات في محيط حبيش. تختلف الروايات في بعض تفاصيل المعارك ومدتها؛ لذا يعرض الحدث مع إحالاته، لا بوصف كل رقم متداول حقيقة متفقاً عليها.', status: 'documented', source: 'دراسة الساحل الغربي عن انتفاضات إب، ومقال نشوان نيوز عن حبيش', sourceUrl: 'https://www.alsahil.net/news20987.html' , titleI18n: {"EN": "The Hubaish Uprising against the Imamate"}, periodI18n: {"EN": "April–May 1919"}, bodyI18n: {"EN": "Historical press studies, memoir excerpts and contemporary reports describe resistance by Hubaish residents to the Imamate campaign in 1919 and mention Sheikh Muhammad Ayed al-Aqab and clashes around Hubaish. Accounts differ on some details and the duration of the fighting. The guide therefore cites the event without presenting every reported figure as settled fact."}, },
  { id: 'h6', era: 'modern', period: '1357هـ / نحو 1938م وما بعده', title: 'التحول الإداري وظُلمة والعزل', body: 'تذكر مادة تاريخية عن مخلاف الحبيشية تغييرات إدارية سنة 1357هـ وربط المنطقة بلواء إب بعد أن كانت تتبع قضاء رداع. وتُعرّف البيانات الإدارية المتاحة ظُلمة مركزاً للمديرية، بينما تسجل قائمة الدليل 22 عزلة. وظلت المدرجات والبن والحبوب جزءاً من النشاط الزراعي المحلي، لكن قياس تطور الإنتاج الزراعي يحتاج إلى سلسلة إحصائية حديثة، كما تحتاج حدود العزل وقراها إلى مطابقة مع سجل رسمي.', status: 'documented', source: 'مادة تاريخية عن مخلاف الحبيشية والتقسيم الإداري', sourceUrl: 'https://www.thu-raein.com/index.php/ar/makhaleef-ar/hubaish-district-ar' }
];

const DEFAULT_PLACES = [
  { id: 'p2', cat: 'fort', title: 'حصن حبيش (جبل حبيش)', loc: 'جبل حبيش — الموقع الدقيق قيد التحقق', elevation: 'غير موثق ميدانياً', importance: 'معلم مرتبط باسم الجبل والمديرية في الرواية المحلية.', status: 'local', body: 'يرتبط اسم الحصن بجبل حبيش في الذاكرة المحلية. يحتاج وصف الأسوار والصهاريج، وتحديد موضعها وحدودها، إلى تصوير ميداني ومقارنة بالخرائط والسجلات الأثرية قبل اعتماد تفاصيل معمارية أو تاريخ بناء.' , titleI18n: {"EN": "Administrative Changes, Dhulmah and the Sub-districts"}, periodI18n: {"EN": "1357 AH / around 1938 onward"}, bodyI18n: {"EN": "A historical account of al-Hubayshiyya records administrative changes in 1357 AH and the area's attachment to Ibb Liwa after it had belonged to Rada‘ District. Available administrative data identifies Dhulmah as the district centre, while this guide lists 22 sub-districts. Terraced farming, coffee and grain cultivation remained part of local activity. Measuring agricultural growth requires a modern statistical series, and sub-district boundaries and villages need to be matched against an official register."}, },
  { id: 'p3', cat: 'mosque', title: 'الجامع الكبير في ظُلمة', loc: 'مركز ظُلمة — العنوان التفصيلي قيد التوثيق', elevation: 'غير موثق ميدانياً', importance: 'معلم ديني واجتماعي في مركز المديرية.', status: 'local', body: 'يمثل الجامع الكبير نقطة مهمة في الحياة الدينية والاجتماعية في مركز ظُلمة. لا تتوفر في هذه النسخة وثيقة منشورة تثبت تاريخ البناء أو مراحل الترميم؛ يمكن إثراء البطاقة بصور الواجهة والنقوش وسجل الوقف بعد التحقق.' },
  { id: 'p4', cat: 'valley', title: 'وادي الدُّور ومدرجات البن', loc: 'وادي الدُّور — يحتاج تحديد حدوده', elevation: 'غير موثق ميدانياً', importance: 'مشهد زراعي مرتبط بالمدرجات والبن في الرواية المحلية.', status: 'local', body: 'تصف الروايات المحلية الوادي بمدرجاته الزراعية ومحاصيل البن والحبوب. تعتمد قيمة المكان على شبكة المدرجات ومصادر المياه والعمل الزراعي؛ وتحتاج أسماء القرى والروافد والارتفاعات إلى توثيق ميداني.' },
  { id: 'p5', cat: 'fort', title: 'حصن العارضة', loc: 'عزلة العارضة — الموضع الدقيق يحتاج تحققاً', elevation: 'غير موثق ميدانياً', importance: 'موقع حصني ضمن قائمة المعالم المقترحة للتوثيق.', status: 'local', body: 'يُدرج حصن العارضة ضمن أسماء المواقع التي يتداولها أبناء المنطقة. لم تتوفر إحداثيات أو دراسة منشورة تثبت تاريخ البناء أو مكوناته؛ ويستحسن توثيق مدخله وجدرانه وأي نقوش أو روايات مرتبطة به قبل كتابة تاريخ تفصيلي.' },
  { id: 'p6', cat: 'fort', title: 'حصن المنار', loc: 'الموقع والعزلة بحاجة إلى تأكيد', elevation: 'غير موثق ميدانياً', importance: 'موقع تراثي مقترح ضمن سجل الحصون.', status: 'local', body: 'تحتاج بطاقة حصن المنار إلى تحديد موضعه بالاسم المحلي والإحداثيات، ثم توثيق ما بقي من منشآته. لا تنسب إليه هذه النسخة تاريخاً أو ارتفاعاً غير مسند.' },
  { id: 'p7', cat: 'fort', title: 'حصن الشرف', loc: 'الموقع والعزلة بحاجة إلى تأكيد', elevation: 'غير موثق ميدانياً', importance: 'اسم حصن وارد في قائمة المواقع المقترحة.', status: 'local', body: 'يضاف حصن الشرف إلى سجل التراث المحلي بوصفه موقعاً يحتاج إلى التحقق. يمكن استكمال البطاقة بصور ميدانية ووصف التضاريس ومواد البناء وشهادات الأهالي.' },
  { id: 'p8', cat: 'mountain', title: 'جبل عميقة', loc: 'عميقة — يلزم تثبيت نقطة القمة', elevation: 'غير موثق ميدانياً', importance: 'مرتفع جبلي مرتبط بالذاكرة المحلية والمشهد الريفي.', status: 'local', body: 'يُعرف جبل عميقة ضمن أسماء المرتفعات المتداولة في حبيش. لا تعتمد هذه النسخة ارتفاعاً رقمياً أو مسار وصول؛ إذ يتطلب ذلك قياساً جغرافياً وتحديد نقطة القمة ومداخل الجبل.' },
  { id: 'p9', cat: 'mountain', title: 'جبل خضراء', loc: 'عزلة جبل خضراء — الارتفاع قيد التحقق', elevation: 'غير موثق ميدانياً', importance: 'مرتفع يحمل اسم إحدى العزل الواردة في قائمة الدليل.', status: 'local', body: 'يرتبط اسم جبل خضراء بالتقسيم المحلي وبالطبيعة الجبلية للمديرية. يمكن أن توثق البطاقة المدرجات والقرى القريبة ومصادر المياه بعد مراجعة الخرائط والزيارات الميدانية.' },
  { id: 'p10', cat: 'mountain', title: 'مرتفعات ظُلمة', loc: 'محيط مركز ظُلمة', elevation: 'غير موثق ميدانياً', importance: 'تطل على مركز المديرية ومحيطه العمراني والزراعي.', status: 'local', body: 'تجمع مرتفعات ظُلمة بين المشهد العمراني والحقول والمنحدرات. لا تعني التسمية قمة واحدة محددة؛ ويحتاج تحديد نطاقها وارتفاعاتها إلى طبقة تضاريس أو مسح GPS.', titleI18n:{EN:'Dhulmah Highlands'}, locI18n:{EN:'Around the Dhulmah district centre'}, bodyI18n:{EN:'The Dhulmah Highlands overlook the district centre, surrounding fields and mountain slopes. The name does not identify one single summit. Their extent and elevation require a terrain layer or a field GPS survey.'} },
  { id: 'p11', cat: 'mountain', title: 'جبل بني شبيب', loc: 'بني شبيب — يلزم التحقق من الامتداد', elevation: 'غير موثق ميدانياً', importance: 'مرتفع مرتبط باسم عزلة بني شبيب.', status: 'local', body: 'يرتبط الجبل باسم بني شبيب في القائمة المحلية. توثق البطاقة حالياً الاسم فقط، وتنتظر تحديد القمم والقرى والطرق الزراعية ومصادر المياه من مصادر محلية معتمدة.' },
  { id: 'p13', cat: 'valley', title: 'وادي الشعيب', loc: 'الموقع التفصيلي قيد التحقق', elevation: 'غير موثق ميدانياً', importance: 'وادي محلي مقترح للتوثيق الطبيعي والزراعي.', status: 'local', body: 'تحتاج هذه البطاقة إلى تعيين حدود الوادي والقرى المحاذية وموسمية جريانه. يمكن إكمالها بصور للمنحدرات والمدرجات ومواقع عبور السيول.' },
  { id: 'p14', cat: 'valley', title: 'غيول حبيش الموسمية', loc: 'مواضع متعددة — تحتاج حصر مواقع', elevation: 'غير موثق ميدانياً', importance: 'مصادر مياه موسمية ذات صلة بالزراعة والغطاء النباتي.', status: 'local', body: 'تشير التسمية إلى عيون ومجاري مياه موسمية متفرقة. لا تمثل البطاقة غيلاً واحداً بإحداثيات معتمدة؛ وينبغي تسجيل كل موقع على حدة وقياس استمرارية جريانه وموسم ظهوره.' },
  { id: 'p16', cat: 'mosque', title: 'المساجد العلمية القديمة في بني سيف والأشعوب', loc: 'بني سيف والأشعوب — المواقع الفردية غير محصورة', elevation: 'غير موثق ميدانياً', importance: 'ذاكرة التعليم الديني ومجالس القراءة في القرى.', status: 'local', body: 'تتداول الذاكرة المحلية وجود مساجد ومجالس تعليم قديمة في بني سيف والأشعوب. هذه بطاقة تجميعية لا تمثل مسجداً واحداً، ويجب فصل كل مبنى في سجل مستقل بعد حصر الاسم والوقف والنقوش وتاريخ الترميم.' }
];

const DEFAULT_SOCIALS = [{ name: 'مديرية حبيش HUBAISH DISTRICT', url: 'https://www.facebook.com/share/g/1JMCzDUsdZ/' }, { name: 'المركز الوطني للمعلومات اليمني', url: 'https://yemen-nic.info/contents/Brief/detail.php?ID=7617&phrase_id=1191776&print=Y' }];

const I18N = {
  AR: { dir: 'rtl', appName: 'دليل حبيش الذكي', appSub: 'خدمات • تراث • مجتمع', govBadge: 'محافظة إب • الجمهورية اليمنية', statCenter: 'مركز المديرية', heroTitle: 'دليل حبيش', heroDesc: 'موسوعة رقمية لتاريخ حبيش وعزلها وقراها وحصونها ومعالمها ومواقيت الصلاة.', statUzal: 'عزلة إدارية', statArea: 'كم² المساحة', statPop: 'نسمة (تعداد)', spotlightTitle: 'معلم مختار من حبيش', navHome: 'الرئيسية', navHistory: 'التاريخ', navPlaces: 'المعالم', navUzal: 'العزل', navMore: 'المزيد', moreExplore: "الاستكشاف والاختبار", moreTools: "الأدوات والمقارنة", morePersonal: "المفضلة والإعدادات", moreAdmin: "بوابة المشرفين", moreJobs:"الوظائف والمهارات", moreServices:"خدمات حبيش", moreFavorites: "فتح المفضلة", moreDistrict: "حول المديرية", adminTabEdit: "إضافة / تعديل محتوى", adminTabList: "قائمة المحتوى الحالي", adminTabUsers: "المشرفون والصلاحيات", adminTabAudit: "سجل التدقيق والنسخ الاحتياطي", cloudLocaleSummary: "إضافة ترجمات EN / TR / FR", geoProfileTag: "ملف جغرافي", geoProfileTitle: "الموقع والحدود والطبيعة", geoProfileIntro: "تقع حبيش في الجزء الشمالي الغربي من محافظة إب. ويصف المرجع المحلي حدودها شمالاً بالقفر، وشرقاً بالمخادر، وغرباً بحزم العدين، وجنوباً بإب والعدين. يذكر المرجع نفسه مسافتين مختلفتين عن مدينة إب، 42 كم في مقدمة النص و27 كم في خاتمته؛ لذلك لا نعتمد مسافة ثابتة قبل مطابقتها بخريطة رسمية. هذه حدود وصفية من مرجع ثانوي وليست بديلاً عن الخريطة الإدارية المعتمدة.", geoTerrain: "التضاريس", geoTerrainText: "مرتفعات جبلية وسفوح ومدرجات زراعية؛ ومن أشهر الأسماء المحلية جبل الخضراء وجبل حبيش.", geoAgriculture: "الزراعة", geoAgricultureText: "مدرجات وحقول ريفية. وتشير مصادر محلية إلى البن والحبوب، بينما تعد الحبوب والخضروات من محاصيل محافظة إب الرئيسة.", geoWater: "المياه", geoWaterText: "تصف المصادر صهاريج وكروفاً محفورة في الصخر عند مواقع تاريخية مثل قلعة خدد ومصنعة وحاظة. لا تتوفر خريطة منشورة كاملة للغيول والأودية في هذه النسخة.", geoClimate: "المناخ", geoClimateText: "يتغير المشهد الزراعي والغطاء النباتي مع الارتفاع وموسم المطر. لا نعرض درجات حرارة أو معدلات أمطار محلية دون محطة أرصاد موثقة.", geoSourcesLabel: "مصادر الملف:", geoDataCaveat: "يورد جدول OCHA/HNRP 2025 مساحة 228 كم² وتعداداً تقديرياً 162,023 يشمل السكان والنازحين. أما 105,998 فهو رقم تعداد 2004، فلا يُعرضان بوصفهما القياس نفسه. بيانات الارتفاعات نطاق تقريبي وليست قياساً مساحياً.", storiesTitle: "استكشف حبيش في لحظات", storiesTag: "قصص بصرية", pulseTitle: "نبض حبيش الاستكشافي", pulseSubtitle: "اختر وجهتك التالية", westIbbMountains: "جبال إب الغربية", searchPlaceholder: "ابحث عن عزلة أو قرية أو حصن أو حدث...", dataSourceNote: "عدد السكان وفق تعداد 2004. تُستخدم مساحة 228 كم² في بيانات OCHA/Local Governance، بينما يذكر مرجع محلي آخر 330 كم²؛ لذلك يبقى رقم المساحة بحاجة إلى حسم رسمي. بيانات الارتفاعات نطاق تقريبي وليست قياساً مساحياً.", moreSections: "أقسام المزيد", openGeoProfile: "فتح الملف الجغرافي", galleryExploreCta:"معرض صور حبيش التراثي",galleryHomeDescription:"شاهد صوراً موثقة من حصون حبيش وقراها ووديانها.",galleryOpenLabel:"افتح المعرض",photoEditorTitle:"توثيق صورة المعلم",photoUploadLabel:"رفع صورة من الجهاز مع ضغط تلقائي",photoUploadHint:"يُضغط الملف قبل حفظه في سجل المحتوى. الحد الأقصى للنسخة المضغوطة 180 كيلوبايت.",photoUrlLabel:"أو رابط صورة موثق",photoCategoryLabel:"تصنيف الصورة في المعرض",photoCategoryForts:"الحصون والقلاع",photoCategoryValleys:"الوديان والمدرجات",photoCategoryVillages:"القرى والعزل",photoCategoryHeritage:"الآثار والمساجد",photoPhotographerLabel:"اسم المصور",photoAltArLabel:"النص البديل AR",photoAltEnLabel:"النص البديل EN",photoAltTrLabel:"النص البديل TR",photoAltFrLabel:"النص البديل FR",photoCaptionArLabel:"وصف الصورة AR",photoCaptionEnLabel:"وصف الصورة EN",photoCaptionTrLabel:"وصف الصورة TR",photoCaptionFrLabel:"وصف الصورة FR",photoCreditLabel:"نسبة الصورة / الجهة الناشرة",photoLicenseLabel:"الرخصة",photoSourceLabel:"رابط صفحة المصدر",photoVerifiedLabel:"أؤكد أن الصورة تخص مديرية حبيش وأن بيانات نسبها ومصدرها صحيحة" },
  EN: { dir: 'ltr', appName: 'Hubaish Guide', appSub: 'Services • Heritage • Community', govBadge: 'Ibb Governorate • Yemen', statCenter: 'District center', heroTitle: 'Hubaish Guide', heroDesc: 'A local guide to Hubaish history, sub-districts, villages, forts, landmarks and prayer times.', searchPlaceholder: 'Search for a sub-district, village, fort or event...', marketSearchPlaceholder: 'Search for a shop, product, craft or village...', statUzal: 'Sub-districts', statArea: 'Area in km²', statPop: 'Population', spotlightTitle: 'Featured landmark', navHome: 'Home', navHistory: 'History', navPlaces: 'Landmarks', navUzal: 'Sub-districts', navMore: 'More', moreExplore: "Explore and quiz", moreTools: "Tools and comparison", morePersonal: "Favorites and settings", moreAdmin: "Admin portal", moreJobs:"Jobs & Skills", moreServices:"Hubaish Services", moreFavorites: "Open favorites", moreDistrict: "About the district", adminTabEdit: "Add / edit content", adminTabList: "Current content", adminTabUsers: "Administrators and roles", adminTabAudit: "Audit log and backups", cloudLocaleSummary: "Add EN / TR / FR translations", geoProfileTag: "Geographic profile", geoProfileTitle: "Location, boundaries and nature", geoProfileIntro: "Hubaish lies in the northwestern part of Ibb Governorate. A local reference describes its borders as Al-Qafr to the north, Al-Makhadir to the east, Hazm Al-Udayn to the west, and Ibb and Al-Udayn to the south. The same reference gives two different distances from Ibb city, 42 km in its introduction and 27 km in its conclusion, so this guide does not adopt a fixed distance until it is checked against an official map. These are descriptive boundaries from a secondary source, not a substitute for the approved administrative map.", geoTerrain: "Terrain", geoTerrainText: "Mountain highlands, slopes and agricultural terraces. Local place names include Jabal Al-Khadra and Jabal Hubaish.", geoAgriculture: "Agriculture", geoAgricultureText: "Rural terraces and fields. Local sources mention coffee and grain, while grain and vegetables are among the main crops of Ibb Governorate.", geoWater: "Water", geoWaterText: "Sources describe cisterns and rock-cut reservoirs at historical sites such as Khudad Fort, Masna'a and Haza. This edition does not include a complete published map of springs and valleys.", geoClimate: "Climate", geoClimateText: "Agriculture and vegetation vary with elevation and the rainy season. Local temperatures and rainfall rates are not shown without a documented weather station.", geoSourcesLabel: "Profile sources:", geoDataCaveat: "The OCHA/HNRP 2025 table lists an area of 228 km² and an estimated population of 162,023 including residents and displaced people. The figure 105,998 is from the 2004 census; the two figures do not describe the same measurement. Elevation values are approximate ranges, not a land survey.", storiesTitle: "Explore Hubaish in moments", storiesTag: "Visual stories", pulseTitle: "Hubaish explorer pulse", pulseSubtitle: "Choose your next destination", westIbbMountains: "Western Ibb Mountains", searchPlaceholder: "Search a sub-district, village, fort or event...", dataSourceNote: "Population uses the 2004 census. The OCHA/Local Governance dataset lists 228 km², while another local reference lists 330 km², so the area still needs official confirmation. Elevations are approximate ranges, not survey measurements.", moreSections: "More sections", openGeoProfile: "Open geographic profile", galleryExploreCta:"Hubaish Heritage Photo Gallery",galleryHomeDescription:"Browse attributed photographs of Hubaish forts, villages and wadis.",galleryOpenLabel:"Open photo gallery",photoEditorTitle:"Document a landmark photo",photoUploadLabel:"Upload a photo with automatic compression",photoUploadHint:"The image is compressed before it is saved. Maximum compressed size: 180 KB.",photoUrlLabel:"Or provide a verified image URL",photoCategoryLabel:"Gallery category",photoCategoryForts:"Forts and castles",photoCategoryValleys:"Wadis and terraces",photoCategoryVillages:"Villages and sub-districts",photoCategoryHeritage:"Heritage and mosques",photoPhotographerLabel:"Photographer name",photoAltArLabel:"Alternative text AR",photoAltEnLabel:"Alternative text EN",photoAltTrLabel:"Alternative text TR",photoAltFrLabel:"Alternative text FR",photoCaptionArLabel:"Photo description AR",photoCaptionEnLabel:"Photo description EN",photoCaptionTrLabel:"Photo description TR",photoCaptionFrLabel:"Photo description FR",photoCreditLabel:"Photo credit / publisher",photoLicenseLabel:"Licence",photoSourceLabel:"Source page URL",photoVerifiedLabel:"I confirm that this photo depicts Hubaish District and its attribution and source details are correct" },
  TR: { dir: 'ltr', appName: 'Hubaish Akıllı Rehberi', appSub: 'Hizmetler • Miras • Topluluk', govBadge: 'İbb Valiliği • Yemen', statCenter: 'İlçe merkezi', heroTitle: 'Hubaish Rehberi', heroDesc: 'Hubeyş tarihi, bucakları, köyleri, kaleleri, tarihi yerleri ve namaz vakitleri için yerel rehber.', statUzal: 'Bucak', statArea: 'Alan km²', statPop: 'Nüfus', spotlightTitle: 'Öne çıkan eser', navHome: 'Ana Sayfa', navHistory: 'Tarih', navPlaces: 'Yerler', navUzal: 'Bucaklar', navMore: 'Daha Fazla', moreExplore: "Keşif ve bilgi testi", moreTools: "Araçlar ve karşılaştırma", morePersonal: "Favoriler ve ayarlar", moreAdmin: "Yönetici kapısı", moreJobs:"İşler ve Beceriler", moreServices:"Hubaish Hizmetleri", moreFavorites: "Favorileri aç", moreDistrict: "İlçe hakkında", adminTabEdit: "İçerik ekle / düzenle", adminTabList: "Mevcut içerik listesi", adminTabUsers: "Yöneticiler ve yetkiler", adminTabAudit: "Denetim kaydı ve yedekler", cloudLocaleSummary: "EN / TR / FR çevirilerini ekle", geoProfileTag: "Coğrafi profil", geoProfileTitle: "Konum, sınırlar ve doğa", geoProfileIntro: "Hubaish, İbb Valiliği'nin kuzeybatı bölümünde yer alır. Yerel bir kaynak sınırlarını kuzeyde El-Kafr, doğuda El-Mahadir, batıda Hazm El-Udeyn, güneyde ise İbb ve El-Udeyn olarak tanımlar. Aynı kaynak İbb şehrine uzaklık için girişte 42 km, sonuç bölümünde 27 km olmak üzere iki farklı değer verir. Bu nedenle resmî haritayla doğrulanmadan sabit bir mesafe kullanılmaz. Bunlar ikincil bir kaynaktan alınan betimleyici sınırlardır ve onaylı idarî haritanın yerine geçmez.", geoTerrain: "Yer şekilleri", geoTerrainText: "Dağlık yükseltiler, yamaçlar ve tarım terasları bulunur. Yerel adlar arasında Cebel el-Hadra ve Cebel Hubaish yer alır.", geoAgriculture: "Tarım", geoAgricultureText: "Kırsal teraslar ve tarlalar vardır. Yerel kaynaklar kahve ve tahıldan söz eder; tahıl ve sebzeler İbb Valiliği'nin başlıca ürünleri arasındadır.", geoWater: "Su kaynakları", geoWaterText: "Kaynaklarda Hudud Kalesi, Masna'a ve Haza gibi tarihî alanlarda sarnıçlar ve kayaya oyulmuş su depoları anlatılır. Bu sürümde pınarları ve vadileri gösteren eksiksiz bir yayımlanmış harita bulunmaz.", geoClimate: "İklim", geoClimateText: "Tarım ve bitki örtüsü yükseltiye ve yağış mevsimine göre değişir. Belgelenmiş bir meteoroloji istasyonu olmadan yerel sıcaklık ve yağış oranları gösterilmez.", geoSourcesLabel: "Profil kaynakları:", geoDataCaveat: "OCHA/HNRP 2025 tablosu 228 km² alan ve yerleşik nüfus ile yerinden edilmiş kişileri kapsayan 162.023 tahmini nüfus bildirir. 105.998 sayısı 2004 nüfus sayımındandır; bu iki sayı aynı ölçümü ifade etmez. Yükseklikler arazi ölçümü değil, yaklaşık aralıklardır.", storiesTitle: "Hubaish'i anlar içinde keşfedin", storiesTag: "Görsel hikâyeler", pulseTitle: "Hubaish keşif akışı", pulseSubtitle: "Bir sonraki hedefinizi seçin", westIbbMountains: "Batı İbb Dağları", searchPlaceholder: "Bucak, köy, kale veya olay arayın...", dataSourceNote: "Nüfus için 2004 sayımı kullanılmıştır. OCHA/Yerel Yönetim verileri 228 km², başka bir yerel kaynak ise 330 km² bildirir; bu nedenle alanın resmî olarak doğrulanması gerekir. Yükseklikler ölçüm değil, yaklaşık aralıklardır.", moreSections: "Diğer bölümler", openGeoProfile: "Coğrafi profili aç", galleryExploreCta:"Hubaish Miras Fotoğraf Galerisi",galleryHomeDescription:"Hubaish kaleleri, köyleri ve vadilerinden kaynaklı fotoğraflara göz atın.",galleryOpenLabel:"Fotoğraf galerisini aç",photoEditorTitle:"Yer fotoğrafını belgele",photoUploadLabel:"Otomatik sıkıştırmayla cihazdan fotoğraf yükle",photoUploadHint:"Dosya içerik kaydına eklenmeden önce sıkıştırılır. En yüksek sıkıştırılmış boyut 180 KB.",photoUrlLabel:"Veya doğrulanmış bir fotoğraf bağlantısı girin",photoCategoryLabel:"Galeri kategorisi",photoCategoryForts:"Kaleler",photoCategoryValleys:"Vadiler ve teraslar",photoCategoryVillages:"Köyler ve bucaklar",photoCategoryHeritage:"Miras ve camiler",photoPhotographerLabel:"Fotoğrafçı adı",photoAltArLabel:"Alternatif metin AR",photoAltEnLabel:"Alternatif metin EN",photoAltTrLabel:"Alternatif metin TR",photoAltFrLabel:"Alternatif metin FR",photoCaptionArLabel:"Fotoğraf açıklaması AR",photoCaptionEnLabel:"Fotoğraf açıklaması EN",photoCaptionTrLabel:"Fotoğraf açıklaması TR",photoCaptionFrLabel:"Fotoğraf açıklaması FR",photoCreditLabel:"Fotoğraf kredisi / yayıncı",photoLicenseLabel:"Lisans",photoSourceLabel:"Kaynak sayfası bağlantısı",photoVerifiedLabel:"Bu fotoğrafın Hubaish ilçesine ait olduğunu ve kaynak bilgilerinin doğru olduğunu onaylıyorum" },
  FR: { dir: 'ltr', appName: 'Guide intelligent de Hubaish', appSub: 'Services • Patrimoine • Communauté', govBadge: 'Gouvernorat d’Ibb • Yémen', statCenter: 'Centre du district', heroTitle: 'Guide de Hubaish', heroDesc: 'Guide local de l’histoire, des sous-districts, villages, forts, monuments et horaires de prière de Hubaish.', statUzal: 'Sous-districts', statArea: 'Superficie km²', statPop: 'Population', spotlightTitle: 'Monument à la une', navHome: 'Accueil', navHistory: 'Histoire', navPlaces: 'Monuments', navUzal: 'Sous-districts', navMore: 'Plus', moreExplore: "Explorer et tester", moreTools: "Outils et comparaison", morePersonal: "Favoris et paramètres", moreAdmin: "Portail administrateur", moreJobs:"Emplois et compétences", moreServices:"Services de Hubaish", moreFavorites: "Ouvrir les favoris", moreDistrict: "À propos du district", adminTabEdit: "Ajouter / modifier le contenu", adminTabList: "Contenu actuel", adminTabUsers: "Administrateurs et rôles", adminTabAudit: "Journal d’audit et sauvegardes", cloudLocaleSummary: "Ajouter les traductions EN / TR / FR", geoProfileTag: "Profil géographique", geoProfileTitle: "Situation, limites et nature", geoProfileIntro: "Hubaish se situe dans la partie nord-ouest du gouvernorat d’Ibb. Une source locale décrit ses limites ainsi : Al-Qafr au nord, Al-Makhadir à l’est, Hazm Al-Udayn à l’ouest, et Ibb et Al-Udayn au sud. La même source donne deux distances différentes de la ville d’Ibb, 42 km dans son introduction et 27 km dans sa conclusion. Ce guide ne retient donc pas de distance fixe avant vérification sur une carte officielle. Il s’agit de limites descriptives issues d’une source secondaire, et non d’un remplacement de la carte administrative approuvée.", geoTerrain: "Relief", geoTerrainText: "Des hautes terres montagneuses, des versants et des terrasses agricoles. Parmi les noms locaux figurent Jabal Al-Khadra et Jabal Hubaish.", geoAgriculture: "Agriculture", geoAgricultureText: "Des terrasses et des champs ruraux. Des sources locales mentionnent le café et les céréales, tandis que les céréales et les légumes comptent parmi les principales cultures du gouvernorat d’Ibb.", geoWater: "Eau", geoWaterText: "Les sources décrivent des citernes et des réservoirs creusés dans la roche sur des sites historiques comme le fort de Khudad, Masna'a et Haza. Cette édition ne comprend pas de carte publiée complète des sources et des vallées.", geoClimate: "Climat", geoClimateText: "L’agriculture et la couverture végétale varient selon l’altitude et la saison des pluies. Aucune température ni moyenne pluviométrique locale n’est affichée sans station météorologique documentée.", geoSourcesLabel: "Sources du profil :", geoDataCaveat: "Le tableau OCHA/HNRP 2025 indique une superficie de 228 km² et une population estimée à 162 023 personnes, comprenant résidents et déplacés. Le chiffre de 105 998 provient du recensement de 2004 ; ces deux chiffres ne décrivent pas la même mesure. Les altitudes sont des fourchettes approximatives, pas un relevé topographique.", storiesTitle: "Explorer Hubaish en quelques instants", storiesTag: "Récits visuels", pulseTitle: "Parcours exploratoire de Hubaish", pulseSubtitle: "Choisissez votre prochaine destination", westIbbMountains: "Montagnes de l’ouest d’Ibb", searchPlaceholder: "Rechercher un sous-district, village, fort ou événement...", dataSourceNote: "La population indiquée provient du recensement de 2004. Les données OCHA/administration locale indiquent 228 km², tandis qu’une autre référence locale mentionne 330 km² ; la superficie doit donc être confirmée officiellement. Les altitudes sont approximatives et non issues d’un relevé.", moreSections: "Autres rubriques", openGeoProfile: "Ouvrir le profil géographique", galleryExploreCta:"Galerie photo patrimoniale de Hubaish",galleryHomeDescription:"Consultez des photos attribuées des forts, villages et vallées de Hubaish.",galleryOpenLabel:"Ouvrir la galerie",photoEditorTitle:"Documenter une photo de site",photoUploadLabel:"Téléverser une photo avec compression automatique",photoUploadHint:"L’image est compressée avant son enregistrement. Taille compressée maximale : 180 Ko.",photoUrlLabel:"Ou saisir une URL d’image vérifiée",photoCategoryLabel:"Catégorie de la galerie",photoCategoryForts:"Forts et châteaux",photoCategoryValleys:"Vallées et terrasses",photoCategoryVillages:"Villages et sous-districts",photoCategoryHeritage:"Patrimoine et mosquées",photoPhotographerLabel:"Nom du photographe",photoAltArLabel:"Texte alternatif AR",photoAltEnLabel:"Texte alternatif EN",photoAltTrLabel:"Texte alternatif TR",photoAltFrLabel:"Texte alternatif FR",photoCaptionArLabel:"Description de la photo AR",photoCaptionEnLabel:"Description de la photo EN",photoCaptionTrLabel:"Description de la photo TR",photoCaptionFrLabel:"Description de la photo FR",photoCreditLabel:"Crédit photo / éditeur",photoLicenseLabel:"Licence",photoSourceLabel:"URL de la page source",photoVerifiedLabel:"Je confirme que cette photo représente le district de Hubaish et que sa source et son attribution sont exactes" }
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
let themeGlyphTimer = 0;
let navigationReturnState = null;
let navigationRenderListener = null;
let navigationMutationObserver = null;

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

function readLocalJSON(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}
function writeLocalJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}
async function fetchJSONWithTimeout(url, options = {}, timeoutMs = 5000) {
  if (window.HubaishApi?.fetchJSON) return window.HubaishApi.fetchJSON(url, options, timeoutMs);
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), Math.max(1, timeoutMs));
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload?.error || ('HTTP ' + response.status));
    return payload;
  } finally {
    window.clearTimeout(timeout);
  }
}
window.HubaishOffline = Object.freeze({
  readJSON: readLocalJSON,
  writeJSON: writeLocalJSON,
  fetchJSON: fetchJSONWithTimeout,
  timeoutMs: 5000
});

function loadState() {
  const cached = readLocalJSON(STORAGE_KEY, null);
  return cached && typeof cached === 'object' && !Array.isArray(cached)
    ? normalizeState(cached)
    : normalizeState({});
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

function showToast(message, options = {}) {
  const element = document.getElementById('toast');
  if (!element) return;
  const text = String(message);
  const successful = options.success === true || /^(?:تم(?:ت)?(?:\s|$)|حُفظ|حفظ|نجح|نجحت|saved\b|copied\b|added\b|shared\b|updated\b|downloaded\b|imported\b|exported\b|completed\b|kaydedildi\b|kopyalandı\b|eklendi\b|paylaşıldı\b|güncellendi\b|enregistré\b|copié\b|ajouté\b|partagé\b|mis à jour\b|terminé\b)/iu.test(text);
  window.clearTimeout(toastTimer);
  element.replaceChildren();
  element.classList.toggle('toast-success', successful);
  element.classList.toggle('has-action', Boolean(options.actionLabel && typeof options.onAction === 'function'));
  if (successful) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', 'toast-check-icon');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', 'm5 12 4 4L19 6');
    svg.append(path);
    element.append(svg);
  }
  const messageNode = document.createElement('span');
  messageNode.className = 'toast-message';
  messageNode.textContent = text;
  element.append(messageNode);
  if (options.actionLabel && typeof options.onAction === 'function') {
    const action = document.createElement('button');
    action.type = 'button';
    action.className = 'toast-action';
    action.textContent = String(options.actionLabel);
    action.addEventListener('click', event => {
      event.stopPropagation();
      element.classList.remove('show');
      options.onAction();
    }, { once: true });
    element.append(action);
  }
  element.classList.add('show');
  toastTimer = window.setTimeout(() => {
    element.classList.remove('show', 'has-action');
    element.replaceChildren();
  }, options.actionLabel ? 5000 : 2400);
}

function syncNativeStatusBar() {
  // The native header stays emerald in both themes, so keep light system icons.
  const color = '#0E3B2E';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color);
  const systemBars = window.Capacitor?.Plugins?.SystemBars;
  if (!systemBars?.setStyle) return;
  Promise.resolve(systemBars.setStyle({ style: 'DARK' })).catch(() => {});
}
function applyTheme(theme) {
  state.theme = theme === 'light' ? 'light' : 'dark';
  document.documentElement.dataset.theme = state.theme;
  const themeToggle = document.getElementById('themeToggleBtn');
  if (themeToggle) themeToggle.dataset.themeIcon = state.theme === 'dark' ? 'sun' : 'moon';
  if (themeToggle) themeToggle.setAttribute('aria-label', ({AR:state.theme==='dark'?'التبديل إلى المظهر النهاري':'التبديل إلى المظهر الليلي',EN:state.theme==='dark'?'Switch to light theme':'Switch to dark theme',TR:state.theme==='dark'?'Açık temaya geç':'Koyu temaya geç',FR:state.theme==='dark'?'Passer au thème clair':'Passer au thème sombre'})[state.lang]||'Change theme');
  syncNativeStatusBar();
  saveState();
}

function applyLang(lang) {
  state.lang = I18N[lang] ? lang : 'AR';
  const dictionary = I18N[state.lang];
  document.documentElement.lang = state.lang.toLowerCase();
  document.documentElement.dir = dictionary.dir;
  syncBottomNavIndicator();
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
    .replace(/[إأآٱا]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ضظ]/g, 'ظ')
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
  return { ...translated, title: item.titleI18n?.[lang] || translated.title || item.title, body: item.bodyI18n?.[lang] || translated.body || item.body, loc: item.locI18n?.[lang] || translated.loc || item.loc, period: item.periodI18n?.[lang] || translated.period || item.period };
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
  if (item.imageUrl && !window.HubaishIsWithdrawnHeritageImage?.(item) && validHttpUrl(item.imageUrl)) {
    const figure = element('figure', 'content-photo');
    const photo = element('img', 'content-photo-image');
    photo.src = item.imageUrl;
    photo.alt = cleanText(item.imageAlt || view.title, 180);
    photo.loading = 'lazy';
    photo.decoding = 'async';
    photo.referrerPolicy = 'no-referrer';
    photo.dataset.lightboxSrc = item.imageUrl;
    photo.dataset.lightboxAlt = photo.alt;
    photo.addEventListener('error', () => figure.remove(), { once: true });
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
  const titleNode=element('h3','item-title',view.title);titleNode.dir='auto';card.append(titleNode);
  const fullBody=String(view.body||'');
  if(fullBody.length>280){
    const preview=element('p','item-body',fullBody.slice(0,250).trimEnd()+'…');preview.dir='auto';card.append(preview);
    const disclosure=element('details','content-details');
    const summary=element('summary','content-details-summary','اقرأ التفاصيل الكاملة');
    const detailsBody=element('p','item-body',fullBody);detailsBody.dir='auto';
    disclosure.append(summary,detailsBody);card.append(disclosure);
  }else{const bodyNode=element('p','item-body',fullBody);bodyNode.dir='auto';card.append(bodyNode);}
  const actions = element('div', 'card-actions');
  const favButton = createAction(isSaved(item.id) ? 'محفوظ' : 'حفظ', 'favId', item.id);
  if (isSaved(item.id)) favButton.classList.add('saved');
  const askButton=createAction('اسأل المساعد','ask',view.title);
  askButton.dataset.askEntityType=String(item.category||item.type||item.cat||'record');
  askButton.dataset.askEntityId=String(item.id||'');
  askButton.dataset.askEntityLabel=String(view.title||item.title||'');
  actions.append(
    favButton,
    createAction('مشاركة', 'share', item.id),
    askButton,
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
    .filter(item => item && !window.HubaishIsWithdrawnHeritageImage?.(item) && item.image_verified === true &&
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
    if (!target.parentElement?.querySelector(':scope > .heritage-methodology-note')) {
      const note = document.createElement('p');
      note.className = 'small muted heritage-methodology-note';
      note.textContent = /^en(?:-|$)/i.test(document.documentElement.lang||'') ? 'Documentation uses published references, original documents and verifiable citations. It distinguishes established facts from local accounts and information awaiting review.' : 'منهج التوثيق: يعتمد الدليل على المراجع المنشورة والوثائق الأصلية والإحالات القابلة للتحقق، ويميّز بين المعلومة المثبتة والرواية المحلية وما ينتظر المراجعة.';
      target.before(note);
    }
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
    const card = createContentCard(item, { meta: view.loc || item.loc, extraMeta: distance });
    target.append(card);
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

const UZAL_DISPLAY_ALIASES = Object.freeze({
  'تقيل العقاب': 'نقيل العقاب',
  'Jabal Amiqa': 'جبل عميقة',
  'Jabal Khadra': 'جبل خضراء',
  'Wadi al-Muqab': 'وادي المعقاب'
});
function displayUzalName(value) {
  const name = String(value == null ? '' : value).trim();
  return Object.prototype.hasOwnProperty.call(UZAL_DISPLAY_ALIASES, name) ? UZAL_DISPLAY_ALIASES[name] : name;
}
window.HubaishDisplayUzalName = displayUzalName;

function populateUzalDistrictFilter(names) {
  const select = document.getElementById('uzalDistrictFilter');
  if (!select || select.dataset.ready === 'true') return;
  const fragment = document.createDocumentFragment();
  names.forEach(name => {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = displayUzalName(name);
    fragment.append(option);
  });
  select.append(fragment);
  select.dataset.ready = 'true';
}

function getUzalRenderOptions() {
  return {
    district: document.getElementById('uzalDistrictFilter')?.value || 'all',
    type: document.getElementById('uzalTypeFilter')?.value || 'all',
    favoriteOnly: document.querySelector('#uzalQuickFilters [data-uzal-quick].active')?.dataset.uzalQuick === 'favorites'
  };
}

function renderUzal(query = '') {
  const target = document.getElementById('uzalList');
  const needle = normalizeSearchQuery(query);
  const directoryNames = window.HubaishFeatures?.getUzal?.() || UZAL_22;
  populateUzalDistrictFilter(directoryNames);
  if (window.HubaishCatalog?.renderDistricts) return window.HubaishCatalog.renderDistricts(target, directoryNames, needle, state.lang, getUzalRenderOptions());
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
    const displayName = displayUzalName(item.name);
    const card = element('article', 'item-card uzal-card');
    const row = element('div', 'item-meta');
    row.append(makeTag(labels.number+' #'+item.number, true));
    card.dataset.exploreId = item.name;
    card.dataset.exploreKind = 'uzal';
    card.append(heritageIcon('mountain'), row, element('h3', 'item-title', labels.district+' '+displayName), createAction(labels.explore, 'ask', labels.district+' '+displayName+' '+labels.question));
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
  const smartCount = window.HubaishSmartFavorites?.count?.() || 0;
  const total = state.favs.length + smartCount;
  const counter = document.getElementById('favCount');
  if (counter) {
    counter.textContent = String(total);
    counter.hidden = total <= 0;
  }
  const trigger = document.getElementById('favOpenBtn');
  if (trigger) { trigger.classList.remove('fav-count-pulse'); void trigger.offsetWidth; trigger.classList.add('fav-count-pulse'); }
}

function renderFavorites() {
  const target = document.getElementById('favListContainer');
  if (!target) return;
  target.replaceChildren();
  const search = normalizeSearchQuery(document.getElementById('favSearch')?.value || '');
  const typeFilter = document.getElementById('favTypeFilter')?.value || 'all';
  const filterLabels = {
    AR:{all:'الكل',place:'المعالم',history:'التاريخ',district:'العزل',service:'الخدمات',heritage:'مواد التراث',library:'المكتبة'},
    EN:{all:'All',place:'Landmarks',history:'History',district:'Districts',service:'Services',heritage:'Heritage',library:'Library'},
    TR:{all:'Tümü',place:'Yerler',history:'Tarih',district:'Alt bölgeler',service:'Hizmetler',heritage:'Miras',library:'Kütüphane'},
    FR:{all:'Tout',place:'Lieux',history:'Histoire',district:'Sous-districts',service:'Services',heritage:'Patrimoine',library:'Bibliothèque'}
  };
  const currentLanguage = String(document.documentElement.lang||'ar').toLowerCase();
  const languageKey = currentLanguage.startsWith('en')?'EN':currentLanguage.startsWith('tr')?'TR':currentLanguage.startsWith('fr')?'FR':'AR';
  document.querySelectorAll('#favFilterTabs [data-fav-filter]').forEach(tab=>{
    const active=tab.dataset.favFilter===typeFilter;
    tab.classList.toggle('active',active);
    tab.setAttribute('aria-selected',String(active));
    tab.textContent=filterLabels[languageKey][tab.dataset.favFilter]||tab.dataset.favFilter;
  });
  const items = state.favs.map(findDirectoryItem).filter(Boolean).filter(item => {
    const kind = state.history.some(entry => entry.id === item.id) ? 'history' : 'place';
    const matchesType = typeFilter === 'all' || typeFilter === kind;
    const matchesSearch = !search || normalizeSearchQuery([item.title, item.body, item.loc, item.period].join(' ')).includes(search);
    return matchesType && matchesSearch;
  });
  items.forEach(item => {
    const card = createContentCard(item);
    card.dataset.kind = state.history.some(entry => entry.id === item.id) ? 'history' : 'place';
    card.append(createAction('فتح البطاقة', 'navigateId', item.id, 'btn-primary'));
    target.append(card);
  });
  const smartItems = (window.HubaishSmartFavorites?.list?.() || []).filter(item => {
    const matchesType = typeFilter === 'all' || typeFilter === item.kind;
    const matchesSearch = !search || normalizeSearchQuery(item.title).includes(search);
    return matchesType && matchesSearch;
  });
  smartItems.forEach(item => {
    const card = element('article', 'item-card smart-favorite-card');
    card.append(
      element('h3', 'item-title', item.title),
      element('p', 'item-body', 'محفوظ محلياً على هذا الجهاز · متاح دون اتصال'),
      window.HubaishSmartFavorites.createButton(item.id, item.title, item.kind)
    );
    card.dataset.kind = item.kind;
    target.append(card);
  });
  const externalCount = window.HubaishLifeTools?.renderExternalFavorites?.(target) || 0;
  if (!items.length && !smartItems.length && !externalCount) appendEmpty(target, 'لا توجد عناصر محفوظة في هذا التصنيف.');
}

function toggleFavorite(id) {
  if (!findDirectoryItem(id)) return;
  state.favs = isSaved(id) ? state.favs.filter(value => value !== id) : [...state.favs, id].slice(0, 300);
  saveState();
  renderAll();
  renderFavorites();
  showToast(isSaved(id) ? 'تمت الإضافة إلى المحفوظات' : 'تمت الإزالة من المحفوظات');
}

let heritageNavigationReady = false;
let heritageCurrentRoute = 'landing';
let heritageRouteStack = [];
let heritageRouteScreens = {};
let heritageGalleryRestorePoint = null;
let sharedGalleryEntrySource = null;

const HERITAGE_NAV_COPY = {
  AR: { stories:'حكايات وصور من حُبيش', history:'التاريخ والأعلام والأسر', places:'المعالم والطبيعة', districts:'العزل والقرى (22)', library:'المكتبة الرقمية', gallery:'معرض الصور والفيديوهات', atlas:'أطلس مديرية حبيش', catalog:'فهرس الكتب', reader:'القارئ التفاعلي', libraryDistricts:'فهرس العزل (22)', back:'← رجوع', atlasAction:'فتح أطلس مديرية حبيش' },
  EN: { stories:'Hubaish stories and photos', history:'History, people and families', places:'Landmarks and nature', districts:'Sub-districts and villages (22)', library:'Digital library', gallery:'Photo and video gallery', atlas:'Hubaish District atlas', catalog:'Book catalogue', reader:'Interactive reader', libraryDistricts:'Sub-district index (22)', back:'← Back', atlasAction:'Open Hubaish District atlas' },
  TR: { stories:'Hubaish hikâyeleri ve fotoğrafları', history:'Tarih, kişiler ve aileler', places:'Yerler ve doğa', districts:'Bucaklar ve köyler (22)', library:'Dijital kütüphane', gallery:'Fotoğraf ve video galerisi', atlas:'Hubaish İlçe atlası', catalog:'Kitap kataloğu', reader:'Etkileşimli okuyucu', libraryDistricts:'Bucak dizini (22)', back:'← Geri', atlasAction:'Hubaish atlasını aç' },
  FR: { stories:'Récits et photos de Hubaish', history:'Histoire, personnalités et familles', places:'Monuments et nature', districts:'Sous-districts et villages (22)', library:'Bibliothèque numérique', gallery:'Galerie photo et vidéo', atlas:'Atlas du district de Hubaish', catalog:'Catalogue des livres', reader:'Lecteur interactif', libraryDistricts:'Index des sous-districts (22)', back:'← Retour', atlasAction:'Ouvrir l’atlas de Hubaish' }
};

function heritageNavCopy() {
  const lang = String(document.documentElement.lang || state.lang || 'ar').slice(0, 2).toUpperCase();
  return HERITAGE_NAV_COPY[lang] || HERITAGE_NAV_COPY.AR;
}

function updateHeritageNavigationLabels() {
  const copy = heritageNavCopy();
  document.querySelectorAll('[data-heritage-label]').forEach(node => {
    const value = copy[node.dataset.heritageLabel];
    if (value) node.textContent = value;
  });
  const atlasButton = document.querySelector('[data-heritage-open-atlas]');
  if (atlasButton) atlasButton.textContent = copy.atlasAction;
  Object.entries(heritageRouteScreens).forEach(([key, screen]) => {
    const title = screen?.querySelector('[data-heritage-screen-title]');
    if (title) title.textContent = copy[key] || copy[screen.dataset.heritageTitle] || copy.history;
    const back = screen?.querySelector('[data-heritage-back]');
    if (back) back.textContent = copy.back;
  });
  if (heritageCurrentRoute.startsWith('library-')) {
    const key = heritageCurrentRoute === 'library-catalog' ? 'catalog' : heritageCurrentRoute === 'library-reader' ? 'reader' : 'libraryDistricts';
    const title = heritageRouteScreens.library?.querySelector('[data-heritage-screen-title]');
    if (title) title.textContent = copy[key];
  }
}

function applyHeritagePane(key) {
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

function heritageScreenKey(route) {
  return route.startsWith('library-') ? 'library' : route;
}

function showHeritageRoute(route) {
  const root = document.getElementById('view-heritage');
  const landing = document.getElementById('heritageLanding');
  if (!root || !landing) return false;
  const key = heritageScreenKey(route);
  const screen = heritageRouteScreens[key];
  if (route !== 'landing' && !screen) return false;
  const heading = root.querySelector('.life-hub-heading');
  if (heading) heading.hidden = route !== 'landing';
  landing.hidden = route !== 'landing';
  Object.values(heritageRouteScreens).forEach(item => { if (item) item.hidden = item !== screen || route === 'landing'; });
  if (screen) {
    const copy = heritageNavCopy();
    const title = screen.querySelector('[data-heritage-screen-title]');
    const titleKey = route === 'library-catalog' ? 'catalog' : route === 'library-reader' ? 'reader' : route === 'library-districts' ? 'libraryDistricts' : route;
    if (title) title.textContent = copy[titleKey] || copy[route] || copy.history;
    screen.classList.remove('is-entering');
    void screen.offsetWidth;
    screen.classList.add('is-entering');
  }
  const library = document.getElementById('heritageLibraryContent');
  if (library) {
    const entryHub = library.querySelector('.library-entry-hub');
    const shell = library.querySelector('.library-shell');
    const catalog = shell?.querySelector(':scope > .library-section:first-child');
    const reader = document.getElementById('libraryReader');
    const districtSection = document.getElementById('libraryDistrictGrid')?.closest('.library-section');
    const isLibraryChild = route.startsWith('library-');
    if (entryHub) entryHub.hidden = isLibraryChild;
    if (shell) shell.hidden = !isLibraryChild;
    if (catalog) catalog.hidden = route !== 'library-catalog';
    if (reader) reader.hidden = route !== 'library-reader';
    if (districtSection) districtSection.hidden = route !== 'library-districts';
  }
  if (route === 'gallery') mountHeritageGallery();
  else if (heritageGalleryRestorePoint) restoreHeritageGallery();
  window.dispatchEvent(new CustomEvent('hubaish:heritage-route-change', { detail: { route } }));
  return true;
}

function mountHeritageGallery() {
  const gallery = document.getElementById('hubaishGallery');
  const mount = document.getElementById('heritageGalleryMount');
  if (!gallery || !mount) return;
  if (gallery.parentElement !== mount && !heritageGalleryRestorePoint) {
    heritageGalleryRestorePoint = { parent: gallery.parentElement, next: gallery.nextSibling };
  }
  mount.append(gallery);
  window.HubaishGallery?.render?.();
}

function restoreHeritageGallery() {
  const gallery = document.getElementById('hubaishGallery');
  if (!gallery || !heritageGalleryRestorePoint) return;
  const { parent, next } = heritageGalleryRestorePoint;
  if (parent?.isConnected) parent.insertBefore(gallery, next?.parentNode === parent ? next : null);
  else document.querySelector('[data-more-panel="gallery"]')?.append(gallery);
  heritageGalleryRestorePoint = null;
  if (sharedGalleryEntrySource === 'heritage') sharedGalleryEntrySource = null;
}

function openHeritageRoute(route, options = {}) {
  const allowed = ['landing','stories','history','places','districts','atlas','library','library-catalog','library-reader','library-districts','gallery'];
  if (!heritageNavigationReady || !allowed.includes(route)) return false;
  if (route === 'gallery') sharedGalleryEntrySource = 'heritage';
  const current = heritageCurrentRoute;
  if (options.reset) heritageRouteStack = [];
  else if (options.push !== false && current !== route) heritageRouteStack.push({ route: current, scrollY: window.scrollY });
  if (options.reset && route !== 'landing') heritageRouteStack.push({ route: 'landing', scrollY: 0 });
  const pane = route.startsWith('library') ? 'library' : route === 'atlas' ? 'districts' : ['history','places','districts'].includes(route) ? route : '';
  if (pane) applyHeritagePane(pane);
  if (!showHeritageRoute(route)) return false;
  heritageCurrentRoute = route;
  if (options.scroll !== false) requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  return true;
}

function showHeritageLanding(options = {}) {
  if (!heritageNavigationReady) return false;
  if (heritageGalleryRestorePoint) restoreHeritageGallery();
  if (options.reset !== false) heritageRouteStack = [];
  heritageCurrentRoute = 'landing';
  showHeritageRoute('landing');
  if (options.scroll !== false) requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  return true;
}

function backHeritageRoute() {
  if (!heritageNavigationReady || heritageCurrentRoute === 'landing' || !heritageRouteStack.length) return false;
  if (heritageGalleryRestorePoint) restoreHeritageGallery();
  else if (heritageCurrentRoute === 'gallery') sharedGalleryEntrySource = null;
  const previous = heritageRouteStack.pop();
  heritageCurrentRoute = previous.route;
  const pane = previous.route.startsWith('library') ? 'library' : previous.route === 'atlas' ? 'districts' : ['history','places','districts'].includes(previous.route) ? previous.route : '';
  if (pane) applyHeritagePane(pane);
  if (!showHeritageRoute(previous.route)) return false;
  requestAnimationFrame(() => window.scrollTo({ top: Math.max(0, Number(previous.scrollY) || 0), behavior: 'instant' }));
  return true;
}

function switchHeritagePane(key) {
  const valid = ['library', 'history', 'places', 'districts'];
  if (!valid.includes(key)) return false;
  if (heritageNavigationReady) return openHeritageRoute(key);
  applyHeritagePane(key);
  return true;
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

  const root = document.getElementById('view-heritage');
  const screensHost = document.getElementById('heritageRouteScreens');
  const makeScreen = (key, titleKey) => {
    const screen = document.createElement('section');
    screen.className = 'heritage-internal-screen';
    screen.dataset.heritageScreen = key;
    screen.dataset.heritageTitle = titleKey;
    screen.hidden = true;
    const header = document.createElement('header');
    header.className = 'heritage-internal-header';
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'btn-sm heritage-screen-back';
    back.dataset.heritageBack = 'true';
    back.textContent = heritageNavCopy().back;
    back.addEventListener('click', backHeritageRoute);
    const title = document.createElement('h3');
    title.className = 'section-title';
    title.dataset.heritageScreenTitle = 'true';
    title.textContent = heritageNavCopy()[titleKey] || heritageNavCopy().history;
    header.append(back, title);
    const body = document.createElement('div');
    body.className = 'heritage-internal-body';
    screen.append(header, body);
    screensHost?.append(screen);
    return { screen, body };
  };
  const stories = makeScreen('stories', 'stories');
  const history = makeScreen('history', 'history');
  const places = makeScreen('places', 'places');
  const districts = makeScreen('districts', 'districts');
  const atlas = makeScreen('atlas', 'atlas');
  const library = makeScreen('library', 'library');
  const gallery = makeScreen('gallery', 'gallery');
  heritageRouteScreens = { stories: stories.screen, history: history.screen, places: places.screen, districts: districts.screen, atlas: atlas.screen, library: library.screen, gallery: gallery.screen };
  const storyMount = document.createElement('div');
  storyMount.id = 'heritageStoriesContent';
  stories.body.append(storyMount);
  const storiesHub = document.getElementById('heritageStoriesHub');
  if (storiesHub && !storyMount.contains(storiesHub)) storyMount.append(storiesHub);
  const panelTargets = [
    ['heritageLibraryContent', library.body],
    ['heritageHistoryContent', history.body],
    ['heritagePlacesContent', places.body],
    ['heritageDistrictsContent', districts.body]
  ];
  panelTargets.forEach(([id, target]) => { const panel = document.getElementById(id); if (panel) target.append(panel); });
  const atlasMount = document.createElement('div');
  atlasMount.id = 'heritageAtlasMount';
  atlas.body.append(atlasMount);
  const galleryMount = document.createElement('div');
  galleryMount.id = 'heritageGalleryMount';
  gallery.body.append(galleryMount);

  moveToMainView('#districtAtlas', 'heritageAtlasMount');
  moveToMainView('#hubaishJobsPanel', 'servicesContent');
  moveToMainView('#hubaishServicesPanel', 'servicesContent');
  moveToMainView('#communityLostFormCard', 'communityLostHub');
  moveToMainView('#knowledgeFridayMarket', 'marketFridayContent', '.knowledge-section');
  moveToMainView('#marketListingForm', 'marketFormContent', '.knowledge-submission-panel');

  root?.querySelector('.heritage-subnav')?.setAttribute('hidden', '');
  root?.querySelectorAll('[data-heritage-route]').forEach(button => {
    button.addEventListener('click', () => openHeritageRoute(button.dataset.heritageRoute));
  });
  const atlasButton = document.createElement('button');
  atlasButton.type = 'button';
  atlasButton.className = 'btn-secondary heritage-atlas-open';
  atlasButton.dataset.heritageOpenAtlas = 'true';
  atlasButton.textContent = heritageNavCopy().atlasAction;
  atlasButton.addEventListener('click', () => openHeritageRoute('atlas'));
  const districtContent = document.getElementById('heritageDistrictsContent');
  const districtView = districtContent?.querySelector('.heritage-subview');
  if (districtView) districtView.prepend(atlasButton);
  const libraryEntries = document.getElementById('heritageLibraryContent');
  libraryEntries?.addEventListener('click', event => {
    const entry = event.target.closest('[data-library-entry]');
    if (!entry) return;
    event.preventDefault();
    const route = { catalog: 'library-catalog', reader: 'library-reader', districts: 'library-districts' }[entry.dataset.libraryEntry];
    if (route) openHeritageRoute(route);
  });
  window.addEventListener('hubaish:languagechange', updateHeritageNavigationLabels);
  document.querySelector('[data-services-action="students"]')?.addEventListener('click', event => {
    event.preventDefault();
    window.HubaishOpenSchoolsHub?.();
  });

  window.HubaishNavigateToTab = tab => switchTab(tab);
  window.HubaishSetHeritagePane = key => switchHeritagePane(key);
  window.HubaishOpenHeritagePane = key => {
    const allowed=['library','history','places','districts'];
    if(!allowed.includes(key))return false;
    switchTab('heritage');
    return openHeritageRoute(key, { reset: true });
  };
  window.HubaishOpenHeritageRoute = (route, options) => openHeritageRoute(route, options || {});
  window.HubaishOpenLibraryRoute = entry => {
    const route = { catalog: 'library-catalog', reader: 'library-reader', districts: 'library-districts' }[entry];
    if (!route) return false;
    if (state.tab !== 'heritage') switchTab('heritage');
    return openHeritageRoute(route);
  };
  window.HubaishHeritageNavigation = { back: backHeritageRoute, open: openHeritageRoute, showLanding: showHeritageLanding };
  applyHeritagePane(state.heritagePane || 'history');
  heritageNavigationReady = true;
  updateHeritageNavigationLabels();
  showHeritageLanding({ reset: true, scroll: false });
  main.dataset.fiveTabReady = 'true';
}

function syncBottomNavIndicator() {
  const nav = document.querySelector('.bottom-nav');
  if (!nav) return;
  const buttons = [...nav.querySelectorAll('.nav-btn')];
  const activeIndex = buttons.findIndex(button => button.classList.contains('active'));
  if (activeIndex < 0 || !buttons.length) return;
  const direction = document.documentElement.dir === 'rtl' ? -1 : 1;
  nav.style.setProperty('--nav-indicator-offset', `${direction * activeIndex * 100}%`);
}

function switchTab(tab) {
  const previousTab = state.tab;
  const legacyPane = LEGACY_HERITAGE_PANE[tab] || null;
  const nextTab = LEGACY_TAB_MAP[tab] || tab;
  const valid = ['home', 'heritage', 'market', 'services', 'more', 'schools-hub'];
  if (!valid.includes(nextTab)) return;
  if (legacyPane) state.heritagePane = legacyPane;
  state.tab = nextTab;
  document.body.classList.toggle('is-more-tab', nextTab === 'more');
  document.body.classList.toggle('is-schools-hub', nextTab === 'schools-hub');
  document.querySelectorAll('.view-section').forEach(section => {
    section.classList.toggle('active', section.id === `view-${nextTab}`);
  });
  document.querySelectorAll('.nav-btn').forEach(button => {
    const active = button.dataset.tab === nextTab;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  syncBottomNavIndicator();
  if (nextTab === 'heritage') {
    if (legacyPane) openHeritageRoute(legacyPane, { reset: true, scroll: false });
    else showHeritageLanding({ reset: true, scroll: false });
  } else if (previousTab === 'heritage') {
    showHeritageLanding({ reset: true, scroll: false });
  }
  saveState();
  window.dispatchEvent(new CustomEvent('hubaish:tab-change', { detail: { tab: nextTab, heritagePane: state.heritagePane } }));
  const resetActiveTabScroll = () => {
    const scrollingElement = document.scrollingElement || document.documentElement;
    if (scrollingElement) scrollingElement.scrollTop = 0;
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo?.({ top: 0, left: 0, behavior: 'auto' });
    const activeView = document.getElementById('view-' + nextTab);
    if (activeView) {
      activeView.scrollTop = 0;
      activeView.querySelectorAll('[data-scroll-container],.district-view-scroll,.heritage-scroll-panel,.services-scroll-panel').forEach(node => {
        node.scrollTop = 0;
        node.scrollLeft = 0;
      });
    }
  };
  resetActiveTabScroll();
  window.requestAnimationFrame(resetActiveTabScroll);
}

function openModal(id) {
  const modal = document.getElementById(id);
  if (!modal) return;
  if (modal._closeTimer) window.clearTimeout(modal._closeTimer);
  modal.classList.remove('is-closing');
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  if(id==='contributionModal')document.body.classList.add('community-modal-open');
  const firstInput = modal.querySelector('input:not([type=file]), button');
  firstInput?.focus({ preventScroll: true });
}

function closeModal(id) {
  const modal = document.getElementById(id);
  if (!modal || !modal.classList.contains('open')) return;
  modal.classList.remove('open');
  modal.classList.add('is-closing');
  if(id==='contributionModal')document.body.classList.remove('community-modal-open');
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
  if(/المدارس|مدرسه|مدارس حبيش|التعليم/.test(q)){
    if(document.getElementById('aiModal')?.classList.contains('open'))closeModal('aiModal');
    window.HubaishOpenSchoolsHub?.();
    window.showToast?.('تم فتح مدارس حُبيش الذكية.');
    return true;
  }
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
          const denied = result.error === 'permission-denied';
          showToast(messages[result.error] || 'تعذر التقاط الصوت. يمكنك كتابة النص بدلاً من ذلك.', denied ? {
            actionLabel: 'فتح الإعدادات',
            onAction: () => {
              try { nativeSpeech.openAppSettings?.(); } catch {}
            }
          } : {});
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
      const denied = event?.error === 'not-allowed' || event?.error === 'service-not-allowed';
      showToast(messages[event?.error] || 'تعذر التقاط الصوت. تحقق من إذن الميكروفون وحاول مرة أخرى.', denied && window.Capacitor?.getPlatform?.() === 'android' ? {
        actionLabel: 'فتح الإعدادات',
        onAction: () => {
          try { window.HubaishNativeSpeech?.openAppSettings?.(); } catch {}
        }
      } : {});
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
  if (navigationRenderListener) {
    document.removeEventListener('hubaish:knowledge-rendered', navigationRenderListener);
    navigationRenderListener = null;
  }
  if (navigationMutationObserver) {
    navigationMutationObserver.disconnect();
    navigationMutationObserver = null;
  }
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
    const districtFilter=document.getElementById('uzalDistrictFilter');
    const typeFilter=document.getElementById('uzalTypeFilter');
    if(districtFilter)districtFilter.value='all';
    if(typeFilter)typeFilter.value='all';
    document.querySelectorAll('#uzalQuickFilters [data-uzal-quick]').forEach(button=>{
      const active=button.dataset.uzalQuick==='all';
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',String(active));
    });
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
      const candidates = [...document.querySelectorAll(
        '#placesList [data-explore-id], #knowledgeSchoolsList [data-knowledge-id], #heritagePlacesContent [data-knowledge-id], #knowledgePublicPlacesList [data-knowledge-id]'
      )];
      return candidates.find(node => node.dataset.exploreId === key || node.dataset.knowledgeId === key) || candidates.find(byTitle);
    }
    const candidates = [...document.querySelectorAll('#view-more [data-knowledge-id]')];
    return candidates.find(node => node.dataset.knowledgeId === key) || candidates.find(byTitle);
  };

  const highlightCurrentTarget = () => {
    const target = findTarget();
    if (!target) return false;
    target.classList.add('navigation-highlight');
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (back) {
      back.textContent = state.lang === 'EN' ? 'Return to where you were' :
        state.lang === 'TR' ? 'Önceki konuma dön' :
        state.lang === 'FR' ? 'Revenir à votre position' : 'العودة لمكانك';
      back.hidden = false;
    }
    return true;
  };
  window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
    if (highlightCurrentTarget()) {
      // Knowledge cards are refreshed when approved Worker content arrives.
      // Reapply the highlight to the replacement DOM node while the return
      // action remains active, so asynchronous refresh cannot hide the target.
      navigationRenderListener = () => {
        if (!navigationReturnState) return;
        window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
          if (navigationReturnState) highlightCurrentTarget();
        }));
      };
      document.addEventListener('hubaish:knowledge-rendered', navigationRenderListener);
      const highlightedNode = findTarget();
      const highlightHost = tab === 'uzal'
        ? document.getElementById('uzalList')
        : highlightedNode?.parentElement;
      if (highlightHost && typeof MutationObserver === 'function') {
        navigationMutationObserver = new MutationObserver(mutations => {
          if (!navigationReturnState || !mutations.some(mutation =>
            mutation.type === 'childList' && (mutation.addedNodes.length || mutation.removedNodes.length)
          )) return;
          window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
            if (navigationReturnState) highlightCurrentTarget();
          }));
        });
        navigationMutationObserver.observe(highlightHost, { childList: true, subtree: true });
      }
      return;
    }
    navigationReturnState = null;
    if (back) back.hidden = true;
    showToast('تعذر تحديد موضع البطاقة داخل القسم.');
  }));
  return true;
}

window.HubaishNavigateToRecord = navigateToRecord;

function openKnowledgeRecord(id) {
  const item = window.HubaishKnowledge?.getRecord?.(id);
  if (!item) return navigateToRecord(id);
  return navigateToRecord(id, item.category, item.title);
}

function openDistrictProfile(name) {
  const cleanName = String(name || '').replace(/^عزل(?:ة|ه)\s*/, '').trim();
  if (!cleanName) return false;
  return navigateToRecord('district:' + cleanName, 'district', 'عزلة ' + cleanName);
}

window.HubaishOpenKnowledgeRecord = openKnowledgeRecord;
window.HubaishOpenDistrictProfile = openDistrictProfile;
window.HubaishNavigateToRecord = navigateToRecord;

function renderGlobalSearch(query) {
  const target=document.getElementById('globalSearchResults');
  const english=state.lang==='EN';
  const searchLabel=(arabic,englishText)=>english?englishText:arabic;
  const needle=normalizeSearchQuery(query);
  const rawQuery=normalizeArabic(query);
  const hasInput=String(query??'').trim().length>0;
  target.replaceChildren();
  if(!hasInput)return;
  const genericMode=!needle;
  const prefixWords=new Set(['ابحث','اعرض','اعطني','اعطيني','وين','فين','ايش','ماذا','ما','هي','هو','عن','لي','من','في','هل','قصة','صورة','افتح','انتقل','اذهب','روح','اريد','اريدك','لو','سمحت','ممكن','فضلا','رجاء','اخبرني','عرفني','علمني']);
  const genericRaw=rawQuery.split(/\s+/).filter(Boolean).filter(x=>!prefixWords.has(x)).join(' ');
  let genericKind='all';
  if(genericMode){
    if(/^عز/.test(genericRaw))genericKind='district';
    else if(/^قر/.test(genericRaw))genericKind='village';
    else if(/^معلم/.test(genericRaw))genericKind='landmark';
    else if(/^حصن/.test(genericRaw))genericKind='fort';
    else if(/^مسجد/.test(genericRaw))genericKind='mosque';
    else if(/^مدرس/.test(genericRaw))genericKind='school';
    else if(/^اعلام|^علم/.test(genericRaw))genericKind='people';
  }
  const genericIncludes=(item)=>{
    if(!genericMode)return false;
    const hay=normalizeArabic([item.title,item.body,item.loc,item.meta,item.category].filter(Boolean).join(' '));
    if(genericKind==='all')return true;
    if(genericKind==='district')return item.category==='district'||/^عزلة\s/.test(String(item.title||''));
    if(genericKind==='village')return item.category==='district'||item.category==='landmarkRecords'||item.category==='additionalMosques'||item.cat==='school';
    if(genericKind==='landmark')return item.category==='landmarkRecords'||item.category==='additionalMosques'||item.cat==='fort'||item.cat==='mosque'||item.cat==='school';
    if(genericKind==='fort')return item.cat==='fort'||/حصن|حصون|قلعه|قلاع/.test(hay);
    if(genericKind==='mosque')return item.cat==='mosque'||item.category==='additionalMosques'||/مسجد|جامع|قبه/.test(hay);
    if(genericKind==='school')return item.category==='schools'||item.cat==='school'||/مدرسه|مدارس|مدرس/.test(hay);
    if(genericKind==='people')return item.category==='people';
    return true;
  };
  const directoryNames=window.HubaishFeatures?.getUzal?.()||UZAL_22;
  const allKnowledge=window.HubaishKnowledge?.allRecords?.()||[];
  const isMatch=(haystack)=>genericMode?true:fuzzyArabicMatch(haystack,needle);
  const matchedPlaces=state.places.filter(item=>item.scope==='hubaish_district'&&(
    genericMode ? genericIncludes({...item,category:item.cat}) : isMatch(`${item.title} ${item.loc} ${item.body}`)
  ));
  const matchedHistory=state.history.filter(item=>item.scope==='hubaish_district'&&(
    genericMode ? genericKind==='all' : isMatch(`${item.title} ${item.period} ${item.body}`)
  ));
  const matchedUnverified=genericMode?[]:[...state.places,...state.history].filter(item=>item.scope==='unverified_location'&&isMatch(`${item.title} ${item.loc||''} ${item.period||''} ${item.body}`));
  const exactDistrictQuery=rawQuery.replace(/^عزله\s*/,'').trim();
  const exactDistrictName=exactDistrictQuery
    ? directoryNames.find(name=>normalizeArabic(name)===exactDistrictQuery)
    : null;
  const matchedUzal=(genericMode ? ['district','village','all'].includes(genericKind) : true)
    ? directoryNames.filter(name=>(genericMode||isMatch(name))&&(!exactDistrictName||normalizeArabic(name)!==normalizeArabic(exactDistrictName))).map((name,index)=>({title:`عزلة ${name}`,body:'إحدى العزل الواردة في القائمة المرجعية لمديرية حبيش؛ لا تزال القائمة بانتظار اعتماد المديرية.',id:`uzal-search-${index}`}))
    : [];
  const exactDistrictRows=exactDistrictName?[{title:`عزلة ${exactDistrictName}`,body:'مطابقة مباشرة لاسم العزلة في قائمة مديرية حبيش المرجعية. القائمة بانتظار اعتماد المديرية وتصويبها.',id:`district:${exactDistrictName}`,searchKind:'district'}]:[];
  const knowledgeRows=genericMode?allKnowledge.filter(genericIncludes):(window.HubaishKnowledge?.search?.(query)||[]);
  const matchedKnowledge=knowledgeRows.map(item=>({title:item.title,body:item.body,id:item.id,meta:item.meta,source:item.source,searchKind:item.category}));
  const peopleSource=window.HubaishFeatures?.getPeople?.()||[];
  const matchedPeople=peopleSource.filter(item=>genericMode?genericKind==='people':isMatch(`${item.title} ${item.body}`)).map(item=>({title:item.title,body:item.body,id:`person-${normalizeArabic(item.title)}`}));
  const referenceRows=english?[
    {title:'2004 population census',body:'105,998 residents in the 2004 census — Yemen National Information Centre.'},
    {title:'2025 population estimate',body:'162,023 according to the 2025 HNRP/OCHA estimate, including residents and internally displaced people. This is an estimate, not a new census.'},
    {title:'District area',body:'228 km² according to the National Information Centre and local governance/OCHA data.'},
    {title:'Administrative divisions',body:'A reference list of 22 sub-districts, pending approval and correction by Hubaish District.'}
  ]:[
    {title:'التعداد السكاني 2004',body:'105,998 نسمة وفق تعداد 2004 — المركز الوطني للمعلومات اليمني.'},
    {title:'تقدير السكان 2025',body:'162,023 نسمة وفق تقدير HNRP/OCHA لعام 2025، ويشمل السكان المقيمين والنازحين داخلياً؛ ليس تعداداً جديداً.'},
    {title:'مساحة المديرية',body:'228 كم² وفق المركز الوطني للمعلومات ومنصة الحكم المحلي/OCHA.'},
    {title:'التقسيم الإداري',body:'قائمة مرجعية تضم 22 عزلة، بانتظار اعتماد مديرية حبيش وتصويبها.'}
  ];
  const refs=referenceRows.filter(item=>genericMode?genericKind==='all'||genericKind==='district':isMatch(`${item.title} ${item.body}`)).map((item,index)=>({...item,id:`ref-${index}`}));
  const groups=[
    ...(exactDistrictRows.length?[{label:searchLabel('مطابقة مباشرة للعزلة','Direct sub-district match'),kind:'district',items:exactDistrictRows}]:[]),
    {label:searchLabel('المعالم','Landmarks'),kind:'landmark',items:matchedPlaces},
    {label:searchLabel('التاريخ','History'),kind:'history',items:matchedHistory},
    {label:searchLabel('العزل','Sub-districts'),kind:'district',items:matchedUzal},
    {label:searchLabel('الشخصيات','People'),kind:'person',items:matchedPeople},
    {label:searchLabel('الموسوعة والبيانات المنشورة','Encyclopedia and published data'),kind:'knowledge',items:matchedKnowledge},
    {label:searchLabel('سجلات جغرافية قيد التحقق','Geographic records under review'),kind:'unverified-region',items:matchedUnverified},
    {label:searchLabel('المراجع والإحصاءات','References and statistics'),kind:'reference',items:refs}
  ].filter(group=>group.items.length);
  const limit=genericMode&&genericKind==='district'?40:genericMode?36:24;
  const all=groups.flatMap(group=>group.items.map(item=>({...item,searchKind:item.searchKind||group.kind,searchLabel:group.label}))).slice(0,limit);
  if(!all.length){
    appendEmpty(target,english?'No matching results.':'لا توجد نتائج مطابقة.');
    const ask=createAction((english?'Ask the assistant about: ':'اسأل المساعد عن: ')+cleanText(query,80),'ask',query,'btn-primary');ask.dir='auto';target.append(ask);
    return;
  }
  target.append(element('h2','section-title',(english?'Search results':'نتائج البحث الفورية')+` (${all.length})`));
  all.forEach(item=>{
    const card=element('article','item-card search-result-card');
    const title=element('h3','item-title',item.title);title.dir='auto';
    const body=element('p','item-body',item.body);body.dir='auto';
    card.append(makeTag(item.searchLabel,true),title,body);
    if(item.meta){const meta=element('p','small muted',item.meta);meta.dir='auto';card.append(meta);}
    const actions=element('div','search-result-actions');
    const askButton=createAction(english?'Ask the assistant':'اسأل المساعد','ask',item.title,'btn-sm');
    askButton.dataset.askEntityType=String(item.searchKind||'record');
    askButton.dataset.askEntityId=String(item.id||'');
    askButton.dataset.askEntityLabel=String(item.title||'');
    actions.append(askButton);
    if (item.id && (['knowledge','schools','school','people','landmarkRecords','historyEvents','history','district','landmark'].includes(item.searchKind) || findDirectoryItem(item.id))) {
      const open = element('button','btn-sm',item.searchKind === 'district' ? (english?'View sub-district':'عرض العزلة') : (english?'Open record':'فتح البطاقة'));
      open.type='button';
      open.addEventListener('click',()=>navigateToRecord(item.id,item.searchKind,item.title));
      actions.append(open);
    }
    card.append(actions);
    if(item.searchKind==='unverified-region'){const note=element('p','small muted scope-note',english?'Historical record retained for review only. It is not a current landmark or an approved visit point.':'سجل تاريخي محفوظ للمراجعة فقط، وليس معلماً حالياً أو نقطة زيارة معتمدة.');note.dir='auto';card.append(note);}
    target.append(card);
  });
}

function resolveSmartIntent(question, entityIdentity = null){
  const q=normalizeArabic(question);
  const knowledge=window.HubaishKnowledge;
  const getRecord=id=>knowledge?.getRecord?.(id)||(knowledge?.allRecords?.()||[]).find(item=>item.id===id)||(
    typeof state!=='undefined'
      ? [...(Array.isArray(state?.places)?state.places:[]),...(Array.isArray(state?.history)?state.history:[])].find(item=>String(item?.id||'')===String(id))
        ? (()=>{const item=[...(Array.isArray(state?.places)?state.places:[]),...(Array.isArray(state?.history)?state.history:[])].find(row=>String(row?.id||'')===String(id));return {...item,category:item.category||item.cat||item.type||(state.history?.some?.(row=>row.id===id)?'history':'landmark'),title_ar:item.title_ar||item.title||'',body_ar:item.body_ar||item.body||'',meta_ar:item.meta_ar||item.location||item.loc||'',source:item.source||item.source_text||'',source_url:item.source_url||item.sourceUrl||''};})()
        : null
      : null
  )||null;
  const actions=[];
  const districtNames=UZAL_22.slice();
  const identityType=String(entityIdentity?.entityType||'').trim().toLowerCase();
  const identityId=String(entityIdentity?.entityId||'').trim();
  const identityFromKnowledge=!!(identityId&&knowledge?.getRecord?.(identityId));
  const identityRecord=identityId?getRecord(identityId):null;
  let identityDistrictName='';
  const noMatch=(kind='entity-not-found')=>({
    kind,
    answer:'لا يوجد سجل مطابق لهذا الاسم في بيانات دليل حبيش حالياً. لم أستخدم سجلاً قريباً أو معلماً من قسم آخر. يمكنك مراجعة كتابة الاسم أو إرسال ملاحظة للإدارة.',
    actions:[{type:'contribution',label:'إرسال ملاحظة للإدارة'}]
  });
  if(entityIdentity&&identityType==='district'){
    if(!identityRecord||identityRecord.category!=='district')return noMatch('district-not-found');
    const identityTitle=String(identityRecord.title_ar||identityRecord.title||entityIdentity.label||'')
      .replace(/^(?:عزلة|ناحية|sub-district)\s*/i,'').trim();
    identityDistrictName=districtNames.find(name=>normalizeArabic(name)===normalizeArabic(identityTitle))||'';
    if(!identityDistrictName)return noMatch('district-not-found');
  }else if(entityIdentity&&identityType){
    if(!identityRecord)return noMatch();
    const category=String(identityRecord.category||identityType).toLowerCase();
    const labels={
      fort:'حصن',castle:'قلعة',landmark:'معلم',landmarkrecords:'معلم تراثي',
      additionalmosques:'مسجد',mosque:'مسجد',schools:'مدرسة',school:'مدرسة',
      people:'شخصية',person:'شخصية',historyevents:'حدث تاريخي',history:'حدث تاريخي',
      works:'محتوى منشور',marketplace:'إعلان سوق',service:'خدمة',services:'خدمة',
      jobs:'وظيفة',job:'وظيفة',lostfound:'مفقودات',calendar:'تقويم',districtupdates:'تحديث عزلة'
    };
    const title=String(identityRecord.title_ar||identityRecord.title||entityIdentity.label||'السجل المحدد');
    const body=String(identityRecord.body_ar||identityRecord.body||'').trim();
    const meta=String(identityRecord.meta_ar||identityRecord.meta||'').trim();
    const source=String(identityRecord.source||identityRecord.source_text||'').trim();
    const lines=[title+' — '+(labels[identityType]||labels[category]||'سجل دليل حبيش')];
    if(body)lines.push(body);
    if(meta)lines.push('الموقع أو التصنيف: '+meta);
    if(source)lines.push('المصدر: '+source);
    return {
      kind:'entity-record',
      answer:lines.join('\n\n'),
      actions:[{type:identityFromKnowledge?'knowledge':'record',id:identityId,category:identityRecord.category,label:'فتح بطاقة '+title}]
    };
  }
  const explicitDistrictName=identityDistrictName||window.HubaishDistrictVillages?.resolveDistrictName?.(question,districtNames)||'';
  const explicitDistrictPhrase=!!identityDistrictName||q.includes('عزله ')||q.includes('ناحيه ');
  if(explicitDistrictPhrase){
    if(!explicitDistrictName){
      return {
        kind:'district-not-found',
        answer:'لا يوجد سجل مطابق لهذا الاسم في بيانات دليل حبيش حالياً. لم أستخدم سجلاً قريباً أو معلماً من عزلة أخرى. يمكنك مراجعة كتابة الاسم أو إرسال ملاحظة للإدارة.',
        actions:[{type:'contribution',label:'إرسال ملاحظة للإدارة'}]
      };
    }
    const districtRecord=getRecord('district:'+explicitDistrictName)||
      (knowledge?.allRecords?.()||[]).find(item=>{
        if(item.category!=='district')return false;
        const title=normalizeArabic(item.title_ar||item.title||'');
        const cleanTitle=title.startsWith('عزله ')?title.slice(5):title;
        return cleanTitle===normalizeArabic(explicitDistrictName);
      })||null;
    const districtDetails=window.HubaishDistrictVillages?.getDistrictDetails?.(explicitDistrictName)||null;
    const knownVillages=window.HubaishDistrictVillages?.knownVillages?.(explicitDistrictName)||[];
    if(!districtRecord&&!districtDetails&&!knownVillages.length){
      return {
        kind:'district-not-found',
        answer:'لا يوجد سجل مطابق لهذا الاسم في بيانات دليل حبيش حالياً. لم أستبدله بعزلة أو معلم آخر. يمكنك إرسال ملاحظة للإدارة لمراجعة الاسم.',
        actions:[{type:'contribution',label:'إرسال ملاحظة للإدارة'}]
      };
    }
    const rawBody=String(districtRecord?.body_ar||districtRecord?.body||'').trim();
    const allRecords=knowledge?.allRecords?.()||[];
    const relatedAliases=explicitDistrictName==='الناحية'
      ? ['حصن شافة']
      : ['صائر','العارضة'].includes(explicitDistrictName)
        ? ['قلعة خدد','حصن خدد']
        : [];
    const relatedRecords=allRecords.filter(item=>{
      if(!item||item.id===districtRecord?.id)return false;
      if(!['landmarkRecords','additionalMosques','landmark','fort','castle','mosque'].includes(String(item.category||'')))return false;
      const titleTokens=normalizeArabic(item.title_ar||item.title||'').split(' ').filter(Boolean);
      const sourceText=normalizeArabic(rawBody);
      return relatedAliases.some(alias=>{
        const terms=normalizeArabic(alias).split(' ').filter(Boolean);
        return sourceText.includes(normalizeArabic(alias))&&terms.every(term=>titleTokens.includes(term));
      });
    });
    let body=rawBody;
    if(explicitDistrictName==='الناحية'){
      body=body
        .replace(/،\s*وأن الحملة وصلت إلى حصن شافة\./u,'.')
        .replace(/لم يرد في المصادر المفتوحة[^.]*مسح يثبت حدود الناحية أو موضع الحصن بإحداثيات\./u,'لم يرد مسح ميداني يثبت حدود العزلة أو إحداثيات المواقع التاريخية فيها.')
        .replace(/(?:،\s*)?وصول الحملة(?: الإمامية)? إلى حصن شافة/gu,'')
        .trim();
    }else if(explicitDistrictName==='صائر'){
      body=body.replace(/تذكر مادة محلية قلعة خدد[^.]*\./u,'تختلف الإحالات المنشورة في تحديد موضع أحد المعالم التاريخية بين العزل.')
        .replace(/ولا ننسب القلعة إلى عزلة واحدة/u,'ولا نحسم تعيين الموقع بين العزل')
        .trim();
    }else if(explicitDistrictName==='العارضة'){
      body=body.replace(/تسجل دراسة محلية قلعة خدد[^.]*\./u,'تورد البيانات المحلية وصفاً أثرياً لمنشآت تاريخية في نطاق العارضة.')
        .trim();
    }
    const lines=['عزلة '+explicitDistrictName+' — سجل العزلة المحدد في بيانات الدليل.'];
    if(body)lines.push(body);
    if(districtDetails?.population){
      lines.push('السكان: '+Number(districtDetails.population).toLocaleString('en-US')+
        ' نسمة وفق تعداد '+String(districtDetails.censusYear||'غير محدد')+'.');
    }
    if(districtDetails?.elevation){
      lines.push('الارتفاع المسجل: '+Number(districtDetails.elevation).toLocaleString('en-US')+' م.');
    }
    const mainVillages=Array.isArray(districtDetails?.mainVillages)?districtDetails.mainVillages:[];
    if(mainVillages.length){
      lines.push('القرى الرئيسية المدرجة: '+mainVillages.map(village=>
        village.name+(village.population?' ('+Number(village.population).toLocaleString('en-US')+')':'')
      ).join('، ')+'.');
    }else if(knownVillages.length){
      lines.push('القرى والمواضع المدرجة في فهرس الدليل: '+knownVillages.join('، ')+
        '. هذه قائمة محتوى مرجعية وليست اعتماداً إدارياً نهائياً.');
    }
    const localities=Array.isArray(districtDetails?.localities)?districtDetails.localities:[];
    if(localities.length){
      lines.push('المحلات التابعة المدرجة: '+localities.map(item=>
        item.name+(item.parent?' — '+item.parent:'')
      ).join('، ')+'.');
    }
    const localNotes=Array.isArray(districtDetails?.localNotes)?districtDetails.localNotes:[];
    localNotes.forEach(note=>{if(note?.description)lines.push(note.name+': '+note.description);});
    if(districtRecord?.source)lines.push('المصدر: '+districtRecord.source+'.');
    if(relatedRecords.length){
      lines.push('معالم أو إشارات مرتبطة — لا تحل محل سجل العزلة:');
      relatedRecords.forEach(item=>{
        const relatedTitle=String(item.title_ar||item.title||'معلم مرتبط');
        const relatedBody=String(item.body_ar||item.body||'').trim();
        const relatedMeta=String(item.meta_ar||item.meta||item.location||'').trim();
        lines.push(relatedTitle+(relatedBody?' — '+relatedBody:''));
        if(relatedMeta)lines.push('الموقع كما ورد في الإحالات: '+relatedMeta);
        if(item.source||item.source_text)lines.push('مصدر المعلم: '+String(item.source||item.source_text));
        actions.push({type:'knowledge',id:item.id,label:'فتح بطاقة '+relatedTitle});
        if(item.source_url&&/^https?:\/\//i.test(String(item.source_url))){
          actions.push({type:'external',url:String(item.source_url),label:'مصدر '+relatedTitle});
        }
      });
    }
    lines.push('ملاحظة توثيقية: قائمة العزل في هذه النسخة مرجعية بانتظار الاعتماد الإداري؛ لا أخلط هذه البطاقة بحصون أو قرى من عزلات أخرى.');
    actions.push({type:'district',name:explicitDistrictName,label:'فتح سجل عزلة '+explicitDistrictName});
    return {kind:'district-record',answer:lines.join('\n\n'),actions};
  }
  const districtIntent=/(كم عدد.*عزل|عدد العزل|عزل حبيش|عزل مديريه حبيش|عرفني على عزل|عرفني بعزل)/.test(q);
  if(districtIntent){
    const answer='مديرية حبيش في محافظة إب تتكون من 22 عزلة وفق القائمة المرجعية الحالية. هذه القائمة بانتظار اعتماد مديرية حبيش وتصويبها.\n\n'+districtNames.map((name,index)=>(index+1)+'. '+name).join('\n');
    districtNames.forEach(name=>actions.push({type:'district',name,label:'فتح عزلة '+name}));
    return {kind:'district-list',answer,actions};
  }
  const supportedEntityTypes=['حصن','قلعه','مسجد','جامع','مدرسه','شخصيه','خدمه','وظيفه','سوق','قريه'];
  const typedEntityType=supportedEntityTypes.find(type=>q.includes(type+' '));
  if(typedEntityType){
    const type=typedEntityType;
    const marker=type+' ';
    const typedValue=q.slice(q.lastIndexOf(marker)+marker.length).trim();
    const requestedTokens=typedValue.split(' ').filter(Boolean).map(token=>token.replace(/^ال/u,''));
    const typedCategories={
      حصن:['landmarkRecords','landmark','fort','castle'],
      قلعه:['landmarkRecords','landmark','fort','castle'],
      مسجد:['additionalMosques','landmarkRecords','mosque'],
      جامع:['additionalMosques','landmarkRecords','mosque'],
      مدرسه:['schools','school'],
      شخصيه:['people','person'],
      خدمه:['services','service','serviceRecords'],
      وظيفه:['jobs','job','employment'],
      سوق:['marketplace','market'],
      قريه:['village','villages']
    }[type]||[];
    const allRecords=knowledge?.allRecords?.()||[];
    if(type==='قريه'){
      const villageName=requestedTokens.join(' ');
      if(villageName==='صائر'||villageName==='صاير'){
        const historicalReference=allRecords.find(item=>{
          if(item.category!=='people')return false;
          const title=normalizeArabic(item.title_ar||item.title||'');
          const body=normalizeArabic(item.body_ar||item.body||'');
          return title.includes(normalizeArabic('الشيخ محمد عايض العقاب'))&&
            body.includes(normalizeArabic('قرية صائر'))&&body.includes(normalizeArabic('بني معين'));
        });
        if(!historicalReference)return noMatch('village-not-found');
        const source=String(historicalReference.source||'').trim();
        const answer=[
          'قرية صائر — إشارة تاريخية ضمن بني معين، وليست بطاقة إدارية مستقلة.',
          'يرد ذكر القرية في السيرة التاريخية للشيخ محمد عايض العقاب عند الحديث عن نجدة أهالي القرية سنة 1914م. هذه إحالة تاريخية منقولة وليست سجلاً إدارياً يثبت حدود القرية أو يغيّر تصنيف عزلة صائر.',
          source?'المصدر: '+source:''
        ].filter(Boolean).join('\n\n');
        const actions=[{type:'knowledge',id:historicalReference.id,label:'فتح السجل التاريخي للشخصية'}];
        if(String(historicalReference.source_url||'').startsWith('https://')||String(historicalReference.source_url||'').startsWith('http://')){
          actions.push({type:'external',url:String(historicalReference.source_url),label:'فتح المصدر التاريخي'});
        }
        return {kind:'village-historical-reference',answer,actions};
      }
      const matches=districtNames.filter(name=>
        (window.HubaishDistrictVillages?.knownVillages?.(name)||[]).some(village=>{
          const tokens=normalizeArabic(village).split(' ').filter(Boolean).map(token=>token.replace(/^ال/u,''));
          return tokens.join(' ')===villageName;
        })
      );
      if(matches.length===1){
        const district=matches[0];
        return {
          kind:'village-record',
          answer:'قرية '+typedValue+' مدرجة في فهرس قرى عزلة '+district+' ضمن بيانات دليل حبيش. هذا فهرس محتوى محلي، وليس كشفاً إدارياً كاملاً أو اعتماداً رسمياً.',
          actions:[{type:'district',name:district,label:'فتح سجل عزلة '+district}]
        };
      }
      if(matches.length>1){
        return {
          kind:'village-ambiguous',
          answer:'يوجد الاسم في فهارس أكثر من عزلة. لم أختر عزلة بالنيابة عنك.',
          actions:matches.map(name=>({type:'district',name,label:'فتح فهرس عزلة '+name}))
        };
      }
      return noMatch('village-not-found');
    }
    const matches=allRecords.filter(item=>{
      if(!typedCategories.includes(String(item.category||'')))return false;
      const titleTokens=normalizeArabic(item.title_ar||item.title||'')
        .split(' ').filter(Boolean).map(token=>token.replace(/^ال/u,''));
      return requestedTokens.length>0&&requestedTokens.every(token=>titleTokens.includes(token));
    });
    if(matches.length===1){
      const record=matches[0];
      const title=String(record.title_ar||record.title||'');
      const typeLabels={حصن:'حصن',قلعه:'قلعة',مسجد:'مسجد',جامع:'جامع',مدرسه:'مدرسة',شخصيه:'شخصية',خدمه:'خدمة',وظيفه:'وظيفة',سوق:'سوق'};
      const body=String(record.body_ar||record.body||'').trim();
      const source=String(record.source||record.source_text||'').trim();
      const answer=[title+' — '+(typeLabels[type]||'سجل دليل حبيش'),body,source?'المصدر: '+source:''].filter(Boolean).join('\n\n');
      const actions=[{type:'knowledge',id:record.id,label:'فتح بطاقة '+title}];
      if(String(record.source_url||'').startsWith('https://')||String(record.source_url||'').startsWith('http://')){
        actions.push({type:'external',url:String(record.source_url),label:'فتح المصدر'});
      }
      return {kind:'entity-record',answer,actions};
    }
    if(!matches.length)return noMatch('entity-not-found');
    return {
      kind:'entity-ambiguous',
      answer:'وجدت أكثر من سجل يطابق هذا النوع والاسم. لم أختر سجلاً بالنيابة عنك.',
      actions:matches.slice(0,5).map(record=>({type:'knowledge',id:record.id,label:'فتح '+String(record.title_ar||record.title||'السجل')}))
    };
  }
  const standaloneTokens=q.split(' ').filter(token=>
    !['عرفني','اخبرني','علمني','اعرض','افتح','ما','ماذا','هي','هو','علي','عن','لي','من','في','هل','الاسم'].includes(token)
  );
  const standaloneName=standaloneTokens.join(' ').replace(/^ال/u,'');
  if(standaloneName===normalizeArabic('صائر')||standaloneName==='صاير'){
    const historicalReference=(knowledge?.allRecords?.()||[]).find(item=>{
      if(item.category!=='people')return false;
      const title=normalizeArabic(item.title_ar||item.title||'');
      const body=normalizeArabic(item.body_ar||item.body||'');
      return title.includes(normalizeArabic('الشيخ محمد عايض العقاب'))&&
        body.includes(normalizeArabic('قرية صائر'))&&body.includes(normalizeArabic('بني معين'));
    });
    const actions=[{type:'district',name:'صائر',label:'فتح سجل العزلة المرجعي'}];
    if(historicalReference)actions.push({type:'knowledge',id:historicalReference.id,label:'فتح الإشارة التاريخية لقرية صائر في بني معين'});
    return {
      kind:'entity-ambiguous',
      answer:'يرد اسم «صائر» في البيانات المحلية بسياقين مختلفين: سجل عزلة صائر ضمن قائمة العزل المرجعية غير المعتمدة إدارياً، وإشارة تاريخية إلى قرية صائر بعزلة بني معين في سيرة الشيخ محمد عايض العقاب. لا أدمج السجلين ولا أنسب قلعة خدد إلى العزلة؛ فموقع القلعة نفسه مختلف عليه في المصادر. استخدم «عزلة صائر» أو «قرية صائر» لتحديد المقصود.',
      actions
    };
  }
  const calendarData=knowledge?.getCalendarData?.();
  const calendarMonths=Array.isArray(calendarData?.months)?calendarData.months:[];
  const requestedCalendarMonth=calendarMonths.find(month=>
    month?.name&&q.includes(normalizeArabic(month.name))
  );
  const calendarQuery=q.includes('التقويم الحميري')||q.includes('الشهر الحميري')||
    q.includes('الشهر الحالي حميري')||!!requestedCalendarMonth;
  if(calendarQuery){
    let currentMonth=0;
    try{
      currentMonth=window.HubaishHimyarCalendar?.getCurrentGregorianMonth?.()||0;
      if(!currentMonth){
        const part=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Aden',month:'2-digit'}).formatToParts(new Date())
          .find(value=>value.type==='month');
        currentMonth=Number(part?.value||0);
      }
    }catch{currentMonth=new Date(Date.now()+3*60*60*1000).getUTCMonth()+1;}
    const selectedMonth=requestedCalendarMonth||calendarMonths.find(month=>Number(month.month)===currentMonth);
    const answer=selectedMonth
      ? (requestedCalendarMonth?'الشهر المطلوب في التقويم الحميري: ':'الشهر الحميري الحالي وفق توقيت اليمن: ')+
        selectedMonth.name+' — '+selectedMonth.gregorianMonth+'\n'+
        selectedMonth.season+'؛ '+selectedMonth.climate+'\nتوصية الموسم: '+selectedMonth.agriculture+
        '\n'+String(calendarData?.note||'')
      : 'بيانات التقويم الحميري قيد التحميل أو غير متاحة دون اتصال. افتح أداة الطقس لعرض التقويم عند توفر البيانات.';
    return {kind:'himyar-calendar',answer,actions:[{type:'tool',tool:'weather',label:'فتح الطقس والتقويم الحميري'}]};
  }
  if(/اقترح.*جوله.*معالم|جوله.*معالم.*منشوره|جوله من المعالم/.test(q)){
    const stops=[
      {id:'wuhaza-fortress',title:'مصنعة وحاظة (القلعة)',note:'أعلى جبل حبيش في عزلة شباع؛ مرجع تاريخي يصف القصور والكروف والمنشآت المائية.'},
      {id:'khudad-fort',title:'قلعة خدد',note:'محطة تراثية واردة في المراجع؛ تعيين موقعها الإداري التفصيلي ما زال قيد المسح لاختلاف الروايات.'},
      {id:'bayn-al-dur-dome',title:'مسجد بين الدور',note:'قبة مسجد في قرية بين الدور بعزلة قحزة؛ التاريخ المنقول 359هـ / 963م يحتاج مطابقة النقش الأصلي.'},
      {id:'al-zawahi-school',title:'الزواحي',note:'مدرسة تاريخية في قرية الزواحي بعزلة كومان؛ خبر إنشائها وروايات مؤسسها محفوظة مع بيان اختلاف المصادر.'}
    ];
    const available=stops.map(stop=>({...stop,record:getRecord(stop.id)})).filter(stop=>stop.record);
    const answer='جولة ثقافية من أربعة سجلات منشورة في موسوعة حبيش. هذا ترتيب تعريفي وليس مسار ملاحة ميدانياً.\n\n'+available.map((stop,index)=>(index+1)+'. '+stop.title+' — '+stop.note).join('\n\n')+'\n\nتحقق من الطرق وإمكانية الوصول ميدانياً قبل الزيارة.';
    available.forEach(stop=>actions.push({type:'knowledge',id:stop.id,label:'فتح بطاقة '+stop.title}));
    return {kind:'heritage-tour',answer,actions};
  }
  if(/ما الحصون الموثقه|الحصون الموثقه|حصون حبيش الموثقه|قلاع حبيش الموثقه/.test(q)){
    const mapped=(knowledge?.allRecords?.()||[]).filter(item=>{
      const normalizedTitle=normalizeArabic([
        item.title,item.title_ar,item.title_en,item.kind,item.category
      ].filter(Boolean).join(' '));
      const isFort=/حصن|حصون|قلعه|قلاع|castle|fort|مصنعه|وحاظه|wuhaza/i.test(normalizedTitle);
      const location=normalizeArabic([
        item.cuzla,item.cuzla_ar,item.cuzla_en,item.location,
        item.location_ar,item.location_en
      ].filter(Boolean).join(' '));
      const locality=UZAL_22.find(name=>location.includes(normalizeArabic(name)));
      const isPublishedReference=['documented_reference','documented'].includes(String(item.status||'').toLowerCase());
      return isFort&&locality&&isPublishedReference;
    });
    const answerParts=['الحصون والقلاع ذات الإحالة المنشورة والموقع المرتبط بعزلة من قائمة حبيش الحالية:'];
    if(mapped.length){
      mapped.forEach((item,index)=>{
        const title=String(item.title_ar||item.title||'');
        const district=UZAL_22.find(name=>normalizeArabic(String(item.cuzla||item.location||'')).includes(normalizeArabic(name)))||'';
        answerParts.push((index+1)+'. '+title+' — '+district+'؛ '+String(item.source||'مصدر منشور'));
      });
    }else answerParts.push('لا توجد حالياً بطاقة حصن تجمع بين إحالة منشورة وتعيين واضح لإحدى العزل الـ22.');
    answerParts.push('قلعة خدد محفوظة في الموسوعة، لكن المصادر تختلف في تعيين موقعها بين العزل، لذلك لا أدرجها ضمن القائمة ذات الموقع الإداري المؤكد. أما بقية الأسماء الواردة في التقارير فتحتاج إلى مطابقة ميدانية أو إدارية قبل تصنيفها.');
    mapped.forEach(item=>actions.push({type:'knowledge',id:item.id,label:'فتح بطاقة '+String(item.title_ar||item.title||'المعلم')}));
    if(getRecord('khudad-fort'))actions.push({type:'knowledge',id:'khudad-fort',label:'فتح سجل قلعة خدد · قيد التحقق'});
    return {kind:'fort-list',answer:answerParts.join('\n\n'),actions};
  }
  if(/ماذا نعرف.*تاريخ حبيش|تاريخ حبيش|تاريخ مديريه حبيش/.test(q)){
    const events=(Array.isArray(state.history)?state.history:[]).filter(item=>item.scope==='hubaish_district'&&item.status!=='local');
    const summary=events.slice(0,4).map(item=>{
      const source=item.source?' المصدر: '+item.source+'.':'';
      return '• '+item.title+' ('+(item.period||'فترة غير محددة')+'): '+String(item.body||'').slice(0,420)+source;
    });
    const answer='تُظهر السجلات المنشورة تاريخ حبيش عبر محطات جغرافية وعلمية وإدارية وحديثة. هذا ملخص لما هو مدرج في دليل المديرية، وليس سرداً نهائياً لكل تاريخها.\n\n'+summary.join('\n\n')+'\n\nتظل الروايات المحلية غير المؤرخة أو التي لم يُحسم نطاقها الجغرافي خارج هذا الملخص حتى تُراجع.';
    return {kind:'district-history',answer,actions:[]};
  }
  return null;
}
function appendAssistantActionRow(actions){
  if(!Array.isArray(actions)||!actions.length)return;
  const row=element('div','assistant-action-row');
  actions.forEach(action=>{
    const button=element('button','btn-sm',action.label);
    button.type='button';
    if(action.type==='district')button.addEventListener('click',()=>openDistrictProfile(action.name));
    else if(action.type==='knowledge')button.addEventListener('click',()=>openKnowledgeRecord(action.id));
    else if(action.type==='record')button.addEventListener('click',()=>navigateToRecord(action.id,action.category,action.label));
    else if(action.type==='external'&&/^https?:\/\//i.test(String(action.url||''))){
      button.addEventListener('click',()=>window.open(action.url,'_blank','noopener,noreferrer'));
    }
    else if(action.type==='tool'&&action.tool){
      button.addEventListener('click',()=>{
        if(typeof window.HubaishOpenDailyTool==='function')window.HubaishOpenDailyTool(action.tool);
        else {
          const dialog=document.getElementById('hubaishDailyToolsDialog');
          if(dialog&&!dialog.open)dialog.showModal?.();
          const tab=dialog?.querySelector('[data-daily-tool-tab="'+action.tool+'"]');
          tab?.click();
        }
      });
    } else if(action.type==='contribution'){
      button.addEventListener('click',()=>{
        if(typeof window.HubaishNavigateToTab==='function')window.HubaishNavigateToTab('more');
        else switchTab('more');
        switchMoreTab('explore');
        window.requestAnimationFrame(()=>window.requestAnimationFrame(()=>{
          const target=document.getElementById('communityContributePanel');
          target?.scrollIntoView({behavior:'smooth',block:'center'});
          target?.querySelector('[data-contribution-open]')?.focus({preventScroll:true});
        }));
      });
    }
    row.append(button);
  });
  document.getElementById('aiChatLog')?.append(row);
}
function localAssistantAnswer(question) {
  const smartIntent=resolveSmartIntent(question);
  if(smartIntent)return smartIntent.answer;
  const extendedAnswer = window.HubaishKnowledge?.answer?.(question);
  if (extendedAnswer) return extendedAnswer;
  const q = normalizeArabic(question);
  if (/حصن|حصون|قلاع|قلعة|fort|castle/i.test(question)) {
    const found=state.places.filter(item=>item.cat==='fort'&&item.scope==='hubaish_district');
    const title={AR:'الحصون والقلاع المسجلة في الموسوعة:',EN:'Forts and castles listed in the guide:',TR:'Rehberde kayıtlı kaleler:',FR:'Forts et châteaux répertoriés dans le guide :'}[state.lang]||'Forts:';
    return found.length?title+'\\n'+found.map((item,i)=>(i+1)+'. '+item.title+' — '+item.loc).join('\\n'):'لا توجد حالياً بطاقات حصون في المحتوى المحلي.';
  }
  if (/عزل|عزله|bucak|sub.?district|districts/i.test(question)) {
    const names=window.HubaishFeatures?.getUzal?.()||UZAL_22;
    const title={AR:'العزل الـ22 المدرجة في الدليل:',EN:'The 22 sub-districts listed in the guide:',TR:'Rehberde listelenen 22 bucak:',FR:'Les 22 sous-districts répertoriés :'}[state.lang]||'Sub-districts:';
    return title+'\\n'+names.map((name,i)=>(i+1)+'. '+name).join('، ');
  }
  if (/وادي|وديان|مدرجات|valley|wadi|terrace/i.test(question)) {
    const found=state.places.filter(item=>item.cat==='valley'&&item.scope==='hubaish_district');
    const title={AR:'الأودية والمدرجات المسجلة:',EN:'Recorded wadis and terraces:',TR:'Kayıtlı vadiler ve teraslar:',FR:'Vallées et terrasses répertoriées :'}[state.lang]||'Wadis:';
    return found.length?title+'\\n'+found.map((item,i)=>(i+1)+'. '+item.title+' — '+item.loc).join('\\n'):'لا توجد بطاقات أودية في المحتوى المحلي حالياً.';
  }
  if (/مسار|جوله|سياح|route|itinerary|tour/i.test(question)) {
    const places=state.places.filter(item=>item.scope==='hubaish_district'&&['fort','valley','mountain','mosque'].includes(item.cat)).slice(0,5);
    if(places.length)return 'اقتراح استكشاف من العناصر المنشورة في الموسوعة، وليس مسار ملاحة ميدانياً:\n'+places.map((item,index)=>(index+1)+'. '+item.title+' — '+item.loc).join('\n')+'\nتحقق من الطرق والوقت محلياً قبل الزيارة.';
  }
  if (/تاريخ|history|الحضاره|الانتفاضه/i.test(question)) {
    const events=state.history.filter(item=>item.scope==='hubaish_district').slice(0,4);
    if(events.length)return events.map(item=>item.title+' — '+item.period+'\n'+item.body).join('\n\n');
  }
  if (/صلاه|الفجر|الظهر|العصر|المغرب|العشاء|مواقيت/.test(q)) {
    const times = computePrayerTimesForToday();
    return `مواقيت الصلاة التقريبية في حبيش اليوم:\n${times.prayers.map(prayer => `${prayer.name}: ${formatYemenTime(prayer.timestamp)}`).join(' | ')}\n\nالتوقيت: اليمن (Asia/Aden).`;
  }
  const place = state.places.find(item => {
    const terms = normalizeArabic(`${item.title} ${item.loc}`).split(/\s+/).filter(term => term.length > 2);
    return terms.some(term => q.includes(term));
  });
  if (place) return `${place.title}\n${place.loc}\n${place.body}${place.scope==='unverified_location'?'\nالنطاق الجغرافي لهذا السجل غير محسوم ويحتاج إلى تحقق.':''}`;
  const directoryNames = window.HubaishFeatures?.getUzal?.() || UZAL_22;
  const uzla = directoryNames.find(name => q.includes(normalizeArabic(name)));
  if (uzla) return `عزلة ${uzla} مدرجة ضمن قائمة العزل الـ22 في بيانات هذا الدليل. لا تتوفر في النسخة الحالية تفاصيل مستقلة موثقة عن كل قرية أو حدود العزلة.`;
  const history = state.history.find(item => q.includes(normalizeArabic(item.title)) || normalizeArabic(item.title).split(/\s+/).some(term => term.length > 3 && q.includes(term)));
  if (history) return `${history.title} — ${history.period}\n${history.body}${history.scope==='unverified_location'?'\nالنطاق الجغرافي لهذا السجل غير محسوم ويحتاج إلى تحقق.':''}`;
  return 'لم أعثر على إجابة في المحتوى المحلي المتاح. جرّب اسم عزلة أو حصن أو استخدم البحث في الأقسام. هذا المساعد لا يتصل حالياً بخدمة ذكاء اصطناعي خارجية.';
}

function appendChatMessage(type, text) {
  const log = document.getElementById('aiChatLog');
  const message = element('div', `chat-msg ${type === 'user' ? 'user' : 'assistant'}`, text);
  message.dir = 'auto';
  log.append(message);
  log.scrollTop = log.scrollHeight;
}

function sendAiMessage(options = {}) {
  const input = document.getElementById('aiInput');
  const question = cleanText(input.value, 500);
  if (!question) return;
  input.value = '';
  appendChatMessage('user', question);
  const smartIntent=resolveSmartIntent(question, options?.entity || null);
  const answer = smartIntent?.answer || window.HubaishFeatures?.assistantAnswer?.(question) || localAssistantAnswer(question);
  appendChatMessage('assistant', answer);
  if(smartIntent?.actions?.length){appendAssistantActionRow(smartIntent.actions);return;}
  const knowledge=window.HubaishKnowledge;
  const directSuggestions=knowledge?.search?.(question)||[];
  const voiceTerms=normalizeArabic(question).split(/\s+/).filter(term=>term.length>2&&!ARABIC_SEARCH_STOP_WORDS.has(term));
  const fallbackSuggestions=directSuggestions.length?[]:(knowledge?.allRecords?.()||[]).filter(item=>{
    const hay=normalizeArabic([item.title,item.body,item.meta,item.source,item.location,item.cuzla,item.era].filter(Boolean).join(' '));
    return voiceTerms.length>0&&voiceTerms.every(term=>hay.includes(term));
  });
  const suggestions=(directSuggestions.length?directSuggestions:fallbackSuggestions).slice(0,3);
  if(suggestions.length){
    const row=element('div','assistant-action-row');
    suggestions.forEach(item=>{
      const button=element('button','btn-sm','افتح: '+cleanText(item.title,48));
      button.type='button';button.addEventListener('click',()=>openKnowledgeRecord(item.id));row.append(button);
    });
    document.getElementById('aiChatLog')?.append(row);
  }
}

function getYemenDateParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: YEMEN_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return { year: Number(values.year), month: Number(values.month), day: Number(values.day) };
}

function dayOfYear(year, month, day) {
  const today = Date.UTC(year, month - 1, day);
  return Math.floor((today - Date.UTC(year, 0, 0)) / 86400000);
}

function localClockToTimestamp(year, month, day, minutes) {
  return Date.UTC(year, month - 1, day, 0, 0, 0) + (minutes - YEMEN_UTC_OFFSET_HOURS * 60) * 60000;
}

function computePrayerTimesForDate(dateParts) {
  const { year, month, day } = dateParts;
  const n = dayOfYear(year, month, day);
  const gamma = 2 * Math.PI / 365 * (n - 1);
  const equationOfTime = 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma) - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  const declination = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma) - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma) - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  const latitude = YEMEN_LAT * Math.PI / 180;
  const solarNoon = 720 - 4 * YEMEN_LNG - equationOfTime + YEMEN_UTC_OFFSET_HOURS * 60;
  const hourAngleMinutes = altitude => {
    const altitudeRadians = altitude * Math.PI / 180;
    const cosine = (Math.sin(altitudeRadians) - Math.sin(latitude) * Math.sin(declination)) / (Math.cos(latitude) * Math.cos(declination));
    if (cosine < -1 || cosine > 1) return null;
    return Math.acos(cosine) * 180 / Math.PI * 4;
  };
  const fajrAngle = hourAngleMinutes(-18);
  const sunriseSunset = hourAngleMinutes(-0.833);
  const ishaAngle = hourAngleMinutes(-17.5);
  const asrAltitude = Math.atan(1 / (1 + Math.tan(Math.abs(latitude - declination)))) * 180 / Math.PI;
  const asrAngle = hourAngleMinutes(asrAltitude);
  const minuteValues = [
    ['الفجر', fajrAngle === null ? null : solarNoon - fajrAngle],
    ['الظهر', solarNoon],
    ['العصر', asrAngle === null ? null : solarNoon + asrAngle],
    ['المغرب', sunriseSunset === null ? null : solarNoon + sunriseSunset],
    ['العشاء', ishaAngle === null ? null : solarNoon + ishaAngle]
  ];
  return minuteValues.filter(([, minutes]) => Number.isFinite(minutes)).map(([name, minutes]) => ({ name, timestamp: localClockToTimestamp(year, month, day, minutes) }));
}

function computePrayerTimesForToday() {
  const parts = getYemenDateParts();
  return { date: parts, prayers: computePrayerTimesForDate(parts) };
}

function formatYemenTime(timestamp) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: YEMEN_TIME_ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(timestamp));
}

function formatYemenDate(parts) {
  const date = new Date(Date.UTC(parts.year, parts.month - 1, parts.day, 12));
  return new Intl.DateTimeFormat(state.lang === 'AR' ? 'ar-YE' : state.lang === 'TR' ? 'tr-TR' : state.lang === 'FR' ? 'fr-FR' : 'en-GB', { timeZone: YEMEN_TIME_ZONE, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(date);
}

function updatePrayerUI() {
  const result = computePrayerTimesForToday();
  const now = Date.now();
  let next = result.prayers.find(prayer => prayer.timestamp > now);
  if (!next) {
    const tomorrowDate = new Date(Date.UTC(result.date.year, result.date.month - 1, result.date.day + 1, 12));
    const tomorrowParts = { year: tomorrowDate.getUTCFullYear(), month: tomorrowDate.getUTCMonth() + 1, day: tomorrowDate.getUTCDate() };
    next = computePrayerTimesForDate(tomorrowParts)[0];
  }
  const remaining = Math.max(0, Math.floor((next.timestamp - now) / 1000));
  const hours = Math.floor(remaining / 3600);
  const minutes = Math.floor((remaining % 3600) / 60);
  const seconds = remaining % 60;
  document.getElementById('prayerCountdown').textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  document.getElementById('prayerDate').textContent = `${formatYemenDate(result.date)} • توقيت اليمن (UTC+3)`;
  const grid = document.getElementById('prayerGrid');
  grid.replaceChildren();
  result.prayers.forEach(prayer => {
    const item = element('div', `p-item${prayer.name === next.name && prayer.timestamp === next.timestamp ? ' active' : ''}`);
    item.append(element('div', 'p-name', prayer.name), element('div', 'p-time', formatYemenTime(prayer.timestamp)));
    grid.append(item);
  });
}

function renderRadar() {
  const box = document.getElementById('radarBox');
  if (window.HubaishCatalog?.renderCompass) return window.HubaishCatalog.renderCompass(box, state.places.filter(item => item.scope === 'hubaish_district'), state.lang);
  const items = state.places.filter(item => Number.isFinite(item.distKm));
  box.replaceChildren(element('h3', 'item-title', 'المسافات والاتجاهات التقديرية من مركز ظُلمة'), element('p', 'small muted', 'القيم تقديرية من بيانات النسخة وليست قياسات مسارات أو إحداثيات GPS مؤكدة.'));
  const list = element('div', 'radar-list');
  if (!items.length) list.append(element('p', 'muted', 'لا تتوفر بيانات مسافة للمعالم الحالية.'));
  items.forEach(item => {
    const row = element('div', 'radar-row');
    row.append(element('strong', '', item.title), element('span', '', `${item.distKm} كم • ${item.dir || 'غير محدد'}`));
    list.append(row);
  });
  box.append(list);
}

function handleAddPlace() {
  if (!window.HubaishFeatures?.isAdminUnlocked?.()) return showToast('افتح لوحة الإشراف برمز المرور أولاً.');
  const title = cleanText(document.getElementById('newPlaceTitle').value, 90);
  const loc = cleanText(document.getElementById('newPlaceLoc').value, 90) || 'مديرية حبيش';
  const body = cleanText(document.getElementById('newPlaceDesc').value, 700);
  const cat = document.getElementById('newPlaceCat').value;
  if (!title || !body) return showToast('أدخل اسم المعلم ووصفه.');
  if (state.places.length >= 200) return showToast('وصلت إلى الحد الأقصى للمعالم المحلية.');
  const added={id:makeId('place'),scope:'hubaish_district',cat:['fort','mosque','valley','mountain','market','school'].includes(cat)?cat:'fort',title,loc,body};
  state.places.unshift(added);window.HubaishCatalog?.autoTranslate?.(added);
  saveState(); renderAll(); renderRadar();
  ['newPlaceTitle', 'newPlaceLoc', 'newPlaceDesc'].forEach(id => { document.getElementById(id).value = ''; });
  showToast('تم حفظ المعلم على هذا الجهاز.');
}

function handleAddSocial() {
  const name = cleanText(document.getElementById('newSocialName').value, 70);
  const url = cleanText(document.getElementById('newSocialUrl').value, 500);
  if (!name || !validHttpUrl(url)) return showToast('أدخل اسماً ورابط HTTP أو HTTPS صحيحاً.');
  if (state.socials.length >= 50) return showToast('وصلت إلى الحد الأقصى للروابط.');
  state.socials.push({ name, url });
  saveState(); renderSocials();
  document.getElementById('newSocialName').value = '';
  document.getElementById('newSocialUrl').value = '';
  showToast('تمت إضافة الرابط محلياً.');
}

function exportBackup() {
  const payload = { schemaVersion: 1, exportedAt: new Date().toISOString(), state };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = element('a');
  anchor.href = url;
  anchor.download = 'hubaish-guide-backup.json';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

async function importBackup(file) {
  if (!file) return;
  if (file.size > MAX_BACKUP_BYTES) return showToast('حجم ملف النسخة الاحتياطية يتجاوز 1 ميغابايت.');
  try {
    const parsed = JSON.parse(await file.text());
    const candidate = parsed && parsed.state && typeof parsed.state === 'object' ? parsed.state : parsed;
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate) || !Array.isArray(candidate.places)) throw new Error('invalid schema');
    const incoming = normalizeState(candidate);
    if (incoming.places.length === 0 && candidate.places.length > 0) throw new Error('invalid place records');
    state = incoming;
    applyTheme(state.theme);
    applyLang(state.lang);
    renderAll();
    renderRadar();
    showToast('تم استيراد البيانات والتحقق من الحقول.');
  } catch {
    showToast('ملف JSON غير صالح أو لا يطابق بنية النسخة الاحتياطية.');
  } finally {
    document.getElementById('importJsonInput').value = '';
  }
}

function resetLocalData() {
  if (!window.HubaishFeatures?.isAdminUnlocked?.()) return showToast('افتح لوحة الإشراف برمز المرور أولاً.');
  if (!window.confirm('سيتم حذف الإضافات والمفضلة والإعدادات المحلية وإعادة البيانات الافتراضية. هل تريد المتابعة؟')) return;
  state = normalizeState({});
  window.HubaishFeatures?.reset?.();
  saveState();
  applyTheme(state.theme);
  applyLang(state.lang);
  renderAll();
  renderRadar();
  renderFavorites();
  showToast('تمت إعادة البيانات المحلية.');
}

function getReaderScale(){const value=Number(localStorage.getItem('hubaish_reader_scale')||'1');return Number.isFinite(value)?Math.max(.88,Math.min(1.18,value)):1}
function setReaderScale(value){
  const scale=Math.max(.88,Math.min(1.18,Math.round(value*100)/100));
  localStorage.setItem('hubaish_reader_scale',String(scale));
  document.documentElement.style.fontSize=(16*scale)+'px';
}
function bindEvents() {
  document.querySelectorAll('.nav-btn').forEach(button => button.addEventListener('click', () => {
    const tab = button.dataset.tab;
    if (state.tab === tab) {
      if (tab === 'heritage') showHeritageLanding();
      else if (tab === 'services') window.HubaishUXServicesBack?.();
      else if (tab === 'more') window.HubaishUXMoreBack?.();
    } else switchTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));
  document.getElementById('navigationReturn')?.addEventListener('click', restoreNavigationPosition);
  document.getElementById('homeLogoBtn').addEventListener('click', () => { switchTab('home'); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  document.getElementById('themeToggleBtn').addEventListener('click', () => {
    const glyph = document.querySelector('#themeToggleBtn .theme-glyph');
    if (glyph) {
      glyph.classList.remove('is-switching');
      void glyph.getBoundingClientRect();
      glyph.classList.add('is-switching');
      window.clearTimeout(themeGlyphTimer);
      themeGlyphTimer = window.setTimeout(() => glyph.classList.remove('is-switching'), 260);
    }
    applyTheme(state.theme === 'dark' ? 'light' : 'dark');
  });
  setReaderScale(getReaderScale());
  document.getElementById('readerFontDecrease')?.addEventListener('click',()=>setReaderScale(getReaderScale()-.04));
  document.getElementById('readerFontIncrease')?.addEventListener('click',()=>setReaderScale(getReaderScale()+.04));
  document.getElementById('readerFontReset')?.addEventListener('click',()=>setReaderScale(1));
  document.getElementById('readerOpenFavorites')?.addEventListener('click',()=>document.getElementById('favOpenBtn')?.click());
  document.getElementById('readerToggleTheme')?.addEventListener('click',()=>applyTheme(state.theme==='dark'?'light':'dark'));
  const languageSelect = document.getElementById('langSelect');
  languageSelect?.addEventListener('change', () => applyLang(languageSelect.value));
  const languagePickerButton = document.getElementById('languagePickerButton');
  const languagePickerMenu = document.getElementById('languagePickerMenu');
  languagePickerButton?.addEventListener('click', () => {
    if (!languagePickerMenu) return;
    languagePickerMenu.hidden = !languagePickerMenu.hidden;
    languagePickerButton.setAttribute('aria-expanded', String(!languagePickerMenu.hidden));
  });
  document.querySelectorAll('[data-language]').forEach(button => button.addEventListener('click', () => applyLang(button.dataset.language)));
  const favClose = document.querySelector('#favModal [data-close="favModal"]');
  if (favClose && favClose.dataset.directCloseReady !== 'true') {
    favClose.dataset.directCloseReady = 'true';
    favClose.style.setProperty('pointer-events','auto'); // pointer-events:auto
    favClose.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      closeModal('favModal');
    }, { capture: true });
  }
  document.addEventListener('click', event => {
    if (event.target.closest('.language-picker')) return;
    if (languagePickerMenu) languagePickerMenu.hidden = true;
    languagePickerButton?.setAttribute('aria-expanded', 'false');
  });

  document.getElementById('histSearchInput').addEventListener('input', event => renderHistory(currentEra, event.target.value));
  document.getElementById('placeSearchInput').addEventListener('input', event => renderPlaces(currentPlaceCategory, event.target.value));
  document.getElementById('uzalSearchInput').addEventListener('input', event => renderUzal(event.target.value));
  document.getElementById('uzalDistrictFilter')?.addEventListener('change', () => renderUzal(document.getElementById('uzalSearchInput').value));
  document.getElementById('uzalTypeFilter')?.addEventListener('change', () => renderUzal(document.getElementById('uzalSearchInput').value));
  document.querySelectorAll('#uzalQuickFilters [data-uzal-quick]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('#uzalQuickFilters [data-uzal-quick]').forEach(item => {
      const active = item === button;
      item.classList.toggle('active', active);
      item.setAttribute('aria-pressed', String(active));
    });
    renderUzal(document.getElementById('uzalSearchInput').value);
  }));
  document.getElementById('favSearch')?.addEventListener('input', renderFavorites);
  document.getElementById('favTypeFilter')?.addEventListener('change', renderFavorites);
  document.getElementById('favFilterTabs')?.addEventListener('click',event=>{
    const tab=event.target.closest('[data-fav-filter]');
    if(!tab)return;
    const select=document.getElementById('favTypeFilter');
    if(!select)return;
    select.value=tab.dataset.favFilter||'all';
    renderFavorites();
  });
  document.addEventListener('hubaish:smart-favorites-change', () => {
    updateFavCount();
    if (document.getElementById('favModal')?.classList.contains('open')) renderFavorites();
    renderUzal(document.getElementById('uzalSearchInput')?.value || '');
  });
  document.addEventListener('hubaish:knowledge-ready', () => renderUzal(document.getElementById('uzalSearchInput')?.value || ''));
  document.addEventListener('hubaish:village-selected', event => {
    const village = cleanText(event.detail?.village, 90);
    if (!village) return;
    window.HubaishKnowledge?.setLocationFilter?.(village);
    window.HubaishServicesSetLocationFilter?.(village);
    switchTab('heritage');
    switchHeritagePane('places');
    document.getElementById('heritagePlacesContent')?.scrollIntoView({behavior:'smooth',block:'start'});
    showToast('تمت تصفية المعالم والخدمات المرتبطة بقرية ' + village + '.');
  });
  document.querySelectorAll('#histFilters [data-era]').forEach(button => button.addEventListener('click', () => {
    currentEra = button.dataset.era;
    document.querySelectorAll('#histFilters [data-era]').forEach(item => item.classList.toggle('active', item === button));
    renderHistory(currentEra, document.getElementById('histSearchInput').value);
  }));
  document.querySelectorAll('#placeFilters [data-pcat]').forEach(button => button.addEventListener('click', () => {
    currentPlaceCategory = button.dataset.pcat;
    document.querySelectorAll('#placeFilters [data-pcat]').forEach(item => item.classList.toggle('active', item === button));
    renderPlaces(currentPlaceCategory, document.getElementById('placeSearchInput').value);
    const sourcedCategory = currentPlaceCategory === 'mountain' || currentPlaceCategory === 'valley'
      ? 'landform'
      : currentPlaceCategory === 'market' ? 'heritage' : currentPlaceCategory;
    window.HubaishKnowledge?.setPublicPlaceFilter?.(sourcedCategory);
    if (currentPlaceCategory !== 'all') {
      document.querySelector('#knowledgePublicPlacesList .knowledge-card')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }));
  document.getElementById('radarToggleBtn').addEventListener('click', () => {
    const box = document.getElementById('radarBox');
    const willOpen = box.classList.contains('hidden');
    box.classList.toggle('hidden', !willOpen);
    if (willOpen) renderRadar();
  });
  document.getElementById('favOpenBtn').addEventListener('click', () => { renderFavorites(); openModal('favModal'); });
  document.getElementById('openAiBtn')?.addEventListener('click', () => openModal('aiModal'));
  document.getElementById('aiForm').addEventListener('submit', event => { event.preventDefault(); sendAiMessage(); });
  document.getElementById('openAiBtn')?.addEventListener('keydown', event => { if (event.key === 'Enter') openModal('aiModal'); });
  document.getElementById('addPlaceSaveBtn')?.addEventListener('click', handleAddPlace);
  // Social administration is handled by the extended local admin panel.
  // Full-state JSON export is handled by the extended feature layer.
  // Full-state JSON import is handled by the extended feature layer.
  document.getElementById('resetLocalBtn')?.addEventListener('click', resetLocalData);
  document.body.addEventListener('click', event => {
    const image = event.target.closest('[data-lightbox-src]');
    if (image) {
      const source = image.dataset.lightboxSrc;
      const preview = document.getElementById('imageLightboxImage');
      const caption = document.getElementById('imageLightboxCaption');
      if (preview && validHttpUrl(source)) {
        preview.src = source;
        preview.alt = image.dataset.lightboxAlt || image.alt || '';
        if (caption) caption.textContent = preview.alt;
        openModal('imageLightbox');
      }
      return;
    }
    const explored = event.target.closest('[data-explore-id]');
    if (explored) window.HubaishFeatures?.markExplored?.(explored.dataset.exploreId, explored.dataset.exploreKind);
    const fav = event.target.closest('[data-fav-id]');
    if (fav) toggleFavorite(fav.dataset.favId);
    const share = event.target.closest('[data-share]');
    if (share) {
      const item = findDirectoryItem(share.dataset.share);
      if (item) {
        const url = item.sourceUrl && validHttpUrl(item.sourceUrl) ? item.sourceUrl : location.href;
        const text = [item.title, item.period || item.loc || '', item.body, item.source || ''].filter(Boolean).join('\n');
        if (navigator.share) {
          navigator.share({ title: item.title, text, url }).catch(() => {});
        } else if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(text + '\n' + url)
            .then(() => showToast('تم نسخ بطاقة المشاركة.'))
            .catch(() => showToast(text + '\n' + url));
        } else {
          showToast(text + '\n' + url);
        }
      }
      return;
    }
    const detail = event.target.closest('[data-detail]');
    if (detail) {
      const item = findDirectoryItem(detail.dataset.detail);
      const kind = item && state.history.some(entry => entry.id === item.id) ? 'history' : 'place';
      navigateToRecord(detail.dataset.detail, kind, item?.title || '');
      return;
    }
    const navigate = event.target.closest('[data-navigate-id]');
    if (navigate) {
      const item = findDirectoryItem(navigate.dataset.navigateId);
      const kind = item && state.history.some(entry => entry.id === item.id) ? 'history' : 'place';
      navigateToRecord(navigate.dataset.navigateId, kind, item?.title || '');
      return;
    }
    const ask = event.target.closest('[data-ask]');
    if (ask) {
      openModal('aiModal');
      document.getElementById('aiInput').value = ask.dataset.ask || '';
      const entity=ask.dataset.askEntityType&&ask.dataset.askEntityId?{
        entityType:ask.dataset.askEntityType,
        entityId:ask.dataset.askEntityId,
        label:ask.dataset.askEntityLabel||ask.dataset.ask||''
      }:null;
      sendAiMessage(entity?{entity}:undefined);
    }
    const close = event.target.closest('[data-close]');
    if (close) closeModal(close.dataset.close);
  });
  document.querySelectorAll('.modal-backdrop').forEach(modal => modal.addEventListener('click', event => { if (event.target === modal) closeModal(modal.id); }));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') document.querySelectorAll('.modal-backdrop.open').forEach(modal => closeModal(modal.id)); });
  bindVoiceMic('globalMicBtn', 'globalSearchInput');
  bindVoiceMic('histMicBtn', 'histSearchInput');
  bindVoiceMic('placeMicBtn', 'placeSearchInput');
  bindVoiceMic('uzalMicBtn', 'uzalSearchInput');
  bindVoiceMic('aiMicBtn', 'aiInput');
  document.querySelectorAll('[data-hero-tab]').forEach(button => {
    button.addEventListener('click', () => {
      const tab = button.dataset.heroTab;
      switchTab(tab);
      if (button.dataset.heroPane) {
        switchHeritagePane(button.dataset.heroPane);
        const entry = button.dataset.heroLibraryEntry;
        if (entry) {
          const targetId = entry === 'reader' ? 'libraryReader' : 'libraryCoverGrid';
          window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
            const target = document.getElementById(targetId);
            const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            target?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
          }));
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });
  window.addEventListener('hubaish:knowledge-ready', renderSpotlight);
  document.querySelectorAll('[data-open-assistant]').forEach(button => button.addEventListener('click', () => openModal('aiModal')));
  document.querySelectorAll('[data-hero-target]').forEach(button => {
    button.addEventListener('click', () => {
      switchTab('more');
      const target = document.getElementById(button.dataset.heroTarget);
      window.setTimeout(() => target?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
    });
  });
  // The single visible language selector drives all four interface locales.
  const offlineIndicator = document.getElementById('offlineIndicator');
  const updateNetworkState = () => { if (offlineIndicator) offlineIndicator.hidden = navigator.onLine; };
  updateNetworkState();
  window.addEventListener('online', () => { updateNetworkState(); showToast('عاد الاتصال بالإنترنت.'); });
  window.addEventListener('offline', () => { updateNetworkState(); showToast('أنت الآن دون اتصال. المحتوى المحفوظ متاح.'); });
}

function bindServiceWorkerUpdates() {
  if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) return;
  const banner = document.getElementById('swUpdateBanner');
  const updateButton = document.getElementById('swUpdateBtn');
  let registrationRef = null;
  let reloading = false;
  const offerUpdate = registration => {
    if (!registration?.waiting || !navigator.serviceWorker.controller || !banner) return;
    banner.classList.remove('hidden');
    updateButton?.addEventListener('click', () => registration.waiting?.postMessage({ type: 'SKIP_WAITING' }), { once: true });
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloading) return;
    reloading = true;
    window.location.reload();
  });
  navigator.serviceWorker.register(new URL('./sw.js', document.baseURI).href)
    .then(registration => {
      registrationRef = registration;
      offerUpdate(registration);
      registration.addEventListener('updatefound', () => {
        const installing = registration.installing;
        installing?.addEventListener('statechange', () => {
          if (installing.state === 'installed') offerUpdate(registration);
        });
      });
      registration.update().catch(() => {});
    })
    .catch(() => showToast('تعذر تفعيل وضع العمل دون إنترنت.'));
  const checkForWorkerUpdate = () => {
    if (document.visibilityState === 'visible' && navigator.onLine !== false) registrationRef?.update?.().catch(() => {});
  };
  window.addEventListener('online', checkForWorkerUpdate);
  document.addEventListener('visibilitychange', checkForWorkerUpdate);
}



function initArabicCopyCorrections() {
  if (window.HubaishArabicCopyCorrectionsReady || !document.body) return;
  window.HubaishArabicCopyCorrectionsReady = true;
  const corrections = [
    [/بحماية مالية/g, 'بحماية مائية'],
    [/أنظمة المالية/g, 'أنظمة الحماية'],
    [/بيانات كونية مشتقة/g, 'بيانات مكانية وإنسانية مشتقة'],
    [/بيانات كونية/g, 'بيانات مكانية وإنسانية مشتقة']
  ];
  const correctNode = node => {
    if (!node || node.nodeType !== Node.TEXT_NODE || !node.parentElement) return;
    if (node.parentElement.closest('script,style,textarea,input,select,[contenteditable="true"]')) return;
    const original = node.nodeValue || '';
    let corrected = original;
    corrections.forEach(([pattern, replacement]) => {
      corrected = corrected.replace(pattern, replacement);
    });
    if (corrected !== original) node.nodeValue = corrected;
  };
  const scan = root => {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) {
      correctNode(root);
      return;
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) correctNode(node);
  };
  scan(document.body);
  const observer = new MutationObserver(records => {
    records.forEach(record => {
      if (record.type === 'characterData') correctNode(record.target);
      record.addedNodes?.forEach(scan);
    });
  });
  observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  window.HubaishArabicCopyObserver = observer;
}

function initGlobalBrokenImageFallback() {
  if (window.HubaishBrokenImageFallbackReady) return;
  window.HubaishBrokenImageFallbackReady = true;
  document.addEventListener('error', event => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || image.dataset.fallbackApplied === 'true') return;
    image.dataset.fallbackApplied = 'true';
    image.hidden = true;
    const parent = image.parentElement;
    const container = image.closest('figure,article,.item-card,.person-card,.reference-card,.knowledge-card,.story-card,.gallery-card') || (parent?.tagName === 'PICTURE' ? parent.parentElement : parent);
    if (!container || container.querySelector(':scope > .hubaish-image-fallback')) return;
    const fallback = document.createElement('span');
    fallback.className = 'hubaish-image-fallback';
    fallback.setAttribute('role', 'img');
    fallback.setAttribute('aria-label', 'الصورة غير متاحة');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 96 76');
    svg.setAttribute('aria-hidden', 'true');
    const arch = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    arch.setAttribute('d', 'M12 66V35a36 36 0 0 1 72 0v31M22 66V36a26 26 0 0 1 52 0v30');
    arch.setAttribute('fill', 'none');
    arch.setAttribute('stroke', 'currentColor');
    arch.setAttribute('stroke-width', '3');
    arch.setAttribute('stroke-linecap', 'round');
    const mountain = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    mountain.setAttribute('d', 'M8 63 31 43l12 10 18-21 27 31');
    mountain.setAttribute('fill', 'none');
    mountain.setAttribute('stroke', 'currentColor');
    mountain.setAttribute('stroke-width', '2');
    mountain.setAttribute('stroke-linecap', 'round');
    mountain.setAttribute('stroke-linejoin', 'round');
    svg.append(arch, mountain);
    fallback.append(svg);
    container.append(fallback);
  }, true);
}

function init() {
  initGlobalBrokenImageFallback();
  initArabicCopyCorrections();
  state = normalizeState(state);
  initFloatingAssistant();
  const emblem=document.querySelector('.brand-emblem'),brandMark=emblem?.querySelector('.brand-mark'),fallback=emblem?.querySelector('.brand-mark-fallback');
  const showFallback=()=>{brandMark?.classList.add('hidden');fallback?.classList.remove('hidden')};
  if(brandMark&&fallback){brandMark.addEventListener('error',showFallback,{once:true});if(brandMark.complete&&brandMark.naturalWidth===0)showFallback();}
  state.tab = 'home';
  let baselinePlaces = [];
  let baselineHistory = [];
  let baselinePlaceIds = new Set();
  let baselineHistoryIds = new Set();
  window.HubaishRuntime = {
    get places(){ return state.places; }, get history(){ return state.history; },
    renderAll: renderAll,
    applyCloudData(data) {
      const incoming = data || {};
      const mergeById = (base, additions) => {
        const merged = new Map((base || []).map(item => [String(item.id || ''), item]));
        for (const item of additions || []) {
          if (!item || !item.id) continue;
          merged.set(String(item.id), item);
        }
        return [...merged.values()];
      };
      const localPlaces = state.places.filter(item =>
        !baselinePlaceIds.has(String(item.id || '')) &&
        !String(item.id || '').startsWith('cms-landmark-'));
      const localHistory = state.history.filter(item =>
        !baselineHistoryIds.has(String(item.id || '')) &&
        !String(item.id || '').startsWith('cms-history_event-'));
      state.places = mergeById([...baselinePlaces.map(item => ({...item})), ...localPlaces], incoming.landmarks || []);
      state.history = mergeById([...baselineHistory.map(item => ({...item})), ...localHistory], incoming.history || []);
      state.socials = state.socials.filter(item => !item.cloudId).concat((incoming.links || []).filter(item => item?.url && item?.name));
    }
  };
  applyTheme(state.theme);
  applyLang(state.lang);
  if(window.HubaishCatalog?.seed?.(state))saveState();
  baselinePlaces = state.places.map(item => ({...item}));
  baselineHistory = state.history.map(item => ({...item}));
  baselinePlaceIds = new Set(baselinePlaces.map(item => String(item.id || '')));
  baselineHistoryIds = new Set(baselineHistory.map(item => String(item.id || '')));
  const bootReport = {
    landmarks: state.places.length, history: state.history.length,
    subDistricts: window.HubaishFeatures?.getUzal?.().length || UZAL_22.length,
    people: window.HubaishCatalog?.people?.length || 0,
    references: window.HubaishCatalog?.refs?.length || 0,
    quiz: window.HubaishCatalog?.quiz?.length || 0
  };
  window.HubaishRuntime.bootReport = bootReport;
  if (bootReport.landmarks < 13 || bootReport.history < 7 || bootReport.subDistricts < 22 || bootReport.people < 4 || bootReport.references < 1 || bootReport.quiz < 10) console.error('[Hubaish] Core catalog incomplete at boot:', bootReport);
  else console.info('[Hubaish] Boot check passed:', bootReport);
  window.HubaishCloud?.applyCached?.();
  initFiveTabArchitecture();
  initMoreSmartTabs();
  window.HubaishMarket?.init?.();
  initCmsTranslationDisclosure();
  bindEvents();
  renderAll();
  renderRadar();
  updatePrayerUI();
  initCustomSelects();
  switchTab('home');
  window.HubaishCloud?.start?.();
  window.setInterval(updatePrayerUI, 1000);
  bindServiceWorkerUpdates();
  window.HubaishRuntime.initialized = true;
  window.dispatchEvent(new CustomEvent('hubaish:app-ready'));
}


function localizeHomeStaticContent() {
  const t = I18N[state.lang] || I18N.AR;
  const NAV_LABELS = {
    AR: {home:'الرئيسية',heritage:'التراث والعزل',market:'سوق حبيش',services:'الخدمات والوظائف',more:'المزيد'},
    EN: {home:'Home',heritage:'Heritage & Districts',market:'Hubaish Market',services:'Services & Jobs',more:'More'},
    TR: {home:'Ana Sayfa',heritage:'Miras ve Bölgeler',market:'Hubaish Pazarı',services:'Hizmetler ve İşler',more:'Daha Fazla'},
    FR: {home:'Accueil',heritage:'Patrimoine et sous-districts',market:'Marché de Hubaish',services:'Services et emplois',more:'Plus'}
  };
  const labels = NAV_LABELS[state.lang] || NAV_LABELS.AR;
  document.querySelectorAll('.nav-btn[data-tab]').forEach(button => {
    const label = labels[button.dataset.tab];
    const text = button.querySelector('span');
    if (label && text) text.textContent = label;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(node => {
    const key = node.dataset.i18nPlaceholder;
    if (t[key]) node.setAttribute('placeholder', t[key]);
  });
  const note = document.getElementById('dataSourceNote');
  if (note) {
    const notes = {
      AR: 'المساحة الإدارية 228 كم² وفق المركز الوطني للمعلومات ومنصة الحكم المحلي/OCHA. السكان: 105,998 في تعداد 2004؛ وتقدير HNRP/OCHA لعام 2025 هو 162,023 ويشمل المقيمين والنازحين. لا تجمع الرقمين ولا تعرض تقدير 2025 كتعداد. سوق حبيش الأسبوعي يوم الجمعة بحسب الجدول المنشور، مع ضرورة التأكيد محلياً.',
      EN: 'Administrative area: 228 km², reported by the National Information Centre and OCHA/local governance. Population: 105,998 in the 2004 census; the 2025 HNRP/OCHA estimate is 162,023 and includes residents and IDPs. Keep the two years and methods separate. Friday is listed for Hubaish weekly market; confirm locally.',
      TR: 'İdari alan 228 km². Nüfus: 2004 sayımında 105.998; 2025 HNRP/OCHA tahmini 162.023 olup yerleşikleri ve ülke içinde yerinden edilmiş kişileri kapsar. İki veri ayrı tutulur. Haftalık Hubaish pazarı için Cuma belirtilir; yerelden doğrulayın.',
      FR: 'Superficie administrative : 228 km². Population : 105 998 au recensement de 2004; estimation HNRP/OCHA 2025 : 162 023, résidents et déplacés internes compris. Les deux chiffres restent séparés. Le vendredi est indiqué pour le marché hebdomadaire; confirmez localement.'
    };
    note.textContent = notes[state.lang] || notes.AR;
  }

  const geoAdmin = document.getElementById('geoAdminContext');
  if (geoAdmin) geoAdmin.textContent = ({
    AR: 'المساحة 228 كم² وفق المركز الوطني للمعلومات وOCHA/الحكم المحلي. تعداد 2004: 105,998 نسمة. تقدير 2025: 162,023 ويشمل السكان المقيمين والنازحين داخلياً. سوق حبيش الأسبوعي يوم الجمعة بحسب الجدول المنشور؛ أكد الموعد محلياً قبل الزيارة.',
    EN: 'Area: 228 km² (National Information Centre and OCHA/local governance). 2004 census: 105,998. 2025 estimate: 162,023, including residents and IDPs. Friday is listed for the weekly Hubaish market; confirm locally before visiting.',
    TR: 'Alan: 228 km² (Ulusal Bilgi Merkezi ve OCHA/yerel yönetim). 2004 sayımı: 105.998. 2025 tahmini: yerleşikler ve ülke içinde yerinden edilmiş kişiler dahil 162.023. Haftalık pazar için Cuma belirtilir; ziyaret öncesi yerelden doğrulayın.',
    FR: 'Superficie : 228 km² (Centre national d’information et OCHA/administration locale). Recensement 2004 : 105 998. Estimation 2025 : 162 023, résidents et déplacés internes compris. Le vendredi est indiqué pour le marché hebdomadaire; confirmez localement avant la visite.'
  })[state.lang] || '';
  const geoTribal = document.getElementById('geoTribalContext');
  if (geoTribal) geoTribal.textContent = ({
    AR: 'تورد المراجع النسبية بطوناً من همدان وخولان العالية، منها آل راجح وبنو الصوفي وآل أبي حليقة وبنو السعيدي، بوصفها سياقاً تاريخياً نسبياً لا تعداداً قبلياً معاصراً. ويجب التمييز بين حبيش إب ومخلاف الحبيشية في سياق دمت/رداع و«ذو حبيش» في سفيان وسحار. فرضيات الاسم السبئية أو المعينية أو الحميرية قراءات بحثية غير محسومة.',
    EN: 'Genealogical references associate branches of Hamdan and Upper Khawlan with this historical context, including Al Rajih, Bani al-Sufi, Al Abi Hulayqa and Bani al-Saidi. This is historical lineage context, not a present-day tribal census. Distinguish Hubaish in Ibb from al-Hubayshiyya in the Dhamt/Rada’a context and Dhu Hubaish in Sufyan/Sahar. Sabaean, Minaean and Himyarite name-origin proposals remain research hypotheses.',
    TR: 'Nesep kaynakları Hamdan ve Yukarı Khawlan kollarını tarihî bağlamda anar; bu bilgi güncel nüfus sayımı değildir. İbb’deki Hubaish, Dhamt/Rada’a bağlamındaki al-Hubayshiyya ve Sufyan/Sahar’daki Dhu Hubaish birbirinden ayrılmalıdır. Sebeî, Mainî ve Himyerî köken önerileri araştırma varsayımlarıdır.',
    FR: 'Les références généalogiques relient certaines branches de Hamdan et de Khawlan supérieure à ce contexte historique; il ne s’agit pas d’un recensement tribal actuel. Distinguer Hubaish à Ibb, al-Hubayshiyya dans le contexte Dhamt/Rada’a et Dhu Hubaish à Sufyan/Sahar. Les hypothèses d’origine sabéenne, minéenne ou himyarite restent des pistes de recherche.'
  })[state.lang] || '';

  refreshMoreTabLabels();
}
function initMoreSmartTabs() {
  const view=document.getElementById('view-more');
  if(!view||view.dataset.smartTabsReady==='true')return;
  const header=view.querySelector(':scope > .section-header');if(!header)return;
  const tabs=document.createElement('div');tabs.className='more-tabs-nav';tabs.setAttribute('role','navigation');
  tabs.setAttribute('aria-label',(I18N[state.lang]||I18N.AR).moreSections);
  const panels=document.createElement('div');panels.className='more-tabs-panels';
  const defs=[['assistant','moreAssistant'],['explore','moreExplore'],['gallery','moreGallery'],['contribute','moreContribute'],['settings','moreSettings'],['offline','moreOffline'],['admin','moreAdmin']];
  const rowIcons={assistant:'M12 3a9 9 0 1 0 9 9 9 9 0 0 0-9-9Zm-3 7h6m-6 4h4m-1 8v-4',explore:'M4 19 9 5l6 14 5-14M3 21h18',gallery:'M3 5h18v14H3zM7 15l3-3 2 2 3-4 3 5M8 9h.01',contribute:'M12 5v14m-7-7h14M5 5h14v14H5z',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm0-5v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4',offline:'M3 8a14 14 0 0 1 18 0M6 11a9 9 0 0 1 12 0m-9 3a4 4 0 0 1 6 0m-3 4h.01',admin:'M12 3 4 7v5c0 5 3.5 8 8 9 4.5-1 8-4 8-9V7l-8-4Zm-3 9 2 2 4-4'};
  const buttonsByKey=new Map();
  defs.forEach((def)=>{
    const button=document.createElement('button');button.type='button';button.className='more-tab-button';
    button.dataset.moreTab=def[0];button.dataset.i18n=def[1];button.setAttribute('aria-current','false');button.setAttribute('aria-controls','more-panel-'+def[0]);
    const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 24 24');icon.setAttribute('aria-hidden','true');icon.classList.add('more-row-icon');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',rowIcons[def[0]]);icon.append(path);
    const label=document.createElement('span');label.className='more-tab-label';label.dataset.moreLabel='true';
    const itemDescription=document.createElement('small');itemDescription.className='more-tab-description';itemDescription.dataset.moreDescription='true';
    const copy=document.createElement('span');copy.className='more-tab-copy';copy.append(label,itemDescription);
    const arrow=document.createElement('span');arrow.className='more-row-arrow';arrow.setAttribute('aria-hidden','true');arrow.textContent='‹';
    button.append(icon,copy,arrow);
    button.addEventListener('click',()=>switchMoreTab(def[0],{scroll:true}));buttonsByKey.set(def[0],button);
    const panel=document.createElement('div');panel.className='more-tab-panel';
    panel.dataset.morePanel=def[0];panel.id='more-panel-'+def[0];panel.setAttribute('role','region');panel.setAttribute('aria-labelledby','more-tab-'+def[0]);panel.hidden=true;
    const pageHead=document.createElement('header');pageHead.className='more-page-head';
    const back=document.createElement('button');back.type='button';back.className='more-page-back';back.dataset.moreBack='true';back.textContent='← رجوع';
    const pageTitle=document.createElement('h2');pageTitle.className='more-page-title';pageTitle.dataset.morePageTitle=def[0];
    pageHead.append(back,pageTitle);panel.append(pageHead);back.addEventListener('click',()=>window.HubaishUXMoreBack?.());panels.append(panel);
    button.id='more-tab-'+def[0];
  });
  const groupDefs=[
    {id:'guide',items:['assistant','explore','gallery']},
    {id:'community',items:['contribute']},
    {id:'app',items:['settings','offline','admin']}
  ];
  groupDefs.forEach(groupDef=>{
    const group=document.createElement('section');group.className='more-nav-group';group.dataset.moreGroup=groupDef.id;
    const heading=document.createElement('h3');heading.className='more-nav-group-title';heading.dataset.moreGroupTitle=groupDef.id;
    const description=document.createElement('p');description.className='more-nav-group-description';description.dataset.moreGroupDescription=groupDef.id;
    const entries=document.createElement('div');entries.className='more-nav-group-entries';
    groupDef.items.forEach(key=>{const button=buttonsByKey.get(key);if(button)entries.append(button)});
    group.append(heading,description,entries);tabs.append(group);
  });
  const progressEntry=document.createElement('button');progressEntry.type='button';progressEntry.className='more-progress-entry';
  progressEntry.setAttribute('aria-label','تقدّمك في الاستكشاف');
  const progressCopy=document.createElement('span');progressCopy.className='more-progress-copy';
  const progressHeading=document.createElement('strong');progressHeading.dataset.moreProgressHeading='true';progressHeading.textContent='تقدّمك في الاستكشاف';
  const progressMeta=document.createElement('small');progressMeta.dataset.explorerProgressMeta='true';progressMeta.className='more-progress-meta';
  const progressValue=document.createElement('strong');progressValue.dataset.explorerProgressText='true';progressValue.className='more-progress-value';progressValue.textContent='0%';
  const progressMeter=document.createElement('progress');progressMeter.dataset.explorerProgressMeter='true';progressMeter.className='more-progress-meter';progressMeter.max=100;
  progressCopy.append(progressHeading,progressMeta,progressMeter);progressEntry.append(progressCopy,progressValue);
  progressEntry.addEventListener('click',()=>switchMoreTab('explore',{scroll:true}));
  header.after(progressEntry,tabs,panels);
  const pane=key=>panels.querySelector('[data-more-panel="'+key+'"]');
  const move=(selector,target,closestSelector)=>{
    const node=view.querySelector(selector);if(!node)return null;
    const card=closestSelector?node.closest(closestSelector):node;
    if(card&&card.parentElement)target.append(card);
    return card;
  };
  move('#explorerTitle',pane('explore'),'article');
  move('#quizSectionTitle',pane('explore'),'article');
  move('#flagshipOverviewTitle',pane('explore'),'section');
  move('.related-region-panel',pane('explore'));
  move('#hubaishGallery',pane('gallery'));
  move('.smart-tool-grid',pane('explore'));
  move('#assistantMoreTitle',pane('assistant'),'article');
  move('.community-links-accordion',pane('contribute'));
  move('#peopleList',pane('explore'),'article');
  move('#heritageKnowledgePanel',pane('explore'));
  const collapseKnowledgeSection=(selector,label)=>{
    const sourceNode=view.querySelector(selector);
    const section=sourceNode?.closest('.knowledge-section');
    if(!section||section.dataset.moreAccordion==='true')return;
    const details=document.createElement('details');
    details.className='knowledge-section more-knowledge-accordion';
    details.dataset.moreAccordion='true';
    const summary=document.createElement('summary');summary.textContent=label;
    const content=document.createElement('div');content.className='more-knowledge-accordion-content';
    [...section.childNodes].forEach(node=>content.append(node));
    details.append(summary,content);section.replaceWith(details);
  };
  collapseKnowledgeSection('#knowledgeLandmarksList','المعالم والحصون');
  collapseKnowledgeSection('#knowledgePeopleList','الأعلام والشخصيات');
  collapseKnowledgeSection('#knowledgeFamiliesList','دليل الأسر');
  collapseKnowledgeSection('#knowledgeHonorRoll','لوحة الشرف');
  collapseKnowledgeSection('#knowledgeArchiveList','الأرشيف الوثائقي');
  move('.sources-more-shortcut',pane('explore'));
  move('#referenceList',pane('explore'),'article');
  move('.community-links-note',pane('contribute'));
  move('#socialLinksList',pane('contribute'),'article');
  const contributeCard=move('#contributionSectionTitle',pane('contribute'),'article');
  if(contributeCard)contributeCard.classList.add('community-contribute-panel');
  const initiatives=document.createElement('section');initiatives.className='item-card hub-panel community-initiatives';
  initiatives.setAttribute('aria-labelledby','communityInitiativesTitle');
  const initiativesTitle=document.createElement('h3');initiativesTitle.id='communityInitiativesTitle';initiativesTitle.className='item-title';initiativesTitle.textContent='مبادرات المجتمع المعتمدة';
  const initiativesList=document.createElement('div');initiativesList.id='knowledgeInitiativesList';
  const suggestInitiative=document.createElement('button');suggestInitiative.type='button';
  suggestInitiative.className='btn-secondary community-initiative-suggest';
  suggestInitiative.textContent='اقترح مبادرة';
  suggestInitiative.hidden=true;
  suggestInitiative.addEventListener('click',()=>document.querySelector('[data-contribution-open="initiative"]')?.click());
  initiatives.append(initiativesTitle,initiativesList,suggestInitiative);pane('contribute').append(initiatives);
  const syncInitiativeEmptyState=()=>{
    const empty=initiativesList.querySelector('.knowledge-empty');
    if(empty){if(empty.textContent!=='لا توجد مبادرات معتمدة حالياً.')empty.textContent='لا توجد مبادرات معتمدة حالياً.';empty.setAttribute('role','status');}
    suggestInitiative.hidden=!empty;
  };
  new MutationObserver(syncInitiativeEmptyState).observe(initiativesList,{childList:true,subtree:true});
  syncInitiativeEmptyState();
  const legacyForms=[...view.querySelectorAll(':scope > .knowledge-submission-panel')];
  if(legacyForms.length){
    const details=document.createElement('details');details.className='more-legacy-forms';
    const summary=document.createElement('summary');summary.textContent='نماذج إضافية للكتب والسير والوثائق والإعلانات';
    const body=document.createElement('div');body.className='more-legacy-forms-body';
    details.append(summary,body);legacyForms.forEach(form=>body.append(form));pane('contribute').append(details);
  }
  const settingsProfile=document.createElement('section');
  settingsProfile.className='item-card hub-panel more-account-profile';
  settingsProfile.id='moreAccountProfile';
  const profileAvatar=document.createElement('div');profileAvatar.className='more-account-avatar';profileAvatar.setAttribute('aria-hidden','true');profileAvatar.textContent='هـ';
  const profileCopy=document.createElement('div');profileCopy.className='more-account-copy';
  const profileLabel=document.createElement('span');profileLabel.className='small muted';profileLabel.textContent='حسابي';
  const profileName=document.createElement('strong');profileName.dataset.accountName='true';profileName.textContent='تتصفح كزائر';
  const profileEmail=document.createElement('small');profileEmail.dataset.accountEmail='true';profileEmail.textContent='يمكنك تسجيل الدخول لمزامنة حسابك.';
  const profileRole=document.createElement('span');profileRole.className='more-account-role';profileRole.dataset.accountRole='true';profileRole.textContent='زائر';
  profileCopy.append(profileLabel,profileName,profileEmail,profileRole);
  const profileAction=document.createElement('button');profileAction.type='button';profileAction.className='btn-secondary';profileAction.dataset.accountOpen='true';profileAction.textContent='إدارة الحساب';
  const settingsActions=document.createElement('div');settingsActions.className='more-settings-actions';
  const languageAction=document.createElement('button');languageAction.type='button';languageAction.className='btn-secondary';languageAction.dataset.settingsLanguage='true';languageAction.textContent='اللغة';
  languageAction.addEventListener('click',()=>document.getElementById('languagePickerButton')?.click());
  const appearanceAction=document.createElement('button');appearanceAction.type='button';appearanceAction.className='btn-secondary';appearanceAction.dataset.settingsAppearance='true';appearanceAction.textContent='المظهر';
  appearanceAction.addEventListener('click',()=>document.getElementById('themeToggleBtn')?.click());
  settingsActions.append(languageAction,appearanceAction);
  settingsProfile.append(profileAvatar,profileCopy,profileAction,settingsActions);
  const updateAccountProfile=()=>{
    const user=window.HubaishAccount?.getCurrentUser?.();
    const isEnglish=state.lang==='EN';
    const name=settingsProfile.querySelector('[data-account-name]');
    const email=settingsProfile.querySelector('[data-account-email]');
    const role=settingsProfile.querySelector('[data-account-role]');
    const avatar=settingsProfile.querySelector('.more-account-avatar');
    const action=settingsProfile.querySelector('[data-account-open]');
    const labels=isEnglish
      ? {account:'My account',guest:'Browsing as a guest',guestCopy:'Sign in to access your profile and sync your favourites.',guestRole:'Guest',manage:'Manage account',details:'Account information',signIn:'Sign in',language:'Language',appearance:'Appearance',verified:'Verified email',emailAccount:'Email account'}
      : {account:'حسابي',guest:'تتصفح كزائر',guestCopy:'سجّل الدخول للوصول إلى ملفك ومزامنة المفضلة.',guestRole:'زائر',manage:'إدارة الحساب',details:'معلومات الحساب',signIn:'تسجيل الدخول',language:'اللغة',appearance:'المظهر',verified:'بريد موثّق',emailAccount:'حساب بريد'};
    profileLabel.textContent=labels.account;
    profileAction.textContent=labels.manage;
    languageAction.textContent=labels.language;
    appearanceAction.textContent=labels.appearance;
    if(name){name.textContent=user?.displayName||labels.guest;name.dir='auto';}
    if(email){email.textContent=user?.email||labels.guestCopy;email.dir='auto';}
    const roles=isEnglish
      ? {super_admin:'Administrator',editor:'Editor',seller:'Seller',buyer:'Buyer'}
      : {super_admin:'مشرف عام',editor:'محرر',seller:'تاجر',buyer:'مشتري'};
    const fallbackRole=user?.role||labels.guestRole;
    if(role)role.textContent=user?.role
      ? (roles[user.role]||fallbackRole)+(user.emailVerified?' · '+labels.verified:' · '+labels.emailAccount)
      : labels.guestRole;
    if(avatar)avatar.textContent=(user?.displayName||(isEnglish?'H':'هـ')).trim().slice(0,1).toUpperCase();
    if(action)action.textContent=user?labels.details:labels.signIn;
  };
  settingsProfile.querySelector('[data-account-open]')?.addEventListener('click',()=>window.HubaishAccount?.open?.());
  document.addEventListener('hubaish:account-change',updateAccountProfile);
  window.addEventListener('hubaish:languagechange',updateAccountProfile);
  pane('settings').prepend(settingsProfile);
  updateAccountProfile();

  panels.addEventListener('toggle',event=>{
    const details=event.target;if(!details.matches?.('details')||!details.open||!details.closest('.more-tab-panel'))return;
    if(details.querySelector(':scope > [data-more-details-close]'))return;
    const close=document.createElement('button');close.type='button';close.className='more-details-close';close.dataset.moreDetailsClose='true';
    close.textContent=({AR:'إغلاق ✕',EN:'Close ✕',TR:'Kapat ✕',FR:'Fermer ✕'})[state.lang]||'إغلاق ✕';
    close.addEventListener('click',()=>{details.open=false});details.insertBefore(close,details.children[1]||null);
  },true);

  const footer=document.querySelector('.site-footer');
  if(footer)pane('settings').append(footer);

  const quickContributions=document.createElement('section');
  quickContributions.className='more-contribution-quick-actions item-card hub-panel';
  const quickHead=document.createElement('div');quickHead.className='more-contribution-quick-head';
  const quickTitle=document.createElement('h3');quickTitle.className='item-title';quickTitle.textContent='أضف مساهمة';
  const quickSub=document.createElement('p');quickSub.className='small muted';quickSub.textContent='اختر نوع المشاركة، وسنفتح النموذج المطلوب مباشرة.';
  quickHead.append(quickTitle,quickSub);quickContributions.append(quickHead);
  const quickGrid=document.createElement('div');quickGrid.className='more-contribution-quick-grid';
  const legacyOpen=id=>{
    const target=document.getElementById(id);
    const details=target?.closest('details.more-legacy-forms');
    if(details)details.open=true;
    const section=target?.closest('.more-knowledge-accordion');
    if(section)section.open=true;
    target?.scrollIntoView({behavior:'smooth',block:'center'});
    target?.querySelector('input,textarea,select,button')?.focus({preventScroll:true});
  };
  const quickDefs=[
    ['صورة أو فيديو','إرسال وسائط للمعرض','photo'],
    ['كتاب أو بحث','إضافة كتاب أو مرجع','book'],
    ['سيرة أو أسرة','إضافة سيرة أو تعريف','family'],
    ['وثيقة أو مخطوط','إيداع وثيقة تاريخية','archive'],
    ['إعلان أو محل','إضافة إعلان للسوق','market']
  ];
  quickDefs.forEach(([title,description,key])=>{
    const button=document.createElement('button');button.type='button';button.className='more-contribution-quick-item';
    const strong=document.createElement('strong');strong.textContent=title;
    const small=document.createElement('small');small.textContent=description;
    button.append(strong,small);
    button.addEventListener('click',()=>{
      if(key==='photo'){document.querySelector('[data-contribution-open="photo"]')?.click();return}
      if(key==='book'){legacyOpen('authorSubmissionForm');return}
      if(key==='family'){legacyOpen('familyCvForm');return}
      if(key==='archive'){legacyOpen('archiveSubmissionForm');return}
      if(key==='market'){
        document.querySelector('.nav-btn[data-tab="market"]')?.click();
        window.setTimeout(()=>{
          const drawerTrigger=document.getElementById('uxOpenMarketForm')||document.getElementById('marketAddButton');
          drawerTrigger?.click();
          window.setTimeout(()=>window.HubaishMarket?.openSubmissionForm?.(),90);
        },140);
      }
    });
    quickGrid.append(button);
  });
  quickContributions.append(quickGrid);
  pane('contribute').prepend(quickContributions);

  const favorites=document.createElement('article');favorites.className='item-card hub-panel more-favorites-card';
  const favTitle=document.createElement('h3');favTitle.className='item-title';favTitle.dataset.i18n='moreFavorites';
  const favButton=document.createElement('button');favButton.type='button';favButton.className='btn-primary';favButton.dataset.openFavorites='true';
  favButton.addEventListener('click',()=>document.getElementById('favOpenBtn')?.click());
  favorites.append(favTitle,favButton);pane('contribute').append(favorites);
  move('.hudhud-welcome-audio-card',pane('settings'));move('.hudhud-guide-controls',pane('settings'));move('.reading-settings',pane('settings'));move('.privacy-policy',pane('settings'));
  const contactCards=[...view.querySelectorAll('.hubaish-contact-card')];
  contactCards.slice(1).forEach(card=>card.remove());
  if(contactCards[0])pane('settings').append(contactCards[0]);
  move('#cloudAdminCard',pane('admin'));
  const titles={
    landmark:{AR:'إضافة معلم',EN:'Add a landmark',TR:'Yer ekle',FR:'Ajouter un lieu'},
    figure:{AR:'إضافة شخصية',EN:'Add a person',TR:'Kişi ekle',FR:'Ajouter une personnalité'},
    photo:{AR:'إضافة صورة أو فيديو',EN:'Add a photo or video',TR:'Fotoğraf veya video ekle',FR:'Ajouter une photo ou vidéo'},
    initiative:{AR:'إضافة مبادرة',EN:'Add an initiative',TR:'Girişim ekle',FR:'Ajouter une initiative'}
  };
  document.addEventListener('click',event=>{
    const button=event.target instanceof Element?event.target.closest('[data-contribution-open]'):null;
    if(!button)return;
    const key=button.dataset.contributionOpen;
    if(!Object.prototype.hasOwnProperty.call(titles,key))return;
    document.querySelectorAll('[data-community-form]').forEach(form=>form.classList.toggle('hidden',form.dataset.communityForm!==key));
    const heading=document.getElementById('contributionModalTitle');
    if(heading)heading.textContent=titles[key]?.[state.lang]||titles[key]?.AR||'شارك بمعرفتك';
    openModal('contributionModal');
  });
  document.getElementById('contributionModalClose')?.addEventListener('click',()=>closeModal('contributionModal'));
  document.getElementById('contributionModal')?.addEventListener('click',event=>{if(event.target.id==='contributionModal')closeModal('contributionModal')});
  window.HubaishOpenPhotoContribution=()=>{
    document.querySelectorAll('[data-community-form]').forEach(form=>form.classList.toggle('hidden',form.dataset.communityForm!=='photo'));
    const heading=document.getElementById('contributionModalTitle');
    if(heading)heading.textContent=titles?.photo?.[state.lang]||titles?.photo?.AR||'إضافة صورة أو فيديو';
    openModal('contributionModal');
    return true;
  };
  const fixed=new Set([header,progressEntry,tabs,panels]);
  [...view.children].forEach(child=>{if(!fixed.has(child)&&!panels.contains(child))pane('gallery').append(child)});
  const moveOfflineStatus=()=>{
    const section=pane('gallery')?.querySelector('.hubaish-offline-section');
    const offlinePane=pane('offline');
    if(section&&offlinePane&&section.parentElement!==offlinePane)offlinePane.append(section);
    return !!section;
  };
  const syncMoreGalleryEmptyState=()=>{
    const gallery=document.getElementById('hubaishGallery');if(!gallery)return false;
    const count=gallery.querySelector('#heritageGalleryCount');
    const countWrap=gallery.querySelector('.heritage-gallery-count-wrap');
    if(!gallery.closest('#view-more')){if(countWrap)countWrap.hidden=false;gallery.classList.remove('is-empty');return true}
    if(countWrap)countWrap.hidden=!(Number(count?.textContent||0)>0);
    gallery.classList.toggle('is-empty',Number(count?.textContent||0)===0);
    return true;
  };
  if(!syncMoreGalleryEmptyState()){
    const galleryObserver=new MutationObserver(()=>{if(syncMoreGalleryEmptyState())galleryObserver.disconnect()});
    galleryObserver.observe(pane('gallery'),{childList:true,subtree:true});
  }
  new MutationObserver(syncMoreGalleryEmptyState).observe(pane('gallery'),{childList:true,subtree:true,characterData:true});
  if(!moveOfflineStatus()){
    const observer=new MutationObserver(()=>{if(moveOfflineStatus())observer.disconnect()});
    observer.observe(pane('gallery'),{childList:true,subtree:true});
  }
  view.dataset.smartTabsReady='true';refreshMoreTabLabels();showMoreMenu();
}
function switchMoreTab(key, options={}) {
  const view=document.getElementById('view-more');if(!view)return;
  const valid=['gallery','assistant','explore','contribute','admin','settings','offline'];if(!valid.includes(key))return;
  const wasOpen=view.dataset.morePageOpen===key;
  if(key==='gallery')sharedGalleryEntrySource='more';
  view.querySelectorAll('[data-more-tab]').forEach(button=>{
    const active=button.dataset.moreTab===key;button.classList.toggle('active',active);button.setAttribute('aria-current',active?'page':'false');button.setAttribute('aria-selected',String(active));
  });
  view.querySelectorAll('[data-more-panel]').forEach(panel=>{
    const active=panel.dataset.morePanel===key;
    panel.classList.toggle('active',active);panel.hidden=!active;panel.setAttribute('aria-hidden',String(!active));
  });
  view.dataset.activeMoreTab=key;view.dataset.morePageOpen=key;view.classList.add('more-page-open');
  const label=view.querySelector('[data-more-tab="'+key+'"] [data-more-label]')?.textContent||'';
  const english=String(document.documentElement.lang||'').toLowerCase().startsWith('en');
  view.querySelectorAll('[data-more-back]').forEach(button=>button.textContent=english?'← Back':'← رجوع');
  const pageTitle=view.querySelector('[data-more-page-title="'+key+'"]');if(pageTitle)pageTitle.textContent=label;
  if(!wasOpen&&options.push!==false)history.pushState({hubaishMore:key},'','#more-'+key);
  window.dispatchEvent(new CustomEvent('hubaish:more-tab-change',{detail:{tab:key}}));
  if(key==='admin')window.HubaishCloud?.refreshAdminConnection?.();
  if(options.scroll!==false)requestAnimationFrame(()=>{
    const target=view.querySelector('[data-more-panel="'+key+'"] .more-page-head');if(!target)return;
    const header=document.getElementById('appHeader');
    const offset=Math.max(52,header?.getBoundingClientRect().height||0)+10;
    window.scrollTo({top:Math.max(0,target.getBoundingClientRect().top+window.scrollY-offset),behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
  });
}
function showMoreMenu(){
  const view=document.getElementById('view-more');if(!view)return false;
  view.dataset.morePageOpen='';view.dataset.activeMoreTab='';view.classList.remove('more-page-open');
  view.querySelectorAll('[data-more-panel]').forEach(panel=>{panel.classList.remove('active');panel.hidden=true;panel.setAttribute('aria-hidden','true')});
  view.querySelectorAll('[data-more-tab]').forEach(button=>{button.classList.remove('active');button.setAttribute('aria-current','false');button.setAttribute('aria-selected','false')});
  if(location.hash.startsWith('#more-'))history.replaceState({},'',location.pathname+location.search);
  return true;
}
function backFromMorePage(){
  const view=document.getElementById('view-more');if(!view?.dataset.morePageOpen)return false;
  if(!view.classList.contains('active'))return false;
  const key=view.dataset.morePageOpen;view.dataset.morePageOpen='';view.classList.remove('more-page-open');
  if(key==='gallery'&&sharedGalleryEntrySource==='more')sharedGalleryEntrySource=null;
  const panel=view.querySelector('[data-more-panel="'+key+'"]');if(panel){panel.hidden=true;panel.classList.remove('active');panel.setAttribute('aria-hidden','true')}
  view.querySelectorAll('[data-more-tab]').forEach(button=>{button.classList.remove('active');button.setAttribute('aria-current','false');button.setAttribute('aria-selected','false')});
  if(location.hash.startsWith('#more-'))history.replaceState({},'',location.pathname+location.search);
  window.dispatchEvent(new CustomEvent('hubaish:more-tab-change',{detail:{tab:null}}));
  requestAnimationFrame(()=>window.scrollTo({top:0,behavior:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}));
  return true;
}
window.HubaishUXMoreBack=backFromMorePage;
window.HubaishGalleryEntrySource=()=>sharedGalleryEntrySource;
function refreshMoreTabLabels() {
  const t=I18N[state.lang]||I18N.AR;
  const labels={
    AR:{moreGallery:'المعرض والإعلام والفيديوهات',moreAssistant:'مساعد حبيش الذكي',moreExplore:'الاختبار والاستكشاف',moreContribute:'شارك بمعرفتك',moreAdmin:'بوابة المشرفين',moreSettings:'الإعدادات',moreOffline:'حالة البيانات المحلية'},
    EN:{moreGallery:'Gallery, Media & Videos',moreAssistant:'Hubaish Assistant',moreExplore:'Explore & Quiz',moreContribute:'Share your knowledge',moreAdmin:'Admin Portal',moreSettings:'Settings',moreOffline:'Local data status'},
    TR:{moreGallery:'Galeri, Medya ve Videolar',moreAssistant:'Hubaish Asistanı',moreExplore:'Keşif ve Test',moreContribute:'Bilginizi paylaşın',moreAdmin:'Yönetici Portalı',moreSettings:'Ayarlar',moreOffline:'Yerel veri durumu'},
    FR:{moreGallery:'Galerie, médias et vidéos',moreAssistant:'Assistant Hubaish',moreExplore:'Explorer et tester',moreContribute:'Partager votre savoir',moreAdmin:'Portail admin',moreSettings:'Paramètres',moreOffline:'État des données locales'}
  };
  const descriptions={
    AR:{gallery:'أرشيف الصور والفيديوهات والروابط الإعلامية',assistant:'اسأل عن حبيش ومرجعها المحلي',explore:'المعالم والاختبارات الجغرافية',contribute:'مساهمات الدليل وروابط المجتمع',admin:'أدوات المراجعة والإدارة',settings:'الحساب واللغة والمظهر والسياسات',offline:'حالة الاتصال والبيانات المحفوظة على الجهاز'},
    EN:{gallery:'Photo and video archive, media and community links',assistant:'Ask about Hubaish and local references',explore:'Landmarks and geography quizzes',contribute:'Guide contributions and community links',admin:'Review and administration tools',settings:'Account, language, theme and policies',offline:'Connection and data saved on this device'},
    TR:{gallery:'Fotoğraf ve video arşivi, medya ve topluluk bağlantıları',assistant:'Hubaish ve yerel kaynaklar hakkında sorun',explore:'Yerler ve coğrafya testleri',contribute:'Rehber katkıları ve topluluk bağlantıları',admin:'İnceleme ve yönetim araçları',settings:'Hesap, dil, tema ve politikalar',offline:'Bağlantı ve cihazda saklanan veriler'},
    FR:{gallery:'Archives photo et vidéo, médias et liens communautaires',assistant:'Questions sur Hubaish et ses références',explore:'Sites et quiz géographiques',contribute:'Contributions au guide et liens communautaires',admin:'Outils de modération et de gestion',settings:'Compte, langue, thème et politiques',offline:'Connexion et données enregistrées sur cet appareil'}
  };
  const groups={
    AR:{guide:['الدليل والاستكشاف','المساعد، الاختبار، ومعرض الصور والإعلام والفيديوهات.'],community:['المجتمع والمشاركة','المعرفة والمساهمات والروابط المجتمعية.'],app:['التطبيق والإدارة','الإعدادات والبيانات المحلية وبوابة المشرفين.']},
    EN:{guide:['Guide & exploration','Assistant, quiz, and gallery and media.'],community:['Community & participation','Knowledge, contributions, and community links.'],app:['App & administration','Settings, local data, and administrator portal.']},
    TR:{guide:['Rehber ve keşif','Asistan, test ve medya galerisi.'],community:['Topluluk ve katılım','Bilgi, katkılar ve topluluk bağlantıları.'],app:['Uygulama ve yönetim','Ayarlar, yerel veriler ve yönetici portalı.']},
    FR:{guide:['Guide et exploration','Assistant, quiz, galerie et médias.'],community:['Communauté et participation','Savoirs, contributions et liens communautaires.'],app:['Application et administration','Paramètres, données locales et portail admin.']}
  };
  const language=labels[state.lang]?state.lang:'AR';
  document.querySelectorAll('[data-more-tab]').forEach(button=>{
    const key=button.dataset.i18n,label=labels[language]?.[key]||t[key];
    const labelNode=button.querySelector('[data-more-label]');if(labelNode&&label)labelNode.textContent=label;
    const description=button.querySelector('[data-more-description]');
    if(description)description.textContent=descriptions[language]?.[button.dataset.moreTab]||'';
  });
  document.querySelectorAll('[data-more-group]').forEach(group=>{
    const copy=groups[language]?.[group.dataset.moreGroup];if(!copy)return;
    const heading=group.querySelector('[data-more-group-title]');
    const description=group.querySelector('[data-more-group-description]');
    if(heading)heading.textContent=copy[0];if(description)description.textContent=copy[1];
  });
  const progressHead=document.querySelector('[data-more-progress-heading]');
  if(progressHead){progressHead.textContent=({AR:'تقدّمك في الاستكشاف',EN:'Your exploration progress',TR:'Keşif ilerlemeniz',FR:'Votre progression d’exploration'})[language];progressHead.closest('.more-progress-entry')?.setAttribute('aria-label',progressHead.textContent)}
  document.querySelectorAll('[data-more-back]').forEach(button=>button.textContent=({AR:'← رجوع',EN:'← Back',TR:'← Geri',FR:'← Retour'})[language]);
  document.querySelectorAll('[data-more-page-title]').forEach(title=>{const key=title.dataset.morePageTitle;const labelKey={gallery:'moreGallery',assistant:'moreAssistant',explore:'moreExplore',contribute:'moreContribute',admin:'moreAdmin',settings:'moreSettings',offline:'moreOffline'}[key];title.textContent=labels[language]?.[labelKey]||''});
  document.querySelectorAll('[data-more-details-close]').forEach(button=>button.textContent=({AR:'إغلاق ✕',EN:'Close ✕',TR:'Kapat ✕',FR:'Fermer ✕'})[language]);
  const moreSubtitle=document.querySelector('#view-more > .section-header .section-sub');
  if(moreSubtitle)moreSubtitle.textContent=({AR:'مجتمع حبيش، الأعلام، المراجع، الاختبار والمساهمات',EN:'Hubaish community, heritage, references, exploration and contributions',TR:'Hubaish topluluğu, miras, kaynaklar, keşif ve katkılar',FR:'Communauté de Hubaish, patrimoine, références, exploration et contributions'})[language];
  const adminLabels={
    AR:{content:'المحتوى',media:'الوسائط',community:'المجتمع',admins:'المشرفون'},
    EN:{content:'Content',media:'Media',community:'Community',admins:'Administrators'},
    TR:{content:'İçerik',media:'Medya',community:'Topluluk',admins:'Yöneticiler'},
    FR:{content:'Contenu',media:'Médias',community:'Communauté',admins:'Administrateurs'}
  };
  document.querySelectorAll('[data-admin-tab]').forEach(button=>{
    const label=button.querySelector('[data-admin-label]');
    const value=adminLabels[state.lang]?.[button.dataset.adminTab]||t[button.dataset.i18n]||button.dataset.adminTab;
    if(label)label.textContent=value;else button.textContent=value;
  });
  document.querySelectorAll('[data-open-favorites]').forEach(button=>button.textContent=t.moreFavorites||'Favorites');
  document.querySelectorAll('[data-settings-language]').forEach(button=>button.textContent=({AR:'اللغة',EN:'Language',TR:'Dil',FR:'Langue'})[language]);
  document.querySelectorAll('[data-settings-appearance]').forEach(button=>button.textContent=({AR:'المظهر',EN:'Appearance',TR:'Görünüm',FR:'Apparence'})[language]);
  document.querySelectorAll('.more-about-card button').forEach(button=>button.textContent=({AR:'فتح الملف الجغرافي',EN:'Open geographic profile',TR:'Coğrafi profili aç',FR:'Ouvrir le profil géographique'})[state.lang]||'فتح الملف الجغرافي');
  const headerLabels={
    AR:{theme:'تبديل المظهر',language:'اختر اللغة',favorites:'المحفوظات',updates:'إشعارات وتحديثات دليل حبيش'},
    EN:{theme:'Toggle appearance',language:'Choose language',favorites:'Saved items',updates:'Hubaish Guide updates'},
    TR:{theme:'Görünümü değiştir',language:'Dil seçin',favorites:'Kaydedilenler',updates:'Hubaish Rehber güncellemeleri'},
    FR:{theme:'Changer le thème',language:'Choisir la langue',favorites:'Éléments enregistrés',updates:'Mises à jour du guide Hubaish'}
  }[state.lang]||{theme:'تبديل المظهر',language:'اختر اللغة',favorites:'المحفوظات',updates:'إشعارات وتحديثات دليل حبيش'};
  [['themeToggleBtn','theme'],['languagePickerButton','language'],['favOpenBtn','favorites'],['updatesBell','updates']].forEach(([id,key])=>{
    const control=document.getElementById(id);if(control){control.setAttribute('aria-label',headerLabels[key]);control.title=headerLabels[key];}
  });
  syncAdminSubtabsVisibility();
}
function initAdminSubtabs() {
  const panel = document.getElementById('cloudAdminPanel');
  const superPanel = document.getElementById('cloudSuperAdminPanel');
  if (!panel || !superPanel || panel.dataset.smartTabsReady === 'true') return;
  const overview = panel.querySelector('.cloud-dashboard-overview');
  const editor = document.getElementById('cloudContentEditor');
  const manager = panel.querySelector('.cloud-manager-section');
  const note = superPanel.nextElementSibling?.tagName === 'P' ? superPanel.nextElementSibling : null;
  const quickStudio = document.getElementById('cloudQuickAddStudio');
  const photoReview = document.getElementById('cloudPhotoReviewPanel');
  const communityNodes = [
    document.getElementById('communitySubmissionReview'),
    document.getElementById('communityReportReview'),
    document.getElementById('communityAutoPublishedReview'),
    document.getElementById('communityBulletinAdmin')
  ].filter(Boolean);
  const host = document.createElement('div');
  host.className = 'cloud-admin-tabs';
  const nav = document.createElement('div');
  nav.className = 'admin-subtabs-nav';
  nav.setAttribute('role','tablist');
  const panes = document.createElement('div');
  panes.className = 'admin-subtabs-panels';
  const definitions = [
    ['content','adminTabEdit','✎',false],
    ['media','adminTabQuick','▣',false],
    ['community','adminTabRequests','◫',false],
    ['admins','adminTabUsers','♙',true]
  ];
  definitions.forEach((def,index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'admin-subtab-button';
    button.dataset.adminTab = def[0];
    button.dataset.i18n = def[1];
    button.setAttribute('role','tab');
    button.setAttribute('aria-selected',String(index===0));
    const icon=document.createElement('span');icon.className='admin-subtab-icon';icon.setAttribute('aria-hidden','true');icon.textContent=def[2];
    const label=document.createElement('span');label.dataset.adminLabel='true';
    button.append(icon,label);
    if (def[3]) button.dataset.adminRoleRequired = 'true';
    button.addEventListener('click',() => switchAdminTab(def[0]));
    nav.append(button);
    const paneNode = document.createElement('div');
    paneNode.className = 'admin-subtab-panel' + (index===0?' active':'');
    paneNode.dataset.adminPanel = def[0];
    paneNode.setAttribute('role','tabpanel');
    if (def[3]) paneNode.dataset.adminRoleRequired = 'true';
    panes.append(paneNode);
  });
  host.append(nav,panes);
  panel.append(host);
  const target = key => panes.querySelector('[data-admin-panel="'+key+'"]');
  if (editor) target('content').append(editor);
  if (overview) target('content').append(overview);
  if (manager) target('content').append(manager);
  if (note) target('content').append(note);
  if (quickStudio) target('media').append(quickStudio);
  if (photoReview) {
    photoReview.dataset.adminRoleRequired = 'true';
    target('media').append(photoReview);
  }
  communityNodes.forEach(node => target('community').append(node));
  target('admins').append(superPanel);
  panel.dataset.smartTabsReady = 'true';
  window.HubaishSyncAdminTabs = syncAdminSubtabsVisibility;
  switchAdminTab('content');
  syncAdminSubtabsVisibility();
}
function switchAdminTab(key) {
  const panel = document.getElementById('cloudAdminPanel');
  if (!panel) return;
  panel.querySelectorAll('[data-admin-tab]').forEach(button => {
    const active = button.dataset.adminTab === key;
    button.classList.toggle('active',active);
    button.setAttribute('aria-selected',String(active));
  });
  panel.querySelectorAll('[data-admin-panel]').forEach(pane => pane.classList.toggle('active',pane.dataset.adminPanel === key));
  panel.dataset.activeAdminTab = key;
}
function syncAdminSubtabsVisibility() {
  const superPanel = document.getElementById('cloudSuperAdminPanel');
  const isSuper = !!superPanel && !superPanel.classList.contains('hidden');
  const panel = document.getElementById('cloudAdminPanel');
  if (!panel) return;
  panel.querySelectorAll('[data-admin-role-required]').forEach(node => node.classList.toggle('hidden',!isSuper));
  const active = panel.dataset.activeAdminTab || 'content';
  if (!isSuper && active==='admins') switchAdminTab('content');
}
function initCmsTranslationDisclosure() {
  const form = document.getElementById('cloudContentForm');
  if (!form || form.dataset.localeDisclosureReady === 'true') return;
  const grid = form.querySelector('.cloud-fields-grid');
  if (!grid) return;
  const labels = [...grid.querySelectorAll(':scope > label')].filter(label => {
    const field = label.querySelector('input[id],textarea[id]');
    return field && /(En|Tr|Fr)$/.test(field.id);
  });
  if (!labels.length) return;
  const disclosure = document.createElement('details');
  disclosure.className = 'cloud-locale-disclosure';
  const summary = document.createElement('summary');
  summary.dataset.i18n = 'cloudLocaleSummary';
  disclosure.append(summary);
  labels.forEach(label => disclosure.append(label));
  grid.append(disclosure);
  form.dataset.localeDisclosureReady = 'true';
}
function initCustomSelects() {
  if (window.HubaishCustomSelectsReady || !document.body) return;
  window.HubaishCustomSelectsReady = true;
  const backdrop = document.createElement('div');
  backdrop.className = 'custom-select-backdrop';
  backdrop.hidden = true;
  const sheet = document.createElement('section');
  sheet.className = 'custom-select-sheet';
  sheet.setAttribute('role','dialog');
  sheet.setAttribute('aria-modal','true');
  sheet.setAttribute('aria-labelledby','customSelectTitle');
  const sheetHead = document.createElement('div');
  sheetHead.className = 'custom-select-sheet-head';
  const sheetTitleWrap = document.createElement('div');
  const eyebrow = document.createElement('span');
  eyebrow.className = 'custom-select-eyebrow';
  eyebrow.textContent = 'HUBAISH';
  const titleNode = document.createElement('h3');
  titleNode.id = 'customSelectTitle';
  titleNode.textContent = 'اختر خياراً';
  sheetTitleWrap.append(eyebrow,titleNode);
  const closeButtonNode = document.createElement('button');
  closeButtonNode.className = 'custom-select-close';
  closeButtonNode.type = 'button';
  closeButtonNode.setAttribute('aria-label','إغلاق');
  closeButtonNode.textContent = '×';
  sheetHead.append(sheetTitleWrap,closeButtonNode);
  const optionsNode = document.createElement('div');
  optionsNode.className = 'custom-select-options';
  optionsNode.setAttribute('role','listbox');
  sheet.append(sheetHead,optionsNode);
  backdrop.append(sheet);
  document.body.append(backdrop);
  const sheetTitle = backdrop.querySelector('#customSelectTitle');
  const optionsRoot = backdrop.querySelector('.custom-select-options');
  const closeButton = backdrop.querySelector('.custom-select-close');
  let activeSelect = null;
  let lastTrigger = null;
  const localizedOptions = {
    AR:{all:'الكل',place:'معلم أو موقع',history:'معلومة تاريخية',uzal:'عزلة أو قرية',correction:'تصحيح معلومة',person:'شخصية أو علم',landmark:'معلم',history_event:'محطة تاريخية',sub_district:'تعديل إحدى العزل الـ22',sub_district_update:'قرية أو موضع داخل عزلة',historical_figure:'شخصية أو علم',community_link:'رابط مجتمع',editor:'محرر',super_admin:'مشرف عام'},
    EN:{all:'All',place:'Landmark or place',history:'Historical information',uzal:'Sub-district or village',correction:'Correction',person:'Person or notable figure',landmark:'Landmark',history_event:'Historical event',sub_district:'Edit one of the 22 sub-districts',sub_district_update:'Village or place in a sub-district',historical_figure:'Historical figure',community_link:'Community link',editor:'Editor',super_admin:'Super administrator'},
    TR:{all:'Tümü',place:'Yer veya mekân',history:'Tarihî bilgi',uzal:'Bucak veya köy',correction:'Düzeltme',person:'Kişi veya önemli şahsiyet',landmark:'Yer',history_event:'Tarihî olay',sub_district:'22 bucaktan birini düzenle',sub_district_update:'Bucaktaki köy veya yer',historical_figure:'Tarihî şahsiyet',community_link:'Topluluk bağlantısı',editor:'Editör',super_admin:'Süper yönetici'},
    FR:{all:'Tous',place:'Monument ou lieu',history:'Information historique',uzal:'Sous-district ou village',correction:'Correction',person:'Personnalité',landmark:'Monument',history_event:'Événement historique',sub_district:'Modifier l’un des 22 sous-districts',sub_district_update:'Village ou lieu du sous-district',historical_figure:'Personnalité historique',community_link:'Lien communautaire',editor:'Éditeur',super_admin:'Super administrateur'}
  };
  const labels = {
    comparePlaceA:{AR:'المعلم الأول',EN:'First landmark',TR:'İlk yer',FR:'Premier lieu'},
    comparePlaceB:{AR:'المعلم الثاني',EN:'Second landmark',TR:'İkinci yer',FR:'Deuxième lieu'},
    contribType:{AR:'نوع المساهمة',EN:'Contribution type',TR:'Katkı türü',FR:'Type de contribution'},
    cloudContentFilter:{AR:'تصفية المحتوى',EN:'Filter content',TR:'İçeriği filtrele',FR:'Filtrer le contenu'},
    newAdminRole:{AR:'صلاحية الحساب',EN:'Account role',TR:'Hesap rolü',FR:'Rôle du compte'},
    cloudRecordType:{AR:'نوع المحتوى',EN:'Content type',TR:'İçerik türü',FR:'Type de contenu'},
    favTypeFilter:{AR:'نوع المفضلة',EN:'Favorite type',TR:'Favoris',FR:'Type de favori'}
  };
  const translateOption = (select,option) => {
    if (['uzalDistrictFilter','uzalTypeFilter'].includes(select.id) && option.value === 'all') return option.textContent;
    if (['comparePlaceA','comparePlaceB'].includes(select.id)) {
      if (state.lang === 'AR') return option.textContent;
      return window.HubaishReleaseI18n?.text?.(option.textContent) || option.textContent;
    }
    const dictionary = localizedOptions[state.lang] || localizedOptions.AR;
    return dictionary[option.value] || window.HubaishReleaseI18n?.text?.(option.textContent) || option.textContent;
  };
  const sync = (select,host) => {
    if (!select || !host) return;
    const trigger = host.querySelector('.custom-select-trigger');
    if (!trigger) return;
    const option = select.selectedOptions?.[0];
    const translated = option ? translateOption(select,option) : '';
    trigger.querySelector('.custom-select-value').textContent = translated || ({AR:'اختر خياراً',EN:'Choose an option',TR:'Bir seçenek seçin',FR:'Choisir une option'})[state.lang];
    trigger.disabled = select.disabled;
    trigger.setAttribute('aria-label',labels[select.id]?.[state.lang] || select.getAttribute('aria-label') || labels[select.id]?.AR || 'Choose an option');
    const chevron = trigger.querySelector('.custom-select-chevron');
    if (chevron) chevron.textContent = '⌄';
  };
  const close = () => {
    backdrop.hidden = true;
    document.body.append(backdrop);
    if (lastTrigger) lastTrigger.focus({preventScroll:true});
    activeSelect = null;
    lastTrigger = null;
  };
  const open = (select,trigger) => {
    (select.closest('dialog[open]') || document.body).append(backdrop);
    activeSelect = select;
    lastTrigger = trigger;
    const lang = state.lang || 'AR';
    sheetTitle.textContent = labels[select.id]?.[lang] || select.getAttribute('aria-label') || ({AR:'اختر خياراً',EN:'Choose an option',TR:'Bir seçenek seçin',FR:'Choisir une option'})[lang];
    optionsRoot.replaceChildren();
    const options = [...select.options].filter(option => !option.hidden);
    if (!options.length) {
      const empty = document.createElement('p');
      empty.className = 'custom-select-empty';
      empty.textContent = ({AR:'لا توجد خيارات متاحة بعد.',EN:'No options are available yet.',TR:'Henüz seçenek yok.',FR:'Aucune option disponible pour le moment.'})[lang];
      optionsRoot.append(empty);
    }
    options.forEach(option => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'custom-select-option' + (option.value === select.value ? ' selected' : '');
      item.setAttribute('role','option');
      item.setAttribute('aria-selected',String(option.value === select.value));
      item.disabled = option.disabled;
      const text = document.createElement('span');
      text.textContent = translateOption(select,option);
      const icon = document.createElement('span');
      icon.className = 'custom-select-check';
      icon.textContent = option.value === select.value ? '✓' : '';
      item.append(text,icon);
      item.addEventListener('click',() => {
        select.value = option.value;
        select.dispatchEvent(new Event('change',{bubbles:true}));
        sync(select,select.parentElement);
        close();
      });
      optionsRoot.append(item);
    });
    backdrop.hidden = false;
    backdrop.querySelector('.custom-select-sheet')?.focus?.({preventScroll:true});
    window.requestAnimationFrame?.(() => optionsRoot.querySelector('.selected')?.scrollIntoView({block:'nearest'}));
  };
  const enhance = select => {
    if (!(select instanceof HTMLSelectElement) || select.classList.contains('language-sync-select')) return;
    if (select.dataset.customSelectReady === 'true') {
      sync(select,select.parentElement);
      return;
    }
    const host = document.createElement('span');
    host.className = 'custom-select-host';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'custom-select-trigger';
    const valueNode = document.createElement('span');
    valueNode.className = 'custom-select-value';
    const chevronNode = document.createElement('span');
    chevronNode.className = 'custom-select-chevron';
    chevronNode.setAttribute('aria-hidden','true');
    chevronNode.textContent = '⌄';
    trigger.append(valueNode,chevronNode);
    select.dataset.customSelectReady = 'true';
    select.classList.add('custom-select-native');
    select.setAttribute('aria-hidden','true');
    select.tabIndex = -1;
    select.parentNode.insertBefore(host,select);
    host.append(select,trigger);
    trigger.addEventListener('click',() => open(select,trigger));
    sync(select,host);
  };
  const process = root => {
    if (root instanceof HTMLSelectElement) enhance(root);
    root.querySelectorAll?.('select:not(.language-sync-select)').forEach(enhance);
  };
  process(document);
  const observer = new MutationObserver(records => records.forEach(record => {
    record.addedNodes.forEach(node => {
      if (node.nodeType === 1) process(node);
    });
    if (record.target instanceof HTMLSelectElement) sync(record.target,record.target.parentElement);
  }));
  observer.observe(document.body,{childList:true,subtree:true});
  closeButton.addEventListener('click',close);
  backdrop.addEventListener('click',event => {if(event.target===backdrop)close()});
  document.addEventListener('keydown',event => {if(event.key==='Escape'&&!backdrop.hidden)close()});
  document.addEventListener('hubaish:languagechange',() => document.querySelectorAll('select:not(.language-sync-select)').forEach(select => {
    const dictionary=localizedOptions[state.lang]||localizedOptions.AR;
    [...select.options].forEach(option=>{if(!['comparePlaceA','comparePlaceB'].includes(select.id)&&dictionary[option.value])option.dataset.originalText=option.dataset.originalText||option.textContent;});
    sync(select,select.parentElement);
  }));
  window.HubaishRefreshCustomSelects = () => document.querySelectorAll('select:not(.language-sync-select)').forEach(select=>sync(select,select.parentElement));
}
function initFloatingAssistant() {
  const modal=document.getElementById('aiModal');
  const makeSuggestions=()=>{
    if(!modal)return;
    let bar=modal.querySelector('.ai-suggested-questions');
    if(!bar){bar=document.createElement('div');bar.className='ai-suggested-questions';const log=modal.querySelector('#aiChatLog');if(log?.parentElement)log.parentElement.insertBefore(bar,log);}
    const questions={
      AR:['ماذا نعرف عن تاريخ حبيش؟','ما الحصون الموثقة؟','عرّفني على عزل حبيش','اقترح جولة من المعالم المنشورة'],
      EN:['What is documented about Hubaish history?','Which forts are documented?','Tell me about Hubaish sub-districts','Suggest a route from published landmarks'],
      TR:['Hubaish tarihi hakkında neler belgelenmiş?','Hangi kaleler belgelenmiş?','Hubaish bucaklarını anlat','Yayımlanmış yerlerden rota öner'],
      FR:['Que sait-on de l’histoire de Hubaish ?','Quels forts sont documentés ?','Présentez les sous-districts de Hubaish','Proposez un parcours à partir des lieux publiés']
    }[state.lang]||[];
    bar.replaceChildren();
    questions.forEach(question=>{const button=document.createElement('button');button.type='button';button.className='quick-chip';button.textContent=question;button.addEventListener('click',()=>{const input=document.getElementById('aiInput');if(input){input.value=question;sendAiMessage()}});bar.append(button)});
  };
  makeSuggestions();
  document.addEventListener('hubaish:languagechange',makeSuggestions);
}

document.addEventListener('DOMContentLoaded', init, { once: true });
