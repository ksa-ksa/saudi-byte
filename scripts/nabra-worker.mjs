'use strict';
import { Engine } from 'nabra-engine';
import { concat, toWavBlob } from 'nabra-audio';
let engine=null,loading=null,busy=false;
self.onmessage=async({data:m})=>{
 if(busy||!m||!Number.isSafeInteger(m.id)||typeof m.text!=='string'||!m.text.trim()||m.text.length>1400)return;
 busy=true;
 try{
 if(!engine){loading??=Engine.create({repo:'oddadmix/Nabra-Saudi-7M',revision:'ef45d882f20355767190dffb2a34393ed1df74fa',modelUrl:new URL('/assets/nabra/model.onnx',self.location.href).href,voiceUrl:new URL('/assets/nabra/af_msa.bin',self.location.href).href,wasmPaths:new URL('/assets/nabra/ort/',self.location.href).href,device:'wasm',dtype:'fp32',numThreads:1,cache:true,normalize:false},p=>self.postMessage({id:m.id,type:'progress',file:p.file,loaded:p.loaded,total:p.total}));engine=await loading;}
 self.postMessage({id:m.id,type:'generating'});
 const parts=[];let samples=0;for await(const c of engine.stream(m.text,Math.max(0.5,Math.min(2,Number(m.rate)||0.85)))){samples+=c.audio.length;if(samples>4800000)throw Error('audio_size');parts.push(c.audio);}const audio=concat(parts);
 if(!audio?.length||audio.length>4800000||!audio.every(Number.isFinite))throw Error('audio_size');
 const blob=toWavBlob(audio,24000);self.postMessage({id:m.id,type:'audio',blob});
 }catch(e){self.postMessage({id:m.id,type:'error',reason:'local_engine_failed'});console.warn('SB_NABRA local engine',String(e?.message||'unavailable').slice(0,250));loading=null;engine=null;}finally{busy=false;}
};
