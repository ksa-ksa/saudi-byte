'use strict';
(()=>{
 const host=document.querySelector('.one-persona[data-persona="lina"]'),wrap=host?.querySelector('.lina-face-wrap'),toggle=document.getElementById('lina-power-save'),status=document.getElementById('status');
 const motion=document.getElementById('lina-avatar-opt-in');
 if(!wrap||!toggle||!status||!motion)return;
 const frame=document.createElement('iframe');frame.title='Lina animated portrait';frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;frame.className='sb-lina-live-frame';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');let enabled=false,ready=false,paused=false,job=null,reply='',lastEnergy=0,thinking=false;
 function send(data,transfer=[]){if(!ready)return;try{const api=frame.contentWindow?.SBLinaEmbedded;if(api?.isReady()){api.receive(data);return;}}catch{}frame.contentWindow?.postMessage(data,location.origin,transfer);}
 function disabled(){return !enabled||toggle.checked||reduced.matches||document.body.dataset.oneMode==='lite'||document.hidden;}
 function sync(){const next=disabled();if(!next&&!frame.isConnected){frame.src='/assets/dhlive-preview/avatar.html';wrap.append(frame);}if(!enabled){frame.remove();ready=false;host.classList.remove('sb-live-avatar-ready');}const arabic=document.documentElement.lang==='ar';motion.textContent=enabled?(arabic?'إيقاف حركة الصورة':'Pause portrait'):(arabic?'تحريك الصورة':'Animate portrait');motion.setAttribute('aria-pressed',String(enabled));if(next!==paused){paused=next;send({type:'sb-lina-pause',paused});host.classList.toggle('sb-live-avatar-ready',ready&&!paused);if(!paused&&job)play();}const nextThinking=!job&&!paused&&/thinking|prepar|generat|working|analyz/i.test(status.textContent);if(nextThinking!==thinking){thinking=nextThinking;if(thinking)send({type:'sb-lina-thinking'});else if(!job)send({type:'sb-lina-stop'});}}
 function wav(pcm,offset,rate){const start=Math.max(0,Math.floor(offset*24000)),stride=24000*rate/16000,n=Math.min(5999978,Math.ceil((pcm.length-start)/stride));if(n<1)return null;const b=new ArrayBuffer(44+n*2),d=new DataView(b);for(const [at,t] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])for(let i=0;i<t.length;i++)d.setUint8(at+i,t.charCodeAt(i));d.setUint32(4,b.byteLength-8,true);d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,16000,true);d.setUint32(28,32000,true);d.setUint16(32,2,true);d.setUint16(34,16,true);d.setUint32(40,n*2,true);for(let i=0;i<n;i++){const at=start+i*stride,j=Math.min(pcm.length-1,Math.floor(at)),k=Math.min(pcm.length-1,j+1);d.setInt16(44+i*2,Math.round(pcm[j]+(pcm[k]-pcm[j])*(at-j)),true);}return b;}
 function play(){if(!ready||paused||!job||job.audio.paused||job.audio.ended)return;const a=job.audio,bytes=wav(job.pcm,a.currentTime,Math.max(.25,Math.min(4,a.playbackRate||1)));if(bytes)send({type:'sb-lina-speech',wav:bytes,text:job.text},[bytes]);}
 function stop(){if(job){for(const [name,fn] of job.events)job.audio.removeEventListener(name,fn);job=null;}send({type:'sb-lina-stop'});}
 function start(audio,pcm,text){stop();if(!(pcm instanceof Int16Array)||!pcm.length)return;const pause=()=>send({type:'sb-lina-stop'});const events=[['pause',pause],['ended',stop],['seeked',play],['ratechange',play]];job={audio,pcm,text:String(text||reply).slice(0,3000),events};for(const [name,fn] of events)audio.addEventListener(name,fn);play();}
 function energy(value){const now=performance.now();if(now-lastEnergy<90)return;lastEnergy=now;send({type:'sb-lina-energy',value});}
 function confirm(){try{if(!frame.contentWindow?.SBLinaEmbedded?.isReady())return false;}catch{return false;}if(!ready){ready=true;paused=disabled();send({type:'sb-lina-pause',paused});if(!paused&&job)play();}host.classList.toggle('sb-live-avatar-ready',!disabled());return true;}
 window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.type==='sb-lina-ready')confirm();});
 const handshake=setInterval(()=>{if(!frame.isConnected)return;if(!confirm()&&ready){ready=false;host.classList.remove('sb-live-avatar-ready');}sync();},350);
 frame.addEventListener('load',()=>{ready=false;host.classList.remove('sb-live-avatar-ready');confirm();});
 window.addEventListener('sb-companion-reply',e=>{reply=String(e.detail?.text||'');});
 toggle.addEventListener('change',sync);reduced.addEventListener?.('change',sync);document.addEventListener('visibilitychange',sync);
 new MutationObserver(sync).observe(status,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-one-mode']});
 window.addEventListener('pagehide',()=>{stop();clearInterval(handshake);});
 motion.hidden=false;motion.addEventListener('click',()=>{enabled=!enabled;sync();});
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 window.SBLinaMotion={start,stop,energy};sync();
})();
