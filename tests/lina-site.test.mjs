import test from 'node:test';
import assert from 'node:assert/strict';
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
