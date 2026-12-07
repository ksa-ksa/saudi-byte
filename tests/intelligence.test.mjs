import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {strFromU8,unzipSync} from 'fflate';
import {officeFile} from '../nexus/intelligence-files.js';
import {intelligenceRoutes,majedLocalReply} from '../nexus/intelligence.js';

test('Majed gives local analytical guidance and discloses browser limits',()=>{
  assert.match(majedLocalReply('Hello Majed',true),/Majed/);
  assert.match(majedLocalReply('Does my GPU support this PC build?',true),/CPU, GPU, RAM/);
  assert.match(majedLocalReply('Diagnose 0xC0000005',true),/0xC0000005/i);
  assert.match(majedLocalReply('Read my CPU temperature',true),/cannot read hardware temperatures/i);
  assert.equal(majedLocalReply('Explain photosynthesis',true),'');
});

test('Office exports encode untrusted text and never turn a spreadsheet cell into a formula',()=>{
  const text='لينا & ماجد\t=1+1\n<script>\n---\nالصفحة التالية';
  const packages={docx:'word/document.xml',xlsx:'xl/worksheets/sheet1.xml',pptx:'ppt/slides/slide1.xml'};
  for(const [format,path] of Object.entries(packages)){
    const files=unzipSync(officeFile(format,text));
    const data=strFromU8(files[path]);
    assert.match(data,/لينا &amp; ماجد/);
    assert.match(data,/&lt;script&gt;/);
    assert.doesNotMatch(data,/<script>/);
    assert(files['_rels/.rels']);
    if(format==='xlsx'){
      assert.match(data,/t="inlineStr"><is><t xml:space="preserve">=1\+1/);
      assert.doesNotMatch(data,/<f>/);
    }
    if(format==='pptx')assert(files['ppt/slides/slide2.xml']);
  }
  assert.throws(()=>officeFile('docx',''),RangeError);
  assert.throws(()=>officeFile('xlsx','x'.repeat(22001)),RangeError);
});

test('the three routes are scoped to the preview and retain restrictive settings elsewhere',async()=>{
  const config=JSON.parse(await readFile(new URL('../vercel.json',import.meta.url),'utf8'));
  const allowed='saudi-99-preview-git-nexus-reference-preview-saudi-byte.vercel.app';
  for(const path of Object.keys(intelligenceRoutes)){
    const rewrite=config.rewrites.find(row=>row.source===path);
    assert.equal(rewrite.destination,'/');
    assert.equal(rewrite.has[0].type,'host');
    const host=new RegExp(rewrite.has[0].value);
    assert(host.test(allowed));
    assert(!host.test('saudi-byte.vercel.app'));
    assert(!host.test(allowed+'.elsewhere'));
    const header=config.headers.find(row=>row.source===path&&row.has);
    assert.match(header.headers.find(h=>h.key==='Permissions-Policy').value,/microphone=\(self\)/);
    assert(config.headers.some(row=>row.source===path&&row.missing&&row.headers.some(h=>h.value.includes('microphone=()'))));
  }
});


test('image requests distinguish creation, contextual edits, and ordinary chat in both languages',async()=>{
  const {imageIntent}=await import('../nexus/intelligence-image.mjs');
  for(const prompt of ['صممي لي سيارة سوداء رياضية في مدينة مستقبلية','يا لينا، أنشئي صورة لمنارة','Can you make an illustration of a coastline?','Majed, draw a lighthouse','أبغى صورة لمنارة','I would like an image of a lighthouse'])assert.equal(imageIntent(prompt),'generate',prompt);
  for(const prompt of ['خليها زرقاء','اجعل الخلفية سوداء','Make it monochrome','Remove the tower from the image'])assert.equal(imageIntent(prompt,{hasImage:true}),'edit',prompt);
  assert.equal(imageIntent('عدّلي الصورة السابقة'), 'edit');
  assert.equal(imageIntent('Edit the previous image'), 'edit');
  assert.equal(imageIntent('Make it monochrome'),null);
  for(const prompt of ['Show me a photo of Riyadh','Create a workout plan','ابحثي عن صورة للرياض','ما هي صورة الملف؟'])assert.equal(imageIntent(prompt,{hasImage:true}),null,prompt);
});
