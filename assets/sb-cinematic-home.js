'use strict';
(()=>{const $=id=>document.getElementById(id),tabs=$('tabs'),query=$('sb-home-search'),results=$('sb-home-results'),notice=$('sb-home-notice'),noticeToggle=$('sb-home-notice-toggle'),glow=$('sb-home-glow'),lab=$('sb-lab-category');if(!tabs||!query||!results)return;
const en=()=>document.documentElement.lang==='en';const labels=()=>[...tabs.querySelectorAll('button[data-p]')];let labSelected=null;
function labActive(){const btns=[...tabs.querySelectorAll('button[data-p="lab"]')];if(!$('lab')?.classList.contains('show'))return;for(const b of btns)b.classList.toggle('active',labSelected?b.dataset.sbLabShortcut===labSelected:!b.dataset.sbLabShortcut);}
for(const b of tabs.querySelectorAll('button[data-p="lab"]'))b.addEventListener('click',()=>{labSelected=b.dataset.sbLabShortcut||null;if(labSelected&&lab){lab.value=labSelected;lab.dispatchEvent(new Event('change',{bubbles:true}));}labActive();});
lab?.addEventListener('change',()=>{labSelected=lab.value==='sb-builder'?lab.value:null;labActive();});window.addEventListener('sb-page-opened',e=>{if(e.detail?.id==='lab'){labSelected=e.detail.shortcut==='sb-builder'?'sb-builder':null;labActive()}});
function renderSearch(){const q=query.value.trim().toLocaleLowerCase();results.replaceChildren();if(!q){results.hidden=true;return;}const matches=labels().filter(b=>[b.textContent,b.querySelector('[data-ar]')?.dataset.ar,b.querySelector('[data-en]')?.dataset.en,b.dataset.p].filter(Boolean).join(' ').toLocaleLowerCase().includes(q));for(const b of matches){const item=document.createElement('button');item.type='button';item.textContent=b.querySelector('[data-ar]')?.textContent||b.textContent;item.addEventListener('click',()=>{b.click();query.value='';results.hidden=true;document.body.classList.remove('sb-mobile-search-open');});results.append(item);}if(!matches.length){const m=document.createElement('p');m.textContent=en()?'No matching sections.':'لا يوجد قسم مطابق.';results.append(m);}results.hidden=false;}
query.addEventListener('input',renderSearch);query.addEventListener('focus',renderSearch);query.addEventListener('keydown',e=>{if(e.key==='Escape')results.hidden=true;else if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.click();}});
noticeToggle?.addEventListener('click',()=>{notice.hidden=!notice.hidden;noticeToggle.setAttribute('aria-expanded',String(!notice.hidden));});
glow?.addEventListener('click',()=>{const on=document.body.classList.toggle('sb-low-glow');glow.setAttribute('aria-pressed',String(on));});
document.addEventListener('click',e=>{if(!e.target.closest('.sb-search,.sb-search-results'))results.hidden=true;if(notice&&!e.target.closest('.sb-header-notice,.sb-notice-toggle')){notice.hidden=true;noticeToggle.setAttribute('aria-expanded','false');}});
function translate(){query.placeholder=en()?'Search sections...':'ابحث عن قسم...';query.setAttribute('aria-label',en()?'Search sections':'ابحث عن قسم');noticeToggle?.setAttribute('aria-label',en()?'Updates':'التحديثات');glow?.setAttribute('aria-label',en()?'Reduce glow':'تقليل الإضاءة');renderSearch();}

function tileAction(key){if(key==='menu'){const box=$('sb-menu-state');if(box)box.checked=true;return;}if(key==='search'){document.body.classList.add('sb-mobile-search-open');query.focus();return;}if(key==='pc-care'){tabs.querySelector('button[data-p="home"]')?.click();$('sb-pc-care-download')?.scrollIntoView({block:'center',behavior:'smooth'});$('sb-pc-care-download')?.focus({preventScroll:true});return;}if(key==='ai'){document.querySelector('a.sb-head-ai')?.click();return;}const target=key==='sb-builder'?tabs.querySelector('[data-sb-lab-shortcut="sb-builder"]'):key==='lab'?tabs.querySelector('button[data-p="lab"]:not([data-sb-lab-shortcut])'):[...tabs.querySelectorAll('button[data-p]')].find(b=>b.dataset.p===key);target?.click();}
document.querySelectorAll('[data-sb-tile]').forEach(b=>b.addEventListener('click',()=>tileAction(b.dataset.sbTile)));
document.addEventListener('click',e=>{if(!e.target.closest('.sb-search,.sb-search-results,[data-sb-tile="search"]'))document.body.classList.remove('sb-mobile-search-open');});
query.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Enter')document.body.classList.remove('sb-mobile-search-open');});

new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});translate();
/* Accessible mobile drawer: preserve existing layout and checkbox CSS. */
const drawerState=$('sb-menu-state'),drawerToggle=$('sb-menu-toggle'),drawerClose=tabs.querySelector('.sb-drawer-close'),mobile=matchMedia('(max-width: 1024px)');
let drawerOpen=false,drawerOpener=null;const inerted=new Set();
const menuSelector='#sb-menu-toggle,[data-sb-menu-open],[data-sb-tile="menu"]';
const focusable=()=>[...tabs.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),[tabindex="0"]')].filter(el=>el.getClientRects().length);
function syncDrawer(){
 const open=mobile.matches&&drawerState.checked;
 document.querySelectorAll(menuSelector).forEach(el=>{el.setAttribute('aria-controls','tabs');el.setAttribute('aria-expanded',String(open));});
 if(open===drawerOpen)return;
 drawerOpen=open;
 if(open){
  for(let node=tabs;node&&node!==document.body;node=node.parentElement){for(const sibling of node.parentElement?.children||[]){if(sibling===node||sibling.classList.contains('sb-drawer-back')||sibling.inert||/^(SCRIPT|STYLE|LINK)$/.test(sibling.tagName))continue;sibling.inert=true;inerted.add(sibling);}}
  tabs.setAttribute('role','dialog');tabs.setAttribute('aria-modal','true');tabs.setAttribute('aria-label',en()?'Sections':'الأقسام');
  (drawerClose||focusable()[0])?.focus({preventScroll:true});
 }else{
  for(const el of inerted)el.inert=false;inerted.clear();
  tabs.removeAttribute('role');tabs.removeAttribute('aria-modal');tabs.removeAttribute('aria-label');
  const target=drawerOpener?.getClientRects().length?drawerOpener:drawerToggle;
  if(target?.getClientRects().length)target.focus({preventScroll:true});
  drawerOpener=null;
 }
}
if(drawerState&&drawerToggle){
 drawerToggle.addEventListener('click',()=>{drawerState.checked=!drawerState.checked;syncDrawer();});
 drawerClose?.addEventListener('click',()=>{drawerState.checked=false;syncDrawer();});
 drawerState.addEventListener('change',syncDrawer);
 document.addEventListener('click',e=>{const trigger=e.target.closest(menuSelector);if(trigger&&!drawerOpen)drawerOpener=trigger;queueMicrotask(syncDrawer);},true);
 document.addEventListener('keydown',e=>{if(!drawerOpen)return;if(e.key==='Escape'){e.preventDefault();drawerState.checked=false;syncDrawer();}else if(e.key==='Tab'){const items=focusable();const first=items[0],last=items.at(-1);if(!first){e.preventDefault();return;}if(!tabs.contains(document.activeElement)||(e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){e.preventDefault();(e.shiftKey?last:first).focus();}}},true);
 mobile.addEventListener('change',()=>{drawerState.checked=false;syncDrawer();});
 window.addEventListener('sb-page-opened',syncDrawer);syncDrawer();
}
/* Shareable section URLs, including browser back/forward. */
const routeButtons=labels();
function routeTarget(){const p=new URL(location.href).searchParams;const id=p.get('sb-section')||'home',shortcut=p.get('sb-tool');return routeButtons.find(b=>b.dataset.p===id&&(b.dataset.sbLabShortcut||null)===shortcut)||routeButtons.find(b=>b.dataset.p===id&&!b.dataset.sbLabShortcut)||routeButtons.find(b=>b.dataset.p==='home');}
function restoreRoute(){const b=routeTarget();if(b)b.click();}
window.addEventListener('sb-page-opened',e=>{const id=e.detail?.id;if(!routeButtons.some(b=>b.dataset.p===id))return;const url=new URL(location.href);if(id==='home')url.searchParams.delete('sb-section');else url.searchParams.set('sb-section',id);if(id==='lab'&&e.detail.shortcut==='sb-builder')url.searchParams.set('sb-tool','sb-builder');else url.searchParams.delete('sb-tool');if(url.href!==location.href)history.pushState(null,'',url);});
window.addEventListener('popstate',restoreRoute);
if(new URL(location.href).searchParams.has('sb-section'))restoreRoute();

})();