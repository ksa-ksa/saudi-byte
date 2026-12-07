export const legacyConversationKey='nexus-omni-conversations-v1';
const vaultKey=legacyConversationKey;
const jobsKey='nexus-omni-task-history-v1';

function read(key,fallback){
  try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}
  catch{return fallback;}
}
function write(key,value){
  try{
    if(value===null)localStorage.removeItem(key);
    else localStorage.setItem(key,JSON.stringify(value));
    return true;
  }catch{return false;}
}
export function cleanTurns(value,max=40){
  if(!Array.isArray(value))return [];
  return value.filter(turn=>['user','assistant'].includes(turn?.role)&&typeof turn.text==='string')
    .slice(-max).map(turn=>({role:turn.role,text:turn.text.slice(0,1500)}));
}

export function conversationArchive({get,node,current,restore,isPrivate,enabled}){
  const list=get('archive-results'), field=get('archive-search'), title=get('archive-title');
  const status=get('archive-status');
  let loadedId='';
  function rows(){
    const entries=read(vaultKey,[]);
    return Array.isArray(entries)?entries.filter(entry=>typeof entry?.id==='string'&&typeof entry.title==='string'&&Array.isArray(entry.turns)).slice(0,12):[];
  }
  function paint(){
    list.replaceChildren();
    get('archive-save').disabled=isPrivate();
    get('archive-new').disabled=isPrivate();
    if(isPrivate())return;
    const query=field.value.trim().toLocaleLowerCase();
    for(const record of rows()){
      if(query&&![record.title,...cleanTurns(record.turns).map(turn=>turn.text)].some(value=>value.toLocaleLowerCase().includes(query)))continue;
      const row=node('li');
      const open=node('button',record.title),del=node('button','احذف');
      open.type=del.type='button';
      open.onclick=()=>{
        if(isPrivate()||!enabled())return;
        loadedId=record.id;
        title.value=record.title;
        restore(cleanTurns(record.turns));
        status.textContent='فُتحت المحادثة محليًا. احفظ التعديلات لتحديثها.';
      };
      del.onclick=()=>{
        if(isPrivate()||!confirm('حذف هذه المحادثة المحفوظة؟'))return;
        if(write(vaultKey,rows().filter(item=>item.id!==record.id))){
          if(loadedId===record.id){loadedId='';title.value='';}
          status.textContent='حُذفت النسخة المحفوظة. يُمسح النص المفتوح من زر مسح المحادثة.';
          paint();
        }else status.textContent='تعذّر حذف المحادثة.';
      };
      row.append(open,del);
      list.append(row);
    }
  }
  field.addEventListener('input',paint);
  get('archive-new').onclick=()=>{
    if(isPrivate()||!enabled()||!confirm('ابدأ محادثة جديدة؟ احفظ الحالية أولًا إذا أردت الاحتفاظ بها.'))return;
    loadedId='';title.value='';restore([]);
    status.textContent='محادثة جديدة.';
  };
  get('archive-save').onclick=()=>{
    if(isPrivate()||!enabled())return;
    const turns=cleanTurns(current());
    if(!turns.length){status.textContent='لا توجد رسائل للحفظ.';return;}
    const id=loadedId||crypto.randomUUID();
    const name=(title.value.trim()||turns.find(turn=>turn.role==='user')?.text||'محادثة لينا').slice(0,80);
    if(write(vaultKey,[{id,title:name,turns},...rows().filter(item=>item.id!==id)].slice(0,12))){
      loadedId=id;title.value=name;status.textContent='تم الحفظ في هذا المتصفح.';
      paint();
    }else status.textContent='تعذّر الحفظ في هذا المتصفح.';
  };
  get('archive-erase').onclick=()=>{
    if(isPrivate()||!confirm('مسح كل المحادثات المؤرشفة من هذا المتصفح؟'))return;
    if(write(vaultKey,null)){status.textContent='مُسح الأرشيف المحلي.';loadedId='';title.value='';field.value='';paint();}
  };
  paint();
  return {paint,resetSelection(){loadedId='';title.value='';field.value='';paint();}};
}

export function taskHistory({get,node,states,privateMode}){
  const opt=get('task-history-enabled'), list=get('task-history-list');
  const start=read(jobsKey,null);
  opt.checked=Array.isArray(start);
  function paint(){
    list.replaceChildren();
    if(!opt.checked)return;
    const rows=read(jobsKey,[]);
    if(!Array.isArray(rows))return;
    for(const entry of rows.slice(0,25)){
      if(!entry||!Object.hasOwn(states,entry.state)||typeof entry.title!=='string'||!Number.isFinite(entry.time))continue;
      list.append(node('li',entry.title.slice(0,100)+' · '+states[entry.state]+' · '+new Date(entry.time).toLocaleString(document.documentElement.lang)));
    }
  }
  opt.onchange=()=>{
    if(opt.checked){if(!write(jobsKey,[]))opt.checked=false;}
    else write(jobsKey,null);
    paint();
  };
  get('task-history-clear').onclick=()=>{if(opt.checked&&confirm('امسح سجل المهام المحلي؟')){write(jobsKey,[]);paint();}};
  paint();
  return (title,state)=>{
    if(!opt.checked||privateMode()||!['done','failed','stopped'].includes(state))return;
    const rows=read(jobsKey,[]);
    if(write(jobsKey,[{title,state,time:Date.now()},...(Array.isArray(rows)?rows:[])].slice(0,25)))paint();
  };
}
