'use strict';
const endpoint='https://v3.football.api-sports.io/fixtures';
const https=require('node:https');
function providerGet(url,key){return new Promise((resolve,reject)=>{
 let timer;const fail=err=>{clearTimeout(timer);const code=String(err?.code||'');const safe=['ENOTFOUND','EAI_AGAIN','ETIMEDOUT','ECONNRESET','ECONNREFUSED','EHOSTUNREACH','ENETUNREACH','ERR_INVALID_CHAR','CERT_HAS_EXPIRED','UNABLE_TO_VERIFY_LEAF_SIGNATURE','ERR_TLS_CERT_ALTNAME_INVALID'].includes(code)?code:'OTHER';console.warn('sports transport failure',safe);reject(Error(safe==='ERR_INVALID_CHAR'?'invalid-key':safe==='ENOTFOUND'||safe==='EAI_AGAIN'?'dns-unavailable':safe==='ETIMEDOUT'?'provider-timeout':'network-unavailable'));};
 let req;try{req=https.get(url,{headers:{'x-apisports-key':key}},res=>{const chunks=[];let size=0;res.on('data',c=>{size+=c.length;if(size>16*1024*1024){req.destroy(Object.assign(Error('size'),{code:'RESPONSE_LIMIT'}));return}chunks.push(c)});res.on('error',fail);res.on('end',()=>{clearTimeout(timer);const status=res.statusCode||0;resolve({status,ok:status>=200&&status<300,headers:{get:k=>{const v=res.headers[k.toLowerCase()];return v==null?null:String(v)}},json:async()=>JSON.parse(Buffer.concat(chunks).toString('utf8'))})})});req.on('error',fail);timer=setTimeout(()=>req.destroy(Object.assign(Error('timeout'),{code:'ETIMEDOUT'})),12000);}catch(e){fail(e)}
});}

const live=new Set(['1H','HT','2H','ET','BT','P','LIVE','INT']);
const done=new Set(['FT','AET','PEN','AWD','WO']);
const txt=x=>typeof x==='string'?x.slice(0,150):'';
const num=x=>Number.isInteger(x)&&x>=0?x:null;
function imageURL(value){try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='media.api-sports.io'&&!u.port&&!u.username&&!u.password&&/^\/(?:football\/(?:teams|leagues)\/[0-9]+\.png|flags\/[a-z0-9_-]+\.(?:svg|png))$/i.test(u.pathname)&&!u.search&&!u.hash?u.href:''}catch{return ''}}
function normalize(row){const f=row?.fixture,l=row?.league,h=row?.teams?.home,a=row?.teams?.away;if(!Number.isInteger(f?.id)||!h?.name||!a?.name||!Number.isFinite(Date.parse(f.date)))return null;return {id:f.id,date:new Date(f.date).toISOString(),league:txt(l?.name),leagueId:num(l?.id),leagueLogo:imageURL(l?.logo),country:txt(l?.country),countryFlag:imageURL(l?.flag),homeLogo:imageURL(h.logo),awayLogo:imageURL(a.logo),home:txt(h.name),away:txt(a.name),homeId:num(h.id),awayId:num(a.id),homeGoals:num(row.goals?.home),awayGoals:num(row.goals?.away),status:txt(f.status?.short),minute:num(f.status?.elapsed),state:live.has(f.status?.short)?'live':done.has(f.status?.short)?'finished':f.status?.short==='NS'?'scheduled':'other'};}
const arr=x=>Array.isArray(x)?x:[];
function details(row){return {events:arr(row.events).filter(e=>['Goal','Card','Subst','subst','Var'].includes(e.type)).slice(0,120).map(e=>({minute:num(e.time?.elapsed),extra:num(e.time?.extra),team:txt(e.team?.name),player:txt(e.player?.name),assist:txt(e.assist?.name),type:txt(e.type),detail:txt(e.detail)})),lineups:arr(row.lineups).slice(0,2).map(l=>({team:txt(l.team?.name),formation:txt(l.formation),coach:txt(l.coach?.name),start:arr(l.startXI).slice(0,11).map(x=>({name:txt(x.player?.name),number:num(x.player?.number),position:txt(x.player?.pos)})),substitutes:arr(l.substitutes).slice(0,25).map(x=>({name:txt(x.player?.name),number:num(x.player?.number)}))})),statistics:arr(row.statistics).slice(0,2).map(s=>({team:txt(s.team?.name),values:arr(s.statistics).slice(0,40).map(v=>({type:txt(v.type),value:typeof v.value==='number'?v.value:typeof v.value==='string'?txt(v.value):null}))}))};}
const priority=x=>{const country=x.country.toLowerCase().replace(/-/g,' ');const region=['saudi arabia','united arab emirates','qatar','kuwait','bahrain','oman','iraq','egypt','morocco','tunisia','algeria'];return (x.state==='live'?100:x.state==='scheduled'&&Date.parse(x.date)-Date.now()<45*60000&&Date.parse(x.date)>Date.now()-3600000?80:x.state==='finished'?30:0)+(region.includes(country)?20:0)};
let failureReason='temporarily-unavailable';let cache=null,pending=null,lastAttempt=0,detailAt=0,detailDate='',detailCache=new Map();
let quotaRemaining=null;
async function request(params,key){const u=new URL(endpoint);for(const [k,v] of Object.entries(params))u.searchParams.set(k,v);const r=await providerGet(u,key);const q=r.headers.get('x-ratelimit-requests-remaining');if(q!==null&&Number.isFinite(Number(q)))quotaRemaining=Number(q);let j;try{j=await r.json()}catch{throw Error(r.status===429?'rate-limited':'upstream-response')}const errors=j.errors||{};const msg=JSON.stringify(errors).toLowerCase();let reason=null;if(/season|free plan|subscription|upgrade|plan does not/.test(msg))reason='plan-restriction';else if(/ip address|shared ip|blocked|suspend/.test(msg))reason='provider-access-blocked';else if(r.status===401||/api.key|apikey|authentication|token|unauthorized/.test(msg))reason='invalid-key';else if(r.status===429||/quota|rate.limit|requests limit/.test(msg))reason='rate-limited';else if(r.status===403)reason='provider-access-blocked';else if(!r.ok||!Array.isArray(j.response)||Object.keys(errors).length)reason='upstream-response';if(reason){console.warn('sports provider failure',{status:r.status,reason,errorFields:Object.keys(errors).slice(0,10).filter(k=>/^[a-zA-Z_-]{1,40}$/.test(k))});throw Error(reason)}return j.response;}
const day=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());

