'use strict';
(()=>{
 const body=document.body,host=document.querySelector('.one-persona[data-persona="lina"]'),photo=host?.querySelector('img'),canvas=document.getElementById('lina-face'),toggle=document.getElementById('lina-power-save'),label=document.getElementById('lina-expression'),status=document.getElementById('status');
 if(!photo||!canvas||!toggle||!label||!status)return;
 const N=256,ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true}),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 if(!ctx){toggle.disabled=true;return;}
 let source,frame,fields,raf=0,visible=true,lastActivity=performance.now(),lastFrame=0,blinkAt=performance.now()+3400,blinkStart=0,voice=0,smile=0,pose=0,expression='neutral',reply='',request='',lastState='',active=false;
 const names={neutral:'Ready',happy:'Smiling',laugh:'Laughing',sad:'Compassionate',thinking:'Thinking',surprise:'Surprised',listening:'Listening'};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),sq=x=>x*x;
 function field(x,y,cx,cy,rx,ry,angle=-.22){const dx=x-cx,dy=y-cy,co=Math.cos(angle),si=Math.sin(angle),u=dx*co+dy*si,v=-dx*si+dy*co;return {u,v,g:Math.exp(-2.5*(sq(u/rx)+sq(v/ry))),co,si};}
 function setup(){
  try{
   ctx.drawImage(photo,0,0,N,N);source=ctx.getImageData(0,0,N,N);frame=ctx.createImageData(N,N);
   fields=new Float32Array(N*N*10);
   for(let y=0;y<N;y++)for(let x=0;x<N;x++){let i=(y*N+x)*10,m=field(x,y,127,166,34,24),e1=field(x,y,94,122,19,10),e2=field(x,y,145,112,20,10),b1=field(x,y,94,111,20,11),b2=field(x,y,145,101,20,11),e=e1.g>e2.g?e1:e2;let seam=166-.24*(x-127)-.007*(x-127)**2,vertical=y-seam,jaw=Math.tanh(vertical/2.2)*m.g;fields[i]=jaw*m.si*.6;fields[i+1]=-jaw*m.co*(vertical>0?1:.52);let corner=clamp(Math.abs(m.u)/22,0,1)*m.g;fields[i+2]=-Math.sign(m.u)*corner*1.2;fields[i+3]=corner*3.2;fields[i+4]=-e.v*e.g*e.si;fields[i+5]=e.v*e.g*e.co;fields[i+6]=e.g;fields[i+7]=b1.g+b2.g;fields[i+8]=m.g;fields[i+9]=e.g;}
   canvas.hidden=false;host.classList.add('lina-motion-ready');sync();
  }catch(e){canvas.hidden=true;host.classList.remove('lina-motion-ready');toggle.disabled=true;label.textContent='Static portrait';}
 }
 function classify(t){t=t.toLowerCase();if(/\b(sorry for your loss|my condolences|that sounds painful|that must be difficult|grief|heartbroken|i.m sorry you.re going through)\b|الله يرحم|عظم الله|أحزنني|حزين|تعاز/i.test(t))return 'sad';if(/\b(haha|hehe|giggl(?:e|ing)|laugh with me|that.s hilarious)\b|هههه|اضحك|ضحكني|😂|🤣/i.test(t))return 'laugh';if(/\b(congratulations|well done|great news|amazing|so happy|wonderful|that.s great)\b|مبروك|رائع|ممتاز|🥳|🎉/i.test(t))return 'happy';if(/\b(wow|incredible|unbelievable)\b|واو|😮/i.test(t))return 'surprise';return 'neutral';}
 function current(){
  const s=status.textContent.toLowerCase();
  if(body.dataset.speakingPersona){if(/giggling|laugh/i.test(s)||classify(request)==='laugh')return 'laugh';return classify(reply);}
  if(/listening|recording|استماع/i.test(s))return 'listening';
  if(/thinking|prepar|generat|working|analyz|processing|انتظر|جاري/i.test(s))return 'thinking';
  return classify(reply);
 }
 function powerOff(){const rect=canvas.getBoundingClientRect();return toggle.checked||reduce.matches||body.dataset.oneMode==='lite'||document.hidden||!canvas.isConnected||rect.width===0||rect.height===0||!visible;}
 function idle(){return !body.dataset.speakingPersona&&!status.classList.contains('status-active')&&performance.now()-lastActivity>22000;}
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;voice=0;host.style.removeProperty('--lina-tilt');host.style.removeProperty('--lina-shift');host.classList.remove('lina-motion-running');host.style.removeProperty('--lina-mouth-open');if(source)ctx.putImageData(source,0,0);active=false;}
 function sync(){body.classList.toggle('lina-motion-disabled',powerOff());const s=current();if(s!==lastState||body.dataset.speakingPersona||status.classList.contains('status-active')){lastState=s;lastActivity=performance.now();}expression=s;label.textContent=powerOff()?'Motion paused':names[s]||'Ready';host.dataset.expression=s;if(powerOff()||idle()||!source){if(active)stop();return;}if(!raf){active=true;host.classList.add('lina-motion-running');raf=requestAnimationFrame(draw);}}
 function draw(t){raf=0;if(powerOff()||idle()){stop();return;}if(t-lastFrame<33){raf=requestAnimationFrame(draw);return;}lastFrame=t;
  const speaking=!!body.dataset.speakingPersona,raw=speaking?clamp(Number(body.style.getPropertyValue('--speech-level'))||0,0,1):0;
  voice=speaking?voice+(raw-voice)*(raw>voice?.85:.62):0;host.style.setProperty('--lina-mouth-open',voice.toFixed(3));const laugh=expression==='laugh',sad=expression==='sad',happy=expression==='happy'||laugh,thinking=expression==='thinking',surprise=expression==='surprise';
  smile+=((happy?1:sad?-.65:0)-smile)*.13;pose+=((sad?-.7:thinking?.6:0)-pose)*.08;
  if(t>=blinkAt&&!blinkStart){blinkStart=t;blinkAt=t+3000+Math.random()*4200;}
  let blink=blinkStart?Math.sin(Math.PI*clamp((t-blinkStart)/180,0,1)):0;if(blinkStart&&t-blinkStart>=180)blinkStart=0;
  const shape=clamp(Number(body.style.getPropertyValue('--speech-shape'))||.25,0,1),jaw=voice*9.2+(laugh&&speaking?voice*1.3:0),gazeX=Math.sin(t/1900)*.8+(thinking?1.2:0),gazeY=Math.sin(t/2500)*.45+(sad?.6:0),brow=surprise?-1.8:sad?1.3:0;
  const src=source.data,dst=frame.data;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let p=y*N+x,i=p*10,d=p*4;let sx=clamp(x+fields[i]*jaw+fields[i+2]*smile+fields[i+4]*blink*1.9+fields[i+6]*gazeX,0,N-1.001),sy=clamp(y+fields[i+1]*jaw+fields[i+3]*smile+fields[i+5]*blink*1.9+fields[i+7]*brow+fields[i+9]*gazeY,0,N-1.001);let x0=sx|0,y0=sy|0,fx=sx-x0,fy=sy-y0,k=(y0*N+x0)*4;for(let c=0;c<3;c++){const a=src[k+c]*(1-fx)+src[k+4+c]*fx,b=src[k+N*4+c]*(1-fx)+src[k+N*4+4+c]*fx;dst[d+c]=a*(1-fy)+b*fy;}dst[d+3]=255;}
  ctx.putImageData(frame,0,0);
  // A small shaded mouth opening, oriented to the portrait's lip line. No random talking.
  if(jaw>.35){ctx.save();ctx.translate(127,166);ctx.rotate(-.24);const w=18+shape*3,h=jaw*.62;ctx.beginPath();ctx.moveTo(-w,-1.5);ctx.bezierCurveTo(-w*.48,-h*.65,w*.45,-h*.8,w,-1.5);ctx.bezierCurveTo(w*.52,h*1.05,-w*.48,h*1.05,-w,-1.5);ctx.closePath();ctx.clip();const cavity=ctx.createLinearGradient(0,-h,0,h);cavity.addColorStop(0,'#55232a');cavity.addColorStop(.46,'#270f15');cavity.addColorStop(1,'#6b333b');ctx.fillStyle=cavity;ctx.fillRect(-w,-h-2,w*2,h*2+4);if(h>2.3){ctx.globalAlpha=clamp((h-2.3)/3,0,.75);ctx.fillStyle='#d9b7a5';ctx.beginPath();ctx.ellipse(0,-h*.33,w*.56,Math.max(.6,h*.19),0,0,Math.PI*2);ctx.fill();}ctx.restore();}
  host.style.setProperty('--lina-tilt',(Math.sin(t/2100)*.65+pose*.7+(speaking?voice*.65:0)).toFixed(2)+'deg');host.style.setProperty('--lina-shift',(Math.sin(t/2600)*.55-(speaking?voice*.85:0)).toFixed(2)+'px');
  raf=requestAnimationFrame(draw);
 }
 function wake(){lastActivity=performance.now();sync();}
 try{toggle.checked=localStorage.getItem('sb-lina-motion-saver')==='1';}catch{}
 toggle.addEventListener('change',()=>{try{localStorage.setItem('sb-lina-motion-saver',toggle.checked?'1':'0');}catch{}wake();});
 window.addEventListener('sb-companion-reply',e=>{reply=String(e.detail?.text||'');wake();});
 document.getElementById('form')?.addEventListener('submit',()=>{request=document.getElementById('question')?.value||'';wake();},true);
 document.getElementById('chat')?.addEventListener('click',wake);
 new MutationObserver(sync).observe(status,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 new MutationObserver(wake).observe(body,{attributes:true,attributeFilter:['data-one-mode','data-speaking-persona']});
 window.addEventListener('sb-companion-state',wake);
 window.addEventListener('resize',()=>{visible=true;wake();});
 document.addEventListener('visibilitychange',wake);window.addEventListener('pagehide',stop);window.addEventListener('pageshow',wake);reduce.addEventListener?.('change',wake);
 if('IntersectionObserver'in window)new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake();},{threshold:0}).observe(canvas);
 host.addEventListener('pointerdown',wake);
 document.querySelectorAll('[data-one-mode],#lina-cinema-open,#lina-cinema-exit,#lina-sidebar-toggle').forEach(el=>el.addEventListener('click',()=>{visible=true;requestAnimationFrame(wake);}));
 if(photo.complete&&photo.naturalWidth)setup();else photo.addEventListener('load',setup,{once:true});
})();