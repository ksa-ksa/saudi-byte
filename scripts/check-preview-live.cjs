'use strict';
const assert=require('node:assert/strict');
const route=require('../api/sb-ai-beta');
const updates=require('../api/section-updates');
const prompts=['Give me update about anime','Give me the latest world news','Latest news Saudi Arabia','tell me about doomsday film 2026'];
async function request(question){
 const res={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;return this;}};
 await route({method:'POST',headers:{origin:'https://preview.invalid',host:'preview.invalid'},body:{question,lang:'en',englishOnly:true,web:true,history:[]}},res);
 console.log('SB_PREVIEW_LIVE',question,res.code,res.body?.provider,res.body?.sources?.length||0);
 assert.equal(res.code,200);
 assert.ok(res.body.sources?.length>0,'Live source required for '+question);
 assert.ok(res.body.sources.every(source=>new URL(source.url).protocol==='https:'));
 if(question.includes('doomsday'))assert.ok(['official_film','dated_reference'].includes(res.body.provider)&&!res.body.answer.includes('December 14'));
}
async function checkSection(section){
 const res={setHeader(){},status(code){this.code=code;return this;},json(body){this.body=body;return this;}};
 await updates({method:'GET',query:{section,lang:'en'}},res);
 console.log('SB_PREVIEW_SECTION',section,res.code,res.body?.items?.length||0);
 assert.equal(res.code,200);
 assert.ok(res.body.items.length>0&&!res.body.stale);
}
Promise.all([...prompts.map(request),...['saudi','trending','anime','games','movies'].map(checkSection)]).catch(error=>{console.error(error.message);process.exitCode=1;});
