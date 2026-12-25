'use strict';
(() => {
  const ROOT_ID = 'unifiedCommunityGulf';
  const WORKER = 'https://hubaish-cms.baraagpt6.workers.dev';
  const QUEUE_KEY = 'hb_unified_gulf_outbox_v1';
  const COOLDOWN_KEY = 'hb_unified_gulf_post_times_v1';
  const COUNTRIES = [
    {code:'SA',name:'السعودية',flag:'🇸🇦'},
    {code:'AE',name:'الإمارات',flag:'🇦🇪'},
    {code:'QA',name:'قطر',flag:'🇶🇦'},
    {code:'KW',name:'الكويت',flag:'🇰🇼'},
    {code:'OM',name:'عُمان',flag:'🇴🇲'},
    {code:'BH',name:'البحرين',flag:'🇧🇭'}
  ];
  const DISTRICTS = ['الناحية','بني شبيب','قحزة','العارضة','المشيرق','الصدر','ربع ظلمة','كومان','شباع','الوطئة','الدارحي','جبل عميقة','الجعافرة','التفادي','بني معين','صائر','بني الضاحتين','جبل خضراء','السلق','الفراعى','وادي المعقاب','تقيل العقاب'];
  const CATEGORIES = {
    fazaa:[
      ['water-well','صيانة بئر'],['water-tanker','صهريج مياه'],['road','صيانة طريق'],
      ['roof-concrete','عونة صبّة سقف'],['building','عونة بناء'],['wedding','أفراح وأعراس وتهاني'],
      ['condolence','وفيات وتعازٍ'],['student-result','نتائج طلاب'],['competition','مسابقة'],['quran','مسابقة أو ختمة قرآن']
    ],
    harvest:[
      ['sidr-honey','عسل سدر حُبيشي'],['coffee','بن حُبيشي'],['almond','لوز'],['ghee','سمن'],
      ['cheese','جبن'],['spices','بهارات'],['transport','نقل محلي'],['travel','رحلات وطلبات سفر']
    ],
    trader:[
      ['free-store','إدراج محل مجاني'],['affiliate','منتج للتسويق بالعمولة'],
      ['trainee','طلب متدرّب حاصل على شهادة'],['coupon','كوبون خصم حصري'],['gold-sponsor','راعي ذهبي']
    ],
    creator:[
      ['historian','باحث تاريخي'],['photographer','مصور فوتوغرافي'],['writer','كاتب أو شاعر'],
      ['teacher','معلّم'],['creator','مبدع يوثق حبيش واليمن']
    ]
  };
  const LABELS = Object.fromEntries(Object.values(CATEGORIES).flat());
  const QUIZ = [
    {q:'عميل يسأل عن منتج لا يناسب حاجته. ما التصرف الصحيح؟',a:['أضغط عليه ليشتري المنتج الأغلى.','أستوضح حاجته ثم أقترح ما يناسبه.','أتجاهل سؤاله.']},
    {q:'في نهاية وردية الكاشير، ماذا تفعل؟',a:['أراجع النقدية والفواتير وأسجل الفروق.','أترك النقدية للوردية التالية دون مراجعة.','أحذف العمليات المختلف عليها.']},
    {q:'وصل ضيف إلى مكان الضيافة. كيف تبدأ؟',a:['أرحب به وأستوضح طلبه وأؤكد التفاصيل.','أنتظر حتى يطلب المساعدة.','أقدم له معلومات لم أتأكد منها.']},
    {q:'ما العبارة الأنسب لطلب إعادة الكلام بالإنجليزية؟',a:['I do not understand you.','Could you repeat that, please?','You are wrong.']},
    {q:'عميل يشتكي من خطأ في طلبه. ما الخطوة الأولى؟',a:['أجادله وألقي اللوم عليه.','أستمع وأعتذر وأتحقق من التفاصيل قبل الحل.','أغلق المحادثة.']}
  ];
  const COUNTRY_SKILLS = {
    SA:{label:'السعودية',skills:'خدمة العملاء، المبيعات، تشغيل نقاط البيع، إدارة المخزون، الضيافة، السلامة المهنية.',phrases:[['Welcome. How can I help you?','أهلاً بك، كيف أساعدك؟'],['Would you like a receipt?','هل ترغب في إيصال؟'],['Let me check the stock.','دعني أتحقق من المخزون.']]},
    AE:{label:'الإمارات',skills:'الضيافة متعددة اللغات، البيع بالتجزئة، الكاشير، خدمة الزوار، التسويق الرقمي، إدارة الطلبات.',phrases:[['May I confirm your order?','هل يمكنني تأكيد طلبك؟'],['Your table is ready.','طاولتك جاهزة.'],['I will assist you shortly.','سأساعدك بعد قليل.']]},
    QA:{label:'قطر',skills:'الضيافة والفنادق، خدمة المطاعم، تنظيم المخزون، دعم العملاء، المبيعات.',phrases:[['Do you have a reservation?','هل لديك حجز؟'],['I will bring your order.','سأحضر طلبك.'],['Thank you for visiting us.','شكراً لزيارتك.']]},
    KW:{label:'الكويت',skills:'المبيعات، تشغيل الكاشير، خدمات الأغذية، التوصيل، تنظيم الأرفف، التعامل مع العملاء.',phrases:[['Cash or card?','نقداً أم بطاقة؟'],['Would you like anything else?','هل ترغب في شيء آخر؟'],['I will check that for you.','سأتحقق من ذلك لك.']]},
    OM:{label:'عُمان',skills:'السياحة والضيافة، المبيعات، الخدمات اللوجستية، خدمة العملاء، المنتجات المحلية.',phrases:[['How was your experience?','كيف كانت تجربتك؟'],['Please follow me.','تفضل باتباعي.'],['The delivery is on its way.','الطلب في الطريق.']]},
    BH:{label:'البحرين',skills:'خدمة العملاء، المبيعات، المطاعم، الكاشير، التسويق الإلكتروني، تنسيق الطلبات.',phrases:[['How may I serve you?','كيف يمكنني خدمتك؟'],['Your payment was successful.','تم الدفع بنجاح.'],['Please wait a moment.','يرجى الانتظار لحظة.']]}
  };

  const ICON_PATHS = {
    droplet:'M12 2.5C9.4 6.2 5.5 10.2 5.5 14a6.5 6.5 0 0 0 13 0c0-3.8-4-7.8-6.5-11.5Z',
    sprout:'M12 21v-9m0 4c-4.5 0-7-2.7-7-7 4.3 0 7 2.5 7 7Zm0-4c0-4.5 2.7-7 7-7 0 4.3-2.5 7-7 7Z',
    briefcase:'M3 8.5h18v12H3zM8 8.5V5h8v3.5M3 13h18m-11 0v2h4v-2',
    certificate:'M12 3 15 5l3.5-.2.2 3.5 2 2.7-2 2.7-.2 3.5L15 17l-3 2-3-2-3.5.2-.2-3.5-2-2.7 2-2.7.2-3.5L9 5l3-2Zm-3 8.5 2 2 4-5',
    store:'M3 10 5 4h14l2 6M4 10v10h16V10M9 20v-6h6v6M3 10c0 2 4 2 4 0 0 2 5 2 5 0 0 2 5 2 5 0 0 2 4 2 4 0',
    award:'M8 4h8v5a4 4 0 0 1-8 0V4Zm0 2H5v2a4 4 0 0 0 4 4m7-6h3v2a4 4 0 0 1-4 4m-3 1v3m-4 4 4-4 4 4m-8 0 4-4 4 4',
    verified:'m9 12 2 2 4-5m-3-7 2 2 3 .5.5 3 2 2-2 2-.5 3-3 .5-2 2-2-2-3-.5-.5-3-2-2 2-2 .5-3 3-.5 2-2Z'
  };
  function svgIcon(name,className='ug-icon'){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');
    svg.setAttribute('class',className);
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',ICON_PATHS[name]||ICON_PATHS.verified);
    path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.8');
    path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
    svg.append(path);return svg;
  }

  const OFFICIAL_CONTACTS = [
    {label:'قناة التواصل الرسمية الأولى',digits:'905365648731'},
    {label:'قناة التواصل الرسمية الثانية',digits:'60183762776'}
  ];
  const $ = id => document.getElementById(id);
  const make = (tag,cls,text) => {
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!==undefined)node.textContent=String(text);
    return node;
  };
  const safe = (value,max=600) => String(value??'')
    .replace(/[\u0000-\u001F\u007F]/g,' ')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi,' ')
    .replace(/<[^>]*>/g,' ')
    .replace(/\b(?:javascript|vbscript|data|file)\s*:/gi,'blocked:')
    .replace(/\bon[a-z]+\s*=/gi,'blocked=')
    .replace(/\s+/g,' ').trim().slice(0,max);
  const escapeHTML = value => String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const text = (node,value,max=600) => {node.textContent=safe(value,max);return node;};
  const uuid = () => window.crypto?.randomUUID?.() || 'gulf-'+Date.now()+'-'+Math.random().toString(16).slice(2);
  const readStore = (key,fallback) => {try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return fallback}};
  const writeStore = (key,value) => {try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}};
  const token = () => sessionStorage.getItem('hubaish_worker_session')||localStorage.getItem('hubaish_worker_session')||'';
  const phoneDigits = value => String(value||'').replace(/\D/g,'');
  const waUrl = (digits,message) => 'https://wa.me/'+digits+'?text='+encodeURIComponent(message);
  const sendOfficial = (message,index=0) => window.open(waUrl(OFFICIAL_CONTACTS[index].digits,message),'_blank','noopener,noreferrer');
  const postTimes = readStore(COOLDOWN_KEY,{});
  const queued = () => readStore(QUEUE_KEY,[]).filter(item=>item&&item.id&&item.payload).slice(-30);
  const writeQueue = rows => writeStore(QUEUE_KEY,rows.slice(-30));
  let records=[],activeTab='fazaa',districts=DISTRICTS.slice(),selectedCountry='SA';
  let requestInFlight=false;
  function toast(message){
    const node=$('toast');if(!node)return;
    node.textContent=safe(message,240);node.classList.add('show');
    window.setTimeout(()=>node.classList.remove('show'),3600);
  }
  async function api(path,options={}){
    const headers={Accept:'application/json',...(options.headers||{})};
    if(token())headers.Authorization='Bearer '+token();
    const response=await fetch(WORKER+path,{...options,headers,cache:'no-store',signal:AbortSignal.timeout(15000)});
    const data=await response.json().catch(()=>({}));
    if(!response.ok){const error=new Error(safe(data.error||'تعذر إكمال الطلب.',180));error.status=response.status;throw error;}
    return data;
  }
  function nodeField(form,label,name,type='text',opts={}){
    const labelNode=make('label','ug-field');
    labelNode.append(make('span','',label));
    let control;
    if(type==='select'){
      control=make('select','ug-control');
      (opts.options||[]).forEach(([value,title])=>control.add(new Option(title,value)));
    }else if(type==='textarea'){
      control=make('textarea','ug-control');control.rows=opts.rows||4;
    }else{
      control=make('input','ug-control');control.type=type;
    }
    control.name=name;control.id='ug-'+name+'-'+Math.random().toString(36).slice(2,7);
    if(opts.required)control.required=true;
    if(opts.maxLength)control.maxLength=opts.maxLength;
    if(opts.placeholder)control.placeholder=opts.placeholder;
    if(opts.dir)control.dir=opts.dir;
    if(opts.accept)control.accept=opts.accept;
    if(opts.inputMode)control.inputMode=opts.inputMode;
    if(opts.autocomplete)control.autocomplete=opts.autocomplete;
    if(opts.minLength)control.minLength=opts.minLength;
    if(opts.step)control.step=opts.step;
    if(opts.value!==undefined)control.value=opts.value;
    labelNode.append(control);form.append(labelNode);return control;
  }
  function checkField(form,label,name,required=false){
    const wrap=make('label','ug-check');
    const input=make('input');input.type='checkbox';input.name=name;if(required)input.required=true;
    wrap.append(input,make('span','',label));form.append(wrap);return input;
  }
  function honeypot(form){
    const wrap=make('label','ug-honey','اترك هذا الحقل فارغاً');
    const input=make('input');input.name='website';input.tabIndex=-1;input.autocomplete='off';input.setAttribute('aria-hidden','true');
    wrap.append(input);form.append(wrap);
  }
  function formStatus(form){
    const node=make('p','ug-status');node.setAttribute('role','status');node.setAttribute('aria-live','polite');form.append(node);return node;
  }
  function addCommonRecordFields(form,{withCountry=false,withImage=false,withContact=true}={}){
    nodeField(form,'اسمك للتواصل','name','text',{maxLength:100,autocomplete:'name',placeholder:'اسمك'});
    nodeField(form,'العنوان','title','text',{required:true,maxLength:140,placeholder:'اكتب عنواناً واضحاً'});
    nodeField(form,'العزلة أو القرية','uzlahName','select',{required:true,options:[['','اختر العزلة'],...districts.map(x=>[x,x])]});
    if(withCountry)nodeField(form,'الدولة','country','select',{options:[['','اختر الدولة'],...COUNTRIES.map(c=>[c.code,c.flag+' '+c.name])]});
    nodeField(form,'المدينة أو المنطقة','city','text',{maxLength:100,placeholder:'المدينة أو الحي عند الحاجة'});
    nodeField(form,'التفاصيل','description','textarea',{required:true,maxLength:2500,minLength:8,rows:4,placeholder:'اكتب التفاصيل دون نشر بيانات خاصة'});
    if(withImage)nodeField(form,'صورة مرفقة (تضغط إلى WebP)','image','file',{accept:'image/*'});
    if(withContact){
      nodeField(form,'رقم واتساب اختياري','contactWhatsapp','tel',{dir:'ltr',inputMode:'tel',maxLength:24,placeholder:'+966...'});
      checkField(form,'أوافق على إظهار رقم واتساب هذا للعامة بعد اعتماد السجل.','contactPublic');
    }
    honeypot(form);
    return formStatus(form);
  }
  function button(label,cls='ug-button',action){
    const b=make('button',cls,label);b.type='button';if(action)b.addEventListener('click',action);return b;
  }
  function sectionTitle(title,copy){
    const wrap=make('div','ug-section-title');wrap.append(make('h3','',title),make('p','',copy));return wrap;
  }
  function panel(id,title,copy){
    const node=make('section','ug-panel');node.id='ug-panel-'+id;node.hidden=id!=='fazaa';
    node.append(sectionTitle(title,copy));return node;
  }
  function setupRoot(){
    const root=$(ROOT_ID);if(!root||root.dataset.ready==='true')return null;
    root.dataset.ready='true';root.dir='rtl';root.className='ug-portal';
    const shell=make('div','ug-shell');
    const hero=make('header','ug-hero');
    const english = /^en(?:-|$)/i.test(document.documentElement.lang || '');
    hero.append(make('span','ug-eyebrow','HUBAISH COMMUNITY • GULF PATH'),make('h2','',english?'Gulf Community & Career Hub':'منظومة الخليج — مجتمع حبيش والمسار المهني'),
      make('p','',english?'A space for community notices, Hubaish products, career training, traders, sponsors and creator recognition.':'مساحة للبلاغات، منتجات حبيش، التأهيل المهني، التجار، والرعاة، وحفظ حقوق المبدعين.'));
    const tabs=make('nav','ug-tabs');tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','أقسام المنظومة الموحدة');
    const specs=[
      ['fazaa','droplet',english?'Community Support & Events':'الفزعة والمناسبات'],
      ['harvest','sprout',english?'Hubaish Products & Transport':'خيرات حبيش والنقل'],
      ['career','briefcase',english?'Gulf Career Path':'مسار الخليج المهني'],
      ['certificate','certificate',english?'Assessment & Certificate':'التقييم والشهادة'],
      ['traders','store',english?'Traders & Sponsors':'التجار والرعاة'],
      ['creators','award',english?'Creator Recognition':'شرف المبدعين']
    ];
    specs.forEach(([id,icon,label],index)=>{
      const tab=button('','ug-tab'+(index===0?' is-active':''));
      tab.append(svgIcon(icon),make('span','ug-tab-label',label));
      tab.dataset.ugTab=id;tab.id='ug-tab-'+id;tab.setAttribute('role','tab');tab.setAttribute('aria-selected',String(index===0));
      tab.addEventListener('click',()=>switchTab(id));tabs.append(tab);
    });
    const panels=make('div','ug-panels');
    panels.append(buildFazaaPanel(),buildHarvestPanel(),buildCareerPanel(),buildCertificatePanel(),buildTraderPanel(),buildCreatorPanel());
    shell.append(hero,tabs,panels);root.append(shell);
    return root;
  }
  function switchTab(id){
    activeTab=id;
    document.querySelectorAll('#unifiedCommunityGulf [data-ug-tab]').forEach(tab=>{
      const active=tab.dataset.ugTab===id;tab.classList.toggle('is-active',active);tab.setAttribute('aria-selected',String(active));
    });
    document.querySelectorAll('#unifiedCommunityGulf .ug-panel').forEach(item=>{item.hidden=item.id!=='ug-panel-'+id});
    if(id==='career')renderCountry(selectedCountry);
    if(id==='traders'||id==='creators'||id==='fazaa'||id==='harvest')void refreshRecords();
  }
  function buildFazaaPanel(){
    const p=panel('fazaa','بلاغات الفزعة والمناسبات المجتمعية','اختر العزلة ونوع المساهمة. البلاغات لا تظهر إلا بعد مراجعة الإدارة واعتمادها.');
    const form=make('form','ug-form');form.id='ug-fazaa-form';
    nodeField(form,'نوع البلاغ أو المناسبة','category','select',{required:true,options:[['','اختر نوع البلاغ'],...CATEGORIES.fazaa]});
    const status=addCommonRecordFields(form,{withImage:true});
    const submit=make('button','ug-submit','إرسال البلاغ للمراجعة');submit.type='submit';form.append(submit);
    bindRecordForm(form,'fazaa',status);
    const filters=make('div','ug-filter-row'),districtFilter=make('select','ug-control'),categoryFilter=make('select','ug-control');
    districtFilter.add(new Option('كل العزل',''));districts.forEach(value=>districtFilter.add(new Option(value,value)));
    categoryFilter.add(new Option('كل أنواع البلاغات',''));CATEGORIES.fazaa.forEach(([value,label])=>categoryFilter.add(new Option(label,value)));
    filters.append(districtFilter,categoryFilter);
    const list=make('div','ug-list');list.id='ug-fazaa-list';
    const applyFilters=()=>renderRecords(list,records.filter(item=>item.type==='fazaa'&&(!districtFilter.value||item.uzlahName===districtFilter.value)&&(!categoryFilter.value||item.category===categoryFilter.value)));
    districtFilter.addEventListener('change',applyFilters);categoryFilter.addEventListener('change',applyFilters);
    p.append(form,make('p','ug-note','تشمل صيانة الآبار والصهاريج والطرق، العونة، الأفراح، التعازي، نتائج الطلاب ومبادرات القرآن.'),filters,list);
    return p;
  }
  function buildHarvestPanel(){
    const p=panel('harvest','خيرات حُبَيْش والنقل والسفر','اعرض المنتجات المحلية أو خدمات النقل والرحلات بين حبيش ودول الخليج الست.');
    p.append(make('p','ug-notice','دليل تعارفي للربط فقط. المعاينة والتحقق من المنتج والاتفاق والدفع والنقل تتم مباشرة بين الطرفين. لا يضمن التطبيق جودة المنتج أو تنفيذ الرحلة.'));
    const form=make('form','ug-form');form.id='ug-harvest-form';
    nodeField(form,'نوع الإضافة','category','select',{required:true,options:[['','اختر نوع الإضافة'],...CATEGORIES.harvest]});
    const status=addCommonRecordFields(form,{withCountry:true,withImage:true});
    const submit=make('button','ug-submit','إرسال المنتج أو الخدمة للمراجعة');submit.type='submit';form.append(submit);
    bindRecordForm(form,'harvest',status);
    const list=make('div','ug-list');list.id='ug-harvest-list';
    p.append(form,list);return p;
  }
  function buildCareerPanel(){
    const p=panel('career','مسار الترقّي المهني لدول الخليج الست','اختر الدولة، استكشف المهارات والعبارات العملية، ثم أنشئ بطاقة جاهز للعمل.');
    const countryTabs=make('div','ug-country-tabs');countryTabs.setAttribute('role','tablist');
    COUNTRIES.forEach(c=>{
      const b=button(c.flag+' '+c.name,'ug-country-tab'+(c.code===selectedCountry?' is-active':''));
      b.dataset.country=c.code;b.addEventListener('click',()=>{selectedCountry=c.code;countryTabs.querySelectorAll('button').forEach(x=>x.classList.toggle('is-active',x.dataset.country===c.code));renderCountry(c.code)});countryTabs.append(b);
    });
    const countryContent=make('div','ug-country-content');countryContent.id='ug-country-content';
    const skills=make('ul','ug-skills');skills.id='ug-country-skills';
    const phrases=make('div','ug-phrases');phrases.id='ug-country-phrases';
    countryContent.append(make('h4','','المهارات المطلوبة للتدريب'),skills,make('h4','','عبارات إنجليزية عملية'),phrases);
    const form=make('form','ug-form');form.id='ug-ready-form';
    nodeField(form,'الاسم','name','text',{required:true,maxLength:100});
    nodeField(form,'العزلة','uzlahName','select',{required:true,options:[['','اختر العزلة'],...districts.map(x=>[x,x])]});
    nodeField(form,'المدينة والحي الحالي','city','text',{required:true,maxLength:100});
    nodeField(form,'التخصص أو التسويق بالعمولة','track','text',{required:true,maxLength:120,placeholder:'مثال: مبيعات، كاشير، ضيافة، تسويق بالعمولة'});
    const consent=checkField(form,'أتعهد بالتحقق من أنظمة الإقامة والعمل والتصاريح الرسمية في الدولة قبل قبول أي فرصة.','legalConsent',true);
    const send=make('button','ug-submit','إنشاء بطاقة جاهز للعمل وإرسالها عبر واتساب');send.type='submit';form.append(send);
    const status=formStatus(form);const card=make('article','ug-ready-card');card.id='ug-ready-card';card.hidden=true;
    form.addEventListener('submit',event=>{
      event.preventDefault();if(!consent.checked){status.textContent='وافق على التنويه القانوني أولاً.';return}
      const data=new FormData(form),country=COUNTRIES.find(x=>x.code===selectedCountry);
      const details={name:safe(data.get('name'),100),uzlah:safe(data.get('uzlahName'),80),city:safe(data.get('city'),100),track:safe(data.get('track'),120),country:country.name};
      if(!details.name||!details.uzlah||!details.city||!details.track){status.textContent='أكمل البيانات المطلوبة.';return}
      card.replaceChildren();card.append(make('span','ug-gold-tag','جاهز للعمل'),make('h4','',details.name),make('p','',details.uzlah+' • '+details.city),make('p','',details.track),make('p','ug-note','المهارات والوثائق والخبرة تخضع للتحقق المباشر. يجب الالتزام بأنظمة الدولة الرسمية.'));
      card.hidden=false;const message=['بطاقة جاهز للعمل — دليل حبيش الذكي','الاسم: '+details.name,'العزلة: '+details.uzlah,'الموقع الحالي: '+details.city,'الدولة المستهدفة: '+details.country,'التخصص: '+details.track,'أتعهد بالالتزام بأنظمة الإقامة والعمل الرسمية.'].join('\n');
      const sendWa=button('إرسال عبر قناة واتساب الرسمية الأولى','ug-secondary',()=>sendOfficial(message,0));
      const sendWaSecondary=button('إرسال عبر قناة واتساب الرسمية الثانية','ug-secondary',()=>sendOfficial(message,1));card.append(sendWa,sendWaSecondary);
      status.textContent='تم تجهيز البطاقة. اضغط زر واتساب لإرسالها إلى قناة التواصل الرسمية.';
    });
    p.append(countryTabs,countryContent,make('h4','ug-form-heading','بطاقة جاهز للعمل'),form,card);return p;
  }
  function renderCountry(code){
    const data=COUNTRY_SKILLS[code],skills=$('ug-country-skills'),phrases=$('ug-country-phrases');if(!data||!skills||!phrases)return;
    skills.replaceChildren();data.skills.split('،').forEach(item=>skills.append(make('li','',item.trim())));
    phrases.replaceChildren();
    data.phrases.forEach(([english,arabic])=>{
      const row=make('article','ug-phrase');const copy=make('div');copy.append(make('strong','',english),make('span','',arabic));
      const speak=button('استمع للنطق','ug-speak',()=>speakEnglish(english));row.append(copy,speak);phrases.append(row);
    });
  }
  function speakEnglish(value){
    if(!('speechSynthesis'in window)||!('SpeechSynthesisUtterance'in window)){toast('ميزة النطق غير مدعومة في هذا المتصفح.');return}
    window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(value);utterance.lang='en-US';utterance.rate=.88;window.speechSynthesis.speak(utterance);
  }
  function buildCertificatePanel(){
    const p=panel('certificate','التقييم وإصدار الشهادة المهنية التطبيقية','أكمل خمسة أسئلة تطبيقية. يلزم الحصول على أربع إجابات صحيحة على الأقل لإصدار شهادة الإتمام.');
    const form=make('form','ug-form');form.id='ug-certificate-form';
    nodeField(form,'اسم المتدرب','name','text',{required:true,maxLength:100});
    nodeField(form,'العزلة','uzlahName','select',{required:true,options:[['','اختر العزلة'],...districts.map(x=>[x,x])]});
    nodeField(form,'دولة الإقامة','country','select',{required:true,options:[['','اختر الدولة'],...COUNTRIES.map(c=>[c.code,c.flag+' '+c.name]),['YE','اليمن'],['MY','ماليزيا'],['OTHER','دولة أخرى']]});
    nodeField(form,'المسار المهني','track','select',{required:true,options:[['sales','المبيعات'],['cashier','الكاشير'],['hospitality','الضيافة'],['customer-service','خدمة العملاء'],['practical-english','الإنجليزية العملية']]});
    nodeField(form,'المُزكّي (اختياري)','recommender','text',{maxLength:100});
    const answers=[];
    QUIZ.forEach((item,index)=>{
      const group=make('fieldset','ug-question');group.append(make('legend','',String(index+1)+'. '+item.q));
      item.a.forEach((answer,optionIndex)=>{
        const label=make('label','ug-radio');const input=make('input');input.type='radio';input.name='answer-'+index;input.value=String(optionIndex);input.required=true;
        label.append(input,make('span','',answer));group.append(label);
      });
      form.append(group);
    });
    honeypot(form);const status=formStatus(form);
    const submit=make('button','ug-submit','إرسال التقييم وإصدار الشهادة عند الاجتياز');submit.type='submit';form.append(submit);
    const certificate=make('article','ug-certificate-card');certificate.id='ug-certificate-output';certificate.hidden=true;
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(requestInFlight)return;
      const data=new FormData(form);const selected=QUIZ.map((_,index)=>data.get('answer-'+index));
      if(selected.some(value=>value===null)){status.textContent='أجب عن الأسئلة الخمسة.';return}
      const payload={name:safe(data.get('name'),100),uzlahName:safe(data.get('uzlahName'),80),country:safe(data.get('country'),12),track:safe(data.get('track'),100),recommender:safe(data.get('recommender'),100),answers:selected.map(Number),website:''};
      if(!payload.name||!payload.uzlahName||!payload.country||!payload.track){status.textContent='أكمل بيانات المتدرب.';return}
      requestInFlight=true;submit.disabled=true;status.textContent='يجري التحقق من الإجابات وإصدار الشهادة...';
      try{
        const result=await api('/public/gulf-certificates',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
        if(!result.passed){status.textContent='النتيجة '+result.score+'/5. تحتاج إلى أربع إجابات صحيحة. أعد المحاولة بعد المراجعة.';return}
        renderCertificate(result.certificate,certificate);status.textContent='تم إصدار الشهادة بعد اجتياز التقييم.';
      }catch(error){status.textContent=error.message||'تعذر إصدار الشهادة. تحقق من الاتصال ثم أعد المحاولة.'}
      finally{requestInFlight=false;submit.disabled=false}
    });
    p.append(make('p','ug-note','هذه شهادة إتمام تدريب وتقييم داخلي من وحدة التدريب والتأهيل في التطبيق. لا تمثل مؤهلاً أكاديمياً أو رخصة مهنية أو تصريح عمل حكومياً.'),form,certificate);return p;
  }
  function renderCertificate(cert,host){
    host.replaceChildren();host.hidden=false;host.classList.remove('is-issued');
    host.append(make('span','ug-certificate-seal','CERTIFIED • HB'),make('p','ug-certificate-kicker','وحدة التدريب والتأهيل — دليل حُبَيْش الذكي'),
      make('h3','','شهادة إتمام تأهيل مهني وتطبيقي'),make('p','','تشهد الوحدة بأن المتدرب/ة'),
      make('h2','ug-certificate-name',cert.name),make('p','',cert.uzlahName+' • '+(COUNTRIES.find(c=>c.code===cert.residenceCountry)?.name||cert.residenceCountry)),
      make('p','','أتم/ت مسار '+cert.track+' واجتاز/ت التقييم العملي بنتيجة '+cert.score+'/'+cert.total+'.'),
      make('strong','ug-certificate-code',cert.code),
      make('small','',new Date(cert.issuedAt).toLocaleDateString('ar',{year:'numeric',month:'long',day:'numeric'})),
      make('p','ug-certificate-disclaimer','إثبات إتمام داخلي غير حكومي. لا يحل محل المؤهلات أو التراخيص الرسمية.'));
    const actions=make('div','ug-certificate-actions');
    actions.append(button('طباعة / حفظ PDF','ug-secondary',()=>window.print()),
      button('مشاركة الشهادة عبر واتساب','ug-submit',()=>sendOfficial(['شهادة إتمام تأهيل مهني وتطبيقي','الاسم: '+cert.name,'رقم التحقق: '+cert.code,'المسار: '+cert.track,'النتيجة: '+cert.score+'/'+cert.total,'تاريخ الإصدار: '+cert.issuedAt,'الجهة: '+cert.issuer,'هذه شهادة إتمام داخلية وليست ترخيصاً حكومياً.'].join('\n'),0)));
    host.append(actions);requestAnimationFrame(()=>host.classList.add('is-issued'));
  }
  function buildTraderPanel(){
    const p=panel('traders','بوابة التجار والرعاة والعمولات','أضف محلاً أو منتجاً أو كوبوناً أو طلب متدرّب. تُراجع الإدراجات قبل ظهورها.');
    const sponsor=make('article','ug-sponsor-banner');sponsor.append(make('span','ug-gold-tag','GOLD SPONSOR'),make('h3','','مساحة الراعي الذهبي للتجارة والمبادرات'),
      make('p','','ادعم تأهيل كوادر حبيش ومبادرات القرى، واطلب مساحة تعريفية بعد مراجعة الإدارة.'));
    const sponsorMessage='طلب رعاية ذهبية لمساحة التجارة والمبادرات في دليل حبيش. أرجو تزويدي بتفاصيل آلية الرعاية ومجالات الدعم.';
    sponsor.append(button('التواصل عبر القناة الرسمية الأولى','ug-sponsor-button',()=>sendOfficial(sponsorMessage,0)),button('التواصل عبر القناة الرسمية الثانية','ug-secondary',()=>sendOfficial(sponsorMessage,1)));
    const filter=make('div','ug-filter-row');const countryFilter=make('select','ug-control');countryFilter.add(new Option('كل دول الخليج',''));COUNTRIES.forEach(c=>countryFilter.add(new Option(c.flag+' '+c.name,c.code)));
    const kindFilter=make('select','ug-control');kindFilter.add(new Option('جميع الإضافات',''));CATEGORIES.trader.forEach(([v,l])=>kindFilter.add(new Option(l,v)));
    filter.append(countryFilter,kindFilter);
    const form=make('form','ug-form');form.id='ug-trader-form';
    nodeField(form,'نوع الإضافة','category','select',{required:true,options:[['','اختر نوع الإضافة'],...CATEGORIES.trader]});
    const status=addCommonRecordFields(form,{withCountry:true,withContact:true});
    const submit=make('button','ug-submit','إرسال إدراج التاجر للمراجعة');submit.type='submit';form.append(submit);
    bindRecordForm(form,'trader',status);
    const list=make('div','ug-list');list.id='ug-trader-list';
    countryFilter.addEventListener('change',()=>renderRecords(list,records.filter(x=>x.type==='trader'&&(!countryFilter.value||x.country===countryFilter.value)&&(!kindFilter.value||x.category===kindFilter.value))));
    kindFilter.addEventListener('change',()=>countryFilter.dispatchEvent(new Event('change')));
    p.append(sponsor,filter,form,make('p','ug-note','رقم التواصل لصاحب الإعلان لا يظهر إلا عند موافقته الصريحة وبعد اعتماد السجل. راجع تفاصيل المنتج والجهة قبل الاتفاق.'),list);return p;
  }
  function buildCreatorPanel(){
    const p=panel('creators','لوحة شرف المبدعين والباحثين والمصورين','نوثق أصحاب الأعمال ونحفظ نسبة العمل وحقوقه ورابط صفحته الرسمية بموافقة صاحب المحتوى.');
    const form=make('form','ug-form');form.id='ug-creator-form';
    nodeField(form,'صفة المبدع أو المجال','category','select',{required:true,options:[['','اختر صفة المبدع'],...CATEGORIES.creator]});
    nodeField(form,'اسم الباحث أو المبدع','creatorName','text',{required:true,maxLength:100});
    nodeField(form,'العنوان أو اسم العمل','title','text',{required:true,maxLength:140});
    nodeField(form,'العزلة المرتبطة بالعمل','uzlahName','select',{required:true,options:[['','اختر العزلة'],...districts.map(x=>[x,x])]});
    nodeField(form,'وصف العمل وملكية صاحبه','description','textarea',{required:true,maxLength:2500,minLength:8});
    nodeField(form,'رابط الصفحة الرسمية أو معرض الأعمال','sourceUrl','url',{maxLength:1000,dir:'ltr',placeholder:'https://'});
    nodeField(form,'صورة العمل (اختياري)','image','file',{accept:'image/*'});
    checkField(form,'أؤكد ملكيتي للعمل أو امتلاكي إذناً بنشره، وأوافق على مراجعة بيانات النسبة والحقوق قبل عرضه.','rightsConsent',true);
    honeypot(form);const status=formStatus(form);
    const submit=make('button','ug-submit','إرسال الملف للمراجعة');submit.type='submit';form.append(submit);
    bindRecordForm(form,'creator',status,async data=>{
      if(!data.rightsConsent)throw new Error('أكد حقوق العمل أو الإذن بالنشر.');
      data.name=data.creatorName;
      data.creatorRole=LABELS[data.category]||'مبدع';
      return data;
    });
    const list=make('div','ug-list');list.id='ug-creator-list';
    p.append(make('p','ug-notice','لا تُنشر الصور أو النصوص أو السير أو بيانات الملكية قبل موافقة صاحب الحقوق ومراجعة الإدارة. لا ترفع وثائق خاصة أو بيانات عائلية.'),form,list);return p;
  }
  async function bindRecordForm(form,type,status,prepare=data=>data){
    form.addEventListener('submit',async event=>{
      event.preventDefault();if(requestInFlight)return;
      const buttonNode=form.querySelector('button[type="submit"]');
      if(!form.reportValidity())return;
      if(String(new FormData(form).get('website')||'').trim()){status.textContent='تعذر التحقق من الطلب.';return}
      requestInFlight=true;buttonNode.disabled=true;status.textContent='يجري تجهيز البيانات وحفظها...';
      try{
        await window.HubaishImageCompressor?.waitForForm(form);
        const data=new FormData(form);
        let photo='';
        const imageFile=data.get('image');
        if(imageFile instanceof File&&imageFile.size){
          if(!imageFile.type.startsWith('image/'))throw new Error('الملف المرفق ليس صورة.');
          if(imageFile.type!=='image/webp')throw new Error('تعذر تحويل الصورة إلى WebP. أعد اختيار الصورة.');
          if(imageFile.size>280*1024)throw new Error('الصورة أكبر من 280 كيلوبايت بعد الضغط.');
          photo=await fileToDataUrl(imageFile);
        }
        let payload={
          id:uuid(),type,category:safe(data.get('category'),60),title:safe(data.get('title'),140),
          description:safe(data.get('description'),2500),uzlahName:safe(data.get('uzlahName'),80),
          country:safe(data.get('country'),10),city:safe(data.get('city'),100),
          name:safe(data.get('name'),100),creatorName:safe(data.get('creatorName'),100),
          creatorRole:'',sourceUrl:safe(data.get('sourceUrl'),1000),
          contactWhatsapp:safe(data.get('contactWhatsapp'),24),contactPublic:data.get('contactPublic')==='on',
          rightsConsent:data.get('rightsConsent')==='on',photo,website:''
        };
        if(type==='harvest'&&payload.category==='travel'&&!payload.country)throw new Error('اختر الدولة الخليجية المقصودة لطلب السفر.');
        if(type==='trader'&&!payload.country)throw new Error('اختر الدولة الخليجية التي يقع فيها النشاط.');
        payload=await prepare(payload);
        await submitRecord(payload,status);
        form.reset();form.dispatchEvent(new Event('ug:submitted'));
      }catch(error){status.textContent=error.message||'تعذر إرسال النموذج.'}
      finally{requestInFlight=false;buttonNode.disabled=false}
    });
  }
  function fileToDataUrl(file){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('تعذر قراءة الصورة.'));
      reader.readAsDataURL(file);
    });
  }
  async function submitRecord(payload,status){
    const route='/public/gulf-community',now=Date.now(),last=Number(postTimes[route]||0);
    if(now-last<4000)throw new Error('انتظر قليلاً قبل إرسال طلب جديد.');
    postTimes[route]=now;writeStore(COOLDOWN_KEY,postTimes);
    status.textContent='يُرسل الطلب للمراجعة...';
    try{
      const result=await api(route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      status.textContent=result.message||'تم استلام الطلب للمراجعة.';
      await refreshRecords();return result;
    }catch(error){
      if(!navigator.onLine||error.status===404||/failed to fetch|networkerror|load failed|fetch failed|timed out|abort/i.test(error.message)){
        const items=queued();items.push({id:payload.id,payload,queuedAt:now});
        if(!writeQueue(items))throw new Error('تعذر حفظ الطلب على هذا الجهاز. حرر مساحة ثم حاول مجدداً.');
        status.textContent='لا يوجد اتصال. حُفظ الطلب على الجهاز وسيعاد إرساله عند عودة الشبكة.';
        return {queued:true};
      }
      throw error;
    }
  }
  async function flushQueue(){
    if(!navigator.onLine)return;const items=queued();if(!items.length)return;const remaining=[];
    for(const item of items){
      try{await api('/public/gulf-community',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item.payload)})}
      catch(error){remaining.push(...items.slice(items.indexOf(item)));break}
    }
    writeQueue(remaining);
    if(items.length>remaining.length)toast('تم إرسال '+(items.length-remaining.length)+' طلب محفوظ عند عودة الاتصال.');
    await refreshRecords();
  }
  function recordCard(item){
    const card=make('article','ug-card');card.dataset.category=safe(item.category,60);card.dataset.type=safe(item.type,30);card.append(make('div','ug-card-meta',item.country?(COUNTRIES.find(c=>c.code===item.country)?.flag||'')+' '+(COUNTRIES.find(c=>c.code===item.country)?.name||''):'مجتمع حبيش'));
    const head=make('h4','',safe(item.title,140));card.append(head);
    if(item.isVerified===true){const verified=make('span','ug-gold-tag');verified.append(svgIcon('verified'),make('span','','بائع موثّق'));card.append(verified);}
    card.append(make('p','',safe(item.description,600)),make('small','',safe(item.uzlahName,80)+' • '+(LABELS[item.category]||item.category||'مساهمة')));
    if(item.photo&&/^data:image\/webp;base64,/.test(item.photo)){const img=make('img','ug-card-image');img.loading='lazy';img.alt='صورة مرفقة من مساهمة معتمدة';img.src=item.photo;card.append(img)}
    if(item.sourceUrl&&/^https:\/\//i.test(item.sourceUrl)){const link=make('a','ug-link','الصفحة الرسمية أو مصدر العمل');link.href=item.sourceUrl;link.target='_blank';link.rel='noopener noreferrer';card.append(link)}
    if(item.type==='creator'){card.append(make('strong','ug-creator-name',safe(item.creatorName||item.name,100)),button('فتح الملف التعريفي','ug-secondary',()=>showCreatorProfile(item)))}
    if(item.contactPublic===true&&item.contactWhatsapp){
      const digits=phoneDigits(item.contactWhatsapp);
      if(digits.length>=8){card.append(button('تواصل مع صاحب الإعلان','ug-secondary',()=>window.open(waUrl(digits,'السلام عليكم، تواصلت معك عبر دليل حبيش بخصوص: '+safe(item.title,140)),'_blank','noopener,noreferrer')))}
    }
    return card;
  }
  function showCreatorProfile(item){
    const root=$(ROOT_ID);if(!root)return;
    let modal=$('ug-creator-profile-modal');
    if(!modal){
      modal=make('div','ug-profile-backdrop');modal.id='ug-creator-profile-modal';modal.hidden=true;
      const sheet=make('section','ug-profile-sheet');sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-labelledby','ug-profile-title');
      const close=button('إغلاق','ug-secondary',()=>{modal.hidden=true});close.setAttribute('aria-label','إغلاق الملف التعريفي');
      const title=make('h3','');title.id='ug-profile-title';
      const name=make('strong','ug-profile-name'),role=make('small','ug-profile-role'),body=make('p','ug-profile-body'),district=make('small','ug-profile-district'),source=make('a','ug-link','فتح الصفحة الرسمية');
      source.target='_blank';source.rel='noopener noreferrer';
      sheet.append(close,title,name,role,body,district,source);modal.append(sheet);modal.addEventListener('click',event=>{if(event.target===modal)modal.hidden=true});
      root.append(modal);
    }
    const sheet=modal.querySelector('.ug-profile-sheet');
    text(sheet.querySelector('#ug-profile-title'),safe(item.title,140));
    text(sheet.querySelector('.ug-profile-name'),safe(item.creatorName||item.name,100));
    text(sheet.querySelector('.ug-profile-role'),LABELS[item.category]||item.creatorRole||'مبدع');
    text(sheet.querySelector('.ug-profile-body'),safe(item.description,2500));
    text(sheet.querySelector('.ug-profile-district'),safe(item.uzlahName,80));
    const source=sheet.querySelector('a');source.hidden=!/^https:\/\//i.test(item.sourceUrl||'');if(!source.hidden)source.href=item.sourceUrl;
    modal.hidden=false;
  }
  async function refreshRecords(){
    const hosts=['ug-fazaa-list','ug-harvest-list','ug-trader-list','ug-creator-list'].map($).filter(Boolean);
    if(!hosts.length)return;
    hosts.forEach(host=>{if(!host.childElementCount)host.append(make('p','ug-loading','يجري تحميل السجلات المعتمدة...'))});
    try{
      const result=await api('/api/gulf-community?kind=all');records=Array.isArray(result.items)?result.items:[];
      const fazaaHost=$('ug-fazaa-list'),fazaaPanel=fazaaHost?.parentElement;
      const uzlahFilter=fazaaPanel?.querySelector('.ug-filter-row select:first-of-type')?.value||'';
      const typeFilter=fazaaPanel?.querySelector('.ug-filter-row select:last-of-type')?.value||'';
      renderRecords(fazaaHost,records.filter(x=>x.type==='fazaa'&&(!uzlahFilter||x.uzlahName===uzlahFilter)&&(!typeFilter||x.category===typeFilter)));
      renderRecords($('ug-harvest-list'),records.filter(x=>x.type==='harvest'));
      const traderHost=$('ug-trader-list');
      if(traderHost){
        const country=traderHost.parentElement?.querySelector('.ug-filter-row select:first-of-type')?.value||'';
        const kind=traderHost.parentElement?.querySelector('.ug-filter-row select:last-of-type')?.value||'';
        renderRecords(traderHost,records.filter(x=>x.type==='trader'&&(!country||x.country===country)&&(!kind||x.category===kind)));
      }
      renderRecords($('ug-creator-list'),records.filter(x=>x.type==='creator'));
    }catch(error){hosts.forEach(host=>{const state=make('div','ug-load-error');state.append(make('p','ug-error','تعذر تحميل القائمة. تحقق من الاتصال ثم حاول التحديث.'),button('إعادة المحاولة','ug-secondary',()=>void refreshRecords()));host.replaceChildren(state)})}
  }
  function renderRecords(host,items){
    if(!host)return;host.replaceChildren();
    const rows=Array.isArray(items)?items:[];
    if(!rows.length){host.append(make('p','ug-empty','لا توجد عناصر معتمدة للعرض حالياً. عند اعتماد مساهمة جديدة ستظهر هنا.'));return}
    rows.forEach(item=>host.append(recordCard(item)));
  }
  function bindAdminReview(){
    const panel=$('cloudAdminPanel'),host=$('smartAdminReviewQueues');
    if(!panel||!host)return;
    let section=null;
    const update=()=>{
      let user=null;try{user=JSON.parse(sessionStorage.getItem('hubaish_worker_user')||localStorage.getItem('hubaish_worker_user')||'null')}catch{}
      const enabled=!panel.classList.contains('hidden')&&!!token()&&user?.role==='super_admin';
      if(enabled&&!section){
        section=make('section','ug-admin-review');section.append(make('h3','','مراجعة المنظومة الموحدة'),button('تحديث الطلبات','ug-secondary',loadAdminReview));
        section.append(make('div','ug-admin-list'));host.append(section);void loadAdminReview();
      }else if(!enabled&&section){section.remove();section=null}
    };
    async function loadAdminReview(){
      if(!section)return;const list=section.querySelector('.ug-admin-list');list.replaceChildren(make('p','ug-loading','يجري تحميل طلبات المراجعة...'));
      try{
        const data=await api('/admin/gulf-community');list.replaceChildren();
        for(const item of data.items||[]){
          const card=make('article','ug-card');card.append(make('h4','',item.title),make('p','',item.description),make('small','',item.type+' • '+item.uzlahName+' • '+item.category));
          const actions=make('div','ug-actions');
          actions.append(button('اعتماد ونشر','ug-submit',()=>review(item,false)),button('اعتماد مع توثيق ذهبي','ug-sponsor-button',()=>review(item,true)),button('رفض','ug-danger',()=>reject(item)));
          card.append(actions);list.append(card);
        }
        if(!data.items?.length)list.append(make('p','ug-empty','لا توجد طلبات معلقة.'));
      }catch(error){const state=make('div','ug-load-error');state.append(make('p','ug-error','تعذر تحميل المراجعات: '+error.message),button('إعادة المحاولة','ug-secondary',loadAdminReview));list.replaceChildren(state)}
    }
    async function review(item,verified){
      try{await api('/admin/gulf-community',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,status:'approved',isVerified:verified})});toast('تم اعتماد السجل.');await loadAdminReview();await refreshRecords()}
      catch(error){toast(error.message)}
    }
    async function reject(item){
      try{await api('/admin/gulf-community',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,status:'rejected',isVerified:false})});toast('تم رفض السجل.');await loadAdminReview()}
      catch(error){toast(error.message)}
    }
    update();new MutationObserver(update).observe(panel,{attributes:true,attributeFilter:['class']});
  }
  function bindCertificatePrinting(){
    const root=$(ROOT_ID);if(!root)return;
    root.addEventListener('click',event=>{
      const target=event.target.closest('[data-ug-print]');if(target)window.print();
    });
  }
  function init(){
    const root=setupRoot();if(!root)return;
    let profile=window.HubaishCatalog?.districts;
    if(Array.isArray(profile)&&profile.length===22){
      const mapped=profile.map(item=>typeof item==='string'?item:String(item?.name||item?.title||'')).filter(Boolean);
      if(mapped.length===22&&mapped.every(x=>DISTRICTS.includes(x)))districts=mapped;
    }
    bindAdminReview();bindCertificatePrinting();renderCountry(selectedCountry);
    void refreshRecords();void flushQueue();
    window.addEventListener('online',flushQueue);
    document.addEventListener('hubaish:tab-change',event=>{if(event.detail?.tab==='services')void refreshRecords()});
    const hash=new URLSearchParams(location.hash.slice(1)).get('gulf');
    if(hash)switchTab(['fazaa','harvest','career','certificate','traders','creators'].includes(hash)?hash:'fazaa');
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();