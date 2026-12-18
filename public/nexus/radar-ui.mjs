import {bySource,matches,ranked,valid,listings,pageChecks,modArt,artwork} from './radar-model.mjs';
export function radarUI({tabs,stage,rail,note,count,search,el,t,link,select,every,draw,localIcons}){
 const bar=el('div','','modTabs sb-radar-tools');
 const game=select([[t('كل الألعاب','All games'),'']],t('اللعبة','Game'));
 const order=select([[t('نمو التحميلات','Download growth'),'trend'],[t('آخر تحديث','Last update'),'updated'],[t('التحميلات','Downloads'),'downloads'],[t('التفاعل','Reactions'),'popular']],t('ترتيب الرادار','Radar order'));
 order.add(new Option(t('الرائج الآن','Trending now'),'hot'))
 const source=select([[t('كل المصادر','All sources'),''],...['Thunderstore','Modrinth','ModDB','Nexus','CurseForge','GTA5Mods','AFKMods','REDmodding','ABSoftware','Steam Workshop','Paradox Mods'].map(n=>[n,n])],t('المصدر','Source'));
 const category=select([[t('كل التصنيفات','All categories'),'']],t('التصنيف','Category'))
 const tag=x=>x.category?.trim().toLowerCase()||modArt[x.id]?.[0]||'other'
 const title=k=>k==='other'?t('غير مصنّف','Uncategorized'):k.replace(/\b\w/g,c=>c.toUpperCase())
 const scope={value:'current',selectedIndex:0};
 const clear=el('button',t('مسح الفلاتر','Clear filters'))
 clear.type='button'
 function reset(){for(const field of [game,source,category,order,scope])field.selectedIndex=0;search.value=''}
 clear.onclick=()=>{reset();render()}
 bar.append(game,source,category,order,clear);bar.hidden=true;tabs.after(bar);
 let library=false,feed,loading=false,active=false,failed=false,last=0;
 async function load(){
  if(!active||loading||!stage.isConnected)return;
  loading=true;last=Date.now();
  try{
   const r=await fetch('/mods.json',{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)});
   if(!r.ok)throw Error();
   const data=await r.json();
   if(!Array.isArray(data.items)||data.items.length>400)throw Error();
   const proof=await pageChecks();
   const items=listings(data,proof);
   const archive=(data.archive||[]).filter(valid);
   feed={...data,items,archive};failed=false;
   const saved=category.value
   category.length=1
   for(const k of [...new Set([...items,...archive].map(tag))].sort())category.add(new Option(title(k),k))
   if([...category.options].some(o=>o.value===saved))category.value=saved
   const previous=game.value;game.length=1;
   for(const g of [...new Set([...items,...archive].map(x=>x.game))].sort())game.add(new Option(g,g));
   if([...items,...archive].some(x=>x.game===previous))game.value=previous;
  }catch{failed=true;feed=null}
  finally{loading=false;if(active&&stage.isConnected)render()}
 }
 every(()=>{if(active&&Date.now()-last>=(feed?.time&&!failed?300000:30000))load()},10000);
 function render(){
  stage.replaceChildren();
  const query=search.value.trim().toLowerCase();
  const archived=scope.value==='archive';
  const hot=order.value==="hot"
  const perSource=new Map()
  let rows=bySource(((archived?feed?.archive:feed?.items)||[]).filter(x=>(archived||x.state===(scope.value==='pending'?'pending':'active'))&&(!category.value||tag(x)===category.value)&&(!game.value||game.value===x.game)&&(!source.value||source.value===x.source)&&matches(x,query)),hot?'trend':order.value);
  if(library&&!hot&&order.value==='trend'&&!game.value){
   const seen=new Set(),first=[],rest=[]
   for(const row of rows){
    (seen.has(row.game)?rest:first).push(row)
    seen.add(row.game)
   }
   const priority=['GTA V','Skyrim Special Edition','Cyberpunk 2077','Minecraft','Red Dead Redemption 2','Fallout 4','The Witcher 3'];
   const rank=x=>priority.includes(x.game)?priority.indexOf(x.game):99;
   rows=first.sort((a,b)=>rank(a)-rank(b)).concat(rest)
  }
  if(hot)rows=rows.filter(x=>{
   if(x.state&&x.state!=='active')return false
   const n=perSource.get(x.source)||0
   perSource.set(x.source,n+1)
   return n<3
  })
  tabs.querySelector('.trendNow').setAttribute('aria-pressed',String(hot))
  order.options[0].textContent=library&&!game.value?t('تنويع الألعاب','Game variety'):rows.some(x=>x.rate!=null)?t('نمو التحميلات','Download growth'):t('حسب التحميلات','By downloads');
  count.textContent=t('عدد المودات: ','Mods shown: ')+rows.length;
  const msg=hot&&rows.length&&!failed?t('أعلى ٣ مودات نشطة لكل مصدر حسب نمو التحميلات، ثم إجمالي التحميلات عند غياب النمو.','Top 3 active mods per source by download growth, falling back to downloads.'):archived?t('سجل سابق غير مؤكد حاليًا • الروابط معطّلة','Historical records • links disabled'):failed?t('التغذية غير متصلة.','Feed offline.'):!feed?.time?t('جارٍ فحص المصادر…','Checking sources…'):!feed.items.length?t('لا توجد روابط مؤكدة حاليًا. المكتبة الأصلية متاحة.','No verified links yet. The original library remains available.'):!rows.length?t('لا توجد نتائج مطابقة','No matches'):order.value==='trend'&&!rows.some(x=>x.rate!=null)?t('أول قراءة • الترتيب بالتحميلات حتى تتوفر قراءتان.','First sample • sorted by downloads until two readings are available.'):t('مؤشرات كل مصدر مستقلة.','Metrics vary by source.');
  note.textContent=msg+(feed?.time?' • '+new Date(feed.time).toLocaleString(t('ar-SA-u-ca-gregory','en-GB')):'');

  if(library&&!hot&&rows.length&&order.value==='trend'&&!game.value&&!failed&&!archived)note.textContent+=t(' • مود من كل لعبة أولًا',' • One mod per game first')
  if(!library&&!hot&&!source.value&&order.value!=='updated')note.textContent+=t(' • ترتيب مستقل لكل مصدر',' • Ranked within each source');
  
  for(const x of rows){
   const card=el('article','','modCard');card.dataset.radar=x.id;
   const art=el('div','','modArt'),img=el('img')
   const own=Object.hasOwn(localIcons,x.name)&&localIcons[x.name]
   const fallback=modArt[x.id]?.[1]||(own&&'/nexus/mod-icons/'+own)
   const url=(!archived&&artwork(x))||fallback
   const missing=el('span',t('لا توجد صورة للمود','No mod image'),'rc6Missing')
   if(url){
    img.loading='lazy';img.decoding='async';img.alt=x.name;img.referrerPolicy='no-referrer'
    img.onload=()=>{
     if(img.src.endsWith('.svg')){img.className='rc6Symbol';img.title=img.alt=t('رسم توضيحي','Illustration')+' · '+x.name;return}
     const bg=el('span','','rc6Blur');bg.style.backgroundImage='url('+JSON.stringify(img.src)+')';art.prepend(bg)
    }
    img.onerror=()=>{if(fallback&&!img.src.endsWith(fallback))img.src=fallback;else img.replaceWith(missing)}
    img.src=url;art.append(img)
   }else art.append(missing)
   art.append(el('b',x.source));card.append(art)
   const state={active:t('نشط','Active'),pending:t('يحتاج إعادة تحقق','Needs verification'),archived:t('مؤرشف','Archived'),removed:t('محذوف من الناشر','Removed by publisher')};
   card.append(el('small',(state[x.state]||state.active)+(x.reviewed?' · '+t('يدوي','Manual'):'')));
   const details=el('details');
   details.append(el('summary',t('التثبيت والمتطلبات','Setup & requirements')),el('p',t(x.installAr,x.installEn)),el('p',t('المتطلبات','Requirements')+' · '+(x.requires||t('غير معلنة، راجع الناشر','Not listed, check with the publisher'))));
   card.append(el('strong',x.name),el('small',x.game+' · '+title(tag(x))),el('small',(x.version||t('الإصدار غير معلن','Version unavailable'))+' · '+(x.source==='ModDB'?t('خبر المصدر ','Feed '):'')+x.updated.slice(0,10)),el('p',t(x.ar,x.en)),el('small',[x.downloads==null?'':t('تحميلات ','Downloads ')+x.downloads.toLocaleString('en-US'),x.rate==null?'':x.rate+t(' / ساعة',' / h')].filter(Boolean).join(' · ')),details);
   details.append(el('p',x.source+' · '+t('قراءة ','Sample ')+new Date(x.metricsAt||x.checked).toISOString().slice(0,10)+(x.likes==null?'':' · ★ '+x.likes)),el('p',t('التوافق ','Compatibility ')+x.game+' · '+(x.requires||t('تحقق من نسخة اللعبة قبل التثبيت','Check the game version before installing'))));
   if(!archived&&x.state==='active'){
    card.append(link(t('صفحة المود ↗','Mod page ↗'),x.url,'cta'));
    if(x.video)card.append(link(t('استعراض ↗','Preview ↗'),x.video,'cta'));
   }
   const more=el('a',t('تفاصيل المود','Mod details'),'cta');
   more.href='/nexus/mod.html?id='+encodeURIComponent(x.id)+'&lang='+t('ar','en');if(x.state==='active'&&!archived)card.append(more);
   card.querySelector('strong').dir='auto'
   const actions=el('div','','modActions')
   actions.append(...card.querySelectorAll('a.cta'));card.append(actions)
   stage.append(card);
  }
 }
 for(const s of [game,category,order,source,scope])s.onchange=()=>{
  if(s===scope&&scope.value!=='current'&&order.value==='hot')order.value='trend'
  if(order.value==='hot')scope.value='current'
  render()
 };
 const activate=(enabled,asLibrary=false)=>{
  library=asLibrary
  active=enabled;stage.classList.toggle('radarActive',active);bar.hidden=!active;rail.classList.toggle('sb-radar-hidden',active);
  if(!active){tabs.querySelector('.trendNow').setAttribute('aria-pressed','false');return}
  render();if(Date.now()-last>10000)load();
 };
 activate.trending=()=>{reset();order.value='hot'}
 activate.normal=()=>{if(order.value==='hot')order.value='trend'}
 activate.reset=reset;return activate;
}
