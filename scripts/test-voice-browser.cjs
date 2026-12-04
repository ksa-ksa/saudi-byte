const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),chromium=require('@sparticuz/chromium'),{chromium:pw}=require('playwright-core');
const root=path.resolve(__dirname,'..','public');
const policy="object-src 'none'; base-uri 'self'; script-src 'self'; require-trusted-types-for 'script'; trusted-types sb-kokoro-worker; worker-src 'self'";
const workerPolicy="default-src 'none'; script-src 'self' 'wasm-unsafe-eval' blob:; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'";
const types={'.html':'text/html','.css':'text/css','.png':'image/png','.webp':'image/webp','.mjs':'application/javascript','.js':'application/javascript','.wasm':'application/wasm','.json':'application/json','.onnx':'application/octet-stream','.bin':'application/octet-stream'};
async function main(){
const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost');if(url.pathname==='/__lina_expression_test'){res.writeHead(200,{'Content-Type':'text/html','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'"});res.end('<!doctype html><html><body><canvas id="source" width="960" height="960"></canvas><canvas id="expressionCanvas" hidden></canvas><input id="expressionsEnabled" type="checkbox" checked disabled><input id="headEnabled" type="checkbox" checked><input id="breathingEnabled" type="checkbox" checked><input id="expressionStrength" type="range" min="0" max="100" value="85"><select id="emotion"><option value="auto">Auto</option><option value="happy">Happy</option><option value="sad">Sad</option></select><div id="expressionStatus"></div><script src="/assets/dhlive-preview/sb-face-expressions.js"></script></body></html>');return;}if(url.pathname==='/'){res.writeHead(200,{'Content-Type':'text/html','Content-Security-Policy':policy,'Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'credentialless'});res.end('<!doctype html><html><body>Voice engine smoke test</body></html>');return;}const file=path.join(root,url.pathname);if(!file.startsWith(root+path.sep))throw Error('path');const b=await fs.readFile(file);res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cross-Origin-Opener-Policy':'same-origin','Content-Security-Policy':url.pathname==='/ai-assistant.html'?policy.replace('trusted-types sb-kokoro-worker','trusted-types dompurify sb-html sb-script sb-pwa sb-kokoro-worker'):url.pathname.includes('/nabra/')? "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; worker-src 'self'; object-src 'none'":workerPolicy,'Cache-Control':'no-cache','Cross-Origin-Embedder-Policy':'credentialless'});res.end(b);}catch(e){res.writeHead(404);res.end('missing');}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{const cp=require('node:child_process'),bin=path.dirname(require.resolve('@sparticuz/chromium/package.json'))+'/bin';const exe=await chromium.executablePath();const libs='/tmp/sb-chrome-libs';await fs.mkdir(libs,{recursive:true});for(const name of await fs.readdir(bin)){if(/^al(2|2023)\.tar\.br$/.test(name)){const archive=path.join(libs,name.replace(/\.br$/,''));await fs.writeFile(archive,require('node:zlib').brotliDecompressSync(await fs.readFile(path.join(bin,name))));cp.execFileSync('tar',['-xf',archive,'-C',libs]);}}const directories=[libs];async function walk(dir){for(const d of await fs.readdir(dir,{withFileTypes:true}))if(d.isDirectory()){const p=path.join(dir,d.name);directories.push(p);await walk(p);}}await walk(libs);const env={...process.env,LD_LIBRARY_PATH:[...directories,process.env.LD_LIBRARY_PATH||''].join(':')};console.log('CHROMIUM_LDD',cp.execFileSync('ldd',[exe],{env,encoding:'utf8'}).split('\n').filter(x=>x.includes('not found')).join(';'));browser=await pw.launch({executablePath:exe,env,args:chromium.args.filter(a=>a!=='--disable-web-security'),headless:true});const page=await browser.newPage();
page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log('VOICE_BROWSER',m.text().slice(0,350));});page.on('pageerror',e=>console.log('VOICE_PAGE_ERROR',e.message));page.on('requestfailed',r=>console.log('VOICE_REQUEST_FAILED',r.url().slice(0,160),r.failure()?.errorText));page.on('response',r=>{if(r.status()>=400)console.log('VOICE_HTTP_ERROR',r.status(),r.url().slice(0,180));});
await page.goto('http://127.0.0.1:'+server.address().port+'/');
const report=await page.evaluate(async()=>{function worker(path,name){const policy=trustedTypes.createPolicy(name,{createScriptURL:x=>x});return new Worker(policy.createScriptURL(path),{type:'module'});}function synth(w,msg){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('voice timeout '+msg.id)),150000);w.onerror=e=>{clearTimeout(timer);reject(Error('worker '+(e.message||'startup error')));};w.onmessage=async({data:m})=>{if(m.id!==msg.id)return;if(m.type==='error'){clearTimeout(timer);reject(Error(m.reason||'engine failed'));}if(m.type==='audio'){clearTimeout(timer);const a=new DataView(await m.blob.arrayBuffer());let energy=0;for(let i=44;i<a.byteLength;i+=2)energy+=Math.abs(a.getInt16(i,true));if(a.byteLength<20000||a.getUint32(24,true)!==24000||energy===0)reject(Error('invalid wav'));else resolve((a.byteLength-44)/48000);}};w.postMessage(msg);});}
const k=worker('/assets/kokoro-v1/worker.mjs?v=6','sb-kokoro-worker');let heart,emma,enColdMs,enWarmMs,firstPhraseMs,backend,threads,prewarmMs;try{let start=performance.now();const ready=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('warmup timeout')),150000);k.onerror=e=>{clearTimeout(timer);reject(Error(e.message||'worker startup'));};k.onmessage=({data:m})=>{if(m.id!==30)return;if(m.type==='ready'||m.type==='error'){clearTimeout(timer);m.type==='ready'?resolve(m):reject(Error(m.reason||'warmup'));}};k.postMessage({id:30,type:'warmup',voice:'af_heart'});});prewarmMs=Math.round(performance.now()-start);backend=ready.backend;threads=ready.threads;start=performance.now();await synth(k,{id:31,text:'Hello! How can I help?',voice:'af_heart',rate:1});firstPhraseMs=Math.round(performance.now()-start);start=performance.now();heart=await synth(k,{id:3,text:'Hello, welcome to Saudi Byte. How can I help you today?',voice:'af_heart',rate:1});enColdMs=Math.round(performance.now()-start);start=performance.now();emma=await synth(k,{id:4,text:'Hello, welcome to Saudi Byte.',voice:'bf_emma',rate:1});enWarmMs=Math.round(performance.now()-start);}finally{k.terminate();}
return {heart,emma,enColdMs,enWarmMs,firstPhraseMs,prewarmMs,backend,threads,isolated:crossOriginIsolated,browserTested:true};});

