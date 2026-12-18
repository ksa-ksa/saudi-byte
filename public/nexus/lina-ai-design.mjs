const chat = document.querySelector('#chat');
const form = document.querySelector('#chat-form');
const input = document.querySelector('#chat-input');
const send = document.querySelector('#lina-send');
const say = (ar, en) => document.documentElement.lang==='en' ? en : ar;
const formats = {portrait:[1080,1440],landscape:[1440,1080],square:[1080,1080]};
const create = (tag, cls, content='') => {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = content;
  return node;
};

function designRequest(value) {
  const artwork = /بوستر|ملصق|مطوي[ةه]|شهاد[ةه]|[اإأ]نفو\s?جرافيك|إعلان مدرسي|اعلان مدرسي|بطاقة|دعوة|غلاف|خريطة ذهنية|poster|brochure|certificate|infographic|school announcement|greeting|invitation|book cover|mind map/i;
  const generate = /صم[مّ]|سو[يّ]?\s|انش[أئ]|أنشئ|أنش[يأ]|اعم[لل]|جه[زّ]|إبغى|أبغى|ابغى|أبي|ابي|أريد|كو[نّ]|ارسم|design|make|create|generate|build|draw|draft|need|want/i;
  return artwork.test(value) && generate.test(value);
}

function revisionRequest(value) {
  return /^(?:\s*(?:لينا[،,:]?\s*)?)(?:عد[لّ]|غي[رّ]|بد[لّ]|استبدل|بدّل|[أا]زي?ل|إزالة|ازالة|أضف|اضف|أضيف|احذف|خل[يّ]|كب[رّ]|صغ[رّ]|حر[كّ]|انقل|اجعل|change|edit|replace|remove|add|resize|move|make it)/i.test(value);
}

const requestedColors = [
  [/كحلي|navy/iu,'#122643'], [/تركوازي|فيروزي|turquoise|teal/iu,'#69E6D1'],
  [/أخضر|اخضر|خضراء|green/iu,'#164A38'], [/ذهبي|ذهبية|gold/iu,'#F5CE77'],
  [/بنفسجي|أرجواني|purple|violet/iu,'#7C4EB7'], [/أزرق|ازرق|زرقاء|blue/iu,'#2354A1'],
  [/أحمر|احمر|حمراء|red/iu,'#AC2743'], [/برتقالي|orange/iu,'#E9974A'],
  [/وردي|pink/iu,'#F096B9'], [/أبيض|ابيض|white/iu,'#F8F6F2'], [/أسود|اسود|black/iu,'#14151C'],
];

function luminance(hex) {
  return [1,3,5].map(offset=>Number.parseInt(hex.slice(offset,offset+2),16)/255)
    .map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4)
    .reduce((sum,value,i)=>sum+value*[.2126,.7152,.0722][i],0);
}

function contrast(a,b) {
  const values=[luminance(a)+.05,luminance(b)+.05].sort((x,y)=>y-x);
  return values[0]/values[1];
}

export function paletteFrom(prompt) {
  const colors=requestedColors.filter(([pattern])=>pattern.test(prompt)).map(([,value])=>value);
  if(!colors.length)return null;
  const background=colors.find(color=>luminance(color)<.25)||'#1B2232';
  return {background,accent:colors.find(color=>color!==background)||'#F5E5CB'};
}

const within=(value,min,max)=>Math.max(min,Math.min(max,value));
function overlaps(a,b,margin=.013) {
  return a.x < b.x+b.w+margin && a.x+a.w+margin > b.x && a.y < b.y+b.h+margin && a.y+a.h+margin > b.y;
}

function placeLayers(scene) {
  const art=scene.layers.find(layer=>layer.type==='image');
  const texts=scene.layers.filter(layer=>layer.type==='text');
  const title=texts.find(layer=>layer.text===scene.title)||[...texts].sort((a,b)=>b.size-a.size)[0];
  if(!art||!title)return scene.layers;
  const {orientation}=scene;
  const shapes=scene.layers.filter(layer=>layer.type==='shape');
  const hero={...art};
  const heading={...title};
  const other=texts.filter(layer=>layer.id!==title.id);
  // Retain model positions unless they obscure text or leave the composition without a headline.
  const unstable=title.y>.32 || texts.some((layer,i)=>overlaps(layer,art)||texts.slice(i+1).some(next=>overlaps(layer,next,.003)));
  if(!unstable)return [...shapes,art,...texts];
  heading.x=.065;heading.y=.06;heading.w=.87;heading.h=.16;
  hero.w=within(hero.w,orientation==='landscape'?.37:.48,.79);
  hero.h=within(hero.h,.32,.48);
  hero.x=within(hero.x,.065,.935-hero.w);
  hero.y=within(hero.y,.27,.77-hero.h);
  const used=[heading,hero];
  const placed=[];
  let overflow=0;
  for(const raw of other){
    const layer={...raw};
    const short=layer.text.length<54;
    layer.h=within(layer.h,short?.052:.085,short?.09:.135);
    layer.w=within(layer.w,short?.25:.39,.87);
    const places=[];
    const modelPosition={...layer,x:within(layer.x,.065,.935-layer.w),y:within(layer.y,.065,.944-layer.h)};
    if(modelPosition.y>=.24)places.push(modelPosition);
    const side=hero.x<.46?hero.x+hero.w+.04:.065;
    const sideWidth=hero.x<.46?.935-side:hero.x-.045-side;
    if(sideWidth>=.23){
      for(let y=.30;y+layer.h<=.88;y+=.082)places.push({...layer,x:side,y,w:sideWidth});
    }
    for(let y=hero.y+hero.h+.035;y+layer.h<=.955;y+=.08)places.push({...layer,x:.065,y,w:.87});
    for(let y=.24;y+layer.h<=.955;y+=.045){
      for(const x of [.065,.935-layer.w])places.push({...layer,x,y});
    }
    const position=places.find(candidate=>used.every(item=>!overlaps(candidate,item)));
    if(position){used.push(position);placed.push(position);}
    else {
      const y=.78+overflow*.047;
      placed.push({...layer,x:.065,y,w:.87,h:.044,size:Math.min(.035,layer.size)});
      overflow++;
    }
  }
  return [...shapes,hero,heading,...placed];
}

