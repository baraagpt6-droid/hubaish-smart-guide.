'use strict';
(() => {
  const MAX_EDGE=1280, QUALITY=0.78;
  const formatBytes=bytes=>{const n=Number(bytes)||0;if(n<1024)return n+'B';if(n<1048576)return(n/1024).toFixed(0)+'KB';return(n/1048576).toFixed(2)+'MB'};
  function previewNode(input){
    let panel=input.parentElement?.querySelector(':scope > .image-compression-preview');
    if(!panel){panel=document.createElement('div');panel.className='image-compression-preview';panel.setAttribute('aria-live','polite');input.insertAdjacentElement('afterend',panel)}
    return panel;
  }
  const canvasBlob=(canvas,quality)=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('تعذر تحويل الصورة إلى WebP.')),'image/webp',quality));
  async function compress(file,onProgress=()=>{}){
    if(!(file instanceof File)||!/^image\/(?:jpeg|png|webp|avif|heic|heif)$/i.test(file.type))return file;
    if(file.size<=80*1024&&file.type==='image/webp')return file;
    onProgress(8);let bitmap;
    try{
      if('createImageBitmap'in window)bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
      else{
        const image=new Image(),source=URL.createObjectURL(file);
        try{await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=source});bitmap=image}
        finally{URL.revokeObjectURL(source)}
      }
      const width=Number(bitmap.width||bitmap.naturalWidth),height=Number(bitmap.height||bitmap.naturalHeight);
      if(!width||!height)throw new Error('تعذر قراءة أبعاد الصورة.');
      const ratio=Math.min(1,MAX_EDGE/Math.max(width,height)),targetWidth=Math.max(1,Math.round(width*ratio)),targetHeight=Math.max(1,Math.round(height*ratio));
      onProgress(34);
      const canvas=document.createElement('canvas');canvas.width=targetWidth;canvas.height=targetHeight;
      const context=canvas.getContext('2d',{alpha:false});if(!context)throw new Error('متصفحك لا يدعم ضغط الصور.');
      context.drawImage(bitmap,0,0,targetWidth,targetHeight);onProgress(72);
      let blob=await canvasBlob(canvas,QUALITY);
      if(blob.size>=file.size&&ratio<1){blob=await canvasBlob(canvas,0.68);if(blob.size>=file.size)blob=await canvasBlob(canvas,0.58)}
      onProgress(92);
      if(blob.size>=file.size&&ratio>=1){onProgress(100);return file}
      const baseName=file.name.replace(/\.[^.]+$/,'')||'hubaish-image';
      const result=new File([blob],baseName+'.webp',{type:'image/webp',lastModified:Date.now()});
      result.compression={originalBytes:file.size,compressedBytes:blob.size,savedPercent:Math.max(0,Math.round((1-blob.size/file.size)*100))};
      onProgress(100);return result;
    }finally{try{bitmap?.close?.()}catch{}}
  }
  function showPreview(panel,file,original,progress){
    panel.replaceChildren();
    const bar=document.createElement('span');bar.className='image-compression-progress';
    const fill=document.createElement('i');fill.style.width=Math.max(0,Math.min(100,progress))+'%';bar.append(fill);
    const text=document.createElement('span');text.className='image-compression-copy';
    text.textContent=progress<100?'يجري تجهيز الصورة… '+progress+'%':
      file===original?'الصورة ضمن الحجم المناسب · '+formatBytes(file.size):
      file.size<=original.size?'تم ضغط الصورة: '+formatBytes(original.size)+' ← '+formatBytes(file.size)+' · توفير '+file.compression.savedPercent+'%':'تم تصغير أبعاد الصورة وتحويلها إلى WebP · '+formatBytes(file.size);
    panel.append(bar,text);
    if(file!==original){const image=document.createElement('img');image.alt='معاينة الصورة بعد الضغط';image.loading='lazy';image.src=URL.createObjectURL(file);panel.append(image)}
  }
  async function processInput(input){
    if(input.dataset.imageCompressing==='true')return;
    const files=Array.from(input.files||[]),images=files.filter(file=>file.type.startsWith('image/'));
    if(!images.length)return;
    const panel=previewNode(input),wasDisabled=input.disabled;input.dataset.imageCompressing='true';input.disabled=true;
    try{
      const output=[];
      for(const file of files){
        if(!file.type.startsWith('image/')){output.push(file);continue}
        const compressed=await compress(file,progress=>showPreview(panel,file,file,progress));output.push(compressed);
      }
      const transfer=new DataTransfer();output.forEach(file=>transfer.items.add(file));input.files=transfer.files;
      if(output.length===1)showPreview(panel,output[0],images[0],100);
      input.dispatchEvent(new CustomEvent('hubaish:image-compressed',{bubbles:true,detail:{files:output}}));
    }catch(error){panel.textContent=error?.message||'تعذر ضغط الصورة. سيبقى الملف الأصلي دون تغيير.'}
    finally{delete input.dataset.imageCompressing;input.disabled=wasDisabled}
  }
  const pending = new WeakMap();
  async function waitForForm(form) {
    if (!form) return;
    const inputs = Array.from(form.querySelectorAll('input[type="file"]'));
    await Promise.all(inputs.map(input => pending.get(input)).filter(Boolean));
  }
  document.addEventListener('change',event=>{
    const input=event.target.closest?.('input[type="file"]');
    if(!input||input.id==='cloudImageFile'||input.dataset.skipImageCompression==='true')return;
    const task=processInput(input);pending.set(input,task);void task.finally(()=>pending.delete(input));
  });
  window.HubaishImageCompressor={compress,formatBytes,waitForForm,maxEdge:MAX_EDGE,quality:QUALITY};
})();