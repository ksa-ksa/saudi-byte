import {selectedGameProfiles} from './health-lab.mjs';
import {programs,extraPrograms,games,extraGames,steam} from './directory.mjs';

const key='sb.compat.local.v1';
const knownApp=[...programs,...extraPrograms];
const knownGame=[...games,...extraGames].filter(x=>!(/^GTA V(?: Legacy)?$/i).test(x[0])).concat([['GTA V Legacy',271590]]);
const appProfiles={
 'blender':{url:'https://www.blender.org/download/requirements/',minMemory:8,
   workload:['يعتمد على حجم المشهد وطريقة التصيير','Depends on scene size and render method']},
 'obs studio':{url:'https://obsproject.com/kb/system-requirements/',
   workload:['يعتمد على الدقة والترميز ومصادر البث','Depends on resolution, encoder and sources']}
};
function readinessName(name){return name.toLowerCase()==='gta v legacy'?'gta v':name.toLowerCase()}
function resultCard(row,data,{el,t,link}){
 const game=row.kind==='game', name=row.name.toLowerCase();
 const profile=!game&&Object.hasOwn(appProfiles,name)?appProfiles[name]:null;
 const demand=game&&Object.hasOwn(selectedGameProfiles,readinessName(name))?selectedGameProfiles[readinessName(name)]:null;
 const ratio=demand&&Number.isFinite(data?.gameScore)?data.gameScore/demand:null;
 const card=el('article','','hl-game sb-health-result-card');
 card.dataset.selectedReadiness=row.kind;
 card.append(el('strong',row.name,'hl-game-name'),el('small',game?t('لعبة','Game'):t('برنامج','Software')));
 if(ratio!==null){
   const score=Math.max(0,Math.min(100,Math.round(ratio*100)));
   const track=el('div','','hl-game-bar');track.setAttribute('role','meter');track.setAttribute('aria-label',t('مؤشر الجاهزية التقريبي','Estimated readiness index'));track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');track.setAttribute('aria-valuenow',String(score));
   const fill=el('div','','hl-game-fill');fill.style.width=score+'%';track.append(fill);
   const [ready,pressure,style]=ratio>=1.15?[t('عالي','High'),t('خفيف نسبيًا','Relatively light'),'great']:ratio>=.8?[t('متوسط','Medium'),t('متوسط','Moderate'),'good']:ratio>=.55?[t('منخفض','Low'),t('مرتفع','High'),'low']:[t('بتتعب معه','Will struggle'),t('مرتفع','High'),'hard'];
   card.append(track,el('span',ready,'hl-game-chip '+style),el('p',t('الضغط المتوقع: ','Estimated load: ')+pressure),
      el('small',t('مؤشر تقريبي من اختبار المتصفح، مو قياس لاستخدام الجهاز.','Approximate browser-test index, not measured device usage.')));
 }else if(profile?.minMemory&&data?.ramGB>=profile.minMemory){
   card.append(el('span',t('الذاكرة التقريبية تكفي للحد الأدنى فقط','Approximate RAM meets the minimum only'),'hl-game-chip good'),
     el('p',t('باقي المواصفات ما تأكدت.','Other requirements are not verified.')));
 }else{
   card.append(el('span',t('الجاهزية غير مؤكدة','Readiness unverified'),'hl-game-chip wait'));
 }
 if(ratio===null)card.append(el('p',t('الضغط: ','Load: ')+(profile?t(...profile.workload):t('بيانات غير كافية','Insufficient data'))));
 if(game)card.append(el('p',t('FPS: لا يوجد قياس موثوق لهذه اللعبة هنا','FPS: no reliable game-specific measurement here')));
 const url=profile?.url||row.url;if(url)card.append(link(t('متطلبات الناشر','Publisher requirements'),url));
 return card;
}
function normalize(x){return String(x||'').trim().slice(0,100)}
function safeURL(s){try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}}
export function getSelection(){try{const x=JSON.parse(sessionStorage.getItem(key));return Array.isArray(x)?x.filter(v=>v&&['app','game'].includes(v.kind)&&normalize(v.name)===v.name&&v.name).slice(0,24).map(v=>({...v,url:safeURL(v.url)})):[]}catch{return []}}
export function updateSelection(kind,n,u=''){
 const name=normalize(n),items=getSelection();if(!name||!['game','app'].includes(kind))return false;
 const where=items.findIndex(x=>x.kind===kind&&x.name.toLowerCase()===name.toLowerCase());
 if(where>=0)items.splice(where,1);else if(items.length<24)items.push({name,kind,url:safeURL(u)});else return false;
 try{sessionStorage.setItem(key,JSON.stringify(items));return true}catch{return false}
}
export function buildCompatibility(host,{el,btn,t,link,readinessGrid}){
 let resultData=null;
 const defaultCards=[...readinessGrid.querySelectorAll('[data-readiness-game]')];
 function showResults(){
   const rows=resultData?getSelection():[];
   const duplicates=new Set(rows.filter(row=>row.kind==='game').map(row=>readinessName(row.name)));
   readinessGrid.querySelectorAll('[data-selected-readiness]').forEach(node=>node.remove());
   for(const card of defaultCards){const hide=duplicates.has(card.dataset.readinessGame);card.hidden=hide;card.style.display=hide?'none':'';}
   readinessGrid.prepend(...rows.map(row=>resultCard(row,resultData,{el,t,link})));
 }
 const panel=el('details','','sb-health-picker'), title=el('summary',t('الألعاب والبرامج الإضافية','Additional games and software')), search=el('input'), choices=el('div','','sb-health-options'), selected=el('p','','sb-health-selected'), status=el('p'); const staged=new Map();
 panel.dir=t('rtl','ltr');status.setAttribute('role','status');search.type='search';search.placeholder=t('ابحث عن لعبة أو برنامج…','Search for a game or app…');search.setAttribute('aria-label',search.placeholder);
 const all=[...knownApp.map(x=>({kind:'app',name:x[0],url:'https://'+x[1]})),...knownGame.map(x=>({kind:'game',name:x[0],url:steam(x[1])}))];
 const keyOf=x=>x.kind+':'+x.name.toLowerCase();const unique=[...new Map(all.map(x=>[keyOf(x),x])).values()];
 function showSaved(){const saved=getSelection();selected.replaceChildren(el('strong',t('المحدد للفحص','Selected for the check')+': '));if(!saved.length)selected.append(t('ما اخترت إضافات','No additional selections'));for(const row of saved){const chip=el('span','','sb-health-chip');chip.append(row.name,' ',btn('×',()=>{updateSelection(row.kind,row.name);staged.delete(keyOf(row));showSaved();showOptions();showResults()}));chip.lastChild.setAttribute('aria-label',t('إزالة ','Remove ')+row.name);selected.append(chip)}}
 function showOptions(){choices.replaceChildren();const saved=new Set(getSelection().map(keyOf)), q=search.value.trim().toLowerCase();for(const row of unique.filter(x=>!saved.has(keyOf(x))&&x.name.toLowerCase().includes(q))){const l=el('label'),input=el('input');input.type='checkbox';input.checked=staged.has(keyOf(row));input.onchange=()=>input.checked?staged.set(keyOf(row),row):staged.delete(keyOf(row));const name=el('bdi',row.name,'sb-health-option-name');name.dir='auto';const kind=el('span',row.kind==='app'?t('برنامج','App'):t('لعبة','Game'),'sb-health-option-kind');const mark=el('span','','sb-health-option-mark');mark.setAttribute('aria-hidden','true');l.append(input,mark,name,kind);choices.append(l)}if(!choices.childElementCount)choices.append(el('p',t('ما فيه نتائج','No results')))}
 const approve=btn('✓ '+t('موافق','OK'),()=>{let n=0;for(const [k,row] of staged){if(!getSelection().some(x=>keyOf(x)===k)&&updateSelection(row.kind,row.name,row.url)){n++;staged.delete(k)}}status.textContent=staged.size?t('وصلت الحد الأعلى للقائمة.','The selection limit was reached.'):n?t('تمت الإضافة لقائمة الفحص: ','Added to the check list: ')+n:t('حدد العناصر أول.','Select items first.');showSaved();showOptions();showResults()},'cta sb-health-approve');
 search.oninput=showOptions;panel.append(title,search,choices,approve,status);host.append(selected,panel);showSaved();showOptions();
 const lab=host.closest('.health-lab');
 lab.addEventListener('sb-health-start',()=>{resultData=null;showResults()});
 lab.addEventListener('sb-health-result',event=>{resultData=event.detail;showResults()});
}
