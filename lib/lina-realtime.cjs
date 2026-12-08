'use strict';

const {once} = require('node:events');
const {performance} = require('node:perf_hooks');
const {randomUUID} = require('node:crypto');
const {readFile} = require('node:fs/promises');

const previewHost = 'saudi-99-preview-git-nexus-reference-preview-saudi-byte.vercel.app';
const maxReply = 900;
const maxSegment = 185;
const maxAudio = 3_200_000;
const segmenter = new Intl.Segmenter('en-US', {granularity:'sentence'});
const abbreviation = /\b(?:mr|mrs|ms|dr|prof|sr|jr|vs|e\.g|i\.e)\.\s*$/i;
const basicReplies=[
  'Hi, it’s good to hear from you!',
  'I’m doing well, thanks for asking!',
  'I’m Lina, your AI assistant at Saudi Byte.'
];

function permitsRealtime(req, environment) {
  if (environment !== 'preview') return false;
  const host = req.headers.host;
  if (process.env.VERCEL_GIT_COMMIT_REF !== 'saudi-99-new-design') return host === previewHost;
  return typeof host === 'string' && (host === process.env.VERCEL_URL ||
    host === process.env.VERCEL_BRANCH_URL) && /^saudi-99-new-[a-z0-9-]+-saudi-byte\.vercel\.app$/.test(host);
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

// Keep partial markup out of the sentence boundary detector without delaying
// ordinary prose. The input is bounded by the same reply limit as the stream.
function speechMarkdown(){
  let pending='';
  return (delta,finish=false)=>{
    pending+=delta;
    let out='';
    while(pending){
      const token=/```|`+|!?\[|https?:\/\/|www\./i.exec(pending);
      if(!token){
        if(finish){out+=pending;pending='';break;}
        const suffix=/(?:h(?:t(?:t(?:p(?:s?)?)?)?)?(?::\/?\/?)?|w(?:w(?:w)?)?|!)$/i.exec(pending)?.[0]??'';
        out+=pending.slice(0,pending.length-suffix.length);
        pending=suffix;
        break;
      }
      out+=pending.slice(0,token.index);
      pending=pending.slice(token.index);
      const kind=token[0];
      const width=kind.length;
      let end=-1,label='';
      if(kind.startsWith('`')){
        end=pending.indexOf(kind,width);
        if(end>=0){
          if(width<3)label=pending.slice(width,end);
          end+=width;
        }
      }else if(kind.endsWith('[')){
        const close=pending.indexOf(']',width);
        if(close>=0&&pending[close+1]==='('){
          end=pending.indexOf(')',close+2);
          if(end>=0){label=pending.slice(width,close);end++;}
        }else if(close>=0&&(finish||pending.length>close+1)){
          label=pending.slice(width,close);end=close+1;
        }
      }else{
        const space=pending.search(/\s/);
        if(space>=0)end=space;
        else if(finish)end=pending.length;
      }
      if(end<0){
        if(finish){
          if(kind.endsWith('['))out+=pending.slice(width).split(']')[0];
          pending='';
        }
        break;
      }
      out+=label||' ';
      pending=pending.slice(end);
    }
    return out.replace(/(^|\n)[ \t]{0,3}(?:#{1,6}|>+|[-+]|\d+[.)])(?=\s)/g,'$1 ')
      .replace(/[*_~]/g,'').replace(/\|/g,' ');
  };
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

async function realtimeTurn({deltas, synthesize, emit, signal, audioWindowMs=28000, elapsed, metrics={}}) {
  const start=performance.now();
  const ms=elapsed??(()=>Math.round(performance.now()-start));
  const findSegments=speechSegments();
  const cleanSpeech=speechMarkdown();
  let answer='', synthesis=Promise.resolve(), audioError, count=0, bytes=0;
  const remaining=[];
  let firstTextMs=null, firstAudioMs=null, limited=false;
  function enqueue(parts) {
    if(parts.length)metrics.firstSentenceMs??=ms();
    for(const part of parts) {
      // One shared Kokoro engine synthesizes frames in order. Text can keep arriving.
      synthesis=synthesis.then(async()=>{
        if(audioError||signal.aborted)return;
        // Leave headroom for the last inference before Vercel ends the request.
        // The client can request the unsynthesized sentences without rerunning the model.
        if(count&&(remaining.length||performance.now()-start>=audioWindowMs||bytes>maxAudio-850_000)){
          remaining.push(part);
          return;
        }
        const synthesisStart=ms();
        const onClip=async (wav,timing)=>{
          signal.throwIfAborted();
          if(bytes+wav.length>maxAudio)throw Object.assign(Error('audio_limit'),{code:'audio_limit'});
          bytes+=wav.length;
          const readyMs=ms();
          if(metrics.firstRenderMs===undefined){
            metrics.firstRenderMs=readyMs-(metrics.firstSynthesisStartMs??synthesisStart);
            if(timing)Object.assign(metrics,timing);
          }
          const audioMs=wav.length>44?Math.round((wav.length-44)/48):0;
          metrics.audioMs=(metrics.audioMs??0)+audioMs;
          metrics.inferenceMs=(metrics.inferenceMs??0)+(timing?.onnxMs??0);
          await emit({type:'audio',index:count++,wav:Buffer.from(wav).toString('base64'),readyMs});
          firstAudioMs??=ms();
          metrics.firstAudioMs??=firstAudioMs;
          (metrics.audioReadyMs??=[]).push(readyMs);
        };
        const wav=await synthesize(part,signal,{onClip,shortFirst:count===0});
        if(wav)await onClip(wav);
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
        firstTextMs ??= ms();
        metrics.firstTextMs??=firstTextMs;
        await emit({type:'text',text});
        enqueue(findSegments(cleanSpeech(text)));
      }
      if(answer.length===maxReply){limited=true;break;}
    }
  } catch(error) {replyError=error;}
  // Finish the last sentence even when the model ends without punctuation.
  if(!signal.aborted&&!replyError)enqueue(findSegments(cleanSpeech('',true),true));
  await synthesis;
  signal.throwIfAborted();
  if(replyError||audioError||!answer.trim()||!count)
    throw Object.assign(Error('realtime_turn_incomplete'),{cause:replyError||audioError});
  await emit({type:'end',count,limited,firstTextMs,firstAudioMs,remaining:remaining.join(' ')||undefined});
}

function basicReply(question) {
  const words = question.toLowerCase().replace(/[‘’]/g,"'").replace(/[.!?,]/g,'').replace(/\s+/g,' ').trim();
  if (/^(?:hello|hi|hey)(?: lina)?$/.test(words)) return basicReplies[0];
  if (/^how are you(?: today)?$/.test(words)) return basicReplies[1];
  if (/^(?:what(?:'s| is) your name|who are you)$/.test(words)) return basicReplies[2];
  return '';
}

async function serveRealtimeVoice(res,input,{openModel,synthesize,warm,preparedReplies=false,audioWindowMs}) {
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
  const trace=randomUUID();
  res.setHeader('X-SB-Voice-Trace',trace);
  res.flushHeaders?.();
  const started=performance.now();
  const elapsed=()=>Math.round(performance.now()-started);
  const metrics={};
  let segments=0, wireBytes=0, outcome='incomplete';
  const track=async packet=>{
    const bytes=await emit(packet);
    if(packet.type==='audio'){
      segments++;
      wireBytes+=bytes;
    }
    if(packet.type==='end')outcome=packet.remaining?'continued':packet.limited?'limited':'complete';
  };
  try{
    const basic=input.text || basicReply(input.question);
    const basicIndex=input.text||!preparedReplies?-1:basicReplies.indexOf(basic);
    const prepared=basicIndex>=0?await readFile('server-cache/lina-heart/'+basicIndex+'.wav').catch(()=>null):null;
    metrics.prepared=Boolean(prepared);
    const ready=prepared?Promise.resolve():warm().then(detail=>{
      Object.assign(metrics,detail);
      metrics.modelReadyMs=elapsed();
    });
    void ready.catch(()=>{});
    const deltas=basic ? (async function*(){yield basic;})() : await openModel(input,signal);
    if(!basic)metrics.modelHeadersMs=elapsed();
    await realtimeTurn({deltas,synthesize:async(text,active,options)=>{
      if(prepared&&text===basic)return prepared;
      await ready;
      active.throwIfAborted();
      metrics.firstSynthesisStartMs??=elapsed();
      return synthesize(text,active,options);
    },emit:track,signal,elapsed,metrics,audioWindowMs});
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
      trace,durationMs:elapsed(),segments,audioPacketBytes:wireBytes,...metrics,
      ...(metrics.audioMs?{deliveryRtf:Number((elapsed()/metrics.audioMs).toFixed(3)),
        inferenceRtf:metrics.inferenceMs?Number((metrics.inferenceMs/metrics.audioMs).toFixed(3)):null}:{})
    }));
    res.off('close',close);
    if(!res.destroyed)res.end();
  }
}

module.exports = {permitsRealtime,voiceInput,speechMarkdown,speechSegments,groqDeltas,realtimeTurn,serveRealtimeVoice,basicReplies};
