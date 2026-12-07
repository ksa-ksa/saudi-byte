export function createVoiceTransport({transcribe, onText, onLevel, onState, onError, canRecord, onInterrupt, onSpeechEnd}) {
  let stream, context, sharedContext, analyser, recorder, generation = 0, frame = 0, pending, muted = false;
  let source;
  let onset = 0, lastSpeech = 0, began = 0, lastPaint = 0, ambient = .009;
  let pcmNode, pcmCapture, lookback=[];
  let backgroundTimer;
  const maxLength = 12000;
  const discard = new WeakSet();
  function discardRecording(){
    pending?.abort();
    if(recorder?.state==='recording'){discard.add(recorder);recorder.stop();}
    lookback=[];
    onset=0;
  }

  function stop() {
    generation++;
    cancelAnimationFrame(frame);
    clearInterval(backgroundTimer);
    pending?.abort();
    pending = undefined;
    if (recorder?.state === 'recording') recorder.stop();
    recorder = undefined;
    pcmCapture=undefined;
    lookback=[];
    pcmNode?.port.close();
    pcmNode?.disconnect();
    pcmNode=undefined;
    source?.disconnect();
    source=undefined;
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    const previous = context;
    context = undefined;
    if (previous && !sharedContext && previous.state !== 'closed') void previous.close().catch(()=>{});
    sharedContext=false;
    analyser = undefined;
    muted = false;
    onset = lastSpeech = began = lastPaint = 0;
    onLevel(null);
  }

  function sample(now, current, samples) {
    if (current !== generation || !analyser) return;
    frame = requestAnimationFrame(time => sample(time,current,samples));
    if(sharedContext&&(pcmNode||document.hidden))return;
    sampleAnalyser(now,current,samples);
  }

  function sampleAnalyser(now,current,samples){
    analyser.getByteTimeDomainData(samples);
    let total=0;
    for(const byte of samples) total+=((byte-128)/128)**2;
    detect(now,current,Math.sqrt(total/samples.length),samples);
  }

  function detect(now,current,rms,samples){
    if(current!==generation||muted||pending||!navigator.onLine)return;
    const eligibility=canRecord();
    if(!eligibility){onset=0;return;}
    if(now-lastPaint>45){
      onLevel(samples,rms);
      lastPaint=now;
    }
    if(!recorder && eligibility!=='interrupt' && rms<.034)ambient=.96*ambient+.04*rms;
    const threshold=Math.max(eligibility==='interrupt'?.075:.025,ambient*(eligibility==='interrupt'?5:3));
    if(rms>threshold){
      if(!onset)onset=now;
      lastSpeech=now;
      if(!recorder && now-onset>(eligibility==='interrupt'?155:45)){
        if(eligibility==='interrupt')onInterrupt();
        try {
          // Preserve the beginning of short commands as well as interruptions.
          if(pcmNode&&lookback.length)recordWithPrefix(current,now);
          else record(current,now);
        }
        catch(error){stop();onError(error);}
      }
    }else if(!recorder)onset=0;
    if(recorder?.state==='recording' && (now-lastSpeech>680 || now-began>maxLength))recorder.stop();
  }

  function record(current,now) {
    const type=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus','audio/webm'].find(mime=>MediaRecorder.isTypeSupported(mime));
    const active=new MediaRecorder(stream,type?{mimeType:type,audioBitsPerSecond:32000}:{audioBitsPerSecond:32000});
    recorder=active;
    began=now;
    const chunks=[];
    active.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
    active.onerror=event=>{if(current===generation){stop();onError(event.error||Error('recording'));}};
    active.onstop=()=>{
      const mime=(active.mimeType||type||'').split(';')[0];
      void finishClip(active,current,new Blob(chunks,{type:mime}));
    };
    active.start();
    onState('listening');
  }

  async function finishClip(active,current,data) {
    if(recorder===active)recorder=undefined;
    onset=0;
    if(current!==generation||muted||discard.has(active))return;
    if(data.size<256){onState('listening');return;}
    const controller=new AbortController();
    onSpeechEnd?.(lastSpeech||performance.now());
    pending=controller;
    onState('transcribing');
    try {
      const text=await transcribe(data,controller.signal);
      if(current!==generation||controller.signal.aborted)return;
      if(text)onText(text);
      else onState('listening');
    }catch(error){
      if(current===generation&&!controller.signal.aborted)onError(error);
    }finally{
      if(pending===controller)pending=undefined;
    }
  }

  function recordWithPrefix(current,now){
    const pieces=lookback.slice(),rate=context.sampleRate;
    const active={state:'recording',stop(){
      active.state='inactive';
      pcmCapture=undefined;
      const ignored=current!==generation||muted||discard.has(active);
      void finishClip(active,current,ignored?new Blob():pcmWave(pieces,rate));
    }};
    pcmCapture=samples=>pieces.push(samples);
    recorder=active;
    began=now;
    onState('listening');
  }

  function pcmWave(chunks,rate){
    const total=chunks.reduce((sum,piece)=>sum+piece.length,0);
    const samples=new Float32Array(total);
    let offset=0;
    for(const chunk of chunks){samples.set(chunk,offset);offset+=chunk.length;}
    const target=16000,length=Math.floor(total*target/rate);
    const bytes=new ArrayBuffer(44+length*2),view=new DataView(bytes);
    for(const [i,text] of [[0,'RIFF'],[8,'WAVE'],[12,'fmt '],[36,'data']]){
      for(let n=0;n<text.length;n++)view.setUint8(i+n,text.charCodeAt(n));
    }
    view.setUint32(4,36+length*2,true);
    view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
    view.setUint32(24,target,true);view.setUint32(28,target*2,true);
    view.setUint16(32,2,true);view.setUint16(34,16,true);view.setUint32(40,length*2,true);
    for(let i=0;i<length;i++){
      const from=Math.floor(i*rate/target),until=Math.max(from+1,Math.floor((i+1)*rate/target));
      let sum=0;
      for(let n=from;n<until;n++)sum+=samples[n];
      view.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,sum/(until-from)))*32767),true);
    }
    return new Blob([bytes],{type:'audio/wav'});
  }

  function warmPrefix(ctx,source,current){
    if(!ctx.audioWorklet||!globalThis.AudioWorkletNode)return;
    void ctx.audioWorklet.addModule('/nexus/omni-pcm.js').then(()=>{
      if(generation!==current)return;
      const keep=Math.ceil(ctx.sampleRate*.4/1024);
      pcmNode=new AudioWorkletNode(ctx,'nexus-lina-input');
      pcmNode.port.onmessage=({data})=>{
        if(generation!==current||muted||!navigator.onLine)return;
        pcmCapture?.(data);
        if(!canRecord()){lookback=[];return;}
        lookback.push(data);
        if(lookback.length>keep)lookback.shift();
        if(sharedContext){
          let total=0;
          for(const value of data)total+=value*value;
          detect(performance.now(),current,Math.sqrt(total/data.length),null);
        }
      };
      source.connect(pcmNode).connect(ctx.destination);
    }).catch(()=>{});
  }

  async function start(deviceId, output) {
    stop();
    const current=generation;
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw Error('recording_unsupported');
    const microphone=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,...(deviceId?{deviceId:{exact:deviceId}}:{})},video:false});
    if(current!==generation){microphone.getTracks().forEach(track=>track.stop());return false;}
    stream=microphone;
    try{
      const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
      if(!Audio)throw Error('recording_unsupported');
      sharedContext=Boolean(output);
      context=output||new Audio();
      if(context.state!=='running')await context.resume();
      if(current!==generation)return false;
      analyser=context.createAnalyser();
      analyser.fftSize=1024;
      source=context.createMediaStreamSource(stream);
      source.connect(analyser);
      warmPrefix(context,source,current);
      for(const track of stream.getAudioTracks())track.addEventListener('ended',()=>{
        if(current===generation){stop();onError(Error('microphone_ended'));}
      },{once:true});
      ambient=.009;
      const samples=new Uint8Array(analyser.fftSize);
      frame=requestAnimationFrame(time=>sample(time,current,samples));
      if(sharedContext)backgroundTimer=setInterval(()=>{
        if(current===generation&&document.hidden&&!pcmNode&&context.state==='running')sampleAnalyser(performance.now(),current,samples);
      },32);
      onState('listening');
      return true;
    }catch(error){if(current===generation)stop();throw error;}
  }

  function setMuted(value) {
    muted=value;
    stream?.getAudioTracks().forEach(track=>{track.enabled=!value;});
    if(muted){
      discardRecording();
      onLevel(null);
    }
  }

  return {start,stop,setMuted,discardRecording};
}

