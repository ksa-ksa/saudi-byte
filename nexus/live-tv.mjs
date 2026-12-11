import r2 from './tv-r2.json' with {type:'json'};
import {createMediaSession} from './tv-media.mjs';
const youtubeOrigin='https://www.youtube.com';
const videoId=/^[A-Za-z0-9_-]{11}$/;
const channelId=/^UC[A-Za-z0-9_-]{22}$/;
const liveGroups=['saudi','arabic','world','films'];
const cacheKey='tv-last-source-check';
const r2Categories={AlQuranAlKareemTV:'religious',AlSunnahAlNabawiyahTV:'religious',AtfalMawahebTV:'kids',OmanSportsTV:'sports',KTVSportPlus:'sports',AlArabiyaBusiness:'business',CNBCArabiya:'business',AsharqDiscovery:'documentary',Ch4TeenDocumentary:'documentary',OmanTVCultural:'culture',KTVAlQurain:'culture'};
const r2Category=row=>r2Categories[row.key.split('.')[0]]||(row.group||'general');

export function mountLiveTV(root,{n,t,button,select,link,read,save}){
 const list=root.querySelector('#tv-channel-list'),player=root.querySelector('#tv-player');
 if(!list||!player)return;
 const title=root.querySelector('#tv-now-title'),mode=root.querySelector('#tv-mode');
 // Preserve the approved classic inventory and its relative order. Old video IDs are playback candidates.
 const approved=[...list.querySelectorAll('.tv-channel')].map(row=>{
  const {video,youtubeLive,title,sbGroup,ar,en}=row.dataset;
  return {key:video||youtubeLive,channel:video,video:youtubeLive,group:sbGroup,ar,en,name:title};
 });
 const options=[['','كل القنوات','All channels'],['arabic','أخبار عربية','Arabic news'],['world','أخبار عالمية','World news'],['saudi','السعودية','Saudi Arabia'],['mbc','MBC','MBC'],['bein','beIN SPORTS','beIN SPORTS'],['films','أفلام مباشرة','Live movies'],['general','قنوات عربية عامة','General Arabic'],['sports','رياضة','Sports'],['business','اقتصاد','Business'],['documentary','وثائقيات','Documentary'],['culture','ثقافة','Culture'],['kids','أطفال','Kids'],['religious','دينية','Religious']];
 const mbcNames=['MBC 1','MBC 1 USA [Geo-blocked]','MBC 2','MBC 3','MBC 4','MBC 5','MBC Bollywood','MBC Drama','MBC Drama USA','MBC FM','MBC Iraq','MBC Masr Drama','MBC Masr USA'];
 const mbc=mbcNames.map(name=>({key:name==='MBC 1'?'MBC1':name==='MBC 2'?'MBC2':name,group:'mbc',ar:name,en:name}));
 const bein=['beIN Sports English 1','beIN Sports English 2','beIN Sports English 3','beIN SPORTS XTRA'].map(name=>({key:name,group:'bein',ar:name,en:name,...(name==='beIN SPORTS XTRA'?{video:'QXw3ryva6MI'}:{})}));
 const canonical = value => (value || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const entries=()=>{
  const rows=[...approved,...mbc,...bein].map(row=>({...row}));
  function match(item){
   const names=[item.ar,item.en,item.publisher].filter(Boolean).map(canonical);
   return rows.find(row=>(item.channelId && row.channel===item.channelId) ||
    (item.id && row.video===item.id) || [row.ar,row.en].some(name=>names.includes(canonical(name))));
  }
  for(const item of r2){
   const row=match(item);
   const category=r2Category(item);
   if(row)Object.assign(row,{source:item.source,category});
   else rows.push({...item,category});
  }
  for(const item of checks){
   const row=match(item);
   if(row)Object.assign(row,{video:item.id,thumbnail:item.thumbnail,verified:true});
   else rows.push({key:item.channelId||item.id,video:item.id,group:item.group,ar:item.publisher,en:item.publisher,thumbnail:item.thumbnail,verified:true});
  }
  return rows;
 };
 const tools=n('div','inf-tv-tools'),search=n('input'),filters=n('div','inf-filters');
 const count=n('p','inf-status'),note=n('p','inf-note'),actions=n('div','inf-actions');
 const official=link('', 'https://aloula.sba.sa/live');
 official.classList.add('inf-tv-official');
 const stored=read('channels',[]);
 let favorites=Array.isArray(stored)?stored:[],group='',onlySaved=false,chosen=null;
 let checks=[],updatedAt=0,lastAttempt=0,loading=false,limited=false,discoveryReason='';
 let probe=null,deadline=null,firstTime=null,lastTime=null,playerState=null,playing=false,muted=true;
 let status='ready', media=null;
 const failures=new Map();
 const favoriteIds=row=>[row.key,row.channel,row.video].filter(Boolean);
 const favorite=row=>favoriteIds(row).some(id=>favorites.includes(id));
 function toggleFavorite(row){
  if(!row)return;
  favorites=favorite(row)?favorites.filter(id=>!favoriteIds(row).includes(id)):[...favorites,row.key].slice(0,100);
  save('channels',favorites);refreshControls();render();
 }
 const favoriteButton=button('',()=>toggleFavorite(chosen));
 const favoritePanel=n('section','sb3 sb3-panel inf-tv-favorites');
 const favoriteHeading=n('h3'),favoriteControls=n('div','sb3-controls'),favoriteChoice=n('select');
 const favoriteToggle=button('',()=>toggleFavorite(entries().find(row=>row.key===favoriteChoice.value)));
 const favoriteRows=n('div','sb3-controls');
 favoriteControls.append(favoriteChoice,favoriteToggle);
 favoritePanel.append(favoriteHeading,favoriteControls,favoriteRows);
 favoriteChoice.addEventListener('change',()=>renderFavorites(entries()));
 function renderFavorites(rows){
  favoriteHeading.textContent=t('القنوات المفضلة','Favorite channels');
  favoriteChoice.setAttribute('aria-label',t('اختر قناة لحفظها','Choose a channel to save'));
  const previous=favoriteChoice.value;
  favoriteChoice.replaceChildren(...rows.map(row=>{const option=n('option','',label(row));option.value=row.key;return option;}));
  if(rows.some(row=>row.key===previous))favoriteChoice.value=previous;
  const row=rows.find(item=>item.key===favoriteChoice.value);
  favoriteToggle.disabled=!row;
  favoriteToggle.textContent=row&&favorite(row)?t('إزالة من المفضلة','Remove favorite'):t('حفظ القناة','Save channel');
  favoriteToggle.setAttribute('aria-pressed',String(Boolean(row&&favorite(row))));
  favoriteRows.replaceChildren(...rows.filter(favorite).map(item=>button(label(item),()=>play(item))));
  if(!favoriteRows.children.length)favoriteRows.append(n('p','inf-note',t('اختر قناة واحفظها لتظهر هنا.','Choose a channel and save it here.')));
 }
 const stopButton=button('',()=>stop());
 const muteButton=button('',()=>{
  if(!chosen)return;
  muted=!muted;if(media)media.video.muted=muted;else command(muted?'mute':'unMute');refreshControls();
 });
 const fullButton=button('',()=>{const target=media?.video||player;if(target.requestFullscreen)target.requestFullscreen().catch(()=>{});else target.webkitEnterFullscreen?.()});

 const label=row=>t(row.ar,row.en);
 const statusText=()=>({
  ready:t('اختر قناة','Choose a channel'),
  loading:t('جارٍ التحقق من تقدم البث…','Checking stream progress…'),
  playing:t('البث يعمل داخل الموقع','Stream is playing in site'),
  stalled:t('لم يتقدّم زمن البث. يمكنك المحاولة مجددًا.','Stream did not advance. You can retry.'),
  blocked:t('تعذّر تحميل البث من المصدر. يمكنك إعادة المحاولة.','Could not load the stream from the provider. You can retry.'),
  manual:t('اضغط تشغيل داخل المشغّل.','Press play in the player.'),
  noSource:t('لا يتوفر مصدر رسمي للتضمين حاليًا.','No official embed is available.')
 })[status];
 const refreshControls=()=>{
  mode.removeAttribute('data-ar');mode.removeAttribute('data-en');
  mode.textContent=statusText();
  title.removeAttribute('data-ar');title.removeAttribute('data-en');
  title.textContent=chosen?label(chosen):t('اختر قناة','Choose a channel');
  favoriteButton.disabled=!chosen;
  favoriteButton.textContent=chosen&&favorite(chosen)?t('✓ محفوظة','✓ Saved'):t('☆ حفظ القناة','☆ Save channel');
  stopButton.textContent=t('■ إيقاف','■ Stop');
  muteButton.textContent=muted?t('تشغيل الصوت','Unmute'):t('كتم الصوت','Mute');
  fullButton.textContent=t('⛶ ملء الشاشة','⛶ Fullscreen');
  muteButton.disabled=fullButton.disabled=!media&&player.getAttribute('src')==='about:blank';
 };
 function clearPlayer(){
  media?.close();media=null;
  clearInterval(probe);clearTimeout(deadline);
  probe=deadline=null;firstTime=lastTime=playerState=null;playing=false;muted=true;
  if(player.getAttribute('src')!=='about:blank')player.setAttribute('src','about:blank');
 }
 function stop(){clearPlayer();chosen=null;status='ready';refreshControls();render()}
 function fail(reason){
  if(!chosen)return;
  failures.set(chosen.key,reason);
  clearPlayer();status=reason;refreshControls();render();
 }
 function send(payload){player.contentWindow?.postMessage(JSON.stringify(payload),youtubeOrigin)}
 function command(func,args=[]){send({event:'command',func,args,id:'tv-player'})}
 function play(row){
  clearPlayer();chosen=row;
  failures.delete(row.key);
  if(row.source){
   status='loading';
   const fallback=reason=>{
    if(row.video||row.channel){play({...row,source:null});return}
    fail(reason);
   };
   const watch=()=>{clearTimeout(deadline);deadline=setTimeout(()=>fallback('stalled'),30000)};
   media=createMediaSession(player,row.source,{
    fail:()=>fallback('blocked'), progress:()=>{watch();if(!playing){playing=true;status='playing';refreshControls();render()}},
    volume:value=>{muted=value;refreshControls()},pause:()=>clearTimeout(deadline),resume:watch,
    manual:()=>{clearTimeout(deadline);status='manual';refreshControls()}
   });
   watch();refreshControls();render();return;
  }
  const direct=videoId.test(row.video||'');
  if(!direct&&!channelId.test(row.channel||'')){
   status='noSource';refreshControls();render();return;
  }
  const src=new URL(direct?'/embed/'+row.video:'/embed/live_stream',youtubeOrigin);
  if(!direct)src.searchParams.set('channel',row.channel);
  for(const [key,value] of Object.entries({autoplay:'1',mute:'1',playsinline:'1',rel:'0',enablejsapi:'1',origin:location.origin}))src.searchParams.set(key,value);
  status='loading';player.setAttribute('src',src.href);
  probe=setInterval(()=>{
   send({event:'listening',channel:'widget',id:'tv-player'});
   for(const event of ['onReady','onStateChange','onError'])command('addEventListener',[event]);
  },1000);
  deadline=setTimeout(()=>fail('stalled'),30000);
  refreshControls();render();
 }
 window.addEventListener('message',event=>{
  if(event.origin!==youtubeOrigin||event.source!==player.contentWindow||!chosen||player.getAttribute('src')==='about:blank')return;
  let data;
  try{data=typeof event.data==='string'?JSON.parse(event.data):event.data}catch{return}
  if(data?.event==='onError'){fail('blocked');return}
  if(data?.event==='onReady'){command(muted?'mute':'unMute');return}
  const info=data?.event==='infoDelivery'||data?.event==='initialDelivery'?data.info:null;
  const state=data?.event==='onStateChange'?data.info:info?.playerState;
  if(Number.isInteger(state))playerState=state;
  if(playerState===2&&playing){
   clearTimeout(deadline);deadline=null;return;
  }
  if(playing&&playerState===0){fail('stalled');return}
  if(playing&&(playerState===1||playerState===3)&&!deadline)deadline=setTimeout(()=>fail('stalled'),30000);
  if(!info||!Number.isFinite(info.currentTime))return;
  if(playerState===1){
   if(firstTime===null||info.currentTime<firstTime)firstTime=info.currentTime;
   if(!playing&&info.currentTime-firstTime>=.25){
    playing=true;lastTime=info.currentTime;status='playing';
    clearInterval(probe);clearTimeout(deadline);
    deadline=setTimeout(()=>fail('stalled'),30000);
    refreshControls();render();
   }
  }
  if(playing&&info.currentTime>lastTime){
   lastTime=info.currentTime;
   clearTimeout(deadline);deadline=setTimeout(()=>fail('stalled'),30000);
  }
 });
 const normalized=rows=>(Array.isArray(rows)?rows:[]).filter(v=>v&&videoId.test(v.id)&&typeof v.publisher==='string'&&liveGroups.includes(v.group)).slice(0,40);
 const previous=read(cacheKey,null);
 if(Number.isFinite(previous?.at)&&Date.now()-previous.at<86400000&&previous.at<=Date.now()){
  checks=normalized(previous.channels);updatedAt=previous.at;
 }
 function render(){
  search.placeholder=t('ابحث عن قناة…','Find a channel…');
  search.setAttribute('aria-label',search.placeholder);
  filters.replaceChildren(select(t('تصنيف القنوات','Channel category'),options,group,value=>{group=value;render()}));
  const saved=button(onlySaved?t('✓ المفضلة فقط','✓ Favorites only'):t('المفضلة فقط','Favorites only'),()=>{onlySaved=!onlySaved;render()});
  saved.setAttribute('aria-pressed',String(onlySaved));
  const refresh=button(t('↻ تحديث مصادر YouTube','↻ Refresh YouTube sources'),()=>load(true));
  refresh.disabled=loading;filters.append(saved,refresh);
  const query=search.value.trim().toLowerCase(),rows=[...new Map(entries().map(row=>[row.key,row])).values()];
  renderFavorites(rows);
  const visible=rows.filter(row=>(!group||row.group===group||row.category===group)&&(!onlySaved||favorite(row))&&[row.ar,row.en].some(name=>name?.toLowerCase().includes(query)));
  list.replaceChildren();
  for(const row of visible){
   const available=Boolean(row.source||row.video||row.channel),failure=failures.get(row.key);
   const selected=chosen?.key===row.key;
   const card=button('',()=>play(row),'btn btn-p tv-channel inf-channel');
   card.setAttribute('aria-pressed',String(selected));
   card.classList.toggle('active',selected);
   const thumb=n('span','inf-tv-thumb','▣');
   thumb.setAttribute('aria-hidden','true');
   let thumbnail;
   try{
    const u=new URL(row.thumbnail);
    if(u.protocol==='https:'&&['i.ytimg.com','i9.ytimg.com'].includes(u.hostname))thumbnail=u.href;
   }catch{}
   if(!thumbnail&&videoId.test(row.video||''))thumbnail='https://i.ytimg.com/vi/'+row.video+'/mqdefault.jpg';
   if(thumbnail){
    const img=n('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';
    img.addEventListener('error',()=>img.remove(),{once:true});img.src=thumbnail;thumb.append(img);
   }
   const copy=n('span','inf-channel-title');
   const badge=selected&&playing?t('يعمل الآن','Playing'):selected&&status==='loading'?t('جارٍ التشغيل…','Starting…'):failure?t('تعذّر التشغيل','Playback failed'):available?'':t('غير متاح داخل الموقع','Unavailable in site');
   copy.append(n('strong','',label(row)));
   if(badge)copy.append(n('small','inf-channel-state',badge));
   if(!available&&(row.group==='mbc'||row.group==='bein'))card.title=t('لا يتوفر بث مباشر معتمد للتضمين؛ استخدم منصة الناشر الرسمية.','No approved embedded stream is available; use the official provider.');
   card.append(thumb,copy);list.append(card);
  }
  if(!visible.length)list.append(n('p','inf-note',t('لا توجد قنوات مطابقة.','No matching channels.')));
  const candidates=visible.filter(row=>row.source||row.video||row.channel).length;
  count.textContent=visible.length+' '+t('قناة في القائمة','channels listed')+' · '+candidates+' '+t('بمصدر مدرج','with a source')+
   (updatedAt?' · '+t('آخر فحص: ','Last check: ')+new Date(updatedAt).toLocaleString(t('ar-SA-u-ca-gregory','en-GB'),{timeZone:'Asia/Riyadh'}):'');
  note.textContent=loading?t('جارٍ تحديث مصادر YouTube…','Refreshing YouTube sources…'):discoveryReason==='not-configured'?t('تحديث YouTube غير مهيأ. المصادر المباشرة مستقلة عنه.','YouTube discovery is not configured. Direct sources are independent.'):limited?t('تعذّر تحديث بعض مصادر YouTube.','Some YouTube sources could not be refreshed.'):'';
  official.textContent=t('البث الرسمي على منصة الأولى','Official live TV on Aloula');
 }
 async function load(force=false){
  if(loading||(!force&&(Date.now()-lastAttempt<300000||Date.now()-updatedAt<10800000)))return;
  lastAttempt=Date.now();loading=true;render();
  try{
   const res=await fetch('/api/sb-live-tv',{signal:AbortSignal.timeout(55000)});
   if(!res.ok)throw Error();
   const data=await res.json();
   discoveryReason=data.reason||'';
   if(data.status!=='connected'||!Array.isArray(data.channels))throw Error();
   discoveryReason='';
   checks=normalized(data.channels);updatedAt=Date.parse(data.updatedAt)||Date.now();
   limited=Boolean(data.partial);save(cacheKey,{at:updatedAt,channels:checks});
  }catch{limited=true}
  finally{loading=false;render()}
 }
 search.type='search';search.addEventListener('input',render);
 actions.append(favoriteButton,muteButton,stopButton,fullButton);
 const mbcOfficial=link(t('منصة شاهد الرسمية','Official Shahid platform'),'https://shahid.mbc.net/ar/livestream');
 const beinOfficial=link(t('منصة beIN الرسمية','Official beIN platform'),'https://www.bein.com/');
 tools.append(search,filters,count,note,official,mbcOfficial,beinOfficial);list.before(tools);
 root.querySelector('#tv-layout')?.before(favoritePanel);
 if(!read('tv-favorites-migrated',false)){
  let legacy=[];try{legacy=JSON.parse(localStorage.getItem('sb3-tv-saved')||'[]')}catch{}
  if(Array.isArray(legacy))for(const row of entries()){
   if(!favorite(row)&&legacy.some(value=>typeof value==='string'&&[row.name,row.ar,row.en].filter(Boolean).some(name=>value===name||value.startsWith(name+name))))favorites.push(row.key);
  }
  favorites=[...new Set(favorites)].slice(0,100);save('channels',favorites);save('tv-favorites-migrated',true);
 }
 player.parentElement?.parentElement?.append(actions);
 root.addEventListener('sb-tv-stop',stop);
 window.addEventListener('sb-infinity-leave',stop);
 window.addEventListener('sb-page-opened',event=>{if(event.detail?.id==='tv')load();else if(chosen)stop()});
 window.addEventListener('sb-infinity-enter',event=>{if(event.detail?.id==='tv')load()});
 window.addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&root.classList.contains('show'))load()});
 setInterval(()=>{if(!document.hidden&&root.classList.contains('show'))load()},60000);
 new MutationObserver(()=>{render();refreshControls()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 render();refreshControls();if(root.classList.contains('show'))load();
}
