'use strict';
(() => {
  const WIDTH=1080,HEIGHT=1350,MAX_UPLOAD_BYTES=380*1024;
  const FRAME_GREEN='#0A1F18',GOLD='#D4AF37',WHITE='#F7F4E9';
  const $=(selector,root=document)=>root.querySelector(selector);
  const safe=value=>String(value||'').replace(/[\u0000-\u001F\u007F]/g,' ').trim().slice(0,180);
  const fileInput=form=>$('input[name="attachment"]',form);
  const field=(form,name)=>$(' [name="'+name+'"]'.trim(),form);
  const copy={
    brand:'تطبيق دليل حبيش الذكي',
    title:'حُبيش.. ذاكرة الغيم وحكاية المكان',
    lens:'عدسة:',
    footer:'تطبيق دليل حبيش',
    invitation:'حمّل التطبيق وشاركنا صورة من قريتك',
    choose:'اختر صورة لعرض البرواز التراثي',
    share:'تحميل / مشاركة البطاقة عبر واتساب',
    download:'تحميل البطاقة',
    preparing:'يجري تجهيز البرواز...',
    ready:'المعاينة جاهزة. ستُرسل الصورة المؤطرة للمراجعة.',
    video:'معاينة الفيديو جاهزة. سيُرسل الملف الأصلي دون برواز.',
    reset:'اختر صورة أو فيديو لبدء المعاينة.',
    oversized:'تعذر ضغط البرواز إلى الحجم المسموح. اختر صورة أقل حجماً أو دقة.',
    shareFallback:'تم تحميل البطاقة. أرفق الملف في محادثة واتساب.'
  };
  let fontReady=null;
  function ensureFont(){
    if(!fontReady)fontReady=(async()=>{
      try{await document.fonts?.ready}catch{}
      return true;
    })();
    return fontReady;
  }
  function roundRect(ctx,x,y,width,height,radius,fill,stroke,lineWidth=1){
    ctx.beginPath();ctx.roundRect(x,y,width,height,radius);
    if(fill){ctx.fillStyle=fill;ctx.fill()}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth;ctx.stroke()}
  }
  function fitImage(ctx,image,x,y,maxWidth,maxHeight){
    const width=Number(image.naturalWidth||image.width),height=Number(image.naturalHeight||image.height);
    if(!width||!height)throw new Error('أبعاد الصورة غير صالحة.');
    const scale=Math.min(maxWidth/width,maxHeight/height);
    const drawWidth=Math.max(1,width*scale),drawHeight=Math.max(1,height*scale);
    const drawX=x+(maxWidth-drawWidth)/2,drawY=y+(maxHeight-drawHeight)/2;
    ctx.drawImage(image,drawX,drawY,drawWidth,drawHeight);
    return {x:drawX,y:drawY,width:drawWidth,height:drawHeight};
  }
  function drawWrapped(ctx,text,x,y,maxWidth,lineHeight,maxLines=2){
    const words=String(text||'').split(/\s+/).filter(Boolean);let line='',count=0;
    for(const word of words){
      const next=line?line+' '+word:word;
      if(line&&ctx.measureText(next).width>maxWidth){
        ctx.fillText(line,x,y+count*lineHeight);count++;line=word;
        if(count>=maxLines)break;
      }else line=next;
    }
    if(count<maxLines&&line)ctx.fillText(line,x,y+count*lineHeight);
  }
  function ornament(ctx){
    ctx.save();ctx.strokeStyle=GOLD;ctx.fillStyle=GOLD;ctx.lineWidth=2;
    for(const [x,y,sx,sy] of [[45,45,1,1],[WIDTH-45,45,-1,1],[45,HEIGHT-45,1,-1],[WIDTH-45,HEIGHT-45,-1,-1]]){
      ctx.beginPath();ctx.moveTo(x,y+sy*84);ctx.lineTo(x,y);ctx.lineTo(x+sx*84,y);ctx.stroke();
      ctx.beginPath();ctx.moveTo(x+sx*16,y+sy*16);ctx.lineTo(x+sx*58,y+sy*16);ctx.moveTo(x+sx*16,y+sy*16);ctx.lineTo(x+sx*16,y+sy*58);ctx.stroke();
      ctx.beginPath();ctx.arc(x+sx*29,y+sy*29,4,0,Math.PI*2);ctx.fill();
    }
    ctx.strokeStyle='rgba(212,175,55,.8)';ctx.lineWidth=2;
    ctx.strokeRect(25,25,WIDTH-50,HEIGHT-50);
    ctx.strokeRect(38,38,WIDTH-76,HEIGHT-76);
    ctx.restore();
  }
  function divider(ctx,y){
    ctx.save();ctx.strokeStyle='rgba(212,175,55,.9)';ctx.fillStyle=GOLD;ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(120,y);ctx.lineTo(430,y);ctx.moveTo(650,y);ctx.lineTo(960,y);ctx.stroke();
    ctx.beginPath();ctx.moveTo(540,y-14);ctx.lineTo(554,y);ctx.lineTo(540,y+14);ctx.lineTo(526,y);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.arc(540,y,26,0,Math.PI*2);ctx.stroke();
    ctx.restore();
  }
  async function loadImage(file){
    if(typeof window.createImageBitmap==='function'){
      try{return await createImageBitmap(file,{imageOrientation:'from-image'})}
      catch{
        try{return await createImageBitmap(file)}
        catch{}
      }
    }
    const url=URL.createObjectURL(file);
    try{
      const image=new Image();
      await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error('تعذر فتح الصورة.'));image.src=url});
      return image;
    }finally{URL.revokeObjectURL(url)}
  }
  function drawFrame(canvas,image,metadata){
    const ctx=canvas.getContext('2d',{alpha:false});
    if(!ctx)throw new Error('متصفحك لا يدعم Canvas.');
    canvas.width=WIDTH;canvas.height=HEIGHT;
    ctx.fillStyle=FRAME_GREEN;ctx.fillRect(0,0,WIDTH,HEIGHT);
    const glow=ctx.createRadialGradient(WIDTH/2,300,20,WIDTH/2,400,760);
    glow.addColorStop(0,'rgba(22,71,51,.88)');glow.addColorStop(1,'rgba(10,31,24,0)');
    ctx.fillStyle=glow;ctx.fillRect(0,0,WIDTH,HEIGHT);
    ornament(ctx);
    ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';
    const appFont=getComputedStyle(document.body).fontFamily;
    const setFont=(weight,size)=>{ctx.font=weight+' '+size+'px '+appFont};
    ctx.fillStyle=GOLD;setFont(700,34);
    ctx.fillText(copy.brand,WIDTH/2,105);
    ctx.save();ctx.strokeStyle=GOLD;ctx.lineWidth=3;ctx.beginPath();
    ctx.moveTo(WIDTH/2-42,160);ctx.lineTo(WIDTH/2+42,160);ctx.stroke();
    ctx.fillStyle=GOLD;ctx.beginPath();ctx.arc(WIDTH/2,160,9,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.fillStyle='#F1D98A';setFont(700,48);
    drawWrapped(ctx,copy.title,WIDTH/2,220,900,62,2);
    const title=safe(metadata.title);
    if(title){
      ctx.fillStyle='rgba(247,244,233,.86)';setFont(500,27);
      ctx.fillText(title.length>54?title.slice(0,53)+'…':title,WIDTH/2,315);
    }
    const frameX=104,frameY=365,frameW=872,frameH=590;
    roundRect(ctx,frameX,frameY,frameW,frameH,18,'#E2C36C',GOLD,4);
    roundRect(ctx,frameX+13,frameY+13,frameW-26,frameH-26,12,'#F1E7C9','#8D6A24',2);
    ctx.fillStyle='#132D22';ctx.fillRect(frameX+24,frameY+24,frameW-48,frameH-48);
    fitImage(ctx,image,frameX+30,frameY+30,frameW-60,frameH-60);
    roundRect(ctx,frameX+23,frameY+23,frameW-46,frameH-46,7,null,'rgba(212,175,55,.88)',2);
    ctx.direction='rtl';ctx.textAlign='center';
    ctx.fillStyle=WHITE;setFont(700,34);
    ctx.fillText(copy.lens+' '+(safe(metadata.photographer)||'اسم المصوّر'),WIDTH/2,1018);
    ctx.fillStyle=GOLD;setFont(700,31);
    ctx.fillText('الموقع: '+(safe(metadata.location)||'العزلة أو القرية')+'، حبيش',WIDTH/2,1084);
    divider(ctx,1153);
    ctx.fillStyle=GOLD;setFont(700,32);
    ctx.fillText(copy.footer,WIDTH/2,1220);
    ctx.fillStyle='rgba(247,244,233,.86)';setFont(500,23);
    ctx.fillText(copy.invitation,WIDTH/2,1268);
    ctx.strokeStyle='rgba(212,175,55,.35)';ctx.lineWidth=2;ctx.strokeRect(58,58,WIDTH-116,HEIGHT-116);
    return canvas;
  }
  function canvasBlob(canvas,quality){
    return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('تعذر تجهيز صورة البرواز.')),'image/webp',quality));
  }
  async function exportFrame(canvas){
    let blob=null;
    for(const quality of [.82,.74,.66,.58,.52,.46,.40,.34,.28,.24]){
      blob=await canvasBlob(canvas,quality);
      if(blob.size<=MAX_UPLOAD_BYTES)break;
    }
    if(!blob||blob.size>MAX_UPLOAD_BYTES)throw new Error(copy.oversized);
    return blob;
  }
  function metadataFor(form){
    return {
      title:field(form,'title')?.value||'',
      location:field(form,'location')?.value||'',
      photographer:field(form,'photographer')?.value||''
    };
  }
  function makeFile(blob,title){
    const safeTitle=safe(title).replace(/[^\p{L}\p{N}-]+/gu,'-').replace(/^-+|-+$/g,'').slice(0,42)||'hubaish-photo';
    return new File([blob],'hubaish-heritage-'+safeTitle+'.webp',{type:'image/webp',lastModified:Date.now()});
  }
  function setStatus(form,message,error=false){
    const node=$('[data-heritage-frame-status]',form);
    if(node){node.textContent=message||'';node.classList.toggle('is-error',error);node.setAttribute('aria-live','polite')}
  }
  function initForm(form){
    if(!form||form.dataset.heritageFrameReady==='true')return;
    const input=fileInput(form);if(!input)return;
    form.dataset.heritageFrameReady='true';
    const panel=document.createElement('section');panel.className='heritage-frame-preview';
    panel.dataset.heritageFramePreview='true';
    panel.setAttribute('aria-label','معاينة البرواز التراثي');
    const heading=document.createElement('h5');heading.textContent='معاينة الصورة داخل البرواز التراثي';
    const copyNode=document.createElement('p');copyNode.textContent=copy.choose;
    const canvas=document.createElement('canvas');canvas.className='heritage-frame-canvas';canvas.width=WIDTH;canvas.height=HEIGHT;
    const video=document.createElement('video');video.className='heritage-frame-video';video.controls=true;video.playsInline=true;video.preload='metadata';video.hidden=true;video.setAttribute('playsinline','');
    const actions=document.createElement('div');actions.className='heritage-frame-actions';
    const share=document.createElement('button');share.type='button';share.className='btn-secondary';share.dataset.heritageFrameShare='true';share.textContent=copy.share;share.disabled=true;share.hidden=true;
    const progress=document.createElement('div');progress.className='heritage-frame-progress';progress.id='photoUploadProgress';progress.hidden=true;
    const bar=document.createElement('div');bar.className='heritage-frame-progress-track';
    const fill=document.createElement('span');fill.className='heritage-frame-progress-fill';bar.append(fill);
    const progressText=document.createElement('span');progressText.className='heritage-frame-progress-copy';
    progress.append(bar,progressText);
    const status=document.createElement('p');status.className='heritage-frame-status';status.dataset.heritageFrameStatus='true';status.textContent=copy.reset;
    actions.append(share);
    panel.append(heading,copyNode,canvas,video,actions,progress,status);
    input.closest('.file-pick-label')?.insertAdjacentElement('afterend',panel)||input.insertAdjacentElement('afterend',panel);
    let currentBlob=null,currentFile=null,rendering=Promise.resolve(),generation=0,videoUrl='';
    const clearVideo=()=>{video.pause();video.removeAttribute('src');video.load();video.hidden=true;if(videoUrl)URL.revokeObjectURL(videoUrl);videoUrl='';};
    const draw=async()=>{
      const ticket=++generation;const selected=input.files?.[0];
      if(!selected){currentBlob=null;currentFile=null;share.disabled=true;share.hidden=true;const videoMode=field(form,'mediaType')?.value==='video';heading.textContent=videoMode?'معاينة الفيديو قبل الإرسال':'معاينة الصورة داخل البرواز التراثي';copyNode.hidden=true;panel.setAttribute('aria-label',videoMode?'معاينة الفيديو':'معاينة البرواز التراثي');clearVideo();canvas.hidden=true;panel.classList.remove('is-video');panel.classList.add('is-empty');setStatus(form,videoMode?'اختر فيديو لعرض معاينته.':'اختر صورة لعرض البرواز التراثي.');return}
      if(selected.type.startsWith('video/')){
        currentBlob=null;currentFile=null;share.disabled=true;share.hidden=true;heading.textContent='معاينة الفيديو قبل الإرسال';copyNode.hidden=false;copyNode.textContent='يمكنك تشغيل الفيديو والتحقق منه هنا. سيظهر للزوار بعد اعتماد الإدارة.';panel.setAttribute('aria-label','معاينة الفيديو');panel.classList.remove('is-empty');panel.classList.add('is-video');canvas.hidden=true;clearVideo();
        if(!['video/mp4','video/webm'].includes(selected.type)){setStatus(form,'اختر فيديو MP4 أو WebM.',true);return}
        videoUrl=URL.createObjectURL(selected);video.src=videoUrl;video.hidden=false;video.load();
        setStatus(form,copy.video);return;
      }
      if(!selected.type.startsWith('image/')){setStatus(form,'اختر صورة JPEG أو PNG أو WebP.',true);share.disabled=true;return}
      clearVideo();canvas.hidden=false;panel.classList.remove('is-video','is-empty');heading.textContent='معاينة الصورة داخل البرواز التراثي';copyNode.hidden=true;panel.setAttribute('aria-label','معاينة البرواز التراثي');share.hidden=false;share.disabled=true;
      if(form.dataset.memoryFrameTransferred==='true'){
        setStatus(form,'تم نقل البطاقة المؤطّرة النهائية من استوديو الذكرى. لن يُضاف إطار ثانٍ.');
        rendering=(async()=>{
          await ensureFont();
          const image=await loadImage(selected);
          try{
            if(ticket!==generation)return;
            canvas.width=WIDTH;canvas.height=HEIGHT;
            const context=canvas.getContext('2d',{alpha:false});
            if(!context)throw new Error('متصفحك لا يدعم Canvas.');
            context.fillStyle=FRAME_GREEN;context.fillRect(0,0,WIDTH,HEIGHT);
            fitImage(context,image,0,0,WIDTH,HEIGHT);
            currentBlob=null;currentFile=selected;
            copyNode.hidden=false;copyNode.textContent='هذه هي البطاقة النهائية التي ستُرسل كما هي إلى المراجعة.';
            share.disabled=false;setStatus(form,'معاينة البطاقة المؤطّرة النهائية جاهزة. لن يعاد تأطيرها.');
          }finally{image.close?.()}
        })();
        try{await rendering}catch(error){currentFile=null;share.disabled=true;setStatus(form,error.message||'تعذر عرض البطاقة المنقولة.',true)}
        return;
      }
      setStatus(form,copy.preparing);
      rendering=(async()=>{
        await ensureFont();
        const image=await loadImage(selected);
        try{
          if(ticket!==generation)return;
          drawFrame(canvas,image,metadataFor(form));
          currentBlob=await exportFrame(canvas);
          if(ticket!==generation)return;
          currentFile=makeFile(currentBlob,metadataFor(form).title);
          copyNode.hidden=true;share.disabled=false;setStatus(form,copy.ready);
        }finally{image.close?.()}
      })();
      try{await rendering}catch(error){currentBlob=null;currentFile=null;setStatus(form,error.message||'تعذر تجهيز البرواز.',true)}
    };
    const scheduleDraw=()=>((window.requestAnimationFrame||((callback)=>window.setTimeout(callback,0)))(()=>{void draw()}));
    input.addEventListener('change',()=>{
      if(form.dataset.memoryFrameTransferPending!=='true')form.dataset.memoryFrameTransferred='false';
      scheduleDraw();
    });
    field(form,'mediaType')?.addEventListener('change',scheduleDraw);
    input.addEventListener('hubaish:image-compressed',scheduleDraw);
    ['title','location','photographer'].forEach(name=>field(form,name)?.addEventListener('input',()=>{
      if(!input.files?.[0]||input.files[0].type.startsWith('video/'))return;
      scheduleDraw();
    }));
    form.addEventListener('reset',()=>{
      delete form.dataset.memoryFrameTransferred;delete form.dataset.memoryFrameTransferPending;
      generation++;currentBlob=null;currentFile=null;share.disabled=true;share.hidden=true;clearVideo();canvas.hidden=true;panel.classList.remove('is-video');panel.classList.add('is-empty');panel.hidden=false;heading.textContent=field(form,'mediaType')?.value==='video'?'معاينة الفيديو قبل الإرسال':'معاينة الصورة داخل البرواز التراثي';copyNode.hidden=true;panel.setAttribute('aria-label','معاينة الصورة أو الفيديو');
      setStatus(form,copy.reset);progress.hidden=true;fill.style.width='0%';
      const ctx=canvas.getContext('2d');ctx.clearRect(0,0,WIDTH,HEIGHT);
    });
    share.addEventListener('click',async()=>{
      if(!currentFile)return;
      try{
        const nativeFiles=window.HubaishNativeFiles;
        if(typeof nativeFiles?.savePoster==='function'){
          const pngDataUrl=canvas.toDataURL('image/png');
          const nativeName='hubaish-heritage-frame.png';
          let saved;
          try{saved=JSON.parse(nativeFiles.savePoster(nativeName,pngDataUrl)||'{}')}
          catch{throw new Error('تعذر حفظ البطاقة في مجلد التنزيلات.')}
          if(!saved?.ok)throw new Error('تعذر حفظ البطاقة في مجلد التنزيلات.');
          setStatus(form,'تم حفظ البطاقة في Downloads/Hubaish Guide.');
          if(typeof nativeFiles.sharePoster==='function'){
            let shared;
            try{shared=JSON.parse(nativeFiles.sharePoster(nativeName,pngDataUrl,copy.title+' — '+copy.invitation)||'{}')}
            catch{setStatus(form,'تم حفظ البطاقة. تعذر فتح نافذة المشاركة.',true);return}
            if(!shared?.ok)setStatus(form,'تم حفظ البطاقة. تعذر فتح نافذة المشاركة.',true);
            else setStatus(form,'تم حفظ البطاقة وفتح خيارات المشاركة. لن تُرسل حتى تختار تطبيقاً.');
          }
          return;
        }
        if(navigator.share&&navigator.canShare?.({files:[currentFile]})){
          await navigator.share({files:[currentFile],title:copy.title,text:copy.invitation});
        }else{
          const url=URL.createObjectURL(currentFile),anchor=document.createElement('a');
          anchor.href=url;anchor.download=currentFile.name;anchor.click();window.setTimeout(()=>URL.revokeObjectURL(url),30000);
          window.open('https://wa.me/?text='+encodeURIComponent(copy.title+' — '+copy.invitation),'_blank','noopener,noreferrer');
          setStatus(form,copy.shareFallback);
        }
      }catch(error){if(error?.name!=='AbortError')setStatus(form,error.message||'تعذرت المشاركة. استخدم زر التحميل في المتصفح.',true)}
    });
    form.addEventListener('hubaish:upload-progress',event=>{
      const detail=event.detail||{},percent=Math.max(0,Math.min(100,Number(detail.percent)||0));
      progress.hidden=false;fill.style.width=percent+'%';progressText.textContent=String(detail.message||('رفع الملف '+percent+'%'));
    });
    form.addEventListener('hubaish:upload-complete',()=>{
      progress.hidden=false;fill.style.width='100%';progressText.textContent='اكتمل الرفع. طلبك الآن بانتظار مراجعة الإدارة.';
    });
  }
  function fileForUpload(form){
    const input=fileInput(form);
    const selected=input?.files?.[0];
    if(form?.dataset.memoryFrameTransferred==='true'){
      if(!selected||selected.type!=='image/webp'||selected.size<=0||selected.size>10*1024*1024)throw new Error('ملف إطار الذكرى المنقول غير صالح أو يتجاوز 10 ميغابايت.');
      return Promise.resolve(selected);
    }
    if(!selected||selected.type.startsWith('video/'))return null;
    const ticket=form.dataset.heritageFrameReady==='true';
    if(!ticket)throw new Error('معاينة البرواز لم تجهز بعد.');
    return input.closest('form').querySelector('[data-heritage-frame-preview]')?new Promise(async(resolve,reject)=>{
      try{await ensureFont();await Promise.resolve();const selected=input.files?.[0];if(!selected)throw new Error(copy.choose);const canvas=input.closest('form').querySelector('.heritage-frame-canvas');if(!canvas)throw new Error(copy.choose);const ctx=canvas.getContext('2d');const image=await loadImage(selected);try{drawFrame(canvas,image,metadataFor(form));const blob=await exportFrame(canvas);resolve(makeFile(blob,metadataFor(form).title))}finally{image.close?.()}}
      catch(error){reject(error)}
    }):null;
  }
  window.HubaishHeritageFrame=Object.freeze({initForm,fileForUpload,ensureFont,drawFrame,fitImage,MAX_UPLOAD_BYTES});
  const init=()=>document.querySelectorAll('#photoContributionForm').forEach(initForm);
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
