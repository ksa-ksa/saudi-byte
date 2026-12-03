'use strict';
(()=>{const $=id=>document.getElementById(id),tabs=$('tabs'),query=$('sb-home-search'),results=$('sb-home-results'),notice=$('sb-home-notice'),noticeToggle=$('sb-home-notice-toggle'),glow=$('sb-home-glow'),lab=$('sb-lab-category');if(!tabs||!query||!results)return;
const en=()=>document.documentElement.lang==='en';const labels=()=>[...tabs.querySelectorAll('button[data-p]')];let labSelected=null;
function labActive(){const btns=[...tabs.querySelectorAll('button[data-p="lab"]')];if(!$('lab')?.classList.contains('show'))return;for(const b of btns)b.classList.toggle('active',labSelected?b.dataset.sbLabShortcut===labSelected:!b.dataset.sbLabShortcut);}
for(const b of tabs.querySelectorAll('button[data-p="lab"]'))b.addEventListener('click',()=>{labSelected=b.dataset.sbLabShortcut||null;if(labSelected&&lab){lab.value=labSelected;lab.dispatchEvent(new Event('change',{bubbles:true}));}labActive();});
lab?.addEventListener('change',()=>{labSelected=lab.value==='sb-builder'?lab.value:null;labActive();});window.addEventListener('sb-page-opened',e=>{if(e.detail?.id==='lab'){labSelected=e.detail.shortcut==='sb-builder'?'sb-builder':null;labActive()}});

let searchEpoch=0,searchTimer=null,searchRemote=[],searchRemoteKey='',searchPending=false,searchFailed=false;
const norm=s=>String(s??'').normalize('NFKD').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').toLowerCase().trim();
function near(a,b){if(a.length<4||Math.abs(a.length-b.length)>1)return false;let i=0,j=0,d=0;while(i<a.length&&j<b.length){if(a[i]===b[j]){i++;j++;continue}if(++d>1)return false;if(a.length>=b.length)i++;if(b.length>=a.length)j++}return d+(i<a.length||j<b.length?1:0)<=1}
function score(q,v){v=norm(v);if(v===q)return 5;if(v.startsWith(q))return 4;if(v.includes(q))return 3;if(v.split(/\s+/).some(x=>near(q,x)))return 1;return 0}
function searchCatalog(){const rows=[];const push=(kind,name,extra,action)=>{if(name)rows.push({kind,name:String(name),extra:String(extra||''),action})};const nav=(key,shortcut)=>labels().find(b=>b.dataset.p===key&&(!shortcut||b.dataset.sbLabShortcut===shortcut));
for(const b of labels()){const x=b.querySelector('[data-ar]');push('section',x?.textContent||b.textContent,[x?.dataset.ar,x?.dataset.en,b.dataset.p].join(' '),()=>b.click())}
const local=(arr,kind,section)=>{for(const x of arr||[]){const l=typeof localized==='function'?localized(x,section):x;push(kind,l.n||x.n,[x.n,x.s,x.c,l.s,l.c].join(' '),()=>{nav(section)?.click();const show=()=>{const c=[...document.querySelectorAll('#'+section+' [data-sb-key]')].find(el=>el.dataset.sbKey===String(x.id));if(c){c.scrollIntoView({block:'center',behavior:'auto'});c.querySelector('.det')?.focus({preventScroll:true});return true}return false};if(!show())window.addEventListener('sb-page-opened',function done(e){if(e.detail?.id!==section)return;window.removeEventListener('sb-page-opened',done);show()})})}};
try{if(typeof apps!=='undefined')local(apps,'app','apps');if(typeof modsList!=='undefined')local(modsList,'mod','mods');if(typeof themes!=='undefined')local(themes,'app','themes');if(typeof movies!=='undefined')local(movies,'media','movies')}catch{}
for(const page of document.querySelectorAll('.page:not(#home)'))for(const card of page.querySelectorAll('.card,.sa-anime-card')){const name=card.querySelector('h3,h4,.sa-anime-title,.sa-anime-poster strong')?.textContent?.trim();if(name)push(page.id==='games'||['deals','free','upcoming'].includes(page.id)?'game':page.id==='mods'||page.id==='trending'?'mod':page.id==='apps'?'app':page.id==='lab'||page.id==='health'?'tool':'media',name,card.querySelector('.cdesc')?.textContent,()=>{nav(page.id)?.click();card.scrollIntoView({block:'center',behavior:'auto'})})}
push('tool','Lina AI','لينا مساعد ذكي assistant voice chat',()=>document.querySelector('a.sb-head-ai')?.click());
return rows}
const kindNames={section:['الأقسام','Sections'],game:['الألعاب','Games'],app:['البرامج','Software'],mod:['المودات','Mods'],tool:['الأدوات','Tools'],media:['المحتوى','Media']};
function renderSearch(allowRemote=false){const raw=query.value.trim(),q=norm(raw);results.replaceChildren();if(!q){results.hidden=true;searchEpoch++;clearTimeout(searchTimer);searchRemoteKey='';searchRemote=[];searchPending=false;searchFailed=false;return;}
const rows=searchCatalog();if(searchRemoteKey===q)rows.push(...searchRemote);
const seen=new Set(), ranked=rows.map(r=>({...r,s:Math.max(score(q,r.name),score(q,r.extra))})).filter(r=>r.s>0).sort((a,b)=>b.s-a.s).filter(r=>{const k=r.kind+':'+norm(r.name);if(seen.has(k))return false;seen.add(k);return true}).slice(0,24);
for(const kind of Object.keys(kindNames)){const group=ranked.filter(x=>x.kind===kind);if(!group.length)continue;const label=document.createElement('div');label.className='sb-signature-search-kind';label.textContent=kindNames[kind][en()?1:0];results.append(label);for(const r of group){const item=document.createElement('button');item.type='button';item.textContent=r.name;item.addEventListener('click',()=>{const action=r.action;query.value='';results.hidden=true;searchEpoch++;clearTimeout(searchTimer);document.body.classList.remove('sb-mobile-search-open');action()});results.append(item)}}
if(!ranked.length||searchPending||searchFailed){const p=document.createElement('p');p.textContent=searchPending?(en()?'Searching Steam…':'جارٍ البحث في Steam…'):searchFailed?(en()?'Steam results unavailable. Local matches shown.':'تعذر البحث في Steam، تظهر النتائج المحلية.'):(en()?'No local matches.':'لا توجد نتائج محلية مطابقة.');results.append(p)}const remoteButton=document.createElement('button');remoteButton.type='button';remoteButton.dataset.sbSteamSearch='1';remoteButton.textContent=en()?'Search Steam (external)':'البحث في Steam (خارجي)';remoteButton.disabled=q.length<2||searchPending;remoteButton.addEventListener('click',()=>renderSearch(true));results.append(remoteButton);results.hidden=false;
if(allowRemote&&q.length>=2&&!searchPending&&(searchRemoteKey!==q||searchFailed)){searchRemoteKey=q;searchRemote=[];searchPending=true;searchFailed=false;remoteButton.disabled=true;remoteButton.textContent=en()?'Searching Steam…':'جارٍ البحث في Steam…';const epoch=++searchEpoch;clearTimeout(searchTimer);searchTimer=setTimeout(async()=>{try{const u='https://store.steampowered.com/api/storesearch/?term='+encodeURIComponent(raw)+'&l='+(en()?'english':'arabic')+'&cc=sa';const data=await steamFetchUrl(u);if(epoch!==searchEpoch||norm(query.value)!==q)return;searchRemote=(data.items||[]).filter(x=>x.type==='app'&&x.name).slice(0,10).map(x=>({kind:'game',name:x.name,extra:raw,action:()=>{const b=labels().find(b=>b.dataset.p==='games');const input=$('gameSearch');if(input)input.value=x.name;b?.click();if(input){$('gameSearchBtn')?.click()}}}));}catch{if(epoch!==searchEpoch)return;searchFailed=true}finally{if(epoch===searchEpoch&&norm(query.value)===q){searchPending=false;renderSearch(false)}}},400)}
}

query.addEventListener('input',()=>{searchEpoch++;clearTimeout(searchTimer);searchRemote=[];searchRemoteKey='';searchPending=false;searchFailed=false;renderSearch();});query.addEventListener('focus',()=>renderSearch());query.addEventListener('keydown',e=>{if(e.key==='Escape')results.hidden=true;else if(e.key==='Enter'){e.preventDefault();results.querySelector('button')?.click();}});
noticeToggle?.addEventListener('click',()=>{notice.hidden=!notice.hidden;noticeToggle.setAttribute('aria-expanded',String(!notice.hidden));});
glow?.addEventListener('click',()=>{const on=document.body.classList.toggle('sb-low-glow');glow.setAttribute('aria-pressed',String(on));});
document.addEventListener('click',e=>{if(!e.target.closest('.sb-search,.sb-search-results'))results.hidden=true;if(notice&&!e.target.closest('.sb-header-notice,.sb-notice-toggle')){notice.hidden=true;noticeToggle.setAttribute('aria-expanded','false');}});
function translate(){query.placeholder=en()?'Search games, apps, mods…':'ابحث عن لعبة، برنامج، مود…';query.setAttribute('aria-label',en()?'Search the site':'ابحث في الموقع');noticeToggle?.setAttribute('aria-label',en()?'Updates':'التحديثات');glow?.setAttribute('aria-label',en()?'Reduce glow':'تقليل الإضاءة');renderSearch();}

function tileAction(key){if(key==='menu'){const box=$('sb-menu-state');if(box){box.checked=true;box.dispatchEvent(new Event('change'));}return;}if(key==='search'){document.body.classList.add('sb-mobile-search-open');query.focus();return;}if(key==='pc-care'){tabs.querySelector('button[data-p="home"]')?.click();$('sb-pc-care-download')?.scrollIntoView({block:'center',behavior:'smooth'});$('sb-pc-care-download')?.focus({preventScroll:true});return;}if(key==='ai'){document.querySelector('a.sb-head-ai')?.click();return;}const target=key==='sb-builder'?tabs.querySelector('[data-sb-lab-shortcut="sb-builder"]'):key==='lab'?tabs.querySelector('button[data-p="lab"]:not([data-sb-lab-shortcut])'):[...tabs.querySelectorAll('button[data-p]')].find(b=>b.dataset.p===key);target?.click();}
document.querySelectorAll('[data-sb-tile]').forEach(b=>b.addEventListener('click',()=>tileAction(b.dataset.sbTile)));
document.addEventListener('click',e=>{if(!e.target.closest('.sb-search,.sb-search-results,[data-sb-tile="search"]'))document.body.classList.remove('sb-mobile-search-open');});
query.addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='Enter')document.body.classList.remove('sb-mobile-search-open');});

