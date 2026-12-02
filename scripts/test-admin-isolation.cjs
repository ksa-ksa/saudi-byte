'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),chromium=require('@sparticuz/chromium'),{chromium:pw}=require('playwright-core');
const root=path.resolve(__dirname,'../public'),types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'application/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
(async()=>{
const html=await fs.readFile(path.join(root,'index.html'),'utf8'),admin=await fs.readFile(path.join(root,'admin.html'),'utf8');
for(const id of ['sb-auth-gate','sb-admin-launch','sb-admin-css','sb-content-form','sb-game-form','sb-auth-password','sb-export-2','sb-logout'])assert(!html.includes('id="'+id+'"'),'Public HTML contains '+id);
assert(!html.includes('/assets/admin/admin.js'),'Public page loads admin controller');
for(const file of ['assets/requirements941-app.js','assets/sb-opt-v2/main-watch.js','assets/sb-opt-v2/main.js']){const js=await fs.readFile(path.join(root,file),'utf8');assert(!/sb-auth-form|sb-admin-launch|sbAdminAfterLogin|sb-game-edit-id|sb-content-form/.test(js),'Admin logic leaked into '+file);}
assert(admin.includes('noindex,nofollow,noarchive')&&admin.includes('id="sb-content-form"')&&admin.includes('id="sb-auth-form"')&&admin.includes('id="sb-admin" aria-hidden="true" inert'));
const server=http.createServer(async(req,res)=>{try{let u=new URL(req.url,'http://localhost').pathname;if(u==='/')u='/index.html';if(u==='/admin')u='/admin.html';const f=path.join(root,decodeURIComponent(u));if(!f.startsWith(root+path.sep))throw Error('path');const b=await fs.readFile(f);res.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store','Content-Security-Policy':"object-src 'none'; base-uri 'self'; script-src 'self' https://cdn.jsdelivr.net; require-trusted-types-for 'script'; trusted-types dompurify sb-html sb-script sb-pwa; frame-ancestors 'self'"});res.end(b);}catch{res.writeHead(404);res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{const dirs=['/tmp/sb-chrome-libs'];async function walk(d){for(const x of await fs.readdir(d,{withFileTypes:true}).catch(()=>[]))if(x.isDirectory()){const p=path.join(d,x.name);dirs.push(p);await walk(p)}}await walk(dirs[0]);
browser=await pw.launch({executablePath:await chromium.executablePath(),env:{...process.env,LD_LIBRARY_PATH:dirs.join(':')},args:chromium.args.filter(a=>a!=='--disable-web-security'),headless:true});
const page=await browser.newPage({viewport:{width:390,height:844}}),url='http://127.0.0.1:'+server.address().port+'/';let privileged=false,session=false,verified=false,adminLoads=0;const errors=[];
page.on('pageerror',e=>errors.push(e.message));
function mockSdk(initial){
 window.supabase={createClient(){
 let session=initial.session,verified=initial.verified,level="aal1",pending=false;
 const handlers=[];
 const factors=()=>{const factor={id:"mock-factor",status:verified?"verified":"unverified",factor_type:"totp"};return {all:verified||pending?[factor]:[],totp:verified?[factor]:[]}};
 const query=(table)=>{const chain={then(resolve){return Promise.resolve({data:[],error:null,count:0}).then(resolve)},maybeSingle:async()=>({data:table==="admins"&&session&&initial.privileged?{id:"mock"}:null,error:null})};for(const n of ["select","order","eq","lte","range","abortSignal"])chain[n]=()=>chain;return chain};
 return {auth:{getSession:async()=>({data:{session:session?{user:{id:"mock"}}:null}}),signInWithPassword:async()=>{session=true;level="aal1";return{error:null}},signOut:async()=>{session=false;level="aal1";handlers.forEach(h=>h("SIGNED_OUT"));return{error:null}},onAuthStateChange:f=>{handlers.push(f);return{data:{subscription:{unsubscribe(){}}}}},mfa:{
 getAuthenticatorAssuranceLevel:async()=>({data:{currentLevel:level,nextLevel:verified?"aal2":"aal1"},error:null}),
 listFactors:async()=>({data:factors(),error:null}),
 enroll:async()=>{pending=true;return{data:{id:"mock-factor",totp:{qr_code:"data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="black"/></svg>'),secret:"MOCKTESTONLY"}},error:null}},
 unenroll:async()=>{if(verified)throw Error("verified factor must never be removed");pending=false;return{error:null}},
 challenge:async()=>({data:{id:"mock-challenge"},error:null}),
 verify:async({code})=>{if(code!=="123456")return{error:{message:"wrong"}};verified=true;pending=false;level="aal2";return{error:null}}
 }},rpc:async()=>({data:session&&initial.privileged,error:null}),from:query};
 }};
}
await page.route('**/*',r=>{const u=r.request().url();if(u.startsWith(url)){if(u.includes('/assets/admin/admin.js'))adminLoads++;return r.continue();}if(u.startsWith('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@')){return r.fulfill({status:200,contentType:'application/javascript',body:'('+mockSdk.toString()+')('+JSON.stringify({privileged,session,verified})+')'});}return r.abort();});
await page.goto(url,{waitUntil:'domcontentloaded'});await page.locator('#sb-premiere-open').waitFor({state:'visible'});assert.equal(await page.locator('#sb-admin,#sb-auth-form').count(),0);assert.equal(adminLoads,0);assert.equal(await page.locator('#tabs').count(),1);
await page.goto(url+'admin',{waitUntil:'domcontentloaded'});await page.locator('#sb-auth-form').waitFor({state:'visible'});assert(await page.locator('#sb-admin').evaluate(e=>e.inert&&e.getAttribute('aria-hidden')==='true'));await page.locator('#sb-auth-status').filter({hasText:'سجّل الدخول'}).waitFor();await page.locator('#sb-auth-email').fill('audit@example.invalid');await page.locator('#sb-auth-password').fill('fake-password');await page.locator('#sb-auth-form button[type=submit]').click();await page.locator('#sb-auth-status').filter({hasText:'تم رفض الدخول'}).waitFor();assert(await page.locator('#sb-admin').evaluate(e=>e.inert&&!e.classList.contains('open')));
await page.locator('#sb-auth-cancel').click();await page.waitForURL(url);assert.equal(await page.locator('#sb-auth-form').count(),0);
privileged=true;session=true;verified=false;
await page.goto(url+'admin',{waitUntil:'domcontentloaded'});
await page.locator('#sb-mfa-enroll').waitFor({state:'visible'});
assert(await page.locator('#sb-admin').evaluate(e=>e.inert&&!e.classList.contains('open')));
await page.locator('#sb-mfa-enroll').click();
await page.locator('#sb-mfa-setup').waitFor({state:'visible'});
assert.equal(await page.locator('#sb-mfa-secret').inputValue(),'MOCKTESTONLY');
assert(await page.locator('#sb-mfa-qr').evaluate(e=>e.complete&&e.naturalWidth>0||e.src.startsWith('data:image/svg+xml')));
await page.locator('#sb-mfa-code').fill('000000');
await page.locator('#sb-mfa-verify').click();
await page.locator('#sb-mfa-status').filter({hasText:'لم ينجح التحقق'}).waitFor();
assert(await page.locator('#sb-admin').evaluate(e=>e.inert&&!e.classList.contains('open')));
await page.locator('#sb-mfa-code').fill('123456');
await page.locator('#sb-mfa-verify').click();
await page.locator('#sb-admin.open').waitFor({state:'visible'});
assert.equal(await page.locator('#sb-mfa-secret').inputValue(),'');
assert.equal(await page.locator('#sb-mfa-qr').getAttribute('src'),null);
assert(await page.locator('#sb-admin').evaluate(e=>!e.inert&&e.getAttribute('aria-hidden')==='false'));
await page.locator('#sb-logout').click();await page.waitForURL(url);
verified=true;session=true;
await page.goto(url+'admin',{waitUntil:'domcontentloaded'});
await page.locator('#sb-mfa-challenge').waitFor({state:'visible'});
assert(await page.locator('#sb-admin').evaluate(e=>e.inert));
assert(await page.locator('#sb-mfa-setup').isHidden());
await page.locator('#sb-mfa-code').fill('123456');await page.locator('#sb-mfa-verify').click();
await page.locator('#sb-admin.open').waitFor({state:'visible'});
await page.locator('#sb-logout').click();await page.waitForURL(url);
await page.goto(url+'admin',{waitUntil:'domcontentloaded'});
await page.locator('#sb-mfa-challenge').waitFor({state:'visible'});
await page.locator('#sb-mfa-cancel').click();await page.waitForURL(url);
const relevant=errors.filter(e=>/Cannot read properties of null|is not defined|TrustedHTML|TrustedScriptURL|already exists/.test(e));assert.deepEqual(relevant,[],'JavaScript regression');
console.log('SB_ADMIN_ISOLATION_OK: public HTML and bundles free of admin controls; separate noindex admin; mock unauthorized login denied; mock TOTP setup and existing factor challenge require AAL2; bad code denied; QR secret cleared; cancel and logout restore home');
}finally{if(browser)await browser.close();server.close();}})().catch(e=>{console.error('SB_ADMIN_ISOLATION_FAILED',e);process.exitCode=1;});
