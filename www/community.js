'use strict';
(() => {
  const WORKER='https://hubaish-cms.baraagpt6.workers.dev';
  const $=id=>document.getElementById(id);
  const CACHE_KEYS={weather:'hubaish.community.weather.v1',rates:'hubaish.community.rates.v1',bulletins:'hubaish.community.bulletins.v1',services:'hubaish.community.services.v1',market:'hubaish.community.market.v1',lost:'hubaish.community.lost.v1',faults:'hubaish.community.faults.v1'};
  let ratesBackgroundRetries=0;
  let lostFoundFilter='all';
  let activeReportMode='lost_found';
  let reportsSearch='';
  let latestLostFound=[],latestServiceFaults=[];
  let nearbyReturnFocus=null;
  const blockedUserIds=new Set();
  window.addEventListener('hubaish:user-blocked',event=>{const id=String(event.detail?.userId||'');if(id)blockedUserIds.add(id);});
  const weatherLabels={0:['سماء صافية','sun'],1:['غائم غالباً بشكل خفيف','partly'],2:['غائم جزئياً','partly'],3:['غائم','cloud'],45:['ضباب','fog'],48:['ضباب كثيف','fog'],51:['رذاذ خفيف','drizzle'],53:['رذاذ','drizzle'],55:['رذاذ كثيف','rain'],61:['مطر خفيف','rain'],63:['مطر','rain'],65:['مطر غزير','rain'],80:['زخات مطر','drizzle'],81:['زخات مطر','rain'],82:['زخات غزيرة','rain'],95:['عواصف رعدية','storm']};
  const cacheRead=key=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}};
  const cacheWrite=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
  function make(tag,className,text){
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=String(text);
    return node;
  }
  async function fetchJson(path,options={},timeout=10000){
    const request={...options,headers:{Accept:'application/json',...(options.headers||{})},cache:'no-store'};
    const account=window.HubaishAccount,currentUser=account?.getCurrentUser?.();
    if(['buyer','seller'].includes(String(currentUser?.type||''))&&['/api/services','/api/marketplace','/api/lost-found','/api/service-faults'].includes(path)&&account?.fetchWithSession){
      return account.fetchWithSession(WORKER+path,request,timeout);
    }
    if(window.HubaishApi?.fetchJSON)return window.HubaishApi.fetchJSON(WORKER+path,request,timeout);
    const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),timeout);
    try{
      const response=await fetch(WORKER+path,{...request,signal:controller.signal});
      const body=await response.json().catch(()=>({}));
      if(!response.ok)throw new Error(body.error||'تعذر تحميل البيانات.');
      return body;
    }finally{window.clearTimeout(timer)}
  }
  function dateLabel(value){
    const date=new Date(value);
    if(!Number.isFinite(date.getTime()))return 'وقت النشر غير متوفر';
    return new Intl.DateTimeFormat('ar-YE',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Aden'}).format(date);
  }
  const WEATHER_ICON_PATHS={"sun":"M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z","partly":"M12 3v2m-8 5h2m12 0h2m-2-5-1.5 1.5M7.5 6.5 6 5M7 19h10a4 4 0 0 0 .5-8A5.5 5.5 0 0 0 7 8.5 4.7 4.7 0 0 0 7 19Z","cloud":"M6.5 18h11a4.5 4.5 0 0 0 .5-9 6 6 0 0 0-11.5 1A4 4 0 0 0 6.5 18Z","fog":"M5 9a6 6 0 0 1 11.5-1 4.5 4.5 0 0 1-.5 9H5m-2 3h14m-10 3h14","drizzle":"M6.5 15h10a4 4 0 0 0 .5-8A5.5 5.5 0 0 0 7 7.5a4 4 0 0 0-.5 7.5Zm1 3-1 2m6-2-1 2m6-2-1 2","rain":"M6.5 14h10a4 4 0 0 0 .5-8A5.5 5.5 0 0 0 7 6.5a4 4 0 0 0-.5 7.5Zm1 4-1 3m6-3-1 3m6-3-1 3","storm":"M6.5 14h10a4 4 0 0 0 .5-8A5.5 5.5 0 0 0 7 6.5a4 4 0 0 0-.5 7.5Zm5-1-3 5h3l-1 4 5-7h-3l1-2"};
  function weatherIcon(name){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','community-weather-svg');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS('http://www.w3.org/2000/svg','path');
    path.setAttribute('d',WEATHER_ICON_PATHS[name]||WEATHER_ICON_PATHS.cloud);path.setAttribute('fill','none');
    path.setAttribute('stroke','currentColor');path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
    svg.append(path);return svg;
  }
  function renderWeather(data,stale=false){
    if(!data?.current)return;
    const current=data.current,code=Number(current.weather_code),weather=weatherLabels[code]||['حالة الطقس','cloud'];
    $('communityWeatherSymbol').replaceChildren(weatherIcon(weather[1]));
    $('communityWeatherState').textContent=weather[0]+(stale?' · آخر قراءة محفوظة':'');
    $('communityTemperature').textContent=Math.round(Number(current.temperature_2m))+'°';
    $('communityFeelsLike').textContent='المحسوس '+Math.round(Number(current.apparent_temperature))+'°';
    $('communityHumidity').textContent='الرطوبة '+Math.round(Number(current.relative_humidity_2m))+'%';
    $('communityWind').textContent='الرياح '+Math.round(Number(current.wind_speed_10m))+' كم/س';
    $('communityWeatherUpdated').textContent='آخر قراءة محفوظة · '+(data.current.time?dateLabel(data.current.time):'وقت القراءة غير معروف');
  }
  function loadWeather(){
    document.querySelectorAll('.community-weather').forEach(card=>card.remove());
  }
  function freshRateRows(data){
    const now=Date.now(),fallback=data?.marketRates?.fallback===true;
    return (Array.isArray(data?.rates)?data.rates:[]).filter(item=>{
      const stamp=Date.parse(item?.updatedAt||''),reportDate=String(item?.sourceDate||String(item?.updatedAt||'').slice(0,10));
      const reportStamp=Date.parse(reportDate+'T23:59:59Z');
      const valid=!!String(item?.source||'').trim()&&Number.isFinite(Number(item?.value))&&Number(item.value)>0&&Number.isFinite(stamp)&&stamp<=now&&Number.isFinite(reportStamp)&&reportStamp<=now+24*60*60*1000;
      if(!valid)return false;
      return fallback||now-stamp<=48*60*60*1000&&now-reportStamp<=48*60*60*1000;
    });
  }
  function renderRates(data){
    const box=$('communityRatesList');box.replaceChildren();
    const rows=freshRateRows(data);
    if(!rows.length){box.append(make('p','community-empty','لا توجد أسعار حديثة موثقة حالياً. يجري التحقق من التقرير الرسمي تلقائياً في الخلفية كل 6 ساعات.'));$('communityRatesUpdated').textContent='لن نعرض سعراً قديماً أو تقديرياً أو غير مؤرخ.';return}
    rows.slice(0,8).forEach(item=>{
      const market=item.market&&item.market!=='غير محدد'?' — '+item.market:'';
      const side=item.type==='currency'&&item.quoteSide&&item.quoteSide!=='both'?' · '+(item.quoteSide==='buy'?'شراء':'بيع'):'';
      const row=make('div','community-rate-row'),left=make('div','',(item.name||'بند سعر')+market+side),right=make('strong','',Number(item.value).toLocaleString('en-US')+' '+(item.unit||''));
      const source=make('small','community-rate-source',(item.source||'مصدر غير محدد')+' · تقرير '+String(item.sourceDate||item.updatedAt).slice(0,10)+' · جلب '+dateLabel(item.updatedAt));
      left.append(source);row.append(left,right);box.append(row);
    });
    const official=data?.marketRates;
    if(official?.fallback===true){
      const fallbackLabel=official.fallbackType==='local_market'?'أسعار سوق محلية استرشادية':official.fallbackType==='manual'?'آخر أسعار يدوية موثقة':'آخر سعر محفوظ من البنك المركزي';
      const sourceName=String(official.sourceName||rows[0]?.source||'مصدر الأسعار');
      const sourceDate=String(official.sourceDate||rows[0]?.sourceDate||'تاريخ غير متاح');
      $('communityRatesUpdated').textContent='تعذر تحديث التقرير الحالي؛ '+fallbackLabel+' · المصدر '+sourceName+' · تاريخ السعر الفعلي '+sourceDate+' · آخر مزامنة '+dateLabel(official.fetchedAt||data.updatedAt);
    }else if(official?.status==='fresh'){
      $('communityRatesUpdated').textContent='آخر تحديث آلي '+dateLabel(official.fetchedAt)+' · المصدر '+String(official.sourceName||'')+' · تاريخ التقرير '+String(official.sourceDate||'');
    }else{
      $('communityRatesUpdated').textContent='آخر مزامنة '+dateLabel(data.updatedAt)+' · لا تُعرض إلا القيم الحديثة المؤرخة.';
    }
  }
  async function loadRates(){
    const cached=cacheRead(CACHE_KEYS.rates),cacheFresh=cached&&freshRateRows(cached).length>0;
    if(cacheFresh)renderRates(cached);else{try{localStorage.removeItem(CACHE_KEYS.rates)}catch{}renderRates({rates:[]})}
    try{
      const data=await fetchJson('/api/daily-rates');
      if(freshRateRows(data).length){ratesBackgroundRetries=0;cacheWrite(CACHE_KEYS.rates,data);renderRates(data)}
      else{
        try{localStorage.removeItem(CACHE_KEYS.rates)}catch{}
        renderRates({rates:[],marketRates:data.marketRates});
        if(data.marketRates?.status==='unavailable'&&ratesBackgroundRetries<2){
          ratesBackgroundRetries++;
          window.setTimeout(()=>void loadRates(),3000);
        }
      }
    }catch{if(!cacheFresh)renderRates({rates:[]})}
  }
  window.HubaishCommunityRatesRefresh=loadRates;
  function renderBulletins(data){
    const box=$('communityBulletinsList');box.replaceChildren();
    const items=Array.isArray(data?.items)?data.items:[];
    $('communityBulletinsState').textContent=items.length?'إعلانات معتمدة':'لا توجد إعلانات';
    if(!items.length){box.append(make('p','community-empty','لا توجد إعلانات معتمدة حالياً.'));return}
    items.slice(0,4).forEach(item=>{
      const card=make('article','community-bulletin');
      card.append(make('strong','',item.title||'إعلان من المجتمع'),make('p','',item.body||''));
      const detail=[item.location,item.source,dateLabel(item.createdAt)].filter(Boolean).join(' · ');
      card.append(make('small','',detail));box.append(card);
    });
  }
  async function loadBulletins(){
    const cached=cacheRead(CACHE_KEYS.bulletins);if(cached)renderBulletins(cached);
    try{const data=await fetchJson('/api/bulletins');cacheWrite(CACHE_KEYS.bulletins,data);renderBulletins(data)}
    catch{if(!cached)renderBulletins({items:[]})}
  }
  function addAction(card,label,kind,type,id){
    const button=make('button','',label);button.type='button';button.dataset.communityInteraction=kind;button.dataset.targetType=type;button.dataset.targetId=id;
    card.querySelector('.community-card-actions').append(button);
  }
  function renderActivity(services,market,lost){
    const box=$('communityActivityList');box.replaceChildren();
    const entries=[
      ...(Array.isArray(services)?services:[]).map(x=>({...x,_type:'service'})),
      ...(Array.isArray(market)?market:[]).map(x=>({...x,_type:'marketplace'})),
      ...(Array.isArray(lost)?lost:[]).map(x=>({...x,_type:'lost_found'}))
    ].filter(item=>!item.ownerId||!blockedUserIds.has(String(item.ownerId))).sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||''))).slice(0,8);
    if(!entries.length){box.append(make('p','community-empty','لا توجد إضافات معتمدة. ستظهر هنا مساهمات المشرفين ومساهمات الأهالي بعد مراجعتها.'));return}
    entries.forEach(item=>{
      const card=make('article','community-activity-card'),head=make('div','community-activity-top');
      const typeLabel=item._type==='service'?'خدمة':item._type==='marketplace'?'السوق':'مفقودات';
      head.append(make('span','community-activity-type',typeLabel),make('small','community-muted',dateLabel(item.createdAt)));
      card.append(head,make('h3','',item.title||item.name||'إضافة من المجتمع'),make('p','',String(item.body||'').slice(0,320)));
      if(item.location)card.append(make('small','community-muted',item.location));
      const actions=make('div','community-card-actions');card.append(actions);
      addAction(card,'مفيد','helpful',item._type,item.id);
      if(item._type!=='lost_found')addAction(card,'متاح / يعمل حالياً','confirm',item._type,item.id);
      if(item.autoPublished===true)card.append(make('small','community-auto-published','نُشر بعد فحص الحماية · غير موثّق'));
      if(item.verified===true){
        const verified=make('small','community-verified');
        const mark=document.createElementNS('http://www.w3.org/2000/svg','svg');
        mark.setAttribute('viewBox','0 0 24 24');mark.setAttribute('class','community-verified-icon');mark.setAttribute('aria-hidden','true');
        const path=document.createElementNS('http://www.w3.org/2000/svg','path');
        path.setAttribute('d','m5 12 4 4L19 6');path.setAttribute('fill','none');path.setAttribute('stroke','currentColor');
        path.setAttribute('stroke-width','1.8');path.setAttribute('stroke-linecap','round');path.setAttribute('stroke-linejoin','round');
        mark.append(path);verified.append(mark,document.createTextNode('موثّق'));card.append(verified);
      }
      const report=make('button','community-report-button','إبلاغ المحتوى');report.type='button';report.addEventListener('click',()=>window.HubaishLifeTools?.reportRecord(item._type,item.id));card.querySelector('.community-card-actions').append(report);
      if(item.ownerId){
        card.dataset.ownerUserId=String(item.ownerId);
        const reportUser=make('button','community-report-button','إبلاغ عن المستخدم');reportUser.type='button';
        reportUser.addEventListener('click',()=>window.HubaishUserModeration?.reportUser(item.ownerId));
        const blockUser=make('button','community-report-button','حظر المستخدم');blockUser.type='button';
        blockUser.addEventListener('click',async()=>{blockUser.disabled=true;try{const done=await window.HubaishUserModeration?.blockUser(item.ownerId,item.ownerName||item.name);if(!done)blockUser.disabled=false;}catch{blockUser.disabled=false;}});
        card.querySelector('.community-card-actions').append(reportUser,blockUser);
      }
      if(item.contactPublic&&item.contactPublicValue){
        const contact=make('a','','اتصال');contact.href='tel:'+String(item.contactPublicValue).replace(/[^\d+]/g,'');contact.rel='nofollow';actions.append(contact);
        if(/^\+?(?:967|966)/.test(String(item.contactPublicValue).replace(/\s/g,''))){
          const wa=make('a','','واتساب');wa.href='https://wa.me/'+String(item.contactPublicValue).replace(/\D/g,'');wa.target='_blank';wa.rel='noopener noreferrer';actions.append(wa);
        }
      }
      box.append(card);
    });
  }
  function lostText(key){
    const english=/^en(?:-|$)/i.test(document.documentElement.lang||'');
    const ar={title:'المفقودات والموجودات',intro:'رقم التواصل للعامة لا يظهر. أبلغ عن غرض مفقود أو موجود. رقم التواصل لا يظهر للعامة وتبقى وسيلة الاتصال خاصة.',reporter:'اسم المبلّغ',itemName:'اسم الغرض أو عنوان البلاغ',kind:'نوع الغرض',status:'الحالة',location:'العزلة أو القرية',date:'تاريخ الفقد أو العثور',description:'وصف الغرض دون أرقام وثائق',contact:'وسيلة تواصل خاصة للمشرف فقط',consent:'أقر بصحة البلاغ وأوافق على مراجعته قبل نشره.',submit:'إرسال البلاغ للمراجعة',reports:'البلاغات المنشورة',reportsNote:'تظهر البلاغات بعد فحص الحماية. لا تُعرض وسائل التواصل الخاصة.',all:'الكل',lost:'مفقود',found:'موجود',empty:'لا توجد بلاغات منشورة في هذا التصنيف حالياً.',kindIdentity:'بطاقة أو وثيقة',kindPhone:'جوال',kindKeys:'مفاتيح',kindPersonal:'غرض شخصي',kindOther:'شيء آخر',dateLabel:'تاريخ البلاغ',itemLabel:'الغرض',locationLabel:'الموقع',sent:'تم استلام البلاغ. سيُراجع قبل عرضه، ولن تظهر وسيلة التواصل للعامة.',sending:'يجري إرسال البلاغ إلى مراجعة المشرف…',complete:'أكمل الحقول المطلوبة والموافقة.',failed:'تعذر إرسال البلاغ. تحقق من الاتصال وحاول مجدداً.'};
    const en={title:'Lost & Found',intro:'Report a lost or found item. Contact details remain private.',reporter:'Your name',itemName:'Item name or report title',kind:'Item type',status:'Status',location:'Sub-district or village',date:'Date lost or found',description:'Item description',contact:'Private contact method for the administrator only',consent:'I confirm this report is accurate and agree to its review before publication.',submit:'Submit for review',reports:'Published reports',reportsNote:'Reports appear after security checks. Private contact details are never shown.',all:'All',lost:'Lost',found:'Found',empty:'There are no published reports in this category yet.',kindIdentity:'Identity document',kindPhone:'Phone',kindKeys:'Keys',kindPersonal:'Personal item',kindOther:'Other',dateLabel:'Report date',itemLabel:'Item',locationLabel:'Location',sent:'Your report was received. It will be reviewed before display. Your contact details will remain private.',sending:'Submitting the report for administrator review…',complete:'Complete the required fields and consent.',failed:'The report could not be submitted. Check your connection and try again.'};
    return (english?en:ar)[key]||key;
  }
  function localizeLostFound(){
    const hub=$('communityLostHub');if(!hub)return;
    hub.querySelectorAll('[data-lost-i18n]').forEach(node=>{node.textContent=lostText(node.dataset.lostI18n)});
    hub.querySelectorAll('[data-lost-found-filter]').forEach(button=>{
      button.textContent=lostText(button.dataset.lostFoundFilter);
      button.setAttribute('aria-pressed',String(button.dataset.lostFoundFilter===lostFoundFilter));
    });
  }
  function dateOnlyLabel(value){
    const raw=String(value||'').slice(0,10),date=/^\d{4}-\d{2}-\d{2}$/.test(raw)?new Date(raw+'T12:00:00Z'):new Date(value);
    return Number.isFinite(date.getTime())?new Intl.DateTimeFormat('ar-YE',{dateStyle:'medium',timeZone:'Asia/Aden'}).format(date):'تاريخ غير متوفر';
  }
  function renderLostFound(rows){
    const root=$('communityLostReports');if(!root)return;
    latestLostFound=Array.isArray(rows)?rows.slice():[];
    const query=reportsSearch.toLocaleLowerCase('ar').trim();
    const visible=latestLostFound.filter(item=>(!item.ownerId||!blockedUserIds.has(String(item.ownerId)))&&(lostFoundFilter==='all'||item.lostFoundStatus===lostFoundFilter)&&(!query||[item.title,item.body,item.location,item.serialNumber].join(' ').toLocaleLowerCase('ar').includes(query)))
      .sort((a,b)=>String(b.occurredAt||b.createdAt||'').localeCompare(String(a.occurredAt||a.createdAt||'')));
    root.replaceChildren();
    if(!visible.length){root.append(make('p','community-empty',lostText('empty')));return}
    visible.forEach(item=>{
      const card=make('article','community-lost-report-card');
      if(item.ownerId)card.dataset.ownerUserId=String(item.ownerId);
      const state=item.lostFoundStatus==='found'?'found':'lost';
      card.append(make('span','community-lost-report-status '+state,lostText(state)));
      card.append(make('h4','',item.title||item.name||lostText('itemLabel')));
      const description=String(item.body||'').slice(0,320);if(description)card.append(make('p','',description));
      const kinds={identity_document:'kindIdentity',phone:'kindPhone',keys:'kindKeys',personal_item:'kindPersonal',solar_panel:'kindSolarPanel',solar_equipment:'kindSolarEquipment',other:'kindOther'};
      const meta=[lostText(kinds[item.lostFoundKind]||'kindOther'),item.location?lostText('locationLabel')+': '+item.location:'',item.occurredAt?lostText('dateLabel')+': '+dateOnlyLabel(item.occurredAt):'',item.serialNumber?'الرقم التسلسلي: '+item.serialNumber:''].filter(Boolean).join(' · ');
      if(meta)card.append(make('small','community-muted',meta));
      if(item.ownerId){
        const actions=make('div','community-card-actions');
        const reportUser=make('button','community-report-button','إبلاغ عن المستخدم');reportUser.type='button';reportUser.addEventListener('click',()=>window.HubaishUserModeration?.reportUser(item.ownerId));
        const blockUser=make('button','community-report-button','حظر المستخدم');blockUser.type='button';
        blockUser.addEventListener('click',async()=>{blockUser.disabled=true;try{const done=await window.HubaishUserModeration?.blockUser(item.ownerId,item.name||item.title);if(!done)blockUser.disabled=false;}catch{blockUser.disabled=false;}});
        actions.append(reportUser,blockUser);card.append(actions);
      }
      // The public view intentionally excludes contact and owner-private fields.
      root.append(card);
    });
  }
  function renderServiceFaults(rows){
    const root=$('communityServiceFaultReports');if(!root)return;
    latestServiceFaults=Array.isArray(rows)?rows.slice():[];
    const query=reportsSearch.toLocaleLowerCase('ar').trim();
    const visible=latestServiceFaults.filter(item=>(!item.ownerId||!blockedUserIds.has(String(item.ownerId)))&&(!query||[item.title,item.body,item.location,item.faultCategory].join(' ').toLocaleLowerCase('ar').includes(query)))
      .sort((a,b)=>String(b.occurredAt||b.createdAt||'').localeCompare(String(a.occurredAt||a.createdAt||'')));
    root.replaceChildren();
    if(!visible.length){root.append(make('p','community-empty',query?'لا توجد أعطال مطابقة للبحث.':'لا توجد أعطال خدمات معتمدة حالياً. تظهر البلاغات بعد مراجعة المشرف.'));return;}
    const labels={electricity:'الكهرباء',water:'المياه',roads:'الطرق',telecom:'الاتصالات',solar_equipment:'معدات الطاقة الشمسية',other:'أخرى'};
    visible.forEach(item=>{
      const card=make('article','community-lost-report-card community-service-fault-card');
      card.append(make('span','community-lost-report-status pending','تمت المراجعة والنشر'));
      card.append(make('h4','',item.title||'بلاغ عطل خدمة'));
      if(item.body)card.append(make('p','',String(item.body).slice(0,320)));
      const meta=[labels[item.faultCategory]||'عطل خدمة',item.location?'الموقع: '+item.location:'',item.occurredAt?dateOnlyLabel(item.occurredAt):''].filter(Boolean).join(' · ');
      if(meta)card.append(make('small','community-muted',meta));
      if(item.ownerId){
        const actions=make('div','community-card-actions');
        const report=make('button','community-report-button','إبلاغ عن المحتوى');report.type='button';report.addEventListener('click',()=>window.HubaishLifeTools?.reportRecord('service_fault',item.id));
        actions.append(report);card.append(actions);
      }
      root.append(card);
    });
  }
  async function loadActivity(){
    const account=window.HubaishAccount,currentUser=account?.getCurrentUser?.();
    if(['buyer','seller'].includes(String(currentUser?.type||''))){
      try{const rows=await window.HubaishUserModeration?.getBlockedUsers?.()||[];blockedUserIds.clear();rows.forEach(row=>{if(row.userId)blockedUserIds.add(String(row.userId));});}catch{}
    }else blockedUserIds.clear();
    const cached={services:cacheRead(CACHE_KEYS.services),market:cacheRead(CACHE_KEYS.market),lost:cacheRead(CACHE_KEYS.lost),faults:cacheRead(CACHE_KEYS.faults)};
    renderActivity(cached.services?.submissions,cached.market?.submissions,cached.lost?.submissions);
    renderLostFound(cached.lost?.submissions);renderServiceFaults(cached.faults?.submissions);
    const [services,market,lost,faults]=await Promise.all([
      fetchJson('/api/services').catch(()=>cached.services||{submissions:[]}),
      fetchJson('/api/marketplace').catch(()=>cached.market||{submissions:[]}),
      fetchJson('/api/lost-found').catch(()=>cached.lost||{submissions:[]}),
      fetchJson('/api/service-faults').catch(()=>cached.faults||{submissions:[]})
    ]);
    cacheWrite(CACHE_KEYS.services,services);cacheWrite(CACHE_KEYS.market,market);cacheWrite(CACHE_KEYS.lost,lost);cacheWrite(CACHE_KEYS.faults,faults);
    renderActivity(services.submissions,market.submissions,lost.submissions);
    renderLostFound(lost.submissions);renderServiceFaults(faults.submissions);
    $('communityActivityUpdated').textContent='تُعرض الخدمات المعتمدة والإعلانات المنشورة بعد فحص الحماية';
  }
  async function updateInteraction(button){
    const kind=button.dataset.communityInteraction,type=button.dataset.targetType,id=button.dataset.targetId;
    button.disabled=true;
    try{
      const response=await fetchJson('/api/interactions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind,targetType:type,targetId:id})});
      button.textContent=(kind==='helpful'?'مفيد ':'تأكيد التوفر ')+Number(response.count||0);
    }catch{button.textContent='تعذر التسجيل';}
    finally{button.disabled=false}
  }
  function haversine(a,b){
    const rad=Math.PI/180,lat1=a.latitude*rad,lat2=b.latitude*rad,dLat=(b.latitude-a.latitude)*rad,dLon=(b.longitude-a.longitude)*rad;
    const h=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;
    return 6371*2*Math.atan2(Math.sqrt(h),Math.sqrt(1-h));
  }
  let nearbyRows=[];
  function renderNearby(origin=null){
    const box=$('communityNearbyResults');
    if(!box)return;
    box.replaceChildren();
    const rows=nearbyRows.map(item=>{
      if(origin&&Number.isFinite(Number(item.latitude))&&Number.isFinite(Number(item.longitude))){
        return {...item,distance:haversine(origin,{latitude:Number(item.latitude),longitude:Number(item.longitude)})};
      }
      return {...item,distance:null};
    }).sort((a,b)=>{
      if(a.distance===null)return 1;
      if(b.distance===null)return -1;
      return a.distance-b.distance;
    });
    if(!rows.length){
      const empty=make('p','community-nearby-empty','لا توجد حالياً صيدليات أو مرافق صحية معتمدة في الدليل. يمكنك إرسال منشأة أو تحديث بياناتها للمراجعة.');
      box.append(empty);
      return;
    }
    const pharmacies=rows.filter(item=>/صيدليه|pharmacy/i.test(String(item.title||'')+' '+String(item.name||'')));
    if(!pharmacies.length){
      box.append(make('p','community-nearby-empty','لا توجد صيدلية مسجلة بإحداثيات موثقة في الدليل حالياً. نعرض أدناه مرافق صحية وردت في مصادر منشورة، ولا نؤكد أنها صيدليات أو أنها تعمل الآن.'));
    }
    rows.forEach(item=>{
      const row=make('article','community-nearby-result');
      const title=make('strong','',item.title||item.name||'مرفق صحي');
      const details=[item.distance===null?'المسافة غير محسوبة':item.distance.toFixed(1)+' كم',item.location||'الموقع ضمن مديرية حبيش',item.evidenceTierLabel||item.evidenceTier||'سجل منشور',item.operatingStatus==='current'?'حالة التشغيل موثقة':'حالة التشغيل غير مؤكدة'].join(' · ');
      const copy=make('small','',details);
      row.append(title,copy);
      const coords=Number.isFinite(Number(item.latitude))&&Number.isFinite(Number(item.longitude));
      if(coords){
        const lat=Number(item.latitude).toFixed(6),lon=Number(item.longitude).toFixed(6);
        const map=make('a','','عرض الإحداثيات على الخريطة');
        map.href='https://www.openstreetmap.org/?mlat='+lat+'&mlon='+lon+'#map=16/'+lat+'/'+lon;
        map.target='_blank';map.rel='noopener noreferrer';map.referrerPolicy='no-referrer';
        row.append(map);
      }
      box.append(row);
    });
  }
  function closeNearby(options={}){
    const panel=$('communityNearbyPanel');
    if(!panel||panel.hidden)return false;
    panel.hidden=true;
    document.body.classList.remove('nearby-sheet-open');
    const target=nearbyReturnFocus;
    nearbyReturnFocus=null;
    if(options.restoreFocus!==false){
      const usable=node=>node instanceof HTMLElement&&node.isConnected&&node.getClientRects().length>0&&!node.closest('[hidden]');
      const fallback=usable(target)?target:document.querySelector('.bottom-nav .nav-btn.active');
      if(usable(fallback))fallback.focus({preventScroll:true});
    }
    return true;
  }
  async function showNearby(category='health'){
    const panel=$('communityNearbyPanel'),message=$('communityNearbyMessage'),box=$('communityNearbyResults'),title=$('communityNearbyTitle');
    if(!panel||!message||!box)return;
    const active=document.activeElement;
    nearbyReturnFocus=active instanceof HTMLElement&&active!==document.body&&active.isConnected&&
      active.matches('button,a,input,select,textarea,[tabindex]')&&active.getClientRects().length>0&&!active.closest('[hidden]')
      ?active:document.querySelector('.bottom-nav .nav-btn.active');
    panel.hidden=false;
    window.requestAnimationFrame(()=>{
      if(!panel.hidden)$('communityNearbyClose')?.focus({preventScroll:true});
    });
    document.body.classList.add('nearby-sheet-open');
    if(title)title.textContent=category==='health'?'الخدمات الصحية القريبة':'الخدمات القريبة منك';
    box.replaceChildren(make('p','community-nearby-empty','يجري تحميل السجلات الصحية المنشورة…'));
    message.textContent='يتم عرض السجلات ذات المصدر والإحداثيات المنشورة فقط. الإحداثيات القديمة لا تثبت التشغيل الحالي.';
    try{
      const [seedResponse,published]=await Promise.all([
        fetch('./data/services.json',{cache:'no-store'}).then(response=>{if(!response.ok)throw new Error('تعذر تحميل السجل المحلي');return response.json()}),
        fetchJson('/api/services').catch(()=>({submissions:[]}))
      ]);
      const seed=(seedResponse.services||[]).filter(item=>item.serviceCategory==='health');
      const approved=(published.submissions||[]).filter(item=>item.serviceCategory==='health');
      const combined=[...seed,...approved];
      nearbyRows=combined.filter((item,index,array)=>array.findIndex(other=>String(other.id||other.title)===String(item.id||item.title))===index);
      renderNearby();
      message.textContent='لا توجد صيدلية مسجلة بإحداثيات موثقة في الدليل حالياً. الصيدليات لا تظهر إلا بعد تسجيلها واعتمادها؛ أما المرافق الصحية الأخرى فتظهر من مصادر منشورة مع حالة تشغيل غير مؤكدة.';
    }catch{
      nearbyRows=[];
      renderNearby();
      message.textContent='تعذر تحميل الدليل الصحي. تحقق من الاتصال أو أعد المحاولة.';
    }
  }
  function sortNearbyByLocation(){
    const message=$('communityNearbyMessage');
    if(!navigator.geolocation){message.textContent='تحديد الموقع غير مدعوم على هذا الجهاز.';return}
    message.textContent='نطلب إذن تحديد الموقع لترتيب السجلات التي تملك إحداثيات…';
    navigator.geolocation.getCurrentPosition(position=>{
      renderNearby({latitude:position.coords.latitude,longitude:position.coords.longitude});
      message.textContent='رتبنا السجلات ذات الإحداثيات بالنسبة إلى موقعك. السجلات بلا إحداثيات تظهر بعدها.';
    },error=>{
      message.textContent=error.code===1?'لم تسمح بالوصول إلى موقعك. ستظل القائمة متاحة دون ترتيب للمسافة.':'تعذر تحديد الموقع. ستظل القائمة متاحة دون ترتيب للمسافة.';
    },{enableHighAccuracy:false,timeout:9000,maximumAge:300000});
  }
  function openHubaishMap(){
    closeNearby({restoreFocus:false});
    window.HubaishNavigateToTab?.('services');
    window.requestAnimationFrame(()=>window.setTimeout(()=>{
      document.querySelector('.bottom-nav .nav-btn[data-tab="services"]')?.focus({preventScroll:true});
      $('hubaishServicesMap')?.scrollIntoView({behavior:'smooth',block:'center'});
    },100));
  }
  function runSearch(query){
    const input=$('globalSearchInput');if(!input)return;
    input.value=query;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus({preventScroll:false});
    input.scrollIntoView({behavior:'smooth',block:'center'});
  }
  function openMoreTarget(targetId,tabKey='gallery'){
    document.querySelector('[data-tab="more"]')?.click();
    window.requestAnimationFrame(()=>window.setTimeout(()=>{
      document.querySelector('#view-more [data-more-tab="'+tabKey+'"]')?.click();
      const target=$(targetId);
      const legacyDetails=target?.closest('details.more-legacy-forms');
      if(legacyDetails)legacyDetails.open=true;
      target?.scrollIntoView({behavior:'smooth',block:'center'});
      target?.querySelector('input,select,textarea,button,summary')?.focus({preventScroll:true});
    },110));
  }
  window.HubaishOpenPhotoContribution=()=>openMoreTarget('photoContributionForm','contribute');
  function openServiceContribution(category){
    window.HubaishNavigateToTab?.('services');
    window.setTimeout(()=>{
      const select=$('serviceCategory');
      if(select&&category){
        select.value=category;
        select.dispatchEvent(new Event('change',{bubbles:true}));
      }
      $('serviceContributionForm')?.scrollIntoView({behavior:'smooth',block:'center'});
      $('serviceName')?.focus({preventScroll:true});
    },100);
  }
  function openServiceCategory(category){
    window.HubaishNavigateToTab?.('services');
    window.setTimeout(()=>{
      const button=$('serviceCategoryFilters')?.querySelector('[data-category="'+category+'"]');
      button?.click();
      $('hubaishServicesSearch')?.focus({preventScroll:true});
      $('hubaishServicesPanel')?.scrollIntoView({behavior:'smooth',block:'start'});
    },100);
  }
  function action(name){
    if(name==='health'||name==='pharmacy'){
      window.HubaishNavigateToTab?.('services');
      window.setTimeout(()=>{window.HubaishUXOpenServices?.('facilities');showNearby('health');},120);
      return;
    }
    if(name==='education'){
      window.HubaishOpenSchoolsHub?.();
      return;
    }
    if(name==='exchange'){window.HubaishOpenDailyTool?.('exchange');return}
    if(name==='driver'||name==='artisan'){
      window.HubaishNavigateToTab?.('services');
      window.setTimeout(()=>{
        window.HubaishUXOpenServices?.('requests');
        $('smartWinWinHub')?.scrollIntoView({behavior:'smooth',block:'start'});
      },120);
      return;
    }
    if(name==='jobs'){
      window.HubaishNavigateToTab?.('services');
      window.setTimeout(()=>{
        window.HubaishUXOpenServices?.('jobs');
        $('hubaishJobsPanel')?.scrollIntoView({behavior:'smooth',block:'start'});
      },120);
      return;
    }
    if(name==='families'){openMoreTarget('familyCvForm','contribute');return}
    if(name==='market'){window.HubaishNavigateToTab?.('market');window.setTimeout(()=>window.HubaishMarket?.openSubmissionForm?.(),120);return}
    if(name==='lost'){
      window.HubaishNavigateToTab?.('services');
      window.setTimeout(()=>{
        window.HubaishUXOpenServices?.('lost');
        $('communityLostHub')?.scrollIntoView({behavior:'smooth',block:'start'});
      },140);
      return;
    }
    if(name==='shops'){
      window.HubaishNavigateToTab?.('services');
      window.setTimeout(()=>{window.HubaishUXOpenServices?.('facilities');openServiceCategory('shopping')},120);
      return;
    }
    if(name==='districts'){
      window.HubaishNavigateToTab?.('heritage');
      window.HubaishSetHeritagePane?.('districts');
      return;
    }
    if(name==='map'){openHubaishMap();return}
    if(name==='nearby'){showNearby('all');return}
    if(name==='service'){openServiceContribution('public_services');return}
  }
  function setStatus(message,state='info'){
    const node=$('communityLostStatus');node.textContent=message;node.dataset.state=state;
  }
  function setReportMode(mode){
    activeReportMode=mode==='service_fault'?'service_fault':'lost_found';
    const hub=$('communityLostHub');
    hub?.querySelectorAll('[data-report-mode]').forEach(button=>{
      const active=button.dataset.reportMode===activeReportMode;
      button.classList.toggle('is-active',active);button.setAttribute('aria-pressed',String(active));
    });
    const lostMode=activeReportMode==='lost_found';
    ['lostKindField','lostStatusField','lostSerialField'].forEach(id=>{const field=$(id);if(field)field.hidden=!lostMode;});
    const faultField=$('serviceFaultCategoryField');if(faultField)faultField.hidden=lostMode;
    const form=$('communityLostForm');
    const kind=form?.elements.namedItem('lostFoundKind'),statusField=form?.elements.namedItem('lostFoundStatus'),faultCategory=form?.elements.namedItem('faultCategory');
    if(kind)kind.required=lostMode;
    if(statusField)statusField.required=lostMode;
    if(faultCategory)faultCategory.required=!lostMode;
    const title=$('communityLostTitle');if(title)title.textContent=lostMode?'المفقودات والموجودات':'أعطال الخدمات';
    const intro=$('communityLostIntro');if(intro)intro.textContent=lostMode?'أبلغ عن غرض مفقود أو موجود. لا تكتب أرقام الهوية أو الوثائق. وسيلة التواصل تبقى خاصة.':'أبلغ عن انقطاع أو تلف خدمة. يراجع المشرف البلاغ قبل نشره. لا تضع معلومات شخصية أو أرقام حسابات.';
    const submit=$('communityLostForm')?.querySelector('button[type=submit]');if(submit)submit.textContent=lostMode?'إرسال بلاغ المفقودات للمراجعة':'إرسال عطل الخدمة للمراجعة';
    const reports=$('communityLostReports');if(reports)reports.hidden=!lostMode;
    const faults=$('communityServiceFaultReports');if(faults)faults.hidden=lostMode;
    const filters=$('communityLostFilterbar');if(filters)filters.hidden=!lostMode;
    renderLostFound(latestLostFound);renderServiceFaults(latestServiceFaults);
  }
  async function submitLostFound(event){
    event.preventDefault();
    const form=event.currentTarget,data=new FormData(form),value=name=>String(data.get(name)||'').trim();
    if(!form.reportValidity())return;
    const fault=activeReportMode==='service_fault';
    const payload={type:fault?'service_fault':'lost_found',website:value('website'),name:value('name'),title:value('title'),body:value('body'),location:value('location'),contact:value('contact'),occurredAt:value('occurredAt'),lostFoundKind:fault?'':value('lostFoundKind'),lostFoundStatus:fault?'':value('lostFoundStatus'),serialNumber:fault?'':value('serialNumber'),faultCategory:fault?value('faultCategory'):'',publicContact:false,publishConsent:data.get('publishConsent')==='on'};
    if(!payload.name||!payload.title||!payload.body||!payload.location||!payload.occurredAt||!payload.publishConsent||(fault&&!payload.faultCategory)){setStatus(lostText('complete'),'error');return}
    const submit=form.querySelector('button[type=submit]');submit.disabled=true;setStatus(fault?'يجري إرسال البلاغ إلى مراجعة المشرف…':lostText('sending'));
    try{
      const path=fault?'/api/service-faults':'/api/lost-found';
      await fetchJson(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      form.reset();setStatus(fault?'تم استلام بلاغ العطل. لن يُنشر قبل مراجعة المشرف.':lostText('sent'),'success');await loadActivity();
    }catch(error){setStatus(error.message||lostText('failed'),'error')}
    finally{submit.disabled=false}
  }
  async function refresh(){
    $('communityRefresh').disabled=true;
    try{await Promise.all([loadWeather(),loadRates(),loadBulletins(),loadActivity()])}
    finally{$('communityRefresh').disabled=false}
  }
  window.HubaishCommunityRefresh=refresh;
  function init(){
    $('communityRefresh')?.addEventListener('click',refresh);
    $('communityLostForm')?.addEventListener('submit',submitLostFound);
    $('communityLostHub')?.querySelectorAll('[data-report-mode]').forEach(button=>button.addEventListener('click',()=>setReportMode(button.dataset.reportMode)));
    $('communityReportsSearch')?.addEventListener('input',event=>{reportsSearch=event.target.value||'';renderLostFound(latestLostFound);renderServiceFaults(latestServiceFaults);});
    $('communityLostHub')?.querySelectorAll('[data-lost-found-filter]').forEach(button=>button.addEventListener('click',()=>{lostFoundFilter=button.dataset.lostFoundFilter||'all';localizeLostFound();renderLostFound(latestLostFound)}));
    setReportMode('lost_found');
    localizeLostFound();
    document.addEventListener('hubaish:languagechange',()=>{localizeLostFound();renderLostFound(latestLostFound)});
    $('communityNearbyClose')?.addEventListener('click',()=>closeNearby());
    $('communityNearbyUseLocation')?.addEventListener('click',sortNearbyByLocation);
    $('communityNearbyOpenMap')?.addEventListener('click',openHubaishMap);
    document.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&!$('communityNearbyPanel')?.hidden)closeNearby();
    });
    document.addEventListener('click',event=>{
      const shortcut=event.target.closest('[data-community-action]');
      if(shortcut){action(shortcut.dataset.communityAction);return}
      const interaction=event.target.closest('[data-community-interaction]');
      if(interaction){updateInteraction(interaction);}
    });
    refresh();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
