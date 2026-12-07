'use strict';

const {once} = require('node:events');
const {performance} = require('node:perf_hooks');

const previewHost = 'saudi-99-preview-git-nexus-reference-preview-saudi-byte.vercel.app';
const maxReply = 900;
const maxSegment = 185;
const maxAudio = 3_200_000;
const segmenter = new Intl.Segmenter('en-US', {granularity:'sentence'});

function permitsRealtime(req, environment) {
  return environment === 'preview' && req.headers.host === previewHost;
}

function voiceInput(body) {
  if (body?.operation !== 'realtime' || body.consent !== true || body.dialect !== 'en-US' ||
    typeof body.question !== 'string' || !body.question.trim() || body.question.length > 750) return null;
  const history = Array.isArray(body.history) ? body.history.slice(-8).flatMap(item =>
    ['user','assistant'].includes(item?.role) && typeof item.text === 'string' && item.text.trim()
      ? [{role:item.role,content:item.text.trim().slice(0,450)}] : []) : [];
  return {question:body.question.trim(),history};
}

function speechSegments() {
  let remainder = '';
  return (delta, finish = false) => {
    remainder += delta;
    const values = [];
    // Keep the final sentence until the next character confirms the boundary.
    const sentences = [];
    for (const {segment} of segmenter.segment(remainder)) {
      if (/\b(?:mr|mrs|ms|dr|prof|sr|jr|vs|e\.g|i\.e)\.\s*$/i.test(sentences.at(-1)||'')) sentences[sentences.length-1]+=segment;
      else sentences.push(segment);
    }
    const complete = finish ? sentences : sentences.slice(0,-1);
    values.push(...complete);
    remainder = finish ? '' : sentences.at(-1) ?? '';
    if (!finish && remainder.length > maxSegment) {
      const split = Math.max(remainder.lastIndexOf(' ', maxSegment), maxSegment - 40);
      values.push(remainder.slice(0, split));
      remainder = remainder.slice(split);
    }
    return values.flatMap(segment => {
      const parts=[];
      let pending=segment.trim();
      while (pending.length > maxSegment) {
        const split = Math.max(pending.lastIndexOf(' ', maxSegment), maxSegment - 40);
        parts.push(pending.slice(0,split).trim());
        pending=pending.slice(split).trimStart();
      }
      if(pending) parts.push(pending);
      return parts;
    });
  };
}

async function* groqDeltas(response) {
  const decoder = new TextDecoder();
  let buffer = '';
  for await (const chunk of response.body) {
    buffer += decoder.decode(chunk,{stream:true});
    if(buffer.length>512000)throw Error('provider_protocol');
    let boundary;
    while ((boundary = /\r?\n\r?\n/.exec(buffer))) {
      const block = buffer.slice(0,boundary.index);
      buffer = buffer.slice(boundary.index+boundary[0].length);
      const data = block.split(/\r?\n/).filter(line=>line.startsWith('data:')).map(line=>line.slice(5).trim()).join('\n');
      if (!data) continue;
      if (data === '[DONE]') return;
      const packet=JSON.parse(data);
      if(packet.error)throw Error('provider_unavailable');
      const choice=packet.choices?.[0];
      if(choice?.finish_reason==='content_filter'||choice?.delta?.refusal)throw Error('blocked');
      if(typeof choice?.delta?.content==='string'&&choice.delta.content)yield choice.delta.content;
    }
  }
  throw Error('provider_incomplete');
}

async function realtimeTurn({deltas, synthesize, emit, signal}) {
  const start=performance.now();
  const findSegments=speechSegments();
  let answer='', synthesis=Promise.resolve(), audioError, count=0, bytes=0;
  let firstTextMs=null, firstAudioMs=null, limited=false;
  function enqueue(parts) {
    for(const part of parts) {
      // One shared Kokoro engine synthesizes frames in order. Text can keep arriving.
      synthesis=synthesis.then(async()=>{
        if(audioError||signal.aborted)return;
        const wav=await synthesize(part,signal);
        signal.throwIfAborted();
        bytes+=wav.length;
        if(bytes>maxAudio)throw Error('audio_limit');
        await emit({type:'audio',index:count++,wav:Buffer.from(wav).toString('base64')});
        firstAudioMs ??= performance.now()-start;
      }).catch(error=>{audioError=error;});
    }
  }
  let replyError;
  try {
    for await (const delta of deltas) {
      signal.throwIfAborted();
      const text=delta.slice(0,maxReply-answer.length);
      if(text) {
        answer+=text;
        firstTextMs ??= performance.now()-start;
        await emit({type:'text',text});
        enqueue(findSegments(text));
      }
      if(answer.length===maxReply){limited=true;break;}
    }
  } catch(error) {replyError=error;}
  // Finish the last sentence even when the model ends without punctuation.
  if(!signal.aborted&&!replyError)enqueue(findSegments('',true));
  await synthesis;
  signal.throwIfAborted();
  if(replyError||audioError||!answer.trim()||!count)
    throw Object.assign(Error('realtime_turn_incomplete'),{cause:replyError||audioError});
  await emit({type:'end',count,limited,firstTextMs,firstAudioMs});
}

function basicReply(question) {
  const words = question.toLowerCase().replace(/[‘’]/g,"'").replace(/[.!?,]/g,'').replace(/\s+/g,' ').trim();
  if (/^(?:hello|hi|hey)(?: lina)?$/.test(words)) return 'Hi, it’s good to hear from you!';
  if (/^how are you(?: today)?$/.test(words)) return 'I’m doing well, thanks for asking!';
  if (/^(?:what(?:'s| is) your name|who are you)$/.test(words)) return 'I’m Lina, your AI assistant at Saudi Byte.';
  return '';
}

async function serveRealtimeVoice(res,input,{openModel,synthesize,warm}) {
  const disconnected=new AbortController();
  const close=()=>{if(!res.writableEnded)disconnected.abort();};
  res.once('close',close);
  const signal=AbortSignal.any([disconnected.signal,AbortSignal.timeout(48000)]);
  const emit=async message=>{
    signal.throwIfAborted();
    if(!res.write(JSON.stringify(message)+'\n'))await once(res,'drain',{signal});
  };
  res.statusCode=200;
  res.setHeader('Content-Type','application/x-ndjson; charset=utf-8');
  res.setHeader('X-SB-Voice-Provider','kokoro');
  res.flushHeaders?.();
  const ready=warm();
  // Attach a handler immediately even while the model is generating its first sentence.
  void ready.catch(()=>{});
  try{
    const basic=basicReply(input.question);
    const deltas=basic ? (async function*(){yield basic;})() : await openModel(input,signal);
    await realtimeTurn({deltas,synthesize:async(text,active)=>{
      await ready;
      active.throwIfAborted();
      return synthesize(text,active);
    },emit,signal});
  }catch(error){
    if(!disconnected.signal.aborted&&!res.destroyed){
      const reason=signal.aborted?'timeout':error.code||error.cause?.code||'realtime_unavailable';
      res.write(JSON.stringify({type:'error',reason})+'\n');
    }
  }finally{
    res.off('close',close);
    if(!res.destroyed)res.end();
  }
}

module.exports = {permitsRealtime,voiceInput,speechSegments,groqDeltas,realtimeTurn,serveRealtimeVoice};
