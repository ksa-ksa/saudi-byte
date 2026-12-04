export function createVoiceTransport({transcribe, onText, onLevel, onState, onError, canRecord, onInterrupt}) {
  let stream, context, analyser, recorder, generation = 0, frame = 0, pending, muted = false;
  let onset = 0, lastSpeech = 0, began = 0, lastPaint = 0, ambient = .009;
  const maxLength = 12000;
  const discard = new WeakSet();
  function discardRecording(){
    pending?.abort();
    if(recorder?.state==='recording'){discard.add(recorder);recorder.stop();}
    onset=0;
  }

  function stop() {
    generation++;
    cancelAnimationFrame(frame);
    pending?.abort();
    pending = undefined;
    if (recorder?.state === 'recording') recorder.stop();
    recorder = undefined;
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    const previous = context;
    context = undefined;
    if (previous && previous.state !== 'closed') void previous.close().catch(()=>{});
    analyser = undefined;
    muted = false;
    onset = lastSpeech = began = lastPaint = 0;
    onLevel(null);
  }

  function sample(now, current, samples) {
    if (current !== generation || !analyser) return;
    frame = requestAnimationFrame(time => sample(time,current,samples));
    if (muted || pending) return;
    analyser.getByteTimeDomainData(samples);
    let total=0;
    for(const byte of samples) total+=((byte-128)/128)**2;
    const rms=Math.sqrt(total/samples.length);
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
        try {record(current,now);}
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
    active.onstop=async()=>{
      if(recorder===active)recorder=undefined;
      onset=0;
      if(current!==generation||muted||discard.has(active))return;
      const mime=(active.mimeType||type||'').split(';')[0];
      const data=new Blob(chunks,{type:mime});
      if(data.size<256){onState('listening');return;}
      const controller=new AbortController();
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
    };
    active.start();
    onState('listening');
  }

  async function start(deviceId) {
    stop();
    const current=generation;
    if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')throw Error('recording_unsupported');
    const microphone=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,...(deviceId?{deviceId:{exact:deviceId}}:{})},video:false});
    if(current!==generation){microphone.getTracks().forEach(track=>track.stop());return false;}
    stream=microphone;
    try{
      const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
      if(!Audio)throw Error('recording_unsupported');
      context=new Audio();
      await context.resume();
      if(current!==generation)return false;
      analyser=context.createAnalyser();
      analyser.fftSize=1024;
      context.createMediaStreamSource(stream).connect(analyser);
      for(const track of stream.getAudioTracks())track.addEventListener('ended',()=>{
        if(current===generation){stop();onError(Error('microphone_ended'));}
      },{once:true});
      ambient=.009;
      const samples=new Uint8Array(analyser.fftSize);
      frame=requestAnimationFrame(time=>sample(time,current,samples));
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
