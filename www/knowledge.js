'use strict';
(() => {
  const DATA_URL='./data/heritage-knowledge.json';
  const CACHE_KEY='hubaish_knowledge_v1';
  const BASE_COLLECTIONS=['landmarkRecords','additionalMosques','schools','works','people','families','honorRoll','archives','researchNotes'];
  const $=id=>document.getElementById(id);
  let data=null, published=[],liveData=null,reviewData=null,calendarData=null;
  let activeVillageFilter='';
  function hasCompleteBaseData(value){
    return !!value&&typeof value==='object'&&!Array.isArray(value)&&
      BASE_COLLECTIONS.every(key=>Array.isArray(value[key]))&&
      !!value.agriculture&&typeof value.agriculture==='object'&&
      !!value.market&&typeof value.market==='object';
  }
  function sameContent(left,right){
    if(left===right)return true;
    try{return JSON.stringify(left)===JSON.stringify(right)}catch{return false}
  }
  const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined){n.textContent=String(text);n.dir='auto'}return n};
  const safe=value=>String(value??'').trim();
  const isMeaningfulPersonName=value=>{
    const text=safe(value);
    if(Array.from(text.matchAll(/\p{L}/gu)).length<2)return false;
    const normalized=text.toLocaleLowerCase('ar').replace(/[\s._…\-\/\\]+/gu,'');
    return !new Set(['na','n/a','none','null','unknown','undefined','غيرمحدد','غيرمعروف','مجهول','بدوناسم','لااعرف']).has(normalized);
  };
  const STATUS_LABELS=Object.freeze({school_record:'مدرسة تاريخية',community_reference_needs_verification:'سجل مجتمعي بحاجة إلى توثيق',documented_reference:'مرجع تاريخي',location_needs_field_check:'الموقع بحاجة إلى تحقق ميداني',book_description_needs_field_check:'بانتظار التحقق الميداني',listed_needs_field_check:'اسم مدرج بانتظار المسح الميداني',field_survey_required:'بحاجة إلى مسح ميداني',secondary_source:'إحالة إلى مصدر ثانوي',date_not_established:'تاريخ التأسيس غير مثبت',documented_school_founder_conflict_curriculum_pending:'المؤسس محل اختلاف في النقل؛ المقررات المحلية تحتاج مقابلة نصية'});
  const isEnglish=()=>/^en(?:-|$)/i.test(document.documentElement.lang||'');
  const STATUS_LABELS_EN=Object.freeze({school_record:'Historic school',community_reference_needs_verification:'Community record awaiting documentation',documented_reference:'Historical reference',location_needs_field_check:'Location requires field verification',book_description_needs_field_check:'Pending field verification',listed_needs_field_check:'Listed name awaiting field survey',field_survey_required:'Field survey required',secondary_source:'Secondary-source reference',date_not_established:'Founding date not established',documented_school_founder_conflict_curriculum_pending:'Sources differ on the founder; curriculum requires verification'});
  const statusLabel=value=>{const label=safe(value);if(isEnglish())return STATUS_LABELS_EN[label]||(label.includes('_')?'Pending review':label);return STATUS_LABELS[label]||(label.includes('_')?'سجل بحاجة إلى مراجعة':label)};
  const HIDDEN_PUBLIC_STATUS=Object.freeze({
    people:new Set(['community_reference_needs_verification','unverified_person','pending_verification','family_record_required']),
    families:new Set(['family_record_required','community_reference_needs_verification','unverified','pending_verification']),
    archives:new Set(['unverified_pending_original','unverified_pending_originals','research_material_pending','community_reference_needs_verification']),
    honorRoll:new Set(['contribution_confirmation_required','community_reference_needs_verification','pending_verification'])
  });
  function isHiddenPublicRecord(record,collection){if(collection==='people'&&!safe(record?.source||record?.source_text))return true;return HIDDEN_PUBLIC_STATUS[collection]?.has(safe(record?.status).toLowerCase())===true}
  const APPROVED_AUTHOR_BIO_AR='من أبناء قرية حضار في عزلة جبل عميقة بمديرية حبيش. يعمل في قطاع النفط والغاز منذ عام 2000، وأطلق في أكتوبر 2020 مبادرة «مديرية حبيش الطبيعة والإنسان» لتوثيق التراث وخدمة المجتمع المحلي عبر الحلول الرقمية والمعرفية.';
  const APPROVED_AUTHOR_BIO_EN='From Hadhar village in Jabal Amiqa sub-district, Hubaish District. He works in the oil and gas sector and, in October 2020, launched the “Hubaish District: Nature and People” initiative to document heritage and serve the local community through digital and knowledge-based solutions.';
  const APPROVED_AUTHOR_ROLE_AR='يعمل في قطاع النفط والغاز، وأطلق مبادرة «مديرية حبيش الطبيعة والإنسان»';
  const APPROVED_AUTHOR_ROLE_EN='Oil and gas sector professional and founder of the Hubaish Nature and People initiative';
  function scrubLivePublicData(source){
    if(!source||typeof source!=='object')return source;
    if(Array.isArray(source.historicalFigures)){
      source.historicalFigures.forEach(row=>{
        if(row?.id==='sadiq-mohammed-al-nahi'){
          row.role_ar=APPROVED_AUTHOR_ROLE_AR;row.role_en=APPROVED_AUTHOR_ROLE_EN;
          row.biography_ar=APPROVED_AUTHOR_BIO_AR;row.biography_en=APPROVED_AUTHOR_BIO_EN;
          for(const key of ['lineage_caveat_ar','lineage_caveat_en','lineage','family_tree','lineage_note','family_lineage'])delete row[key];
        }
      });
    }
    return source;
  }
  function scrubHiddenPublicData(source){if(!source||typeof source!=='object')return source;for(const key of Object.keys(HIDDEN_PUBLIC_STATUS)){if(Array.isArray(source[key]))source[key]=source[key].filter(row=>!isHiddenPublicRecord(row,key))}if(Array.isArray(source.researchNotes))source.researchNotes=source.researchNotes.filter(row=>row?.id!=='al-nahi-family-disambiguation');if(Array.isArray(source.people))source.people.forEach(row=>{if(/صادق محمد محمد الناهي/.test(String(row?.name||''))){row.bio=APPROVED_AUTHOR_BIO_AR;row.bio_en=APPROVED_AUTHOR_BIO_EN;row.role=APPROVED_AUTHOR_ROLE_AR;row.role_en=APPROVED_AUTHOR_ROLE_EN;for(const key of ['lineage_caveat_ar','lineage_caveat_en','lineage','family_tree','lineage_note','family_lineage'])delete row[key]}});return source}
  function applyEditorialReplacements(value){return safe(value).replace(/تذكر مادة تاريخية محلية/g,'إحالة تاريخية غير محددة — تُحجب حتى ربطها بمؤلف ومرجع وصفحة').replace(/تشير روايات محلية/g,'رواية شفوية غير منسوبة — تُحجب حتى توثيق الراوي وتاريخ المقابلة ومكانها')}
  const PUBLIC_STATUS_ALLOWLIST=Object.freeze({
    families:new Set(['approved','approved_community','verified','documented','family_verified']),
    archives:new Set(['approved','approved_community','verified','documented','original_verified','documented_original','archive_verified']),
    honorRoll:new Set(['attributed_in_report','contribution_confirmed','approved','approved_community','verified'])
  });
  const METHODOLOGY_COPY='منهج التوثيق: يعتمد الدليل على المراجع المنشورة والوثائق الأصلية والإحالات القابلة للتحقق، ويميّز بين المعلومة المثبتة والرواية المحلية وما ينتظر المراجعة.';
  function isPubliclyApprovedRecord(record,collection){
    const status=safe(record?.status).toLowerCase();
    return PUBLIC_STATUS_ALLOWLIST[collection]?.has(status)===true;
  }
  function ensureMethodologyNote(root){
    if(!root||root.previousElementSibling?.classList.contains('heritage-methodology-note'))return;
    root.before(el('p','small muted heritage-methodology-note',METHODOLOGY_COPY));
  }
  const norm=value=>window.normalizeArabicText?window.normalizeArabicText(value):safe(value).toLocaleLowerCase().replace(/[إأآٱا]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي').replace(/[\u064B-\u065F\u0670\u06D6-\u06EDـ]/g,'').replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim();
  function card(title,body,meta,status){
    const node=el('article','knowledge-card');const head=el('h4','knowledge-card-title',title);node.append(head);
    if(meta)node.append(el('p','knowledge-meta',meta));
    const fullBody=applyEditorialReplacements(body);
    if(fullBody.length>260){
      node.append(el('p','knowledge-body',fullBody.slice(0,235).trimEnd()+'…'));
      const disclosure=el('details','knowledge-read-more');
      disclosure.append(el('summary','knowledge-read-more-summary','اقرأ التفاصيل الكاملة'),el('p','knowledge-body',fullBody));
      node.append(disclosure);
    }else if(fullBody)node.append(el('p','knowledge-body',fullBody));
    if(status)node.append(el('span','knowledge-status',status));
    return node;
  }
  function fill(root,rows,mapper,empty){
    if(!root)return;root.replaceChildren();
    if(!rows?.length){root.append(el('p','knowledge-empty',empty));return}
    rows.forEach(row=>{
      const node=mapper(row);
      if(row?.id && node?.dataset) node.dataset.knowledgeId=String(row.id);
      const favoriteTitle=safe(row?.title||row?.name);
      if(row?.id&&favoriteTitle&&window.HubaishSmartFavorites?.createButton){
        node.append(window.HubaishSmartFavorites.createButton('heritage:'+row.id,favoriteTitle,'heritage'));
      }
      root.append(node);
    });
  }
  let knowledgeRendering=false,knowledgeRenderRequested=false,knowledgeRenderingSnapshot=null,knowledgeRenderedSnapshot=null;
  function currentKnowledgeSnapshot(){
    return {data,published,liveData,reviewData,language:document.documentElement.lang||'ar'};
  }
  function sameKnowledgeSnapshot(left,right){
    return !!left&&!!right&&left.data===right.data&&left.published===right.published&&
      left.liveData===right.liveData&&left.reviewData===right.reviewData&&left.language===right.language;
  }
  function knowledgePlacesViewIsActive(){
    const view=$('view-places');
    if(!view)return false;
    for(let node=view;node;node=node.parentElement){
      if(node.hidden||node.getAttribute('aria-hidden')==='true')return false;
    }
    const mainView=view.closest('.view-section');
    return !mainView||mainView.classList.contains('active');
  }
  function knowledgePanelIsActive(){
    const panel=$('heritageKnowledgePanel');
    if(!panel)return false;
    const view=panel.closest('.view-section');
    if(view&&!view.classList.contains('active'))return false;
    const morePanel=panel.closest('[data-more-panel]');
    return !morePanel||(!morePanel.hidden&&morePanel.classList.contains('active'));
  }
  function yieldKnowledgeFrame(){
    return new Promise(resolve=>{
      const resume=()=>window.setTimeout(resolve,0);
      if(typeof window.requestAnimationFrame==='function')window.requestAnimationFrame(resume);
      else resume();
    });
  }
  function render(){
    if(!data)return;
    if(knowledgePlacesViewIsActive())renderPublicPlaces();
    if(!knowledgePanelIsActive())return;
    const snapshot=currentKnowledgeSnapshot();
    if(knowledgeRendering){
      if(!sameKnowledgeSnapshot(snapshot,knowledgeRenderingSnapshot))knowledgeRenderRequested=true;
      return;
    }
    if(sameKnowledgeSnapshot(snapshot,knowledgeRenderedSnapshot))return;
    knowledgeRendering=true;
    knowledgeRenderingSnapshot=snapshot;
    knowledgeRenderRequested=false;
    void (async()=>{
      try{
        const completed=await renderKnowledgePass();
        if(completed)knowledgeRenderedSnapshot=knowledgeRenderingSnapshot;
      }finally{
        knowledgeRendering=false;
        knowledgeRenderingSnapshot=null;
        const latest=currentKnowledgeSnapshot();
        const shouldRenderAgain=knowledgeRenderRequested||!sameKnowledgeSnapshot(latest,knowledgeRenderedSnapshot);
        knowledgeRenderRequested=false;
        if(shouldRenderAgain&&knowledgePanelIsActive())render();
      }
    })();
  }
  async function renderKnowledgePass(){
    if(!data)return false;
    const english=isEnglish();
    const submittedLandmarks=published.filter(x=>x.type==='landmark').map(x=>({id:x.id,title:x.title,summary:x.body,location:x.location||'',source:x.source||'',status:'approved_community'}));
    const landmarkRows=[...data.landmarkRecords,...submittedLandmarks];
    ensureMethodologyNote($('knowledgeLandmarksList'));
    fill($('knowledgeLandmarksList'),landmarkRows,x=>{
      const title=english?(x.title_en||x.title):x.title;
      const summary=english?(x.summary_en||x.summary):x.summary;
      const conservation=english?(x.conservation_rule_en||x.conservation_rule):x.conservation_rule;
      const location=english?(x.location_en||x.location):x.location;
      const source=english?(x.source_en||x.source):x.source;
      const node=card(title,[summary,conservation].filter(Boolean).join(english?'; ':'؛ '),[location,source].filter(Boolean).join(' · '),x.status==='approved_community'?(english?'Reviewed community contribution':'مساهمة راجعها المشرف'):x.status==='documented_reference'?(english?'Historical reference':'مرجع تاريخي'):x.status==='location_needs_field_check'?(english?'Location needs field verification':'اختلاف في تعيين الموقع'):x.status==='image_attached_literal_transcription_pending'?(english?'Image attached · transcription pending review':'صورة مرفقة · التفريغ قيد المراجعة'):(english?'Field survey or verification required':'بحاجة إلى مسح أو تحقق ميداني'));
      return node;
    },'لا توجد بطاقات معالم.');
    fill($('knowledgeAdditionalMosquesList'),data.additionalMosques,x=>{
      const node=card(english?(x.title_en||x.title):x.title,english?(x.summary_en||x.summary):x.summary,[english?(x.location_en||x.location):x.location,english?(x.source_en||x.source):x.source].filter(Boolean).join(' · '),english?'Mosque and dome records awaiting field survey':'أسماء مساجد وقباب تنتظر المسح الميداني');
      return node;
    },'لا توجد سجلات إضافية.');
    await yieldKnowledgeFrame();
    if(!knowledgePanelIsActive())return false;
    const localized=(ar,en)=>english?(safe(en)||window.HubaishReleaseI18n?.text?.(ar)||''):(safe(ar)||'');
    fill($('knowledgeSchoolsList'),data.schools,(x)=>{
      const title=localized(x.title,x.title_en);
      const summary=localized(x.summary,x.summary_en);
      const subjects=english?(x.subjects_en||[]):(x.subjects||[]);
      const claims=english?(x.claimsPending_en||[]):(x.claimsPending||[]);
      const activity=localized(x.activity_ar,x.activity_en);
      const body=[summary,subjects.join(english?'; ':'، '),claims.length?(english?'Locally reported subjects pending verification: ':'رواية مقررات محلية: ')+claims.join(english?'; ':'، '):'',activity].filter(Boolean).join(english?'; ':'؛ ');
      const meta=[localized(x.location,x.location_en),localized(x.period,x.period_en),x.cuzla?(english?'Sub-district: ':'العزلة: ')+localized(x.cuzla,x.cuzla_en):'',localized(x.source,x.source_en)].filter(Boolean).join(' · ');
      const node=card(title,body,meta,statusLabel(x.status||'school_record'));
      if(x.id)node.dataset.knowledgeId=String(x.id);
      return node;
    },english?'No additional school records.':'لا توجد بيانات مدارس إضافية.');
    const workRows=[...data.works,...published.filter(x=>x.type==='work').map(x=>({title:x.title,description:x.body,author:x.name,source:x.source,period:x.location,status:'owner_submitted'}))];
    fill($('knowledgeWorksList'),workRows,x=>card(x.title,x.description,[x.author,x.period,x.source].filter(Boolean).join(' · '),x.status==='title_variant_needs_collation'?'عنوان العمل يحتاج مقابلة النسخة الأصلية':x.status==='owner_submitted'?'مادة مكتبية أضيفت من بوابة المشرف':'عمل تاريخي منسوب'), 'لا توجد أعمال مفهرسة.');
    await yieldKnowledgeFrame();
    if(!knowledgePanelIsActive())return false;
    const peopleRows=[...data.people.filter(x=>!isHiddenPublicRecord(x,'people')),...published.filter(x=>x.type==='figure').map(x=>({name:x.title,bio:x.body,role:x.name,location:x.location,source:x.source,status:'self_supplied_profile_and_published_initiative'}))];
    fill($('knowledgePeopleList'),peopleRows,x=>card(x.name,x.bio,[x.role,x.location?'الموضع: '+x.location:'',x.relatedFamily?'ملف الأسرة: '+x.relatedFamily:'',x.source].filter(Boolean).join(' · '),x.status==='self_supplied_profile_and_published_initiative'?'السيرة المهنية مقدمة من صاحبها أو بوابة المشرف':x.status==='historical_press_and_family_testimony'?'مصدر صحفي مع شهادة أسرية منسوبة':x.status==='historical_press_account'?'رواية تاريخية منشورة':'ترجمة تاريخية منقولة'), 'لا توجد تراجم في الفهرس المحلي.');
    const familyRows=[...data.families.filter(x=>isPubliclyApprovedRecord(x,'families')),...published.filter(x=>x.type==='family').map(x=>({name:x.title,note:x.body,status:'approved'}))];
    fill($('knowledgeFamiliesList'),familyRows,x=>card(x.name,x.note,[x.location||'ملف الأسرة',x.source||''].filter(Boolean).join(' · '),x.status==='approved'?'مراجَع للنشر':'سجل تعارف؛ لا تُنشر شجرة نسب قبل توثيقها وموافقة الأسرة'), 'لم تُعتمد بعد ملفات أسر موثقة.');
    const archiveRows=[...data.archives.filter(x=>isPubliclyApprovedRecord(x,'archives')),...published.filter(x=>x.type==='archive'||x.type==='photo').map(x=>({id:x.id,type:x.type,title:x.title,summary:x.body,source:x.source,status:'approved',date:x.createdAt,location:x.location||'',image:x.attachmentUrl||'',imageOwner:x.ownerName||x.name||'صاحب الوثيقة غير محدد'}))];
    fill($('knowledgeArchiveList'),archiveRows,x=>{
      const n=card(x.title,x.summary,(x.location||'')+' '+(x.date||''),x.status==='approved'?'مساهمة راجعها المشرف':x.status==='image_available_literal_transcription_pending'?'صورة متاحة · التفريغ النصي قيد المراجعة':'قيد استلام الأصل');
      if(x.image){const b=el('button','btn-sm archive-open',x.type==='photo'?'عرض الصورة بعلامة مائية':'عرض الوثيقة بعلامة مائية');b.type='button';b.addEventListener('click',()=>openArchiveViewer(x));n.append(b)}
      if(x.source)n.append(el('p','knowledge-source',x.source));
      return n;
    }, 'لا توجد وثائق معتمدة إضافية.');
    fill($('knowledgeResearchNotesList'),data.researchNotes||[],x=>card(x.title,x.body,x.source,x.status==='reference_context_only'?'إحالة مرجعية — لا تثبت نسباً أسرياً':x.status==='family_name_disambiguation'?'تمييز أسماء أسرية — لا استنتاج نسب':'ملاحظة لضبط النطاق الجغرافي'),'لا توجد ملاحظات بحثية إضافية.');
    const ag=$('knowledgeAgriculture');if(ag){ag.replaceChildren(el('h3','knowledge-section-title',data.agriculture.title),el('p','knowledge-body',data.agriculture.summary));data.agriculture.practices.forEach((p,i)=>ag.append(card('سجل زراعي '+(i+1),p,'التراث الزراعي', 'بحاجة إلى توثيق محلي')));ag.append(el('p','knowledge-source',data.agriculture.source))}
    await yieldKnowledgeFrame();
    if(!knowledgePanelIsActive())return false;
    const market=$('knowledgeMarketList');
    const marketRows=published.filter(x=>x.type==='marketplace');
    fill(market,marketRows,x=>{
      const n=card(x.title,x.body,x.marketCategory||'سوق حبيش المفتوح','إعلان معتمد');
      if(x.contactPublic){const a=el('a','btn-sm','تواصل مع المعلن');a.href='tel:'+encodeURIComponent(x.contactPublic);n.append(a)}
      return n;
    },'لا توجد إعلانات معتمدة حالياً. أرسل بيانات محل أو عرض، وسيظهر بعد مراجعة الإدارة.');
    fill($('knowledgeAuthorsList'),published.filter(x=>x.type==='author').map(x=>({...x,title:x.title,body:x.body,source:x.source})),x=>card(x.title,x.body,x.name+' · '+(x.source||'مساهمة منشورة'),'مساهمة راجعها المشرف'),'لا توجد كتب أو أبحاث مقدمة ومعتمدة بعد. استخدم نموذج النشر لإضافة عملك.');
    fill($('knowledgeInitiativesList'),published.filter(x=>x.type==='initiative'),x=>card(x.title,x.body,[x.location,x.source,x.name].filter(Boolean).join(' · '),'مبادرة راجعها المشرف'),'لا توجد مبادرات مجتمعية معتمدة حالياً.');
    const honors=$('knowledgeHonorRoll');fill(honors,data.honorRoll.filter(x=>isPubliclyApprovedRecord(x,'honorRoll')),x=>card(x.name,x.contribution,x.source||'إسناد مقترح من فريق المشروع',x.status==='attributed_in_report'?'إسناد في التقرير':'تم تأكيد المساهمة'),'لا توجد أسماء إسناد.');
    const friday=$('knowledgeFridayMarket');if(friday){friday.replaceChildren(el('strong','market-day',data.market.day),el('p','knowledge-body',data.market.summary),el('p','knowledge-source',data.market.source),el('p','knowledge-status','موقع السوق وساعات نشاطه تحتاج إلى تأكيد محلي.'))}
    await yieldKnowledgeFrame();
    if(!knowledgePanelIsActive())return false;
    renderReviewRecords();
    window.dispatchEvent(new CustomEvent('hubaish:knowledge-rendered'));
    return true;
  }
  function openArchiveViewer(item){
    const modal=el('div','archive-viewer');modal.setAttribute('role','dialog');modal.setAttribute('aria-modal','true');modal.setAttribute('aria-label',item.title);
    const panel=el('section','archive-viewer-panel'),header=el('div','archive-viewer-head');
    header.append(el('strong','',item.title));
    const close=el('button','btn-sm','إغلاق');close.type='button';header.append(close);
    const viewport=el('div','archive-viewer-viewport'),canvas=el('canvas','archive-watermarked-canvas');
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label','نسخة عرض تحمل علامة مائية مزدوجة من أرشيف دليل حبيش الذكي');
    const tools=el('div','archive-viewer-controls'),zoomLabel=el('label','', 'التكبير');
    const zoom=document.createElement('input');zoom.type='range';zoom.min='1';zoom.max='2.6';zoom.step='.1';zoom.value='1';zoomLabel.append(zoom);
    tools.append(zoomLabel,el('span','small','لا يعرض هذا العارض رابط تنزيل مباشر للصورة.'));
    const caption=el('p','small archive-viewer-caption','التاريخ المنقول: 811هـ للنقش، والبناء الحالي 1183هـ. لا يمكن اعتماد تفريغ حرفي من الصورة الحالية وحدها.');
    viewport.append(canvas);panel.append(header,viewport,tools,caption);modal.append(panel);document.body.append(modal);
    const ctx=canvas.getContext('2d');const image=new Image();
    const draw=()=>{
      canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0);
      ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(-Math.PI/7);ctx.textAlign='center';ctx.font='bold '+Math.max(18,canvas.width*.035)+'px sans-serif';
      for(let y=-canvas.height*1.5;y<canvas.height*1.5;y+=Math.max(150,canvas.width*.28)){
        for(let x=-canvas.width*1.5;x<canvas.width*1.5;x+=Math.max(220,canvas.width*.55)){
          ctx.fillStyle='rgba(255,226,145,.22)';ctx.fillText('أرشيف دليل حبيش الذكي',x,y);
          ctx.fillStyle='rgba(255,255,255,.20)';ctx.fillText(item.imageOwner||'صاحب الوثيقة غير محدد',x,y+Math.max(22,canvas.width*.045));
        }
      }
      ctx.restore();
      canvas.dataset.sourceLoaded='true';
    };
    image.crossOrigin='anonymous';image.onload=draw;image.onerror=()=>{canvas.dataset.sourceError='true';caption.textContent='تعذر تحميل صورة الوثيقة من المصدر السحابي أو الحزمة المحلية.'};image.src=item.image;
    zoom.addEventListener('input',()=>{canvas.style.transform='scale('+zoom.value+')';canvas.style.transformOrigin='top center'});
    const dismiss=()=>{
      if(!document.body.contains(modal)||modal.classList.contains('is-closing'))return;
      modal.classList.add('is-closing');
      window.setTimeout(()=>modal.remove(),220);
    };
    close.addEventListener('click',dismiss);modal.addEventListener('click',e=>{if(e.target===modal)dismiss()});
    modal.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('dragstart',e=>e.preventDefault());
    document.addEventListener('keydown',function esc(e){if(e.key==='Escape'&&document.body.contains(modal)){dismiss();document.removeEventListener('keydown',esc)}});
  }
  const STOP_WORDS=new Set(['ابحث','اعطني','اعطيني','اعرض','وين','فين','ايش','ماذا','ما','هي','هو','عن','لي','من','في','هل','قصة','صورة','افتح','اريد','اريدك','لو','سمحت','ممكن','فضلا','رجاء','اخبرني','عرفني','علمني','هذا','هذه','عز','عزل','عزله','قر','قريه','معلم','معالم','حصن','حصون','مسجد','مساجد','مدرسه','مدرس','مدارس','اعلام','علم']);
  function queryForSearch(value){
    const raw=norm(value);if(!raw)return'';
    const parts=raw.split(/\s+/).filter(Boolean);
    return parts.filter(x=>!STOP_WORDS.has(x)).join(' ');
  }
  function matches(haystack,query){
    const q=queryForSearch(query);if(!q)return false;
    if(window.HubaishSearch?.matches)return window.HubaishSearch.matches(haystack,q);
    const h=norm(haystack);return h.includes(q)||q.split(' ').every(term=>h.includes(term));
  }
  function allRecords(){
    if(!data)return[];
    const rows=[];
    const english=isEnglish();
    const add=(id,title,body,category,meta,source,status,extra={})=>{
      if(!safe(title))return;
      rows.push({id:String(id||category+'-'+rows.length),title:String(title),body:safe(body),category,meta:safe(meta),source:safe(source),status:safe(status),...extra});
    };
    for(const group of ['landmarkRecords','additionalMosques','schools','works','people','families','archives','researchNotes']){
      const publicRecords = (data[group] || []).filter(x =>
        !isHiddenPublicRecord(x, group) && (!['families', 'archives'].includes(group) || isPubliclyApprovedRecord(x, group))
      );
      for (const x of publicRecords) {
        const titleAr=x.title||x.name||'';
        const bodyAr=[x.summary,x.bio,x.description,x.note,x.body,x.role,x.activity_ar,(x.subjects||[]).join(' '),(x.claimsPending||[]).join(' ')].filter(Boolean).join(' ');
        const metaAr=[x.location,x.cuzla,x.era_year_ar||x.period].filter(Boolean).join(' · ');
        const titleEn=x.title_en||x.name_en||'';
        const bodyEn=[x.summary_en,x.bio_en,x.description_en,x.note_en,x.body_en,x.role_en,x.activity_en,(x.subjects_en||[]).join(' '),(x.claimsPending_en||[]).join(' ')].filter(Boolean).join(' ');
        const metaEn=[x.location_en,x.cuzla_en,x.era_year_en||x.period_en].filter(Boolean).join(' · ');
        add(x.id||titleAr,english?(titleEn||titleAr):titleAr,english?(bodyEn||bodyAr):bodyAr,group,english?(metaEn||metaAr):metaAr,x.source_en&&english?x.source_en:(x.source||x.source_text),x.status,{
          location:english?(x.location_en||x.location||''):(x.location||''),
          cuzla:english?(x.cuzla_en||x.cuzla||x.subdistrict||''):(x.cuzla||x.subdistrict||''),
          era:english?(x.era_year_en||x.period_en||x.era_year_ar||x.period||''):(x.era_year_ar||x.period||''),
          title_ar:titleAr,title_en:titleEn,body_ar:bodyAr,body_en:bodyEn,meta_ar:metaAr,meta_en:metaEn,
          source_url:x.sourceUrl||x.source_url||''
        });
      }
    }
    for(const x of liveData?.landmarks||[]){
      const titleAr=x.title_ar||'',bodyAr=x.description_ar||x.summary_ar||'',metaAr=[x.location_ar,x.cuzla||x.subdistrict_ar,x.era_year_ar].filter(Boolean).join(' · ');
      const titleEn=x.title_en||'',bodyEn=x.description_en||x.summary_en||'',metaEn=[x.location_en,x.cuzla_en||x.subdistrict_en,x.era_year_en].filter(Boolean).join(' · ');
      add(x.id,english?(titleEn||titleAr):titleAr,english?(bodyEn||bodyAr):bodyAr,'landmarkRecords',english?(metaEn||metaAr):metaAr,english?(x.source_text_en||x.source_text):x.source_text,x.status,{
        location:english?(x.location_en||x.location_ar||''):(x.location_ar||''),cuzla:x.cuzla||x.subdistrict_ar||'',era:x.era_year_en||x.era_year_ar||x.period_ar||'',
        title_ar:titleAr,title_en:titleEn,body_ar:bodyAr,body_en:bodyEn,meta_ar:metaAr,meta_en:metaEn,
        image_url:window.HubaishIsWithdrawnHeritageImage?.(x)?'':(x.image_url||''),
        source_url:x.source_url||''
      });
    }
    for(const x of liveData?.historicalFigures||[])add(x.id,english?(x.name_en||x.name_ar):x.name_ar,english?(x.biography_en||x.biography_ar):[x.role_ar,x.biography_ar].filter(Boolean).join('؛'),'people',english?(x.location_en||x.location_ar||''):(x.location_ar||''),english?(x.source_text_en||x.source_text):x.source_text,x.status,{location:x.location_ar||'',cuzla:x.cuzla||x.subdistrict_ar||''});
    for(const x of liveData?.historyEvents||[])add(x.id,english?(x.title_en||x.title_ar):x.title_ar,english?(x.body_en||x.body_ar):x.body_ar,'historyEvents',english?(x.period_en||x.location_en||''):[x.period_ar,x.location_ar].filter(Boolean).join(' · '),english?(x.source_text_en||x.source_text):x.source_text,x.status,{location:x.location_ar||''});
    for(const x of liveData?.educationalRecords||[])add(x.id,english?(x.title_en||x.title_ar):x.title_ar,english?(x.summary_en||x.activity_en||x.summary_ar||''):[x.activity_ar,x.summary_ar,(x.subject_claims_pending_verification_ar||[]).join(' ')].filter(Boolean).join('؛'),'schools',english?(x.location_en||''):[x.location_ar,x.era_year_ar||x.period_ar,x.cuzla].filter(Boolean).join(' · '),english?(x.source_text_en||x.source_text):x.source_text,x.status);
    for(const x of liveData?.subDistrictUpdates||[])add(x.id,english?(x.title_en||x.name_en||x.title_ar||x.name_ar):(x.title_ar||x.name_ar),english?(x.description_en||x.body_en||x.description_ar||x.body_ar):(x.description_ar||x.body_ar),'districtUpdates',english?(x.subdistrict_en||x.location_en||''):[x.subdistrict_ar,x.location_ar].filter(Boolean).join(' · '),english?(x.source_text_en||x.source_text):x.source_text,x.status);
    for(const x of liveData?.subDistricts||[]){
      const titleAr='عزلة '+String(x.district_name_ar||'');
      const titleEn='Sub-district '+String(x.district_name_en||x.district_name_ar||'');
      const bodyAr=[x.profile_ar,x.summary_ar,x.body_ar].filter(Boolean).join(' ');
      const bodyEn=[x.profile_en,x.summary_en,x.body_en].filter(Boolean).join(' ');
      add('district:'+x.district_name_ar,english?titleEn:titleAr,english?bodyEn:bodyAr,'district',
        english?'Hubaish District':'مديرية حبيش',
        english?(x.source_text_en||'Reference sub-district register, 2026'):(x.source_text||'سجل العزل المرجعي للمشروع'),
        x.status||'reference_list_pending_district_approval',
        {title_ar:titleAr,title_en:titleEn,body_ar:bodyAr,body_en:bodyEn,
          location_ar:x.location_ar||'',location_en:x.location_en||''});
    }
    for(const month of calendarData?.months||[]){
      const monthNumber=Number(month.month);
      if(monthNumber<1||monthNumber>12)continue;
      const title=english?(month.name_en||month.name):month.name;
      const body=english
        ? [month.season_en,month.climate_en,month.agriculture_en].filter(Boolean).join('. ')
        : [month.season,month.climate,month.agriculture].filter(Boolean).join('؛ ');
      add('himyar-month-'+monthNumber,title,body,'calendar',
        english?(month.gregorianMonthEn||month.gregorianMonth):month.gregorianMonth,
        'التقويم الحميري التراثي — إطار موسمي تراثي مساند للطقس',
        'heritage_calendar_reference',
        {month:monthNumber,season:month.season,climate:month.climate,agriculture:month.agriculture,
          gregorianMonth:month.gregorianMonth,calendarNote:calendarData.note});
    }
    for(const x of published||[]){const body=[x.title,x.body,x.name,x.location,x.marketCategory].filter(Boolean).join(' ');add(x.id,x.title||x.name,body,x.type,[x.location,x.createdAt].filter(Boolean).join(' · '),x.source,x.status||'approved');}
    const byId=new Map();
    for(const row of rows){
      const key=row.id||norm(row.title),old=byId.get(key);
      if(!old){byId.set(key,row);continue;}
      const merged={...old,...row,
        title_ar:row.title_ar||old.title_ar,title_en:row.title_en||old.title_en,
        body_ar:row.body_ar||old.body_ar,body_en:row.body_en||old.body_en,
        meta_ar:row.meta_ar||old.meta_ar,meta_en:row.meta_en||old.meta_en,
        source:row.source||old.source
      };
      byId.set(key,(row.body.length>old.body.length)?merged:{...merged,...old,
        title_ar:merged.title_ar,title_en:merged.title_en,body_ar:merged.body_ar,body_en:merged.body_en,
        meta_ar:merged.meta_ar,meta_en:merged.meta_en,source:merged.source
      });
    }
    const byTitle=new Map();
    for(const row of byId.values()){
      const key=norm(row.title_ar||row.title)+'|'+row.category;
      const old=byTitle.get(key);
      if(!old||(row.body.length+row.meta.length)>(old.body.length+old.meta.length))byTitle.set(key,row);
    }
    return [...byTitle.values()];
  }
  function getRecord(id){return allRecords().find(x=>x.id===String(id))||null;}
  function search(query){
    if(!data)return[];
    const raw=norm(query);if(!raw)return[];
    const districtName=window.HubaishDistrictVillages?.resolveDistrictName?.(query);
    if(districtName){
      const exact=allRecords().find(row=>{
        if(row.category!=='district')return false;
        const title=norm(row.title_ar||row.title);
        const cleanTitle=title.startsWith('عزله ')?title.slice(5):title;
        return cleanTitle===norm(districtName);
      });
      return exact?[exact]:[];
    }
    if(raw.includes('عزله ')||raw.includes('ناحيه '))return[];
    const q=queryForSearch(query);
    if(!q){
      const prefixWords=new Set(['ابحث','اعرض','اعطني','اعطيني','وين','فين','ايش','ماذا','ما','هي','هو','عن','لي','من','في','هل','قصة','صورة','افتح','اريد','اريدك','لو','سمحت','ممكن','فضلا','رجاء','اخبرني','عرفني','علمني']);
      const core=raw.split(/\s+/).filter(Boolean).filter(x=>!prefixWords.has(x)).join(' ');
      let kind='all';
      if(/^عز/.test(core))kind='district';else if(/^قر/.test(core))kind='village';else if(/^معلم/.test(core))kind='landmark';else if(/^حصن/.test(core))kind='fort';else if(/^مسجد/.test(core))kind='mosque';else if(/^مدرس/.test(core))kind='school';else if(/^اعلام|^علم/.test(core))kind='people';
      const rows=allRecords();
      const filtered=kind==='all'?rows:rows.filter(x=>{
        const hay=norm([x.title,x.body,x.meta,x.source,x.category,x.title_ar,x.title_en,x.body_ar,x.body_en,x.meta_ar,x.meta_en].filter(Boolean).join(' '));
        if(kind==='district')return x.category==='district';
        if(kind==='village')return ['district','landmarkRecords','additionalMosques'].includes(x.category);
        if(kind==='landmark')return ['landmarkRecords','additionalMosques'].includes(x.category);
        if(kind==='fort')return /حصن|حصون|قلعه|قلاع/.test(hay);
        if(kind==='mosque')return x.category==='additionalMosques'||/مسجد|جامع|قبه/.test(hay);
        if(kind==='school')return x.category==='schools'||/مدرسه|مدارس|مدرس/.test(hay);
        return x.category==='people';
      });
      return filtered.slice(0,kind==='district'?40:36);
    }
    return allRecords().filter(x=>matches([x.title,x.body,x.meta,x.source,x.location,x.cuzla,x.era,x.title_ar,x.title_en,x.body_ar,x.body_en,x.meta_ar,x.meta_en].filter(Boolean).join(' '),q)).slice(0,16);
  }
  function heritageCategory(x){
    const kind=safe(x.kind||x.category||x.title);
    if(x.category==='school'||/مدرسة|مدرسه|مدارس/.test(kind))return'school';
    if(x.category==='fort'||/حصن|قلعة|قلعه/.test(kind))return'fort';
    if(x.category==='mosque'||/مسجد|قبة|قبه|جامع/.test(kind))return'mosque';
    if(['mountain','valley','landform'].includes(x.category)||/جبل|وادي|مدرج|منظر/.test(kind))return'landform';
    return'heritage';
  }
  function renderPublicPlaces(){
    const root=$('knowledgePublicPlacesList'),filters=$('knowledgePublicPlaceFilters');
    if(!root||!filters||!data)return;
    ensureMethodologyNote(root);
    const english=/^en(?:-|$)/i.test(document.documentElement.lang||'');
    const localized=(ar,en)=>english?(en||window.HubaishReleaseI18n?.text?.(ar)||ar):(ar||'');
    const schoolRows=(data.schools||[]).map(x=>({
      ...x,
      title:localized(x.title,x.title_en),
      summary:localized(x.summary,x.summary_en),
      location:localized(x.location,x.location_en),
      period:localized(x.period,x.period_en),
      source:localized(x.source,x.source_en),
      category:'school',
      kind:localized(x.kind||'مدرسة تاريخية',x.kind_en||'Historic school')
    }));
    const liveSchools=(liveData?.educationalRecords||[]).map(x=>({
      id:x.id,
      title:localized(x.title_ar,x.title_en),
      summary:english
        ? localized([x.activity_en,x.summary_en,(x.subject_claims_pending_verification_en||[]).join(' ')].filter(Boolean).join('; '),x.description_en||x.summary_en)
        : [x.activity_ar,x.summary_ar,(x.subject_claims_pending_verification_ar||[]).join(' ')].filter(Boolean).join('؛ '),
      location:localized(x.location_ar,x.location_en)||'',
      cuzla:localized(x.cuzla||x.subdistrict_ar,x.subdistrict_en)||'',
      period:localized(x.period_ar||x.era_year_ar,x.period_en||x.era_year_en)||'',
      source:localized(x.source_text,x.source_text_en)||'',
      status:x.status||'school_record',
      category:'school',
      kind:localized('مدرسة تاريخية','Historic school')
    }));
    const liveLandmarks=(liveData?.landmarks||[]).map(x=>({
      id:x.id,
      title:localized(x.title_ar,x.title_en),
      summary:english
        ? localized(x.description_en||x.summary_en,x.summary_en)
        : x.description_ar||x.summary_ar||'',
      location:localized(x.location_ar,x.location_en)||'',
      cuzla:localized(x.cuzla||x.subdistrict_ar,x.cuzla_en||x.subdistrict_en)||'',
      era_year_ar:localized(x.era_year_ar||x.period_ar,x.era_year_en||x.period_en)||'',
      source:localized(x.source_text,x.source_text_en)||'',
      status:x.status||'',
      category:x.category||'',
      kind:localized(
        ({fort:'حصن وقلاع',mountain:'جبال ومرتفعات',valley:'أودية ومياه',mosque:'مساجد',school:'مدارس تاريخية',market:'أسواق شعبية'})[x.category]||x.category||'',
        ({fort:'Forts',mountain:'Mountains and highlands',valley:'Valleys and water',mosque:'Mosques',school:'Historic schools',market:'Traditional markets'})[x.category]||x.category||''
      )
    }));
    const source=[...(data.landmarkRecords||[]),...(data.additionalMosques||[]),...liveLandmarks,...schoolRows,...liveSchools];
    const seenIds=new Set(),seenTitles=new Set();
    const rows=source.filter(x=>{
      const id=String(x.id||'');
      const title=norm(x.title);
      if(!title||(id&&seenIds.has(id))||seenTitles.has(title))return false;
      if(id)seenIds.add(id);
      seenTitles.add(title);
      return true;
    });
    const labels=english
      ? {all:'All',fort:'Forts and castles',mosque:'Mosques and domes',landform:'Mountains and valleys',heritage:'Other landmarks',school:'Historic schools'}
      : {all:'الكل',fort:'الحصون والقلاع',mosque:'المساجد والقباب',landform:'الجبال والأودية',heritage:'معالم أخرى',school:'مدارس تاريخية'};
    const types=['all','fort','mosque','landform','heritage','school'];
    filters.replaceChildren();
    let active='all';
    const draw=()=>{
      const byCategory=active==='all'?rows:rows.filter(x=>heritageCategory(x)===active);
      const villageNeedle=norm(activeVillageFilter);
      const visible=villageNeedle?byCategory.filter(x=>window.HubaishDistrictVillages?.matchesRecordLocation?.(x,activeVillageFilter,'village')??norm([x.location,x.cuzla,x.subdistrict].filter(Boolean).join(' ')).includes(villageNeedle)):byCategory;
      fill(root,visible,x=>{
        const meta=[x.kind,x.location,x.cuzla?(english?'Sub-district: ':'العزلة: ')+x.cuzla:'',x.era_year_ar||x.period,x.source||x.source_text].filter(Boolean).join(' · ');
        const n=card(x.title,[x.summary||x.activity_ar,english?x.conservation_rule_en:x.conservation_rule].filter(Boolean).join(english?'; ':'؛ '),meta,statusLabel(x.evidence||x.status||(english?'Historical reference':'إحالة تاريخية')));
        n.dataset.knowledgeCategory=heritageCategory(x);
        if(x.id)n.dataset.knowledgeId=String(x.id);
        const actions=el('div','card-actions');
        const open=el('button','btn-sm','فتح البطاقة');open.type='button';
        open.addEventListener('click',()=>window.HubaishOpenKnowledgeRecord?.(x.id));
        const ask=el('button','btn-sm','اسأل المساعد');ask.type='button';ask.dataset.ask=x.title;
        actions.append(open,ask);n.append(actions);return n;
      },english?'No cards in this category.':'لا توجد بطاقات في هذا التصنيف.');
      filters.querySelectorAll('[data-heritage-filter]').forEach(b=>b.classList.toggle('active',b.dataset.heritageFilter===active));
      filters.querySelector('[data-clear-village-filter]')?.remove();
      if(activeVillageFilter){
        const clear=el('button','filter-pill active','قرية '+activeVillageFilter+' ×');
        clear.type='button';clear.dataset.clearVillageFilter='true';
        clear.addEventListener('click',()=>{activeVillageFilter='';draw();});
        filters.append(clear);
      }
    };
    types.forEach(type=>{
      const b=el('button','filter-pill'+(type==='all'?' active':''),labels[type]);
      b.type='button';b.dataset.heritageFilter=type;
      b.addEventListener('click',()=>{active=type;draw();});filters.append(b);
    });
    window.HubaishKnowledgeSetPublicPlaceFilter=type=>{
      if(!types.includes(type))return;
      active=type;draw();
    };
    window.HubaishKnowledgeSetLocationFilter=village=>{
      activeVillageFilter=safe(village,90);draw();
    };
    draw();
  }
  function renderReviewRecords(){
    const root=$('unverifiedHistoricalRecordsList');if(!root||!reviewData)return;
    root.replaceChildren();
    for(const x of reviewData.records||[]){
      const n=card(x.title,x.body,[x.location_note,x.source_text].filter(Boolean).join(' · '),'سجل تاريخي — لا يُعرض ضمن معالم المديرية أو مسارات الزيارة');
      n.dataset.reviewId=x.id;
      if(x.source_url){const a=el('a','btn-sm','المصدر');a.href=x.source_url;a.target='_blank';a.rel='noopener noreferrer';n.append(a);}
      root.append(n);
    }
  }
  function answer(question){
    if(!data)return null;
    const q=norm(question);
    if(/التقويم الحميري|الشهر الحميري|ذو الحله|ذو المعين|ذو الدثا|ذو الثابه|ذو مبكر|ذو القياظ|ذو المذراء|ذو الخريف|ذو علان|ذو الصراب|ذو المهله|ذو الن|الال/.test(q)){
      const months=calendarData?.months||[];
      const requested=months.find(month=>q.includes(norm(month.name))||
        (month.month===12&&/ذو الن|الال/.test(q)));
      let currentMonth=0;
      try{
        const part=new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Aden',month:'2-digit'}).format(new Date());
        currentMonth=Number(part);
      }catch{currentMonth=new Date(Date.now()+3*60*60*1000).getUTCMonth()+1;}
      const month=requested||months.find(item=>Number(item.month)===currentMonth);
      if(month){
        const currentLabel=requested?'الشهر المطلوب':'الشهر الحالي وفق توقيت اليمن';
        return currentLabel+': '+month.name+' — '+month.gregorianMonth+'\\n'+month.season+'؛ '+month.climate+'\\nتوصية الموسم: '+month.agriculture+'\\n'+(calendarData.note||'');
      }
      return 'بيانات التقويم الحميري غير محمّلة حالياً. افتح أداة الطقس لإعادة تحميل التقويم.';
    }
    if(/162023|162 023|تقدير 2025|سكان 2025|population 2025/.test(q))return'تقدير HNRP/OCHA لعام 2025 هو 162,023 نسمة، ويشمل المقيمين والنازحين داخلياً. هذا تقدير تخطيطي وليس تعداداً جديداً، ويُعرض منفصلاً عن تعداد 2004.';
    if(/105998|105 998|تعداد 2004|سكان 2004/.test(q))return'بلغ عدد السكان 105,998 نسمة وفق تعداد 2004 المنقول عن المركز الوطني للمعلومات اليمني. لا يُجمع هذا الرقم مع تقدير 2025 لأن نوع القياس وسنته مختلفان.';
    if(/سوق|الجمعة|جمعه|السوق الاسبوعي/.test(q))return'يسجل المركز الوطني للمعلومات يوم الجمعة لسوق مديرية حبيش الأسبوعي. يظل موقع السوق الحالي وساعات نشاطه بحاجة إلى تأكيد ميداني.';
    if(/زراعه|زراعي|محاصيل|حبوب|بقول|بن|فواكه|حصاد مياه|مدرجات/.test(q))return'تسجل المراجع المحاصيل والأنشطة الزراعية التالية في حبيش: الحبوب والبقوليات والبن والفواكه والخضروات، إلى جانب المدرجات الزراعية ومشاريع حصاد مياه الأمطار. تختلف المواسم حسب الارتفاع والقرية؛ تحقّق محلياً قبل الزيارة.';
    if(/الزوم|قبه الزوم/.test(q))return'تقع قبة الزوم في شرق ظُلمة السفلى. تصف دراسة علي يحيى الحبابي عمارتها وفناءها ومئذنتها وبركها وترميمها خلال 2004–2005م. عنوان المقال يذكر «حيس»، لكن متن الدراسة يحدد الموقع في ظُلمة/حبيش. لا يثبت المقال تاريخ تأسيس القبة.';
    if(/همدان|خولان|الناهي|النسب|قبائل/.test(q)){
      const n=(data.researchNotes||[]).find(x=>x.id==='al-hajri-tribal-reference-scope'||x.id==='al-nahi-family-disambiguation');
      return n?n.title+'\n'+n.body+'\nالمصدر: '+n.source:'تُعرض إحالات الحجري بوصفها مادة مرجعية تاريخية لا إثباتاً لنسب أسرة معاصرة.';
    }
    const rules=[
      [/وحاظه|هجره وحاظه|wuhaza/,'هجرة وحاظة','كانت مركز ولاية وعلم في القرنين الخامس والسادس الهجريين، وترتبط باللغة وغريب الألفاظ والفقه والأدب. يذكر الأكوع تراجم لسبعة من علمائها، ويحيل إلى ج4، ص2329–2331. وتُنسب إلى زيد الفائشي خزانة قيل إنها بلغت نحو 500 كتاب فقهي، ولا تُعرض بوصفها مكتبة عامة للمدرسة.'],
      [/الزواحي|مدرسه الزواحي/,'مدرسة الزواحي','تقع في قرية الزواحي بعزلة كومان. ينسب الأكوع البناء والوقف إلى قاسم بن حمير الوائلي، بينما يذكر الجندي في السلوك ص431 بعض مشايخ بني وائل دون تسمية شخص. وتنقل الرواية المحلية مواد «التنبيه» و«صحيح البخاري» و«نظام الغريب» على أنها مقررات منسوبة، وتحتاج إلى مقابلة نصية ولا تُعرض كمنهج محسوم.'],
      [/نظام الغريب|عيسى بن ابراهيم|عيسى الربعي/,'نظام الغريب','كتاب في اللغة وغريب الألفاظ ينسب إلى عيسى بن إبراهيم الربعي الوحاظي (458–528هـ بحسب الترجمة المنقولة). ويذكر التقرير دفنه بجامع الجعامي، مع بقاء موضع الدفن بحاجة إلى تحقق ميداني.'],
      [/زيد بن الحسن|التهذيب|الفائشي/,'زيد بن الحسن الفائشي','فقيه من وحاظة ينسب إليه كتاب «التهذيب». وتُنسب إليه خزانة قيل إنها بلغت نحو 500 كتاب فقهي؛ لا يصح تحويل ذلك إلى مكتبة عامة للمدرسة دون دليل.'],
      [/اسماعيل بن ابراهيم الوحاظي|الاوابد|قيد الاوابد/,'إسماعيل بن إبراهيم الوحاظي','لغوي وأديب، أخو عيسى. تنسب إليه قصيدة «الأوابد» وشرحها، مع اختلاف في عنوان العمل بين بعض النقول.'],
      [/مروحه|النقش الخشبي|1183|811/,'مسجد مروحة','يقع في عزلة نقيل العقاب. ينقل التقرير نقشاً خشبياً يؤرخ البناء إلى 811هـ / 1409م، ويذكر أن البناء الحالي يعود إلى 1183هـ / 1718م. التفريغ الحرفي للنقش يحتاج إلى صورة أدق أو معاينة.'],
      [/بين الدور|359/,'قبة مسجد بين الدور','تقع في قرية بين الدور بعزلة قحزة. ينقل التقرير تاريخ 359هـ / 963م من دراسة منشورة؛ ينبغي مطابقة النقش الأصلي قبل اعتماد لوحة أثرية نهائية.'],
      [/حصن خدد|قلعه خدد|خدد/,'حصن خدد','يُوصف بقصر وآبار وكروف منحوتة في الصخر الأسود وسدود حميرية، وتذكر المصادر أنه صار أطلالاً. يوجد اختلاف في تحديد موضعه بين روايات التقرير؛ لذلك لا تُعتمد إحداثيات قبل مسح ميداني.'],
      [/حصن العضادي|العضادي/,'حصن العضادي','يورد التقرير حصناً وسداً ومسجداً في قرية العضادي، وينقل عن مصدر ثانوي تقديراً بين 400 و500 سنة ونقوشاً كوفية وثلثاً ورقعة. يحتاج التأريخ والوصف إلى الرجوع إلى الدراسة الميدانية الأصلية.'],
      [/حصن يريس|شاحط|بني وائل/,'حصن يريس وقرية شاحط','يربط التقرير حصن يريس بإمارة بني وائل بن عيسى الحميريين ويذكر شاحط مدينةً لهم قبل القرن الخامس الهجري، نقلاً عن عمارة اليمني. لا تُعامل هذه الرواية اسماً إضافياً للعزل الـ22.']
    ];
    for(const [re,title,body] of rules)if(re.test(q)){
      if(isEnglish()&&re.source==='بين الدور|359'){
        return 'Bayn al-Dur Mosque and Dome\nThe dome is in Bayn al-Dur Village, Qahzah Sub-district. A published study reports an inscription dated 359 AH / 963 CE. The date and the description of the dome are attributed to that study; the original inscription should be reviewed before making a definitive archaeological claim.';
      }
      return title+'\n'+body;
    }
    const found=search(question)[0];return found?found.title+'\n'+found.body+'\n'+found.meta+'\nالمصدر: '+found.source:null;
  }
  async function filePayload(form,type,overrideFile=null){
    const file=overrideFile||form.querySelector('input[type=file]')?.files?.[0];if(!file)return null;
    let upload=file,mimeType=file.type,name=file.name.slice(0,120);
    if(file.type.startsWith('video/')){
      if(type!=='photo'||!['video/mp4','video/webm'].includes(file.type))throw new Error('الفيديو يجب أن يكون MP4 أو WebM ضمن نموذج وسائط الزوار.');
      if(file.size>20*1024*1024)throw new Error('الفيديو يجب ألا يتجاوز 20 ميغابايت.');
      const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(new Error('تعذرت قراءة الفيديو.'));reader.readAsDataURL(file)});
      return {name,mimeType,dataUrl};
    }
    const maxPhotoBytes=type==='photo'?10*1024*1024:300*1024;
    if(file.size>maxPhotoBytes)throw new Error(type==='photo'?'الصورة يجب ألا تتجاوز 10 ميغابايت.':'الملف بعد التجهيز يجب ألا يتجاوز 300 كيلوبايت.');
    const allowed=['application/pdf','text/plain','image/jpeg','image/png','image/webp','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if(!allowed.includes(file.type))throw new Error('نوع الملف غير مدعوم. استخدم PDF أو DOCX أو TXT أو صورة.');
    if(type==='archive'&&file.type.startsWith('image/')){
      if(typeof createImageBitmap!=='function')throw new Error('هذا الجهاز لا يدعم ختم صور الوثائق. استخدم متصفحاً يدعم Canvas أو أرسل ملف PDF.');
      const bitmap=await createImageBitmap(file);
      try{
        const canvas=document.createElement('canvas'),scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw new Error('تعذر تجهيز علامة الأرشيف للصورة.');
        ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
        const owner=safe(form.querySelector('[name=ownerName]')?.value)||safe(form.querySelector('[name=name]')?.value)||'صاحب الوثيقة غير محدد';
        ctx.save();ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(-Math.PI/7);ctx.textAlign='center';ctx.font='bold '+Math.max(15,canvas.width*.032)+'px sans-serif';
        for(let y=-canvas.height*1.4;y<canvas.height*1.4;y+=Math.max(130,canvas.width*.27)){
          for(let x=-canvas.width*1.4;x<canvas.width*1.4;x+=Math.max(190,canvas.width*.53)){
            ctx.fillStyle='rgba(255,226,145,.22)';ctx.fillText('أرشيف دليل حبيش الذكي',x,y);
            ctx.fillStyle='rgba(255,255,255,.22)';ctx.fillText(owner,x,y+Math.max(20,canvas.width*.04));
          }
        }
        ctx.restore();
        upload=await new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('تعذر حفظ صورة الوثيقة الموسومة.')),'image/webp',.78));
        if(upload.size>300*1024)throw new Error('حجم الصورة بعد إضافة العلامة المائية يتجاوز 300 كيلوبايت. قلّل أبعاد الصورة ثم أعد المحاولة.');
        mimeType='image/webp';name=name.replace(/\.[^.]+$/,'')+'.webp';
      }finally{bitmap.close?.()}
    }
    const dataUrl=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(new Error('تعذرت قراءة الملف.'));reader.readAsDataURL(upload)});
    return {name,mimeType,dataUrl};
  }
  async function submit(form,type){
    await window.HubaishPhotoContributionDraft?.saveNow?.(form);
    await window.HubaishImageCompressor?.waitForForm?.(form);
    const consent=form.querySelector('[name=publishConsent]')?.checked===true;
    if(!consent){throw new Error('يلزم تأكيد حقك في إرسال المادة والموافقة على مراجعتها قبل النشر.')}
    const value=name=>safe(form.querySelector('[name='+name+']')?.value);
    const payload={type,website:value('website'),name:value('name'),title:value('title'),landmarkName:value('landmarkName'),body:value('body'),source:value('source'),location:value('location'),contact:value('contact'),ownerName:value('ownerName'),marketCategory:value('marketCategory'),publicContact:form.querySelector('[name=publicContact]')?.checked===true,publishConsent:consent};
    if(!payload.title||!payload.body)throw new Error('أدخل العنوان والتفاصيل.');
    if(type==='photo'&&!payload.landmarkName)throw new Error('أدخل اسم المعلم.');
    if(type==='photo'){
      const mediaFile=form.querySelector('[name=attachment]')?.files?.[0],videoUrl=value('videoUrl');
      const selectedType=value('mediaType')||'photo';
      const mediaType=mediaFile?.type?.startsWith('video/')?'video':mediaFile?.type?.startsWith('image/')?'photo':selectedType;
      payload.mediaType=mediaType;payload.license='CC BY 4.0';payload.videoUrl=videoUrl;payload.photographer=value('photographer');payload.type=undefined;
      if(!isMeaningfulPersonName(payload.name)||!isMeaningfulPersonName(payload.photographer)){
        throw new Error('أدخل اسماً حقيقياً لصاحب الصورة واسم المصوّر. لا تُقبل النقاط أو المسافات أو الأسماء الوهمية.');
      }
      if(mediaType==='photo'){
        if(!mediaFile)throw new Error('اختر صورة قبل الإرسال.');
        if(!mediaFile.type.startsWith('image/'))throw new Error('اختر ملف صورة عند تحديد نوع المساهمة صورة.');
        if(!payload.photographer)throw new Error('أدخل اسم المصوّر كما سيظهر في معرض الصور.');
        const framedFile=await window.HubaishHeritageFrame?.fileForUpload?.(form);
        if(!framedFile)throw new Error('لم تجهز معاينة البرواز. اختر الصورة وانتظر ظهور المعاينة.');
        payload.attachment=await filePayload(form,type,framedFile);
      }else{
        if(!mediaFile&&!videoUrl)throw new Error('ارفع فيديو أو أدخل رابط MP4 / WebM مباشر.');
        if(mediaFile){
          if(!['video/mp4','video/webm'].includes(mediaFile.type))throw new Error('اختر ملف فيديو MP4 أو WebM.');
          if(mediaFile.size>20*1024*1024)throw new Error('الفيديو يجب ألا يتجاوز 20 ميغابايت.');
          const progress=event=>form.dispatchEvent(new CustomEvent('hubaish:upload-progress',{detail:event.detail||event}));
          if(!window.HubaishCloud?.submitVisitorVideo)throw new Error('خدمة رفع الفيديو غير مهيأة على هذا الجهاز. أرسل الملف يدوياً عبر واتساب الإدارة وأرفقه بنفسك.');
          const result=await window.HubaishCloud.submitVisitorVideo(mediaFile,payload,progress);
          if(!result?.ok)throw new Error(result?.error||'تعذر إرسال الفيديو إلى المراجعة.');
          form.reset();
          form.dispatchEvent(new CustomEvent('hubaish:submission-complete',{bubbles:true}));
          form.dispatchEvent(new CustomEvent('hubaish:upload-complete'));
          return result;
        }else payload.attachment=null;
      }
      const result=await window.HubaishCloud?.submitVisitorMedia?.(payload);
      if(!result?.ok)throw new Error(result?.error||'تعذر إرسال الوسائط إلى قائمة المراجعة.');
      form.reset();
      form.dispatchEvent(new CustomEvent('hubaish:submission-complete',{bubbles:true}));
      return result;
    }
    payload.attachment=await filePayload(form,type);
    const result=await window.HubaishCloud?.submitCommunitySubmission?.(payload);
    if(!result?.ok)throw new Error(result?.error||'تعذر إرسال الطلب إلى الخادم.');
    form.reset();return result;
  }
  function bindForm(id,type){
    const form=$(id);if(!form)return;
    form.addEventListener('submit',async e=>{
      e.preventDefault();const button=form.querySelector('[type=submit]');if(button)button.disabled=true;
      try {
        const result=await submit(form,type);
        const published=result?.autoPublished===true;
        const english=/^en(?:-|$)/i.test(document.documentElement.lang||'');
        const message=english?(result?.message_en||result?.message):(result?.message||'تم إرسال طرحك للمراجعة');
        const description=english?(result?.description_en||''):(result?.description||'');
        const confirmation=[message,description].filter(Boolean).join(' ');
        const note=form.querySelector('[data-heritage-frame-status]')||form.querySelector('p[aria-live]');
        if(note)note.textContent=confirmation||(published?'تم نشر الإعلان بعد فحص الحماية. لا تظهر وسيلة التواصل إلا بموافقتك.':'وصل طلبك إلى قائمة مراجعة الإدارة. لن يظهر للزوار قبل الاعتماد.');
        if(confirmation)window.showToast?.(confirmation);
        else window.showToast?.(published?'تم نشر الإعلان بعد فحص الحماية.':'وصل الطلب إلى قائمة المراجعة.');
      } catch(error){
        const note=form.querySelector('[data-heritage-frame-status]')||form.querySelector('p[aria-live]');
        if(note)note.textContent=error.message||'تعذر إرسال الطلب. حاول مرة أخرى.';
        window.showToast?.(error.message||'تعذر الإرسال.');
      }
      finally{if(button)button.disabled=false}
    });
  }
  function configureVideoFallback(){
    const form=$('photoContributionForm'),link=form?.querySelector('[data-admin-whatsapp-fallback]');
    if(!link)return;
    const update=()=>{
      const raw=String(window.HubaishLiveAppConfig?.getConfig?.()?.admin_whatsapp||'').trim();
      const digits=raw.replace(/\D/g,'');
      if(digits.length<8||digits.length>15){link.hidden=true;link.removeAttribute('href');return;}
      const note='أرسل ملف الفيديو يدوياً مع العنوان والمكان واسم المصوّر. الملف المرفق عبر واتساب لا يدخل تلقائياً إلى طابور المراجعة.';
      link.href='https://wa.me/'+digits+'?text='+encodeURIComponent('مرحباً، أرسل فيديو لمراجعته ونشره في دليل حبيش الذكي. '+note);
      link.hidden=false;
    };
    update();
    window.HubaishLiveAppConfig?.ready?.then(update).catch(()=>{});
    window.addEventListener('hubaish:live-content-updated',update);
  }
  async function refreshPublished(){
    if(!navigator.onLine||!window.HubaishCloud?.getPublishedCommunitySubmissions)return;
    try{
      const next=await window.HubaishCloud.getPublishedCommunitySubmissions();
      if(!Array.isArray(next)||sameContent(published,next))return;
      published=next;localStorage.setItem(CACHE_KEY,JSON.stringify(published));render();
    }
    catch{ /* keep the last approved snapshot for offline use */ }
  }
  async function load(){
    const readCached=(suffix,fallback)=>window.HubaishOffline?.readJSON
      ? window.HubaishOffline.readJSON(CACHE_KEY+suffix,fallback)
      : (()=>{try{return JSON.parse(localStorage.getItem(CACHE_KEY+suffix)||JSON.stringify(fallback))}catch{return fallback}})();
    let renderChanged=false;
    const cachedBase=readCached(':base',null);
    const cachedData=hasCompleteBaseData(cachedBase)?scrubHiddenPublicData(cachedBase):null;
    if(!sameContent(data,cachedData)){data=cachedData;renderChanged=true;}
    const cachedLive=scrubLivePublicData(readCached(':live',liveData));
    if(!sameContent(liveData,cachedLive)){liveData=cachedLive;renderChanged=true;}
    const cachedReview=readCached(':review',reviewData);
    if(cachedReview&&Array.isArray(cachedReview.records))cachedReview.records=cachedReview.records.filter(row=>row?.id!=='dhuhrah-historical-geographic-review');
    if(!sameContent(reviewData,cachedReview)){reviewData=cachedReview;renderChanged=true;}
    const cachedCalendar=readCached(':himyar',calendarData);
    if(cachedCalendar&&Array.isArray(cachedCalendar.months)&&cachedCalendar.months.length===12)calendarData=cachedCalendar;
    let cachedPublished=readCached('',[]);
    if(!Array.isArray(cachedPublished))cachedPublished=[];
    if(!sameContent(published,cachedPublished)){published=cachedPublished;renderChanged=true;}
    if(data&&renderChanged)render();
    const sources=[
      [DATA_URL,':base','base'],
      ['./data/live-content.json',':live','live'],
      ['./data/geography-review.json',':review','review'],
      ['./data/himyar-calendar.json',':himyar','himyar']
    ];
    const refreshOne=async ([url,suffix,key])=>{
      const fresh=window.HubaishOffline?.fetchJSON
        ? await window.HubaishOffline.fetchJSON(url,{cache:'no-cache',headers:{Accept:'application/json'}},5000)
        : await fetch(url,{cache:'no-cache'}).then(async response=>{if(!response.ok)throw new Error('HTTP '+response.status);return response.json()});
      if(!fresh||typeof fresh!=='object'||Array.isArray(fresh))throw new Error('Invalid '+key+' data');
      if(key==='base'){
        if(!hasCompleteBaseData(fresh))throw new Error('Invalid heritage knowledge data');
        const next=scrubHiddenPublicData(fresh);
        if(!sameContent(data,next)){data=next;renderChanged=true;}
      }
      else if(key==='live'){
        const next=scrubLivePublicData(fresh);
        if(!sameContent(liveData,next)){liveData=next;renderChanged=true;}
      }
      else if(key==='review'){
        const next={...fresh};
        if(Array.isArray(next.records))next.records=next.records.filter(row=>row?.id!=='dhuhrah-historical-geographic-review');
        if(!sameContent(reviewData,next)){reviewData=next;renderChanged=true;}
      }
      else if(key==='himyar'){
        if(!Array.isArray(fresh.months)||fresh.months.length!==12)throw new Error('Invalid Himyar calendar data');
        if(!sameContent(calendarData,fresh)){calendarData=fresh;renderChanged=true;}
      }
      try{
        const cacheValue=key==='live'?liveData:key==='himyar'?calendarData:fresh;
        if(window.HubaishOffline?.writeJSON)window.HubaishOffline.writeJSON(CACHE_KEY+suffix,cacheValue);
        else localStorage.setItem(CACHE_KEY+suffix,JSON.stringify(cacheValue));
      }catch{}
    };
    await Promise.allSettled(sources.map(refreshOne));
    if(data&&renderChanged)render();
    window.dispatchEvent(new CustomEvent('hubaish:knowledge-ready'));
    if(navigator.onLine)void refreshPublished();
  }
  window.HubaishKnowledge={search,answer,load,getData:()=>data,getLiveData:()=>liveData,getCalendarData:()=>calendarData,getRecord,allRecords,getReviewRecords:()=>reviewData?.records||[],setPublicPlaceFilter:type=>window.HubaishKnowledgeSetPublicPlaceFilter?.(type),setLocationFilter:village=>window.HubaishKnowledgeSetLocationFilter?.(village)};
  document.addEventListener('DOMContentLoaded',()=>{
    load();
    bindForm('authorSubmissionForm','author');
    bindForm('familyCvForm','family');
    bindForm('archiveSubmissionForm','archive');
    bindForm('landmarkContributionForm','landmark');
    bindForm('figureContributionForm','figure');
    bindForm('photoContributionForm','photo');
    configureVideoFallback();
    bindForm('initiativeContributionForm','initiative');
    window.addEventListener('online',refreshPublished);
    window.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshPublished()});
    window.setInterval(()=>{if(document.visibilityState==='visible')refreshPublished()},15000);
    window.addEventListener('hubaish:languagechange',render);
    window.addEventListener('hubaish:tab-change',render);
    window.addEventListener('hubaish:heritage-route-change',render);
    window.addEventListener('hubaish:heritage-pane-change',render);
    window.addEventListener('hubaish:more-tab-change',render);
  },{once:true});
})();