const sportEndpoint='https://sportapi.ai/api/fixtures/date/';
const sportCountry=new Intl.DisplayNames(['en'],{type:'region'});
const sportLive=new Set(['LIVE','1H','2H','HT','ET','BT','P']);
const sportDone=new Set(['FT','AET','PENS','PEN','AWD','WO']);
function sportLogo(v){const m=/^espn-([1-9][0-9]{0,8})\.png$/i.exec(String(v||''));return m?'https://a.espncdn.com/i/teamlogos/soccer/500/'+m[1]+'.png':'';}
function normalizeSport(row){
 const id=num(row?.id), d=Date.parse(row?.kickoff_utc||row?.date), home=txt(row?.home_team), away=txt(row?.away_team);
 if(!id||!Number.isFinite(d)||!home||!away)return null;
 const raw=String(row.status||'').toUpperCase();
 const status=raw==='SCHEDULED'?'NS':raw==='PENS'?'PEN':raw==='POSTPONED'?'PST':raw==='CANCELLED'?'CANC':raw==='SUSPENDED'?'SUSP':raw;
 const geo=String(row.league_geo||'').toUpperCase();
 const code=geo.startsWith('GB-')?geo.toLowerCase():/^[A-Z]{2}$/.test(geo)?geo.toLowerCase():'';
 let country=txt(row.league_zone);if(/^[a-z]{2}$/.test(code)){try{country=sportCountry.of(code.toUpperCase())||country}catch{}}
 const flag=code?'https://media.api-sports.io/flags/'+code+'.svg':'';
 const minute=typeof row.minute==='string'&&/^\d{1,3}/.test(row.minute)?Number.parseInt(row.minute,10):num(row.minute);
 return {id,date:new Date(d).toISOString(),league:txt(row.league_name),leagueId:num(row.league_id),leagueLogo:'',country,countryFlag:flag,homeLogo:sportLogo(row.home_logo),awayLogo:sportLogo(row.away_logo),home,away,homeId:num(row.home_id),awayId:num(row.away_id),homeGoals:num(row.home_score),awayGoals:num(row.away_score),status:txt(raw==='LIVE'&&row.minute==='HT'?'HT':status),minute,state:sportLive.has(status)?'live':sportDone.has(status)?'finished':status==='NS'?'scheduled':'other',detail:null};
}
let sportCache=null,sportPending=null,sportLast=0,sportError='temporarily-unavailable';
const sportDay=d=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
async function sportJSON(path,key){
 const r=await fetch('https://sportapi.ai/api/'+path,{headers:{'X-Api-Key':key,'Accept':'application/json'},redirect:'error',signal:AbortSignal.timeout(10000)});
 if(r.status===429)throw Error('rate-limited');
 if(r.status===401||r.status===403)throw Error('invalid-key');
 if(!r.ok)throw Error('upstream-response');
 const j=await r.json();if(j.success!==true)throw Error('upstream-response');return j;
}
async function sportRequest(date,key){const j=await sportJSON('fixtures/date/'+date,key);if(!Array.isArray(j.data??j.fixtures))throw Error('upstream-response');return j.data??j.fixtures;}
async function getSportToday(key){
 const date=day(), now=Date.now();
 if(sportCache?.date===date&&now-Date.parse(sportCache.fetchedAt)<30*60000)return sportCache;
 if(sportPending)return sportPending;
 if(sportLast&&now-sportLast<30*60000&&sportCache?.date===date)return {...sportCache,stale:true};
 if(sportLast&&now-sportLast<30*60000&&!sportCache)return {available:false,reason:sportError,date,items:[],source:'SportAPI'};
 sportLast=now;
 sportPending=(async()=>{try{
  // One upstream request only; the source calendar is Central European.
  const todayRows=await sportRequest(date,key);
  const all=todayRows.map(normalizeSport).filter(x=>x&&sportDay(new Date(x.date))===date);
  const items=[...new Map(all.map(x=>[x.id,x])).values()].sort((a,b)=>Date.parse(a.date)-Date.parse(b.date)).slice(0,1000);
  sportCache={available:true,date,fetchedAt:new Date().toISOString(),items,source:'SportAPI'};
  return sportCache;
 }catch(e){sportError=['rate-limited','invalid-key','upstream-response'].includes(e.message)?e.message:'network-unavailable';console.warn('sportapi fixtures failed',sportError);return sportCache?.date===date?{...sportCache,stale:true}:{available:false,reason:sportError,date,items:[],source:'SportAPI'};}finally{sportPending=null;}})();
 return sportPending;
}

