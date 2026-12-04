'use strict';
(()=>{
 const valid=new Set(['home','games','tv','mods','apps','movies','themes','free','deals','upcoming','guides','lab','health','trending','anime']);
 function target(){
  const p=new URL(location.href).searchParams;
  const id=p.get('sb-section')||'home';
  const shortcut=id==='lab'&&p.get('sb-tool')==='sb-builder'?'sb-builder':null;
  return {id:valid.has(id)?id:'home',shortcut};
 }
 function restore(){
  const {id,shortcut}=target();
  const buttons=[...document.querySelectorAll('#tabs button[data-p]')];
  const b=buttons.find(el=>el.dataset.p===id&&(el.dataset.sbLabShortcut||null)===shortcut);
  b?.click();
 }
 window.addEventListener('sb-page-opened',e=>{
  const id=e.detail?.id;if(!valid.has(id))return;
  const url=new URL(location.href);
  if(id==='home')url.searchParams.delete('sb-section');else url.searchParams.set('sb-section',id);
  if(id==='lab'&&e.detail?.shortcut==='sb-builder')url.searchParams.set('sb-tool','sb-builder');else url.searchParams.delete('sb-tool');
  if(url.href!==location.href)history.pushState(null,'',url);
 });
 window.addEventListener('popstate',restore);
 window.addEventListener('load',()=>{if(new URL(location.href).searchParams.has('sb-section'))restore();},{once:true});
})();
