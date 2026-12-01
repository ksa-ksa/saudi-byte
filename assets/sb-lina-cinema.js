'use strict';
(()=>{
 const $=id=>document.getElementById(id),body=document.body,overlay=$('lina-cinema'),open=$('lina-cinema-open'),exit=$('lina-cinema-exit'),stage=$('lina-cinema-stage'),cards=document.querySelector('.one-personas'),shell=document.querySelector('.lite-shell'),header=document.querySelector('.lite-header'),side=document.querySelector('.lite-side'),panel=document.querySelector('.bai-chat-panel'),media=matchMedia('(max-width:1024px)'),privacy=$('lite-privacy-dialog'),cloud=$('cloud'),mic=$('lina-cinema-mic'),continuous=$('continuous'),status=$('status'),display=$('lina-cinema-status'),caption=$('lina-cinema-caption'),cc=$('lina-cinema-cc'),stop=$('lina-cinema-stop'),voice=$('lina-cinema-voice'),voicePref=$('voice');
 if(!overlay||!open||!cards||!shell||!status)return;
 let pendingMic=false,opened=false,previousMode='human',captions=true,latest='',priorFocus=null,callStarted=0,timerId=0;const timer=$('lina-cinema-timer');function clock(){const elapsed=callStarted?Math.floor((performance.now()-callStarted)/1000):0;timer.textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0');}
 function sync(){
  if(!opened)return;
  const on=continuous.getAttribute('aria-pressed')==='true',speaking=!!body.dataset.speakingPersona;
  const recording=$('mic').getAttribute('aria-pressed')==='true';if(on&&!callStarted){callStarted=performance.now();clock();timerId=setInterval(clock,1000);}else if(!on&&callStarted){callStarted=0;clearInterval(timerId);timerId=0;clock();}
  mic.setAttribute('aria-pressed',String(on));mic.textContent=on?'End voice chat':'Start voice chat';
  voice.setAttribute('aria-pressed',String(voicePref.checked));voice.textContent=voicePref.checked?'Voice on':'Voice off';
  const message=status.textContent.trim();display.textContent=message||(on?'Voice chat active':'Ready to talk');
  overlay.dataset.phase=speaking?'speaking':recording?'listening':status.classList.contains('status-active')?'working':'ready';
  caption.hidden=!captions||!latest;caption.textContent=latest;cc.setAttribute('aria-pressed',String(captions));
 }
 function enter(){
  if(opened)return;priorFocus=document.activeElement;previousMode=body.dataset.oneMode||'human';
  if(previousMode==='lite')document.querySelector('[data-one-mode="human"]').click();
  opened=true;body.classList.add('lina-cinema-active');shell.classList.remove('one-tools-open');
  overlay.hidden=false;stage.append(cards);header.inert=true;shell.inert=true;open.setAttribute('aria-expanded','true');
  sync();exit.focus();
 }
 function leave(){
  if(!opened)return;
  pendingMic=false;$('stop').click();opened=false;callStarted=0;clearInterval(timerId);timerId=0;clock();body.classList.remove('lina-cinema-active');
  if(media.matches)shell.insertBefore(cards,panel);else side.insertBefore(cards,side.children[1]||null);
  header.inert=false;shell.inert=false;overlay.hidden=true;open.setAttribute('aria-expanded','false');
  if(previousMode==='lite')document.querySelector('[data-one-mode="lite"]').click();
  if(priorFocus?.isConnected)priorFocus.focus();else open.focus();
 }
 open.addEventListener('click',enter);exit.addEventListener('click',leave);
 mic.addEventListener('click',()=>{if(!cloud.checked){pendingMic=true;$('lite-privacy-open').click();return;}continuous.click();sync();});
 $('lite-consent-agree').addEventListener('click',()=>{if(opened&&pendingMic&&cloud.checked){pendingMic=false;continuous.click();sync();}});
 stop.addEventListener('click',()=>{$('stop').click();sync();});
 voice.addEventListener('click',()=>{voicePref.checked=!voicePref.checked;voicePref.dispatchEvent(new Event('change',{bubbles:true}));if(!voicePref.checked)$('stop').click();sync();});
 cc.addEventListener('click',()=>{captions=!captions;sync();});
 $('lina-cinema-privacy').addEventListener('click',()=>$('lite-privacy-open').click());
 window.addEventListener('sb-companion-reply',e=>{latest=String(e.detail?.text||'');sync();});
 window.addEventListener('sb-companion-state',sync);cloud.addEventListener('change',sync);voicePref.addEventListener('change',sync);
 new MutationObserver(sync).observe(status,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
 new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['data-speaking-persona']});
 privacy.addEventListener('close',()=>{pendingMic=false;if(opened){sync();mic.focus();}});
 document.addEventListener('keydown',e=>{if(!opened||document.querySelector('dialog[open]'))return;if(e.key==='Escape'){e.preventDefault();leave();}else if(e.key==='Tab'){const nodes=[...overlay.querySelectorAll('button:not([disabled]),input:not([disabled])')].filter(n=>n.getClientRects().length);if(!nodes.length)return;if(e.shiftKey&&document.activeElement===nodes[0]){e.preventDefault();nodes.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===nodes.at(-1)){e.preventDefault();nodes[0].focus();}}});
 window.addEventListener('pagehide',()=>{if(opened)$('stop').click();});
})();