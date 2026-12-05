'use strict';

const assert=require('node:assert/strict');
const test=require('node:test');
const {productURL,readProduct,compareProducts}=require('../lib/nexus-retail.cjs');
const {observed}=require('../lib/nexus-provider-meter.cjs');
const {imageSettings}=require('../lib/nexus-image-settings.cjs');

test('retail links are confined to specific product paths; quote must match the exact variant and SAR',()=>{
  const input='https://www.jarir.com/sa-en/fixture-223355.html?private=omit#anchor';
  const {url}=productURL(input);
  assert.equal(url.href,'https://www.jarir.com/sa-en/fixture-223355.html');
  for(const bad of ['http://www.jarir.com/sa-en/fixture-223355.html','https://www.jarir.com.evil.invalid/sa-en/fixture-223355.html',
    'https://name@www.jarir.com/sa-en/fixture-223355.html','https://www.extra.com:4433/en-sa/products/p/100373224','https://www.extra.com/en-sa/checkout']){
    assert.throws(()=>productURL(bad));
  }
  const product={'@type':'Product',name:'Fixture',mpn:'MYDQ3AH/A',url:url.href,
    offers:{price:'220.50',priceCurrency:'SAR',availability:'https://schema.org/InStock'}};
  const card=row=>'<script type="application/ld+json">'+JSON.stringify({'@graph':[{'@type':'ProductGroup',hasVariant:[row]}]})+'</script>';
  assert.equal(readProduct(card(product),url).price,220.5);
  assert.equal(readProduct(card({...product,url:'https://www.jarir.com/sa-en/wrong-8833.html'}),url),null);
  assert.equal(readProduct(card({...product,offers:{...product.offers,priceCurrency:'USD'}}),url),null);
});

test('image credentials stay separate from chat configuration and metrics omit unreported values',()=>{
  assert.equal(imageSettings({SB_IMAGE_ENABLED:'true',SB_AI_API_KEY:'text-key'}).available,false);
  const edit=imageSettings({SB_IMAGE_ENABLED:'true',SB_IMAGE_GEMINI_API_KEY:'image-key',SB_IMAGE_GEMINI_MODEL:'models/gemini-fixture',SB_CF_ACCOUNT_ID:'ab'.repeat(16),SB_CF_AI_TOKEN:'worker-key'});
  assert.equal(edit.available,true);
  assert.equal(edit.model,'gemini-fixture');
  assert.deepEqual(imageSettings({VERCEL_ENV:'preview',SB_IMAGE_ENABLED:'true',SB_IMAGE_GEMINI_API_KEY:'image-key',SB_CF_ACCOUNT_ID:'invalid',SB_CF_AI_TOKEN:'worker-key'}).missing,['cloudflare_account']);
  assert.deepEqual(observed({headers:new Headers({'x-ratelimit-remaining-requests':'0','retry-after':'17'})},{total_tokens:321}),{requestsLeft:0,tokensLeft:null,tokens:321,retryAfter:17});
});

test('retail recovery follows only the same retailer and product identifier',async()=>{
  const jarir='https://www.jarir.com/sa-en/old-product-223355.html';
  const canonical='https://www.jarir.com/sa-en/new-product-223355.html';
  const extra='https://www.extra.com/en-sa/phones/p/100373224';
  const prior=global.fetch;
  let redirect=canonical;
  const calls=[];
  global.fetch=async url=>{
    calls.push(url.href);
    if(url.href===jarir)return new Response(null,{status:302,headers:{Location:redirect}});
    const body={'@type':'Product',name:'Test phone',mpn:'MATCH',url:url.href,offers:{price:99,priceCurrency:'SAR'}};
    return new Response('<script type="application/ld+json">'+JSON.stringify(body)+'</script>',{headers:{'Content-Type':'text/html'}});
  };
  try{
    const exact=await compareProducts([jarir,extra]);
    assert.equal(exact.matches,true);
    assert.equal(exact.offers[0].url,canonical);
    redirect='https://www.jarir.com/sa-en/other-product-223356.html';
    assert.equal((await compareProducts([jarir,extra])).offers[0].error,'retailer_unavailable');
    redirect='https://www.extra.com/en-sa/phones/p/223355';
    assert.equal((await compareProducts([jarir,extra])).offers[0].error,'retailer_unavailable');
    assert(!calls.includes(redirect));
    calls.length=0;
    const snapshot=await compareProducts([jarir,extra],true);
    assert.deepEqual(calls,[extra]);
    assert.equal(snapshot.offers[0].error,'local_snapshot');
    assert.equal(snapshot.matches,false);
  }finally{global.fetch=prior;}
});

test('image editing requires explicit attachment consent and Gemini approval before multipart upload',async()=>{
  const restore={...process.env},fetchBefore=global.fetch;
  const sharp=require('sharp');
  const PNG=await sharp({create:{width:20,height:10,channels:3,background:'#4266ab'}}).png().toBuffer();
  const JPG=await sharp(PNG).jpeg().toBuffer();
  const calls=[];
  Object.assign(process.env,{SB_IMAGE_ENABLED:'true',SB_IMAGE_GEMINI_API_KEY:'fixture',SB_IMAGE_GEMINI_MODEL:'gemini-fixture',SB_CF_ACCOUNT_ID:'ab'.repeat(16),SB_CF_AI_TOKEN:'worker-fixture'});
  const handler=require('../api/sb-ai-image');
  const original={prompt:'Change background to violet',lang:'en',imageMode:true,operation:'edit',consent:true,attachment:{mime:'image/png',data:PNG.toString('base64')}};
  let decision='BLOCK';
  global.fetch=async (url,options)=>{
    const host=new URL(url).hostname;calls.push(host);
    if(host==='generativelanguage.googleapis.com'){
      assert(JSON.parse(options.body).contents[0].parts[1].inlineData.data.length>0);
      return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text:decision}]}}]});
    }
    assert.equal(host,'api.cloudflare.com');
    assert(url.endsWith('/flux-2-klein-4b'));
    assert.equal(options.body.get('input_image_0').type,'image/jpeg');
    return Response.json({success:true,result:{image:JPG.toString('base64')}});
  };
  const invoke=async body=>{
    const res={code:200,headers:{},setHeader(k,v){this.headers[k]=v;},status(code){this.code=code;return this;},json(data){this.data=data;},send(data){this.data=data;}};
    await handler({method:'POST',headers:{origin:'https://preview.invalid',host:'preview.invalid'},body},res);
    return res;
  };
  try{
    assert.equal((await invoke(original)).code,400);
    assert.deepEqual(calls,[]);
    process.env.SB_CF_AI_TOKEN='invalid\nworker';
    assert.equal((await invoke({...original,attachmentConsent:true})).data.error,'image_provider_auth');
    assert.deepEqual(calls,[]);
    process.env.SB_CF_AI_TOKEN='worker-fixture';
    assert.equal((await invoke({...original,attachmentConsent:true})).data.error,'image_blocked');
    assert.deepEqual(calls,['generativelanguage.googleapis.com']);
    decision='ALLOW';
    const finished=await invoke({...original,attachmentConsent:true});
    assert.equal(finished.code,200);
    assert.equal(finished.headers['Content-Type'],'image/jpeg');
    assert.equal(finished.data[0],255);
    assert.equal(calls.at(-1),'api.cloudflare.com');
  }finally{
    global.fetch=fetchBefore;
    for(const key of Object.keys(process.env))if(!(key in restore))delete process.env[key];
    Object.assign(process.env,restore);
  }
});
