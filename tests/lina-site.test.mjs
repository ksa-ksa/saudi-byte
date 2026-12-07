import test from 'node:test';
import assert from 'node:assert/strict';
import {publicSections,homeSection} from '../nexus/public-sections.mjs';
import {answerLinaSite,normalizeLinaTranscript} from '../nexus/lina-site.mjs';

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

test('exact public titles are informational unless supported by a fresh official watch listing',async()=>{
  const question='Can I watch the movie Paddington 2 here?';
  const mock=(metadata,watch)=>async path=>{
    const u=new URL(path,'https://example.invalid');
    assert.equal(u.origin,'https://example.invalid');
    if(u.pathname==='/api/sb-cinema-catalog'){
      assert.equal(u.searchParams.get('q'),'Paddington 2');
      assert.equal(u.searchParams.get('type'),'movie');
      return Response.json({items:metadata});
    }
    assert.equal(u.pathname,'/api/sb-watch-sources');
    assert.equal(u.search,'');
    return Response.json(watch);
  };
  const nearby=[{title:'Paddington'},{title:'Paddington 3'}], exact=[{title:'Paddington 2'}];
  const sources={storage:'supabase',stale:false,collections:[{title:'Paddington 2',sourceEligible:true,sampleEpisode:{}}]};
  const noMatch=await answerLinaSite(question,signal(),mock(nearby,{...sources,stale:true}));
  assert.match(noMatch.text,/no exact public catalogue match/);
  const info=await answerLinaSite(question,signal(),mock(exact,{...sources,stale:true}));
  assert.match(info.text,/does not confirm that it can be played/);
  const official=await answerLinaSite(question,signal(),mock([],sources));
  assert.equal(official.route.hash,'#section=movies');
  assert.match(official.text,/not verified that the player works/);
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
    return Response.json(path.startsWith('/api/sb-watch-sources')?{storage:'supabase',stale:false,collections:[]}:{items:[{title:'Paddington 2'}]});
  };
  const result=await answerLinaSite('Find movie Paddington 2',signal(),request);
  assert.equal(activity.length,1);
  assert.match((await answerLinaSite('Can I watch it here?',signal(),request,result.context)).text,/does not confirm that it can be played/);
  assert.equal(activity.length,3);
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

test('only known brand transcription mistakes are corrected',()=>{
  assert.equal(normalizeLinaTranscript('Search Saudi Bite, then open Sony.'),'Search Saudi Byte, then open Sony.');
  assert.equal(normalizeLinaTranscript('Saudi Arabia and eight bytes'), 'Saudi Arabia and eight bytes');
});

test('exact production-preview commands are understood after the Lina salutation',async()=>{
  const health='Lina, please run a health check on my computer, analyze its performance, and show me a detailed report of the available hardware and system information.';
  const anime='Lina, please open the anime section on Saudi Byte.';
  assert.equal((await answerLinaSite(health,signal(),noFetch)).action.tool,'browser-check');
  assert.equal((await answerLinaSite(anime,signal(),noFetch)).route.hash,'#section=anime');
  assert.equal(await answerLinaSite('Lina, do not run a health check on my computer.',signal(),noFetch),null);
});

test('the exact current-watch request lists only eligible full films in the public snapshot',async()=>{
  const question='Lina, what movies are currently available to watch on Saudi Byte? Show me the results.';
  const film=(title,extra={})=>({title,group:'movies',individual:true,sourceEligible:true,sampleEpisode:{id:'test-source'},...extra});
  const vault={validUntil:'2999-12-08T02:00:00Z',collections:[film('Christmas for the Soul'),film('Yiorgos of Kedros'),film('Broken Buckets')]};
  const snapshot={storage:'supabase',stale:false,screeningVault:vault,collections:[
    film('Pendatang'),film('Series row',{individual:false}),film('Anime series',{group:'anime-series'}),
    film('Short',{sampleEpisode:{id:'short',short:true}}),film('Episode',{sampleEpisode:{id:'episode',isEpisode:true}}),
    film('Unverified',{sourceEligible:false}),film('Missing source',{sampleEpisode:{}}),film('pendatang')
  ]};
  const request=(data,status=200)=>async path=>{
    assert.equal(path,'/api/sb-watch-sources');
    return Response.json(data,{status});
  };
  const films=await answerLinaSite(question,signal(),request(snapshot));
  assert.equal(films.route.hash,'#section=movies');
  assert.match(films.text,/Christmas for the Soul\nYiorgos of Kedros\nBroken Buckets\nPendatang/);
  assert.doesNotMatch(films.text,/Series row|Anime series|Short|Episode|Unverified|Missing source/i);
  assert.match(films.text,/Playback may vary/);
  assert.match((await answerLinaSite(question,signal(),request({...snapshot,stale:true}))).text,/could not verify/);
  assert.match((await answerLinaSite(question,signal(),request(snapshot,503))).text,/could not verify/);
  const expired=await answerLinaSite(question,signal(),request({...snapshot,screeningVault:{...vault,validUntil:'2000-01-01'}}));
  assert.doesNotMatch(expired.text,/Christmas for the Soul/);
});
