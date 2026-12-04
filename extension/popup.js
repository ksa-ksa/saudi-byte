'use strict';
const output=document.getElementById('report');
const save=document.getElementById('save');
document.getElementById('capture').onclick=async()=>{
  output.hidden=false;
  try{
    const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
    const url=tab?.url?new URL(tab.url):null;
    const domain=url&&['http:','https:'].includes(url.protocol)?url.hostname:'unavailable';
    output.textContent=['Saudi Byte Nexus diagnostic','Timestamp: '+new Date().toISOString(),'Domain: '+domain,
      'Browser language: '+navigator.language,'Tab loading state: '+(tab?.status||'unavailable'),'Scope: browser tab only'].join('\n');
    save.hidden=false;
  }catch{
    output.textContent='تعذّرت قراءة بيانات علامة التبويب.';
    save.hidden=true;
  }
};
save.onclick=()=>{
  const url=URL.createObjectURL(new Blob([output.textContent],{type:'text/plain;charset=utf-8'}));
  const a=document.createElement('a');
  a.href=url;a.download='saudi-byte-browser.log';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),3000);
};
