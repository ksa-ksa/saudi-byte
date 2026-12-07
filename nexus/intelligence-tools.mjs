import {isChatImage} from './intelligence-attachment.mjs';
import {convertImage,processPDF} from './intelligence-processing.mjs';
import {officeFile,saveLocal} from './intelligence-files.js';
import {diagnosis,identify} from './blackbox-pro.mjs';
import {teacherCard} from './intelligence-teacher.mjs';

const languagePairs=[
 ['ar','العربية','Arabic','عربي(?:ة)?|العربية|Arabic'],['en','الإنجليزية','English','الإنجليزي(?:ة)?|الانجليزي(?:ة)?|انجليزي(?:ة)?|English'],
 ['fr','الفرنسية','French','الفرنسي(?:ة)?|فرنسي(?:ة)?|French'],['es','الإسبانية','Spanish','الإسباني(?:ة)?|الاسباني(?:ة)?|Spanish'],
 ['de','الألمانية','German','الألماني(?:ة)?|الالماني(?:ة)?|German'],['it','الإيطالية','Italian','الإيطالي(?:ة)?|Italian'],
 ['ja','اليابانية','Japanese','الياباني(?:ة)?|Japanese'],['ko','الكورية','Korean','الكوري(?:ة)?|Korean'],
 ['tr','التركية','Turkish','التركي(?:ة)?|Turkish'],['zh','الصينية','Chinese','الصيني(?:ة)?|Chinese'],
 ['ur','الأردية','Urdu','الأردية|Urdu'],['hi','الهندية','Hindi','الهندية|Hindi'],['ru','الروسية','Russian','الروسية|Russian']
];
const prompts=[
 ['translate',/^(?:ترجم(?:ي|لي)?|ترجمة|translate)\s*/iu],
 ['research',/^(?:بحث موسع|ابحث(?:ي)? بعمق|قارن المصادر عن|deep research|research in depth|compare sources (?:for|about))\s*/iu],
 ['search',/^(?:بحث الويب|ابحث(?:ي)? (?:في الويب|بالإنترنت|في الانترنت|في الإنترنت|عن)|(?:search (?:the web for|online for)|web search|look up))\s*/iu],
 ['vision',/^(?:حل[ّ]?ل(?:ي)?(?: لي)? (?:(?:هذي|هذه|هالصورة) )?الصورة|حل[ّ]?ل(?:ي)? هالصورة|صف(?:ي)? (?:هذه )?الصورة|ماذا ترى في (?:هذه )?الصورة|analy[sz]e (?:this |the )?(?:attached )?image|describe (?:this |the )?image|what (?:do you see|is) in (?:this|the) (?:image|photo))\s*/iu],
 ['pdf',/^(?:ادمج|إدمج|اجمع|قسّم|قسم|استخرج صفحات|merge|split|extract pages)\s*.*(?:pdf|ملف)/iu],
 ['convert',/^(?:اضغط|ضغط|حوّل|حول|compress|convert|resize)\s*.*(?:صورة|الصورة|image|photo|webp|jpg|png)/iu],
 ['documents',/^(?:أنشئ|انشئ|اكتب|حرر|create|draft|edit)\s*(?:مستند|عرض|جدول|(?:a\s+)?(?:document|spreadsheet|presentation))/iu],
 ['health',/^(?:افحص(?:ي)? (?:أداء )?جهازي|فحص (?:المتصفح|الجهاز)|run (?:a )?(?:browser|device|pc) check|(?:run|perform|do) (?:a )?health check (?:on |for )?(?:my|this) (?:computer|pc|device)|check my (?:pc|device|browser))/iu],
 ['upgrade',/^(?:قارن (?:ترقية|قطع|القطع)|compare (?:an? )?(?:upgrade|hardware))\s*/iu],
 ['games',/^(?:توافق لعبة|متطلبات لعبة|إعدادات لعبة|حلل أداء لعبة|game requirements|can (?:my pc|i) run|graphics settings for)\s*/iu],
 ['diagnosis',/^(?:شخص(?:ي)? (?:العطل|الخطأ)|شخّص|diagnose)\s*/iu],
 ['learn',/^(?:علمني|علّم(?:ني)?|درس عن|SB TEACHER|teach me|lesson (?:on|about))\s*/iu],
 ['projects',/^(?:مشاريعي|افتح مساحة العمل|my projects|project workspace)\s*$/iu],
 ['library',/^(?:مكتبتي|مساحتي|SB SPACE|my library)\s*$/iu],
 ['reminders',/^(?:ذكّرني|ذكرني|remind me|my reminders|تذكيراتي)\s*/iu]
];
export function toolIntent(question){
 const text=question.trim().replace(/^(?:(?:يا\s+)?(?:لينا|ماجد)|(?:hey\s+)?(?:lina|majed))[,،!:]?\s+/iu,'').replace(/^(?:please|لو سمحت|من فضلك)\s+/iu,'').trim();
 for(const [kind,regex] of prompts){
  const match=text.match(regex);
  if(!match)continue;
  const rest=text.slice(match[0].length).replace(/^[\s:：،-]+/u,'').trim();
  if(kind==='translate'){
   const target=languagePairs.find(([, , ,pattern])=>new RegExp('(?:^|\\s)(?:إلى|الى|لل?|to|into)\\s*(?:ال)?(?:'+pattern+')(?=[\\s:：،,.!?؟]|$)','iu').test(rest));
   if(target){
    const language=new RegExp('(?:^|\\s)(?:إلى|الى|لل?|to|into)\\s*(?:ال)?(?:'+target[3]+')(?=[\\s:：،,.!?؟]|$)','iu');
    return {kind,target:target[0],text:rest.replace(language,' ').trim().replace(/^[\s:：،-]+/u,'')};
   }
  }
  const matchText=kind==='health'||kind==='pdf'||kind==='convert'||kind==='documents'?text:rest;
  return {kind,text:matchText};
 }
 return null;
}
export function compareResearch(rows){
 const eligible=rows.filter(x=>typeof x.source==='string'&&typeof x.title==='string');
 const buckets=[...new Set(eligible.map(x=>x.source))].map(source=>({source,items:eligible.filter(x=>x.source===source)}));
 const terms=buckets.map(({items})=>new Set(items.flatMap(x=>(x.title.toLowerCase().match(/[\p{L}]{5,}/gu)||[]))));
 const stop=new Set(['about','their','which','among','across','using','study','there','these','those','review','effects','between','العربية','مقالة','الدراسة']);
 const shared=terms.length>=2?[...new Set(terms.flatMap(set=>[...set]))].filter(word=>!stop.has(word)&&terms.filter(t=>t.has(word)).length>=2).slice(0,8):[];
 return {buckets,shared};
}

