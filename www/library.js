'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const WORKER='https://hubaish-cms.baraag6.workers.dev';
  const SETTINGS='hubaish.library.reader.v1', CART='hubaish.library.book-cart.v1';
  const SECTIONS=[
    {id:'landmarks',title:'المعالم والمساجد',keys:['landmarkRecords','additionalMosques']},
    {id:'schools',title:'المدارس وهجر العلم',keys:['schools']},
    {id:'works',title:'الكتب والمؤلفات',keys:['works']},
    {id:'people',title:'الأعلام والسير',keys:['people','honorRoll']},
    {id:'families',title:'الأسر والذاكرة المجتمعية',keys:['families']},
    {id:'archives',title:'الأرشيف والوثائق',keys:['archives']},
    {id:'research',title:'البحوث والمراجع',keys:['researchNotes']}
  ];
  const COVERS=[
    {id:'memory-clouds',title:'حبيش.. ذاكرة الغيم وحكاية المكان',subtitle:'من حصون ذي الكلاع إلى نبض الحاضر والتنمية',credit:'م. صادق محمد الناهي',type:'غلاف مرفق',file:'book-memory-of-clouds.webp'},
    {id:'atlas-22',title:'أطلس العزل الـ22 والأسواق الشعبية في حبيش',subtitle:'منظومة دليل حبيش الرقمي',credit:'منظومة دليل حبيش الرقمي',type:'غلاف مرفق',file:'book-atlas-22.webp'},
    {id:'coffee-terraces',title:'مدرجات البن في حبيش',subtitle:'مشهد بصري للمرتفعات الزراعية',credit:'صورة مرفقة',type:'صورة مرفقة',file:'book-coffee-terraces.webp'}
  ];
  let active='all',query='',covered=true,cart=loadCart(),started=false;
  const txt=(v,n=1200)=>String(v??'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,n);
  const norm=v=>txt(v,4000).toLowerCase().normalize('NFKD').replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g,'').replace(/\u0640/g,'').replace(/[أإآٱ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[ؤئ]/g,'ء').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
  function el(tag,cls,value){const node=document.createElement(tag);if(cls)node.className=cls;if(value!==undefined)node.textContent=String(value);return node;}
  function settings(){try{const s=JSON.parse(localStorage.getItem(SETTINGS)||'{}');return{scale:Math.min(1.25,Math.max(.9,Number(s.scale)||1)),spacing:Math.min(2.35,Math.max(1.55,Number(s.spacing)||1.85))}}catch{return{scale:1,spacing:1.85}}}
  function loadCart(){try{const v=JSON.parse(localStorage.getItem(CART)||'[]');return Array.isArray(v)?v.filter(x=>x&&x.id&&x.title).slice(0,40):[]}catch{return[]}}
  function saveCart(){try{localStorage.setItem(CART,JSON.stringify(cart))}catch{}}
  function data(){return window.HubaishKnowledge?.getData?.()||{}}
  function records(){const d=data(),out=[];SECTIONS.forEach(s=>s.keys.forEach(k=>(Array.isArray(d[k])?d[k]:[]).forEach(r=>out.push({section:s,...r}))));return out;}
  function title(r){return txt(r.title||r.name||'سجل معرفي',200)}
  function body(r){return txt(r.summary||r.body||r.bio||r.description||r.note||r.contribution||r.period||r.kind||'لا يتوفر وصف إضافي في المصدر المحلي.',1800)}
  function renderCovers(){
    const root=$('libraryCoverGrid');if(!root)return;root.replaceChildren();
    COVERS.forEach(x=>{
      const card=el('article','library-cover-card');
      if(x.file){
        const img=document.createElement('img');img.src='./assets/images/library/'+x.file;img.alt=x.title;img.loading='lazy';img.decoding='async';
        img.addEventListener('error',()=>{const fallback=el('div','library-cover-fallback');fallback.append(el('span','','HUBAISH DIGITAL LIBRARY'),el('strong','',x.title));img.replaceWith(fallback)},{once:true});
        card.append(img);
      }else{
        const art=el('div','library-cover-fallback');art.append(el('span','','HUBAISH DIGITAL LIBRARY'),el('strong','',x.title),el('span','','حبيش • اليمن'));card.append(art);
      }
      const copy=el('div','library-cover-copy');copy.append(el('span','library-eyebrow',x.type),el('h4','library-cover-title',x.title),el('p','library-cover-subtitle',x.subtitle),el('small','library-cover-attribution',x.credit));card.append(copy);root.append(card);
    });
    const author=el('article','library-author-card'),portrait=document.createElement('img');portrait.src='./assets/images/library/author-sadeq-alnahi.webp';portrait.alt='صورة م. صادق محمد الناهي كما وردت مع مواد المكتبة';portrait.loading='lazy';portrait.decoding='async';
    portrait.addEventListener('error',()=>{const fallback=el('div','library-author-fallback','ص');portrait.replaceWith(fallback)},{once:true});
    const copy=el('div','library-author-copy');copy.append(el('span','library-eyebrow','صورة مرفقة'),el('strong','','م. صادق محمد الناهي'),el('p','','نسبة المؤلف كما تظهر على غلاف المادة المرفقة.'));author.append(portrait,copy);root.append(author);
  }
  function renderTabs(){const root=$('librarySectionTabs');if(!root)return;root.replaceChildren();[{id:'all',title:'الكل'},...SECTIONS.map(s=>({id:s.id,title:s.title}))].forEach(x=>{const b=el('button','library-section-tab'+(active===x.id?' active':''),x.title);b.type='button';b.dataset.librarySection=x.id;b.setAttribute('aria-pressed',String(active===x.id));root.append(b)})}
  function renderReader(){
    const root=$('libraryRecords');if(!root)return;root.replaceChildren();
    const all=records().filter(r=>(active==='all'||r.section.id===active)&&(!query||norm([title(r),body(r),r.source,r.location,r.cuzla,r.category].join(' ')).includes(norm(query))));
    all.forEach(r=>{const card=el('article','library-record-card'),head=el('div','library-record-head');head.append(el('span','library-record-section',r.section.title));const status=txt(r.status||r.evidence||'',180);if(status)head.append(el('span','library-record-status',status));card.append(head,el('h4','library-record-title',title(r)),el('p','library-record-body',body(r)));const meta=el('div','library-record-meta'),location=txt(r.location||r.cuzla||r.subdistrict||'',180),source=txt(r.source||r.source_year_ar||r.evidence||'الموسوعة المحلية',260);if(location)meta.append(el('span','',location));meta.append(el('span','',source));card.append(meta);root.append(card)});
    const count=$('libraryResultCount');if(count)count.textContent=all.length.toLocaleString('ar-YE')+' سجل';
    if(!all.length)root.append(el('p','library-empty',Object.keys(data()).length?'لا توجد نتائج مطابقة في هذا الباب.':'يجري تحميل بيانات الموسوعة. أعد فتح القسم بعد الاتصال.'));
  }
  function renderDistricts(){
    const root=$('libraryDistrictGrid');if(!root)return;root.replaceChildren();
    const rows=window.HubaishCatalog?.districts||[];
    rows.forEach((d,i)=>{const card=el('article','library-district-card');card.append(el('span','library-district-index',String(i+1).padStart(2,'0')),el('h4','',d[0]||'اسم غير متاح'),el('p','',d[4]||'لا يوجد وصف إضافي في القائمة المرجعية.'));const b=el('button','btn-sm','فتح في دليل العزل');b.type='button';b.addEventListener('click',()=>{document.querySelector('.nav-btn[data-tab="heritage"]')?.click();const input=$('uzalSearchInput');if(input){input.value=d[0]||'';input.dispatchEvent(new Event('input',{bubbles:true}))}});card.append(b);root.append(card)});
    if(rows.length!==22)root.append(el('p','library-data-note','عدد الأسماء المتاح في المصدر الحالي '+rows.length+'. القائمة المرجعية بانتظار اعتماد مديرية حبيش.'));
  }
  function renderBasket(){
    const root=$('bookBasketItems');if(!root)return;root.replaceChildren();if(!$('bookBasketCount'))return;$('bookBasketCount').textContent=cart.length.toLocaleString('ar-YE');
    if(!cart.length)root.append(el('p','library-empty','السلة فارغة. أضف كتاباً من إعلانات السوق.'));
    cart.forEach(x=>{const row=el('div','book-basket-row');row.append(el('span','',x.title));const remove=el('button','book-basket-remove','إزالة');remove.type='button';remove.addEventListener('click',()=>{cart=cart.filter(y=>y.id!==x.id);saveCart();renderBasket()});row.append(remove);root.append(row)});
    if($('bookBasketTotal'))$('bookBasketTotal').textContent=cart.length.toLocaleString('ar-YE')+' كتب';
    if($('bookBasketWhatsapp'))$('bookBasketWhatsapp').disabled=!cart.length;
  }
  function addBook(item){
    if(!item?.id)return;const row={id:String(item.id),title:txt(item.title||item.name,180),mode:txt(item.bookMode||'sale',20),price:Number(item.bookPrice)||0,currency:txt(item.bookCurrency||'YER',6),location:txt(item.location,120)};
    const exists=cart.some(x=>x.id===row.id);if(!exists)cart.push(row);cart=cart.slice(0,40);saveCart();renderBasket();if($('bookBasketStatus'))$('bookBasketStatus').textContent=exists?'الكتاب موجود في السلة.':'أضيف الكتاب إلى السلة.';
  }
  function refreshBooks(){
    const root=$('bookStoreGrid');if(!root)return;root.replaceChildren();const rows=(window.HubaishMarket?.getRecords?.()||[]).filter(x=>x.marketCategory==='book');
    if($('bookStoreStatus'))$('bookStoreStatus').textContent=rows.length?'إعلانات الكتب المعتمدة: '+rows.length.toLocaleString('ar-YE'):'لا توجد إعلانات كتب معتمدة حالياً.';
    if(!rows.length){root.append(el('p','library-empty','لا توجد كتب معروضة. أرسل إعلان كتاب من نموذج السوق ليظهر بعد اعتماده.'));return;}
    rows.forEach(x=>{const card=el('article','book-store-card');card.append(el('span','library-record-section',x.bookMode==='exchange'?'للتبادل':'للبيع'),el('h4','',x.title||x.name),el('p','',x.body||'لا يوجد وصف إضافي.'));if(x.bookPrice)card.append(el('strong','book-store-price',Number(x.bookPrice).toLocaleString('ar-YE')+' '+(x.bookCurrency||'YER')));if(x.location)card.append(el('small','book-store-location',x.location));const button=el('button','btn-primary','أضف إلى سلة الكتب');button.type='button';button.addEventListener('click',()=>addBook(x));card.append(button);root.append(card)});
  }
  function sendBasket(){if(!cart.length)return;const lines=cart.map((x,i)=>(i+1)+'. '+x.title+(x.mode==='exchange'?' — تبادل':' — للبيع')+(x.price?' — '+x.price+' '+x.currency:'')+(x.location?' — '+x.location:''));const text=['طلب كتب من سوق حبيش','أرغب في الاستفسار عن الكتب التالية:',...lines,'يرجى التواصل لتأكيد التوفر والتفاصيل.'].join('\n');window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener,noreferrer')}
  function privacy(value){covered=!!value;const reader=$('libraryReader'),veil=$('libraryPrivacyCover'),button=$('libraryPrivacyToggle');reader?.classList.toggle('is-covered',covered);if(veil)veil.hidden=!covered;if(button){button.textContent=covered?'إخفاء القارئ':'ستار الخصوصية';button.setAttribute('aria-pressed',String(covered))}}
  function bind(){
    $('librarySearchInput')?.addEventListener('input',e=>{query=e.target.value;renderReader()});
    $('librarySectionTabs')?.addEventListener('click',e=>{const b=e.target.closest('[data-library-section]');if(!b)return;active=b.dataset.librarySection;renderTabs();renderReader()});
    $('libraryPrivacyToggle')?.addEventListener('click',()=>privacy(!covered));
    $('libraryPrivacyReveal')?.addEventListener('click',()=>privacy(false));
    const config=settings(),root=$('libraryReader');
    const apply=()=>{root?.style.setProperty('--library-font-scale',String(config.scale));root?.style.setProperty('--library-line-spacing',String(config.spacing));if($('libraryFontScale'))$('libraryFontScale').value=String(config.scale);if($('libraryLineSpacing'))$('libraryLineSpacing').value=String(config.spacing);try{localStorage.setItem(SETTINGS,JSON.stringify(config))}catch{}};
    $('libraryFontScale')?.addEventListener('input',e=>{config.scale=Number(e.target.value)||1;apply()});
    $('libraryLineSpacing')?.addEventListener('input',e=>{config.spacing=Number(e.target.value)||1.85;apply()});
    $('bookBasketWhatsapp')?.addEventListener('click',sendBasket);
    $('bookBasketClear')?.addEventListener('click',()=>{cart=[];saveCart();renderBasket()});
    document.addEventListener('hubaish:marketplace-loaded',refreshBooks);
    window.addEventListener('hubaish:knowledge-ready',renderReader);
    if(window.HubaishKnowledge?.getData?.())renderReader();
    document.addEventListener('visibilitychange',()=>{if(document.hidden)privacy(true)});
    window.addEventListener('blur',()=>privacy(true));
    apply();privacy(true);
  }
  function init(){if(started||!$('hubaishDigitalLibrary'))return;started=true;renderCovers();renderTabs();renderReader();renderDistricts();renderBasket();refreshBooks();bind()}
  window.HubaishLibrary={init,addBook,refresh:refreshBooks,refreshReader:renderReader,coverItems:()=>COVERS.slice()};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();