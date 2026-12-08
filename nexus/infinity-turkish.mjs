import { blockedWatchImage, defaultPosterReview } from './watch-poster-review.mjs';
import { watchCards } from './watch-series.mjs';

// Shared official watch library: source metadata, paginated verification and session playback.
export function mountTurkish(root,{n,t,button,picture,read,save}){
 const catalogueRefreshMs=12*60*60*1000;
 const existingGroups=['turkish','western','korean','chinese','thai','movies','anime-movies','anime-series'];
 const regionLabels={all:['كل الأفلام والمسلسلات','All films and series'],turkish:['تركية','Turkish'],american:['أمريكية','American'],british:['بريطانية','British'],arabic:['عربية وخليجية','Arabic & Gulf'],korean:['كورية','Korean'],chinese:['صينية','Chinese'],thai:['تايلاندية','Thai'],japanese:['يابانية','Japanese'],movies:['أفلام عالمية كاملة','Full international movies'],'anime-movies':['أفلام الأنمي الكاملة','Full anime movies'],'anime-series':['مسلسلات الأنمي','Anime series'],isekai:['إيسيكاي','Isekai'],donghua:['دونغهوا · أنمي صيني','Donghua · Chinese animation'],shorts:['أفلام قصيرة','Short films']};
 let group='all',selected=null,episode=null,collections=[],episodes=[],next='',loadedAt=0,request=0,episodeRequest=0,timer=null,probe=null,verified=false,loading=false,loadingEpisodes=false,partial=false,lastError='',visibleCount=36,lastAttempt=0;
 const rejected=new Set(),catalogues=new Map(),episodePages=new Map();let episodeUpdatedAt=0,episodeRefreshBusy=false;
 const header=n('div','inf-turkish-head'),title=n('h3'),search=n('input'),status=n('p','inf-status'),list=n('div','inf-grid'),playerBox=n('section','inf-detail'),episodeList=n('div','inf-episode-list'),collectionBox=n('div','inf-season-list'),video=n('iframe'),nativeVideo=n('video','inf-native-film'),label=n('h3'),playStatus=n('p','inf-status'),episodeStatus=n('p','inf-note'),more=button('',()=>{visibleCount+=36;render()}),moreEpisodes=button('',()=>loadEpisodes(false)),showAllEpisodes=button('',()=>loadAllEpisodes()),retryEpisodes=button('',()=>loadEpisodes(!next));retryEpisodes.hidden=true;
 video.title='Official YouTube player';video.src='about:blank';video.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';video.allowFullscreen=true;video.referrerPolicy='strict-origin-when-cross-origin';video.className='inf-watch-frame';
 nativeVideo.hidden=true;nativeVideo.muted=true;nativeVideo.defaultMuted=true;nativeVideo.controls=true;nativeVideo.playsInline=true;nativeVideo.preload='metadata';nativeVideo.style.width='100%';nativeVideo.style.maxHeight='70vh';nativeVideo.setAttribute('aria-label','Licensed film');
 playerBox.hidden=true;const stopBtn=button('',()=>stop());const fullBtn=button('',()=>{try{const target=nativeVideo.hidden?video:nativeVideo;if(target.requestFullscreen)target.requestFullscreen()?.catch(()=>{});else if(!nativeVideo.hidden)nativeVideo.webkitEnterFullscreen?.()}catch{}});const nativePlayBtn=button('',async()=>{if(nativeVideo.hidden||!nativeVideo.hasAttribute('src'))return;if(!nativeVideo.paused){nativeVideo.pause();return}try{await nativeVideo.play()}catch{if(!nativeVideo.hidden&&nativeVideo.paused)playStatus.textContent=t('لم يبدأ التشغيل. جرّب تشغيل الفيديو مرة أخرى.','Playback did not start. Try playing the video again.')}});nativePlayBtn.hidden=true;const updateNativeButton=()=>{nativePlayBtn.textContent=nativeVideo.paused?t('▶ تشغيل الفيلم','▶ Play film'):t('⏸ إيقاف مؤقت','⏸ Pause');};for(const event of ['playing','pause','ended'])nativeVideo.addEventListener(event,updateNativeButton);const actions=n('div','inf-actions');const nextEpisode=button('',()=>{const item=followingEpisode();if(item)play(item)});nextEpisode.hidden=true;const previousEpisode=button('',()=>{const item=adjacent(-1);if(item)play(item)});previousEpisode.hidden=true;
 const audioButton=button('',()=>setMuted(!muted));audioButton.hidden=true;
 const volume=n('input');volume.type='range';volume.min='0';volume.max='100';volume.value='100';volume.hidden=true;volume.addEventListener('input',()=>applyAudio());
 const autoplayBox=n('label','inf-autoplay');const autoplayOption=n('input');autoplayOption.type='checkbox';autoplayOption.checked=read('watch-autoplay',false)===true;autoplayOption.addEventListener('change',()=>save('watch-autoplay',autoplayOption.checked));const autoplayLabel=n('span');autoplayBox.append(autoplayOption,autoplayLabel);autoplayBox.hidden=true;
 const miniBar=n('div','inf-mini-bar');miniBar.hidden=true;const miniClock=n('span');const miniReturn=button('',()=>returnToWatch());miniBar.append(miniClock,miniReturn);
 actions.append(nativePlayBtn,previousEpisode,nextEpisode,audioButton,volume,autoplayBox,stopBtn,fullBtn);const editionBox=n('div','inf-editions');editionBox.hidden=true;playerBox.append(label,editionBox,miniBar,playStatus,video,nativeVideo,actions,episodeStatus,episodeList,moreEpisodes,showAllEpisodes,retryEpisodes);
 search.type='search';search.maxLength=100;search.setAttribute('aria-label','Official series and film search');search.addEventListener('input',()=>{visibleCount=36;render()});header.append(title,search,collectionBox);const recent=n('section','inf-vault-recent');recent.hidden=true;root.append(header,status,recent,playerBox,list,more);
 const validId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{11}$/.test(s);
 function validCommonsFilm(value){try{const u=new URL(value);return u.origin==='https://upload.wikimedia.org'&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/wikipedia\/commons\/(?:[a-f0-9]\/[a-f0-9]{2}\/[^/?#]+\.(?:webm|ogv|mp4)|transcoded\/[a-f0-9]\/[a-f0-9]{2}\/([^/?#]+\.(?:webm|ogv))\/\1\.480p\.vp9\.webm)$/i.test(u.pathname)}catch{return false}}
 function extraSrc(ep){try{const url=new URL(ep.src,location.origin);if(['videojs','wikimedia'].includes(ep.provider))return url.origin===location.origin&&url.pathname==='/nexus/open-film-player.html'&&(!url.search||(()=>{try{const f=new URL(url.searchParams.get('file'));return validCommonsFilm(f.href)||f.origin==='https://video.blender.org'&&/^\/(?:static\/webseed|static\/streaming-playlists\/hls|download\/videos)\/[A-Za-z0-9_./-]+\.mp4$/.test(f.pathname)&&!f.search&&!f.hash}catch{return false}})())?url.href:null;if(url.protocol!=='https:'||url.username||url.password||url.port)return null;const rules={archive:['archive.org',/^\/embed\/[A-Za-z0-9_.-]+$/],vimeo:['player.vimeo.com',/^\/video\/\d+$/],peertube:['video.blender.org',/^\/videos\/embed\/[a-f0-9-]{36}$/i],dailymotion:['geo.dailymotion.com',/^\/player\/[A-Za-z0-9]+\.html$/]};const r=rules[ep.provider];return r&&url.hostname===r[0]&&r[1].test(url.pathname)?url.href:null}catch{return null}}
 let posterReview = defaultPosterReview;
 let externalRows=[],screenings=[],screeningMetadata={},screeningArchive=null,isolatedArchive=false,screeningsPartial=false,externalStatus={},externalAt=0,externalLoading=null;
 async function external(force){
  if(!force&&externalAt&&Date.now()-externalAt<catalogueRefreshMs)return externalRows;
  if(externalLoading)return externalLoading;
  externalLoading=(async()=>{
   try{
    const [licensed,screened]=await Promise.allSettled([getJSON('/api/sb-watch-sources'+(force?'?view='+(Math.floor(Date.now()/60000)):'')),getJSON('/api/sb-screenings')]);
    if(licensed.status==='fulfilled'){
     const d=licensed.value;
     if(d.posterReview?.approved && Array.isArray(d.posterReview.blocked)){
      posterReview={approved:{...defaultPosterReview.approved,...d.posterReview.approved},blocked:[...defaultPosterReview.blocked,...d.posterReview.blocked]};
     }
     const incoming=(d.collections||[]).filter(x=>x.individual?extraSrc(x.sampleEpisode||{}):Array.isArray(x.embeddedEpisodes)&&x.embeddedEpisodes.some(extraSrc));
     externalRows=d.policy==='modern-2020'?incoming:d.partial?[...new Map([...externalRows,...incoming].map(x=>[x.id,x])).values()]:incoming;
     externalStatus=d.providers||{};
     isolatedArchive=d.storage==='isolated-snapshot';
     if(d.screeningVault&&Date.parse(d.screeningVault.validUntil)>Date.now())screeningArchive=d.screeningVault;
     if(screeningArchive&&Date.parse(screeningArchive.validUntil)<=Date.now())screeningArchive=null;
    }
    if(screened.status==='fulfilled'){
     screenings=Array.isArray(screened.value.collections)?screened.value.collections:[];
     screeningMetadata=screened.value.mediaMetadata||{};
    }
    screeningsPartial=screened.status==='rejected'||Boolean(screened.value?.partial);
    if(licensed.status==='fulfilled'||screened.status==='fulfilled'){
     externalAt=Date.now();
     root.dispatchEvent(new Event('sb-watch-catalogue-ready'));
    }
   }finally{externalLoading=null}
   return externalRows;
  })();
  return externalLoading;
 }
 function mergeExternal(rows,g){
  const shorts=x=>x.sampleEpisode?.short===true||!x.individual&&x.group==='movies'&&/^short films$/i.test(x.title);
  const blocked=x=>[x.title,x.metadata?.title,...(Array.isArray(x.metadata?.genres)?x.metadata.genres:[])].some(value=>typeof value==='string'&&/\b(?:hentai|ecchi)\b|هنتاي|إيتشي|ايتشي/iu.test(value));
  const matchesGroup=x=>{
   if(g==='all'||(x.groups||[x.group]).includes(g))return true;
   if(x.group!=='western')return false;
   return (g==='british'&&x.publisher==='Midsomer Murders')||
    (g==='american'&&x.publisher==='Highway to Heaven');
  };
  const allowed=x=>!blocked(x)&&(g==='shorts'?shorts(x):!shorts(x)&&matchesGroup(x));
  const official=[...new Map([...(screeningArchive?.collections||[]),...screenings].map(x=>[x.screening,x])).values()].filter(allowed);
  const canonical=x=>String(x.title||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const officialTitles=new Set(official.map(canonical));
  const original=rows.filter(x=>!x.provider&&!x.screening&&allowed(x)&&!officialTitles.has(canonical(x)));
  const knownYouTube=new Set([...original,...official].flatMap(x=>[x.id,x.sampleEpisode?.id]).filter(validId));
  const additional=externalRows.filter(x=>allowed(x)&&(!validId(x.sampleEpisode?.mirrorYoutubeId)||!knownYouTube.has(x.sampleEpisode.mirrorYoutubeId)));
  const unique=new Map();
  for(const row of [...official,...original,...additional.map(row=>{
   const metadata=screeningMetadata[row.title+'|'+row.releaseYear];
   return metadata?{...row,metadata,image:metadata.image||row.image}:row;
  })]){
   const key=row.workKey||(validId(row.id)?row.id:row.group+'|'+row.id);
   if(!unique.has(key))unique.set(key,row);
  }
  return [...unique.values()].sort((a,b)=>(Number(b.releaseYear)||0)-(Number(a.releaseYear)||0)||Number(Boolean(b.arabic))-Number(Boolean(a.arabic)));
 }
 const visible=()=>!root.hidden&&root.closest('.page')?.classList.contains('show')&&!document.hidden;
 const getJSON=async path=>{const r=await fetch(path,{signal:AbortSignal.timeout(65000)});if(!r.ok)throw Error('http');const d=await r.json();if(d.status!=='connected')throw Error(d.reason||d.status||'unavailable');return d};
 function stop(hide=true){persistPosition(true);leaveMini();audioButton.hidden=true;autoplayBox.hidden=true;volume.hidden=true;previousEpisode.hidden=true;nextEpisode.hidden=true;clearTimeout(timer);timer=null;clearInterval(probe);playbackStart=null;youtubeState=null;verified=false;if(!nativeVideo.hidden||nativeVideo.hasAttribute('src')){nativeVideo.pause();nativeVideo.removeAttribute('src');nativeVideo.load();nativeVideo.hidden=true}nativePlayBtn.hidden=true;video.hidden=false;video.src='about:blank';video.removeAttribute('sandbox');video.title='Official video player';episode=null;if(hide)playerBox.hidden=true}
 function fail(){
  if(!episode)return;
  const id=episode.id;
  rejected.add(id);stop(false);
  playStatus.textContent=t('تعذّر تشغيل الفيديو داخل الموقع.','The video could not play in the site.');
  if(validId(id)){
   const source=n('a','',t('افتح على YouTube','Open on YouTube'));
   source.href='https://www.youtube.com/watch?v='+id;
   source.target='_blank';source.rel='noopener noreferrer';
   playStatus.append(' · ',source);
  }
  drawEpisodes();
 }
 let muted=true,lastTime=0,lastSave=0,resumeAt=0,miniTimer=null,miniUntil=0,miniAncestors=[];
 const ytCommand=(func,args=[])=>video.contentWindow?.postMessage(JSON.stringify({event:'command',func,args,id:'inf-watch'}),'https://www.youtube.com');
 const supportsAudio=()=>episode&&(!nativeVideo.hidden||!episode.provider);
 function applyAudio(){
  if(!supportsAudio())return;
  const value=Number(volume.value);
  if(!nativeVideo.hidden){nativeVideo.volume=value/100;nativeVideo.muted=muted;}
  else{ytCommand('setVolume',[value]);ytCommand(muted?'mute':'unMute');}
 }
 function setMuted(value){
  muted=value;audioButton.textContent=muted?t('تشغيل الصوت','Unmute'):t('كتم الصوت','Mute');
  audioButton.setAttribute('aria-pressed',String(muted));applyAudio();
 }
 function configureAudio(){
  const supported=supportsAudio();
  audioButton.hidden=!supported;volume.hidden=!supported;
  volume.setAttribute('aria-label',t('مستوى الصوت','Volume'));
  setMuted(true);
 }
 function persistPosition(force=false){
  if(!episode||!supportsAudio())return;
  const time=nativeVideo.hidden?lastTime:nativeVideo.currentTime;
  if(!Number.isFinite(time)||time<3||!nativeVideo.hidden&&Number.isFinite(nativeVideo.duration)&&time>=nativeVideo.duration-3||(!force&&Date.now()-lastSave<5000))return;
  const saved=read('watch-positions',{});const old=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};
  const rows=Object.entries(old).filter(([id])=>id!==episode.id).slice(-149);
  save('watch-positions',Object.fromEntries([...rows,[episode.id,Math.round(time)]]));
  lastSave=Date.now();
 }
 function completePlayback(){
  if(!episode)return;
  lastTime=0;
  const saved=read('watch-positions',{});const old=saved&&typeof saved==='object'&&!Array.isArray(saved)?saved:{};delete old[episode.id];save('watch-positions',old);
  if(autoplayOption.checked&&!miniTimer&&followingEpisode())play(followingEpisode());
 }
 nativeVideo.addEventListener('loadedmetadata',()=>{if(resumeAt>0&&resumeAt<nativeVideo.duration-5){nativeVideo.currentTime=resumeAt;resumeAt=0}});
 nativeVideo.addEventListener('timeupdate',()=>persistPosition());
 nativeVideo.addEventListener('ended',completePlayback);
 nativeVideo.addEventListener('volumechange',()=>{if(!nativeVideo.hidden&&muted!==nativeVideo.muted){muted=nativeVideo.muted;audioButton.textContent=muted?t('تشغيل الصوت','Unmute'):t('كتم الصوت','Mute');audioButton.setAttribute('aria-pressed',String(muted));}});
 function adjacent(direction){
  const i=episodes.findIndex(e=>e.id===episode?.id);
  if(i<0)return null;
  return (direction>0?episodes.slice(i+1):episodes.slice(0,i).reverse()).find(e=>!rejected.has(e.id))||null;
 }
 const followingEpisode=()=>adjacent(1);
 function updateNextEpisode(){
  nextEpisode.textContent=followingEpisode()?.part?t('الجزء التالي','Next part'):t('الحلقة التالية','Next episode');
  previousEpisode.textContent=t('السابق','Previous');previousEpisode.hidden=!adjacent(-1);
  nextEpisode.hidden=!followingEpisode();autoplayBox.hidden=!followingEpisode();
  autoplayLabel.textContent=t('التشغيل التالي تلقائيًا','Autoplay next');
 }
 function markParentMini(value){
  try{
   if(window.frameElement?.id!=='nexus-content')return;
   const outer=window.parent.document;
   outer.documentElement.classList.toggle('inf-watch-mini-shell',value);
   document.documentElement.classList.toggle('inf-watch-mini-home',value&&outer.getElementById('nexus-section')?.hidden===true);
  }catch{}
 }
 function leaveMini(){
  if(!miniTimer)return;
  clearInterval(miniTimer);miniTimer=null;miniBar.hidden=true;
  playerBox.classList.remove('inf-watch-mini');
  for(const node of miniAncestors)node.classList.remove('inf-mini-ancestor');
  miniAncestors=[];markParentMini(false);
 }
 function enterMini(){
  if(miniTimer){markParentMini(true);return;}if(!episode||playerBox.hidden)return;
  miniUntil=Date.now()+10000;
  for(let node=playerBox.parentElement;node&&node!==document.body;node=node.parentElement){
   miniAncestors.push(node);node.classList.add('inf-mini-ancestor');if(node.classList.contains('page'))break;
  }
  playerBox.classList.add('inf-watch-mini');miniBar.hidden=false;markParentMini(true);
  miniReturn.textContent=t('العودة إلى المشاهدة','Return to playback');
  const tick=()=>{markParentMini(true);const seconds=Math.ceil((miniUntil-Date.now())/1000);if(seconds<=0){stop();return;}miniClock.textContent=t('إغلاق المشغّل خلال ','Player closes in ')+seconds+t(' ث','s');};
  miniTimer=setInterval(tick,250);tick();
 }
 function returnToWatch(){
  leaveMini();
  try{if(window.frameElement?.id==='nexus-content')window.parent.location.hash='section=movies'}catch{}
  window.dispatchEvent(new Event('sb-watch-mini-return'));
  playerBox.scrollIntoView({block:'start'});
 }
 function play(ep){if(ep.provider){const src=extraSrc(ep);if(!src)return;const file=ep.provider==='wikimedia'?new URL(src).searchParams.get('file'):null;if(ep.provider==='wikimedia'&&(!file||!validCommonsFilm(file)))return;stop(false);episode=ep;lastTime=0;lastSave=0;resumeAt=Number(read('watch-positions',{})?.[ep.id])||0;playerBox.hidden=false;label.textContent=selected.title+' · '+ep.title;if(file){video.hidden=true;nativeVideo.hidden=false;nativePlayBtn.hidden=false;updateNativeButton();nativeVideo.src=file;configureAudio()}else{video.title=ep.provider+' player';if(ep.provider==='videojs')video.setAttribute('sandbox','allow-scripts');const embedded=new URL(src);if(ep.provider==='vimeo'||ep.provider==='peertube')embedded.searchParams.set('muted','1');video.src=embedded.href;configureAudio()}playStatus.textContent=t('المصدر: ','Source: ')+ep.publisher+' · '+ep.provider+' · '+ep.license+' · '+t('اضغط التشغيل داخل المشغل؛ التوفر حسب المصدر.','Press play in the player; availability depends on the source.');if(ep.provider==='wikimedia'&&['https://creativecommons.org/licenses/by/3.0/','https://creativecommons.org/licenses/by/4.0/'].includes(ep.licenseUrl)){playStatus.append(' · ');const rights=n('a','',ep.license);rights.href=ep.licenseUrl;rights.target='_blank';rights.rel='noopener noreferrer';playStatus.append(rights);try{const origin=new URL(ep.sourceUrl);if(origin.origin==='https://commons.wikimedia.org'&&/^\/wiki\/File(?::|%3A)[^/]+$/i.test(origin.pathname)){const credit=n('a','',t('صفحة العمل ونسب الحقوق','Source and attribution'));credit.href=origin.href;credit.target='_blank';credit.rel='noopener noreferrer';playStatus.append(' · ',credit)}}catch{}}playerBox.scrollIntoView({block:'start'});return}if(!validId(ep.id)||rejected.has(ep.id))return;stop(false);episode=ep;lastTime=0;lastSave=0;resumeAt=Number(read('watch-positions',{})?.[ep.id])||0;updateNextEpisode();playerBox.hidden=false;configureAudio();label.textContent=selected.title+' · '+ep.title;playStatus.textContent=t('جارٍ التحقق من التشغيل داخل الموقع…','Checking in-site playback…');video.src='https://www.youtube.com/embed/'+ep.id+'?autoplay=0&mute=1&rel=0&playsinline=1&cc_load_policy=1&cc_lang_pref=ar&enablejsapi=1&origin='+encodeURIComponent(location.origin);probe=setInterval(()=>{video.contentWindow?.postMessage(JSON.stringify({event:'listening',id:'inf-watch',channel:'widget'}),'https://www.youtube.com');for(const e of ['onReady','onStateChange','onError'])video.contentWindow?.postMessage(JSON.stringify({event:'command',func:'addEventListener',args:[e],id:'inf-watch'}),'https://www.youtube.com')},1000);timer=setTimeout(fail,35000);playerBox.scrollIntoView({block:'start'})}
 let playbackStart=null, youtubeState=null;
 window.addEventListener('message',event=>{
  if(event.source!==video.contentWindow||event.origin!=='https://www.youtube.com'||!episode)return;
  let d;
  try{d=typeof event.data==='string'?JSON.parse(event.data):event.data}catch{return}
  if(d?.event==='onError'){fail();return}
  if(d?.event==='onReady'&&!verified){
   clearTimeout(timer);timer=null;applyAudio();
   if(resumeAt>0){ytCommand('seekTo',[resumeAt,true]);resumeAt=0;}
   playStatus.textContent=t('اضغط التشغيل داخل مشغّل YouTube.','Press play in the YouTube player.');
  }
  const info=d?.event==='infoDelivery'?d.info:null;
  const state=d?.event==='onStateChange'?d.info:info?.playerState;
  if(Number.isInteger(state))youtubeState=state;
  if(!verified&&(youtubeState===1||youtubeState===3)&&!timer){
   playStatus.textContent=t('جارٍ تحميل الفيديو من YouTube…','Buffering video from YouTube…');
   timer=setTimeout(fail,35000);
  }
  if(!verified&&(state===0||state===2)){
   clearTimeout(timer);timer=null;playbackStart=null;
  }
  if(Number.isFinite(info?.currentTime)){
   lastTime=info.currentTime;
   if(!verified&&youtubeState===1){
    if(playbackStart===null||lastTime<playbackStart)playbackStart=lastTime;
    if(lastTime-playbackStart>=0.25){
     verified=true;clearTimeout(timer);timer=null;clearInterval(probe);
     playStatus.textContent=t('يعمل داخل الموقع · المصدر الرسمي','Playing in-site · official source');
     const progress=read('turkish-progress',{});
     if(progress&&typeof progress==='object'){progress[selected.id]=episode.id;save('turkish-progress',progress)}
    }
   }
   if(verified)persistPosition();
  }
  if(d?.event==='onStateChange'&&state===0&&verified)completePlayback();
 });
 nativeVideo.addEventListener('error',()=>{if(!nativeVideo.hidden&&episode?.provider==='wikimedia')playStatus.textContent=t('تعذر تحميل الفيلم داخل الموقع. جرّب مجددًا أو اختر عنوانًا آخر.','Could not load this film in the player. Retry or choose another title.');});
 document.addEventListener('sb-infinity-watch-stop',()=>{stop();episodeRequest++});window.addEventListener('pagehide',()=>stop());
 function drawEpisodes(){episodeList.replaceChildren();if(!selected)return;updateNextEpisode();const prev=read('turkish-progress',{})?.[selected.id];const playable=episodes.filter(e=>!rejected.has(e.id));const multipart=playable.some(e=>e.part);const episodeCount=multipart?new Set(playable.map(e=>(e.season||0)+':'+e.number)).size:playable.length;for(const ep of playable){const b=button((prev===ep.id?'▶ ':'')+(ep.season?t('الموسم ','Season ')+ep.season+' · ':'')+ep.title+(ep.arabic?t(' · العربية',' · Arabic'):''),()=>play(ep));b.className='inf-turkish-ep';episodeList.append(b)}episodeStatus.textContent=(['movies','anime-movies'].includes(selected.group)?t('الأفلام المتاحة وفق فحص المصدر: ','Source-eligible films: '):t('الحلقات المتاحة وفق فحص المصدر: ','Source-eligible episodes: '))+episodeCount+(multipart?' · '+playable.length+t(' جزء',' parts'):'')+(selected.count?' / '+selected.count+' '+t('عنصر في قائمة الناشر','publisher playlist items'):'')+(loadingEpisodes?' · '+t('جارٍ التحميل…','Loading…'):'');if(!playable.length&&!loadingEpisodes&&!next)episodeList.append(n('p','inf-note',t('لا توجد فيديوهات مطابقة لشروط التضمين في السعودية في الصفحات المفحوصة.','No videos meeting Saudi embedding conditions in checked pages.')));moreEpisodes.textContent=t('تحميل الصفحة التالية','Load next page');moreEpisodes.hidden=!next||loadingEpisodes;showAllEpisodes.textContent=t('تحميل جميع الصفحات المتبقية','Load all remaining pages');showAllEpisodes.hidden=!next||loadingEpisodes}
 function sortSeriesEpisodes(){if(!['movies','anime-movies'].includes(selected.group)&&!selected.directUploads)episodes.sort((a,b)=>(a.season||0)-(b.season||0)||(a.number||Infinity)-(b.number||Infinity)||(a.part||0)-(b.part||0)||Number(Boolean(b.arabic))-Number(Boolean(a.arabic))||String(a.publishedAt||'').localeCompare(String(b.publishedAt||'')))}
 function episodesURL(work,cursor=''){const query=cursor?'&cursor='+encodeURIComponent(cursor):'';return work.screening?'/api/sb-screenings?work='+encodeURIComponent(work.screening)+(cursor?'':'&sample=1')+query:'/api/sb-infinity-watch?mode=episodes&id='+encodeURIComponent(work.id)+(work.group?'&group='+encodeURIComponent(work.group):'')+query}
 async function loadEpisodes(reset){if(!selected||loadingEpisodes)return false;const id=selected.id,seq=episodeRequest;let cursor=reset?'':next;if(!reset&&!cursor)return false;loadingEpisodes=true;retryEpisodes.hidden=true;drawEpisodes();try{const k=id+'|'+selected.group+'|'+cursor;let d=episodePages.get(k);if(!d||Date.now()-d.at>=86400000){d={data:await getJSON(episodesURL(selected,cursor)),at:Date.now()};episodePages.set(k,d);while(episodePages.size>300)episodePages.delete(episodePages.keys().next().value)}if(seq!==episodeRequest||selected?.id!==id)return false;const data=d.data;if(data.partial)episodePages.delete(k);const existing=episodes;episodes=[...new Map([...existing,...(Array.isArray(data.episodes)?data.episodes.filter(e=>validId(e.id)):[])].map(e=>[e.id,e])).values()];sortSeriesEpisodes();next=typeof data.next==='string'&&data.next!==cursor?data.next:'';episodeUpdatedAt=Date.now();if(data.partial){playStatus.textContent=t('تعذر فحص بعض الصفحات. الحلقات المؤكدة ما زالت متاحة أدناه.','Some source pages could not be checked. Confirmed episodes remain listed below.');retryEpisodes.textContent=t('إعادة محاولة تحميل الحلقات','Retry loading episodes');retryEpisodes.hidden=false;}return true}catch{if(seq===episodeRequest){playStatus.textContent=t('تعذر تحديث الحلقات من المصدر. جرّب مرة أخرى.','Unable to load episodes from the source. Try again.');retryEpisodes.textContent=t('إعادة محاولة تحميل الحلقات','Retry loading episodes');retryEpisodes.hidden=false;}return false}finally{if(seq===episodeRequest){loadingEpisodes=false;drawEpisodes()}}}
 async function loadAllEpisodes(){const seq=episodeRequest;const seen=new Set();while(next&&seq===episodeRequest&&visible()&&!seen.has(next)){seen.add(next);if(!await loadEpisodes(false))break}}
 async function open(x,target,series=x){stop();editionBox.hidden=true;if(series.editions?.length)showEditions(series,x);if(x.editions?.length){episodeRequest++;loadingEpisodes=false;selected=x;episodes=[];next='';playerBox.hidden=false;label.textContent=x.title;playStatus.textContent=t('اختر الموسم أو نسخة المشاهدة.','Choose a season or viewing edition.');retryEpisodes.hidden=true;episodeStatus.textContent='';episodeList.replaceChildren();moreEpisodes.hidden=showAllEpisodes.hidden=true;playerBox.scrollIntoView({block:'start'});return;}episodeRequest++;loadingEpisodes=false;retryEpisodes.hidden=true;selected=x;if(x.screening==='shield-hero'){const info=n('a','inf-button',t('صفحة العمل لدى Crunchyroll','Series page on Crunchyroll'));info.href='https://www.crunchyroll.com/ar/series/G6W4QKX0R/the-rising-of-the-shield-hero';info.target='_blank';info.rel='noopener noreferrer';editionBox.replaceChildren(info);editionBox.hidden=false;}const stored=x.screening&&screeningArchive?.episodes?.[x.screening];episodes=[...new Map([...(Array.isArray(x.sampleEpisodes)?x.sampleEpisodes:[]),...(Array.isArray(stored)?stored:[])].filter(e=>validId(e.id)).map(e=>[e.id,e])).values()];next='';label.textContent=x.metadata?.title||x.title;playerBox.hidden=false;playStatus.textContent=t('اختر حلقة أو فيلمًا. التشغيل داخل الموقع فقط.','Choose an episode or movie. In-site playback only.');playerBox.scrollIntoView({block:'start'});if(x.provider&&Array.isArray(x.embeddedEpisodes)){episodes=x.embeddedEpisodes.filter(extraSrc);drawEpisodes();return}if(x.individual&&(x.provider?extraSrc(x.sampleEpisode||{}):validId(x.sampleEpisode?.id))&&x.sampleEpisode.id===x.id){episodes=[x.sampleEpisode];drawEpisodes();play(x.sampleEpisode);return}if(x.legacy&&!x.individual&&/^PL[A-Za-z0-9_-]{12,100}$/.test(x.id)){const b=button(t('فتح قائمة الحلقات الأصلية في المشغل','Open original publisher playlist'),()=>{stop(false);playerBox.hidden=false;video.src='https://www.youtube.com/embed/videoseries?list='+encodeURIComponent(x.id)+'&rel=0&playsinline=1';playStatus.textContent=t('قائمة الناشر المحفوظة؛ التوفر حسب يوتيوب.','Saved publisher playlist; availability depends on YouTube.')});episodeList.replaceChildren(b);episodeStatus.textContent=t('رابط قديم محفوظ؛ لم تعد الحلقات مفحوصة حاليًا.','Saved legacy link; episodes not currently revalidated.');moreEpisodes.hidden=true;showAllEpisodes.hidden=true;return}if(stored?.length)sortSeriesEpisodes();drawEpisodes();if(target&&episodes.some(e=>e.id===target.id))play(target);if(stored?.length){episodeUpdatedAt=Date.now();retryEpisodes.textContent=t('تحديث الحلقات من المصدر','Refresh episodes from the source');retryEpisodes.hidden=false;return}await loadEpisodes(true);const seq=episodeRequest;for(let i=0;i<9&&next&&seq===episodeRequest&&visible();i++){if(!await loadEpisodes(false))break}}
 function oldestSourceDate(responses){
  const dates=responses.map(value=>Date.parse(value.updatedAt)).filter(Number.isFinite);
  return dates.length?new Date(Math.min(...dates)).toISOString():null;
 }
 async function expand(force=false){if(loading&&!force)return;const seq=++request,g=group;const saved=catalogues.get(g);if(!force&&saved&&Date.now()-saved.at<catalogueRefreshMs){loading=true;await external(false);if(g!==group||seq!==request)return;loading=false;collections=mergeExternal(saved.collections,g);loadedAt=saved.updatedAt;partial=saved.partial;lastError='';render();return}loading=true;lastError='';lastAttempt=Date.now();render();const additional=external(force).then(()=>{if(seq===request){collections=mergeExternal(collections,g);render()}});try{let d;if(g==='all'){const keys=existingGroups;const data=await Promise.allSettled(keys.map(k=>getJSON('/api/sb-infinity-watch?mode=catalog&group='+k)));const ok=data.filter(r=>r.status==='fulfilled').map(r=>r.value);if(!ok.length)throw Error('unavailable');const rows=ok.flatMap(x=>Array.isArray(x.collections)?x.collections:[]);const seen=new Set();d={collections:rows.filter(x=>!seen.has(x.group+'|'+x.id)&&seen.add(x.group+'|'+x.id)),partial:ok.length!==keys.length||ok.some(x=>x.partial),updatedAt:oldestSourceDate(ok)}}else {
 const sourceGroup=g==='american'||g==='british'?'western':g;
 d=existingGroups.includes(sourceGroup)?await getJSON('/api/sb-infinity-watch?mode=catalog&group='+encodeURIComponent(sourceGroup)):{collections:[],updatedAt:null};
 }await additional;if(seq!==request)return;const incoming=(Array.isArray(d.collections)?d.collections:[]).filter(x=>typeof x.id==='string'&&typeof x.title==='string');collections=[...new Map([...(saved?.collections||[]),...incoming].map(x=>[x.group+'|'+x.id,x])).values()];collections=mergeExternal(collections,g);loadedAt=Date.parse(d.updatedAt)||0;partial=Boolean(d.partial);catalogues.set(g,{collections,updatedAt:loadedAt,at:Date.now(),partial})}catch(e){if(seq===request){await additional;if(seq!==request)return;lastError=e.message;collections=mergeExternal(saved?.collections||[],g);loadedAt=saved?.updatedAt||0}}finally{if(seq===request){loading=false;render()}}}
 function switchRegion(g){if(g===group)return;stop();episodeRequest++;loadingEpisodes=false;selected=null;episodes=[];next='';request++;loading=false;group=g;collections=[];loadedAt=0;visibleCount=36;search.value='';expand()}
 function showEditions(series,selectedEdition){
  const heading=n('p','',t('المواسم ونسخ المشاهدة','Seasons and viewing editions'));
  const editions=[...series.editions].sort((a,b)=>(a.season||0)-(b.season||0)||Number(Boolean(b.arabic))-Number(Boolean(a.arabic)));
  editionBox.replaceChildren(heading);
  for(const item of editions){
   const title=item.season?t('الموسم ','Season ')+item.season:[item.arabic?t('دبلجة عربية','Arabic dub'):t('النسخة الأصلية','Original audio'),item.quality].filter(Boolean).join(' · ');
   const source=button(title+' · '+item.publisher,()=>open(item,null,series));
   source.setAttribute('aria-pressed',String(item.id===selectedEdition.id));
   editionBox.append(source);
  }
  editionBox.hidden=false;
 }
 function thumbnail(work){
  const img=n('span','inf-picture inf-turkish-poster');
  const fallback=()=>img.replaceChildren(n('span','inf-placeholder',work.title));
  const key=work.screening?'screening:'+work.screening:work.id;
  const sourceKey=work.id;
  const approved=posterReview.approved;
  const choices=[key,sourceKey].filter(value=>Object.hasOwn(approved,value)).map(value=>approved[value]);
  const candidate=choices.find(url=>url&&!blockedWatchImage(url)&&!blockedWatchImage(url,posterReview.blocked));
  const blocked=blockedWatchImage(candidate)||blockedWatchImage(candidate,posterReview.blocked);
  if(typeof candidate!=='string'||blocked||!/^https:\/\/(?:image\.tmdb\.org|i\.ytimg\.com|thumb\.wikimedia\.org)\//.test(candidate)){
   fallback();
   return img;
  }
  const poster=n('img');poster.alt='';poster.loading='lazy';poster.decoding='async';poster.referrerPolicy='no-referrer';
  poster.addEventListener('load',()=>img.classList.add('ready'),{once:true});
  poster.addEventListener('error',fallback,{once:true});poster.src=candidate;
  img.append(poster);
  return img;
 }
 let recentExpanded=false;
 function renderRecent(){
  recent.replaceChildren();
  const rows=(screeningArchive?.recent||[]).map(entry=>{
   const work=collections.find(row=>row.screening===entry.work_key) || (group==='all' ? screeningArchive?.collections?.find(row=>row.screening===entry.work_key):null);
   const ep=entry.video_id&&screeningArchive?.episodes?.[entry.work_key]?.find(item=>item.id===entry.video_id);
   return work&&(!entry.video_id||ep)?{entry,work,ep}:null;
  }).filter(Boolean);
  recent.hidden=false;
  if(!rows.length){
   recent.append(n('h4','',t('أضيف مؤخرًا','Recently added')),n('p','inf-note',t('سجل الإضافات غير متاح في هذه المعاينة.','The additions feed is unavailable in this preview.')));
   return;
  }
  const rail=n('div','inf-vault-rail');
  const seenWorks=new Set();
  const distinctWorks=rows.filter(({entry})=>{
   if(seenWorks.has(entry.work_key))return false;
   seenWorks.add(entry.work_key);
   return true;
  });
  const list=recentExpanded?rows:distinctWorks.slice(0,12);
  for(const {entry,work,ep} of list){
   const date=new Date(entry.added_at);
   const mark=Date.now()-date.getTime()<259200000?' · NEW':'';
   const season=ep?.season?t(' · الموسم ',' · Season ')+ep.season:'';
   const epLabel=ep?t(' · حلقة ',' · Episode ')+(ep.number||''):work.individual?t(' · فيلم',' · Film'):t(' · مسلسل',' · Series');
   const card=button('',()=>open(work,ep),'inf-vault-card');
   const when=date.toLocaleString(document.documentElement.lang==='ar'?'ar-SA-u-ca-gregory':'en-GB',{dateStyle:'short',timeStyle:'short',timeZone:'Asia/Riyadh'});
   card.append(thumbnail(work),n('span','',work.title+season+epLabel+' · '+when+mark));
   rail.append(card);
  }
  recent.append(n('h4','',t('أضيف مؤخرًا','Recently added')),rail);
  recent.append(button(t('اسأل لينا عن الإضافات','Ask Lina about additions'),()=>{
   const verified=rows.slice(0,12).map(({work,ep})=>work.title+(ep?.number?' · '+t('الحلقة ','Episode ')+ep.number:'')).join('، ');
   window.dispatchEvent(new CustomEvent('sb-infinity-lina',{detail:{prompt:t('هذه آخر الإضافات المؤكدة في مكتبة المشاهدة. لخّصيها دون إضافة أعمال غير مدرجة: ','These are the verified latest additions. Summarize only these works: ')+verified}}));
  }));
  if(rows.length>list.length||recentExpanded)recent.append(button(recentExpanded?t('عرض أقل','Show less'):t('عرض جميع الإضافات','Show all additions'),()=>{recentExpanded=!recentExpanded;renderRecent()}));
 }
 function render(){if(root.dataset.watchRegion!==group){root.dataset.watchRegion=group;root.dispatchEvent(new Event('sb-watch-region-changed'));}renderRecent();title.textContent='INFINITY WORLD WATCH';search.placeholder=t('ابحث في المسلسلات والأفلام الرسمية…','Search official series and films…');stopBtn.textContent=t('■ إيقاف وإغلاق','■ Stop & close');fullBtn.textContent=t('⛶ ملء الشاشة','⛶ Fullscreen');collectionBox.replaceChildren();for(const [g,labels] of Object.entries(regionLabels)){const b=button(t(...labels),()=>switchRegion(g));if(g===group){b.classList.add('selected');b.setAttribute('aria-pressed','true')}else b.setAttribute('aria-pressed','false');collectionBox.append(b)}const refresh=button(isolatedArchive?t('↻ مراجعة اللقطة','↻ Recheck snapshot'):t('↻ تحديث المكتبة','↻ Refresh library'),()=>expand(true));refresh.disabled=loading;collectionBox.append(refresh);list.replaceChildren();const q=search.value.trim().toLowerCase(),cards=watchCards(collections),rows=cards.filter(x=>[x.title,x.publisher,x.metadata?.title,...(x.editions||[]).map(entry=>entry.title)].join(' ').toLowerCase().includes(q));for(const x of rows.slice(0,visibleCount)){const card=n('article','inf-card'),openBtn=button('',()=>open(x),'inf-card-open');openBtn.append(thumbnail(x),n('strong','inf-card-title',x.metadata?.title||x.title),n('small','inf-meta',(x.releaseYear?x.releaseYear+' · ':'')+x.publisher+(x.metadata?' · TMDB':'')+(x.arabic?t(' · العربية',' · Arabic'):'')+' · '+(x.provider?x.provider+' · ':'')+(x.editions?t('مواسم ونسخ المشاهدة','Seasons and editions'):x.legacy?t('رابط محفوظ من المكتبة القديمة','Saved legacy link'):x.individual?(x.sampleEpisode?.isEpisode?t('حلقة','Episode'):x.sampleEpisode?.short?t('فيلم قصير كامل','Full short film'):t('فيلم كامل','Full movie')):(x.eligibleSampleCount?x.eligibleSampleCount+' '+t('متاح مبدئيًا','source-eligible'):x.count+' '+t('عنصر لدى الناشر','publisher items')))),n('small','inf-note',x.individual?t('▶ تشغيل داخل الموقع','▶ Play in site'):t('افتح لفحص الحلقات المتاحة للتشغيل','Open to verify playable episodes')));card.append(openBtn);if(x.id==='wikimedia:170417474'){const credit=n('a','inf-note',t('الصورة: Netflix · CC BY 4.0','Artwork: Netflix · CC BY 4.0'));credit.href='https://commons.wikimedia.org/wiki/File:Sol_Levante_paint_cut_043.png';credit.target='_blank';credit.rel='noopener noreferrer';card.append(credit);}list.append(card)}more.hidden=rows.length<=visibleCount;more.textContent=t('عرض المزيد','Show more')+' ('+Math.max(0,rows.length-visibleCount)+')';if(!list.children.length&&!loading)list.append(n('p','inf-empty',t('لا توجد قوائم مطابقة حاليًا.','No matching playlists currently.')));status.textContent=loading?t('جارٍ التحقق من المكتبة…','Checking the library…'):t('المكتبة: ','Library: ')+cards.length+t(' عمل أو قائمة',' titles or lists')+(isolatedArchive?t(' · لقطة المعاينة المحفوظة، تُراجع كل 12 ساعة أثناء فتح المكتبة',' · Saved preview snapshot, rechecked every 12 hours while the library is open'):t(' · مراجعة تلقائية كل 12 ساعة أثناء فتح المكتبة',' · Automatically checks every 12 hours while the library is open'))+(loadedAt?' · '+(isolatedArchive?t('تاريخ بيانات المصدر: ','Source data date: '):t('آخر تحديث: ','Last refresh: '))+new Date(loadedAt).toLocaleString(document.documentElement.lang==='ar'?'ar-SA':'en-GB',{timeZone:'Asia/Riyadh'}):'')+((partial||screeningsPartial)?' · '+t('بعض المصادر لم تكتمل','Some sources incomplete'):'')+(lastError?' · '+t('تعذر الاتصال ببعض البيانات','Source update unavailable'):'')+(Object.values(externalStatus).some(s=>s!=='connected')?' · '+t('بعض المشغلات الإضافية تحتاج إعدادًا أو لا تتصل','Some additional providers need setup or are unavailable'):'')}
 async function refreshOpenSeries(){if(!visible()||!selected||selected.legacy||selected.provider||selected.individual||loadingEpisodes||episodeRefreshBusy||Date.now()-episodeUpdatedAt<86400000)return;const x=selected,seq=episodeRequest;episodeRefreshBusy=true;try{const d=await getJSON(episodesURL(x));if(seq!==episodeRequest||selected!==x)return;const incoming=Array.isArray(d.episodes)?d.episodes.filter(e=>validId(e.id)):[];episodes=[...new Map([...episodes,...incoming].map(e=>[e.id,e])).values()];sortSeriesEpisodes();episodeUpdatedAt=Date.now();drawEpisodes()}catch{episodeUpdatedAt=Date.now()-21000000}finally{episodeRefreshBusy=false}}
 let wasVisible=false;function catalogueDue(){const cached=catalogues.get(group);return !cached||Date.now()-cached.at>=catalogueRefreshMs}
 function activate(){if(!visible())return;if(miniTimer)leaveMini();if(!wasVisible||catalogueDue())expand();wasVisible=true}
 const visibilityObserver=new MutationObserver(()=>{if(visible())activate();else{wasVisible=false;stop()}});visibilityObserver.observe(root,{attributes:true,attributeFilter:['hidden']});document.addEventListener('visibilitychange',()=>{if(visible())activate();else wasVisible=false});window.addEventListener('sb-page-opened',()=>{if(visible())activate();else wasVisible=false});setInterval(()=>{if(visible()&&catalogueDue()&&!loading&&Date.now()-lastAttempt>=300000)expand();refreshOpenSeries()},60000);new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});root.addEventListener('sb-watch-title',event=>{const title=event.detail?.title;if(typeof title!=='string'||title.length>130)return;switchRegion('all');search.value=title;visibleCount=36;render()});root.addEventListener('sb-watch-region',event=>{const g=event.detail?.group;if(Object.hasOwn(regionLabels,g))switchRegion(g)});render();activate();
 return ()=>[...externalRows,...(screeningArchive?.collections||[]),...screenings];
}
