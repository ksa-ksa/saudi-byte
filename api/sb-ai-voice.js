'use strict';
const meter=require('../lib/nexus-provider-meter.cjs');
const {permitsRealtime,voiceInput,serveRealtimeVoice}=require('../lib/lina-realtime.cjs');
let realtimeTotal=0;
const limits=new Map();let total=0,reset=0,probeAt=new Map(),quotaUntil=0;const independentCooldown=new Map();
const model='gemini-3.8-flash-lite-tts';
const allowed=new Set(['Kore','Aoede']);
const saudiVoices=new Set(['aisha','lulwa','noura']);
const arabicVoices = {
 Aoede: 'Natural Saudi Arabic pronunciation. Warm, friendly, and composed with clear articulation, a relaxed conversational pace, and gentle pauses at punctuation.',
};
const arabicSample = 'يا هلا بك في سعودي بايت! يسعدني أساعدك. قل لي وش تبي، ونبدأ مع بعض خطوة بخطوة.';
function fail(res,status,error){console.warn('SB_TTS',error);return res.status(status).json({error});}
function quota(res,error,seconds){res.setHeader('Retry-After',String(seconds));console.warn('SB_TTS',error);return res.status(429).json({error,retryAfter:seconds});}
function wav(pcm,rate){const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);return Buffer.concat([h,pcm]);}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 const probe=req.method==='GET'&&process.env.VERCEL_ENV==='preview'&&req.query?.probe==='1';
 if(req.method!=='POST'&&!probe)return fail(res,405,'method');
 if(!probe&&req.headers.origin!=='https://'+req.headers.host)return fail(res,403,'origin');

 const probeArabic=probe&&req.query.dialect==='ar-SA';
 const probeVoice='Aoede';
 const b=probe
  ? (probeArabic?{text:arabicSample,voice:probeVoice,dialect:'ar-SA',consent:true}:{text:'Hello, welcome to Saudi Byte.',voice:'Kore',dialect:'en-US',consent:true})
  : req.body;
 const live=b?.operation==='realtime'||b?.operation==='playback';
 if(live&&!permitsRealtime(req,process.env.VERCEL_ENV))return fail(res,404,'unavailable');
 const input=live?voiceInput(b):null;
 if(live&&!input)return fail(res,400,'invalid_request');
 const isArabic=b?.dialect==='ar-SA';
 if(!live&&(!b||b.consent!==true||typeof b.text!=='string'||!b.text.trim()||b.text.length>(isArabic?1800:1400)))return fail(res,400,'invalid_request');
 if(isArabic){
  if(!Object.hasOwn(arabicVoices,b.voice))return fail(res,400,'invalid_request');
 }else if(!live&&(!allowed.has(b.voice)||b.dialect!=='en-US'||/\p{Script=Arabic}/u.test(b.text)))return fail(res,400,'invalid_request');
 const now=Date.now();if(now>reset){total=0;realtimeTotal=0;reset=now+3600000;}if(probe){
  const key=b.dialect+':'+b.voice;
  if(now-(probeAt.get(key)||0)<300000)return fail(res,429,'probe_limit');
  probeAt.set(key,now);
 }
 for(const [k,v] of limits)if(v.end<now)limits.delete(k);const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'unknown').split(',')[0];const v=limits.get(ip)||{n:0,end:now+60000};if(total>=60||limits.size>1000)return quota(res,'site_voice_limit',Math.max(1,Math.ceil((reset-now)/1000)));
 if(live&&realtimeTotal>=30)return quota(res,'site_voice_limit',Math.max(1,Math.ceil((reset-now)/1000)));
 if(v.n>=(live?6:8))return quota(res,'voice_limit',Math.max(1,Math.ceil((v.end-now)/1000)));v.n++;total++;limits.set(ip,v);
 if(live){
  realtimeTotal++;
  const {warmKokoro,synthesizeKokoro}=await import('../scripts/kokoro-server.mjs');
  const {openVoiceModel}=require('./sb-ai-beta.js');
  return serveRealtimeVoice(res,input,{
   openModel:openVoiceModel,
   warm:()=>warmKokoro('af_heart'),
   synthesize:(text,signal)=>synthesizeKokoro(text,'af_heart',signal)
  });
 }
 if(b.engine==='omni-groq'){
  if(!isArabic)return fail(res,400,'invalid_request');
  return omniSaudiVoice(b,res);
 }
 if(b.engine==='kokoro'){
  if(isArabic||b.text.length>900)return fail(res,400,'invalid_request');
  try{
   const {synthesizeKokoro}=await import('../scripts/kokoro-server.mjs');
   const audio=await synthesizeKokoro(b.text,'af_heart');
   res.setHeader('X-SB-Voice-Provider','kokoro');
   meter.emit(res,'kokoro');
   res.setHeader('Content-Type','audio/wav');
   res.setHeader('Content-Length',String(audio.length));
   res.statusCode=200;
   return res.end(audio);
  }catch(error){
   if(error.code==='kokoro_busy')return quota(res,'voice_limit',5);
   console.warn('SB_TTS Kokoro unavailable',error.code||error.name,String(error.cause?.message||error.message).slice(0,200));
   return fail(res,502,'provider_unavailable');
  }
 }
 if(isArabic)return arabicVoice(b,probe,probe&&req.query.sample==='1',res);
 const independent=await independentVoice(b).catch(()=>null);if(independent){console.info('SB_TTS success',independent.provider);if(probe)return res.status(200).json({ok:true,provider:independent.provider,bytes:independent.audio.length});res.setHeader('X-SB-Voice-Provider',independent.provider);res.setHeader('Content-Type',independent.mime);return res.status(200).send(independent.audio);}
 const unavailable=()=>quota(res,'provider_quota',Math.max(1,Math.ceil((quotaUntil-Date.now())/1000)));if(!process.env.SB_AI_API_KEY)return fail(res,503,'not_configured');if(Date.now()<quotaUntil)return unavailable();
 try{
 // Send only the reply to TTS. Style instructions in the speech text may be spoken aloud.
 const payload={contents:[{parts:[{text:b.text.trim()}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:b.voice}}}}};
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':process.env.SB_AI_API_KEY.trim()},body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)});
 const data=await r.json().catch(()=>({}));if(!r.ok){console.warn('SB_TTS provider',r.status,String(data.error?.status||''));if(r.status===429){const seconds=Math.max(300,Math.min(3600,Number(r.headers?.get('retry-after'))||300));quotaUntil=Date.now()+seconds*1000;return unavailable();}return fail(res,502,r.status===404?'provider_model':r.status===400?'provider_request':'provider_unavailable');}
 const part=data.candidates?.[0]?.content?.parts?.find(p=>p.inlineData?.data);if(!part)return fail(res,502,'empty_audio');
 const mime=part.inlineData.mimeType||'';let audio=Buffer.from(part.inlineData.data,'base64');if(!audio.length||audio.length>3900000)return fail(res,502,'audio_size');
 if(audio.subarray(0,4).toString()!=='RIFF'){if(!/audio\/(?:L16|pcm)/i.test(mime))return fail(res,502,'audio_format');const rate=Number(mime.match(/rate=(\d+)/i)?.[1]||24000);if(rate<8000||rate>48000)return fail(res,502,'audio_format');audio=wav(audio,rate);}
 if(probe)return res.status(200).json({ok:true,voice:b.voice,bytes:audio.length});
 console.info('SB_TTS success','gemini');res.setHeader('X-SB-Voice-Provider','gemini');res.setHeader('Content-Type','audio/wav');return res.status(200).send(audio);
 }catch{return fail(res,502,'provider_unavailable');}
};
async function omniSaudiVoice(body,res){
 const key=process.env.SB_GROQ_API_KEY?.trim();
 if(process.env.VERCEL_ENV!=='preview'||!key)return fail(res,503,'not_configured');
 const input=body.text.trim();
 const voice=body.saudiVoice??'noura';
 if(input.length>190||!saudiVoices.has(voice))return fail(res,400,'invalid_request');
 const client=new AbortController();
 res.once?.('close',()=>{if(!res.writableEnded)client.abort();});
 try{
  const response=await fetch('https://api.groq.com/openai/v1/audio/speech',{
   method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
   body:JSON.stringify({
    model:'canopylabs/orpheus-arabic-saudi',voice,input,response_format:'wav'
   }),signal:AbortSignal.any([client.signal,AbortSignal.timeout(15000)])
  });
  const metric=meter.observed(response);
  meter.emit(res,'groq_voice',metric);
  if(response.status===429)return quota(res,'provider_quota',Math.max(5,Math.min(600,metric.retryAfter??60)));
  if(!response.ok)return fail(res,502,response.status===401||response.status===403?'provider_auth':'provider_unavailable');
  const data=Buffer.from(await response.arrayBuffer());
  if(data.length<45||data.length>2500000||data.toString('ascii',0,4)!=='RIFF'||data.toString('ascii',8,12)!=='WAVE')return fail(res,502,'audio_format');
  res.setHeader('X-SB-Voice-Provider','groq_orpheus');
  res.setHeader('Content-Type','audio/wav');
  return res.status(200).send(data);
 }catch{
  if(!client.signal.aborted)return fail(res,502,'provider_unavailable');
 }
}
async function arabicVoice(input,probe,sample,res){
 let audio,provider='gemini';
 try{audio=await geminiArabic(input);}
 catch(error){
  provider='groq';
  try{audio=await groqArabic(input);}
  catch(fallbackError){
   const errors=[error.message,fallbackError.message];
   if(errors.includes('provider_quota')&&errors.every(code=>code==='provider_quota'||code==='not_configured')){
    const until=Math.min(...[
     error.message==='provider_quota'?quotaUntil:Infinity,
     fallbackError.message==='provider_quota'?independentCooldown.get('groq-ar'):Infinity,
    ]);
    return quota(res,'provider_quota',Math.max(1,Math.ceil((until-Date.now())/1000)));
   }
   return fail(res,error.message==='not_configured'&&fallbackError.message==='not_configured'?503:502,'provider_unavailable');
  }
 }
 console.info('SB_TTS Arabic success',provider);
 res.setHeader('X-SB-Voice-Provider',provider);
 if(probe&&!sample)return res.status(200).json({ok:true,provider,voice:input.voice,bytes:audio.length});
 res.setHeader('Content-Type','audio/wav');
 return res.status(200).send(audio);
}
async function geminiArabic({text,voice}){
 const key=process.env.SB_AI_API_KEY?.trim();
 if(!key)throw Error('not_configured');
 if(Date.now()<quotaUntil)throw Error('provider_quota');
 const payload={
  model,
  store:false,
  input:[{type:'user_input',content:[{
   type:'text',text:text.trim().replace(/[<>]/g,' '),
   annotations:[{type:'speech_metadata',style:arabicVoices[voice]}],
  }]}],
  response_format:{type:'audio',mime_type:'audio/l16',sample_rate:24000},
  generation_config:{speech_config:[{voice}]},
 };
  const response=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{
   method:'POST',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},
   body:JSON.stringify(payload),signal:AbortSignal.timeout(10000),
  });
  if(!response.ok){
   console.warn('SB_TTS Arabic provider',response.status);
   if(response.status===429){
    const seconds=Math.max(60,Math.min(3600,Number(response.headers.get('retry-after'))||300));
    quotaUntil=Date.now()+seconds*1000;
    throw Error('provider_quota');
   }
   throw Error(response.status===400?'provider_request':response.status===404?'provider_model':'provider_unavailable');
  }
  const data=await response.json();
  const part=data.steps?.filter(step=>step.type==='model_output').flatMap(step=>step.content||[]).findLast(item=>item.type==='audio');
  if(typeof part?.data!=='string'||part.data.length>5_200_000)throw Error('empty_audio');
  const pcm=Buffer.from(part.data,'base64');
  if(!pcm.length||pcm.length%2||pcm.length>3_900_000)throw Error('audio_size');
  const hasWavHeader=pcm.subarray(0,4).toString()==='RIFF'&&pcm.subarray(8,12).toString()==='WAVE';
  if(!hasWavHeader&&!/^audio\/(?:l16|pcm)(?:;|$)/i.test(part.mime_type||''))throw Error('audio_format');
  return hasWavHeader?pcm:wav(pcm,24000);
}

