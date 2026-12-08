const youtubeOrigin='https://www.youtube.com';
const videoId=/^[A-Za-z0-9_-]{11}$/;
const channelId=/^UC[A-Za-z0-9_-]{22}$/;
const liveGroups=['saudi','arabic','world','films'];
const cacheKey='tv-last-source-check';

export function mountLiveTV(root,{n,t,button,select,link,read,save}){
 const list=root.querySelector('#tv-channel-list'),player=root.querySelector('#tv-player');
 if(!list||!player)return;
 const title=root.querySelector('#tv-now-title'),mode=root.querySelector('#tv-mode');
 // Preserve the approved classic inventory and its relative order. Old video IDs are playback candidates.
 const approved=[...list.querySelectorAll('.tv-channel')].map(row=>{
  const {video,youtubeLive,title,sbGroup,ar,en}=row.dataset;
  return {key:video||youtubeLive,channel:video,video:youtubeLive,group:sbGroup,ar,en,name:title};
 });
 const byName=(row,name)=>[row.ar,row.en,row.name].some(x=>x?.toLowerCase()===name.toLowerCase());
 const options=[['','كل القنوات','All channels'],['arabic','أخبار عربية','Arabic news'],['world','أخبار عالمية','World news'],['saudi','السعودية','Saudi Arabia'],['mbc','MBC','MBC'],['films','أفلام مباشرة','Live movies']];
 const mbc=['MBC1','MBC2','MBC Drama'].map(name=>({key:name,group:'mbc',ar:name,en:name}));
 // MBC channels requested for the directory are listed without a player source while no official embed is available.
 const entries=()=>[...approved.map(row=>{
  const candidate=checks.find(v=>v.channelId===row.channel||byName(row,v.publisher)||v.id===row.video);
  return candidate?{...row,video:candidate.id,thumbnail:candidate.thumbnail,verified:true}:row;
 }),...mbc,...checks.filter(v=>!approved.some(row=>v.channelId===row.channel||byName(row,v.publisher)||v.id===row.video))
  .map(v=>({key:v.channelId||v.id,video:v.id,group:v.group,ar:v.publisher,en:v.publisher,thumbnail:v.thumbnail,verified:true}))];
 const tools=n('div','inf-tv-tools'),search=n('input'),filters=n('div','inf-filters');
 const count=n('p','inf-status'),note=n('p','inf-note'),actions=n('div','inf-actions');
 const official=link('', 'https://aloula.sba.sa/live');
 official.classList.add('inf-tv-official');
 const stored=read('channels',[]);
 let favorites=Array.isArray(stored)?stored:[],group='',onlySaved=false,chosen=null;
 let checks=[],updatedAt=0,lastAttempt=0,loading=false,limited=false;
 let probe=null,deadline=null,firstTime=null,lastTime=null,playerState=null,playing=false,muted=true;
 let status='ready';
 const failures=new Map();
 const favoriteIds=row=>[row.key,row.channel,row.video].filter(Boolean);
 const favorite=row=>favoriteIds(row).some(id=>favorites.includes(id));
 const favoriteButton=button('',()=>{
  if(!chosen)return;
  favorites=favorite(chosen)?favorites.filter(id=>!favoriteIds(chosen).includes(id)):[...favorites,chosen.key].slice(0,100);
  save('channels',favorites);refreshControls();render();
 });
 const stopButton=button('',()=>stop());
 const muteButton=button('',()=>{
  if(!chosen)return;
  muted=!muted;command(muted?'mute':'unMute');refreshControls();
 });
 const fullButton=button('',()=>player.requestFullscreen?.()?.catch(()=>{}));

 const label=row=>t(row.ar,row.en);
 const statusText=()=>({
  ready:t('اختر قناة','Choose a channel'),
  loading:t('جارٍ التحقق من تقدم البث…','Checking stream progress…'),
  playing:t('البث يعمل داخل الموقع','Stream is playing in site'),
  stalled:t('لم يتقدّم زمن البث. يمكنك المحاولة مجددًا.','Stream did not advance. You can retry.'),
  blocked:t('تعذّر التضمين لدى المصدر.','The provider refused or could not load the embed.'),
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
  muteButton.disabled=fullButton.disabled=player.getAttribute('src')==='about:blank';
 };
 function clearPlayer(){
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
  const refresh=button(t('↻ فحص البث','↻ Check live streams'),()=>load(true));
  refresh.disabled=loading;filters.append(saved,refresh);
  const query=search.value.trim().toLowerCase(),rows=[...new Map(entries().map(row=>[row.key,row])).values()];
  const visible=rows.filter(row=>(!group||row.group===group)&&(!onlySaved||favorite(row))&&[row.ar,row.en].some(name=>name?.toLowerCase().includes(query)));
  list.replaceChildren();
  for(const row of visible){
   const available=Boolean(row.video||row.channel),failure=failures.get(row.key);
   const selected=chosen?.key===row.key;
   const card=button('',()=>play(row),'btn btn-p tv-channel inf-channel');
   card.setAttribute('aria-pressed',String(selected));
   card.classList.toggle('active',selected);
   const thumb=n('span','inf-tv-thumb',label(row));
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
   const badge=selected&&playing?t('يعمل الآن','Playing'):failure?t('تعذّر التشغيل · أعد المحاولة','Unavailable · Retry'):available?(row.verified?t('مصدر مفحوص','Source checked'):t('مصدر محفوظ · اضغط للتحقق','Saved source · Select to check')):t('التضمين غير متاح','Embed unavailable');
   copy.append(n('strong','',label(row)),n('small','inf-channel-state',badge));
   card.append(thumb,copy);list.append(card);
  }
  if(!visible.length)list.append(n('p','inf-note',t('لا توجد قنوات مطابقة.','No matching channels.')));
  count.textContent=visible.length+' '+t('قناة في القائمة','channels listed')+
   (updatedAt?' · '+t('آخر فحص: ','Last check: ')+new Date(updatedAt).toLocaleString(t('ar-SA-u-ca-gregory','en-GB'),{timeZone:'Asia/Riyadh'}):'');
  note.textContent=loading?t('جارٍ فحص المصادر الرسمية…','Checking official sources…'):limited?t('الفحص التلقائي غير متاح حاليًا. اختر قناة لتجربة مصدرها الداخلي.','Automatic checks are unavailable. Select a channel to try its embedded source.'):t('يُتحقق من التشغيل بعد تقدّم زمن الفيديو.','Playback is confirmed when the video clock advances.');
  official.textContent=t('البث الرسمي على منصة الأولى','Official live TV on Aloula');
 }
 async function load(force=false){
  if(loading||(!force&&(Date.now()-lastAttempt<300000||Date.now()-updatedAt<10800000)))return;
  lastAttempt=Date.now();loading=true;render();
  try{
   const res=await fetch('/api/sb-infinity-watch?mode=live',{signal:AbortSignal.timeout(55000)});
   if(!res.ok)throw Error();
   const data=await res.json();
   if(data.status!=='connected'||!Array.isArray(data.channels))throw Error();
   checks=normalized(data.channels);updatedAt=Date.parse(data.updatedAt)||Date.now();
   limited=Boolean(data.partial);save(cacheKey,{at:updatedAt,channels:checks});
  }catch{limited=true}
  finally{loading=false;render()}
 }
 search.type='search';search.addEventListener('input',render);
 actions.append(favoriteButton,muteButton,stopButton,fullButton);
 tools.append(search,filters,count,note,official);list.before(tools);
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
