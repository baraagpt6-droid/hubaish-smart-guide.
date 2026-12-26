'use strict';
(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  const themes = [
    {name:'ذهبي ملكي', base:'#4a3214', mid:'#a8792d', accent:'#f0c96b', light:'#fff3c8', ink:'#39220b'},
    {name:'زمردي تراثي', base:'#063b30', mid:'#16866b', accent:'#c3a45d', light:'#e9dba2', ink:'#073226'},
    {name:'ليلي فاخر', base:'#101327', mid:'#34345e', accent:'#d2a85e', light:'#f7dfad', ink:'#16172c'},
    {name:'أبيض كلاسيكي', base:'#e9e3d3', mid:'#fffdf4', accent:'#90651e', light:'#263a2c', ink:'#263a2c', pale:true}
  ];
  const quotes = ['حُبيش.. ذاكرة الغيم وحكاية المكان','من جبال حُبيش تبدأ الحكاية','تراث حُبيش في القلب','ذكرى من قرى حُبيش'];
  const MAX_MEMORY_PHOTO_BYTES = 10 * 1024 * 1024;
  const ALLOWED_MEMORY_PHOTO_TYPES = new Set(['image/jpeg','image/png','image/webp']);
  let dialog, canvas, image = null, file = null, objectUrl = '', theme = 0, zoom = 1, pan = {x:0,y:0};
  const pointers = new Map();
  let gesture = null, memoryShelf = null, memoryButton = null, saving = false;
  let memoryDbPromise = null;
  const memoryObjectUrls = new Set();
  const button = (text, fn, cls = 'hubaish-gold-action') => {
    const b = el('button',cls,text); b.type = 'button'; b.onclick = fn; return b;
  };
  function icon(node, name) {
    const glyph = window.HubaishLineIcon?.(name);
    if (glyph) node.prepend(glyph);
    return node;
  }
  const field = name => $('[data-memory-field="'+name+'"]', dialog);
  const status = text => { const n = $('#hubaishMemoryStatus'); if (n) n.textContent = text; };
  function isMeaningfulPersonName(value){
    const text=String(value||'').trim();
    if(Array.from(text.matchAll(/\p{L}/gu)).length<2)return false;
    const normalized=text.toLocaleLowerCase('ar').replace(/[\s._…\-\/\\]+/gu,'');
    return !new Set(['na','n/a','none','null','unknown','undefined','غيرمحدد','غيرمعروف','مجهول','بدوناسم','لااعرف']).has(normalized);
  }
  function round(ctx,x,y,w,h,r) {
    ctx.beginPath(); ctx.roundRect(x,y,w,h,r);
  }
  function text(ctx, value, x, y, size, color, weight = 600, max = 1260) {
    ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.fillStyle = color;
    ctx.font = weight+' '+size+'px '+getComputedStyle(document.body).fontFamily;
    ctx.shadowColor='rgba(0,0,0,.28)';ctx.shadowBlur=5;ctx.shadowOffsetY=2;
    ctx.fillText(String(value),x,y,max);
    ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  }
  const frame = {x:110,y:260,w:1220,h:940};
  function clampPan() {
    if (!image) { pan = {x:0,y:0}; return; }
    const scale = Math.max(frame.w/image.width,frame.h/image.height)*zoom;
    const maxX = Math.max(0,(image.width*scale-frame.w)/2), maxY = Math.max(0,(image.height*scale-frame.h)/2);
    pan.x = Math.max(-maxX,Math.min(maxX,pan.x)); pan.y = Math.max(-maxY,Math.min(maxY,pan.y));
  }
  function ornament(ctx, t) {
    ctx.strokeStyle = t.accent; ctx.lineWidth = 3;
    for (const x of [52,1390]) for (const y of [55,1745]) {
      ctx.save(); ctx.translate(x,y); ctx.rotate(Math.PI/4);
      for (let r=14;r<=34;r+=10) { ctx.strokeRect(-r,-r,r*2,r*2); }
      ctx.restore();
    }
    ctx.globalAlpha = .48;
    for (let x=150;x<1300;x+=36) {
      for (const y of [49,1751]) {
        ctx.beginPath(); ctx.moveTo(x,y-8); ctx.lineTo(x+8,y); ctx.lineTo(x,y+8); ctx.lineTo(x-8,y); ctx.closePath(); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  function draw() {
    if (!canvas) return;
    canvas.classList.toggle('hubaish-memory-empty-prompt', !image);
    const ctx = canvas.getContext('2d'), t = themes[theme], w=1440,h=1800;
    ctx.clearRect(0,0,w,h);
    const bg = ctx.createLinearGradient(0,0,w,h); bg.addColorStop(0,t.base); bg.addColorStop(.55,t.mid); bg.addColorStop(1,t.base);
    ctx.fillStyle = bg; ctx.fillRect(0,0,w,h);
    const glow = ctx.createRadialGradient(720,180,10,720,180,780);
    glow.addColorStop(0,'rgba(255,227,149,.26)'); glow.addColorStop(1,'rgba(255,227,149,0)');
    ctx.fillStyle = glow; ctx.fillRect(0,0,w,h);
    ctx.strokeStyle=t.accent; ctx.lineWidth=12; round(ctx,25,25,w-50,h-50,36); ctx.stroke();
    ctx.lineWidth=3; round(ctx,72,72,w-144,h-144,26); ctx.stroke(); ornament(ctx,t);
    text(ctx,'إطار الذكرى من حُبيش',720,165,65,t.light,800);
    ctx.save(); round(ctx,frame.x,frame.y,frame.w,frame.h,36); ctx.clip();
    if (image) {
      clampPan();
      const scale=Math.max(frame.w/image.width,frame.h/image.height)*zoom;
      const iw=image.width*scale, ih=image.height*scale;
      ctx.drawImage(image,frame.x+(frame.w-iw)/2+pan.x,frame.y+(frame.h-ih)/2+pan.y,iw,ih);
    } else {
      const sky=ctx.createLinearGradient(0,frame.y,0,frame.y+frame.h);
      sky.addColorStop(0,t.mid); sky.addColorStop(1,t.base); ctx.fillStyle=sky; ctx.fillRect(frame.x,frame.y,frame.w,frame.h);
      ctx.globalAlpha=t.pale ? .7 : .75; ctx.strokeStyle=t.accent; ctx.lineWidth=5;
      ctx.beginPath(); ctx.arc(720,680,235,Math.PI,0); ctx.stroke();
      for (let k=0;k<5;k++) {
        const y=770+k*76;
        ctx.beginPath(); ctx.moveTo(90,y+120);
        ctx.lineTo(355,y-95); ctx.lineTo(530,y+20); ctx.lineTo(735,y-160);
        ctx.lineTo(930,y-10); ctx.lineTo(1080,y-85); ctx.lineTo(1350,y+95); ctx.stroke();
      }
      ctx.globalAlpha=1;
      ctx.save();
      ctx.fillStyle='rgba(5,20,15,.84)'; round(ctx,285,1006,870,148,28); ctx.fill();
      ctx.strokeStyle=t.accent; ctx.lineWidth=3; round(ctx,285,1006,870,148,28); ctx.stroke();
      text(ctx,'اختر صورة من الاستوديو لتزيين ذكراك',720,1095,42,t.light,800,800);
      ctx.restore();
    }
    ctx.restore(); ctx.strokeStyle=t.accent;ctx.lineWidth=9;round(ctx,frame.x,frame.y,frame.w,frame.h,36);ctx.stroke();
    const banner=ctx.createLinearGradient(130,0,1310,0);
    banner.addColorStop(0,t.pale ? '#d9bb76' : t.accent);
    banner.addColorStop(.5,t.pale ? '#f5e3ac' : t.light);
    banner.addColorStop(1,t.pale ? '#d9bb76' : t.accent);
    ctx.fillStyle=banner; round(ctx,110,1240,1220,125,22);ctx.fill();
    text(ctx,field('quote')?.value||quotes[0],720,1320,43,t.ink,800,1160);
    text(ctx,[field('district')?.value,field('village')?.value].filter(Boolean).join(' · ')||'مديرية حُبيش، محافظة إب',720,1465,43,t.light,700);
    const owner=field('name')?.value.trim(),photographer=field('photographer')?.value.trim();
    if(owner) text(ctx,'صاحب الصورة: '+owner,720,1535,32,t.light,700);
    if(photographer) text(ctx,'تصوير: '+photographer,720,1600,32,t.light,700);
    text(ctx,'دليل حُبيش الذكي',720,1680,35,t.accent,700);
  }
  function resetView() { zoom=1;pan={x:0,y:0};const range=$('[data-memory-zoom]',dialog);if(range)range.value='1';draw(); }
  function selectFile(selected) {
    if (!selected || !ALLOWED_MEMORY_PHOTO_TYPES.has(selected.type)) {
      status('اختر صورة بصيغة JPG أو PNG أو WebP.');
      return;
    }
    if (selected.size <= 0 || selected.size > MAX_MEMORY_PHOTO_BYTES) {
      status('حجم الصورة يجب أن يكون أكبر من صفر ولا يتجاوز 10 ميغابايت.');
      return;
    }
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    objectUrl=URL.createObjectURL(selected);
    const next=new Image(), url=objectUrl;
    next.onload=()=>{if(url!==objectUrl)return;image=next;file=selected;resetView();status('تم اختيار الصورة.');};
    next.onerror=()=>{if(url===objectUrl)status('تعذر قراءة الصورة.');};
    next.src=url;
  }
  function updateZoom(value) {
    zoom=Math.max(1,Math.min(4,Number(value)||1));
    const range=$('[data-memory-zoom]',dialog); if(range)range.value=String(zoom);
    clampPan();draw();
  }
  function bindPan() {
    const point=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*1440/r.width,y:(e.clientY-r.top)*1800/r.height};};
    const distance=()=>{const [a,b]=[...pointers.values()];return b?Math.hypot(a.x-b.x,a.y-b.y):0;};
    canvas.addEventListener('pointerdown',e=>{
      if(!image)return;
      pointers.set(e.pointerId,point(e));canvas.setPointerCapture(e.pointerId);
      gesture={distance:distance(),zoom};
    });
    canvas.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId))return;
      const old=pointers.get(e.pointerId),next=point(e);pointers.set(e.pointerId,next);
      if(pointers.size>1&&gesture?.distance) updateZoom(gesture.zoom*distance()/gesture.distance);
      else {pan.x+=next.x-old.x;pan.y+=next.y-old.y;clampPan();draw();}
    });
    const end=e=>{pointers.delete(e.pointerId);gesture={distance:distance(),zoom};};
    canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
    canvas.addEventListener('wheel',e=>{if(!image)return;e.preventDefault();updateZoom(zoom+(e.deltaY<0?.1:-.1));},{passive:false});
  }
  function blob() { return new Promise(resolve=>canvas.toBlob(resolve,'image/png')); }
  async function fileForReview() {
    await document.fonts?.ready;
    draw();
    const scales=[1,.85,.7,.55],qualities=[.88,.82,.76,.7,.64,.58];
    for(const scale of scales){
      const output=document.createElement('canvas');
      output.width=Math.max(1,Math.round(canvas.width*scale));
      output.height=Math.max(1,Math.round(canvas.height*scale));
      const context=output.getContext('2d',{alpha:false});
      if(!context)throw new Error('تعذر تجهيز صورة إطار الذكرى.');
      context.drawImage(canvas,0,0,output.width,output.height);
      for(const quality of qualities){
        const value=await new Promise(resolve=>output.toBlob(resolve,'image/webp',quality));
        if(!value||value.size<=0||value.size>MAX_MEMORY_PHOTO_BYTES)continue;
        const result=new File([value],'hubaish-memory-frame-'+Date.now()+'.webp',{type:'image/webp',lastModified:Date.now()});
        if(result.type==='image/webp'&&result.size>0&&result.size<=MAX_MEMORY_PHOTO_BYTES)return result;
      }
    }
    throw new Error('تعذر تجهيز الإطار بصيغة WebP ضمن حد 10 ميغابايت.');
  }
  function ready() {
    if(image)return true;
    status('اختر صورة من الاستوديو أولاً.');return false;
  }
  function dataUrl(b) {
    return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(b);});
  }
  function openMemoryDatabase() {
    if (!window.indexedDB?.open) return Promise.reject(new Error('التخزين المحلي الدائم غير متاح على هذا الجهاز.'));
    if (memoryDbPromise) return memoryDbPromise;
    memoryDbPromise = new Promise((resolve,reject) => {
      const request = window.indexedDB.open('hubaish-memory-studio',1);
      request.onupgradeneeded = () => {
        const database = request.result;
        if (!database.objectStoreNames.contains('cards')) database.createObjectStore('cards',{keyPath:'id'});
      };
      request.onsuccess = () => {
        const database = request.result;
        database.onversionchange = () => database.close();
        resolve(database);
      };
      request.onerror = () => { memoryDbPromise = null; reject(request.error || new Error('تعذر فتح سجل الذكريات.')); };
      request.onblocked = () => { memoryDbPromise = null; reject(new Error('أغلق نسخة أخرى من الدليل ثم أعد فتح الذكريات.')); };
    });
    return memoryDbPromise;
  }
  async function saveMemoryRecord(record) {
    const database = await openMemoryDatabase();
    return new Promise((resolve,reject) => {
      const transaction = database.transaction('cards','readwrite');
      transaction.objectStore('cards').put(record);
      transaction.oncomplete = () => resolve(record);
      transaction.onerror = () => reject(transaction.error || new Error('تعذر حفظ البطاقة في سجل الذكريات.'));
      transaction.onabort = () => reject(transaction.error || new Error('أُلغي حفظ البطاقة.'));
    });
  }
  async function listMemoryRecords() {
    const database = await openMemoryDatabase();
    return new Promise((resolve,reject) => {
      const transaction = database.transaction('cards','readonly');
      const request = transaction.objectStore('cards').getAll();
      request.onsuccess = () => resolve((request.result || []).sort((a,b) => String(b.createdAt||'').localeCompare(String(a.createdAt||''))));
      request.onerror = () => reject(request.error || new Error('تعذر قراءة الذكريات المحفوظة.'));
      transaction.onabort = () => reject(transaction.error || new Error('تعذر قراءة سجل الذكريات.'));
    });
  }
  async function deleteMemoryRecord(id) {
    const database = await openMemoryDatabase();
    return new Promise((resolve,reject) => {
      const transaction = database.transaction('cards','readwrite');
      transaction.objectStore('cards').delete(id);
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error || new Error('تعذر حذف البطاقة.'));
      transaction.onabort = () => reject(transaction.error || new Error('أُلغي حذف البطاقة.'));
    });
  }
  function downloadBlob(value, filename) {
    const url = URL.createObjectURL(value);
    const anchor = el('a');
    anchor.href = url;
    anchor.download = filename || 'hubaish-memory-card.png';
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url),30000);
  }
  function clearMemoryObjectUrls() {
    for (const url of memoryObjectUrls) URL.revokeObjectURL(url);
    memoryObjectUrls.clear();
  }
  async function renderMemoryShelf() {
    if (!memoryShelf) return;
    clearMemoryObjectUrls();
    memoryShelf.replaceChildren();
    const records = await listMemoryRecords();
    if (!records.length) {
      memoryShelf.append(el('p','hubaish-studio-empty','لا توجد ذكريات محفوظة. احفظ أول بطاقة لتظهر هنا.'));
      return;
    }
    const heading = el('h3','hubaish-memory-shelf-title','بطاقاتك المحفوظة');
    const grid = el('div','hubaish-memory-shelf-grid');
    for (const record of records) {
      const card = el('article','hubaish-memory-card');
      const preview = el('img','hubaish-memory-card-preview');
      preview.alt = record.title || 'بطاقة ذكرى من حُبيش';
      preview.loading = 'lazy';
      const previewUrl = URL.createObjectURL(record.blob);
      memoryObjectUrls.add(previewUrl);
      preview.src = previewUrl;
      const copy = el('div','hubaish-memory-card-copy');
      const title = el('strong','',record.title || 'ذكرى من حُبيش');
      const details = el('small','',[
        record.themeName || '',
        [record.village,record.district].filter(Boolean).join(' · '),
        record.createdAt ? new Intl.DateTimeFormat('ar',{dateStyle:'medium'}).format(new Date(record.createdAt)) : ''
      ].filter(Boolean).join(' • '));
      copy.append(title,details);
      const actionsRow = el('div','hubaish-memory-card-actions');
      const download = button('تنزيل PNG',() => downloadBlob(record.blob,record.fileName),'hubaish-outline-action');
      const remove = button('حذف',async() => {
        remove.disabled = true;
        try {
          await deleteMemoryRecord(record.id);
          status('حُذفت البطاقة من ذكرياتي.');
          await renderMemoryShelf();
        } catch(error) {
          remove.disabled = false;
          status(error.message || 'تعذر حذف البطاقة.');
        }
      },'hubaish-outline-action');
      actionsRow.append(download,remove);
      card.append(preview,copy,actionsRow);
      grid.append(card);
    }
    memoryShelf.append(heading,grid);
  }
  async function toggleMemoryShelf() {
    if (!memoryShelf) return;
    const open = memoryShelf.hidden;
    memoryShelf.hidden = !open;
    memoryButton?.setAttribute('aria-expanded',String(open));
    if (!open) { clearMemoryObjectUrls(); return; }
    try {
      memoryShelf.replaceChildren(el('p','hubaish-studio-empty','جارٍ تحميل ذكرياتك...'));
      await renderMemoryShelf();
    } catch(error) {
      memoryShelf.replaceChildren(el('p','hubaish-studio-empty',error.message || 'تعذر تحميل الذكريات.'));
    }
  }
  async function save() {
    if(!ready() || saving)return;
    saving=true;
    const saveButton=document.getElementById('hubaishMemorySave');
    if(saveButton){saveButton.disabled=true;saveButton.textContent='جارٍ الحفظ...';}
    try {
      await document.fonts?.ready;draw();
      const cardBlob=await blob();if(!cardBlob)throw Error('تعذر تجهيز صورة البطاقة.');
      const id=window.crypto?.randomUUID?.()||('memory-'+Date.now()+'-'+Math.random().toString(36).slice(2));
      const name=field('name')?.value.trim()||'';
      const photographer=field('photographer')?.value.trim()||'';
      const district=field('district')?.value||'';
      const village=field('village')?.value.trim()||'';
      const quote=field('quote')?.value||quotes[0];
      const createdAt=new Date().toISOString();
      const record={
        id,
        title:village ? 'ذكرى من '+village : 'ذكرى من حُبيش',
        fileName:'hubaish-memory-card-'+id+'.png',
        blob:cardBlob,
        name,photographer,district,village,quote,
        themeName:themes[theme].name,
        createdAt
      };
      await saveMemoryRecord(record);
      let phoneCopy=false;
      try {
        if(window.HubaishNativeFiles?.savePoster) {
          const nativeResult=window.HubaishNativeFiles.savePoster(record.fileName,await dataUrl(cardBlob));
          const parsed=typeof nativeResult==='string'?JSON.parse(nativeResult):nativeResult;
          phoneCopy=parsed?.ok===true;
        } else {
          downloadBlob(cardBlob,record.fileName);
          phoneCopy=true;
        }
      } catch { phoneCopy=false; }
      if(memoryShelf && !memoryShelf.hidden) await renderMemoryShelf();
      status(phoneCopy
        ? 'تم حفظ البطاقة داخل ذكرياتي وتنزيل نسخة PNG.'
        : 'تم حفظ البطاقة داخل ذكرياتي. تعذر تصدير نسخة للهاتف، ويمكن تنزيلها من ذكرياتي.');
    } catch(error) {
      status(error?.message || 'تعذر حفظ البطاقة داخل ذكرياتي. تحقق من مساحة التخزين ثم أعد المحاولة.');
    } finally {
      saving=false;
      if(saveButton){saveButton.disabled=false;saveButton.textContent='حفظ البطاقة';}
    }
  }
  async function share() {
    if(!ready())return;
    try {
      await document.fonts?.ready;draw();
      const b=await blob();if(!b)throw Error('export');
      if(window.HubaishNativeFiles?.sharePoster) {
        const result=JSON.parse(window.HubaishNativeFiles.sharePoster('hubaish-memory-card.png',await dataUrl(b),'إطار الذكرى من حُبيش'));
        if(!result.ok)throw Error('share');
      } else {
        const f=new File([b],'hubaish-memory-card.png',{type:'image/png'});
        if(typeof navigator.share==='function' && navigator.canShare?.({files:[f]})) {
          await navigator.share({files:[f],title:'إطار الذكرى من حُبيش'});
        } else {
          downloadBlob(b,'hubaish-memory-card.png');
          status('المشاركة المباشرة غير متاحة. تم تنزيل البطاقة لإرفاقها يدوياً.');
          return;
        }
      }
      status('فُتحت خيارات المشاركة.');
    } catch(error) { if(error?.name!=='AbortError')status('تعذرت المشاركة. يمكنك حفظ البطاقة.'); }
  }
  async function review() {
    if(!ready())return;
    const owner=field('name').value.trim(),photographer=field('photographer').value.trim();
    const district=field('district').value,village=field('village').value.trim(),quote=field('quote').value||quotes[0];
    if(!isMeaningfulPersonName(owner)||!isMeaningfulPersonName(photographer)){
      status('أدخل اسماً حقيقياً لصاحب الصورة واسم المصوّر. لا تُقبل النقاط أو المسافات أو الأسماء الوهمية.');return;
    }
    if(!district||!village){status('أكمل العزلة والقرية أولاً.');return;}
    const form=document.getElementById('photoContributionForm');if(!form)return;
    const attachment=form.elements.namedItem('attachment');
    if(!attachment){status('حقل إرفاق الصورة غير موجود.');return;}
    let handoff=null;
    try{
      const framedFile=await fileForReview();
      if(!framedFile||framedFile.type!=='image/webp'||framedFile.size<=0||framedFile.size>MAX_MEMORY_PHOTO_BYTES)throw new Error('ملف البطاقة المؤطّرة غير صالح أو يتجاوز 10 ميغابايت.');
      handoff=await window.HubaishPhotoContributionDraft?.beginMemoryHandoff?.(form);
      if(!handoff)throw new Error('تعذر عزل المسودة الحالية عن بطاقة الذكرى.');
      const trigger=el('button');trigger.type='button';trigger.dataset.contributionOpen='photo';document.body.append(trigger);trigger.click();trigger.remove();
      const put=(key,value)=>{
        const control=form.elements.namedItem(key);if(!control)return;
        control.value=value;
        control.dispatchEvent(new Event('input',{bubbles:true}));
      };
      put('mediaType','photo');put('name',owner);put('title','إطار الذكرى من حُبيش — '+village);
      put('landmarkName','قرية '+village);put('location','عزلة '+district+' — قرية '+village+'، مديرية حبيش');
      put('body','إطار الذكرى من حُبيش. العبارة التراثية: '+quote);
      put('source','أُرسلت عبر استوديو إطار الذكرى. صاحب الصورة: '+owner+'.');
      put('photographer',photographer);put('videoUrl','');
      const transfer=new DataTransfer();transfer.items.add(framedFile);
      attachment.dataset.skipImageCompression='true';
      form.dataset.memoryFrameTransferPending='true';form.dataset.memoryFrameTransferred='true';
      attachment.files=transfer.files;
      attachment.dispatchEvent(new Event('change',{bubbles:true}));
      delete attachment.dataset.skipImageCompression;
      delete form.dataset.memoryFrameTransferPending;
      const consent=form.elements.namedItem('publishConsent');if(consent)consent.checked=false;
      const modal=document.getElementById('contributionModal');
      if(modal){
        const observer=new MutationObserver(()=>{
          if(modal.classList.contains('open'))return;
          observer.disconnect();
          if(form.dataset.submissionSucceeded!=='true'){
            form.dataset.memoryFrameTransferred='false';
            Promise.resolve(handoff.cancel()).catch(()=>{});
          }
        });
        observer.observe(modal,{attributes:true,attributeFilter:['class']});
        form.addEventListener('hubaish:submission-complete',()=>observer.disconnect(),{once:true});
      }
      dialog.close();setTimeout(()=>form.scrollIntoView({behavior:'smooth',block:'center'}),220);
      status('نُقلت البطاقة المؤطّرة النهائية إلى نموذج المعرض. راجع البيانات وأكد رخصة CC BY 4.0 قبل الإرسال.');
    }catch(error){
      delete attachment.dataset.skipImageCompression;
      delete form.dataset.memoryFrameTransferPending;
      if(handoff)await handoff.cancel().catch(()=>{});
      form.dataset.memoryFrameTransferred='false';
      status(error?.message||'تعذر نقل البطاقة إلى نموذج المعرض.');
    }
  }
  function create() {
    if(dialog)return;
    dialog=el('dialog','experience-dialog memory-dialog hubaish-studio');dialog.id='hubaishMemoryDialog';
    dialog.dir='rtl';dialog.lang='ar';dialog.setAttribute('aria-labelledby','hubaishMemoryTitle');
    const panel=el('section','hubaish-studio-panel');
    const close=button('×',()=>dialog.close(),'experience-dialog-close');close.setAttribute('aria-label','إغلاق');
    const title=el('h2','','إطار الذكرى من حُبيش');title.id='hubaishMemoryTitle';
    const intro=el('p','hubaish-directory-intro','صمّم بطاقة لذكراك من قرى حُبيش.');
    const fileInput=el('input');fileInput.type='file';fileInput.accept='image/jpeg,image/png,image/webp';fileInput.hidden=true;fileInput.dataset.memoryField='photo';fileInput.dataset.skipImageCompression='true';
    const pick=icon(button('اختر صورة من الاستوديو',()=>fileInput.click()),'camera');
    pick.classList.add('hubaish-studio-action');
    fileInput.onchange=()=>selectFile(fileInput.files?.[0]);
    const fields=el('div','hubaish-studio-fields');
    function addField(label,control,key) {
      const wrap=el('label','',label);control.dataset.memoryField=key;control.classList.add('hubaish-styled-input');wrap.append(control);fields.append(wrap);
    }
    const name=el('input');name.maxLength=120;name.placeholder='اسم صاحب الصورة';addField('اسم صاحب الصورة',name,'name');
    const photographer=el('input');photographer.maxLength=120;photographer.placeholder='اسم المصوّر الذي سيظهر في المعرض';addField('اسم المصوّر',photographer,'photographer');
    const district=el('select');district.append(new Option('اختر العزلة…',''));
    const districts=window.hubayshOfficial22Uzlahs||[];
    const names=districts.map(x=>typeof x==='string'?x:x.name||x.title).filter(Boolean);
    names.forEach(n=>district.append(new Option(n,n)));addField('العزلة',district,'district');
    const village=el('input');village.maxLength=120;village.placeholder='اكتب اسم القرية';village.setAttribute('list','hubaishMemoryVillages');
    addField('القرية',village,'village');
    const data=el('datalist');data.id='hubaishMemoryVillages';fields.append(data);
    function villages() {
      data.replaceChildren();
      const index=window.HubaishDistrictVillages?.buildIndex?.(names,window.HubaishKnowledge?.getData?.()||{},window.HubaishKnowledge?.getLiveData?.()||{});
      const values=index?.[district.value]?.villages||window.HubaishDistrictVillages?.knownVillages?.(district.value)||[];
      values.forEach(n=>data.append(new Option(n,n)));
    }
    district.onchange=()=>{villages();draw();};name.oninput=photographer.oninput=village.oninput=draw;
    const quote=el('select');quotes.forEach(q=>quote.append(new Option(q,q)));addField('عبارة تراثية',quote,'quote');quote.onchange=draw;
    const themesRow=el('div','hubaish-studio-themes');themesRow.setAttribute('aria-label','قوالب الإطار');
    themes.forEach((t,i)=>{
      const b=button(t.name,()=>{
        theme=i;[...themesRow.children].forEach((n,j)=>n.setAttribute('aria-pressed',String(i===j)));draw();
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
          canvas.animate([{opacity:.55,transform:'scale(.985)'},{opacity:1,transform:'scale(1)'}],{duration:260,easing:'ease-out'});
        }
      },'hubaish-theme-choice');
      const swatch=el('span','hubaish-theme-swatch');swatch.setAttribute('aria-hidden','true');
      swatch.style.setProperty('--theme-color',t.accent);b.prepend(swatch);
      b.setAttribute('aria-pressed',String(i===theme));themesRow.append(b);
    });
    canvas=el('canvas','hubaish-studio-canvas');canvas.width=1440;canvas.height=1800;canvas.setAttribute('aria-label','معاينة بطاقة الذكرى');
    const zoomLabel=icon(el('label','hubaish-zoom-label','تكبير الصورة وتحريكها داخل الإطار'),'search');
    const range=el('input');range.type='range';range.min='1';range.max='4';range.step='.05';range.value='1';range.dir='rtl';range.dataset.memoryZoom='true';
    range.oninput=()=>updateZoom(range.value);zoomLabel.append(range);
    const actions=el('div','hubaish-studio-actions');
    const saveButton=icon(button('حفظ البطاقة',save),'save');saveButton.id='hubaishMemorySave';
    const shareButton=icon(button('مشاركة البطاقة',share,'hubaish-outline-action'),'share');shareButton.id='hubaishMemoryShare';
    const reviewButton=button('إرسال الصورة لمراجعة المعرض',review,'hubaish-outline-action');reviewButton.id='hubaishMemoryReview';
    memoryButton=button('ذكرياتي',toggleMemoryShelf,'hubaish-outline-action');
    memoryButton.id='hubaishMemoryShelfToggle';memoryButton.setAttribute('aria-expanded','false');
    memoryShelf=el('section','hubaish-memory-shelf');memoryShelf.id='hubaishMemoryShelf';
    memoryShelf.hidden=true;memoryShelf.setAttribute('aria-label','بطاقات الذكريات المحفوظة');
    actions.append(saveButton,shareButton,reviewButton,memoryButton);
    const message=el('p','hubaish-directory-status');message.id='hubaishMemoryStatus';message.setAttribute('role','status');
    panel.append(close,title,intro,pick,fileInput,themesRow,canvas,zoomLabel,fields,actions,memoryShelf,message);
    dialog.append(panel);document.body.append(dialog);bindPan();draw();
    dialog.addEventListener('close',clearMemoryObjectUrls);
    document.fonts?.ready.then(draw);
  }
  async function open() {create();if(!dialog.open)dialog.showModal();await document.fonts?.ready;draw();}
  async function openMemories() {
    create();
    if(!dialog.open)dialog.showModal();
    if(memoryShelf?.hidden)await toggleMemoryShelf();
  }
  window.HubaishMemoryStudio={open,openMemories,fileForReview};
})();
