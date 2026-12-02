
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

const groupControls=[], originalButtons=new Map(navButtons().map(b=>[keyOf(b),b]));
const defs=[
 {id:'games',items:[['games','مكتبة الألعاب','Game library'],['upcoming','الإصدارات القادمة','Upcoming games'],['mods','ورشة المودات','Mod workshop'],['trending','المودات الرائجة','Trending mods']]},
 {id:'apps',items:[['apps','جميع البرامج','All software'],...[
 ['الذكاء الاصطناعي','AI tools'],['الحماية والأمان','Security'],['الصيانة والتنظيف','Maintenance'],['التصفح والإنترنت','Internet & browsers'],['المكتب والإنتاجية','Productivity'],['الوسائط والترفيه','Media'],['الأدوات المساعدة','Utilities'],['التطوير والبرمجة','Development']
 ].map(([ar,eng])=>['apps',ar,eng,'sb-app-category',ar])]},
 {id:'sb-builder',items:[['sb-builder','بناء تجميعة','Build a PC'],['sb-builder','مقارنة أسعار القطع','Compare part prices','sb-lab-category','sb-hardware-compare']]},
 {id:'deals',items:[['deals','جميع العروض','All deals'],['free','ألعاب مجانية','Free games'],['deals','خصومات 50% فأكثر','50%+ off','sbDealDiscount','50'],['deals','خصومات 75% فأكثر','75%+ off','sbDealDiscount','75']]},
 {id:'guides',items:[['guides','الشروحات والأخبار','Guides & news']]},
 {id:'lab',items:[['lab','تطوير الجهاز والأداء','Upgrade & performance','sb-lab-category','sb-upgrade'],['lab','مقارنة القطع والبرامج','Compare hardware & apps','sb-lab-category','sb-compare'],['lab','حل مشاكل الألعاب','Troubleshooting','sb-lab-category','sb-fix'],['lab','مصادر وأدوات خارجية','External resources','sb-lab-category','labGrid']]},
 {id:'health',items:[['health','لوحة فحص الجهاز','Health dashboard'],['health','فحص النظام والتحديثات','System & updates','sb-health-category','sb-protection-health'],['health','مواصفات الجهاز والتعريفات','My PC & drivers','sb-health-category','sb-pc'],['health','توافق الألعاب','Game compatibility','sb-health-category','sb-compat'],['health','سرعة الاتصال','Connection speed','sb-health-category','sb-speed'],['health','فحص الخصوصية','Privacy scan','sb-health-category','sb-browser-privacy'],['health','فحص أمان المتصفح','Browser security check','sb-health-category','sb-vulnerability-review'],['health','فحص الملفات المشبوهة','Suspicious file check','sb-health-category','sb-file-check'],['health','تحديثات البرامج','App updates','sb-health-category','sb-app-updates'],['health','إخلاء المسؤولية','Disclaimer','sb-health-category','sb-safe-guide']]},
 {id:'tv',items:[['tv','جميع القنوات','All channels','channel','all'],...[
 ['أخبار عربية','Arabic news','arabic'],['أخبار عالمية','World news','world'],['قنوات دينية','Religious channels','religion'],['أفلام','Films','films'],['مسلسلات','Series','series'],['أنمي','Anime','anime']
 ].map(([ar,eng,k])=>['tv',ar,eng,'channel',k])]},
 {id:'anime',items:[['anime','مكتبة المشاهدة الرسمية','Official watch library','click','sb-aw-tab-watch'],['anime','معلومات الأنمي','Anime information','anime-type','all']]},
 {id:'movies',items:[['movies','مكتبة السينما','Cinema library']]},
 {id:'themes',items:[['themes','ثيمات الكمبيوتر','PC themes']]}
];
function selectChild(item){const [key,ar,eng,filter,value]=item;const target=originalButtons.get(key);if(!target)return;
 const section=target.dataset.p;let listener;
 const apply=()=>{if(!filter)return;if(filter==='channel'){const select=$('sb-tv-category');if(select){select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}))}return}
 if(filter==='click'){$(value)?.click();return}
 if(filter==='anime-type'){$('sb-aw-tab-news')?.click();document.querySelector('#anime [data-sb-anime-type="'+value+'"]')?.click();return}
 const el=$(filter);if(el&&[...el.options].some(o=>o.value===value)){el.value=value;el.dispatchEvent(new Event('change',{bubbles:true}));}
 };
 if(filter){listener=e=>{if(e.detail?.id!==section)return;window.removeEventListener('sb-page-opened',listener);apply()};window.addEventListener('sb-page-opened',listener);setTimeout(()=>window.removeEventListener('sb-page-opened',listener),20000)}
 target.click();
}
function setOpen(control,open){control.title.setAttribute('aria-expanded',String(open));control.panel.setAttribute('aria-hidden',String(!open));control.panel.inert=!open;control.panel.classList.toggle('is-open',open);for(const b of control.members)b.tabIndex=open?0:-1;}
function openMenu(k,focus=false){const control=groupControls.find(x=>x.g.id===k);if(!control)return false;for(const other of groupControls)setOpen(other,other===control);const drawer=$('sb-menu-state');if(drawer&&matchMedia('(max-width:1024px)').matches)drawer.checked=true;if(focus){control.title.focus({preventScroll:true});control.title.scrollIntoView({block:'nearest',behavior:'auto'})}return true}
window.sbSignatureOpenMenu=openMenu;
const nestedOnly=new Set(['free','upcoming','mods','trending']);
for(const g of defs){const original=originalButtons.get(g.id);if(!original)continue;const title=original.cloneNode(true);title.removeAttribute('data-p');title.removeAttribute('data-sb-lab-shortcut');title.removeAttribute('id');title.classList.remove('active');title.classList.add('sb-signature-parent');title.dataset.signatureParent=g.id;title.type='button';title.setAttribute('aria-expanded','false');const label=title.querySelector('[data-ar]');const arrow=node('span','sb-signature-chevron','⌄');arrow.setAttribute('aria-hidden','true');title.append(arrow);
 const panel=node('div','sb-signature-submenu');panel.id='sb-submenu-'+g.id;title.setAttribute('aria-controls',panel.id);const inner=node('div','sb-signature-submenu-inner');panel.append(inner);const members=[];
 original.before(title,panel);original.classList.add('sb-signature-nav-proxy');original.hidden=true;
 for(const item of g.items){if(!originalButtons.has(item[0]))continue;const b=button('sb-signature-subitem',t(item[1],item[2]),()=>selectChild(item));b.dataset.signatureTarget=item[0];if(item[3])b.dataset.signatureFilter=item[3]+':'+item[4];b.dataset.ar=item[1];b.dataset.en=item[2];inner.append(b);members.push(b)}
 const control={g,title,label,panel,members};groupControls.push(control);title.addEventListener('click',()=>{if(title.getAttribute('aria-expanded')==='true')setOpen(control,false);else openMenu(g.id)});setOpen(control,false);
}
for(const k of nestedOnly){const b=originalButtons.get(k);if(b){b.classList.add('sb-signature-nav-proxy');b.hidden=true}}
document.addEventListener('click',e=>{const b=e.target instanceof Element?e.target.closest('#home [data-sb-tile],#home [data-sb-nav]'):null;if(!b)return;const key=b.dataset.sbTile||b.dataset.sbNav;if(groupControls.some(x=>x.g.id===key)){e.preventDefault();e.stopImmediatePropagation();openMenu(key,true)}},true);
const badgeKeys={lab:['تجريبي','Beta','beta'],health:['تجريبي','Beta','beta'],tv:['مباشر','Live TV','live'],upcoming:['قريبًا','Upcoming','soon']};
function badgeFor(b,k){if(!b||!badgeKeys[k]||b.querySelector('.sb-signature-chip'))return;const [ar,eng,state]=badgeKeys[k], chip=node('span','sb-signature-chip',t(ar,eng));chip.dataset.status=state;chip.dataset.signatureKey=k;b.append(chip)}
for(const control of groupControls)badgeFor(control.title,control.g.id);
for(const b of home.querySelectorAll('[data-sb-tile]'))badgeFor(b,b.dataset.sbTile);
const hero=home.querySelector('.hero-copy');const edition=node('span','sb-signature-edition','SIGNATURE EDITION');hero?.prepend(edition);
const panel=node('dialog','sb-signature-panel sb-command-dialog');panel.id='sb-command-dialog';panel.setAttribute('aria-labelledby','sb-signature-title');
const commandToggle=$('sb-command-toggle');
const closeCommand=()=>{if(panel.open)panel.close()};
const closeBtn=button('sb-command-close','×',closeCommand);
closeBtn.setAttribute('aria-label',t('إغلاق مركز التحكم','Close command center'));
commandToggle?.addEventListener('click',()=>{if(panel.open){closeCommand();return}panel.showModal();commandToggle.setAttribute('aria-expanded','true');closeBtn.focus()});
panel.addEventListener('close',()=>{commandToggle?.setAttribute('aria-expanded','false');if(panel.dataset.navigating!=='1')commandToggle?.focus({preventScroll:true});delete panel.dataset.navigating});
panel.addEventListener('click',e=>{if(e.target!==panel)return;const r=panel.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeCommand()});
function commandNavigate(fn){panel.dataset.navigating='1';closeCommand();fn()}
const head=node('div','sb-signature-head'), heading=node('h2','','');heading.id='sb-signature-title';const hint=node('p','','');head.append(heading,closeBtn,hint);
const grid=node('div','sb-signature-grid'), tools=node('div','sb-signature-tools'), status=node('div','sb-signature-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
const conn=node('span'), catalog=node('span');status.append(conn,catalog);
const perf=button('','',()=>{const on=!root.classList.contains('sb-signature-lite');root.classList.toggle('sb-signature-lite',on);write('lite',on);refresh()});
const resume=button('','',()=>{const k=read('last','');if(k)commandNavigate(()=>go(k))});
const all=button('','',()=>commandNavigate(()=>{const m=$('sb-menu-state');if(m&&matchMedia('(max-width:1024px)').matches){m.checked=true;return}tabs.scrollIntoView({block:'nearest'});find('home')?.focus()}));
tools.append(perf,resume,all);panel.append(head,grid,tools,status);
document.body.append(panel);
root.classList.toggle('sb-signature-lite',!!read('lite',false));
const use=read('usage',{});let catalogState='';
function refresh(){const commandLabel=t('مركز التحكم','Command center');commandToggle?.setAttribute('aria-label',commandLabel);commandToggle?.setAttribute('title',commandLabel);closeBtn.setAttribute('aria-label',t('إغلاق مركز التحكم','Close command center'));heading.textContent=t('مركز التحكم','COMMAND CENTER');hint.textContent=t('اختصاراتك في مكان واحد','Your shortcuts, one place');perf.textContent=t('وضع الأداء','Performance mode');perf.setAttribute('aria-pressed',String(root.classList.contains('sb-signature-lite')));const last=read('last','');resume.textContent=last&&find(last)?t('استكمال: ','Resume: ')+nameOf(find(last)):t('استكمال التصفح','Resume browsing');resume.disabled=!last||!find(last);all.textContent=t('جميع الأقسام','All sections');conn.textContent=navigator.onLine?t('اتصال المتصفح متاح','Browser online'):t('غير متصل','Offline');conn.dataset.online=String(navigator.onLine);catalog.textContent=catalogState||t('حالة الخدمات تُعرض عند فتح القسم','Service status appears when opened');
for(const {label,members} of groupControls){if(label)label.textContent=t(label.dataset.ar,label.dataset.en);for(const b of members)b.textContent=t(b.dataset.ar,b.dataset.en)}
for(const chip of document.querySelectorAll('[data-signature-key]')){const [ar,eng]=badgeKeys[chip.dataset.signatureKey];chip.textContent=t(ar,eng)}
grid.replaceChildren();
const keys=[...new Set([...Object.keys(use).sort((a,b)=>Number(use[b])-Number(use[a])), 'games','apps','sb-builder','health','lab','tv'])].filter(k=>k!=='home'&&find(k)).slice(0,5);
for(const k of keys){const b=button('sb-signature-card',nameOf(find(k)),()=>commandNavigate(()=>{if(!openMenu(k,true))go(k)}));b.append(node('small','',t('فتح القسم','Open section')));grid.append(b)}
const lina=button('sb-signature-card','Lina AI',()=>commandNavigate(()=>document.querySelector('a.sb-head-ai')?.click()));lina.append(node('small','',t('محادثة صوتية وكتابية','Voice & text')));grid.append(lina);
}
window.addEventListener('sb-page-opened',e=>{const k=e.detail?.shortcut||e.detail?.id;if(k==='home')for(const x of groupControls)x.title.classList.remove('sb-signature-parent-active');if(k&&k!=='home'&&find(k)){use[k]=(Number(use[k])||0)+1;write('usage',use);write('last',k);const selected=groupControls.find(x=>x.g.id===k)||groupControls.find(x=>x.g.items.some(i=>i[0]===k));for(const x of groupControls){x.title.classList.toggle('sb-signature-parent-active',x===selected);if(x===selected)setOpen(x,true);for(const child of x.members)child.classList.toggle('sb-signature-child-active',x===selected&&child.dataset.signatureTarget===k&&!child.dataset.signatureFilter)}}refresh()});
window.addEventListener('online',refresh);window.addEventListener('offline',refresh);
const priorStatus=window.sbContentStatus;window.sbContentStatus=function(kind,ok,at){if(typeof priorStatus==='function')priorStatus.apply(this,arguments);if(kind==='games'||kind==='apps'){catalogState=(kind==='games'?t('مكتبة الألعاب','Game library'):t('البرامج','Software'))+': '+(ok?t('تم التحديث','Updated'):t('تعذر التحديث','Update unavailable'));refresh()}};
new MutationObserver(()=>{catalogState='';refresh()}).observe(root,{attributes:true,attributeFilter:['lang']});
const observed=new WeakSet();
if('IntersectionObserver'in window){const io=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){io.unobserve(e.target);if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!root.classList.contains('sb-signature-lite')){e.target.classList.add('sb-signature-reveal');e.target.addEventListener('animationend',()=>e.target.classList.remove('sb-signature-reveal'),{once:true})}}},{threshold:.12});const scan=()=>{for(const card of document.querySelectorAll('.content .card,.content .sb-promo,.content .sb-mobile-tile,.content .sa-anime-card'))if(!observed.has(card)){observed.add(card);io.observe(card)}};scan();let scheduled=false;new MutationObserver(()=>{if(scheduled)return;scheduled=true;requestAnimationFrame(()=>{scheduled=false;scan()})}).observe(document.querySelector('.content'),{childList:true,subtree:true})}
refresh();
})();
