'use strict';
const {createHmac,createHash,timingSafeEqual}=require('node:crypto');
const root='https://api.liveavatar.com/v1/sessions/';
const equal=(a,b)=>timingSafeEqual(createHash('sha256').update(a).digest(),createHash('sha256').update(b).digest());
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
let lastStart=0;
async function provider(path,headers,body){const r=await fetch(root+path,{method:'POST',headers:{...headers,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:AbortSignal.timeout(20000)});const data=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(Error('LiveAvatar request rejected'),{status:r.status});return data.data||{};}
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(process.env.VERCEL_ENV!=='preview')return res.status(404).json({error:'preview_only'});
 const key=process.env.SB_LIVEAVATAR_API_KEY?.trim(),avatar=process.env.SB_LIVEAVATAR_ID?.trim(),code=process.env.SB_LIVEAVATAR_PREVIEW_CODE?.trim();
 const configured=!!(key&&uuid.test(avatar||'')&&code&&code.length>=16);
 if(req.method==='GET')return res.json({configured,sandbox:process.env.SB_LIVEAVATAR_SANDBOX==='1'});
 if(req.method!=='POST')return res.status(405).json({error:'method'});
 if(req.headers.origin!=='https://'+req.headers.host)return res.status(403).json({error:'origin'});
 if(!configured)return res.status(503).json({error:'liveavatar_not_configured'});
 const b=req.body||{};
 const receipt=id=>createHmac('sha256',key).update('lina-preview:'+id).digest('hex');
 if(b.action==='stop'){
  if(!uuid.test(b.sessionId||'')||typeof b.receipt!=='string'||b.receipt.length!==64||!equal(receipt(b.sessionId),b.receipt))return res.status(403).json({error:'session_receipt'});
  try{await provider('stop',{'X-API-KEY':key},{session_id:b.sessionId,reason:'USER_CLOSED'});return res.json({ok:true});}catch{return res.status(502).json({error:'stop_failed'});}
 }
 if(b.action!=='start'||b.consent!==true||typeof b.code!=='string'||b.code.length>256||!equal(b.code,code))return res.status(403).json({error:'preview_access'});
 if(Date.now()-lastStart<15000)return res.status(429).json({error:'session_throttle'});
 lastStart=Date.now();
 let id;
 try{
  const token=await provider('token',{'X-API-KEY':key},{mode:'LITE',avatar_id:avatar,is_sandbox:process.env.SB_LIVEAVATAR_SANDBOX==='1',max_session_duration:120,video_settings:{quality:'high',encoding:'H264'}});
  id=token.session_id;if(!uuid.test(id||'')||!token.session_token)throw Error('invalid session');
  const s=await provider('start',{Authorization:'Bearer '+token.session_token});
  if(s.session_id!==id||!s.livekit_client_token||!/^wss:\/\//.test(s.livekit_url||'')||!/^wss:\/\//.test(s.ws_url||''))throw Error('invalid session transport');
  return res.json({sessionId:id,receipt:receipt(id),livekitUrl:s.livekit_url,livekitToken:s.livekit_client_token,wsUrl:s.ws_url,maxDuration:Math.min(120,s.max_session_duration||120)});
 }catch(e){
  if(id&&uuid.test(id))await provider('stop',{'X-API-KEY':key},{session_id:id,reason:'SERVER_ERROR'}).catch(()=>{});
  console.warn('SB_LIVEAVATAR',e.status||'transport_error');
  return res.status(502).json({error:'liveavatar_start_failed',providerStatus:e.status||null});
 }
};
