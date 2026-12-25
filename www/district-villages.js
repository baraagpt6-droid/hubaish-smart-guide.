(() => {
  'use strict';

  const clean = value => String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  const normalize = value => clean(value).toLocaleLowerCase('ar')
    .normalize('NFKD')
    .replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g, '')
    .replace(/\u0640/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[ضظ]/g, 'ظ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const KNOWN_VILLAGES = Object.freeze({
  "الناحية": [
    "الحمراء",
    "الشريف",
    "المحدادة",
    "الحيفان",
    "عسوف",
    "الظاهر",
    "سوادة",
    "بني مر",
    "شعب عربي",
    "السنايا",
    "نعت",
    "الجيوب",
    "العقندعة",
    "الكداف",
    "الأزخان",
    "المقراني",
    "الجربة",
    "النقطة",
    "الحجفة",
    "الكربة"
  ],
  "بني شبيب": [
    "المعشار",
    "النظاري",
    "العارضة",
    "المائمة",
    "الصائغ",
    "الربع",
    "حبران",
    "زاجر",
    "السحلة",
    "نجد السريع",
    "العدن العالي",
    "مؤتان",
    "مخيرعان"
  ],
  "قحزة": [
    "قحزة"
  ],
  "العارضة": [
    "العارضة العليا",
    "العارضة السفلى",
    "ذي وسطى",
    "الميدان",
    "نجد بعست",
    "المنزل",
    "عوض الروسة",
    "ذي راشد",
    "الحلة",
    "معاده"
  ],
  "المشيرق": [
    "الميتاء",
    "الشرف",
    "الخرفة",
    "النجر",
    "الخمس",
    "الزبيدي",
    "الفاقلة"
  ],
  "الصدر": [
    "جياء",
    "كرش",
    "نوعان",
    "الصدر",
    "محضار",
    "جرايش",
    "الفرأوى",
    "حسام الدين"
  ],
  "ربع ظلمة": [
    "ظلمة (مركز المديرية)",
    "ظلمة العليا",
    "القشاني",
    "الصوفي",
    "المدورة"
  ],
  "كومان": [
    "الزواحي",
    "نجمان",
    "حماحم"
  ],
  "شباع": [
    "العلاية",
    "شعب النجار",
    "النسائي",
    "فضاي",
    "مقارض",
    "مروحة",
    "المحلة",
    "المحجر"
  ],
  "الوطئة": [
    "العامر",
    "الحقامي",
    "المحجر"
  ],
  "الدارحي": [
    "الدارحي"
  ],
  "جبل عميقة": [
    "معدن",
    "حضار",
    "راجح",
    "المقداحة السفلى",
    "غلادس السفلى",
    "العريفة",
    "منزل عشي",
    "الحاج",
    "ذي ظاور",
    "العضادي"
  ],
  "الجعافرة": [
    "العيدان",
    "الحنائي",
    "الشاحة",
    "الصلوة",
    "الحطيم",
    "الجيرة",
    "القزعة",
    "المحرق",
    "المقصوص",
    "وحفان"
  ],
  "التفادي": [
    "ذي شوح",
    "الجنات",
    "التفادي",
    "الجيرة"
  ],
  "بني معين": [
    "السلف",
    "ذي دومان",
    "المنزل",
    "الجيرة",
    "المهاجمة",
    "بركة",
    "الريسة",
    "بيت البتول",
    "الحصات",
    "الصفاء"
  ],
  "صائر": [
    "مكر",
    "المحضوبة",
    "السحولة",
    "القيولين",
    "ساقين",
    "العريض",
    "الزبدي"
  ],
  "بني الضاحتين": [
    "السحلة",
    "علاي",
    "تلبة",
    "المكافسة",
    "عائص",
    "الجمل",
    "المشراح",
    "الجلادس",
    "الصافية",
    "هجار",
    "بيت النمنم",
    "الحقيق",
    "الضبر",
    "عكب",
    "الشتورة",
    "الفرانع"
  ],
  "جبل خضراء": [
    "النسر",
    "المحرمه",
    "رأس حبيش",
    "وشير",
    "بين الأكاء",
    "الشعب",
    "ذي جبره",
    "الضباري",
    "الشوافي",
    "الثوماني",
    "المملحة",
    "المشرافة",
    "هجامه"
  ],
  "السلق": [
    "ماين",
    "عاش",
    "الجباة",
    "جبل الودنين",
    "المصينعة",
    "السحلة",
    "خير موقع",
    "عزان",
    "عميقة"
  ],
  "الفراعى": [
    "المحاق",
    "الصفاء",
    "السعنة",
    "ذي عقيل"
  ],
  "وادي المعقاب": [
    "الحجفة",
    "رأس العزلة",
    "الأطراف",
    "العدن",
    "عكثب",
    "العنيقي",
    "المرباخة",
    "المعقاب",
    "ذي عرام",
    "الجحار",
    "الرونه"
  ],
  "تقيل العقاب": [
    "مروة",
    "الجراجر",
    "عدن",
    "مسلّل",
    "الشعب",
    "وثبة",
    "الحوفة",
    "الأعساب"
  ]
});
  const DISTRICT_ALIASES = Object.freeze({
  "بني الضاحتين": [
    "بني الضاحيتين"
  ],
  "الدارحي": [
    "الذارحي"
  ],
  "تقيل العقاب": [
    "نقيل العقاب"
  ],
  "الفراعى": [
    "الفراعي"
  ],
  "صائر": [
    "صاير"
  ]
});

  const DISTRICT_DETAILS = Object.freeze({
    "الجعافرة": Object.freeze({
      population: 3003,
      elevation: 1517,
      censusYear: 2004,
      summary: "إحدى عزل مديرية حبيش بمحافظة إب (نحو 3,003 نسمة، تعداد 2004)، تضم 5 قرى رئيسية وعدداً من المحلات والتجمعات التابعة.",
      mainVillages: Object.freeze([
        Object.freeze({name:"العيدان",population:131}),
        Object.freeze({name:"الحنائي",population:341}),
        Object.freeze({name:"الشاحة",population:196}),
        Object.freeze({name:"الصلوة",population:96}),
        Object.freeze({name:"الحطيم",population:41})
      ]),
      localities: Object.freeze([
        Object.freeze({name:"القزعة",parent:"العيدان"}),
        Object.freeze({name:"المقصوص",parent:"العيدان",population:23}),
        Object.freeze({name:"المحرق",parent:"الحنائي"})
      ]),
      localNotes: Object.freeze([
        Object.freeze({
          name:"الجيرة",
          label:"إفادة محلية — للمراجعة الحدودية",
          description:"تُنسب قرية الجيرة في سجلات تعداد 2004 إلى عزلة الناحية، وتُنسب محلة باسم الجيرة إلى عزلة جبل خضراء. ويظهر تجمع قريب شمال نقطة الجعافرة في بعض الخرائط؛ لذلك تبقى النسبة الحدودية قيد المراجعة."
        }),
        Object.freeze({
          name:"وحفان",
          label:"تجمّع محلي قيد التحقق",
          description:"اسم تجمع محلي متداول، ولم تتوفر قائمة منشورة مكتملة للمحلات تسمح بحسم تبعيته."
        }),
        Object.freeze({
          name:"جبل المشعب",
          label:"إفادة محلية",
          description:"قمة جبلية تُنسب محلياً إلى قرية الجيرة. وتذكر الإفادة المحلية أن الأتراك سكنوا القمة قديماً، وأن آثار بيوت قديمة ما زالت موجودة فيها."
        })
      ]),
      searchTerms: Object.freeze([
        "الجيرة","الجيره","القزعة","القزعه","الحنائي","الشاحة","الشاحه",
        "الصلوة","الصلوه","المحرق","المقصوص","وحفان","جبل المشعب"
      ])
    })
  });

  function districtDetails(name) {
    const details = DISTRICT_DETAILS[name];
    return details ? JSON.parse(JSON.stringify(details)) : null;
  }

  function districtFromRecord(record, names) {
    const fields = [
      record.subdistrict, record.subdistrict_ar, record.cuzla,
      record.district_name_ar, record.districtName
    ].filter(Boolean).map(normalize);
    const location = normalize([
      record.location, record.location_ar, record.location_en
    ].filter(Boolean).join(' '));

    const nameVariants = name => [name, ...(DISTRICT_ALIASES[name] || [])];
    const fromField = names.find(name => fields.some(field => nameVariants(name).some(alias =>
      field === normalize(alias) || field === normalize('عزلة ' + alias) || field === normalize('ناحية ' + alias)))) || '';

    const fromLocation = names.find(name => nameVariants(name).some(alias =>
      phraseMatches(location, 'عزلة ' + alias) || phraseMatches(location, 'ناحية ' + alias) ||
      phraseMatches(location, 'sub-district ' + alias) || phraseMatches(location, 'subdistrict ' + alias))) || '';

    if (fromField && fromLocation && fromField !== fromLocation) return '';
    return fromField || fromLocation;
  }

  function villageNames(record) {
    const text = [
      record.location, record.location_ar, record.location_en,
      record.title, record.title_ar, record.name, record.name_ar
    ].filter(Boolean).join(' · ');
    const matches = text.matchAll(/(?:قرية|قرى)\s*([^·–—،؛,.()]+)/gu);
    const output = [];
    for (const match of matches) {
      let name = clean(match[1])
        .replace(/\s+(?:عزلة|ناحية|مديرية)\s.*$/u, '')
        .replace(/\s+(?:Hubaish|Hobeish|Hubaish District)\s.*$/iu, '')
        .replace(/[–—،؛,.]+$/u, '')
        .trim();
      if (name && name.length <= 70 && !/^(?:حبيش|اليمن|إب)$/u.test(name)) output.push(name);
    }
    return [...new Set(output)];
  }

  function collectRows(source, output) {
    if (!source || typeof source !== 'object') return;
    for (const value of Object.values(source)) {
      if (!Array.isArray(value)) continue;
      value.forEach(record => {
        if (record && typeof record === 'object' && !Array.isArray(record)) output.push(record);
      });
    }
  }

  function buildIndex(names, primaryData, liveData) {
    const output = Object.create(null);
    names.forEach(name => {
      const details = DISTRICT_DETAILS[name];
      const row = {
        villages: [...(KNOWN_VILLAGES[name] || [])],
        searchTerms: details ? [...details.searchTerms] : [],
        references: 0
      };
      output[name] = row;
      (DISTRICT_ALIASES[name] || []).forEach(alias => { output[alias] = row; });
    });
    const rows = [];
    collectRows(primaryData, rows);
    collectRows(liveData, rows);
    const seen = new Set();
    names.forEach(name => (KNOWN_VILLAGES[name] || []).forEach(village => {
      seen.add(normalize(name) + '|' + normalize(village));
    }));

    rows.forEach(record => {
      const district = districtFromRecord(record, names);
      if (!district) return;
      const places = villageNames(record);
      if (places.length) {
        places.forEach(village => {
          if (district === 'الجعافرة' &&
              !output[district].villages.some(existing => normalize(existing) === normalize(village))) return;
          const key = normalize(district) + '|' + normalize(village);
          if (seen.has(key)) return;
          seen.add(key);
          output[district].villages.push(village);
        });
      }
      output[district].references += 1;
    });

    // Keep the community reference sequence supplied for this edition.

    return output;
  }

  function resolveDistrictName(query, names = Object.keys(KNOWN_VILLAGES)) {
    const raw = normalize(query);
    if (!raw) return '';
    let candidate = '';
    for (const prefix of ['عزله ', 'ناحيه ']) {
      const index = raw.lastIndexOf(prefix);
      if (index >= 0) {
        candidate = raw.slice(index + prefix.length).trim();
        break;
      }
    }
    if (!candidate) return '';
    const canonical = value => normalize(value);
    const requested = canonical(candidate);
    for (const name of names) {
      const variants = [name, ...(DISTRICT_ALIASES[name] || [])].map(canonical);
      if (variants.includes(requested)) return name;
    }
    return '';
  }

  function matchesVillage(query, village) {
    const needle = normalize(query);
    const name = normalize(village);
    return !!needle && !!name && (name.includes(needle) || needle.includes(name));
  }

  function phraseMatches(value, phrase) {
    const text = normalize(value);
    const target = normalize(phrase);
    const index = text.indexOf(target);
    if (index < 0) return false;
    const tail = text.slice(index + target.length).trim();
    if (/^(?:بحسب|وفق|روايه|الروايه|غير|قيد|محتمل|تحت|needs|pending|according|reportedly)(?:\s|$)/u.test(tail)) return false;
    return true;
  }

  function matchesRecordLocation(record, place, kind = 'village') {
    const needle = normalize(place);
    if (!needle || !record || typeof record !== 'object') return false;
    const locations = [
      record.location, record.location_ar, record.location_en
    ].filter(Boolean);
    if (kind === 'district') {
      const fields = [
        record.subdistrict, record.subdistrict_ar, record.cuzla,
        record.district, record.district_name_ar, record.districtName
      ].filter(Boolean).map(normalize);
      if (fields.includes(needle)) return true;
      const phrases = [
        'عزلة ' + place, 'ناحية ' + place,
        'sub-district ' + place, 'subdistrict ' + place
      ];
      return locations.some(value => phrases.some(phrase => phraseMatches(value, phrase)));
    }
    const phrases = ['قرية ' + place, 'قرى ' + place, 'village ' + place, 'village of ' + place];
    return locations.some(value => phrases.some(phrase => phraseMatches(value, phrase)));
  }

  function filterDistricts(items, options = {}) {
    const query = normalize(options.query || '');
    const districtChoice = clean(options.district || '');
    const district = !districtChoice || districtChoice === 'all' ? '' : normalize(districtChoice);
    const type = options.type || 'all';
    const favoriteOnly = options.favoriteOnly === true;
    return items.filter(item => {
      if (district && normalize(item.name) !== district) return false;
      if (favoriteOnly && !item.isFavorite) return false;
      if (type === 'villages' && !item.villages.length) return false;
      if (type === 'heritage' && !item.references) return false;
      if (query && ![item.name, ...(item.villages || []), ...(item.searchTerms || [])]
        .some(value => normalize(value).includes(query))) return false;
      return true;
    });
  }

  window.HubaishDistrictVillages = Object.freeze({
    normalize,
    resolveDistrictName,
    knownVillages: name => [...(KNOWN_VILLAGES[name] || [])],
    getDistrictDetails: districtDetails,
    buildIndex,
    filterDistricts,
    matchesVillage,
    matchesRecordLocation,
    villageNames,
    districtFromRecord
  });
})();