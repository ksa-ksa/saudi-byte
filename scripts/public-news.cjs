'use strict';

const fetchSearchSource=async (url,fetcher=fetch)=>{
 const response=await fetcher(url,{signal:AbortSignal.timeout(4500),headers:{'User-Agent':'SaudiByteAI/2.0 public search'}});
 if(!response.ok)throw Error('search');
 return response;
};
async function fetchNewsBrief(topic,ar,fetcher=fetch){
 const u=new URL('https://news.google.com/rss/search');
 const country=topic.kind==='saudi'||ar?'SA':'US';
 const query=ar&&topic.kind==='saudi'?'السعودية':ar&&topic.kind==='world'?'اخبار العالم':topic.query;
 u.search=new URLSearchParams({q:query+' when:7d',hl:ar?'ar':country==='SA'?'en':'en-US',gl:country,ceid:country+':'+(ar?'ar':'en')});
 const entries=await fetchSearchSource(u,fetcher).then(result=>result.text()).then(xml=>readNewsFeed(xml,['news.google.com'])).catch(()=>[]);
 if(entries.length)return entries;
 const fallback={
  saudi:['https://www.arabnews.com/cat/1/rss.xml',['www.arabnews.com','arabnews.com'],'Arab News'],
  anime:['https://www.animenewsnetwork.com/all/rss.xml?ann-edition=us',['www.animenewsnetwork.com','animenewsnetwork.com'],'Anime News Network'],
  world:['https://feeds.bbci.co.uk/news/world/rss.xml',['www.bbc.com','www.bbc.co.uk'],'BBC News'],
 }[topic.kind];
 if(!fallback)return [];
 const [url,hosts,label]=fallback;
 return fetchSearchSource(url,fetcher).then(result=>result.text()).then(xml=>readNewsFeed(xml,hosts).map(item=>({...item,detail:item.detail||label}))).catch(()=>[]);
}
function readNewsFeed(xml,hosts,hasTopic=()=>true,maxAgeDays=7){
 const decode=value=>String(value||'').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/<[^>]*>/g,'').replace(/&(?:amp|lt|gt|quot|apos|#39);/g,key=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&#39;':"'"})[key]).trim();
 const now=Date.now(),seen=new Set(),items=[];
 for(const [,entry] of xml.slice(0,600000).matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)){
  const tag=name=>decode(entry.match(new RegExp('<'+name+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+name+'>'))?.[1]);
  const title=tag('title'),published=Date.parse(tag('pubDate'));
  if(!title||seen.has(title)||!hasTopic(title)||!Number.isFinite(published)||now-published>maxAgeDays*86400000||published>now+3600000)continue;
  try{
   const url=new URL(tag('link'));
   if(url.protocol!=='https:'||url.username||url.password||!hosts.includes(url.hostname))continue;
   seen.add(title);
   items.push({title:title.slice(0,220),url:url.href,date:new Date(published).toISOString().slice(0,10),detail:tag('source').slice(0,100),published});
  }catch{}
 }
 return items.sort((a,b)=>b.published-a.published).slice(0,6).map(({published,...item})=>item);
}

module.exports={fetchSearchSource,fetchNewsBrief,readNewsFeed};
