import {appendMessage} from './intelligence-message.mjs';
import {createVoiceTransport} from './omni-voice.js';
import {answerLinaSite,normalizeLinaTranscript,renderLinaSiteControls} from './lina-site.mjs';

const endpoint='/api/sb-lina-heart';
const transcription='/api/sb-ai-transcribe';
const byId=id=>document.getElementById(id);

export async function readVoicePackets(stream,signal,onPacket){
  const reader=stream.getReader();
  const decoder=new TextDecoder();
  let pending='';
  const abort=()=>{void reader.cancel().catch(()=>{});};
  signal.addEventListener('abort',abort,{once:true});
  try{
    while(true){
      signal.throwIfAborted();
      const {done,value}=await reader.read();
      if(done)break;
      pending+=decoder.decode(value,{stream:true});
      let newline;
      while((newline=pending.indexOf('\n'))!==-1){
        const line=pending.slice(0,newline);
        pending=pending.slice(newline+1);
        if(line.length>2_500_000)throw Error('Oversized voice packet');
        if(line)await onPacket(JSON.parse(line));
      }
      if(pending.length>2_500_000)throw Error('Oversized voice packet');
    }
    signal.throwIfAborted();
    if(pending.trim())throw Error('Voice response ended mid-packet');
  }finally{
    signal.removeEventListener('abort',abort);
    await reader.cancel().catch(()=>{});
    reader.releaseLock();
  }
}

function decodeHeartPcm(context,bytes){
  // Kokoro produces fixed-header mono PCM16. Keep the native sample rate and
  // let Web Audio resample at playback; the generic decoder remains available.
  if(!context.createBuffer||bytes.length<46||(bytes.length-44)%2)return context.decodeAudioData(bytes.buffer);
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(view.getUint32(0)!==0x52494646||view.getUint32(8)!==0x57415645||
    view.getUint32(12)!==0x666d7420||view.getUint32(16,true)!==16||
    view.getUint16(20,true)!==1||view.getUint16(22,true)!==1||
    view.getUint32(24,true)!==24000||view.getUint16(34,true)!==16||
    view.getUint32(36)!==0x64617461||view.getUint32(40,true)!==bytes.length-44){
    return context.decodeAudioData(bytes.buffer);
  }
  const length=(bytes.length-44)/2;
  const buffer=context.createBuffer(1,length,24000);
  const data=buffer.getChannelData(0);
  for(let i=0;i<length;i++)data[i]=view.getInt16(44+i*2,true)/32768;
  return buffer;
}

export function audioBufferQueue(context,signal,{onStart,onGap,onLevel,rate=1,lead=.025}={}){
  const nodes=new Set();
  const meter=context.createAnalyser?.();
  if(meter){meter.fftSize=256;meter.connect(context.destination);}
  const samples=meter?new Float32Array(meter.fftSize):null;
  let nextAt=0;
  let ended;
  let firstTimer, meterFrame;
  let started=false;
  const drained=new Promise(resolve=>{ended=resolve;});
  let complete=false;
  const settle=()=>{
    if(complete&&!nodes.size){
      clearTimeout(firstTimer);
      if(meterFrame!==undefined)cancelAnimationFrame(meterFrame);
      onLevel?.(null);
      meter?.disconnect();
      ended();
    }
  };
  const cancel=()=>{
    clearTimeout(firstTimer);
    for(const node of nodes){try{node.stop();}catch{}node.disconnect();}
    nodes.clear();
    complete=true;
    settle();
  };
  function visualize(){
    meterFrame=undefined;
    if(complete&&!nodes.size||signal.aborted)return;
    meter.getFloatTimeDomainData(samples);
    onLevel(samples);
    meterFrame=requestAnimationFrame(visualize);
  }
  function observeFirstSample(){
    if(signal.aborted||!nodes.size)return;
    if(meter){
      meter.getFloatTimeDomainData(samples);
      if(!samples.some(level=>Math.abs(level)>.002)) {
        firstTimer=setTimeout(observeFirstSample,16);
        return;
      }
    }
    onStart?.();
    if(meter&&onLevel&&typeof requestAnimationFrame==='function')visualize();
  }
  signal.addEventListener('abort',cancel,{once:true});
  return {
    async push(wav) {
      signal.throwIfAborted();
      const bytes=typeof Uint8Array.fromBase64==='function'?Uint8Array.fromBase64(wav):Uint8Array.from(atob(wav),letter=>letter.charCodeAt(0));
      const audio=await decodeHeartPcm(context,bytes);
      signal.throwIfAborted();
      if(context.state==='closed')throw Error('Audio output is closed');
      const source=context.createBufferSource();
      source.buffer=audio;
      if(source.playbackRate)source.playbackRate.value=rate;
      source.connect(meter||context.destination);
      const at=started?Math.max(context.currentTime,nextAt):context.currentTime+lead;
      if(started&&at-nextAt>.085)onGap?.(at-nextAt);
      if(!started){
        started=true;
        firstTimer=setTimeout(observeFirstSample,Math.max(0,(at-context.currentTime)*1000));
      }
      nextAt=at+audio.duration/rate;
      nodes.add(source);
      source.onended=()=>{source.disconnect();nodes.delete(source);settle();};
      source.start(at);
    },
    async drain(){
      complete=true;
      settle();
      await drained;
      signal.removeEventListener('abort',cancel);
    }
  };
}

