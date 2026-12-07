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
    .replace(/[ؤئ]/g, 'ء')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  function districtFromRecord(record, names) {
    const fields = [
      record.subdistrict, record.subdistrict_ar, record.cuzla,
      record.district_name_ar, record.districtName
    ].filter(Boolean).map(normalize);
    const location = normalize([
      record.location, record.location_ar, record.location_en
    ].filter(Boolean).join(' '));

    const fromField = names.find(name => {
      const value = normalize(name);
      return fields.some(field => field === value ||
        field === normalize('عزلة ' + name) ||
        field === normalize('ناحية ' + name));
    }) || '';

    const fromLocation = names.find(name =>
      phraseMatches(location, 'عزلة ' + name) ||
      phraseMatches(location, 'ناحية ' + name) ||
      phraseMatches(location, 'sub-district ' + name) ||
      phraseMatches(location, 'subdistrict ' + name)
    ) || '';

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
      output[name] = { villages: [], references: 0 };
    });
    const rows = [];
    collectRows(primaryData, rows);
    collectRows(liveData, rows);
    const seen = new Set();

    rows.forEach(record => {
      const district = districtFromRecord(record, names);
      if (!district) return;
      const places = villageNames(record);
      if (places.length) {
        places.forEach(village => {
          const key = normalize(district) + '|' + normalize(village);
          if (seen.has(key)) return;
          seen.add(key);
          output[district].villages.push(village);
        });
      }
      output[district].references += 1;
    });

    Object.values(output).forEach(item => {
      item.villages.sort((a, b) => a.localeCompare(b, 'ar'));
    });
    return output;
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
      if (query && ![item.name, ...(item.villages || [])].some(value => normalize(value).includes(query))) return false;
      return true;
    });
  }

  window.HubaishDistrictVillages = Object.freeze({
    normalize,
    buildIndex,
    filterDistricts,
    matchesVillage,
    matchesRecordLocation,
    villageNames,
    districtFromRecord
  });
})();