const toolLabels={
 translate:['الترجمة','Translation'],search:['بحث الويب','Web search'],research:['البحث الموسع','Expanded research'],
 vision:['تحليل صورة','Image analysis'],pdf:['معالجة ملفات PDF','Process PDF files'],convert:['ضغط وتحويل الصور','Compress and convert images'],
 documents:['محرر مستند نصي','Text document editor'],health:['فحص المتصفح والجهاز','Browser and device check'],
 games:['الألعاب والأداء','Games and performance'],upgrade:['مقارنة مكونات وترقيات','Compare components and upgrades'],
 diagnosis:['تشخيص رمز الخطأ','Diagnose an error code'],screen:['التقاط شاشة محليًا','Capture the screen locally'],learn:['SB TEACHER','SB TEACHER']
};

export function mountInlineTools({say,runHealth,saveToSpace,openSpace,openProjects,openReminders}){
 const lastImage=new WeakMap();
 const make=(tag,text='')=>{const node=document.createElement(tag);node.textContent=text;return node;};
 const button=(text,fn)=>{const el=make('button',text);el.type='button';el.onclick=fn;return el;};
 function boxFor(ctx,title){
  const row=ctx.append('assistant',title).closest('.sbi-message-body');
  const box=make('section');box.className='sbi-inline-tool';
  const output=make('div');output.className='sbi-tool-result';output.setAttribute('role','status');
  row.append(box);box.append(output);
  ctx.chat.scrollTop=ctx.chat.scrollHeight;
  return {box,output};
 }
 function field(form,label,tag='input',options={}){
  const wrap=make('label',label),input=make(tag);
  Object.assign(input,options);
  wrap.append(input);form.append(wrap);
  return input;
 }
 function choose(form,label,options,selected=''){
  const input=field(form,label,'select');
  for(const [value,title] of options){const option=make('option',title);option.value=value;input.append(option);}
  if(selected)input.value=selected;
  return input;
 }
 function confirmLabel(kind){
  const labels={
   translate:['هل توافق على إرسال النص إلى OpenRouter للترجمة عبر نموذج مجاني فقط؟','Send this text to OpenRouter for free-model translation only?'],
   vision:['هل توافق على إرسال الصورة وسؤالك إلى نموذج رؤية مجاني عبر OpenRouter؟','Send this image and question to a free vision model through OpenRouter?'],
   search:['هل توافق على إرسال عبارة البحث إلى المصادر العامة؟','Send this query to public sources?'],
   research:['هل توافق على إرسال الموضوع إلى ويكيبيديا وCrossref وOpen Library؟','Send the topic to Wikipedia, Crossref, and Open Library?'],
   games:['هل توافق على إرسال معرّف اللعبة لجلب متطلباتها المنشورة من Steam؟','Send the game ID to Steam to retrieve published requirements?']
  };
  return confirm(say(...labels[kind]));
 }
 async function remote(op,text,extra={}){
  const response=await fetch('/api/nexus?kind=intelligence-tool',{method:'POST',headers:{'Content-Type':'application/json'},
    signal:AbortSignal.timeout(20000),body:JSON.stringify({op,text,consent:true,lang:say('ar','en'),...extra})});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'unavailable');
  return data;
 }
 function task(form,output,ctx,work,label=say('نفّذ','Run')){
  const submit=make('button',label);submit.type='submit';form.append(submit);
  form.onsubmit=async event=>{
   event.preventDefault();if(submit.disabled)return;
   submit.disabled=true;output.textContent=say('جارٍ التنفيذ…','Working…');
   try{await work();}
   catch(error){
    output.textContent=error.message==='cancelled'?say('أُلغي الطلب.','Request cancelled.'):
     error.message==='free_tool_unavailable'?say('لا يتوفر نموذج مجاني متوافق الآن.','A compatible free model is unavailable right now.'):
     ['free_tool_quota','rate_limit'].includes(error.message)?say('بلغت الخدمة حد الاستخدام الحالي.','The current service quota was reached.'):
     say('تعذّر إتمام الطلب. تحقق من المدخلات أو توفر المصدر.','Could not complete the request. Check the inputs or source availability.');
   }finally{submit.disabled=false;ctx.chat.scrollTop=ctx.chat.scrollHeight;}
  };
 }
 function resultFile(target,result){
  const notice=make('span');
  notice.setAttribute('role','status');
  target.append(button(say('تنزيل','Download'),()=>saveLocal(result.blob,result.name)),
    button(say('احفظ في SB SPACE','Save to SB SPACE'),()=>saveToSpace(result.blob,result.name,notice,result.draft)),notice);
 }
 function resultSources(output,data,expanded){
  const items=Array.isArray(data.items)?data.items:[];
  if(!items.length){
   output.textContent=say('لم يُرجع المصدر نتائج موثقة لهذا الطلب.','The source returned no verified results for this query.');
   return;
  }
  const sourceLink=item=>{
   let url;try{url=new URL(item.url);}catch{return null;}
   if(url.protocol!=='https:')return null;
   const li=make('li'),anchor=make('a',String(item.title).slice(0,210));
   anchor.href=url.href;anchor.target='_blank';anchor.rel='noopener noreferrer';
   li.append(anchor);
   const detail=[item.date,item.excerpt||item.detail].filter(Boolean).join(' · ');
   if(detail)li.append(make('p',detail));
   return li;
  };
  const report=make('div');
  output.replaceChildren(make('p',say('جُلبت النتائج عند ','Results fetched at ')+new Date(data.checkedAt).toLocaleString(say('ar-SA','en-GB'))),report);
  if(!expanded){
   const list=make('ol');
   for(const item of items.slice(0,6)){const row=sourceLink(item);if(row)list.append(row);}
   const heading=data.resultType==='reference'?
    say('نتائج مرجعية من ويكيبيديا وتواريخ تحديث صفحاتها','Wikipedia reference results and page update dates'):
    say('عناوين حديثة من فهرس الأخبار العام','Recent headlines from the public news index');
   report.append(make('h4',heading),list);
   return;
  }
  const {buckets,shared}=compareResearch(items);
  report.append(make('h4',say('مقارنة ما أتاحته المصادر','Comparison of available source records')));
  const roles={Wikipedia:say('تعريف ومقدمة عامة','Definitions and background'),Crossref:say('سجلات أبحاث ومعرّفات DOI','Research records and DOI identifiers'),'Open Library':say('سجلات وطبعات كتب','Book and edition records')};
  for(const {source,items:group} of buckets){
   const list=make('ul');
   for(const item of group.slice(0,4)){const row=sourceLink(item);if(row)list.append(row);}
   report.append(make('h4',source+' · '+(roles[source]||'')+' · '+group.length),list);
  }
  if(shared.length)report.append(make('p',say('مصطلحات مشتركة في العناوين: ','Terms shared across titles: ')+shared.join(' · ')));
  const unavailable=(data.sources||[]).filter(source=>!source.ok).map(source=>source.name);
  if(unavailable.length)report.append(make('p',say('مصادر تعذّر الوصول إليها: ','Sources unavailable: ')+unavailable.join(' · ')));
  report.append(make('p',say('المقارنة مبنية على الفهارس والمقتطفات المتاحة؛ تشابه العناوين لا يثبت اتفاق النتائج.','The comparison uses index records and available excerpts. Shared titles or terms do not establish agreement.')));
 }
 function open(kind,ctx,intent={}){
  if(kind==='library'){openSpace();return true;}
  if(kind==='projects'){openProjects();return true;}
  if(kind==='reminders'){openReminders(intent.text);return true;}
  if(!Object.hasOwn(toolLabels,kind))return false;
  const {box,output}=boxFor(ctx,say(...toolLabels[kind]));
  const form=make('form');box.prepend(form);
  const controls={make,button,say};
  if(kind==='learn'){
   form.remove();output.remove();
   teacherCard(box,controls,intent.text);return true;
  }
  if(kind==='health'){
   box.insertBefore(make('p',say('يفحص إمكانات المتصفح ويقيس زمن الاتصال بالموقع. لا يمكن للمتصفح قراءة درجات الحرارة أو بيانات النظام المحمية.','Checks browser capabilities and latency to the site. The browser cannot read temperatures or protected OS data.')),form);
   task(form,output,ctx,async()=>{
    const report=await runHealth();
    if(!report)throw Error('check');
    output.replaceChildren(make('pre',report));
   },say('أوافق، ابدأ الفحص','Run browser check'));
   return true;
  }
  if(kind==='translate'){
   const source=field(form,say('النص','Source text'),'textarea',{required:true,maxLength:1500,value:intent.text||''});
   const language=choose(form,say('ترجم إلى','Translate to'),[['',say('اختر اللغة المطلوبة','Choose a target language')],...languagePairs.map(([code,ar,en])=>[code,say(ar,en)])],intent.target);
   language.required=true;
   task(form,output,ctx,async()=>{
    if(!confirmLabel(kind))throw Error('cancelled');
    output.replaceChildren(make('p',(await remote(kind,source.value.trim(),{target:language.value})).answer));
   },say('ترجم النص','Translate text'));
   return true;
  }
  if(kind==='search'||kind==='research'){
   const query=field(form,say('موضوع البحث','Search topic'),'input',{required:true,maxLength:120,value:(intent.text||'').slice(0,120)});
   task(form,output,ctx,async()=>{
    if(!confirmLabel(kind))throw Error('cancelled');
    resultSources(output,await remote(kind,query.value.trim()),kind==='research');
   },say('ابحث الآن','Search now'));
   return true;
  }
  if(kind==='vision'){
   const attached=ctx.attachment();
   const picked=field(form,say('صورة بديلة (اختياري)','Replacement image (optional)'),'input',{type:'file',accept:'image/png,image/jpeg,image/webp'});
   const question=field(form,say('ما سؤالك عن الصورة؟','Question about the image'),'textarea',{required:true,maxLength:1500,value:intent.text||say('صف ما يظهر في الصورة.','Describe what is visible in the image.')});
   task(form,output,ctx,async()=>{
    const file=picked.files[0]??attached??lastImage.get(ctx.chat);
    if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)){
     output.textContent=say('أرفق صورة PNG أو JPEG أو WebP أولًا.','Attach a PNG, JPEG, or WebP image first.');
     return;
    }
    if(file.size>20*1024*1024)throw Error('file');
    if(!confirmLabel(kind))throw Error('cancelled');
    const {blob}=await convertImage(file,{type:'image/jpeg',max:1024,quality:.86});
    const bytes=new Uint8Array(await blob.arrayBuffer());
    let binary='';
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    const {answer}=await remote(kind,question.value.trim(),{attachmentConsent:true,attachment:{mime:'image/jpeg',data:btoa(binary)}});
    lastImage.set(ctx.chat,file);
    output.replaceChildren(make('p',answer));
   },say('حلّل الصورة','Analyze image'));
   return true;
  }
  if(kind==='pdf'){
   const files=field(form,say('ملفات PDF','PDF files'),'input',{type:'file',multiple:true,accept:'.pdf,application/pdf'});
   const range=field(form,say('الصفحات المطلوبة (فارغ للدمج)','Pages to extract (leave blank to merge)'),'input',{placeholder:'1-3,5',maxLength:120,
     value:intent.text?.match(/\b\d+(?:-\d+)?(?:,\d+(?:-\d+)?)*/)?.[0]||''});
   task(form,output,ctx,async()=>{
    const selected=[...files.files],fallback=ctx.attachment();
    if(!selected.length&&fallback?.type==='application/pdf')selected.push(fallback);
    const result=await processPDF(selected,range.value.trim()||null);
    output.replaceChildren(make('p',say('اكتمل محليًا. عدد الصفحات: ','Processed locally. Pages: ')+result.count));
    resultFile(output,result);
   },say('عالج PDF','Process PDF'));
   return true;
  }
  if(kind==='convert'){
   const file=field(form,say('الصورة','Image'),'input',{type:'file',accept:'image/png,image/jpeg,image/webp'});
   const type=choose(form,say('الصيغة','Format'),[['image/jpeg','JPEG'],['image/png','PNG'],['image/webp','WebP']],
    /webp/i.test(intent.text)?'image/webp':/png/i.test(intent.text)?'image/png':'image/jpeg');
   const width=field(form,say('الحد الأقصى للطول بالبكسل','Maximum edge in pixels'),'input',{type:'number',min:1,max:6000,value:1600,required:true});
   const quality=field(form,say('جودة JPEG وWebP (٪)','JPEG and WebP quality (%)'),'input',{type:'number',min:10,max:100,value:82,required:true});
   task(form,output,ctx,async()=>{
    const original=file.files[0]??ctx.attachment();
    const result=await convertImage(original,{type:type.value,quality:Number(quality.value)/100,max:Number(width.value)});
    output.replaceChildren(make('p',result.width+' × '+result.height+' · '+(original.size/1024).toFixed(1)+' KB → '+(result.blob.size/1024).toFixed(1)+' KB'));
    resultFile(output,result);
   },say('حوّل الصورة','Convert image'));
   return true;
  }
  if(kind==='documents'){
   const source=field(form,say('استيراد نص أو TSV (اختياري)','Import text or TSV (optional)'),'input',{type:'file',accept:'.txt,.tsv,text/plain,text/tab-separated-values'});
   const format=choose(form,say('صيغة الملف','Output format'),[['docx','Word (.docx)'],['xlsx','Excel (.xlsx)'],['pptx','PowerPoint (.pptx)'],['txt',say('نص خالص','Plain text')]],/spreadsheet|جدول/iu.test(intent.text)?'xlsx':/presentation|عرض/iu.test(intent.text)?'pptx':'docx');
   const text=field(form,say('محتوى المستند','Document content'),'textarea',{maxLength:22000,required:true,value:intent.draft?.text||''});
   if(intent.draft?.format)format.value=intent.draft.format;
   form.prepend(make('p',say('هذا محرر نصي: افصل أعمدة Excel بعلامات تبويب، وشرائح PowerPoint بسطر --- .','Text editor: use tab-separated Excel columns and a line containing --- between PowerPoint slides.')));
   source.onchange=async()=>{
    const file=source.files[0];
    if(!file)return;
    if(file.size>88000){output.textContent=say('ملف النص كبير جدًا.','The text file is too large.');return;}
    text.value=(await file.text()).slice(0,22000);
   };
   task(form,output,ctx,async()=>{
    const bytes=format.value==='txt'?text.value:officeFile(format.value,text.value);
    const blob=new Blob([bytes],{type:format.value==='txt'?'text/plain':'application/octet-stream'});
    output.textContent=say('المستند جاهز.','Document ready.');
    resultFile(output,{blob,name:'sb-document.'+format.value,draft:{text:text.value,format:format.value}});
   },say('أنشئ الملف','Create file'));
   return true;
  }
  if(kind==='screen'){
   task(form,output,ctx,async()=>{
    if(!navigator.mediaDevices?.getDisplayMedia){output.textContent=say('التقاط الشاشة غير مدعوم في هذا المتصفح.','Screen capture is unsupported in this browser.');return;}
    if(!confirm(say('اختر نافذة لالتقاط صورة محلية واحدة؟','Choose a window for one local screenshot?')))throw Error('cancelled');
    const screen=await navigator.mediaDevices.getDisplayMedia({video:true,audio:false});
    try{
     const video=document.createElement('video');
     video.muted=true;
     video.srcObject=screen;
     await video.play();
     if(!video.videoWidth||!video.videoHeight)throw Error('capture');
     const canvas=document.createElement('canvas');
     canvas.width=video.videoWidth;canvas.height=video.videoHeight;
     canvas.getContext('2d').drawImage(video,0,0);
     const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
     video.srcObject=null;
     if(!blob)throw Error('capture');
     output.textContent=say('أُنشئت لقطة محلية للشاشة.','Created local screen capture.');
     resultFile(output,{blob,name:'sb-screen.png'});
    }finally{screen.getTracks().forEach(track=>track.stop());}
   },say('اختر الشاشة','Choose screen'));
   return true;
  }
  if(kind==='diagnosis'){
   const code=field(form,say('رمز الخطأ أو نص الرسالة','Error code or message'),'input',{required:true,maxLength:280,value:intent.text||''});
   task(form,output,ctx,async()=>{
    output.replaceChildren(make('pre',identify(code.value).length?diagnosis(code.value,say(false,true)):
      say('الرمز غير معروف في دليل التشخيص. أدخل الرمز الكامل أو راجع سجل العطل.','The code is not in the diagnostic guide. Enter the full code or inspect the crash log.')));
   },say('شخّص الرمز','Diagnose code'));
   return true;
  }
  if(kind==='upgrade'){
   const current=field(form,say('الذاكرة الحالية GB','Current RAM GB'),'input',{type:'number',min:1,max:2048,required:true});
   const proposed=field(form,say('الذاكرة بعد الترقية GB','RAM after upgrade GB'),'input',{type:'number',min:1,max:2048,required:true});
   const workload=field(form,say('استهلاك الذاكرة المقاس أثناء العمل GB','Measured workload memory GB'),'input',{type:'number',min:1,max:2048,step:.1,required:true});
   task(form,output,ctx,async()=>{
    const old=Number(current.value)-Number(workload.value),next=Number(proposed.value)-Number(workload.value);
    output.replaceChildren(make('p',say('الهامش الحالي: ','Current headroom: ')+old.toFixed(1)+' GB · '+say('بعد الترقية: ','After upgrade: ')+next.toFixed(1)+' GB'),
      make('p',old<0&&next>=0?say('السعة الإضافية تغطي الاستهلاك الذي أدخلته.','The upgrade covers the reported measured usage.'):say('قارن الهامش مع ذروة الاستخدام.','Compare this headroom with peak usage.')),
      make('p',say('هذا حساب سعة من الأرقام المدخلة. تحقّق من جيل الذاكرة والسعة المدعومة في دليل اللوحة الأم.','This calculation uses your numbers. Check memory generation and supported capacity in the motherboard manual.')));
   },say('قارن السعة','Compare RAM capacity'));
   return true;
  }
  const game=field(form,say('رابط Steam أو معرّف اللعبة','Steam link or game App ID'),'input',{required:true,maxLength:180,value:intent.text?.match(/https:\/\/store\.steampowered\.com\/app\/\d+|^\d+$/)?.[0]||''});
  const pc=field(form,say('المعالج والبطاقة والذاكرة ودقة الشاشة (اختياري)','CPU, GPU, RAM and target resolution (optional)'),'textarea',{maxLength:500});
  const ram=field(form,say('الذاكرة المركّبة GB (اختياري)','Installed RAM in GB (optional)'),'input',{type:'number',min:1,max:2048});
  const includeBrowser=field(form,say('أوافق على إضافة تقرير فحص المتصفح','Include my browser check'), 'input',{type:'checkbox'});
  task(form,output,ctx,async()=>{
   const app=game.value.trim().match(/^(?:https:\/\/store\.steampowered\.com\/app\/)?([1-9]\d{0,9})(?:\/[^\s]*)?$/)?.[1];
   if(!app)throw Error('app');
   if(!confirmLabel('games'))throw Error('cancelled');
   const response=await fetch('/api/nexus?kind=game-requirements&q='+encodeURIComponent(app),{signal:AbortSignal.timeout(8500)});
   const data=await response.json();
   if(!response.ok||!(data.minimum||data.recommended))throw Error('source');
   const browserReport=includeBrowser.checked?await runHealth():null;
   const text=make('pre',say('الحد الأدنى المنشور','Published minimum')+'\n'+(data.minimum||'—')+'\n\n'+say('الموصى به','Recommended')+'\n'+(data.recommended||'—'));
   const notes=[];
   if(pc.value.trim())notes.push(say('المواصفات التي ذكرتها: ','Your reported specs: ')+pc.value.trim());
   const minimum=Number(data.minimum?.match(/(?:memory|ram)\s*:\s*(\d+)\s*gb/i)?.[1]);
   if(ram.value&&minimum)notes.push(Number(ram.value)<minimum?say('الذاكرة المذكورة أدنى من الحد المنشور.','Reported RAM is below the listed minimum.'):
    say('الذاكرة المذكورة تبلغ الحد الأدنى؛ لم يتم قياس توافق المعالج والبطاقة.','Reported RAM reaches the listed minimum. CPU and GPU compatibility were not benchmarked.'));
   notes.push(say('ابدأ بالإعدادات المتوسطة إن كانت مواصفاتك قريبة من الموصى به. إذا ظهر تقطّع، خفّض الظلال والمؤثرات ثم اختبر المشهد نفسه. لا يمكن توقع FPS أو قراءة حرارة الجهاز من هذا التقرير.',
    'Start at Medium if your specs are close to recommended. If frame times spike, lower shadows and effects and retest the same scene. This report cannot predict FPS or read temperatures.'));
   const source=make('a',say('افتح صفحة المتطلبات الرسمية على Steam','Open the official requirements on Steam'));
   source.href='https://store.steampowered.com/app/'+app+'/';source.target='_blank';source.rel='noopener noreferrer';
   output.replaceChildren(text,...notes.map(x=>make('p',x)),source);
   if(browserReport)output.append(make('pre',browserReport));
  },say('حلّل المتطلبات','Analyze requirements'));
  return true;
 }
 function route(question,ctx,{echo=false,check=false}={}){
  const file=ctx.attachment();
  const imageFollowUp=(file?isChatImage(file):lastImage.has(ctx.chat))&&
    /^(?:ما (?:لون|عدد|نوع)|كم (?:عدد|عنصر)|هل يظهر|what (?:colou?r|shape|type)|how many|is there)\s+/iu.test(question.trim());
  const explicit=toolIntent(question);
  const createOrEdit=/^(?:(?:يا )?(?:لينا|ماجد|Lina|Majed)[،,:!]?\s+)?(?:please\s+)?(?:ارسم(?:ي)?|صم[ّ]?م(?:ي)?|أنش[ئىي]|انش[ئىي]|عد[ّ]?ل(?:ي)?|غي[ّ]?ر(?:ي)?|generate|draw|design|create|edit|change)(?=\s|$)/iu.test(question.trim());
  const intent=explicit??(!createOrEdit&&(isChatImage(file)||imageFollowUp)?{kind:'vision',text:question}:null);
  if(check)return Boolean(intent);
  if(intent&&echo)ctx.append('user',question);
  return intent?open(intent.kind,ctx,intent):false;
 }
 return {open,route,reset:ctx=>lastImage.delete(ctx.chat)};
}
