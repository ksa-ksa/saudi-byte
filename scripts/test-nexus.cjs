'use strict';

const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {test}=require('node:test');
const {chromium}=require('playwright-core');
const {parseAttachment}=require('../lib/omni-attachment.cjs');
const root=process.env.NEXUS_TEST_ROOT||path.join(__dirname,'..','public');
const config=require('../vercel.json');
const type={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.zip':'application/zip','.xml':'application/xml'};
const api=Object.fromEntries(['nexus','sb-ai-beta','sb-steam-catalog','sb-anime-catalog','sb-cinema-catalog'].map(name=>[name,require('../api/'+name+'.js')]));

function localServer() {
  return http.createServer(async (request,response)=>{
    const url=new URL(request.url,'http://localhost');
    if(url.pathname.startsWith('/api/')){
      const handler=api[url.pathname.slice(5)];
      response.status=code=>{response.statusCode=code;return response;};
      response.json=body=>{response.setHeader('Content-Type','application/json');response.end(JSON.stringify(body));};
      if(!handler)return response.status(404).json({error:'missing'});
      request.query=Object.fromEntries(url.searchParams);
      if(request.method==='POST'){
        const chunks=[];
        for await(const chunk of request)chunks.push(chunk);
        try{request.body=JSON.parse(Buffer.concat(chunks));}catch{}
      }
      try{await handler(request,response);}catch{if(!response.headersSent)response.status(500).json({error:'server'});}
      return;
    }
    if(url.pathname==='/' && url.searchParams.has('sb-section')){
      response.writeHead(307,{Location:'/?nexus-section='+encodeURIComponent(url.searchParams.get('sb-section'))});
      response.end();return;
    }
    if(url.pathname==='/')for(const {key,value} of config.headers.find(rule=>rule.source==='/').headers)response.setHeader(key,value);
    const file=path.join(root,url.pathname==='/'?'index.html':url.pathname.replace(/\/$/,'/index.html'));
    if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){
      response.writeHead(404);response.end();return;
    }
    response.setHeader('Content-Type',type[path.extname(file)]||'application/octet-stream');
    fs.createReadStream(file).pipe(response);
  });
}