// Exercise the real assistant UI with a stubbed text response, never call a billable API.
console.log('SB_ENGINE_BENCHMARK',JSON.stringify(report));const ui=await browser.newPage();await ui.addInitScript(()=>{localStorage.setItem('sb-lina-desktop-language','en');localStorage.setItem('sb-lite-voice-prefs-v1',JSON.stringify({language:'en',dialect:'ar-SA',selected:{ar:'nabra',en:'kokoro:af_heart'},rates:{ar:.85,en:1},autoByLang:{ar:false,en:true},voice:true}));window.__voicePlay=[];window.__voiceDurations=[];window.__voiceEnds=0;const A=window.Audio;window.Audio=function(...args){const a=new A(...args);a.addEventListener('playing',()=>{window.__voicePlay.push(performance.now());window.__voiceDurations.push(a.duration);});a.addEventListener('ended',()=>window.__voiceEnds++);return a;};window.Audio.prototype=A.prototype;});
let capturedNickname=null,uiReply='Hello! How can I help?';await ui.route('**/api/sb-ai-beta',route=>{capturedNickname=route.request().postDataJSON().nickname;return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({answer:uiReply,sources:[],media:[]})});});
const cloudWav=Buffer.alloc(44+24000*2);
cloudWav.write('RIFF');cloudWav.writeUInt32LE(cloudWav.length-8,4);cloudWav.write('WAVEfmt ',8);
cloudWav.writeUInt32LE(16,16);cloudWav.writeUInt16LE(1,20);cloudWav.writeUInt16LE(1,22);
cloudWav.writeUInt32LE(24000,24);cloudWav.writeUInt32LE(48000,28);cloudWav.writeUInt16LE(2,32);
cloudWav.writeUInt16LE(16,34);cloudWav.write('data',36);cloudWav.writeUInt32LE(cloudWav.length-44,40);
for(let i=44;i<cloudWav.length;i+=2)cloudWav.writeInt16LE(Math.round(7500*Math.sin(i/35)),i);
const cloudRequests=[];
let holdCloud,lastCloud;
await ui.route('**/api/sb-ai-voice',async route=>{
  cloudRequests.push(route.request().postDataJSON());
  if(holdCloud){const wait=holdCloud;holdCloud=null;await wait;}
  await route.fulfill({contentType:'audio/wav',headers:{'X-SB-Voice-Provider':'test'},body:cloudWav});
  lastCloud=Date.now();
});
ui.on('pageerror',e=>console.log('VOICE_UI_ERROR',e.message));
await ui.goto('http://127.0.0.1:'+server.address().port+'/ai-assistant.html');
console.log('LINA_IMAGE_DIAGNOSTICS',JSON.stringify(await ui.evaluate(()=>[...document.querySelectorAll('.one-persona img')].map(i=>({complete:i.complete,width:i.naturalWidth,height:i.naturalHeight,type:i.currentSrc.slice(0,30)})))));await poll(()=>ui.evaluate(()=>{const imgs=[...document.querySelectorAll('.one-persona img')];return imgs.length===1&&imgs.every(i=>i.complete&&i.naturalWidth===256&&i.naturalHeight===256);}),15000);report.referencePortraitsTested=true;
const originalViewport=ui.viewportSize();
for(const size of [{width:1440,height:900},{width:390,height:844}]){
 await ui.setViewportSize(size);
 await poll(()=>ui.evaluate(()=>{const q=document.getElementById('question'),f=document.getElementById('form'),send=document.getElementById('send');const a=q.getBoundingClientRect(),b=f.getBoundingClientRect(),c=send.getBoundingClientRect();return a.width>=Math.max(120,b.width-120)&&a.height>=44&&c.left>=a.right-1&&a.left>=b.left-1&&c.right<=b.right+1;}),5000);
}
if(originalViewport)await ui.setViewportSize(originalViewport);
report.composerResponsiveTested=true;

