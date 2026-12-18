import {bySource,matches,valid,ranked} from './radar-model.mjs';
const trigger=/^(?:\/?(?:رادار(?: المودات)?|مودات|mods?|radar|trending mods|global mods radar))(?:\s+|$)/i;
export const isRadarQuery=q=>trigger.test(q.trim());
export function radarReply(q,feed,now=Date.now()){
 if(!isRadarQuery(q))return null;
 const ar=/[\u0600-\u06ff]/.test(q),raw=q.trim().replace(trigger,'').toLowerCase().trim();
 const latest=/^(?:latest|newest|أحدث|احدث|الأحدث)(?:\s|$)/i.test(raw);
 const growth=/^(?:growth|trending|الرائجة|نمو|الأكثر نموا|الأكثر نموًا)(?:\s|$)/i.test(raw)||/^trending mods/i.test(q);
 const query=raw.replace(/^(?:latest|newest|أحدث|احدث|الأحدث|growth|trending|الرائجة|نمو|الأكثر نموا|الأكثر نموًا)(?:\s+|$)/i,'');
 const rows=bySource((feed.items||[]).filter(x=>valid(x)&&now-(x.linkChecked||x.checked)<86400000&&x.checked<=now+60000&&
  matches(x,query)&&(!growth||x.rate!=null)),latest?'updated':'trend');
 const exact=rows.find(x=>x.name.toLowerCase()===query);
 const leaders=rows.filter((x,i)=>!i||rows[i-1].source!==x.source);
 const top=(exact?[exact]:growth?[...leaders,...rows.filter(x=>!leaders.includes(x))]:rows).slice(0,3);
 const text=!top.length?(ar?'ما عندي نتيجة مؤكدة لهذا البحث الآن.':'No verified results for this search yet.'):
 top.map(x=>[x.name+' • '+x.game+' • '+x.source,x.version||(ar?'الإصدار غير متاح':'Version unavailable'),x.updated.slice(0,10),x.rate==null?(ar?'النمو غير متاح':'Growth unavailable'):x.rate+(ar?' تحميل/ساعة':' downloads/h'),x.reviewed?(ar?'مراجعة يدوية':'Manual review'):'',ar?x.ar:x.en,ar?x.installAr:x.installEn,x.requires||'',x.downloads==null?'':'↓ '+x.downloads].filter(Boolean).join('\n')).join('\n\n');
 return {text,links:top.map(x=>({name:x.name,url:x.url})),route:{label:ar?'الرادار العالمي':'Global radar',hash:'#section=games&radar=1'}};
}
export async function askRadar(q,request=fetch,signal){
 if(!isRadarQuery(q))return null;
 try{
  const res=await request('/mods.json',{signal:signal||AbortSignal.timeout(5000),redirect:'error',credentials:'omit',cache:'no-store'});
  if(!res.ok)throw Error('offline');
  return radarReply(q,await res.json());
 }catch{return radarReply(q,{items:[]})}
}
export function connectLina(doc){
 const form=doc.getElementById('chat-form'),input=doc.getElementById('chat-input'),chat=doc.getElementById('chat');
 if(!form||!input||!chat)return;
 const add=(text,user)=>{
  const outer=doc.createElement('article'),bubble=doc.createElement('div'),p=doc.createElement('p');
  outer.className='sbi-message '+(user?'sbi-message-user':'sbi-message-assistant');
  bubble.className='sbi-bubble';p.dir='auto';p.textContent=text;bubble.append(p);outer.append(bubble);chat.append(outer);return bubble;
 };
 doc.addEventListener('submit',async e=>{
  if(e.target!==form)return;
  const q=input.value.trim();if(!isRadarQuery(q))return;
  e.preventDefault();e.stopImmediatePropagation();
  input.value='';add(q,true);const answer=add('…',false);
  const data=await askRadar(q);
  if(!answer.isConnected)return;
  answer.firstChild.textContent=data.text;
  for(const link of data.links){
   const a=doc.createElement('a');a.textContent=link.name+' ↗';a.href=link.url;a.rel='noopener noreferrer';a.target='_blank';answer.append(doc.createElement('br'),a);
  }
  chat.scrollTop=chat.scrollHeight;
 },true);
}
