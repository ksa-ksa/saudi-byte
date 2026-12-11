'use strict';

const {capabilities}=require('../lib/omni-attachment.cjs');
const {compareProducts}=require('../lib/nexus-retail.cjs');
const {imageSettings}=require('../lib/nexus-image-settings.cjs');

const monitored = [
  {name:'Epic Games',origin:'https://status.epicgames.com',group:'gaming',detail:'Fortnite / Epic Games Store'},
  {name:'Discord',origin:'https://discordstatus.com',group:'social',detail:'Voice / chat'},
  {name:'Twitch',origin:'https://status.twitch.com',group:'social',detail:'Streaming'}
];
const referenceServices=[
  {name:'Roblox',url:'https://status.roblox.com/',group:'gaming'},
  {name:'Steam',url:'https://steamstat.us/',group:'gaming',source:'community'},
  {name:'PlayStation Network',url:'https://status.playstation.com/',group:'gaming'},
  {name:'Xbox Network',url:'https://support.xbox.com/en-US/xbox-live-status',group:'gaming'},
  {name:'EA SPORTS FC / EA',url:'https://help.ea.com/en/server-status/',group:'gaming'},
  {name:'Call of Duty / Warzone',url:'https://support.activision.com/onlineservices',group:'gaming'},
  {name:'GTA Online / Rockstar',url:'https://support.rockstargames.com/servicestatus',group:'gaming'},
  {name:'VALORANT / League of Legends',url:'https://status.riotgames.com/',group:'gaming'},
  {name:'Netflix',url:'https://help.netflix.com/ar/is-netflix-down',group:'social'}
];

async function upstream(url, signal) {
  const response = await fetch(url, {
    redirect: 'error', signal,
    headers: {Accept: 'application/json', 'User-Agent': 'SaudiByteNexus/1.0 (saudi-byte.vercel.app)'}
  });
  if (!response.ok) throw Error('upstream');
  return response.json();
}