if(await ui.locator('.one-persona.lina-motion-ready').count())throw Error('Portrait initialized before interaction');
await ui.locator('.one-persona .lina-face-wrap').scrollIntoViewIfNeeded();
await ui.locator('.one-persona').evaluate(el=>el.dispatchEvent(new Event('pointerdown')));
await poll(()=>ui.evaluate(()=>document.querySelector('.one-persona')?.classList.contains('lina-motion-ready')&&!document.getElementById('lina-face').hidden),15000);
await ui.locator('#lina-power-save').check();
await poll(()=>ui.evaluate(()=>document.body.classList.contains('lina-motion-disabled')&&!document.querySelector('.one-persona').classList.contains('lina-motion-running')),3000);
await ui.locator('#lina-power-save').uncheck();
await ui.locator('[data-one-mode="lite"]').click();
await poll(()=>ui.evaluate(()=>document.body.classList.contains('lina-motion-disabled')),3000);
await ui.locator('[data-one-mode="human"]').click();
 // The avatar intentionally pauses off-screen; keep it visible for the motion assertion.
 await ui.locator('.one-persona').scrollIntoViewIfNeeded();
 try{await poll(()=>ui.evaluate(()=>!document.body.classList.contains('lina-motion-disabled')&&document.querySelector('.one-persona').classList.contains('lina-motion-running')),15000);}catch(e){console.log('LINA_MOTION_DIAGNOSTICS',await ui.evaluate(()=>{const h=document.querySelector('.one-persona'),r=h.getBoundingClientRect();return {mode:document.body.dataset.oneMode,hidden:document.hidden,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,checked:document.getElementById('lina-power-save').checked,classes:h.className,body:document.body.className,rect:{top:r.top,bottom:r.bottom},height:innerHeight};}));throw e;}
