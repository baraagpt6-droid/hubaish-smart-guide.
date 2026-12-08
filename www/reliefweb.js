'use strict';
(() => {
  const WORKER='https://hubaish-cms.baraagpt6.workers.dev';
  const $=id=>document.getElementById(id);
  let busy=false;
  function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;}
  function dateLabel(value){const t=Date.parse(value||'');return Number.isFinite(t)?new Date(t).toLocaleString('ar-YE',{dateStyle:'medium',timeStyle:'short'}):'تاريخ المصدر غير محدد';}
  function render(payload){
    const root=$('reliefwebItems'),status=$('reliefwebStatus');if(!root)return;root.replaceChildren();
    const state=payload.sourceStatus||'pending_initial_sync';
    if(status)status.textContent=state==='live_cached'?'آخر تحديث للمصدر: '+dateLabel(payload.updatedAt):state==='stale_cache'?'تعرض نسخة قديمة من المصدر: '+dateLabel(payload.updatedAt):'تحديث ReliefWeb متوقف إلى أن يُضبط اسم التطبيق المعتمد من الجهة المالكة للمصدر.';
    const items=Array.isArray(payload.items)?payload.items:[];
    if(!items.length){root.append(el('p','library-empty',state==='pending_initial_sync'?'لا توجد مستجدات مخزنة حتى الآن.':'لا توجد تقارير مطابقة في آخر نسخة مستلمة.'));return;}
    items.forEach(item=>{
      const card=el('article','book-store-card');
      card.append(el('span','library-record-section',item.source||'ReliefWeb'));
      card.append(el('h4','',item.title||'تقرير إنساني'));
      card.append(el('small','book-store-location',dateLabel(item.date)));
      if(item.url&&/^https:\/\/reliefweb\.int\//i.test(item.url)){
        const link=el('a','market-source-link','فتح التقرير في ReliefWeb');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';card.append(link);
      }
      root.append(card);
    });
  }
  async function load(){
    if(busy)return;busy=true;
    const root=$('reliefwebItems'),status=$('reliefwebStatus');
    if(root&&!root.childElementCount)root.append(el('p','library-empty','يجري تحميل مستجدات المصدر…'));
    if(status)status.textContent='يجري الاتصال بآخر نسخة مخزنة…';
    try{
      const payload=window.HubaishApi?.fetchJSON
        ? await window.HubaishApi.fetchJSON(WORKER+'/api/reliefweb',{headers:{Accept:'application/json'},cache:'no-store'},12000)
        : await (async()=>{
            const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),12000);
            try{
              const response=await fetch(WORKER+'/api/reliefweb',{headers:{Accept:'application/json'},cache:'no-store',signal:controller.signal});
              const body=await response.json().catch(()=>({}));
              if(!response.ok)throw new Error('HTTP '+response.status);
              return body;
            }finally{window.clearTimeout(timer);}
          })();
      render(payload);
    }catch{
      if(status)status.textContent='تعذر الاتصال بمخزن المستجدات. أعد المحاولة لاحقاً.';
      if(root&&!root.childElementCount)root.append(el('p','library-empty','لا توجد نسخة محفوظة متاحة حالياً.'));
    }finally{busy=false;}
  }
  function init(){if(!$('reliefwebItems'))return;$('reliefwebRefresh')?.addEventListener('click',load);load();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();