function codeAudio(blob){
  return blob.arrayBuffer().then(buffer=>{
    const bytes=new Uint8Array(buffer);
    let binary='';
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    return btoa(binary);
  });
}

async function jsonPost(path,body,signal){
  return fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});
}

async function streamAudio(response,signal,{audio,onText,onSegment,onAudio}){
  if(!response.ok)throw Error('Voice HTTP '+response.status);
  if(!response.body||!response.headers.get('Content-Type')?.startsWith('application/x-ndjson'))throw Error('Unexpected voice response format');
  let index=0,final;
  await readVoicePackets(response.body,signal,async packet=>{
    if(final)throw Error('Unexpected packet after voice completion');
    if(packet.type==='text'&&typeof packet.text==='string')onText?.(packet.text);
    else if(packet.type==='audio'&&packet.index===index&&typeof packet.wav==='string'){
      onAudio?.(packet.readyMs);
      await audio.push(packet.wav);
      onSegment?.(++index);
    }else if(packet.type==='end'&&index>0&&packet.count===index&&
      (packet.remaining===undefined||(typeof packet.remaining==='string'&&packet.remaining.length<=900)))final=packet;
    else if(packet.type==='error')throw Error(packet.reason||'Voice server error');
    else throw Error('Voice packet order changed');
  });
  if(!final)throw Error('Incomplete voice response');
  return final;
}

function* playbackParts(value){
  let text=value.trim();
  while(text.length>750){
    const space=text.lastIndexOf(' ',750);
    const split=space>0?space:750;
    yield text.slice(0,split);
    text=text.slice(split).trimStart();
  }
  if(text)yield text;
}

async function playText(text,signal,audio,onSegment,onRequest){
  const queue=[...playbackParts(text)];
  let requests=0;
  while(queue.length){
    if(++requests>6)throw Error('Voice continuation limit');
    const part=queue.shift();
    onRequest?.();
    const requestSignal=AbortSignal.any([signal,AbortSignal.timeout(57500)]);
    const response=await jsonPost(endpoint,{operation:'playback',dialect:'en-US',text:part,consent:true},requestSignal);
    const result=await streamAudio(response,requestSignal,{audio,onSegment});
    if(result.remaining)queue.unshift(...playbackParts(result.remaining));
  }
}

