
'use strict';
(()=>{
const $=id=>document.getElementById(id), root=document.documentElement, tabs=$('tabs'), home=$('home');
if(!tabs||!home)return;
const en=()=>root.lang==='en', t=(ar,enText)=>en()?enText:ar;
const read=(k,def)=>{try{return JSON.parse(localStorage.getItem('sb-signature-'+k))??def}catch{return def}};
const write=(k,v)=>{try{localStorage.setItem('sb-signature-'+k,JSON.stringify(v))}catch{}};
function node(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n}
function button(cls,txt,fn){const b=node('button',cls,txt);b.type='button';b.addEventListener('click',fn);return b}
function navButtons(){return [...tabs.querySelectorAll('button[data-p]')]}
const keyOf=b=>b.dataset.sbLabShortcut||b.dataset.p;
const find=k=>navButtons().find(b=>keyOf(b)===k);
const nameOf=b=>b?.querySelector('[data-ar]')?.textContent||b?.textContent||'';
const go=k=>find(k)?.click();
const crown=document.querySelector('.sb-new-brand');
if(crown)crown.setAttribute('aria-label','SAUDI BYTE · Home');
const groups=[
 {id:'gaming',ar:'الألعاب والمحتوى',en:'Gaming & entertainment',keys:['games','mods','free','deals','upcoming','trending','tv','anime','movies']},
 {id:'pc',ar:'العتاد والبرامج',en:'PC & software',keys:['apps','sb-builder','lab','health','themes']},
 {id:'learn',ar:'الأخبار والشروحات',en:'Guides & news',keys:['guides']}
];
const groupControls=[];
for(const g of groups){const members=g.keys.map(find).filter(Boolean);if(!members.length)continue;const title=button('sb-signature-group','',()=>{const open=title.getAttribute('aria-expanded')!=='true';title.setAttribute('aria-expanded',String(open));members.forEach(b=>b.classList.toggle('sb-signature-collapsed',!open));write('group-'+g.id,open)});const label=node('span','',t(g.ar,g.en));const arrow=node('span','sb-signature-chevron','⌄');arrow.setAttribute('aria-hidden','true');title.append(label,arrow);const open=read('group-'+g.id,true);title.setAttribute('aria-expanded',String(open));members[0].before(title);let after=title;for(const b of members){after.after(b);after=b;b.classList.toggle('sb-signature-collapsed',!open)}groupControls.push({g,title,label,members});}
const badgeKeys={lab:['تجريبي','Beta','beta'],health:['تجريبي','Beta','beta'],tv:['مباشر','Live TV','live'],upcoming:['قريبًا','Upcoming','soon']};
function badgeFor(b,k){if(!b||!badgeKeys[k]||b.querySelector('.sb-signature-chip'))return;const [ar,eng,state]=badgeKeys[k], chip=node('span','sb-signature-chip',t(ar,eng));chip.dataset.status=state;chip.dataset.signatureKey=k;b.append(chip)}
for(const b of navButtons())badgeFor(b,keyOf(b));
for(const b of home.querySelectorAll('[data-sb-tile]'))badgeFor(b,b.dataset.sbTile);
const hero=home.querySelector('.hero-copy');const edition=node('span','sb-signature-edition','SIGNATURE EDITION');hero?.prepend(edition);
const panel=node('section','sb-signature-panel');panel.setAttribute('aria-labelledby','sb-signature-title');
const head=node('div','sb-signature-head'), heading=node('h2','','');heading.id='sb-signature-title';const hint=node('p','','');head.append(heading,hint);
const grid=node('div','sb-signature-grid'), tools=node('div','sb-signature-tools'), status=node('div','sb-signature-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
const conn=node('span'), catalog=node('span');status.append(conn,catalog);
const perf=button('','',()=>{const on=!root.classList.contains('sb-signature-lite');root.classList.toggle('sb-signature-lite',on);write('lite',on);refresh()});
const resume=button('','',()=>{const k=read('last','');if(k)go(k)});
const all=button('','',()=>{const m=$('sb-menu-state');if(m&&matchMedia('(max-width:1024px)').matches){m.checked=true;return}tabs.scrollIntoView({block:'nearest'});find('home')?.focus()});
tools.append(perf,resume,all);panel.append(head,grid,tools,status);
const anchor=home.querySelector('.sb-premiere-bar')||home.querySelector('.hero');anchor?.after(panel);
root.classList.toggle('sb-signature-lite',!!read('lite',false));
const use=read('usage',{});let catalogState='';
function refresh(){heading.textContent=t('مركز التحكم','COMMAND CENTER');hint.textContent=t('اختصاراتك في مكان واحد','Your shortcuts, one place');perf.textContent=t('وضع الأداء','Performance mode');perf.setAttribute('aria-pressed',String(root.classList.contains('sb-signature-lite')));const last=read('last','');resume.textContent=last&&find(last)?t('استكمال: ','Resume: ')+nameOf(find(last)):t('استكمال التصفح','Resume browsing');resume.disabled=!last||!find(last);all.textContent=t('جميع الأقسام','All sections');conn.textContent=navigator.onLine?t('اتصال المتصفح متاح','Browser online'):t('غير متصل','Offline');conn.dataset.online=String(navigator.onLine);catalog.textContent=catalogState||t('حالة الخدمات تُعرض عند فتح القسم','Service status appears when opened');
for(const {g,label} of groupControls)label.textContent=t(g.ar,g.en);
for(const chip of document.querySelectorAll('[data-signature-key]')){const [ar,eng]=badgeKeys[chip.dataset.signatureKey];chip.textContent=t(ar,eng)}
grid.replaceChildren();
const keys=[...new Set([...Object.keys(use).sort((a,b)=>Number(use[b])-Number(use[a])), 'games','apps','sb-builder','health','lab','tv'])].filter(k=>k!=='home'&&find(k)).slice(0,5);
for(const k of keys){const b=button('sb-signature-card',nameOf(find(k)),()=>go(k));b.append(node('small','',t('فتح القسم','Open section')));grid.append(b)}
const lina=button('sb-signature-card','Lina AI',()=>document.querySelector('a.sb-head-ai')?.click());lina.append(node('small','',t('محادثة صوتية وكتابية','Voice & text')));grid.append(lina);
}
window.addEventListener('sb-page-opened',e=>{const k=e.detail?.shortcut||e.detail?.id;if(k&&k!=='home'&&find(k)){use[k]=(Number(use[k])||0)+1;write('usage',use);write('last',k);for(const {g,title,members} of groupControls)if(g.keys.includes(k)){title.setAttribute('aria-expanded','true');members.forEach(b=>b.classList.remove('sb-signature-collapsed'))}}refresh()});
window.addEventListener('online',refresh);window.addEventListener('offline',refresh);
const priorStatus=window.sbContentStatus;window.sbContentStatus=function(kind,ok,at){if(typeof priorStatus==='function')priorStatus.apply(this,arguments);if(kind==='games'||kind==='apps'){catalogState=(kind==='games'?t('مكتبة الألعاب','Game library'):t('البرامج','Software'))+': '+(ok?t('تم التحديث','Updated'):t('تعذر التحديث','Update unavailable'));refresh()}};
new MutationObserver(()=>{catalogState='';refresh()}).observe(root,{attributes:true,attributeFilter:['lang']});
const observed=new WeakSet();
if('IntersectionObserver'in window){const io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){io.unobserve(e.target);if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!root.classList.contains('sb-signature-lite')){e.target.classList.add('sb-signature-reveal');e.target.addEventListener('animationend',()=>e.target.classList.remove('sb-signature-reveal'),{once:true})}}},{threshold:.12});const scan=()=>{for(const card of document.querySelectorAll('.content .card,.content .sb-promo,.content .sb-mobile-tile,.content .sa-anime-card'))if(!observed.has(card)){observed.add(card);io.observe(card)}};scan();let scheduled=false;new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;scan()})}).observe(document.querySelector('.content'),{childList:true,subtree:true})}
refresh();
})();
