const assert=require('node:assert/strict');
const route=require('../api/sb-ai-voice');
const upstream=fetch;
global.fetch=async(url,options)=>{
 if(url.includes('googleapis'))return new Response(null,{status:429,headers:{'retry-after':'60'}});
 const response=await upstream(url,options);
 if(!response.ok){
  const data=await response.clone().json().catch(()=>null);
  console.log('SB_GROQ_VERIFY_STATUS',response.status,data?.error?.code||'unknown');
 }
 return response;
};
(async()=>{
 const res={headers:{},setHeader(k,v){this.headers[k]=v;},status(code){this.code=code;return this;},send(body){this.body=body;},json(body){this.body=body;}};
 await route({method:'POST',headers:{origin:'https://preview.test',host:'preview.test'},body:{text:'مرحبًا، هذا اختبار قصير لخدمة الصوت العربية.',voice:'Aoede',dialect:'ar-SA',consent:true}},res);
 assert.equal(res.code,200,'Arabic fallback must return audio: '+JSON.stringify(res.body?.error||res.code));
 assert.equal(res.headers['X-SB-Voice-Provider'],'groq');
 assert.equal(res.body.toString('ascii',0,4),'RIFF');
 assert.ok(res.body.length>24000);
 console.log('SB_GROQ_LIVE_ARABIC_OK',res.body.length);
})().catch(error=>{console.error(error.message);process.exitCode=1;});