const voiceArabic=Object.freeze({
  'Ready to type.':'جاهزة للكتابة.',
  'Listening…':'أستمع الآن…',
  'Offline. I’ll listen again when you reconnect.':'الاتصال منقطع. سأستأنف الاستماع عند عودته.',
  'Microphone muted.':'الميكروفون مكتوم.',
  'Voice session ended.':'انتهت الجلسة الصوتية.',
  'Lina is speaking…':'لينا تتحدث…',
  'Generating reply…':'جاري إعداد الرد…',
  'Reply reached the voice length limit. Ask me to continue.':'وصل الرد الصوتي إلى الحد المتاح. اطلب مني المتابعة.',
  'Voice is temporarily rate-limited.':'الصوت محدود الاستخدام مؤقتًا.',
  'The voice reply stopped. You can speak again.':'توقف الرد الصوتي. يمكنك التحدث مجددًا.',
  'Transcribing…':'جاري تفريغ الكلام…',
  'The microphone disconnected.':'انقطع اتصال الميكروفون.',
  'The voice experiment is unavailable in a private session.':'المحادثة الصوتية غير متاحة في الوضع الخاص.',
  'Cloud speech processing is unavailable. You can still type.':'معالجة الصوت عن بُعد غير متاحة. يمكنك المتابعة بالكتابة.',
  'Opening the microphone…':'جاري تشغيل الميكروفون…',
  'The browser closed audio output.':'أغلق المتصفح مخرج الصوت.',
  'Audio is paused by the browser. Return to this tab to resume.':'أوقف المتصفح الصوت مؤقتًا. ارجع إلى علامة التبويب لاستئنافه.',
  'The microphone or audio output could not start.':'تعذّر تشغيل الميكروفون أو مخرج الصوت.',
  'The selected microphone could not start.':'تعذّر تشغيل الميكروفون المختار.'
});

const diagnosticArabic=Object.freeze({
  off:'متوقف',on:'يعمل',opening:'جاري التشغيل',muted:'مكتوم',idle:'خامل',waiting:'انتظار',
  listening:'استماع',speaking:'تحدث',thinking:'تفكير',transcribing:'تفريغ',offline:'دون اتصال'
});

