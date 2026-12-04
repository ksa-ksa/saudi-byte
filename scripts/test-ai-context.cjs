'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const entry=require('node:path').join(__dirname,'../api/sb-ai-beta.js');
const source=fs.readFileSync(entry,'utf8');
const sandbox={module:{exports:{}},require:require('node:module').createRequire(entry),console,URL,URLSearchParams,AbortSignal,AbortController,process:{env:{}}};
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
async function request(question=req.body.question){
 const res={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;}};
 await sandbox.module.exports({...req,body:{...req.body,question}},res);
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
 assert.equal(run('Give me update about anime').kind,'search');
 assert.notEqual(run('Update my GPU drivers').kind,'search');
 assert.equal(sandbox.newsBriefTopic('What is happening in the world today?').kind,'world');
 sandbox.fetch=async input=>{
  const url=new URL(input);
  assert.equal(url.searchParams.get('q'),'anime when:7d');
  return {ok:true,text:async()=>feedItem('Anime production announces new release','https://news.google.com/rss/articles/anime',recent)};
 };
 const anime=await request('Give me update about anime');
 assert.equal(anime.body.provider,'public_news');
 assert.match(anime.body.answer,/latest anime headlines/);
 assert.equal(anime.body.sources.length,1);
 sandbox.fetch=async input=>{
  const url=new URL(input);
  if(url.hostname==='news.google.com'){
   assert.equal(url.searchParams.get('q'),'world news when:7d');
   throw Error('feed unavailable');
  }
  assert.equal(url.hostname,'feeds.bbci.co.uk');
  return {ok:true,text:async()=>feedItem('International headline','https://www.bbc.com/news/world/example',recent)};
 };
 const world=await request('Give me the latest world news');
 assert.equal(world.body.provider,'public_news');
 assert.equal(world.body.sources[0].detail,'BBC News');
 sandbox.fetch=async()=>{throw Error('feeds unavailable');};
 assert.equal((await request('Give me update about anime')).body.provider,'news_unavailable');
 sandbox.process.env.SB_AI_API_KEY='fixture';
 sandbox.process.env.SB_AI_MODEL='gemini-2.5-flash';
 sandbox.process.env.SB_GROQ_API_KEY='fixture';
 sandbox.process.env.SB_GROQ_MODEL='retired-fixture';
 const history=Array.from({length:22},(_,i)=>({role:i%2?'assistant':'user',text:'x'.repeat(1200)}));
 history.push({role:'user',text:'ميزانيتي ١٢٠٠ ريال وأبي ألعب بدقة 1080p.'});
 const query='طيب وش تنصحني بالكرت؟';
 async function arabicRequest(attachment){
  const res={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;}};
  await sandbox.module.exports({...req,headers:{...req.headers,'x-vercel-forwarded-for':'fixture-ar'},body:{question:query,lang:'ar',history,attachment}},res);
  return res;
 }
 let calls=[],geminiPayload;const groqModels=[];
 sandbox.fetch=async (input,options)=>{
  const host=new URL(input).hostname;
  calls.push(host);
  const data=JSON.parse(options.body);
  if(host==='generativelanguage.googleapis.com'){
   geminiPayload=data;
   return {ok:false,status:503,json:async()=>({})};
  }
  assert.equal(host,'api.groq.com');
  groqModels.push(data.model);
  if(data.model==='retired-fixture')return {ok:false,status:404,json:async()=>({})};
  assert(data.messages.at(-1).content.endsWith(query));
  for(let i=1;i<data.messages.length;i++)assert.notEqual(data.messages[i].role,data.messages[i-1].role);
  return {ok:true,json:async()=>({choices:[{message:{content:'خلّ ميزانيتك ١٢٠٠ ريال وركّز على أداء 1080p.'}}]})};
 };
 assert.equal((await arabicRequest()).body.provider,'groq');
 assert.deepEqual(groqModels,['retired-fixture','openai/gpt-oss-20b']);
 assert.match(geminiPayload.systemInstruction.parts[0].text,/Saudi wording/);
 const turns=geminiPayload.contents.flatMap(turn=>turn.parts).map(part=>part.text);
 assert.equal(turns.pop(),query);
 assert(turns.reduce((n,text)=>n+text.length,0)<=6500);
 assert.match(turns.at(-1),/١٢٠٠/);
 calls=[];
 assert.equal((await arabicRequest({mime:'text/plain',data:'dGVzdA=='})).code,502);
 assert.deepEqual(calls,['generativelanguage.googleapis.com']);
 calls=[];
 sandbox.fetch=async input=>{calls.push(new URL(input).hostname);return {ok:true,json:async()=>({candidates:[{finishReason:'PROHIBITED_CONTENT'}]})};};
 assert.equal((await arabicRequest()).code,422);
 assert.deepEqual(calls,['generativelanguage.googleapis.com']);
 let close;
 const disconnected={setHeader(){},once(event,handler){assert.equal(event,'close');close=handler;},status(){throw Error('Unexpected response after disconnect');}};
 sandbox.fetch=async (_input,{signal})=>{
  close();
  assert(signal.aborted,'The cloud request must be aborted on client close');
  signal.throwIfAborted();
 };
 await sandbox.module.exports({...req,headers:{...req.headers,'x-vercel-forwarded-for':'fixture-close'},body:{question:'Explain merge sort in one sentence',lang:'en'}},disconnected);
 console.log('Routing, Arabic context budget, failover, attachment privacy, cancellation, and provider safeguards passed');
})().catch(error=>{console.error(error);process.exitCode=1;});
