'use strict';
(()=>{
 const body=document.body,host=document.querySelector('.one-persona[data-persona="lina"]'),photo=host?.querySelector('img'),canvas=document.getElementById('lina-face'),toggle=document.getElementById('lina-power-save'),label=document.getElementById('lina-expression'),status=document.getElementById('status');
 if(!photo||!canvas||!toggle||!label||!status)return;
 const N=256,ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 if(!ctx){toggle.disabled=true;return;}
 const mobile=matchMedia('(max-width:1024px)');const lowPower=(navigator.hardwareConcurrency||8)<=4;
 let gifReady=false;const idleGif=new Image();
 let source,frame,fields,raf=0,visible=true,lastActivity=performance.now(),lastFrame=0,blinkAt=performance.now()+3400,blinkStart=0,voice=0,mouthShape=0,smile=0,pose=0,expression='neutral',reply='',request='',lastState='',active=false;
 const names={neutral:'Ready',happy:'Smiling',laugh:'Laughing',sad:'Compassionate',thinking:'Thinking',surprise:'Surprised',listening:'Listening'};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),sq=x=>x*x;
 function field(x,y,cx,cy,rx,ry,angle=-.22){const dx=x-cx,dy=y-cy,co=Math.cos(angle),si=Math.sin(angle),u=dx*co+dy*si,v=-dx*si+dy*co;return {u,v,g:Math.exp(-2.5*(sq(u/rx)+sq(v/ry))),co,si};}
 function setup(){
  try{
   ctx.drawImage(photo,0,0,N,N);source=ctx.getImageData(0,0,N,N);frame=ctx.createImageData(N,N);
   fields=new Float32Array(N*N*10);
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){let i=(y*N+x)*10,m=field(x,y,129,164,34,18),e1=field(x,y,94,122,19,10),e2=field(x,y,145,112,20,10),b1=field(x,y,94,111,20,11),b2=field(x,y,145,101,20,11),e=e1.g>e2.g?e1:e2;let jaw=Math.tanh(m.v/3.7)*m.g;fields[i]=jaw*m.si;fields[i+1]=-jaw*m.co;let corner=clamp(Math.abs(m.u)/22,0,1)*m.g;fields[i+2]=-Math.sign(m.u)*corner*1.2;fields[i+3]=corner*3.2;fields[i+4]=-e.v*e.g*e.si;fields[i+5]=e.v*e.g*e.co;fields[i+6]=e.g;fields[i+7]=b1.g+b2.g;fields[i+8]=m.g;fields[i+9]=e.g;}
   canvas.hidden=false;host.classList.add('lina-motion-ready');sync();
  }catch(e){canvas.hidden=true;host.classList.remove('lina-motion-ready');toggle.disabled=true;label.textContent='Static portrait';}
 }
 function classify(t){t=t.toLowerCase();if(/\b(sorry for your loss|my condolences|that sounds painful|that must be difficult|grief|heartbroken|i.m sorry you.re going through)\b|الله يرحم|عظم الله|أحزنني|حزين|تعاز/i.test(t))return 'sad';if(/\b(haha|hehe|giggl(?:e|ing)|laugh with me|that.s hilarious)\b|هههه|اضحك|ضحكني|😂|🤣/i.test(t))return 'laugh';if(/\b(congratulations|well done|great news|amazing|so happy|wonderful|that.s great)\b|مبروك|رائع|ممتاز|🥳|🎉/i.test(t))return 'happy';if(/\b(wow|incredible|unbelievable)\b|واو|😮/i.test(t))return 'surprise';return 'neutral';}
 function current(){
  const s=status.textContent.toLowerCase();
  if(body.dataset.speakingPersona){if(/giggling|laugh/i.test(s))return 'laugh';return classify(reply);}
  if(/listening|recording|استماع/i.test(s))return 'listening';
  if(/thinking|prepar|generat|working|analyz|processing|انتظر|جاري/i.test(s))return 'thinking';
  return classify(reply);
 }
 function powerOff(){return toggle.checked||reduce.matches||body.dataset.oneMode==='lite'||document.hidden||!visible;}
 function idle(){return !body.dataset.speakingPersona&&!status.classList.contains('status-active')&&performance.now()-lastActivity>22000;}
 function stop(){host.classList.remove('lina-gif-idle');if(raf)cancelAnimationFrame(raf);raf=0;voice=0;host.style.removeProperty('--lina-tilt');host.style.removeProperty('--lina-shift');host.classList.remove('lina-motion-running');mouthShape=0;if(source)ctx.putImageData(source,0,0);active=false;}
 function sync(){body.classList.toggle('lina-motion-disabled',powerOff());const s=current();if(s!==lastState){lastState=s;lastActivity=performance.now();}expression=s;label.textContent=powerOff()?'Motion paused':names[s]||'Ready';host.dataset.expression=s;if(powerOff()||!source){if(active)stop();return;}const useGif=gifReady&&!body.dataset.speakingPersona&&['neutral','listening','happy'].includes(s)&&!status.classList.contains('status-active');if(useGif){if(raf)cancelAnimationFrame(raf);raf=0;active=true;voice=0;mouthShape=0;host.classList.add('lina-motion-running','lina-gif-idle');return;}if(host.classList.contains('lina-gif-idle')){host.classList.remove('lina-gif-idle');ctx.putImageData(source,0,0);}if(!raf){active=true;host.classList.add('lina-motion-running');raf=requestAnimationFrame(draw);}}
 function draw(t){raf=0;if(powerOff()){stop();return;}const quiet=idle()&&!blinkStart&&t<blinkAt;const cadence=quiet?(mobile.matches||lowPower?200:125):(mobile.matches||lowPower?55:33);if(t-lastFrame<cadence){raf=requestAnimationFrame(draw);return;}lastFrame=t;
  const speaking=!!body.dataset.speakingPersona,raw=speaking?clamp(Number(body.style.getPropertyValue('--speech-level'))||0,0,1):0;
  voice+=(raw-voice)*(raw>voice?.55:.3);const shape=speaking?clamp(Number(body.style.getPropertyValue('--speech-shape'))||0,0,1):0;mouthShape+=(shape-mouthShape)*.3;const laugh=expression==='laugh',sad=expression==='sad',happy=expression==='happy'||laugh,thinking=expression==='thinking',surprise=expression==='surprise';
  smile+=((happy?1:sad?-.65:0)-smile)*.13;pose+=((sad?-.7:thinking?.6:expression==='listening'?.35:surprise?-.25:0)-pose)*.08;
  if(t>=blinkAt&&!blinkStart){blinkStart=t;blinkAt=t+3000+Math.random()*4200;}
  let blink=blinkStart?Math.sin(Math.PI*clamp((t-blinkStart)/180,0,1)):0;if(blinkStart&&t-blinkStart>=180)blinkStart=0;
  const jaw=voice*(5.8-mouthShape*1.8)+(laugh&&speaking?voice*1.5:0),gazeX=Math.sin(t/1900)*.8+(thinking?1.2:0),gazeY=Math.sin(t/2500)*.45+(sad?.6:0),brow=surprise?-1.8:sad?1.3:0;
  const src=source.data,dst=frame.data;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let p=y*N+x,i=p*10,d=p*4;let sx=clamp(x+fields[i]*jaw+fields[i+2]*(smile+mouthShape*voice*.9)+fields[i+4]*blink*1.9+fields[i+6]*gazeX,0,N-1.001),sy=clamp(y+fields[i+1]*jaw+fields[i+3]*smile+fields[i+5]*blink*1.9+fields[i+7]*brow+fields[i+9]*gazeY,0,N-1.001);let x0=sx|0,y0=sy|0,fx=sx-x0,fy=sy-y0,k=(y0*N+x0)*4;for(let c=0;c<3;c++){const a=src[k+c]*(1-fx)+src[k+4+c]*fx,b=src[k+N*4+c]*(1-fx)+src[k+N*4+4+c]*fx;dst[d+c]=a*(1-fy)+b*fy;}dst[d+3]=255;}
  ctx.putImageData(frame,0,0);
  // A small shaded mouth opening, oriented to the portrait's lip line. No random talking.
  if(jaw>.7){ctx.save();ctx.translate(129,164.6);ctx.rotate(-.23);const h=jaw*.47,w=16-mouthShape*voice*4;ctx.beginPath();ctx.moveTo(-w,0);ctx.bezierCurveTo(-w*.5,-h,w*.5,-h,w,0);ctx.bezierCurveTo(w*.5,h*1.6,-w*.5,h*1.6,-w,0);ctx.closePath();ctx.fillStyle='rgba(48,13,20,'+clamp(jaw/6,.16,.7)+')';ctx.fill();ctx.restore();}
  host.style.setProperty('--lina-tilt',(Math.sin(t/2100)*.65+pose*.7+(speaking?voice*.65:0)).toFixed(2)+'deg');host.style.setProperty('--lina-shift',(Math.sin(t/2600)*.55+Math.sin(t/3200)*.25-(speaking?voice*.85:0)).toFixed(2)+'px');
  raf=requestAnimationFrame(draw);
 }
 function wake(){lastActivity=performance.now();sync();}
 try{toggle.checked=localStorage.getItem('sb-lina-motion-saver')==='1';}catch{}
 toggle.addEventListener('change',()=>{try{localStorage.setItem('sb-lina-motion-saver',toggle.checked?'1':'0');}catch{}wake();});
 window.addEventListener('sb-companion-reply',e=>{reply=String(e.detail?.text||'');wake();});
 document.getElementById('form')?.addEventListener('submit',()=>{request=document.getElementById('question')?.value||'';wake();},true);
 document.getElementById('chat')?.addEventListener('click',wake);
 new MutationObserver(sync).observe(status,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['data-one-mode','data-speaking-persona']});
 document.addEventListener('visibilitychange',wake);window.addEventListener('pagehide',stop);window.addEventListener('pageshow',wake);reduce.addEventListener?.('change',wake);
 if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();},{threshold:.05}).observe(host);
 host.addEventListener('pointerdown',wake);
 idleGif.onload=()=>{gifReady=true;sync();};idleGif.onerror=()=>{gifReady=false;sync();};idleGif.src='/assets/lina-idle-v1.gif';
 if(photo.complete&&photo.naturalWidth)setup();else photo.addEventListener('load',setup,{once:true});
})();