const images={'image/png':true,'image/jpeg':true,'image/webp':true};
export const isChatImage=file=>Object.hasOwn(images,file?.type);

export function mountAttachment({input,root,say,limit,save,onChange=()=>{}}){
  const name=root.querySelector('[data-attachment-name]');
  const metadata=root.querySelector('[data-attachment-meta]');
  const preview=root.querySelector('[data-attachment-preview]');
  const notice=root.querySelector('[data-attachment-status]');
  const keep=root.querySelector('[data-attachment-save]');
  const remove=root.querySelector('[data-attachment-remove]');
  let url='',file,error='',state='';
  function release(){
    if(url)URL.revokeObjectURL(url);
    url='';
    preview.replaceChildren();
  }
  function refresh(){
    root.hidden=!file&&!error;
    name.textContent=file?.name??'';
    const kilobytes=file?Math.max(.1,file.size/1024):0;
    metadata.textContent=file?new Intl.NumberFormat(say('ar-SA','en'),{maximumFractionDigits:1})
      .format(kilobytes>=1024?kilobytes/1024:kilobytes)+' '+(kilobytes>=1024?'MB':'KB'):'';
    notice.textContent=error==='size'?say('حجم الملف غير مدعوم. الحد الأقصى '+limit/1000000+' MB.','Unsupported file size. The limit is '+limit/1000000+' MB.'):
      error==='audio'?say('لينا تدعم المحادثة الكتابية. اختر صورة أو ملفًا مدعومًا.','Lina supports text chat. Choose an image or a supported file.'):
      error==='transfer'?say('تعذّر إرفاق هذه النسخة. نزّل الملف ثم اختره من جهازك.','Could not attach this copy. Download it and select it from your device.'):
      state==='loading'?say('جارٍ تجهيز المعاينة…','Preparing preview…'):
      state==='unreadable'?say('تعذّرت معاينة الملف.','Could not preview the file.'):
      file?say('جاهز للإرسال','Ready to send'):'';
    notice.dataset.state=error||state;
    keep.hidden=!file||!save;
    keep.disabled=!file||state==='loading';
    keep.title=say('احفظ في SB SPACE','Save to SB SPACE');
    remove.title=say('أزل المرفق','Remove attachment');
    keep.setAttribute('aria-label',keep.title);
    remove.setAttribute('aria-label',remove.title);
  }
  function sync(){
    release();
    file=input.files[0];
    state='ready';
    error='';
    if(file&&(file.size<1||file.size>limit)){
      input.value='';file=undefined;error='size';
    }
    if(file?.type.startsWith('audio/')){
      input.value='';file=undefined;error='audio';
    }
    if(file&&(isChatImage(file)||file.type.startsWith('video/'))){
      const image=isChatImage(file);
      const media=document.createElement(image?'img':'video');
      const selected=file;
      state='loading';
      const ready=()=>{if(file===selected){state='ready';refresh();}};
      media.onerror=()=>{if(file===selected){state='unreadable';refresh();}};
      if(image){media.alt=file.name;media.onload=ready;}
      else{media.controls=true;media.preload='metadata';media.onloadedmetadata=ready;}
      url=URL.createObjectURL(file);
      media.src=url;
      preview.append(media);
    }
    refresh();
    onChange(file);
  }
  function clear(){input.value='';input.dispatchEvent(new Event('change'));}
  function select(item){
    try{
      const transfer=new DataTransfer();
      transfer.items.add(item);
      input.files=transfer.files;
      input.dispatchEvent(new Event('change'));
    }catch{clear();error='transfer';refresh();}
  }
  keep.onclick=()=>{if(file)void save?.(file,notice);};
  remove.onclick=clear;
  input.addEventListener('change',sync);
  window.addEventListener('pagehide',release);
  window.addEventListener('pageshow',event=>{if(event.persisted)sync();});
  sync();
  return {clear,select,refresh};
}
