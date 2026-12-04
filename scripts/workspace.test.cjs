'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {chromium}=require('playwright-core');
const fs=require('node:fs/promises');
const {unzipSync,strFromU8}=require('fflate');
const {PDFDocument}=require('pdf-lib');
const base=process.env.BROWSER_BASE||'http://127.0.0.1:3740';

test('One workspace, devices, protected actions and files', {timeout:90000}, async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 const errors=[],requests=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('request',r=>requests.push(r.url()));
 await page.addInitScript(()=>{window.permissionCalls=0;for(const method of ['getUserMedia','getDisplayMedia'])if(navigator.mediaDevices?.[method])navigator.mediaDevices[method]=async()=>{window.permissionCalls++;throw Error('Permission fixture');};});
 page.on('dialog',d=>d.accept());
 try{
  const root=await page.goto(base);
  assert.equal(root.status(),200);
  assert.match(root.headers()['content-security-policy'],/object-src 'none'/);
  await page.locator('#lina-mode-label').waitFor();
  await page.locator('#voiceNote').filter({hasText:/./}).waitFor({state:'attached'});
  assert.equal(await page.evaluate(()=>window.permissionCalls),0);
  assert.equal(await page.locator('#worlds .world').count(),21);
  assert(!requests.some(url=>url.includes('/modules/documents.js')));
  if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+'/saudi-one-desktop.png'});
  for(const width of [320,390,820,1440]){
   await page.setViewportSize({width,height:900});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  }
  page.setDefaultTimeout(8500);
  const opened=page.locator('#toolDialog');
  const launch=async(term)=>{
   await page.locator('#search').fill(term);
   await page.locator('#tools button').filter({hasText:term}).first().click();
   await opened.waitFor({state:'visible'});
  };
  const close=()=>page.locator('#closeTool').click();
  await page.locator('#prompt').fill('خصم ١٠٠ ريال ٢٠٪ ثم دمج PDF');
  await page.locator('#ask button[type=submit]').click();
  await page.locator('#answer button').filter({hasText:'حاسبة الخصم'}).click();
  assert.equal(await opened.locator('input').first().inputValue(),'100');
  assert.match(await opened.locator('.output').textContent(),/٨٠|80/);
  await close();
  await page.locator('#chatInput').fill('احسب ٢٢ × ٣');
  await page.locator('#chat button').click();
  await page.locator('#answer').filter({hasText:/٦٦|66/}).waitFor();

  await launch('جواز أجهزتي');
  await opened.locator('input').first().fill('iPad QA');
  await opened.getByRole('button',{name:'أضف واحفظ'}).click();
  await close();
  await page.getByRole('button',{name:'تصغير / Minimize'}).click();
  await page.locator('#lang').click();
  assert.equal(await page.locator('html').getAttribute('dir'),'ltr');
  await launch('Squad radar');
  await opened.locator('textarea').fill('A,Portal 2,Skyrim\nB,Portal 2,Hades');
  await opened.getByRole('button',{name:'Find shared games'}).click();
  await opened.locator('.output').filter({hasText:/^Portal 2$/}).waitFor();
  await close();
  for(const [label,extension,path,content] of [
   ['Word document','docx','word/document.xml','Arabic العربية'],
   ['Excel sheet','xlsx','xl/worksheets/sheet1.xml','"Title, literal",amount\nTest,12'],
   ['Slide generation','pptx','ppt/slides/slide1.xml','First item\n---\nNext slide'],
  ]){
    await launch(label);
    await opened.locator('textarea').fill(content);
    const pending=page.waitForEvent('download');
    await opened.getByRole('button',{name:'Generate file'}).click();
    const file=await pending;
    assert(file.suggestedFilename().endsWith(extension));
    const files=unzipSync(await fs.readFile(await file.path()));
    assert(strFromU8(files[path]).includes(extension==='xlsx'?'Title, literal':extension==='pptx'?'First item':'Arabic العربية'));
    await close();
  }
  await launch('PC build simulator');
  await opened.getByLabel('CPU socket').fill('AM5');
  await opened.getByLabel('Motherboard socket').fill('AM4');
  await opened.getByLabel('GPU length (mm)').fill('310');
  await opened.getByLabel('Case GPU clearance (mm)').fill('340');
  await opened.getByRole('button',{name:'Check build compatibility'}).click();
  assert.match(await opened.locator('.output').textContent(),/CPU socket · Check required/);
  assert.match(await opened.locator('.output').textContent(),/GPU clearance · Pass/);
  await close();
  const doc=await PDFDocument.create();
  doc.addPage();doc.addPage();
  const input={name:'qa.pdf',mimeType:'application/pdf',buffer:Buffer.from(await doc.save())};
  await launch('PDF split');
  await opened.locator('input[type=file]').setInputFiles(input);
  await opened.locator('input[type=text]').fill('2');
  const pending=page.waitForEvent('download');
  await opened.getByRole('button',{name:'Export PDF'}).click();
  const result=await PDFDocument.load(await fs.readFile(await (await pending).path()));
  assert.equal(result.getPageCount(),1);
  await close();

  const box=await page.evaluate(async()=>{
   const packageFile=await OneTools.encodeWorkspace({notes:'test',passport:[{name:'iPad QA'}]},'QA passphrase long enough');
   const encrypted=new Uint8Array(await packageFile.arrayBuffer());
   let denied=false;try{await OneTools.decodeWorkspace(encrypted,'Incorrect passphrase');}catch{denied=true;}
   return {denied,hasPlaintext:new TextDecoder().decode(encrypted).includes('iPad QA'),reopened:await OneTools.decodeWorkspace(encrypted,'QA passphrase long enough')};
  });
  assert(box.denied&&!box.hasPlaintext&&box.reopened.passport[0].name==='iPad QA');
  const cross=await page.request.post(base+'/api/lina',{headers:{Origin:'https://external.example'},data:{consent:true,lang:'en',question:'Hello'}});
  assert.equal(cross.status(),403);
  assert.equal(await page.evaluate(()=>window.permissionCalls),0);
  assert.deepEqual(errors,[]);
  const catalogue=await page.evaluate(()=>{
   const ids=[...new Set(flat.filter(tool=>tool.status==='live').map(tool=>tool.id))];
   const empty=[];
   for(const id of ids){
    openTool(id);
    if(!document.querySelector('#toolBody button, #toolBody a, #toolBody input, #toolBody textarea, #toolBody select'))empty.push(id);
    document.getElementById('toolDialog').close();
   }
   return {count:ids.length,empty};
  });
  assert.equal(catalogue.count,90);
  assert.deepEqual(catalogue.empty,[]);
  await page.setViewportSize({width:390,height:844});
  await page.goto(base);
  if(process.env.SHOT_DIR)await page.screenshot({path:process.env.SHOT_DIR+'/saudi-one-mobile.png'});
 }finally{await browser.close();}
});