// Reads playback samples without routing audio through Web Audio or changing the voice output.
export function paintWavPlayback(blob,audio,paint) {
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return ()=>{};
  let stopped=false, frame=0, previous=0;
  void blob.arrayBuffer().then(buffer=>{
    if(stopped)return;
    const data=new DataView(buffer);
    if(data.byteLength<44||data.getUint32(0)!==0x52494646||data.getUint32(8)!==0x57415645)return;
    let start=0, end=0, rate=0, channels=0;
    for(let at=12;at+8<=data.byteLength;){
      const id=data.getUint32(at), length=data.getUint32(at+4,true), body=at+8;
      if(id===0x666d7420&&length>=16&&body+16<=data.byteLength){
        if(data.getUint16(body,true)!==1||data.getUint16(body+14,true)!==16)return;
        channels=data.getUint16(body+2,true);
        rate=data.getUint32(body+4,true);
      }
      if(id===0x64617461){start=body;end=Math.min(body+length,data.byteLength);break;}
      if(length>data.byteLength-body)break;
      at=body+length+length%2;
    }
    if(!start||end<=start||!rate||channels<1||channels>8)return;
    const samples=new Uint8Array(60);
    function draw(now){
      if(stopped)return;
      if(now-previous>=34&&!audio.paused){
        previous=now;
        const from=start+Math.floor(audio.currentTime*rate)*channels*2;
        for(let i=0;i<samples.length;i++){
          const offset=from+Math.floor(i*rate/3000)*channels*2;
          samples[i]=offset+2<=end?128+(data.getInt16(offset,true)>>8):128;
        }
        paint(samples);
      }
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
  }).catch(()=>{});
  return ()=>{stopped=true;cancelAnimationFrame(frame);};
}
