'use strict';
const limits=new Map();let total=0,reset=0,probeAt=0,quotaUntil=0;const independentCooldown=new Map();
const model='gemini-3.8-flash-lite-tts';
const groqVoices=new Set(['noura','lulwa','aisha']);
const allowed=new Set(['Kore','Aoede',...groqVoices]);
function fail(res,status,error){console.warn('SB_TTS',error);return res.status(status).json({error});}
function quota(res,error,seconds){res.setHeader('Retry-After',String(seconds));console.warn('SB_TTS',error);return res.status(429).json({error,retryAfter:seconds});}
function wav(pcm,rate){const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(rate,24);h.writeUInt32LE(rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);return Buffer.concat([h,pcm]);}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 const probe=req.method==='GET'&&process.env.VERCEL_ENV==='preview'&&req.query?.probe==='1';
 if(req.method!=='POST'&&!probe)return fail(res,405,'method');
 if(!probe&&req.headers.origin!=='https://'+req.headers.host)return fail(res,403,'origin');

 const b=probe?{text:'هلا وسهلا، أنا مساعد سعودي بايت.',voice:'Kore',dialect:'ar-SA',consent:true}:req.body;
 if(!b||b.consent!==true||typeof b.text!=='string'||!b.text.trim()||b.text.length>1400||!allowed.has(b.voice)||(groqVoices.has(b.voice)&&b.dialect!=='ar-SA')||!['ar','ar-SA','en-US'].includes(b.dialect))return fail(res,400,'invalid_request');
 const now=Date.now();if(now>reset){total=0;reset=now+3600000;}if(probe&&now-probeAt<300000)return fail(res,429,'probe_limit');if(probe)probeAt=now;
 for(const [k,v] of limits)if(v.end<now)limits.delete(k);const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'unknown').split(',')[0];const v=limits.get(ip)||{n:0,end:now+60000};if(v.n>=4||total>=60||limits.size>1000)return quota(res,'voice_limit',Math.max(1,Math.ceil(((total>=60?reset:v.end)-now)/1000)));v.n++;total++;limits.set(ip,v);
 const independent=await independentVoice(b).catch(()=>null);if(independent){console.info('SB_TTS success',independent.provider);if(probe)return res.status(200).json({ok:true,provider:independent.provider,bytes:independent.audio.length});res.setHeader('X-SB-Voice-Provider',independent.provider);res.setHeader('Content-Type',independent.mime);return res.status(200).send(independent.audio);}
 if(!process.env.SB_AI_API_KEY)return fail(res,503,'not_configured');if(Date.now()<quotaUntil)return quota(res,'provider_quota',Math.max(1,Math.ceil((quotaUntil-Date.now())/1000)));
 try{
 // Send only the reply to TTS. Style instructions in the speech text may be spoken aloud.
 const payload={contents:[{parts:[{text:b.text.trim()}]}],generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:groqVoices.has(b.voice)?'Kore':b.voice}}}}};
 const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':process.env.SB_AI_API_KEY.trim()},body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)});
 const data=await r.json().catch(()=>({}));if(!r.ok){console.warn('SB_TTS provider',r.status,String(data.error?.status||''));if(r.status===429){const seconds=Math.max(300,Math.min(3600,Number(r.headers?.get('retry-after'))||300));quotaUntil=Date.now()+seconds*1000;return quota(res,'provider_quota',seconds);}return fail(res,502,r.status===404?'provider_model':r.status===400?'provider_request':'provider_unavailable');}
 const part=data.candidates?.[0]?.content?.parts?.find(p=>p.inlineData?.data);if(!part)return fail(res,502,'empty_audio');
 const mime=part.inlineData.mimeType||'';let audio=Buffer.from(part.inlineData.data,'base64');if(!audio.length||audio.length>3900000)return fail(res,502,'audio_size');
 if(audio.subarray(0,4).toString()!=='RIFF'){if(!/audio\/(?:L16|pcm)/i.test(mime))return fail(res,502,'audio_format');const rate=Number(mime.match(/rate=(\d+)/i)?.[1]||24000);if(rate<8000||rate>48000)return fail(res,502,'audio_format');audio=wav(audio,rate);}
 if(probe)return res.status(200).json({ok:true,voice:b.voice,bytes:audio.length});
 console.info('SB_TTS success','gemini');res.setHeader('X-SB-Voice-Provider','gemini');res.setHeader('Content-Type','audio/wav');return res.status(200).send(audio);
 }catch{return fail(res,502,'provider_unavailable');}
};
function xml(s){return s.replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[c]));}
async function independentVoice(b){
 const en=b.dialect==='en-US',region=String(process.env.SB_AZURE_SPEECH_REGION||'').trim().toLowerCase(),key=process.env.SB_AZURE_SPEECH_KEY;
 const azure=!!key&&/^[a-z][a-z0-9]{1,30}$/.test(region);
 const cf=en&&process.env.SB_CF_AI_TOKEN&&/^[a-f0-9]{32}$/i.test(String(process.env.SB_CF_ACCOUNT_ID||'').trim());
 const choices=[];if(b.dialect==='ar-SA'&&process.env.SB_GROQ_API_KEY)choices.push('groq');if(azure)choices.push('azure');if(cf)choices.push('cloudflare');
 for(const provider of choices){
 if(Date.now()<(independentCooldown.get(provider)||0))continue;
 try{
 if(provider==='groq'){const result=await groqSpeech(b);if(result)return result;continue;}
 let url,headers,body;
 if(provider==='azure'){const locale=en?'en-US':b.dialect==='ar-SA'?'ar-SA':'ar-EG';const voice=en?'en-US-JennyNeural':b.dialect==='ar-SA'?'ar-SA-ZariyahNeural':'ar-EG-SalmaNeural';url='https://'+region+'.tts.speech.microsoft.com/cognitiveservices/v1';headers={'Ocp-Apim-Subscription-Key':key.trim(),'Content-Type':'application/ssml+xml','X-Microsoft-OutputFormat':'audio-24khz-48kbitrate-mono-mp3','User-Agent':'SaudiByteAI'};body='<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="'+locale+'"><voice name="'+voice+'">'+xml(b.text.trim())+'</voice></speak>';}
 else{url='https://api.cloudflare.com/client/v4/accounts/'+process.env.SB_CF_ACCOUNT_ID.trim()+'/ai/run/@cf/deepgram/aura-1';headers={Authorization:'Bearer '+process.env.SB_CF_AI_TOKEN.trim(),'Content-Type':'application/json'};body=JSON.stringify({text:b.text.trim(),speaker:'asteria',encoding:'mp3'});}
 const r=await fetch(url,{method:'POST',headers,body,signal:AbortSignal.timeout(7000)});
 if(!r.ok){console.warn('SB_TTS independent',provider,r.status);independentCooldown.set(provider,Date.now()+(r.status===429?300000:60000));continue;}
 const mime=String(r.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();if(!['audio/mpeg','audio/mp3','application/octet-stream','audio/wav','audio/x-wav'].includes(mime))throw Error('audio_type');
 const audio=Buffer.from(await r.arrayBuffer());if(audio.length<4||audio.length>3900000)throw Error('audio_size');const wav=audio.subarray(0,4).toString()==='RIFF',mp3=audio.subarray(0,3).toString()==='ID3'||(audio[0]===255&&(audio[1]&224)===224);if(!wav&&!mp3)throw Error('audio_format');return {provider,audio,mime:wav?'audio/wav':'audio/mpeg'};
 }catch{console.warn('SB_TTS independent',provider,'unavailable');independentCooldown.set(provider,Date.now()+60000);}
 }return null;
}

function groqChunks(text){
 const parts=[];let rest=text.trim();
 while(rest.length){let n=Math.min(200,rest.length);
 if(rest.length>n){if(/[\uD800-\uDBFF]/.test(rest[n-1]))n--;const window=rest.slice(0,n);const cut=Math.max(window.lastIndexOf(' '),window.lastIndexOf('،')+1,window.lastIndexOf('.')+1,window.lastIndexOf('؟')+1,window.lastIndexOf('!')+1);if(cut>=80)n=cut;}
 parts.push(rest.slice(0,n).trim());rest=rest.slice(n).trim();}
 return parts.filter(Boolean);
}
function pcmFromWav(buf){
 if(buf.length<44||buf.subarray(0,4).toString()!=='RIFF'||buf.subarray(8,12).toString()!=='WAVE')throw Error('wav_header');
 let fmt=null,pcm=null;for(let p=12;p+8<=buf.length;){const id=buf.subarray(p,p+4).toString(),n=buf.readUInt32LE(p+4),start=p+8;if(start+n>buf.length)throw Error('wav_chunk');if(id==='fmt '){if(n<16)throw Error('wav_fmt');fmt={format:buf.readUInt16LE(start),channels:buf.readUInt16LE(start+2),rate:buf.readUInt32LE(start+4),bits:buf.readUInt16LE(start+14)};}if(id==='data')pcm=buf.subarray(start,start+n);p=start+n+(n%2);}
 if(!fmt||fmt.format!==1||fmt.channels!==1||fmt.bits!==16||fmt.rate<8000||fmt.rate>48000||!pcm?.length||pcm.length%2)throw Error('wav_format');return {rate:fmt.rate,pcm};
}
async function groqSpeech(b){
 const key=process.env.SB_GROQ_API_KEY?.trim();if(!key)return null;
 const chunks=groqChunks(b.text);if(!chunks.length||chunks.length>12)return null;
 const signal=AbortSignal.timeout(15000),voice=groqVoices.has(b.voice)?b.voice:'noura';
 let failure=0;
 const parts=await Promise.all(chunks.map(async input=>{const r=await fetch('https://api.groq.com/openai/v1/audio/speech',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({model:'canopylabs/orpheus-arabic-saudi',input,voice,response_format:'wav'}),signal});if(!r.ok){failure=r.status;if(r.status===429){const sec=Math.max(60,Math.min(3600,Number(r.headers.get('retry-after'))||300));independentCooldown.set('groq',Date.now()+sec*1000);}return null;}const buf=Buffer.from(await r.arrayBuffer());if(buf.length>3900000)throw Error('audio_size');return pcmFromWav(buf);}));
 if(failure||parts.some(x=>!x)){console.warn('SB_TTS independent','groq',failure||'empty');if(!independentCooldown.has('groq')||Date.now()>=independentCooldown.get('groq'))independentCooldown.set('groq',Date.now()+60000);return null;}
 const rate=parts[0].rate;if(parts.some(x=>x.rate!==rate))throw Error('wav_rate');const size=parts.reduce((n,x)=>n+x.pcm.length,0);if(size>3800000)throw Error('audio_size');return {provider:'groq',mime:'audio/wav',audio:wav(Buffer.concat(parts.map(x=>x.pcm)),rate)};
}
