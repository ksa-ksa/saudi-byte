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

const lookup=sandbox.currentLookupIntent('i need info about doomsday 2026 film marval',[],Date.UTC(2026,11,1));
assert.equal(lookup.film,true);
assert.match(lookup.query,/doomsday.*marvel/i);
assert.equal(sandbox.currentLookupIntent('no 2026',[{role:'user',parts:[{text:'Recommend mainstream films'}]},{role:'model',parts:[{text:'Which year?'}]}],Date.UTC(2026,11,1)).year,2026);
assert.equal(sandbox.currentLookupIntent('hello',[],Date.UTC(2026,11,1)),null);
assert.equal(sandbox.knowledgeIntent('Who is the current president of France?',[],Date.UTC(2026,11,1)).strict,true);
assert.equal(sandbox.knowledgeIntent('What is the theory of relativity?',[],Date.UTC(2026,11,1)).strict,false);
assert.equal(sandbox.knowledgeIntent('What is my password?',[],Date.UTC(2026,11,1)),null);
assert.equal(sandbox.knowledgeIntent('Write a story about a president',[],Date.UTC(2026,11,1)),null);
assert.equal(sandbox.knowledgeIntent('Hello Lina',[],Date.UTC(2026,11,1)),null);
assert.equal(sandbox.knowledgeTTL({query:'football score today',strict:true}),60000);
const feedItem=(title,url,date)=>`<item><title>${title}</title><link>${url}</link><pubDate>${date}</pubDate></item>`;
const recent=new Date(Date.now()-12*3600000).toUTCString();
const stale=new Date(Date.now()-10*86400000).toUTCString();
const req={method:'POST',headers:{origin:'https://test.invalid',host:'test.invalid'},body:{question:'اخبار عن السعودية',lang:'en',history:[]}};
let requestSequence=0;
async function request(question=req.body.question){
 const res={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;}};
 await sandbox.module.exports({...req,headers:{...req.headers,'x-forwarded-for':'test-context-'+(++requestSequence)},body:{...req.body,question}},res);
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
 sandbox.process.env.SB_AI_API_KEY='test-only';
 sandbox.process.env.SB_AI_MODEL='test-model';
 let sentInstruction='';
 sandbox.fetch=async(input,options)=>{
  assert.equal(new URL(input).hostname,'generativelanguage.googleapis.com');
  sentInstruction=JSON.parse(options.body).systemInstruction.parts[0].text;
  return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:'Educational response'}]}}]})};
 };
 const healthReq={...req,headers:{...req.headers,'x-forwarded-for':'test-sexual-health'},body:{question:'What is sexual health and how can people prevent sexually transmitted infections?',lang:'en',history:[],voice:true}};
 const healthRes={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;}};
 await sandbox.module.exports(healthReq,healthRes);
 assert.equal(healthRes.code,200);
 assert.match(sentInstruction,/confident, direct, mature and nonjudgmental about sexual health/);
 assert.match(sentInstruction,/STI prevention and testing/);
 assert.match(sentInstruction,/age-appropriate information/);
 assert.ok(sentInstruction.includes("Discuss sexuality, sexual health, consent, relationships, and adult media, including films, videos, and photographs, in a factual way. Discuss only adults."));
 assert.match(sentInstruction,/Do not provide explicit descriptions or links to pornography/);
 assert.match(sentInstruction,/Do not generate erotic roleplay/);
 assert.match(sentInstruction,/Never solicit intimate identifying information/);
 const resources=sandbox.sexualEducationResources('Show photos of condoms','en');
 assert.equal(resources[0].kind,'education');
 assert.match(resources[0].url,/pid=14837$/);
 assert.match(resources[0].thumb,/14837_lores\.jpg$/);
 assert.equal(sandbox.sexualEducationResources('Gaming laptop photos','en'),null);
 assert.ok(healthRes.body.media.every(x=>x.kind==='education'));
 assert.equal(sandbox.groqChatModel('llama-3.3-70b-versatile'),'openai/gpt-oss-120b');
 assert.equal(sandbox.groqChatModel(''),'openai/gpt-oss-120b');
 assert.equal(sandbox.adaptiveChatModel('','balanced'),'openai/gpt-oss-20b');
 assert.equal(sandbox.adaptiveChatModel('','deep'),'openai/gpt-oss-120b');
 assert.equal(sandbox.groqChatModel('openai/gpt-oss-20b'),'openai/gpt-oss-20b');
 delete sandbox.process.env.SB_AI_API_KEY;
 sandbox.process.env.SB_GROQ_API_KEY='test-only';
 sandbox.process.env.SB_GROQ_MODEL='llama-3.3-70b-versatile';
 sandbox.fetch=async(input,options)=>{
  assert.equal(new URL(input).hostname,'api.groq.com');
  const p=JSON.parse(options.body);
  assert.equal(p.model,'openai/gpt-oss-20b');
  assert.equal(p.reasoning_effort,'low');
  return {ok:true,json:async()=>({choices:[{message:{content:'Hello from Lina.'}}]})};
 };
 const groqRes={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;}};
 await sandbox.module.exports({...req,headers:{...req.headers,'x-forwarded-for':'test-groq-migration'},body:{question:'Hello Lina',lang:'en',history:[]}},groqRes);
 assert.equal(groqRes.code,200);
 assert.equal(groqRes.body.provider,'groq');
 sandbox.fetch=async(input)=>{
  const u=new URL(input);
  if(u.hostname==='en.wikipedia.org')return {ok:true,json:async()=>({query:{pages:[{ns:0,title:'Avengers: Doomsday',extract:'Avengers: Doomsday is an upcoming Marvel Studios film scheduled for December 18, 2026.',fullurl:'https://en.wikipedia.org/wiki/Avengers:_Doomsday'}]}})};
  return {ok:true,text:async()=>''};
 };
 const found=await sandbox.currentLookup(lookup,'en');
 assert.ok(found.some(x=>x.title==='Avengers: Doomsday'));
 assert.ok(found.some(x=>/December 18, 2026/.test(x.detail)));
 assert.ok(found.some(x=>/not an official announcement/.test(x.detail)));
 assert.equal(sandbox.knowledgeSearchTerms(lookup.query),'Avengers: Doomsday');
 assert.equal(sandbox.explicitFilmChoices(sandbox.currentLookupIntent('tell me about doomsday film',[],Date.UTC(2026,11,1))).length,2);
 assert.equal(sandbox.filmCatalogTitle(sandbox.currentLookupIntent('tell me about inception film',[],Date.UTC(2026,11,1))),'inception');
 assert.equal(sandbox.browserSearchSources({executed_tools:[{search_results:{results:[{url:'https://example.com/article',title:'Example'}]}}]}).length,1);
 assert.equal(sandbox.browserSearchSources({content:'https://invented.example'}).length,0);
 const follow=sandbox.currentLookupIntent('tell me about doomsday film',[{role:'user',parts:[{text:'i need info about doomsday 2026 film marval'}]},{role:'model',parts:[{text:'Avengers Doomsday'}]}],Date.UTC(2026,11,1));
 assert.equal(sandbox.knowledgeSearchTerms(follow.query),'Avengers: Doomsday');
 sandbox.fetch=async(input)=>{const u=new URL(input);if(u.hostname==='en.wikipedia.org')return {ok:true,json:async()=>({query:{pages:[{ns:0,title:'War Babies (band)',extract:'A long unrelated reference with the word Doomsday somewhere in its contents.',fullurl:'https://en.wikipedia.org/wiki/War_Babies_(band)'}]}})};return {ok:true,text:async()=>''};};
 const filtered=await sandbox.currentLookup(follow,'en');assert.ok(!filtered.some(x=>x.title==='War Babies (band)'));
 assert.ok(found.some(x=>x.url==='https://movies.disney.com/avengers-doomsday'));
 sandbox.fetch=async()=>{throw Error('network unavailable');};
 const unavailable=await request('i need info about a different upcoming film in 2026');
 assert.equal(unavailable.body.provider,'live_unavailable');
 const offlineOfficial=await sandbox.officialFilmReference('Avengers Doomsday');
 assert.ok((await sandbox.officialFilmReference('doomsday 2026 film marval')).length);assert.equal(offlineOfficial[0].referenceCheckedAt,'2026-12-01');
 let calls=0;
 sandbox.fetch=async(input)=>{calls++;const u=new URL(input);if(u.hostname==='en.wikipedia.org')return {ok:true,json:async()=>({query:{pages:[{ns:0,title:'France president',extract:'A public reference about the president of France and its institutions.',fullurl:'https://en.wikipedia.org/wiki/President_of_France'}]}})};return {ok:true,text:async()=>''};};
 const query=sandbox.knowledgeIntent('Who is the current president of France?',[],Date.UTC(2026,11,1));
 const first=await sandbox.cachedKnowledgeLookup(query,'en');const count=calls;
 assert.ok(first[0].retrievedAt);
 await sandbox.cachedKnowledgeLookup(query,'en');assert.equal(calls,count);
 sandbox.fetch=async(input)=>{const u=new URL(input);if(u.hostname==='itunes.apple.com')return {ok:true,json:async()=>({results:[{kind:'feature-movie',trackName:'Inception',releaseDate:'2010-07-16',artistName:'Christopher Nolan',trackViewUrl:'https://itunes.apple.com/us/movie/inception/id123',longDescription:'A science-fiction thriller.'},{kind:'feature-movie',trackName:'Unrelated',trackViewUrl:'https://itunes.apple.com/us/movie/other/id456'}]})};throw Error('network unavailable');};
 const catalog=await sandbox.filmCatalogLookup({query:'inception film',film:true});assert.equal(catalog.length,1);assert.match(catalog[0].detail,/2010/);
 const choices=await request('tell me about doomsday film');assert.equal(choices.body.provider,'dated_film_choices');assert.equal(choices.body.sources.length,2);
 console.log('Lina film catalog and ambiguous title regressions passed');
 console.log('Lina public knowledge and cache regressions passed');
 console.log('Lina live lookup and no-source fallback regressions passed');
 console.log('Lina sexual-health education prompt regression passed');
 console.log('Routing and live news feed regressions passed');
})().catch(error=>{console.error(error);process.exitCode=1;});

