import * as ort from 'onnxruntime-web/wasm';
import {phonemize} from './kokoro-phonemize.mjs';
import {concat,toWavBlob} from './kokoro-audio.mjs';
const VOICES=new Set(["af_heart","af_bella","af_nicole","af_sarah","af_nova","af_alloy","af_aoede","af_jessica","af_kore","af_river","af_sky","bf_emma","bf_isabella","bf_alice","bf_lily","bm_george"]);
const base=new URL('/assets/kokoro-v1/',self.location.href);
ort.env.wasm.wasmPaths=new URL('/assets/kokoro-v1/ort/',self.location.href).href;
const threads=new URL(self.location.href).searchParams.get('single')==='1'?1:self.crossOriginIsolated?Math.max(1,Math.min(4,(navigator.hardwareConcurrency||2))):1;
ort.env.wasm.numThreads=threads;
let backend=threads>1?'CPU '+threads+' threads':'CPU';
let session=null,vocab=null,busy=false,queued=null;const styles=new Map();
async function load(file,id){const url=new URL(file,base).href;let cache;try{cache=await caches.open('sb-kokoro-v1');const r=await cache.match(url);if(r){const cached=await r.arrayBuffer();if(cached.byteLength>0)return cached;}}catch{}const r=await fetch(url);if(!r.ok)throw Error('asset '+r.status);const reader=r.body.getReader(),chunks=[];let n=0;for(;;){const {done,value}=await reader.read();if(done)break;chunks.push(value);n+=value.length;if(file.endsWith('.onnx'))self.postMessage({id,type:'progress',loaded:n});}const bytes=new Uint8Array(n);let at=0;for(const c of chunks){bytes.set(c,at);at+=c.length;}try{void cache?.put(url,new Response(bytes)).catch(()=>{});}catch{}return bytes.buffer;}
async function tokens(text,voice){const ps=await phonemize(text,voice[0]);return Array.from(ps).filter(c=>Number.isInteger(vocab[c])).map(c=>vocab[c]);}
async function* split(text,voice){const ids=await tokens(text,voice);for(let start=0;start<ids.length;){let end=Math.min(start+100,ids.length);if(end<ids.length){const space=vocab[' '];for(let i=end-1;i>start+60;i--){if(ids[i]===space){end=i+1;break;}}}yield ids.slice(start,end);start=end;}}

async function loadVocabulary(id) {
  const config = JSON.parse(new TextDecoder().decode(await load('vocab.json', id)));
  const vocabulary = config.model.vocab;
  if (!vocabulary || !Number.isInteger(vocabulary[' '])) throw Error('vocab');
  return vocabulary;
}

async function loadVoice(voice, id) {
  const data = new Float32Array(await load(voice + '.bin', id));
  if (data.length !== 510 * 256) throw Error('voice');
  return data;
}

async function loadSession(id) {
  self.postMessage({id, type: 'stage', stage: 'loading'});
  const model = await load('model.onnx', id);
  self.postMessage({id, type: 'stage', stage: 'session'});
  const options = {executionProviders: ['wasm'], logSeverityLevel: 3};
  try {
    return await ort.InferenceSession.create(model, options);
  } catch (error) {
    if (threads === 1) throw error;
    ort.env.wasm.numThreads = 1;
    backend = 'CPU';
    return ort.InferenceSession.create(model, options);
  }
}

async function prepare({id, voice}) {
  // Start independent asset reads together on a cold load.
  const results = await Promise.allSettled([
    vocab ?? loadVocabulary(id),
    styles.get(voice) ?? loadVoice(voice, id),
    session ?? loadSession(id),
  ]);
  const [vocabulary, voiceStyle, inference] = results;
  if (vocabulary.status === 'fulfilled') vocab = vocabulary.value;
  if (voiceStyle.status === 'fulfilled') styles.set(voice, voiceStyle.value);
  if (inference.status === 'fulfilled') session = inference.value;
  for (const result of results) {
    if (result.status === 'rejected') throw result.reason;
  }
}
async function synthesize(m){const voice=styles.get(m.voice);let n=0;const parts=[];for await(const ids of split(m.text,m.voice)){if(!ids.length)continue;const input=[0,...ids,0],style=voice.slice(ids.length*256,(ids.length+1)*256);const feeds={input_ids:new ort.Tensor('int64',BigInt64Array.from(input,BigInt),[1,input.length]),style:new ort.Tensor('float32',style,[1,256]),speed:new ort.Tensor('float32',new Float32Array([Math.max(0.5,Math.min(2,Number(m.rate)||1))]),[1])};let result,audio;try{result=await session.run(feeds);audio=(result.waveform||Object.values(result)[0]).data.slice();}finally{for(const t of [...Object.values(feeds),...Object.values(result||{})])t.dispose?.();}if(!audio.length||!audio.every(Number.isFinite))throw Error('invalid audio');n+=audio.length;if(n>4800000)throw Error('audio too long');parts.push(audio);}if(!n)throw Error('empty speech');return concat(parts);}
async function handle(m){busy=true;try{await prepare(m);if(m.type==='warmup'){self.postMessage({id:m.id,type:'ready',backend,threads:ort.env.wasm.numThreads});}else{self.postMessage({id:m.id,type:'generating',backend});const audio=await synthesize(m);if(!audio.some(x=>Math.abs(x)>.0001))throw Error('silent waveform');self.postMessage({id:m.id,type:'audio',blob:toWavBlob(audio,24000),backend,threads:ort.env.wasm.numThreads});}}catch(e){console.warn('SB_KOKORO',String(e?.message||e).slice(0,180));self.postMessage({id:m.id,type:'error',reason:String(e?.message||e).slice(0,150)});}finally{busy=false;if(queued){const next=queued;queued=null;void handle(next);}}}
self.onmessage=({data:m})=>{if(!m||!Number.isSafeInteger(m.id))return;if(m.type==='cancel'){if(queued?.id===m.id)queued=null;return;}if(!VOICES.has(m.voice)||m.type!=='warmup'&&(typeof m.text!=='string'||!m.text.trim()||m.text.length>1400))return;if(busy){queued=m;return;}void handle(m);};
