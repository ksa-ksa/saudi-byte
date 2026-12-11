// The module is loaded only after a visitor selects a media channel.
export function mediaKind(source) {
 try {
  const url = new URL(source);
  if (url.protocol !== 'https:' || url.username || url.password) return null;
  if (/\.m3u8$/i.test(url.pathname)) return 'hls';
  if (/\.mp4$/i.test(url.pathname)) return 'mp4';
 } catch {}
 return null;
}

export function createMediaSession(frame, source, events, loadHls = () => import('/nexus/hls.min.mjs')) {
 const kind = mediaKind(source);
 if (!kind) throw new Error('Unsupported media URL');
 const video = document.createElement('video');
 video.controls = true;
 video.playsInline = true;
 video.muted = true;
 video.style.cssText = frame.style.cssText;
 frame.hidden = true;
 frame.after(video);
 let active = true, hls, last = 0;
 const fail = () => { if (active) events.fail(); };
 video.onerror = fail;
 video.onended = fail;
 video.ontimeupdate = () => {
  if (active && !video.paused && video.videoWidth && video.currentTime > last) {
   last = video.currentTime;
   events.progress();
  }
 };
 video.onvolumechange = () => { if (active) events.volume(video.muted); };
 video.onpause = () => { if (active && !video.ended) events.pause(); };
 video.onplaying = () => { if (active) events.resume(); };
 const start = () => video.play().catch(error => {
  if (!active || error.name === 'AbortError') return;
  if (error.name === 'NotAllowedError') events.manual(); else fail();
 });
 async function attach() {
  if (!active) return;
  const native = video.canPlayType('application/vnd.apple.mpegurl');
  const apple = /Apple/.test(navigator.vendor);
  if (kind === 'mp4' || (native && apple)) {
   video.src = source;
   start();
   return;
  }
  const {default: Hls} = await loadHls();
  if (!active) return;
  if (!Hls.isSupported()) {
   if (!native) return fail();
   video.src = source;
   start();
   return;
  }
  hls = new Hls({enableWorker:false, capLevelToPlayerSize:true});
  hls.on(Hls.Events.ERROR, (_, data) => { if (data.fatal) fail(); });
  hls.on(Hls.Events.MEDIA_ATTACHED, () => { if (active) hls.loadSource(source); });
  hls.on(Hls.Events.MANIFEST_PARSED, () => { if (active) start(); });
  hls.attachMedia(video);
 }
 // Let the caller install its session reference before any failure callback.
 Promise.resolve().then(attach).catch(fail);
 return {
  video,
  close() {
   if (!active) return;
   active = false;
   hls?.destroy();
   video.pause();
   video.removeAttribute('src');
   video.load();
   video.remove();
   frame.hidden = false;
  }
 };
}
