import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';

import {phonemize} from './kokoro-phonemize.mjs';
import {concat,toWavBlob} from './kokoro-audio.mjs';

const base='https://saudi-byte.vercel.app/assets/kokoro-v1/';
const checksums={
  'model.onnx':'fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478',
  'vocab.json':'77a02c8e164413299b4b4c403b14f8e0e1c1b727db4d46a09d6327b861060a34',
  'af_heart.bin':'d583ccff3cdca2f7fae535cb998ac07e9fcb90f09737b9a41fa2734ec44a8f0b',
};
const voices=new Set(['af_heart']);
const voiceStyles=new Map();
const engines=new Map();
let tail=Promise.resolve(),queued=0;


async function asset(file,profile){
  try{
    const bytes=await readFile('public/assets/kokoro-v1/'+file).catch(async error=>{
      if(error.code!=='ENOENT'||profile==='preview')throw error;
      const response=await fetch(base+file,{signal:AbortSignal.timeout(20000)});
      if(!response.ok)throw Error(String(response.status));
      return new Uint8Array(await response.arrayBuffer());
    });
    if(checksums[file]&&createHash('sha256').update(bytes).digest('hex')!==checksums[file])throw Error('Invalid Kokoro asset checksum');
    return bytes;
  }catch(error){
    throw Object.assign(Error('Kokoro asset unavailable',{cause:error}),{code:'kokoro_asset'});
  }
}
async function createSession(model,profile){
  try{
    const ort=await import('onnxruntime-node');
    const session=await ort.InferenceSession.create(model,{
      executionProviders:['cpu'],intraOpNumThreads:profile==='preview'?1:2,interOpNumThreads:1,
      graphOptimizationLevel:'all',logSeverityLevel:3,
    });
    console.info('SB_KOKORO_SERVER native');
    return {ort,session};
  }catch(error){
    console.warn('SB_KOKORO_SERVER native unavailable',error.code||error.name);
    const ort=await import('onnxruntime-web/wasm');
    ort.env.wasm.numThreads=1;
    const wasmPath='node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm';
    ort.env.wasm.wasmBinary=await readFile(wasmPath).catch(()=>asset('ort/ort-wasm-simd-threaded.wasm',profile));
    const session=await ort.InferenceSession.create(model,{executionProviders:['wasm'],logSeverityLevel:3});
    console.info('SB_KOKORO_SERVER wasm');
    return {ort,session};
  }
}
function getEngine(profile){
  if(!engines.has(profile)){
    const started=performance.now();
    const entry={ready:false};
    entry.promise=Promise.all([asset('model.onnx',profile),asset('vocab.json',profile)]).then(async ([model,configuration])=>{
      const loaded=performance.now();
      const vocab=JSON.parse(new TextDecoder().decode(configuration)).model?.vocab;
      if(!Number.isInteger(vocab?.[' ']))throw Error('Invalid Kokoro vocabulary');
      try{
        const native=await createSession(model,profile);
        entry.ready=true;
        return {...native,vocab,assetsMs:Math.round(loaded-started),sessionMs:Math.round(performance.now()-loaded)};
      }catch(error){
        throw Object.assign(Error('Kokoro runtime unavailable',{cause:error}),{code:'kokoro_runtime'});
      }
    }).catch(error=>{engines.delete(profile);throw error;});
    engines.set(profile,entry);
  }
  return engines.get(profile).promise;
}
function getStyle(voice,profile){
  const slot=profile+':'+voice;
  if(!voiceStyles.has(slot))voiceStyles.set(slot,asset(voice+'.bin',profile).then(bytes=>{
    const data=new Float32Array(bytes.buffer,bytes.byteOffset,bytes.byteLength/4);
    if(data.length!==510*256)throw Error('Invalid Kokoro voice');
    return data;
  }).catch(error=>{voiceStyles.delete(slot);throw error;}));
  return voiceStyles.get(slot);
}

export async function warmKokoro(voice,profile='default') {
  if (!voices.has(voice)) throw Error('Unknown Kokoro voice');
  const existing=engines.get(profile);
  const engineState=existing?.ready?'warm':existing?'initializing':'cold';
  const [current]=await Promise.all([getEngine(profile),getStyle(voice,profile)]);
  return engineState==='warm'?{engineState}:{engineState,assetsMs:current.assetsMs,sessionMs:current.sessionMs};
}

export function synthesizeKokoro(text,voice,signal,{onClip,shortFirst=false,profile='default'}={}){
  if(!voices.has(voice))return Promise.reject(Error('Unknown Kokoro voice'));
  if(queued>=4)return Promise.reject(Object.assign(Error('Voice queue is full'),{code:'kokoro_busy'}));
  queued++;
  const enqueued=performance.now();
  const run=tail.then(async()=>{
    signal?.throwIfAborted();
    const dequeued=performance.now();
    const [{ort,session,vocab},style,phones]=await Promise.all([getEngine(profile),getStyle(voice,profile),phonemize(text,voice[0])]);
    const phonemeMs=Math.round(performance.now()-dequeued);
    const ids=Array.from(phones).filter(phone=>Number.isInteger(vocab[phone])).map(phone=>vocab[phone]);
    const clips=[];
    let length=0,spoken=false;
    for(let start=0;start<ids.length;){
      signal?.throwIfAborted();
      const firstLimit=profile==='preview'&&shortFirst&&start===0&&ids.length>34;
      // Bound the time to the next playable clip on the preview's CPU.
      const limit=profile==='preview'?(firstLimit?30:46):100;
      let end=Math.min(start+limit,ids.length);
      if(end<ids.length){
        for(let index=end-1;index>start+Math.floor(limit*.56);index--){
          if(ids[index]===vocab[' ']){end=index+1;break;}
        }
      }
      const piece=ids.slice(start,end),input=[0,...piece,0];
      const inputs={
        input_ids:new ort.Tensor('int64',BigInt64Array.from(input,BigInt),[1,input.length]),
        style:new ort.Tensor('float32',style.slice(piece.length*256,(piece.length+1)*256),[1,256]),
        speed:new ort.Tensor('float32',new Float32Array([1]),[1]),
      };
      let output;
      try{
        const inference=performance.now();
        output=await session.run(inputs);
        const onnxMs=Math.round(performance.now()-inference);
        signal?.throwIfAborted();
        const pcm=(output.waveform||Object.values(output)[0]).data.slice();
        if(!pcm.length||!pcm.every(Number.isFinite))throw Error('Invalid Kokoro audio');
        length+=pcm.length;
        if(length>1_950_000)throw Error('Kokoro audio too long');
        const audible=pcm.some(sample=>Math.abs(sample)>.0001);
        spoken||=audible;
        if(onClip&&audible)await onClip(Buffer.from(await toWavBlob(pcm).arrayBuffer()),{
          queueMs:Math.round(dequeued-enqueued),phonemeMs,onnxMs
        });
        if(!onClip)clips.push(pcm);
      }finally{
        for(const tensor of [...Object.values(inputs),...Object.values(output||{})])tensor.dispose();
      }
      start=end;
    }
    if(!spoken)throw Error('Kokoro produced no speech');
    if(onClip)return;
    return Buffer.from(await toWavBlob(concat(clips)).arrayBuffer());
  });
  tail=run.catch(()=>{}).finally(()=>{queued--;});
  return run;
}
