import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname,join} from 'node:path';
import * as ort from 'onnxruntime-web/wasm';
import {phonemize} from './kokoro-phonemize.mjs';
import {concat,toWavBlob} from './kokoro-audio.mjs';

const base='https://saudi-byte.vercel.app/assets/kokoro-v1/';
const modelHash='fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478';
const voices=new Set(['af_heart','bm_george']);
const voiceStyles=new Map();
let engine,tail=Promise.resolve(),queued=0;
ort.env.wasm.numThreads=1;
const require=createRequire(import.meta.url);

async function asset(file){
  try{
    const response=await fetch(base+file,{signal:AbortSignal.timeout(20000)});
    if(!response.ok)throw Error(String(response.status));
    return await response.arrayBuffer();
  }catch(error){
    throw Object.assign(Error('Kokoro asset unavailable',{cause:error}),{code:'kokoro_asset'});
  }
}
function getEngine(){
  if(!engine)engine=Promise.all([asset('model.onnx'),asset('vocab.json')]).then(async ([model,configuration])=>{
    if(createHash('sha256').update(new Uint8Array(model)).digest('hex')!==modelHash)throw Error('Invalid Kokoro model checksum');
    const vocab=JSON.parse(new TextDecoder().decode(configuration)).model?.vocab;
    if(!Number.isInteger(vocab?.[' ']))throw Error('Invalid Kokoro vocabulary');
    try{
      const runtime=dirname(require.resolve('onnxruntime-web/wasm'));
      ort.env.wasm.wasmBinary=await readFile(join(runtime,'ort-wasm-simd-threaded.wasm'));
      const session=await ort.InferenceSession.create(model,{executionProviders:['wasm'],logSeverityLevel:3});
      return {session,vocab};
    }catch(error){
      throw Object.assign(Error('Kokoro runtime unavailable',{cause:error}),{code:'kokoro_runtime'});
    }
  }).catch(error=>{engine=null;throw error;});
  return engine;
}
function getStyle(voice){
  if(!voiceStyles.has(voice))voiceStyles.set(voice,asset(voice+'.bin').then(bytes=>{
    const data=new Float32Array(bytes);
    if(data.length!==510*256)throw Error('Invalid Kokoro voice');
    return data;
  }).catch(error=>{voiceStyles.delete(voice);throw error;}));
  return voiceStyles.get(voice);
}

export function synthesizeKokoro(text,voice){
  if(!voices.has(voice))return Promise.reject(Error('Unknown Kokoro voice'));
  if(queued>=4)return Promise.reject(Object.assign(Error('Voice queue is full'),{code:'kokoro_busy'}));
  queued++;
  const run=tail.then(async()=>{
    const [{session,vocab},style,phones]=await Promise.all([getEngine(),getStyle(voice),phonemize(text,voice[0])]);
    const ids=Array.from(phones).filter(phone=>Number.isInteger(vocab[phone])).map(phone=>vocab[phone]);
    const clips=[];
    let length=0;
    for(let start=0;start<ids.length;){
      let end=Math.min(start+100,ids.length);
      if(end<ids.length){
        for(let index=end-1;index>start+60;index--){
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
        output=await session.run(inputs);
        const pcm=(output.waveform||Object.values(output)[0]).data.slice();
        if(!pcm.length||!pcm.every(Number.isFinite))throw Error('Invalid Kokoro audio');
        length+=pcm.length;
        if(length>1_950_000)throw Error('Kokoro audio too long');
        clips.push(pcm);
      }finally{
        for(const tensor of [...Object.values(inputs),...Object.values(output||{})])tensor.dispose();
      }
      start=end;
    }
    if(!clips.length||!clips.some(clip=>clip.some(sample=>Math.abs(sample)>.0001)))throw Error('Kokoro produced no speech');
    return Buffer.from(await toWavBlob(concat(clips)).arrayBuffer());
  });
  tail=run.catch(()=>{}).finally(()=>{queued--;});
  return run;
}