report.humanAvatarTested=true;
await ui.locator('#lina-cinema-open').click();
await poll(()=>ui.evaluate(()=>!document.getElementById('lina-cinema').hidden&&document.querySelector('#lina-cinema-stage #lina-face')&&document.querySelectorAll('#lina-face').length===1&&document.getElementById('continuous').getAttribute('aria-pressed')==='false'),5000);
await ui.locator('#lina-cinema-mic').click();
await poll(()=>ui.evaluate(()=>document.getElementById('lite-privacy-dialog').open&&!document.getElementById('cloud').checked),5000);
await ui.locator('#lite-privacy-close').click();
await ui.evaluate(()=>{window.__micRequests=0;window.__originalGetUserMedia=navigator.mediaDevices.getUserMedia;Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async()=>{window.__micRequests++;throw new DOMException('Test permission denial','NotAllowedError');}});});
await ui.locator('#lina-cinema-mic').click();
await ui.locator('#lite-consent-agree').click();
await poll(()=>ui.evaluate(()=>window.__micRequests===1&&document.getElementById('lina-cinema-status').textContent.includes('Microphone access is blocked')),5000);
await ui.locator('#lina-cinema-mic').click();
await poll(()=>ui.evaluate(()=>window.__micRequests===2),5000);
await ui.locator('#lina-cinema-privacy').click();
await ui.locator('#lite-consent-revoke').click();
await ui.evaluate(()=>{Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:window.__originalGetUserMedia});});
report.cinemaMicPermissionTested=true;
await ui.evaluate(()=>window.dispatchEvent(new CustomEvent('sb-companion-reply',{detail:{text:'Cinema test caption'}})));
await poll(()=>ui.evaluate(()=>!document.getElementById('lina-cinema-caption').hidden&&document.getElementById('lina-cinema-caption').textContent==='Cinema test caption'),3000);
await ui.locator('#lina-cinema-cc').click();
await poll(()=>ui.evaluate(()=>document.getElementById('lina-cinema-caption').hidden),3000);
await ui.locator('#lina-cinema-exit').click();
await poll(()=>ui.evaluate(()=>document.getElementById('lina-cinema').hidden&&!!document.querySelector('.lite-shell #lina-face')&&!document.querySelector('.lite-shell').inert&&document.getElementById('continuous').getAttribute('aria-pressed')==='false'),5000);
report.cinemaModeTested=true;


async function poll(fn,ms){const until=Date.now()+ms;while(Date.now()<until){if(await fn())return;await new Promise(r=>setTimeout(r,100));}throw Error('UI condition timed out');}
await poll(()=>ui.evaluate(()=>document.documentElement.lang==='en'&&document.getElementById('voice').checked),20000);
await ui.evaluate(()=>document.getElementById('lite-privacy-menu').click());await ui.locator('#lite-consent-agree').click();await ui.evaluate(()=>document.getElementById('desktop-nickname').click());await ui.locator('#lina-nickname').fill('Sky');await ui.locator('#lina-nickname-form button[type=submit]').click();await poll(()=>ui.evaluate(()=>document.querySelector('#chat')?.textContent.includes('Nice to meet you, Sky!')),10000);await ui.locator('#question').fill('Hello');await ui.locator('#send').click();
await poll(()=>ui.evaluate(()=>document.querySelector('#chat')?.textContent.includes('Hello! How can I help?')),20000);
const displayed=await ui.evaluate(()=>performance.now());await poll(()=>ui.evaluate(()=>window.__voicePlay.length>0),150000);report.uiAutoPlayMs=Math.max(0,Math.round(await ui.evaluate(()=>window.__voicePlay[0])-displayed));report.uiAutoPlayed=true;if(!await ui.evaluate(()=>!!document.querySelector('.message.assistant .reply-player button')&&!!document.querySelector('.message.assistant .reply-bars i')))throw Error('Missing reply audio player');report.replyPlayerTested=true;if(capturedNickname!=='Sky')throw Error('Nickname not forwarded');report.nicknameTested=true;report.uiIsolated=await ui.evaluate(()=>crossOriginIsolated);
await ui.locator('#stop').click();if(!await ui.evaluate(()=>document.getElementById('voice-choice').value==='kokoro:af_heart'&&document.getElementById('voice-choice').options.length===1&&document.getElementById('lina-name').textContent==='Lina'&&document.querySelectorAll('.one-persona').length===1))throw Error('Lina-only profile or heading mismatch');report.englishOnly=await ui.evaluate(()=>document.documentElement.lang==='en'&&document.getElementById('language').value==='en'&&!document.getElementById('heart-gpu')&&!document.getElementById('nabra-trial'));if(!report.englishOnly)throw Error('English-only UI expected');
// A long reply can be synthesized in parallel but must play on one audio element.
uiReply='Keep the cooling vents clear and monitor temperature during games. '.repeat(22).trim();

