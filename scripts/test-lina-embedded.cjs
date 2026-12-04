'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),chromium=require('@sparticuz/chromium'),{chromium:pw}=require('playwright-core');
const root=path.resolve(__dirname,'../public');
async function poll(fn,ms=35000){const until=Date.now()+ms;do{if(await fn())return;await new Promise(r=>setTimeout(r,250));}while(Date.now()<until);if(!await fn())throw Error('Timed out waiting for browser condition');}
const framePolicy="default-src 'none';script-src 'self' 'wasm-unsafe-eval';style-src 'unsafe-inline';img-src 'self' data: blob:;media-src 'self' blob:;connect-src 'self' blob:;font-src 'self' data:;worker-src 'self' blob:;object-src 'none';base-uri 'none';frame-ancestors 'self';form-action 'self'";
const mainPolicy="object-src 'none';base-uri 'self';script-src 'self' https://cdn.jsdelivr.net;require-trusted-types-for 'script';trusted-types dompurify sb-html sb-script sb-pwa sb-kokoro-worker;worker-src 'self'";
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.mjs':'application/javascript','.wasm':'application/wasm','.zip':'application/zip','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.json':'application/json'};
async function main(){
 const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost'),file=path.join(root,u.pathname);if(!file.startsWith(root+path.sep))throw Error('path');const bytes=await fs.readFile(file);const headers={'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Embedder-Policy':'credentialless','Cache-Control':'no-store'};if(u.pathname==='/ai-assistant.html')headers['Content-Security-Policy']=mainPolicy;else if(u.pathname.endsWith('/avatar.html'))headers['Content-Security-Policy']=framePolicy;res.writeHead(200,headers);res.end(bytes);}catch{res.writeHead(404);res.end('missing');}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
 const exe=await chromium.executablePath(),libs='/tmp/sb-chrome-libs',directories=[libs];async function walk(dir){for(const d of await fs.readdir(dir,{withFileTypes:true}).catch(()=>[]))if(d.isDirectory()){const p=path.join(dir,d.name);directories.push(p);await walk(p);}}await walk(libs);
 browser=await pw.launch({executablePath:exe,env:{...process.env,LD_LIBRARY_PATH:[...directories,process.env.LD_LIBRARY_PATH||''].join(':')},args:chromium.args.filter(a=>a!=='--disable-web-security'),headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:900}});page.on('pageerror',e=>console.log('SB_LINA_EMBED_PAGE',e.message.slice(0,250)));
 await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/ai-assistant.html',{waitUntil:'domcontentloaded'});
 assert(new URL(page.url()).pathname==='/ai-assistant.html');
 await page.locator('#question').waitFor({state:'visible'});assert(await page.locator('#lina-cinema-open').count());assert(await page.locator('#create-image').count());
 await page.evaluate(()=>{const el=document.getElementById('lina-power-save');if(el.checked)el.click();const human=document.querySelector('[data-one-mode="human"]');if(document.body.dataset.oneMode==='lite')human.click();});
 assert.equal(await page.locator('iframe.sb-lina-live-frame').count(),0);
 await page.locator('#lina-avatar-opt-in').evaluate(button=>button.click());
 await page.locator('iframe.sb-lina-live-frame').waitFor({state:'attached',timeout:15000});
 const frame=page.frameLocator('iframe.sb-lina-live-frame');await frame.locator('#status').waitFor({state:'attached',timeout:15000});
 try{await poll(()=>page.evaluate(()=>document.querySelector('.one-persona[data-persona="lina"]')?.classList.contains('sb-live-avatar-ready')&&document.querySelector('iframe.sb-lina-live-frame')?.contentWindow?.SBLinaEmbedded?.isReady()),45000);}catch(e){const debug=await page.evaluate(()=>{const f=document.querySelector('iframe.sb-lina-live-frame'),host=document.querySelector('.one-persona[data-persona="lina"]');return {mode:document.body.dataset.oneMode,hidden:document.hidden,saver:document.getElementById('lina-power-save').checked,hostClass:host?.className,frameReady:f?.contentWindow?.SBLinaEmbedded?.isReady(),frameDataset:f?.contentDocument?.documentElement?.dataset.linaReady,frameStatus:f?.contentDocument?.getElementById('expressionStatus')?.textContent};});throw Error('Avatar did not initialize: '+await frame.locator('#status').textContent()+' '+JSON.stringify(debug));}
 assert(new URL(page.url()).pathname==='/ai-assistant.html');
 await page.evaluate(()=>{const audio=new EventTarget();Object.assign(audio,{paused:false,ended:false,currentTime:0,playbackRate:1});const pcm=new Int16Array(24000);for(let i=0;i<pcm.length;i++)pcm[i]=Math.round(Math.sin(i/24)*2000);window.SBLinaMotion.start(audio,pcm,'Hello.');window.SBLinaMotion.energy(.4);});
 await poll(()=>page.evaluate(()=>{const f=document.querySelector('iframe.sb-lina-live-frame');return /Speaking/.test(f.contentDocument.getElementById('expressionStatus').textContent);}),15000);
 await page.evaluate(()=>window.SBLinaMotion.stop());
 await page.locator('#lina-power-save').check();await poll(()=>page.evaluate(()=>!document.querySelector('.one-persona[data-persona="lina"]').classList.contains('sb-live-avatar-ready')),10000);
 console.log('SB_LINA_EMBED_OK: original interface preserved, hosted avatar initialized, silent PCM bridge and battery saver tested');
 }finally{if(browser)await browser.close();server.close();}
}
main().catch(e=>{console.error('SB_LINA_EMBED_FAILED',e);process.exitCode=1;});
