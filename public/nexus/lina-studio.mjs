
const chat=document.querySelector('#chat'),form=document.querySelector('#chat-form'),input=document.querySelector('#chat-input');
const t=(a,b)=>document.documentElement.lang==='en'?b:a;
const make=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;n.className=cls;return n};
const intent=q=>/بوستر|ملصق|انفوغرافيك|إنفوغرافيك|صورة|رسمة|poster|infographic|illustration|image/i.test(q)&&/صم[مّ]|سو[يّ]?|أبغى|ابغى|أبي|أريد|أنشئ|ارسم|جهز|generate|create|design|draw|make|want/i.test(q)&&!/^(?:كيف|وش|ما هي|what|how)\s/i.test(q);
function turn(who,copy){const card=make('article','','lina-ai-turn lina-ai-'+who);const msg=make('p',copy,'lina-ai-copy');msg.dir='auto';card.append(make('strong',who==='user'?t('أنت','You'):t('لينا','Lina'),'lina-ai-speaker'),msg);chat.append(card);chat.scrollTop=chat.scrollHeight;return [card,msg]}
if(chat&&form&&input){
 let busy=false,active=null;
 new MutationObserver(()=>{if(active&&!active.card.isConnected)active.controller.abort()}).observe(chat,{childList:true});
 form.addEventListener('submit',async e=>{
   const prompt=input.value.trim();
   if(!intent(prompt))return;
   e.preventDefault();e.stopImmediatePropagation();
   if(busy){turn('assistant',t('فيه تصميم قيد المعالجة. انتظر أو ألغِ الطلب الأول.','A design is already in progress. Wait or cancel it first.'));return}
   if(document.querySelector('#attachment')?.files?.length){turn('assistant',t('استوديو الصور يستقبل طلبًا كتابيًا. أزل المرفق واطلب التصميم بجملة.','Image Studio uses a text request. Remove the attachment to continue.'));return}
   input.value='';input.dispatchEvent(new Event('input',{bubbles:true}));turn('user',prompt);
   const [card,msg]=turn('assistant',t('جاري التصميم…','Designing…'));msg.setAttribute('role','status');
   const cancel=make('button',t('إلغاء','Cancel'),'lina-ai-download');cancel.type='button';card.append(cancel);
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort('timeout'),120000);
   cancel.onclick=()=>controller.abort('cancel');busy=true;active={card,controller};
   try{
    const r=await fetch('/api/lina-image',{method:'POST',credentials:'same-origin',redirect:'error',signal:controller.signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt})});
    const d=await r.json();if(controller.signal.aborted)return;
    if(!r.ok){
     msg.textContent=r.status===429?t('وصلنا للحد المتاح لتصميم الصور. الشات الكتابي ما زال شغّال.','Image limit reached. Text chat is still available.'):r.status===503?t('توليد الصور غير مفعّل: ما فيه مولّد مجاني معتمد حاليًا. الشات الكتابي شغّال.','No verified free image provider is enabled. Text chat is available.'):t('تعذّر إنشاء الصورة.','Could not create the image.');return;
    }
    const source=d.image;
    if(typeof source!=='string'||!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(source)||source.length>12000000)throw Error('invalid image');
    const split=source.indexOf(','),mime=source.slice(5,source.indexOf(';')),bytes=Uint8Array.from(atob(source.slice(split+1)),c=>c.charCodeAt(0));
    const url=URL.createObjectURL(new Blob([bytes],{type:mime}));
    const picture=make('img','','lina-studio-image');picture.alt=t('معاينة التصميم','Design preview');picture.src=url;
    const release=new MutationObserver(()=>{if(!card.isConnected){URL.revokeObjectURL(url);release.disconnect()}});release.observe(chat,{childList:true});
    await picture.decode();
    if(controller.signal.aborted){URL.revokeObjectURL(url);throw Error('canceled')}
    if(!card.isConnected){URL.revokeObjectURL(url);return;}
    msg.textContent=d.demo?t('هذه عينة لاختبار العرض، وليست تصميمًا مولّدًا من طلبك.','This is a display test sample, not a generated design.'):t('هذا تصميمك.','Your design is ready.');
    const zoom=make('button','','lina-studio-zoom');zoom.type='button';zoom.setAttribute('aria-label',t('تكبير الصورة','Enlarge image'));zoom.append(picture);
    const save=make('a',t('حفظ الصورة','Save image'),'lina-ai-download');save.download='lina-design.'+source.slice(11,source.indexOf(';')).replace('jpeg','jpg');save.href=url;
    zoom.onclick=()=>{
      const dialog=make('dialog','','lina-studio-dialog'),close=make('button',t('إغلاق','Close'),'lina-ai-download'),full=picture.cloneNode();
      close.type='button';close.onclick=()=>dialog.close();dialog.append(close,full);dialog.onclose=()=>{dialog.remove();zoom.focus()};document.body.append(dialog);dialog.showModal();
    };
    card.append(zoom,save);
   }catch{
     msg.textContent=controller.signal.aborted?(controller.signal.reason==='timeout'?t('انتهت مهلة التصميم.','Design timed out.'):t('ألغيت الطلب.','Request canceled.')):t('تعذّر تحميل نتيجة التصميم.','Could not load the design result.');
   }finally{clearTimeout(timeout);cancel.remove();busy=false;active=null;chat.scrollTop=chat.scrollHeight}
 },true);
}

