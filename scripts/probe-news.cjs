const fs=require('node:fs');
const targets={
 google_ar:'https://news.google.com/rss/search?q=%D8%A7%D9%84%D8%B3%D8%B9%D9%88%D8%AF%D9%8A%D8%A9+when%3A7d&hl=ar&gl=SA&ceid=SA%3Aar',
 google_en:'https://news.google.com/rss/search?q=Saudi+Arabia+when%3A7d&hl=en&gl=SA&ceid=SA%3Aen',
 arabnews:'https://www.arabnews.com/cat/1/rss.xml',
 alarabiya:'https://www.alarabiya.net/tools/mrss/saudi-today.xml',
 alriyadh:'https://www.alriyadh.com/rss',
 gdelt:'https://api.gdeltproject.org/api/v2/doc/doc?query=Saudi%20Arabia&mode=ArtList&format=json&timespan=7d&maxrecords=12',
 aj:'https://www.aljazeera.net/aljazeerarss/ar',
 spa:'https://www.spa.gov.sa/feeds/latest-news',
};
(async()=>{
 await Promise.all(Object.entries(targets).map(async([name,url])=>{
  try{
   const r=await fetch(url,{signal:AbortSignal.timeout(9000),headers:{'User-Agent':'SaudiByteAI/2.0 public search'}});
   const body=await r.text();
   console.log('SB_FEED_PROBE',name,r.status,r.headers.get('content-type'),body.length,[...body.matchAll(/<item\b/g)].length,
   body.match(/<pubDate>([^<]+)/)?.[1]||'',body.match(/<link>(https:\/\/[^<]+)/)?.[1]?.slice(0,100)||'',body.trim().slice(0,65));
  }catch(e){console.log('SB_FEED_PROBE',name,e.name,e.cause?.code||'');}
 }));
 fs.mkdirSync('public',{recursive:true});fs.writeFileSync('public/index.html','Health check');
})().catch(e=>{console.error(e);process.exitCode=1;});
