import {listLocalFiles,removeLocalFile,storeLocalFile,saveLocal,libraryLimits,favoriteLocalFile} from './intelligence-files.js';

const projectKey='sb-intelligence-projects-v1';
const fileTypes='.pdf,.jpg,.jpeg,.png,.webp,.txt,.tsv,.docx,.xlsx,.pptx';
const imageMimes={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp'};
const kindOf=name=>{
 const ext=name.toLowerCase().split('.').at(-1);
 return imageMimes[ext]?'image':['xlsx','tsv'].includes(ext)?'sheet':ext==='pptx'?'slides':'document';
};
function readProjects(){
 try{const list=JSON.parse(localStorage.getItem(projectKey)||'[]');return Array.isArray(list)?list.filter(x=>typeof x.id==='string'&&Array.isArray(x.tasks)&&Array.isArray(x.links)):[];}
 catch{return [];}
}
export async function storeSpaceBlob(blob,name,notice,say,draft){
 if(!confirm(say('احفظ نسخة محلية في SB SPACE على هذا المتصفح؟','Save a local copy in SB SPACE on this browser?')))return;
 try{
  await storeLocalFile(new File([blob],name,{type:blob.type}),draft);
  notice.textContent=say('حُفظت النسخة محليًا.','Saved on this browser.');
 }catch{notice.textContent=say('تعذّر الحفظ المحلي. تحقق من نوع الملف والمساحة المتاحة.','Could not save locally. Check the file type and available storage.');}
}

export function mountSpace({say,opening,body,panel,conversationList,openConversation,deleteConversation,saveConversation,saveProjectReminder,openDraft,updateConversation,storageKeys,localFile,openProjectPage}){
 const el=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n;};
 const button=(text,run)=>{const b=el('button',text);b.type='button';b.onclick=run;return b;};
 const input=(parent,label,tag='input')=>{const wrap=el('label',label),n=el(tag);wrap.append(n);parent.append(wrap);return n;};
 let previews=[],epoch=0,previewController;
 const thumbnailUrls=new Set();
 const fileKinds=['image','document','sheet','slides'];
 const labels={all:['الكل','All'],chat:['المحادثات','Chats'],image:['الصور','Images'],document:['المستندات','Documents'],sheet:['الجداول','Sheets'],slides:['العروض','Slides'],project:['المشاريع','Projects']};
 const nameOf=kind=>say(...labels[kind]);
 function clearPreviews(){previewController?.abort();for(const url of previews)URL.revokeObjectURL(url);previews=[];}
 function clearThumbnails(){for(const url of thumbnailUrls)URL.revokeObjectURL(url);thumbnailUrls.clear();}
 panel.addEventListener('close',()=>{epoch++;clearPreviews();clearThumbnails();});
 const size=bytes=>new Intl.NumberFormat(say('ar-SA','en'),{maximumFractionDigits:1}).format(bytes/(bytes>=1048576?1048576:1024))+' '+(bytes>=1048576?'MB':'KB');
 const symbol=(name)=>{
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const use=document.createElementNS(svg.namespaceURI,'use');
  svg.setAttribute('aria-hidden','true');use.setAttribute('href','#i-'+name);svg.append(use);return svg;
 };
 const icons={chat:'message',image:'sbi-image',document:'sbi-file',sheet:'grid-menu',slides:'film',project:'sbi-folder'};
 function close(){epoch++;clearPreviews();clearThumbnails();body.replaceChildren();}

 function persist(list,notice){
  try{localStorage.setItem(projectKey,JSON.stringify(list));return true;}
  catch{notice.textContent=say('تعذّر حفظ المشروع في هذا المتصفح.','Could not save the project on this browser.');return false;}
 }
 function imagePreview(file){
  const type=imageMimes[file.name.toLowerCase().split('.').at(-1)];
  if(!type)return null;
  const img=el('img');img.alt=file.name;
  img.src=URL.createObjectURL(file.blob.slice(0,file.blob.size,type));
  previews.push(img.src);return img;
 }
 async function open(scope='space',category='all'){
  const version=++epoch;
  clearPreviews();
  clearThumbnails();
  const full=scope==='space', chats=scope==='conversations', favorites=scope==='favorites';
  const categories=full||favorites?Object.keys(labels):chats?['chat']:['all',...fileKinds];
  const title=scope==='conversations'?nameOf('chat'):scope==='favorites'?say('المفضلة','Favorites'):scope==='files'?say('الملفات','Files'):'SB SPACE';
  opening(scope,title);
  const intro=el('div');intro.className='sbi-library-head';
  if(full)intro.append(el('h1','SB SPACE'));
  if(full)intro.append(button(say('إنشاء مشروع +','Create project +'),()=>project()));
  if(scope==='conversations')intro.append(button(say('احفظ المحادثة الحالية','Save current chat'),async()=>{if(saveConversation(notice))await refresh();}));
  body.append(intro);
  const controls=el('div');controls.className='sbi-space-filters';
  const find=input(controls,say('بحث','Search'));
  find.type='search';find.dir='auto';find.placeholder=say('ابحث بالاسم أو نص المحادثة…','Search titles or chat messages…');
  const sort=input(controls,say('الفرز','Sort'),'select');
  for(const [key,ar,en] of [['new','الأحدث','Newest'],['old','الأقدم','Oldest'],['name','حسب الاسم','Name']]){
   const option=el('option',say(ar,en));option.value=key;sort.append(option);
  }
  if(full||scope==='files'){
   const add=el('input');add.type='file';add.accept=fileTypes;add.hidden=true;
   controls.append(button(say('استورد ملفًا','Import a local file'),()=>add.click()),add);
   add.onchange=async()=>{if(add.files[0])await storeSpaceBlob(add.files[0],add.files[0].name,notice,say);add.value='';await refresh();};
  }
  body.append(controls);
  let selected=categories.includes(category)?category:categories[0];
  const tabs=el('div');tabs.className='sbi-library-tabs';
  if(categories.length>1)body.append(tabs);
  if(full){
   const cards=el('div');cards.className='sbi-library-cards';
   for(const kind of ['document','image','project']){
    const card=button(nameOf(kind),()=>setCategory(kind));card.prepend(symbol(icons[kind]));cards.append(card);
   }
   body.append(cards);
  }
  const resultsHeading=el('h2');resultsHeading.className='sbi-library-results-title';
  const list=el('div');list.className='sbi-space-items';
  const preview=el('section');preview.className='sbi-space-preview';preview.tabIndex=-1;
  const notice=el('p');notice.setAttribute('role','status');
  const storage=el('section');storage.className='sbi-library-storage';
  body.append(notice,resultsHeading,list,preview);
  if(full)body.append(storage);
  let rows=[];
  function resetPreview(){preview.replaceChildren();clearPreviews();}
  function setCategory(kind){selected=kind;resetPreview();render();}
  async function showPreview(record){
   resetPreview();
   const heading=el('h3',record.title);
   preview.append(heading,button(say('إغلاق المعاينة','Close preview'),resetPreview));
   preview.focus();
   if(record.kind==='chat'){
    const turns=el('ol');
    for(const turn of record.raw.turns)turns.append(el('li',(turn.role==='user'?say('أنت · ','You · '):'')+turn.text));
    preview.append(turns);return;
   }
   const thumbnail=imagePreview(record.raw);
   if(thumbnail){preview.append(thumbnail);return;}
   const text=el('pre');
   if(record.raw.draft||/\.(?:txt|tsv)$/i.test(record.title)){
    preview.append(text);
    text.textContent=record.raw.draft?.text??await record.raw.blob.slice(0,12000).text().catch(()=>say('تعذّرت قراءة النص.','Could not read the text.'));
    return;
   }
   if(/\.pdf$/i.test(record.title)){
    const status=el('p',say('جارٍ تجهيز الصفحات الأولى…','Preparing the first pages…'));
    preview.append(status);
    const controller=new AbortController();
    previewController=controller;
    try{
     const {scannedPdfImage}=await import('./omni-pdf.js');
     const {attachment,count,total}=await scannedPdfImage(record.raw.blob,controller.signal);
     if(controller.signal.aborted)return;
     const file=new Blob([Uint8Array.from(atob(attachment.data),char=>char.charCodeAt(0))],{type:'image/jpeg'});
     const img=imagePreview({name:record.title+'.jpg',blob:file});
     img.alt=say('معاينة PDF','PDF preview');
     status.textContent=say('الصفحات المعروضة: ','Pages shown: ')+count+' / '+total;
     preview.append(img);
    }catch{if(!controller.signal.aborted)status.textContent=say('تعذّرت معاينة PDF. نزّل الملف لفتحه.','Could not preview this PDF. Download it to open the file.');}
    return;
   }
   if(/\.(docx|xlsx|pptx)$/i.test(record.title)){
    preview.append(text);
    text.textContent=say('جارٍ قراءة المحتوى…','Reading document contents…');
    try{const {previewOffice}=await import('./intelligence-processing.mjs');text.textContent=await previewOffice(record.raw.blob,record.title)||say('لا يوجد نص للمعاينة.','There is no text to preview.');}
    catch{text.textContent=say('تعذّرت قراءة المعاينة. نزّل الملف لفتحه في تطبيقه.','Preview could not be read. Download the file to open it in its app.');}
    return;
   }
   preview.append(el('p',size(record.raw.blob.size)));
  }
  function render(){
   if(version!==epoch||!panel.open)return;
   const query=find.value.trim().toLocaleLowerCase();
   const shown=rows.filter(x=>(selected==='all'||x.kind===selected)&&
    (x.title.toLocaleLowerCase().includes(query)||(x.kind==='chat'&&x.raw.turns.some(t=>t.text.toLocaleLowerCase().includes(query)))));
   shown.sort(sort.value==='name'?(a,b)=>a.title.localeCompare(b.title):sort.value==='old'?(a,b)=>a.date-b.date:(a,b)=>b.date-a.date);
   tabs.replaceChildren(...categories.map(kind=>{
    const tab=button(nameOf(kind),()=>setCategory(kind));tab.setAttribute('aria-pressed',String(kind===selected));return tab;
   }));
   resultsHeading.textContent=full&&selected==='all'&&!query?say('الأعمال الأخيرة','Recent work'):selected==='all'?title:nameOf(selected);
   clearThumbnails();
   list.replaceChildren();
   for(const item of shown){
    const row=el('article'),identity=el('div'),actions=el('div');
    identity.className='sbi-library-item';actions.className='sbi-library-actions';
    const title=el('strong',item.title);title.dir='auto';
    let icon=symbol(icons[item.kind]);
    if(full&&item.kind==='image'){
     const thumbnail=button('',()=>showPreview(item));
     thumbnail.className='sbi-library-thumbnail';
     thumbnail.setAttribute('aria-label',say('معاينة الصورة','Preview image')+' · '+item.title);
     const img=el('img');img.alt='';img.loading='lazy';img.decoding='async';
     const ext=item.title.toLowerCase().split('.').at(-1);
     const url=URL.createObjectURL(item.raw.blob.slice(0,item.raw.blob.size,imageMimes[ext]));
     thumbnailUrls.add(url);
     img.onerror=()=>{URL.revokeObjectURL(url);thumbnailUrls.delete(url);thumbnail.replaceChildren(symbol('sbi-image'));};
     img.src=url;
     thumbnail.append(img);icon=thumbnail;
    }
    identity.append(icon,title,el('small',[nameOf(item.kind),item.kind==='chat'?(item.raw.persona==='lina'?say('لينا','Lina'):say('ماجد','Majed')):fileKinds.includes(item.kind)?size(item.raw.blob.size):''].filter(Boolean).join(' · ')));
    row.append(identity);
    if(full){
     const menu=el('details'),summary=el('summary','⋯');
     menu.className='sbi-library-item-menu';
     summary.setAttribute('aria-label',say('خيارات العمل','Item actions')+' · '+item.title);
     menu.append(summary,actions);
     row.append(menu);
    }else row.append(actions);
    const favorite=button(item.raw.star?say('إزالة من المفضلة','Unfavorite'):say('إضافة للمفضلة','Favorite'),()=>toggleFavorite(item));
    if(item.kind==='project'){
     actions.append(button(say('افتح المشروع','Open project'),()=>full?project(item.raw.id):openProjectPage(item.raw.id)),favorite);
     list.append(row);continue;
    }
    actions.append(button(say('معاينة','Preview'),()=>showPreview(item)));
    if(item.kind==='chat'){
     actions.append(button(say('فتح','Open'),()=>openConversation(item.raw)));
     actions.append(button(say('إعادة تسمية','Rename'),()=>{
      const title=prompt(say('اسم المحادثة','Conversation name'),item.title)?.trim().slice(0,80);
      if(title)mutate(item,{title});
     }));
     actions.append(button(say('تنزيل','Download'),()=>saveLocal(new Blob([item.raw.turns.map(t=>t.role+': '+t.text).join('\n\n')],{type:'text/plain'}),'sb-chat.txt')));
    }else{
     if(item.raw.draft)actions.append(button(say('حرّر نسخة','Edit a copy'),()=>openDraft(item.raw.draft)));
     if(fileKinds.includes(item.kind)&&localFile&&scope==='files')actions.append(button(say('أرفق في المحادثة','Attach to chat'),()=>localFile(item.raw)));
     actions.append(button(say('تنزيل','Download'),()=>saveLocal(item.raw.blob,item.title)));
    }
    actions.append(favorite,button(say('حذف','Delete'),async()=>{
     if(!confirm(say('حذف هذا العنصر من التخزين المحلي؟','Delete this item from local storage?')))return;
     try{
      if(item.kind==='chat'){if(!deleteConversation(item.raw.id))throw Error('delete');}
      else await removeLocalFile(item.raw.id);
      resetPreview();await refresh();
     }catch{notice.textContent=say('تعذّر حذف العنصر.','Could not delete the item.');}
    }));
    list.append(row);
   }
   if(!shown.length)list.append(el('p',say('لا توجد عناصر مطابقة.','No matching items.')));
  }
  async function toggleFavorite(item){
   const star=!item.raw.star;
   if(item.kind==='chat'){mutate(item,{star});return;}
   try{
    if(item.kind==='project'){
     if(!persist(readProjects().map(row=>row.id===item.raw.id?{...row,star}:row),notice))return;
    }else await favoriteLocalFile(item.raw.id,star);
    await refresh();
   }catch{notice.textContent=say('تعذّر تحديث المفضلة.','Could not update favorites.');}
  }
  function mutate(item,patch){
   if(updateConversation(item.raw.id,patch))void refresh();
   else notice.textContent=say('تعذّر حفظ التغيير.','Could not save the change.');
  }
  async function refresh(){
   let files=[];
   if(!chats){
    try{files=await listLocalFiles();}catch{notice.textContent=say('تعذّر الوصول إلى مخزن الملفات في هذا المتصفح.','File storage is unavailable in this browser.');}
   }
   if(version!==epoch)return;
   rows=[
    ...files.map(raw=>({raw,title:raw.name,date:raw.created,kind:kindOf(raw.name)})),
    ...(scope==='files'?[]:conversationList().filter(raw=>scope!=='favorites'||raw.star).map(raw=>({raw,title:raw.title,date:raw.created||0,kind:'chat'}))),
    ...(full||favorites?readProjects().map(raw=>({raw,title:raw.title,date:raw.updated,kind:'project'})):[])
   ].filter(item=>!favorites||item.raw.star);
   render();
   if(!full)return;
   const bytes=files.reduce((total,file)=>total+file.blob.size,0);
   const metadata=storageKeys.reduce((total,key)=>{
    try{return total+new Blob([localStorage.getItem(key)||'']).size;}catch{return total;}
   },0);
   const budget=el('progress');budget.max=libraryLimits.bytes;budget.value=bytes;
   budget.setAttribute('aria-label',say('استخدام مساحة الملفات','File space used'));
   storage.replaceChildren(el('h2',say('التخزين المحلي','Local storage')),el('p',say('المحفوظات: ','Saved data: ')+size(bytes+metadata)),
    el('p',say('الملفات: ','Files: ')+size(bytes)+' / '+size(libraryLimits.bytes)+' · '+files.length+' / '+libraryLimits.count),budget,
    el('p',say('يُحفظ ما تختاره على هذا المتصفح فقط. مسح بيانات الموقع يحذف النسخ المحلية.','Items you choose to save stay in this browser. Clearing site data deletes local copies.')));
   const estimate=await navigator.storage?.estimate?.().catch(()=>null);
   if(version===epoch&&Number.isFinite(estimate?.quota)&&Number.isFinite(estimate?.usage)){
    storage.append(el('p',say('المتبقي للموقع حسب تقدير المتصفح: ','Estimated browser space remaining for this site: ')+size(Math.max(0,estimate.quota-estimate.usage))));
   }
  }
  find.oninput=sort.onchange=render;
  await refresh();
 }
 async function project(id){
  const version=++epoch;
  clearPreviews();
  clearThumbnails();
  const records=readProjects();
  let entry=records.find(x=>x.id===id);
  opening('space',say('مشاريع SB SPACE','SB SPACE Projects'));
  const notice=el('p');notice.setAttribute('role','status');
  body.append(button(say('جميع المشاريع','All projects'),()=>open('space','project')),notice);
  if(!entry){
   const title=input(body,say('اسم المشروع','Project name'));title.maxLength=100;
   body.append(button(say('أنشئ مشروعًا محليًا','Create local project'),()=>{
    const name=title.value.trim();
    if(!name||records.length>=24)return;
    if(!confirm(say('احفظ المشروع على هذا المتصفح؟','Save this project on this browser?')))return;
    entry={id:crypto.randomUUID(),title:name,stage:'plan',notes:'',tasks:[],links:[],updated:Date.now()};
    if(persist([...readProjects(),entry],notice))void project(entry.id);
   }));
   return;
  }
  function save(){
   entry.updated=Date.now();
   const list=readProjects();
   const index=list.findIndex(item=>item.id===entry.id);
   if(index<0){notice.textContent=say('المشروع غير موجود في التخزين المحلي.','This project no longer exists in local storage.');return false;}
   list[index]=entry;
   const ok=persist(list,notice);
   if(ok)notice.textContent=say('حُفظ المشروع.','Project saved.');
   return ok;
  }
  body.append(el('h3',entry.title));
  const stage=input(body,say('مرحلة المشروع','Project stage'),'select');
  for(const [value,ar,en] of [['plan','التخطيط','Planning'],['doing','قيد العمل','In progress'],['review','المراجعة','Review'],['done','مكتمل','Complete']]){
   const option=el('option',say(ar,en));option.value=value;stage.append(option);
  }
  stage.value=entry.stage;
  const notes=input(body,say('الملاحظات والأعمال المكتملة','Notes and completed work'),'textarea');notes.maxLength=10000;notes.value=entry.notes;
  body.append(button(say('احفظ المرحلة والملاحظات','Save stage and notes'),()=>{entry.stage=stage.value;entry.notes=notes.value;save();}));
  const taskName=input(body,say('مهمة جديدة','New task'));taskName.maxLength=160;
  const due=input(body,say('موعد المهمة (اختياري)','Task due date (optional)'));due.type='datetime-local';
  const tasks=el('ul');
  const progress=el('p');
  function showTasks(){
   tasks.replaceChildren();
   for(const task of entry.tasks){
    const row=el('li'),label=el('label',task.title),done=el('input');done.type='checkbox';done.checked=task.done;
    done.onchange=()=>{task.done=done.checked;save();showTasks();};
    label.prepend(done);
    row.append(label,button(say('حذف المهمة','Remove task'),()=>{entry.tasks=entry.tasks.filter(x=>x.id!==task.id);save();showTasks();}));
    if(Number.isFinite(task.due)){
     row.append(el('small',new Date(task.due).toLocaleString(say('ar-SA','en-GB'))));
     if(task.due>Date.now()&&!task.done)row.append(button(say('أضف تذكيرًا','Add a reminder'),()=>{
      if(!confirm(say('احفظ تذكير المهمة على هذا المتصفح؟','Save a reminder for this task on this browser?')))return;
      notice.textContent=saveProjectReminder(task.title,task.due)
       ?say('حُفظ التذكير. سيظهر أثناء فتح الموقع.','Reminder saved. It will appear while the site is open.')
       :say('تعذّر حفظ التذكير أو بلغت الحد.','Could not save the reminder or the limit was reached.');
     }));
    }
    tasks.append(row);
   }
   progress.textContent=say('الإنجاز: ','Progress: ')+entry.tasks.filter(x=>x.done).length+'/'+entry.tasks.length;
  }
  body.append(button(say('أضف مهمة','Add task'),()=>{
   const title=taskName.value.trim();if(!title||entry.tasks.length>=60)return;
   const at=due.value?new Date(due.value).getTime():null;
   entry.tasks.push({id:crypto.randomUUID(),title,done:false,due:at});if(save()){taskName.value='';due.value='';}showTasks();
  }),progress,tasks);
  showTasks();
  const files=await listLocalFiles().catch(()=>[]);
  if(version!==epoch||!panel.open)return;
  const inventory=[
   ...files.map(f=>({id:'file:'+f.id,label:f.name,file:f})),
   ...conversationList().map(c=>({id:'chat:'+c.id,label:c.title,conversation:c}))
  ];
  const link=input(body,say('اربط ملفًا أو محادثة محفوظة','Link a saved file or conversation'),'select');
  const links=el('ul');
  for(const item of inventory){const option=el('option',item.label);option.value=item.id;link.append(option);}
  function showLinks(){
   links.replaceChildren();
   for(const key of entry.links){
    const item=inventory.find(row=>row.id===key),li=el('li',item?.label||say('عنصر غير متاح','Item unavailable'));
    if(item?.conversation)li.append(button(say('افتح المحادثة','Open conversation'),()=>openConversation(item.conversation)));
    if(item?.file)li.append(button(say('تنزيل','Download'),()=>saveLocal(item.file.blob,item.file.name)));
    li.append(button(say('أزل الربط','Unlink'),()=>{entry.links=entry.links.filter(x=>x!==key);save();showLinks();}));
    links.append(li);
   }
  }
  body.append(button(say('اربط العنصر','Link item'),()=>{if(link.value&&!entry.links.includes(link.value)&&entry.links.length<60){entry.links.push(link.value);save();showLinks();}}),links,
   button(say('حذف المشروع','Delete project'),()=>{if(confirm(say('احذف سجل المشروع؟','Delete the project record?'))&&persist(readProjects().filter(x=>x.id!==entry.id),notice))void open('space','project');}));
  showLinks();
 }
 return {open,project,close};
}
