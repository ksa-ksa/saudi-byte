'use strict';

const {fetchNewsBrief}=require('../scripts/public-news.cjs');
const sections={
  saudi:{kind:'saudi',query:'Saudi Arabia news'},
  trending:{kind:'world',query:'world news'},
  anime:{kind:'anime',query:'anime'},
  games:{kind:'topic',query:'video game releases OR gaming industry'},
  movies:{kind:'topic',query:'film releases OR cinema news'},
};
const cache=new Map();
const pending=new Map();
const freshness=5*60*1000;

async function getUpdates(section,lang){
  const key=section+':'+lang;
  const saved=cache.get(key);
  if(saved&&Date.now()-Date.parse(saved.updatedAt)<freshness)return saved;
  if(pending.has(key))return pending.get(key);
  const run=(async()=>{
    const items=await fetchNewsBrief(sections[section],lang==='ar');
    if(!items.length)return saved&&Date.now()-Date.parse(saved.updatedAt)<60*60*1000?saved:null;
    const result={section,items,updatedAt:new Date().toISOString()};
    cache.set(key,result);
    return result;
  })().finally(()=>pending.delete(key));
  pending.set(key,run);
  return run;
}

module.exports=async(req,res)=>{
  if(req.method!=='GET'){
    res.setHeader('Allow','GET');
    return res.status(405).json({error:'method'});
  }
  const {section,lang='en'}=req.query||{};
  if(!Object.hasOwn(sections,section)||!['ar','en'].includes(lang))return res.status(400).json({error:'invalid_section'});
  try{
    const data=await getUpdates(section,lang);
    if(data){
      const stale=Date.now()-Date.parse(data.updatedAt)>=freshness;
      res.setHeader('Cache-Control',stale?'no-store':'public, s-maxage=300, stale-while-revalidate=120');
      return res.status(200).json({...data,stale});
    }
  }catch{}
  res.setHeader('Cache-Control','no-store');
  return res.status(503).json({error:'updates_unavailable'});
};