const formatterSource=fs.readFileSync(require('node:path').join(__dirname,'../assets/sb-ai-beta.js'),'utf8');
const formatStart=formatterSource.indexOf('function tableCells('),formatEnd=formatterSource.indexOf('function displayArabic(',formatStart);
const formatting={};vm.createContext(formatting);vm.runInContext(formatterSource.slice(formatStart,formatEnd),formatting);
const example='| Film (Year) | Rating and territory | Synopsis |\n| --- | --- | --- |\n| Example (2020) | UK 18 | A story. |';
assert.equal(formatting.tableAt(example.split('\n'),0).rows.length,1);
assert.equal(formatting.movieColumns(['Film (Year)','Rating','Synopsis']).summary,2);
assert.equal(formatting.plainSpeech(example),'Example (2020). A story.');
assert.equal(formatting.tableAt(['| A | B |','not a divider','| x | y |'],0),null);
console.log('Lina table formatting and speech cleanup regressions passed');

const linkStart=formatterSource.indexOf('function wantsReplyLinks('),linkEnd=formatterSource.indexOf('let recentReplySources=',linkStart);
vm.runInContext(formatterSource.slice(linkStart,linkEnd),formatting);
assert.equal(formatting.wantsReplyLinks('Tell me about Doomsday'),false);
assert.equal(formatting.wantsReplyLinks('Give me the sources'),true);
assert.equal(formatting.wantsReplyLinks('عطني الرابط'),true);
assert.equal(formatting.wantsReplyLinks('No links please'),false);
assert.equal(formatting.isSourceFollowup('sources?'),true);
assert.equal(formatting.stripReplyLinks('Read [Disney](https://movies.disney.com/example).'), 'Read Disney.');
assert.equal(formatting.stripReplyLinks('See https://example.com/page'), 'See');
console.log('Lina optional links and URL cleanup regressions passed');
