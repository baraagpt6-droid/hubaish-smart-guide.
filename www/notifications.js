'use strict';
(() => {
  const API='https://hubaish-cms.baraagpt6.workers.dev/api/updates';
  const ADMIN_REVIEW_API='https://hubaish-cms.baraagpt6.workers.dev/identity/admin/review-counts';
  const SEEN_KEY='hubaish_notifications_seen_v1';
  const KNOWN_KEY='hubaish_notifications_known_v1';
  const NOTIFIED_KEY='hubaish_notifications_notified_v1';
  const $=id=>document.getElementById(id);
  let items=[],seen=new Set(readList(SEEN_KEY)),known=new Set(readList(KNOWN_KEY)),notified=new Set(readList(NOTIFIED_KEY));
  let initialized=false,refreshing=null,permissionBusy=false,activeFilter='all',panelAnchor=null,adminReviewTotal=0;
  function readList(key){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value.map(String).slice(0,300):[]}catch{return[]}}
  function storeList(key,set){try{localStorage.setItem(key,JSON.stringify([...set].slice(-300)))}catch{}}
  function native(){return window.HubaishNativeNotify&&typeof window.HubaishNativeNotify==='object'?window.HubaishNativeNotify:null}
  function nativePermission(){
    try{return native()?.permissionStatus?.()||'unavailable'}catch{return'unavailable'}
  }
  function webPermission(){return 'Notification' in window?Notification.permission:'unavailable'}
  function permissionLabel(value){
    if(value==='granted')return'إشعارات الجهاز مفعّلة';
    if(value==='blocked')return'الإشعارات محظورة. افتح إعدادات التطبيق.';
    if(value==='denied')return'لم يُسمح بإرسال الإشعارات.';
    if(value==='not-requested'||value==='default')return'لم يُطلب إذن الإشعارات بعد.';
    return'إشعارات النظام غير متاحة في هذا المتصفح.';
  }
  function permissionValue(){return native()?nativePermission():webPermission()}
  function openNativeNotificationSettings(){const bridge=native();if(!bridge)return false;if(typeof bridge.openNotificationSettings==='function')bridge.openNotificationSettings();else bridge.openSettings?.();return true;}
  async function refreshAdminReviewCount(){
    const badge=$('adminReviewCount');if(!badge)return 0;
    const token=localStorage.getItem('hubaish_worker_session')||sessionStorage.getItem('hubaish_worker_session')||'';
    if(!token){adminReviewTotal=0;badge.hidden=true;badge.textContent='';return 0;}
    try{
      const response=await fetch(ADMIN_REVIEW_API,{headers:{Accept:'application/json',Authorization:'Bearer '+token},cache:'no-store',signal:AbortSignal.timeout(5000)});
      if(!response.ok){if(response.status===401||response.status===403){adminReviewTotal=0;badge.hidden=true;badge.textContent='';}return adminReviewTotal;}
      const data=await response.json(),counts=data.counts&&typeof data.counts==='object'?data.counts:{};
      adminReviewTotal=Math.max(0,Number(data.total)||Object.values(counts).reduce((sum,value)=>sum+Math.max(0,Number(value)||0),0));
      badge.textContent=adminReviewTotal>99?'99+':String(adminReviewTotal);badge.hidden=adminReviewTotal===0;
      badge.setAttribute('aria-label',adminReviewTotal+' طلب مراجعة معلق');badge.title='طلبات مراجعة معلقة للمشرف';
      return adminReviewTotal;
    }catch{return adminReviewTotal;}
  }
  function renderPermission(){
    const state=permissionValue(),label=$('updatesPermissionStatus'),button=$('notificationsPermissionBtn');
    if(label)label.textContent=permissionLabel(state);
    if(button){button.hidden=state==='granted'||Boolean(native());button.disabled=permissionBusy;button.textContent=state==='blocked'?'فتح إعدادات الإشعارات':state==='denied'?'إعدادات الإشعارات':'تفعيل الإشعارات';}
    const settings=$('notificationSettingsBtn');if(settings){settings.hidden=!native()||state==='granted';settings.disabled=permissionBusy;}
  }
  function deduplicateUpdates(rows){
    const seenIds=new Set(),seenKeys=new Set(),result=[];
    for(const item of Array.isArray(rows)?rows:[]){
      if(!item||typeof item!=='object'||typeof item.id!=='string')continue;
      const id=String(item.id).trim();
      const key=String(item.updateKey||item.id).trim();
      if(!id||seenIds.has(id)||!key||seenKeys.has(key))continue;
      seenIds.add(id);seenKeys.add(key);result.push(item);
    }
    return result;
  }
  function notificationLanguage(){
    const value=String(document.documentElement.lang||'ar').toLowerCase();
    return value.startsWith('en')?'EN':value.startsWith('tr')?'TR':value.startsWith('fr')?'FR':'AR';
  }
  const filterCopy={
    AR:{all:'الكل',unread:'غير المقروء',news:'أخبار وتحديثات',commerce:'السوق والخدمات',mark:'تحديد الكل كمقروء',empty:'لا توجد إشعارات في هذا التصنيف.'},
    EN:{all:'All',unread:'Unread',news:'News and updates',commerce:'Market and services',mark:'Mark all as read',empty:'No notifications in this filter.'},
    TR:{all:'Tümü',unread:'Okunmamış',news:'Haberler ve güncellemeler',commerce:'Pazar ve hizmetler',mark:'Tümünü okundu işaretle',empty:'Bu filtrede bildirim yok.'},
    FR:{all:'Tout',unread:'Non lus',news:'Actualités et mises à jour',commerce:'Marché et services',mark:'Tout marquer comme lu',empty:'Aucune notification dans ce filtre.'}
  };
  function categoryOf(item){
    const value=[item.category,item.type,item.kind,item.targetKind,item.label,item.title].join(' ').toLowerCase();
    return /market|marketplace|shop|service|facility|rate|currency|listing|transport/.test(value)?'commerce':'news';
  }
  function ensureFilterBar(){
    const panel=$('updatesPanel'),head=panel?.querySelector('.updates-panel-head');
    if(!panel||!head)return null;
    let bar=$('updatesFilterBar');
    if(!bar){
      bar=document.createElement('div');bar.id='updatesFilterBar';bar.className='updates-filter-bar';
      head.insertAdjacentElement('afterend',bar);
    }
    const language=filterCopy[notificationLanguage()]||filterCopy.AR;
    bar.replaceChildren();
    [['all',language.all],['unread',language.unread],['news',language.news],['commerce',language.commerce]].forEach(([key,label])=>{
      const button=document.createElement('button');button.type='button';button.className='updates-filter'+(activeFilter===key?' is-active':'');
      button.dataset.updateFilter=key;button.textContent=label;button.setAttribute('aria-pressed',String(activeFilter===key));
      button.addEventListener('click',()=>{activeFilter=key;render()});bar.append(button);
    });
    const mark=document.createElement('button');mark.type='button';mark.className='updates-mark-all-read';mark.id='updatesMarkAllRead';mark.textContent=language.mark;
    mark.disabled=items.length===0||items.every(item=>seen.has(String(item.id)));
    mark.addEventListener('click',()=>{
      items.forEach(item=>seen.add(String(item.id)));
      storeList(SEEN_KEY,seen);render();
    });
    bar.append(mark);
    return bar;
  }
  function render(){
    const root=$('updatesList'),badge=$('updatesUnreadCount');
    const count=items.filter(item=>!seen.has(String(item.id))).length;
    if(badge){badge.textContent=count>99?'99+':String(count);badge.hidden=count===0}
    ensureFilterBar();
    if(!root)return;
    root.replaceChildren();
    const language=filterCopy[notificationLanguage()]||filterCopy.AR;
    const visible=items.filter(item=>{
      if(activeFilter==='unread')return !seen.has(String(item.id));
      if(activeFilter==='news'||activeFilter==='commerce')return categoryOf(item)===activeFilter;
      return true;
    });
    if(!visible.length){
      const empty=document.createElement('p');empty.className='empty-state';
      empty.textContent=items.length?language.empty:(notificationLanguage()==='EN'?'No recent updates.':notificationLanguage()==='TR'?'Yeni bildirim yok.':notificationLanguage()==='FR'?'Aucune mise à jour récente.':'لا توجد إضافات منشورة حديثاً.');
      root.append(empty);return;
    }
    for(const item of visible){
      const unread=!seen.has(String(item.id));
      const button=document.createElement('button');button.type='button';button.className='updates-item'+(unread?' is-unread':'');button.dataset.updateId=String(item.id);
      const heading=document.createElement('strong');heading.textContent=String(item.title||'إضافة جديدة في دليل حبيش');
      const summary=document.createElement('span');summary.className='updates-item-summary';
      summary.textContent=String(item.summary||item.description||item.body||item.excerpt||item.label||'').trim();
      const meta=document.createElement('span');meta.className='updates-item-meta';meta.textContent=String(item.label||'إضافة جديدة')+' · '+formatDate(item.publishedAt);
      const dot=document.createElement('span');dot.className='updates-item-dot';dot.setAttribute('aria-hidden','true');
      const copy=document.createElement('span');copy.className='updates-item-copy';copy.append(heading);
      if(summary.textContent)copy.append(summary);copy.append(meta);button.append(copy,dot);
      button.addEventListener('click',()=>{markSeen(item.id);closePanel();openTarget(item.targetKind,item.targetId)});
      root.append(button);
    }
  }
  function pulseUnreadArrival(){
    const bell=$('updatesBell'),badge=$('updatesUnreadCount');
    if(bell){bell.classList.remove('has-unread-arrival');void bell.getBoundingClientRect();bell.classList.add('has-unread-arrival');}
    if(badge&&!badge.hidden){badge.classList.remove('has-unread-arrival');void badge.getBoundingClientRect();badge.classList.add('has-unread-arrival');}
    window.setTimeout(()=>{bell?.classList.remove('has-unread-arrival');badge?.classList.remove('has-unread-arrival')},420);
  }
  function formatDate(value){
    const date=new Date(value||'');if(!Number.isFinite(date.getTime()))return'';
    try{return new Intl.DateTimeFormat(document.documentElement.lang||'ar',{dateStyle:'medium',timeStyle:'short'}).format(date)}catch{return date.toLocaleString()}
  }
  function markSeen(id){seen.add(String(id));storeList(SEEN_KEY,seen);render()}
  function openPanel(){
    const panel=$('updatesPanel'),bell=$('updatesBell');if(!panel||!bell)return;
    if(panel.parentElement!==document.body){
      panelAnchor=document.createComment('updates-panel-anchor');
      panel.parentElement.insertBefore(panelAnchor,panel);
      document.body.append(panel);
    }
    panel.classList.add('is-portaled');
    panel.hidden=false;
    bell.setAttribute('aria-expanded','true');
    render();renderPermission();
  }
  function closePanel(){
    const panel=$('updatesPanel'),bell=$('updatesBell');if(!panel||!bell)return;
    panel.hidden=true;
    bell.setAttribute('aria-expanded','false');
    panel.classList.remove('is-portaled');
    if(panelAnchor?.parentNode){
      panelAnchor.parentNode.insertBefore(panel,panelAnchor.nextSibling);
      panelAnchor.remove();
    }
    panelAnchor=null;
  }
  function navigateTab(tab){
    const legacyPane={history:'history',places:'places',uzal:'districts'}[tab];
    if(legacyPane){
      if(typeof window.HubaishNavigateToTab==='function')window.HubaishNavigateToTab('heritage');
      else document.querySelector('.nav-btn[data-tab="heritage"]')?.click();
      window.HubaishSetHeritagePane?.(legacyPane);
      return;
    }
    if(typeof window.HubaishNavigateToTab==='function')window.HubaishNavigateToTab(tab);
    else document.querySelector('.nav-btn[data-tab="'+tab+'"]')?.click();
  }
  function navigateMorePanel(panel){
    navigateTab('more');
    document.querySelector('.more-tab-button[data-more-tab="'+panel+'"]')?.click();
  }
  function openTarget(targetKind,targetId){
    const id=String(targetId||'');if(!id)return;
    if(targetKind==='gallery'){
      navigateMorePanel('gallery');
      requestAnimationFrame(()=>window.HubaishGallery?.openItem?.(id));
      return;
    }
    if(targetKind==='landmark'){
      const result=window.HubaishNavigateToRecord?.(id);
      if(result!==false)return;
      navigateTab('places');
      return;
    }
    if(targetKind==='history'){navigateTab('history');return}
    if(targetKind==='district'){navigateTab('uzal');return}
    if(targetKind==='knowledge'){
      navigateMorePanel('gallery');
      requestAnimationFrame(()=>$('knowledgePeopleList')?.scrollIntoView({behavior:'smooth',block:'start'}));
      return;
    }
    navigateMorePanel('contribute');
  }
  async function deliver(item){
    if(!item||!item.id||notified.has(String(item.id)))return;
    const permission=permissionValue();
    if(permission!=='granted')return;
    const title='إضافة جديدة في دليل حبيش';
    const body=String(item.label||'إضافة جديدة')+' · '+String(item.title||'');
    try{
      if(native()&&nativePermission()==='granted'){
        if(native().isNotified?.(String(item.id))){
          notified.add(String(item.id));storeList(NOTIFIED_KEY,notified);return;
        }
        native().show(title,body,String(item.id));
      }else if('Notification' in window&&Notification.permission==='granted'){
        const registration=await navigator.serviceWorker?.ready;
        if(registration?.showNotification){
          await registration.showNotification(title,{body,tag:'hubaish-'+item.id,data:{targetId:String(item.id),targetKind:String(item.targetKind||'community')},icon:'./icons/icon-192.png',badge:'./icons/icon-192.png'});
        }else{
          const notification=new Notification(title,{body,tag:'hubaish-'+item.id});
          notification.onclick=()=>{window.focus();openTarget(item.targetKind,item.targetId);notification.close()};
        }
      }else return;
      notified.add(String(item.id));storeList(NOTIFIED_KEY,notified);
    }catch(error){console.warn('Hubaish local notification failed:',error?.message||error)}
  }
  async function requestPermission(){
    if(permissionBusy)return;
    permissionBusy=true;renderPermission();
    try{
      if(native()){
        const current=nativePermission();
        if(current==='blocked'||current==='denied'){
          openNativeNotificationSettings();
          return;
        }
        const value=native().requestPermission?.();
        if(value&&typeof value.then==='function')await value;
        await new Promise(resolve=>setTimeout(resolve,350));
      }else if('Notification' in window){
        await Notification.requestPermission();
      }
      renderPermission();
      if(permissionValue()==='granted'){
        const unread=items.filter(item=>!seen.has(String(item.id)));
        for(const item of unread.slice(0,3))await deliver(item);
        try{await window.HubaishSmartSystems?.subscribePush?.()}catch(error){console.warn('Push subscription could not be saved:',error?.message||error)}
      }else if(permissionValue()==='blocked'){
        openNativeNotificationSettings();
      }
    }catch(error){console.warn('Notification permission request failed:',error?.message||error)}
    finally{permissionBusy=false;renderPermission()}
  }
  function openNativeTarget(){
    try{
      const target=native()?.takeLaunchTarget?.();
      if(target)openFromNotificationTarget(String(target));
    }catch{}
  }
  function openFromNotificationTarget(target){
    let id=target;
    try{if(target.startsWith('http')){const url=new URL(target);const hash=url.hash.replace(/^#/,'');const hashParams=new URLSearchParams(hash);id=url.searchParams.get('update')||hashParams.get('update')||decodeURIComponent(hash)||target}}catch{}
    const item=items.find(row=>String(row.id)===String(id));
    if(item){markSeen(item.id);openTarget(item.targetKind,item.targetId)}
  }
  async function refresh(forceRefresh = false){
    if(refreshing){
      if(!forceRefresh)return refreshing;
      try{await refreshing}catch{}
    }
    if(!navigator.onLine)return false;
    refreshing=(async()=>{
      try{
        const data=window.HubaishApi?.fetchJSON
          ? await window.HubaishApi.fetchJSON(API,{headers:{Accept:'application/json'},cache:'no-store',forceRefresh:forceRefresh===true},10000)
          : await (async()=>{
              const response=await fetch(API,{headers:{Accept:'application/json'},cache:'no-store',signal:AbortSignal.timeout(10000)});
              if(!response.ok)throw new Error('Updates feed HTTP '+response.status);
              return response.json();
            })();
        const incoming=deduplicateUpdates(Array.isArray(data.items)?data.items.filter(x=>x&&typeof x.id==='string'):[]);
        const fresh=incoming.filter(item=>!known.has(String(item.id)));
        items=deduplicateUpdates(incoming).slice(0,30);
        const firstRun=!initialized;
        initialized=true;
        const newItems=firstRun&&known.size===0?[]:fresh;
        if(firstRun&&known.size===0){
          for(const item of items){known.add(String(item.id));seen.add(String(item.id))}
          storeList(KNOWN_KEY,known);storeList(SEEN_KEY,seen);
        }else if(newItems.length){
          for(const item of newItems)known.add(String(item.id));
          storeList(KNOWN_KEY,known);
          const status=$('updatesPanelStatus');if(status)status.textContent='وصلت '+newItems.length+' إضافة جديدة';
          pulseUnreadArrival();
          for(const item of newItems.slice(0,3))await deliver(item);
        }else{
          const status=$('updatesPanelStatus');if(status)status.textContent=items.length+' من أحدث الإضافات المنشورة';
        }
        render();renderPermission();openNativeTarget();
        return true;
      }catch(error){
        const status=$('updatesPanelStatus');if(status)status.textContent='تعذر تحديث سجل الإشعارات. تحقق من الاتصال.';
        return false;
      }finally{refreshing=null}
    })();
    return refreshing;
  }
  function refreshPermission(){renderPermission()}
  function bind(){
    $('updatesBell')?.addEventListener('click',event=>{
      if(!event.isTrusted){closePanel();return;}
      if($('updatesPanel')?.hidden){openPanel()}else closePanel();
    });
    $('updatesPanelClose')?.addEventListener('click',closePanel);
    $('notificationsPermissionBtn')?.addEventListener('click',requestPermission);
    $('notificationSettingsBtn')?.addEventListener('click',openNativeNotificationSettings);
    $('updatesRefreshBtn')?.addEventListener('click',async()=>{const button=$('updatesRefreshBtn');if(button)button.disabled=true;await refresh(true);if(button)button.disabled=false;});
    document.addEventListener('click',event=>{
      if(!event.target.closest('#updatesCenter')&&!event.target.closest('#updatesPanel'))closePanel();
    });
    document.addEventListener('keydown',event=>{if(event.key==='Escape')closePanel()});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){refreshPermission();refresh()}});
    navigator.serviceWorker?.addEventListener('message',event=>{
      const data=event.data||{};
      if(data.type==='HUBAISH_NOTIFICATION_OPEN')openFromNotificationTarget(String(data.targetId||''));
      if(data.type==='HUBAISH_PUSH_ALERT_OPEN')void window.HubaishSmartSystems?.openAlert?.(String(data.alertId||''));
    });
    window.addEventListener('online',refresh);
    window.addEventListener('hubaish:languagechange',render);
    closePanel();
    renderPermission();refresh();refreshAdminReviewCount();
    window.setInterval(()=>{if(document.visibilityState==='visible'){refresh();refreshAdminReviewCount()}},60000);
  }
  window.HubaishNotifications={refresh,openPanel,closePanel,openTarget,openTargetFromNative:openFromNotificationTarget,requestPermission,refreshPermissionStatus:renderPermission,refreshAdminReviewCount,getAdminReviewCount:()=>adminReviewTotal,getUnreadCount:()=>items.filter(item=>!seen.has(String(item.id))).length};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind,{once:true});else bind();
})();
