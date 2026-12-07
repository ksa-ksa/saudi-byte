'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {setTimeout:delay}=require('node:timers/promises');
const {speechMarkdown,speechSegments,groqDeltas,realtimeTurn,permitsRealtime,voiceInput}=require('../lib/lina-realtime.cjs');

test('preview and consent are both required',()=>{
 const host='saudi-99-preview-git-nexus-reference-preview-saudi-byte.vercel.app';
 assert.equal(permitsRealtime({headers:{host}},'preview'),true);
 assert.equal(permitsRealtime({headers:{host}},'production'),false);
 assert.equal(permitsRealtime({headers:{host:'unrelated.example'}},'preview'),false);
 assert.equal(voiceInput({operation:'realtime',dialect:'en-US',question:'Hello.'}),null);
 const accepted=voiceInput({operation:'realtime',dialect:'en-US',consent:true,question:'  Hello. ',history:[
  {role:'system',text:'ignored'},{role:'assistant',text:'Earlier answer'}
 ]});
 assert.deepEqual(accepted,{question:'Hello.',history:[{role:'assistant',content:'Earlier answer'}]});
});

test('the isolated HEART route rejects provider overrides and non-preview requests',async()=>{
 const handler=require('../api/sb-lina-heart.js');
 const host='saudi-99-preview-git-nexus-reference-preview-saudi-byte.vercel.app';
 const original=process.env.VERCEL_ENV;
 const body={operation:'playback',dialect:'en-US',consent:true,text:'Hello.'};
 const response={setHeader(){},status(code){this.code=code;return this;},json(){}};
 try{
  process.env.VERCEL_ENV='production';
  await handler({method:'POST',headers:{host,origin:'https://'+host},body},response);
  assert.equal(response.code,404);
  process.env.VERCEL_ENV='preview';
  for(const field of ['provider','engine','voice']){
   await handler({method:'POST',headers:{host,origin:'https://'+host},body:{...body,[field]:'alternate'}},response);
   assert.equal(response.code,400);
  }
 }finally{
  if(original===undefined)delete process.env.VERCEL_ENV;
  else process.env.VERCEL_ENV=original;
 }
});

test('segments across tokens and retains punctuation, abbreviations and an unfinished sentence',()=>{
 const pick=speechSegments();
 assert.deepEqual(pick('Dr. '),[]);
 assert.deepEqual(pick('Smith works on Intel. '),['Dr. Smith works on Intel.']);
 assert.deepEqual(pick('AMD can compete. Here'),['AMD can compete.']);
 assert.deepEqual(pick(' is why',true),['Here is why']);
 const words='parallel '.repeat(70).trim();
 const buckets=speechSegments()(words,true);
 assert.equal(buckets.join(' '),words);
 assert(buckets.every(s=>s.length<=185));
});

test('spoken Markdown keeps prose but drops link URLs, fences and markup across chunks',()=>{
 const clean=speechMarkdown();
 const parts=['## **Hello**. [Read',' more](https://example.','com/a) and `plain',' words`. ``','`js\nlet x ','= 3;\n```\n- Next.'];
 const voice=parts.map(s=>clean(s)).join('')+clean('',true);
 assert.equal(voice.replace(/\s+/g,' ').trim(),'Hello. Read more and plain words. Next.');
});

test('manual playback streams the exact submitted sentences without calling the LLM',async()=>{
 const {EventEmitter}=require('node:events');
 const {serveRealtimeVoice}=require('../lib/lina-realtime.cjs');
 const input=voiceInput({operation:'playback',dialect:'en-US',consent:true,text:'First sentence. Second sentence. Final words'});
 assert(input);
 assert.equal(voiceInput({operation:'playback',dialect:'en-US',consent:true,text:'a'.repeat(751)}),null);
 assert.equal(voiceInput({operation:'playback',dialect:'en-US',text:'No consent'}),null);
 const frames=[],spoken=[];
 const res=new EventEmitter();
 Object.assign(res,{setHeader(){},write(line){frames.push(JSON.parse(line));return true;},end(){this.writableEnded=true;}});
 await serveRealtimeVoice(res,input,{warm:async()=>{},openModel:async()=>assert.fail('manual playback called the LLM'),
  synthesize:async text=>{spoken.push(text);return Buffer.from('wave');}});
 assert.deepEqual(spoken,['First sentence.','Second sentence.','Final words']);
 assert.deepEqual(frames.filter(frame=>frame.type==='audio').map(frame=>frame.index),[0,1,2]);
 assert.equal(frames.at(-1).count,3);
});

test('split SSE discards reasoning and requires [DONE]',async()=>{
 const sse=['data: {"choices":[{"delta":{"reasoning":"not spoken"}}]}\r','\n\r\n','data: {"choices":[{"delta":{"content":"Hello."}}]}\n\ndata: [DONE]\n\n'];
 const response=new Response(new ReadableStream({start(controller){
  for(const value of sse)controller.enqueue(new TextEncoder().encode(value));
  controller.close();
 }}));
 const deltas=[];
 for await(const delta of groqDeltas(response))deltas.push(delta);
 assert.deepEqual(deltas,['Hello.']);
 await assert.rejects(async()=>{for await(const _ of groqDeltas(new Response('data: {}\n\n'))){}},/provider_incomplete/);
});

