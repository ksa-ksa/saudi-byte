const assert=require('node:assert/strict');
const route=require('../api/sb-ai-voice');
console.log('SB_GROQ_VERIFY_BINDING',Boolean(process.env.SB_GROQ_API_KEY));
process.env.SB_AI_API_KEY='mock-only';
const upstream=fetch;
global.fetch=async(url,options)=>{
 if(url.includes('googleapis'))return new Response(null,{status:429,headers:{'retry-after':'60'}});
 const response=await upstream(url,options);
 if(response.ok){
  const bytes=Buffer.from(await response.clone().arrayBuffer());
  console.log('SB_GROQ_VERIFY_WAV',response.headers.get('content-type'),bytes.length,bytes.length>36?[bytes.toString('ascii',0,4),bytes.readUInt16LE(22),bytes.readUInt32LE(24),bytes.readUInt32LE(4)]:[]);
 }else{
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
