'use strict';
const feeds=[
 {name:'Windows Blog',url:'https://blogs.windows.com/windowsexperience/feed/',host:'blogs.windows.com'},
 {name:'Xbox Wire',url:'https://news.xbox.com/en-us/feed/',host:'news.xbox.com'}
];
function decode(s){return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,'$1').replace(/&(?:amp|lt|gt|quot|apos|#39|#x27|#\d{1,7}|#x[0-9a-f]{1,6});/gi,m=>{const named={'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"};if(named[m])return named[m];const n=m.startsWith('&#x')?parseInt(m.slice(3,-1),16):Number(m.slice(2,-1));return Number.isInteger(n)&&n>0&&n<=0x10ffff&&!(n>=0xd800&&n<=0xdfff)?String.fromCodePoint(n):m})}
function value(item,tag){const re=new RegExp('<'+tag+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+tag+'>','i');return decode(re.exec(item)?.[1]||'').trim()}
function articleImage(item,feed){
 const encoded=value(item,'content:encoded')||value(item,'description');
 const media=/<media:(?:thumbnail|content)\b[^>]*?\burl=["']([^"']+)["']/i.exec(item)?.[1];
 const enclosure=/<enclosure\b[^>]*?\burl=["']([^"']+)["']/i.exec(item)?.[1];
 const image=/<img\b[^>]*?\bsrc=["']([^"']+)["']/i.exec(encoded)?.[1];
 for(const candidate of [media,enclosure,image]){
  if(!candidate)continue;
  try{
   const url=new URL(decode(candidate));
   const cdn={ 'blogs.windows.com':['blogs.windows.com','winblogs.azureedge.net'], 'news.xbox.com':['news.xbox.com','xboxwire.thesourcemediaassets.com'] };
   const hosts=cdn[feed.host]||[feed.host];
   if(url.protocol==='https:'&&hosts.includes(url.hostname)&&!url.username&&!url.password&&!url.port&&/\.(?:jpe?g|png|webp|avif)$/i.test(url.pathname))return url.href;
  }catch{}
 }
 return '';
}
function parse(xml,feed){const items=[];for(const match of xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)){const item=match[1],title=value(item,'title').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').slice(0,240),date=Date.parse(value(item,'pubDate'));let url;try{url=new URL(value(item,'link'))}catch{continue}if(!title||!Number.isFinite(date)||date>Date.now()+86400000||url.protocol!=='https:'||url.hostname!==feed.host||url.username||url.password)continue;const image=articleImage(item,feed);items.push({title,date:new Date(date).toISOString(),url:url.href,source:feed.name,...(image&&{image})});if(items.length>=12)break}return items}
async function load(feed){const res=await fetch(feed.url,{signal:AbortSignal.timeout(7000),redirect:'error',headers:{Accept:'application/rss+xml,application/xml,text/xml'}});if(!res.ok||!res.body)throw Error('source');const chunks=[];let n=0;for await(const chunk of res.body){n+=chunk.length;if(n>1024*1024)throw Error('size');chunks.push(chunk)}const xml=Buffer.concat(chunks,n).toString('utf8');if(!/<rss\b/i.test(xml))throw Error('format');const items=parse(xml,feed);if(!items.length)throw Error('empty');return items}
module.exports=async function(req,res){if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).json({error:'Method not allowed'})}const results=await Promise.allSettled(feeds.map(load)),items=[],unavailable=[];results.forEach((r,i)=>{if(r.status==='fulfilled')items.push(...r.value);else unavailable.push(feeds[i].name)});const unique=[...new Map(items.map(x=>[x.url,x])).values()].sort((a,b)=>Date.parse(b.date)-Date.parse(a.date)).slice(0,12);res.setHeader('Cache-Control',unique.length?'public, s-maxage=300, stale-while-revalidate=600':'no-store');return res.status(200).json({items:unique,unavailable,fetchedAt:new Date().toISOString()})};module.exports.parse=parse;