function wrap(ctx,text,width) {
  const rows=[];
  for(const paragraph of text.split('\n')){
    let row='';
    for(const word of paragraph.split(/\s+/u)){
      const next=row?row+' '+word:word;
      if(row&&ctx.measureText(next).width>width){rows.push(row);row=word;}
      else row=next;
    }
    rows.push(row);
  }
  return rows;
}

function paintText(ctx,layer,x,y,w,h,scene) {
  let size=Math.min(ctx.canvas.width,ctx.canvas.height)*layer.size;
  let rows;
  for(let i=0;i<18;i++){
    ctx.font=(layer.weight==='bold'?800:500)+' '+size+'px "Lina AI Cairo", Arial, sans-serif';
    rows=wrap(ctx,layer.text,w);
    const fit=Math.min(h/(rows.length*size*1.35),w/Math.max(1,...rows.map(row=>ctx.measureText(row).width)));
    if(fit>=1)break;
    size*=Math.max(.75,fit*.96);
  }
  ctx.fillStyle=layer.color;
  ctx.direction=/\p{Script=Arabic}/u.test(layer.text)?'rtl':scene.lang==='ar'?'rtl':'ltr';
  ctx.textAlign=layer.align;
  ctx.textBaseline='middle';
  const left=x+(layer.align==='left'?0:layer.align==='right'?w:w/2);
  const top=y+(h-(rows.length-1)*size*1.35)/2;
  rows.forEach((row,index)=>ctx.fillText(row,left,top+index*size*1.35,w));
}

export async function render(scene,palette) {
  await Promise.all([500,800].map(weight=>document.fonts.load(weight+' 32px "Lina AI Cairo"','اللغة العربية')));
  const canvas = create('canvas','lina-ai-poster');
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',scene.title);
  canvas.textContent=scene.title;
  [canvas.width,canvas.height]=formats[scene.orientation]||formats.portrait;
  const ctx=canvas.getContext('2d',{alpha:false});
  const background=palette?.background||scene.background;
  const readable=contrast('#F5FBFF',background)>=contrast('#142335',background)?'#F5FBFF':'#142335';
  ctx.fillStyle=background;
  ctx.fillRect(0,0,canvas.width,canvas.height);
  if(palette){
    const gradient=ctx.createLinearGradient(0,0,canvas.width,canvas.height);
    gradient.addColorStop(0,palette.background);
    gradient.addColorStop(1,palette.accent+'42');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,canvas.width,canvas.height);
  }
  for(const layer of placeLayers(scene)){
    const x=layer.x*canvas.width,y=layer.y*canvas.height,w=layer.w*canvas.width,h=layer.h*canvas.height;
    if(layer.type==='text'){
      const preferred=palette ? (layer.text===scene.title?palette.accent:readable) : layer.color;
      const color=contrast(preferred,background)>=4.5?preferred:readable;
      paintText(ctx,{...layer,color},x,y,w,h,scene);
    }
    else if(layer.type==='shape'){
      ctx.beginPath();
      if(layer.shape==='ellipse')ctx.ellipse(x+w/2,y+h/2,w/2,h/2,0,0,Math.PI*2);
      else ctx.rect(x,y,w,h);
      ctx.save();
      ctx.globalAlpha=layer.w*layer.h>.42?.07:.18;
      ctx.fillStyle=palette?.accent||layer.color;ctx.fill();
      ctx.restore();
    }else if(layer.type==='image'&&layer.png){
      const bytes=Uint8Array.from(atob(layer.png),character=>character.charCodeAt(0));
      const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
      try{
        const scale=Math.min(w/image.width,h/image.height);
        const cover=Math.max(w/image.width,h/image.height);
        ctx.save();
        ctx.beginPath();ctx.roundRect(x,y,w,h,Math.min(w,h)*.025);ctx.clip();
        ctx.globalAlpha=.53;
        ctx.drawImage(image,x+(w-image.width*cover)/2,y+(h-image.height*cover)/2,image.width*cover,image.height*cover);
        ctx.globalAlpha=1;
        ctx.drawImage(image,x+(w-image.width*scale)/2,y+(h-image.height*scale)/2,image.width*scale,image.height*scale);
        ctx.restore();
      }finally{image.close();}
    }
  }
  return canvas;
}