await ui.evaluate(()=>{window.__voicePlay=[];window.__voiceDurations=[];window.__voiceEnds=0;});
cloudRequests.length=0;
let releaseCloud;
holdCloud=new Promise(resolve=>{releaseCloud=resolve;});
await ui.locator('#question').fill('Give me a useful tip');
await ui.locator('#send').click();
try{
 await poll(()=>Promise.resolve(cloudRequests.length===2),10000);
 if(cloudRequests.map(x=>x.text).join(' ')!==uiReply||cloudRequests.some(x=>x.voice!=='Aoede'||x.engine!=='kokoro'))throw Error('Cloud speech did not request the complete reply with one persona');
 if(await ui.evaluate(()=>window.__voicePlay.length))throw Error('Playback began before all audio was prepared');
}finally{releaseCloud();}
await poll(()=>ui.evaluate(()=>document.body.dataset.speakingPersona==='lina'&&Number(document.body.style.getPropertyValue('--speech-level'))>0.025),15000);
await poll(()=>ui.evaluate(()=>window.__voiceEnds===1&&!document.getElementById('status').classList.contains('status-active')),15000);
const playback=await ui.evaluate(()=>window.__voiceDurations);
if(!lastCloud||playback.length!==1||Math.abs(playback[0]-2)>.05)throw Error('Cloud reply did not play as one complete track');
report.wholeCloudReplyTested=true;
report.wholeCloudReplySeconds=playback[0];

await ui.locator('#stop').click();
const funIntent=await ui.evaluate(()=>[linaFunIntent('Sing for me'),linaFunIntent('Can you laugh with me?'),linaFunIntent('غني'),linaFunIntent('Explain singing techniques'),linaFunIntent('Draw a singing anime woman')]);if(JSON.stringify(funIntent)!==JSON.stringify(['sing','laugh','sing',null,null]))throw Error('Fun intent mismatch '+JSON.stringify(funIntent));
await ui.evaluate(()=>{window.__voicePlay=[];window.__voiceDurations=[];window.__voiceEnds=0;});await ui.locator('#question').fill('Sing for me');await ui.locator('#send').click();await poll(()=>ui.evaluate(()=>window.__voicePlay.length===1),90000);await poll(()=>ui.evaluate(()=>window.__voiceEnds===1),30000);const tuneDuration=await ui.evaluate(()=>window.__voiceDurations[0]);if(!Number.isFinite(tuneDuration)||tuneDuration<2)throw Error('Tune too short');report.localTuneTested=true;report.localTuneSeconds=tuneDuration;
await ui.evaluate(()=>{window.__voicePlay=[];window.__voiceDurations=[];window.__voiceEnds=0;});await ui.locator('#question').fill('Laugh with me');await ui.locator('#send').click();await poll(()=>ui.evaluate(()=>window.__voicePlay.length===1),90000);await poll(()=>ui.evaluate(()=>window.__voiceEnds===1),30000);report.localLaughTested=true;await ui.locator('#stop').click();

