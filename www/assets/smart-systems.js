'use strict';
(() => {
  const WORKER='https://hubaish-cms.baraagpt6.workers.dev';
  const QUEUE_KEY='hb_contributions_queue';
  const ALERT_SEEN_KEY='hb_alerts_seen_v1';
  const $=id=>document.getElementById(id);
  const ALERT_CATEGORIES={emergency:'الطوارئ والأمطار',health:'الصيدليات والمراكز الصحية',fx:'أسعار الصرف',community:'المجتمع والخدمات'};
  let alerts=[],activeAlertCategory='all',verified=new Map(),refreshPromise=null,previousAlertIds=new Set();
  const verifiedOnly={market:false,services:false};
  const safe=(value,max=500)=>String(value??'').replace(/[\u0000-\u001F\u007F]/g,' ').replace(/<[^>]*>/g,' ').trim().slice(0,max);
  function readQueue(){try{const rows=JSON.parse(localStorage.getItem(QUEUE_KEY)||'[]');return Array.isArray(rows)?rows.filter(row=>row&&row.id&&row.payload).slice(-50):[]}catch{return[]}}
  function writeQueue(rows){try{localStorage.setItem(QUEUE_KEY,JSON.stringify(rows.slice(-50)));return true}catch{return false}}
  function token(){return sessionStorage.getItem('hubaish_worker_session')||localStorage.getItem('hubaish_worker_session')||''}
  async function api(path,options={},timeout=12000){
    const headers={Accept:'application/json',...(options.headers||{})};if(token())headers.Authorization='Bearer '+token();
    const response=await fetch(WORKER+path,{...options,headers,cache:'no-store',signal:AbortSignal.timeout(timeout)});
    const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||'تعذر إكمال الطلب ('+response.status+').');return data;
  }
  function toast(message){const node=$('toast');if(node){node.textContent=message;node.classList.add('show');window.setTimeout(()=>node.classList.remove('show'),3600)}}
  function el(tag,className,text){const node=document.createElement(tag);if(className)node.className=className;if(text!==undefined)node.textContent=text;return node}
  function labelField(form,labelText,name,control,required=false){
    const label=el('label','',labelText);control.name=name;if(required)control.required=true;label.append(control);form.append(label);return control;
  }
  function modalMarkup(){
    if($('smartHeritageContributionModal'))return;
    const backdrop=el('div','modal-backdrop smart-contribution-backdrop');backdrop.id='smartHeritageContributionModal';backdrop.hidden=true;
    const sheet=el('section','modal-sheet smart-contribution-sheet');sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-labelledby','smartContributionTitle');sheet.dir='rtl';
    const head=el('header','modal-head'),headCopy=el('div'),heading=el('strong','', 'ساهم في تصحيح أو إضافة معلومة'),subtitle=el('p','small muted','تصل المساهمة إلى مراجعة المشرف ولا تُنشر قبل اعتمادها.');
    heading.id='smartContributionTitle';headCopy.append(heading,subtitle);
    const close=el('button','btn-sm','×');close.type='button';close.dataset.smartClose='true';close.setAttribute('aria-label','إغلاق');head.append(headCopy,close);
    const form=el('form','smart-contribution-form');form.id='smartHeritageContributionForm';
    const place=labelField(form,'اسم المعلم','placeName',el('input'),true);place.maxLength=180;
    const districtSelect=el('select');districtSelect.name='uzlahChoice';districtSelect.append(new Option('اختر العزلة',''));
    labelField(form,'العزلة', 'uzlahChoice',districtSelect);
    const district=labelField(form,'أو اكتب اسم العزلة','uzlahName',el('input'),false);district.maxLength=120;
    const type=el('select');type.append(new Option('تصحيح معلومة أو بلاغ حقوق / طلب نسبة لمؤلف','correction'),new Option('إضافة تفاصيل تاريخية أو معمارية','history'),new Option('تحديث موقع أو خدمة','service'),new Option('اقتراح صورة أو وثيقة','image'));
    labelField(form,'نوع المساهمة','type',type,true);
    const body=el('textarea');body.rows=4;body.minLength=12;body.maxLength=5000;labelField(form,'النص المقترح','body',body,true);
    const source=labelField(form,'المرجع أو المصدر','source',el('input'));source.maxLength=1000;source.placeholder='اسم كتاب أو رابط مصدر موثوق';
    const name=labelField(form,'الاسم أو الصفة (اختياري)','name',el('input'));name.maxLength=120;
    const honey=el('label','smart-contribution-honey','اترك هذا الحقل فارغاً');const website=el('input');website.name='website';website.tabIndex=-1;website.autocomplete='off';honey.append(website);form.append(honey);
    const progress=el('div','smart-contribution-progress');progress.hidden=true;const bar=el('span'),fill=el('i');bar.append(fill);progress.append(bar,el('small','','جارٍ إرسال المساهمة…'));
    const status=el('p','smart-contribution-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const actions=el('div','smart-contribution-actions'),submit=el('button','btn-primary','إرسال للمراجعة'),cancel=el('button','btn-secondary','إلغاء');submit.type='submit';cancel.type='button';cancel.dataset.smartClose='true';actions.append(submit,cancel);form.append(progress,status,actions);
    const success=el('div','smart-contribution-success');success.hidden=true;success.append(el('span','smart-success-check','✓'),el('strong','','تم استلام مساهمتك'),el('p','','ستراجعها إدارة الدليل قبل النشر.'));
    const whatsapp=el('button','btn-secondary','إرسال صورة أو وثيقة داعمة عبر واتساب');whatsapp.type='button';whatsapp.dataset.smartWhatsapp='true';success.append(whatsapp);
    sheet.append(head,form,success);backdrop.append(sheet);document.body.append(backdrop);
  }
  function fillDistricts(select){
    const rows=window.HubaishCatalog?.districts||[];
    rows.forEach(row=>{const name=Array.isArray(row)?row[0]:row?.name||row?.district_name_ar||row;if(!name)return;select.append(new Option(String(name),String(name)))});
  }
  function openContribution(placeName='',uzlahName=''){
    modalMarkup();const modal=$('smartHeritageContributionModal'),form=$('smartHeritageContributionForm');
    form.elements.namedItem('placeName').value=safe(placeName,180);
    form.elements.namedItem('uzlahName').value=safe(uzlahName,120);
    form.elements.namedItem('uzlahChoice').value='';
    form.hidden=false;modal.querySelector('.smart-contribution-success').hidden=true;modal.hidden=false;modal.classList.add('open');document.body.classList.add('modal-open');
    form.elements.namedItem('placeName').focus({preventScroll:true});
  }
  function closeContribution(){
    const modal=$('smartHeritageContributionModal');if(!modal||modal.hidden)return;
    modal.classList.add('is-closing');
    window.setTimeout(()=>{modal.classList.remove('open','is-closing');modal.hidden=true;document.body.classList.remove('modal-open')},220);
  }
  function cardContext(card){
    const heading=card?.querySelector('.item-title,.knowledge-card-title,h3,h4,strong');
    const meta=safe(card?.textContent,1200),match=meta.match(/(?:العزلة|عزلة|القرية|الموقع)\s*[:：]\s*([^·|،\n]+)/);
    return {placeName:safe(card?.dataset.placeName||card?.dataset.knowledgeTitle||heading?.textContent,180),uzlahName:safe(card?.dataset.uzlahName||match?.[1]||'',120)};
  }
  function addContributionButton(card){
    if(!card||card.dataset.smartContributionReady==='true')return;
    const context=cardContext(card);if(!context.placeName)return;
    const actions=card.querySelector('.card-actions,.market-card-actions,.service-card-actions')||card;
    const button=el('button','btn-sm smart-contribute-button','✎ تصحيح أو إضافة معلومة أو بلاغ حقوق');button.type='button';
    button.addEventListener('click',()=>openContribution(context.placeName,context.uzlahName));actions.append(button);card.dataset.smartContributionReady='true';
  }
  function attachContributionButtons(){
    document.querySelectorAll('#knowledgePublicPlacesList .knowledge-card,#placesList .item-card,#districtAtlas .item-card,#knowledgePublicPlacesList article').forEach(addContributionButton);
    const panel=$('communityContributePanel');
    if(panel&&!panel.querySelector('[data-smart-community-open]')){
      const button=el('button','btn-secondary','✎ تصحيح أو إضافة معلومة أو بلاغ حقوق');button.type='button';button.dataset.smartCommunityOpen='true';
      button.addEventListener('click',()=>openContribution());panel.querySelector('.community-share-actions')?.append(button);
    }
  }
  function showContributionSuccess(payload,queued=false){
    const modal=$('smartHeritageContributionModal'),form=$('smartHeritageContributionForm'),success=modal.querySelector('.smart-contribution-success');
    form.hidden=true;success.hidden=false;success.querySelector('p').textContent=queued?'حُفظت المساهمة على جهازك وستُرسل تلقائياً عند عودة الاتصال.':'ستراجعها إدارة الدليل قبل النشر.';
    modal.dataset.whatsappMessage='السلام عليكم، أريد إرسال صورة أو وثيقة داعمة لمساهمة تراثية في دليل حبيش.'+
      '\nالمعلم: '+payload.placeName+'\nالعزلة: '+payload.uzlahName+'\nنوع المساهمة: '+payload.type;
    success.querySelector('[data-smart-whatsapp]').hidden=payload.type!=='image';
  }
  async function submitContribution(event){
    event.preventDefault();const form=event.currentTarget,data=new FormData(form),value=(name,max)=>safe(data.get(name),max);
    const payload={id:crypto.randomUUID(),type:value('type',20),placeName:value('placeName',180),uzlahName:value('uzlahChoice',120)||value('uzlahName',120),
      body:value('body',5000),title:value('placeName',180),source:value('source',1000),name:value('name',120),website:value('website',200)};
    const status=form.querySelector('.smart-contribution-status'),progress=form.querySelector('.smart-contribution-progress'),submit=form.querySelector('button[type="submit"]');
    if(!payload.uzlahName){status.textContent='اختر العزلة أو اكتب اسمها.';return}
    submit.disabled=true;progress.hidden=false;status.textContent='جارٍ إرسال المساهمة…';
    try{
      if(!navigator.onLine)throw new Error('OFFLINE');
      await api('/api/contributions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)},15000);
      showContributionSuccess(payload);
    }catch(error){
      if(error.message==='OFFLINE'||/failed to fetch|networkerror|load failed|fetch failed|timed out|abort/i.test(String(error.message))){
        const queue=readQueue();queue.push({id:payload.id,payload,queuedAt:Date.now()});
        if(!writeQueue(queue)){status.textContent='تعذر حفظ المساهمة محلياً. حرر مساحة في الجهاز ثم أعد المحاولة.';return}
        showContributionSuccess(payload,true);
      }else status.textContent=error.message||'تعذر إرسال المساهمة. حاول مجدداً.';
    }finally{submit.disabled=false;progress.hidden=true}
  }
  async function flushQueue(){
    if(!navigator.onLine)return;const queue=readQueue();if(!queue.length)return;const remaining=[];
    for(const item of queue){try{await api('/api/contributions',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(item.payload)},15000)}catch{remaining.push(item)}}
    writeQueue(remaining);if(queue.length!==remaining.length)toast('تم إرسال '+(queue.length-remaining.length)+' مساهمة محفوظة من وضع عدم الاتصال.');
  }
  async function subscribePush(){
    if(!('serviceWorker'in navigator)||!('PushManager'in window)||Notification.permission!=='granted')return false;
    const config=await api('/api/push/public-key');if(!config.configured||!config.publicKey)return false;
    const registration=await navigator.serviceWorker.ready;let subscription=await registration.pushManager.getSubscription();
    if(!subscription){
      const key=Uint8Array.from(atob(config.publicKey.replace(/-/g,'+').replace(/_/g,'/')+'==='.slice((config.publicKey.length+3)%4)),c=>c.charCodeAt(0));
      subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    }
    await api('/api/push/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(subscription.toJSON())});return true;
  }
  async function refreshVerified(){
    try{const response=await api('/api/verified');verified=new Map((response.entities||[]).map(item=>[String(item.entityType)+':'+String(item.entityId),item]));applyVerifiedUi()}catch{}
  }
  function isVerifiedCard(card){
    const id=card.dataset.marketId||card.dataset.serviceId||card.dataset.knowledgeId||'';
    const record=verified.get('marketplace:'+id)||verified.get('service:'+id);
    return !!(record?.isVerified||record?.is_verified||card.querySelector('.market-card-verified,.service-card-verified,[data-verified="true"]')||/موثّق\s*✓/.test(card.textContent));
  }
  function createFilter(root,kind){
    if(kind==='market'||!root||root.querySelector('[data-verified-only]'))return;
    const button=el('button','market-filter smart-verified-filter','الموثّقون فقط ★');button.type='button';button.dataset.verifiedOnly=kind;button.setAttribute('aria-pressed','false');
    button.addEventListener('click',()=>{verifiedOnly[kind]=!verifiedOnly[kind];button.setAttribute('aria-pressed',String(verifiedOnly[kind]));button.classList.toggle('active',verifiedOnly[kind]);applyVerifiedUi()});
    root.append(button);
  }
  function addGoldBadge(card,record){
    if(card.querySelector('.smart-verified-gold'))return;
    const badge=el('span','smart-verified-gold','✓ موثّق');
    badge.title=safe(record.verifiedNote||record.verifiedType||record.verified_type||'جهة موثّقة',300);badge.setAttribute('aria-label',badge.title);
    card.querySelector('.market-card-title,.service-card-title,h3,h4')?.insertAdjacentElement('afterend',badge);
  }
  function applyVerifiedUi(){
    $('marketDirectory')?.querySelectorAll('.market-card').forEach(card=>{
      const record=verified.get('marketplace:'+card.dataset.marketId);if(record?.isVerified||record?.is_verified)addGoldBadge(card,record);
      card.hidden=verifiedOnly.market&&!isVerifiedCard(card);
    });
    $('hubaishServicesList')?.querySelectorAll('.service-card').forEach(card=>{
      const record=verified.get('service:'+card.dataset.serviceId);if(record?.isVerified||record?.is_verified)addGoldBadge(card,record);
      card.hidden=verifiedOnly.services&&!isVerifiedCard(card);
    });
    document.querySelectorAll('#knowledgePublicPlacesList [data-knowledge-id],#placesList [data-knowledge-id],#districtAtlas [data-record-id]').forEach(card=>{
      const id=String(card.dataset.knowledgeId||card.dataset.recordId||'');
      const record=['heritage','school','health_center','transport','service'].map(type=>verified.get(type+':'+id)).find(item=>item?.isVerified||item?.is_verified);
      if(record)addGoldBadge(card,record);
    });
  }
  function updateAlertBadge(){
    const bell=$('updatesBell');if(!bell)return;
    let badge=$('smartAlertsUnreadCount');
    if(!badge){badge=el('span','smart-alert-unread-badge');badge.id='smartAlertsUnreadCount';bell.append(badge)}
    const seen=new Set((()=>{try{return JSON.parse(localStorage.getItem(ALERT_SEEN_KEY)||'[]')}catch{return[]}})());
    const count=alerts.filter(item=>!seen.has(String(item.id))).length;
    badge.hidden=count===0;badge.textContent=count>99?'99+':String(count);
    badge.setAttribute('aria-label',count+' تنبيه غير مقروء');
    bell.classList.toggle('has-smart-alert',count>0);
  }
  function renderAlerts(){
    const host=$('updatesList');if(!host)return;let section=$('smartAlertsFeed');
    if(!section){
      section=el('section','');section.id='smartAlertsFeed';section.dir='rtl';
      const title=el('h4','smart-alerts-title','التنبيهات الحية');
      const filters=el('div','smart-alert-filters'),content=el('div','');content.id='smartAlertsList';
      section.append(title,filters,content);host.insertAdjacentElement('afterend',section);
      Object.entries({all:'الكل',...ALERT_CATEGORIES}).forEach(([key,label])=>{
        const button=el('button','btn-sm',label);button.type='button';button.dataset.alertCategory=key;
        button.addEventListener('click',()=>{activeAlertCategory=key;renderAlerts()});filters.append(button);
      });
    }
    const list=$('smartAlertsList'),filters=section.querySelector('.smart-alert-filters');
    filters?.querySelectorAll('[data-alert-category]').forEach(button=>button.classList.toggle('active',button.dataset.alertCategory===activeAlertCategory));
    list.replaceChildren();
    const visible=activeAlertCategory==='all'?alerts:alerts.filter(item=>item.category===activeAlertCategory);
    const seen=new Set((()=>{try{return JSON.parse(localStorage.getItem(ALERT_SEEN_KEY)||'[]')}catch{return[]}})());
    if(!visible.length)list.append(el('p','empty-state','لا توجد تنبيهات منشورة في هذا التصنيف.'));
    visible.forEach(item=>{
      const card=el('article','smart-alert-card');card.dataset.category=item.category;card.dataset.alertId=String(item.id);
      card.append(el('span','smart-alert-category',ALERT_CATEGORIES[item.category]||'تحديث'),el('strong','',item.title),el('p','',item.body));
      card.append(el('small','',[item.location,item.createdAt?new Date(item.createdAt).toLocaleString('ar'):''].filter(Boolean).join(' · ')));
      if(!seen.has(String(item.id)))card.classList.add('is-unread');
      card.addEventListener('click',()=>{
        seen.add(String(item.id));localStorage.setItem(ALERT_SEEN_KEY,JSON.stringify([...seen].slice(-300)));
        card.classList.remove('is-unread');updateAlertBadge();
      });
      list.append(card);
    });
    updateAlertBadge();
  }
  async function openAlert(alertId){
    const panel=$('updatesPanel'),bell=$('updatesBell');
    if(panel?.hidden)bell?.click();
    await refreshAlerts();
    const target=document.querySelector('[data-alert-id="'+CSS.escape(String(alertId||''))+'"]');
    target?.scrollIntoView({behavior:'smooth',block:'center'});
    target?.classList.add('is-highlighted');
    window.setTimeout(()=>target?.classList.remove('is-highlighted'),1800);
  }
  async function refreshAlerts(){
    if(refreshPromise)return refreshPromise;
    refreshPromise=(async()=>{
      try{
        const response=await api('/api/alerts');alerts=Array.isArray(response.items)?response.items:[];
        const incoming=new Set(alerts.map(item=>String(item.id))),fresh=[...incoming].filter(id=>previousAlertIds.size&&!previousAlertIds.has(id));
        if(fresh.length)$('updatesBell')?.classList.add('has-smart-alert');
        previousAlertIds=incoming;renderAlerts();updateAlertBadge();
      }catch{}finally{refreshPromise=null}
    })();return refreshPromise;
  }
  async function reviewRecord(path,id,status,type=''){
    const body={id,status};if(type)body.type=type;
    return api(path,{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  }
  async function loadCommunityContributions(){
    const root=$('smartAdminContributionList');if(!root)return;
    root.replaceChildren();
    try{
      const response=await api('/admin/contributions');
      const rows=Array.isArray(response.contributions)?response.contributions:[];
      if(!rows.length){root.append(el('p','empty-state','لا توجد مساهمات تراثية تنتظر المراجعة.'));return}
      rows.forEach(item=>{
        const card=el('article','smart-admin-record');
        card.append(el('strong','',item.placeName||item.title||'مساهمة تراثية'));
        card.append(el('small','',String(item.uzlahName||'')+' · '+String(item.type||'')));
        card.append(el('p','',item.body||''));if(item.source)card.append(el('small','', 'المصدر: '+item.source));
        const actions=el('div','card-actions');
        [['approved','اعتماد'],['rejected','رفض']].forEach(([status,label])=>{
          const button=el('button','btn-sm',label);button.type='button';
          button.addEventListener('click',async()=>{button.disabled=true;try{await reviewRecord('/admin/contributions',item.id,status);await loadCommunityContributions()}catch(error){toast(error.message)}finally{button.disabled=false}});
          actions.append(button);
        });
        card.append(actions);root.append(card);
      });
    }catch(error){root.append(el('p','small muted',error.message))}
  }
  async function loadSmartListings(){
    const root=$('smartAdminListingList');if(!root)return;
    root.replaceChildren();
    try{
      const response=await api('/admin/smart-listings');
      const rows=Array.isArray(response.submissions)?response.submissions:[];
      if(!rows.length){root.append(el('p','empty-state','لا توجد إعلانات أو خدمات أو وظائف تنتظر المراجعة في D1.'));return}
      rows.forEach(item=>{
        const card=el('article','smart-admin-record');
        card.append(el('strong','',item.title||item.name||'سجل جديد'));
        card.append(el('small','',String(item.type||'')+' · '+String(item.location||'')));
        card.append(el('p','',item.body||''));
        const actions=el('div','card-actions');
        [['approved','اعتماد'],['rejected','رفض']].forEach(([status,label])=>{
          const button=el('button','btn-sm',label);button.type='button';
          button.addEventListener('click',async()=>{button.disabled=true;try{await reviewRecord('/admin/smart-listings',item.id,status,item.type);await loadSmartListings()}catch(error){toast(error.message)}finally{button.disabled=false}});
          actions.append(button);
        });
        card.append(actions);root.append(card);
      });
    }catch(error){root.append(el('p','small muted',error.message))}
  }
  function bindAdminForms(){
    const panel=$('cloudAdminPanel'),alertsForm=$('smartAdminAlertForm'),verifiedForm=$('smartAdminVerifiedForm');
    if(!panel||!alertsForm||!verifiedForm)return;
    const updateVisibility=()=>{
      let user=null;try{user=JSON.parse(sessionStorage.getItem('hubaish_worker_user')||localStorage.getItem('hubaish_worker_user')||'null')}catch{}
      const signedIn=!panel.classList.contains('hidden')&&!!token()&&user?.role==='super_admin';
      $('smartAdminSystems')?.classList.toggle('hidden',!signedIn);
      if(signedIn){void loadCommunityContributions();void loadSmartListings()}
    };
    updateVisibility();new MutationObserver(updateVisibility).observe(panel,{attributes:true,attributeFilter:['class']});
    $('smartAdminContributionRefresh')?.addEventListener('click',loadCommunityContributions);
    $('smartAdminListingRefresh')?.addEventListener('click',loadSmartListings);
    alertsForm.addEventListener('submit',async event=>{
      event.preventDefault();const payload=Object.fromEntries(new FormData(alertsForm).entries()),button=alertsForm.querySelector('button[type="submit"]');button.disabled=true;
      try{
        const response=await api('/admin/alerts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
        $('smartAdminAlertStatus').textContent='تم نشر التنبيه. الإشعارات المرسلة: '+response.push.delivered+(response.push.configured?'':' · مفاتيح VAPID غير مهيأة.');
        alertsForm.reset();await refreshAlerts();
      }catch(error){$('smartAdminAlertStatus').textContent=error.message}finally{button.disabled=false}
    });
    verifiedForm.addEventListener('submit',async event=>{
      event.preventDefault();const data=new FormData(verifiedForm),payload=Object.fromEntries(data.entries());payload.isVerified=data.get('isVerified')==='on';
      const button=verifiedForm.querySelector('button[type="submit"]');button.disabled=true;
      try{
        await api('/admin/verified',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
        $('smartAdminVerifiedStatus').textContent='تم تحديث حالة التوثيق.';verifiedForm.reset();await refreshVerified();
      }catch(error){$('smartAdminVerifiedStatus').textContent=error.message}finally{button.disabled=false}
    });
  }
  function bind(){
    modalMarkup();fillDistricts($('smartHeritageContributionForm').elements.namedItem('uzlahChoice'));
    $('smartHeritageContributionForm')?.addEventListener('submit',submitContribution);
    $('smartHeritageContributionModal')?.addEventListener('click',event=>{
      if(event.target.id==='smartHeritageContributionModal'||event.target.closest('[data-smart-close]'))closeContribution();
    });
    $('smartHeritageContributionModal')?.querySelector('[data-smart-whatsapp]')?.addEventListener('click',()=>{
      const message=$('smartHeritageContributionModal').dataset.whatsappMessage||'';
      if(window.HubaishAdminContact?.open)window.HubaishAdminContact.open('إرسال صورة أو وثيقة داعمة عبر واتساب',message);
      else toast('قناة واتساب الرسمية غير متاحة في هذه الصفحة.');
    });
    document.addEventListener('keydown',event=>{if(event.key==='Escape')closeContribution()});
    document.addEventListener('click',event=>{if(event.target.closest('[data-smart-community-open]'))openContribution()});
    const heritage=$('knowledgePublicPlacesList');if(heritage)new MutationObserver(attachContributionButtons).observe(heritage,{childList:true,subtree:true});
    const market=$('marketDirectory'),services=$('hubaishServicesList'),marketFilters=$('marketCategoryFilters'),serviceFilters=$('serviceCategoryFilters');
    document.addEventListener('hubaish:market-verified-filter-change',event=>{
      verifiedOnly.market=event.detail?.enabled===true;
      applyVerifiedUi();
    });
    if(market)new MutationObserver(()=>{applyVerifiedUi()}).observe(market,{childList:true,subtree:true});
    if(services)new MutationObserver(()=>{createFilter(serviceFilters,'services');applyVerifiedUi()}).observe(services,{childList:true,subtree:true});
    if(marketFilters)new MutationObserver(()=>applyVerifiedUi()).observe(marketFilters,{childList:true});
    if(serviceFilters)new MutationObserver(()=>createFilter(serviceFilters,'services')).observe(serviceFilters,{childList:true});
    $('updatesBell')?.addEventListener('click',()=>window.setTimeout(renderAlerts,0));
    $('updatesRefreshBtn')?.addEventListener('click',refreshAlerts);
    bindAdminForms();attachContributionButtons();refreshVerified();refreshAlerts();
    window.addEventListener('online',flushQueue);window.addEventListener('online',refreshAlerts);window.addEventListener('online',refreshVerified);
    window.addEventListener('hubaish:knowledge-ready',attachContributionButtons);
    window.HubaishSmartSystems={subscribePush,refreshAlerts,refreshVerified,openContribution,openAlert,queuedCount:()=>readQueue().length};
    const requestedContribution=new URLSearchParams(window.location.search);
    if(requestedContribution.get('openContribution')==='rights'){
      requestedContribution.delete('openContribution');
      const rest=requestedContribution.toString();
      window.history.replaceState(null,'',window.location.pathname+(rest?'?'+rest:'')+window.location.hash);
      window.setTimeout(()=>{
        openContribution('المصادر والمراجع','');
        const form=$('smartHeritageContributionForm');
        if(form){
          const target=form.elements.namedItem('placeName');
          if(target){target.value='المصادر والمراجع';target.placeholder='اسم المرجع أو المادة محل البلاغ';const label=target.closest('label');if(label?.firstChild)label.firstChild.textContent='اسم المرجع أو المادة محل البلاغ';}
          for(const fieldName of ['uzlahChoice','uzlahName']){const field=form.elements.namedItem(fieldName);if(field?.closest('label'))field.closest('label').hidden=true;}
          const type=form.elements.namedItem('type');
          if(type)type.value='correction';
          const body=form.elements.namedItem('body');
          if(body)body.value='طلب تصحيح أو بلاغ حقوق ملكية. يرجى ذكر المرجع أو المادة محل البلاغ، وشرح التصحيح المطلوب، وإرفاق رابط أو مستند يوضح مصدر المعلومة أو حق الاستخدام.';
          const source=form.elements.namedItem('source');
          if(source)source.placeholder='رابط المرجع أو مستند إثبات الحق (إن وجد)';
        }
      },180);
    }
    void flushQueue();
    const requestedAlert=new URLSearchParams(window.location.hash.slice(1)).get('alerts');
    if(requestedAlert)window.setTimeout(()=>void openAlert(requestedAlert),500);
    window.setInterval(()=>{if(document.visibilityState==='visible'){refreshAlerts();refreshVerified()}},60000);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();