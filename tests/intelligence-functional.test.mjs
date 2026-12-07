import assert from 'node:assert/strict';
import {test} from 'node:test';
import {PDFDocument} from 'pdf-lib';
import {processPDF} from '../nexus/intelligence-processing.mjs';
import {toolIntent,compareResearch} from '../nexus/intelligence-tools.mjs';
import free from '../lib/intelligence-free-tools.cjs';

test('natural commands route to separate tools with explicit translation targets',()=>{
 assert.deepEqual(toolIntent('يا لينا، ترجمي إلى الفرنسية: صباح الخير'),{kind:'translate',target:'fr',text:'صباح الخير'});
 assert.deepEqual(toolIntent('Majed, translate مرحبا into English'),{kind:'translate',target:'en',text:'مرحبا'});
 assert.equal(toolIntent('ابحث في الإنترنت عن WebGL').kind,'search');
 assert.equal(toolIntent('بحث موسع عن WebGL').kind,'research');
 assert.equal(toolIntent('Lina, please run a health check on my computer, analyze its performance').kind,'health');
 assert.equal(toolIntent('Open the anime section on Saudi Byte'),null);
 assert.equal(toolIntent('حللي الصورة').kind,'vision');
 assert.equal(toolIntent('اصنعي صورة لمنارة'),null);
});

test('expanded research groups real source records and computes cross-source overlapping terms',()=>{
 const result=compareResearch([
  {source:'Crossref',title:'Performance of WebGL rendering'},
  {source:'Wikipedia',title:'WebGL browser rendering'},
  {source:'Open Library',title:'WebGL programming guide'}
 ]);
 assert.equal(result.buckets.length,3);
 assert.deepEqual(result.shared,['webgl','rendering']);
 assert.deepEqual(compareResearch([{source:'Crossref',title:'Example record'}]).shared,[]);
});

test('PDF tool merges actual files and extracts pages in requested order',async()=>{
 async function original(name,widths){
  const doc=await PDFDocument.create();
  for(const width of widths)doc.addPage([width,500]);
  return new File([await doc.save()],name,{type:'application/pdf'});
 }
 const a=await original('first.pdf',[300,310]),b=await original('second.pdf',[400]);
 const merged=await processPDF([a,b]);
 const mergeDoc=await PDFDocument.load(await merged.blob.arrayBuffer());
 assert.deepEqual(mergeDoc.getPages().map(page=>page.getWidth()),[300,310,400]);
 const extracted=await processPDF([a],'2,1');
 const extractDoc=await PDFDocument.load(await extracted.blob.arrayBuffer());
 assert.deepEqual(extractDoc.getPages().map(page=>page.getWidth()),[310,300]);
 await assert.rejects(processPDF([a],'3'),/range/);
});

test('free translation sends only to the zero-price router and handles quota without paid fallback',async()=>{
 const calls=[];
 const controller=new AbortController();
 const result=await free.freeTool({op:'translate',target:'fr',text:'Good morning'},'fake',controller.signal,async(url,options)=>{
  calls.push({url,body:JSON.parse(options.body)});
  return new Response(JSON.stringify({choices:[{message:{content:'Bonjour'}}]}));
 });
 assert.deepEqual(result,{status:200,answer:'Bonjour'});
 assert.equal(calls[0].url,'https://openrouter.ai/api/v1/chat/completions');
 assert.equal(calls[0].body.model,'openrouter/free');
 assert.deepEqual(calls[0].body.provider.max_price,{prompt:0,completion:0,image:0,request:0});
 const quota=await free.freeTool({op:'translate',target:'ar',text:'Good morning'},'fake',controller.signal,
  async()=>{calls.push('limited');return new Response('{}',{status:429});});
 assert.deepEqual(quota,{status:429,error:'free_tool_quota'});
 assert.equal(calls.length,2);
 const denied=await free.freeTool({op:'vision',text:'What is shown?'},'fake',controller.signal,async()=>assert.fail('Must not call the provider'));
 assert.equal(denied.error,'consent');
});
