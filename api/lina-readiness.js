'use strict';
const set=(x)=>typeof x==='string'&&x.trim().length>0;
module.exports=function readiness(req,res) {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('X-Content-Type-Options','nosniff');
  if(req.method!=='GET'&&req.method!=='HEAD'){
    res.setHeader('Allow','GET, HEAD');res.statusCode=405;
    return res.end(JSON.stringify({error:'method_not_allowed'}));
  }
  const e=process.env;
  const configured=(set(e.SB_AI_API_KEY)&&set(e.SB_AI_MODEL))||set(e.SB_GROQ_API_KEY)||set(e.SB_OPENROUTER_API_KEY);
  res.statusCode=200;
  return res.end(req.method==='HEAD'?undefined:JSON.stringify({available:configured,assistant:configured,chat:configured,configured,liveVerified:false,vision:false,document:false,image:false,imageEdit:false,localEngine:false}));
};
