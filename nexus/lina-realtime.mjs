import {createVoiceTransport} from './omni-voice.js';

const endpoint='/api/sb-ai-voice';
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

export function audioBufferQueue(context,signal,{onStart,onGap}={}){
  const nodes=new Set();
  const meter=context.createAnalyser?.();
  if(meter){meter.fftSize=256;meter.connect(context.destination);}
  const samples=meter?new Float32Array(meter.fftSize):null;
  let nextAt=0;
  let ended;
  let firstTimer;
  let started=false;
  const drained=new Promise(resolve=>{ended=resolve;});
  let complete=false;
  const settle=()=>{
    if(complete&&!nodes.size){
      clearTimeout(firstTimer);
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
  }
  signal.addEventListener('abort',cancel,{once:true});
  return {
    async push(wav) {
      signal.throwIfAborted();
      const bytes=Uint8Array.from(atob(wav),letter=>letter.charCodeAt(0));
      const audio=await context.decodeAudioData(bytes.buffer);
      signal.throwIfAborted();
      if(context.state!=='running')throw Error('Audio output is suspended');
      const source=context.createBufferSource();
      source.buffer=audio;
      source.connect(meter||context.destination);
      const at=Math.max(context.currentTime+.025,nextAt);
      if(started&&at-nextAt>.085)onGap?.(at-nextAt);
      if(!started){
        started=true;
        firstTimer=setTimeout(observeFirstSample,Math.max(0,(at-context.currentTime)*1000));
      }
      nextAt=at+audio.duration;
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

export function mountRealtimeVoice({dialog,chat,selector,input}){
  const mic=byId('lina-mic');
  const end=byId('lina-end');
  const state=byId('lina-state');
  const cloud=byId('cloud');
  const privateMode=byId('lina-private');
  const orb=dialog.querySelector('.live-orb');
  if(!mic||!end||!state||!cloud||!orb)return;
  let output,active=false,muted=false,turn,cooldown=0,session=0,captureMetrics,speechEnd;
  let grantedForSession=false;
  const listening=()=>navigator.onLine?'Listening…':'Offline. I’ll listen again when you reconnect.';

  function setStatus(label,message){
    if(!active)return;
    state.textContent=message;
    orb.dataset.voice=label;
  }

  function cancelTurn(){
    if(!turn)return;
    const prior=turn;
    turn=undefined;
    if(!prior.finished)prior.reply.dataset.interrupted='true';
    prior.abort.abort();
  }

  function stop(message='Voice session ended.'){
    if(!active)return;
    active=false;
    session++;
    muted=false;
    captureMetrics=undefined;
    if(grantedForSession)cloud.checked=false;
    grantedForSession=false;
    cancelTurn();
    transport.stop();
    const context=output;
    output=undefined;
    if(context&&context.state!=='closed')void context.close().catch(()=>{});
    orb.dataset.voice='idle';
    state.textContent=message;
    mic.setAttribute('aria-pressed','false');
  }

  function append(role,value=''){
    const p=document.createElement('p');
    p.className=role;
    p.dir='auto';
    p.textContent=value;
    chat.append(p);
    chat.scrollTop=chat.scrollHeight;
    return p;
  }

  async function send(question,metrics){
    if(!active||output?.state!=='running'||!navigator.onLine||performance.now()<cooldown||!question.trim())return;
    cancelTurn();
    const history=[...chat.querySelectorAll('p.user,p.assistant')].filter(p=>p.textContent.trim()&&!p.dataset.interrupted)
      .slice(-8).map(p=>({role:p.classList.contains('user')?'user':'assistant',text:p.textContent}));
    append('user',question);
    const reply=append('assistant');
    const abort=new AbortController();
    const pending={abort,reply,finished:false};
    turn=pending;
    const signal=abort.signal;
    const start=performance.now();
    let firstText,firstSpeech,gaps=0,index=0,sawEnd=false,reachedLimit=false;
    const audio=audioBufferQueue(output,signal,{onStart:()=>{
      firstSpeech=performance.now();
      setStatus('speaking','Lina is speaking…');
    },onGap:()=>gaps++});
    setStatus('thinking','Generating reply…');
    try{
      const response=await jsonPost(endpoint,{operation:'realtime',dialect:'en-US',question,history,consent:true},signal);
      if(response.status===429)cooldown=performance.now()+1000*Math.min(3600,Math.max(5,Number(response.headers.get('Retry-After'))||30));
      if(!response.ok||!response.body||!response.headers.get('Content-Type')?.startsWith('application/x-ndjson'))throw Error('Realtime voice unavailable');
      await readVoicePackets(response.body,signal,async packet=>{
        if(sawEnd)throw Error('Unexpected voice packet after final packet');
        if(packet.type==='text'&&typeof packet.text==='string'){
          firstText??=performance.now();
          reply.textContent+=packet.text;
          chat.scrollTop=chat.scrollHeight;
        }else if(packet.type==='audio'&&packet.index===index&&typeof packet.wav==='string'){
          await audio.push(packet.wav);
          index++;
        }else if(packet.type==='end'&&index>0&&packet.count===index){
          sawEnd=true;
          reachedLimit=packet.limited;
        }else if(packet.type==='error'){
          if(packet.reason==='provider_quota')cooldown=performance.now()+60000;
          throw Error('Realtime voice unavailable');
        }else throw Error('Voice packet order changed');
      });
      if(!sawEnd)throw Error('Incomplete reply');
      await audio.drain();
      signal.throwIfAborted();
      pending.finished=true;
      dialog.dispatchEvent(new CustomEvent('lina-voice-metrics',{detail:{
        transcriptionMs:metrics?.transcriptionMs??null,
        endDetectionMs:metrics?metrics.started-metrics.speechEnd:null,
        firstTextMs:firstText===undefined?null:firstText-start,
        firstAudioMs:firstSpeech===undefined?null:firstSpeech-start,
        speechEndToAudioMs:firstSpeech===undefined||!metrics?null:firstSpeech-metrics.speechEnd,
        gaps,segments:index,requests:metrics?2:1
      }}));
      if(reachedLimit)setStatus('listening','Reply reached the voice length limit. Ask me to continue.');
      else setStatus('listening',listening());
    }catch{
      if(!signal.aborted){
        pending.reply.dataset.interrupted='true';
        if(!reply.textContent)reply.textContent='I couldn’t finish that reply.';
        abort.abort();
        setStatus('listening',performance.now()<cooldown?'Voice is temporarily rate-limited.':'The voice reply stopped. You can speak again.');
      }
    }finally{if(turn===pending)turn=undefined;}
  }

  const transport=createVoiceTransport({
    async transcribe(blob,signal){
      const started=performance.now();
      const audio=await codeAudio(blob);
      signal.throwIfAborted();
      const response=await jsonPost(transcription,{audio,mime:blob.type,language:'en',consent:true},signal);
      if(response.status===429)cooldown=performance.now()+1000*Math.min(300,Math.max(5,Number(response.headers.get('Retry-After'))||30));
      if(!response.ok)throw Error('Transcription unavailable');
      const data=await response.json();
      captureMetrics={started,speechEnd:speechEnd??started,transcriptionMs:performance.now()-started};
      return typeof data.text==='string'?data.text.trim().slice(0,750):'';
    },
    onSpeechEnd:time=>{speechEnd=time;},
    onText:text=>{const metrics=captureMetrics;captureMetrics=undefined;void send(text,metrics);},
    onLevel:()=>{},
    onState:label=>{
      if(label==='transcribing')setStatus(label,'Transcribing…');
      else if(!turn)setStatus('listening',listening());
    },
    onError:error=>{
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
      if(turn){cancelTurn();setStatus('listening',listening());return;}
      muted=!muted;
      transport.setMuted(muted);
      mic.setAttribute('aria-pressed',String(muted));
      setStatus(muted?'muted':'listening',muted?'Microphone muted.':listening());
      return;
    }
    if(privateMode?.checked){state.textContent='The voice experiment is unavailable in a private session.';return;}
    if(cloud.disabled){state.textContent='Cloud speech processing is unavailable. You can still type.';return;}
    if(!confirm('Start a continuous English voice session? While the microphone is active, spoken clips go to the transcription provider. Lina sends your question and recent dialogue to the AI provider. End the session or turn off cloud processing at any time.'))return;
    end.click();
    grantedForSession=!cloud.checked;
    cloud.checked=true;
    active=true;
    const current=++session;
    setStatus('waiting','Opening the microphone…');
    try{
      const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
      output=new Audio();
      await output.resume();
      if(!active||current!==session)return;
      await transport.start(byId('lina-device').value);
    }catch{
      if(current===session)stop('The microphone or audio output could not start.');
    }
  },true);
  end.addEventListener('click',event=>{
    if(!active)return;
    event.stopImmediatePropagation();
    stop();
  },true);
  byId('chat-form').addEventListener('submit',event=>{
    if(!active||output?.state!=='running'||!input.value.trim())return;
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
    void transport.start(event.target.value).catch(()=>{if(current===session)stop('The selected microphone could not start.');});
  },true);
  dialog.addEventListener('close',()=>stop());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('pagehide',()=>stop());
  window.addEventListener('offline',()=>{
    if(!active)return;
    transport.discardRecording();
    cancelTurn();
    setStatus('offline',listening());
  });
  window.addEventListener('online',()=>{if(active&&!muted)setStatus('listening',listening());});
}
