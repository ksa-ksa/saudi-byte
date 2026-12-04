'use strict';
const {randomBytes}=require('node:crypto');
const sources={
  xbox:'https://support.xbox.com/xbox-live-status',playstation:'https://status.playstation.com/',github:'https://www.githubstatus.com/',steam:'https://store.steampowered.com/',
};
async function json(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(4500),redirect:'error',headers:{'User-Agent':'SaudiByteOnePreview/1.0 (https://saudi-byte.vercel.app)','Accept':'application/json'}});
 if(!r.ok)throw Error('source');
 return r.json();
}
async function articles(query,lang){
 const wiki=lang==='ar'?'ar.wikipedia.org':'en.wikipedia.org';
 const endpoint=new URL('https://'+wiki+'/w/api.php');
 endpoint.search=new URLSearchParams({action:'query',list:'search',srsearch:query,srlimit:'6',srprop:'',format:'json'});
 const response=await json(endpoint);
 return (response.query?.search||[]).map(x=>({title:x.title,url:'https://'+wiki+'/wiki/'+encodeURIComponent(x.title.replaceAll(' ','_'))}));
}
async function weather(query,lang){
 const geo=new URL('https://geocoding-api.open-meteo.com/v1/search');
 geo.search=new URLSearchParams({name:query,count:'4',language:lang});
 const g=await json(geo), city=g.results?.find(x=>x.country_code==='SA')||g.results?.[0];
 if(!city)return null;
 const api=new URL('https://api.open-meteo.com/v1/forecast');
 api.search=new URLSearchParams({latitude:String(city.latitude),longitude:String(city.longitude),current:'temperature_2m,wind_speed_10m',timezone:'auto'});
 const response=await json(api);
 return {city:[city.name,city.country].filter(Boolean).join(', '),temperature:response.current.temperature_2m,wind:response.current.wind_speed_10m,time:response.current.time,sources:[{title:'Open-Meteo',url:'https://open-meteo.com/'}]};
}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='GET')return res.status(405).json({error:'method'});
 const {kind,q='',lang='ar'}=req.query||{};
 if(typeof q!=='string'||q.length>120||!['ar','en'].includes(lang)||typeof kind!=='string')return res.status(400).json({error:'input'});
 try{
  if(kind==='ping')return res.json({ok:true});
  if(kind==='speed'){res.setHeader('Content-Type','application/octet-stream');res.setHeader('Cache-Control','no-store, no-transform');return res.send(randomBytes(512*1024));}
  if(kind==='weather'){
    if(q.trim().length<2)return res.status(400).json({error:'city'});
    const data=await weather(q.trim(),lang);
    return data?res.json(data):res.status(404).json({error:'city'});
  }
  if(kind==='search'||kind==='tour'){
    if(q.trim().length<2)return res.status(400).json({error:'query'});
    const hits=await articles(q.trim(),lang);
    if(kind==='tour')hits.unshift({title:lang==='ar'?'روح السعودية':'Visit Saudi',url:'https://www.visitsaudi.com/'});
    return res.json({sources:hits,lines:hits.map(x=>x.title)});
  }
  if(kind==='dns'){
    const input=q.trim().toLowerCase().replace(/\.$/,'');
    const name=/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(input)?input:'';
    if(!name)return res.status(400).json({error:'domain'});
    const response=await json('https://dns.google/resolve?name='+encodeURIComponent(name)+'&type=A');
    return res.json({lines:(response.Answer||[]).map(x=>String(x.data)),sources:[{title:'Google Public DNS',url:'https://developers.google.com/speed/public-dns'}]});
  }
  if(kind==='radar'){
    const checks=await Promise.all(Object.entries(sources).map(async ([name,url])=>{
      try{const response=await fetch(url,{method:'HEAD',signal:AbortSignal.timeout(3300),redirect:'manual'});
        return name+' · HTTP '+response.status;
      }catch{return name+' · '+(lang==='ar'?'تعذّر الاتصال من خادم المعاينة':'Unreachable from this preview server');}
    }));
    return res.json({lines:[lang==='ar'?'استجابة صفحة الحالة من الخادم؛ لا تثبت حالة اللعبة أو الخدمة.':'Status page reachability from the server; this does not measure game or service uptime.',...checks],sources:Object.entries(sources).map(([title,url])=>({title,url}))});
  }
  return res.status(400).json({error:'kind'});
 }catch{return res.status(502).json({error:'upstream'});}
};
