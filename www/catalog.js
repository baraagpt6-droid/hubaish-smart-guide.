'use strict';
(() => {
  const LANGS=['AR','EN','TR','FR'];
  const I={
    AR:{more:'مجتمع حبيش، الأعلام، المراجع، الاختبار والمساهمات',uzal:'تُعرض العزل الـ22 حسب قائمة مرجعية بانتظار اعتماد المديرية، وتقدم البطاقات لمحة عن المرتفعات والمدرجات الزراعية والموارد المائية.',community:'مديرية حبيش HUBAISH DISTRICT',communityTag:'مجتمع حبيش • +11,068 عضو وفق بيانات المشروع',communityDesc:'مساحة لأبناء حبيش لمشاركة الأخبار والصور والذاكرة المحلية.',join:'انضم إلى المجتمع',copy:'نسخ الرابط',edit:'تعديل الرابط',people:'أعلام وشخصيات مرتبطة بحبيش ومخلاف وحاظة',refs:'مكتبة المراجع والمصادر',quiz:'تحدي معلوماتك عن حبيش',social:'منصات وروابط المجتمع',contrib:'ساهم في إثراء الموسوعة',admin:'لوحة الإشراف المحلية',question:'السؤال',next:'التالي',score:'نتيجتك',restart:'إعادة الاختبار',share:'مشاركة النتيجة',badge:'وسام مستكشف حبيش',preview:'معاينة المرجع',source:'المصدر',translation:'الترجمة التلقائية تستخدم خدمة MyMemory خارجية. يُرسل النص العربي إلى مزود الخدمة وتُحفظ النتيجة في هذا الجهاز فقط. الحصة المجانية محدودة.',compass:'بوصلة استكشاف من مركز ظُلمة',compassNote:'بوصلة بصرية فقط. لا تعرض اتجاهات دقيقة لأن إحداثيات جميع المواقع لم تُتحقق ميدانياً.',ask:'اسأل المساعد',category:['الكل','حصون وقلاع','جبال ومرتفعات','أودية ومياه','مساجد','أسواق شعبية','مدارس تاريخية'],era:['الكل','قديم وإسلامي','تاريخ حديث']},
    EN:{more:'Hubaish community, people, references, quiz and contributions',uzal:'The 22 sub-district names follow a reference list awaiting district confirmation; profiles cover highlands, terraces and water resources.',community:'HUBAISH DISTRICT',communityTag:'Hubaish community • 11,068+ members (project-reported)',communityDesc:'A space for Hubaish residents to share news, photos and local memory.',join:'Join the community',copy:'Copy link',edit:'Edit link',people:'Historical figures linked to Hubaish and Wuhaza',refs:'Reference library and sources',quiz:'Test your Hubaish knowledge',social:'Community platforms and links',contrib:'Contribute to the encyclopedia',admin:'Local administration panel',question:'Question',next:'Next',score:'Your score',restart:'Restart quiz',share:'Share result',badge:'Hubaish Explorer badge',preview:'Preview reference',source:'Source',translation:'Automatic translation uses the external MyMemory service. Arabic text is sent to the provider and results are cached on this device only. The free quota is limited.',compass:'Exploration compass from Dhulmah centre',compassNote:'Visual compass only. Exact bearings are not shown because field coordinates have not been verified for every place.',ask:'Ask assistant',category:['All','Forts and castles','Mountains and highlands','Valleys and water','Mosques','Local markets','Historic schools'],era:['All','Early and Islamic','Modern history']},
    TR:{more:'Hubaish topluluğu, şahsiyetler, kaynaklar, bilgi testi ve katkılar',uzal:'Hubaish 22 bucak listeler; profiller dağlık alanları, tarım teraslarını, kahve ve tahıl üretimini ve su kaynaklarını tanıtır.',community:'HUBAISH DISTRICT',communityTag:'Hubaish topluluğu • 11.068+ üye (proje verisi)',communityDesc:'Hubaish sakinlerinin haber, fotoğraf ve yerel hafızayı paylaşabileceği alan.',join:'Topluluğa katıl',copy:'Bağlantıyı kopyala',edit:'Bağlantıyı düzenle',people:'Hubaish ve Vuhaza ile bağlantılı tarihî şahsiyetler',refs:'Kaynak ve başvuru kütüphanesi',quiz:'Hubaish bilginizi sınayın',social:'Topluluk bağlantıları',contrib:'Ansiklopediye katkı verin',admin:'Yerel yönetim paneli',question:'Soru',next:'Sonraki',score:'Puanınız',restart:'Testi yeniden başlat',share:'Sonucu paylaş',badge:'Hubaish Kaşifi rozeti',preview:'Kaynağı önizle',source:'Kaynak',translation:'Otomatik çeviri harici MyMemory hizmetini kullanır. Arapça metin sağlayıcıya gönderilir ve sonuçlar yalnızca bu cihazda saklanır. Ücretsiz kota sınırlıdır.',compass:'Dhulmah merkezinden keşif pusulası',compassNote:'Yalnızca görsel pusuladır. Her konumun koordinatları doğrulanmadığı için kesin yönler gösterilmez.',ask:'Asistana sor',category:['Tümü','Kaleler','Dağlar','Vadiler ve su','Camiler','Yerel pazarlar','Tarihî okullar'],era:['Tümü','Eski ve İslam dönemi','Modern tarih']},
    FR:{more:'Communauté, personnalités, références, quiz et contributions',uzal:'Hubaish compte 22 sous-districts. Les fiches présentent les reliefs, terrasses agricoles, cultures de café et de céréales, ainsi que les ressources en eau.',community:'HUBAISH DISTRICT',communityTag:'Communauté Hubaish • 11 068+ membres (donnée du projet)',communityDesc:'Un espace où les habitants partagent actualités, photos et mémoire locale.',join:'Rejoindre la communauté',copy:'Copier le lien',edit:'Modifier le lien',people:'Personnalités liées à Hubaish et Wuhaza',refs:'Bibliothèque de références',quiz:'Testez vos connaissances sur Hubaish',social:'Liens communautaires',contrib:'Contribuer à l’encyclopédie',admin:'Panneau d’administration local',question:'Question',next:'Suivant',score:'Votre score',restart:'Recommencer le quiz',share:'Partager le résultat',badge:'Badge Explorateur de Hubaish',preview:'Aperçu de la référence',source:'Source',translation:'La traduction automatique utilise le service externe MyMemory. Le texte arabe est transmis au fournisseur et les résultats sont conservés sur cet appareil uniquement. Le quota gratuit est limité.',compass:'Boussole d’exploration depuis Dhulmah',compassNote:'Boussole visuelle uniquement. Les directions exactes ne sont pas affichées car les coordonnées ne sont pas vérifiées pour chaque lieu.',ask:'Demander à l’assistant',category:['Tout','Forts et châteaux','Montagnes','Vallées et eau','Mosquées','Marchés locaux','Écoles historiques'],era:['Tout','Ancien et islamique','Histoire moderne']}
  };
  const D=[
    ['الناحية', "Al-Nahiyah", "En-Nahiye", "Al-Nahiyah", "القرى والمجتمع", "Settlements and community", "Yerleşimler ve topluluk", "Villages et communauté"],
    ['بني شبيب', "Bani Shabib", "Bani Şabib", "Bani Shabib", "المرتفعات والمدرجات", "Highlands and terraces", "Yüksek kesimler ve teraslar", "Hauts reliefs et terrasses"],
    ['قحزة', "Qahzah (Jahzah)", "Kahza (Cehza)", "Qahzah (Jahzah)", "الحقول والمواضع الريفية", "Fields and rural places", "Tarlalar ve kırsal yerler", "Champs et lieux ruraux"],
    ['العارضة', "Al-Aridah", "El-Arida", "Al-Aridah", "التراث والمرتفعات", "Heritage and highlands", "Miras ve yüksek kesimler", "Patrimoine et hauts reliefs"],
    ['المشيرق', "Al-Mushriq", "El-Muşrik", "Al-Mushriq", "القمم والممرات", "Peaks and passes", "Zirveler ve geçitler", "Sommets et cols"],
    ['الصدر', "Al-Sadr", "Es-Sadr", "Al-Sadr", "المنحدرات والحقول", "Slopes and fields", "Yamaçlar ve tarlalar", "Versants et champs"],
    ['ربع ظلمة', "Rub' Dhulmah", "Rub' Dhulmah", "Rub' Dhulmah", "محيط المركز الإداري", "Administrative centre area", "İdari merkez çevresi", "Environs du centre administratif"],
    ['كومان', "Kuman", "Kuman", "Kuman", "المشهد الريفي", "Rural landscape", "Kırsal görünüm", "Paysage rural"],
    ['شباع', "Shaba'", "Şaba'", "Shaba'", "المرتفعات الريفية", "Rural highlands", "Kırsal yüksek kesimler", "Hauts plateaux ruraux"],
    ['الوطئة', "Al-Wat'ah (Al-Watnah)", "El-Vat'a (El-Vatna)", "Al-Wat'ah (Al-Watnah)", "القرى والسهول الزراعية", "Rural settlements and fields", "Kırsal yerleşimler ve tarlalar", "Villages et terres cultivées"],
    ['الدارحي', "Al-Dharahi (Al-Zarahi)", "Ed-Darahi (Ez-Zarahi)", "Al-Dharahi (Al-Zarahi)", "الحقول والمدرجات", "Fields and terraces", "Tarlalar ve teraslar", "Champs et terrasses"],
    ['جبل عميقة', "Jabal Ameqa (Jabal Anqa)", "Cebel Amika (Anka)", "Jabal Ameqa (Anqa)", "القمم ومسارات المياه", "Peaks and water routes", "Zirveler ve su yolları", "Sommets et voies d’eau"],
    ['الجعافرة', "Al-Ja'afira", "El-Caafira", "Al-Ja'afira", "الموارد الريفية", "Rural resources", "Kırsal kaynaklar", "Ressources rurales"],
    ['التفادي', "Al-Tafadi", "Et-Tefadi", "Al-Tafadi", "المشهد الجبلي", "Mountain landscape", "Dağlık görünüm", "Paysage montagneux"],
    ['بني معين', "Bani Mu'ayn", "Bani Muayn", "Bani Mu'ayn", "المدرجات والحقول", "Terraces and fields", "Teraslar ve tarlalar", "Terrasses et champs"],
    ['صائر', "Sa'ir", "Sair", "Saïr", "الممرات والقرى", "Routes and settlements", "Yollar ve yerleşimler", "Routes et villages"],
    ['بني الضاحتين', "Bani al-Dahiyatayn", "Beni ed-Dahiyatayn", "Bani al-Dahiyatayn", "القرى والحقول", "Settlements and fields", "Yerleşimler ve tarlalar", "Villages et champs"],
    ['جبل خضراء', "Jabal Khadra", "Cebel Hadra", "Jabal Khadra", "المنحدرات الزراعية", "Cultivated slopes", "Ekili yamaçlar", "Versants cultivés"],
    ['السلق', "Al-Salaq", "Al-Salak", "Al-Salaq", "الممرات الريفية", "Rural routes", "Kırsal yollar", "Chemins ruraux"],
    ['الفراعى', "Al-Fara'i", "El-Ferai", "Al-Fara'i", "الزراعة الجبلية", "Mountain agriculture", "Dağ tarımı", "Agriculture de montagne"],
    ['وادي المعقاب', "Wadi al-Aqab", "Vadi el-Akab", "Wadi al-Aqab", "الأودية ومجاري المياه", "Valleys and watercourses", "Vadiler ve su yatakları", "Vallées et cours d’eau"],
    ['تقيل العقاب', "Naqil al-Aqab", "Nakil el-Akab", "Naqil al-Aqab", "الممرات الجبلية", "Mountain pass", "Dağ geçidi", "Col de montagne"],
  ]; const PN={
    p2:['حصن حبيش (جبل حبيش)','Hubaish Fort (Mount Hubaish)','Hubaish Kalesi (Hubaish Dağı)','Fort de Hubaish (mont Hubaish)'],
    p3:['الجامع الكبير في ظُلمة','Great Mosque of Dhulmah','Dhulmah Ulu Camii','Grande mosquée de Dhulmah'],
    p4:['وادي الدُّور ومدرجات البن','Wadi al-Dur and coffee terraces','Wadi al-Dur ve kahve terasları','Wadi al-Dur et terrasses de café'],
    p5:['حصن العارضة','Al-Aridah Fort','Al-Aridah Kalesi','Fort d’Al-Aridah'],
    p6:['حصن المنار','Al-Manar Fort','Al-Manar Kalesi','Fort d’Al-Manar'],
    p7:['حصن الشرف','Al-Sharaf Fort','Al-Sharaf Kalesi','Fort d’Al-Sharaf'],
    p8:['جبل عميقة','Jabal Ameqa','Jabal Ameqa Dağı','Mont Jabal Ameqa'],
    p9:['جبل خضراء','Jabal Khadra','Jabal Khadra Dağı','Mont Jabal Khadra'],
    p10:['مرتفعات ظُلمة','Dhulmah Highlands','Dhulmah Yüksek Kesimleri','Hauts reliefs de Dhulmah'],
    p11:['جبل بني شبيب','Bani Shabib Mountain','Bani Shabib Dağı','Montagne de Bani Shabib'],
    p13:['وادي الشعيب','Wadi al-Shuaib','Wadi al-Shuaib Vadisi','Vallée de Wadi al-Shuaib'],
    p14:['غيول حبيش الموسمية','Seasonal springs of Hubaish','Hubaish Mevsimlik Su Kaynakları','Sources saisonnières de Hubaish'],
    p16:['المساجد العلمية القديمة في بني سيف والأشعوب','Historic mosques of Bani Saif and Al-Ashub','Bani Saif ve Al-Ashub’un Tarihî Camileri','Mosquées historiques de Bani Saif et Al-Ashub'],
    p17:['حصن ذي أشرق','Dhi Ashraq Fort','Dhi Ashraq Kalesi','Fort de Dhi Ashraq'],
    p18:['جبل الأشعوب','Jabal Al-Ashub','Jabal Al-Ashub Dağı','Mont Jabal Al-Ashub'],
    p19:['وادي نخلة','Wadi Nakhlah','Wadi Nakhlah Vadisi','Vallée de Wadi Nakhlah']
  };
  const PLOC={
    p2:['جبل حبيش — الموقع الدقيق قيد التحقق','Mount Hubaish — exact site under verification','Hubaish Dağı — kesin konum doğrulanıyor','Mont Hubaish — emplacement exact à vérifier'],
    p3:['مركز ظُلمة — العنوان التفصيلي قيد التوثيق','Dhulmah centre — detailed address pending documentation','Dhulmah merkezi — ayrıntılı adres belgelenecek','Centre de Dhulmah — adresse détaillée à documenter'],
    p4:['وادي الدُّور — يحتاج تحديد حدوده','Wadi al-Dur — boundaries need mapping','Wadi al-Dur — sınırları haritalanmalı','Wadi al-Dur — limites à cartographier'],
    p5:['عزلة العارضة — الموضع الدقيق يحتاج تحققاً','Al-Aridah sub-district — exact site needs verification','Al-Aridah bucağı — kesin konum doğrulanmalı','Sous-district d’Al-Aridah — site exact à vérifier'],
    p6:['الموقع والعزلة بحاجة إلى تأكيد','Location and sub-district require confirmation','Konum ve bucak doğrulanmalı','Lieu et sous-district à confirmer'],
    p7:['الموقع والعزلة بحاجة إلى تأكيد','Location and sub-district require confirmation','Konum ve bucak doğrulanmalı','Lieu et sous-district à confirmer'],
    p8:['عميقة — يلزم تثبيت نقطة القمة','Ameqa — summit point needs confirmation','Ameqa — zirve noktası doğrulanmalı','Ameqa — point du sommet à confirmer'],
    p9:['عزلة جبل خضراء — الارتفاع قيد التحقق','Jabal Khadra sub-district — elevation under verification','Jabal Khadra bucağı — yükseklik doğrulanıyor','Sous-district de Jabal Khadra — altitude à vérifier'],
    p10:['محيط مركز ظُلمة','Around Dhulmah centre','Dhulmah merkezi çevresi','Autour du centre de Dhulmah'],
    p11:['بني شبيب — يلزم التحقق من الامتداد','Bani Shabib — extent requires verification','Bani Shabib — sınırları doğrulanmalı','Bani Shabib — étendue à vérifier'],
    p12:['الروافد العليا — المسار يحتاج مطابقة','Upper tributaries — route needs map matching','Yukarı kollar — güzergâh haritayla eşleştirilmeli','Cours supérieurs — tracé à vérifier sur carte'],
    p13:['الموقع التفصيلي قيد التحقق','Detailed location under verification','Ayrıntılı konum doğrulanıyor','Emplacement détaillé à vérifier'],
    p14:['مواضع متعددة — تحتاج حصر المواقع','Several sites — location inventory needed','Birden çok alan — konum envanteri gerekli','Plusieurs sites — inventaire des lieux nécessaire'],
    p16:['بني سيف والأشعوب — المواقع الفردية غير محصورة','Bani Saif and Al-Ashub — individual sites not inventoried','Bani Saif ve Al-Ashub — tekil yerler henüz sayılmadı','Bani Saif et Al-Ashub — sites individuels non recensés'],
    p17:['موضع ذي أشرق','Dhi Ashraq site','Dhi Ashraq mevkii','Site de Dhi Ashraq'],
    p18:['منطقة الأشعوب','Al-Ashub area','Al-Ashub bölgesi','Région d’Al-Ashub'],
    p19:['موضع وادي نخلة','Wadi Nakhlah site','Wadi Nakhlah mevkii','Site du Wadi Nakhlah']
  };
  const CAT_BODY={
    EN:{fort:'A fort or castle name in the local heritage inventory. This profile invites community photographs, a mapped location and architectural records before a specific date or elevation is stated.',mountain:'A mountain name in the local landscape inventory. Field records can add mapped peaks, paths, nearby terraces and water sources.',valley:'A valley or watercourse in the local landscape record. Seasonal flow, tributaries, adjoining farms and place names should be added from verified observations.',mosque:'A religious heritage site in the local inventory. Inscriptions, waqf records, photographs and repair histories can help document its story.',school:'A historical educational institution recorded in a cited source. The school’s full curriculum is not assumed unless a source states it.'},
    TR:{fort:'Yerel miras envanterinde bulunan bir kale adıdır. Belirli bir tarih veya yükseklik verilmeden önce fotoğraflar, harita konumu ve mimari kayıtlar eklenmelidir.',mountain:'Yerel coğrafya envanterindeki bir dağ adıdır. Saha kayıtları zirveleri, yolları, terasları ve su kaynaklarını haritalandırabilir.',valley:'Yerel coğrafya kaydında bulunan bir vadi veya su yatağıdır. Mevsimlik akış, kollar ve komşu tarlalar doğrulanmış gözlemlerle eklenmelidir.',mosque:'Yerel envanterdeki dinî miras alanıdır. Kitabeler, vakıf kayıtları ve fotoğraflar tarihini belgelemeye yardımcı olabilir.',school:'Kaynakta adı geçen tarihî bir eğitim kurumudur. Kaynak açıkça belirtmedikçe okulun tüm müfredatı varsayılmaz.'},
    FR:{fort:'Un nom de fort figurant dans l’inventaire patrimonial local. Des photographies, une localisation cartographique et des archives architecturales sont nécessaires avant d’indiquer une date ou une altitude.',mountain:'Un nom de montagne dans l’inventaire paysager local. Des relevés peuvent ajouter sommets, chemins, terrasses et sources d’eau.',valley:'Une vallée ou un cours d’eau de l’inventaire local. Débit saisonnier, affluents et terres voisines doivent être ajoutés à partir d’observations vérifiées.',mosque:'Un site religieux de l’inventaire local. Inscriptions, registres de waqf et photographies peuvent documenter son histoire.',school:'Un établissement d’enseignement historique mentionné dans une source citée. Son programme complet n’est pas supposé sans preuve.'}
  };
  const HISTORY={
    h1:{AR:['الجذور القديمة والحصون والصهاريج','قبل الإسلام • روايات محلية'],EN:['Early roots, forts and cisterns','Before Islam • local accounts'],TR:['Eski kökler, kaleler ve sarnıçlar','İslam öncesi • yerel anlatılar'],FR:['Origines anciennes, forts et citernes','Avant l’islam • récits locaux']},
    h2:{AR:['حبيش في شروح كتب الهمداني','القرن الرابع الهجري وما بعده'],EN:['Hubaish in the commentaries on al-Hamdani','4th century AH and later'],TR:['El-Hemdânî şerhlerinde Hubaish','Hicrî 4. yüzyıl ve sonrası'],FR:['Hubaish dans les commentaires d’al-Hamdani','IVe siècle de l’Hégire et après']},
    h4:{AR:['المساجد والمدارس والحركة العلمية','العصور الإسلامية • رواية محلية'],EN:['Mosques, schools and learning','Islamic centuries • local memory'],TR:['Camiler, medreseler ve ilim hayatı','İslam yüzyılları • yerel hafıza'],FR:['Mosquées, écoles et savoir','Siècles islamiques • mémoire locale']},
    h5:{AR:['انتفاضة حبيش ضد الحكم الإمامي','أبريل–مايو 1919م'],EN:['The Hubaish uprising','April–May 1919'],TR:['Hubaish Ayaklanması','Nisan–Mayıs 1919'],FR:['Le soulèvement de Hubaish','Avril–mai 1919']},
    h6:{AR:['التحول الإداري وظُلمة والعزل','1357هـ / نحو 1938م وما بعده'],EN:['Administrative change and Dhulmah','1357 AH / around 1938 and later'],TR:['İdari değişim ve Dhulmah','1357 H / yaklaşık 1938 ve sonrası'],FR:['Évolution administrative et Dhulmah','1357 H / vers 1938 et après']},
    h7:{AR:['محمد عائض العقاب والحشد المحلي','مايو–يونيو 1915م'],EN:['Muhammad A’id al-Aqab and local mobilisation','May–June 1915'],TR:['Muhammed A’id el-Akab ve yerel seferberlik','Mayıs–Haziran 1915'],FR:['Muhammad A’id al-Aqab et la mobilisation locale','Mai–juin 1915']}
  };
  const HISTORY_BODY={
    h1:{EN:'Some local accounts connect Hubaish with ancient Himyarite or Sabaean origins and recount forts, cisterns and terraces. Archaeological surveys are needed to date these remains.',TR:'Bazı yerel anlatılar Hubaish’i eski Himyerî veya Sebeî kökenlerle ilişkilendirir ve kaleler, sarnıçlar ile teraslardan söz eder. Bu kalıntıların tarihlenmesi için arkeolojik araştırma gerekir.',FR:'Certains récits locaux relient Hubaish à des origines himyarites ou sabéennes et évoquent forts, citernes et terrasses. Des études archéologiques sont nécessaires pour dater ces vestiges.'},
    h2:{EN:'Sifat Jazirat al-Arab provides a framework for Yemen’s historical geography. An editor’s note refers to Hubaish and Mount Hubaish; it should not be confused with al-Hamdani’s original text.',TR:'Sifat Jazirat al-Arab, Yemen’in tarihî coğrafyası için bir çerçeve sunar. Editör notu Hubaish ve Hubaish Dağı’na değinir; bu not el-Hemdânî’nin özgün metniyle karıştırılmamalıdır.',FR:'Sifat Jazirat al-Arab offre un cadre pour la géographie historique du Yémen. Une note de l’éditeur évoque Hubaish et le mont Hubaish; elle ne doit pas être confondue avec le texte original.'},
    h5:{EN:'Historical articles describe resistance in Hubaish against the Imamate campaign in 1919 and name Sheikh Muhammad A’id al-Aqab. Some details of the clashes differ between accounts.',TR:'Tarihî yazılar 1919’da Hubaish’te İmamlık kuvvetlerine karşı direnişi aktarır ve Şeyh Muhammed A’id el-Akab’ın adını verir. Çatışmaların bazı ayrıntıları kaynaklara göre farklıdır.',FR:'Des articles historiques décrivent la résistance de Hubaish à la campagne imamite en 1919 et citent le cheikh Muhammad A’id al-Aqab. Certains détails des affrontements divergent.'},
    h6:{EN:'A local historical account describes administrative changes in 1357 AH and the district’s later connection with Ibb. This guide lists Dhulmah as the centre and records 22 sub-districts.',TR:'Yerel bir tarih anlatısı 1357 H’deki idari değişiklikleri ve bölgenin daha sonra İbb’ye bağlanmasını aktarır. Bu rehber Dhulmah’ı merkez ve 22 bucağı idari birimler olarak listeler.',FR:'Un récit historique local décrit des changements administratifs en 1357 H et le rattachement ultérieur du district à Ibb. Ce guide indique Dhulmah comme centre et recense 22 sous-districts.'},
    h7:{EN:'Yusuf Bey Hasan’s account names Haji Muhammad Aqab among local leaders who gathered men from the central highlands for the campaign toward Lahij in 1915. This episode is separate from the 1919 uprising.',TR:'Yusuf Bey Hasan’ın anlatısı, 1915’te Lahic yönündeki sefer için orta dağlık bölgelerden asker toplayan yerel önderler arasında Hacı Muhammed Akab’ı anar. Bu olay 1919 ayaklanmasından ayrıdır.',FR:'Le récit de Yusuf Bey Hasan cite Haji Muhammad Aqab parmi les chefs locaux ayant mobilisé des hommes des hauts plateaux centraux pour la campagne vers Lahij en 1915. Cet épisode est distinct du soulèvement de 1919.'}
  };
  const PEOPLE=[
    {n:['الشيخ محمد عائض العقاب','Sheikh Muhammad A’id al-Aqab','Şeyh Muhammed A’id el-Akab','Cheikh Muhammad A’id al-Aqab'],r:['قائد انتفاضة حبيش عام 1919م','Leader of the 1919 Hubaish uprising','1919 Hubaish ayaklanmasının önderi','Chef du soulèvement de Hubaish en 1919'],b:['تذكره دراسة تاريخية قائداً لانتفاضة حبيش سنة 1919م، ويرد اسم محمد عقاب في رواية عن الحشد المحلي سنة 1915م.','A historical study identifies him as a leader of the 1919 Hubaish uprising. Yusuf Bey Hasan’s account also names Muhammad Aqab in local mobilisation in 1915.','Tarihî bir çalışma onu 1919 Hubaish ayaklanmasının lideri olarak tanımlar. Yusuf Bey Hasan’ın anlatısında 1915’teki seferberlikte de adı geçer.','Une étude historique le présente comme chef du soulèvement de Hubaish en 1919. Le récit de Yusuf Bey Hasan cite aussi son rôle dans la mobilisation locale en 1915.'],u:'https://www.alsahil.net/news22808.html',s:'الساحل الغربي'},
    {n:['عيسى بن إبراهيم الربعي الوحاظي','Isa ibn Ibrahim al-Rubai al-Wuhazi','İsa bin İbrahim er-Rubai el-Vuhazi','Isa ibn Ibrahim al-Rubai al-Wuhazi'],r:['لغوي وأديب منسوب إلى وحاظة','Linguist and writer associated with Wuhaza','Vuhaza ile ilişkilendirilen dil bilgini','Linguiste associé à Wuhaza'],b:['تذكر الحاشية عيسى بن إبراهيم الربعي الوحاظي مؤلفاً لنظام الغريب، وتذكر أن وحاظة شملت جبل حبيش وأغواره.','The commentary names Isa ibn Ibrahim al-Rubai al-Wuhazi as author of Nizam al-Gharib and says Wuhaza included Mount Hubaish and its valleys.','Not, İsa bin İbrahim er-Rubai el-Vuhazi’yi Nizam al-Gharib yazarı olarak anar ve Vuhaza’nın Hubaish Dağı’nı kapsadığını belirtir.','La note cite Isa ibn Ibrahim al-Rubai al-Wuhazi comme auteur de Nizam al-Gharib et indique que Wuhaza englobait le mont Hubaish.'],u:'https://ablibrary.net/book_content/b/9942/156',s:'صفة جزيرة العرب — حاشية التحقيق'},
    {n:['إسماعيل بن إبراهيم الوحاظي','Ismail ibn Ibrahim al-Wuhazi','İsmail bin İbrahim el-Vuhazi','Ismail ibn Ibrahim al-Wuhazi'],r:['عالم لغوي من وحاظة','Language scholar associated with Wuhaza','Vuhaza ile ilişkili dil âlimi','Savant en langue associé à Wuhaza'],b:['تذكر الحاشية إسماعيل بن إبراهيم الوحاظي وتشير إلى قصيدته اللغوية قيد الأوابد ضمن الحركة العلمية في وحاظة وجبل حبيش.','The commentary names Ismail ibn Ibrahim al-Wuhazi and refers to his linguistic poem Qayd al-Awabid in its account of scholarship around Wuhaza and Mount Hubaish.','Not, İsmail bin İbrahim el-Vuhazi’yi anar ve Qayd al-Awabid adlı şiirine değinir.','La note mentionne Ismail ibn Ibrahim al-Wuhazi et son poème Qayd al-Awabid.'],u:'https://ablibrary.net/book_content/b/9942/156',s:'صفة جزيرة العرب — حاشية التحقيق'}
    ,
    {n:['السلطان أسعد بن وائل الحميري','Sultan As\'ad ibn Wa\'il al-Himyari','Sultan Asad bin Wa\'il el-Himyari','Sultan As\'ad ibn Wa\'il al-Himyari'],r:['زعيم إمارة بني وائل في القرن الخامس الهجري','Leader of the Bani Wa\'il emirate in the fifth Hijri century','Beşinci hicrî yüzyılda Beni Vail emirliğinin lideri','Chef de l’émirat Bani Wa\'il au Ve siècle de l’Hégire'],b:['يرتبط في الروايات التاريخية بحصن يريس وإمارة بني وائل، وتذكر المادة المحلية دفنه في جامع الجعامي. لا يحدد الدليل سنة وفاة دقيقة.','Historical accounts associate him with Yaris Fort and the Bani Wa\'il emirate, and report his burial at Al-Jaami Mosque. No exact death year is established here.','Tarihî anlatılar onu Yaris Kalesi ve Beni Vail emirliğiyle ilişkilendirir; Al-Jaami Camii’ne defnedildiği aktarılır. Kesin ölüm yılı belirlenmemiştir.','Les récits historiques le relient au fort de Yaris et à l’émirat Bani Wa\'il; son inhumation à la mosquée Al-Jaami est rapportée. Aucune année exacte n’est établie.'],u:'https://www.thu-raein.com/index.php/ar/makhaleef-ar/hubaish-district-ar?id=17&view=category',s:'عمارة اليمني والأكوع والجندي — نقل محلي'}, 
    {n:['الشيخ قاسم بن حمير الوائلي','Shaykh Qasim ibn Humayr al-Wa\'ili','Şeyh Kasım bin Humeyr el-Vaili','Cheikh Qasim ibn Humayr al-Wa\'ili'],r:['واقف مدرسة الزواحي بحسب الأكوع','Al-Zawahi School patron according to al-Akwa\'i','Al-Akwa\'i’ye göre Al-Zawahi Okulu vakfedicisi','Mécène de l’école d’al-Zawahi selon al-Akwa\'i'],b:['ينسب الأكوع إليه بناء مدرسة الزواحي وأوقافها. ويذكر الجندي أن المدرسة أحدثها بعض مشايخ بني وائل من غير أن يسمي شخصاً بعينه؛ لذلك تحفظ الروايتان منفصلتين.','Al-Akwa\'i attributes Al-Zawahi School and its endowments to him. Al-Jundi says it was established by some Bani Wa\'il shaykhs without naming an individual; the accounts remain separate.','Al-Akwa\'i okulu ve vakıflarını ona atfeder. Al-Jundi ise adı belirtilmeyen bazı Beni Vail şeyhlerinin kurduğunu söyler; iki anlatı ayrı tutulur.','Al-Akwa\'i lui attribue l’école et ses biens de fondation. Al-Jundi parle de certains cheikhs Bani Wa\'il sans nommer une personne; les récits restent distincts.'],u:'https://ablibrary.net/book_content/b/13555/431?lang=ar',s:'الأكوع، المدارس الإسلامية؛ الجندي، السلوك ص 431'},
    {n:['المهندس صادق محمد محمد الناهي','Engineer Sadiq Mohammed Mohammed al-Nahi','Mühendis Sadık Muhammed Muhammed en-Nahi','Ingénieur Sadiq Mohammed Mohammed al-Nahi'],r:['مهندس بترول ومؤسس مبادرة مديرية حبيش الطبيعة والإنسان','Petroleum engineer and founder of Hubaish Nature and People','Petrol mühendisi ve Hubaish Nature and People girişiminin kurucusu','Ingénieur pétrolier et fondateur de l’initiative Hubaish Nature et People'],b:['من أبناء قرية حضار في عزلة جبل عميقة بمديرية حبيش. يعمل في قطاع النفط والغاز منذ عام 2000، وأطلق في أكتوبر 2020 مبادرة «مديرية حبيش الطبيعة والإنسان» لتوثيق التراث وخدمة المجتمع المحلي عبر الحلول الرقمية والمعرفية.','From Hadhar village in Jabal Amiqa sub-district, Hubaish District. He has worked in the oil and gas sector since 2000 and launched the “Hubaish District: Nature and People” initiative in October 2020 to document heritage and serve the local community through digital and knowledge-based solutions.','Hubaish ilçesindeki Jabal Amiqa alt bölgesinde bulunan Hadhar köyündendir. 2000 yılından beri petrol ve gaz sektöründe çalışır; Ekim 2020’de mirası belgelemek ve dijital çözümlerle yerel topluma hizmet etmek için “Hubaish District: Nature and People” girişimini başlatmıştır.','Originaire du village de Hadhar, dans le sous-district de Jabal Amiqa, district de Hubaish. Il travaille dans le secteur pétrolier et gazier depuis 2000 et a lancé en octobre 2020 l’initiative « Hubaish District: Nature and People » pour documenter le patrimoine et servir la communauté locale grâce aux solutions numériques.'],u:'',s:'عدن الغد 2020 — رابط المقال الأصلي مطلوب'},
    {n:['الفقيه زيد بن الحسن الفائشي الحميري','Jurist Zayd ibn al-Hasan al-Fa\'ishi al-Himyari','Fakih Zeyd bin el-Hasan el-Faişi el-Himyari','Le juriste Zayd ibn al-Hasan al-Fa\'ishi al-Himyari'],r:['فقيه من وحاظة ومؤلف «التهذيب»','Jurist of Wuhaza and author of al-Tahdhib','Vuhaza fakihi ve al-Tahdhib yazarı','Juriste de Wuhaza et auteur d’al-Tahdhib'],b:['ينسب إلى وحاظة ويذكر له كتاب «التهذيب» في الفقه. وتروي المصادر أن له خزانة فقهية قيل إنها ضمت نحو 500 كتاب؛ وهي خزانة منسوبة إليه وليست إثباتاً أن جميع الكتب كانت مكتبة عامة للهجرة.','Associated with Wuhaza and credited with al-Tahdhib on jurisprudence. Sources attribute a collection of about 500 legal books to him; this is not presented as a public library belonging to the learning centre.','Vuhaza ile ilişkilendirilir ve fıkıh alanında al-Tahdhib adlı eserle anılır. Yaklaşık 500 hukuk kitabından oluşan bir koleksiyon kendisine atfedilir; bu, merkezin ortak kütüphanesi olarak sunulmaz.','Associé à Wuhaza et crédité d’al-Tahdhib en jurisprudence. Les sources lui attribuent une collection d’environ 500 livres de droit, sans la présenter comme une bibliothèque publique de l’établissement.'],u:'https://www.thu-raein.com/index.php/ar/makhaleef-ar/hubaish-district-ar?id=17&view=category',s:'الأفضل العباس الرسولي، العطايا السنية؛ الأكوع، هجر العلم ومعاقله'}
  ];
  const REFS=[
    {t:['صفة جزيرة العرب — الحسن الهمداني','Sifat Jazirat al-Arab — al-Hamdani','Sifat Jazirat al-Arab — el-Hemdânî','Sifat Jazirat al-Arab — al-Hamdani'],d:['مصدر جغرافي يمني قديم. تُستخدم هنا حاشية التحقيق مع الفصل بين المتن والحاشية.','An early Yemeni geographical source. This guide distinguishes the editor’s note from the original text.','Eski bir Yemen coğrafya kaynağı. Rehber editör notunu ana metinden ayrı ele alır.','Une ancienne source géographique yéménite. Le guide distingue la note du texte original.'],q:'في القرن الثامن الهجري',l:['حاشية المحقق — صفحة 197','Editor’s note — page 197','Editör notu — sayfa 197','Note de l’éditeur — page 197'],u:'https://ablibrary.net/book_content/b/9942/205',s:'تحقيق محمد الأكوع'},
    {t:['صفة جزيرة العرب — جبل حبيش ووحاظة','Sifat Jazirat al-Arab — Mount Hubaish and Wuhaza','Sifat Jazirat al-Arab — Hubaish Dağı ve Vuhaza','Sifat Jazirat al-Arab — mont Hubaish et Wuhaza'],d:['تذكر الحاشية جبل حبيش ووحاظة وأعلاماً لغويين منسوبين إليها.','The note discusses Mount Hubaish and Wuhaza and names scholars associated with the area.','Not, Hubaish Dağı ve Vuhaza’dan ve bölgeyle ilişkili âlimlerden söz eder.','La note évoque le mont Hubaish, Wuhaza et des lettrés associés à la région.'],q:'عامرة بالعلماء والأعيان والأدباء',l:['حاشية المحقق — صفحة 156','Editor’s note — page 156','Editör notu — sayfa 156','Note de l’éditeur — page 156'],u:'https://ablibrary.net/book_content/b/9942/156',s:'تحقيق محمد الأكوع'},
    {t:['انتفاضة حبيش 1919م — الساحل الغربي','The 1919 Hubaish uprising — Al-Sahil Al-Gharbi','1919 Hubaish ayaklanması — Al-Sahil Al-Gharbi','Le soulèvement de Hubaish en 1919 — Al-Sahil Al-Gharbi'],d:['دراسة تاريخية تعرض انتفاضة حبيش وقيادة الشيخ محمد عائض العقاب.','A historical feature describing the Hubaish uprising and Sheikh Muhammad A’id al-Aqab’s leadership.','Hubaish ayaklanmasını ve Şeyh Muhammed A’id el-Akab’ın liderliğini ele alan yazı.','Un article historique sur le soulèvement de Hubaish et le rôle de Sheikh Muhammad A’id al-Aqab.'],q:'انتفاضة حبيش تحت قيادة الشيخ محمد عائض العقاب',l:['مقتطف من الدراسة','Excerpt from the study','Çalışmadan alıntı','Extrait de l’étude'],u:'https://www.alsahil.net/news22808.html',s:'الساحل الغربي'},
    {t:['المركز الوطني للمعلومات اليمني','Yemen National Information Centre','Yemen Ulusal Bilgi Merkezi','Centre national d’information du Yémen'],d:['مرجع للبيانات الإدارية والسكانية المنشورة عن مديرية حبيش.','A source for published administrative and population data about Hubaish.','Hubaish hakkındaki yayımlanmış idari ve nüfus verileri için kaynak.','Une source de données administratives et démographiques publiées sur Hubaish.'],q:'بيانات التقسيم الإداري والتعداد',l:['بيانات مرجعية','Reference data','Referans verileri','Données de référence'],u:'https://yemen-nic.info/contents/Brief/detail.php?ID=7617&phrase_id=1191776&print=Y',s:'المركز الوطني للمعلومات'},
    {t:['حبيش.. مفتتح المجد وذروته — بلال الطيب','Hubaish: An opening of glory and its summit — Bilal al-Tayyib','Hubaish: Şan ve direnişin tarihi — Bilal al-Tayyib','Hubaish : mémoire et résistance — Bilal al-Tayyib'],d:['دراسة تاريخية منشورة في 21 مايو 2022 عن انتفاضة حبيش سنة 1919م، وقائدها محمد عايض العقاب، ومحاور القتال في ظُلمة والمشيرق والناحية. تعرض بعض الروايات المختلفة ولا تجعل الأرقام المختلف عليها حقائق محسومة.','A 2022 historical study of the 1919 Hubaish uprising, Muhammad Ayed al-Aqab and the fighting around Dhulmah, Al-Mushriq and Al-Nahiyah. It compares accounts and does not treat disputed figures as settled facts.','1919 Hubaish ayaklanmasını, Muhammed Ayed el-Akab’ı ve Dhulmah, Al-Mushriq ile Al-Nahiyah çevresindeki çatışmaları ele alan 2022 tarihli inceleme. Farklı anlatıları karşılaştırır.','Étude de 2022 sur le soulèvement de Hubaish en 1919 et les combats autour de Dhulmah, Al-Mushriq et Al-Nahiyah. Elle compare les récits historiques.'],q:'انتفاضة حبيش تحت قيادة الشيخ محمد عايض العقاب',l:['مقال تاريخي — 21 مايو 2022','Historical feature — 21 May 2022','Tarih incelemesi — 21 Mayıs 2022','Étude historique — 21 mai 2022'],u:'https://hekmahyemanya.com/آثار/حُبيش-مُفتتح-المجد-وذروته/',s:'حكمة يمانية'},
    {t:['نبذة تاريخية عن مديرية حبيش — المواقع الأثرية','Hubaish District: historical and heritage notes','Hubaish: tarih ve kültürel miras notları','Hubaish : notes historiques et patrimoniales'],d:['مادة محلية تجمع وصفاً لمصنعة وحاظة وقلعة خدد وجبل الخضراء ومسجد نَهْرَة ومدرسة الزواحي، وتنقل معلوماتها عن كتب جغرافية وتراجم يمنية. تبقى بعض تفاصيل المواقع بحاجة إلى تحقق ميداني ومراجعة أصول المراجع.','A local research note covering Wuhaza, Khudad Fort, Jabal Khadra, Nahrah Mosque and al-Zawahi School. It cites Yemeni geographical and biographical works; site details still need field verification.','Wuhaza, Khudad Kalesi, Jabal Khadra, Nahrah Camii ve al-Zawahi Medresesi hakkında yerel araştırma notu. Ayrıntılar saha doğrulaması gerektirir.','Note de recherche locale sur Wuhaza, le fort de Khudad, Jabal Khadra, la mosquée Nahrah et l’école al-Zawahi. Les détails demandent une vérification sur le terrain.'],q:'قلعة خدد وجبل الخضراء ومدرسة الزواحي',l:['مادة بحثية محلية','Local research note','Yerel araştırma notu','Note de recherche locale'],u:'https://kenanaonline.com/users/esmaeilalflahi/posts/280884',s:'إسماعيل عبدالقادر الفلاحي'},
    {t:['بيانات محافظة إب — الحكم المحلي وOCHA 2025','Ibb Governorate — Local Governance and OCHA 2025','İbb Valiliği — Yerel yönetişim ve OCHA 2025','Gouvernorat d’Ibb — gouvernance locale et OCHA 2025'],d:['يعرض جدول HNRP لعام 2025 مساحة حبيش البالغة 228 كم² وتقديراً سكانياً يبلغ 162,023 ويشمل السكان والنازحين. لا يُقارن هذا الرقم مباشرة بتعداد 2004 لأنه من نوع مختلف.','The 2025 HNRP table lists Hubaish at 228 km² and a population estimate of 162,023 including residents and IDPs. This is not directly comparable with the 2004 census.','2025 HNRP tablosu Hubaish için 228 km² ve yerleşikler ile yerinden edilmiş kişileri içeren 162.023 nüfus tahmini verir. 2004 sayımıyla doğrudan karşılaştırılamaz.','Le tableau HNRP 2025 donne 228 km² et une estimation de 162 023 habitants et déplacés. Ce chiffre n’est pas directement comparable au recensement de 2004.'],q:'Hubaish 228 km2 population HNRP 2025',l:['جدول السكان والمساحة — 2025','Population and area table — 2025','Nüfus ve alan tablosu — 2025','Tableau population et superficie — 2025'],u:'https://yemenlg.org/governorates/ibb/',s:'Berghof Foundation وPDF Yemen'},
    {t:['فهرس عزل مديرية حبيش','Index of Hubaish sub-districts','Hubaish bucakları dizini','Index des sous-districts de Hubaish'],d:['فهرس ثانوي يجمع أسماء عزل حبيش بالعربية. يفيد في مطابقة تهجئة الأسماء، لكنه لا يغني عن السجل الإداري الرسمي وقد لا يعرض جميع القرى التابعة.','A secondary index of Hubaish sub-district names. It helps compare spellings but is not an official administrative register and does not list every village.','Hubaish bucak adlarını bir araya getiren ikincil dizin. Yazım karşılaştırmasına yardımcı olur; resmî kayıt değildir.','Index secondaire des sous-districts de Hubaish. Il aide à comparer les noms, sans remplacer un registre administratif officiel.'],q:'عزل مديرية حبيش 22 عزلة',l:['فهرس أسماء العزل','Sub-district name index','Bucak adları dizini','Index des noms'],u:'https://areq.net/list/تصنيف_عزل_مديرية_حبيش.html',s:'Areq — فهرس موسوعي'},
    {t:['مواضع وقرى حبيش — إعلان تغطية سبأفون','Hubaish localities — Sabafon coverage notice','Hubaish yer adları — Sabafon kapsama duyurusu','Localités de Hubaish — annonce de couverture Sabafon'],d:['ينشر حساب سبأفون أسماء مواضع في جبل خضراء والتفادي ووادي المعقاب ونقيل العقاب والسلق ضمن خبر توسع تغطية الاتصالات. هذه أسماء واردة في منشور تغطية وليست قائمة رسمية مكتملة للقرى أو الحدود الإدارية.','Sabafon published locality names in Jabal Khadra, Al-Tafadi, Wadi al-Muqab, Naqil al-Aqab and Al-Salaq in a telecom coverage notice. This is not a complete official village or boundary register.','Sabafon, telekom kapsama duyurusunda bazı Hubaish yer adlarını yayımlamıştır. Bu liste resmî ve eksiksiz köy kaydı değildir.','Sabafon a publié des noms de lieux dans une annonce de couverture télécom. Cette liste ne constitue pas un registre officiel et exhaustif des villages.'],q:'قرى جبل خضراء والتفادي والسلق',l:['منشور تغطية اتصالات','Telecom coverage notice','Telekom kapsama duyurusu','Annonce de couverture télécom'],u:'https://t.me/s/sabafonye71?before=2961',s:'قناة سبأفون على Telegram'},
    {t:['قبة الزوم في ظُلمة — حولية الآثار اليمنية','Qubbat al-Zum in Dhulmah — Yemeni Archaeological Annual','Dhulmah’taki Qubbat al-Zum — Yemen Arkeoloji Yıllığı','Qubbat al-Zum à Dhulmah — Annales archéologiques yéménites'],d:['دراسة الهيئة العامة للآثار والمتاحف عن ترميم القبة بين 2004 و2005م. تحدد موقعها في مدينة ظُلمة على ارتفاع يقارب 2000م، وتذكر عدم وجود نقش تأسيس يحدد تاريخ البناء أو بانيه، وتصف القبة والمنارة والبرك والسواقي.','A General Organization of Antiquities and Museums study of the 2004–2005 restoration. It locates the dome in Dhulmah at about 2,000 metres, notes the lack of a foundation inscription or known builder, and describes the dome, minaret, cisterns and water channels.','2004–2005 onarımını ele alan Eski Eserler ve Müzeler Genel Kurumu araştırması. Kubbenin Dhulmah’ta yaklaşık 2.000 metre rakımda olduğunu, yapım tarihini belirleyen temel kitabesinin bulunmadığını ve su yapılarıyla minaresini açıklar.','Étude de l’Organisation générale des antiquités et des musées sur la restauration de 2004–2005. Elle situe la coupole à Dhulmah vers 2 000 m, signale l’absence d’inscription de fondation et décrit coupole, minaret et installations hydrauliques.'],q:'ترميم قبة الزوم بمديرية حبيش محافظة إب 2004 2005',l:['حولية الآثار اليمنية، العدد 1، ص 174–178','Yemeni Archaeological Annual, No. 1, pp. 174–178','Yemen Arkeoloji Yıllığı, Sayı 1, s. 174–178','Annales archéologiques yéménites, no 1, p. 174–178'],u:'https://goam.gov.ye/assets/magz/18/0-azal_1.pdf',s:'علي يحيى الحبابي – الهيئة العامة للآثار والمتاحف، وزارة الثقافة، 2008'},
    {t:['هجر العلم في وحاظة والمشيرق — الجندي والأكوع','Learning in Wuhaza and Al-Mushriq — al-Jundi and al-Akwa\'i','Vuhaza ve Al-Mushriq’te ilim — al-Jundi ve al-Akwa\'i','L’enseignement à Wuhaza et Al-Mushriq — al-Jundi et al-Akwa\'i'],d:['تجمع الإحالات شواهد هجرة وحاظة، ونسخ كتاب الانتصار في جامع ألخ سنة 561–562هـ، وقراءة سنن الترمذي في ذي أشرق سنة 570هـ، وتراجم فقهاء صمع بالمشيرق. الشواهد لا تثبت مدرسة نظامية في كل قرية.','References describe Wuhaza as a learning centre, copying al-Intisar at Al-Kh Mosque in 561–562 AH, reading Sunan al-Tirmidhi at Dhi Ashraq in 570 AH, and jurists from Sam\'a. These do not prove formal schools in every village.','Kaynaklar Vuhaza’daki ilim faaliyetini, 561–562 H’de Al-Kh Camii’nde al-Intisar’ın kopyalanmasını ve 570 H’de Dhi Ashraq’ta Tirmizi okunmasını kaydeder; her köyde resmî okul bulunduğunu kanıtlamaz.','Les références mentionnent le centre d’étude de Wuhaza, la copie d’al-Intisar à la mosquée Al-Kh en 561–562 H et la lecture de Sunan al-Tirmidhi à Dhi Ashraq en 570 H; elles ne prouvent pas une école formelle dans chaque village.'],q:'هجر العلم ومعاقله ووحاظة والمشيرق',l:['الجندي، السلوك ص 303 و352 و363؛ الأكوع، هجر العلم ج4 ص 2329–2331','Al-Jundi, al-Suluk pp. 303, 352, 363; al-Akwa\'i, Hujr al-Ilm vol. 4, pp. 2329–2331','Al-Jundi, al-Suluk s. 303, 352, 363; al-Akwa\'i, Hujr al-Ilm c. 4','Al-Jundi, al-Suluk p. 303, 352, 363; al-Akwa\'i, Hujr al-Ilm t. 4'],u:'https://ablibrary.net/book_content/b/13555/352?lang=ar',s:'مراجع تراجم وتعليم يمنية'},
  ];
  const QUIZ=[
    [['في أي محافظة تقع حبيش؟','In which governorate is Hubaish?','Hubaish hangi valilikte?','Dans quel gouvernorat se trouve Hubaish ?'],[['إب','تعز','ذمار'],['Ibb','Taiz','Dhamar'],['İbb','Taiz','Zamar'],['Ibb','Taëz','Dhamar']],0,['تقع حبيش في محافظة إب.','Hubaish is in Ibb Governorate.','Hubaish, İbb Valiliği içindedir.','Hubaish se trouve dans le gouvernorat d’Ibb.']],
    [['ما مركز المديرية المذكور؟','Which place is named as the district centre?','İlçe merkezi olarak hangi yer belirtilir?','Quel lieu est indiqué comme centre ?'],[['يريم','ظُلمة','جبلة'],['Yarim','Dhulmah','Jiblah'],['Yarim','Dhulmah','Jiblah'],['Yarim','Dhulmah','Jiblah']],1,['تذكر البيانات الإدارية ظُلمة مركزاً للمديرية.','Available administrative data names Dhulmah as the centre.','Mevcut idari veriler Dhulmah’ı merkez olarak belirtir.','Les données administratives indiquent Dhulmah comme centre.']],
    [['كم عزلة يضمها الدليل؟','How many sub-districts are listed?','Rehberde kaç bucak listelenir?','Combien de sous-districts sont répertoriés ?'],[['18','22','30'],['18','22','30'],['18','22','30'],['18','22','30']],1,['يسجل الدليل 22 عزلة.','The guide lists 22 sub-districts.','Rehber 22 bucak listeler.','Le guide répertorie 22 sous-districts.']],
    [['كم بلغ سكان حبيش في تعداد 2004؟','What population was listed in the 2004 census?','2004 nüfus sayımında kaç kişi kaydedildi?','Quelle population est indiquée au recensement de 2004 ?'],[['105,998','85,300','228,000'],['105,998','85,300','228,000'],['105.998','85.300','228.000'],['105 998','85 300','228 000']],0,['الرقم المنشور هو 105,998 نسمة.','The published figure is 105,998 residents.','Yayımlanan sayı 105.998 kişidir.','Le chiffre publié est de 105 998 habitants.']],
    [['ما المساحة الواردة في جدول OCHA؟','Which area appears in the OCHA table?','OCHA tablosunda hangi alan değeri yer alır?','Quelle superficie figure dans le tableau OCHA ?'],[['330 كم²','228 كم²','480 كم²'],['330 km²','228 km²','480 km²'],['330 km²','228 km²','480 km²'],['330 km²','228 km²','480 km²']],1,['الجدول المشار إليه يورد 228 كم².','The cited table lists 228 km².','Belirtilen tablo 228 km² verir.','Le tableau cité indique 228 km².']],
    [['في أي عزلة تقع مصنعة وحاظة؟','Which sub-district contains Wuhaza?','Vuhaza hangi bucakta bulunur?','Dans quel sous-district se trouve Wuhaza ?'],[['شباع','قحزة','السلق'],['Shaba','Qahzah','Al-Salaq'],['Şaba','Kahza','Al-Salaq'],['Shaba','Qahzah','Al-Salaq']],0,['تقع مصنعة وحاظة في نطاق عزلة شباع بحسب التقرير.','The report places Wuhaza in Shaba sub-district.','Rapor Vuhaza’yı Şaba bucağında konumlandırır.','Le rapport situe Wuhaza dans le sous-district de Shaba.']],
    [['ما التاريخ المنقول لنقش قبة مسجد بين الدور؟','What date is attributed to the Bayn al-Dur dome inscription?','Bayn al-Dur kubbe kitabesine hangi tarih atfedilir?','Quelle date est attribuée à l’inscription de la coupole de Bayn al-Dur ?'],[['359هـ','811هـ','1183هـ'],['359 AH','811 AH','1183 AH'],['359 H','811 H','1183 H'],['359 H','811 H','1183 H']],0,['تنقل الدراسة تاريخ 359هـ / 963م.','The study reports 359 AH / 963 CE.','Çalışma 359 H / 963 tarihini aktarır.','L’étude indique 359 H / 963.']],
    [['من قائد انتفاضة حبيش 1919م؟','Who led the 1919 Hubaish uprising?','1919 Hubaish ayaklanmasının lideri kimdir?','Qui a dirigé le soulèvement de Hubaish en 1919 ?'],[['محمد عائض العقاب','علي الوزير','يوسف بك حسن'],['Muhammad A’id al-Aqab','Ali al-Wazir','Yusuf Bey Hasan'],['Muhammed A’id el-Akab','Ali el-Vezir','Yusuf Bey Hasan'],['Muhammad A’id al-Aqab','Ali al-Wazir','Yusuf Bey Hasan']],0,['تذكر الدراسة الشيخ محمد عائض العقاب قائداً للانتفاضة.','The study names Sheikh Muhammad A’id al-Aqab.','Çalışma Şeyh Muhammed A’id el-Akab’ı lider olarak verir.','L’étude cite le cheikh Muhammad A’id al-Aqab.']],
    [['أي عام يرد في رواية يوسف بك حسن للحشد المحلي؟','Which year does Yusuf Bey Hasan’s account mention?','Yusuf Bey Hasan anlatısında hangi yıl geçer?','Quelle année figure dans le récit de Yusuf Bey Hasan ?'],[['1919','1915','1938'],['1919','1915','1938'],['1919','1915','1938'],['1919','1915','1938']],0,['تورد الدراسة أحداث انتفاضة حبيش سنة 1919م.','The study describes the Hubaish uprising in 1919.','Çalışma 1919 Hubaish ayaklanmasını anlatır.','L’étude décrit le soulèvement de Hubaish en 1919.']],
    [['ما وظيفة المدرجات على المنحدرات؟','What is one function of terraces on slopes?','Yamaç teraslarının işlevlerinden biri nedir?','Quelle est une fonction des terrasses sur les pentes ?'],[['حفظ التربة وإبطاء الجريان','زيادة سرعة السيول','منع نمو المحاصيل'],['Retain soil and slow runoff','Increase flood speed','Prevent crops growing'],['Toprağı korumak ve akışı yavaşlatmak','Selleri hızlandırmak','Ürün yetişmesini önlemek'],['Retenir le sol et ralentir le ruissellement','Accélérer les crues','Empêcher les cultures']],0,['تساعد المدرجات على حفظ التربة وإبطاء جريان المطر.','Terraces help retain soil and slow rain runoff.','Teraslar toprağı korur ve yağmur akışını yavaşlatır.','Les terrasses retiennent le sol et ralentissent le ruissellement.']]
  ];
  const CACHE='hubaish_admin_translation_cache_v1',USAGE='hubaish_translation_usage_v1';
  const txt=(key,lang)=>((I[lang]||I.AR)[key]||I.AR[key]||key);
  const norm=s=>window.normalizeArabicText?window.normalizeArabicText(s):String(s||'').toLowerCase().replace(/[إأآٱا]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[\u064b-\u065f\u0670\u06d6-\u06edـ]/g,'').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
  function cacheRead(){try{return JSON.parse(localStorage.getItem(CACHE)||'{}')}catch{return {}}}
  function itemKey(item){return JSON.stringify([item.title||'',item.body||'',item.loc||'',item.period||'',item.importance||''])}
  function localize(item,lang){
    if(!item)return item;const index=LANGS.indexOf(lang||'AR');const copy=Object.assign({},item);
    if(!item.cmsOverride&&PN[item.id]){copy.title=PN[item.id][index];if(lang!=='AR'){const cat=item.cat||'fort';copy.body=(CAT_BODY[lang]||CAT_BODY.EN)[cat]||(CAT_BODY[lang]||CAT_BODY.EN).fort;}}
    if(!item.cmsOverride&&PLOC[item.id])copy.loc=PLOC[item.id][index];
    if(!item.cmsOverride&&HISTORY[item.id]&&HISTORY[item.id][lang]){copy.title=HISTORY[item.id][lang][0];copy.period=HISTORY[item.id][lang][1];if(lang!=='AR'&&HISTORY_BODY[item.id])copy.body=HISTORY_BODY[item.id][lang];}
    const cached=cacheRead()[item.id];if(cached&&cached.signature===itemKey(item)&&cached.langs&&cached.langs[lang])Object.assign(copy,cached.langs[lang]);
    return copy;
  }
  function renderDistricts(target,names,query,lang,options={}){
    const q=window.HubaishSearch?.query?.(query)||norm(query);
    const primary=window.HubaishKnowledge?.getData?.()||null;
    const live=window.HubaishKnowledge?.getLiveData?.()||null;
    const villageIndex=window.HubaishDistrictVillages?.buildIndex?.(names,primary,live)||{};
    const highlightRoot=document.getElementById('uzalHighlightContainer');
    if(highlightRoot)highlightRoot.replaceChildren();
    target.replaceChildren();
    const baseItems=names.map((name,i)=>{
      const profile=window.HubaishCloud?.getDistrictProfile?.(name,lang)||null;
      const d=D.find(x=>x[0]===name)||[name,name,name,name,'الريف','Rural landscape','Kırsal görünüm','Paysage rural'];
      const record=villageIndex[name]||{villages:[],references:0};
      const details=window.HubaishDistrictVillages?.getDistrictDetails?.(name)||null;
      const isFavorite=window.HubaishSmartFavorites?.isSaved?.('district:'+name)||false;
      return {name,i,d,profile,details,searchTerms:record.searchTerms||[],villages:record.villages||[],references:record.references||0,isFavorite};
    });
    const items=window.HubaishDistrictVillages?.filterDistricts
      ?window.HubaishDistrictVillages.filterDistricts(baseItems,{query:q,district:options.district,type:options.type,favoriteOnly:options.favoriteOnly})
      :baseItems.filter(x=>(!q||norm([x.name,...x.villages,...(x.searchTerms||[])].join(' ')).includes(q))&&(!options.district||options.district==='all'||x.name===options.district));
    const labels={
      district:lang==='EN'?'Sub-district':lang==='TR'?'Bucak':lang==='FR'?'Sous-district':'عزلة',
      villageCount:lang==='EN'?'villages recorded in this guide':lang==='TR'?'rehberde kayıtlı köy':lang==='FR'?'villages répertoriés dans le guide':'قرى مسجلة في الدليل',
      villageCountOne:lang==='EN'?'village recorded in this guide':lang==='TR'?'rehberde kayıtlı köy':lang==='FR'?'village répertorié dans le guide':'قرية مسجلة في الدليل',
      noVillages:lang==='EN'?'No village is linked to a clear local record in this edition.':lang==='TR'?'Bu sürümde açık bir kaynakla ilişkilendirilmiş köy kaydı yok.':lang==='FR'?'Aucun village n’est relié à une source explicite dans cette édition.':'لا توجد قرى مرتبطة بسجل صريح في هذه النسخة.',
      note:lang==='EN'?'The count reflects village names explicitly linked to records in this guide. It is not an official census or a complete administrative list.':lang==='TR'?'Sayı, rehberdeki kayıtlara açıkça bağlanan köy adlarını gösterir. Resmî nüfus veya eksiksiz idarî liste değildir.':lang==='FR'?'Le nombre reflète les noms de villages explicitement liés aux notices du guide. Ce n’est ni un recensement officiel ni une liste administrative complète.':'العدد يحصي أسماء القرى المرتبطة صراحة بسجلات الدليل. لا يمثل تعداداً رسمياً أو حصراً إدارياً كاملاً.',
      villages:lang==='EN'?'Villages linked to this sub-district':lang==='TR'?'Bu bucağa bağlı köy kayıtları':lang==='FR'?'Villages associés à ce sous-district':'قرى مرتبطة بالعزلة',
      ask:lang==='EN'?'Ask the guide':lang==='TR'?'Rehbere sor':lang==='FR'?'Interroger le guide':'اسأل الدليل',
      none:lang==='EN'?'No matching sub-district.':lang==='TR'?'Eşleşen bucak yok.':lang==='FR'?'Aucun sous-district correspondant.':'لا توجد عزلة مطابقة.'
    };
    const addVillageChips=(host,item)=>{
      const wrap=document.createElement('div');wrap.className='village-chips';
      item.villages.forEach(village=>{
        const chip=document.createElement('button');chip.type='button';chip.className='village-chip';
        const villageQuery=norm(village);
        if(q&&(villageQuery.includes(q)||q.includes(villageQuery)))chip.classList.add('matched');
        chip.dataset.villageFilter=village;chip.dataset.districtName=item.name;
        chip.textContent=village;
        chip.setAttribute('aria-label',(lang==='EN'?'Filter by village ':lang==='TR'?'Köye göre filtrele ':lang==='FR'?'Filtrer par village ':'تصفية حسب قرية ')+village);
        chip.addEventListener('click',event=>{
          event.preventDefault();
          document.dispatchEvent(new CustomEvent('hubaish:village-selected',{detail:{village,district:item.name}}));
        });
        wrap.append(chip);
      });
      if(item.villages.length)host.append(wrap);
    };
    const createJaafaraDetailSections=(box,details)=>{
      if(!details)return;
      const stats=document.createElement('div');stats.className='uzal-jaafara-stats';
      [
        ['السكان — تعداد 2004','نحو 3,003 نسمة'],
        ['الارتفاع التقريبي','نحو 1,517 م']
      ].forEach(([label,value])=>{
        const stat=document.createElement('div');stat.className='uzal-jaafara-stat';
        const caption=document.createElement('small');caption.textContent=label;
        const amount=document.createElement('strong');amount.textContent=value;
        stat.append(caption,amount);stats.append(stat);
      });
      box.append(stats);
      const appendSection=(heading,items,kind)=>{
        const section=document.createElement('section');section.className='uzal-jaafara-section '+kind;
        const title=document.createElement('h4');title.className='village-chips-title';title.textContent=heading;
        section.append(title);
        const list=document.createElement('div');list.className='uzal-jaafara-items';
        items.forEach(item=>{
          const pill=document.createElement('div');pill.className='uzal-jaafara-item';
          const name=document.createElement('strong');name.textContent=item.name;
          pill.append(name);
          if(item.population){
            const population=document.createElement('small');population.textContent=item.population.toLocaleString('en-US')+' نسمة';pill.append(population);
          }
          if(item.parent){
            const parent=document.createElement('small');parent.textContent='تابعة لقرية '+item.parent;pill.append(parent);
          }
          if(item.label){
            const label=document.createElement('small');label.className='uzal-jaafara-note-label';label.textContent=item.label;pill.append(label);
          }
          if(item.description){
            const description=document.createElement('p');description.textContent=item.description;pill.append(description);
          }
          list.append(pill);
        });
        section.append(list);box.append(section);
      };
      appendSection('قرى مرتبطة بالعزلة',details.mainVillages,'main-villages');
      appendSection('محلات وتجمعات تابعة (تعداد 2004)',details.localities,'localities');
      appendSection('ملاحظات محلية قيد التحقق',details.localNotes,'local-notes');
    };
    const createHighlight=item=>{
      const box=document.createElement('section');box.className='uzlah-highlight-card';
      box.setAttribute('aria-label',labels.district+' '+item.name);
      const top=document.createElement('div');top.className='uzlah-highlight-head';
      const title=document.createElement('h3');title.textContent=labels.district+' '+(item.profile?.name||item.name);
      const count=document.createElement('strong');count.className='uzal-village-count';count.textContent=item.villages.length+' '+(item.villages.length===1?labels.villageCountOne:labels.villageCount);
      top.append(title,count);
      const note=document.createElement('p');note.className='uzlah-note';note.textContent=item.profile?.description||labels.note;
      box.append(top,note);
      if(item.name==='الجعافرة'&&item.details){
        createJaafaraDetailSections(box,item.details);
      }else if(item.villages.length){
        const subheading=document.createElement('strong');subheading.className='village-chips-title';subheading.textContent=labels.villages;
        box.append(subheading);addVillageChips(box,item);
      }else{
        const empty=document.createElement('p');empty.className='uzlah-no-villages';empty.textContent=labels.noVillages;box.append(empty);
      }
      const caveat=document.createElement('small');caveat.className='uzlah-note-caveat';caveat.textContent=labels.note;box.append(caveat);
      if(window.HubaishSmartFavorites?.createButton)box.append(window.HubaishSmartFavorites.createButton('district:'+item.name,labels.district+' '+item.name,'district'));
      return box;
    };
    const selected=items.length===1&&(q||(options.district&&options.district!=='all'))?items[0]:null;
    if(selected&&highlightRoot)highlightRoot.append(createHighlight(selected));
    if(!items.length){const p=document.createElement('p');p.className='empty-state';p.textContent=labels.none;target.append(p);return;}
    items.forEach(x=>{
      const d=x.d;
      const rawVisibleName=x.profile?.name||d[LANGS.indexOf(lang)];
      const visibleName=window.HubaishDisplayUzalName?.(rawVisibleName)||rawVisibleName;
      const card=document.createElement('article');card.className='item-card uzal-card';card.dataset.exploreId=x.name;card.dataset.exploreKind='uzal';
      const meta=document.createElement('div');meta.className='item-meta';
      const count=document.createElement('span');count.className='tag tag-gold';count.textContent=(x.i+1)+' / 22';
      const villageCount=document.createElement('span');villageCount.className='tag';villageCount.textContent=x.villages.length+' '+(lang==='AR'?(x.villages.length===1?'قرية':'قرى'):lang==='EN'?(x.villages.length===1?'village':'villages'):lang==='TR'?'köy':(x.villages.length===1?'village':'villages'));
      const tag=document.createElement('span');tag.className='tag';tag.textContent=d[indexTheme(lang)];meta.append(count,villageCount,tag);
      const h=document.createElement('h3');h.className='item-title';h.textContent=(lang==='AR'?'عزلة ':lang==='EN'?'Sub-district ':lang==='TR'?'Bucak ':'Sous-district ')+visibleName;
      const origin=document.createElement('small');origin.className='uzal-original';origin.textContent=lang==='AR'?'':x.name;origin.hidden=lang==='AR';
      const defaultBody=lang==='AR'?'ملف لاستكشاف المشهد الجبلي والريفي، والمدرجات والحقول ومسارات المياه والمواضع المرتبطة بالعزلة.':lang==='EN'?'Explore this sub-district’s highland and rural setting, terraces, fields, water routes and associated place names.':lang==='TR'?'Bu bucağın dağlık çevresini, teraslarını, tarlalarını, su yollarını ve yer adlarını keşfedin.':'Découvrez les reliefs, terrasses, champs, voies d’eau et noms de lieux de ce sous-district.';
      const body=document.createElement('p');body.className='item-body uzal-note';body.textContent=(x.name==='الجعافرة'&&lang==='AR'&&x.details?.summary)||x.profile?.description||defaultBody;
      const btn=document.createElement('button');btn.className='btn-sm';btn.type='button';btn.dataset.ask=(lang==='AR'?'عرفني على عزلة ':lang==='EN'?'Tell me about sub-district ':lang==='TR'?'Bana şu bucağı anlat: ':'Présentez-moi le sous-district ')+visibleName;btn.dataset.askEntityType='district';btn.dataset.askEntityId='district:'+x.name;btn.dataset.askEntityLabel='عزلة '+visibleName;btn.textContent=txt('ask',lang);
      card.append(meta,h,origin,body,btn);
      if(x.villages.length)addVillageChips(card,x);
      if(window.HubaishSmartFavorites?.createButton)card.append(window.HubaishSmartFavorites.createButton('district:'+x.name,labels.district+' '+x.name,'district'));
      const updates=window.HubaishCloud?.getDistrictUpdates?.(x.name,lang)||[];
      updates.forEach(update=>{
        const entry=document.createElement('div');entry.className='cloud-district-update';
        const label=document.createElement('strong');label.textContent=update.place||'معلومة محلية';
        const detail=document.createElement('p');detail.className='small muted';detail.textContent=update.description||'';
        entry.append(label,detail);
        if(update.sourceUrl&&/^https?:\/\//i.test(update.sourceUrl)){
          const source=document.createElement('a');source.className='photo-credit-link small';source.href=update.sourceUrl;source.target='_blank';source.rel='noopener noreferrer';source.referrerPolicy='no-referrer';
          source.textContent=lang==='AR'?'مرجع المعلومة':lang==='EN'?'Information source':lang==='TR'?'Bilgi kaynağı':'Source de l’information';
          entry.append(source);
        }
        card.append(entry);
      });
      target.append(card);
    });
  }
  function indexTheme(lang){return lang==='AR'?4:LANGS.indexOf(lang)+4;}
  function renderPeople(target,extra,lang){
    if(!target)return;target.replaceChildren();
    const extras=Array.isArray(extra)?extra:[];
    const byId=new Map(extras.filter(p=>p&&p.id).map(p=>[p.id,p]));
    PEOPLE.forEach((p,index)=>{
      const override=byId.get('person-'+(index+1));
      const card=document.createElement('article');card.className='person-card';
      const h=document.createElement('h4');h.className='item-title';h.textContent=override?.title||p.n[LANGS.indexOf(lang)];
      const tag=document.createElement('span');tag.className='tag tag-gold';tag.textContent=override?.role||p.r[LANGS.indexOf(lang)];
      const body=document.createElement('p');body.className='item-body';body.textContent=override?.body||p.b[LANGS.indexOf(lang)];
      card.append(h,tag,body);
      const sourceUrl=override?.sourceUrl||p.u;
      if(sourceUrl){const link=document.createElement('a');link.className='btn-sm';link.href=sourceUrl;link.target='_blank';link.rel='noopener noreferrer';link.textContent=(lang==='AR'?'قراءة المصدر':lang==='EN'?'Read source':lang==='TR'?'Kaynağı oku':'Lire la source')+' ↗';card.append(link)}
      target.append(card);
    });
    extras.filter(p=>p&&!/^person-[1-4]$/.test(String(p.id||''))).forEach(p=>{
      const card=document.createElement('article');card.className='person-card';
      const h=document.createElement('h4');h.className='item-title';h.textContent=p.title||'';
      const tag=document.createElement('span');tag.className='tag tag-gold';tag.textContent=p.role||'';
      const body=document.createElement('p');body.className='item-body';body.textContent=p.body||'';
      card.append(h,tag,body);
      if(p.sourceUrl){const link=document.createElement('a');link.className='btn-sm';link.href=p.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';link.textContent=(lang==='AR'?'قراءة المصدر':lang==='EN'?'Read source':lang==='TR'?'Kaynağı oku':'Lire la source')+' ↗';card.append(link)}
      target.append(card);
    });
  }
  function renderRefs(target,lang){
    if(!target)return;target.replaceChildren();
    const fullLabel=lang==='AR'?'اقرأ التفاصيل الكاملة':lang==='EN'?'Read full details':lang==='TR'?'Ayrıntıların tamamını oku':'Lire tous les détails';
    REFS.forEach(r=>{
      const card=document.createElement('article');card.className='reference-card';
      const h=document.createElement('h4');h.className='item-title';h.textContent=r.t[LANGS.indexOf(lang)];
      const fullText=String(r.d[LANGS.indexOf(lang)]||'');
      if(fullText.length>260){
        const p=document.createElement('p');p.className='item-body';p.textContent=fullText.slice(0,235).trimEnd()+'…';
        const disclosure=document.createElement('details');disclosure.className='reference-full-details';
        const summary=document.createElement('summary');summary.textContent=fullLabel;
        const body=document.createElement('p');body.className='item-body';body.textContent=fullText;
        disclosure.append(summary,body);card.append(h,p,disclosure);
      }else{const p=document.createElement('p');p.className='item-body';p.textContent=fullText;card.append(h,p);}
      const details=document.createElement('details');details.className='reference-preview';
      const sum=document.createElement('summary');sum.textContent=txt('preview',lang);
      const q=document.createElement('blockquote');q.textContent='«'+r.q+'»';
      const label=document.createElement('small');label.className='muted';label.textContent=r.l[LANGS.indexOf(lang)];
      details.append(sum,q,label);
      const link=document.createElement('a');link.className='btn-sm';link.href=r.u;link.target='_blank';link.rel='noopener noreferrer';link.textContent=txt('source',lang)+' ↗';
      const source=document.createElement('span');source.className='source-pill';source.textContent=r.s;
      const row=document.createElement('div');row.className='card-actions';row.append(link,source);card.append(details,row);target.append(card);
    });
  }
  function compass(box,places,lang){
    if(!box)return;
    const title=document.createElement('h3');title.className='item-title';title.textContent=txt('compass',lang);
    const note=document.createElement('p');note.className='small muted';note.textContent=txt('compassNote',lang);
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 240 240');svg.classList.add('compass-radar');
    [42,78,108].forEach(r=>{const c=document.createElementNS(svg.namespaceURI,'circle');c.setAttribute('cx','120');c.setAttribute('cy','120');c.setAttribute('r',r);c.setAttribute('fill','none');c.setAttribute('stroke','currentColor');c.setAttribute('stroke-opacity','.3');svg.append(c)});
    for(let i=0;i<8;i++){const a=i*Math.PI/4;const l=document.createElementNS(svg.namespaceURI,'line');l.setAttribute('x1',120+Math.cos(a)*12);l.setAttribute('y1',120+Math.sin(a)*12);l.setAttribute('x2',120+Math.cos(a)*108);l.setAttribute('y2',120+Math.sin(a)*108);l.setAttribute('stroke','currentColor');l.setAttribute('stroke-opacity','.2');svg.append(l)}
    const c=document.createElementNS(svg.namespaceURI,'circle');c.setAttribute('cx','120');c.setAttribute('cy','120');c.setAttribute('r','7');c.setAttribute('fill','currentColor');svg.append(c);
    const dirs=lang==='AR'?['شمال','شرق','جنوب','غرب']:lang==='TR'?['K','D','G','B']:lang==='FR'?['N','E','S','O']:['N','E','S','W'];
    [[dirs[0],120,12],[dirs[1],228,124],[dirs[2],120,236],[dirs[3],12,124]].forEach(x=>{const t=document.createElementNS(svg.namespaceURI,'text');t.setAttribute('x',x[1]);t.setAttribute('y',x[2]);t.setAttribute('text-anchor','middle');t.setAttribute('fill','currentColor');t.setAttribute('font-size','10');t.textContent=x[0];svg.append(t)});
    const wrap=document.createElement('div');wrap.className='radar-visual';wrap.append(svg);
    const list=document.createElement('div');list.className='radar-landmark-list';
    const rows=Array.isArray(places)?places:[];
    const createChip=item=>{
      const button=document.createElement('button');button.type='button';button.className='radar-chip';button.textContent=localize(item,lang).title;button.dataset.ask=button.textContent;button.dataset.askEntityType=String(item.category||item.type||item.cat||(item.period?'history':'record'));button.dataset.askEntityId=String(item.id||'');button.dataset.askEntityLabel=button.textContent;return button;
    };
    rows.slice(0,8).forEach(item=>list.append(createChip(item)));
    const remaining=document.createElement('div');remaining.className='radar-landmark-rest';remaining.hidden=true;
    rows.slice(8).forEach(item=>remaining.append(createChip(item)));
    const showMore=document.createElement('button');showMore.type='button';showMore.className='btn-sm radar-show-more';
    showMore.textContent=lang==='EN'?'Show remaining landmarks':lang==='TR'?'Diğer yerleri göster':lang==='FR'?'Afficher les autres lieux':'عرض باقي المعالم';
    showMore.hidden=rows.length<=8;
    showMore.addEventListener('click',()=>{remaining.hidden=false;showMore.hidden=true;});
    box.replaceChildren(title,note,wrap,list,remaining,showMore);
  }
  function assistant(question,fallback,lang){
    const extended=window.HubaishKnowledge?.answer?.(question);if(extended)return extended;
    const q=norm(question);
    const candidates=[...(window.HubaishRuntime?.places||[]),...(window.HubaishRuntime?.history||[])];
    for(const item of candidates){
      const x=localize(item,lang);
      const terms=[item.title,x.title,item.loc,x.loc,item.period,x.period].filter(Boolean).flatMap(value=>norm(value).split(/\s+/)).filter(term=>term.length>2);
      if(terms.some(term=>q.includes(term))){
        const note=item.scope==='unverified_location'?(lang==='AR'?'النطاق الجغرافي لهذا السجل قيد التحقق.':lang==='TR'?'Bu kaydın coğrafi kapsamı doğrulanıyor.':lang==='FR'?'La portée géographique de ce document est en cours de vérification.':'The geographic scope of this record is under review.'):'';
        return x.title+(x.period?' — '+x.period:'')+'\n'+(x.loc||'')+'\n'+(x.body||'')+(note?'\n'+note:'');
      }
    }
    for(const p of PEOPLE){const name=p.n[LANGS.indexOf(lang)];if(q.includes(norm(p.n[0]))||q.includes(norm(name)))return name+'\n'+p.r[LANGS.indexOf(lang)]+'\n'+p.b[LANGS.indexOf(lang)]+'\n'+p.u;}
    if(/162023|162,023|تقدير 2025|سكان 2025|population 2025/.test(q))return lang==='AR'?'تقدير HNRP/OCHA لعام 2025 هو 162,023، ويشمل السكان المقيمين والنازحين داخلياً؛ وليس تعداداً سكانياً جديداً.':lang==='EN'?'The 2025 HNRP/OCHA estimate is 162,023, including residents and internally displaced people; it is not a new census.':lang==='TR'?'2025 HNRP/OCHA tahmini 162.023 kişidir; yerleşikleri ve ülke içinde yerinden edilmiş kişileri içerir, yeni bir sayım değildir.':'L’estimation HNRP/OCHA 2025 est de 162 023 personnes, résidents et déplacés internes compris; ce n’est pas un nouveau recensement.';
    if(/105998|105,998|population|nufus|عدد السكان|تعداد/.test(q))return lang==='AR'?'الرقم المستخدم في الدليل هو 105,998 نسمة وفق تعداد 2004.':lang==='EN'?'The guide uses the 2004 census figure of 105,998 residents.':lang==='TR'?'Rehberde 2004 nüfus sayımında 105.998 kişi verisi kullanılır.':'Le guide utilise le chiffre de 105 998 habitants du recensement de 2004.';
    if(/همدان|خولان|الناهي|النسب|قبائل/.test(q))return lang==='AR'?'يذكر الحجري همدان وخولان في سياق بلاد إب وبعدان وحبيش، مجموع بلدان اليمن وقبائلها، ج1 ص33، ويورد مادة «حبيش» في ج2 ص228. هذه إحالات مرجعية تاريخية، ولا تثبت نسب أسرة بعينها. ويُفصل آل الناهي في حضار حبيش عن بيت الناهي السعيدي في ريمة دون افتراض صلة بينهما.':lang==='EN'?'Al-Hajri cites Hamdan and Khawlan in a regional reference (vol. 1, p. 33) and a separate Hubaish entry (vol. 2, p. 228). These references do not establish a modern family lineage. The Al-Nahi name in Hadhar, Hubaish is kept distinct from the Al-Nahi al-Saidi house in Raymah.':'يحتفظ الدليل بالإحالة التاريخية إلى الحجري ويفصل أسماء الأسر دون استنتاج نسب من تشابه اللقب.';
     if(/سوق.*جمعه|الجمعة.*سوق|weekly market|friday market/.test(q))return lang==='AR'?'يسجل المركز الوطني للمعلومات يوم الجمعة لسوق مديرية حبيش، لكن الموقع وساعات العمل الحالية تحتاج إلى تأكيد محلي.':lang==='EN'?'The National Information Centre lists Friday for Hubaish market; its current location and hours need local confirmation.':lang==='TR'?'Ulusal Bilgi Merkezi Hubaish pazarı için Cuma gününü listeler; güncel konum ve saatler yerelden doğrulanmalıdır.':'Le Centre national d’information indique le vendredi; le lieu et les horaires actuels doivent être confirmés localement.';
    for(const d of D){if([d[0],d[1],d[2],d[3]].some(name=>q.includes(norm(name))))return lang==='AR'?'هذه إحدى العزل الـ22 الواردة في التقرير المرجعي. القائمة بانتظار اعتماد مديرية حبيش وتصويبها.':lang==='EN'?'This is one of the 22 names in the reference list. The district administration has yet to approve and correct the list.':lang==='TR'?'Bu ad referans listesindeki 22 bucaktan biridir. Listenin ilçe yönetimi tarafından onaylanması ve düzeltilmesi bekleniyor.':'Ce nom figure parmi les 22 unités de la liste de référence; l’approbation et la correction par le district restent attendues.';}
    return fallback;
  }
  function quizItem(i,lang){const q=QUIZ[i];if(!q)return null;const j=LANGS.indexOf(lang||'AR');return {q:q[0][j],a:q[1][j],correct:q[2],why:q[3][j]}}
  function setText(selector,value){document.querySelectorAll(selector).forEach(el=>{el.textContent=value})}
  function applyUi(){
    const lang=(document.documentElement.lang||'ar').toUpperCase();const t=I[lang]||I.AR;
    setText('#view-more .section-header .section-sub',t.more);setText('#uzalProfileIntro',t.uzal);
    setText('#communityTag',t.communityTag);setText('#communityTitle',t.community);setText('#communityDesc',t.communityDesc);
    setText('#communityJoinLink',t.join);setText('#copyCommunityBtn',t.copy);setText('#editCommunityBtn',t.edit);
    setText('#peopleSectionTitle',t.people);setText('#referencesSectionTitle',t.refs);setText('#quizSectionTitle',t.quiz);setText('#socialSectionTitle',t.social);setText('#contributionSectionTitle',t.contrib);setText('#adminSectionTitle',t.admin);setText('#translationNotice',t.translation);
    document.querySelectorAll('#placeFilters [data-pcat]').forEach((el,i)=>el.textContent=t.category[i]||t.category[0]);document.querySelectorAll('#histFilters [data-era]').forEach((el,i)=>el.textContent=t.era[i]||t.era[0]);
    document.title=({AR:'دليل حبيش | دليل جغرافي وتاريخي',EN:'Hubaish Guide | Geographic and Historical Guide',TR:'Hubaish Rehberi | Coğrafya ve Tarih Rehberi',FR:'Guide de Hubaish | Guide géographique et historique'})[lang];
    renderPeople(document.getElementById('peopleList'),window.HubaishFeatures?.getPeople?.()||[],lang);renderRefs(document.getElementById('referenceList'),lang);
    setText('#explorerTitle',lang==='AR'?'تقدم استكشاف الموسوعة':lang==='EN'?'Encyclopedia exploration progress':lang==='TR'?'Ansiklopedi keşif ilerlemesi':'Progression de l’exploration');
    setText('#explorerDesc',lang==='AR'?'استكشف المعالم والعزل والمحطات التاريخية.':lang==='EN'?'Explore landmarks, sub-districts and history.':lang==='TR'?'Yerleri, bucakları ve tarihi keşfedin.':'Explorez les sites, sous-districts et l’histoire.');
    setText('#randomTourBtn',lang==='AR'?'اقترح لي محطة استكشاف':lang==='EN'?'Suggest an exploration stop':lang==='TR'?'Bir keşif durağı öner':'Proposer une étape de découverte');
    setText('#localAdminDisclaimer',lang==='AR'?'تُحفظ تعديلات لوحة الإشراف في هذا الجهاز ولا تُنشر تلقائياً لأجهزة الزوار لعدم وجود خادم محتوى مشترك.':lang==='EN'?'Admin edits are stored on this device and are not automatically published because the project has no shared content server.':lang==='TR'?'Yönetim değişiklikleri bu cihazda saklanır; ortak sunucu olmadığı için ziyaretçilere otomatik yayımlanmaz.':'Les modifications sont stockées sur cet appareil et ne sont pas publiées automatiquement faute de serveur partagé.');
  }
  function getUsage(){const day=new Date().toISOString().slice(0,10);try{const x=JSON.parse(localStorage.getItem(USAGE)||'{}');return x.day===day?x:{day:day,count:0}}catch{return {day:day,count:0}}}
  async function translateValue(value,target,usage){const chunks=[];let p='';for(const word of String(value).split(/(\s+)/)){if(new TextEncoder().encode(p+word).length>430&&p){chunks.push(p);p=''}p+=word}if(p)chunks.push(p);const out=[];for(const part of chunks){if(usage.count+part.length>4700)throw new Error('quota');const url='https://api.mymemory.translated.net/get?q='+encodeURIComponent(part)+'&langpair=ar%7C'+target+'&mt=1';const r=await fetch(url,{headers:{Accept:'application/json'}});const x=await r.json();if(!r.ok||Number(x.responseStatus)!==200||!x.responseData?.translatedText)throw new Error('provider');out.push(x.responseData.translatedText);usage.count+=part.length;try{localStorage.setItem(USAGE,JSON.stringify(usage))}catch{}await new Promise(resolve=>setTimeout(resolve,300))}return out.join(' ')}
  async function autoTranslate(item){
    if(!item?.id||!/[ء-ي]/.test(String(item.title||'')+String(item.body||'')))return;
    const all=cacheRead(),sig=itemKey(item);if(all[item.id]?.signature===sig)return;
    const usage=getUsage(),langs={},fields=['title','body','loc','period','importance'];
    try{for(const lang of ['EN','TR','FR']){const x={};for(const field of fields){const v=String(item[field]||'');if(v&&/[ء-ي]/.test(v))x[field]=await translateValue(v,lang.toLowerCase(),usage);else if(v)x[field]=v}langs[lang]=x}
      all[item.id]={signature:sig,langs};const raw=JSON.stringify(all);if(raw.length<180000)localStorage.setItem(CACHE,raw);
      if(typeof window.renderAll==='function')window.renderAll();if(typeof window.showToast==='function')window.showToast('تمت ترجمة المحتوى وحفظه محلياً.');
    }catch(e){if(typeof window.showToast==='function')window.showToast(e.message==='quota'?'انتهت الحصة اليومية للترجمة. بقي النص العربي متاحاً.':'تعذرت الترجمة حالياً. بقي النص العربي متاحاً.')}
  }
  async function autoTranslateSocial(item){if(item)await autoTranslate({id:'social:'+item.url,title:item.name,body:''})}
  function localizeSocial(item,lang){if(lang==='AR')return item.name;return cacheRead()['social:'+item.url]?.langs?.[lang]?.title||item.name}
  function seed(app){
    if(!app)return;let changed=false;
    const add=[
      {id:'p17',cat:'fort',title:'حصن ذي أشرق',loc:'موضع ذي أشرق',elevation:'غير مقاس ميدانياً',importance:'اسم حصن من قائمة المواقع المقترحة للتوثيق.',status:'local',body:'يضاف حصن ذي أشرق إلى سجل معالم المديرية لجمع الصور وتثبيت الموقع وتوثيق العناصر المعمارية والروايات المحلية.'},
      {id:'p18',cat:'mountain',title:'جبل الأشعوب',loc:'منطقة الأشعوب',elevation:'غير مقاس ميدانياً',importance:'مرتفع جبلي ضمن سجل المشاهد الطبيعية.',status:'local',body:'يضاف جبل الأشعوب إلى سجل المشاهد الجبلية لتوثيق القمم ومسارات الوصول والقرى القريبة بعد التحقق.'},
      {id:'p19',cat:'valley',title:'وادي نخلة',loc:'موضع وادي نخلة',elevation:'غير مقاس ميدانياً',importance:'وادي ضمن سجل المواضع الطبيعية المقترحة.',status:'local',body:'يضاف وادي نخلة إلى سجل الأودية لتوثيق موسم الجريان والروافد والمواضع والحقول المجاورة بعد التحقق.'}
    ];
    add.forEach(x=>{if(!app.places.some(p=>p.id===x.id)){app.places.push(x);changed=true}});
    if(!app.history.some(x=>x.id==='h7')){app.history.push({id:'h7',era:'modern',period:'مايو–يونيو 1915م',title:'محمد عائض العقاب والحشد المحلي عام 1915م',body:'تورد رواية يوسف بك حسن اسم الحاج محمد عقاب ضمن قادة محليين حشدوا رجالاً من المناطق الوسطى في حملة نحو لحج سنة 1915م. هذا حدث يسبق انتفاضة حبيش 1919م وينبغي فصله عنها.',status:'documented',source:'الساحل الغربي — رواية يوسف بك حسن',sourceUrl:'https://www.alsahil.net/news23517.html'});changed=true}
    if(!app.history.some(x=>x.id==='h8')){app.history.push({id:'h8',era:'modern',period:'17 مايو 1919م',title:'المواجهة الكبرى على جبل حبيش',body:'تحدد الدراسة التاريخية يوم 17 مايو 1919م لهجوم واسع على مواقع المقاومة في جبل حبيش، وتذكر تحركات في اتجاه عزلة الناحية والمشيرق وظُلمة، كما تنقل مقتل الشيخ عبدالعزيز بن عبدالكريم الحداد قرب حصن شافة. تختلف الروايات في مدة الانتفاضة وبعض تفاصيل المواجهات؛ لذلك لا تثبت هذه البطاقة أرقام قتلى أو أسرى محل خلاف.',status:'documented',source:'بلال الطيب، «حبيش.. مفتتح المجد وذروته»، 21 مايو 2022م',sourceUrl:'https://hekmahyemanya.com/آثار/حُبيش-مُفتتح-المجد-وذروته/'});changed=true}
    return changed;
  }
  window.HubaishCatalog={ui:I,districts:D,people:PEOPLE,quiz:QUIZ,refs:REFS,localizeItem:localize,renderDistricts:renderDistricts,renderPeople:renderPeople,renderRefs:renderRefs,renderCompass:compass,assistant:assistant,quizItem:quizItem,applyUi:applyUi,seed:seed,autoTranslate:autoTranslate,autoTranslateSocial:autoTranslateSocial,localizeSocial:localizeSocial};
})();