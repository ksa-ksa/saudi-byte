'use strict';
(()=>{
 const open=document.getElementById('sb-premiere-open'),dialog=document.getElementById('sb-premiere'),video=document.getElementById('sb-premiere-video'),close=document.getElementById('sb-premiere-close'),status=document.getElementById('sb-premiere-status');
 if(!open||!dialog||!video||!close||!status)return;
 const src='/assets/premiere/saudi-byte-trailer.mp4';
 let prior=null,active=false;
 const message=(ar,en)=>{status.textContent=document.documentElement.lang==='en'?en:ar;};
 function launch(){
  if(active)return;active=true;prior=document.activeElement;
  try{dialog.showModal();}catch{active=false;return;}
  document.documentElement.classList.add('sb-premiere-active');
  open.setAttribute('aria-expanded','true');
  message('جاري تجهيز العرض…','Preparing the premiere…');
  video.src=matchMedia('(max-width: 640px)').matches?'/assets/premiere/saudi-byte-trailer-mobile.mp4':src;video.muted=false;video.currentTime=0;
  for(const track of video.textTracks)track.mode=track.language===document.documentElement.lang?'showing':'disabled';
  void video.play().catch(()=>{if(active&&!video.error)message('اضغط تشغيل لبدء العرض.','Press Play to start the trailer.');});
  close.focus();
 }
 function finish(){if(!active)return;active=false;video.pause();video.removeAttribute('src');video.load();document.documentElement.classList.remove('sb-premiere-active');open.setAttribute('aria-expanded','false');if(dialog.open)dialog.close();prior?.focus({preventScroll:true});status.textContent='';}
 open.addEventListener('click',launch);close.addEventListener('click',finish);dialog.addEventListener('cancel',e=>{e.preventDefault();finish();});dialog.addEventListener('close',finish);
 video.addEventListener('playing',()=>{if(active)status.textContent='';});
 video.addEventListener('waiting',()=>{if(active)message('جاري التحميل…','Buffering…');});
 video.addEventListener('error',()=>{if(active)message('تعذّر تحميل الإعلان. أغلق العرض وحاول مجددًا.','Trailer could not load. Close and try again.');});
 video.addEventListener('ended',finish);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)video.pause();});
 window.addEventListener('pagehide',finish);
})();
