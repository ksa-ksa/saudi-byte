const expanded=require('../lib/sb-open-cinema-sources.js');
// Public, rights-filtered additional catalogues. Never proxy media or accept arbitrary origins.
const RELEASE_YEARS={"sprite fright":2021,"charge":2022,"wing it":2023,"gold":2024,"coffee run":2020,"spring":2019,"hero":2018,"agent 327":2017,"caminandes":2016,"big buck bunny":2008,"sintel":2010,"elephants dream":2006,"tears of steel":2012,"cosmos laundromat":2015};
function studioYear(title){const known=expanded.studioWork(title);if(known)return known.year;const t=String(title||'').toLowerCase();for(const [name,year] of Object.entries(RELEASE_YEARS))if(name==='gold'?/\bgold\b/.test(t):t.includes(name))return year;return 0}
function modernRow(x){const e=x.sampleEpisode||{};const year=Number(e.releaseYear||x.releaseYear||studioYear(x.title));return year>=2020&&year<=new Date().getUTCFullYear()}
const SIX=21600000,cache=new Map();
const str=(v,n=250)=>String(v??'').slice(0,n);
const safeId=(v)=>typeof v==='string'&&/^[A-Za-z0-9_.-]{1,120}$/.test(v);
const clips=/trailer|teaser|behind.the.scenes|making.of|preview|interview|fragman|tanıtım|özet|sahne|إعلان|مقطع|ملخص|\bpart\s*\d+|bölüm\s*\d+\s*parça/i;
const episode=/\b(?:episode|ep\.?|bölüm)\s*[:#.\-]?\s*\d+|\d+\s*\.?\s*bölüm|(?:الحلقة|حلقة)\s*\d+|\bS\d+E\d+/i;
const openLicense=v=>/^https?:\/\/creativecommons\.org\/(?:licenses\/(?:by(?:-sa)?\/[1-4]\.0|publicdomain)\/?|publicdomain\/(?:zero|mark)\/1\.0\/?)$/i.test(String(v||''));
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
async function json(url,headers={}){const r=await fetch(url,{headers:{Accept:'application/json',...headers},signal:AbortSignal.timeout(6500),redirect:'error'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
function item(provider,key,title,publisher,group,src,thumbnail='',license='',extra={}){return {id:provider+':'+key,provider,title:str(title),publisher:str(publisher),group,src,thumbnail:str(thumbnail,600),license:str(license,300),...extra}}
function card(e){return {id:e.id,provider:e.provider,title:e.title,publisher:e.publisher,group:e.group,releaseYear:e.releaseYear||studioYear(e.title)||undefined,image:e.thumbnail,count:1,individual:true,sampleEpisode:e,sourceEligible:true}}
function valid(v){return v&&v.title&&!clips.test(v.title)}
async function archive(){const q='mediatype:movies AND collection:prelinger AND (licenseurl:"http://creativecommons.org/licenses/publicdomain/" OR licenseurl:"https://creativecommons.org/licenses/publicdomain/" OR licenseurl:"https://creativecommons.org/publicdomain/mark/1.0/" OR licenseurl:"http://creativecommons.org/publicdomain/mark/1.0/" OR licenseurl:"https://creativecommons.org/licenses/by/4.0/" OR licenseurl:"https://creativecommons.org/publicdomain/zero/1.0/")';const url=new URL('https://archive.org/advancedsearch.php');url.searchParams.set('q',q);for(const k of ['identifier','title','creator','licenseurl','year'])url.searchParams.append('fl[]',k);url.searchParams.set('rows','160');url.searchParams.set('output','json');url.searchParams.set('sort[]','publicdate desc');const r=await json(url);const candidates=(r.response?.docs||[]).filter(x=>safeId(x.identifier)&&openLicense(x.licenseurl)&&valid(x));const out=[];for(let i=0;i<Math.min(candidates.length,48);i+=8){const rows=await Promise.allSettled(candidates.slice(i,i+8).map(async x=>{const m=await json('https://archive.org/metadata/'+encodeURIComponent(x.identifier));if(m.metadata?.access_restricted_item==='true'||m.metadata?.mediatype!=='movies'||![m.metadata?.collection].flat().includes('prelinger')||!openLicense(m.metadata?.licenseurl))return null;const file=(m.files||[]).find(f=>/\.mp4$/i.test(f.name||'')&&!/sample|trailer|preview/i.test(f.name||'')&&Number(f.length||0)>=900);if(!file)return null;return card(item('archive',x.identifier,x.title,Array.isArray(x.creator)?x.creator.join(', '):x.creator||'Internet Archive','movies','https://archive.org/embed/'+encodeURIComponent(x.identifier),'https://archive.org/services/img/'+encodeURIComponent(x.identifier),m.metadata.licenseurl,{archival:true,short:Number(file.length)<3600,sourceUrl:'https://archive.org/details/'+x.identifier}))}));out.push(...rows.filter(x=>x.status==='fulfilled'&&x.value).map(x=>x.value))}return out}
async function peertube(){const base='https://video.blender.org';const out=[];for(let start=0;start<250;start+=50){const r=await json(base+'/api/v1/video-channels/blender_open_movies/videos?count=50&start='+start+'&sort=-publishedAt&isLocal=true');const rows=r.data||[];for(const x of rows){if(!uuid(x.uuid)||!valid({title:x.name})||x.nsfw!==false||x.privacy?.id!==1||![1,2].includes(x.licence?.id)||x.duration<120||x.isLive||x.channel?.name!=='blender_open_movies')continue;out.push(card(item('peertube',x.uuid,x.name,'Blender Foundation','movies',base+'/videos/embed/'+x.uuid+'?p2p=0',base+(typeof x.thumbnailPath==='string'&&x.thumbnailPath.startsWith('/')?x.thumbnailPath:''),x.licence.label,{short:x.duration<3600,releaseYear:studioYear(x.name),sourceUrl:base+'/w/'+x.uuid})));}if(rows.length<50)break}return out}
// A failed search must not discard successful results or public oEmbed fallbacks.
function vimeoError(e){const m=String(e?.message||'').match(/^HTTP (\d{3})$/);return m?'http-'+m[1]:e?.name==='TimeoutError'||e?.name==='AbortError'?'timeout':'network-or-response'}
async function vimeoRequest(path,params,token){const u=new URL('https://api.vimeo.com'+path);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);return json(u,{Accept:'application/vnd.vimeo.*+json;version=3.4',Authorization:'Bearer '+token})}
const vimeoFields='uri,name,duration,privacy.view,privacy.embed,license,user.name,user.uri,pictures.sizes,content_rating';
function vimeoCard(x,known=false){const id=x.uri?.match(/^\/videos\/(\d+)$/)?.[1];if(!id||x.privacy?.view!=='anybody'||x.privacy?.embed!=='public'||!['by','by-sa','cc0'].includes(x.license)||!valid({title:x.name})||!Number.isFinite(x.duration)||x.duration<(known?180:1200))return null;if((x.content_rating||[]).some(r=>!['safe','unrated'].includes(r)))return null;const g=!known&&episode.test(x.name)?'western':'movies';if(!known&&g==='movies'&&x.duration<3600)return null;return card(item('vimeo',id,x.name,x.user?.name||'Vimeo',g,'https://player.vimeo.com/video/'+id,x.pictures?.sizes?.[0]?.link,x.license,{isEpisode:g==='western',releaseYear:studioYear(x.name),short:g==='movies'&&x.duration<3600}))}
async function vimeo(){
 const seeds=[['1084537','Blender Foundation'],['59785024','Colin Levy / Blender Foundation'],['1132937','Blender Foundation'],['640499893','Blender Studio'],['325910798','Blender Studio'],['423808888','Blender Studio']];
 const token=String(process.env.SB_VIMEO_ACCESS_TOKEN||'').trim();
 const diag={api:token?'pending':'configuration-required',search:'not-tested',searchSucceeded:0,searchFailed:0,oembedSucceeded:0};
 const out=new Map();const trustedUsers=new Set();
 const fallback=Promise.allSettled(seeds.map(async ([id,author])=>{const r=await json('https://vimeo.com/api/oembed.json?url='+encodeURIComponent('https://vimeo.com/'+id));if(String(r.video_id)!==id||!r.duration||!valid(r)||!r.html?.includes('player.vimeo.com/video/'))return null;return card(item('vimeo',id,r.title,author,'movies','https://player.vimeo.com/video/'+id,r.thumbnail_url,'Blender Open Movie · CC BY',{releaseYear:studioYear(r.title),short:r.duration<3600,sourceUrl:'https://vimeo.com/'+id}))}));
 if(token){
  try{const x=await vimeoRequest('/videos/1084537',{fields:vimeoFields},token);diag.api='connected';if(x.user?.uri&&x.user?.name==='Blender Foundation')trustedUsers.add(x.user.uri);const c=vimeoCard(x,true);if(c)out.set(c.id,c)}catch(e){diag.api=vimeoError(e)}
  if(!['http-401','http-429'].includes(diag.api)){
   const official=await Promise.allSettled(['640499893','325910798','423808888'].map(id=>vimeoRequest('/videos/'+id,{fields:vimeoFields},token)));for(const r of official)if(r.status==='fulfilled'&&r.value.user?.uri&&r.value.user?.name==='Blender Studio')trustedUsers.add(r.value.user.uri);
   const tasks=['full movie','full episode','animated film','Blender Open Movie','Caminandes','open source movie'].map(async query=>{
    const params={query,per_page:'25',filter:'CC',fields:vimeoFields};
    let r;try{r=await vimeoRequest('/videos',params,token)}catch(e){if(!['http-400','http-422'].includes(vimeoError(e)))throw e;delete params.filter;r=await vimeoRequest('/videos',params,token)}
    if(!Array.isArray(r.data))throw Error('invalid response');
    return r.data.filter(x=>trustedUsers.has(x.user?.uri)).map(x=>vimeoCard(x,/\b(?:open movie|caminandes)\b/i.test(x.name))).filter(Boolean)
   });
   const results=await Promise.allSettled(tasks);
   const errors=[];for(const r of results){if(r.status==='fulfilled'){diag.searchSucceeded++;for(const c of r.value)out.set(c.id,c)}else{diag.searchFailed++;errors.push(vimeoError(r.reason))}}
   diag.search=diag.searchSucceeded?(diag.searchFailed?'partial':'connected'):errors[0]||'unavailable';
  }
 }
 for(const r of await fallback){if(r.status==='fulfilled'&&r.value){diag.oembedSucceeded++;if(!out.has(r.value.id))out.set(r.value.id,r.value)}}
 return {rows:[...out.values()],needsConfig:!token,sourceStatus:diag.api==='connected'&&diag.search==='connected'?'connected':out.size||diag.api==='connected'||diag.searchSucceeded?'partial':!token?'configuration-required':'unavailable',diagnostics:diag};
}
async function dailymotion(){const player=process.env.SB_DAILYMOTION_PLAYER_ID;if(!/^[A-Za-z0-9]{2,30}$/.test(player||''))return {rows:[],needsConfig:true};const out=[];const accounts=['KanalD','kanaldarsiv'];for(const account of accounts){for(let page=1;page<=5;page++){const u=new URL('https://api.dailymotion.com/user/'+account+'/videos');u.searchParams.set('fields','id,title,duration,allow_embed,private,published,geoblocking,thumbnail_url,owner.screenname');u.searchParams.set('limit','100');u.searchParams.set('page',String(page));const r=await json(u);for(const x of r.list||[]){if(!safeId(x.id)||!/^x[a-z0-9]+$/i.test(x.id)||x.allow_embed!==true||x.private!==false||x.published!==true||x.duration<1200||!valid(x)||!episode.test(x.title)||!Array.isArray(x.geoblocking)||x.geoblocking.length||String(x['owner.screenname']||'').toLowerCase()!==account.toLowerCase())continue;out.push(item('dailymotion',x.id,x.title,'Kanal D','turkish','https://geo.dailymotion.com/player/'+player+'.html?video='+x.id,x.thumbnail_url,'Official publisher',{isEpisode:true}));}if(!r.has_more)break}}const groups=new Map();for(const e of out){const title=e.title.replace(/\s*[-:|]?\s*(?:\d+\s*\.?\s*bölüm|bölüm\s*\d+|episode\s*\d+).*$/i,'').trim()||e.title;const k=title.toLowerCase();if(!groups.has(k))groups.set(k,{id:'dailymotion:series:'+title,provider:'dailymotion',title,publisher:'Kanal D',group:'turkish',image:e.thumbnail,embeddedEpisodes:[]});groups.get(k).embeddedEpisodes.push(e)}return {rows:[...groups.values()].map(x=>({...x,count:x.embeddedEpisodes.length})),needsConfig:false}}
async function direct(peerTubeResult){const candidates=await peerTubeResult;const rows=await Promise.allSettled(candidates.slice(0,20).map(async c=>{const id=c.id.slice('peertube:'.length);if(!uuid(id))return null;const detail=await json('https://video.blender.org/api/v1/videos/'+id);const files=[...(detail.files||[]),...(detail.streamingPlaylists||[]).flatMap(x=>x.files||[])];const file=files.find(x=>x.resolution?.id===720&&typeof x.fileUrl==='string')||files.find(x=>typeof x.fileUrl==='string');if(!file)return null;const url=new URL(file.fileUrl);if(url.origin!=='https://video.blender.org'||!/^\/(?:static\/webseed|static\/streaming-playlists\/hls|download\/videos)\/[A-Za-z0-9_./-]+\.mp4$/.test(url.pathname)||url.search||url.hash)return null;const r=await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(6500),redirect:'error'});if(!r.ok||!String(r.headers.get('content-type')).startsWith('video/'))return null;return card(item('videojs',id,c.title,c.publisher,'movies','/nexus/open-film-player.html?file='+encodeURIComponent(url.href),c.image,c.sampleEpisode.license,{short:true,releaseYear:c.releaseYear||studioYear(c.title),sourceUrl:c.sampleEpisode.sourceUrl}))}));return rows.filter(x=>x.status==='fulfilled'&&x.value).map(x=>x.value)}
async function cached(key,fn){const old=cache.get(key);if(old&&Date.now()-old.at<SIX)return old.value;try{const value=await fn();cache.set(key,{at:Date.now(),value});return value}catch(e){if(old)return old.value;throw e}}
function dedupeModern(rows){
 const priority={wikimedia:40,peertube:30,videojs:20,vimeo:10};
 const works=new Map();let duplicates=0;
 for(const row of rows.filter(modernRow)){
  const known=/^(?:Blender Foundation|Blender Studio)$/i.test(row.publisher||'')?expanded.studioWork(row.title,row.releaseYear||row.sampleEpisode?.releaseYear):null;
  const key=known?.key||row.id;
  const current=works.get(key);
  if(current)duplicates++;
  if(!current||(priority[row.provider]||0)>(priority[current.provider]||0))works.set(key,known?{...row,workKey:key}:row);
 }
 return {collections:[...works.values()].sort((a,b)=>(b.releaseYear||b.sampleEpisode?.releaseYear||studioYear(b.title))-(a.releaseYear||a.sampleEpisode?.releaseYear||studioYear(a.title))),duplicates};
}
async function readSnapshot(){try{const r=await json('https://fsctbkyzgckbuxejiaxe.supabase.co/rest/v1/sb99_preview_watch_snapshot?id=eq.additional&select=payload,refreshed_at',{apikey:"sb_publishable_XpTnggE5lZfaG334Il-eIg_utGn32dI"});const row=r[0];if(row?.payload?.version!==2||row.payload.policy!=='modern-2020'||!Array.isArray(row.payload.collections))return null;return row}catch{return null}}
module.exports=async (req,res)=>{
 if(req.method!=='GET'){res.statusCode=405;return res.end()}
 const refresh=String(req.query?.refresh||'')==='1';
 res.setHeader('Content-Type','application/json; charset=utf-8');
 if(!refresh){
  const stored=await readSnapshot();
  if(stored){
   const stale=!(Date.now()-Date.parse(stored.refreshed_at)<26*60*60*1000);
   res.setHeader('Cache-Control','public, s-maxage=300');
   return res.end(JSON.stringify({...stored.payload,storage:'supabase',
    lastSuccessfulRefreshAt:stored.refreshed_at,stale,partial:stale||stored.payload.partial}));
  }
 }
 const fetchSource=(key,fn)=>refresh?fn():cached(key,fn);
 const peerTubeResult=fetchSource('peertube',peertube);
 const jobs={
  peertube:peerTubeResult,
  vimeo:fetchSource('vimeo',vimeo),
  dailymotion:fetchSource('dailymotion',dailymotion),
  videojs:fetchSource('videojs',()=>direct(peerTubeResult)),
  wikimedia:fetchSource('wikimedia',expanded.commons)
 };
 const keys=Object.keys(jobs);
 const results=await Promise.allSettled(Object.values(jobs));
 const status={archive:'paused-classics'},rows=[],diagnostics={};
 for(let i=0;i<keys.length;i++){
  const result=results[i],key=keys[i];
  if(result.status==='rejected'){
   status[key]='unavailable';
   const message=String(result.reason?.message||'');
   diagnostics[key]={error:/^HTTP \d{3}$/.test(message)?message:'source-request-failed'};
   continue;
  }
  const value=result.value;
  status[key]=value.sourceStatus||(value.needsConfig?'configuration-required':'connected');
  if(value.diagnostics)diagnostics[key]=value.diagnostics;
  rows.push(...(Array.isArray(value)?value:value.rows));
 }
 const {collections,duplicates}=dedupeModern(rows);
 res.setHeader('Cache-Control',refresh?'no-store':'public, s-maxage=300, stale-while-revalidate=600');
 return res.end(JSON.stringify({version:2,policy:'modern-2020',status:'connected',collections,
  duplicatesExcluded:duplicates,providers:status,diagnostics,discoverySources:expanded.registry,
  partial:Object.values(status).some(value=>value!=='connected'),updatedAt:new Date().toISOString()}));
};
module.exports.openLicense=openLicense;module.exports.clips=clips;module.exports.dedupeModern=dedupeModern;
