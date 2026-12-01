'use strict';
window.LinaExpressions=(()=>{
let input,output,gl,texture,program,raf=0,analyser=null,samples=null,emotion='neutral',talking=false,energy=0,last=0,blinkAt=0,gazeAt=0,look=0,targetLook=0,values=[0,0,0,0,0],enabled=true,started=0;
const $=id=>document.getElementById(id),clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const profiles={neutral:[.10,.0,.10],happy:[.30,.65,.18],sad:[.15,-.17,-.20],surprised:[.85,.12,.48],thinking:[.30,.05,.06]};
const vs='attribute vec2 a; varying vec2 uv; void main(){uv=vec2((a.x+1.0)*0.5,(1.0-a.y)*0.5);gl_Position=vec4(a,0.,1.);}';
const fs='precision mediump float; varying vec2 uv; uniform sampler2D image; uniform float blink,brow,cheek,gaze,wide,amount; float fall(vec2 p,vec2 c,vec2 s){vec2 v=(p-c)/s;return exp(-dot(v,v)*2.0);} vec2 eye(vec2 p,vec2 c){vec2 d=p-c;float w=fall(p,c,vec2(.073,.033));float horiz=fall(p,c,vec2(.024,.019));float dy=d.y*blink*4.5*w-d.y*wide*.65*w;return vec2(-gaze*.009*horiz,dy);} void main(){vec2 p=uv;vec2 l=vec2(.391,.387),r=vec2(.625,.387);vec2 d=eye(p,l)+eye(p,r);d.y+=brow*.018*(fall(p,vec2(.391,.331),vec2(.105,.039))+fall(p,vec2(.625,.331),vec2(.105,.039)));d.y+=cheek*.014*(fall(p,vec2(.355,.510),vec2(.074,.072))+fall(p,vec2(.684,.510),vec2(.074,.072)));gl_FragColor=texture2D(image,clamp(p+d*amount,0.0,1.0));}';
function shader(type,code){const s=gl.createShader(type);gl.shaderSource(s,code);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Expression shader failed: '+gl.getShaderInfoLog(s));return s;}
let uniforms={};
function setup(){
 gl=output.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});if(!gl)throw Error('Expression WebGL unavailable');
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Expression program link failed');gl.useProgram(program);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
 for(const name of ['blink','brow','cheek','gaze','wide','amount'])uniforms[name]=gl.getUniformLocation(program,name);
 output.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('Expression layer unavailable; lip sync remains active.');});
}
function fallback(msg){cancelAnimationFrame(raf);raf=0;output.hidden=true;input.hidden=false;$('expressionStatus').textContent=msg;enabled=false;$('expressionsEnabled').checked=false;$('expressionsEnabled').disabled=true;}
function choose(text){const t=text.toLowerCase();if(/\b(sorry|sad|unfortunately|grief|upset|heartbreaking|condolences)\b/.test(t))return 'sad';if(/\b(wow|incredible|surprise|amazing|unexpected)\b/.test(t))return 'surprised';if(/\b(happy|glad|great|wonderful|love|congratulations|excited|welcome)\b/.test(t))return 'happy';if(/\b(think|consider|perhaps|maybe|suggest|depends)\b/.test(t))return 'thinking';return 'neutral';}
function loop(now){
 raf=requestAnimationFrame(loop);if(!enabled||document.hidden||now-last<39||!input.width||!input.height)return;
 const dt=Math.min(.15,(now-last)/1000||.04);last=now;
 try{
  if(output.width!==input.width||output.height!==input.height){output.width=input.width;output.height=input.height;gl.viewport(0,0,output.width,output.height);}
  let rms=0;if(talking&&analyser&&samples){analyser.getFloatTimeDomainData(samples);for(const s of samples)rms+=s*s;rms=clamp(Math.sqrt(rms/samples.length)*5);}
  energy+=(rms-energy)*Math.min(1,dt*12);
  if(now>gazeAt){targetLook=(Math.random()-.5)*(talking?.7:1.4);gazeAt=now+1800+Math.random()*3000;}look+=(targetLook-look)*Math.min(1,dt*3);
  if(!blinkAt)blinkAt=now+1800;let blink=0;const elapsed=now-blinkAt;
  if(elapsed>=0&&elapsed<190)blink=Math.sin(Math.PI*elapsed/190);
  if(elapsed>=190)blinkAt=now+2500+Math.random()*3300;
  const selected=$('emotion').value,kind=selected==='auto'?emotion:selected;
  const [b,c,w]=profiles[kind]||profiles.neutral,live=talking?1:.6;
  const desired=[blink,clamp(b*live+energy*.32,0,.85),clamp(c*live+energy*.15,-.3,.85),look,clamp(w*live+energy*.12,-.3,.65)];
  for(let i=1;i<5;i++)values[i]+=(desired[i]-values[i])*Math.min(1,dt*7);
  values[0]=blink;
  gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,input);
  ['blink','brow','cheek','gaze','wide'].forEach((n,i)=>gl.uniform1f(uniforms[n],values[i]));gl.uniform1f(uniforms.amount,Number($('expressionStrength').value)/100);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  output.hidden=false;input.hidden=true;
 }catch(e){fallback('Expression rendering failed. Lip sync remains active.');}
}
function attach(canvas,model){
 input=canvas;output=$('expressionCanvas');
 if(model.uid!=='matesx_85d3186a-65b0-4fd3-8446-3a753e297d09'){fallback('Expressions are calibrated to the new Real Face V2 ZIP only.');return false;}
 try{setup();$('expressionsEnabled').disabled=false;$('expressionStatus').textContent='Experimental full-face layer · automatic or manual mood';$('expressionsEnabled').addEventListener('change',()=>{enabled=$('expressionsEnabled').checked;if(!enabled){output.hidden=true;input.hidden=false;}else{last=0;}});raf=requestAnimationFrame(loop);return true;}catch(e){fallback('Expression GPU unavailable; DH_live lip sync only.');return false;}
}
function speak(text,node,ctx){emotion=choose(text);talking=true;if(analyser)try{analyser.disconnect();}catch{};analyser=ctx.createAnalyser();analyser.fftSize=256;samples=new Float32Array(analyser.fftSize);node.connect(analyser);}
function stop(){talking=false;emotion='neutral';if(analyser)try{analyser.disconnect();}catch{};analyser=null;samples=null;}
function dispose(){stop();cancelAnimationFrame(raf);raf=0;}
return{attach,speak,stop,dispose,choose};
})();