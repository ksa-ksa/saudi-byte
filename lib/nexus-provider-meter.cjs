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
  res.setHeader('X-SB-Provider',provider);
  for(const [key,header] of [['requestsLeft','X-SB-Requests-Left'],['tokensLeft','X-SB-Tokens-Left'],['tokens','X-SB-Tokens-Used']]){
    if(key!=='tokens'&&process.env.VERCEL_ENV!=='preview')continue;
    if(count(metric[key])!==null)res.setHeader(header,String(metric[key]));
  }
}

module.exports={observed,emit};
