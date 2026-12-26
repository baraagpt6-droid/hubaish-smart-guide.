'use strict';
(() => {
  const OWNER='baraagpt6-droid';
  const REPO='hubaish-smart-guide.';
  const BRANCH='main';
  const FILE='www/data/live-content.json';
  const RAW_URL='https://raw.githubusercontent.com/'+OWNER+'/'+REPO+'/'+BRANCH+'/'+FILE;
  const CACHE_KEY='hubaish_github_live_content_v1';
  const LIVE_FEED_CACHE_KEY='hubaish_live_feed_v1_0_407_425';
  const LIVE_FEED_TTL=30000;
  const LIVE_FEED_RETRY_DELAY=5*60*1000;
  let liveFeedRefresh=null;
  let liveFeedRetryAfter=0;
  let liveFeedStale=false;
  const TABLES={
    landmark:'landmarks',
    history_event:'historyEvents',
    sub_district_update:'subDistrictUpdates',
    sub_district:'subDistricts',
    historical_figure:'historicalFigures',
    community_link:'communityLinks'
  };
  const $=id=>document.getElementById(id);
  function fetchWithTimeout(url,options={},timeoutMs=15000){
    const controller=new AbortController();
    const timeout=window.setTimeout(()=>controller.abort(),timeoutMs);
    return fetch(url,{...options,signal:controller.signal}).finally(()=>window.clearTimeout(timeout));
  }
  function dataUrlToBlob(value){
    const match=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]*={0,2})$/.exec(String(value||''));
    if(!match)throw new Error('تعذر قراءة ملف الصورة المجهز.');
    const binary=atob(match[2]);
    const bytes=new Uint8Array(binary.length);
    for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);
    return new Blob([bytes],{type:match[1]});
  }
  let documentData=readCache();
  const LEGACY_EXCLUDED_IDS=new Set(['p1','p12','p15','h3','al-dhuhrah-historic-settlement','\u006a\u0061\u0062\u0061\u006c-\u0064\u0068\u0069-\u0068\u0061\u0072\u0072\u0061\u006e']);
  const LEGACY_EXCLUDED_TEXT=/\u0645\u062f\u064a\u0646\u0629\s*\u0627\u0644\u0638\u0627\u0647\u0631\u0629|\u0635\u0647\u0628\u0627\u0646|\u0073\u0061\u0068\u0062\u0061\u006e|\u0648\u0627\u062f\u064a\s*\u0628\u0646\u0627\u0621|\u0077\u0061\u0064\u0069\s*\u0062\u0069\u006e\u0061|\u062c\u0628\u0644(?:\s*\u0630\u064a)?\s*\u0647\u0631\u0651?\u0627\u0646|\u006a\u0061\u0062\u0061\u006c\s*(?:\u0064\u0068\u0069\s*)?\u0068\u0061\u0072\u0072\u0061\u006e/i;
  let workerToken=sessionStorage.getItem('hubaish_worker_session')||localStorage.getItem('hubaish_worker_session')||'';
  let workerUser=(()=>{try{return JSON.parse(sessionStorage.getItem('hubaish_worker_user')||localStorage.getItem('hubaish_worker_user')||'null')}catch{return null}})();
  const DEFAULT_WORKER_URL='https://hubaish-cms.baraagpt6.workers.dev';
  // Remove any previously persisted endpoint. Production now has one canonical Worker URL.
  localStorage.removeItem('hubaish_worker_url');
  let workerUrl=DEFAULT_WORKER_URL;
  let started=false;
  let syncing=false;
  let saving=false;
  let setupState={checked:false,setupRequired:false,bootstrapKeyConfigured:false,error:''};
  let adminListPage=1;
  const ADMIN_PAGE_SIZE=10;

  function emptyDocument(){
    return {schemaVersion:1,updatedAt:null,landmarks:[],historyEvents:[],subDistrictUpdates:[],subDistricts:[],historicalFigures:[],communityLinks:[]};
  }
  function normalizeDocument(value){
    const source=value&&typeof value==='object'&&!Array.isArray(value)?value:{};
    const clean={schemaVersion:1,updatedAt:typeof source.updatedAt==='string'?source.updatedAt:null,updatedBy:source.updatedBy&&typeof source.updatedBy==='object'?{username:String(source.updatedBy.username||''),displayName:String(source.updatedBy.displayName||''),role:String(source.updatedBy.role||'')}:null};
    for(const key of Object.values(TABLES))clean[key]=Array.isArray(source[key])?source[key].filter(x=>x&&typeof x==='object'&&!Array.isArray(x)).filter(x=>{
      const id=String(x.id||'');
      if((key==='landmarks'&&LEGACY_EXCLUDED_IDS.has(id))||(key==='historyEvents'&&id==='h3'))return false;
      const searchable=[x.title_ar,x.title_en,x.location_ar,x.location_en,x.description_ar,x.description_en,x.body_ar,x.body_en].filter(Boolean).join(' ');
      return !LEGACY_EXCLUDED_TEXT.test(searchable);
    }).slice(0,1000):[];
    return clean;
  }
  function readCache(){
    try{return normalizeDocument(JSON.parse(localStorage.getItem(CACHE_KEY)||'null'))}
    catch{return emptyDocument()}
  }
  function saveCache(){
    try{localStorage.setItem(CACHE_KEY,JSON.stringify(documentData));return true}
    catch{return false}
  }
  function status(message,error){
    const el=$('cloudStatus');
    if(el){el.textContent=message;el.classList.toggle('cloud-error',!!error);el.classList.toggle('cloud-ok',!error);el.classList.toggle('cloud-offline',/وضع العمل المحلي دون اتصال بالسحابة/.test(String(message||'')))}
  }
  function adminStatus(){
    const authenticated=!!workerToken&&!!workerUser?.username;
    const canBootstrap=!setupState.error&&setupState.checked&&setupState.setupRequired&&setupState.bootstrapKeyConfigured;
    $('workerSetupArea')?.classList.toggle('hidden',authenticated||!canBootstrap);
    $('cloudAdminLoginArea')?.classList.toggle('hidden',authenticated||canBootstrap);
    $('cloudAdminPanel')?.classList.toggle('hidden',!authenticated);
    $('cloudSuperAdminPanel')?.classList.toggle('hidden',!authenticated||workerUser?.role!=='super_admin');
    window.HubaishSyncAdminTabs?.();
    $('workerBootstrapCleanupNotice')?.classList.toggle('hidden',!authenticated||setupState.setupRequired||!setupState.bootstrapKeyConfigured);
    const identity=$('cloudAdminIdentity');
    if(identity)identity.textContent=authenticated?(workerUser.displayName||workerUser.username)+' · '+(workerUser.role==='super_admin'?'مشرف عام':'محرر محتوى'):'';
  }
  function toast(message){
    if(typeof window.showToast==='function')window.showToast(message);
    else if($('toast')){$('toast').textContent=message;$('toast').classList.add('show')}
  }
  function confirmBranded({title='تأكيد الإجراء',message='',confirmLabel='تأكيد',cancelLabel='إلغاء',danger=true}={}){
    return new Promise(resolve=>{
      if(typeof document.createElement('dialog').showModal!=='function'){resolve(false);return}
      let dialog=$('cloudAdminConfirmDialog');
      if(!dialog){
        dialog=document.createElement('dialog');dialog.id='cloudAdminConfirmDialog';dialog.className='cloud-admin-confirm-dialog';
        const card=document.createElement('section');card.className='cloud-admin-confirm-card';
        const heading=document.createElement('h3');heading.id='cloudAdminConfirmTitle';
        const copy=document.createElement('p');copy.id='cloudAdminConfirmMessage';
        const actions=document.createElement('div');actions.className='cloud-admin-confirm-actions';
        const cancel=document.createElement('button');cancel.type='button';cancel.className='cloud-admin-confirm-cancel';cancel.id='cloudAdminConfirmCancel';
        const confirm=document.createElement('button');confirm.type='button';confirm.id='cloudAdminConfirmSubmit';
        actions.append(cancel,confirm);card.append(heading,copy,actions);dialog.append(card);document.body.append(dialog);
        dialog.addEventListener('cancel',event=>{event.preventDefault();dialog.close('cancel')});
        dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close('cancel')});
      }
      if(dialog.open){resolve(false);return}
      const heading=$('cloudAdminConfirmTitle'),copy=$('cloudAdminConfirmMessage');
      const cancel=$('cloudAdminConfirmCancel'),confirm=$('cloudAdminConfirmSubmit');
      heading.textContent=title;copy.textContent=message;
      cancel.textContent=cancelLabel;confirm.textContent=confirmLabel;
      confirm.className=danger?'cloud-admin-confirm-danger':'btn-primary';
      cancel.onclick=()=>dialog.close('cancel');
      confirm.onclick=()=>dialog.close('confirm');
      dialog.addEventListener('close',()=>resolve(dialog.returnValue==='confirm'),{once:true});
      dialog.showModal();cancel.focus({preventScroll:true});
    });
  }
  window.HubaishConfirmAction=confirmBranded;
  function lang(){
    const value=String(document.documentElement.lang||'ar').toUpperCase();
    return ['AR','EN','TR','FR'].includes(value)?value:'AR';
  }
  function localized(row,key,l){
    const code=String(l||lang()).toLowerCase();
    return String(row?.[key+'_'+code]??row?.[key+'_ar']??row?.[key+'_en']??'');
  }
  function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))}
  function safeUrl(value){
    try{const url=new URL(String(value||''));return url.protocol==='https:'||url.protocol==='http:'}
    catch{return false}
  }
  function safeImageSource(value){
    const text=String(value||'');
    const bundledHeritageImage=/^\.\/assets\/heritage\/[A-Za-z0-9._-]+\.(?:jpg|jpeg|png|webp)$/i.test(text);
    return safeUrl(text)||bundledHeritageImage||(/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(text)&&text.length<=260000);
  }
  function deepCopy(value){return JSON.parse(JSON.stringify(value))}
  function slug(value){
    return String(value||'').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,90)||'record';
  }
  function makeId(type){
    const suffix=globalThis.crypto?.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);
    return 'cms-'+type+'-'+suffix;
  }
  function readLiveFeedCache(){
    try{
      const row=JSON.parse(localStorage.getItem(LIVE_FEED_CACHE_KEY)||'null');
      if(!row||!Number.isFinite(Number(row.savedAt))||!row.content)return null;
      return {savedAt:Number(row.savedAt),content:normalizeDocument(row.content)};
    }catch{return null}
  }
  function writeLiveFeedCache(content){
    try{localStorage.setItem(LIVE_FEED_CACHE_KEY,JSON.stringify({savedAt:Date.now(),content}))}catch{}
  }
  async function fetchPublicFresh(forceFresh=false){
    const workerFeedUrl=DEFAULT_WORKER_URL+'/api/live-content'+(forceFresh?'?fresh='+Date.now():'');
    const candidates=[workerFeedUrl,RAW_URL+'?v='+Date.now(),new URL('./data/live-content.json',document.baseURI).href];
    let lastError=null;
    for(const url of candidates){
      try{
        const response=await fetchWithTimeout(url,{
          cache:'no-store',
          headers:{Accept:'application/json'}
        },12000);
        if(!response.ok)throw new Error('HTTP '+response.status);
        const incoming=await response.json();const parsed=normalizeDocument(incoming?.content||incoming);
        const incomingTime=parsed.updatedAt?Date.parse(parsed.updatedAt):0;
        const cachedTime=documentData.updatedAt?Date.parse(documentData.updatedAt):0;
        if(incomingTime&&cachedTime&&incomingTime<cachedTime)throw new Error('تم تجاهل نسخة أقدم من الكاش المحلي.');
        return parsed;
      }catch(error){lastError=error}
    }
    throw lastError||new Error('Network unavailable');
  }
  async function publicFetch(forceFresh=false){
    const cached=readLiveFeedCache();
    const age=cached?Math.max(0,Date.now()-cached.savedAt):Infinity;
    if(forceFresh){
      const fresh=await fetchPublicFresh(true);
      writeLiveFeedCache(fresh);
      liveFeedStale=false;
      liveFeedRetryAfter=0;
      return fresh;
    }
    if(cached&&age<LIVE_FEED_TTL){liveFeedStale=false;return cached.content;}
    if(cached){
      liveFeedStale=true;
      if(!liveFeedRefresh&&Date.now()>=liveFeedRetryAfter){
        liveFeedRefresh=fetchPublicFresh().then(next=>{
          const incomingTime=next.updatedAt?Date.parse(next.updatedAt):0;
          const currentTime=documentData.updatedAt?Date.parse(documentData.updatedAt):0;
          if(incomingTime&&currentTime&&incomingTime<currentTime)return documentData;
          writeLiveFeedCache(next);
          liveFeedStale=false;
          liveFeedRetryAfter=0;
          const changed=JSON.stringify(next)!==JSON.stringify(documentData);
          if(changed){
            documentData=next;
            saveCache();
            applyCached();
            window.HubaishRuntime?.renderAll?.();
          }
          return next;
        }).catch(()=>{liveFeedRetryAfter=Date.now()+LIVE_FEED_RETRY_DELAY;return cached.content;})
          .finally(()=>{liveFeedRefresh=null;});
      }
      return cached.content;
    }
    const fresh=await fetchPublicFresh();
    writeLiveFeedCache(fresh);
    liveFeedStale=false;
    return fresh;
  }
  function isWithdrawnHeritageImage(row){
    const ids=new Set(['akthab-wadi-muqabab','hisn-azan-salq','jabal-dihran','wadi-al-maqab']);
    if(ids.has(String(row?.id||'')))return true;
    const sources=[row?.image_url,row?.imageUrl,row?.image_source_url,row?.source_url].filter(Boolean).join(' ');
    return /(?:Akthab_-_Wadi_Al|Hisn_Azan_|Jabal_Dihr|Wadi_al-Maqab)/i.test(sources);
  }
  window.HubaishIsWithdrawnHeritageImage=isWithdrawnHeritageImage;
  function mapPlace(row,l){
    return {
      id:String(row.id||makeId('landmark')),
      cmsOverride:true,
      cat:['fort','mosque','valley','mountain','market','school'].includes(row.category)?row.category:'fort',
      scope:['hubaish_district','adjacent_area','unverified_location'].includes(row.scope)?row.scope:'hubaish_district',
      title:localized(row,'title',l),
      loc:localized(row,'location',l)||'مديرية حبيش',
      body:localized(row,'description',l),
      elevation:row.elevation||'غير موثق ميدانياً',
      latitude:Number.isFinite(Number(row.latitude))?Number(row.latitude):null,
      longitude:Number.isFinite(Number(row.longitude))?Number(row.longitude):null,
      importance:localized(row,'importance',l),
      source:row.source_text||'',
      sourceUrl:row.source_url||'',
      sourceTitle:String(row.source_title||''),
      sourceAuthor:String(row.source_author||''),
      sourcePage:Number.isInteger(Number(row.source_page))&&Number(row.source_page)>0?Number(row.source_page):null,
      evidenceLevel:String(row.evidence_level||''),
      imageUrl:!isWithdrawnHeritageImage(row)&&safeImageSource(row.image_url)?row.image_url:'',
      imageAlt:localized(row,'image_alt',l)||String(row.image_alt_ar||localized(row,'title',l)).slice(0,180),
      imageCaption:localized(row,'image_caption',l),
      imageCategory:['forts','valleys','villages','heritage'].includes(row.image_category)?row.image_category:'',
      imagePhotographer:String(row.image_photographer||'').slice(0,160),
      imageVerified:row.image_verified===true,
      imageLicense:String(row.image_license||'').slice(0,160),
      imageCredit:String(row.image_credit||'').slice(0,160),
      imageSourceUrl:safeUrl(row.image_source_url)?row.image_source_url:'',
      status:['documented','local','unverified'].includes(row.status)?row.status:'documented'
    };
  }
  function mapHistory(row,l){
    return {
      id:String(row.id||makeId('history')),
      cmsOverride:true,
      scope:['hubaish_district','adjacent_area','unverified_location'].includes(row.scope)?row.scope:'hubaish_district',
      era:row.era==='modern'?'modern':'ancient',
      title:localized(row,'title',l),
      period:localized(row,'period',l),
      body:localized(row,'body',l),
      source:row.source_text||'',
      sourceUrl:row.source_url||'',
      status:['documented','local','unverified'].includes(row.status)?row.status:'documented'
    };
  }
  function mapPerson(row,l){
    return {
      id:String(row.id||''),
      title:localized(row,'name',l),
      role:localized(row,'role',l),
      body:localized(row,'biography',l),
      source:row.source_text||'',
      sourceUrl:row.source_url||''
    };
  }
  function applyCached(){
    const l=lang();
    const landmarks=documentData.landmarks.filter(x=>x.gallery_only!==true).map(x=>mapPlace(x,l)).filter(x=>x.title&&x.body);
    const history=documentData.historyEvents.map(x=>mapHistory(x,l)).filter(x=>x.title&&x.body);
    const links=documentData.communityLinks.filter(x=>x.id!=='community-main').map(x=>({id:x.id,cloudId:x.id,name:localized(x,'label',l),url:x.url})).filter(x=>x.name&&safeUrl(x.url));
    const people=documentData.historicalFigures.map(x=>mapPerson(x,l)).filter(x=>x.title&&x.body);
    window.HubaishRuntime?.applyCloudData?.({landmarks,history,links});
    window.HubaishFeatures?.setCloudPeople?.(people);
    const mainLink=documentData.communityLinks.find(x=>x.id==='community-main');
    window.HubaishFeatures?.setCommunityUrl?.(mainLink&&safeUrl(mainLink.url)?mainLink.url:'');
    window.HubaishFeatures?.renderSmartItineraries?.();
    window.HubaishFeatures?.renderSmartCompare?.();
    window.HubaishGallery?.render?.();
  }
  function districtUpdates(name,l){
    return documentData.subDistrictUpdates.filter(x=>String(x.district_name_ar||'').trim()===String(name||'').trim()).map(x=>({
      place:localized(x,'place_name',l),
      description:localized(x,'description',l),
      source:x.source_text||'',
      sourceUrl:safeUrl(x.source_url)?x.source_url:''
    })).filter(x=>x.place||x.description);
  }
  function districtProfile(name,l){
    const row=documentData.subDistricts.find(x=>String(x.district_name_ar||'').trim()===String(name||'').trim());
    if(!row)return null;
    return {name:localized(row,'title',l),description:localized(row,'body',l)};
  }
  async function sync(silent,forceFresh=false){
    if(syncing||!navigator.onLine)return false;
    syncing=true;
    try{
      const next=await publicFetch(forceFresh);
      const changed=JSON.stringify(next)!==JSON.stringify(documentData);
      documentData=next;
      saveCache();
      applyCached();
      window.HubaishRuntime?.renderAll?.();
      if(changed&&!silent)toast('تم تحديث محتوى الموسوعة من GitHub.');
      status(liveFeedStale?'يعرض التطبيق آخر نسخة محفوظة؛ يجري التحقق من التحديثات.':'محتوى GitHub محدث · '+new Date().toLocaleTimeString('ar'),liveFeedStale);
      return true;
    }catch(error){
      applyCached();
      const hasCache=!!(documentData.updatedAt||Object.values(TABLES).some(key=>documentData[key].length));
      status(hasCache?'تعذر الاتصال الآن. يعرض التطبيق آخر نسخة محفوظة.':'لا توجد بيانات سحابية جديدة. يعمل المحتوى الأساسي محلياً.',!!hasCache);
      if(!silent&&!hasCache)toast('تعذر تحميل ملف المحتوى المباشر. بقيت البيانات الأساسية متاحة.');
      return false;
    }finally{syncing=false}
  }
  function isAdmin(){return !!workerToken&&!!workerUser?.username}
  function announceAdminSession(){window.dispatchEvent(new CustomEvent('hubaish:admin-session-changed',{detail:{isAdmin:isAdmin()}}))}
  function workerRequest(path,options={}){
    workerUrl=DEFAULT_WORKER_URL;
    return fetchWithTimeout(workerUrl+path,{...options,headers:{...(options.headers||{}),...(workerToken?{Authorization:'Bearer '+workerToken}:{})},cache:'no-store'},15000);
  }
  async function readWorkerJson(response,fallback){
    const raw=await response.text();let result={};try{result=raw?JSON.parse(raw):{}}catch{throw new Error('أعاد الخادم استجابة غير صالحة.')}
    if(!response.ok)throw new Error(result.error||fallback||('تعذر تنفيذ الطلب (HTTP '+response.status+').'));
    return result;
  }
  let workerHealthPromise=null;
  async function pingWorker(){
    const badge=$('workerHealthStatus');if(!badge)return null;
    const paint=(message,error)=>{badge.textContent=message;badge.classList.toggle('cloud-error',!!error);badge.classList.toggle('cloud-ok',!error);badge.classList.toggle('cloud-offline',!!error)};
    if(!navigator.onLine){paint('لا يوجد اتصال بالإنترنت',true);return null}
    if(workerHealthPromise)return workerHealthPromise;
    paint('يجري فحص اتصال السحابة...',false);
    workerHealthPromise=(async()=>{
      try{
        const response=await fetchWithTimeout(DEFAULT_WORKER_URL+'/api/status',{headers:{Accept:'application/json'},cache:'no-store'},7000);
        const result=await readWorkerJson(response,'تعذر الوصول إلى Cloudflare Worker.');
        if(result.ok!==true||result.status!=='connected')throw new Error('لم يؤكد الخادم حالة الاتصال.');
        paint('متصل بسحابة دليل حبيش',false);badge.removeAttribute('title');return result;
      }catch(error){paint('تعذر الاتصال بسحابة دليل حبيش',true);badge.title=String(error?.message||'').slice(0,180);return null}
      finally{workerHealthPromise=null}
    })();
    return workerHealthPromise;
  }
  async function refreshAdminConnection(){const health=await pingWorker();if(!health)return null;return refreshSetupStatus()}
  async function refreshSetupStatus(){
    try{
      const response=await fetchWithTimeout(DEFAULT_WORKER_URL+'/setup/status',{headers:{Accept:'application/json'},cache:'no-store'},10000);
      const result=await readWorkerJson(response,'تعذر فحص حالة تأسيس المشرفين.');
      if(typeof result.setupRequired!=='boolean')throw new Error('استجابة حالة التأسيس غير مكتملة.');
      setupState={checked:true,setupRequired:result.setupRequired,bootstrapKeyConfigured:result.bootstrapKeyConfigured===true,error:''};
      adminStatus();
      if(result.setupRequired&&result.bootstrapKeyConfigured){
        status('لم يُنشأ مشرف بعد. أكمل تأسيس حساب المشرف الأول.',false);
      }else if(result.setupRequired&&!result.bootstrapKeyConfigured){
        status('لا يوجد مشرف. أضف BOOTSTRAP_KEY إلى أسرار Worker أولاً.',true);
      }else if(!result.setupRequired&&result.bootstrapKeyConfigured){
        status('احذف BOOTSTRAP_KEY من أسرار Cloudflare الآن.',true);
      }else if(!workerToken){
        status('السحابة متصلة وجاهزة للدخول.',false);
      }
      return result;
    }catch(error){
      setupState={checked:true,setupRequired:false,bootstrapKeyConfigured:false,error:'offline'};
      adminStatus();
      status('وضع العمل المحلي دون اتصال بالسحابة. يمكنك قراءة المحتوى المحفوظ؛ تحقق من الشبكة ثم أعد المحاولة.',false);
      return null;
    }
  }
  async function firstAdminSetup(event){
    event.preventDefault();
    const form=$('workerSetupForm'),submit=form?.querySelector('button[type="submit"]');
    const bootstrapKey=String($('workerBootstrapKey')?.value||'');
    const username=String($('workerSetupUsername')?.value||'').trim();
    const password=String($('workerSetupPassword')?.value||'');
    if(!bootstrapKey||!username||password.length<12){
      status('أدخل مفتاح التأسيس واسم المستخدم وكلمة مرور من 12 حرفاً على الأقل.',true);return;
    }
    if(submit){submit.disabled=true;submit.dataset.originalText=submit.textContent;submit.textContent='جارٍ إنشاء المشرف...'}
    status('جارٍ إنشاء أول حساب مشرف داخل Cloudflare KV...',false);
    try{
      const response=await fetchWithTimeout(DEFAULT_WORKER_URL+'/setup',{
        method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
        body:JSON.stringify({bootstrapKey,username,password,displayName:username}),cache:'no-store'
      },20000);
      const result=await readWorkerJson(response,'تعذر إنشاء حساب المشرف الأول.');
      if($('workerBootstrapKey'))$('workerBootstrapKey').value='';
      setupState={checked:true,setupRequired:false,bootstrapKeyConfigured:true,error:''};
      adminStatus();
      await finishWorkerLogin(username,password,false);
      if($('workerSetupPassword'))$('workerSetupPassword').value='';
      if($('workerSetupUsername'))$('workerSetupUsername').value='';
      status('تم إنشاء المشرف وتسجيل الدخول. احذف BOOTSTRAP_KEY من أسرار Cloudflare Worker فوراً.',true);
      toast(result.message||'تم إنشاء حساب المشرف الأول.');
    }catch(error){
      status(error?.name==='AbortError'?'انتهت مهلة الاتصال بخادم الإدارة أثناء التأسيس. تحقق من إعداد Worker وحاول مجدداً.':error.message||'تعذر إكمال تأسيس المشرف الأول.',true);
      toast('لم يكتمل تأسيس حساب المشرف. راجع إعدادات Worker.');
    }finally{
      if(submit){submit.disabled=false;submit.textContent=submit.dataset.originalText||'إنشاء المشرف الأول';delete submit.dataset.originalText}
    }
  }
  async function finishWorkerLogin(username,password,remember){
    const response=await fetchWithTimeout(DEFAULT_WORKER_URL+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify({username:String(username||'').trim(),password,remember:!!remember}),cache:'no-store'},15000);
    const result=await readWorkerJson(response,'اسم المستخدم أو كلمة المرور غير صحيحة.');
    if(!result.token||!result.user?.username)throw new Error('لم يرسل خادم الإدارة بيانات جلسة صالحة.');
    workerUrl=DEFAULT_WORKER_URL;workerToken=result.token;workerUser=result.user;
    const store=remember?localStorage:sessionStorage,other=remember?sessionStorage:localStorage;
    store.setItem('hubaish_worker_session',workerToken);store.setItem('hubaish_worker_user',JSON.stringify(workerUser));other.removeItem('hubaish_worker_session');other.removeItem('hubaish_worker_user');
    const verified=await readWorkerJson(await workerRequest('/auth/me'),'تعذر تأكيد جلسة المشرف.');
    if(!verified.user?.username)throw new Error('جلسة المصادقة غير مكتملة.');
    workerUser=verified.user;store.setItem('hubaish_worker_user',JSON.stringify(workerUser));
    adminStatus();
    try{documentData=await publicFetch();saveCache();applyCached()}catch{applyCached()}
    renderAdminList();
    if(workerUser.role==='super_admin'){
      try{await loadWorkerAdminData()}
      catch(error){
        const networkFailure=error?.name==='AbortError'||/failed to fetch|networkerror|load failed|fetch failed/i.test(String(error?.message||''));
        status(networkFailure
          ?'وضع العمل المحلي دون اتصال بالسحابة. تم التحقق من دخولك، لكن تعذر تحميل أدوات المشرف. تحقق من الشبكة ثم حدّث اللوحة.'
          :'تم الدخول، لكن تعذر تحميل إدارة الحسابات. '+String(error?.message||'حاول التحديث مرة أخرى.'),
          !networkFailure);
      }
    }
    if(workerUser.role==='super_admin'){
      await loadCommunitySubmissions();
      await loadDirectRequests();
      await loadVisitorMedia();
      await loadPublishedVisitorMedia();
      await loadCommunityReports();
      await loadAutoPublished();
      await loadGoldPartnerRequests();
    }
    adminStatus();announceAdminSession();status('تم تسجيل الدخول والتحقق من الصلاحيات.',false);toast('مرحباً '+(workerUser.displayName||workerUser.username));
  }
  async function workerLogin(event){
    event.preventDefault();workerUrl=DEFAULT_WORKER_URL;
    const submit=$('workerLoginForm')?.querySelector('button[type="submit"]');
    const username=String($('workerUsername')?.value||'').trim(),password=String($('workerPassword')?.value||'');
    if(!username||!password){status('أدخل اسم المستخدم وكلمة المرور.',true);return}
    if(submit){submit.disabled=true;submit.dataset.originalText=submit.textContent;submit.textContent='جارٍ التحقق...'}
    status('جارٍ التحقق من حساب المشرف...',false);
    try{await finishWorkerLogin(username,password,!!$('workerRemember')?.checked);if($('workerPassword'))$('workerPassword').value=''}catch(error){
      workerToken='';workerUser=null;['hubaish_worker_session','hubaish_worker_user'].forEach(key=>{localStorage.removeItem(key);sessionStorage.removeItem(key)});
      adminStatus();announceAdminSession();
      const networkFailure=error?.name==='AbortError'||/failed to fetch|networkerror|load failed|fetch failed/i.test(String(error?.message||''));
      status(networkFailure?'وضع العمل المحلي دون اتصال بالسحابة. تحقق من اتصال الشبكة ثم حاول الدخول مجدداً.':error.message||'تعذر تسجيل الدخول. حاول مرة أخرى.',!networkFailure);
    }finally{if(submit){submit.disabled=false;submit.textContent=submit.dataset.originalText||'دخول آمن';delete submit.dataset.originalText}}
  }
  async function restoreWorkerSession(){
    if(!workerToken){adminStatus();announceAdminSession();return}
    try{const verified=await readWorkerJson(await workerRequest('/auth/me'),'انتهت صلاحية الجلسة.');workerUser=verified.user;if(workerUser.role==='super_admin'){await loadWorkerAdminData();await loadCommunitySubmissions();await loadDirectRequests();await loadVisitorMedia();await loadPublishedVisitorMedia();await loadCommunityReports();await loadAutoPublished();await loadGoldPartnerRequests()}adminStatus();announceAdminSession()}catch{signOut()}
  }
  function signOut(){
    workerToken='';workerUser=null;['hubaish_worker_session','hubaish_worker_user'].forEach(key=>{localStorage.removeItem(key);sessionStorage.removeItem(key)});
    adminStatus();announceAdminSession();status('تم تسجيل الخروج ومسح جلسة المشرف من هذا الجهاز.',false);renderAdminList();
  }
  async function submitCommunitySubmission(payload){
    const url=DEFAULT_WORKER_URL+'/public/community-submissions';
    const request={method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload),cache:'no-store'};
    if(window.HubaishApi?.fetchJSON)return window.HubaishApi.fetchJSON(url,request,20000);
    const response=await fetchWithTimeout(url,request,20000);
    return readWorkerJson(response,'تعذر إرسال الطلب إلى قائمة المراجعة.');
  }
  async function uploadVisitorMediaToR2(file,payload,mediaType,onProgress=()=>{}){
    if(!(file instanceof Blob)||!['image/jpeg','image/png','image/webp','video/mp4','video/webm'].includes(String(file.type||'')))throw new Error('نوع ملف الوسائط غير مدعوم.');
    const maximum=mediaType==='video'?20*1024*1024:10*1024*1024;
    if(file.size<=0||file.size>maximum)throw new Error(mediaType==='video'?'الفيديو يجب ألا يتجاوز 20 ميغابايت.':'الصورة يجب ألا تتجاوز 10 ميغابايت.');
    if(payload?.publishConsent!==true)throw new Error('يجب تأكيد موافقة النشر قبل إرسال الملف.');
    const form=new FormData();
    for(const key of ['name','title','landmarkName','location','body','source','photographer','license','website']){
      form.append(key,String(payload?.[key]??''));
    }
    form.append('mediaType',mediaType);
    form.append('publishConsent','true');
    form.append('attachment',file,file.name||('hubaish-'+mediaType));
    const result=await new Promise((resolve,reject)=>{
      const xhr=new XMLHttpRequest();xhr.open('POST',DEFAULT_WORKER_URL+'/public/photo-submissions',true);xhr.timeout=120000;
      xhr.setRequestHeader('Accept','application/json');
      if(workerToken)xhr.setRequestHeader('Authorization','Bearer '+workerToken);
      xhr.upload.addEventListener('progress',event=>{
        const percent=event.lengthComputable?Math.min(100,Math.round(event.loaded/event.total*100)):0;
        onProgress({percent,message:event.lengthComputable?'رفع الملف إلى مخزن الوسائط '+percent+'%':'جارٍ رفع الملف إلى مخزن الوسائط…'});
      });
      xhr.addEventListener('load',()=>{
        let body={};try{body=JSON.parse(xhr.responseText||'{}')}catch{}
        if(xhr.status>=200&&xhr.status<300&&body.ok===true)resolve(body);
        else reject(new Error(body.error||('تعذر حفظ الوسائط (HTTP '+xhr.status+').')));
      });
      xhr.addEventListener('error',()=>reject(new Error('انقطع الاتصال أثناء رفع الوسائط.')));
      xhr.addEventListener('timeout',()=>reject(new Error('انتهت مهلة رفع الوسائط.')));
      xhr.addEventListener('abort',()=>reject(new Error('أُوقف رفع الوسائط.')));
      xhr.send(form);
    });
    return result;
  }
  async function uploadVisitorFileToImageKit(file,payload,mediaType,onProgress=()=>{}){
    const authResponse=await workerRequest('/public/photo-submissions/upload-auth',{
      method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
      body:JSON.stringify({mediaType,fileName:file.name||'hubaish-'+mediaType,mimeType:file.type,size:file.size})
    });
    let authBody={};try{authBody=await authResponse.json()}catch{}
    if(!authResponse.ok){
      if(authBody.code==='IMAGEKIT_SETUP_REQUIRED')return null;
      throw new Error(authBody.error||'تعذر تجهيز الرفع الآمن.');
    }
    const upload=await new Promise((resolve,reject)=>{
      const form=new FormData();
      form.append('file',file,file.name||authBody.fileName||'hubaish-media');
      form.append('fileName',authBody.fileName||file.name||'hubaish-media');
      form.append('publicKey',authBody.publicKey);
      form.append('token',authBody.token);
      form.append('expire',String(authBody.expire));
      form.append('signature',authBody.signature);
      form.append('folder',authBody.folder);
      form.append('isPrivateFile','true');
      form.append('useUniqueFileName','true');
      form.append('tags','hubaish,pending-review');
      const xhr=new XMLHttpRequest();xhr.open('POST',authBody.uploadUrl,true);xhr.timeout=120000;
      xhr.setRequestHeader('Accept','application/json');
      xhr.upload.addEventListener('progress',event=>{
        const percent=event.lengthComputable?Math.min(100,Math.round(event.loaded/event.total*100)):0;
        onProgress({percent,message:event.lengthComputable?'رفع الملف إلى المخزن الخاص '+percent+'%':'جارٍ رفع الملف إلى المخزن الخاص…'});
      });
      xhr.addEventListener('load',()=>{
        let result={};try{result=JSON.parse(xhr.responseText||'{}')}catch{}
        if(xhr.status>=200&&xhr.status<300&&result.fileId&&result.filePath)resolve(result);
        else reject(new Error(result.message||result.help||('تعذر رفع الملف إلى ImageKit (HTTP '+xhr.status+').')));
      });
      xhr.addEventListener('error',()=>reject(new Error('انقطع الاتصال أثناء رفع الملف إلى المخزن الخاص.')));
      xhr.addEventListener('timeout',()=>reject(new Error('انتهت مهلة رفع الملف إلى المخزن الخاص.')));
      xhr.addEventListener('abort',()=>reject(new Error('أُوقف رفع الملف.')));
      xhr.send(form);
    });
    const submission={
      ...payload,mediaType,submissionId:authBody.submissionId,uploadToken:authBody.token,
      imageKitAttachment:{fileId:upload.fileId},publishConsent:true
    };
    const response=await workerRequest('/public/photo-submissions',{
      method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},
      body:JSON.stringify(submission)
    });
    return readWorkerJson(response,'تعذر ربط الملف بطابور المراجعة.');
  }
  async function submitVisitorMedia(payload){
    if(payload?.attachment?.dataUrl&&['image/jpeg','image/png','image/webp'].includes(String(payload.attachment.mimeType||''))){
      const blob=dataUrlToBlob(payload.attachment.dataUrl);
      const file=new File([blob],payload.attachment.name||'hubaish-photo.webp',{type:payload.attachment.mimeType});
      return uploadVisitorMediaToR2(file,payload,'photo');
    }
    const url=DEFAULT_WORKER_URL+'/public/photo-submissions';
    const request={method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload),cache:'no-store'};
    if(window.HubaishApi?.fetchJSON)return window.HubaishApi.fetchJSON(url,request,45000);
    const response=await fetchWithTimeout(url,request,45000);
    return readWorkerJson(response,'تعذر إرسال الوسائط إلى قائمة مراجعة المشرفين.');
  }
  async function submitVisitorVideo(file,payload,onProgress=()=>{}){
    if(!(file instanceof Blob)||!['video/mp4','video/webm'].includes(file.type))throw new Error('اختر فيديو MP4 أو WebM.');
    return uploadVisitorMediaToR2(file,payload,'video',onProgress);
  }
  async function getPublishedCommunitySubmissions(){
    const url=DEFAULT_WORKER_URL+'/public/community-submissions';
    const result=window.HubaishApi?.fetchJSON
      ? await window.HubaishApi.fetchJSON(url,{headers:{Accept:'application/json'},cache:'no-store'},12000)
      : await readWorkerJson(await fetchWithTimeout(url,{headers:{Accept:'application/json'},cache:'no-store'},12000),'تعذر تحميل المساهمات المعتمدة.');
    return Array.isArray(result.submissions)?result.submissions.map(item=>({...item,attachmentUrl:item.attachmentUrl?(DEFAULT_WORKER_URL+item.attachmentUrl):'',ownerName:item.ownerName||''})):[];
  }
  async function loadCommunitySubmissions(){
    if(!isAdmin()||workerUser?.role!=='super_admin')return;
    const root=$('communitySubmissionList');if(!root)return;
    const statusNode=$('communitySubmissionStatus');if(statusNode)statusNode.textContent='جارٍ تحميل الطلبات...';
    try{
      const result=await readWorkerJson(await workerRequest('/review/community-submissions'),'تعذر تحميل طلبات المجتمع.');
      root.replaceChildren();
      for(const item of result.submissions||[]){
        const row=document.createElement('article');row.className='cloud-admin-row';
        const body=document.createElement('div'),heading=document.createElement('strong'),meta=document.createElement('p'),details=document.createElement('p'),source=document.createElement('p'),actions=document.createElement('div');
        heading.textContent=item.title+' · '+({author:'كتاب/بحث',family:'سيرة/أسرة',archive:'وثيقة/مخطوط',marketplace:'إعلان تجاري',landmark:'معلم',figure:'شخصية',photo:'صورة',initiative:'مبادرة',service:'خدمة محلية',lost_found:'بلاغ مفقودات',job:'وظيفة شاغرة',candidate:'باحث عن عمل'}[item.type]||item.type);
        meta.className='small muted';meta.textContent=(item.name||'')+' · '+(item.submittedAt||'')+(item.contact?' · تواصل خاص: '+item.contact:'');
        details.className='small';details.textContent=String(item.body||'').slice(0,1400)+(item.location?' · الموقع: '+item.location:'')+(item.ownerName?' · صاحب الوثيقة/المحقق: '+item.ownerName:'')+(item.marketCategory?' · التصنيف: '+({shop:'متجر',artisan:'حرفي',service:'خدمة',weekly_market:'سوق أسبوعي',sale:'معروض للبيع',wanted:'مطلوب'}[item.marketCategory]||item.marketCategory):'')+(item.serviceCategory?' · نوع الخدمة: '+({health:'الصحة',education:'التعليم',food:'الطعام',shopping:'التسوق',maintenance:'الصيانة',transport:'النقل',agriculture_water:'الزراعة والمياه',finance:'المال',public_services:'الخدمات العامة'}[item.serviceCategory]||'غير مصنف'):'')+(item.evidenceTier?' · درجة الدليل: '+({official_data:'بيانات رسمية',historical_ref:'مرجع تاريخي',dated_project:'مشروع مؤرخ',public_map:'خريطة عامة',unverified:'غير متحقق'}[item.evidenceTier]||'غير معروفة'):'')+(item.lostFoundKind?' · نوع البلاغ: '+({identity_document:'بطاقة أو وثيقة',phone:'جوال',keys:'مفاتيح',personal_item:'غرض شخصي',other:'أخرى'}[item.lostFoundKind]||item.lostFoundKind):'')+(item.jobRegion?' · منطقة الوظيفة: '+({hubaish_ibb:'حبيش وإب',sanaa_other:'صنعاء وبقية المحافظات',saudi:'السعودية',gulf:'قطر ودول الخليج',remote:'عن بُعد'}[item.jobRegion]||'غير محددة'):'')+(item.jobCategory?' · المجال: '+({construction:'المقاولات والبناء',hospitality:'المطاعم والمقاهي',sales:'التجارة والمبيعات',transport:'القيادة والنقل',education_health:'التعليم والصحة',technology:'التقنية',trades:'الحرف والمهن'}[item.jobCategory]||'غير محدد'):'')+(item.lostFoundStatus?' · الحالة: '+(item.lostFoundStatus==='lost'?'مفقود':'تم العثور عليه'):'');
        source.className='small muted';source.textContent=(item.source||'لم يرفق مصدر')+(item.serviceUrl?' · رابط الخدمة: '+item.serviceUrl:'');
        body.append(heading,meta,details,source);actions.className='cloud-row-actions';
        if(item.attachment){
          const file=document.createElement('button');file.type='button';file.className='btn-sm';file.textContent='فتح المرفق · '+item.attachment.name;
          file.addEventListener('click',async()=>{
            file.disabled=true;try{const response=await workerRequest('/review/community-submissions/attachment?id='+encodeURIComponent(item.id));if(!response.ok)throw new Error('تعذر جلب المرفق.');const blob=await response.blob(),url=URL.createObjectURL(blob);window.open(url,'_blank','noopener,noreferrer');setTimeout(()=>URL.revokeObjectURL(url),60000)}catch(error){toast(error.message)}finally{file.disabled=false}
          });actions.append(file);
        }
        for(const [action,label] of [['approve','اعتماد ونشر'],['reject','رفض وحذف']]){
          const button=document.createElement('button');button.type='button';button.className=action==='approve'?'btn-primary':'btn-sm mini-danger';button.textContent=label;
          button.addEventListener('click',async()=>{
            if(action==='reject'&&!window.confirm('رفض الطلب وحذف ملفه من قائمة المراجعة؟'))return;
            button.disabled=true;
            try{await readWorkerJson(await workerRequest('/review/community-submissions',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,action})}),'تعذر تحديث الطلب.');window.HubaishApi?.invalidate(DEFAULT_WORKER_URL+'/public/community-submissions');toast(action==='approve'?'تم اعتماد الطلب ونشره.':'تم رفض الطلب.');await loadCommunitySubmissions()}
            catch(error){button.disabled=false;toast(error.message)}
          });actions.append(button);
        }
        row.append(body,actions);root.append(row);
      }
      if(!(result.submissions||[]).length){const empty=document.createElement('p');empty.className='empty-state';empty.textContent='لا توجد طلبات معلقة.';root.append(empty)}
      if(statusNode)statusNode.textContent=(result.listDegraded?'فهرس KV غير جاهز مؤقتاً · ':'')+'طلبات معلقة: '+(result.submissions||[]).length;
    }catch(error){if(statusNode)statusNode.textContent=error.message}
  }
  async function loadDirectRequests(){
    if(!isAdmin()||workerUser?.role!=='super_admin')return;
    const root=$('directRequestReviewList'),status=$('directRequestsStatus');
    if(!root)return;
    if(status)status.textContent='جارٍ تحميل طلبات الزبائن والمغتربين...';
    try{
      const payload=await readWorkerJson(await workerRequest('/admin/direct-requests'),'تعذر تحميل الطلبات المباشرة.');
      root.replaceChildren();
      for(const request of payload.requests||[]){
        const row=document.createElement('article');row.className='cloud-admin-row';
        const body=document.createElement('div'),heading=document.createElement('strong'),meta=document.createElement('p'),contact=document.createElement('p'),actions=document.createElement('div');
        heading.textContent=request.title||'طلب مباشر';
        meta.className='small muted';
        const pinned=!!request.pinned&&Date.parse(request.pinnedUntil||'')>Date.now();
        meta.textContent=(request.district||'')+' · '+(request.ownerName||'')+' · '+(pinned?'مثبّت حتى '+request.pinnedUntil:'غير مثبّت');
        contact.className='small';
        const digits=String(request.whatsapp||'').replace(/\D/g,'').slice(0,15);
        if(/^\d{8,15}$/.test(digits)){
          const link=document.createElement('a');link.href='https://wa.me/'+digits;link.target='_blank';link.rel='noopener noreferrer';link.textContent='تواصل واتساب مع صاحب الطلب';contact.append(link);
        }else contact.textContent='لا توجد وسيلة تواصل صالحة';
        actions.className='cloud-row-actions';
        const pin=document.createElement('button');pin.type='button';pin.className='btn-secondary';pin.textContent=pinned?'إلغاء التثبيت':'تثبيت 24 ساعة';
        pin.addEventListener('click',async()=>{
          pin.disabled=true;
          try{
            await readWorkerJson(await workerRequest('/admin/direct-requests',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:request.id,action:pinned?'unpin':'pin'})}),'تعذر تحديث تثبيت الطلب.');
            await loadDirectRequests();
          }catch(error){pin.disabled=false;toast(error.message)}
        });
        const remove=document.createElement('button');remove.type='button';remove.className='btn-sm mini-danger';remove.textContent='حذف الطلب';
        remove.addEventListener('click',async()=>{
          if(!window.confirm('حذف هذا الطلب نهائياً؟'))return;
          remove.disabled=true;
          try{
            await readWorkerJson(await workerRequest('/admin/direct-requests',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:request.id})}),'تعذر حذف الطلب.');
            await loadDirectRequests();
          }catch(error){remove.disabled=false;toast(error.message)}
        });
        actions.append(pin,remove);body.append(heading,meta,contact);row.append(body,actions);root.append(row);
      }
      if(!(payload.requests||[]).length)root.append(Object.assign(document.createElement('p'),{className:'empty-state',textContent:'لا توجد طلبات مباشرة منشورة حالياً.'}));
      if(status)status.textContent='طلبات مباشرة: '+(payload.requests||[]).length;
    }catch(error){if(status)status.textContent=error.message}
  }
  async function loadCommunityReports(){
    if(!isAdmin()||workerUser?.role!=='super_admin')return;
    const root=$('communityReportList'),status=$('communityReportsStatus');if(!root)return;
    if(status)status.textContent='جارٍ تحميل البلاغات...';
    try{
      const payload=await readWorkerJson(await workerRequest('/admin/community-reports'),'تعذر تحميل البلاغات.');
      root.replaceChildren();
      for(const report of payload.reports||[]){
        const row=document.createElement('article');row.className='cloud-admin-row';
        const body=document.createElement('div'),title=document.createElement('strong'),meta=document.createElement('p'),reason=document.createElement('p'),actions=document.createElement('div');
        title.textContent='بلاغ على '+(report.targetTypeLabel||({marketplace:'إعلان سوق',lost_found:'مفقودات',service:'خدمة',job:'وظيفة',candidate:'بطاقة مهنية',direct_request:'طلب مباشر',user:'مستخدم'}[report.targetType]||report.targetType));
        meta.className='small muted';meta.textContent=(report.createdAt||'')+' · '+(report.targetUserName?report.targetUserName+' · ':'')+report.targetId;
        reason.className='small';reason.textContent=report.reason||'بدون سبب';body.append(title,meta,reason);actions.className='cloud-row-actions';
        const close=document.createElement('button');close.type='button';close.className='btn-primary';close.textContent='إغلاق البلاغ';
        close.addEventListener('click',async()=>{close.disabled=true;try{await readWorkerJson(await workerRequest('/admin/community-reports',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:report.id,action:'review'})}),'تعذر إغلاق البلاغ.');await loadCommunityReports()}catch(error){close.disabled=false;toast(error.message)}});
        actions.append(close);row.append(body,actions);root.append(row);
      }
      if(!(payload.reports||[]).length)root.append(Object.assign(document.createElement('p'),{className:'empty-state',textContent:'لا توجد بلاغات مفتوحة.'}));
      if(status)status.textContent='بلاغات مفتوحة: '+(payload.reports||[]).length+(payload.listDegraded?' · الفهرس جزئي':'');
    }catch(error){if(status)status.textContent=error.message}
  }
  async function loadGoldPartnerRequests(){
    if(!isAdmin()||workerUser?.role!=='super_admin')return;
    const root=$('goldPartnerRequestList'),status=$('goldPartnerRequestStatus');
    if(!root)return;
    if(status)status.textContent='جارٍ تحميل طلبات الباقة الذهبية...';
    try{
      const payload=await readWorkerJson(await workerRequest('/admin/gold-partner/requests'),'تعذر تحميل طلبات الشراكة.');
      root.replaceChildren();
      for(const request of payload.requests||[]){
        const row=document.createElement('article');row.className='cloud-admin-row';row.dataset.status=String(request.status||'pending');
        const body=document.createElement('div'),heading=document.createElement('strong'),meta=document.createElement('p'),contact=document.createElement('p'),actions=document.createElement('div');
        heading.textContent=(request.storeName||'متجر دون اسم')+' · '+(request.traderName||'تاجر');
        meta.className='small muted';
        const statusLabels={pending:'بانتظار المراجعة',reviewing:'قيد المراجعة',accepted:'مقبول',rejected:'مرفوض'};
        meta.textContent=(request.district||'')+' · '+(request.createdAt||'')+' · '+(statusLabels[request.status]||'حالة غير معروفة');
        contact.className='small';
        const digits=String(request.whatsapp||'').replace(/\D/g,'').slice(0,15);
        if(/^\d{8,15}$/.test(digits)){
          const link=document.createElement('a');link.href='https://wa.me/'+digits;link.target='_blank';link.rel='noopener noreferrer';link.textContent='واتساب التاجر: +'+digits;contact.append(link);
        }else contact.textContent='رقم التواصل غير صالح';
        actions.className='cloud-row-actions';
        const statusSelect=document.createElement('select');statusSelect.className='input-field';statusSelect.setAttribute('aria-label','حالة طلب الشراكة');
        for(const [value,label] of [['reviewing','قيد المراجعة'],['accepted','مقبول'],['rejected','مرفوض']]){
          const option=document.createElement('option');option.value=value;option.textContent=label;statusSelect.append(option);
        }
        statusSelect.value=['reviewing','accepted','rejected'].includes(request.status)?request.status:'reviewing';
        const update=document.createElement('button');update.type='button';update.className='btn-primary';update.textContent='حفظ الحالة';
        update.addEventListener('click',async()=>{
          update.disabled=true;
          try{
            await readWorkerJson(await workerRequest('/admin/gold-partner/requests',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:request.id,status:statusSelect.value})}),'تعذر تحديث حالة طلب الشراكة.');
            toast('تم تحديث حالة طلب الشراكة.');
            await loadGoldPartnerRequests();
          }catch(error){update.disabled=false;toast(error.message)}
        });
        actions.append(statusSelect,update);body.append(heading,meta,contact);row.append(body,actions);root.append(row);
      }
      if(!(payload.requests||[]).length)root.append(Object.assign(document.createElement('p'),{className:'empty-state',textContent:'لا توجد طلبات باقة ذهبية.'}));
      if(status)status.textContent='طلبات الشراكة: '+(payload.requests||[]).length+(payload.listDegraded?' · القائمة جزئية':'');
    }catch(error){if(status)status.textContent=error.message}
  }
  async function loadAutoPublished(){
    if(!isAdmin()||workerUser?.role!=='super_admin')return;
    const root=$('communityAutoPublishedList'),status=$('communityAutoPublishedStatus');if(!root)return;
    if(status)status.textContent='جارٍ تحميل الإعلانات...';
    try{
      const payload=await readWorkerJson(await workerRequest('/admin/community-published'),'تعذر تحميل الإعلانات المنشورة.');
      root.replaceChildren();
      for(const item of payload.submissions||[]){
        const row=document.createElement('article');row.className='cloud-admin-row';
        const body=document.createElement('div'),title=document.createElement('strong'),meta=document.createElement('p'),details=document.createElement('p'),actions=document.createElement('div');
        title.textContent=item.title||item.name||'إعلان من المجتمع';
        meta.className='small muted';meta.textContent=(item.name||'')+' · '+({marketplace:'سوق',lost_found:'مفقودات'}[item.type]||item.type)+' · '+(item.createdAt||'');
        details.className='small';details.textContent=(item.location||'')+' · '+String(item.body||'').slice(0,400)+(item.verified?' · موثّق ✓':' · غير موثّق');
        body.append(title,meta,details);actions.className='cloud-row-actions';
        if(!item.verified){
          const verify=document.createElement('button');verify.type='button';verify.className='btn-primary';verify.textContent='توثيق ✓';
          verify.addEventListener('click',async()=>{verify.disabled=true;try{await readWorkerJson(await workerRequest('/admin/community-published',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,action:'verify'})}),'تعذر توثيق الإعلان.');toast('تم توثيق الإعلان.');await loadAutoPublished()}catch(error){verify.disabled=false;toast(error.message)}});
          actions.append(verify);
        }
        const remove=document.createElement('button');remove.type='button';remove.className='btn-sm mini-danger';remove.textContent='حذف الإعلان';
        remove.addEventListener('click',async()=>{if(!window.confirm('حذف الإعلان المنشور نهائياً؟'))return;remove.disabled=true;try{await readWorkerJson(await workerRequest('/admin/community-published',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,action:'delete'})}),'تعذر حذف الإعلان.');toast('تم حذف الإعلان.');await loadAutoPublished()}catch(error){remove.disabled=false;toast(error.message)}});
        actions.append(remove);row.append(body,actions);root.append(row);
      }
      if(!(payload.submissions||[]).length)root.append(Object.assign(document.createElement('p'),{className:'empty-state',textContent:'لا توجد إعلانات منشورة تلقائياً حالياً.'}));
      if(status)status.textContent='إعلانات منشورة بعد الحماية: '+(payload.submissions||[]).length;
    }catch(error){if(status)status.textContent=error.message}
  }
  async function loadVisitorMedia(){
    if(!isAdmin()||workerUser?.role!=='super_admin')return;
    const root=$('cloudPhotoReviewList');if(!root)return;
    const statusNode=$('cloudPhotoReviewStatus');if(statusNode)statusNode.textContent='جارٍ تحميل الصور والفيديوهات...';
    try{
      const result=await readWorkerJson(await workerRequest('/review/photo-submissions'),'تعذر تحميل وسائط الزوار.');
      const items=Array.isArray(result.submissions)?result.submissions:[];
      root.querySelectorAll('[data-preview-blob]').forEach(node=>{node.pause?.();URL.revokeObjectURL(node.dataset.previewBlob)});
      const previewSources=await Promise.all(items.map(async item=>{
        const path=String(item.previewUrl||'');
        if(!path)return '';
        if(path.startsWith('/review/photo-submissions/media?')){
          try{
            const response=await workerRequest(path);
            if(!response.ok)return '';
            return URL.createObjectURL(await response.blob());
          }catch{return ''}
        }
        return /^https?:\/\//i.test(path)?path:DEFAULT_WORKER_URL+path;
      }));
      root.replaceChildren();
      for(const [item,itemIndex] of items.map((value,index)=>[value,index])){
        const row=document.createElement('article');row.className='cloud-admin-row visitor-media-review-row';
        const body=document.createElement('div'),heading=document.createElement('strong'),meta=document.createElement('p'),description=document.createElement('p'),actions=document.createElement('div');
        const video=item.mediaType==='video';heading.textContent=(video?'فيديو · ':'صورة · ')+String(item.title||'وسائط زائر');
        meta.className='small muted';meta.textContent='المعلم: '+(item.landmarkName||item.title||'')+' · العزلة: '+(item.location||'')+' · المصوّر: '+(item.photographer||'غير محدد')+' · مقدم الوسائط: '+(item.name||'')+' · الرخصة: '+(item.license||'CC BY 4.0')+' · '+(item.submittedAt||'');
        description.className='small';description.textContent=String(item.body||'')+(item.source?' · المصدر: '+item.source:'');
        body.append(heading,meta,description);
        const mediaUrl=previewSources[itemIndex]||'';
        if(mediaUrl){
          const preview=video?document.createElement('video'):document.createElement('img');
          preview.className='visitor-media-review-preview';
          if(video){preview.controls=true;preview.playsInline=true;preview.preload='metadata';preview.setAttribute('playsinline','')}
          else{preview.alt=item.title||'صورة زائر';preview.loading='lazy'}
          if(mediaUrl.startsWith('blob:'))preview.dataset.previewBlob=mediaUrl;
          preview.src=mediaUrl;body.append(preview);
        }
        actions.className='cloud-row-actions';
        for(const [action,label] of [['approve','اعتماد ونشر'],['reject','رفض']]){
          const button=document.createElement('button');button.type='button';button.className=action==='approve'?'btn-primary':'btn-sm mini-danger';button.textContent=label;
          button.addEventListener('click',async()=>{
            if(action==='reject'&&!await confirmBranded({title:'تأكيد رفض الوسائط',message:'هل تريد رفض هذا الملف وحذفه من قائمة المراجعة؟ لن يظهر للعامة.',confirmLabel:'تأكيد الرفض',cancelLabel:'إلغاء'}))return;
            button.disabled=true;
            try{
              await readWorkerJson(await workerRequest('/review/photo-submissions',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,action})}),'تعذر تحديث الوسائط.');
              toast(action==='approve'?'تم اعتماد الوسائط ونشرها في المعرض.':'تم رفض الوسائط.');
              await loadVisitorMedia();await loadPublishedVisitorMedia();window.HubaishRuntime?.renderAll?.();window.HubaishGallery?.render?.();
            }catch(error){button.disabled=false;toast(error.message)}
          });
          actions.append(button);
        }
        row.append(body,actions);root.append(row);
      }
      if(!items.length){const empty=document.createElement('p');empty.className='empty-state';empty.textContent=result.listDegraded?'فهرس الوسائط غير جاهز مؤقتاً. لم يتم حذف أي سجل. حاول التحديث لاحقاً.':'لا توجد صور أو فيديوهات معلقة للمراجعة.';root.append(empty)}
      if(statusNode)statusNode.textContent=(result.listDegraded?'القائمة متدهورة مؤقتاً · ':'')+'وسائط معلقة: '+items.length;
    }catch(error){if(statusNode)statusNode.textContent=error.message||'تعذر تحميل قائمة الوسائط.'}
  }
  async function loadPublishedVisitorMedia(){
    const panel=$('cloudPublishedMediaPanel');
    const allowed=isAdmin()&&workerUser?.role==='super_admin';
    if(panel)panel.classList.toggle('hidden',!allowed);
    if(!allowed)return;
    const root=$('cloudPublishedMediaList');if(!root)return;
    root.querySelectorAll('[data-preview-blob]').forEach(node=>{node.pause?.();URL.revokeObjectURL(node.dataset.previewBlob)});
    const statusNode=$('cloudPublishedMediaStatus');
    if(statusNode)statusNode.textContent='جارٍ تحميل الصور والفيديوهات المنشورة من D1...';
    root.replaceChildren();
    try{
      const result=await readWorkerJson(await workerRequest('/admin/gallery-media'),'تعذر تحميل الوسائط المنشورة.');
      const items=Array.isArray(result.items)?result.items:[];
      const previewUrls=await Promise.all(items.map(async item=>{
        const path=String(item.previewUrl||'');
        if(!path)return '';
        if(path.startsWith('/admin/gallery-media/media?')){
          try{
            const response=await workerRequest(path);
            if(!response.ok)return '';
            return URL.createObjectURL(await response.blob());
          }catch{return ''}
        }
        return /^https:\/\//i.test(path)?path:'';
      }));
      for(const [item,index] of items.map((value,index)=>[value,index])){
        const row=document.createElement('article');row.className='cloud-published-media-row';
        const previewUrl=previewUrls[index];
        if(previewUrl){
          const preview=item.mediaType==='video'?document.createElement('video'):document.createElement('img');
          preview.className='cloud-published-media-preview';
          if(item.mediaType==='video'){preview.controls=true;preview.playsInline=true;preview.preload='metadata';preview.setAttribute('playsinline','')}
          else{preview.alt=item.title||'صورة منشورة';preview.loading='lazy'}
          if(previewUrl.startsWith('blob:'))preview.dataset.previewBlob=previewUrl;
          preview.src=previewUrl;row.append(preview);
        }else{
          const missing=document.createElement('div');missing.className='cloud-published-media-preview';missing.setAttribute('role','img');missing.setAttribute('aria-label','تعذرت معاينة الملف');row.append(missing);
        }
        const copy=document.createElement('div');copy.className='cloud-published-media-copy';
        const heading=document.createElement('strong');heading.textContent=(item.mediaType==='video'?'فيديو · ':'صورة · ')+(item.title||'وسائط منشورة');
        const location=document.createElement('small');location.className='small muted';location.textContent='الموقع: '+(item.location||'غير موثق');
        const credit=document.createElement('small');credit.className='small muted';credit.textContent='المصوّر: '+(item.photographer||'غير موثق في المصدر');
        const date=document.createElement('small');date.className='small muted';date.textContent='تاريخ النشر: '+(item.reviewedAt||item.submittedAt||'غير مسجل');
        copy.append(heading,location,credit,date);
        const actions=document.createElement('div');actions.className='cloud-published-media-actions';
        const remove=document.createElement('button');remove.type='button';remove.className='btn-sm mini-danger';remove.textContent='حذف من المعرض';remove.setAttribute('aria-label','حذف '+(item.title||'الوسيط')+' من المعرض');
        remove.addEventListener('click',async()=>{
          const accepted=await confirmBranded({
            title:'حذف نهائي من المعرض',
            message:'هل أنت متأكد من حذف «'+String(item.title||'هذا الوسيط')+'» نهائياً من المعرض؟ سيُحذف ملف R2 عند وجوده، وتُسجّل علامة دائمة تمنع رجوعه من النسخ القديمة.',
            confirmLabel:'تأكيد الحذف',cancelLabel:'إلغاء'
          });
          if(!accepted)return;
          remove.disabled=true;
          try{
            await readWorkerJson(await workerRequest('/admin/gallery-media',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,galleryItemId:item.galleryItemId})}),'تعذر حذف الوسيط من المعرض.');
            if(previewUrl.startsWith('blob:'))URL.revokeObjectURL(previewUrl);
            toast('تم حذف الوسيط نهائياً من المعرض.');
            await loadPublishedVisitorMedia();window.HubaishGallery?.render?.();
          }catch(error){remove.disabled=false;toast(error.message)}
        });
        actions.append(remove);row.append(copy,actions);root.append(row);
      }
      if(!items.length){const empty=document.createElement('p');empty.className='empty-state';empty.textContent='لا توجد صور أو فيديوهات منشورة من طلبات الزوار.';root.append(empty)}
      if(statusNode)statusNode.textContent='الوسائط المنشورة: '+items.length+' · المصدر D1';
    }catch(error){if(statusNode)statusNode.textContent=error.message||'تعذر تحميل الوسائط المنشورة.'}
  }
  async function loadWorkerAdminData(){
    if(workerUser?.role!=='super_admin')return;
    const [usersResponse,auditResponse,settingsResponse,facilitiesResponse,reportsResponse]=await Promise.all([
      workerRequest('/admin/users'),workerRequest('/admin/audit'),workerRequest('/admin/app-settings'),
      workerRequest('/admin/facility-duty'),workerRequest('/admin/facility-duty/reports')
    ]);
    const [users,audit,settings,facilityData,reportData]=await Promise.all([
      readWorkerJson(usersResponse,'تعذر تحميل حسابات المشرفين.'),
      readWorkerJson(auditResponse,'تعذر تحميل سجل التدقيق.'),
      readWorkerJson(settingsResponse,'تعذر تحميل إعدادات الإدارة.'),
      readWorkerJson(facilitiesResponse,'تعذر تحميل المرافق.'),
      readWorkerJson(reportsResponse,'تعذر تحميل بلاغات المرافق.')
    ]);
    const adminWhatsapp=$('adminWhatsappNumber');
    if(adminWhatsapp)adminWhatsapp.value=settings.adminWhatsapp?'+'+String(settings.adminWhatsapp).replace(/\D/g,''):'';
    const whatsappStatus=$('adminWhatsappStatus');
    if(whatsappStatus)whatsappStatus.textContent=settings.adminWhatsapp?'الرقم الحالي: +'+String(settings.adminWhatsapp).replace(/\D/g,''):'لم يُحفظ رقم إداري بعد.';
    const facilityList=$('facilityDutyAdminList');
    if(facilityList){
      facilityList.replaceChildren();
      for(const facility of facilityData.facilities||[]){
        const row=document.createElement('div'),name=document.createElement('strong'),meta=document.createElement('span'),actions=document.createElement('div'),edit=document.createElement('button');
        row.className='cloud-admin-row';name.textContent=facility.name||facility.id;
        const category=facility.category==='pharmacy'?'صيدلية':'منشأة صحية';
        const status=({on_duty:'مناوب الآن',available:'متاح',closed:'مغلق',unknown:'غير مؤكدة'})[facility.dutyStatus]||'غير مؤكدة';
        const updated=facility.updatedAt?' · آخر تحديث '+new Date(facility.updatedAt).toLocaleString('ar-YE',{timeZone:'Asia/Aden',dateStyle:'short',timeStyle:'short'}):'';
        meta.textContent=category+' · '+(facility.location||'الموقع غير محدد')+' · '+status+(facility.phone?' · +'+facility.phone:' · بلا رقم')+(facility.pinConfigured?' · PIN مفعّل':' · PIN غير مفعّل')+updated;
        actions.className='cloud-row-actions';edit.className='btn-sm';edit.type='button';edit.dataset.facilityEdit=facility.id;edit.textContent='تعديل البيانات وPIN';
        actions.append(edit);row.append(name,meta,actions);facilityList.append(row);
      }
      if(!facilityData.facilities?.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='لا توجد منشآت مهيأة بعد.';facilityList.append(empty)}
    }
    const reportList=$('facilityDutyReportsList'),reportStatus=$('facilityDutyReportsStatus');
    if(reportStatus)reportStatus.textContent='بلاغات مفتوحة: '+(reportData.reports||[]).length;
    if(reportList){
      reportList.replaceChildren();
      for(const report of reportData.reports||[]){
        const row=document.createElement('div'),name=document.createElement('strong'),meta=document.createElement('span'),actions=document.createElement('div'),review=document.createElement('button');
        row.className='cloud-admin-row';name.textContent=report.facilityName||report.facilityId;
        meta.textContent=(report.reason||'')+(report.reportedPhone?' · الرقم المبلّغ عنه: '+report.reportedPhone:'')+' · '+(report.createdAt||'');
        actions.className='cloud-row-actions';review.className='btn-sm';review.type='button';review.dataset.facilityReportReview=report.id;review.textContent='تمت المراجعة';
        actions.append(review);row.append(name,meta,actions);reportList.append(row);
      }
      if(!reportData.reports?.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='لا توجد بلاغات مفتوحة.';reportList.append(empty)}
    }
    const list=$('cloudAdminUsersList');
    if(list){
      list.replaceChildren();
      for(const user of users.users||[]){
        const row=document.createElement('div'),name=document.createElement('strong'),meta=document.createElement('span'),actions=document.createElement('div'),role=document.createElement('select'),toggle=document.createElement('button'),password=document.createElement('button'),remove=document.createElement('button');
        row.className='cloud-admin-row';name.textContent=user.displayName||user.username;meta.textContent='@'+user.username+' · '+(user.disabled?'معطل':'نشط');actions.className='cloud-row-actions';
        role.className='input-field';role.dataset.userRole=user.username;role.setAttribute('aria-label','صلاحية '+user.username);
        for(const [value,label] of [['editor','محرر محتوى'],['super_admin','مشرف عام']]){const option=document.createElement('option');option.value=value;option.textContent=label;role.append(option)}
        role.value=user.role;
        toggle.className='btn-sm';toggle.type='button';toggle.dataset.userToggle=user.username;toggle.dataset.disabled=String(!user.disabled);toggle.textContent=user.disabled?'تفعيل':'تعطيل';
        password.className='btn-sm';password.type='button';password.dataset.userPassword=user.username;password.textContent='تغيير كلمة المرور';
        remove.className='btn-sm';remove.type='button';remove.dataset.userDelete=user.username;remove.textContent='حذف الحساب';
        actions.append(role,toggle,password,remove);row.append(name,meta,actions);list.append(row);
      }
      if(!users.users?.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='لا يوجد مشرفون.';list.append(empty)}
    }
    const log=$('cloudAuditList');
    if(log){
      log.replaceChildren();
      for(const event of audit.events||[]){
        const row=document.createElement('div'),name=document.createElement('strong'),meta=document.createElement('span');
        const changes=(event.changes||[]).map(item=>(item.action||'')+' · '+(item.title||item.id||'')).join('، ');
        row.className='cloud-admin-row';name.textContent=(event.actor||'')+(event.displayName?' · '+event.displayName:'');meta.textContent=(event.action||'')+' · '+(event.at||'')+(changes?' · '+changes:'');row.append(name,meta);log.append(row);
      }
      if(!audit.events?.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='لا توجد تعديلات مسجلة.';log.append(empty)}
    }
  }
  async function saveOfficialAdminWhatsapp(event){
    event.preventDefault();
    const input=$('adminWhatsappNumber'),status=$('adminWhatsappStatus');
    if(!input)return;
    const button=event.currentTarget.querySelector('button[type="submit"]');
    if(button){button.disabled=true;button.textContent='جارٍ الحفظ...'}
    try{
      const response=await workerRequest('/admin/app-settings',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({adminWhatsapp:input.value.trim()})});
      const result=await readWorkerJson(response,'تعذر حفظ رقم واتساب الإدارة.');
      input.value=result.adminWhatsapp?'+'+result.adminWhatsapp:'';
      if(status)status.textContent='تم حفظ رقم الإدارة الرسمي.';
      window.HubaishApi?.invalidate?.('/api/gold-partner/config');
      toast('تم تحديث رقم واتساب الإدارة.');
    }catch(error){if(status)status.textContent=error.message;toast(error.message)}
    finally{if(button){button.disabled=false;button.textContent='حفظ رقم واتساب الإدارة'}}
  }
  async function saveFacilityDutyAdmin(event){
    event.preventDefault();
    const status=$('facilityDutyAdminStatus'),form=$('facilityDutyAdminForm');
    const button=form?.querySelector('button[type="submit"]');
    if(button){button.disabled=true;button.textContent='جارٍ الحفظ...'}
    const body={
      facilityId:val('facilityDutyId'),facilityName:val('facilityDutyName'),
      facilityCategory:val('facilityDutyCategory'),facilityLocation:val('facilityDutyLocation'),
      phone:val('facilityDutyPhone'),dutyStatus:val('facilityDutyStatus'),pin:val('facilityDutyPin')
    };
    try{
      const response=await workerRequest('/admin/facility-duty',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      await readWorkerJson(response,'تعذر حفظ بيانات المنشأة.');
      form.reset();if(status)status.textContent='تم حفظ المنشأة وتعيين PIN.';
      await loadWorkerAdminData();toast('تم تحديث بيانات المنشأة.');
    }catch(error){if(status)status.textContent=error.message;toast(error.message)}
    finally{if(button){button.disabled=false;button.textContent='حفظ المنشأة وتعيين PIN'}}
  }
  async function handleFacilityDutyAdminAction(event){
    const edit=event.target.closest('[data-facility-edit]');
    if(edit){
      const list=$('facilityDutyAdminList');
      const response=await workerRequest('/admin/facility-duty');
      const result=await readWorkerJson(response,'تعذر قراءة المنشآت.');
      const item=(result.facilities||[]).find(row=>row.id===edit.dataset.facilityEdit);
      if(!item)return;
      put('facilityDutyId',item.id);put('facilityDutyName',item.name);
      put('facilityDutyCategory',item.category||'health');put('facilityDutyLocation',item.location||'');
      put('facilityDutyPhone',item.phone?'+'+item.phone:'');put('facilityDutyStatus',item.dutyStatus||'unknown');
      put('facilityDutyPin','');$('facilityDutyAdminStatus').textContent='اكتب PIN جديداً من 4 أرقام لحفظ البيانات أو تدوير الرمز.';
      $('facilityDutyAdminForm')?.scrollIntoView?.({behavior:'smooth',block:'center'});
      $('facilityDutyPin')?.focus();
      return;
    }
    const review=event.target.closest('[data-facility-report-review]');
    if(review){
      review.disabled=true;
      try{
        const response=await workerRequest('/admin/facility-duty/reports',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:review.dataset.facilityReportReview,action:'review'})});
        await readWorkerJson(response,'تعذر إغلاق البلاغ.');
        await loadWorkerAdminData();toast('تم إغلاق البلاغ بعد المراجعة.');
      }catch(error){review.disabled=false;toast(error.message)}
    }
  }
  async function createWorkerAdmin(event){
    event.preventDefault();
    try{const response=await workerRequest('/admin/users',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:$('newAdminUsername').value,displayName:$('newAdminDisplayName').value,password:$('newAdminPassword').value,role:$('newAdminRole').value})});await readWorkerJson(response,'تعذر إضافة المشرف.');$('cloudCreateAdminForm').reset();await loadWorkerAdminData();toast('تم إنشاء حساب المشرف.')}catch(error){toast(error.message)}
  }
  async function toggleWorkerAdmin(event){
    const button=event.target.closest('[data-user-toggle]');if(!button)return;
    try{const response=await workerRequest('/admin/users',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:button.dataset.userToggle,disabled:button.dataset.disabled==='true'})});await readWorkerJson(response,'تعذر تحديث الحساب.');await loadWorkerAdminData();toast('تم تحديث حالة الحساب.')}catch(error){toast(error.message)}
  }
  async function changeWorkerAdminRole(event){
    const select=event.target.closest('[data-user-role]');if(!select)return;
    try{const response=await workerRequest('/admin/users',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:select.dataset.userRole,role:select.value})});await readWorkerJson(response,'تعذر تغيير الصلاحية.');await loadWorkerAdminData();toast('تم تحديث صلاحية الحساب.')}catch(error){toast(error.message);await loadWorkerAdminData()}
  }
  async function resetWorkerAdminPassword(username){
    const password=window.prompt('أدخل كلمة مرور جديدة لا تقل عن 12 حرفاً لحساب '+username);if(password===null)return;if(password.length<12){toast('كلمة المرور يجب أن تكون 12 حرفاً على الأقل.');return}
    try{const response=await workerRequest('/admin/users/password',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username,password})});await readWorkerJson(response,'تعذر تغيير كلمة المرور.');toast('تم تغيير كلمة المرور.')}catch(error){toast(error.message)}
  }
  async function deleteWorkerAdmin(username){
    if(!window.confirm('هل تريد حذف حساب المشرف '+username+'؟ لا يمكن التراجع عن هذا الإجراء.'))return;
    try{const response=await workerRequest('/admin/users',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({username})});await readWorkerJson(response,'تعذر حذف الحساب.');await loadWorkerAdminData();toast('تم حذف حساب المشرف.')}catch(error){toast(error.message)}
  }
  async function handleAdminUserAction(event){
    const pass=event.target.closest('[data-user-password]');if(pass){await resetWorkerAdminPassword(pass.dataset.userPassword);return}
    const remove=event.target.closest('[data-user-delete]');if(remove)await deleteWorkerAdmin(remove.dataset.userDelete);
  }
  function allLocales(row,key){
    return {ar:row?.[key+'_ar']||'',en:row?.[key+'_en']||'',tr:row?.[key+'_tr']||'',fr:row?.[key+'_fr']||''};
  }
  function fromBasePlace(item){
    const result={id:item.id,category:item.cat||'fort',scope:item.scope||'hubaish_district',source_text:item.source||'',source_url:item.sourceUrl||'',source_title:item.sourceTitle||'',source_author:item.sourceAuthor||'',source_page:item.sourcePage||null,evidence_level:item.evidenceLevel||'',elevation:item.elevation||'',media_type:item.mediaType||'image',video_url:item.videoUrl||'',image_url:item.imageUrl||'',image_alt_ar:item.imageAlt||'',image_credit:item.imageCredit||'',image_source_url:item.imageSourceUrl||'',status:item.status||'documented'};
    for(const l of ['AR','EN','TR','FR']){
      const x=window.HubaishCatalog?.localizeItem?.(item,l)||item;
      const suffix=l.toLowerCase();
      result['title_'+suffix]=x.title||item.title;
      result['location_'+suffix]=x.loc||item.loc||'مديرية حبيش';
      result['description_'+suffix]=x.body||item.body;
      result['importance_'+suffix]=l==='AR'?(item.importance||''):'';
    }
    return result;
  }
  function fromBaseHistory(item){
    const result={id:item.id,era:item.era||'ancient',scope:item.scope||'hubaish_district',source_text:item.source||'',source_url:item.sourceUrl||'',status:item.status||'documented'};
    for(const l of ['AR','EN','TR','FR']){
      const x=window.HubaishCatalog?.localizeItem?.(item,l)||item;
      const suffix=l.toLowerCase();
      result['title_'+suffix]=x.title||item.title;
      result['period_'+suffix]=x.period||item.period||'';
      result['body_'+suffix]=x.body||item.body;
    }
    return result;
  }
  function basePersonRows(){
    const people=window.HubaishCatalog?.people||[];
    return people.map((person,index)=>{
      const row={id:'person-'+(index+1),source_text:person.s||'',source_url:person.u||''};
      for(let i=0;i<4;i++){
        const suffix=['ar','en','tr','fr'][i];
        row['name_'+suffix]=person.n?.[i]||'';
        row['role_'+suffix]=person.r?.[i]||'';
        row['biography_'+suffix]=person.b?.[i]||'';
      }
      return row;
    });
  }
  function baseDistrictRows(){
    return (window.HubaishCatalog?.districts||[]).map((district,index)=>({
      id:'district-'+(index+1),
      district_name_ar:district[0],
      title_ar:district[0],title_en:district[1],title_tr:district[2],title_fr:district[3],
      body_ar:'',body_en:'',body_tr:'',body_fr:''
    }));
  }
  function communityMainRow(){
    const stored=documentData.communityLinks.find(x=>x.id==='community-main');
    if(stored)return stored;
    const url=window.HubaishFeatures?.getState?.()?.communityUrl||'https://www.facebook.com/share/g/1JMCzDUsdZ/';
    return {id:'community-main',label_ar:'مجتمع حبيش',label_en:'Hubaish community',label_tr:'Hubaish topluluğu',label_fr:'Communauté Hubaish',url,sort_order:0};
  }
  function buildAdminRows(){
    const places=(window.HubaishRuntime?.places||[]).filter(x=>/^p\d+$/.test(x.id)||x.cmsOverride===true||String(x.id).startsWith('cms-landmark-'));
    const histories=(window.HubaishRuntime?.history||[]).filter(x=>/^h\d+$/.test(x.id)||x.cmsOverride===true||String(x.id).startsWith('cms-history_event-'));
    const placeRows=places.map(item=>{
      const stored=documentData.landmarks.find(x=>x.id===item.id);
      return {row:stored||fromBasePlace(item),type:'landmark',core:/^p\d+$/.test(item.id),hasOverride:!!stored,title:(stored?.title_ar)||item.title};
    });
    const representedPlaceIds=new Set(places.map(item=>String(item.id)));
    const extraMediaRows=documentData.landmarks
      .filter(row=>row&&!representedPlaceIds.has(String(row.id||''))&&(row.media_type==='video'||!!row.video_url||(row.image_verified===true&&!!row.image_url)))
      .map(row=>({row,type:'landmark',core:false,hasOverride:true,title:row.title_ar||row.id||'وسيط منشور'}));
    const historyRows=histories.map(item=>{
      const stored=documentData.historyEvents.find(x=>x.id===item.id);
      return {row:stored||fromBaseHistory(item),type:'history_event',core:/^h\d+$/.test(item.id),hasOverride:!!stored,title:(stored?.title_ar)||item.title};
    });
    const peopleBase=basePersonRows();
    const peopleRows=[
      ...peopleBase.map(base=>{
        const stored=documentData.historicalFigures.find(x=>x.id===base.id);
        return {row:stored||base,type:'historical_figure',core:true,hasOverride:!!stored,title:stored?.name_ar||base.name_ar};
      }),
      ...documentData.historicalFigures.filter(x=>!/^person-[1-4]$/.test(x.id)).map(row=>({row,type:'historical_figure',core:false,hasOverride:true,title:row.name_ar||''}))
    ];
    const districts=baseDistrictRows();
    const districtRows=districts.map(base=>{
      const stored=documentData.subDistricts.find(x=>x.id===base.id||x.district_name_ar===base.district_name_ar);
      return {row:stored||base,type:'sub_district',core:true,hasOverride:!!stored,title:stored?.title_ar||base.title_ar};
    });
    const updates=documentData.subDistrictUpdates.map(row=>({row,type:'sub_district_update',core:false,hasOverride:true,title:(row.district_name_ar||'')+' · '+(row.place_name_ar||'')}));
    const links=[communityMainRow(),...documentData.communityLinks.filter(x=>x.id!=='community-main')];
    const linkRows=links.map(row=>({row,type:'community_link',core:row.id==='community-main',hasOverride:!!documentData.communityLinks.find(x=>x.id===row.id),title:row.label_ar||''}));
    return [...placeRows,...extraMediaRows,...historyRows,...districtRows,...updates,...peopleRows,...linkRows];
  }
  function button(label,action,id,cls,disabled){
    const b=document.createElement('button');b.type='button';b.className=cls||'btn-sm';b.textContent=label;b.dataset.cloudAction=action;b.dataset.cloudId=id||'';b.disabled=!!disabled;return b;
  }
  function renderAdminStats(rows){
    const stats=$('cloudAdminStats');if(!stats)return;
    const counts=[['landmark','المعالم'],['history_event','المحطات التاريخية'],['sub_district','العزل'],['historical_figure','الشخصيات'],['community_link','الروابط']];
    stats.replaceChildren();
    counts.forEach(([type,label])=>{
      const tile=document.createElement('div');tile.className='cloud-stat-tile';
      const value=document.createElement('strong');value.textContent=String(rows.filter(x=>x.type===type).length);
      const caption=document.createElement('span');caption.textContent=label;
      tile.append(value,caption);stats.append(tile);
    });
  }
  function renderAdminList(){
    const box=$('cloudContentList');if(!box)return;
    const allRows=buildAdminRows();
    renderAdminStats(allRows);
    const query=String($('cloudContentSearch')?.value||'').trim().toLowerCase();
    const type=String($('cloudContentFilter')?.value||'all');
    const rows=allRows.filter(entry=>{
      const matchesType=type==='all'||entry.type===type;
      const haystack=[entry.title,entry.row.id,entry.row.source_text,entry.row.location_ar,entry.row.description_ar,entry.row.body_ar,entry.row.name_ar].join(' ').toLowerCase();
      return matchesType&&(!query||haystack.includes(query));
    });
    const pageCount=Math.max(1,Math.ceil(rows.length/ADMIN_PAGE_SIZE));
    adminListPage=Math.max(1,Math.min(adminListPage,pageCount));
    const pageStart=(adminListPage-1)*ADMIN_PAGE_SIZE;
    const pageRows=rows.slice(pageStart,pageStart+ADMIN_PAGE_SIZE);
    box.replaceChildren();
    pageRows.forEach(entry=>{
      const row=document.createElement('div');row.className='cloud-admin-row';
      const title=document.createElement('strong');title.textContent=entry.title||entry.row.id;
      const meta=document.createElement('span');meta.className='muted small';meta.textContent=entry.type+(entry.core?(entry.hasOverride?' · تعديل سحابي':' · محتوى أساسي'):' · إضافة سحابية');
      const actions=document.createElement('div');actions.className='cloud-row-actions';
      actions.append(button('تعديل','edit',entry.row.id));
      const deleteLabel=entry.core?'إعادة للأصل':'حذف';
      const deleteAction=entry.core?'reset':'delete';
      actions.append(button(deleteLabel,deleteAction,entry.row.id,'btn-sm mini-danger',entry.core&&!entry.hasOverride));
      row.append(title,meta,actions);box.append(row);
    });
    if(!rows.length){
      const p=document.createElement('p');p.className='empty-state';
      p.textContent=query?'لا توجد نتائج مطابقة لبحثك.':'لا يوجد محتوى لإدارته.';
      box.append(p);
    }
    if(rows.length>ADMIN_PAGE_SIZE){
      const pagination=document.createElement('nav');pagination.className='cloud-pagination';pagination.setAttribute('aria-label','ترقيم صفحات المحتوى المنشور');
      const previous=button('السابق','page-previous','','btn-sm',adminListPage===1);
      previous.dataset.pageControl='previous';
      const status=document.createElement('span');status.className='cloud-pagination-status';status.dataset.adminPage='true';
      status.textContent=`الصفحة ${adminListPage} من ${pageCount} · ${rows.length} سجل`;
      const next=button('التالي','page-next','','btn-sm',adminListPage===pageCount);
      next.dataset.pageControl='next';
      previous.addEventListener('click',()=>{if(adminListPage>1){adminListPage-=1;renderAdminList()}});
      next.addEventListener('click',()=>{if(adminListPage<pageCount){adminListPage+=1;renderAdminList()}});
      pagination.append(previous,status,next);box.append(pagination);
    }
  }
  function updateImagePreview(value){
    const preview=$('cloudImagePreview'),link=$('cloudImagePreviewLink');
    if(!preview)return;
    const valid=!!(value&&safeImageSource(value));
    preview.classList.toggle('hidden',!valid);
    if(link)link.classList.toggle('hidden',!valid);
    if(valid){preview.src=value;preview.alt=val('cloudImageAlt')||'معاينة صورة المعلم';if(link)link.href=value}
    else{preview.removeAttribute('src');if(link)link.removeAttribute('href')}
  }
  function val(id){return $(id)?String($(id).value||'').trim():''}
  function put(id,value){if($(id))$(id).value=value||''}
  function blank(){return{ar:'',en:'',tr:'',fr:''}}
  function formValues(){
    return {
      type:val('cloudRecordType'),id:val('cloudRecordId'),
      title:{ar:val('cloudTitleAr'),en:val('cloudTitleEn'),tr:val('cloudTitleTr'),fr:val('cloudTitleFr')},
      details:{ar:val('cloudDetailsAr'),en:val('cloudDetailsEn'),tr:val('cloudDetailsTr'),fr:val('cloudDetailsFr')},
      location:{ar:val('cloudLocationAr'),en:val('cloudLocationEn'),tr:val('cloudLocationTr'),fr:val('cloudLocationFr')},
      district:{ar:val('cloudDistrictAr'),en:val('cloudDistrictEn'),tr:val('cloudDistrictTr'),fr:val('cloudDistrictFr')},
      place:{ar:val('cloudPlaceAr'),en:val('cloudPlaceEn'),tr:val('cloudPlaceTr'),fr:val('cloudPlaceFr')},
      period:{ar:val('cloudPeriodAr'),en:val('cloudPeriodEn'),tr:val('cloudPeriodTr'),fr:val('cloudPeriodFr')},
      category:val('cloudCategory')||'fort',scope:val('cloudScope')||'hubaish_district',url:val('cloudUrl'),source:val('cloudSource'),sourceUrl:val('cloudSourceUrl'),
      sourceTitle:val('cloudSourceTitle'),sourceAuthor:val('cloudSourceAuthor'),sourcePage:val('cloudSourcePage'),evidenceLevel:val('cloudEvidenceLevel'),
      imageUrl:val('cloudImageUrl'),mediaType:val('cloudMediaType')||'image',videoUrl:val('cloudVideoUrl'),galleryOnly:val('cloudGalleryOnly')==='true',
      imageAlt:{ar:val('cloudImageAlt'),en:val('cloudImageAltEn'),tr:val('cloudImageAltTr'),fr:val('cloudImageAltFr')},
      imageCaption:{ar:val('cloudImageCaptionAr'),en:val('cloudImageCaptionEn'),tr:val('cloudImageCaptionTr'),fr:val('cloudImageCaptionFr')},
      imageCategory:val('cloudImageCategory'),imagePhotographer:val('cloudImagePhotographer'),imageVerified:!!$('cloudImageVerified')?.checked,
      imageLicense:val('cloudImageLicense'),imageCredit:val('cloudImageCredit'),imageSourceUrl:val('cloudImageSourceUrl'),
      linkPlacement:val('cloudLinkPlacement')||'more',socialPlatform:val('cloudSocialPlatform')||'website',
      elevation:val('cloudElevation'),latitude:val('cloudLatitude'),longitude:val('cloudLongitude'),
      importance:{ar:val('cloudImportanceAr'),en:val('cloudImportanceEn'),tr:val('cloudImportanceTr'),fr:val('cloudImportanceFr')},sortOrder:Number(val('cloudSortOrder')||0)
    };
  }
  async function translate(value,target){
    const response=await fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(value)+'&langpair=ar|'+target,{cache:'no-store'});
    const data=await response.json();
    if(!response.ok||Number(data.responseStatus)!==200)throw new Error(data.responseDetails||'خدمة الترجمة غير متاحة الآن.');
    const result=String(data.responseData?.translatedText||'').trim();
    if(!result)throw new Error('لم تُرجع خدمة الترجمة نصاً.');
    return result;
  }
  async function fillTranslations(v){
    const groups=[v.title,v.details,v.location,v.district,v.place,v.period,v.importance,v.imageAlt,v.imageCaption];
    for(const group of groups){
      if(!group?.ar)continue;
      for(const language of ['en','tr','fr'])if(!group[language])group[language]=await translate(group.ar,language);
    }
  }
  function localeFields(target,key,group){
    target[key+'_ar']=group.ar||'';
    target[key+'_en']=group.en||'';
    target[key+'_tr']=group.tr||'';
    target[key+'_fr']=group.fr||'';
  }
  function payload(v){
    const common={id:v.id||makeId(v.type),source_text:v.source||'',source_url:safeUrl(v.sourceUrl)?v.sourceUrl:(v.mediaType==='video'&&safeUrl(v.videoUrl)?v.videoUrl:''),status:'documented'};
    if(v.type==='landmark'){
      const row=Object.assign(common,{
        category:['fort','mosque','valley','mountain','market','school'].includes(v.category)?v.category:'fort',
        scope:['hubaish_district','adjacent_area','unverified_location'].includes(v.scope)?v.scope:'hubaish_district',
        source_title:String(v.sourceTitle||''),source_author:String(v.sourceAuthor||''),source_page:Number.isInteger(Number(v.sourcePage))&&Number(v.sourcePage)>0?Number(v.sourcePage):null,evidence_level:String(v.evidenceLevel||''),
        elevation:v.elevation!==''?Number(v.elevation):'غير موثق ميدانياً',
        latitude:v.latitude!==''?Number(v.latitude):null,longitude:v.longitude!==''?Number(v.longitude):null,
        media_type:v.mediaType==='video'?'video':'image',gallery_only:!!v.galleryOnly,video_url:v.mediaType==='video'&&safeUrl(v.videoUrl)?v.videoUrl:'',
        image_url:v.mediaType==='video'?'':(safeImageSource(v.imageUrl)?v.imageUrl:''),
        image_category:['forts','valleys','villages','heritage'].includes(v.imageCategory)?v.imageCategory:'valleys',
        image_photographer:v.imagePhotographer||'',image_credit:v.imageCredit||'',
        image_license:v.imageLicense||'',image_source_url:safeUrl(v.imageSourceUrl)?v.imageSourceUrl:(safeUrl(v.sourceUrl)?v.sourceUrl:''),
        image_verified:v.mediaType==='video'?false:!!v.imageVerified
      });
      localeFields(row,'title',v.title);localeFields(row,'location',v.location);localeFields(row,'description',v.details);localeFields(row,'importance',v.importance);
      localeFields(row,'image_alt',v.imageAlt);localeFields(row,'image_caption',v.imageCaption);localeFields(row,'image_district',v.district);
      return row;
    }
    if(v.type==='history_event'){
      const row=Object.assign(common,{scope:['hubaish_district','adjacent_area','unverified_location'].includes(v.scope)?v.scope:'hubaish_district',era:v.category==='modern'?'modern':'ancient'});
      localeFields(row,'title',v.title);localeFields(row,'period',v.period);localeFields(row,'body',v.details);return row;
    }
    if(v.type==='sub_district_update'){
      const row=Object.assign(common,{id:common.id});
      localeFields(row,'district_name',v.district);localeFields(row,'place_name',v.title);localeFields(row,'description',v.details);return row;
    }
    if(v.type==='sub_district'){
      const row=Object.assign(common,{id:v.id||'district-'+slug(v.district.ar),district_name_ar:v.district.ar});
      localeFields(row,'title',v.title);localeFields(row,'body',v.details);return row;
    }
    if(v.type==='historical_figure'){
      const row=Object.assign(common,{role_ar:v.category||''});
      localeFields(row,'name',v.title);localeFields(row,'role',{ar:v.category||'',en:v.category||'',tr:v.category||'',fr:v.category||''});localeFields(row,'biography',v.details);return row;
    }
    if(v.type==='community_link'){
      const row=Object.assign(common,{url:v.url,sort_order:v.sortOrder,display_location:['home','more','both'].includes(v.linkPlacement)?v.linkPlacement:'more',platform:String(v.socialPlatform||'website').slice(0,30)});
      localeFields(row,'label',v.title);return row;
    }
    throw new Error('نوع المحتوى غير معروف.');
  }
  function rowForBase(type,id){
    if(type==='landmark'){
      const item=(window.HubaishRuntime?.places||[]).find(x=>x.id===id);return item?fromBasePlace(item):null;
    }
    if(type==='history_event'){
      const item=(window.HubaishRuntime?.history||[]).find(x=>x.id===id);return item?fromBaseHistory(item):null;
    }
    if(type==='historical_figure')return basePersonRows().find(x=>x.id===id)||null;
    if(type==='sub_district')return baseDistrictRows().find(x=>x.id===id)||null;
    if(type==='community_link'&&id==='community-main')return communityMainRow();
    return null;
  }
  function fillEditor(row,type){
    if(!row)row=rowForBase(type,val('cloudRecordId'));
    const read=key=>allLocales(row,key);
    let title=blank(),details=blank(),location=blank(),district=blank(),period=blank(),importance=blank(),category='',url='',elevation='',latitude='',longitude='';
    if(type==='landmark'){title=read('title');details=read('description');location=read('location');importance=read('importance');category=row?.category||'fort';elevation=typeof row?.elevation==='number'?String(row.elevation):'';latitude=row?.latitude??'';longitude=row?.longitude??''}
    else if(type==='history_event'){title=read('title');details=read('body');period=read('period');category=row?.era||'ancient'}
    else if(type==='sub_district_update'){district=read('district_name');title=read('place_name');details=read('description')}
    else if(type==='sub_district'){district={ar:row?.district_name_ar||'',en:row?.district_name_en||row?.district_name_ar||'',tr:row?.district_name_tr||row?.district_name_ar||'',fr:row?.district_name_fr||row?.district_name_ar||''};title=read('title');details=read('body')}
    else if(type==='historical_figure'){title=read('name');details=read('biography');category=row?.role_ar||''}
    else if(type==='community_link'){title=read('label');url=row?.url||'';category='community';put('cloudLinkPlacement',row?.display_location||'more');put('cloudSocialPlatform',row?.platform||'website')}
    put('cloudRecordType',type);put('cloudRecordId',row?.id||'');
    ['Ar','En','Tr','Fr'].forEach(s=>{
      const l=s.toLowerCase();
      put('cloudTitle'+s,title[l]);put('cloudDetails'+s,details[l]);put('cloudLocation'+s,location[l]);
      put('cloudDistrict'+s,district[l]);put('cloudPlace'+s,'');put('cloudPeriod'+s,period[l]);
    });
    put('cloudCategory',category);put('cloudScope',row?.scope||'hubaish_district');put('cloudSourceTitle',row?.source_title||'');put('cloudSourceAuthor',row?.source_author||'');put('cloudSourcePage',row?.source_page||'');put('cloudEvidenceLevel',row?.evidence_level||'');put('cloudUrl',url);put('cloudElevation',elevation);put('cloudLatitude',latitude);put('cloudLongitude',longitude);put('cloudSource',row?.source_text||'');put('cloudSourceUrl',row?.source_url||'');
    put('cloudImageUrl',row?.image_url||'');put('cloudMediaType',row?.media_type||(row?.video_url?'video':'image'));put('cloudGalleryOnly',row?.gallery_only===true?'true':'false');put('cloudVideoUrl',row?.video_url||'');
    const imageAlt=allLocales(row,'image_alt'),imageCaption=allLocales(row,'image_caption'),imageDistrict=allLocales(row,'image_district');
    put('cloudImageAlt',imageAlt.ar);put('cloudImageAltEn',imageAlt.en);put('cloudImageAltTr',imageAlt.tr);put('cloudImageAltFr',imageAlt.fr);
    put('cloudImageCaptionAr',imageCaption.ar);put('cloudImageCaptionEn',imageCaption.en);put('cloudImageCaptionTr',imageCaption.tr);put('cloudImageCaptionFr',imageCaption.fr);
    put('cloudDistrictAr',imageDistrict.ar||district.ar);put('cloudDistrictEn',imageDistrict.en||district.en);put('cloudDistrictTr',imageDistrict.tr||district.tr);put('cloudDistrictFr',imageDistrict.fr||district.fr);
    put('cloudImageCategory',row?.image_category||'valleys');put('cloudImagePhotographer',row?.image_photographer||'');
    put('cloudImageCredit',row?.image_credit||'');put('cloudImageLicense',row?.image_license||'');put('cloudImageSourceUrl',row?.image_source_url||'');
    if($('cloudImageVerified'))$('cloudImageVerified').checked=row?.image_verified===true;
    if($('cloudImageFile'))$('cloudImageFile').value='';
    updateImagePreview(row?.image_url||'');
    put('cloudImportanceAr',importance.ar);put('cloudImportanceEn',importance.en);put('cloudImportanceTr',importance.tr);put('cloudImportanceFr',importance.fr);put('cloudSortOrder',row?.sort_order||0);
    $('cloudContentEditor')?.scrollIntoView({behavior:'smooth',block:'start'});
  }
  function typeForCollection(collection){
    return {landmarks:'landmark',historyEvents:'history_event',subDistrictUpdates:'sub_district_update',subDistricts:'sub_district',historicalFigures:'historical_figure',communityLinks:'community_link'}[collection];
  }
  function collectionForType(type){return TABLES[type]}
  async function mutateRepository(mutator,message){
    if(!isAdmin())throw new Error('سجّل الدخول إلى بوابة المشرفين أولاً.');
    if(saving)throw new Error('هناك عملية نشر أخرى قيد التنفيذ.');
    saving=true;
    try{
      const draft=deepCopy(documentData);mutator(draft);draft.updatedAt=new Date().toISOString();
      const response=await workerRequest('/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(draft)});
      const result=await readWorkerJson(response,'تعذر نشر المحتوى عبر الخادم.');
      documentData=normalizeDocument({...draft,updatedAt:result.updatedAt,updatedBy:result.updatedBy||null});
      saveCache();applyCached();renderAdminList();window.HubaishRuntime?.renderAll?.();
      return result;
    }finally{saving=false}
  }
  async function saveEditor(event){
    event.preventDefault();
    if(!isAdmin()){toast('سجّل الدخول إلى بوابة المشرفين أولاً.');return}
    const v=formValues();
    if(!v.title.ar){toast('أدخل الاسم أو العنوان بالعربية.');return}
    if(v.type!=='community_link'&&!v.details.ar){toast('أدخل التفاصيل بالعربية.');return}
    if(v.type==='sub_district_update'&&!v.district.ar){toast('اختر اسم العزلة بالعربية.');return}
    if(v.type==='sub_district'&&!v.district.ar){toast('اختر العزلة الأصلية المراد تعديلها.');return}
    if(v.type==='community_link'&&!safeUrl(v.url)){toast('أدخل رابط HTTPS أو HTTP صحيحاً.');return}
    if(v.sourceUrl&&!safeUrl(v.sourceUrl)){toast('رابط المصدر غير صالح.');return}
    if(v.type==='landmark'&&v.category==='school'&&(!v.source||!safeUrl(v.sourceUrl)||!v.sourceTitle||!v.sourceAuthor||!Number.isInteger(Number(v.sourcePage))||Number(v.sourcePage)<=0)){toast('يتطلب سجل المدرسة التاريخية عنوان المصدر ومؤلفه ورقم الصفحة الصحيحة ورابطه.');return}
    if(v.mediaType==='video'&&(!safeUrl(v.videoUrl)||!/\.(?:mp4|webm)(?:[?#].*)?$/i.test(v.videoUrl))){toast('أدخل رابط HTTPS مباشر لفيديو MP4 أو WebM.');return}
    if(v.imageUrl&&!safeImageSource(v.imageUrl)){toast('ملف الصورة أو رابطها غير صالح أو أكبر من الحد المسموح.');return}
    if(v.imageUrl&&(!v.imageVerified||!v.imagePhotographer||!v.imageCredit||!safeUrl(v.imageSourceUrl||v.sourceUrl)||!v.imageLicense)){toast('لتوثيق صورة المعرض، أكّد انتماءها لحبيش وأدخل المصور والنسبة والرخصة ورابط المصدر.');return}
    if(v.type==='landmark'){
      const hasLat=v.latitude!==''&&v.latitude!==null,hasLon=v.longitude!==''&&v.longitude!==null;
      if(hasLat!==hasLon){toast('أدخل خط العرض وخط الطول معاً أو اتركهما فارغين.');return}
      if(hasLat&&(!Number.isFinite(Number(v.latitude))||Number(v.latitude)<-90||Number(v.latitude)>90||!Number.isFinite(Number(v.longitude))||Number(v.longitude)<-180||Number(v.longitude)>180)){toast('الإحداثيات خارج النطاق الصحيح لخط العرض أو الطول.');return}
      if(v.elevation!==''&&(!Number.isFinite(Number(v.elevation))||Number(v.elevation)<-500||Number(v.elevation)>9000)){toast('الارتفاع يجب أن يكون بين -500 و9000 متر.');return}
    }
    try{
      status('جارٍ استكمال ترجمات الحقول الناقصة...',false);
      await fillTranslations(v);
      const row=payload(v);
      if(v.type==='landmark'&&!v.id)row.id=makeId('landmark');
      if(v.type==='history_event'&&!v.id)row.id=makeId('history_event');
      if(v.type==='sub_district_update'&&!v.id)row.id=makeId('village');
      if(v.type==='historical_figure'&&!v.id)row.id=makeId('person');
      if(v.type==='community_link'&&!v.id)row.id=makeId('link');
      if(v.type==='community_link'&&v.id==='community-main')row.id='community-main';
      if(v.type==='sub_district'&&!v.id)row.id='district-'+slug(v.district.ar);
      const collection=collectionForType(v.type);
      await mutateRepository(draft=>{
        const index=draft[collection].findIndex(x=>x.id===row.id);
        if(index>=0)draft[collection][index]=row;
        else draft[collection].push(row);
      },'Update Hubaish live content: '+v.type);
      put('cloudRecordId','');
      fillEditor(null,v.type);
      toast('تم نشر المحتوى على GitHub. ستصل النسخة الجديدة للزوار عند المزامنة.');
      status('اكتمل Commit في GitHub · '+new Date().toLocaleTimeString('ar'),false);
    }catch(error){status(error.message,true);toast('تعذر النشر. لم يُعلن نجاح العملية.')}
  }
  async function deleteRecord(id,type,reset){
    if(!isAdmin())return;
    const collection=collectionForType(type);
    const confirmed=confirm(reset?'إزالة التعديل السحابي وإرجاع المحتوى الأصلي؟':'حذف هذه الإضافة من النسخة المنشورة؟');
    if(!confirmed)return;
    try{
      await mutateRepository(draft=>{
        draft[collection]=draft[collection].filter(x=>x.id!==id);
      },(reset?'Reset':'Delete')+' Hubaish live content: '+type);
      toast(reset?'تمت إعادة المحتوى إلى النسخة الأصلية.':'تم حذف السجل من النسخة المنشورة.');
      status('تم تحديث GitHub بنجاح.',false);
    }catch(error){status(error.message,true);toast('تعذر تعديل ملف البيانات.')}
  }
  function renderContentPreview(){
    const panel=$('cloudPreviewPanel'),root=$('cloudPreviewContent');
    if(!panel||!root)return;
    const values=formValues(),language=lang().toLowerCase();
    root.replaceChildren();
    const heading=document.createElement('h3');heading.className='item-title';heading.textContent=values.title[language]||values.title.ar||'—';root.append(heading);
    const description=document.createElement('p');description.className='item-body';description.textContent=values.details[language]||values.details.ar||'—';root.append(description);
    const facts=[];
    const location=values.location[language]||values.location.ar;
    if(location)facts.push(location);
    if(values.elevation)facts.push(String(values.elevation)+' m');
    if(values.latitude!==''&&values.longitude!=='')facts.push(String(values.latitude)+', '+String(values.longitude));
    const metadata=document.createElement('p');metadata.className='small muted';metadata.textContent=facts.join(' · ')||'—';root.append(metadata);
    if(values.imageUrl&&safeImageSource(values.imageUrl)){
      const image=document.createElement('img');image.src=values.imageUrl;image.alt=values.imageAlt||values.title.ar||'';image.loading='lazy';image.className='cloud-image-preview';root.append(image);
      if(values.imageCredit){const credit=document.createElement('p');credit.className='small muted';credit.textContent=values.imageCredit;root.append(credit)}
    }
    panel.classList.remove('hidden');panel.scrollIntoView({behavior:'smooth',block:'nearest'});
  }
async function readQuickImageDataUrl(file){
    return new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(String(reader.result||''));
      reader.onerror=()=>reject(new Error('تعذرت قراءة ملف الصورة من الجهاز.'));
      reader.readAsDataURL(file);
    });
  }
  async function loadQuickImageElement(dataUrl){
    return new Promise((resolve,reject)=>{
      const image=new Image();
      image.decoding='async';
      image.onload=()=>{
        if(!image.naturalWidth||!image.naturalHeight)reject(new Error('ملف الصورة لا يحتوي أبعاداً قابلة للقراءة.'));
        else resolve(image);
      };
      image.onerror=()=>reject(new Error('تعذر فك ترميز الصورة باستخدام عارض الجهاز.'));
      image.src=dataUrl;
    });
  }
  async function stampQuickImage(file,ownerName){
    if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>12*1024*1024)throw new Error('اختر صورة JPEG أو PNG أو WebP لا تتجاوز 12 ميغابايت.');
    let bitmap=null,source=null,width=0,height=0,originalDataUrl='';
    const directUpload=async()=>{
      const dataUrl=originalDataUrl||await readQuickImageDataUrl(file);
      return {name:file.name,mimeType:file.type,dataUrl,originalUpload:true};
    };
    try{
      if(typeof createImageBitmap==='function'){
        try{
          bitmap=await createImageBitmap(file);
          source=bitmap;width=bitmap.width;height=bitmap.height;
        }catch{bitmap=null}
      }
      if(!source){
        originalDataUrl=await readQuickImageDataUrl(file);
        try{
          source=await loadQuickImageElement(originalDataUrl);
          width=source.naturalWidth;height=source.naturalHeight;
        }catch(error){
          if(file.size<=380*1024)return await directUpload();
          throw new Error('تعذر فك ترميز الصورة على هذا الجهاز. جرّب JPEG أو PNG أو WebP بحجم أصغر.');
        }
      }
      try{
        if(!width||!height)throw new Error('أبعاد الصورة غير صالحة.');
        const canvas=document.createElement('canvas');let scale=Math.min(1,1500/Math.max(width,height)),blob=null;
        for(let pass=0;pass<8;pass++){
          canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
          const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('تعذر تجهيز العلامة المائية.');
          ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(source,0,0,canvas.width,canvas.height);
          ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(-Math.PI/7);ctx.textAlign='center';
          ctx.font='bold '+Math.max(16,canvas.width*.034)+'px sans-serif';
          for(let y=-canvas.height*1.5;y<canvas.height*1.5;y+=Math.max(145,canvas.width*.28)){
            for(let x=-canvas.width*1.5;x<canvas.width*1.5;x+=Math.max(210,canvas.width*.55)){
              ctx.fillStyle='rgba(212,175,55,.28)';ctx.fillText('أرشيف دليل حبيش الذكي',x,y);
              ctx.fillStyle='rgba(255,255,255,.30)';ctx.fillText('ذاكرة وتراث حبيش',x,y+Math.max(24,canvas.width*.045));
              if(ownerName){ctx.font='bold '+Math.max(12,canvas.width*.022)+'px sans-serif';ctx.fillStyle='rgba(255,255,255,.26)';ctx.fillText(ownerName,x,y+Math.max(45,canvas.width*.075));ctx.font='bold '+Math.max(16,canvas.width*.034)+'px sans-serif'}
            }
          }
          ctx.restore();
          for(const quality of [.76,.66,.56]){blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));if(blob&&blob.size<=180*1024)break}
          if(blob&&blob.size<=180*1024)break;
          scale*=.82;
        }
        if(!blob||blob.size>180*1024)throw new Error('تعذر ضغط الصورة وختمها إلى أقل من 180 كيلوبايت.');
        const dataUrl=await readQuickImageDataUrl(blob);
        return {name:file.name.replace(/\.[^.]+$/,'')+'.webp',mimeType:'image/webp',dataUrl};
      }catch(error){
        if(file.size<=380*1024)return await directUpload();
        throw new Error('تعذرت معالجة الصورة وختمها. جرّب ملفاً بصيغة JPEG أو PNG أو WebP بحجم أصغر.');
      }
    }finally{bitmap?.close?.()}
  }
  let quickPreparedAttachment=null,quickPreparedFile=null,quickPreparedOwner='';
  function quickAddTypeChanged(){
    const type=val('cloudQuickType');
    const show=(id,on)=>$(id)?.classList.toggle('hidden',!on);
    show('cloudQuickImageWrap',type==='photo'||type==='archive'||type==='video');
    show('cloudQuickVideoWrap',type==='video');
    show('cloudQuickOwnerWrap',type==='archive');
    show('cloudQuickPhotoMeta',type==='photo');
    show('cloudQuickPhotoLicense',type==='photo');
    show('cloudQuickPhotoCategoryWrap',type==='photo');
    show('cloudQuickContactWrap',type==='marketplace');
    show('cloudQuickMarketMeta',type==='marketplace');
    show('cloudQuickNameWrap',type==='author'||type==='figure'||type==='work'||type==='family'||type==='marketplace');
    show('cloudQuickPublicContactWrap',type==='marketplace');
  }
  async function renderQuickAddPreview(){
    const root=$('cloudQuickPreview');if(!root)return;
    root.replaceChildren();
    const title=document.createElement('strong');title.textContent=val('cloudQuickTitle')||'معاينة العنوان';
    const meta=document.createElement('p');meta.textContent=val('cloudQuickLocation')+' · '+val('cloudQuickType');
    const body=document.createElement('p');body.textContent=val('cloudQuickDescription')||'سيظهر الوصف هنا.';
    root.append(title,meta,body);
    const type=val('cloudQuickType'),file=$('cloudQuickImageFile')?.files?.[0]||$('cloudQuickVideoFile')?.files?.[0];
    if(type==='video'&&!file&&val('cloudQuickVideoUrl')){const link=document.createElement('a');link.href=val('cloudQuickVideoUrl');link.target='_blank';link.rel='noopener noreferrer';link.textContent='فتح رابط الفيديو المباشر';root.append(link)}
    if(file){
      try{
        if(file.type.startsWith('video/')){
          if(type!=='video'||!['video/mp4','video/webm'].includes(file.type)||file.size>10*1024*1024)throw new Error('الفيديو يجب أن يكون MP4 أو WebM ولا يتجاوز 10 ميغابايت.');
          quickPreparedAttachment=null;quickPreparedFile=file;quickPreparedOwner='';
          const video=document.createElement('video');video.className='cloud-quick-preview-video';video.controls=true;video.playsInline=true;video.src=URL.createObjectURL(file);root.append(video);
          const label=document.createElement('p');label.className='small muted';label.textContent='سيُرفع الفيديو الأصلي مباشرة دون ضغط صور أو تحويل Canvas · '+Math.ceil(file.size/1024)+' KB';root.append(label);
        }else{
          if(type==='video')throw new Error('اختر ملف فيديو MP4 أو WebM أو أدخل رابطاً مباشراً.');
          const owner=type==='archive'?val('cloudQuickOwner'):val('cloudQuickPhotographer');
          quickPreparedAttachment=await stampQuickImage(file,owner);
          quickPreparedFile=file;quickPreparedOwner=owner;
          const preview=document.createElement('img');preview.className='cloud-quick-preview-image';preview.alt=quickPreparedAttachment.originalUpload?'معاينة الصورة الأصلية قبل الختم على الخادم':'معاينة الصورة بعد إضافة العلامة المائية';
          preview.src=quickPreparedAttachment.dataUrl;preview.loading='lazy';preview.draggable=false;
          root.append(preview);
          const label=document.createElement('p');label.className='small muted';
          label.textContent=quickPreparedAttachment.originalUpload
            ?'تم تجاوز المعالجة المحلية للصورة الصغيرة؛ يضيف الخادم علامة الأرشيف المائية عند عرضها.'
            :'الصورة بعد الختم · '+Math.round(quickPreparedAttachment.dataUrl.length*0.75/1024)+' KB';
          root.append(label);
        }
      }catch(error){quickPreparedAttachment=null;quickPreparedFile=null;const label=document.createElement('p');label.className='small cloud-error';label.textContent=error.message||'تعذرت معاينة الملف.';root.append(label)}
    }
    $('cloudQuickPreviewPanel')?.classList.remove('hidden');
  }
  async function submitQuickAdd(event){
    event.preventDefault();
    if(!isAdmin()){toast('سجّل الدخول إلى بوابة المشرفين أولاً.');return}
    const type=val('cloudQuickType'),title=val('cloudQuickTitle'),body=val('cloudQuickDescription'),location=val('cloudQuickLocation');
    if(!title||!body||!location||!$('cloudQuickRights')?.checked){toast('أكمل العنوان والوصف والعزلة وتأكيد حق النشر.');return}
    const file=$('cloudQuickImageFile')?.files?.[0]||$('cloudQuickVideoFile')?.files?.[0],videoUrl=val('cloudQuickVideoUrl');
    const videoFile=type==='video'&&file?.type.startsWith('video/')?file:null;
    if((type==='photo'||type==='archive')&&(!file||!file.type.startsWith('image/'))){toast('اختر صورة أولاً.');return}
    if(type==='video'&&!videoFile&&!/^https:\/\/.+\.(?:mp4|webm)(?:[?#].*)?$/i.test(videoUrl)){toast('ارفع فيديو MP4 أو WebM أو أدخل رابطاً مباشراً HTTPS.');return}
    if(type==='video'&&file&&!videoFile){toast('اختر فيديو MP4 أو WebM في حقل الصورة أو الفيديو.');return}
    if(videoFile&&(!['video/mp4','video/webm'].includes(videoFile.type)||videoFile.size>10*1024*1024)){toast('الفيديو يجب أن يكون MP4 أو WebM ولا يتجاوز 10 ميغابايت.');return}
    if(type==='photo'&&(!val('cloudQuickSource')||!val('cloudQuickPhotographer')||!val('cloudQuickLicense'))){toast('أدخل مصدر الصورة والمصور والرخصة.');return}
    if(type==='archive'&&!val('cloudQuickOwner')){toast('أدخل مالك الوثيقة أو الجهة التي حفظتها.');return}
    if((type==='author'||type==='figure'||type==='work'||type==='family'||type==='marketplace')&&!val('cloudQuickName')){toast('أدخل الاسم المطلوب لهذا السجل.');return}
    const button=$('cloudQuickSubmitBtn');if(button)button.disabled=true;
    try{
      const stampOwner=type==='archive'?val('cloudQuickOwner'):val('cloudQuickPhotographer');
      const attachment=(type==='photo'||type==='archive')&&file?(quickPreparedFile===file&&quickPreparedOwner===stampOwner&&quickPreparedAttachment?quickPreparedAttachment:await stampQuickImage(file,stampOwner)):null;
      const videoAttachment=videoFile?await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve({name:videoFile.name,mimeType:videoFile.type,dataUrl:String(reader.result||'')});reader.onerror=()=>reject(new Error('تعذرت قراءة الفيديو.'));reader.readAsDataURL(videoFile)}):null;
      const payload={
        type,title,body,location,name:val('cloudQuickName'),source:val('cloudQuickSource'),
        ownerName:val('cloudQuickOwner'),photographer:val('cloudQuickPhotographer'),license:val('cloudQuickLicense'),
        category:val('cloudQuickPhotoCategory'),marketCategory:val('cloudQuickMarketCategory'),
        contact:val('cloudQuickContact'),publicContact:$('cloudQuickPublicContact')?.checked===true,
        rightsConsent:true,attachment,videoAttachment,videoUrl
      };
      const response=await workerRequest('/admin/quick-add',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      const result=await readWorkerJson(response,'تعذر حفظ الإضافة السريعة.');
      if(type==='photo'||type==='video'){
        documentData=await publicFetch();saveCache();applyCached();renderAdminList();window.HubaishRuntime?.renderAll?.();window.HubaishGallery?.render?.();
      }else await window.HubaishKnowledge?.load?.();
      quickPreparedAttachment=null;quickPreparedFile=null;quickPreparedOwner='';$('cloudQuickAddForm')?.reset();quickAddTypeChanged();$('cloudQuickPreviewPanel')?.classList.add('hidden');
      const statusNode=$('cloudQuickStatus');if(statusNode)statusNode.textContent='تم الحفظ. سيظهر المحتوى بعد تحديث المزامنة لدى المستخدمين.';
      toast('تمت الإضافة إلى محتوى دليل حبيش.');
      status('اكتمل النشر السحابي · '+result.type,false);
    }catch(error){
      const statusNode=$('cloudQuickStatus');if(statusNode)statusNode.textContent=error.message||'تعذر الحفظ.';
      status(error.message||'تعذر حفظ الإضافة.',true);toast('لم يتم تأكيد حفظ الإضافة.');
    }finally{if(button)button.disabled=false}
  }
    function adminFormStatus(id,message,error=false){
    const node=$(id);if(!node)return;
    node.textContent=message;
    node.classList.toggle('cloud-error',!!error);
  }
  async function submitCommunityBulletin(event){
    event.preventDefault();
    const form=event.currentTarget,button=form.querySelector('button[type="submit"]');
    const value=id=>String($(id)?.value||'').trim();
    const expiresRaw=value('communityBulletinExpiry');
    const expiry=new Date(expiresRaw);
    const sourceUrl=value('communityBulletinSourceUrl');
    if(!value('communityBulletinTitle')||!value('communityBulletinBody')||!value('communityBulletinSource')||!expiresRaw||!Number.isFinite(expiry.getTime())||expiry.getTime()<=Date.now()){
      adminFormStatus('communityBulletinAdminStatus','أكمل العنوان والنص والمصدر وحدد وقت انتهاء مستقبلياً.',true);return;
    }
    if(sourceUrl){let parsed;try{parsed=new URL(sourceUrl)}catch{adminFormStatus('communityBulletinAdminStatus','رابط المصدر غير صالح.',true);return}if(parsed.protocol!=='https:'||parsed.username||parsed.password){adminFormStatus('communityBulletinAdminStatus','رابط المصدر يجب أن يستخدم HTTPS دون بيانات دخول.',true);return}}
    const payload={title:value('communityBulletinTitle'),body:value('communityBulletinBody'),category:value('communityBulletinCategory'),location:value('communityBulletinLocation'),source:value('communityBulletinSource'),sourceUrl,expiresAt:expiry.toISOString()};
    if(button)button.disabled=true;
    adminFormStatus('communityBulletinAdminStatus','يجري حفظ الإعلان…');
    try{
      await readWorkerJson(await workerRequest('/admin/bulletins',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),'تعذر نشر الإعلان.');
      form.reset();adminFormStatus('communityBulletinAdminStatus','تم نشر الإعلان وسيختفي بعد انتهاء مدته.');
      window.HubaishCommunityRefresh?.();
    }catch(error){adminFormStatus('communityBulletinAdminStatus',error.message||'تعذر نشر الإعلان.',true)}
    finally{if(button)button.disabled=false}
  }
  async function submitDailyRate(event){
    event.preventDefault();
    if(workerUser?.role!=='super_admin'){adminFormStatus('dailyRatesAdminStatus','يتطلب تحديث الأسعار صلاحية المشرف العام.',true);return}
    const form=event.currentTarget,button=form.querySelector('button[type="submit"]');
    const value=id=>String($(id)?.value||'').trim();
    const numeric=Number(value('dailyRateValue')),sourceUrl=value('dailyRateSourceUrl');
    if(!value('dailyRateName')||!value('dailyRateUnit')||!value('dailyRateSource')||!Number.isFinite(numeric)||numeric<=0||numeric>100000000){
      adminFormStatus('dailyRatesAdminStatus','أدخل اسماً ووحدة ومصدراً وقيمة موجبة.',true);return;
    }
    if(sourceUrl){let parsed;try{parsed=new URL(sourceUrl)}catch{adminFormStatus('dailyRatesAdminStatus','رابط المصدر غير صالح.',true);return}if(parsed.protocol!=='https:'||parsed.username||parsed.password){adminFormStatus('dailyRatesAdminStatus','رابط المصدر يجب أن يستخدم HTTPS دون بيانات دخول.',true);return}}
    const payload={rates:[{type:value('dailyRateType'),name:value('dailyRateName'),market:value('dailyRateMarket'),quoteSide:value('dailyRateSide')||'both',value:numeric,unit:value('dailyRateUnit'),source:value('dailyRateSource'),sourceUrl}]};
    if(button)button.disabled=true;
    adminFormStatus('dailyRatesAdminStatus','يجري تحديث السعر…');
    try{
      const result=await readWorkerJson(await workerRequest('/admin/daily-rates',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}),'تعذر تحديث السعر.');
      adminFormStatus('dailyRatesAdminStatus','تم تحديث السعر. عدد البنود المحفوظة: '+Number(result.total||result.count||1)+'.');
      window.HubaishCommunityRatesRefresh?.();
      window.dispatchEvent(new CustomEvent('hubaish:daily-rates-updated',{detail:{updatedAt:result.updatedAt}}));
    }catch(error){adminFormStatus('dailyRatesAdminStatus',error.message||'تعذر تحديث السعر.',true)}
    finally{if(button)button.disabled=false}
  }
  function bind(){
    $('communityBulletinForm')?.addEventListener('submit',submitCommunityBulletin);
    $('directRequestsRefresh')?.addEventListener('click',loadDirectRequests);
    $('dailyRatesAdminForm')?.addEventListener('submit',submitDailyRate);
    $('communitySubmissionRefresh')?.addEventListener('click',loadCommunitySubmissions);
    $('communityReportsRefresh')?.addEventListener('click',loadCommunityReports);
    $('goldPartnerRequestRefresh')?.addEventListener('click',loadGoldPartnerRequests);
    $('communityAutoPublishedRefresh')?.addEventListener('click',loadAutoPublished);
    $('cloudPhotoReviewRefresh')?.addEventListener('click',loadVisitorMedia);
    $('cloudPublishedMediaRefresh')?.addEventListener('click',loadPublishedVisitorMedia);
    $('cloudBackToContentList')?.addEventListener('click',()=>{switchAdminTab('content');$('cloudContentList')?.scrollIntoView({behavior:'smooth',block:'start'})});
    $('cloudQuickType')?.addEventListener('change',quickAddTypeChanged);
    $('cloudQuickPreviewBtn')?.addEventListener('click',renderQuickAddPreview);
    $('cloudQuickAddForm')?.addEventListener('submit',submitQuickAdd);
    $('cloudQuickImageFile')?.addEventListener('change',()=>{quickPreparedAttachment=null;quickPreparedFile=null;quickPreparedOwner='';$('cloudQuickPreviewPanel')?.classList.add('hidden')});
    $('cloudQuickVideoFile')?.addEventListener('change',()=>$('cloudQuickPreviewPanel')?.classList.add('hidden'));
    quickAddTypeChanged();
    $('workerLoginForm')?.addEventListener('submit',workerLogin);
    $('workerHealthRefresh')?.addEventListener('click',refreshAdminConnection);
    $('workerSetupForm')?.addEventListener('submit',firstAdminSetup);
    $('adminWhatsappForm')?.addEventListener('submit',saveOfficialAdminWhatsapp);
    $('facilityDutyAdminForm')?.addEventListener('submit',saveFacilityDutyAdmin);
    $('facilityDutyAdminRefresh')?.addEventListener('click',loadWorkerAdminData);
    $('facilityDutyReportsRefresh')?.addEventListener('click',loadWorkerAdminData);
    $('facilityDutyAdminList')?.addEventListener('click',handleFacilityDutyAdminAction);
    $('facilityDutyReportsList')?.addEventListener('click',handleFacilityDutyAdminAction);
    $('cloudCreateAdminForm')?.addEventListener('submit',createWorkerAdmin);
    $('cloudAdminUsersList')?.addEventListener('click',event=>{toggleWorkerAdmin(event);handleAdminUserAction(event)});
    $('cloudAdminUsersList')?.addEventListener('change',changeWorkerAdminRole);
    $('cloudContentSearch')?.addEventListener('input',()=>{adminListPage=1;renderAdminList()});
    $('cloudContentFilter')?.addEventListener('change',()=>{adminListPage=1;renderAdminList()});
    $('cloudImageUrl')?.addEventListener('input',()=>updateImagePreview(val('cloudImageUrl')));
    $('cloudImageFile')?.addEventListener('change',async event=>{
      const file=event.target.files?.[0];if(!file)return;
      if(!/^image\/(jpeg|png|webp)$/i.test(file.type)||file.size>15*1024*1024){toast('اختر صورة JPEG أو PNG أو WebP لا تتجاوز 15 ميغابايت.');event.target.value='';return}
      const statusNode=$('cloudImageCompressionStatus');if(statusNode)statusNode.textContent='جارٍ ضغط الصورة...';
      let bitmap;
      try{
        if(typeof createImageBitmap!=='function')throw new Error('هذا الجهاز لا يدعم ضغط الصور المحلي.');
        bitmap=await createImageBitmap(file);
        const canvas=document.createElement('canvas');let scale=Math.min(1,1280/Math.max(bitmap.width,bitmap.height)),blob=null;
        for(let pass=0;pass<9;pass++){
          canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
          const context=canvas.getContext('2d',{alpha:false});if(!context)throw new Error('Canvas unavailable');
          context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(bitmap,0,0,canvas.width,canvas.height);
          for(const quality of [.78,.72,.62,.52]){blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',quality));if(blob&&blob.size<=180*1024)break}
          if(blob&&blob.size<=180*1024)break;scale*=.82;
        }
        if(!blob||blob.size>180*1024)throw new Error('تعذر ضغط الصورة إلى أقل من 180 كيلوبايت.');
        const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('تعذر قراءة ملف الصورة.'));reader.readAsDataURL(blob)});
        put('cloudImageUrl',dataUrl);updateImagePreview(dataUrl);
        if(statusNode)statusNode.textContent='تم ضغط الصورة إلى '+Math.round(blob.size/1024)+' KB · '+canvas.width+'×'+canvas.height;
      }catch(error){if(statusNode)statusNode.textContent=error.message;toast(error.message)}
      finally{bitmap?.close?.()}
    });
    $('cloudImageAlt')?.addEventListener('input',()=>{if($('cloudImagePreview'))$('cloudImagePreview').alt=val('cloudImageAlt')||'معاينة صورة المعلم'});
    $('cloudAdminLogoutBtn')?.addEventListener('click',signOut);
    $('cloudContentForm')?.addEventListener('submit',saveEditor);
    $('cloudPreviewBtn')?.addEventListener('click',renderContentPreview);
    $('cloudContentClearBtn')?.addEventListener('click',()=>{
      const type=val('cloudRecordType');['cloudRecordId','cloudContributionId'].forEach(id=>put(id,''));
      ['cloudMediaType','cloudVideoUrl','cloudTitleAr','cloudTitleEn','cloudTitleTr','cloudTitleFr','cloudDetailsAr','cloudDetailsEn','cloudDetailsTr','cloudDetailsFr','cloudLocationAr','cloudLocationEn','cloudLocationTr','cloudLocationFr','cloudDistrictAr','cloudDistrictEn','cloudDistrictTr','cloudDistrictFr','cloudPlaceAr','cloudPlaceEn','cloudPlaceTr','cloudPlaceFr','cloudPeriodAr','cloudPeriodEn','cloudPeriodTr','cloudPeriodFr','cloudCategory','cloudScope','cloudSourceTitle','cloudSourceAuthor','cloudSourcePage','cloudEvidenceLevel','cloudUrl','cloudSource','cloudSourceUrl','cloudImportanceAr','cloudImportanceEn','cloudImportanceTr','cloudImportanceFr','cloudImageUrl','cloudImageAlt','cloudImageAltEn','cloudImageAltTr','cloudImageAltFr','cloudImageCaptionAr','cloudImageCaptionEn','cloudImageCaptionTr','cloudImageCaptionFr','cloudImageCategory','cloudImagePhotographer','cloudImageCredit','cloudImageLicense','cloudImageSourceUrl','cloudLinkPlacement','cloudSocialPlatform','cloudElevation','cloudLatitude','cloudLongitude'].forEach(id=>put(id,''));
      put('cloudRecordType',type);put('cloudMediaType','image');if($('cloudVideoFile'))$('cloudVideoFile').value='';if($('cloudImageVerified'))$('cloudImageVerified').checked=false;if($('cloudImageFile'))$('cloudImageFile').value='';updateImagePreview('');$('cloudImageCompressionStatus')?.replaceChildren();$('cloudPreviewContent')?.replaceChildren();$('cloudPreviewPanel')?.classList.add('hidden');
    });
    $('cloudRefreshBtn')?.addEventListener('click',async()=>{
      if(workerToken){
        try{documentData=await publicFetch();saveCache();applyCached();renderAdminList();if(workerUser?.role==='super_admin'){await loadWorkerAdminData();await loadCommunitySubmissions();await loadDirectRequests();await loadVisitorMedia();await loadPublishedVisitorMedia();await loadCommunityReports();await loadAutoPublished();await loadGoldPartnerRequests()}status('تم تحديث لوحة المشرف.',false)}catch(error){status(error.message,true)}
      }else await sync(false);
    });
    $('cloudTranslateBtn')?.addEventListener('click',async()=>{
      const v=formValues();
      try{await fillTranslations(v);['Ar','En','Tr','Fr'].forEach(s=>{const l=s.toLowerCase();put('cloudTitle'+s,v.title[l]);put('cloudDetails'+s,v.details[l]);put('cloudLocation'+s,v.location[l]);put('cloudDistrict'+s,v.district[l]);put('cloudPlace'+s,v.place[l]);put('cloudPeriod'+s,v.period[l]);put('cloudImportance'+s,v.importance[l])});toast('اكتملت الترجمة الآلية. راجع النصوص قبل النشر.')}
      catch(error){toast(error.message)}
    });
    $('cloudContentList')?.addEventListener('click',event=>{
      const button=event.target.closest('[data-cloud-action]');if(!button||!isAdmin())return;
      const id=button.dataset.cloudId;
      const entry=buildAdminRows().find(x=>String(x.row.id)===id);
      if(!entry)return;
      if(button.dataset.cloudAction==='edit'){
        switchAdminTab('content');
        put('cloudRecordId',entry.row.id);
        fillEditor(entry.row,entry.type);
        document.getElementById('cloudContentEditor')?.scrollIntoView({behavior:'smooth',block:'start'});
      }else if(button.dataset.cloudAction==='delete')deleteRecord(id,entry.type,false);
      else if(button.dataset.cloudAction==='reset')deleteRecord(id,entry.type,true);
    });
  }
  async function importBackup(value){
    if(!isAdmin())throw new Error('سجّل الدخول إلى بوابة المشرفين قبل استعادة النسخة السحابية.');
    if(!value||value.schemaVersion!==1||!Object.values(TABLES).every(key=>Array.isArray(value[key])))throw new Error('بنية نسخة GitHub CMS غير صالحة.');
    const imported=normalizeDocument(value);
    await mutateRepository(draft=>{
      for(const key of Object.values(TABLES))draft[key]=deepCopy(imported[key]||[]);
    },'Restore Hubaish live content backup');
  }
  function start(){
    if(started)return;started=true;
    localStorage.removeItem('hubaish_direct_github_token');localStorage.removeItem('hubaish_worker_url');
    applyCached();bind();setTimeout(applyCached,0);
    if(navigator.onLine){sync(true);refreshAdminConnection()}
    window.setInterval(()=>{if(document.visibilityState==='visible'){sync(true);refreshSetupStatus();window.HubaishKnowledge?.load?.()}},15000);
    window.addEventListener('online',()=>{sync(true);refreshAdminConnection()});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){sync(true);if(document.getElementById('view-more')?.dataset.activeMoreTab==='admin')refreshAdminConnection()}});
    renderAdminList();adminStatus();restoreWorkerSession();
  }
  window.HubaishAdminRequests={refresh:loadDirectRequests};
  window.HubaishCloud={
    start,isAdmin,applyCached,sync,signOut,refreshAdminConnection,
    submitCommunitySubmission,submitVisitorMedia,submitVisitorVideo,getPublishedCommunitySubmissions,
    publicAttachmentUrl:id=>DEFAULT_WORKER_URL+'/public/community-submissions/attachment?id='+encodeURIComponent(id),
    getDistrictUpdates:districtUpdates,
    getDistrictProfile:districtProfile,
    exportData:()=>deepCopy(documentData),
    importBackup,
    isConfigured:()=>true
  };
})();