function bubble(role,value) {
  const card=create('article','lina-ai-turn lina-ai-'+role);
  const name=create('strong','lina-ai-speaker',role==='assistant'?say('لينا','Lina'):say('أنت','You'));
  const copy=create('p','lina-ai-copy',value);
  copy.dir='auto';
  card.append(name,copy);chat.append(card);
  chat.scrollTop=chat.scrollHeight;
  return {card,copy};
}

function download(canvas,title) {
  canvas.toBlob(blob=>{
    if(!blob)return;
    const url=URL.createObjectURL(blob);
    const link=create('a','');
    link.download=(title.replace(/[^\p{L}\p{N}\s-]/gu,'').trim().slice(0,70)||'Lina Design')+'.png';
    link.href=url;
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),15000);
  },'image/png');
}

if(chat&&form&&input&&send){
  const note=document.querySelector('#cloud-note');
  if(note){
    fetch('/api/lina-readiness',{signal:AbortSignal.timeout(3500)}).then(r=>r.ok?r.json():null).then(capabilities=>{
      if(!capabilities?.localEngine)return;
      const refresh=()=>{
        const ready=document.documentElement.lang==='en'?'Messages are processed by Ollama on this device.':'تُعالج الرسائل بواسطة Ollama على هذا الجهاز.';
        const unavailable=document.documentElement.lang==='en'?'The local Ollama model is unavailable.':'نموذج Ollama المحلي غير متاح الآن.';
        const value=capabilities.assistant?ready:unavailable;
        if(note.textContent!==value)note.textContent=value;
      };
      new MutationObserver(refresh).observe(note,{childList:true});
      refresh();
    }).catch(()=>{});
  }
  let last=null;
  let task=null;
  new MutationObserver(()=>{
    if(last&&!last.card.isConnected)last=null;
    if(task&&!task.card.isConnected)task.controller.abort();
  }).observe(chat,{childList:true});

  form.addEventListener('submit',event=>{
    const question=input.value.trim();
    const fresh=designRequest(question);
    const edit=!fresh&&last?.card.isConnected&&revisionRequest(question);
    if(!fresh&&!edit&&!task)return;
    event.preventDefault();event.stopImmediatePropagation();
    if(task)return;
    const attachment=document.querySelector('#attachment')?.files?.[0];
    if(attachment){
      bubble('assistant',say('المحرك المحلي الحالي يولّد الصورة من الوصف النصي. أزل المرفق إذا تبي تنشئ تصميمًا نصيًا.', 'The local engine generates artwork from text. Remove the attachment to continue with a text brief.'));
      return;
    }
    input.value='';
    bubble('user',question);
    const turn=bubble('assistant',say('أجهّز التصميم على جهازك…','Generating the design on your device…'));
    turn.copy.setAttribute('role','status');
    const stop=create('button','lina-ai-download',say('إيقاف','Stop'));
    stop.type='button';
    const controller=new AbortController();
    stop.onclick=()=>controller.abort();
    turn.card.append(stop);
    const designId=edit?last.id:null;
    const colors=edit?(paletteFrom(question)||last.palette):paletteFrom(question);
    const current={controller,card:turn.card};
    task=current;
    send.disabled=true;
    (async()=>{
      try{
        const response=await fetch('/api/sb-ai-beta',{
          method:'POST', credentials:'same-origin', redirect:'error', signal:controller.signal,
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({mode:'omni',consent:true,design:true,designId,question,lang:say('ar','en')}),
        });
        const result=await response.json();
        if(!response.ok||!result.design)throw Error(result.answer||say('محرك التصميم المحلي غير جاهز لهذا الطلب.','The local design engine could not complete this request.'));
        const canvas=await render(result.design,colors);
        if(controller.signal.aborted||!turn.card.isConnected)return;
        const save=create('button','lina-ai-download',say('تحميل PNG','Download PNG'));
        save.type='button';save.onclick=()=>download(canvas,result.design.title);
        turn.copy.textContent=result.answer;
        turn.card.append(canvas,save);
        last={id:result.design.id,card:turn.card,palette:colors};
        chat.scrollTop=chat.scrollHeight;
      }catch(failure){
        turn.copy.textContent=controller.signal.aborted?say('أُوقف الطلب.','The request was stopped.'):failure.message;
        if(!controller.signal.aborted&&!input.value)input.value=question;
      }finally{
        stop.remove();
        if(task===current){task=null;send.disabled=false;}
      }
    })();
  },true);
}
