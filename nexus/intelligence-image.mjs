const imageType=/^image\/(?:jpeg|png|webp)$/;
const imageErrorCopy={
  image_disabled:['توليد الصور غير مهيّأ على هذه المعاينة.','Image generation is not configured on this preview.'],
  image_safety_unavailable:['خدمة مراجعة الصور غير متاحة حاليًا.','The image review service is unavailable.'],
  image_blocked:['لم يجتز طلب الصورة المراجعة.','The image request did not pass review.'],
  image_provider_auth:['تعذّر اعتماد حساب مزوّد الصور.','The image provider account could not be authorized.'],
  image_provider_busy:['مزوّد الصور مشغول مؤقتًا.','The image provider is temporarily busy.'],
  image_provider_limit:['بلغ مزوّد الصور حد الاستخدام.','The image provider usage limit was reached.'],
  image_daily_limit:['بلغت المعاينة حد الصور اليومي.','The preview has reached its daily image limit.'],
  image_local_limit:['أُرسلت طلبات كثيرة خلال فترة قصيرة. حاول بعد قليل.','Too many image requests in a short period. Try again shortly.'],
  image_provider_timeout:['انتهت مهلة انتظار مزوّد الصور.','The image provider timed out.'],
  image_provider_response:['لم يُرجع المزوّد صورة صالحة.','The provider did not return a valid image.'],
  invalid_attachment:['تعذّرت قراءة الصورة المرجعية. اختر PNG أو JPEG أو WebP.','The reference image could not be read. Choose PNG, JPEG, or WebP.'],
  offline:['المتصفح غير متصل بالإنترنت.','The browser is offline.'],
  connection:['تعذّر الاتصال بخدمة الصور.','Could not connect to the image service.']
};

