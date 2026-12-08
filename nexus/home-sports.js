import {team,league,watermark,matchPresentation,featuredPriority,sportsRegion,riyadhMatchDay} from './sports-visual.mjs';
export function mountHomeSports({get,node,say}){
 const root=get('home-sports-list'),status=get('home-sports-state');if(!root||!status)return;let data=null,busy=false,index=0,mode='today';const saved=new Map(),buttons=['today','saudi','world'].map(x=>[x,get('home-sports-'+x)]);
 const local=()=>{try{const x=JSON.parse(localStorage.getItem('sb-sports-teams-v1')||'[]');return Array.isArray(x)?x:[]}catch{return []}};
 const timestamp=x=>new Date(x).toLocaleString(say('ar-SA-u-ca-gregory','en-GB'),{timeZone:'Asia/Riyadh',year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
 const time=x=>new Date(x).toLocaleTimeString(say('ar-SA','en-GB'),{timeZone:'Asia/Riyadh',hour:'2-digit',minute:'2-digit'});
 function officialSaudi(){
  const source=node('a',say('جدول الدوري الرسمي','Official league fixtures'),'home-sports-official');
  source.href=say('https://www.spl.com.sa/ar/fixtures-results','https://www.spl.com.sa/en/fixtures-results');
  source.target='_blank';
  source.rel='noopener noreferrer';
  return source;
 }
 const navigation=node('div',null,'home-sports-nav');
 const previous=node('button','‹'),next=node('button','›'),position=node('span');
 previous.type=next.type='button';
 position.setAttribute('aria-live','polite');
 navigation.append(previous,position,next);
 root.after(navigation);
 const step=offset=>{index+=offset;render()};
 previous.addEventListener('click',()=>step(-1));
 next.addEventListener('click',()=>step(1));
 navigation.hidden=true;

 function render(){
  root.replaceChildren();
  navigation.hidden=true;
  if(!data?.available||mode==='today'&&data.date!==riyadhMatchDay()){
   root.append(node('p',say('جدول المباريات غير متاح حاليًا.','Match schedule currently unavailable.'),'home-sports-empty'));
   if(mode==='saudi')root.append(officialSaudi());
   status.textContent=say('توقيت السعودية · النتائج غير متاحة','Saudi time · Scores unavailable');
   return;
  }
  const fav=local(),priority=x=>featuredPriority(x,fav);
  const rows=data.items.filter(x=>sportsRegion(x)!=='excluded'&&(mode==='today'?riyadhMatchDay(new Date(x.date))===data.date:sportsRegion(x)===mode))
   .sort((a,b)=>mode==='today'?Number(sportsRegion(b)==='saudi')-Number(sportsRegion(a)==='saudi')||priority(b)-priority(a)||Date.parse(a.date)-Date.parse(b.date):Date.parse(b.date)-Date.parse(a.date));
  if(rows.length){
   index=Math.max(0,Math.min(rows.length-1,index));
   const x=rows[index],presentation=matchPresentation(x,data,say);
   const match=node('a',null,'home-match '+presentation.state);
   match.href='/nexus/sports.html?region='+sportsRegion(x)+(mode==='today'?'':'&history=1')+'#match-'+x.id;
   const scores=Number.isInteger(x.homeGoals)&&Number.isInteger(x.awayGoals);
   const teams=node('div',null,'home-match-teams');
   teams.append(team(x.home,x.homeLogo),node('strong',scores?x.homeGoals+' – '+x.awayGoals:time(x.date),scores?'home-match-score':'home-match-time'),team(x.away,x.awayLogo));
   const date=mode==='today'?'':new Date(x.date).toLocaleDateString(say('ar-SA-u-ca-gregory','en-GB'),{timeZone:'Asia/Riyadh',day:'numeric',month:'short'})+' · ';
   match.append(watermark(x),league(x,true),teams,node('small',date+presentation.label,'sb-match-state '+presentation.state));
   root.append(match);
   const locale=say('ar-SA','en-GB');
   position.textContent=(index+1).toLocaleString(locale)+say(' من ',' of ')+rows.length.toLocaleString(locale);
   previous.setAttribute('aria-label',say('المباراة السابقة','Previous match'));
   next.setAttribute('aria-label',say('المباراة التالية','Next match'));
   previous.setAttribute('aria-disabled',String(index===0));
   next.setAttribute('aria-disabled',String(index===rows.length-1));
   navigation.hidden=rows.length<2;
  }else{
   root.append(node('p',say('لا توجد مباريات ضمن البيانات المتاحة.','No matches in available data.'),'home-sports-empty'));
  }
  if(mode==='saudi'&&data.partial)root.append(officialSaudi());
  status.textContent=say('بتوقيت السعودية','Saudi time')+
   (Number.isFinite(Date.parse(data.fetchedAt))?say(' · آخر جلب ',' · Fetched ')+timestamp(data.fetchedAt):'')+
   (data.snapshot?say(' · لقطة محفوظة',' · Saved snapshot'):data.stale?say(' · قديمة',' · Stale'):'')+
   (data.partial?say(' · نتائج جزئية',' · Partial results'):'');
 }
 async function load(force=false){if(busy||document.hidden||get('nexus-home')?.hidden)return;const old=saved.get(mode);if(old&&(mode!=='today'||old.data.date===riyadhMatchDay())&&Date.now()-old.at<(mode==='today'?1800000:21600000)){data=old.data;render();return}if(!force&&mode!=='today')return;busy=true;navigation.hidden=true;for(const [,b] of buttons)if(b)b.disabled=true;root.replaceChildren(node('p',say('جارٍ جلب المباريات…','Loading matches…'),'home-sports-empty'));try{const r=await fetch('/api/sb-sports-live'+(mode==='today'?'':'?history='+mode),{signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error();data=await r.json();if(!Array.isArray(data.items))throw Error();saved.set(mode,{at:Date.now(),data});}catch{data={available:false}}finally{busy=false;for(const [,b] of buttons)if(b)b.disabled=false;render()}}
 for(const [m,b] of buttons)if(b)b.addEventListener('click',()=>{if(busy)return;if(mode!==m)index=0;mode=m;for(const [k,c] of buttons)if(c)c.setAttribute('aria-pressed',String(k===m));const link=get('home-sports-list')?.parentElement?.querySelector('a.mini-start');if(link)link.href='/nexus/sports.html'+(m==='today'?'':'?region='+m+'&history=1');load(true)});
 get('nexus-language').addEventListener('click',()=>{if(data)render()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)load()});window.addEventListener('pageshow',()=>load());window.addEventListener('hashchange',()=>load());window.addEventListener('storage',()=>{if(data)render()});setInterval(load,1800000);load();
}