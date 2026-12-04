'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../assets/dhlive-preview/sb-face-expressions.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../assets/dhlive-preview/index.html'),'utf8');
const scope={window:{}};vm.runInNewContext(code,scope);const a=scope.window.LinaExpressions;
for(const [input,expected] of [['I am happy','happy'],['Sorry about your loss','sad'],['Wow!','surprised'],['Maybe?','thinking'],['This is important','serious'],['Congratulations!','excited'],['That is funny','laughing'],['Be careful','concerned']])assert.equal(a.choose(input),expected);
const schedule=a.cues('I am happy! Sorry about that. Maybe?',9);
assert.equal(schedule.length,3);assert.equal(schedule[0].at,0);assert.equal(schedule[1].mood,'sad');assert.equal(schedule[2].mood,'thinking');assert(schedule[2].at<9&&schedule[2].at>schedule[1].at);
for(const id of ['headEnabled','breathingEnabled','emotion','expressionCanvas','expressionStrength','expressionStatus','expressionsEnabled'])assert(html.includes('id="'+id+'"'));
console.log('SB_LINA_V3_LOGIC_OK: mood selection, approximate sentence timing, required controls');

const wave=new Float32Array(16000*4);wave.fill(.09);wave.fill(0,16000*1.8,16000*2.2);
const pauses=a.audioPauses({length:wave.length,sampleRate:16000,getChannelData:()=>wave});
assert.equal(pauses.length,1);assert(Math.abs(pauses[0]-2)<.03);
const aligned=a.cues('Happy now! Sorry now.',4,pauses);assert.equal(aligned.length,2);assert(Math.abs(aligned[1].at-2)<.03);
assert.equal(a.cues('',0)[0].mood,'neutral');
assert.equal(a.cues('Hello.',NaN)[0].at,0);
console.log('SB_LINA_V4_OK: actual PCM pause detection, aligned mood cues and empty-input safety');

async function adapterTest(){
 const elements=new Map(),element=id=>{if(!elements.has(id))elements.set(id,{checked:true,value:'',disabled:false,textContent:'',addEventListener(){},append(){},replaceChildren(){}});return elements.get(id);};
 let requests=0,plays=0;const buffer={duration:.1,length:1600,sampleRate:16000,getChannelData:()=>new Float32Array(1600)};
 const node=()=>({connect(){},disconnect(){},stop(){},start(){plays++;queueMicrotask(()=>this.onended?.());}});
 const ctx={destination:{},resume:async()=>{},createBuffer:()=>buffer,decodeAudioData:async()=>buffer,createBufferSource:node};
 const scope={window:{addEventListener(){},LinaExpressions:{stop(){},setThinking(){},speak(){}}},document:{getElementById:element,createElement:()=>({}),addEventListener(){}},AbortController,setTimeout,clearTimeout,queueMicrotask,Module:{_malloc:()=>1,_free(){},_setAudioBuffer(){},HEAPU8:new Uint8Array(10000)},OfflineAudioContext:class{constructor(){this.destination={};}createBufferSource(){return {connect(){},start(){}};}async startRendering(){return buffer;}},fetch:async(url,opts)=>{if(url==='/timeout')return new Promise((resolve,reject)=>{if(opts.signal.aborted)reject(Error('aborted'));else opts.signal.addEventListener('abort',()=>reject(Error('aborted')),{once:true});});requests++;return {ok:true,headers:{get:()=> 'kokoro'},arrayBuffer:async()=>new ArrayBuffer(32)};}};
 let src=fs.readFileSync(path.join(__dirname,'../assets/dhlive-preview/sb-dh-adapter.js'),'utf8');
 const anchor='buttons();\n})();';assert(src.includes(anchor));src=src.replace(anchor,'buttons();window.test={activate(c){active=true;ctx=c;},run,replay,request};\n})();');
 vm.runInNewContext(src,scope);const t=scope.window.test;t.activate(ctx);
 await t.run(true);await t.replay();assert.equal(requests,1);assert.equal(plays,2);
 await assert.rejects(t.request('/timeout',{},new AbortController().signal,5,async r=>r),/timed out/);
 for(const id of ['replay','clearChat'])assert(html.includes('id="'+id+'"'));
 console.log('SB_LINA_V5_OK: cached replay avoids duplicate synthesis; request timeout tested');
}
adapterTest().catch(e=>{console.error(e);process.exitCode=1;});
