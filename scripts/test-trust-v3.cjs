'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),chromium=require('@sparticuz/chromium'),{chromium:pw}=require('playwright-core');
const root=path.resolve(__dirname,'../public'),types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
(async()=>{
const server=http.createServer(async(req,res)=>{try{let u=new URL(req.url,'http://localhost').pathname;if(u==='/')u='/index.html';const f=path.join(root,decodeURIComponent(u));if(!f.startsWith(root+path.sep))throw Error('path');res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});res.end(await fs.readFile(f));}catch{res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{const dirs=['/tmp/sb-chrome-libs'];async function walk(d){for(const x of await fs.readdir(d,{withFileTypes:true}).catch(()=>[]))if(x.isDirectory()){const p=path.join(d,x.name);dirs.push(p);await walk(p)}}await walk(dirs[0]);
browser=await pw.launch({executablePath:await chromium.executablePath(),env:{...process.env,LD_LIBRARY_PATH:dirs.join(':')},args:chromium.args.filter(a=>a!=='--disable-web-security'),headless:true});
const url='http://127.0.0.1:'+server.address().port+'/';const page=await browser.newPage();await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
const file='SAUDI-BYTE-PC-Care-Beta-Setup.exe',hash=require('node:crypto').createHash('sha256').update(await fs.readFile(path.join(root,file))).digest('hex');assert.equal((await fs.readFile(path.join(root,file+'.sha256'),'utf8')).trim(),hash+'  '+file);
for(const viewport of [{width:390,height:844},{width:820,height:1180},{width:1440,height:900}]){
 await page.setViewportSize(viewport);await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.locator('#sb-premiere-open').waitFor({state:'visible'});
 await page.locator('#sb-home-benefits').waitFor({state:'visible'});
 assert.equal(await page.locator('#sb-home-benefits .sb-benefit').count(),4);
 assert.equal(await page.locator('#sb-more-discovery,#home .feature-strip,#home .launch-grid').count(),0);
 for(const text of ['العربية والإنجليزية','متوافق مع الجوال','تحديثات مستمرة','مصادر موثوقة'])assert(await page.locator('#sb-home-benefits').getByText(text,{exact:true}).isVisible());
 assert.equal(await page.locator('#sb-home-benefits summary').count(),0);
 const cols=await page.locator('#sb-home-benefits .sb-benefits').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length);
 assert.equal(cols,viewport.width<=1024?2:4);
 const width=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));assert(width.scroll<=width.w+2,'Horizontal overflow at '+viewport.width);
 for(const id of ['games','apps','mods','themes','movies','free','deals','upcoming','guides','lab','health','trending','tv','anime']){
  assert.equal(await page.locator('.page#'+id).count(),1,'Missing section '+id);
  assert(await page.locator('#tabs button[data-p="'+id+'"]').count()>0,'Missing navigation '+id);
 }
 // The new dashboards must initialize at every supported viewport.
 await page.locator('#health .sb3-health-layout').waitFor({state:'attached'});
 assert.equal(await page.locator('#health .sb3-health-layout .sb3-action').count(),10);
 assert.equal(await page.locator('#movies .sb3-feature').count(),1); assert.equal(await page.locator('#health .sb3-health-toolhub').count(),0); assert.equal(await page.locator('#movies .sb3-cinema-rail').count(),2);
 assert.equal(await page.locator('#anime #sb-anime-news .sb3-panel').count(),1);
 assert.equal(await page.locator('#health .sb3-ring').count(),2); for(const gauge of await page.locator('#health .sb3-ring').all())assert.equal(await gauge.textContent(),'—');
 await page.locator('#tabs button[data-p="health"]').first().evaluate(e=>e.click());
 await page.locator('#health.show').waitFor({state:'visible'});
 await page.locator('#health .sb3-health-layout').waitFor({state:'visible'});
 assert.equal(await page.locator('#health #sb-builder,#health #sb-upgrade,#health #sb-compare').count(),0);
 for(const id of ['sb-protection-health','sb-pc','sb-compat','sb-speed','sb-safe-guide','sb-browser-privacy','sb-vulnerability-review','sb-file-check','sb-app-updates']){
  await page.evaluate(id=>window.sbChooseLabTool(id),id);
  await page.locator('#health #'+id).waitFor({state:'visible'});
  assert.equal(await page.locator('#health .sb3-health-layout').isVisible(),false);
  for(const other of ['sb-protection-health','sb-pc','sb-compat','sb-speed','sb-safe-guide','sb-browser-privacy','sb-vulnerability-review','sb-file-check','sb-app-updates'])if(other!==id)assert.equal(await page.locator('#health #'+other).isVisible(),false);
 }
 await page.evaluate(()=>window.sbChooseLabTool('dashboard'));
 assert(await page.locator('#health .sb3-health-layout').isVisible());
 if(viewport.width===390)page.on('dialog',d=>d.accept());
 await page.locator('[data-health-tool="quick"]').click();
 await page.waitForFunction(()=>/قراءة الجهاز|Device reading/.test(document.querySelector('#health .sb3-history')?.textContent||''));
 await page.locator('[data-health-tool="sb-browser-privacy"]').click();
 await page.locator('#sb-browser-privacy-result .sb3-health-line').first().waitFor({state:'visible'});
 assert.equal(await page.locator('#sb-browser-privacy-result .sb3-health-line').count(),7);
 await page.evaluate(()=>window.sbChooseLabTool('dashboard'));
 await page.locator('[data-health-tool="sb-vulnerability-review"]').click();
 assert.equal(await page.locator('#sb-vulnerability-review-result .sb3-health-line').count(),4);
 await page.evaluate(()=>window.sbChooseLabTool('sb-file-check'));
 await page.locator('#sb-health-file').setInputFiles({name:'test.txt',mimeType:'text/plain',buffer:Buffer.from('abc')});
 await page.locator('#sb-file-check-result code').waitFor({state:'visible'});
 assert.equal(await page.locator('#sb-file-check-result code').textContent(),'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
 await page.evaluate(()=>window.sbChooseLabTool('sb-protection-health'));
 assert(await page.locator('#safe-health-check').isVisible());
 await page.locator('#safe-health-check').click();
 assert((await page.locator('#sb-protection-health-result').textContent()).length>20);
 await page.evaluate(()=>window.sbChooseLabTool('sb-pc'));
 assert(await page.locator('#p-check').isVisible());
 await page.locator('#p-check').click();
 assert((await page.locator('#sb-pc-result').textContent()).length>20);
 if(viewport.width===390)await page.route('**/api/sb-speed-sample?*',r=>r.fulfill({status:200,contentType:'application/octet-stream',body:Buffer.alloc(1048576,5)}));
 await page.evaluate(()=>window.sbChooseLabTool('dashboard'));
 await page.locator('[data-health-tool="sb-speed"]').click();
 await page.waitForFunction(()=>document.querySelector('#sb-speed-result')?.textContent?.includes('Mbps'));
 assert(await page.locator('#safe-speed-start').isVisible());
 await page.evaluate(()=>window.sbChooseLabTool('dashboard'));
 console.log('SB_HEALTH_ACTIONS_OK '+viewport.width+'px: quick, privacy, browser security, SHA-256, checklist, device read, speed (mock samples)');
 const hw=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));assert(hw.scroll<=hw.w+2,'Health horizontal overflow');
 await page.locator('#tabs button[data-p="lab"]:not([data-sb-lab-shortcut])').first().evaluate(e=>e.click());
 await page.locator('#lab.show #sb-upgrade').waitFor({state:'visible'});
 assert.equal(await page.locator('#lab #sb-builder').isVisible(),false);
 await page.locator('#tabs button[data-sb-lab-shortcut="sb-builder"]').first().evaluate(e=>e.click());
 await page.locator('#lab.show #sb-builder').waitFor({state:'visible'});
 assert.equal(await page.locator('#lab #sb-upgrade').isVisible(),false);
 assert.equal(await page.locator('#tv .tv-channel').count(),15);
 await page.route('https://www.youtube.com/embed/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<p>Mock embed</p>'}));
 await page.locator('#tabs button[data-p="anime"]').first().evaluate(e=>e.click());
 await page.locator('#anime.show').waitFor({state:'visible'});
 await page.locator('#sb-aw-tab-watch').click();
 await page.locator('#sb-aw-grid .sb-aw-card').first().waitFor({state:'visible'});
 assert.equal(await page.locator('#sb-aw-grid .sb-aw-card').count(),19);
 await page.locator('#sb-aw-provider').selectOption('VIZ Media');
 assert.equal(await page.locator('#sb-aw-grid .sb-aw-card').count(),8);
 await page.locator('#sb-aw-search').fill('Death Note');
 assert.equal(await page.locator('#sb-aw-grid .sb-aw-card').count(),1);
 await page.locator('#sb-aw-grid .sb-aw-card button').click();
 assert((await page.locator('#sb-aw-player').getAttribute('src')).includes('PLDDFkfLheQ9hzlWtnCSla1DicLZkllriY'));
 await page.locator('#sb-aw-stop').click();
 assert.equal(await page.locator('#sb-aw-player').getAttribute('src'),'about:blank');
 await page.locator('#sb-aw-tab-news').click();
 assert.equal(await page.locator('#sb-anime-watch').isVisible(),false);
 assert(await page.evaluate(()=>window.sbSmartExecute({section:'deals',max:37})));
 assert.equal(await page.locator('#sbDealPrice').inputValue(),'37');
 assert(await page.evaluate(()=>window.sbSmartExecute({section:'lab',tool:'sb-builder',budget:5000})));
 assert.equal(await page.locator('#b-budget').inputValue(),'5000');
 assert.equal(await page.locator('#b-csocket').inputValue(),'AM5');
 assert(await page.evaluate(()=>window.sbSmartExecute({section:'anime',mode:'watch',q:'Death Note'})));
 assert.equal(await page.locator('#sb-aw-grid .sb-aw-card').count(),1);
 assert(await page.evaluate(()=>window.sbSmartExecute({section:'apps',q:'VLC'})));
 assert.equal(await page.locator('#q').inputValue(),'VLC');
 assert.equal(await page.evaluate(()=>window.sbSmartExecute({section:'admin'})),false);
 console.log('SB_SMART_CONTROL_BROWSER_OK '+viewport.width+'px');
 await page.locator('#tabs button[data-p="home"]').first().evaluate(e=>e.click());
 await page.locator('#home.show').waitFor({state:'visible'});
 const nav=await page.evaluate(()=>performance.getEntriesByType('navigation')[0]?.domContentLoadedEventEnd||0);
 console.log('SB_TRUST_BROWSER_OK '+viewport.width+'px; persistent benefits, navigation inventory, no horizontal overflow; local DCL '+Math.round(nav)+'ms (not Lighthouse)');
 for(const name of ['trust','privacy','about','terms']){
  await page.locator('footer .sb-trust-links a[href="/'+name+'.html"]').click();await page.waitForURL(url+name+'.html');await page.locator('main h1').waitFor({state:'visible'});
  if(name==='trust'){
   const details=page.locator('#sb-checksum-details');
   assert.equal(await details.evaluate(e=>e.open),false);
   assert.equal(await page.locator('#sb-exe-sha').isVisible(),false);
   assert(!/Trusted Types|Authenticode|MFA|حساب الإدارة|صلاحيات قاعدة البيانات/.test(await page.locator('main').textContent()));
   await details.locator('summary').click();
   assert(await page.locator('#sb-exe-sha').isVisible());
   assert.equal(await page.locator('#sb-exe-sha').textContent(),hash);
   await details.locator('summary').click();
   assert.equal(await page.locator('#sb-exe-sha').isVisible(),false);
  }
  const w=await page.evaluate(()=>({w:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth}));assert(w.scroll<=w.w+2,'Info page overflow');
  await page.locator('header a[href="/"]').first().click();await page.waitForURL(url);
 }
}
for(const id of ['games','free','deals','upcoming'])assert.equal(await page.locator('#'+id+' .sb-trust-source a[href="https://store.steampowered.com/"]').count(),1);
console.log('SB_TRUST_LINKS_OK all four pages, hash, Steam attribution and 14 section links verified at 390/820/1440px');
}finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error('SB_TRUST_TEST_FAILED',e);process.exitCode=1;});
