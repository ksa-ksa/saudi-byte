const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),chromium=require('@sparticuz/chromium'),{chromium:pw}=require('playwright-core');
const root=path.resolve(__dirname,'..','public'), config=require('../vercel.json');
const headers=Object.fromEntries(config.headers.find(x=>x.source==='/(.*)').headers.map(x=>[x.key,x.value]));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.json':'application/json','.xml':'application/xml'};
async function main(){
 const server=http.createServer(async(req,res)=>{try{let u=new URL(req.url,'http://localhost'),p=u.pathname;if(p==='/'||p==='/admin')p='/index.html';const f=path.resolve(root,'.'+p);if(!f.startsWith(root+path.sep))throw Error('path');const b=await fs.readFile(f);res.writeHead(200,{...headers,'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(b);}catch{res.writeHead(404);res.end('missing');}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 let browser;try{
 const exe=await chromium.executablePath(),libs='/tmp/sb-chrome-libs',directories=[libs];
 async function walk(dir){for(const d of await fs.readdir(dir,{withFileTypes:true})){if(d.isDirectory()){const p=path.join(dir,d.name);directories.push(p);await walk(p);}}}
 try{await walk(libs)}catch{}
 const env={...process.env,LD_LIBRARY_PATH:[...directories,process.env.LD_LIBRARY_PATH||''].join(':')};
 browser=await pw.launch({executablePath:exe,env,args:chromium.args.filter(a=>a!=='--disable-web-security'),headless:true});
 const results=[];
 for(const [width,height] of [[390,844],[768,1024],[1440,900]]){
 const ctx=await browser.newContext({viewport:{width,height},isMobile:width===390,deviceScaleFactor:1,hasTouch:width===390});
 const page=await ctx.newPage(),errors=[],failed=[];page.on('pageerror',e=>errors.push(e.message.slice(0,160)));page.on('response',r=>{if(r.status()>=400&&r.url().startsWith(base))failed.push(new URL(r.url()).pathname)});
 await page.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
 const result={width,height};try{
 await page.goto(base+'/',{waitUntil:'load',timeout:30000});await page.locator('#home.show').waitFor({timeout:10000});
 result.layout=await page.evaluate(()=>({viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth,lang:document.documentElement.lang,dir:document.documentElement.dir,hero:!!document.querySelector('#home .hero'),navigationMs:Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd)}));
 result.adminButtonHidden=!(await page.locator('#sb-admin-launch').isVisible());
 if(await page.locator('#sb-menu-toggle').isVisible()){await page.locator('#sb-menu-toggle').click();result.drawerOpened=await page.locator('#sb-menu-state').isChecked();}
 await page.locator('#tabs button[data-p="apps"]').click();await page.locator('#apps.show').waitFor({timeout:15000});result.appsNavigation=true;result.drawerClosed=!(await page.locator('#sb-menu-state').isChecked());
 await page.locator('#apps .sb-home-return').click();await page.locator('#home.show').waitFor({timeout:10000});result.homeReturn=true;
 await page.locator('.lang-switch button[data-lang="en"]').click();result.english=await page.evaluate(()=>document.documentElement.lang==='en'&&document.documentElement.dir==='ltr');
 await page.locator('.lang-switch button[data-lang="ar"]').click();result.arabic=await page.evaluate(()=>document.documentElement.lang==='ar'&&document.documentElement.dir==='rtl');
 await page.goto(base+'/admin',{waitUntil:'domcontentloaded'});await page.locator('#sb-auth-gate').waitFor({state:'visible',timeout:10000});result.adminGate=true;result.adminPanelHidden=!(await page.locator('#sb-admin').isVisible());
 await page.locator('#sb-auth-cancel').click();result.adminCancel=await page.evaluate(()=>location.pathname==='/'&&!document.getElementById('sb-admin').classList.contains('open'));
 }catch(e){result.failure=e.message.split('\n')[0]}finally{result.pageErrors=errors;result.localHttpErrors=failed;results.push(result);await ctx.close();}
 }
 console.log('SB_SITE_SMOKE '+JSON.stringify({scope:'local generated build, external network blocked, not Lighthouse',results}));
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error('SB_SITE_SMOKE_FATAL',e);process.exitCode=1});