// Reuse the page: single-process headless Chromium can exit when an isolated context is closed.
// Inject a failed initial CPU worker; ensure a new single-thread worker recovers without cloud TTS.
const retry=ui;
await retry.addInitScript(()=>{localStorage.setItem('sb-lina-desktop-language','en');localStorage.setItem('sb-lite-voice-prefs-v1',JSON.stringify({language:'en',dialect:'ar-SA',selected:{ar:'nabra',en:'kokoro:af_heart'},rates:{ar:.85,en:1},autoByLang:{ar:false,en:true},voice:true}));window.__voicePlay=[];window.__workers=[];const A=window.Audio;window.Audio=function(...args){const a=new A(...args);a.addEventListener('playing',()=>window.__voicePlay.push(performance.now()));return a;};window.Audio.prototype=A.prototype;const W=window.Worker;let failed=false;window.Worker=function(url,options){const s=String(url);window.__workers.push(s);if(s.includes('/assets/kokoro-v1/worker.mjs')&&!s.includes('single=1')&&!failed){failed=true;return {onmessage:null,onerror:null,postMessage(m){if(m.type!=='cancel')setTimeout(()=>this.onmessage?.({data:{id:m.id,type:'error',reason:'test simulated worker failure'}}),100);},terminate(){}};}return new W(url,options);};window.Worker.prototype=W.prototype;});
await retry.route('**/api/sb-ai-beta',route=>route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({answer:'Hello! How can I help?',sources:[],media:[]})}));
await retry.goto('http://127.0.0.1:'+server.address().port+'/ai-assistant.html');await poll(()=>retry.evaluate(()=>document.documentElement.lang==='en'),20000);if(!await retry.locator('#cloud').isChecked()){await retry.evaluate(()=>document.getElementById('lite-privacy-menu').click());await retry.locator('#lite-consent-agree').click();}if(!await retry.locator('#cloud').isChecked())throw Error('Cloud consent was not granted or restored');await retry.evaluate(()=>document.getElementById('desktop-nickname').click());await retry.locator('#lina-nickname-form button[type=button]').click();await retry.locator('#question').fill('Laugh with me');await retry.locator('#send').click();await poll(()=>retry.evaluate(()=>window.__voicePlay.length>0&&window.__workers.some(x=>x.includes('single=1'))),90000);report.cpuRecoveryTested=true;
await retry.locator('#stop').click();
// Simulate a worker that never sends its audio or readiness response. Advance only the
// voice preparation deadlines in this test, leaving actual browser playback timers intact.
const timeoutResult=await retry.evaluate(async()=>{resetKokoro();clearVoiceCache();kokoroSingle=false;const originalWorker=window.Worker,originalTimer=window.setTimeout;let workers=0,terminated=0;try{window.Worker=function(){workers++;return {onmessage:null,onerror:null,postMessage(){},terminate(){terminated++;}};};window.setTimeout=(fn,ms,...args)=>originalTimer(fn,ms>=18000?120:ms,...args);await playLinaFun('laugh');return {workers,terminated,status:document.getElementById('status').textContent,active:speaking,pending:!!kokoroPending,warming:!!kokoroWarmJob};}finally{window.Worker=originalWorker;window.setTimeout=originalTimer;resetKokoro();kokoroSingle=false;}});
if(timeoutResult.active||timeoutResult.pending||timeoutResult.warming||timeoutResult.terminated<1||!timeoutResult.status.includes('local vocal effect is unavailable'))throw Error('Speech watchdog failed '+JSON.stringify(timeoutResult));
report.stallRecoveryTested=true;report.stallRecovery=timeoutResult;
// After a stalled worker, the next real request must still play.
await retry.evaluate(()=>{window.__voicePlay=[];});await retry.locator('#question').fill('Hello again');await retry.locator('#send').click();await poll(()=>retry.evaluate(()=>window.__voicePlay.length>0),90000);report.postStallPlaybackTested=true;
await retry.goto('http://127.0.0.1:'+server.address().port+'/__lina_expression_test');
const face=await retry.evaluate(()=>{const src=document.getElementById('source'),g=src.getContext('2d');g.fillStyle='#aa7959';g.fillRect(0,0,960,960);g.fillStyle='#202020';g.fillRect(310,350,100,35);g.fillRect(550,350,100,35);return {webgl:!!document.createElement('canvas').getContext('webgl'),attached:window.LinaExpressions.attach(src,{uid:'matesx_85d3186a-65b0-4fd3-8446-3a753e297d09'})};});
if(face.webgl){if(!face.attached)throw Error('Lina shader setup failed');await poll(()=>retry.evaluate(()=>!document.getElementById('expressionCanvas').hidden&&document.getElementById('source').hidden),5000);await retry.locator('#emotion').selectOption('happy');await poll(()=>retry.locator('#expressionStatus').textContent().then(x=>x.includes('Happy')),5000);await retry.locator('#expressionsEnabled').uncheck();await poll(()=>retry.evaluate(()=>document.getElementById('expressionCanvas').hidden&&!document.getElementById('source').hidden),5000);await retry.locator('#expressionsEnabled').check();await poll(()=>retry.evaluate(()=>!document.getElementById('expressionCanvas').hidden),5000);report.linaExpressionBrowserTested=true;}else{report.linaExpressionBrowserTested=false;report.linaExpressionReason='Headless WebGL unavailable';}
await retry.evaluate(()=>window.LinaExpressions.dispose());console.log('SB_LINA_V4_BROWSER',JSON.stringify(face));await retry.close();
console.log('SB_BROWSER_VOICE_OK',JSON.stringify(report));await fs.writeFile(path.join(root,'assets/kokoro-v1/browser-report.json'),JSON.stringify(report));
}finally{if(browser)await browser.close();server.close();}}
main().catch(e=>{console.error('SB_BROWSER_VOICE_FAILED',e);process.exitCode=1;});
