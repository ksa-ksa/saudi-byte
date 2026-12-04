'use strict';

function imageSettings(env=process.env){
  const imageKey=(env.SB_IMAGE_GEMINI_API_KEY||'').trim();
  const key=imageKey||(env.SB_AI_API_KEY||'').trim();
  const previewDefault=env.VERCEL_ENV==='preview'&&imageKey?'gemini-3.5-flash-lite':'';
  const model=(env.SB_IMAGE_GEMINI_MODEL||previewDefault||env.SB_AI_MODEL||'').trim().replace(/^models\//,'');
  const account=(env.SB_CF_ACCOUNT_ID||'').trim();
  const token=(env.SB_CF_AI_TOKEN||'').trim();
  const available=env.SB_IMAGE_ENABLED==='true'&&Boolean(key&&model&&token&&/^[a-f0-9]{32}$/i.test(account));
  return {available,key,model,account,token};
}

module.exports={imageSettings};
