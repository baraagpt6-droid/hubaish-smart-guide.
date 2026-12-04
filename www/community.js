'use strict';
(() => {
  const WORKER='https://hubaish-cms.baraagpt6.workers.dev';
  const $=id=>document.getElementById(id);
  const WEATHER_URL='https://api.open-meteo.com/v1/forecast?latitude=14.13779&longitude=44.09756&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&timezone=Asia%2FAden';
  const CACHE_KEYS={weather:'hubaish.community.weather.v1',rates:'hubaish.community.rates.v1',bulletins:'hubaish.community.bulletins.v1',services:'hubaish.community.services.v1',market:'hubaish.community.market.v1',lost:'hubaish.community.lost.v1'};
  const weatherLabels={0:['سماء صافية','☀'],1:['غائم غالباً بشكل خفيف','🌤'],2:['غائم جزئياً','⛅'],3:['غائم','☁'],45:['ضباب','🌫'],48:['ضباب كثيف','🌫'],51:['رذاذ خفيف','🌦'],53:['رذاذ','🌦'],55:['رذاذ كثيف','🌧'],61:['مطر خفيف','🌦'],63:['مطر','🌧'],65:['مطر غزير','🌧'],80:['زخات مطر','🌦'],81:['زخات مطر','🌧'],82:['زخات غزيرة','🌧'],95:['عواصف رعدية','⛈']};
  const cacheRead=key=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}};
  const cacheWrite=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value))}catch{}};
  function make(tag,className,text){
    const node=document.createElement(tag);
    if(className)node.className=className;
    if(text!==undefined)node.textContent=String(text);
    return node;
  }
  async function fetchJson(path,options={},timeout=10000){
    const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),timeout);
    try{
      const response=await fetch(WORKER+path,{...options,signal:controller.signal,headers:{Accept:'application/json',...(options.headers||{})},cache:'no-store'});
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
  function renderWeather(data,stale=false){
    if(!data?.current)return;
    const current=data.current,code=Number(current.weather_code),weather=weatherLabels[code]||['حالة الطقس','☁'];
    $('communityWeatherSymbol').textContent=weather[1];
    $('communityWeatherState').textContent=weather[0]+(stale?' · آخر قراءة محفوظة':'');
    $('communityTemperature').textContent=Math.round(Number(current.temperature_2m))+'°';
    $('communityFeelsLike').textContent='المحسوس '+Math.round(Number(current.apparent_temperature))+'°';
    $('communityHumidity').textContent='الرطوبة '+Math.round(Number(current.relative_humidity_2m))+'%';
    $('communityWind').textContent='الرياح '+Math.round(Number(current.wind_speed_10m))+' كم/س';
    $('communityWeatherUpdated').textContent='Open-Meteo · '+(data.current.time?dateLabel(data.current.time):'وقت القراءة غير معروف');
  }
  async function loadWeather(){
    const cached=cacheRead(CACHE_KEYS.weather);
    if(cached)renderWeather(cached,true);
    try{
      const response=await fetch(WEATHER_URL,{headers:{Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(9000)});
      if(!response.ok)throw new Error('weather unavailable');
      const data=await response.json();
      if(!data?.current||!Number.isFinite(Number(data.current.temperature_2m)))throw new Error('invalid weather payload');
      cacheWrite(CACHE_KEYS.weather,data);renderWeather(data,false);
    }catch{
      if(!cached)$('communityWeatherState').textContent='الطقس غير متاح دون اتصال.';
    }
  }
  function renderRates(data){
    const box=$('communityRatesList');box.replaceChildren();
    const rows=Array.isArray(data?.rates)?data.rates:[];
    if(!rows.length){box.append(make('p','community-empty','لم ينشر مشرف معتمَد أسعاراً موثقة بعد.'));$('communityRatesUpdated').textContent='لن نعرض سعراً تقديرياً أو غير مؤرخ.';return}
    rows.slice(0,8).forEach(item=>{
      const row=make('div','community-rate-row'),left=make('div','',item.name||'بند سعر'),right=make('strong','',Number(item.value).toLocaleString('en-US')+' '+(item.unit||''));
      const source=make('small','community-rate-source',(item.source||'مصدر غير محدد')+' · '+dateLabel(item.updatedAt));
      left.append(source);row.append(left,right);box.append(row);
    });
    $('communityRatesUpdated').textContent='آخر تحديث '+dateLabel(data.updatedAt);
  }
  async function loadRates(){
    const cached=cacheRead(CACHE_KEYS.rates);if(cached)renderRates(cached);
    try{const data=await fetchJson('/api/daily-rates');cacheWrite(CACHE_KEYS.rates,data);renderRates(data)}
    catch{if(!cached)renderRates({rates:[]})}
  }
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
    ].sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||''))).slice(0,8);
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
      if(item.contactPublic&&item.contactPublicValue){
        const contact=make('a','','اتصال');contact.href='tel:'+String(item.contactPublicValue).replace(/[^\d+]/g,'');contact.rel='nofollow';actions.append(contact);
        if(/^\+?(?:967|966)/.test(String(item.contactPublicValue).replace(/\s/g,''))){
          const wa=make('a','','واتساب');wa.href='https://wa.me/'+String(item.contactPublicValue).replace(/\D/g,'');wa.target='_blank';wa.rel='noopener noreferrer';actions.append(wa);
        }
      }
      box.append(card);
    });
  }
  async function loadActivity(){
    const cached={services:cacheRead(CACHE_KEYS.services),market:cacheRead(CACHE_KEYS.market),lost:cacheRead(CACHE_KEYS.lost)};
    renderActivity(cached.services?.submissions,cached.market?.submissions,cached.lost?.submissions);
    const [services,market,lost]=await Promise.all([
      fetchJson('/api/services').catch(()=>cached.services||{submissions:[]}),
      fetchJson('/api/marketplace').catch(()=>cached.market||{submissions:[]}),
      fetchJson('/api/lost-found').catch(()=>cached.lost||{submissions:[]})
    ]);
    cacheWrite(CACHE_KEYS.services,services);cacheWrite(CACHE_KEYS.market,market);cacheWrite(CACHE_KEYS.lost,lost);
    renderActivity(services.submissions,market.submissions,lost.submissions);
    $('communityActivityUpdated').textContent='تُعرض الإضافات بعد اعتماد المشرف';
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
  async function showNearby(){
    const panel=$('communityNearbyPanel'),message=$('communityNearbyMessage'),box=$('communityNearbyResults');
    panel.hidden=false;box.replaceChildren();message.textContent='نطلب موقعك الآن لفرز السجلات ذات الإحداثيات المؤكدة.';
    if(!navigator.geolocation){message.textContent='خدمة تحديد الموقع غير متاحة على هذا الجهاز.';return}
    navigator.geolocation.getCurrentPosition(async position=>{
      try{
        const response=await fetch('./data/services.json',{cache:'no-store'}),seed=await response.json(),origin={latitude:position.coords.latitude,longitude:position.coords.longitude};
        const valid=(seed.services||[]).filter(x=>Number.isFinite(Number(x.latitude))&&Number.isFinite(Number(x.longitude))).map(x=>({...x,distance:haversine(origin,{latitude:Number(x.latitude),longitude:Number(x.longitude)})})).sort((a,b)=>a.distance-b.distance);
        if(!valid.length){message.textContent='لا توجد حالياً مرافق ذات إحداثيات منشورة يمكن مقارنتها بموقعك.';return}
        message.textContent='المسافات محسوبة بين موقعك وهذه الإحداثيات المنشورة. لا يعني ذلك أن المرفق يعمل حالياً.';
        valid.slice(0,5).forEach(item=>{
          const row=make('div','community-nearby-result');
          row.append(make('strong','',item.title||item.name),make('small','',item.distance.toFixed(1)+' كم · '+(item.coordinateSource||'إحداثيات منشورة')+' · الحالة التشغيلية غير مؤكدة'));
          box.append(row);
        });
      }catch{message.textContent='تعذر تحميل سجل المواقع المؤكدة.'}
    },error=>{
      message.textContent=error.code===1?'لم تسمح بالوصول إلى موقعك. يمكنك فتح الخريطة والبحث يدوياً.':'تعذر تحديد الموقع. حاول مرة أخرى.';
    },{enableHighAccuracy:false,timeout:9000,maximumAge:300000});
  }
  function runSearch(query){
    const input=$('globalSearchInput');if(!input)return;
    input.value=query;input.dispatchEvent(new Event('input',{bubbles:true}));input.focus({preventScroll:false});
    input.scrollIntoView({behavior:'smooth',block:'center'});
  }
  function openMapSearch(query){
    const url='https://www.openstreetmap.org/search?query='+encodeURIComponent(query+'، حبيش، إب، اليمن');
    window.open(url,'_blank','noopener,noreferrer');
  }
  function action(name){
    if(name==='pharmacy'){openMapSearch('صيدلية');return}
    if(name==='exchange'){runSearch('صرافة تحويلات');return}
    if(name==='driver'){runSearch('سائق السعودية نقل مسافر');return}
    if(name==='artisan'){runSearch('عمّار مرنّج دهّان نجار سباك كهربائي');return}
    if(name==='honey'){runSearch('عسل حبيشي بن');return}
    if(name==='nearby'){showNearby();return}
    if(name==='lost'){ $('communityLostForm')?.scrollIntoView({behavior:'smooth',block:'center'});$('communityLostForm')?.elements.namedItem('title')?.focus({preventScroll:true});return}
    if(name==='service'){
      const form=$('serviceContributionForm');form?.scrollIntoView({behavior:'smooth',block:'center'});
      form?.querySelector('input,select,textarea')?.focus({preventScroll:true});return;
    }
  }
  function setStatus(message,state='info'){
    const node=$('communityLostStatus');node.textContent=message;node.dataset.state=state;
  }
  async function submitLostFound(event){
    event.preventDefault();
    const form=event.currentTarget,data=new FormData(form),value=name=>String(data.get(name)||'').trim();
    if(!form.reportValidity())return;
    const payload={type:'lost_found',name:value('name'),title:value('title'),body:value('body'),location:value('location'),contact:value('contact'),lostFoundKind:value('lostFoundKind'),lostFoundStatus:value('lostFoundStatus'),publicContact:false,publishConsent:data.get('publishConsent')==='on'};
    if(!payload.name||!payload.title||!payload.body||!payload.location||!payload.publishConsent){setStatus('أكمل الحقول المطلوبة والموافقة.','error');return}
    const submit=form.querySelector('button[type=submit]');submit.disabled=true;setStatus('يجري إرسال البلاغ إلى مراجعة المشرف…');
    try{
      await fetchJson('/api/lost-found',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      form.reset();setStatus('تم استلام البلاغ. سيُراجع قبل عرضه، ولن يظهر رقم التواصل للعامة.','success');
    }catch(error){setStatus(error.message||'تعذر إرسال البلاغ. تحقق من الاتصال وحاول مجدداً.','error')}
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
    $('communityNearbyClose')?.addEventListener('click',()=>{$('communityNearbyPanel').hidden=true});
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
