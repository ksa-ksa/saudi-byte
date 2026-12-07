import {listLocalFiles,removeLocalFile,storeLocalFile,saveLocal} from './intelligence-files.js';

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

export function mountSpace({say,opening,body,panel,conversationList,openConversation,deleteConversation,saveConversation,saveProjectReminder,openDraft}){
 const el=(tag,text='')=>{const n=document.createElement(tag);n.textContent=text;return n;};
 const button=(text,run)=>{const b=el('button',text);b.type='button';b.onclick=run;return b;};
 const input=(parent,label,tag='input')=>{const wrap=el('label',label),n=el(tag);wrap.append(n);parent.append(wrap);return n;};
 let previews=[],epoch=0;
 const labels={all:['الكل','All'],chat:['المحادثات','Chats'],image:['الصور','Images'],document:['المستندات','Documents'],sheet:['الجداول','Sheets'],slides:['العروض','Slides'],project:['المشاريع','Projects']};
 const nameOf=kind=>say(...labels[kind]);
 function clearPreviews(){for(const url of previews)URL.revokeObjectURL(url);previews=[];}
 panel.addEventListener('close',()=>{epoch++;clearPreviews();});
 function size(file){return Math.ceil(file.blob.size/1024)+' KB';}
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
 async function open(category='all'){
  const version=++epoch;
  clearPreviews();
  opening('space','SB SPACE');
  body.append(el('p',say('الحفظ اختياري على هذا المتصفح. مسح بيانات الموقع يحذف النسخ المحلية؛ نزّل ما تريد الاحتفاظ به.','Saving is optional on this browser. Clearing site data removes local copies; download anything you want to keep.')));
  const controls=el('div');controls.className='sbi-space-filters';
  const find=input(controls,say('بحث','Search')),filter=input(controls,say('التصنيف','Category'),'select'),sort=input(controls,say('الفرز','Sort'),'select');
  const list=el('div');list.className='sbi-space-items';
  const preview=el('div');preview.className='sbi-space-preview';
  const notice=el('p');notice.setAttribute('role','status');
  for(const key of Object.keys(labels)){const option=el('option',nameOf(key));option.value=key;filter.append(option);}
  for(const [key,ar,en] of [['new','الأحدث','Newest'],['old','الأقدم','Oldest'],['name','حسب الاسم','Name']]){
   const option=el('option',say(ar,en));option.value=key;sort.append(option);
  }
  filter.value=category;
  const add=input(controls,say('استورد ملفًا إلى المكتبة','Import a local file'));
  add.type='file';add.accept=fileTypes;
  add.onchange=async()=>{if(add.files[0])await storeSpaceBlob(add.files[0],add.files[0].name,notice,say);await refresh();};
  controls.append(button(say('إنشاء مشروع','Create project'),()=>project()),button(say('احفظ المحادثة الحالية','Save current chat'),async()=>{
   if(saveConversation(notice))await refresh();
  }));
  body.append(controls,notice,list,preview);
  let rows=[];
  function showPreview(record){
   clearPreviews();
   preview.replaceChildren(el('h3',record.title));
   if(record.kind==='chat'){
    const turns=el('ol');for(const turn of record.raw.turns.slice(-10))turns.append(el('li',(turn.role==='user'?say('أنت: ','You: '):'')+turn.text));
    preview.append(turns);return;
   }
   const thumbnail=imagePreview(record.raw);
   if(thumbnail){preview.append(thumbnail);return;}
   if(record.raw.draft||/\.(?:txt|tsv)$/i.test(record.title)){
    const text=el('pre');
    preview.append(text);
    if(record.raw.draft)text.textContent=record.raw.draft.text;
    else void record.raw.blob.slice(0,12000).text().then(value=>{text.textContent=value;});
    return;
   }
   preview.append(el('p',size(record.raw)+' · '+say('نزّل الملف لفتحه في تطبيقه.','Download this file to open it in its application.')));
  }
  function render(){
   if(version!==epoch||!panel.open)return;
   const query=find.value.trim().toLocaleLowerCase();
   const shown=rows.filter(x=>(filter.value==='all'||x.kind===filter.value)&&x.title.toLocaleLowerCase().includes(query));
   shown.sort(sort.value==='name'?(a,b)=>a.title.localeCompare(b.title):sort.value==='old'?(a,b)=>a.date-b.date:(a,b)=>b.date-a.date);
   list.replaceChildren();
   for(const item of shown){
    const row=el('article');
    row.append(el('strong',item.title),el('small',nameOf(item.kind)));
    if(item.kind==='project'){row.append(button(say('افتح المشروع','Open project'),()=>project(item.raw.id)));list.append(row);continue;}
    row.append(button(say('معاينة','Preview'),()=>showPreview(item)));
    if(item.kind==='chat'){
     row.append(button(say('افتح المحادثة','Open conversation'),()=>openConversation(item.raw)));
     row.append(button(say('تنزيل','Download'),()=>saveLocal(new Blob([item.raw.turns.map(t=>t.role+': '+t.text).join('\n\n')],{type:'text/plain'}),'sb-chat.txt')));
    }else{
     if(item.raw.draft)row.append(button(say('حرّر نسخة','Edit a copy'),()=>openDraft(item.raw.draft)));
     row.append(button(say('تنزيل','Download'),()=>saveLocal(item.raw.blob,item.title)));
    }
    row.append(button(say('حذف','Delete'),async()=>{
     if(!confirm(say('حذف هذا العنصر من التخزين المحلي؟','Delete this item from local storage?')))return;
     try{
      if(item.kind==='chat'){if(!deleteConversation(item.raw.id))throw Error('delete');}
      else await removeLocalFile(item.raw.id);
      preview.replaceChildren();clearPreviews();await refresh();
     }catch{notice.textContent=say('تعذّر حذف العنصر.','Could not delete the item.');}
    }));
    list.append(row);
   }
   if(!shown.length)list.append(el('p',say('لا توجد عناصر مطابقة.','No matching items.')));
  }
  async function refresh(){
   let files=[];
   try{files=await listLocalFiles();}catch{notice.textContent=say('تعذّر الوصول إلى مخزن الملفات في هذا المتصفح.','File storage is unavailable in this browser.');}
   rows=[
    ...files.map(raw=>({raw,title:raw.name,date:raw.created,kind:kindOf(raw.name)})),
    ...conversationList().map(raw=>({raw,title:raw.title,date:raw.created||0,kind:'chat'})),
    ...readProjects().map(raw=>({raw,title:raw.title,date:raw.updated,kind:'project'}))
   ];
   render();
  }
  find.oninput=filter.onchange=sort.onchange=render;
  await refresh();
 }
 async function project(id){
  const version=++epoch;
  clearPreviews();
  const records=readProjects();
  let entry=records.find(x=>x.id===id);
  opening('space',say('مشاريع SB SPACE','SB SPACE Projects'));
  const notice=el('p');notice.setAttribute('role','status');
  body.append(button(say('جميع المشاريع','All projects'),()=>open('project')),notice);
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
   button(say('حذف المشروع','Delete project'),()=>{if(confirm(say('احذف سجل المشروع؟','Delete the project record?'))&&persist(readProjects().filter(x=>x.id!==entry.id),notice))void open('project');}));
  showLinks();
 }
 return {open,project};
}