test('Nexus Chromium: local tools, privacy, cancellation and regression anchors', {timeout:60000},async()=>{
  const server=localServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:920},acceptDownloads:true});
    page.setDefaultTimeout(7000);
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
      window.voiceStarts=0;
      window.SpeechRecognition=class {
        start(){window.voiceStarts++;window.voiceTurn=this;this.onstart?.();}
        abort(){this.onend?.();}
      };
    });
    let allowVoice=false;
    page.on('dialog',dialog=>allowVoice?dialog.accept():dialog.dismiss());
    await page.route('**/api/sb-steam-catalog?*',route=>route.fulfill({json:{new_releases:{items:Array.from({length:7},(_,i)=>({id:100+i,name:'Catalogue fixture '+(i+1)}))}}}));
    const response=await page.goto(base,{waitUntil:'domcontentloaded'});
    assert.equal(response.status(),200);
    assert((await response.allHeaders())['content-security-policy'].includes("object-src 'none'"));
    assert.equal(await page.title(),'سعودي بايت | الألعاب والكمبيوتر والتقنية');
    assert.equal(await page.locator('meta[name=robots]').getAttribute('content'),'noindex,nofollow');
    assert.equal(JSON.parse(await page.locator('script[type="application/ld+json"]').textContent()).name,'سعودي بايت');
    assert.equal(await page.evaluate(()=>window.voiceStarts),0);
    await page.locator('.hero-art picture img').evaluate(img=>img.decode());
    assert.equal(await page.locator('.hero-art img').count(),1);
    assert.equal(await page.locator('.hero-art .reference-warrior').count(),0);
    assert.equal(await page.locator('.hero-mark-wide').count(),1);
    assert.equal(await page.locator('.hero-lockup').count(),1);
    assert.equal(await page.locator('#crown-seat-wide').count(),1);
    assert.equal(await page.locator('#cinema-mode').count(),0);
    const catalogue=page.locator('[data-catalogue=games]');
    await catalogue.scrollIntoViewIfNeeded();
    await catalogue.locator('.poster').first().waitFor();
    assert.equal(await catalogue.locator('.poster').count(),4);
    const next=catalogue.getByRole('button',{name:'العناصر التالية'});
    const previous=catalogue.getByRole('button',{name:'العناصر السابقة'});
    assert(await previous.isDisabled());
    await next.click();
    assert.equal(await catalogue.locator('.poster').count(),3);
    assert.equal(await catalogue.locator('.poster').first().getAttribute('href'),'https://store.steampowered.com/app/104/');
    assert(await next.isDisabled());
    await previous.click();
    assert.equal(await catalogue.locator('.poster').first().getAttribute('href'),'https://store.steampowered.com/app/100/');
    await page.evaluate(()=>scrollTo(0,0));
    if(process.env.NEXUS_SHOTS)await page.screenshot({path:path.join(process.env.NEXUS_SHOTS,'nexus-desktop.png')});
    for(const width of [320,390,768,1024,1440]){
      await page.setViewportSize({width,height:920});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(width));
    }
    await page.locator('#scan').click();
    await page.locator('#health-state').filter({hasText:'اكتمل الفحص'}).waitFor();
    assert.equal(await page.locator('.health-metrics > div').count(),4);
    assert.match(await page.locator('#health-connection').textContent(),/ms/);
    assert(await page.locator('#health-time').getAttribute('datetime'));
    await page.locator('#view-health').click();
    await page.locator('#health-result').filter({hasText:'3/3'}).waitFor();
    await page.locator('#health-to-box').click();
    await page.locator('#log-result').filter({hasText:'السطور المطابقة'}).waitFor();
    await page.locator('#blackbox [data-close]').click();

    const route='**/api/nexus?kind=ping';
    await page.route(route,()=>{});
    await page.locator('#scan').click();
    await page.locator('#health-state').filter({hasText:'جارٍ الفحص'}).waitFor();
    await page.locator('.top [data-panel=tasks]').click();
    await page.locator('#tasks details summary').click();
    await page.locator('#task-history-enabled').check();
    const first=page.locator('#task-list .task').first();
    await first.getByRole('button',{name:'أوقف المهمة'}).click();
    assert.match(await first.textContent(),/توقفت/);
    assert(Number(await first.locator('progress').getAttribute('value'))<100);
    await page.locator('#task-history-list li').filter({hasText:'توقفت'}).waitFor();
    await page.unroute(route);
    await page.locator('#tasks [data-close]').click();

    let leaked=false;
    page.on('request',r=>{if((r.postData()||'').includes('nexus-private-marker'))leaked=true;});
    await page.locator('[data-panel=blackbox]').first().click();
    await page.locator('#log-file').setInputFiles({name:'sample.log',mimeType:'text/plain',buffer:Buffer.from('ok\nerror nexus-private-marker\nnormal')});
    await page.getByRole('button',{name:'حلّل الملف'}).click();
    await page.locator('#log-result').filter({hasText:'السطور المطابقة: 1 من 3'}).waitFor();
    const log=page.waitForEvent('download');
    await page.locator('#export-log').click();
    assert.equal((await log).suggestedFilename(),'black-box-byte-report.txt');
    assert.equal(leaked,false);
    await page.locator('#log-file').setInputFiles({name:'saudi-byte-browser.log',mimeType:'text/plain',buffer:Buffer.from('Domain: example.com\nBrowser language: ar\nTab loading state: complete')});
    assert.match(await page.locator('#log-filter').inputValue(),/domain/);
    await page.getByRole('button',{name:'حلّل الملف'}).click();
    await page.locator('#log-result').filter({hasText:'السطور المطابقة: 3 من 3'}).waitFor();
    await page.locator('#blackbox [data-close]').click();

    await page.locator('.top .menu-trigger').click();
    assert.equal(await page.locator('#menu .nexus-menu-group').count(),4);
    assert.equal(await page.locator('#section-links .nexus-menu-item').count(),22);
    assert.equal(await page.locator('.top .menu-trigger').getAttribute('aria-expanded'),'true');
    await page.keyboard.press('Escape');
    await page.locator('#menu').waitFor({state:'hidden'});
    assert.equal(await page.locator('.top .menu-trigger').getAttribute('aria-expanded'),'false');
    await page.locator('.top .menu-trigger').click();
    await page.locator('#section-links [data-panel=lina]').click();
    await page.locator('#lina-welcome').filter({hasText:'هلا والله! أنا لينا'}).waitFor();
    assert.equal(await page.evaluate(()=>window.voiceStarts),0);
    await page.locator('#lina-mic').click();
    assert.equal(await page.evaluate(()=>window.voiceStarts),0);
    await page.locator('#lina-voice-language').click();
    assert.equal(await page.locator('#voice-language').inputValue(),'en-US');
    assert.equal(await page.locator('#lina-voice-current').textContent(),'English');
    await page.locator('#lina-language-status').filter({hasText:'Voice language: English'}).waitFor();
    await page.locator('#lina-voice-language').click();
    assert.equal(await page.locator('#lina-voice-current').textContent(),'العربية');
    await page.locator('#chat-input').fill('لينا تكلمي بالإنجليزي');
    await page.locator('#chat-form button').click();
    assert.equal(await page.locator('#voice-language').inputValue(),'en-US');
    await page.locator('#lina-voice-language').click();
    await page.locator('#chat-input').fill('احسب ٢٢ × ٣');
    await page.locator('#chat-form button').click();
    await page.locator('#chat p').filter({hasText:/^66$/}).waitFor();
    allowVoice=true;
    await page.locator('#lina-mic').click();
    assert.equal(await page.evaluate(()=>window.voiceStarts),1);
    await page.evaluate(()=>{
      const current=window.voiceTurn;
      current.onresult({resultIndex:0,results:[[{transcript:'احسب ٧ × ٨'}]]});
      current.onend();
    });
    await page.locator('#chat p').filter({hasText:/^56$/}).waitFor();
    await page.locator('#lina-state').filter({hasText:'أستمع لك'}).waitFor();
    assert.equal(await page.evaluate(()=>window.voiceStarts),2);
    await page.evaluate(()=>{
      const current=window.voiceTurn;
      current.onresult({resultIndex:0,results:[[{transcript:'غيري اللغة للإنجليزية'}]]});
      current.onend();
    });
    assert.equal(await page.locator('#voice-language').inputValue(),'en-US');
    await page.locator('#lina-voice-language').click();
    await page.locator('#lina-end').click();
    assert(await page.locator('#voice-stop').isDisabled());
    allowVoice=false;

    await page.locator('#chat-input').fill('ابحثي بالويب عن Saudi Arabia ثم افتحي فحص الجهاز');
    await page.locator('#chat-form button').click();
    await page.getByRole('button',{name:'راجع البحث وأرسله'}).click();
    assert.equal(await page.locator('#search-query').inputValue(),'Saudi Arabia');
    await page.locator('#search [data-close]').click();
    await page.locator('#chat-input').fill('افتحي محرر الأكواد');
    await page.locator('#chat-form button').click();
    await page.locator('#code-input').fill('{"test":1}');
    await page.getByRole('button',{name:'افحص المحتوى'}).click();
    await page.locator('#code-result').filter({hasText:'JSON صالح'}).waitFor();
    await page.locator('#workbench [data-close]').click();
    await page.locator('#lina-settings').click();
    await page.locator('#remember').check();
    assert(await page.evaluate(()=>localStorage.getItem('nexus-omni-chat-1')));
    await page.locator('#lina-memory').click();
    await page.locator('#lina-memory-panel summary').click();
    await page.locator('#archive-title').fill('محفوظات التجربة');
    await page.locator('#archive-save').click();
    await page.locator('#archive-search').fill('محفوظات');
    await page.locator('#archive-results button').filter({hasText:'محفوظات التجربة'}).waitFor();
    allowVoice=true;
    await page.locator('#archive-new').click();
    assert.equal(await page.locator('#chat p').count(),0);
    await page.locator('#archive-results button').filter({hasText:'محفوظات التجربة'}).click();
    assert(await page.locator('#chat p').count()>0);
    await page.locator('#archive-results button').filter({hasText:'احذف'}).click();
    assert.equal(await page.locator('#archive-results li').count(),0);
    allowVoice=false;
    await page.locator('#forget').click();
    assert.equal(await page.evaluate(()=>localStorage.getItem('nexus-omni-chat-1')),null);
    await page.locator('#lina [data-close]').click();

    allowVoice=true;
    await page.locator('.stage .orb').click();
    assert(!await page.locator('#lina-welcome').isVisible());
    assert.equal(await page.locator('.lina-controls > button').count(),4);
    assert(Math.abs((await page.locator('#lina').boundingBox()).width-360)<=1);
    await page.locator('#lina-mic').click();
    await page.locator('#lina.lina-live').waitFor();
    await page.locator('#lina-state').filter({hasText:'أستمع لك'}).waitFor();
    assert(!await page.locator('#chat-form').isVisible());
    await page.locator('#lina-write').click();
    assert(await page.locator('#chat-form').isVisible());
    await page.locator('#lina-write').click();
    const tabs=page.context().pages().length;
    await page.locator('.primary a[href="/#section=games"]').click();
    await page.locator('#nexus-section:not([hidden])').waitFor();
    await page.frameLocator('#nexus-content').locator('#games').waitFor();
    assert.equal(await page.locator('#nexus-category-nav .nexus-section-tab').count(),6);
    await page.locator('#nexus-category-nav a[href="/#section=mods"]').click();
    await page.frameLocator('#nexus-content').locator('#mods.show').waitFor();
    await page.locator('#nexus-category-nav a[href="/#section=trending"]').click();
    await page.frameLocator('#nexus-content').locator('#trending.show').waitFor();
    await page.locator('#nexus-category-nav a[href="/#section=games"]').click();
    await page.frameLocator('#nexus-content').locator('#games.show').waitFor();
    assert.equal(page.context().pages().length,tabs);
    assert(await page.locator('#lina.lina-live').isVisible());
    assert(await page.evaluate(()=>window.voiceStarts)>2);
    await page.locator('#nexus-language').click();
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.equal(await page.locator('#nexus-section-heading').textContent(),'Games');
    const frame=page.frameLocator('#nexus-content');
    await frame.locator('html[lang=en]').waitFor();
    assert(!await frame.locator('#sb-command-toggle').isVisible());
    assert(!await frame.locator('.topbar').isVisible());
    await frame.locator('body').press('Control+k');
    await page.locator('#search').waitFor();
    await page.locator('#search [data-close]').click();
    await page.locator('#nexus-language').click();
    await frame.locator('html[lang=ar]').waitFor();
    await page.locator('a.brand').click();
    await page.locator('#nexus-home:not([hidden])').waitFor();
    assert(await page.locator('#lina.lina-live.lina-mini').isVisible());
    assert.equal(await page.locator('#cinema-mode').count(),0);
    assert(await page.locator('.clean-sidebar').isVisible());
    assert(await page.locator('#lina.lina-live').isVisible());
    await page.locator('#lina-mic').click();
    assert.equal(await page.locator('#lina-mic').getAttribute('aria-pressed'),'true');
    await page.locator('#lina-expand').click();
    assert.equal(await page.locator('#lina-expand').getAttribute('aria-pressed'),'true');
    await page.locator('#lina-expand').click();
    await page.locator('#lina-end').click();
    assert(await page.locator('#voice-stop').isDisabled());
    if(await page.locator('#lina').isVisible())await page.locator('#lina [data-close]').click();

    await page.evaluate(()=>document.querySelector('[data-panel="omni-tools"]').click());
    await page.locator('#workspace-kind').selectOption('task');
    await page.locator('#workspace-title').fill('تحقق من التقرير');
    await page.locator('#workspace-form').getByRole('button',{name:'احفظ العنصر'}).click();
    await page.locator('#workspace-items').getByText(/تحقق من التقرير/).waitFor();
    const workspace=page.waitForEvent('download');
    await page.locator('#workspace-export').click();
    assert.equal((await workspace).suggestedFilename(),'nexus-workspace.json');
    const zipEvent=page.waitForEvent('download');
    await page.locator('#workspace-zip').click();
    const zip=await zipEvent;
    assert.equal(zip.suggestedFilename(),'nexus-workspace.zip');
    const bundle=require('fflate').unzipSync(fs.readFileSync(await zip.path()));
    assert.deepEqual(Object.keys(bundle).sort(),['report.docx','report.txt','workspace.json','workspace.xlsx']);
    for(const [button,extension,mime] of [
      ['word','docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      ['excel','xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
    ]){
      const event=page.waitForEvent('download');
      await page.locator('#workspace-'+button).click();
      const file=await event;
      assert.equal(file.suggestedFilename(),'nexus-workspace.'+extension);
      const data=fs.readFileSync(await file.path()).toString('base64');
      const extracted=await parseAttachment({mime,data},AbortSignal.timeout(4000));
      assert.match(extracted.text,/تحقق من التقرير/);
    }
    await page.evaluate(()=>{ window.print=()=>{}; });
    await page.locator('#workspace-pdf').click();
    assert.equal(await page.locator('body').getAttribute('data-nexus-print'),'workspace');
    const pdf=await page.pdf({printBackground:false});
    assert.equal(pdf.subarray(0,4).toString(),'%PDF');
    await page.evaluate(()=>window.dispatchEvent(new Event('afterprint')));
    await page.locator('#workspace-undo').click();
    assert.equal(await page.locator('#workspace-items li').count(),0);
    await page.locator('#workspace-redo').click();
    assert.equal(await page.locator('#workspace-items li').count(),1);
    await page.locator('#workspace-undo').click();

    await page.getByText('GUARDIAN · قراءة عنوان الرابط',{exact:true}).click();
    await page.locator('#guardian-url').fill('https://misleading.example@actual.example/');
    await page.locator('#guardian-form').getByRole('button').click();
    assert.match(await page.locator('#guardian-result').textContent(),/actual\.example/);
    await page.getByText('TEACHER · تمارين حسابية',{exact:true}).click();
    await page.locator('#teacher-new').click();
    const factors=(await page.locator('#teacher-question').textContent()).match(/\d+/g).map(Number);
    await page.locator('#teacher-answer').fill(String(factors[0]*factors[1]));
    await page.locator('#teacher-form').getByRole('button',{name:'تحقّق من الإجابة'}).click();
    assert.match(await page.locator('#teacher-feedback').textContent(),/إجابة صحيحة/);
    await page.locator('#omni-tools [data-close]').click();

    let searchLeaked=false;
    page.on('request',r=>{if(r.url().includes('unique-private-lookup'))searchLeaked=true;});
    await page.keyboard.press('Control+k');
    await page.locator('#search').waitFor();
    await page.locator('#search-query').fill('unique-private-lookup');
    await page.locator('#smart-results li').filter({hasText:'لا توجد نتيجة محلية'}).waitFor();
    assert(!searchLeaked);
    await page.locator('#search-query').fill('Bitwarden');
    await page.locator('#smart-results a').filter({hasText:'Bitwarden'}).waitFor();
    await page.locator('#smart-results a').filter({hasText:'Bitwarden'}).click();
    await page.frameLocator('#nexus-content').locator('#q').waitFor();
    assert.equal(await page.frameLocator('#nexus-content').locator('#q').inputValue(),'Bitwarden');
    await page.setViewportSize({width:390,height:844});
    await page.locator('#section-filters').waitFor();
    assert(!await page.frameLocator('#nexus-content').locator('#sb-app-category').isVisible());
    await page.locator('#section-filters').click();
    await page.frameLocator('#nexus-content').locator('#sb-app-category').waitFor();
    await page.setViewportSize({width:1440,height:920});
    await page.locator('a.brand').click();
    await page.locator('.top .menu-trigger').click();
    await page.locator('#menu details summary').click();
    await page.locator('#dock-enabled').check();
    await page.locator('#menu [data-close]').click();
    assert.equal(await page.locator('#nexus-dock button').count(),6);
    await page.locator('.top .menu-trigger').click();
    await page.locator('#dock-enabled').uncheck();
    await page.locator('#menu [data-close]').click();
    assert(!await page.locator('#nexus-dock').isVisible());
    await page.locator('.quick a[href="/#section=lab&tool=sb-builder"]').click();
    await page.frameLocator('#nexus-content').locator('#lab.show').waitFor();
    assert.equal(await page.frameLocator('#nexus-content').locator('#sb-lab-category').inputValue(),'sb-builder');
    await page.locator('#nexus-tool-nav a[href="/#section=lab&tool=sb-hardware-compare"]').click();
    assert.equal(await page.frameLocator('#nexus-content').locator('#sb-lab-category').inputValue(),'sb-hardware-compare');
    await page.locator('#nexus-category-nav a[href="/#section=health"]').click();
    await page.frameLocator('#nexus-content').locator('#health.show').waitFor();
    await page.locator('#nexus-tool-nav a[href="/#section=health&tool=sb-compat"]').click();
    assert.equal(await page.frameLocator('#nexus-content').locator('#sb-health-category').inputValue(),'sb-compat');
    await page.locator('a.brand').click();

    const searchError=await page.request.get(base+'/api/nexus?kind=search');
    assert.equal(searchError.status(),400);
    const origin=await page.request.post(base+'/api/sb-ai-beta',{headers:{Origin:'https://unrelated.example'},data:{question:'Hello',lang:'en'}});
    assert.equal(origin.status(),403);
    assert.equal((await page.request.get(base+'/api/nexus?kind=ping')).status(),200);
    const old=await page.request.get(base+'/?sb-section=games');
    assert((await old.text()).includes('id="nexus-content"'));
    const modules=await page.request.get(base+'/nexus/content.html?sb-section=games');
    assert((await modules.text()).includes('id="health"'));
    const addon=await page.request.get(base+'/nexus/extension/saudi-byte-nexus.zip');
    assert.equal((await addon.body()).subarray(0,2).toString(),'PK');
    assert.deepEqual(errors,[]);
    if(process.env.NEXUS_SHOTS){
      await page.setViewportSize({width:390,height:844});
      await page.screenshot({path:path.join(process.env.NEXUS_SHOTS,'nexus-mobile.png')});
    }
  } finally {
    await browser.close();
    server.closeAllConnections();
    await new Promise(resolve=>server.close(resolve));
  }
});
