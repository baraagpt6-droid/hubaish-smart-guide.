'use strict';
(() => {
  const WORKER='https://hubaish-cms.baraagpt6.workers.dev';
  const $=id=>document.getElementById(id);
  let busy=false;
  function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n;}
  function dateLabel(value){const time=Date.parse(value||'');return Number.isFinite(time)?new Date(time).toLocaleString('ar-YE',{dateStyle:'medium',timeStyle:'short'}):'';}
  function render(payload){
    const section=$('reliefwebUpdates'),root=$('reliefwebItems');
    if(!section||!root)return;
    const state=payload?.sourceStatus||'pending_initial_sync';
    const items=Array.isArray(payload?.items)?payload.items:[];
    const approvedFeed=state==='live_cached'&&items.length>0;
    section.hidden=!approvedFeed;
    root.replaceChildren();
    if(!approvedFeed)return;
    items.forEach(item=>{
      const card=el('article','book-store-card');
      card.append(el('span','library-record-section',item.source||'ReliefWeb'));
      card.append(el('h4','',item.title||'تقرير إنساني'));
      const date=dateLabel(item.date);
      if(date)card.append(el('small','book-store-location',date));
      if(item.url&&/^https:\/\/reliefweb\.int\//i.test(item.url)){
        const link=el('a','market-source-link','فتح التقرير في ReliefWeb');
        link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';card.append(link);
      }
      root.append(card);
    });
    if(!root.children.length)section.hidden=true;
  }
  async function load(){
    if(busy)return;
    busy=true;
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
      const section=$('reliefwebUpdates');
      if(section)section.hidden=true;
    }finally{busy=false;}
  }
  function init(){if(!$('reliefwebUpdates')||!$('reliefwebItems'))return;void load();}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();