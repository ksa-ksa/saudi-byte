'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),chromium=require('@sparticuz/chromium'),{chromium:pw}=require('playwright-core');
const root=path.resolve(__dirname,'../public');
const cfg=require('../vercel.json');
const csp=(source)=>cfg.headers.find(x=>x.source===source)?.headers.find(h=>h.key==='Content-Security-Policy')?.value;
const mainPolicy=cfg.headers.find(x=>x.source.startsWith('/((?!assets/dhlive-preview'))?.headers.find(h=>h.key==='Content-Security-Policy')?.value;
const aiPolicy=csp('/ai-assistant.html');
assert(mainPolicy?.includes("require-trusted-types-for 'script'")&&aiPolicy?.includes("require-trusted-types-for 'script'"));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg','.jpeg':'image/jpeg','.xml':'application/xml','.webmanifest':'application/manifest+json','.woff2':'font/woff2'};
(async()=>{
 const server=http.createServer(async(req,res)=>{try{let pathname=new URL(req.url,'http://localhost').pathname;if(pathname==='/')pathname='/index.html';if(pathname==='/admin')pathname='/admin.html';const file=path.resolve(root,'.'+decodeURIComponent(pathname));if(!file.startsWith(root+path.sep))throw Error('path');const body=await fs.readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store','Content-Security-Policy':pathname==='/ai-assistant.html'?aiPolicy:mainPolicy,'X-Content-Type-Options':'nosniff'});res.end(body);}catch{res.writeHead(404);res.end();}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  const dirs=['/tmp/sb-chrome-libs'];async function walk(dir){for(const x of await fs.readdir(dir,{withFileTypes:true}).catch(()=>[]))if(x.isDirectory()){const p=path.join(dir,x.name);dirs.push(p);await walk(p)}}await walk(dirs[0]);
  browser=await pw.launch({executablePath:await chromium.executablePath(),env:{...process.env,LD_LIBRARY_PATH:dirs.join(':')},args:chromium.args.filter(a=>a!=='--disable-web-security'),headless:true});
  const base='http://127.0.0.1:'+server.address().port;
  const context=await browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
  const steam=[];
  await context.route('**/*',route=>{const url=route.request().url();if(url.startsWith(base+'/api/sb-steam-catalog?')){steam.push(url);const fixture=new URL(url).searchParams.get('path')==='/api/storesearch/'?{items:[{id:620,type:'app',name:'Portal 2',tiny_image:''}]}:{success:true,total_count:0,results_html:''};return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(fixture)});}if(url.startsWith(base+'/'))return route.continue();return route.abort();});
  await context.addInitScript(()=>{window.__auditCsp=[];document.addEventListener('securitypolicyviolation',e=>{if(e.disposition==='enforce')window.__auditCsp.push(e.effectiveDirective)});});
  const page=await context.newPage();page.setDefaultTimeout(15000);
  await page.goto(base+'/',{waitUntil:'domcontentloaded'});
  assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(x=>x.name.includes('sb-smart-experience.js'))),false);
  const search=page.locator('#sb-home-search'),results=page.locator('#sb-home-results');
  await search.fill('Firefox');await results.getByRole('button',{name:/Firefox/i}).first().waitFor();
  await page.waitForTimeout(650);assert(!steam.some(u=>/firefox/i.test(u)),'Global search transmitted software query');
  await search.fill('Portal 2');await page.waitForTimeout(650);assert(!steam.some(u=>/Portal(?:%20|\+|%2520)2/i.test(u)),'Steam query sent before explicit click');
  await results.locator('[data-sb-steam-search]').click();await results.getByRole('button',{name:'Portal 2',exact:true}).waitFor();
  assert(steam.some(u=>/Portal(?:%20|\+|%2520)2/i.test(u)),'Explicit Steam search did not request fixture');
  await search.fill('');console.log('SB_AUDIT_PASS local search and explicit Steam (mocked external response)');
  const go=async(id,shortcut)=>{const b=page.locator('#tabs button[data-p="'+id+'"]'+(shortcut?'[data-sb-lab-shortcut="'+shortcut+'"]':':not([data-sb-lab-shortcut])')).first();await b.evaluate(el=>el.click());await page.locator('#'+id+'.show').waitFor();};
  await go('apps');assert.equal(await page.evaluate(()=>window.sbSmartExperienceReady),true);assert.equal(new URL(page.url()).searchParams.get('sb-section'),'apps');
  await go('lab','sb-builder');assert.equal(new URL(page.url()).searchParams.get('sb-tool'),'sb-builder');
  await page.goBack();await page.locator('#apps.show').waitFor();assert.equal(new URL(page.url()).searchParams.get('sb-section'),'apps');
  await page.goForward();await page.locator('#lab.show #sb-builder').waitFor();
  await page.goto(base+'/?sb-section=apps',{waitUntil:'domcontentloaded'});await page.locator('#apps.show').waitFor();
  await page.locator('.lang-switch [data-lang="en"]').click();
  assert.equal(await page.locator('html').getAttribute('dir'),'ltr');assert.match(await page.title(),/SAUDI BYTE - Games/);
  assert.equal(await page.locator('#q').getAttribute('aria-label'),'Search software');
  assert.equal(await page.locator('#gameSearch').getAttribute('aria-label'),'Search Steam games');
  assert.match(await page.locator('a.sb-head-ai').getAttribute('href'),/lang=en/);
  await page.locator('#q').fill('7-Zip');
  const card=page.locator('#appGrid .card').filter({hasText:'7-Zip'}).first();await card.waitFor();
  await page.evaluate(()=>{window.__auditEvents=[];window.sbTrackEvent=(type,key)=>{window.__auditEvents.push({type,key});return Promise.resolve(true);};document.addEventListener('click',e=>{if(e.target.closest('a[data-dl],a[data-sb-modal-link]'))e.preventDefault();},true);});
  await card.locator('[data-dl="source"]').click();await card.locator('[data-dl="download"]').click();await card.locator('.det').click();await page.locator('#box [data-sb-modal-link="source"]').click();
  const events=await page.evaluate(()=>window.__auditEvents.map(x=>x.type));assert.deepEqual(events,['source_link','download_link','view','source_link']);
  await page.locator('#box .close').click();console.log('SB_AUDIT_PASS navigation, language and link analytics (client event spy)');
  await go('games');const requestCount=steam.filter(url=>new URL(url).searchParams.get('term')==='Portal 2').length;await page.locator('#gameSearch').fill('Portal 2');await page.waitForTimeout(650);assert.equal(steam.filter(url=>new URL(url).searchParams.get('term')==='Portal 2').length,requestCount,'Unsubmitted library query reached Steam');await page.locator('#gameSearchBtn').click();await page.locator('#gameGrid').getByText('Portal 2',{exact:true}).first().waitFor();console.log('SB_AUDIT_PASS game search (mocked Steam)');
  await go('home');await page.locator('.lang-switch [data-lang="ar"]').click();
  await page.setViewportSize({width:390,height:844});
  const opener=page.locator('#home [data-sb-tile="menu"]').first();await opener.click();assert.equal(await opener.getAttribute('aria-expanded'),'true');
  assert(await page.evaluate(()=>document.getElementById('tabs').contains(document.activeElement)));
  for(let i=0;i<24;i++){await page.keyboard.press('Tab');assert(await page.evaluate(()=>document.getElementById('tabs').contains(document.activeElement)),'Focus escaped drawer');}
  await page.keyboard.press('Escape');assert.equal(await opener.getAttribute('aria-expanded'),'false');assert(await opener.evaluate(el=>el===document.activeElement),'Drawer did not restore focus');
  for(const width of [320,390,820,1440]){await page.setViewportSize({width,height:900});const sizes=await page.evaluate(()=>({w:document.documentElement.clientWidth,s:document.documentElement.scrollWidth}));assert(sizes.s<=sizes.w+2,'Horizontal overflow '+width);}
  const violations=await page.evaluate(()=>window.__auditCsp);assert(!violations.some(x=>/script|trusted-types/.test(x)),'Enforced CSP violations: '+violations.join(','));
  console.log('SB_AUDIT_PASS mobile focus, responsive widths and enforced CSP');
  for(const name of ['trust','privacy','terms','about']){const r=await page.goto(base+'/'+name+'.html',{waitUntil:'domcontentloaded'});assert.equal(r.status(),200);await page.locator('main h1').waitFor();}
  const html=await fs.readFile(path.join(root,'index.html'),'utf8');assert.match(html,process.env.VERCEL_ENV==='production'?/<meta name="robots" content="index,follow/:/<meta name="robots" content="noindex,nofollow/);assert.match(html,/<meta property="og:image" content="https:\/\/saudi-byte\.vercel\.app\//);
  await page.goto(base+'/ai-assistant.html?lang=ar',{waitUntil:'domcontentloaded'});assert.equal(await page.locator('html').getAttribute('lang'),'ar');
  // The desktop privacy control is intentionally in the visible More menu.
  await page.locator('#lite-menu > summary').click();await page.locator('#lite-privacy-menu').click();
  await page.locator('#lite-privacy-dialog[open]').waitFor({state:'visible'});
  assert.match(await page.locator('#privacy').textContent(),/Groq/);assert.match(await page.locator('#lite-consent-agree').textContent(),/أوافق/);
  assert.equal(await page.locator('#sb-lina-policy-link').getAttribute('href'),'/privacy.html');
  await page.locator('#lite-consent-decline').click();assert.equal(await page.locator('#cloud').isChecked(),false);
  await page.locator('#lite-menu > summary').click();await page.locator('#lite-privacy-menu').click();await page.locator('#lite-consent-agree').click();assert.equal(await page.locator('#cloud').isChecked(),true);
  await page.locator('#lite-menu > summary').click();await page.locator('#lite-privacy-menu').click();await page.locator('#lite-consent-revoke').click();assert.equal(await page.locator('#cloud').isChecked(),false);
  await page.setViewportSize({width:390,height:844});await page.goto(base+'/ai-assistant.html?lang=ar',{waitUntil:'domcontentloaded'});await page.locator('#lite-privacy-dialog[open]').waitFor({state:'visible'});await page.locator('#lite-consent-decline').click();assert.equal(await page.locator('#cloud').isChecked(),false);
  console.log('SB_AUDIT_PASS generated public pages and Lina Arabic privacy UI, consent and revocation on desktop and mobile');
  await context.close();
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
