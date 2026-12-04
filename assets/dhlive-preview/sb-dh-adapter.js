'use strict';
(()=>{
const $=id=>document.getElementById(id), status=t=>$('status').textContent=t;
let active=false,starting=false,ctx=null,source=null,abort=null,epoch=0,urls=[],history=[],busy=false,lastSpeech=null,lastText='',bootFailed=false;
const buttons=()=>{for(const id of ['stock','custom','reset']){const e=$(id);if(e)e.disabled=starting||active;} $('reset').disabled=!active&&!starting;$('send').disabled=!active||busy;$('sample').disabled=!active||busy;$('stop').disabled=!busy&&!source;$('replay').disabled=!active||busy||!lastText;$('clearChat').disabled=busy;$('custom').disabled=starting||active||bootFailed;$('reset').disabled=!active&&!starting&&!bootFailed;};
const add=(role,text)=>{const el=document.createElement('div');el.className='msg'+(role==='user'?' user':'');el.textContent=text;$('chat').append(el);$('chat').scrollTop=$('chat').scrollHeight;};
function zipAssets(bytes){
 const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),out=new Map(),allowed=new Set(['assets/01.mp4','assets/combined_data.json.gz','assets/thumbnail.jpg']);let off=0,entries=0;
 while(off+30<=bytes.length&&d.getUint32(off,true)===0x04034b50){
  if(++entries>20)throw Error('Too many ZIP entries');
  const flags=d.getUint16(off+6,true),method=d.getUint16(off+8,true),packed=d.getUint32(off+18,true),size=d.getUint32(off+22,true),nl=d.getUint16(off+26,true),xl=d.getUint16(off+28,true),start=off+30+nl+xl;
  if(flags&9||start+packed>bytes.length||size>20_000_000||packed>20_000_000)throw Error('Unsupported ZIP entry');
  const name=new TextDecoder().decode(bytes.subarray(off+30,off+30+nl));
  if(allowed.has(name)){if(out.has(name))throw Error('Duplicate file');const body=bytes.subarray(start,start+packed);const decoded=method===0?body:method===8?pako.inflateRaw(body):null;if(!decoded||decoded.length!==size)throw Error('ZIP size mismatch');out.set(name,decoded);}
  off=start+packed;
 }
 if(!out.has('assets/01.mp4')||!out.has('assets/combined_data.json.gz'))throw Error('Missing original DH_live asset files');
 return out;
}
function validate(data){const m=JSON.parse(pako.inflate(data,{to:'string'}));if(m.version!==1||m.size!==184||!Number.isInteger(m.frame_num)||m.frame_num<1||m.frame_num>3000||m.json_data?.length!==m.frame_num||!Array.isArray(m.face3D_obj)||!Array.isArray(m.ref_data)||!m.ref_data.length||!m.ref_data.every(Number.isFinite)||!m.json_data.every(f=>Array.isArray(f.rect)&&f.rect.length===4&&f.rect.every(Number.isFinite)&&Array.isArray(f.points)&&f.points.length===434&&f.points.every(Number.isFinite)))throw Error('Unsupported or incomplete DH_live data');return m;}
async function request(url,body,parent,ms,read){
 const ctl=new AbortController(),cancel=()=>ctl.abort(parent.reason);
 if(parent.aborted)cancel();else parent.addEventListener('abort',cancel,{once:true});
 let timedOut=false;const timer=setTimeout(()=>{timedOut=true;ctl.abort();},ms);
 try{const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:ctl.signal});return await read(response);}
 catch(e){if(timedOut)throw Error('Request timed out. Use Replay or try again.');throw e;}
 finally{clearTimeout(timer);parent.removeEventListener('abort',cancel);}
}
function blob(bytes,type){const u=URL.createObjectURL(new Blob([bytes],{type}));urls.push(u);return u;}
const approvedDigest='fc6190801b22761bb0bbd724ec4fb0983567b3ffcfda0a77a40f5eeede58cd5c';
async function approvedPackage(){
 const response=await fetch('./LINA_REAL_FACE_V2_ASSETS.zip',{cache:'no-cache',signal:AbortSignal.timeout(12000)});
 if(!response.ok)throw Error('Hosted avatar package is not available yet.');
 const length=Number(response.headers.get('content-length')||0);if(length>1000000)throw Error('Invalid hosted package size');
 const bytes=await response.arrayBuffer();if(bytes.byteLength!==451283)throw Error('Hosted package size mismatch');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
 if(digest!==approvedDigest)throw Error('Hosted package checksum mismatch');
 return bytes;
}
async function boot(){
 if(starting||active||bootFailed)return;const file=$('packageFile').files[0];if(file&&file.size>20_000_000){status('ZIP exceeds the 20 MB preview limit.');return;}
 starting=true;buttons();status('Loading Lina…');
 try{
  if(!window.pako||typeof qtLoad!=='function'||typeof createQtAppInstance!=='function'||typeof newVideoTask!=='function'||!gl)throw Error('WebGL2 or DH_live engine unavailable');
  let bytes;try{bytes=file?await file.arrayBuffer():await approvedPackage();}catch(e){status('Lina package unavailable. Select the original ZIP for testing.');$('localPackage').open=true;return;}
  const files=zipAssets(new Uint8Array(bytes));const data=files.get('assets/combined_data.json.gz'),model=validate(data);
  const image=files.get('assets/thumbnail.jpg');if(image)$('portrait').src=blob(image,'image/jpeg');
  CONFIG.videoSrc=blob(files.get('assets/01.mp4'),'video/mp4');CONFIG.dataSrc=blob(data,'application/gzip');CONFIG.chromaKeyEnabled=false;
  ctx=new (window.AudioContext||window.webkitAudioContext)();void ctx.resume().catch(()=>{});
  status('Initializing original DH_live WASM engine…');
  await qtLoad({locateFile:name=>new URL(name==='DHLiveMini.wasm'?'./DHLiveMini.wasm':name,location.href).href,qt:{entryFunction:window.createQtAppInstance,containerElements:[$('screen')]}});
  if(typeof Module._setAudioBuffer!=='function')throw Error('Speech interface missing');
  await newVideoTask();
  if(!videoProcessor.video||!videoProcessor.video.videoWidth||dataSets.length!==model.frame_num*2)throw Error('Video and landmark data mismatch');
  $('portrait').hidden=true;$('canvas_video').hidden=false;active=true;
  if(typeof location!=='undefined'&&location.pathname.endsWith('/avatar.html')&&window.parent!==window){$('localPackage').open=false;}
  window.LinaExpressions?.attach(canvas_video,model);
  $('mode').textContent='LINA · REAL FACE V5';
  status('Engine initialized. Try the expression menu and test HEART speech.');
  if(typeof location!=='undefined'&&location.pathname.endsWith('/avatar.html')&&window.parent!==window){document.documentElement.dataset.linaReady='1';window.parent.postMessage({type:'sb-lina-ready'},location.origin);}
 }catch(e){bootFailed=true;status('Engine error: '+String(e.message||e).slice(0,240)+'. Reload the page before retrying.');$('mode').textContent='ENGINE NOT READY';}
 finally{starting=false;buttons();}
}
function wav16(buffer){const samples=buffer.getChannelData(0),out=new ArrayBuffer(44+samples.length*2),d=new DataView(out),str=(i,s)=>{for(let j=0;j<s.length;j++)d.setUint8(i+j,s.charCodeAt(j));};str(0,'RIFF');d.setUint32(4,out.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,16000,true);d.setUint32(28,32000,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,'data');d.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++){const x=Math.max(-1,Math.min(1,samples[i]));d.setInt16(44+i*2,x<0?x*32768:x*32767,true);}return new Uint8Array(out);}
function feed(wav){const ptr=Module._malloc(wav.byteLength);if(!ptr)throw Error('Audio memory unavailable');try{Module.HEAPU8.set(wav,ptr);Module._setAudioBuffer(ptr,wav.byteLength);}finally{Module._free(ptr);}}
function stop(quiet=false){window.LinaExpressions?.stop();epoch++;abort?.abort();abort=null;if(source){source.onended=null;try{source.stop();source.disconnect();}catch{}source=null;}if(active&&ctx){try{feed(wav16(ctx.createBuffer(1,1600,16000)));}catch{}}busy=false;buttons();if(!quiet)status('Stopped. You can replay the last response.');}
async function speak(text,gen,signal){
 const words=text.replace(/https?:\/\/\S+/g,'').replace(/[*#_]/g,'').trim();if(!words||words.length>900)throw Error('Please request a short English answer (up to 900 characters).');
 lastText=words;let prepared=lastSpeech?.text===words?lastSpeech:null;
 if(!prepared){
 window.LinaExpressions?.setThinking();status('Generating HEART audio…');
 const raw=await request('/api/sb-ai-voice',{text:words,voice:'Kore',dialect:'en-US',engine:'kokoro',consent:true},signal,65000,async r=>{
 if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'HEART unavailable');
 if(r.headers.get('X-SB-Voice-Provider')!=='kokoro')throw Error('Unexpected voice provider');
 return r.arrayBuffer();});
 if(gen!==epoch)return;
 const decoded=await ctx.decodeAudioData(raw);
 if(!Number.isFinite(decoded.duration)||decoded.duration<=0||decoded.duration>120)throw Error('Invalid audio duration');
 const offline=new OfflineAudioContext(1,Math.max(1,Math.ceil(decoded.duration*16000)),16000),resample=offline.createBufferSource();resample.buffer=decoded;resample.connect(offline.destination);resample.start();const pcm=await offline.startRendering();if(gen!==epoch)return;
 prepared={text:words,decoded,wav:wav16(pcm)};lastSpeech=prepared;
 }else status('Replaying cached HEART audio…');
 const {decoded,wav}=prepared;
 await ctx.resume();if(gen!==epoch)return;
 const node=ctx.createBufferSource();node.buffer=decoded;node.connect(ctx.destination);source=node;node.onended=()=>{if(source===node){node.disconnect();window.LinaExpressions?.stop();source=null;busy=false;buttons();status('Ready. Replay is available without regenerating audio.');}};
 try{feed(wav);}catch(e){node.disconnect();source=null;throw e;}try{window.LinaExpressions?.speak(words,node,ctx);}catch{window.LinaExpressions?.stop();}node.start();status('Speaking with HEART · facial animation');
}
async function run(sample=false){if(!active||busy)return;if(!$('consent').checked){status('Accept AI and speech consent first.');return;}const q=$('question').value.trim();if(!sample&&!q)return;stop(true);const gen=epoch;abort=new AbortController();busy=true;buttons();try{await ctx.resume();let answer;if(sample){answer="Hi there! I'm Lina, and I'm happy to meet you. Wow, technology is amazing! Be careful with suspicious links. Maybe we should explore a new game together?";}else{add('user',q);$('question').value='';status('Thinking…');window.LinaExpressions?.setThinking();const d=await request('/api/sb-ai-beta',{question:q+'\nReply in English in at most three short sentences. Do not include links unless explicitly requested.',englishOnly:true,history:history.slice(-12),lang:'en',web:false,voice:true,voiceEngine:'heart'},abort.signal,40000,async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||'AI unavailable');return d;});if(typeof d.answer!=='string')throw Error('Invalid reply');answer=d.answer;if(gen!==epoch)return;history.push({role:'user',text:q},{role:'assistant',text:answer});history=history.slice(-12);}if(gen!==epoch)return;add('assistant',answer);await speak(answer,gen,abort.signal);}catch(e){if(gen===epoch){window.LinaExpressions?.stop();busy=false;buttons();status('Preview error: '+String(e.message||e).slice(0,200));}}}
async function replay(){
 if(!active||busy||!lastText)return;if(!$('consent').checked){status('Accept AI and speech consent first.');return;}
 const text=lastText;stop(true);const gen=epoch;abort=new AbortController();busy=true;buttons();
 try{await ctx.resume();await speak(text,gen,abort.signal);}catch(e){if(gen===epoch){window.LinaExpressions?.stop();busy=false;buttons();status('Replay error: '+String(e.message||e).slice(0,200));}}
}
$('replay').addEventListener('click',()=>void replay());
$('clearChat').addEventListener('click',()=>{if(busy)return;history=[];lastSpeech=null;lastText='';$('chat').replaceChildren();add('assistant',"Hi! I'm Lina. How can I help you?");buttons();status('Conversation cleared.');});
$('custom').addEventListener('click',()=>void boot());$('reset').addEventListener('click',()=>location.reload());$('form').addEventListener('submit',e=>{e.preventDefault();void run();});$('sample').addEventListener('click',()=>void run(true));$('stop').addEventListener('click',()=>stop());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&busy)stop();});
window.addEventListener('pagehide',()=>{lastSpeech=null;lastText='';window.LinaExpressions?.dispose();stop(true);if(active){isPaused=true;videoProcessor.pause();}urls.forEach(URL.revokeObjectURL);ctx?.close().catch(()=>{});});if(typeof location!=='undefined'&&location.pathname.endsWith('/avatar.html')&&window.parent!==window){
 let suspended=false;
 const quiet=()=>{window.LinaExpressions?.stop();if(active&&ctx)try{feed(wav16(ctx.createBuffer(1,1600,16000)));}catch{}};
 function receive(d){
  if(!active||!d||typeof d.type!=='string')return;
  if(d.type==='sb-lina-ping'){window.parent.postMessage({type:'sb-lina-ready'},location.origin);return;}
  if(d.type==='sb-lina-pause'){suspended=!!d.paused;quiet();return;}
  if(d.type==='sb-lina-stop'){quiet();return;}
  if(suspended)return;
  if(d.type==='sb-lina-thinking'){window.LinaExpressions?.setThinking();return;}
  if(d.type==='sb-lina-energy'){window.LinaExpressions?.externalEnergy(d.value);return;}
  if(d.type==='sb-lina-speech'&&Object.prototype.toString.call(d.wav)==='[object ArrayBuffer]'&&d.wav.byteLength>=44&&d.wav.byteLength<=12000000&&typeof d.text==='string'){
   try{feed(new Uint8Array(d.wav));window.LinaExpressions?.externalSpeech(d.text.slice(0,3000),(d.wav.byteLength-44)/32000);}catch{quiet();}
  }
 }
 window.SBLinaEmbedded={receive,isReady:()=>active&&document.documentElement.dataset.linaReady==='1'};
 window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===window.parent)receive(e.data);});
}
window.addEventListener('DOMContentLoaded',()=>{void boot();},{once:true});buttons();
})();