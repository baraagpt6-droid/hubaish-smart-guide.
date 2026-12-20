(() => {
  'use strict';
  const TEXT = {
    'بحث صوتي':'Voice search',
    'حصن بريس':'Hisn Brays Fort',
    'عزلة شباع':'Shaba Sub-district',
    'مسجد بين الدور':'Bayn al-Dur Mosque',
    'مصنعة وحاظة':'Musanna’a Wuhaza',
    'العزل الـ22':'22 Sub-districts',
    'قائمة العزل المرجعية':'Reference list of sub-districts',
    'المعالم والحصون':'Landmarks and forts',
    'المواقع المنشورة':'Published locations',
    'المكتبة الرقمية':'Digital library',
    'كتب ومراجع حبيش':'Hubaish books and references',
    'إصدارات حبيش':'Hubaish publications',
    'التاريخ والمحطات':'History and events',
    'الذاكرة المحلية':'Local memory',
    'مساعد حبيش الذكي':'Hubaish Assistant',
    'اسأل عن حبيش':'Ask about Hubaish',
    'ملف مديرية حبيش':'Hubaish District Profile',
    'الإحصاءات والمراجع':'Statistics and references',
    'طلبات وفرص حبيش':'Hubaish requests and opportunities',
    'طلبات مباشرة وسفراء المجتمع':'Direct requests and community ambassadors',
    'نبض حبيش اليوم':'Hubaish daily pulse',
    'حبيش الآن':'Hubaish now',
    'تحديث':'Refresh',
    'الطقس':'Weather',
    'أسعار اليوم':'Today’s rates',
    'مواقيت الصلاة':'Prayer times',
    'حاسبة الصرف':'Currency converter',
    'الطقس في حبيش':'Weather in Hubaish',
    'حالة الطقس':'Weather conditions',
    'بانتظار أول تحديث مجدول':'Waiting for the first scheduled update',
    'لا توجد قراءة طقس محفوظة بعد':'No cached weather reading yet',
    'العظمى':'High',
    'الصغرى':'Low',
    'احتمال المطر':'Rain chance',
    'الرطوبة':'Humidity',
    'الشروق':'Sunrise',
    'الغروب':'Sunset',
    'المصدر Open-Meteo · طقس استرشادي لوسط مديرية حبيش · الارتفاع تقريبي':'Source: Open-Meteo · Indicative forecast for central Hubaish District · Approximate elevation',
    'اختصارات حبيش':'Hubaish shortcuts',
    'افتح القسم المطلوب بلمسة واحدة':'Open a section with one tap',
    'بوابة':'shortcuts',
    'معرض الصور':'Photo gallery',
    'صور المعالم والعُزل':'Landmark and sub-district photos',
    'الصيدليات والمستشفيات':'Pharmacies and hospitals',
    'المرافق الصحية المنشورة':'Published health facilities',
    'المدارس والتعليم':'Schools and education',
    'مدارس ومعاهد حبيش':'Hubaish schools and institutes',
    'الصرافة والتحويلات':'Currency exchange and transfers',
    'حبيش والسعودية':'Hubaish and Saudi Arabia',
    'السائقون والسفر':'Drivers and travel',
    'نقل وأمانات':'Transport and parcel delivery',
    'الحرفيون والمهن':'Artisans and trades',
    'بنّاء ونجار وكهربائي':'Builders, carpenters and electricians',
    'الوظائف وفرص العمل':'Jobs and vacancies',
    'حبيش والسعودية وعن بُعد':'Hubaish, Saudi Arabia and remote work',
    'الأسر المنتجة':'Home-based businesses',
    'منتجات ومشاريع منزلية':'Home-made products and businesses',
    'سوق حبيش':'Hubaish Market',
    'العسل والبن والمنتجات':'Honey, coffee and local products',
    'المفقودات والبلاغات':'Lost & Found and community reports',
    'بلاغ خاص ومراجعة مشرف':'Private report and administrator review',
    'البقالات والمحلات':'Grocery stores and shops',
    'دليل المحلات المعتمدة':'Approved business directory',
    'خريطة حبيش الذكية':'Hubaish smart map',
    'حدود OCHA Admin 2':'OCHA Admin 2 boundaries',
    'معلم اليوم المميز':'Featured landmark of the day',
    'تقدم المستكشف':'Explorer progress',
    'المعالم':'Landmarks',
    'الحصون':'Forts',
    'العزل':'Sub-districts',
    'محطات التاريخ':'Historical events',
    'المحطات':'Events',
    'مجتمع حبيش':'Hubaish community',
    'المجتمع':'Community',
    'التراث والعزل':'Heritage and sub-districts',
    'التاريخ، المعالم، والقرى في مساحة واحدة':'History, landmarks and villages in one place',
    'ذاكرة حبيش':'Hubaish heritage',
    'المكتبة والقارئ':'Library and reader',
    'جديد':'NEW',
    'التاريخ والأعلام والأسر':'History, notable figures and families',
    'المعالم والطبيعة':'Landmarks and nature',
    'العزل والقرى (22)':'Sub-districts and villages (22)',
    'محطات تاريخية وروايات محلية موثقة بالمصادر.':'Historical events and local accounts with cited sources.',
    'اقرأ التفاصيل الكاملة':'Read full details',
    'سوق حبيش':'Hubaish Market',
    'منتجات الأسر، الحرف، المحلات والإعلانات المنشورة':'Family products, crafts, shops and approved listings',
    'تحديث السوق':'Refresh market',
    'أضف محلاً أو إعلاناً للسوق':'Add a shop or market listing',
    'متجر الكتب وتبادل المراجع':'Book shop and reference exchange',
    'إعلانات الكتب المنشورة بموافقة أصحابها فقط. الأسعار ووسائل التواصل تظهر وفق ما يصرح به المعلن.':'Book listings appear only with the owner’s consent. Prices and contact details are shown only as authorised by the advertiser.',
    'يجري تحميل إعلانات الكتب…':'Loading book listings…',
    'يجري تحميل الكتب المعتمدة…':'Loading approved books…',
    'كتب':'books',
    'السلة فارغة. أضف إصداراً رسمياً أو كتاباً من إعلانات السوق.':'Your basket is empty. Add an official publication or a book from the market listings.',
    'إرسال الطلب عبر واتساب':'Send request via WhatsApp',
    'إفراغ السلة':'Clear basket',
    'تُجهّز رسالة الطلب لتختار جهة الإرسال من واتساب.':'Your request message is ready. Choose a WhatsApp contact to send it.',
    'رف إصدارات مكتبة دليل حبيش الرسمية':'Official Hubaish Guide library shelf',
    'إصدارات المكتبة الرقمية والمواد المرجعية. الكتب مقفلة حالياً.':'Digital library editions and reference materials. Books are currently locked.',
    'حبيش.. ذاكرة الغيم وحكاية المكان':'Hubaish: Memory of Clouds and Story of Place',
    'آثار حُبيش المنسية':'Forgotten Antiquities of Hubaish',
    'أطلس العزل الـ22 والأسواق الشعبية في حبيش':'Atlas of the 22 Sub-districts and Traditional Markets of Hubaish',
    'مدرجات البن في حبيش':'Coffee Terraces of Hubaish',
    'السوق المفتوح':'Open market',
    'لا تظهر الإعلانات إلا بعد اعتمادها. لا تُنشر وسيلة التواصل إلا بموافقة صاحب الإعلان.':'Listings appear only after approval. Contact details are published only with the advertiser’s consent.',
    '+ أعلن عن منتج أو خدمة':'+ List a product or service',
    'بيع كتب':'Books for sale',
    'تبادل كتب':'Book exchange',
    '+ اعرض كتاباً للبيع أو التبادل':'+ Offer a book for sale or exchange',
    'ابحث عن محل أو منتج أو حرفة أو قرية':'Search for a shop, product, craft or village',
    'كل الإعلانات':'All listings',
    'محلات':'Shops',
    'حرفيون':'Artisans',
    'أسر منتجة':'Home businesses',
    'سائقون ونقل':'Drivers and transport',
    'خدمات':'Services',
    'السوق الأسبوعي':'Weekly market',
    'للبيع':'For sale',
    'للطلب':'Wanted',
    'كتب ومراجع':'Books and references',
    'الموثّقون فقط':'Verified only',
    'لا توجد نتائج مطابقة':'No matching results',
    'تعذر الوصول إلى السوق الآن.':'The market is temporarily unavailable.',
    'لا توجد إعلانات معتمدة حالياً. أرسل إعلانك، وسيظهر بعد فحصه واعتماده.':'There are no approved listings yet. Submit a listing to be reviewed for publication.',
    'أعلن عن منتج أو خدمة':'List a product or service',
    'سوق حبيش الأسبوعي وسوق حبيش المفتوح':'Hubaish weekly and open markets',
    'المزيد':'More',
    'مجتمع حبيش، الأعلام، المراجع، الاختبار والمساهمات':'Hubaish community, notable people, references, quiz and contributions',
    'المعرض والإعلام':'Gallery and media',
    'مساعد حبيش الذكي':'Hubaish Assistant',
    'الاختبار والاستكشاف':'Quiz and explore',
    'شارك بمعرفتك':'Contribute your knowledge',
    'بوابة المشرفين':'Administrator portal',
    'الإعدادات':'Settings',
    'أضف صورة أو فيديو موثقاً من قريتك إلى معرض حبيش.':'Add an attributed photo or video of your village to the Hubaish gallery.',
    '+ إضافة صور أو فيديو':'+ Add photos or video',
    'أضف صورتك أو فيديوك من حبيش':'Add your photo or video from Hubaish',
    'سجلات تاريخية بنطاق جغرافي قيد التحقق':'Historical records with locations under review',
    'تحفظ هذه المساحة الروايات التي تذكر أكثر من موضع أو تحتاج إلى مطابقة جغرافية مستقلة. لا تُدرج ضمن معالم حبيش الحالية قبل التحقق.':'This section preserves accounts that mention multiple places or require independent geographic verification. They are not listed as current Hubaish landmarks until verified.',
    'العصور الإسلامية • رواية محلية':'Islamic periods • Local account',
    'محطة تاريخية':'Historical event',
    'النطاق الجغرافي قيد التحقق':'Geographic scope under review',
    'المساجد والمدارس والحركة العلمية':'Mosques, schools and scholarly activity',
    'تتداول الذاكرة المحلية أخبار مساجد قديمة ومجالس تعليم في ظُلمة وبني سيف والأشعوب. لم تتوفر فهارس منشورة أو تواريخ تأسيس موثقة لهذه المواقع أثناء إعداد هذه النسخة؛ ويحتاج هذا المحور إلى مقابلات مع الأهالي، وتصوير النقوش والوثائق الوقفية إن وجدت.':'Local accounts describe old mosques and study circles in Dhulmah, Bani Saif and Al-Ash’ub. No published catalogues or verified founding dates were available for this edition. Further work requires local interviews and photographs of inscriptions and endowment documents where available.',
    'قارن المعلمين':'Compare landmarks',
    'مجتمع حبيش والروابط':'Hubaish community and links',
    'موسوعة حبيش التاريخية والمجتمعية':'Hubaish Historical and Community Encyclopedia',
    'المعلومات التالية من التقارير والمراجع المرفقة. تظهر درجة الدليل والموقع واسم المصدر في كل بطاقة، وتبقى المواضع المختلف عليها أو غير المعاينة موسومة بذلك.':'The entries below are based on supplied reports and references. Each card shows its evidence level, location and source. Disputed or unvisited locations remain clearly labelled.',
    'قائمة العزل الـ22 تتبع قائمة التقرير المرجعي المؤرخ 27 نوفمبر 2026، وهي بانتظار اعتماد مديرية حبيش وتصويبها.':'The 22 sub-district names follow the reference report dated 27 November 2026 and await confirmation and correction by the Hubaish District authorities.',
    'المعالم والحصون':'Landmarks and forts',
    'هجر العلم والمدارس ومجالس القراءة':'Centres of learning, schools and reading circles',
    'هجرة وحاظة':'Wuhaza Learning Centre',
    'عزلة شباع – جبل حبيش · القرنان الخامس والسادس الهجريان · العزلة: شباع · الأكوع، هجر العلم ومعاقله، ج4، ص2329–2331؛ الجندي، السلوك؛ الأفضل العباس، العطايا السنية.':'Shaba Sub-district, Jabal Hubaish · 5th–6th centuries AH · Al-Akwa‘, Hijr al-‘Ilm wa Ma‘aqiluhu, vol. 4, pp. 2329–2331; al-Jundi, al-Suluk; al-Afdal al-Abbas, al-‘Ataya al-Saniyya.',
    'مركز ولاية وعلم. يذكر الأكوع تراجم لسبعة من علمائها.؛ اللغة وغريب الألفاظ، الفقه، الأدب، تأديب أبناء الملوك الصليحيين':'A regional administrative and learning centre. Al-Akwa‘ records biographies of seven scholars from the centre. Subjects included language and rare vocabulary, jurisprudence, literature and the education of Sulayhid princes.',
    'ميثاق توجيهي للصون: توثيق الحالة أولاً، ثم صيانة وقائية بمواد متوافقة مع الأصل مثل النورة والقضاض المنفذ للرطوبة بعد تقييم مختص. يمنع الهدم أو إدخال الإسمنت الحديث قبل دراسة أثره على المبنى.':'Conservation guidance: document the current condition first, then use preventive maintenance with compatible materials such as lime and breathable qadad after specialist assessment. Demolition or modern cement must not be introduced before evaluating the impact on the structure.',
    'الموقع على الخريطة':'View on map',
    'مدرسة الزواحي':'Al-Zawahi School',
    'قرية الزواحي – عزلة كومان – شمال غرب ظلمة · كانت قائمة قبل وفاة يوسف بن علي سنة 687هـ بحسب الجندي؛ سنة التأسيس غير محددة · العزلة: كومان · الجندي، السلوك، ص431؛ الأكوع، المدارس الإسلامية في اليمن وهجر العلم؛ تقرير الجغرافيا، ص2.':'Al-Zawahi village, Kuman Sub-district, northwest of Dhulmah. The school existed before Yusuf bin Ali’s death in 687 AH according to al-Jundi; its founding year is unknown. References: al-Jundi, al-Suluk, p. 431; al-Akwa‘, Islamic Schools in Yemen and Centres of Learning; Geography Report, p. 2.',
    'يذكر الجندي دراسة يوسف بن علي بن عبيد الله بن الهيثم فيها، ويذكر تلميذه عبد الرحمن بن عمران. ينسب الأكوع بناء المدرسة وأوقافها إلى قاسم بن حمير الوائلي، بينما يقول الجندي إن منشئيها بعض مشايخ بني وائل دون تسمية فرد.؛ الفقه واللغة العربية والأدب':'Al-Jundi reports that Yusuf bin Ali bin Ubayd Allah bin al-Haytham studied there and names his student Abd al-Rahman bin Imran. Al-Akwa‘ attributes the school’s construction and endowment to Qasim bin Humayr al-Wa’ili, while al-Jundi attributes it to unnamed Bani Wa’il sheikhs. Local accounts associate it with jurisprudence, Arabic and literature.',
    'المؤسس محل اختلاف في النقل؛ المقررات المحلية تحتاج مقابلة نصية':'Accounts differ on the founder; the locally reported curriculum needs textual verification.',
    'جامع ألخ – النسخ والقراءة':'Al-Kh Mosque – Copying and Reading',
    'ناحية المشيرق – قرية ألخ · 561–562هـ · العزلة: المشيرق · الجندي، السلوك، ص352؛ تقرير الجغرافيا، ص2.':'Al-Kh village, Al-Mushriq area · 561–562 AH · Al-Mushriq Sub-district · al-Jundi, al-Suluk, p. 352; Geography Report, p. 2.',
    'خبر نسخ كتاب الانتصار للإمام يحيى وذكر فقهاء ألخ والمشيرق.':'An account of copying Imam Yahya’s book al-Intisar and references to jurists from Al-Kh and Al-Mushriq.',
    'قراءة الحديث في ذي أشرق':'Hadith Reading in Dhi Ashraq',
    'نطاق المشيرق – قرية ذي أشرق · 570هـ · العزلة: المشيرق · الجندي، السلوك، ص352؛ تقرير الجغرافيا، ص2.':'Dhi Ashraq village, Al-Mushriq area · 570 AH · Al-Mushriq Sub-district · al-Jundi, al-Suluk, p. 352; Geography Report, p. 2.',
    'قراءة سنن الترمذي بحسب رواية الجندي؛ لا يثبت ذلك وجود مدرسة نظامية مستقلة.':'Al-Jundi reports a reading of Sunan al-Tirmidhi. This does not establish that a separate formal school existed.',
    'مدرسة المعقاب':'Al-Muqab School',
    'عزلة وادي المعقاب – مديرية حبيش · التاريخ غير مثبت في المصادر المتاحة · العزلة: وادي المعقاب · القائمة المرجعية المجتمعية المحدثة لمشروع دليل حبيش؛ يلزم توثيق مستقل.':'Wadi al-Muqab Sub-district, Hubaish District · No date is established in the available sources · Updated community reference list for the Hubaish Guide project; independent documentation is required.',
    'إحالة مجتمعية إلى مدرسة علمية تاريخية في هذا النطاق. لم يتوفر في ملفات المشروع الحالية نص تأسيسي أو سجل وقف أو وصف مبنى مستقل؛ لذلك لا تُنسب إليها سنوات أو أسماء مؤسسين أو مناهج قبل مقابلة الوثائق والمصادر المحلية.':'A community reference to a historical learning centre in this area. No founding text, endowment record or independent building description is available in the project files. No dates, founders or curriculum are attributed until local documents and sources are reviewed.',
    'سجل مجتمعي بحاجة إلى توثيق':'Community record awaiting documentation',
    'مدرسة بني شبيب':'Bani Shabib School',
    'مدرسة السحول':'Al-Sahul School',
    'مدرسة ذي شعيرية':'Dhi Shu’ayriyah School',
    'مكتبة المؤلفات والمراجع المنسوبة إلى علماء حبيش':'Works and references attributed to Hubaish scholars',
    'الأعلام والشخصيات':'Notable people',
    'دليل الأسر':'Family directory',
    'ملاحظات البحث والنطاق والمراجع':'Research, scope and references',
    'لوحة الشرف':'Acknowledgements',
    'الأرشيف الوثائقي':'Document archive',
    'السجلات الزراعية والمواسم':'Agriculture and seasonal records',
    'المصادر والمراجع ومنهج التوثيق':'Sources, references and documentation method',
    'الكتب والدراسات والإحالات المسجلة وقواعد توثيق الرواية الشفوية.':'Registered books, studies and citations, with guidance for documenting oral accounts.',
    'فتح المصادر والمراجع':'Open sources and references',
    'مبادرات المجتمع المعتمدة':'Approved community initiatives',
    'نماذج إضافية للكتب والسير والوثائق والإعلانات':'Additional forms for books, biographies, documents and listings',
    'المعلم الأول':'Landmark 1',
    'المعلم الثاني':'Landmark 2',
    'حصن حبيش (جبل حبيش)':'Hubaish Fort (Jabal Hubaish)',
    'الجامع الكبير في ظُلمة':'Grand Mosque of Dhulmah',
    'وادي الدُّور ومدرجات البن':'Wadi al-Dur and Coffee Terraces',
    'حصن العارضة':'Al-Aridah Fort',
    'حصن المنار':'Al-Manar Fort',
    'حصن الشرف':'Al-Sharaf Fort',
    'جبل عميقة':'Jabal Amiqa',
    'جبل خضراء':'Jabal Khadra',
    'مرتفعات ظُلمة':'Dhulmah Highlands',
    'جبل بني شبيب':'Jabal Bani Shabib',
    'وادي الشعيب':'Wadi al-Shu’ayb',
    'غيول حبيش الموسمية':'Seasonal Springs of Hubaish',
    'المساجد العلمية القديمة في بني سيف والأشعوب':'Historic Learning Mosques in Bani Saif and Al-Ash’ub',
    'حصن شافة':'Shafa Fort',
    'حصن عيال إبراهيم':'Ayal Ibrahim Fort',
    'قبة ومسجد بين الدور':'Bayn al-Dur Mosque and Dome',
    'مسجد مروحة':'Marwaha Mosque',
    'مسجد وقبة الفراوي':'Al-Farawi Mosque and Dome',
    'قبة الشهاب':'Al-Shihab Dome',
    'مسجد الثوماني':'Al-Thumani Mosque',
    'جامع الرسيعة':'Al-Rasi’ah Mosque',
    'قبة الشيخ صلاح':'Sheikh Salah Dome',
    'حصن عزان':'Azan Fort',
    'جبل دهران والحايرة':'Jabal Dahran and Al-Hayirah',
    'وادي المعقاب':'Wadi al-Muqab',
    'حصن يريس وقرية شاحط':'Yaris Fort and Shahit Village',
    'حصن دهران':'Dahran Fort',
    'حصن العضادي':'Al-Udadi Fort',
    'حصن بيت البتول':'Bayt al-Batul Fort',
    'حصن مغرم خير':'Maghram Khair Fort',
    'مدرسة هجرة وحاظة':'Wuhaza Learning Centre',
    'اختلاف في تعيين الموقع':'Location assignment differs between sources',
    'بحاجة إلى مسح أو تحقق ميداني':'Field survey or verification required',
    'بحاجة إلى مسح ميداني':'Field survey required',
    'مرجع تاريخي':'Historical reference',
    'مدرسة تاريخية':'Historic school',
    'مرجع تاريخي':'Historical reference',
    'سجل زراعي':'Agriculture record',
    'التراث الزراعي':'Agricultural heritage',
    'بحاجة إلى توثيق محلي':'Local documentation required',
    'إحالة تاريخية':'Historical reference',
    'تاريخ التأسيس غير مثبت':'Founding date not established',
    'مصدر ثانوي':'Secondary source',
    'إحالة إلى مصدر ثانوي':'Citation to a secondary source',
    'افتح القسم المطلوب بلمسة واحدة':'Open a section with one tap',
    'المعلم':'Landmark',
    'العزلة':'Sub-district',
    'الموقع':'Location',
    'التفاصيل':'Details',
    'حفظ':'Save',
    'مشاركة':'Share',
    'اسأل المساعد':'Ask assistant',
    'افتح البطاقة':'Open card',
    'المصدر':'Source',
    'المصدر:':'Source:',
    'إغلاق':'Close',
    'التكبير':'Zoom',
    'الموقع على الخريطة':'View on map',
    'تواصل مع المعلن':'Contact advertiser',
    'وسيلة التواصل غير منشورة':'Contact details are not published',
    'التواصل مع إدارة الدليل':'Contact guide administration',
    'مشاركة الإعلان':'Share listing',
    'بطاقة رقمية QR':'QR business card',
    'إبلاغ':'Report',
    'فتح المصدر':'Open source',
    'سجل تاريخي — لا يُعرض ضمن معالم المديرية أو مسارات الزيارة':'Historical record — not listed as a district landmark or visit route',
    'موقع السوق وساعات نشاطه تحتاج إلى تأكيد محلي.':'The market location and operating hours need local confirmation.',
    'عرض الصورة بعلامة مائية':'View watermarked image',
    'عرض الوثيقة بعلامة مائية':'View watermarked document',
    'نسخة عرض تحمل علامة مائية مزدوجة من أرشيف دليل حبيش الذكي':'A double-watermarked viewing copy from the Hubaish Guide archive',
    'لا يعرض هذا العارض رابط تنزيل مباشر للصورة.':'This viewer does not provide a direct image download link.',
    'التاريخ المنقول: 811هـ للنقش، والبناء الحالي 1183هـ. لا يمكن اعتماد تفريغ حرفي من الصورة الحالية وحدها.':'Reported dates: 811 AH for the inscription and 1183 AH for the current structure. The inscription cannot be transcribed reliably from the current image alone.',
    'تعذر تحميل صورة الوثيقة من المصدر السحابي أو الحزمة المحلية.':'The document image could not be loaded from the cloud source or local package.',
    'أنت دون اتصال. المحتوى المحفوظ متاح.':'You are offline. Cached content is available.',
    'محفوظ على هذا الجهاز':'Saved on this device',
    'صباح الخير':'Good morning',
    'مساء الخير':'Good evening',
    'العودة لمكانك':'Return to previous location',
    'يتوفر تحديث جديد':'A new update is available',
    'اضغط للتحديث الفوري':'Tap to update now',
    'المعرض والإعلام':'Gallery and media',
    'المساعد الذكي':'Smart assistant',
    'الاختبار والاستكشاف':'Quiz and explore',
    'شارك بمعرفتك':'Contribute knowledge',
    'بوابة المشرفين':'Administrator portal',
    'الإعدادات':'Settings',
    'المرفقات':'Attachments',
    'تاريخ النشر غير متوفر':'Publication date unavailable',
    'تاريخ النشر غير متوفر':'Publication date unavailable',
    'بطاقة المؤلف':'Author profile',
    'المؤلف':'Author',
    'النسخة الرقمية':'Digital edition',
    'قراءة الكتاب':'Read book',
    'اقرأ الآن':'Read now',
    'معاينة الغلاف':'Cover preview',
    'مقفلة حالياً':'Currently locked',
    'مقفلة حالياً':'Currently locked',
    'طلب نسخة ورقية':'Request a printed copy',
    'أضف للسلة':'Add to basket',
    'رقم التواصل للعامة':'Public contact details',
    'تاريخ البلاغ':'Report date',
    'العزلة أو القرية':'Sub-district or village',
    'مفقود':'Lost',
    'موجود':'Found'
  };
  Object.assign(TEXT, {"بحث صوتي":"Voice search","حصن بريس":"Hisn Brays Fort","مسجد بين الدور":"Bayn al-Dur Mosque","مصنعة وحاظة":"Musanna’a Wuhaza","العزل الـ22":"22 Sub-districts","قائمة العزل المرجعية":"Reference sub-district list","المعالم والحصون":"Landmarks and forts","المواقع المنشورة":"Published locations","المكتبة الرقمية":"Digital library","كتب ومراجع حبيش":"Hubaish books and references","إصدارات حبيش":"Hubaish publications","التاريخ والمحطات":"History and events","الذاكرة المحلية":"Local memory","مساعد حبيش الذكي":"Hubaish Assistant","اسأل عن حبيش":"Ask about Hubaish","ملف مديرية حبيش":"Hubaish District Profile","الإحصاءات والمراجع":"Statistics and references","طلبات وفرص حبيش":"Hubaish requests and opportunities","طلبات مباشرة وسفراء المجتمع":"Direct requests and community ambassadors","نبض حبيش اليوم":"Hubaish daily pulse","حبيش الآن":"Hubaish now","تحديث":"Refresh","الطقس":"Weather","أسعار اليوم":"Today’s rates","مواقيت الصلاة":"Prayer times","حاسبة الصرف":"Currency converter","الطقس في حبيش":"Weather in Hubaish","حالة الطقس":"Weather conditions","بانتظار أول تحديث مجدول":"Waiting for the first scheduled update","لا توجد قراءة طقس محفوظة بعد":"No cached weather reading yet","العظمى —":"High —","الصغرى —":"Low —","احتمال المطر —":"Rain chance —","الرطوبة —":"Humidity —","الشروق —":"Sunrise —","الغروب —":"Sunset —","المصدر Open-Meteo · طقس استرشادي لوسط مديرية حبيش · الارتفاع تقريبي":"Source: Open-Meteo · Indicative forecast for central Hubaish District · Approximate elevation","اختصارات حبيش":"Hubaish shortcuts","افتح القسم المطلوب بلمسة واحدة":"Open a section with one tap","12 بوابة":"12 shortcuts","صور المعالم والعُزل":"Landmark and sub-district photos","الصيدليات والمستشفيات":"Pharmacies and hospitals","المرافق الصحية المنشورة":"Published health facilities","المدارس والتعليم":"Schools and education","مدارس ومعاهد حبيش":"Hubaish schools and institutes","الصرافة والتحويلات":"Currency exchange and transfers","حبيش والسعودية":"Hubaish and Saudi Arabia","السائقون والسفر":"Drivers and travel","نقل وأمانات":"Transport and parcel delivery","الحرفيون والمهن":"Artisans and trades","بنّاء ونجار وكهربائي":"Builders, carpenters and electricians","الوظائف وفرص العمل":"Jobs and vacancies","حبيش والسعودية وعن بُعد":"Hubaish, Saudi Arabia and remote work","الأسر المنتجة":"Home-based businesses","منتجات ومشاريع منزلية":"Home-made products and businesses","العسل والبن والمنتجات":"Honey, coffee and local products","المفقودات والبلاغات":"Lost & Found and community reports","بلاغ خاص ومراجعة مشرف":"Private report and administrator review","البقالات والمحلات":"Grocery stores and shops","دليل المحلات المعتمدة":"Approved business directory","خريطة حبيش الذكية":"Hubaish smart map","حدود OCHA Admin 2":"OCHA Admin 2 boundaries","معلم اليوم المميز":"Featured landmark of the day","تقدم المستكشف":"Explorer progress","الحصون":"Forts","العزل":"Sub-districts","محطات التاريخ":"Historical events","المحطات":"Events","مجتمع حبيش":"Hubaish community","المجتمع":"Community","التاريخ، المعالم، والقرى في مساحة واحدة":"History, landmarks and villages in one place","ذاكرة حبيش":"Hubaish heritage","المكتبة والقارئ":"Library and reader","المكتبة والقارئجديد":"Library and reader · NEW","جديد":"NEW","التاريخ والأعلام والأسر":"History, notable figures and families","المعالم والطبيعة":"Landmarks and nature","العزل والقرى (22)":"Sub-districts and villages (22)","محطات تاريخية وروايات محلية موثقة بالمصادر.":"Historical events and local accounts with cited sources.","اقرأ التفاصيل الكاملة":"Read full details","سوق حبيش":"Hubaish Market","منتجات الأسر، الحرف، المحلات والإعلانات المنشورة":"Family products, crafts, shops and approved listings","تحديث السوق":"Refresh market","أضف محلاً أو إعلاناً للسوق":"Add a shop or market listing","متجر الكتب وتبادل المراجع":"Book shop and reference exchange","إعلانات الكتب المنشورة بموافقة أصحابها فقط. الأسعار ووسائل التواصل تظهر وفق ما يصرح به المعلن.":"Book listings appear only with the owner’s consent. Prices and contact details are shown only as authorised by the advertiser.","يجري تحميل إعلانات الكتب…":"Loading book listings…","يجري تحميل الكتب المعتمدة…":"Loading approved books…","٠ كتب":"0 books","السلة فارغة. أضف إصداراً رسمياً أو كتاباً من إعلانات السوق.":"Your basket is empty. Add an official publication or a book from the market listings.","إرسال الطلب عبر واتساب":"Send request via WhatsApp","إفراغ السلة":"Clear basket","تُجهّز رسالة الطلب لتختار جهة الإرسال من واتساب.":"Your request message is ready. Choose a WhatsApp contact to send it.","إصدارات المكتبة الرقمية والمواد المرجعية. الكتب مقفلة حالياً.":"Digital library editions and reference materials. Books are currently locked.","حبيش.. ذاكرة الغيم وحكاية المكان":"Hubaish: Memory of Clouds and Story of Place","آثار حُبيش المنسية":"Forgotten Antiquities of Hubaish","أطلس العزل الـ22 والأسواق الشعبية في حبيش":"Atlas of 22 Sub-districts and Traditional Markets in Hubaish","مدرجات البن في حبيش":"Coffee Terraces of Hubaish","السوق المفتوح":"Open market","لا تظهر الإعلانات إلا بعد اعتمادها. لا تُنشر وسيلة التواصل إلا بموافقة صاحب الإعلان.":"Listings appear only after approval. Contact details are published only with the advertiser’s consent.","+ أعلن عن منتج أو خدمة":"+ List a product or service","بيع كتب":"Books for sale","تبادل كتب":"Book exchange","+ اعرض كتاباً للبيع أو التبادل":"+ Offer a book for sale or exchange","ابحث عن محل أو منتج أو حرفة أو قرية":"Search for a shop, product, craft or village","كل الإعلانات":"All listings","محلات":"Shops","حرفيون":"Artisans","أسر منتجة":"Home businesses","سائقون ونقل":"Drivers and transport","خدمات":"Services","السوق الأسبوعي":"Weekly market","للبيع":"For sale","للطلب":"Wanted","كتب ومراجع":"Books and references","الموثّقون فقط ★":"Verified only ★","لا توجد نتائج مطابقة":"No matching results","تعذر الوصول إلى السوق الآن.":"The market is temporarily unavailable.","لا توجد إعلانات معتمدة حالياً. أرسل إعلانك، وسيظهر بعد فحصه واعتماده.":"There are no approved listings yet. Submit a listing to be reviewed for publication.","أعلن عن منتج أو خدمة":"List a product or service","سوق حبيش الأسبوعي وسوق حبيش المفتوح":"Hubaish weekly and open markets","مجتمع حبيش، الأعلام، المراجع، الاختبار والمساهمات":"Hubaish community, notable people, references, quiz and contributions","المعرض والإعلام":"Gallery and media","الاختبار والاستكشاف":"Quiz and explore","شارك بمعرفتك":"Contribute your knowledge","بوابة المشرفين":"Administrator portal","الإعدادات":"Settings","أضف صورة أو فيديو موثقاً من قريتك إلى معرض حبيش.":"Add an attributed photo or video of your village to the Hubaish gallery.","+ إضافة صور أو فيديو":"+ Add photos or video","أضف صورتك أو فيديوك من حبيش":"Add your photo or video from Hubaish","سجلات تاريخية بنطاق جغرافي قيد التحقق":"Historical records with locations under review","تحفظ هذه المساحة الروايات التي تذكر أكثر من موضع أو تحتاج إلى مطابقة جغرافية مستقلة. لا تُدرج ضمن معالم حبيش الحالية قبل التحقق.":"This section preserves accounts that mention multiple places or require independent geographic verification. They are not listed as current Hubaish landmarks until verified.","العصور الإسلامية • رواية محلية":"Islamic periods • Local account","محطة تاريخية":"Historical event","النطاق الجغرافي قيد التحقق":"Geographic scope under review","المساجد والمدارس والحركة العلمية":"Mosques, schools and scholarly activity","تتداول الذاكرة المحلية أخبار مساجد قديمة ومجالس تعليم في ظُلمة وبني سيف والأشعوب. لم تتوفر فهارس منشورة أو تواريخ تأسيس موثقة لهذه المواقع أثناء إعداد هذه النسخة؛ ويحتاج هذا المحور إلى مقابلات مع الأهالي، وتصوير النقوش والوثائق الوقفية إن وجدت.":"Local accounts describe old mosques and study circles in Dhulmah, Bani Saif and Al-Ash’ub. No published catalogues or verified founding dates were available for this edition. Further work requires local interviews and photographs of inscriptions and endowment documents where available.","قارن المعلمين":"Compare landmarks","مجتمع حبيش والروابط":"Hubaish community and links","موسوعة حبيش التاريخية والمجتمعية":"Hubaish Historical and Community Encyclopedia","المعلومات التالية من التقارير والمراجع المرفقة. تظهر درجة الدليل والموقع واسم المصدر في كل بطاقة، وتبقى المواضع المختلف عليها أو غير المعاينة موسومة بذلك.":"The entries below are based on supplied reports and references. Each card shows its evidence level, location and source. Disputed or unvisited locations remain clearly labelled.","قائمة العزل الـ22 تتبع قائمة التقرير المرجعي المؤرخ 27 نوفمبر 2026، وهي بانتظار اعتماد مديرية حبيش وتصويبها.":"The 22 sub-district names follow the reference report dated 27 November 2026 and await confirmation and correction by the Hubaish District authorities.","هجر العلم والمدارس ومجالس القراءة":"Centres of learning, schools and reading circles","هجرة وحاظة":"Wuhaza Learning Centre","عزلة شباع – جبل حبيش · القرنان الخامس والسادس الهجريان · العزلة: شباع · الأكوع، هجر العلم ومعاقله، ج4، ص2329–2331؛ الجندي، السلوك؛ الأفضل العباس، العطايا السنية.":"Shaba Sub-district, Jabal Hubaish · 5th–6th centuries AH · Al-Akwa‘, Hijr al-‘Ilm wa Ma‘aqiluhu, vol. 4, pp. 2329–2331; al-Jundi, al-Suluk; al-Afdal al-Abbas, al-‘Ataya al-Saniyya.","مركز ولاية وعلم. يذكر الأكوع تراجم لسبعة من علمائها.؛ اللغة وغريب الألفاظ، الفقه، الأدب، تأديب أبناء الملوك الصليحيين":"A regional administrative and learning centre. Al-Akwa‘ records biographies of seven scholars from the centre. Subjects included language and rare vocabulary, jurisprudence, literature and the education of Sulayhid princes.","ميثاق توجيهي للصون: توثيق الحالة أولاً، ثم صيانة وقائية بمواد متوافقة مع الأصل مثل النورة والقضاض المنفذ للرطوبة بعد تقييم مختص. يمنع الهدم أو إدخال الإسمنت الحديث قبل دراسة أثره على المبنى.":"Conservation guidance: document the current condition first, then use preventive maintenance with compatible materials such as lime and breathable qadad after specialist assessment. Demolition or modern cement must not be introduced before evaluating the impact on the structure.","الموقع على الخريطة":"View on map","مدرسة الزواحي":"Al-Zawahi School","قرية الزواحي – عزلة كومان – شمال غرب ظلمة · كانت قائمة قبل وفاة يوسف بن علي سنة 687هـ بحسب الجندي؛ سنة التأسيس غير محددة · العزلة: كومان · الجندي، السلوك، ص431؛ الأكوع، المدارس الإسلامية في اليمن وهجر العلم؛ تقرير الجغرافيا، ص2.":"Al-Zawahi village, Kuman Sub-district, northwest of Dhulmah. The school existed before Yusuf bin Ali’s death in 687 AH according to al-Jundi; its founding year is unknown. References: al-Jundi, al-Suluk, p. 431; al-Akwa‘, Islamic Schools in Yemen and Centres of Learning; Geography Report, p. 2.","يذكر الجندي دراسة يوسف بن علي بن عبيد الله بن الهيثم فيها، ويذكر تلميذه عبد الرحمن بن عمران. ينسب الأكوع بناء المدرسة وأوقافها إلى قاسم بن حمير الوائلي، بينما يقول الجندي إن منشئيها بعض مشايخ بني وائل دون تسمية فرد.؛ الفقه واللغة العربية والأدب":"Al-Jundi reports that Yusuf bin Ali bin Ubayd Allah bin al-Haytham studied there and names his student Abd al-Rahman bin Imran. Al-Akwa‘ attributes the school’s construction and endowment to Qasim bin Humayr al-Wa’ili, while al-Jundi attributes it to unnamed Bani Wa’il sheikhs. Local accounts associate it with jurisprudence, Arabic and literature.","المؤسس محل اختلاف في النقل؛ المقررات المحلية تحتاج مقابلة نصية":"Accounts differ on the founder; the locally reported curriculum needs textual verification","جامع ألخ – النسخ والقراءة":"Al-Kh Mosque – Copying and Reading","ناحية المشيرق – قرية ألخ · 561–562هـ · العزلة: المشيرق · الجندي، السلوك، ص352؛ تقرير الجغرافيا، ص2.":"Al-Kh village, Al-Mushriq area · 561–562 AH · Al-Mushriq Sub-district · al-Jundi, al-Suluk, p. 352; Geography Report, p. 2.","خبر نسخ كتاب الانتصار للإمام يحيى وذكر فقهاء ألخ والمشيرق.":"An account of copying Imam Yahya’s book al-Intisar and references to jurists from Al-Kh and Al-Mushriq.","قراءة الحديث في ذي أشرق":"Hadith Reading in Dhi Ashraq","نطاق المشيرق – قرية ذي أشرق · 570هـ · العزلة: المشيرق · الجندي، السلوك، ص352؛ تقرير الجغرافيا، ص2.":"Dhi Ashraq village, Al-Mushriq area · 570 AH · Al-Mushriq Sub-district · al-Jundi, al-Suluk, p. 352; Geography Report, p. 2.","قراءة سنن الترمذي بحسب رواية الجندي؛ لا يثبت ذلك وجود مدرسة نظامية مستقلة.":"Al-Jundi reports a reading of Sunan al-Tirmidhi. This does not establish that a separate formal school existed.","مدرسة المعقاب":"Al-Muqab School","عزلة وادي المعقاب – مديرية حبيش · التاريخ غير مثبت في المصادر المتاحة · العزلة: وادي المعقاب · القائمة المرجعية المجتمعية المحدثة لمشروع دليل حبيش؛ يلزم توثيق مستقل.":"Wadi al-Muqab Sub-district, Hubaish District · No date is established in the available sources · Updated community reference list for the Hubaish Guide project; independent documentation is required.","إحالة مجتمعية إلى مدرسة علمية تاريخية في هذا النطاق. لم يتوفر في ملفات المشروع الحالية نص تأسيسي أو سجل وقف أو وصف مبنى مستقل؛ لذلك لا تُنسب إليها سنوات أو أسماء مؤسسين أو مناهج قبل مقابلة الوثائق والمصادر المحلية.":"A community reference to a historical learning centre in this area. No founding text, endowment record or independent building description is available in the project files. No dates, founders or curriculum are attributed until local documents and sources are reviewed.","سجل مجتمعي بحاجة إلى توثيق":"Community record awaiting documentation","مدرسة بني شبيب":"Bani Shabib School","مدرسة السحول":"Al-Sahul School","مدرسة ذي شعيرية":"Dhi Shu’ayriyah School","مكتبة المؤلفات والمراجع المنسوبة إلى علماء حبيش":"Works and references attributed to Hubaish scholars","الأعلام والشخصيات":"Notable people","دليل الأسر":"Family directory","ملاحظات البحث والنطاق والمراجع":"Research, scope and references","لوحة الشرف":"Acknowledgements","الأرشيف الوثائقي":"Document archive","السجلات الزراعية والمواسم":"Agriculture and seasonal records","المصادر والمراجع ومنهج التوثيق":"Sources, references and documentation method","الكتب والدراسات والإحالات المسجلة وقواعد توثيق الرواية الشفوية.":"Registered books, studies and citations, with guidance for documenting oral accounts.","فتح المصادر والمراجع":"Open sources and references","المعلم الأول":"Landmark 1","المعلم الثاني":"Landmark 2","حصن حبيش (جبل حبيش)":"Hubaish Fort (Jabal Hubaish)","الجامع الكبير في ظُلمة":"Grand Mosque of Dhulmah","وادي الدُّور ومدرجات البن":"Wadi al-Dur and Coffee Terraces","حصن العارضة":"Al-Aridah Fort","حصن المنار":"Al-Manar Fort","حصن الشرف":"Al-Sharaf Fort","جبل عميقة":"Jabal Amiqa","جبل خضراء":"Jabal Khadra","مرتفعات ظُلمة":"Dhulmah Highlands","جبل بني شبيب":"Jabal Bani Shabib","وادي الشعيب":"Wadi al-Shu’ayb","غيول حبيش الموسمية":"Seasonal Springs of Hubaish","المساجد العلمية القديمة في بني سيف والأشعوب":"Historic Learning Mosques in Bani Saif and Al-Ash’ub","حصن شافة":"Shafa Fort","حصن عيال إبراهيم":"Ayal Ibrahim Fort","قبة ومسجد بين الدور":"Bayn al-Dur Mosque and Dome","مسجد مروحة":"Marwaha Mosque","مسجد وقبة الفراوي":"Al-Farawi Mosque and Dome","قبة الشهاب":"Al-Shihab Dome","مسجد الثوماني":"Al-Thumani Mosque","جامع الرسيعة":"Al-Rasi’ah Mosque","قبة الشيخ صلاح":"Sheikh Salah Dome","حصن عزان":"Azan Fort","جبل دهران والحايرة":"Jabal Dahran and Al-Hayirah","وادي المعقاب":"Wadi al-Muqab","حصن يريس وقرية شاحط":"Yaris Fort and Shahit Village","حصن دهران":"Dahran Fort","حصن العضادي":"Al-Udadi Fort","حصن بيت البتول":"Bayt al-Batul Fort","حصن مغرم خير":"Maghram Khair Fort","رواية محلية تحتاج تدقيقاً أثرياً":"Local account requiring archaeological verification","القرن الرابع الهجري وما بعده • نص محقق وحاشية":"4th century AH onward • Edited text and commentary","أبريل–مايو 1919م":"April–May 1919","انتفاضة حبيش ضد الحكم الإمامي":"Hubaish Uprising against the Imamate","حبيش في شروح كتب الهمداني":"Hubaish in the Commentaries on al-Hamdani’s Works","التحول الإداري وظُلمة والعزل":"Administrative Changes, Dhulmah and the Sub-districts","الجذور القديمة والحصون والصهاريج":"Early Origins, Forts and Cisterns","قبل الإسلام • رواية تحتاج تدقيقاً أثرياً":"Pre-Islamic period • Account requiring archaeological verification","اسأل المساعد":"Ask assistant","فتح البطاقة":"Open card","تفاصيل":"Details","حفظ":"Save","مشاركة":"Share","المصدر":"Source","إغلاق":"Close","التكبير":"Zoom","مرجع تاريخي":"Historical reference","اختلاف في تعيين الموقع":"Location assignment differs between sources","بحاجة إلى مسح أو تحقق ميداني":"Field survey or verification required","بانتظار التحقق الميداني":"Pending field verification","مدرسة تاريخية":"Historic school","المساحة 228 كم² وفق المركز الوطني للمعلومات وOCHA/الحكم المحلي. تعداد 2004: 105,998 نسمة. تقدير 2025: 162,023 ويشمل السكان المقيمين والنازحين داخلياً. سوق حبيش الأسبوعي يوم الجمعة بحسب الجدول المنشور؛ أكد الموعد محلياً قبل الزيارة.":"Area: 228 km² (National Information Centre and OCHA/local governance). 2004 census: 105,998. 2025 estimate: 162,023, including residents and IDPs. Friday is listed for the weekly Hubaish market; confirm locally before visiting.","أسعار السلع المحلية":"Local commodity prices","اتجاه الصلاة":"Prayer direction","بوصلة القبلة":"Qibla compass","وضع يدوي جاهز":"Manual mode ready","اتجاه القبلة من مركز حبيش":"Qibla bearing from Hubaish centre","اضبط اتجاه الهاتف أو استخدم الوضع اليدوي.":"Align your phone or use manual mode.","تشغيل مستشعر الاتجاه":"Enable direction sensor","الوضع اليدوي":"Manual mode","حرّك المؤشر لمحاكاة اتجاه الشمال أمام الهاتف.":"Move the slider to simulate the phone’s north heading.","زاوية القبلة المحسوبة نحو 331.6° من إحداثيات مركز حبيش. قد تختلف قراءة المستشعر بحسب معايرة الهاتف والمجال المغناطيسي.":"The calculated Qibla bearing is approximately 331.6° from Hubaish centre coordinates. Sensor readings may vary with phone calibration and magnetic interference.","تحويل مرجعي":"Reference conversion","آخر سعر محفوظ":"Last saved rate","اختر سوق الصرف":"Choose exchange market","صنعاء / إب":"Sana’a / Ibb","عدن":"Aden","الدولار الأمريكي USD":"US dollar (USD)","الريال السعودي SAR":"Saudi riyal (SAR)","شراء":"Buy","بيع":"Sell","المبلغ":"Amount","من":"From","إلى":"To","الناتج التقريبي":"Estimated result","بيانات الصرف المرجعية مؤجلة حتى اعتماد المصدر. لا تعرض الحاسبة سعر سوق محلياً.":"Reference exchange data is pending source approval. The converter does not display a live local market rate.","تغير مرجع الصرف":"Reference exchange trend","آخر 30 يوماً":"Last 30 days","تحديث الأسعار المرجعية":"Refresh reference rates","دليل المواسم الزراعية والمناخ الجبلي":"Mountain farming and seasons","موسم آخر":"Another season","مواقيت الصلاة في حبيش":"Prayer times in Hubaish","التوقيت المحلي لليمن — Asia/Aden":"Yemen local time — Asia/Aden","مرجع المواقيت اليومي مؤجل حتى اعتماد المصدر وشروط استخدامه. تبقى البطاقة الأساسية تقديراً حسابياً.":"The daily prayer-time reference is pending source and licensing approval. The current card remains an astronomical estimate.","حساب فلكي تقريبي لإحداثيات حبيش. قد تختلف الدقائق عن تقويم المسجد المحلي.":"An astronomical estimate for Hubaish coordinates. Times may differ from the local mosque calendar.","اتجاه الهاتف الحالي":"Current phone heading","اتصال":"Call","مشاركة الإعلان":"Share listing","إبلاغ":"Report","تاريخ النشر غير متوفر":"Publication date unavailable","نُشر بعد فحص الحماية":"Published after security review","إعلان محلي":"Local listing","المعلن":"Advertiser","وسيلة التواصل غير منشورة":"Contact details are not published","التواصل مع إدارة الدليل":"Contact guide administration","أضف إلى سلة الكتب":"Add to book basket","بطاقة رقمية QR":"QR business card","فتح المصدر":"Open source","تم نسخ تفاصيل الإعلان للمشاركة.":"Listing details copied for sharing.","تعذرت مشاركة الإعلان من هذا الجهاز.":"This device could not share the listing.","لا توجد صور في هذا التصنيف حتى الآن.":"There are no photos in this category yet.","الصور":"Photos","الفيديوهات":"Videos","موثق":"Verified","مركز المديرية":"District centre","محافظة إب • الجمهورية اليمنية":"Ibb Governorate • Yemen","محفوظ على هذا الجهاز":"Saved on this device","موقع السوق وساعات نشاطه تحتاج إلى تأكيد محلي.":"The market location and operating hours need local confirmation."});
  Object.assign(TEXT, {"العزل والقرى الـ22":"22 Sub-districts and villages","القائمة المرجعية":"Reference list","٠":"0","حفظ":"Save","حصن حبيش (جبل حبيش)\n⌄":"Hubaish Fort (Jabal Hubaish)\n⌄","الجامع الكبير في ظُلمة\n⌄":"Grand Mosque of Dhulmah\n⌄","قبل الإسلام • روايات محلية":"Pre-Islamic period • Local accounts","تربط بعض الكتابات المحلية اسم حبيش بأصول حميرية أو سبئية، وتتناقل روايات عن حصون وصهاريج ومدرجات قديمة. لا يتوفر حتى الآن مسح أثري منشور يؤرخ هذه المنشآت في كل مواقع المديرية؛ لذلك يعرض هذا الربط بوصفه فرضية بحثية لا حقيقة محسومة.":"Some local writings connect the name Hubaish with Himyarite or Sabaean origins and recount stories about old forts, cisterns and terraces. No published archaeological survey has yet dated these structures across the district. This connection is therefore presented as a research hypothesis, not an established fact.","القرن الرابع الهجري وما بعده":"From the 4th century AH onward","يقدم كتاب صفة جزيرة العرب إطاراً مهماً لجغرافية اليمن القديمة. وفي حاشية تحقيق محمد الأكوع ترد إحالات إلى اسم حبيش وجبل حبيش ضمن ضبط المواضع. ينبغي التمييز بين نص الهمداني نفسه وبين تعليقات المحقق، وعدم اعتبار الإحالة وحدها دليلاً على حدود المديرية الحديثة.":"The book Sifat Jazirat al-Arab provides an important framework for the historical geography of Yemen. Muhammad Ali al-Akwa‘’s editorial notes refer to the names Hubaish and Jabal Hubaish when identifying locations. The author’s text must be distinguished from the editor’s notes; this reference alone does not establish the boundaries of the modern district.","تورد دراسات صحفية تاريخية ومقتطفات من مذكرات وتقارير معاصرة مقاومة أبناء حبيش للحملة الإمامية سنة 1919م، وتذكر الشيخ محمد عائض العقاب ومواجهات في محيط حبيش. تختلف الروايات في بعض تفاصيل المعارك ومدتها؛ لذا يعرض الحدث مع إحالاته، لا بوصف كل رقم متداول حقيقة متفقاً عليها.":"Historical press studies, excerpts from memoirs and contemporary reports describe Hubaish resistance to the Imamate campaign in 1919 and mention Sheikh Muhammad A’id al-Aqab and clashes around Hubaish. Accounts differ on some details and the duration of the clashes. The event is therefore presented with citations rather than treating every reported figure as settled fact.","1357هـ / نحو 1938م وما بعده":"1357 AH / around 1938 onward","تذكر مادة تاريخية عن مخلاف الحبيشية تغييرات إدارية سنة 1357هـ وربط المنطقة بلواء إب بعد أن كانت تتبع قضاء رداع. وتُعرّف البيانات الإدارية المتاحة ظُلمة مركزاً للمديرية، بينما تسجل قائمة الدليل 22 عزلة. وظلت المدرجات والبن والحبوب جزءاً من النشاط الزراعي في المنطقة.":"A historical account of the al-Hubayshiyya district records administrative changes in 1357 AH and the area’s attachment to Ibb Liwa after previously belonging to Rada‘ District. Available administrative data identifies Dhulmah as the district centre, while this guide lists 22 sub-districts. Terraced farming, coffee and grain cultivation remained part of the local economy.","ميثاق الصون التراثي: توثيق الحالة بالصور والقياسات أولاً، ثم تنفيذ صيانة وقائية بمواد متوافقة مع الأصل مثل النورة والقضاض المنفذ للرطوبة بعد تقييم مختص. تُمنع أعمال الهدم أو استبدال العناصر التاريخية بالإسمنت الحديث، ولا تُجرى معالجة قبل تشخيص سبب التلف ومراجعة مختص في صون المباني التراثية.":"Heritage conservation charter: document the condition with photographs and measurements first. Then carry out preventive maintenance using compatible materials such as lime and breathable qadad after specialist assessment. Demolition or replacement of historic elements with modern cement is prohibited. Treatment must not begin until the cause of deterioration has been assessed by a heritage conservation specialist.","يذكر الجندي دراسة يوسف بن علي بن عبيد الله بن الهيثم فيها، ويذكر تلميذه عبد الرحمن بن عمران. ينسب الأكوع بناء المدرسة وأوقافها إلى قاسم بن حمير الوائلي، بينما يقول الجندي إن منشئيها بعض مشايخ بني وائل دون تسمية فرد.؛ الفقه واللغة العربية بوصفهما المجالين العامين المذكورين في التقرير":"Al-Jundi reports that Yusuf bin Ali bin Ubayd Allah bin al-Haytham studied at the school and names his student Abd al-Rahman bin Imran. Al-Akwa‘ attributes the school’s construction and endowment to Qasim bin Humayr al-Wa’ili, while al-Jundi attributes it to unnamed Bani Wa’il sheikhs. The report generally associates the school with jurisprudence and Arabic.","عزلة بني شبيب – مديرية حبيش · التاريخ غير مثبت في المصادر المتاحة · العزلة: بني شبيب · القائمة المرجعية المجتمعية المحدثة لمشروع دليل حبيش؛ يلزم توثيق مستقل.":"Bani Shabib Sub-district, Hubaish District · No date is established in available sources · Updated community reference list for the Hubaish Guide project; independent documentation is required.","مديرية حبيش – موضع السحول وتبعيته بحاجة إلى تحقق ميداني · التاريخ غير مثبت في المصادر المتاحة · العزلة: غير محددة — بحاجة إلى تحقق ميداني · القائمة المرجعية المجتمعية المحدثة لمشروع دليل حبيش؛ يلزم توثيق مستقل.":"Hubaish District – the location and administrative affiliation of Al-Sahul require field verification · No date is established · Sub-district not determined · Updated community reference list for the Hubaish Guide project; independent documentation is required.","مديرية حبيش – موضع ذي شعيرية وتبعيته بحاجة إلى تحقق ميداني · التاريخ غير مثبت في المصادر المتاحة · العزلة: غير محددة — بحاجة إلى تحقق ميداني · القائمة المرجعية المجتمعية المحدثة لمشروع دليل حبيش؛ يلزم توثيق مستقل.":"Hubaish District – the location and administrative affiliation of Dhi Shu’ayriyah require field verification · No date is established · Sub-district not determined · Updated community reference list for the Hubaish Guide project; independent documentation is required.","العزلة:":"Sub-district:","التاريخ غير مثبت في المصادر المتاحة":"Date not established in available sources","القائمة المرجعية المجتمعية المحدثة لمشروع دليل حبيش":"Updated Hubaish Guide community reference list","يلزم توثيق مستقل":"Independent documentation required","تاريخ التأسيس غير محدد":"Founding date not established","القرنان الخامس والسادس الهجريان":"5th–6th centuries AH","مخطوط أو كتاب مرجعي":"Manuscript or reference book","قبل الإسلام":"Pre-Islamic period","رواية تاريخية محلية":"Local historical account","الفقه واللغة العربية":"Jurisprudence and Arabic","العزلة: شباع":"Sub-district: Shaba","التوقيت المحلي لليمن — Asia/Aden":"Yemen local time — Asia/Aden","إصدارات حبيش":"Hubaish publications","تأكد من الاتصال وحاول مجدداً.":"Check your connection and try again."});
  Object.assign(TEXT, {"قلعة / حصن خدد":"Khudad Castle / Fort","القلعة":"the Castle","جبل الخضراء وقمة نهرة":"Jabal al-Khadra and Nahra Peak","قرية الفراعي ومدرجاتها":"Al-Fara‘i Village and its Terraces","المدرجات والمرتفعات الخضراء في حبيش":"Green Terraces and Highlands of Hubaish","مسجد نهرة وحصن الخضراء":"Nahra Mosque and Al-Khadra Fort","مسجد وقبة الزوم في ظُلمة":"Al-Zum Mosque and Dome in Dhulmah","كريف درداع":"Dardaa Cistern","كريف الوفيت":"Al-Wafit Cistern","الكريف الشمالي غير المسمى بقلعة خدد":"Unnamed Northern Cistern at Khudad Fort","كريف الوفيت في قلعة خدد":"Al-Wafit Cistern at Khudad Fort","قاع السحول":"Al-Sahul Plain","سوق مديرية حبيش الأسبوعي":"Hubaish Weekly Market","قرية عكثب":"Ukthub Village","عزلة":"Sub-district","قرية عزان":"Azan Village","حصن المصينعة":"Al-Masna‘ah Fort","جامع الجعامي":"Al-Jaami Mosque","الجامع الكبير بظُلمة":"Great Mosque of Dhulmah","مركز علمي":"Learning Centre","حلقة النسخ والقراءة في جامع ألخ":"Copying and Reading Circle at Al-Kh Mosque","قراءة سنن الترمذي في ذي أشرق":"Reading Sunan al-Tirmidhi at Dhi Ashraq","علماء قرية صمع بالمشيرق":"Scholars of Sam‘a Village in Al-Mushriq","حصن ذي أشرق":"Dhi Ashraq Fort","جبل الأشعوب":"Jabal al-Ash‘ub","وادي نخلة":"Wadi Nakhlah"});
  Object.assign(TEXT, {"Dardaa Cistern في Musanna’a Wuhaza":"Dardaa Cistern in Musanna’a Wuhaza","Ukthub Village – عزلة Wadi al-Muqab":"Ukthub Village – Wadi al-Muqab Sub-district","Wadi al-Muqab – عزلة Wadi al-Muqab":"Wadi al-Muqab – Wadi al-Muqab Sub-district","Azan Fort – قرية عزان":"Azan Fort – Azan Village","Wuhaza Learning Centre – مركز علمي":"Wuhaza Learning Centre"});
  Object.assign(TEXT, {
    'قبة بين الدور':'Bayn al-Dur Dome',
    'كم عدد العزل':'How many sub-districts?',
    'اقترح جولة':'Suggest a tour',
    'الحصون الموثقة':'Documented forts',
    'تاريخ حبيش':'Hubaish history',
    'عزل حبيش':'Hubaish sub-districts',
    'الطلبات المباشرة في حبيش':'Hubaish direct requests',
    'دليل الاستخدام':'User guide',
    'قراءة الردود صوتياً':'Read replies aloud',
    'ما تاريخ مصنعة وحاظة؟':'What is the history of Musanna’a Wuhaza?',
    'ما تاريخ قبة بين الدور؟':'What is the history of Bayn al-Dur Dome?',
    'كم عدد عزل حبيش؟':'How many sub-districts does Hubaish have?',
    'اقترح جولة من المعالم المنشورة':'Suggest a tour of published landmarks',
    'ما الحصون الموثقة؟':'Which forts are documented?',
    'ماذا نعرف عن تاريخ حبيش؟':'What do we know about Hubaish history?',
    'عرّفني على عزل حبيش':'Tell me about Hubaish sub-districts',
    'مرحباً بك. أبحث في بيانات حبيش المحلية والمحتوى المنشور في الموسوعة، وأوضح مصدر كل معلومة وحدود توثيقها.':'Welcome. I search Hubaish local data and published encyclopedia content, and explain the source and verification limits for each answer.',
    'اسأل عن عزلة أو معلم أو مدرسة أو شخصية أو سوق...':'Ask about a sub-district, landmark, school, notable person or market...',
    'اسأل المساعد عن هذا القسم':'Ask the assistant about this section',
    'إرسال ملاحظة المساعد للإدارة':'Send assistant feedback to the team',
    'إرسال':'Send'
  });
  Object.assign(TEXT, {"الإعلانات المجتمعية تظهر بعد اعتمادها، ودليل المحلات يوضح الأماكن العامة التي عُثر عليها داخل المديرية.":"Community listings appear after approval. The business directory shows public places identified in the district.","دليل محلات وخدمات حبيش":"Hubaish Shops and Services Directory","دليل الأماكن المحلية في مديرية حبيش":"Hubaish District Local Places Directory","أماكن عامة بعناوينها وأرقامها المنشورة عند توفرها. بعض البيانات تحتاج تأكيداً ميدانياً، ويمكن فتح نتيجة المكان في خرائط Google.":"Public places with listed addresses and phone numbers where available. Some details need on-site confirmation. Open a place result in Google Maps.","أماكن عامة":"Public places","تصنيفات السوق":"Market categories","بقالة ومواد غذائية. رقم الاتصال منشور في بطاقة المكان العامة. يُرجى التأكد من ساعات العمل قبل الزيارة.":"Grocery store and food supplies. The phone number appears on the public place listing. Please confirm opening hours before visiting.","بقالة وسوبر ماركت. لا يظهر رقم هاتف عام في بطاقة المكان التي جرى العثور عليها.":"Grocery store and supermarket. No public phone number appears on the place listing found.","سوق محلي ورد في بيانات الأماكن العامة. تأكد من يوم النشاط ومواعيد السوق محلياً قبل التوجه.":"Local market listed in public place data. Confirm its operating day and hours locally before visiting.","بقالة محلية. رقم الاتصال منشور في بطاقة المكان العامة.":"Local grocery store. The phone number appears on the public place listing.","مجمع تسوق وفق تصنيف بطاقة المكان العامة. يُرجى التأكد من المحلات والخدمات الموجودة داخله عند الزيارة.":"Shopping complex according to the public place listing. Confirm which shops and services are operating when you visit.","صيدلية بحسب بطاقة المكان العامة. تواصل هاتفياً للتحقق من الدوام وتوفر الدواء.":"Pharmacy according to the public place listing. Call to confirm opening hours and medicine availability.","خدمة نقل وترحيل وخدمات عامة بحسب بطاقة المكان العامة. يُرجى تأكيد تفاصيل الرحلة والسعر قبل الاتفاق.":"Transport, moving and general services according to the public place listing. Confirm trip details and price before making arrangements.","بقالة محلية. لم يظهر رقم هاتف عام في بطاقة المكان التي جرى العثور عليها.":"Local grocery store. No public phone number appeared on the place listing found.","صيدلية مدرجة في بطاقة مكان عامة. تواصل للتحقق من الاسم الكامل والدوام وتوفر الأدوية.":"Pharmacy listed in a public place record. Contact the pharmacy to confirm its full name, opening hours and medicine availability.","تموينات ومواد غذائية. رقم الاتصال منشور في بطاقة المكان العامة.":"Convenience store and food supplies. The phone number appears on the public place listing.","سوبر ماركت ومواد غذائية. لا يظهر رقم هاتف عام في بطاقة المكان التي جرى العثور عليها.":"Supermarket and food supplies. No public phone number appears on the place listing found.","متجر قطع غيار ومستلزمات سيارات بحسب تصنيف بطاقة المكان العامة.":"Vehicle parts and supplies shop according to the public place listing.","متجر مدرج للعسل اليمني. تواصل للاستفسار عن الأنواع والأحجام والأسعار المتوفرة.":"Yemeni honey shop listed in the directory. Contact the shop to ask about available varieties, sizes and prices.","متجر مواد غذائية مدرج في دليل الأماكن. لا يظهر رقم هاتف عام في البطاقة المتاحة.":"Food shop listed in the places directory. No public phone number appears in the available listing.","تموينات محلية مدرجة في خرائط الأماكن. بيانات الاتصال وساعات العمل غير منشورة.":"Local convenience store listed in place maps. Contact details and opening hours are not published.","بقالة محلية مدرجة في دليل الأماكن. لا يوجد رقم هاتف عام ظاهر.":"Local grocery store listed in the places directory. No public phone number is shown.","متجر بقالة محلي. معلومات الهاتف وساعات العمل غير متاحة في الدليل العام.":"Local grocery store. Phone details and opening hours are not available in the public directory.","تموينات ومواد غذائية مدرجة على الطريق العام. رقم الهاتف يحتاج إلى تأكيد من المحل قبل عرضه للعامة.":"Convenience store and food supplies listed on the main road. The phone number must be confirmed with the shop before public display.","متجر مواد غذائية مدرج على الطريق العام. رقم الاتصال منشور في بطاقة المكان.":"Food shop listed on the main road. The phone number appears on the place listing.","بقالة محلية مدرجة في دليل الأماكن. لا يظهر رقم اتصال عام.":"Local grocery store listed in the places directory. No public contact number is shown.","متجر جملة للمواد الغذائية بحسب التصنيف المنشور. رقم الهاتف يحتاج إلى تأكيد من المحل قبل عرضه للعامة.":"Wholesale food shop according to its published category. The phone number must be confirmed with the shop before public display.","صيدلية مدرجة في دليل الأماكن. تحقق هاتفياً من الدوام وتوفر الدواء قبل الزيارة.":"Pharmacy listed in the places directory. Call to confirm opening hours and medicine availability before visiting.","صيدلية محلية مدرجة في دليل الأماكن. رقم الاتصال منشور في بطاقة المكان.":"Local pharmacy listed in the places directory. The phone number appears on the place listing.","نقطة سوق محلية مدرجة في دليل الأماكن. لا تتوفر قائمة موثقة بالمحلات أو أرقام التجار داخلها.":"Local market site listed in the places directory. No verified list of shops or trader phone numbers is available.","سوبرماركت ومواد غذائية. بيانات المكان منشورة في دليل الأماكن العام. تحقق من توفر الصنف قبل الزيارة.":"Supermarket and food supplies. Place details are listed in the public directory. Check item availability before visiting.","بقالة محلية للمواد الغذائية والاحتياجات اليومية.":"Local grocery store for food and everyday essentials.","تموينات وبقالة محلية وفق تصنيف بطاقة المكان العامة. لا يظهر هاتف عام.":"Local convenience store and grocery according to the public place listing. No public phone number is shown.","صيدلية مدرجة ضمن دليل الأماكن العام. تحقق هاتفياً من الدوام وتوفر الدواء.":"Pharmacy listed in the public places directory. Call to confirm opening hours and medicine availability.","سوق محلي مسجل في دليل الأماكن العام. لم تُنشر تفاصيل ساعات العمل.":"Local market recorded in the public places directory. Opening hours have not been published.","بقالة محلية للمواد الغذائية والاحتياجات اليومية. لا يظهر رقم هاتف عام.":"Local grocery store for food and everyday essentials. No public phone number is shown.","تموينات وسوبرماركت محلي. رقم الهاتف منشور في بطاقة المكان العامة.":"Local convenience store and supermarket. The phone number appears on the public place listing.","صيدلية محلية. اتصل قبل الزيارة للتأكد من توفر الدواء المطلوب.":"Local pharmacy. Call before visiting to confirm that the required medicine is available.","بقالة محلية مدرجة ضمن فئة متاجر المواد الغذائية. لا يظهر هاتف عام.":"Local grocery store listed under food shops. No public phone number is shown.","صيدلية محلية بحسب بطاقة المكان العامة. لا يظهر رقم هاتف عام.":"Local pharmacy according to the public place listing. No public phone number is shown.","متجر إلكترونيات ضمن مديرية حبيش. بيانات البطاقة العامة لا تعرض تفاصيل قائمة الأجهزة أو خدمات الصيانة.":"Electronics shop in Hubaish District. The public listing does not provide details of its product range or repair services.","ورشة خدمة سيارات وتغيير زيوت بحسب تصنيف بطاقة المكان العامة. تحقق من نوع الخدمة والتوفر قبل التوجه.":"Vehicle service and oil-change workshop according to the public place listing. Confirm the service type and availability before travelling.","متجر وخدمات مرتبطة باحتياجات المزارعين. تفاصيل الأصناف والخدمات تحتاج إلى تأكيد مباشر قبل الطلب.":"Shop and services related to farmers’ needs. Confirm available products and services directly before ordering.","موقع تجاري مدرج على خرائط الأماكن ضمن مديرية حبيش. لم يظهر رقم هاتف عام، وتحتاج المحلات والخدمات داخله إلى تأكيد مباشر.":"Commercial site listed on place maps in Hubaish District. No public phone number is shown. Shops and services inside require direct confirmation.","سوبر ماركت مصنف كمتجر مواد غذائية في خرائط الأماكن. رقم الاتصال المنشور في بطاقة المكان.":"Supermarket classified as a food shop in place maps. The phone number appears on the place listing.","بقالة ومواد غذائية مدرجة في خرائط الأماكن. لم يظهر رقم هاتف عام في البطاقة المتاحة.":"Grocery store and food supplies listed in place maps. No public phone number appears in the available listing.","موقع مدرج في خرائط الأماكن باسم السوق المركزي والفرزة. تحقق محلياً من نشاط المحلات وموقع مواقف النقل قبل الاعتماد على تفاصيل الرحلة. رقم الاتصال المنشور في بطاقة المكان.":"Site listed in place maps as the Central Market and Transport Hub. Confirm local shop activity and transport parking before relying on trip details. The phone number appears on the place listing.","موقع تجاري مصنف ضمن مراكز التسوق في خرائط الأماكن. لم تتوفر قائمة بالأنشطة داخله أو رقم اتصال عام.":"Commercial site classified as a shopping centre in place maps. No list of businesses inside or public phone number is available.","اسم وارد ضمن عينة دليل متاجر البقالة في مديرية حبيش (أغسطس 2025). لم يتوفر عنوان دقيق أو رقم هاتف عام في المصدر المفتوح.":"Name included in a sample of grocery listings for Hubaish District (August 2025). The open source provides no exact address or public phone number.","عينة دليل أعمال · أغسطس 2025 · الموقع التفصيلي غير متاح":"Business directory sample · August 2025 · Exact location unavailable","سجل أو عينة دليل عام · يحتاج تأكيداً ميدانياً":"Public directory record or sample · On-site confirmation needed"});
  Object.assign(TEXT, {"لا يوجد وصف إضافي.":"No additional description.","سجل مكان Google Maps · تمت المطابقة في 15 ديسمبر 2026":"Google Maps place record · Matched on 15 December 2026"});
  Object.assign(TEXT, {"ابحث عن عزلة أو قرية أو حصن أو حدث...":"Search for a sub-district, village, fort or event...","سوق حبيش":"Hubaish Market","منتجات الأسر، الحرف، المحلات والإعلانات المنشورة":"Family products, crafts, shops and approved listings","تحديث السوق":"Refresh market","متجر الكتب وتبادل المراجع":"Book shop and reference exchange","إعلانات الكتب المنشورة بموافقة أصحابها فقط. الأسعار ووسائل التواصل تظهر وفق ما يصرح به المعلن.":"Book listings appear only with the owner’s consent. Prices and contact details are shown only as authorised by the advertiser.","السوق المفتوح":"Open market","الإعلانات المجتمعية تظهر بعد اعتمادها، ودليل المحلات يوضح الأماكن العامة التي عُثر عليها داخل المديرية.":"Community listings appear after approval. The business directory shows public places identified in the district.","انضم إلى سوق حبيش":"Join Hubaish Market","دليل الأماكن المحلية في مديرية حبيش":"Hubaish District Local Places Directory","دليل محلات وخدمات حبيش":"Hubaish Shops and Services Directory","أماكن عامة":"Public places","أماكن عامة بعناوينها وأرقامها المنشورة عند توفرها. بعض البيانات تحتاج تأكيداً ميدانياً، ويمكن فتح نتيجة المكان في خرائط Google.":"Public places with listed addresses and phone numbers where available. Some details need on-site confirmation. Open a place result in Google Maps.","فلاتر الكتب وإضافة إعلان":"Book filters and add a listing","تصنيفات السوق":"Market categories","يجري تجهيز السوق…":"Preparing the market…","يجري تحميل الإعلانات المعتمدة…":"Loading approved listings…","يجري تحميل إعلانات الكتب…":"Loading book listings…","يجري تحميل الكتب المعتمدة…":"Loading approved books…","حسابي":"My account","تتصفح كزائر":"Browsing as a guest","يمكنك تسجيل الدخول لمزامنة حسابك.":"Sign in to sync your account.","سجّل الدخول للوصول إلى ملفك ومزامنة المفضلة.":"Sign in to access your profile and sync your favourites.","زائر":"Guest","إدارة الحساب":"Manage account","معلومات الحساب":"Account information","تسجيل الدخول":"Sign in","اللغة":"Language","المظهر":"Appearance","صوت الترحيب عند فتح التطبيق":"Welcome greeting when the app opens","تشغيل التحية الصوتية تلقائياً عند فتح الدليل":"Play the spoken greeting automatically when the guide opens","دليل مديرية حبيش":"Hubaish District Guide","قنوات التواصل":"Contact channels","قنوات التواصل الرسمية":"Official contact channels","تواصل مع إدارة الدليل":"Contact the Guide Team","الإدارة والمتابعة — الخط الأول":"Administration and follow-up — Line 1","الدعم الفني وخدمة المجتمع — الخط الثاني":"Technical support and community services — Line 2","الرقم مخفي من العرض. يمكنك فتح واتساب أو نسخه عند الحاجة.":"The number is hidden. Open WhatsApp or copy it when needed.","بيانات الرقم مخفية. استخدم زر واتساب أو انسخ الرقم عند الحاجة.":"The number is hidden. Open WhatsApp or copy it when needed.","نسخ الرقم":"Copy number","فتح واتساب":"Open WhatsApp","اختيار قناة واتساب":"Choose a WhatsApp channel","اختر قناة واتساب":"Choose a WhatsApp channel","شروط الاستخدام والخصوصية":"Terms of Use and Privacy","إغلاق نافذة اختيار واتساب":"Close WhatsApp channel picker","إعادة تشغيل صوت الترحيب":"Replay welcome greeting","كتم صوت الترحيب أو إعادة تشغيله":"Mute or replay the welcome greeting","قبة مسجد بين الدور":"Bayn al-Dur Mosque and Dome","قبة ومسجد بين الدور":"Bayn al-Dur Mosque and Dome","قبة بين الدور":"Bayn al-Dur Dome","المعالم":"Landmarks","المزيد":"More","نتائج البحث الفورية":"Search results","المعالم والحصون":"Landmarks and forts","التاريخ":"History","العزل":"Sub-districts","الشخصيات":"People","الموسوعة والبيانات المنشورة":"Encyclopedia and published data","سجلات جغرافية قيد التحقق":"Geographic records under review","المراجع والإحصاءات":"References and statistics","مطابقة مباشرة للعزلة":"Direct sub-district match","المصدر:":"Source:","التفاصيل":"Details","فتح البطاقة":"Open record","عرض العزلة":"View sub-district","اسأل المساعد":"Ask the assistant","اسأل المساعد عن هذا القسم":"Ask the assistant about this section","دليل الاستخدام":"User guide","حساب فلكي تقريبي لإحداثيات حبيش. قد تختلف الدقائق عن تقويم المسجد المحلي.":"An astronomical estimate for Hubaish coordinates. Times may differ from the local mosque timetable.","مرجع المواقيت اليومي مؤجل حتى اعتماد المصدر وشروط استخدامه. تبقى البطاقة الأساسية تقديراً حسابياً.":"The daily prayer-time reference is pending source and licensing approval. The current card remains an astronomical estimate."});
  Object.assign(TEXT, {"مجتمع حبيش، الأعلام، المراجع، الاختبار والمساهمات":"Hubaish community, heritage, references, exploration and contributions","الخط الأول":"Line 1","الخط الثاني":"Line 2","تشغيل التحية الصوتية تلقائياً عند فتح الدليل":"Play the spoken greeting automatically when the guide opens","صوت الترحيب":"Welcome greeting","المصادر والمراجع":"Sources and references","المصادر والمراجع ومنهج التوثيق":"Sources, references and documentation method","الكتب والدراسات والإحالات المسجلة وقواعد توثيق الرواية الشفوية.":"Books, studies, recorded references and oral-history documentation rules.","فتح المصادر والمراجع":"Open sources and references","بوابة الوظائف والمهارات":"Jobs and skills portal","فرص منشورة من مصادر معلنة، وبوابات توظيف حسب المنطقة، إضافة إلى إعلانات المجتمع المعتمدة.":"Published opportunities from public sources, regional job portals and approved community listings.","تحديث":"Refresh","بحث":"Search","الرقم الذي يحتاج إلى مراجعة":"Number to review","اكتب سبب الإبلاغ باختصار":"Briefly explain the reason for the report","إرسال البلاغ":"Submit report","الرقم الذي أبلغت عنه (اختياري)":"Reported number (optional)","سبب الإبلاغ":"Reason for report","إلغاء":"Cancel","يصل البلاغ إلى لوحة المشرف العام لمراجعة الرقم.":"The report is sent to the administrator dashboard for number review.","تم استلام بلاغك لمراجعته.":"Your report has been received for review.","جارٍ الإرسال...":"Sending..."});
  const ATTRS=['placeholder','aria-label','title','alt'];
  const originalTextNodes=new WeakMap();
  const trackedTextNodes=new Set();
  const originalAttributes=new WeakMap();
  const trackedAttributeNodes=new Set();
  const originalValues=new WeakMap();
  const trackedValueNodes=new Set();
  const originalElementText=new WeakMap();
  let busy=false,scheduled=false;
  function isEnglish(){return /^en(?:-|$)/i.test(document.documentElement.lang||'')}
  function translateValue(raw){
    const source=String(raw??''),trimmed=source.trim();
    if(!trimmed)return source;
    const translated=Object.prototype.hasOwnProperty.call(TEXT,trimmed)?TEXT[trimmed]:trimmed;
    if(translated===trimmed)return source;
    const start=source.indexOf(trimmed);
    return source.slice(0,start)+translated+source.slice(start+trimmed.length);
  }
  function translateTree(root=document){
    if(busy)return;
    const english=isEnglish();
    busy=true;
    try{
      const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
      const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
      for(const node of nodes){
        const parent=node.parentElement;
        if(!parent||['SCRIPT','STYLE','NOSCRIPT'].includes(parent.tagName))continue;
        const current=node.nodeValue||'';
        let record=originalTextNodes.get(node);
        if(!record){
          record={original:current,rendered:current};
          originalTextNodes.set(node,record);
          trackedTextNodes.add(node);
        }else if(current!==record.rendered){
          record.original=current;
        }
        const next=english?translateValue(record.original):record.original;
        if(current!==next)node.nodeValue=next;
        record.rendered=next;
      }
      const elements=root.querySelectorAll?root.querySelectorAll('*'):[];
      for(const element of elements){
        let savedAttributes=originalAttributes.get(element);
        if(!savedAttributes){
          savedAttributes=new Map();
          originalAttributes.set(element,savedAttributes);
          trackedAttributeNodes.add(element);
        }
        for(const attr of ATTRS){
          const current=element.getAttribute(attr);
          if(current===null)continue;
          let attributeRecord=savedAttributes.get(attr);
          if(!attributeRecord){
            attributeRecord={original:current,rendered:current};
            savedAttributes.set(attr,attributeRecord);
          }else if(current!==attributeRecord.rendered){
            attributeRecord.original=current;
          }
          const next=english?translateValue(attributeRecord.original):attributeRecord.original;
          if(current!==next)element.setAttribute(attr,next);
          attributeRecord.rendered=next;
        }
        if(element.matches?.('input[type="submit"],button')&&element.value){
          let valueRecord=originalValues.get(element);
          if(!valueRecord){
            valueRecord={original:element.value,rendered:element.value};
            originalValues.set(element,valueRecord);
            trackedValueNodes.add(element);
          }else if(element.value!==valueRecord.rendered){
            valueRecord.original=element.value;
          }
          const next=english?translateValue(valueRecord.original):valueRecord.original;
          if(element.value!==next)element.value=next;
          valueRecord.rendered=next;
        }
      }
      for(const node of trackedTextNodes)if(!node.isConnected)trackedTextNodes.delete(node);
      for(const node of trackedAttributeNodes)if(!node.isConnected)trackedAttributeNodes.delete(node);
      for(const node of trackedValueNodes)if(!node.isConnected)trackedValueNodes.delete(node);
    }finally{busy=false}
  }
  function apply(){
    const english=isEnglish();
    translateTree(document);
    const labels=document.querySelectorAll('[data-lost-i18n]');
    const map={title:'Lost & Found',intro:'Report a lost or found item. Contact details remain private.',reporter:'Your name',itemName:'Item name or report title',kind:'Item type',status:'Status',location:'Sub-district or village',date:'Date lost or found',description:'Item description without identity numbers',contact:'Private contact method for the administrator only',consent:'I confirm this report is accurate and agree to its review before publication.',submit:'Submit for review',reports:'Published reports',reportsNote:'Reports appear after security checks. Private contact details are never shown.',all:'All',lost:'Lost',found:'Found'};
    labels.forEach(node=>{
      if(!originalElementText.has(node))originalElementText.set(node,node.textContent);
      const key=node.dataset.lostI18n;
      const original=originalElementText.get(node);
      const next=english?(map[key]||original):original;
      if(node.textContent!==next)node.textContent=next;
    });
    if(english)document.documentElement.dir='ltr';
  }
  window.addEventListener('hubaish:languagechange',apply);
  document.addEventListener('hubaish:languagechange',apply);
  document.addEventListener('DOMContentLoaded',apply,{once:true});
  const observer=new MutationObserver(records=>{
    if(!isEnglish()||scheduled)return;
    scheduled=true;
    queueMicrotask(()=>{scheduled=false;for(const record of records){if(record.type==='characterData')translateTree(record.target.parentElement||document);else for(const added of record.addedNodes||[])if(added.nodeType===1)translateTree(added)}});
  });
  observer.observe(document.documentElement,{childList:true,subtree:true,characterData:true});
  function translateText(value){
    return translateValue(value);
  }
  window.HubaishReleaseI18n={apply,translate:translateTree,text:translateText};
})();
