'use strict';
const https=require('node:https');
const {AsyncLocalStorage}=require('node:async_hooks');const budget=new AsyncLocalStorage();let quotaBlockedUntil=0;
const key=()=>String(process.env.SB_YOUTUBE_API_KEY||'').trim();
const animeSources=[{id:'UCM5qb75ErC1JMmdgWjN8HJA',name:'Yuewen Animation'},{id:'UCQFyMGc6h30NMCd6HCk0ZPA',name:'Made By Bilibili'},{handle:'@TencentVideoAnimation',name:'Tencent Video Animation'},{handle:'@youkuanimation',name:'YOUKU Animation'},{id:'UCp78sLnyDlzlNmK9Tj1wo3A',name:'Crunchyroll MENA'},{handle:'@TMSAnimeJP',name:'TMS Anime Japan'},{handle:'@toeianimationofficial',name:'Toei Animation'},{handle:'@GundamInfo',name:'Gundam Official'},{handle:'@VIZ',name:'VIZ Media'},{handle:'@TMSAnime',name:'TMS Entertainment'},{id:'UCkVvAm5jb62IMIJQj4wPVGA',name:'TMS Japan'},{handle:'@spacetoonyoutube',name:'Spacetoon'},{handle:'@AnimeLog',name:'AnimeLog'},{handle:'@AniOneAsia',name:'Ani-One Asia'},{handle:'@MuseAsia',name:'Muse Asia'}];
animeSources.push(
 {id:'UCQe8YEJaNoqWQCiw0p6XjXg',name:'iQIYI Animation'},
 {id:'UCsj_CYajUSQ2ca8bYCMan9g',name:"It's Anime · REMOW"},
 {id:'UCZuVXrpKTUn_KEzRQgFgMWg',name:'Official Yu-Gi-Oh!'},
 {id:'UCyach7GHJDlXTv6h3fcNwqg',name:'Tezuka Productions Japan'},
 {id:'UCLGBzNvdJmFFVUlhRkv9L4A',name:'Tezuka Productions Official'},
 {handle:'@NipponAnimation',name:'Nippon Animation'},
 {id:'UC0OXPEQRKArB_EVyFMwDbAQ',name:'TV Tokyo Anime'},
 {handle:'@AnimeonTMSOfficialChannel',name:'Anime! On TMS'},
 {handle:'@gonzo',name:'GONZO'},
 {handle:'@chibimarukochannelofficial',name:'Chibi Maruko Channel'},
 {id:'UCOsFUU8EtJGDd6-AouF_MwQ',name:'Muse Hong Kong'},
 {handle:'@studio_pierrot',name:'Studio Pierrot'},
 {handle:'@toeianimationjp',name:'Toei Animation Japan'},
 {id:'UCR1r4GPUBvdI0EJBpxKYPQQ',name:'Pokémon Asia ENG'}
);
const animeGroups=['anime-movies','anime-series'];
const animeFilm=g=>g==='anime-movies';
const filmTitle=s=>/(?:full movie|full film|feature film|anime movie|the movie|full-length movie|劇場版|映画|电影|電影|完整版电影|فيلم كامل|فيلم أنمي)/i.test(s)&&!clips.test(s);
const isekaiTitle=s=>/(?:isekai|異世界|عالم آخر|عالم مواز|reincarnat|inuyasha|sword art online|overlord|konosuba|re:zero|slime|shield hero|no game no life|tanya the evil)/i.test(s);
const publishers=[
 ...animeSources.flatMap(p=>animeGroups.map(group=>({...p,group}))),
 {id:'UCiLjmA70t_77XFGj9UVOq_Q',name:'TRT Drama Arabic',group:'turkish'},
 {id:'UC9Tf8kJg0VWOLuiKFBEubBQ',name:'Medyapım Arabic',group:'turkish'},
 {id:'UCNkaXrZWZCP_lfsC6Ac-B0A',name:'Medyapım · Kadın',group:'turkish'},
 {id:'UCggikcuOX2ZA3QSW5XTegmA',name:'Aşk Mantık İntikam',group:'turkish'},
 {handle:'@atv',name:'ATV Türkiye',group:'turkish'},
 {handle:'@kanald',name:'Kanal D',group:'turkish'},
 {id:'UCVVXDVee0JZ2dlPYtpdTZVg',name:'FilmRise Television',group:'western'},
 {handle:'@MidsomerMurders',name:'Midsomer Murders',group:'western'},
 {handle:'@HighwaytoHeaven',name:'Highway to Heaven',group:'western'},
 {handle:'@KBSWorldTV',name:'KBS WORLD TV',group:'korean'},
 {id:'UCZrZaZM9IfX-uB-9yWf5gfQ',name:'iQIYI English',group:'chinese'},
 {id:'UCI70JGG0hJS306Q-hGWfB7Q',name:'YOUKU English',group:'chinese'},
 {handle:'@TencentVideo',name:'Tencent Video',group:'chinese'},
 {handle:'@WeTVEnglish',name:'WeTV English',group:'chinese'},
 {id:'UC8BzJM6_VbZTdiNLD4R1jxQ',name:'GMMTV',group:'thai'},
 {id:'UCGBzBkV-MinlBvHBzZawfLQ',name:'Movie Central',group:'movies'},
 {id:'UC8IHAQMuiJdY6ALuhG7iU8Q',name:'FilmRise Movies',group:'movies'}
];
publishers.push(...[{"group":"turkish","id":"UC9JMe_We017gYrRc7kZHgmg","name":"Show TV"},{"group":"turkish","id":"UCRLkLTN8ZtVBCmA6n8lhcUg","name":"Turkish Series in Arabic"},{"group":"turkish","id":"UCAxu041j9RHEWNV0HCBPQdg","name":"TRT Drama English"},{"group":"turkish","handle":"@startv","name":"Star TV"},{"group":"turkish","handle":"@nowtvturkiye","name":"NOW Türkiye"},{"group":"turkish","handle":"@UzakSehirDizi","name":"Uzak Şehir","singleSeries":true},{"group":"turkish","handle":"@dehatvdizisi","name":"Deha","singleSeries":true},{"group":"turkish","handle":"@LeylaDizi","name":"Leyla","singleSeries":true},{"group":"turkish","id":"UCObp-tfHXie6l1H0UIL3JVQ","name":"Gaddar","singleSeries":true},{"group":"turkish","handle":"@AileDizisi","name":"Aile","singleSeries":true},{"group":"turkish","id":"UCN5uB_vZCRnlTQIeHgjeMug","name":"Yargı","singleSeries":true},{"group":"turkish","id":"UCTAkwLbVzHxsbgsp6cRsPDg","name":"Çukur","singleSeries":true},{"group":"turkish","id":"UCo4pRMCvQXDqXgDChYzYw9Q","name":"Kara Sevda","singleSeries":true},{"group":"western","handle":"@ITVDrama","name":"ITV Drama"},{"group":"western","handle":"@BBCComedyGreats","name":"BBC Comedy Greats"},{"group":"western","handle":"@Channel4Comedy","name":"Channel 4 Comedy"},{"group":"korean","handle":"@MBCdrama","name":"MBC Drama"},{"group":"korean","handle":"@SBSWorld","name":"SBS World"},{"group":"chinese","id":"UCcLEMsxL1UYqz_CI8Y6Wrvg","name":"Huace Croton TV English"},{"group":"chinese","handle":"@MangoTVDrama","name":"Mango TV Drama"},{"group":"thai","handle":"@one31official","name":"one31"},{"group":"thai","handle":"@CHANGE2561","name":"CHANGE2561"},{"group":"movies","id":"UCravBlrXZFH19MJYdtHijSA","name":"Samuel Goldwyn Films"},{"group":"movies","id":"UCm5U4zqpahzyNXBv5ZT51Jw","name":"Mosfilm English"}]);
const filmGroup=g=>['movies','anime-movies'].includes(g);
const clean=(s,n=200)=>typeof s==='string'?s.replace(/[\x00-\x1f]/g,' ').trim().slice(0,n):'';
const videoId=s=>typeof s==='string'&&/^[\w-]{11}$/.test(s);
const channelId=s=>typeof s==='string'&&/^UC[\w-]{22}$/.test(s);
const playlistId=s=>typeof s==='string'&&/^(?:PL|UU|OLAK5uy_)[\w-]{10,100}$/.test(s);
const pageId=s=>typeof s==='string'&&/^[A-Za-z0-9_=-]{1,200}$/.test(s);
const numeric=s=>String(s||'').replace(/[٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c.charCodeAt(0)>1775?1776:1632)));
const clips=/(?:\b(?:sahneler|sahne|özet|tanıtım|fragman|trailer|teaser|promo|reaction|review)\b|预告|預告|花絮|片段|予告編|ダイジェスト|مشاهد|إعلان|اعلان|لقطات|ملخص|مقطع|كواليس|trailer|teaser|clips?|shorts|recap|highlight|preview|behind the scenes|fragman|sneak peek|best moments)/i;
const fullTitle=s=>/(?:الحلقات\s*(?:كاملة|الكاملة)|جميع الحلقات|كل الحلقات|الموسم|full episodes|full series|all episodes|complete series|season\s*\d+|tüm bölümler|bütün bölümler|tam bölümler|bölümler|full eps|complete episodes|全集|全話)/i.test(s)&&!clips.test(s);
const episodeTitle=s=>/(?:الحلقة|حلقة|episode|bölüm|ep\.?)\s*[:|.\-#]?\s*\d+|\d+\s*(?:الحلقة|episode|bölüm)|第\s*\d+\s*[集話话]|\bS\d+\s*E(?:P)?\.?\s*\d+|\bE\d{1,4}\b|\bfull episode\b/i.test(numeric(s))&&!clips.test(s);
const duration=s=>{const m=String(s||'').match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);return m?Number(m[1]||0)*3600+Number(m[2]||0)*60+Number(m[3]||0):0};
const paidTitle=s=>/(?:members?\s*[-– ]?only|members?\s+exclusive|exclusive\s+(?:for|to)\s+members|join\s+to\s+watch|membership\s+exclusive|VIP\s*(?:only|exclusive|episode)|会员抢先看|會員搶先看|会员专享|會員專享|会员限定|會員限定|会员抢先|會員搶先|会员独享|會員獨享|付费观看|付費觀看|メンバー限定|メンバーシップ限定|会員限定|會員專屬|会员专属|會員獨享|会員専用|members?\s+only|paid\s+members?|premium\s+members?|حصري\s+للأعضاء|خاص\s+بالأعضاء|للأعضاء\s+فقط|للمشتركين\s+فقط)/iu.test(s||'');
const accessible=v=>!paidTitle(v?.snippet?.title)&&!/(?:join\s+to\s+watch|members?\s+only|会员专享|會員專享|会员抢先|會員搶先|メンバー限定)/iu.test(v?.snippet?.title||'')&&v?.status?.privacyStatus==='public'&&v.status.embeddable===true&&(!v.contentDetails?.regionRestriction?.allowed||v.contentDetails.regionRestriction.allowed.includes('SA'))&&!v.contentDetails?.regionRestriction?.blocked?.includes('SA')&&!v.contentDetails?.contentRating?.ytRating;
const recorded=v=>accessible(v)&&!['upcoming','live'].includes(v?.snippet?.liveBroadcastContent);
const eligible=v=>recorded(v)&&duration(v.contentDetails?.duration)>=1200;
const isLive=v=>accessible(v)&&v.snippet?.liveBroadcastContent==='live'&&Boolean(v.liveStreamingDetails?.actualStartTime)&&!v.liveStreamingDetails?.actualEndTime;
function get(path,params){const b=budget.getStore();if(Date.now()<quotaBlockedUntil)return Promise.reject(Error('quotaExceeded'));if(b&&b.remaining<(path==='search'?100:1))return Promise.reject(Error('budget-exhausted'));if(b)b.remaining-=path==='search'?100:1;return new Promise((resolve,reject)=>{const u=new URL('https://www.googleapis.com/youtube/v3/'+path);for(const [k,v] of Object.entries(params))if(v!==undefined&&v!=='')u.searchParams.set(k,v);u.searchParams.set('key',key());let timer;const fail=(code='source-unavailable')=>{clearTimeout(timer);reject(Error(code))};let req;try{req=https.get(u,{headers:{Accept:'application/json'}},res=>{let size=0;const chunks=[];res.on('data',c=>{size+=c.length;if(size>6*1024*1024){req.destroy();fail()}else chunks.push(c)});res.on('error',()=>fail());res.on('end',()=>{clearTimeout(timer);if(res.statusCode!==200){let reason='';try{reason=JSON.parse(Buffer.concat(chunks).toString('utf8')).error?.errors?.[0]?.reason||''}catch{}if(['quotaExceeded','dailyLimitExceeded'].includes(reason))quotaBlockedUntil=Date.now()+3600000;return fail(['quotaExceeded','dailyLimitExceeded','keyInvalid','accessNotConfigured','forbidden'].includes(reason)?reason:'source-unavailable')}try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))}catch{fail()}})});req.on('error',()=>fail());timer=setTimeout(()=>{req.destroy();fail()},8000)}catch{fail()}})}
const cache=new Map(),pending=new Map();
async function cached(k,ttl,fn){const old=cache.get(k);if(old&&Date.now()-old.at<ttl)return old;if(!pending.has(k))pending.set(k,Promise.resolve().then(fn).then(value=>{const v={at:Date.now(),value};cache.set(k,v);while(cache.size>500)cache.delete(cache.keys().next().value);return v}).finally(()=>pending.delete(k)));return pending.get(k)}
const six=21600000,three=10800000;
async function resolve(p){if(p.id)return p;const r=await cached('handle:'+p.handle,7*86400000,()=>get('channels',{part:'id,snippet',forHandle:p.handle}));const x=r.value.items?.[0];if(!channelId(x?.id))throw Error('publisher-not-found');return {...p,id:x.id}}
async function pages(resource,params,max=3){let page='',items=[];for(let i=0;i<max;i++){const d=await get(resource,{...params,maxResults:'50',pageToken:page});items.push(...(d.items||[]));page=d.nextPageToken||'';if(!page)break}return {items,next:page}}
const unrelatedPlaylist=/(?:music bank|music festival|music video|dance practice|concert|soundtrack|listen page|variety show|award ceremony|behind the scenes|interviews?|official ost|karaoke|music playlist|أغاني|اغاني|حفلات|موسيقى|كواليس)/i;
const publicPlaylist=(x,p)=>playlistId(x.id)&&x.snippet?.channelId===p.id&&x.status?.privacyStatus==='public'&&x.contentDetails?.itemCount>0&&!clips.test(x.snippet?.title||'')&&!paidTitle(x.snippet?.title||'')&&!unrelatedPlaylist.test(x.snippet?.title||'');
function playlistInfo(x,p){return {id:x.id,title:clean(x.snippet?.title),publisher:p.name,channelId:p.id,group:p.group,count:x.contentDetails?.itemCount||0,image:clean(x.snippet?.thumbnails?.high?.url||x.snippet?.thumbnails?.medium?.url,400),description:clean(x.snippet?.description,300),publishedAt:clean(x.snippet?.publishedAt,40)}}
async function uploadCollection(p){const d=(await cached('channel:'+p.id,7*86400000,()=>get('channels',{part:'contentDetails,snippet',id:p.id}))).value;const ch=d.items?.[0],id=ch?.contentDetails?.relatedPlaylists?.uploads;if(!playlistId(id)||ch.id!==p.id)throw Error('uploads-unavailable');return {id,title:p.name+(p.singleSeries?'':filmGroup(p.group)?' · Individual films':' · Individual episodes'),publisher:p.name,channelId:p.id,group:p.group,count:0,image:clean(ch.snippet?.thumbnails?.high?.url||ch.snippet?.thumbnails?.medium?.url,400),description:'Official channel uploads, filtered individually',publishedAt:'',directUploads:true,singleSeries:!!p.singleSeries};}
async function publisherLists(p){p=await resolve(p);const uploads=await uploadCollection(p).catch(()=>null);const rows=(await cached('lists:'+p.id,six,()=>pages('playlists',{part:'snippet,contentDetails,status',channelId:p.id},2))).value;return {items:rows.items.filter(x=>publicPlaylist(x,p)).filter(x=>animeFilm(p.group)?/(?:movies?|films?|cinema|劇場版|映画|电影|電影|أفلام|فيلم)/i.test(x.snippet.title):p.group==='anime-series'?x.contentDetails.itemCount>=2&&!filmTitle(x.snippet.title):p.group==='movies'?/(?:movies|films|cinema|full movie)/i.test(x.snippet.title):fullTitle(x.snippet.title)||['western','korean','chinese','thai'].includes(p.group)&&x.contentDetails.itemCount>=2).map(x=>playlistInfo(x,p)).concat(uploads?[uploads]:[]),partial:Boolean(rows.next)||!uploads}}
async function allSettledLimit(items,limit,fn){const out=new Array(items.length);let i=0;await Promise.all(Array.from({length:Math.min(limit,items.length)},async()=>{while(i<items.length){const n=i++;try{out[n]={status:'fulfilled',value:await fn(items[n])}}catch(e){out[n]={status:'rejected',reason:e.message}}}}));return out}
const groups=['turkish','western','korean','chinese','thai','movies',...animeGroups];
async function catalogue(group){const all=publishers.filter(p=>p.group===group);const start=(Math.floor(Date.now()/six)*4)%all.length;const pp=Array.from({length:Math.min(4,all.length)},(_,i)=>all[(start+i)%all.length]);const results=await allSettledLimit(pp,4,publisherLists);if(!results.some(x=>x.status==='fulfilled'))throw Error(results[0]?.reason||'source-unavailable');const byId=new Map();for(const r of results)if(r.status==='fulfilled')for(const x of r.value.items)if(!byId.has(x.id))byId.set(x.id,x);let rows=[...byId.values()];let verificationPartial=false;if(groups.includes(group)){rows=rows.filter(x=>!/(?:kukuli|كوكولي|zafari|زفاري|spring festival activity list|الحلقات الأولى|first episodes|first episode collection)/i.test(x.title+' '+x.description));rows.sort((a,b)=>String(b.publishedAt).localeCompare(String(a.publishedAt)));const buckets=new Map();for(const x of rows){if(!buckets.has(x.channelId))buckets.set(x.channelId,[]);buckets.get(x.channelId).push(x)}const sample=[];for(const x of rows)if(x.directUploads)sample.push(x);for(let i=0;i<4;i++)for(const b of buckets.values())if(b[i]&&!sample.includes(b[i])&&(i<4||animeSources.slice(0,15).some(p=>p.name===b[i].publisher)))sample.push(b[i]);
 if(rows.length>sample.length)verificationPartial=true;
 const deadline=Date.now()+25000;
 const checked=await allSettledLimit(sample,10,async x=>{
  let cursor='',firstCursor=null,found=[],max=x.directUploads&&filmGroup(group)?4:2;
  for(let i=0;i<max;i++){
   if(Date.now()>deadline){verificationPartial=true;break}
   const d=await episodePage(x.id,cursor,group,x);
   if(d.episodes.length){if(firstCursor===null)firstCursor=cursor;found.push(...d.episodes);if(!filmGroup(group))break}
   cursor=d.next;if(!cursor)break;if(i===max-1)verificationPartial=true;
  }
  if(!found.length)return null;
  const unique=[...new Map(found.map(e=>[e.id,e])).values()];
  const collection={...x,sourceEligible:true,sampleEpisodes:unique,eligibleSampleCount:unique.length,firstCursor:firstCursor||'',image:unique[0].thumbnail||x.image,publishedAt:unique.map(e=>e.publishedAt).sort().pop()||x.publishedAt};
  return {collection,films:filmGroup(group)?unique:[]};
 });
 verificationPartial=verificationPartial||checked.some(x=>x.status==='rejected');
 const eligibleRows=checked.filter(x=>x.status==='fulfilled'&&x.value).map(x=>x.value);
 const checkedIds=new Set(eligibleRows.map(x=>x.collection.id));
 // Keep previous official non-anime playlist links discoverable; each episode is still verified before playback.
 const existing=rows.filter(x=>!x.directUploads&&!checkedIds.has(x.id));
 rows=[...eligibleRows.map(x=>x.collection),...existing];
 if(filmGroup(group)){
  const individual=new Map();
  for(const {collection:c,films} of eligibleRows)for(const e of films)if(!individual.has(e.id))individual.set(e.id,{id:e.id,title:e.title,publisher:c.publisher,channelId:c.channelId,group,count:1,image:e.thumbnail,publishedAt:e.publishedAt,sourceEligible:true,eligibleSampleCount:1,individual:true,sampleEpisode:e});
  rows.push(...individual.values());
 }
}return {sourceCount:all.length,scannedPublishers:pp.length,collections:rows.sort((a,b)=>animeGroups.includes(group)?String(b.publishedAt).localeCompare(String(a.publishedAt)):0),partial:all.length>pp.length||verificationPartial||results.some(x=>x.status==='rejected'||x.value?.partial),publishers:results.filter(x=>x.status==='fulfilled').length}}
function epNum(s){const t=numeric(s);return Number(t.match(/(?:الحلقة|حلقة|episode|bölüm|ep\.?)\s*[:|.\-#]?\s*(\d+)/i)?.[1]||t.match(/(\d+)\s*(?:الحلقة|episode|bölüm)|第\s*(\d+)\s*[集話话]/i)?.slice(1).find(Boolean)||t.match(/\bs\d+\s*e(?:p)?\.?\s*(\d+)/i)?.[1]||t.match(/\bE(\d{1,4})\b/i)?.[1]||0)}
async function verifiedPlaylist(id,requestedGroup){if(/^UU[\w-]{22}$/.test(id)&&groups.includes(requestedGroup)){const pp=publishers.filter(p=>p.group===requestedGroup);const resolved=await allSettledLimit(pp,4,resolve);const p=resolved.find(x=>x.status==='fulfilled'&&x.value.id==='UC'+id.slice(2))?.value;if(p){const uploads=await uploadCollection(p);if(uploads.id===id)return uploads;}throw Error('publisher-not-allowed');}const r=await get('playlists',{part:'snippet,contentDetails,status',id});const x=r.items?.[0];if(!x)throw Error('playlist-not-found');const candidatesForGroup=requestedGroup?publishers.filter(p=>p.group===requestedGroup):publishers;let p=candidatesForGroup.find(p=>p.id===x.snippet?.channelId);if(!p){const candidates=await Promise.allSettled(candidatesForGroup.filter(p=>p.handle).map(resolve));p=candidates.find(v=>v.status==='fulfilled'&&v.value.id===x.snippet?.channelId)?.value}if(!p||!publicPlaylist(x,p))throw Error('publisher-not-allowed');return playlistInfo(x,p)}
async function episodePage(id,cursor,requestedGroup,knownPlaylist){const p=knownPlaylist||(await cached('playlist:'+id+':'+(requestedGroup||''),six,()=>verifiedPlaylist(id,requestedGroup))).value;const r=(await cached('rawitems:'+id+':'+cursor,six,()=>get('playlistItems',{part:'snippet,contentDetails',playlistId:id,maxResults:'50',pageToken:cursor}))).value;const ids=[...new Set((r.items||[]).map(x=>x.contentDetails?.videoId).filter(videoId))];if(!ids.length)return {collection:p,episodes:[],next:r.nextPageToken||''};const detail=(await cached('rawvideos:'+ids.join(','),six,()=>get('videos',{part:'snippet,status,contentDetails',id:ids.join(',')}))).value;const byId=new Map((detail.items||[]).filter(v=>v.snippet?.channelId===p.channelId&& (p.group==='anime-series'?recorded(v)&&duration(v.contentDetails?.duration)>=600:eligible(v))&&!clips.test(v.snippet?.title||'')&&(animeFilm(p.group)?duration(v.contentDetails.duration)>=3600&&(filmTitle(v.snippet.title)||!p.directUploads&&filmTitle(p.title))&&!/(?:movie quality|movie.level|电影级|電影級|総集編|compilation|合集|全集|all episodes|season\s*\d+|episode\s*\d+|第\s*\d+\s*[話话集]|documentary|making of|メイキング)/iu.test(v.snippet.title):p.group==='movies'?duration(v.contentDetails.duration)>=3600&&(filmTitle(v.snippet.title)||/(?:\bmovie\b|\bfilm\b)/i.test(v.snippet.title)||!p.directUploads&&/(?:movies|films|cinema)/i.test(p.title))&&!episodeTitle(v.snippet.title)&&!/(?:documentary|compilation|making of|interview|concert|review)/i.test(v.snippet.title):p.group==='anime-series'?episodeTitle(v.snippet.title)||/(?:full episode|本編|第\s*\d+\s*[話话集]|\bEP\s*\d+|\bE\d+\b)/i.test(v.snippet.title)||!p.directUploads&&fullTitle(p.title)&&duration(v.contentDetails.duration)>=1200:episodeTitle(v.snippet.title)||!p.directUploads&&fullTitle(p.title)&&duration(v.contentDetails.duration)>=1200)).map(v=>[v.id,{id:v.id,title:clean(v.snippet.title),number:epNum(v.snippet.title),duration:duration(v.contentDetails.duration),captions:v.contentDetails.caption==='true',publishedAt:clean(v.snippet.publishedAt,40),thumbnail:clean(v.snippet.thumbnails?.high?.url||v.snippet.thumbnails?.medium?.url||'https://i.ytimg.com/vi/'+v.id+'/hqdefault.jpg',400)}]));return {collection:p,episodes:ids.map(id=>byId.get(id)).filter(Boolean),next:r.nextPageToken||''}}
const saudiSeeds=[{id:'eC4LfEVxvKg',name:'قناة القرآن الكريم',group:'saudi'},{id:'_XKTQFrEGUI',name:'قناة السنة النبوية',group:'saudi'},{id:'mn4DlkkqfAo',name:'الإخبارية السعودية',group:'saudi'}];
const news=[{id:'UCahpxixMCwoANAftn6IxkTg',name:'العربية',group:'arabic'},{id:'UCrj5BGAhtWxDfqbza9T9hqA',name:'الحدث',group:'arabic'},{id:'UCelk6aHijZq-GJBBB9YpReA',name:'BBC News عربي',group:'arabic'},{id:'UCdTyuXgmJkG_O8_75eqej-w',name:'France 24 Arabic',group:'arabic'},{id:'UCQfwfsi5VrQ8yKZ-UWmAEFg',name:'France 24 English',group:'world'}];
async function liveChannels(){const d=await get('videos',{part:'snippet,status,contentDetails,liveStreamingDetails',id:saudiSeeds.map(x=>x.id).join(',')});const seedMap=new Map((d.items||[]).map(v=>[v.id,v]));const direct=[],saudi=new Map();for(const x of saudiSeeds){const v=seedMap.get(x.id);if(!channelId(v?.snippet?.channelId))continue;if(isLive(v)){direct.push({...x,video:v})}saudi.set(v.snippet.channelId,{id:v.snippet.channelId,name:x.name,group:'saudi'})}
const foundByName=new Set(direct.map(x=>x.name));const searchPublishers=[...news,...saudi.values()].filter(x=>!foundByName.has(x.name));searchPublishers.push(...publishers.filter(p=>p.group==='movies'&&['Movie Central','FilmRise Movies'].includes(p.name)));const results=await allSettledLimit(searchPublishers,6,async p=>{const r=await get('search',{part:'snippet',channelId:p.id,eventType:'live',type:'video',videoEmbeddable:'true',maxResults:'10'});const ids=(r.items||[]).map(x=>x.id?.videoId).filter(videoId);if(!ids.length)return [];const detail=await get('videos',{part:'snippet,status,contentDetails,liveStreamingDetails',id:ids.join(',')});return (detail.items||[]).filter(v=>v.snippet?.channelId===p.id&&isLive(v)&&(p.group!=='movies'||/(?:movie|film|cinema)/i.test(v.snippet?.title||'')&&!clips.test(v.snippet?.title||''))).map(video=>({...p,video}))});const merged=[...direct,...results.filter(x=>x.status==='fulfilled').flatMap(x=>x.value)];if(!merged.length&&results.every(x=>x.status==='rejected'))throw Error(results[0]?.reason||'source-unavailable');const unique=new Map();for(const x of merged){const v=x.video,g=x.group==='movies'?'films':x.group,k=g==='films'?v.id:x.name;if(unique.has(k))continue;unique.set(k,{id:v.id,title:clean(v.snippet.title),publisher:x.name,group:g,thumbnail:clean(v.snippet.thumbnails?.medium?.url,400),channelId:v.snippet.channelId})}return {channels:[...unique.values()],partial:results.some(x=>x.status==='rejected')}}
function response(res,ttl,status,payload){res.setHeader('Cache-Control',ttl?'public, s-maxage='+ttl+', stale-while-revalidate=120':'no-store');return res.status(200).json({status,...payload})}
module.exports=async(req,res)=>{if(req.method!=='GET')return res.status(405).json({error:'method'});const q=req.query||{},mode=q.mode||'catalog',group=q.group||'turkish',id=q.id,cursor=q.cursor||'',refresh=q.refresh==='1';if(Object.keys(q).some(k=>!['mode','group','id','cursor','refresh'].includes(k))||!['catalog','episodes','live'].includes(mode)||mode==='catalog'&&(!groups.includes(group)||id||cursor)||mode==='episodes'&&(!playlistId(id)||cursor&&!pageId(cursor)||q.group&&!groups.includes(q.group))||mode==='live'&&(id||cursor||q.group)||refresh&&mode!=='catalog')return res.status(400).json({error:'invalid query'});
const isolated=require('../lib/isolated-preview-snapshot.cjs').isolatedSnapshot();
const saved=Object.hasOwn(isolated?.groups||{},group)?isolated.groups[group]:null;
const snapshotFields={storage:'isolated-snapshot',snapshotExportedAt:isolated?.exportedAt,partial:true};
const fallback=reason=>{
 if(mode==='catalog'&&Array.isArray(saved?.collections)){
  return response(res,300,'connected',{...saved,...snapshotFields,reason});
 }
 if(mode==='episodes'&&saved&&!cursor){
  const collection=saved.collections?.find(entry=>entry.id===id);
  if(collection?.sampleEpisodes?.length)return response(res,300,'connected',{...snapshotFields,collection,episodes:collection.sampleEpisodes,next:'',reason});
 }
 return response(res,300,'unavailable',{collections:[],episodes:[],channels:[],reason});
};
if(mode==='catalog'&&!refresh&&saved)return fallback('isolated-snapshot');
if(mode==='catalog'&&!refresh&&!saved&&!key())return fallback('snapshot-not-connected');
if(!key())return fallback('not-configured');try{const ttl=mode==='live'?six:six;const k=[mode,group,id||'',cursor].join(':');const data=await cached(k,ttl,()=>budget.run({remaining:mode==='catalog'?80:mode==='live'?1200:12},()=>mode==='live'?liveChannels():mode==='episodes'?episodePage(id,cursor,q.group):catalogue(group)));const payload={...data.value,updatedAt:new Date(data.at).toISOString(),refreshHours:6};return response(res,Math.floor(ttl/1000),'connected',payload)}catch(e){return fallback(['quotaExceeded','dailyLimitExceeded','keyInvalid','accessNotConfigured','publisher-not-allowed','playlist-not-found','budget-exhausted'].includes(e.message)?e.message:'source-unavailable')}};
module.exports.eligible=eligible;module.exports.fullTitle=fullTitle;module.exports.episodeTitle=episodeTitle;module.exports.isLive=isLive;module.exports.epNum=epNum;
