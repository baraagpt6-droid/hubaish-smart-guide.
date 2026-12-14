'use strict';
(() => {
  const WORKER = 'https://hubaish-cms.baraagpt6.workers.dev';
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
    sale: 'للبيع',
    wanted: 'للطلب',
    book: 'كتب ومراجع',
    book_sale: 'بيع كتب',
    book_exchange: 'تبادل كتب'
  };
  const FILTER_LABELS = {
    AR: {coffee:'البن الحبيشي',honey:'العسل البلدي',family:'الأسر المنتجة',food:'المحلات والأسر',shop:'المحلات التجارية',artisan:'الحرف اليدوية',craft:'الحرف والمنتجات المحلية',all:'كل السوق',weekly_market:'السوق الأسبوعي',driver:'النقل والسائقون',service:'الخدمات',sale:'للبيع',wanted:'للطلب',book:'كتب ومراجع',books:'الكتب والمراجع',book_sale:'بيع كتب',book_exchange:'تبادل كتب'},
    EN: {coffee:'Hubaish coffee',honey:'Local honey',family:'Home producers',food:'Shops and families',shop:'Local shops',artisan:'Handicrafts',craft:'Crafts and local products',all:'All market',weekly_market:'Weekly market',driver:'Transport',service:'Services',sale:'For sale',wanted:'Wanted',book:'Books',books:'Books and references',book_sale:'Books for sale',book_exchange:'Book exchange'},
    TR: {coffee:'Hubaish kahvesi',honey:'Yerel bal',family:'Ev üreticileri',food:'Dükkânlar ve aileler',shop:'Yerel dükkânlar',artisan:'El sanatları',craft:'El sanatları ve yerel ürünler',all:'Tüm pazar',weekly_market:'Haftalık pazar',driver:'Ulaşım',service:'Hizmetler',sale:'Satılık',wanted:'Aranıyor',book:'Kitaplar',books:'Kitap ve kaynaklar',book_sale:'Satılık kitaplar',book_exchange:'Kitap değişimi'},
    FR: {coffee:'Café de Hubaish',honey:'Miel local',family:'Producteurs familiaux',food:'Commerces et familles',shop:'Commerces locaux',artisan:'Artisanat',craft:'Artisanat et produits locaux',all:'Tout le marché',weekly_market:'Marché hebdomadaire',driver:'Transport',service:'Services',sale:'À vendre',wanted:'Recherché',book:'Livres',books:'Livres et références',book_sale:'Livres à vendre',book_exchange:'Échange de livres'}
  };
  const MARKET_FILTER_COPY = {
    AR:{all:'الكل',coffee_honey:'البن والعسل',family_shop:'المحلات والأسر',artisan_service:'الحرف والخدمات',book:'الكتب والمراجع',verified:'الموثّقون فقط',bookSale:'بيع الكتب',bookExchange:'تبادل الكتب',addBook:'+ اعرض كتاباً'},
    EN:{all:'All',coffee_honey:'Coffee and honey',family_shop:'Shops and families',artisan_service:'Crafts and services',book:'Books and references',verified:'Verified only',bookSale:'Books for sale',bookExchange:'Book exchange',addBook:'+ List a book'},
    TR:{all:'Tümü',coffee_honey:'Kahve ve bal',family_shop:'Dükkânlar ve aileler',artisan_service:'El sanatları ve hizmetler',book:'Kitaplar ve kaynaklar',verified:'Yalnızca doğrulanmış',bookSale:'Satılık kitaplar',bookExchange:'Kitap takası',addBook:'+ Kitap ekle'},
    FR:{all:'Tout',coffee_honey:'Café et miel',family_shop:'Commerces et familles',artisan_service:'Artisanat et services',book:'Livres et références',verified:'Vérifiés uniquement',bookSale:'Livres à vendre',bookExchange:'Échange de livres',addBook:'+ Ajouter un livre'}
  };
  const CARD_COPY = {
    AR:{auto:'نُشر بعد فحص الحماية',verified:'موثّق ✓',local:'إعلان محلي',title:'إعلان من المجتمع',owner:'معلن من المجتمع',body:'لا يوجد وصف إضافي.',source:'المصدر: ',call:'اتصال',private:'وسيلة التواصل غير منشورة',admin:'التواصل مع إدارة الدليل',inquiry:'استفسار أو ملاحظة بخصوص إعلان في سوق حبيش',id:'معرّف الإعلان: ',unavailable:'غير متاح',listingTitle:'العنوان: ',category:'التصنيف: ',location:'الموقع: ',published:'رقم المعلن المنشور: ',sale:'للبيع',exchange:'للتبادل',addBook:'أضف إلى سلة الكتب',share:'مشاركة الإعلان',shareTitle:'إعلان من سوق حبيش',copied:'تم نسخ تفاصيل الإعلان للمشاركة.',shareError:'تعذرت مشاركة الإعلان من هذا الجهاز.',qr:'بطاقة رقمية QR',report:'إبلاغ',sourceOpen:'فتح المصدر',dateUnavailable:'تاريخ النشر غير متوفر',count:'إعلان',noResults:'لا توجد نتائج مطابقة',noCategory:'لا توجد إعلانات في هذا التصنيف.',noListings:'سوق حبيش يبدأ بمساهمات أهله.',changeFilter:'غيّر التصنيف أو كلمة البحث.',emptyListings:'لا توجد إعلانات معتمدة حالياً. أرسل إعلانك، وسيظهر بعد فحصه واعتماده.',submitListing:'أعلن عن منتج أو خدمة'},
    EN:{auto:'Published after safety checks',verified:'Verified ✓',local:'Local listing',title:'Community listing',owner:'Community seller',body:'No additional description.',source:'Source: ',call:'Call',private:'Contact details are not published',admin:'Contact guide administration',inquiry:'Question or feedback about a Hubaish Market listing',id:'Listing ID: ',unavailable:'Not available',listingTitle:'Title: ',category:'Category: ',location:'Location: ',published:'Published seller phone: ',sale:'For sale',exchange:'For exchange',addBook:'Add to book basket',share:'Share listing',shareTitle:'Hubaish Market listing',copied:'Listing details copied for sharing.',shareError:'This device could not share the listing.',qr:'QR business card',report:'Report',sourceOpen:'Open source',dateUnavailable:'Publication date unavailable',count:'listings',noResults:'No matching results',noCategory:'No listings in this category.',noListings:'Hubaish Market starts with contributions from its community.',changeFilter:'Change the category or search term.',emptyListings:'There are no approved listings yet. Submit a listing to be reviewed for publication.',submitListing:'List a product or service'},
    TR:{auto:'Güvenlik kontrolünden sonra yayımlandı',verified:'Doğrulandı ✓',local:'Yerel ilan',title:'Topluluk ilanı',owner:'Topluluk satıcısı',body:'Ek açıklama yok.',source:'Kaynak: ',call:'Ara',private:'İletişim bilgileri yayımlanmıyor',admin:'Rehber yönetimiyle iletişim',inquiry:'Hubaish Pazarı ilanı hakkında soru veya geri bildirim',id:'İlan kimliği: ',unavailable:'Mevcut değil',listingTitle:'Başlık: ',category:'Kategori: ',location:'Konum: ',published:'Yayımlanan satıcı telefonu: ',sale:'Satılık',exchange:'Takas',addBook:'Kitap sepetine ekle',share:'İlanı paylaş',shareTitle:'Hubaish Pazarı ilanı',copied:'İlan bilgileri kopyalandı.',shareError:'İlan bu cihazdan paylaşılamadı.',qr:'QR dijital kartı',report:'Bildir',sourceOpen:'Kaynağı aç',dateUnavailable:'Yayın tarihi yok',count:'ilan',noResults:'Eşleşen sonuç yok',noCategory:'Bu kategoride ilan yok.',noListings:'Hubaish Pazarı topluluk katkılarıyla başlar.',changeFilter:'Kategoriyi veya arama sözcüğünü değiştirin.',emptyListings:'Henüz onaylanmış ilan yok. İnceleme için ilan gönderin.',submitListing:'Ürün veya hizmet ekle'},
    FR:{auto:'Publié après vérification de sécurité',verified:'Vérifié ✓',local:'Annonce locale',title:'Annonce communautaire',owner:'Vendeur communautaire',body:'Aucune description supplémentaire.',source:'Source : ',call:'Appeler',private:'Les coordonnées ne sont pas publiées',admin:'Contacter l’administration du guide',inquiry:'Question ou remarque sur une annonce du marché de Hubaish',id:'ID de l’annonce : ',unavailable:'Indisponible',listingTitle:'Titre : ',category:'Catégorie : ',location:'Lieu : ',published:'Téléphone du vendeur publié : ',sale:'À vendre',exchange:'À échanger',addBook:'Ajouter au panier de livres',share:'Partager l’annonce',shareTitle:'Annonce du marché de Hubaish',copied:'Les détails de l’annonce ont été copiés.',shareError:'Impossible de partager cette annonce depuis cet appareil.',qr:'Carte numérique QR',report:'Signaler',sourceOpen:'Ouvrir la source',dateUnavailable:'Date de publication indisponible',count:'annonces',noResults:'Aucun résultat correspondant',noCategory:'Aucune annonce dans cette catégorie.',noListings:'Le marché de Hubaish commence avec les contributions de sa communauté.',changeFilter:'Changez la catégorie ou le terme de recherche.',emptyListings:'Aucune annonce approuvée. Envoyez une annonce pour examen.',submitListing:'Publier un produit ou un service'}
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
  let initialized = false;

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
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

  function visibleRecords() {
    const query = normalizeArabic($('marketSearchInput')?.value || '');
    return records.filter(item => {
      const searchable = normalizeArabic([
        item.title, item.name, item.body, item.location, item.source,
        Array.isArray(item.tags) ? item.tags.join(' ') : item.tags,
        LABELS[item.marketCategory] || ''
      ].join(' '));
      let categoryMatch = true;
      if (activeCategory === 'coffee_honey') {
        categoryMatch = ['coffee','honey'].includes(item.marketCategory) || /بن|قهو|عسل|سدر|coffee|honey/i.test(searchable);
      } else if (activeCategory === 'family_shop') {
        categoryMatch = ['family','shop','food'].includes(item.marketCategory);
      } else if (activeCategory === 'artisan_service') {
        categoryMatch = ['artisan','craft','service','driver','weekly_market'].includes(item.marketCategory);
      } else if (activeCategory === 'book') {
        categoryMatch = ['book','books'].includes(item.marketCategory);
      } else if (activeCategory === 'book_sale') {
        categoryMatch = ['book','books'].includes(item.marketCategory) && item.bookMode !== 'exchange';
      } else if (activeCategory === 'book_exchange') {
        categoryMatch = ['book','books'].includes(item.marketCategory) && item.bookMode === 'exchange';
      }
      return categoryMatch && (!query || searchable.includes(query));
    });
  }

  function renderFilters() {
    const root = $('marketCategoryFilters');
    if (!root) return;
    const bookActions = document.querySelector('.market-book-quick-actions');
    root.replaceChildren();
    const translated = MARKET_FILTER_COPY[marketLanguage()] || MARKET_FILTER_COPY.AR;
    const filters = ['all','coffee_honey','family_shop','artisan_service','book'];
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
    const date = element('time', 'market-card-date', dateLabel(item.createdAt));
    head.append(category, date);
    if (item.autoPublished === true) head.append(element('span', 'market-card-publish-state', copy.auto));
    if (item.verified === true) head.append(element('span', 'market-card-verified', copy.verified));
    const title = element('h3', 'market-card-title', item.title || item.name || copy.title);
    const owner = element('p', 'market-card-owner', item.name || copy.owner);
    const body = element('p', 'market-card-body', item.body || copy.body);
    const meta = element('div', 'market-card-meta');
    if (item.location) meta.append(element('span', '', item.location));
    if (item.marketPrice > 0) meta.append(element('strong', 'market-card-price', Number(item.marketPrice).toLocaleString(localeForMarket(), { maximumFractionDigits: 2 }) + ' ' + (item.marketCurrency || 'YER')));
    if (item.discountPercent > 0) meta.append(element('span', 'market-card-discount', String(item.discountPercent) + '% ' + (marketLanguage()==='AR'?'خصم':marketLanguage()==='EN'?'off':marketLanguage()==='TR'?'indirim':'de réduction')));
    if (item.source) meta.append(element('span', '', copy.source + item.source));
    card.append(head, title, owner, body);
    if (meta.childElementCount) card.append(meta);

    if (item.contactPublic === true && item.contactPublicValue) {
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
        actions.append(element('span', 'market-card-contact-text', contact));
      }
      card.append(actions);
    } else {
      card.append(element('p', 'market-private-note', copy.private));
    }

    const actions = element('div', 'market-card-actions');
    const adminContact = element('button', 'market-report-button market-admin-contact-button', copy.admin);
    adminContact.type = 'button';
    adminContact.addEventListener('click', () => {
      const details = [
        copy.inquiry,
        copy.id + String(item.id || copy.unavailable),
        copy.listingTitle + String(item.title || item.name || copy.unavailable),
        copy.category + String(categoryLabels[item.marketCategory] || copy.local),
        copy.location + String(item.location || copy.unavailable),
        item.contactPublic === true && item.contactPublicValue ? copy.published + String(item.contactPublicValue) : ''
      ].filter(Boolean).join('\n');
      window.HubaishAdminContact?.open(copy.admin, details);
    });
    actions.append(adminContact);
    if (item.mapsUrl) {
      try {
        const mapUrl=new URL(item.mapsUrl);
        if (mapUrl.protocol==='https:' && ['google.com','www.google.com','maps.google.com','maps.app.goo.gl'].includes(mapUrl.hostname)) {
          const mapLink=element('a','market-contact-link',marketLanguage()==='AR'?'الموقع':marketLanguage()==='EN'?'Map':marketLanguage()==='TR'?'Harita':'Carte');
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
      const text = [item.title || item.name, item.body, item.location, item.contactPublic === true ? item.contactPublicValue : ''].filter(Boolean).join('\n');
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
    const qr = element('button', 'market-qr-button', copy.qr);
    qr.type = 'button';
    qr.addEventListener('click', () => window.HubaishLifeTools?.showBusinessCard(item));
    actions.append(qr);
    const report = element('button', 'market-report-button', copy.report);
    report.type = 'button';
    report.addEventListener('click', () => window.HubaishLifeTools?.reportRecord('marketplace', item.id));
    actions.append(report);
    const sourceUrl = safeSourceUrl(item.source);
    if (sourceUrl) {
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
    status.dataset.state = state;
  }

  function render() {
    const root = $('marketDirectory');
    if (!root) return;
    root.replaceChildren();
    const results = visibleRecords();
    const copy = marketCopy();
    const count = $('marketDirectoryCount');
    if (count) count.textContent = results.length ? results.length.toLocaleString(localeForMarket()) + ' ' + copy.count : copy.noResults;
    if (!results.length) {
      const empty = element('div', 'market-empty');
      empty.append(
        element('strong', '', records.length ? copy.noCategory : copy.noListings),
        element('p', '', records.length ? copy.changeFilter : copy.emptyListings)
      );
      const add = element('button', 'btn-primary', copy.submitListing);
      add.type = 'button';
      add.dataset.marketSubmit = 'true';
      empty.append(add);
      root.append(empty);
      return;
    }
    const grid = element('div', 'market-card-grid');
    results.slice(0, 120).forEach(item => grid.append(renderCard(item)));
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
      const result = window.HubaishApi?.fetchJSON
        ? await window.HubaishApi.fetchJSON(WORKER + API_PATH, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
            cache: 'no-store',
            signal: controller.signal
          }, 20000)
        : await (async () => {
            const response = await fetch(WORKER + API_PATH, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
              body: JSON.stringify(payload),
              cache: 'no-store',
              signal: controller.signal
            });
            const body = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(body.error || 'تعذر إرسال الإعلان.');
            return body;
          })();
      if (result.autoPublished !== true) throw new Error('لم يؤكد الخادم إتمام فحص الإعلان ونشره.');
      form.reset();
      setSubmissionStatus(form, 'تم نشر الإعلان بعد فحص الحماية الآلي. لا تظهر وسيلة التواصل إلا بموافقتك.', 'success');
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
    const item = records.find(row => String(row.id) === String(id));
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
    if (['coffee','honey','food','craft','service','books','book'].includes(category)) return category === 'books' ? 'book' : category;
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
        shopDescription:shop.description||'',shopId:shop.id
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
    if (!silent && !records.length) {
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
      const drawerTrigger = document.getElementById('uxOpenMarketForm');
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
    bindMarketActionDelegation();
    const { form } = moveSubmissionForm();
    bindSubmissionForm(form);
    $('marketRefreshButton')?.addEventListener('click', () => load());
    document.addEventListener('hubaish:marketplace-updated', () => load({ silent: true }));
    window.addEventListener('hubaish:languagechange',renderFilters);
    renderFilters();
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