async function getToday(){const sportKey=String(process.env.SPORTAPI_KEY||'').trim();if(sportKey)return getSportToday(sportKey);const date=day(),key=String(process.env.SB_FOOTBALL_API_KEY||'').trim();if(!key||String(process.env.SB_FOOTBALL_ENABLED||'').trim()!=='1')return {available:false,reason:'not-configured',date,items:[]};if(cache?.date===date&&Date.now()-Date.parse(cache.fetchedAt)<30*60000)return cache;if(pending)return pending;if(Date.now()-lastAttempt<30*60000)return cache?.date===date?{...cache,stale:true}:{available:false,reason:failureReason,date,items:[]};lastAttempt=Date.now();pending=(async()=>{try{const rows=await request({date,timezone:'Asia/Riyadh'},key);const items=rows.map(normalize).filter(Boolean).slice(0,1000);if(detailDate!==date){detailCache.clear();detailAt=0;detailDate=date;}if(Date.now()-detailAt>=60*60000&&(quotaRemaining===null||quotaRemaining>10)){const chosen=items.filter(x=>priority(x)>=30).sort((a,b)=>priority(b)-priority(a)||Date.parse(a.date)-Date.parse(b.date)).slice(0,20);if(chosen.length){detailAt=Date.now();try{for(const row of await request({ids:chosen.map(x=>x.id).join('-'),timezone:'Asia/Riyadh'},key)){if(chosen.some(x=>x.id===row.fixture?.id))detailCache.set(row.fixture.id,{...details(row),fetchedAt:new Date().toISOString()});}}catch{}}}cache={available:true,date,fetchedAt:new Date().toISOString(),items:items.map(x=>({...x,detail:detailCache.get(x.id)||null})),source:'API-Football'};return cache;}catch(e){failureReason=['plan-restriction','provider-access-blocked','invalid-key','rate-limited','upstream-response','dns-unavailable','provider-timeout','network-unavailable'].includes(e.message)?e.message:'network-unavailable';console.warn('sports fetch failed',failureReason);return cache?.date===date?{...cache,stale:true}:{available:false,reason:failureReason,date,items:[]};}finally{pending=null;}})();return pending;}

