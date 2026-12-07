'use strict';

function count(value){
  if(value===null||value===undefined||value===''||typeof value==='boolean')return null;
  const number=Number(value);
  return Number.isSafeInteger(number)&&number>=0&&number<=100000000?number:null;
}

function observed(response,usage={}){
  const read=name=>count(response.headers?.get?.(name));
  return {
    requestsLeft:read('x-ratelimit-remaining-requests')??read('x-ratelimit-remaining'),
    tokensLeft:read('x-ratelimit-remaining-tokens'),
    tokens:count(usage.total_tokens??usage.totalTokenCount),
    retryAfter:read('retry-after')
  };
}

function emit(res,provider,metric={}){
  if(process.env.VERCEL_ENV==='preview'){
    const usage=Object.fromEntries(Object.entries(metric).map(([key,value])=>[key,count(value)]).filter(([,value])=>value!==null));
    console.info('SB_AI_USAGE',JSON.stringify({provider,...usage}));
    return;
  }
  res.setHeader('X-SB-Provider',provider);
  if(count(metric.tokens)!==null)res.setHeader('X-SB-Tokens-Used',String(metric.tokens));
}

module.exports={observed,emit};