export function mountRealtimeVoice({dialog,chat,selector,input,showDiagnostics=true}){
  if(dialog.dataset.realtimeMounted)return;
  dialog.dataset.realtimeMounted='true';
  const mic=byId('lina-mic');
  const end=byId('lina-end');
  const stopReply=byId('voice-stop');
  const state=byId('lina-state');
  const cloud=byId('cloud');
  const privateMode=byId('lina-private');
  const orb=dialog.querySelector('.live-orb');
  if(!mic||!end||!state||!cloud||!orb)return;
  let output,active=false,muted=false,turn,cooldown=0,session=0,captureMetrics,speechEnd,siteContext;
  let grantedForSession=false,manualPlayback;
  const diagnostics=document.createElement('output');
  if(showDiagnostics)state.after(diagnostics);
  let micState='off',stage='idle',segmentCount=0,latency=null,lastError='',gapCount=0,gapSeconds=0;
  let firstPacket, serverFirstPacket, trace, asrSeconds, endSeconds;
  const ui=(ar,en)=>document.documentElement.lang==='ar'?ar:en;
  let voiceMessage='Ready to type.', renderedVoiceMessage=state.textContent;
  function setVoiceMessage(message){
    voiceMessage=message;
    renderedVoiceMessage=ui(voiceArabic[message]??message,message);
    state.textContent=renderedVoiceMessage;
  }
  function renderButtons(){
    const micTitle=active
      ? muted?ui('إلغاء كتم الميكروفون','Unmute microphone'):ui('كتم الميكروفون','Mute microphone')
      :ui('تشغيل الميكروفون','Start voice session');
    mic.title=micTitle;
    mic.setAttribute('aria-label',micTitle);
    const endTitle=ui('إنهاء الجلسة الصوتية','End voice session');
    end.title=endTitle;
    end.setAttribute('aria-label',endTitle);
    end.setAttribute('aria-disabled',String(!(active||manualPlayback)));
    end.tabIndex=active||manualPlayback?0:-1;
    if(stopReply){
      const label=ui('إيقاف الرد الصوتي','Stop voice reply');
      stopReply.textContent=label;
      stopReply.title=label;
    }
  }
  const report=()=>{
    renderButtons();
    const unit=ui('ث','s');
    const status=key=>ui(diagnosticArabic[key]??key,key);
    const metric=(ar,en,value)=>ui(ar,en)+': '+value;
    diagnostics.setAttribute('aria-label',ui('تشخيص اختبار الصوت','Voice test diagnostics'));
    diagnostics.textContent=[
      metric('الميكروفون','Mic',status(micState)),status(stage),metric('أول صوت','First audio',latency===null?'—':latency.toFixed(2)+' '+unit),
      metric('المقاطع','Segments',segmentCount),metric('الفجوات','Gaps',gapCount+(gapSeconds?' ('+gapSeconds.toFixed(2)+' '+unit+')':'')),
      asrSeconds!==undefined&&metric('طلب التفريغ','ASR request',asrSeconds+' '+unit),
      endSeconds!==undefined&&metric('رصد نهاية الكلام','Speech end detection',endSeconds+' '+unit),
      firstPacket!==undefined&&metric('زمن أول حزمة صوتية','Voice request to first packet',firstPacket+' '+unit),
      serverFirstPacket!==undefined&&metric('جاهزية أول حزمة في الخادم','Server first packet ready',serverFirstPacket+' '+unit),
      trace&&metric('التتبّع','Trace',trace),lastError&&metric('خطأ','Error',lastError)
    ].filter(Boolean).join(' · ');
  };
  new MutationObserver(()=>{
    if(state.textContent===renderedVoiceMessage)setVoiceMessage(voiceMessage);
    report();
  }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  setVoiceMessage(voiceMessage);
  const reportError=error=>{lastError=error?.name==='Error'?error.message:error?.name||'Unknown error';report();};
  const showStopReply=value=>{
    if(!stopReply)return;
    stopReply.disabled=!value;
    dialog.toggleAttribute('data-realtime-reply',value);
  };
  const resetReport=()=>{
    segmentCount=gapCount=gapSeconds=0;latency=null;lastError='';
    firstPacket=serverFirstPacket=trace=asrSeconds=endSeconds=undefined;
    report();
  };
  report();
  const listening=()=>navigator.onLine?'Listening…':'Offline. I’ll listen again when you reconnect.';
  const rest=()=>muted?setStatus('muted','Microphone muted.'):setStatus('listening',listening());

  function showWave(samples){
    if(document.body?.dataset.sbIntelligence&&!document.hidden){
      document.dispatchEvent(new CustomEvent('sbi-voice-level',{detail:samples}));
    }
  }
  function setStatus(label,message){
    if(!active)return;
    setVoiceMessage(message);
    orb.dataset.voice=label;
    if(!['listening','speaking'].includes(label))showWave(null);
    stage=label;
    report();
  }

  function cancelTurn(){
    if(!turn)return;
    const prior=turn;
    turn=undefined;
    if(!prior.finished)prior.reply.dataset.interrupted='true';
    prior.abort.abort();
    showStopReply(false);
  }

  function stop(message='Voice session ended.'){
    if(!active)return;
    active=false;
    delete dialog.dataset.realtimeSession;
    session++;
    muted=false;
    captureMetrics=undefined;
    siteContext=undefined;
    if(grantedForSession)cloud.checked=false;
    grantedForSession=false;
    cancelTurn();
    transport.stop();
    const context=output;
    output=undefined;
    if(context&&context.state!=='closed')void context.close().catch(()=>{});
    orb.dataset.voice='idle';
    showWave(null);
    setVoiceMessage(message);
    mic.setAttribute('aria-pressed','false');
    micState='off';stage='idle';report();
  }

  function append(role,value=''){
    return appendMessage(chat,'lina',role,value,{onListen:(line,button)=>{
      chat.dispatchEvent(new CustomEvent('sbi-play-message',{detail:{line,button}}));
    }});
  }

  async function send(question,metrics){
    if(!active||output?.state!=='running'||!navigator.onLine||performance.now()<cooldown||!question.trim())return;
    cancelTurn();
    if(!dialog.dispatchEvent(new CustomEvent('sbi-tool-request',{detail:{question},cancelable:true}))){rest();return;}
    const history=[...chat.querySelectorAll('p.user,p.assistant')].filter(p=>p.textContent.trim()&&!p.dataset.interrupted)
      .slice(-8).map(p=>({role:p.classList.contains('user')?'user':'assistant',text:p.textContent}));
    append('user',question);
    const reply=append('assistant');
    const abort=new AbortController();
    const pending={abort,reply,finished:false};
    turn=pending;
    showStopReply(true);
    const signal=abort.signal;
    const start=performance.now();
    let firstText,firstSpeech,requests=metrics?1:0;
    resetReport();
    if(metrics){
      asrSeconds=(metrics.transcriptionMs/1000).toFixed(2);
      endSeconds=((metrics.started-metrics.speechEnd)/1000).toFixed(2);
    }
    const audio=audioBufferQueue(output,signal,{lead:.10,onLevel:document.body?.dataset.sbIntelligence?showWave:undefined,onStart:()=>{
      firstSpeech=performance.now();
      latency=(firstSpeech-(metrics?.speechEnd??start))/1000;
      setStatus('speaking','Lina is speaking…');
    },onGap:seconds=>{gapCount++;gapSeconds+=seconds;report();}});
    setStatus('thinking','Generating reply…');
    try{
      const previousSite=siteContext;
      siteContext=undefined;
      const site=await answerLinaSite(question,signal,fetch,previousSite);
      signal.throwIfAborted();
      let result;
      if(site){
        firstText=performance.now();
        reply.textContent=site.text;
        siteContext=site.context;
        const currentSession=session;
        renderLinaSiteControls(site,{dialog,chat,after:reply,isCurrent:()=>active&&session===currentSession});
        chat.scrollTop=chat.scrollHeight;
        await playText(site.text,signal,audio,()=>{segmentCount++;report();},()=>requests++);
      }else{
        requests++;
        const requestSignal=AbortSignal.any([signal,AbortSignal.timeout(57500)]);
        const response=await jsonPost(endpoint,{operation:'realtime',dialect:'en-US',question,history,consent:true},requestSignal);
        trace=response.headers.get('X-SB-Voice-Trace')||undefined;
        if(response.status===429)cooldown=performance.now()+1000*Math.min(3600,Math.max(5,Number(response.headers.get('Retry-After'))||30));
        result=await streamAudio(response,requestSignal,{audio,onAudio:readyMs=>{
          firstPacket??=((performance.now()-start)/1000).toFixed(2);
          if(Number.isFinite(readyMs))serverFirstPacket??=(readyMs/1000).toFixed(2);
          report();
        },onText:text=>{
          firstText??=performance.now();
          reply.textContent+=text;
          chat.scrollTop=chat.scrollHeight;
        },onSegment:()=>{segmentCount++;report();}});
        if(result.remaining)await playText(result.remaining,signal,audio,()=>{segmentCount++;report();},()=>requests++);
      }
      await audio.drain();
      signal.throwIfAborted();
      pending.finished=true;
      dialog.dispatchEvent(new CustomEvent('lina-voice-metrics',{detail:{
        transcriptionMs:metrics?.transcriptionMs??null,
        endDetectionMs:metrics?metrics.started-metrics.speechEnd:null,
        firstTextMs:firstText===undefined?null:firstText-start,
        firstAudioMs:firstSpeech===undefined?null:firstSpeech-start,
        speechEndToAudioMs:firstSpeech===undefined||!metrics?null:firstSpeech-metrics.speechEnd,
        gaps:gapCount,gapMs:Math.round(gapSeconds*1000),segments:segmentCount,requests
      }}));
      if(result?.limited)setStatus('listening','Reply reached the voice length limit. Ask me to continue.');
      else rest();
    }catch(error){
      if(!signal.aborted){
        if(error.message==='provider_quota')cooldown=performance.now()+60000;
        reportError(error);
        pending.reply.dataset.interrupted='true';
        if(!reply.textContent)reply.textContent='I couldn’t finish that reply.';
        abort.abort();
        setStatus('listening',performance.now()<cooldown?'Voice is temporarily rate-limited.':'The voice reply stopped. You can speak again.');
      }
    }finally{if(turn===pending){turn=undefined;showStopReply(false);}}
  }

  const transport=createVoiceTransport({
    async transcribe(blob,signal){
      const started=performance.now();
      const audio=await codeAudio(blob);
      signal.throwIfAborted();
      const response=await jsonPost(transcription,{audio,mime:blob.type,language:'en',consent:true,context:'saudi-byte'},AbortSignal.any([signal,AbortSignal.timeout(24000)]));
      if(response.status===429)cooldown=performance.now()+1000*Math.min(300,Math.max(5,Number(response.headers.get('Retry-After'))||30));
      if(!response.ok)throw Error('Transcription HTTP '+response.status);
      const data=await response.json();
      captureMetrics={started,speechEnd:speechEnd??started,transcriptionMs:performance.now()-started};
      return typeof data.text==='string'?normalizeLinaTranscript(data.text.trim()).slice(0,750):'';
    },
    onSpeechEnd:time=>{speechEnd=time;},
    onText:text=>{const metrics=captureMetrics;captureMetrics=undefined;void send(text,metrics);},
    onLevel:samples=>{if(active&&!muted&&stage==='listening')showWave(samples);},
    onState:label=>{
      if(label==='transcribing')setStatus(label,'Transcribing…');
      else if(!turn)setStatus('listening',listening());
    },
    onError:error=>{
      reportError(error);
      if(error.message==='microphone_ended')stop('The microphone disconnected.');
      else setStatus('listening',performance.now()<cooldown?'Voice is temporarily rate-limited.':listening());
    },
    canRecord:()=>active&&!muted&&navigator.onLine&&performance.now()>=cooldown
      ?turn?'interrupt':'listen':'',
    onInterrupt:()=>{cancelTurn();setStatus('listening','Listening…');},
  });

  // Retain the normal Arabic session and activate the experiment only on the opt-in link.
  mic.addEventListener('click',async event=>{
    if(selector.value!=='en-US')return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(active){
      if(output?.state!=='running'){
        void output?.resume().catch(reportError);
        return;
      }
      muted=!muted;
      transport.setMuted(muted);
      micState=muted?'muted':'on';
      mic.setAttribute('aria-pressed',String(muted));
      if(turn)report();else rest();
      return;
    }
    if(privateMode?.checked){setVoiceMessage('The voice experiment is unavailable in a private session.');return;}
    if(cloud.disabled){setVoiceMessage('Cloud speech processing is unavailable. You can still type.');return;}
    if(!confirm(ui('هل تبدأ جلسة صوتية مستمرة بالإنجليزية؟ أثناء تشغيل الميكروفون تُرسل المقاطع إلى مزوّد التفريغ. وتُرسل رسالة المستخدم وسياقها إلى مزوّد المحادثة. يمكنك إنهاء الجلسة أو إيقاف المعالجة عن بُعد في أي وقت.','Start a continuous English voice session? While the microphone is active, spoken clips go to the transcription provider. Lina sends your question and recent dialogue to the AI provider. End the session or turn off cloud processing at any time.')))return;
    end.click();
    grantedForSession=!cloud.checked;
    cloud.checked=true;
    active=true;
    dialog.dataset.realtimeSession='active';
    const current=++session;
    resetReport();
    micState='opening';
    setStatus('waiting','Opening the microphone…');
    try{
      const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
      if(!Audio)throw Error('Web Audio unavailable');
      output=new Audio();
      output.addEventListener('statechange',()=>{
        if(!active||current!==session)return;
        if(output.state==='closed')stop('The browser closed audio output.');
        else if(output.state!=='running')setStatus('waiting','Audio is paused by the browser. Return to this tab to resume.');
        else if(turn)setStatus(firstPacket?'speaking':'thinking',firstPacket?'Lina is speaking…':'Generating reply…');
        else rest();
      });
      const resumed=output.resume();
      await resumed;
      if(!active||current!==session)return;
      if(await transport.start(byId('lina-device').value,output)&&current===session){
        micState='on';report();
      }
    }catch(error){
      if(current===session){stop('The microphone or audio output could not start.');reportError(error);}
    }
  },true);
  end.addEventListener('click',event=>{
    if(!active)return;
    event.stopImmediatePropagation();
    stop();
  },true);
  stopReply?.addEventListener('click',event=>{
    if(!active)return;
    event.stopImmediatePropagation();
    cancelTurn();
    rest();
  },true);
  byId('chat-form').addEventListener('submit',event=>{
    if(!active||output?.state!=='running'||!input.value.trim()||byId('attachment')?.files.length)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    const question=input.value.trim().slice(0,750);
    input.value='';
    void send(question);
  },true);
  chat.addEventListener('click',event=>{
    if(active&&event.target.closest('button')?.matches('.lina-message-actions button:nth-of-type(2)')) stop();
  },true);
  selector.addEventListener('change',()=>{if(selector.value!=='en-US')stop();});
  cloud.addEventListener('change',()=>{if(!cloud.checked)stop();});
  privateMode?.addEventListener('change',()=>{if(privateMode.checked)stop();});
  byId('lina-device').addEventListener('change',event=>{
    if(!active)return;
    event.stopImmediatePropagation();
    cancelTurn();
    const current=session;
    void transport.start(event.target.value,output).catch(error=>{if(current===session){stop('The selected microphone could not start.');reportError(error);}});
  },true);
  dialog.addEventListener('close',()=>stop());
  function recoverOutput(){
    if(active&&!document.hidden&&['interrupted','suspended'].includes(output?.state)){
      void output.resume().catch(reportError);
    }
  }
  document.addEventListener('visibilitychange',recoverOutput);
  window.addEventListener('focus',recoverOutput);
  window.addEventListener('pagehide',()=>stop());
  window.addEventListener('offline',()=>{
    if(!active)return;
    transport.discardRecording();
    cancelTurn();
    setStatus('offline',listening());
  });
  window.addEventListener('online',()=>{if(active&&!muted)setStatus('listening',listening());});

  dialog.addEventListener('lina-heart-playback',event=>{
    const {text,rate,signal,onStart}=event.detail;
    event.detail.playback=(async()=>{
      const controller=new AbortController();
      const cancel=()=>controller.abort();
      const activeSignal=AbortSignal.any([signal,controller.signal]);
      const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
      if(!Audio)throw Error('Web Audio unavailable');
      const context=new Audio();
      manualPlayback=controller;
      dialog.dataset.realtimeSession='active';
      const started=performance.now();
      resetReport();
      stage='thinking';report();
      window.addEventListener('offline',cancel);
      try{
        await context.resume();
        const audio=audioBufferQueue(context,activeSignal,{rate,onStart:()=>{
          latency=(performance.now()-started)/1000;
          stage='speaking';report();onStart();
        },onGap:seconds=>{gapCount++;gapSeconds+=seconds;report();}});
        await playText(text,activeSignal,audio,()=>{segmentCount++;report();});
        await audio.drain();
        activeSignal.throwIfAborted();
      }catch(error){
        if(!signal.aborted)reportError(error);
        throw error;
      }finally{
        window.removeEventListener('offline',cancel);
        controller.abort();
        await context.close().catch(()=>{});
        if(manualPlayback===controller){
          manualPlayback=undefined;
          if(!active){delete dialog.dataset.realtimeSession;stage='idle';report();}
        }
      }
    })();
  });
}
