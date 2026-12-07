'use strict';

const assert=require('node:assert/strict');
const {test}=require('node:test');
const sharp=require('sharp');
const handler=require('../api/sb-ai-image.js');

test('the existing image route reviews Arabic prompts and the selected image before editing',async(t)=>{
  t.mock.method(console,'info',()=>{});
  t.mock.method(console,'warn',()=>{});
  Object.assign(process.env,{
    SB_IMAGE_ENABLED:'true',SB_IMAGE_GEMINI_MODEL:'test-model',SB_IMAGE_GEMINI_API_KEY:'test-key',
    SB_CF_ACCOUNT_ID:'0'.repeat(32),SB_CF_AI_TOKEN:'test-token'
  });

  const output=await sharp({create:{width:64,height:48,channels:3,background:'#910b0b'}}).jpeg().toBuffer();
  const calls=[];
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    calls.push({url,body:options.body});
    if(url.includes('generativelanguage.googleapis.com')){
      return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:'ALLOW'}]}}]})};
    }
    return new Response(JSON.stringify({success:true,result:{image:output.toString('base64')}}));
  });

  async function run(body){
    const headers={};
    const res={
      setHeader(name,value){headers[name]=value;},
      status(code){this.code=code;return this;},
      json(data){this.result=data;return this;},
      send(bytes){this.result=bytes;return this;}
    };
    await handler({method:'POST',headers:{origin:'https://example.test',host:'example.test'},body},res);
    return {code:res.code,result:res.result,headers};
  }

  const prompt='أنشئ لوحة لمنارة على ساحل صخري';
  const image=await run({prompt,lang:'ar',imageMode:true,consent:true,operation:'generate'});
  assert.equal(image.code,200);
  assert.deepEqual(image.result,output);
  assert.equal(JSON.parse(calls[1].body).prompt,prompt);
  assert.equal(calls[1].url.endsWith('flux-1-schnell'),true);

  const edit='عدّل الصورة واجعل الخلفية رمادية';
  const input={prompt:edit,lang:'ar',imageMode:true,consent:true,operation:'edit',attachment:{mime:'image/jpeg',data:image.result.toString('base64')}};
  const rejected=await run(input);
  assert.equal(rejected.result.error,'invalid_attachment');
  assert.equal(calls.length,2);

  const edited=await run({...input,attachmentConsent:true});
  assert.equal(edited.code,200);
  assert.equal(edited.headers['Content-Type'],'image/jpeg');
  const parts=JSON.parse(calls[2].body).contents[0].parts;
  assert.equal(JSON.parse(parts[0].text).image_description,edit);
  assert.equal(parts[1].inlineData.mimeType,'image/jpeg');
  assert(calls[3].body instanceof FormData);
  assert.equal(calls[3].body.get('prompt'),edit);
  assert.equal(calls[3].body.get('input_image_0').type,'image/jpeg');
  assert.equal(calls[3].url.endsWith('flux-2-klein-4b'),true);
});
