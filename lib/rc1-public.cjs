'use strict'
const day=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Riyadh'}).format(d)
async function json(url){
 const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(12500)})
 if(!res.ok||!res.body)throw Error('upstream')
 const chunks=[];let size=0
 for await(const c of res.body){size+=c.length;if(size>2097152)throw Error('limit');chunks.push(c)}
 return JSON.parse(Buffer.concat(chunks))
}
const trim=s=>String(s||'').replace(/<br\s*\/?>|<\/li>/ig,'\n').replace(/<[^>]{0,512}>/g,'').replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&nbsp;',' ').trim().slice(0,2600)
const tags={action:19,adventure:21,racing:699,simulation:599,strategy:9,RPG:122}
// Steam appdetails genres only. Search tag 122 alone is not publisher classification.
const checkedGenres={"39210":true,"230410":true,"261550":true,"292030":true,"306130":true,"413150":true,"489830":true,"812140":true,"1086940":true,"1091500":true,"1151340":true,"1158310":true,"1203620":true,"1245620":true,"1282100":true,"1297900":true,"1476970":true,"1799840":true,"2054970":true,"2186680":true,"2208920":true,"2344520":true,"2694490":true,"3156770":false,"3259780":true,"3513350":true,"3681610":true,"3751260":true,"3797790":true}
const genreMemo=new Map()
async function publisherRpg(id){
 if(Object.hasOwn(checkedGenres,id))return checkedGenres[id]
 if(genreMemo.get(id)?.until>Date.now())return genreMemo.get(id).value
 if(genreMemo.size>=200)genreMemo.delete(genreMemo.keys().next().value)
 const value=fetch('https://store.steampowered.com/api/appdetails?appids='+id+'&filters=genres&l=english&cc=sa',{redirect:'error',signal:AbortSignal.timeout(2700)}).then(r=>r.ok?r.json():null).then(d=>{const g=d?.[id]?.data?.genres;if(!Array.isArray(g))throw Error('unconfirmed');return g.some(t=>t.description==='RPG')}).catch(()=>{genreMemo.delete(id);return null})
 genreMemo.set(id,{until:Date.now()+3600000,value});return value
}
async function library(q){
 const {genre='',term='',start='0'}=q
 if(!['',...Object.keys(tags),'free','upcoming'].includes(genre)||!/^\d{1,5}$/.test(start)||Number(start)%50||term.length>80||/[\0-\x1f]/.test(term))return {status:400}
 const params=new URLSearchParams({query:term,start,count:'50',category1:'998',infinite:'1',cc:'sa',l:'arabic'})
 if(term)params.set('term',term)
 if(genre==='upcoming')params.set('filter','comingsoon')
 else if(genre==='free')params.set('maxprice','free')
 else if(genre)params.set('tags',tags[genre])
 const data=await json('https://store.steampowered.com/search/results/?'+params)
 if(!data.success||typeof data.results_html!=='string')throw Error('format')
 const items=[],seen=new Set()
 for(const chunk of data.results_html.split('</a>').slice(0,55)){
  const id=Number(/data-ds-appid="(\d{1,10})"/.exec(chunk)?.[1]),name=trim(/class="title">([^<]+)</.exec(chunk)?.[1]).slice(0,140)
  if(!id||seen.has(id)||!name||term&&!name.toLowerCase().includes(term.toLowerCase())||!chunk.includes('/app/'+id+'/'))continue
  const ids=(/data-ds-tagids="\[([\d, ]*)\]"/.exec(chunk)?.[1]||'').split(',').map(Number)
  const types=Object.keys(tags).filter(x=>ids.includes(tags[x]))
  if(genre==='free'){if(!ids.includes(113))continue;types.push('free')}else if(genre&&genre!=='upcoming'&&!types.includes(genre))continue
  seen.add(id);items.push([name,id,...types])
 }
 if(genre==='RPG'){
  const accepted=[],deadline=Date.now()+5100;let incomplete=false
  for(let i=0;i<items.length;i+=3){
   const group=items.slice(i,i+3)
   const flags=await Promise.all(group.map(x=>Date.now()<deadline||Object.hasOwn(checkedGenres,x[1])?publisherRpg(x[1]):null))
   flags.forEach((ok,j)=>{if(ok)accepted.push(group[j]);else if(ok===null)incomplete=true})
  }
  if(incomplete)throw Error('partial metadata')
  return {items:accepted,more:Number(data.total_count)>Number(start)+50}
 }
 return {items,more:Number(data.total_count)>Number(start)+50}
}
async function requirements(q){
 let id=q.id||(/^[1-9]\d{0,9}$/.test(q.q)?q.q:null)
 if(!id&&q.q&&q.q.length<=100){
 const search=await json('https://store.steampowered.com/api/storesearch/?cc=sa&l=english&term='+encodeURIComponent(q.q))
 id=search.items?.find(x=>x.name?.toLowerCase()===q.q.trim().toLowerCase())?.id
 }
 if(!/^[1-9]\d{0,9}$/.test(id))return {status:400}
 const item=(await json('https://store.steampowered.com/api/appdetails?appids='+id+'&cc=sa&l=english'))[id]?.data
 if(!item?.pc_requirements?.minimum)throw Error('missing')
 return {name:trim(item.name),minimum:trim(item.pc_requirements.minimum),recommended:trim(item.pc_requirements.recommended),url:'https://store.steampowered.com/app/'+id+'/'}
}
async function sports(){
 const date=day(new Date()),items=[]
 const feed=await json('https://site.api.espn.com/apis/site/v2/sports/soccer/ksa.1/scoreboard')
 if(feed.leagues?.[0]?.slug!=='ksa.1'||!Array.isArray(feed.events))throw Error('source')
 for(const event of feed.events){
  const d=new Date(event.date)
  if(!Number.isFinite(+d)||day(d)!==date)continue
  const sides=event.competitions?.[0]?.competitors||[],home=sides.find(x=>x.homeAway==='home'),away=sides.find(x=>x.homeAway==='away')
  if(!home?.team?.displayName||!away?.team?.displayName)continue
  const type=event.status?.type,state=type?.completed?'finished':type?.state==='in'?'live':type?.name==='STATUS_SCHEDULED'?'scheduled':'other'
  const score=x=>/^\d+$/.test(x.score)&&['finished','live'].includes(state)?Number(x.score):null
  items.push({id:event.id,date:d.toISOString(),league:'Saudi Pro League',country:'Saudi Arabia',home:home.team.displayName,away:away.team.displayName,homeLogo:home.team.logo,awayLogo:away.team.logo,state,status:type?.shortDetail,homeGoals:score(home),awayGoals:score(away)})
 }
 return {items,date,available:true,completeSaudiCoverage:false,source:'ESPN · Saudi Pro League'}
}
module.exports={sports,requirements,library}