export function imageIntent(question,{hasImage=false,explicit=false}={}){
  const s=question.normalize('NFC').replace(/[\u064b-\u065f\u0670\u0640]/g,'').trim()
    .replace(/^(?:(?:يا\s+)?(?:لينا|ماجد)|(?:hey\s+)?(?:lina|majed))[,،!:]?\s+/iu,'').trim()
    .replace(/^(?:(?:لو سمحت(?:ي)?|من فضلك|ممكن|هل يمكنك|أبيك|ابيك)\s+|please[,!:]?\s+|(?:can|could|would|will)\s+you\s+|i(?:'d like| would like| want)(?: you)?\s+to\s+)+/iu,'');
  if(/^(?:(?:edit|modify|retouch|revise|change|adjust)\s+(?:(?:the|this|that|my|previous|last)\s+)*(?:image|photo|picture|illustration|artwork)\b|(?:عدل(?:ي)?|تعديل|حرر(?:ي)?|غير(?:ي)?)\s+(?:(?:لي|هذه|هذي|تلك)\s+)*(?:ال)?(?:صورة|تصميم|رسمة))/iu.test(s))return 'edit';
  if(hasImage&&(
    /^(?:(?:make|turn|rotate|crop|resize|brighten|darken|colorize|retouch|edit|modify|change)\s+(?:it|this|that|the background|the lighting)\b|(?:add|remove|replace)\s+.{1,80}\s+(?:in|on|from)\s+(?:it|the image|the background)\b)/iu.test(s)||
    /^(?:خلي(?:ها|ه)|خل(?:ها|ه)|اجعل(?:ها|ه)?|أجعل(?:ها|ه)?|غير|بدل)\s*(?:الخلفية|الإضاءة|اللون|لون|ها\b|أفتح|أغمق|أكثر|دافئة|زرقاء)|^(?:عدلها|حررها|غمقها|افتحها|قصها|كبرها|صغرها)|^(?:أزل|ازل|احذف|أضف|اضف)\s+.*(?:الصورة|الخلفية)/u.test(s)||
    /^(?:اجعلها|خليها|خلها)\s+\S/u.test(s)
  ))return 'edit';
  if(/^(?:draw|paint|illustrate|sketch|render)\s+\S/iu.test(s)||
    /^(?:i(?:'d like| would like| want| need))\s+(?:an?\s+)?(?:image|picture|illustration|poster|wallpaper|logo|portrait)\b\s+\S/iu.test(s)||
    /^(?:أبي|ابي|أبغى|ابغى|أريد|اريد|أحتاج|احتاج|ودي)\s+(?:صورة|رسمة|شعار|ملصق|خلفية|لوحة)\s*\S/u.test(s)||
    /^(?:generate|create|design|make|produce)\s+(?:me\s+)?(?:(?:an?|the|some)\s+)?(?:[\w-]+\s+){0,4}(?:image|picture|photo|illustration|wallpaper|poster|logo|artwork|portrait|drawing|sketch)\b/iu.test(s)||
    /^(?:ارسم(?:ي|لي)?|أرسم(?:ي)?|رسم)\s+\S|^(?:أنشئ(?:ي)?|انشئ(?:ي)?|اصنع(?:ي)?|صمم(?:ي)?|صمّم(?:ي)?|ولد(?:ي)?|ولّد(?:ي)?|سو(?:ي)?|اعمل(?:ي)?)\s+(?:لي\s+)?(?:صورة|تصوير|رسمة|رسم|شعار|ملصق|خلفية|لوحة|منظر|مشهد|سيارة|شخصية|بورتريه)/u.test(s))return 'generate';
  return explicit&&s.length>=3?'generate':null;
}

export function createImageWorkflow({say,start,capabilities,waitForCapabilities,observeProvider,base64,download,icon,request=fetch,freeOnly=false,saveToSpace}){
  const sessions=new Map();
  const msg=(ar,en)=>say(ar,en);
  function data(chat){
    if(!sessions.has(chat))sessions.set(chat,{items:[],selected:null,task:null,usedAttachment:null});
    return sessions.get(chat);
  }
  function reset(chat){
    const s=sessions.get(chat);
    if(!s)return;
    if(s.task?.state==='running')s.task.stop.click();
    for(const item of s.items)URL.revokeObjectURL(item.url);
    sessions.delete(chat);
  }
  function resultCard(line,item,ctx,s){
    const body=line.closest('.sbi-message-body');
    const document=body.ownerDocument;
    const frame=document.createElement('figure');
    frame.className='sbi-generated-image';
    const image=document.createElement('img');
    image.src=item.url;
    image.alt=msg('نتيجة طلب الصور','Result of the image request');
    image.decoding='async';
    const actions=document.createElement('figcaption');
    const notice=document.createElement('span');
    notice.setAttribute('role','status');
    function button(action,ar,en,run){
      const b=document.createElement('button');
      b.type='button';
      b.dataset.imageAction=action;
      const text=document.createElement('span');
      text.dataset.copyAr=ar;
      text.dataset.copyEn=en;
      text.textContent=msg(ar,en);
      b.append(icon(document,action),text);
      b.onclick=run;
      return b;
    }
    function save(){download(item.image,'saudi-byte-image.jpg','image/jpeg');}
    const share=async()=>{
      const file=new File([item.image],'saudi-byte-image.jpg',{type:'image/jpeg'});
      try{
        if(navigator.share&&navigator.canShare?.({files:[file]})){
          await navigator.share({files:[file]});
          return;
        }
        save();
        notice.textContent=msg('نُزّلت الصورة لتشاركها من جهازك.','Image downloaded so you can share it from your device.');
      }catch(error){
        if(error.name!=='AbortError')notice.textContent=msg('تعذّرت المشاركة. استخدم تنزيل الصورة.','Sharing failed. Use Download image.');
      }
    };
    actions.append(button('download','تنزيل','Download',save),button('share','مشاركة','Share',share),
      button('edit','تعديل','Edit',()=>{s.selected=item;ctx.focus('edit');}),
      button('retry',item.reference?'إعادة التعديل':'إعادة التوليد',item.reference?'Edit again':'Generate again',()=>{
        run(item.question,ctx,{intent:item.reference?'edit':'generate',reference:item.reference,echo:true});
      }),notice);
    if(saveToSpace)actions.insertBefore(button('save','احفظ في SB SPACE','Save to SB SPACE',()=>saveToSpace(item.image,'saudi-byte-image.jpg',notice)),notice);
    frame.append(image,actions);
    body.querySelector('.sbi-bubble').append(frame);
    item.frame=frame;
    s.items.push(item);
    if(s.items.length>6){
      const first=s.items.shift();
      URL.revokeObjectURL(first.url);
      const unavailable=document.createElement('span');
      unavailable.className='sbi-image-expired';
      unavailable.textContent=msg('نُقلت الصورة خارج سجل الصور الحالي.','This image has left the current image history.');
      first.frame.replaceWith(unavailable);
      if(s.selected===first)s.selected=null;
    }
  }

  async function referencePayload(reference){
    if(!imageType.test(reference.type)||reference.size>8000000)throw Error('invalid_attachment');
    let image=reference;
    if(image.size>1250000){
      try{
        const bitmap=await createImageBitmap(image);
        try{
          if(bitmap.width*bitmap.height>12000000)throw Error('invalid_attachment');
          const canvas=document.createElement('canvas');
          const scale=Math.min(1,768/Math.max(bitmap.width,bitmap.height));
          canvas.width=Math.max(1,Math.round(bitmap.width*scale));
          canvas.height=Math.max(1,Math.round(bitmap.height*scale));
          const context=canvas.getContext('2d');
          context.fillStyle='#fff';
          context.fillRect(0,0,canvas.width,canvas.height);
          context.drawImage(bitmap,0,0,canvas.width,canvas.height);
          image=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.85));
        }finally{bitmap.close();}
      }catch{throw Error('invalid_attachment');}
    }
    if(!image||image.size>1250000)throw Error('invalid_attachment');
    return {mime:image.type,data:await base64(image)};
  }

  function classify(question,ctx,mode){
    const s=data(ctx.chat);
    const type=imageIntent(question,{hasImage:Boolean(imageType.test(ctx.attachment()?.type||'')||s.items.length),explicit:mode==='edit'||mode==='generate'});
    return mode==='edit'&&type==='generate'&&!imageIntent(question)?'edit':type;
  }

  function run(question,ctx,{intent,reference,echo=false}={}){
    const s=data(ctx.chat);
    if(s.task?.state==='running'){
      ctx.append('assistant',msg('طلب صور قيد التنفيذ. انتظر اكتماله أو أوقفه.','An image request is already running. Wait or stop it.'));
      return;
    }
    if(echo)ctx.append('user',question);
    const selected=s.selected?.image;
    s.selected=null;
    const attached=ctx.attachment();
    if(intent==='edit'){
      const latest=s.items.at(-1)?.image;
      const wantsAttachment=/(?:(?:attached|uploaded)|المرفق|المرفقة)/iu.test(question);
      const wantsPrevious=/(?:(?:previous|last|generated)|السابقة|المولدة)/iu.test(question);
      const newAttachment=imageType.test(attached?.type||'')&&s.usedAttachment!==attached;
      reference??=selected??(wantsAttachment?attached:wantsPrevious?latest:(newAttachment?attached:latest??attached));
      if(!reference){
        ctx.append('assistant',msg('أرفق صورة أو أنشئ واحدة هنا أولًا لتعديلها.','Attach an image or create one in this chat before editing.'));
        return;
      }
      if(!imageType.test(reference.type)||reference.size>8000000){
        ctx.append('assistant',msg(...imageErrorCopy.invalid_attachment));
        return;
      }
    }
    const edit=intent==='edit';
    const available=capabilities();
    if(available&&!(edit?available.imageEdit:available.image)){
      ctx.append('assistant',msg(...imageErrorCopy.image_disabled));
      return;
    }
    const consent=edit?msg('ترسل وصف التعديل والصورة المحددة إلى Gemini للمراجعة وCloudflare للتعديل. هل توافق؟','Send the edit prompt and selected image to Gemini for review and Cloudflare for editing?'):
      msg('ترسل وصف الصورة إلى Gemini للمراجعة وCloudflare للتوليد. هل توافق؟','Send the image prompt to Gemini for review and Cloudflare for generation?');
    if(!confirm(consent)){
      ctx.append('assistant',msg('ألغيت الطلب ولم يُرسل الوصف أو المرفق.','Request cancelled. The prompt and attachment were not sent.'));
      return;
    }
    if(edit&&reference===attached)s.usedAttachment=attached;
    const line=ctx.status(edit?msg('جارٍ تعديل الصورة…','Editing image…'):msg('جارٍ إنشاء الصورة…','Generating image…'));
    const parent=line.closest('.sbi-message-body');
    parent.classList.add('sbi-image-pending');
    const cancel=line.ownerDocument.createElement('button');
    cancel.type='button';
    cancel.className='sbi-image-cancel';
    cancel.textContent=msg('أوقف الطلب','Stop request');
    parent.append(cancel);
    const finish=(text)=>{
      cancel.remove();
      parent.classList.remove('sbi-image-pending');
      ctx.complete(line,text);
    };
    s.task=start(edit?msg('تعديل صورة','Edit image'):msg('إنشاء صورة','Generate image'),async({signal,progress})=>{
      await waitForCapabilities();
      signal.throwIfAborted();
      if(!(edit?capabilities()?.imageEdit:capabilities()?.image))throw Error('image_disabled');
      if(!navigator.onLine)throw Error('offline');
      const payload={prompt:question,lang:/\p{Script=Arabic}/u.test(question)?'ar':'en',imageMode:true,consent:true,operation:intent,freeOnly};
      if(reference){
        payload.attachment=await referencePayload(reference);
        payload.attachmentConsent=true;
      }
      progress(1,3);
      let response;
      try{
        response=await request('/api/sb-ai-image',{method:'POST',headers:{'Content-Type':'application/json'},
          signal:AbortSignal.any([signal,AbortSignal.timeout(54000)]),body:JSON.stringify(payload)});
      }catch(error){throw Error(error.name==='TimeoutError'?'image_provider_timeout':'connection');}
      observeProvider(response);
      if(!response.ok)throw Error((await response.json().catch(()=>null))?.error||'image_provider');
      if(response.headers.get('content-type')?.split(';')[0]!=='image/jpeg')throw Error('image_provider_response');
      const image=await response.blob();
      if(image.size<4||image.size>3500000)throw Error('image_provider_response');
      const bytes=new Uint8Array(await image.slice(0,3).arrayBuffer());
      if(bytes[0]!==255||bytes[1]!==216||bytes[2]!==255)throw Error('image_provider_response');
      signal.throwIfAborted();
      if(!line.isConnected)return;
      const url=URL.createObjectURL(image);
      try{
        const probe=new Image();
        probe.src=url;
        await probe.decode().catch(()=>{throw Error('image_provider_response');});
        signal.throwIfAborted();
        if(!line.isConnected){URL.revokeObjectURL(url);return;}
        resultCard(line,{image,url,reference,question},ctx,s);
      }catch(error){URL.revokeObjectURL(url);throw error;}
      finish(edit?msg('اكتمل تعديل الصورة.','The image edit is complete.'):msg('هذه الصورة التي أنشأتها من وصفك.','Here is the image generated from your prompt.'));
      ctx.chat.scrollTop=ctx.chat.scrollHeight;
    },(stopped,error)=>finish(stopped?msg('أُوقف طلب الصورة.','The image request was stopped.'):
      msg(...(imageErrorCopy[error?.message]??['تعذّر على مزوّد الصور إكمال الطلب.','The image provider could not complete the request.']))));
    cancel.onclick=()=>s.task?.stop.click();
    return s.task;
  }
  function stop(chat){const task=sessions.get(chat)?.task;if(task?.state==='running')task.stop.click();}
  window.addEventListener('pagehide',()=>{for(const chat of sessions.keys())reset(chat);});
  return {classify,run,reset,stop};
}
