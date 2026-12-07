'use strict';

const {once} = require('node:events');
const {performance} = require('node:perf_hooks');

const previewHost = 'saudi-99-preview-git-nexus-reference-preview-saudi-byte.vercel.app';
const maxReply = 900;
const maxSegment = 185;
const maxAudio = 3_200_000;
const segmenter = new Intl.Segmenter('en-US', {granularity:'sentence'});
const abbreviation = /\b(?:mr|mrs|ms|dr|prof|sr|jr|vs|e\.g|i\.e)\.\s*$/i;

function permitsRealtime(req, environment) {
  return environment === 'preview' && req.headers.host === previewHost;
}

function voiceInput(body) {
  if (body?.consent !== true || body.dialect !== 'en-US') return null;
  if (body.operation === 'playback') {
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    return text && text.length <= 750 && !/\p{Script=Arabic}/u.test(text) ? {text} : null;
  }
  if (body.operation !== 'realtime' ||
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
    const sentences = [];
    for (const {segment} of segmenter.segment(remainder)) {
      if (abbreviation.test(sentences.at(-1)||'')) sentences[sentences.length-1]+=segment;
      else sentences.push(segment);
    }
    const last=sentences.at(-1)||'';
    const confirmed=finish||(/[.!?]["'’”)]*\s+$/.test(last)&&!abbreviation.test(last));
    const complete = confirmed ? sentences : sentences.slice(0,-1);
    values.push(...complete);
    remainder = confirmed ? '' : last;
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

async function realtimeTurn({deltas, synthesize, emit, signal, audioWindowMs=28000}) {
  const start=performance.now();
  const findSegments=speechSegments();
  let answer='', synthesis=Promise.resolve(), audioError, count=0, bytes=0;
  const remaining=[];
  let firstTextMs=null, firstAudioMs=null, limited=false;
  function enqueue(parts) {
    for(const part of parts) {
      // One shared Kokoro engine synthesizes frames in order. Text can keep arriving.
      synthesis=synthesis.then(async()=>{
        if(audioError||signal.aborted)return;
        // Leave headroom for the last inference before Vercel ends the request.
        // The client can request the unsynthesized sentences without rerunning the model.
        if(count&&(remaining.length||performance.now()-start>=audioWindowMs)){
          remaining.push(part);
          return;
        }
        const wav=await synthesize(part,signal);
        signal.throwIfAborted();
        if(count&&bytes+wav.length>maxAudio){
          remaining.push(part);
          return;
        }
        if(wav.length>maxAudio)throw Object.assign(Error('audio_limit'),{code:'audio_limit'});
        bytes+=wav.length;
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
  await emit({type:'end',count,limited,firstTextMs,firstAudioMs,remaining:remaining.join(' ')||undefined});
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
  const signal=AbortSignal.any([disconnected.signal,AbortSignal.timeout(55000)]);
  const emit=async message=>{
    signal.throwIfAborted();
    const line=JSON.stringify(message)+'\n';
    if(!res.write(line))await once(res,'drain',{signal});
    return Buffer.byteLength(line);
  };
  res.statusCode=200;
  res.setHeader('Content-Type','application/x-ndjson; charset=utf-8');
  res.setHeader('X-SB-Voice-Provider','kokoro');
  res.flushHeaders?.();
  const started=performance.now();
  let segments=0, wireBytes=0, outcome='incomplete';
  const track=async packet=>{
    const bytes=await emit(packet);
    if(packet.type==='audio'){
      segments++;
      wireBytes+=bytes;
    }
    if(packet.type==='end')outcome=packet.remaining?'continued':packet.limited?'limited':'complete';
  };
  const ready=warm();
  // Attach a handler immediately even while the model is generating its first sentence.
  void ready.catch(()=>{});
  try{
    const basic=input.text || basicReply(input.question);
    const deltas=basic ? (async function*(){yield basic;})() : await openModel(input,signal);
    await realtimeTurn({deltas,synthesize:async(text,active)=>{
      await ready;
      active.throwIfAborted();
      return synthesize(text,active);
    },emit:track,signal});
  }catch(error){
    if(!disconnected.signal.aborted&&!res.destroyed){
      const candidate=error.code||error.cause?.code||error.cause?.message;
      const reason=signal.aborted?'timeout':/^(?:audio_limit|kokoro_(?:busy|asset|runtime)|provider_(?:quota|auth|unavailable|incomplete|protocol)|not_configured|blocked)$/.test(candidate)?candidate:'realtime_unavailable';
      console.warn('SB_LINA_VOICE',input.text?'playback':'conversation',reason);
      res.write(JSON.stringify({type:'error',reason})+'\n');
    }
  }finally{
    console.info('SB_LINA_VOICE_RESULT',JSON.stringify({
      operation:input.text?'playback':'conversation',outcome:disconnected.signal.aborted?'cancelled':outcome,
      durationMs:Math.round(performance.now()-started),segments,audioPacketBytes:wireBytes
    }));
    res.off('close',close);
    if(!res.destroyed)res.end();
  }
}

module.exports = {permitsRealtime,voiceInput,speechSegments,groqDeltas,realtimeTurn,serveRealtimeVoice};