const researchLimits=new Map();
function allowResearch(req) {
  const now=Date.now();
  for(const [key,value] of researchLimits)if(value.until<=now)researchLimits.delete(key);
  const key=String(req.headers?.['x-vercel-forwarded-for']||req.headers?.['x-forwarded-for']||'unknown').split(',')[0].slice(0,90);
  const state=researchLimits.get(key)||{until:now+60000,count:0};
  if(researchLimits.size>=1200||state.count>=8)return false;
  state.count++;
  researchLimits.set(key,state);
  return true;
}
function queryURL(endpoint,params){
  const url=new URL(endpoint);
  url.search=new URLSearchParams(params);
  return url;
}
function year(value){return Number.isInteger(value)&&value>=0&&value<10000?String(value):'';}
async function reputation(host){
  const endpoints=['https://security.cloudflare-dns.com/dns-query','https://cloudflare-dns.com/dns-query'];
  const results=await Promise.all(endpoints.map(async endpoint=>{
    const url=queryURL(endpoint,{name:host,type:'A'});
    const response=await fetch(url,{headers:{Accept:'application/dns-json'},redirect:'error',signal:AbortSignal.timeout(4000)});
    if(!response.ok)throw Error('dns_status');
    const data=await response.json();
    return Array.isArray(data.Answer)?data.Answer.filter(row=>row.type===1).map(row=>row.data):[];
  }));
  const [filtered,regular]=results;
  if(!regular.some(ip=>ip!=='0.0.0.0'&&/^\d+(?:\.\d+){3}$/.test(ip)))return 'inconclusive';
  if(filtered.includes('0.0.0.0'))return 'blocked';
  if(filtered.some(ip=>/^\d+(?:\.\d+){3}$/.test(ip)))return 'not_blocked';
  return 'inconclusive';
}
function excerpt(value){
 return typeof value==='string'?value.slice(0,5000).replace(/<[^<>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,780):'';
}
function steamRequirements(value){
 if(typeof value!=='string')return '';
 return value.slice(0,6000).replace(/<br\s*\/?\s*>|<\/li>|<\/p>/gi,'\n')
  .replace(/<[^<>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\n{2,}/g,'\n').trim().slice(0,2200);
}
async function research(query){
  const lang=/\p{Script=Arabic}/u.test(query)?'ar':'en';
  const wiki='https://'+lang+'.wikipedia.org';
  const jobs=[
    ['Wikipedia',queryURL(wiki+'/w/api.php',{action:'query',generator:'search',gsrsearch:query,gsrlimit:'4',prop:'extracts',exintro:'1',explaintext:'1',exlimit:'4',format:'json',formatversion:'2'}),data=>{
      if(!Array.isArray(data.query?.pages)){if(data.error)throw Error('format');return [];}
      return data.query.pages.sort((a,b)=>(a.index||0)-(b.index||0)).map(row=>({title:row.title,url:wiki+'/wiki/'+encodeURIComponent(String(row.title).replaceAll(' ','_')),excerpt:excerpt(row.extract)}));
    }],
    ['Crossref',queryURL('https://api.crossref.org/works',{query,rows:'4',select:'title,DOI,published,abstract'}),data=>{
      if(!Array.isArray(data.message?.items))throw Error('format');
      return data.message.items.map(row=>({title:row.title?.[0],url:typeof row.DOI==='string'?'https://doi.org/'+row.DOI.split('/').map(encodeURIComponent).join('/'):'',date:year(row.published?.['date-parts']?.[0]?.[0]),excerpt:excerpt(row.abstract)}));
    }],
    ['Open Library',queryURL('https://openlibrary.org/search.json',{q:query,limit:'3',fields:'key,title,first_publish_year'}),data=>{
      if(!Array.isArray(data.docs))throw Error('format');
      return data.docs.map(row=>({title:row.title,url:/^\/works\/OL\d+W$/.test(row.key)?'https://openlibrary.org'+row.key:'',date:year(row.first_publish_year)}));
    }]
  ];
  const results=await Promise.all(jobs.map(async([name,url,read])=>{
    try{
      const items=read(await upstream(url,AbortSignal.timeout(6500))).filter(row=>typeof row.title==='string'&&row.url).map(row=>({...row,title:row.title.slice(0,210),source:name}));
      return {name,ok:true,items};
    }catch{return {name,ok:false,items:[]};}
  }));
  const unique=new Map();
  for(const row of results.flatMap(source=>source.items))if(!unique.has(row.url))unique.set(row.url,row);
  return {sources:results.map(({name,ok})=>({name,ok})),items:[...unique.values()],checkedAt:new Date().toISOString()};
}

async function knowledgeSearch(query){
  const lang=/\p{Script=Arabic}/u.test(query)?'ar':'en';
  const base='https://'+lang+'.wikipedia.org';
  const url=queryURL(base+'/w/api.php',{action:'query',list:'search',srsearch:query,srlimit:'5',srprop:'timestamp|snippet',format:'json'});
  const data=await upstream(url,AbortSignal.timeout(6500));
  if(!Array.isArray(data.query?.search))throw Error('format');
  return data.query.search.slice(0,5).filter(row=>typeof row.title==='string').map(row=>({
    title:row.title.slice(0,200),
    url:base+'/wiki/'+encodeURIComponent(row.title.replaceAll(' ','_')),
    excerpt:excerpt(row.snippet),
    date:typeof row.timestamp==='string'?row.timestamp.slice(0,10):'',
    source:'Wikipedia'
  }));
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if(req.method==='POST'&&req.query?.kind==='intelligence-tool'){
    const host=req.headers.host;
    if(process.env.VERCEL_ENV!=='preview'||process.env.VERCEL_GIT_COMMIT_REF!=='saudi-99-new-design'||
      !host||![process.env.VERCEL_URL,process.env.VERCEL_BRANCH_URL].includes(host)||
      !/^saudi-99-(?:new-)?[a-z0-9-]+-saudi-byte\.vercel\.app$/.test(host))
      return res.status(404).json({error:'scope'});
    if(req.headers.origin!=='https://'+req.headers.host||req.body?.consent!==true)return res.status(403).json({error:'consent'});
    if(!allowResearch(req))return res.status(429).json({error:'rate_limit'});
    const controller=new AbortController();
    res.once?.('close',()=>{if(!res.writableEnded)controller.abort();});
    const body=req.body;
    const boundedQuery=typeof body.text==='string'&&body.text.trim()&&body.text.length<=120&&!/https?:|@|password|secret|api[_ -]?key|كلمة المرور/i.test(body.text);
    if(body.op==='search'||body.op==='research'){
      if(!boundedQuery)return res.status(400).json({error:'query'});
      if(body.op==='research'){
        const result=await research(body.text.trim());
        return res.status(result.sources.some(source=>source.ok)?200:502).json(result);
      }
      const headlines=await require('./sb-ai-beta.js').independentSearch(body.text.trim(),body.lang==='ar'?'ar':'en').catch(()=>[]);
      if(headlines.length)return res.json({items:headlines,resultType:'recent_news',checkedAt:new Date().toISOString()});
      try{
        const items=await knowledgeSearch(body.text.trim());
        return res.json({items,resultType:'reference',checkedAt:new Date().toISOString()});
      }catch{return res.status(502).json({error:'lookup_unavailable'});}
    }
    const {freeTool}=require('../lib/intelligence-free-tools.cjs');
    const {status,...result}=await freeTool(body,process.env.SB_OPENROUTER_API_KEY?.trim(),controller.signal);
    return res.status(status).json(result);
  }
  if(req.method==='POST'&&req.query?.kind==='shop-compare'){
    if(req.headers.origin!=='https://'+req.headers.host)return res.status(403).json({error:'origin'});
    if(req.body?.consent!==true)return res.status(400).json({error:'consent'});
    if(!allowResearch(req)){res.setHeader('Retry-After','60');return res.status(429).json({error:'rate_limit'});}
    try{return res.json(await compareProducts(req.body.links,req.body.localJarir===true));}
    catch(error){return res.status(400).json({error:error.message==='different_retailers'?'different_retailers':'product_url'});}
  }
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({error: 'method'});
  }
  const {kind, q} = req.query || {};
  if(kind==='game-requirements'){
    if(typeof q!=='string'||!/^[1-9]\d{0,9}$/.test(q))return res.status(400).json({error:'app'});
    if(!allowResearch(req)){res.setHeader('Retry-After','60');return res.status(429).json({error:'rate_limit'});}
    const url=queryURL('https://store.steampowered.com/api/appdetails',{appids:q,cc:'sa',l:'english'});
    try{
      const rows=await upstream(url,AbortSignal.timeout(6500));
      const requirements=rows[q]?.data?.pc_requirements;
      const minimum=steamRequirements(requirements?.minimum),recommended=steamRequirements(requirements?.recommended);
      if(!minimum&&!recommended)return res.status(404).json({error:'no_requirements'});
      return res.json({minimum,recommended,url:'https://store.steampowered.com/app/'+q+'/',source:'Steam',checkedAt:new Date().toISOString()});
    }catch{return res.status(502).json({error:'steam_unavailable'});}
  }
  if(kind==='reputation'){
    if(typeof q!=='string'||q.length>253||!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{1,62}$/i.test(q)||/\.(?:local|internal|localhost|test|invalid|example|onion)$/i.test(q))return res.status(400).json({error:'domain'});
    if(!allowResearch(req)){res.setHeader('Retry-After','60');return res.status(429).json({error:'rate_limit'});}
    try{return res.json({status:await reputation(q),source:'Cloudflare 1.1.1.1 for Families'});}
    catch{return res.status(502).json({error:'reputation_unavailable'});}
  }
  if (kind === 'ping') return res.json({ok: true});
  if(kind==='intelligence-capabilities'){
    const freeImages=process.env.VERCEL_ENV==='preview'&&process.env.SB_IMAGE_FREE_ONLY_VERIFIED==='true'&&imageSettings().available;
    return res.json({image:freeImages,imageEdit:freeImages,freeAssistant:Boolean(process.env.SB_OPENROUTER_API_KEY?.trim())});
  }
  if (kind === 'capabilities') {
    const image=imageSettings().available;
    const fallback=Boolean(process.env.SB_OPENROUTER_API_KEY?.trim());
    return res.json({...capabilities(process.env),image,imageEdit:image,fallback});
  }
  if (kind === 'radar') {
    const items = await Promise.all(monitored.map(async ({name, origin, group, detail}) => {
      try {
        const data = await upstream(origin + '/api/v2/status.json', AbortSignal.timeout(4500));
        if (!['none', 'minor', 'major', 'critical', 'maintenance'].includes(data.status?.indicator)) throw Error('format');
        return {name, group, detail, url: origin, status: data.status.indicator, description: String(data.status.description).slice(0, 140), updated: data.page?.updated_at};
      } catch {
        return {name, group, detail, url: origin, status: 'unavailable'};
      }
    }));
    if (items.some(item => item.status !== 'unavailable')) res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=180');
    return res.json({items, references:referenceServices, checkedAt: new Date().toISOString()});
  }
  if(kind==='research'){
    if(typeof q!=='string'||!q.trim()||q.length>120)return res.status(400).json({error:'query'});
    if(!allowResearch(req)){res.setHeader('Retry-After','60');return res.status(429).json({error:'rate_limit'});}
    const data=await research(q.trim());
    return res.status(data.sources.some(source=>source.ok)?200:502).json(data);
  }
  if (kind === 'search') {
    if (typeof q !== 'string' || !q.trim() || q.length > 120) return res.status(400).json({error: 'query'});
    try{return res.json({items:await knowledgeSearch(q.trim())});}
    catch{return res.status(502).json({error:'lookup_unavailable'});}
  }
  return res.status(400).json({error: 'kind'});
};
