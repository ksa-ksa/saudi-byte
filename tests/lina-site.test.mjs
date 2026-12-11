import test from 'node:test';
import assert from 'node:assert/strict';
import {publicSections,homeSection} from '../nexus/public-sections.mjs';
import {answerLinaSite} from '../nexus/lina-site.mjs';

const signal=()=>new AbortController().signal;
const noFetch=()=>assert.fail('This answer does not need any lookup');

test('the section reply and confirmation target use the actual public route',async()=>{
  for(const [question,hash] of [
    ['Do you have a Movies section?','#section=movies&view=movie'],
    ['Can you open anime for me?','#section=anime'],
    ['Open PC builds','#section=lab&tool=sb-builder']
  ]){
    const result=await answerLinaSite(question,signal(),noFetch);
    assert.equal(result.route.hash,hash);
  }
  assert.match((await answerLinaSite('Open Family & Kids',signal(),noFetch)).text,/not a separate section/);
  assert.match((await answerLinaSite('Are you GPT-4?',signal(),noFetch)).text,/cannot verify the exact/);
  assert.equal((await answerLinaSite('Open https://example.com',signal(),noFetch)).route,undefined);
});

test('exact public titles use the catalogue without calling the retired streaming API',async()=>{
  const question='Can I watch the movie Paddington 2 here?';
  const catalogue=items=>async path=>{
    const u=new URL(path,'https://example.invalid');
    assert.equal(u.pathname,'/api/sb-cinema-catalog');
    assert.equal(u.searchParams.get('q'),'Paddington 2');
    assert.equal(u.searchParams.get('type'),'movie');
    return Response.json({items});
  };
  assert.match((await answerLinaSite(question,signal(),catalogue([{title:'Paddington'}]))).text,/no exact public catalogue match/);
  assert.match((await answerLinaSite(question,signal(),catalogue([{title:'Paddington 2'}]))).text,/does not confirm that it can be played/);
});

test('catalogue failures are reported as unknown availability',async()=>{
  const result=await answerLinaSite('Find anime Naruto',signal(),()=>Promise.resolve(new Response(null,{status:502})));
  assert.match(result.text,/could not verify Naruto/);
  assert.equal(result.route.hash,'#section=anime');
});

test('every public section has its live route in both supported site languages',async()=>{
  const list=await answerLinaSite('What sections do you have on Saudi Byte?',signal(),noFetch);
  for(const [id,ar,en] of [...publicSections,homeSection]){
    assert(list.text.includes(en));
    const path=id==='anime'?'#section=anime':'#section='+id;
    for(const command of [...(id==='home'?[]:['Open '+id]),'افتح '+ar,'Open '+en]){
      const result=await answerLinaSite(command,signal(),noFetch);
      assert.ok(result?.route?.hash.startsWith(path),command);
    }
  }
  assert.equal((await answerLinaSite('Open home',signal(),noFetch)).route.hash,'#home');
});

test('confirmation and availability follow-ups resolve only from a previous grounded turn',async()=>{
  const section=await answerLinaSite('Do you have Games?',signal(),noFetch);
  assert.equal((await answerLinaSite('Open it',signal(),noFetch,section.context)).route.hash,'#section=games');
  assert.equal((await answerLinaSite('Open it',signal(),noFetch)).route,undefined);
  const activity=[];
  const request=async path=>{
    activity.push(path);
    return Response.json({items:[{title:'Paddington 2'}]});
  };
  const result=await answerLinaSite('Find movie Paddington 2',signal(),request);
  assert.equal(activity.length,1);
  assert.match((await answerLinaSite('Can I watch it here?',signal(),request,result.context)).text,/does not confirm that it can be played/);
  assert.equal(activity.length,2);
});

test('site film recommendations quote matching catalogue results and never invent titles',async()=>{
  const request=async path=>{
    assert.equal(path,'/api/sb-cinema-catalog?type=movie&lang=en&mode=popular');
    return Response.json({items:[{title:'Action title',genre:'Action'},{title:'Comedy title',genres:['Comedy']}]});
  };
  const result=await answerLinaSite('Recommend comedy films on Saudi Byte',signal(),request);
  assert.match(result.text,/Comedy title/);
  assert.doesNotMatch(result.text,/Action title/);
  assert.match(result.text,/does not confirm streaming/);
  assert.equal(result.route.hash,'#section=movies&view=movie');
  assert.match((await answerLinaSite('Suggest a comedy film from Saudi Byte',signal(),request)).text,/Comedy title/);
  assert.match((await answerLinaSite('رشح لي فيلم من الموقع',signal(),request)).text,/Comedy title/);
});

test('PC checks require an action and do not claim unavailable system readings',async()=>{
  const result=await answerLinaSite('Check my PC performance',signal(),noFetch);
  assert.equal(result.action.tool,'browser-check');
  assert.match(result.text,/With your confirmation/);
  assert.equal((await answerLinaSite('Open crash diagnosis',signal(),noFetch)).action.tool,'crash-diagnosis');
  assert.match((await answerLinaSite('What is my CPU temperature?',signal(),noFetch)).text,/cannot read/);
  assert.equal((await answerLinaSite('Open speed test',signal(),noFetch)).route.hash,'#page=speed');
});

test('exact production-preview commands are understood after the Lina salutation',async()=>{
  const health='Lina, please run a health check on my computer, analyze its performance, and show me a detailed report of the available hardware and system information.';
  const anime='Lina, please open the anime section on Saudi Byte.';
  assert.equal((await answerLinaSite(health,signal(),noFetch)).action.tool,'browser-check');
  assert.equal((await answerLinaSite(anime,signal(),noFetch)).route.hash,'#section=anime');
  assert.equal(await answerLinaSite('Lina, do not run a health check on my computer.',signal(),noFetch),null);
});

test('in-site watch requests are routed to Live TV',async()=>{
  const result=await answerLinaSite('Lina, what movies are currently available to watch on Saudi Byte? Show me the results.',signal(),noFetch);
  assert.equal(result.route.hash,'#section=tv');
});
