'use strict';

const {permitsRealtime,voiceInput,serveRealtimeVoice}=require('../lib/lina-realtime.cjs');
const limits=new Map();
let hourEnd=0,total=0;

module.exports=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  const fail=(status,error)=>res.status(status).json({error});
  if(!permitsRealtime(req,process.env.VERCEL_ENV))return fail(404,'unavailable');
  if(req.method!=='POST')return fail(405,'method');
  if(req.headers.origin!=='https://'+req.headers.host)return fail(403,'origin');
  if(req.body&&(req.body.engine!==undefined||req.body.provider!==undefined||req.body.voice!==undefined)){
    return fail(400,'invalid_request');
  }
  const input=voiceInput(req.body);
  if(!input)return fail(400,'invalid_request');

  const now=Date.now();
  if(now>=hourEnd){hourEnd=now+3600000;total=0;}
  for(const [ip,entry] of limits)if(entry.end<=now)limits.delete(ip);
  const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'unknown').split(',')[0];
  const window=limits.get(ip)||{count:0,end:now+60000};
  if(total>=30||window.count>=6){
    const reset=total>=30?hourEnd:window.end;
    res.setHeader('Retry-After',String(Math.max(1,Math.ceil((reset-now)/1000))));
    return fail(429,'voice_limit');
  }
  window.count++;
  total++;
  limits.set(ip,window);

  const {warmKokoro,synthesizeKokoro}=await import('../scripts/kokoro-server.mjs');
  const {openVoiceModel}=require('./sb-ai-beta.js');
  return serveRealtimeVoice(res,input,{
    openModel:(turn,signal)=>openVoiceModel({...turn,verifiedSiteMode:true},signal),
    preparedReplies:true,
    audioWindowMs:36000,
    warm:()=>warmKokoro('af_heart','preview'),
    synthesize:(text,signal,options)=>synthesizeKokoro(text,'af_heart',signal,{...options,profile:'preview'})
  });
};