const historyCache=new Map(),historyPending=new Map();
let saudiLeagueId=null,saudiLeagueAt=0;
const previousDay=(date,n=1)=>new Date(Date.parse(date+'T00:00:00Z')-n*86400000).toISOString().slice(0,10);
async function sportHistory(region,requestedDate){
 const today=day(),date=region==='saudi'?today:requestedDate||previousDay(today);
 const key=String(process.env.SPORTAPI_KEY||'').trim();
 if(!key)return {available:false,reason:'not-configured',date,items:[],source:'SportAPI'};
 const cacheKey=region+':'+date,now=Date.now(),old=historyCache.get(cacheKey);
 if(old&&now-old.at<(old.value.available?21600000:1800000))return old.value;
 if(historyPending.has(cacheKey))return historyPending.get(cacheKey);
 const task=(async()=>{let value;try{
  let rows;
  if(region==='saudi'){
   if(!saudiLeagueId||now-saudiLeagueAt>86400000){
    const j=await sportJSON('leagues',key);
    const groups=Array.isArray(j.data)?j.data:[];
    const l=groups.filter(g=>String(g.geo).toUpperCase()==='SA'||/^saudi[ -]arabia$/i.test(String(g.country).trim()))
      .flatMap(g=>Array.isArray(g.leagues)?g.leagues:[])
      .find(l=>/saudi pro league|roshn|saudi professional league/i.test(String(l?.name))&&Number.isSafeInteger(Number(l?.id))&&Number(l.id)>0);
    if(!l)throw Error('league-unavailable');
    saudiLeagueId=Number(l.id);saudiLeagueAt=now;
   }
   const j=await sportJSON('leagues/'+saudiLeagueId,key);
   if(!Array.isArray(j.recent_results))throw Error('upstream-response');
   const logos=new Map((Array.isArray(j.teams)?j.teams:[]).map(t=>[t.id,t.logo_file]));
   rows=j.recent_results.map(r=>({...r,league_id:saudiLeagueId,league_name:r.league_name||j.name||j.league?.name||'Saudi Pro League',league_geo:'SA',league_zone:'Saudi Arabia',home_logo:r.home_logo||logos.get(r.home_id),away_logo:r.away_logo||logos.get(r.away_id)}));
  }else rows=await sportRequest(date,key);
  const items=[...new Map(rows.map(normalizeSport).filter(x=>x&&x.state==='finished'&&Number.isInteger(x.homeGoals)&&Number.isInteger(x.awayGoals)&&(region==='saudi'||sportDay(new Date(x.date))===date)).map(x=>[x.id,x])).values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,1000);
  value={available:true,date,fetchedAt:new Date().toISOString(),items,source:'SportAPI',history:region};
 }catch(e){const reason=['rate-limited','invalid-key','upstream-response','league-unavailable'].includes(e.message)?e.message:'network-unavailable';console.warn('sportapi history failed',reason);value=old?.value?.available?{...old.value,stale:true}:{available:false,date,reason,items:[],source:'SportAPI',history:region};}
 historyCache.set(cacheKey,{at:Date.now(),value});while(historyCache.size>40)historyCache.delete(historyCache.keys().next().value);return value;
 })().finally(()=>historyPending.delete(cacheKey));historyPending.set(cacheKey,task);return task;
}

function previewSports(region,requestedDate,result){
 if(result.available||!(result.reason==='not-configured'||region==='saudi'&&result.reason==='league-unavailable'))return result;
 const data=require('../lib/isolated-preview-snapshot.cjs').isolatedSnapshot();
 const stored=region?data?.sports?.[region]:data?.sports?.today;
 if(!stored)return result;
 const currentDate=day();
 if(!region&&stored.date!==currentDate)return {...result,reason:'snapshot-date-mismatch'};
 if(region==='world'&&stored.date!==(requestedDate||previousDay(currentDate)))return result;
 if(region==='saudi'&&!stored.available){
  const world=data.sports.world;
  const items=(world?.items||[]).filter(match=>match.state==='finished'&&/^saudi[ -]arabia$/i.test(match.country));
  if(!items.length)return {...result,reason:stored.reason||result.reason};
  return {...world,items,history:'saudi',partial:true,stale:true,snapshot:true,
   reason:stored.reason,snapshotExportedAt:data.exportedAt};
 }
 return stored.available?{...stored,stale:true,snapshot:true,snapshotExportedAt:data.exportedAt}:result;
}

module.exports=async(req,res)=>{if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'});}const q=req.query||{},region=q.history,date=q.date;if(Object.keys(q).some(k=>!['history','date'].includes(k))||region!==undefined&&!['saudi','world'].includes(region)||date!==undefined&&(region!=='world'||typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<previousDay(day(),30)||date>=day()||!Number.isFinite(Date.parse(date))||new Date(Date.parse(date)).toISOString().slice(0,10)!==date))return res.status(400).json({error:'Invalid query'});let liveResult;
if(region)liveResult=await sportHistory(region,date);
else {
 if(process.env.SPORTAPI_KEY?.trim())liveResult=await getToday().catch(()=>null);
 if(!liveResult?.available||liveResult.stale)liveResult=await require('../lib/rc1-public.cjs').sports().catch(()=>({available:false,date:day(),items:[],reason:'unavailable'}))
}
const result=previewSports(region,date,liveResult);res.setHeader('Cache-Control',result.available?(region?'public, s-maxage=21600, stale-while-revalidate=600':'public, s-maxage=90, must-revalidate'):'no-store');return res.status(200).json(result);};module.exports.normalize=normalize;module.exports.details=details;module.exports.normalizeSport=normalizeSport;
