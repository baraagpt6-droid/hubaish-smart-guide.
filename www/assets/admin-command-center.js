'use strict';
(() => {
  const WORKER='https://hubaish-cms.baraagpt6.workers.dev';
  const $=id=>document.getElementById(id);
  const labels={contributions:'المساهمات التراثية',gulf_fazaa:'الفزعة والمناسبات',gulf_harvest:'خيرات حبيش والنقل',gulf_trader:'التجار والرعاة',gulf_creator:'لوحة شرف المبدعين',listingsAndJobs:'الإعلانات والوظائف',schoolsAndServices:'المدارس والخدمات',photosAndVideos:'الصور والفيديوهات',media_photo:'صورة للمراجعة',media_video:'فيديو للمراجعة',media_account:'صورة لمعلم سياحي'};
  let records=[],filter='pending',loading=false,category='all',previewUrls=[];
  const token=()=>sessionStorage.getItem('hubaish_worker_session')||localStorage.getItem('hubaish_worker_session')||'';
  const user=()=>{try{return JSON.parse(sessionStorage.getItem('hubaish_worker_user')||localStorage.getItem('hubaish_worker_user')||'null')}catch{return null}};
  const active=()=>!!token()&&user()?.role==='super_admin'&&!$('cloudAdminPanel')?.classList.contains('hidden');
  const node=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=String(text);return el};
  const esc=value=>String(value??'').replace(/[\u0000-\u001F\u007F]/g,' ').trim().slice(0,1200);
  async function api(path,options={}){
    const headers={Accept:'application/json',...(options.headers||{})};if(token())headers.Authorization='Bearer '+token();
    const response=await fetch(WORKER+path,{...options,headers,cache:'no-store',signal:AbortSignal.timeout(15000)});
    const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'تعذر إكمال الطلب ('+response.status+').');return data;
  }
  async function apiBlob(path){
    const headers={Accept:'*/*'};if(token())headers.Authorization='Bearer '+token();
    const response=await fetch(WORKER+path,{headers,cache:'no-store',signal:AbortSignal.timeout(30000)});
    if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data.error||'تعذرت معاينة ملف الوسائط ('+response.status+').')}
    return response.blob();
  }
  function queuePath(item){return item.section==='contributions'?'/admin/contributions':item.section==='gulf'?'/admin/gulf-community':'/admin/smart-listings'}
  function showMessage(message){const status=$('smartAdminDiagnosticsStatus');if(status)status.textContent=message}
  function renderSummary(counts){
    const root=$('smartAdminQueueSummary');if(!root)return;root.replaceChildren();
    const groups=[['contributions',counts.contributions,'contributions'],['gulf_fazaa',counts.fazaa,'fazaa'],['gulf_harvest',counts.harvest,'harvest'],['gulf_trader',counts.trader,'trader'],['gulf_creator',counts.creator,'creator'],['listingsAndJobs',counts.listingsAndJobs,'listingsAndJobs'],['schoolsAndServices',counts.schoolsAndServices,'schoolsAndServices'],['photosAndVideos',counts.photosAndVideos,'photosAndVideos']];
    groups.forEach(([key,value,categoryKey])=>{
      const card=node('button','smart-admin-stat-card');card.type='button';card.dataset.queueCategory=categoryKey;
      card.setAttribute('aria-pressed',String(category===categoryKey));
      card.append(node('small','',labels[key]),node('strong','',value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value))?String(Number(value)):'—'));
      card.addEventListener('click',()=>setCategory(categoryKey));root.append(card);
    });
    const keys=['contributions','fazaa','harvest','trader','creator','listingsAndJobs','schoolsAndServices','photosAndVideos'];
    const known=keys.every(key=>typeof counts[key]==='number'&&Number.isFinite(counts[key]));
    window.HubaishUpdateAdminShortcutCounts?.(known?counts:{});
  }
  async function loadSummary(){try{const result=await api('/admin/queue-summary');renderSummary(result.counts||{});return true}catch(error){const root=$('smartAdminQueueSummary');if(root)root.replaceChildren(node('p','empty-state smart-admin-queue-error','تعذر جلب العدادات — أعد المحاولة بعد التحقق من الاتصال.'));showMessage('تعذر تحميل عدادات المراجعة. '+error.message);return false}}
  function categoryMatches(item){
    if(category==='all')return true;
    if(category==='contributions')return item.section==='contributions';
    if(category==='fazaa')return item.section==='gulf'&&item.entityType==='gulf_fazaa';
    if(category==='harvest')return item.section==='gulf'&&item.entityType==='gulf_harvest';
    if(category==='trader')return item.section==='gulf'&&item.entityType==='gulf_trader';
    if(category==='creator')return item.section==='gulf'&&item.entityType==='gulf_creator';
    if(category==='listingsAndJobs')return item.section==='listings';
    if(category==='schoolsAndServices')return ['school','service','facility'].includes(String(item.type||item.entityType||'').toLowerCase());
    if(category==='photosAndVideos')return item.section==='media';
    return false;
  }
  function setCategory(next){
    category=category===next?'all':next;
    $('smartAdminQueueSummary')?.querySelectorAll('[data-queue-category]').forEach(card=>card.setAttribute('aria-pressed',String(card.dataset.queueCategory===category)));
    renderQueue();
  }
  function filteredRecords(){
    const query=esc($('smartAdminQueueSearch')?.value||'').toLocaleLowerCase();
    return records.filter(item=>categoryMatches(item)&&(!query||[item.title,item.placeName,item.name,item.uzlahName,item.location,item.type,item.category].filter(Boolean).join(' ').toLocaleLowerCase().includes(query)));
  }
  function makeButton(label,cls,handler){
    const button=node('button',cls,label);button.type='button';button.addEventListener('click',()=>handler(button));return button;
  }
  async function moderationAction(item,status,edit=null){
    const sendPush=status==='approved'&&$('smartAdminSendPush')?.checked===true;
    if(item.recordKind==='visitor_media')return api('/review/photo-submissions',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,action:status==='approved'?'approve':'reject'})});
    if(item.recordKind==='account_media')return api('/identity/admin/review',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,type:'media',action:status==='approved'?'approve':'reject'})});
    return api(queuePath(item),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,type:item.type,status,edit,sendPush})});
  }
  function renderQueue(){
    const root=$('smartAdminUnifiedQueue');if(!root)return;previewUrls.forEach(url=>URL.revokeObjectURL(url));previewUrls=[];root.replaceChildren();
    const rows=filteredRecords();
    if(!rows.length){const empty=filter==='pending'?'لا توجد طلبات معلّقة حالياً.':filter==='all'?'لا توجد طلبات في السجل.':'لا توجد عناصر في هذه الحالة.';root.append(node('p','empty-state',$('smartAdminQueueSearch')?.value?'لا توجد نتائج مطابقة.':empty));return}
    rows.forEach(item=>{
      const card=node('article','smart-admin-record smart-admin-unified-record'),head=node('div','smart-admin-record-head');
      const title=node('strong','',item.title||item.placeName||item.name||'سجل مجتمع');
      const badge=node('span','smart-admin-record-tag',labels[item.entityType]||item.type||'مساهمة');
      head.append(title,badge);card.append(head);
      const stamp=item.createdAt?new Date(item.createdAt).toLocaleString('ar-YE',{dateStyle:'short',timeStyle:'short'}):'';
      card.append(node('small','',[item.uzlahName||item.location,item.status==='pending'?'قيد المراجعة':item.status==='approved'?'منشور':item.status==='rejected'?'مرفوض':'موثّق',stamp].filter(Boolean).join(' · ')));
      const body=item.body||item.description||'';if(body)card.append(node('p','',body));
      if(item.section==='media'){
        const details=[item.mediaType==='video'?'فيديو': 'صورة',item.attachment?.name,item.mimeType||item.attachment?.mimeType,item.byteSize?Math.round(item.byteSize/1024)+' كيلوبايت':''].filter(Boolean).join(' · ');
        card.append(node('small','smart-admin-media-meta',details));
        if(item.photographer)card.append(node('small','smart-admin-media-meta','المصوّر: '+item.photographer));
        if(item.license)card.append(node('small','smart-admin-media-meta','الرخصة: '+item.license));
        if(item.metadata?.attribution)card.append(node('small','','النسبة: '+item.metadata.attribution));
        const frame=node('div','smart-admin-media-preview');card.append(frame);
        if(item.recordKind==='account_media'){
          api('/identity/media?id='+encodeURIComponent(item.id))
            .then(data=>{if(frame.isConnected&&data?.dataUrl){const image=node('img','','');image.src=data.dataUrl;image.alt=item.title||'صورة لمعلم سياحي';image.loading='lazy';frame.append(image)}else if(frame.isConnected)frame.textContent='لا تتوفر معاينة لهذه الصورة.'})
            .catch(()=>{if(frame.isConnected)frame.textContent='تعذرت معاينة الصورة من الخادم.'});
        }else if(item.recordKind==='visitor_media'){
          const previewPath=item.previewPath||'';
          if(previewPath){
            apiBlob(previewPath).then(blob=>{
              if(!frame.isConnected)return;
              const url=URL.createObjectURL(blob);previewUrls.push(url);
              const media=node(item.mediaType==='video'?'video':'img','');
              media.src=url;
              if(item.mediaType==='video'){media.controls=true;media.preload='metadata';media.playsInline=true;media.setAttribute('aria-label','معاينة الفيديو قبل الاعتماد')}
              else{media.alt=item.title||'صورة للمراجعة';media.loading='lazy'}
              frame.append(media);
            }).catch(()=>{if(frame.isConnected)frame.textContent='تعذرت معاينة الملف من الخادم.'});
          }else if(item.mediaUrl&&item.mediaType==='video'){
            const video=node('video','');video.src=item.mediaUrl;video.controls=true;video.preload='metadata';video.playsInline=true;video.referrerPolicy='no-referrer';video.setAttribute('aria-label','معاينة الفيديو من الرابط المباشر');frame.append(video);
          }else if(item.mediaUrl){
            const link=node('a','btn-sm','فتح ملف الوسائط');link.href=item.mediaUrl;link.target='_blank';link.rel='noopener noreferrer';frame.append(link);
          }else frame.textContent='لم يُرفق ملف قابل للمعاينة.';
        }
      }
      if(item.source)card.append(node('small','','المصدر: '+item.source));
      const actions=node('div','card-actions smart-admin-actions');
      if(item.status==='pending'){
        actions.append(makeButton(item.section==='media'?'اعتماد وإضافة للمعرض':'اعتماد ونشر','btn-primary',async button=>{
          button.disabled=true;try{const result=await moderationAction(item,'approved');showMessage(result.push?.delivered?'تم النشر وإرسال الإشعار.':'تم اعتماد السجل.');await reload()}catch(error){showMessage(error.message)}finally{button.disabled=false}
        }));
        if(item.section!=='media')actions.append(makeButton('تعديل سريع','btn-sm',async button=>{
          const title=window.prompt('العنوان',String(item.title||item.placeName||item.name||''));if(title===null)return;
          const text=window.prompt('النص والتفاصيل',String(body));if(text===null)return;
          if(!title.trim()||text.trim().length<8){showMessage('العنوان والتفاصيل مطلوبان.');return}
          button.disabled=true;try{await moderationAction(item,'approved',{title,body:text});showMessage('تم تعديل السجل واعتماده.');await reload()}catch(error){showMessage(error.message)}finally{button.disabled=false}
        }));
        actions.append(makeButton('رفض','btn-sm',async button=>{
          if(!window.confirm('هل تريد رفض هذا السجل؟'))return;button.disabled=true;
          try{await moderationAction(item,'rejected');showMessage('تم رفض السجل.');await reload()}catch(error){showMessage(error.message)}finally{button.disabled=false}
        }));
      }
      if(item.section!=='media')actions.append(makeButton('توثيق بالشارة الذهبية','btn-sm',async button=>{
        button.disabled=true;
        const entityType=item.entityType||'heritage',verifiedType=item.section==='gulf'?'heritage':item.type==='marketplace'?'store':item.type==='job'?'service':item.type==='service'?'service':'heritage';
        try{
          await api('/admin/verified',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
            entityId:String(item.id),entityType,name:esc(item.title||item.placeName||item.name||'جهة موثقة').slice(0,180),
            uzlahName:esc(item.uzlahName||item.location||'').slice(0,120),verifiedType,verifiedNote:'تم التحقق من خلال بوابة المشرف الذكية.',isVerified:true
          })});
          showMessage('تم حفظ التوثيق بالشارة الذهبية.');await reload();
        }catch(error){showMessage(error.message)}finally{button.disabled=false}
      }));
      if(item.section!=='media')actions.append(makeButton('حذف نهائي','btn-sm',async button=>{
        if(!window.confirm('سيُحذف هذا السجل نهائياً من قاعدة البيانات والنسخة الاحتياطية. لا يمكن التراجع عن الحذف. هل تريد المتابعة؟'))return;
        button.disabled=true;
        try{
          await api(queuePath(item),{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:item.id,type:item.type})});
          showMessage('تم حذف السجل نهائياً.');await reload();
        }catch(error){showMessage(error.message)}finally{button.disabled=false}
      }));
      card.append(actions);root.append(card);
    });
  }
  async function reload(){
    if(loading||!active())return;loading=true;filter=$('smartAdminQueueFilter')?.value||'pending';
    const root=$('smartAdminUnifiedQueue');if(root)root.replaceChildren(node('p','empty-state','يجري تحميل السجلات…'));
    try{
      const [response]=await Promise.all([api('/admin/moderation?status='+encodeURIComponent(filter)),loadSummary()]);
      records=Array.isArray(response.items)?response.items:[];renderQueue();
      if(response.listDegraded===true){
        const root=$('smartAdminUnifiedQueue');
        if(root)root.prepend(node('p','small smart-admin-queue-error','بعض السجلات القديمة لم تُحمّل بالكامل. سبب القراءة: '+String(response.listIssue||'مصدر التخزين غير متاح')+'. ستظل سجلات D1 المعروضة متاحة.'));
      }
    }catch(error){if(root){const message=node('p','small smart-admin-queue-error','تعذر جلب القائمة — أعد المحاولة. '+error.message);root.replaceChildren(message,makeButton('إعادة المحاولة','btn-sm',()=>void reload()))}}
    finally{loading=false}
  }
  async function diagnostics(){
    if(!active())return;
    try{
      const data=await api('/admin/market-rates/status'),root=$('smartAdminDiagnostics');if(!root)return;root.replaceChildren();
      [['اتصال D1',data.d1Ok?'متصل':'غير متاح'],['اتصال KV',data.kvOk?'متصل':'غير متاح'],['الأجهزة المشتركة',data.pushSubscribers===null?'—':String(data.pushSubscribers)],['تحديث الأسعار',data.marketRates?.status==='fresh'?'حديث':data.marketRates?.status==='stale'?'قديم':'غير متاح']].forEach(([label,value])=>root.append(node('div','smart-admin-diagnostic-row',label+' · '+value)));
      const source=data.marketRates?.sourceName||'المصدر لم يجلب تقريراً حديثاً',date=data.marketRates?.sourceDate||'لا يوجد تاريخ تقرير',fetched=data.marketRates?.fetchedAt?new Date(data.marketRates.fetchedAt).toLocaleString('ar-YE',{dateStyle:'short',timeStyle:'short'}):'لا يوجد وقت جلب';
      root.append(node('small','',source+' · التقرير '+date+' · آخر جلب '+fetched));
      if(data.lastAttempt){
        const attempt=data.lastAttempt;
        const result=attempt.status==='completed'?'اكتمل الجلب':attempt.status==='failed'?'فشل الجلب':attempt.status==='fetching'?'جارٍ الجلب':'لم يبدأ الجلب';
        const details=[result,attempt.attemptedAt?new Date(attempt.attemptedAt).toLocaleString('ar-YE',{dateStyle:'short',timeStyle:'short'}):'',attempt.error||''].filter(Boolean).join(' · ');
        root.append(node('small','',details));
      }
      const status=$('smartAdminDiagnosticsStatus');if(status)status.textContent='آخر فحص '+new Date(data.checkedAt).toLocaleString('ar-YE',{dateStyle:'short',timeStyle:'short'});
    }catch(error){showMessage('فشل فحص النظام: '+error.message)}
  }
  async function refreshRates(){
    const button=$('smartAdminRatesRefresh'),status=$('smartAdminRatesStatus');if(button)button.disabled=true;if(status)status.textContent='يجري طلب تقرير المصدر…';
    try{const data=await api('/admin/market-rates/refresh',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'});if(status)status.textContent='تم جلب التقرير · '+(data.marketRates?.sourceName||'المصدر')+' · '+(data.marketRates?.sourceDate||'')}
    catch(error){if(status)status.textContent=error.message}
    finally{if(button)button.disabled=false;await diagnostics();window.HubaishCommunityRatesRefresh?.()}
  }
  function decodeVapid(value){
    const padding='='.repeat((4-value.length%4)%4),raw=atob((value+padding).replace(/-/g,'+').replace(/_/g,'/'));
    return Uint8Array.from(raw,char=>char.charCodeAt(0));
  }
  async function pushTest(){
    const button=$('smartAdminPushTest'),status=$('smartAdminPushTestStatus');if(button)button.disabled=true;
    try{
      if(!('Notification'in window)||!('serviceWorker'in navigator)||!('PushManager'in window))throw new Error('هذا المتصفح لا يدعم الإشعارات.');
      let permission=Notification.permission;if(permission==='default')permission=await Notification.requestPermission();
      if(permission!=='granted')throw new Error('لم يتم منح إذن الإشعارات.');
      const keyData=await api('/api/push/public-key');if(!keyData.configured||!keyData.publicKey)throw new Error('مفاتيح VAPID غير مهيأة على السيرفر.');
      const registration=await navigator.serviceWorker.ready;let subscription=await registration.pushManager.getSubscription();
      if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeVapid(keyData.publicKey)});
      await api('/api/push/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(subscription.toJSON())});
      await api('/admin/push/test',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:subscription.endpoint})});
      if(status)status.textContent='تم إرسال إشعار الاختبار إلى هذا الجهاز.';
    }catch(error){if(status)status.textContent=error.message}
    finally{if(button)button.disabled=false;await diagnostics()}
  }
  function previewAlert(){
    const form=$('smartAdminAlertForm'),preview=$('smartAdminAlertPreview');if(!form||!preview)return;
    preview.replaceChildren(node('strong','',form.elements.namedItem('title')?.value||'عنوان التنبيه'),node('p','',form.elements.namedItem('body')?.value||'ستظهر معاينة التنبيه هنا.'));
  }
  function exportQueueCsv(){
    const rows=filteredRecords();
    if(!rows.length){showMessage('لا توجد سجلات مطابقة للتصدير.');return}
    const columns=[
      ['title','العنوان'],['entityType','التصنيف'],['location','الموقع أو العزلة'],
      ['status','الحالة'],['createdAt','تاريخ الإرسال'],['body','التفاصيل'],['source','المصدر']
    ];
    const value=(item,key)=>{
      if(key==='title')return item.title||item.placeName||item.name||'';
      if(key==='entityType')return labels[item.entityType]||item.type||'';
      if(key==='location')return item.uzlahName||item.location||'';
      if(key==='createdAt')return item.createdAt||item.submittedAt||'';
      return item[key]??'';
    };
    const cell=input=>'"'+String(input??'').replace(/\r?\n/g,' ').replace(/"/g,'""')+'"';
    const csv='\uFEFF'+[
      columns.map(([,label])=>cell(label)).join(','),
      ...rows.map(item=>columns.map(([key])=>cell(value(item,key))).join(','))
    ].join('\r\n');
    const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
    const url=URL.createObjectURL(blob),link=node('a','','');
    link.href=url;link.download='hubaish-review-'+new Date().toISOString().slice(0,10)+'.csv';
    document.body.append(link);link.click();link.remove();
    window.setTimeout(()=>URL.revokeObjectURL(url),1500);
    showMessage('تم تجهيز ملف CSV للسجلات الظاهرة. يمكن فتحه في Google Sheets.');
  }
  function bind(){
    const panel=$('cloudAdminPanel');if(!panel)return;
    $('smartAdminReviewerMode')?.addEventListener('click',event=>{
      const enabled=panel.classList.toggle('is-simple-reviewer');
      event.currentTarget.setAttribute('aria-pressed',String(enabled));
      event.currentTarget.textContent=enabled?'إغلاق وضع المراجع المبسّط':'مراجع محتوى مبسّط';
      if(enabled)$('smartAdminUnifiedQueue')?.scrollIntoView({behavior:'smooth',block:'start'});
    });
    $('smartAdminQueueExport')?.addEventListener('click',exportQueueCsv);
    $('smartAdminQueueFilter')?.addEventListener('change',reload);
    $('smartAdminQueueSearch')?.addEventListener('input',renderQueue);
    $('smartAdminQueueRefresh')?.addEventListener('click',reload);
    $('smartAdminDiagnosticsRefresh')?.addEventListener('click',diagnostics);
    $('smartAdminRatesRefresh')?.addEventListener('click',refreshRates);
    $('smartAdminPushTest')?.addEventListener('click',pushTest);
    $('smartAdminAlertForm')?.addEventListener('input',previewAlert);previewAlert();
    const sync=()=>{if(active()){void reload();void diagnostics()}};
    new MutationObserver(sync).observe(panel,{attributes:true,attributeFilter:['class']});sync();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();
