'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync(require('node:path').join(__dirname,'../api/sb-ai-beta.js'),'utf8');
const sandbox={module:{exports:{}},console,URL,URLSearchParams,AbortSignal,process:{env:{}}};
vm.createContext(sandbox);
vm.runInContext(source,sandbox,{filename:'sb-ai-beta.js'});
const run=(q,h=[])=>sandbox.contextRoute(q,h.map(([role,text])=>({role,parts:[{text}]})));
const weather=(q,h=[])=>sandbox.contextWeather(q,h.map(([role,text])=>({role,parts:[{text}]})));
const pair=(q,a)=>[['user',q],['model',a]];
assert.equal(weather('What is the weather lik? DAMMA').city,'Dammam');
assert.equal(weather('DAMMA',pair('weather tomorrow','Which city would you like the weather for?')).city,'Dammam');
assert.equal(weather('DAMMA',pair('weather tomorrow','Which city would you like the weather for?')).tomorrow,true);
assert.equal(weather('بكرة',pair('weather in Dammam','Current weather in Dammam, Saudi Arabia: 22°C.')).tomorrow,true);
assert.equal(weather('Tell me a joke',pair('weather','Which city would you like the weather for?')),null);
assert.equal(run('latset anmie news').kind,'search');
assert.equal(run('stem deals').kind,'deals');
assert.equal(run('What about manga?',pair('latest anime news','Here are the headlines.')).kind,'search');
assert.equal(run('Cyberpunk 2077',pair('Steam deals','Which game?')).query,'Steam deals Cyberpunk 2077');
assert.equal(run('RTX 4070',pair('PC upgrade','Which GPU?')).kind,'pc');
assert.equal(run('Windows 11',pair('software','Which version?')).kind,'software');
assert.equal(run('translate hello',pair('Steam deals','Which game?')).kind,'translation');
assert.equal(run('thanks',pair('weather','Which city would you like the weather for?')).kind,'chat');
assert.equal(run('موضوع جديد قصة',pair('weather','Which city would you like the weather for?')).continuation,false);
assert.equal(run('calcluate 2 + 2').kind,'math');
assert.equal(sandbox.isSaudiNewsBrief('أخبار عن السعودية'),true);
assert.equal(sandbox.isSaudiNewsBrief('What are the latest headlines from Saudi Arabia?'),true);
assert.equal(sandbox.isSaudiNewsBrief('أخبار سوق الأسهم في السعودية'),false);

const feedItem=(title,url,date)=>`<item><title>${title}</title><link>${url}</link><pubDate>${date}</pubDate></item>`;
const recent=new Date(Date.now()-12*3600000).toUTCString();
const stale=new Date(Date.now()-10*86400000).toUTCString();
const req={method:'POST',headers:{origin:'https://test.invalid',host:'test.invalid'},body:{question:'اخبار عن السعودية',lang:'en',history:[]}};
async function request(){
 const res={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;}};
 await sandbox.module.exports(req,res);
 return res;
}
(async()=>{
 const urls=[];
 sandbox.fetch=async input=>{
  const url=new URL(input);
  urls.push(url);
  return {ok:true,text:async()=>'<rss>'+[
   feedItem('خبر حديث عن المملكة','https://news.google.com/rss/articles/latest',recent),
   feedItem('خبر قديم','https://news.google.com/rss/articles/stale',stale),
   feedItem('رابط خارج المصدر','https://example.invalid/news',recent),
   feedItem('خبر حديث عن المملكة','https://news.google.com/rss/articles/duplicate',recent),
  ].join('')+'</rss>'};
 };
 const direct=await request();
 assert.equal(direct.code,200);
 assert.equal(direct.body.provider,'public_news');
 assert.match(direct.body.answer,/أحدث العناوين/);
 assert.equal(direct.body.sources.length,1);
 assert.match(urls[0].searchParams.get('q'),/^السعودية when:7d$/);
 assert.equal(urls[0].searchParams.get('ceid'),'SA:ar');
 sandbox.fetch=async input=>{
  const url=new URL(input);
  if(url.hostname==='news.google.com')throw Error('feed unavailable');
  assert.equal(url.href,'https://www.arabnews.com/cat/1/rss.xml');
  return {ok:true,text:async()=>feedItem('Saudi headline','https://www.arabnews.com/node/123456/saudi-arabia',recent)};
 };
 const fallback=await request();
 assert.equal(fallback.code,200);
 assert.equal(fallback.body.sources[0].detail,'Arab News');
 console.log('Routing and Saudi news feed regressions passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