new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});translate();
/* Mobile drawer: preserve the existing visual menu; isolate keyboard and AT focus. */
const drawerState=$('sb-menu-state'),drawerToggle=$('sb-menu-toggle'),drawerClose=tabs.querySelector('.sb-drawer-close'),mobile=matchMedia('(max-width: 1024px)');
let drawerOpen=false,drawerOpener=null;const inerted=new Set();
const menuSelector='#sb-menu-toggle,[data-sb-menu-open],[data-sb-tile="menu"]';
const focusable=()=>[...tabs.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),[tabindex="0"]')].filter(el=>!el.closest('[inert],[hidden]')&&el.tabIndex>=0&&el.getClientRects().length);
function syncDrawer(){
 const open=mobile.matches&&drawerState.checked;
 document.querySelectorAll(menuSelector).forEach(el=>{el.setAttribute('aria-controls','tabs');el.setAttribute('aria-expanded',String(open));});
 if(open===drawerOpen)return;
 drawerOpen=open;
 if(open){
  for(let node=tabs;node&&node!==document.body;node=node.parentElement){for(const sibling of node.parentElement?.children||[]){if(sibling===node||sibling.classList.contains('sb-drawer-back')||sibling.inert||/^(SCRIPT|STYLE|LINK)$/.test(sibling.tagName))continue;sibling.inert=true;inerted.add(sibling);}}
  tabs.setAttribute('role','dialog');tabs.setAttribute('aria-modal','true');tabs.setAttribute('aria-label',en()?'Sections':'الأقسام');
  const focusDrawer=()=>{if(!drawerOpen||tabs.contains(document.activeElement))return;const target=focusable()[0]||drawerClose;target?.focus({preventScroll:true});};
  focusDrawer();requestAnimationFrame(focusDrawer);setTimeout(focusDrawer,280);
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
 tabs.parentElement.querySelector('.sb-drawer-back')?.addEventListener('click',e=>{e.preventDefault();drawerState.checked=false;syncDrawer();});
 drawerState.addEventListener('change',syncDrawer);
 document.addEventListener('click',e=>{const trigger=e.target.closest(menuSelector+',#home [data-sb-tile],#home [data-sb-nav]');if(trigger&&!drawerOpen)drawerOpener=trigger;queueMicrotask(syncDrawer);},true);
 document.addEventListener('keydown',e=>{if(!drawerOpen)return;if(e.key==='Escape'){e.preventDefault();drawerState.checked=false;syncDrawer();}else if(e.key==='Tab'){const items=focusable();const first=items[0],last=items.at(-1);if(!first){e.preventDefault();return;}if(!tabs.contains(document.activeElement)||(e.shiftKey&&document.activeElement===first)||(!e.shiftKey&&document.activeElement===last)){e.preventDefault();(e.shiftKey?last:first).focus();}}},true);
 mobile.addEventListener('change',()=>{drawerState.checked=false;syncDrawer();});
 window.addEventListener('sb-page-opened',syncDrawer);syncDrawer();
}

})();