test('first audio reaches the transport before model completion; last fragment is read exactly once',async()=>{
 const events=[];
 async function* model(){yield 'Hello! This';await delay(65);events.push('model ended');yield ' is Lina. One final thought';}
 await realtimeTurn({deltas:model(),signal:new AbortController().signal,
  synthesize:async text=>{events.push(text);await delay(5);return Buffer.from('audio');},
  emit:async packet=>events.push(packet.type==='audio'?'audio '+packet.index:packet.type)
 });
 assert(events.indexOf('audio 0')<events.indexOf('model ended'));
 assert.deepEqual(events.filter(item=>item.startsWith('audio')),['audio 0','audio 1','audio 2']);
 assert(events.includes('One final thought'));
 assert.equal(events.at(-1),'end');
});

test('cancelled synthesis releases queued speech and emits no obsolete audio',async()=>{
 const control=new AbortController(),events=[];
 async function* model(){yield 'First. Second. Third.';await delay(15);control.abort();}
 await assert.rejects(realtimeTurn({deltas:model(),signal:control.signal,
  synthesize:async text=>{events.push(text);await delay(40);return Buffer.from('audio');},
  emit:async packet=>events.push(packet.type)
 }),{name:'AbortError'});
 assert.deepEqual(events,['text','First.']);
});

test('voice requests hand off only the unsynthesized sentences when their audio window expires',async()=>{
 const packets=[],spoken=[];
 async function* model(){yield 'First sentence. Second sentence. Final words';}
 await realtimeTurn({deltas:model(),audioWindowMs:0,signal:new AbortController().signal,
  synthesize:async text=>{spoken.push(text);return Buffer.from('audio');},emit:async packet=>packets.push(packet)});
 assert.deepEqual(spoken,['First sentence.']);
 assert.equal(packets.at(-1).count,1);
 assert.equal(packets.at(-1).remaining,'Second sentence. Final words');
});

test('a sentence can deliver subclips before its synthesis completes',async()=>{
 const events=[];
 async function* model(){yield 'The first sentence.';}
 await realtimeTurn({deltas:model(),signal:new AbortController().signal,
  synthesize:async (_text,_signal,{onClip,shortFirst})=>{
   assert.equal(shortFirst,true);
   await onClip(Buffer.from('first'));
   assert.equal(events.at(-1).index,0);
   await onClip(Buffer.from('last'));
  },emit:async packet=>events.push(packet)});
 assert.deepEqual(events.filter(packet=>packet.type==='audio').map(packet=>packet.index),[0,1]);
 assert.equal(events.at(-1).count,2);
});

test('stream errors are reported as incomplete and do not signal success',async()=>{
 const events=[];
 async function* model(){yield 'One sentence. Next';throw Error('disconnected');}
 await assert.rejects(realtimeTurn({deltas:model(),signal:new AbortController().signal,
  synthesize:async()=>Buffer.from('audio'),emit:async packet=>events.push(packet.type)
 }),/realtime_turn_incomplete/);
 assert(!events.includes('end'));
});

test('browser playback queues frames consecutively and cancellation stops every source',async()=>{
 const {audioBufferQueue}=await import('../nexus/lina-realtime.mjs');
 const active=new AbortController(),scheduled=[],stopped=[];
 let counter=0;
 const context={
  state:'running', currentTime:1,destination:{},
  decodeAudioData:async()=>({duration:.4}),
  createBufferSource(){
   const index=counter++;
   return {connect(){},disconnect(){},start(time){scheduled.push(time);},stop(){stopped.push(index);}};
  }
 };
 const queue=audioBufferQueue(context,active.signal);
 await queue.push('YQ==');
 await queue.push('YQ==');
 assert.equal(scheduled[0],1.025);
 assert(Math.abs(scheduled[1]-1.425)<0.00001);
 active.abort();
 await queue.drain();
 assert.deepEqual(stopped,[0,1]);
 await assert.rejects(queue.push('YQ=='),{name:'AbortError'});
});

test('a suspended context keeps PCM clips scheduled and stops them on cancellation',async()=>{
 const {audioBufferQueue}=await import('../nexus/lina-realtime.mjs');
 const {toWavBlob}=await import('../scripts/kokoro-audio.mjs');
 const wav=Buffer.from(await toWavBlob(new Float32Array([.4,-.4])).arrayBuffer()).toString('base64');
 const active=new AbortController(),scheduled=[],decoded=new Float32Array(2);
 let stopped=0;
 const context={
  state:'suspended',currentTime:1,destination:{},
  decodeAudioData(){assert.fail('Canonical PCM should not use the asynchronous decoder');},
  createBuffer(channels,length,rate){
   assert.deepEqual([channels,length,rate],[1,2,24000]);
   return {duration:2/24000,getChannelData:()=>decoded};
  },
  createBufferSource(){
   return {connect(){},disconnect(){},start(time){scheduled.push(time);},stop(){stopped++;}};
  }
 };
 const queue=audioBufferQueue(context,active.signal);
 await queue.push(wav);
 assert.deepEqual(scheduled,[1.025]);
 assert(Math.abs(decoded[0]-.4)<.0001);
 active.abort();
 await queue.drain();
 assert.equal(stopped,1);
});

test('browser NDJSON handles a split final frame and rejects an incomplete stream',async()=>{
 const {readVoicePackets}=await import('../nexus/lina-realtime.mjs');
 const chunks=['{"type":"text","t','ext":"Hi"}\n{"type":"end"','}\n'];
 const stream=values=>new ReadableStream({start(controller){
  for(const value of values)controller.enqueue(new TextEncoder().encode(value));
  controller.close();
 }});
 const frames=[];
 await readVoicePackets(stream(chunks),new AbortController().signal,async frame=>frames.push(frame.type));
 assert.deepEqual(frames,['text','end']);
 await assert.rejects(readVoicePackets(stream(['{"type":']),new AbortController().signal,()=>{}),/ended mid-packet/);
});
