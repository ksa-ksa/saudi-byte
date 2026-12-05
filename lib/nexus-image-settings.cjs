'use strict';

function imageSettings(env=process.env){
  const imageKey=(env.SB_IMAGE_GEMINI_API_KEY||'').trim();
  const key=imageKey||(env.SB_AI_API_KEY||'').trim();
  const previewDefault=env.VERCEL_ENV==='preview'&&imageKey?'gemini-3.5-flash-lite':'';
  const model=(env.SB_IMAGE_GEMINI_MODEL||previewDefault||env.SB_AI_MODEL||'').trim().replace(/^models\//,'');
  const account=(env.SB_CF_ACCOUNT_ID||'').trim();
  const token=(env.SB_CF_AI_TOKEN||'').trim();
  const missing=[];
  if(env.SB_IMAGE_ENABLED!=='true')missing.push('image_flag');
  if(!/^[a-f0-9]{32}$/i.test(account))missing.push('cloudflare_account');
  if(!token)missing.push('cloudflare_token');
  else if(!/^[A-Za-z0-9._~+/=-]+$/.test(token))missing.push('cloudflare_token_format');
  if(!key||!model)missing.push('gemini_review');
  return {available:missing.length===0,missing,key,model,account,token};
}

module.exports={imageSettings};