async function groqArabic({text,voice}){
 const key=process.env.SB_GROQ_API_KEY?.trim();
 if(!key)throw Error('not_configured');
 if(Date.now()<(independentCooldown.get('groq-ar')||0))throw Error('provider_quota');
 const pieces=text.trim().match(/.{1,200}(?:\s|$)|.{1,200}/gs);
 const deadline=AbortSignal.timeout(12000);
 const pcm=[];
 for(let start=0;start<pieces.length;start+=3){
  const batch=await Promise.all(pieces.slice(start,start+3).map(async piece=>{
   const response=await fetch('https://api.groq.com/openai/v1/audio/speech',{
    method:'POST',
    headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify({model:'canopylabs/orpheus-arabic-saudi',input:piece.trim(),voice:'noura',response_format:'wav'}),
    signal:deadline,
   });
   if(response.status===429){
    const seconds=Math.max(30,Math.min(3600,Number(response.headers.get('retry-after'))||60));
    independentCooldown.set('groq-ar',Date.now()+seconds*1000);
    throw Error('provider_quota');
   }
   if(!response.ok)throw Error('provider_unavailable');
   return readSpeechPcm(Buffer.from(await response.arrayBuffer()));
  }));
  pcm.push(...batch);
 }
 const audio=Buffer.concat(pcm.map((part,index)=>trimPcmBoundary(part,index>0,index+1<pcm.length)));
 if(audio.length>3900000)throw Error('audio_size');
 return wav(audio,24000);
}
function trimPcmBoundary(pcm,trimStart,trimEnd){
 const window=480,keep=3840;
 const silent=(from,to)=>{
  let energy=0;
  for(let offset=from;offset<to;offset+=2)energy+=pcm.readInt16LE(offset)**2;
  return energy/((to-from)/2)<100**2;
 };
 let start=0,end=pcm.length;
 if(trimStart)while(start+window<end&&silent(start,start+window))start+=window;
 if(trimEnd)while(end-window>start&&silent(end-window,end))end-=window;
 return pcm.subarray(Math.max(0,start-keep),Math.min(pcm.length,end+keep));
}
function readSpeechPcm(audio){
 if(audio.length<44||audio.length>3900044||audio.toString('ascii',0,4)!=='RIFF'||audio.toString('ascii',8,12)!=='WAVE')throw Error('audio_format');
 let format=false,data;
 for(let offset=12;offset+8<=audio.length;){
  const type=audio.toString('ascii',offset,offset+4),declaredSize=audio.readUInt32LE(offset+4),start=offset+8;
  // Groq can stream WAV with unknown RIFF and data lengths. The buffered bytes give the final size.
  const size=type==='data'&&declaredSize===0xffffffff&&audio.readUInt32LE(4)===0xffffffff?audio.length-start:declaredSize;
  if(size>audio.length-start)throw Error('audio_format');
  if(type==='fmt '&&size>=16)format=audio.readUInt16LE(start)===1&&audio.readUInt16LE(start+2)===1&&audio.readUInt32LE(start+4)===24000&&audio.readUInt16LE(start+14)===16;
  if(type==='data')data=audio.subarray(start,start+size);
  offset=start+size+(size%2);
 }
 if(!format||!data?.length||data.length%2)throw Error('audio_format');
 return data;
}
function xml(s){return s.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));}
async function independentVoice(b){
 const region=String(process.env.SB_AZURE_SPEECH_REGION||'').trim().toLowerCase(),key=process.env.SB_AZURE_SPEECH_KEY;
 const azure=!!key&&/^[a-z][a-z0-9]{1,30}$/.test(region);
 const cf=process.env.SB_CF_AI_TOKEN&&/^[a-f0-9]{32}$/i.test(String(process.env.SB_CF_ACCOUNT_ID||'').trim());
 const choices=[];if(azure)choices.push('azure');if(cf)choices.push('cloudflare');
 for(const provider of choices){
 if(Date.now()<(independentCooldown.get(provider)||0))continue;
 try{
 let url,headers,body;
 if(provider==='azure'){const locale='en-US',voice='en-US-JennyNeural';url='https://'+region+'.tts.speech.microsoft.com/cognitiveservices/v1';headers={'Ocp-Apim-Subscription-Key':key.trim(),'Content-Type':'application/ssml+xml','X-Microsoft-OutputFormat':'audio-24khz-48kbitrate-mono-mp3','User-Agent':'SaudiByteAI'};body='<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="'+locale+'"><voice name="'+voice+'">'+xml(b.text.trim())+'</voice></speak>';}
 else{url='https://api.cloudflare.com/client/v4/accounts/'+process.env.SB_CF_ACCOUNT_ID.trim()+'/ai/run/@cf/deepgram/aura-1';headers={Authorization:'Bearer '+process.env.SB_CF_AI_TOKEN.trim(),'Content-Type':'application/json'};body=JSON.stringify({text:b.text.trim(),speaker:'asteria',encoding:'mp3'});}
 const r=await fetch(url,{method:'POST',headers,body,signal:AbortSignal.timeout(7000)});
 if(!r.ok){console.warn('SB_TTS independent',provider,r.status);independentCooldown.set(provider,Date.now()+(r.status===429?300000:60000));continue;}
 const mime=String(r.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();if(!['audio/mpeg','audio/mp3','application/octet-stream','audio/wav','audio/x-wav'].includes(mime))throw Error('audio_type');
 const audio=Buffer.from(await r.arrayBuffer());if(audio.length<4||audio.length>3900000)throw Error('audio_size');const wav=audio.subarray(0,4).toString()==='RIFF',mp3=audio.subarray(0,3).toString()==='ID3'||(audio[0]===255&&(audio[1]&224)===224);if(!wav&&!mp3)throw Error('audio_format');return {provider,audio,mime:wav?'audio/wav':'audio/mpeg'};
 }catch(e){const safe=['wav_header','wav_chunk','wav_fmt','wav_format','wav_rate','audio_size','audio_type'].includes(e?.message)?e.message:'unavailable';console.warn('SB_TTS independent',provider,safe);independentCooldown.set(provider,Date.now()+60000);}
 }return null;
}
