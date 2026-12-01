'use strict';
window.LinaExpressions=(()=>{
const $=id=>document.getElementById(id),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=(a,b,t)=>a+(b-a)*t;
const profiles={neutral:[.08,0,.03,0,0],happy:[.26,.65,-.09,.12,.1],sad:[.22,-.20,-.19,-.3,-.2],surprised:[.82,.1,.55,.07,.2],thinking:[.32,.02,-.08,.35,.1],concerned:[.34,-.08,-.16,-.3,-.08],excited:[.68,.7,.24,.14,.4],laughing:[.20,.85,-.36,.08,.5],serious:[-.22,-.08,-.10,-.06,-.1]};
function choose(text){
 const t=String(text).toLowerCase();
 if(/\b(sorry|sad|unfortunately|grief|heartbreaking|condolences|loss)\b/.test(t))return 'sad';
 if(/\b(worried|concern|careful|warning|danger|risk)\b/.test(t))return 'concerned';
 if(/\b(haha|hehe|hilarious|laughing|funny)\b/.test(t))return 'laughing';
 if(/\b(congratulations|excited|fantastic|thrilled)\b/.test(t))return 'excited';
 if(/\b(wow|incredible|surprise|unexpected)\b/.test(t)||/!\s*!/.test(t))return 'surprised';
 if(/\b(happy|glad|great|wonderful|love|welcome|amazing)\b/.test(t))return 'happy';
 if(/\b(think|consider|perhaps|maybe|suggest|depends|question)\b/.test(t)||/\?$/.test(t.trim()))return 'thinking';
 if(/\b(important|must|serious|required|ensure)\b/.test(t))return 'serious';
 return 'neutral';
}
function cues(text,duration,pauses=[]){
 duration=Number.isFinite(duration)&&duration>0?duration:1;
 const parts=(String(text).match(/[^.!?]+[.!?]*|[.!?]+/g)||[String(text)]).filter(p=>p.trim());
 if(!parts.length)return [{at:0,mood:'neutral'}];
 const weights=parts.map(p=>Math.max(1,p.trim().length)),total=weights.reduce((a,b)=>a+b,0);let sum=0,lastAt=0;
 return parts.map((p,i)=>{const estimate=sum/total*duration;sum+=weights[i];let at=estimate;
 if(i){const candidates=pauses.filter(t=>Number.isFinite(t)&&t>lastAt+.12&&t<duration-.08&&Math.abs(t-estimate)<.65);if(candidates.length)at=candidates.reduce((a,b)=>Math.abs(b-estimate)<Math.abs(a-estimate)?b:a);at=Math.max(lastAt,Math.min(duration,at));}
 lastAt=at;return {at,mood:choose(p)};});
}
function audioPauses(buffer){
 if(!buffer||!buffer.sampleRate||!buffer.length)return [];
 const a=buffer.getChannelData(0),step=Math.max(1,Math.round(buffer.sampleRate*.02)),out=[];let start=-1;
 for(let i=0;i<a.length;i+=step){let sum=0,end=Math.min(i+step,a.length);for(let j=i;j<end;j++)sum+=a[j]*a[j];
 const rms=Math.sqrt(sum/(end-i)),t=i/buffer.sampleRate;
 if(rms<.012){if(start<0)start=t;}else if(start>=0){if(t-start>=.12&&start>.04)out.push((start+t)/2);start=-1;}
 }return out;
}
const vs='attribute vec2 a;varying vec2 uv;void main(){uv=vec2((a.x+1.)*.5,(1.-a.y)*.5);gl_Position=vec4(a,0.,1.);}';
const fs=[
'precision highp float;varying vec2 uv;uniform sampler2D image;',
'uniform float blink,brow,cheek,gaze,wide,amount,roll,yaw,pitch,breathe,asym;',
'float fall(vec2 p,vec2 c,vec2 s){vec2 v=(p-c)/s;return exp(-dot(v,v)*2.);}',
'vec2 eye(vec2 p,vec2 c){vec2 d=p-c;float w=fall(p,c,vec2(.071,.032));float iris=fall(p,c,vec2(.026,.024));float closure=clamp(blink,0.,1.);return vec2(-gaze*.013*iris*(1.-closure),d.y*(closure*5.5-wide*.70)*w);}',
'void main(){vec2 p=uv;vec2 c=vec2(.505,.49);vec2 q=p-c;',
'float mask=fall(p,vec2(.505,.405),vec2(.42,.49));',
'float theta=roll*.043*amount*mask;float cs=cos(theta),sn=sin(theta);',
'p=c+mat2(cs,-sn,sn,cs)*q;',
'p+=vec2(yaw*.026*(1.-.55*abs(q.x)),pitch*.019)*amount*mask;',
'p.y+=breathe*.006*amount*fall(p,vec2(.51,.87),vec2(.45,.22));',
'vec2 l=vec2(.391,.387),r=vec2(.625,.387);vec2 d=eye(p,l)+eye(p,r);',
'd.y+=(brow+asym*.28)*.024*fall(p,vec2(.391,.331),vec2(.095,.034));',
'd.y+=(brow-asym*.28)*.024*fall(p,vec2(.625,.331),vec2(.095,.034));',
'd.y+=cheek*.021*(fall(p,vec2(.352,.502),vec2(.075,.057))+fall(p,vec2(.676,.502),vec2(.075,.057)));',
'gl_FragColor=texture2D(image,clamp(p+d*amount,0.,1.));}'
].join('\n');
let input,output,gl,texture,program,uniforms={},raf=0,analyser=null,sink=null,samples=null,clock=null,speechAt=0,segments=[],speaking=false,thinking=false,energy=0,last=0,blinkAt=0,gazeAt=0,targetLook=0,look=0,nodAt=-1,lastNod=0,enabled=true,reduce=false,slowFrames=0,frameInterval=40,externalRms=0,poseAt=0,pose=[0,0,0],targetPose=[0,0,0],quietSince=0,wasVoiced=false,lastLabel='',labelAt=0;
const keys=['blink','brow','cheek','gaze','wide','roll','yaw','pitch','breathe','asym'],v=Object.fromEntries(keys.map(k=>[k,0]));
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
function setup(){
 gl=output.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false,powerPreference:'low-power'});if(!gl)throw Error('WebGL unavailable');
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vs));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fs));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));gl.useProgram(program);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 texture=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,texture);for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
 for(const n of [...keys,'amount'])uniforms[n]=gl.getUniformLocation(program,n);
 output.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback('GPU context lost. Original DH_live lip sync remains active.');});
}
function fallback(msg){cancelAnimationFrame(raf);raf=0;enabled=false;output.hidden=true;input.hidden=false;$('expressionStatus').textContent=msg;$('expressionsEnabled').checked=false;$('expressionsEnabled').disabled=true;}
function mood(){if(thinking)return 'thinking';if(!speaking)return 'neutral';let s='neutral',elapsed=Math.max(0,(clock?.currentTime||0)-speechAt);for(const c of segments){if(c.at>elapsed)break;s=c.mood;}return s;}
function loop(now){
 raf=requestAnimationFrame(loop);if(!enabled||document.hidden||!input.width||!input.height||now-last<frameInterval)return;
 const renderStart=performance.now(),dt=clamp((now-last)/1000,.001,.12);last=now;
 try{
 const cap=window.matchMedia('(max-width: 720px)').matches?640:960,scale=Math.min(1,cap/Math.max(input.width,input.height)),w=Math.round(input.width*scale),h=Math.round(input.height*scale);
 if(output.width!==w||output.height!==h){output.width=w;output.height=h;gl.viewport(0,0,w,h);}
 let rms=speaking?externalRms:0;if(speaking&&analyser&&samples){analyser.getFloatTimeDomainData(samples);for(const s of samples)rms+=s*s;rms=clamp(Math.sqrt(rms/samples.length)*4.8);}
 energy=smooth(energy,rms,1-Math.exp(-dt*10));
 if(now>=gazeAt){targetLook=(Math.random()-.5)*(thinking?1.6:speaking?.65:1.05);gazeAt=now+1900+Math.random()*3000;}
 look=smooth(look,targetLook,1-Math.exp(-dt*3.6));
 const blink=0; // Disable artificial blinking; preserve all other expressions.
 const selected=$('emotion').value,kind=selected==='auto'?mood():selected,[b,c,e,a,n]=profiles[kind]||profiles.neutral;
 if(rms<.07){if(!quietSince)quietSince=now;if(now-quietSince>180)wasVoiced=false;}else if(rms>.20){if(!wasVoiced&&speaking&&now-lastNod>3000&&!reduce){nodAt=now;lastNod=now;}wasVoiced=true;quietSince=0;}
 if(now>=poseAt){targetPose=[(Math.random()-.5)*.6,(Math.random()-.5)*.45,(Math.random()-.5)*.27];poseAt=now+3000+Math.random()*3500;}for(let i=0;i<3;i++)pose[i]=smooth(pose[i],targetPose[i],1-Math.exp(-dt*1.1));
 const phase=(now-nodAt)/700,nod=nodAt>=0&&phase>=0&&phase<1?Math.sin(phase*Math.PI)*(.35+energy*.45+n*.2):0;
 const head=$('headEnabled').checked&&!reduce,breath=$('breathingEnabled').checked&&!reduce,t=now/1000,live=speaking||thinking?1:.68;
 const d={blink,brow:clamp(b*live+energy*.19,-.4,.95),cheek:clamp(c*live+energy*.11,-.3,.92),gaze:reduce?0:look,wide:clamp(e*live+energy*.1,-.45,.7),roll:head?clamp(pose[0]+look*.18+a*.25,-.65,.65):0,yaw:head?clamp(pose[1]+look*.36,-.55,.55):0,pitch:head?clamp(pose[2]+nod*.65,-.35,.85):0,breathe:breath?Math.sin(t*1.42)*.65:0,asym:a*live};
 for(const k of keys)v[k]=k==='blink'?d[k]:smooth(v[k],d[k],1-Math.exp(-dt*(k==='gaze'?5:7)));
 gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,input);
 for(const k of keys)gl.uniform1f(uniforms[k],v[k]);gl.uniform1f(uniforms.amount,Number($('expressionStrength').value)/100);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 output.hidden=false;input.hidden=true;
 const label=kind[0].toUpperCase()+kind.slice(1),state=thinking?'Thinking':speaking?'Speaking':'Idle';
 const nextLabel=state+' · '+label+' · '+Math.round(1000/frameInterval)+' FPS target';if(nextLabel!==lastLabel&&now-labelAt>180){$('expressionStatus').textContent=nextLabel;lastLabel=nextLabel;labelAt=now;}
 if(performance.now()-renderStart>25){if(++slowFrames>=8){frameInterval=65;slowFrames=0;}}else slowFrames=Math.max(0,slowFrames-1);
 }catch(e){fallback('Expression rendering failed; original lip sync remains active.');}
}
function attach(canvas,model){
 input=canvas;output=$('expressionCanvas');
 if(model.uid!=='matesx_85d3186a-65b0-4fd3-8446-3a753e297d09'){fallback('Load the approved Real Face V2 ZIP for calibrated expressions.');return false;}
 try{reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;if(reduce){$('headEnabled').checked=false;$('breathingEnabled').checked=false;}
 setup();$('expressionsEnabled').disabled=false;$('expressionStatus').textContent='Full-face motion ready';
 $('expressionsEnabled').addEventListener('change',()=>{enabled=$('expressionsEnabled').checked;if(!enabled){output.hidden=true;input.hidden=false;$('expressionStatus').textContent='DH_live lip sync only';}else last=0;});
 raf=requestAnimationFrame(loop);return true;}catch(e){fallback('GPU unavailable; original DH_live lip sync only.');return false;}
}
function stop(){speaking=false;thinking=false;segments=[];quietSince=0;wasVoiced=false;externalRms=0;if(analyser)try{analyser.disconnect();}catch{}if(sink)try{sink.disconnect();}catch{}analyser=null;sink=null;samples=null;clock=null;}
function speak(text,node,ctx){stop();speaking=true;clock=ctx;speechAt=ctx.currentTime;segments=cues(text,node.buffer?.duration||1,audioPauses(node.buffer));analyser=ctx.createAnalyser();analyser.fftSize=256;samples=new Float32Array(256);sink=ctx.createGain();sink.gain.value=0;node.connect(analyser);analyser.connect(sink);sink.connect(ctx.destination);}
function externalSpeech(text,duration){stop();speaking=true;clock={get currentTime(){return performance.now()/1000;}};speechAt=clock.currentTime;segments=cues(text,duration);}
function externalEnergy(value){externalRms=clamp(Number(value)||0);}
function setThinking(){stop();thinking=true;}
function dispose(){stop();cancelAnimationFrame(raf);raf=0;}
return{attach,speak,stop,setThinking,dispose,choose,cues,audioPauses,externalSpeech,externalEnergy};
})();