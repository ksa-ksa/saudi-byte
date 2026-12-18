'use strict';
(()=>{
const $=id=>document.getElementById(id),en=()=>document.documentElement.lang==='en',t=(ar,eng)=>en()?eng:ar;
const node=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
const labels=[];function bilingual(tag,ar,eng,cls){const n=node(tag,t(ar,eng),cls);labels.push([n,ar,eng]);return n}
function btn(ar,eng,fn){const b=bilingual('button',ar,eng,'btn btn-g');b.type='button';b.onclick=fn;return b}
function link(ar,eng,href){const a=bilingual('a',ar,eng,'btn btn-g');a.href=href;a.target=href.startsWith('/')?'_top':'_blank';a.rel='noopener noreferrer';return a}
function box(id,ar,eng,desc,de){const p=node('section',null,'nx-ultimate-panel');p.id=id;p.append(bilingual('h3',ar,eng),bilingual('p',desc,de,'note'));return p}
function place(id,p){const page=$(id);if(!page)return;const head=page.querySelector('.section-head,.games-head');if(head)head.after(p);else page.prepend(p)}
function row(){return node('div',null,'nx-ultimate-actions')}
function localSearch(id){const host=$(id);if(!host)return;const wrap=node('div',null,'nx-ultimate-search'),label=bilingual('label','بحث في النتائج المعروضة','Search loaded results'),input=node('input');input.type='search';input.maxLength=100;label.append(input);wrap.append(label);const update=()=>{const q=input.value.trim().toLocaleLowerCase();for(const c of host.querySelectorAll(':scope > .card, :scope > article, :scope > [data-discount]'))c.classList.toggle('nx-ultimate-excluded',!!q&&!c.textContent.toLocaleLowerCase().includes(q))};input.oninput=update;new MutationObserver(update).observe(host,{childList:true});host.before(wrap)}
// The preview frames the existing filters and result grid without recreating search behavior.
const games=$('games');
if(games){
 const genres=$('sb-genre-games'),search=games.querySelector('.games-search');
 const hero=node('div',null,'design-game-showcase');
 const story=node('section',null,'design-game-art');
 const legacyTitle=$('gamesTitle');
 if(legacyTitle){
  legacyTitle.hidden=true;
  legacyTitle.after(bilingual('h2','قسم الألعاب','Games','design-games-title'));
 }

 const featured=[
  {id:2778580,name:'ELDEN RING: Shadow of the Erdtree',detail:'https://en.bandainamcoent.eu/elden-ring/elden-ring/dlc'},
  {id:620,name:'Portal 2',detail:'https://www.thinkwithportals.com/'},
  {id:1145360,name:'Hades',detail:'https://www.supergiantgames.com/games/hades/'}
 ];
 const art=node('img',null,'design-game-slide-art');
 art.alt='';art.decoding='async';
 const name=node('h3');
 const details=link('عرض التفاصيل','View details','#');
 const steam=link('صفحة Steam','Steam store page','#');
 const actions=row();actions.append(details,steam);
 const controls=node('div',null,'design-game-slide-controls');
 const indicators=node('div',null,'design-game-slide-dots');
 let slide=0,manualPause=false,hovered=false;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const pause=btn('إيقاف التبديل','Pause rotation',()=>{manualPause=!manualPause;drawPause()});
 function drawPause(){
  const copy=labels.find(([element])=>element===pause);
  copy[1]=manualPause?'تشغيل التبديل':'إيقاف التبديل';
  copy[2]=manualPause?'Resume rotation':'Pause rotation';
  pause.textContent=t(copy[1],copy[2]);
 }
 function selectSlide(index){
  slide=(index+featured.length)%featured.length;
  const entry=featured[slide],href='https://store.steampowered.com/app/'+entry.id+'/';
  const images=[entry.image,'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+entry.id+'/header.jpg','https://cdn.cloudflare.steamstatic.com/steam/apps/'+entry.id+'/header.jpg'].filter(Boolean);
  art.hidden=false;
  const nextImage=()=>{
   const src=images.shift();
   if(src)art.src=src;else art.hidden=true;
  };
  art.onerror=nextImage;nextImage();
  name.textContent=entry.name;
  details.href=entry.detail||href+'#game_area_description';
  steam.href=href;
  [...indicators.children].forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===slide)));
 }
 function dots(){
  for(let i=indicators.children.length;i<featured.length;i++){
   const entry=featured[i];
   const dot=node('button');dot.type='button';dot.setAttribute('aria-label',entry.name);
   dot.onclick=()=>selectSlide(i);indicators.append(dot);
  }
 }
 const previous=btn('السابق','Previous',()=>selectSlide(slide-1));
 const next=btn('التالي','Next',()=>selectSlide(slide+1));
 controls.append(previous,indicators,next,pause);
 story.append(art,bilingual('span','لعبة مميزة','Featured game','design-feature-badge'),name,actions,controls);
 dots();selectSlide(0);
 story.addEventListener('pointerenter',()=>{hovered=true});
 story.addEventListener('pointerleave',()=>{hovered=false});
 story.addEventListener('keydown',event=>{
  if(event.key==='ArrowLeft'||event.key==='ArrowRight'){event.preventDefault();selectSlide(slide+(event.key==='ArrowRight'?1:-1));}
 });
 setInterval(()=>{
  if(!document.hidden&&games.classList.contains('show')&&!manualPause&&!hovered&&!story.contains(document.activeElement)&&!reduced.matches)selectSlide(slide+1);
 },10000);
 let gotFeatured=false;
 async function updateFeatured(){
  if(gotFeatured||!games.classList.contains('show'))return;
  gotFeatured=true;
  try{
   const response=await fetch('/api/sb-steam-catalog?path=%2Fapi%2Ffeaturedcategories%2F&l=english',{signal:AbortSignal.timeout(7500)});
   if(!response.ok)return;
   const data=await response.json();
   const latest=[...(data.new_releases?.items||[]),...(data.specials?.items||[])];
   const candidates=new Map();
   for(const item of latest){
    const id=Number(item.id);
    if(!Number.isSafeInteger(id)||id<1||typeof item.name!=='string'||!item.name.trim()||featured.some(x=>x.id===id)||candidates.has(id))continue;
    const image=[item.large_capsule_image,item.small_capsule_image].find(value=>{
     try{
      const u=new URL(value);
      return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&
       /(?:^|\.)steamstatic\.com$/.test(u.hostname)&&u.pathname.includes('/apps/'+id+'/');
     }catch{return false;}
    });
    if(image)candidates.set(id,{id,name:item.name.trim(),image});
    if(candidates.size>=3)break;
   }
   const loaded=await Promise.all([...candidates.values()].map(entry=>new Promise(resolve=>{
    const preview=new Image(),timeout=setTimeout(()=>resolve(null),5500);
    const finish=result=>{clearTimeout(timeout);resolve(result);};
    preview.onload=()=>finish(preview.naturalWidth>0?entry:null);
    preview.onerror=()=>finish(null);
    preview.src=entry.image;
   })));
   featured.push(...loaded.filter(Boolean));
   dots();[...indicators.children].forEach((dot,i)=>dot.setAttribute('aria-pressed',String(i===slide)));
  }catch{}
 }
 window.addEventListener('sb-page-opened',updateFeatured);
 window.addEventListener('sb-infinity-enter',updateFeatured);
 updateFeatured();
 const filter=node('section',null,'design-game-filter');
 filter.append(bilingual('h3','البحث والتصفية','Search and filters'));
 hero.append(story,filter);
 search.before(hero);
 filter.append(search,games.querySelector('.sb-filterbar'),games.querySelector('.sb-category-line'));
 const strip=node('nav',null,'design-game-genres');
 strip.setAttribute('aria-label','Game genres');
 for(const option of genres.options){
  const b=btn(option.dataset.ar||option.textContent,option.dataset.en||option.textContent,()=>{
   genres.value=option.value;
   genres.dispatchEvent(new Event('change',{bubbles:true}));
  });
  b.classList.add('design-game-genre');
  b.dataset.icon=({'':'▦','19':'⚔','492':'♜','4182':'⚑','699':'◉','3859':'⊕','122':'♟','1685':'⌖','4085':'◇'})[option.value]||'◈';
  b.dataset.genre=option.value;
  strip.append(b);
 }
 const mark=()=>{for(const control of strip.children)control.setAttribute('aria-pressed',String(control.dataset.genre===genres.value));};
 genres.addEventListener('change',mark);mark();
 const shortcuts=node('nav',null,'design-game-shortcuts');
 shortcuts.setAttribute('aria-label',t('اختصارات الألعاب','Game shortcuts'));
 for(const [ar,eng,id,icon] of [
  ['مكتبة الألعاب','Game library','games','game'],['ورشة المودات','Mod workshop','mods','layers'],
  ['المودات الرائجة','Trending mods','trending','spark-menu'],['الإصدارات القادمة','Upcoming releases','upcoming','clock-menu'],
  ['العروض','Deals','deals','tag'],['الألعاب المجانية','Free games','free','tag'],
  ['توافق جهازك مع الألعاب','Game compatibility','compat','chip'],['تشخيص الأعطال','Crash diagnosis','blackbox','box'],
  ['حالة السيرفرات','Server status','radar','radar']
 ]){
  const href=id==='compat'?'/#section=health&tool=sb-compat':'/#section='+id;
  const control=['games','blackbox','radar'].includes(id)?btn(ar,eng,()=>{
   if(id==='games'){
    $('gameGrid').scrollIntoView({block:'start'});
    return;
   }
   window.dispatchEvent(new CustomEvent('sb-game-tool',{detail:id}));
  }):link(ar,eng,href);
  if(control.tagName==='A')control.removeAttribute('target');
  const symbol=window.parent.document.getElementById('i-'+icon);
  if(symbol){
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('aria-hidden','true');svg.setAttribute('viewBox',symbol.getAttribute('viewBox')||'0 0 24 24');
   svg.append(...[...symbol.childNodes].map(child=>document.importNode(child,true)));
   const item=node('span',null,'design-game-shortcut');item.append(svg,control);shortcuts.append(item);
  }else shortcuts.append(control);
 }
 hero.before(shortcuts);
 hero.before(strip);
 const resultsTitle=bilingual('h3','أحدث الألعاب','Latest games','design-section-results');
 $('gameGrid').before(resultsTitle);
 function markResults(){
  const label=labels.find(([element])=>element===resultsTitle);
  const searching=Boolean($('gameSearch').value.trim()||genres.value);
  label[1]=searching?'نتائج الألعاب':'أحدث الألعاب';
  label[2]=searching?'Game results':'Latest games';
  resultsTitle.textContent=t(label[1],label[2]);
 }
 new MutationObserver(markResults).observe($('gameGrid'),{childList:true});
}
// Mod safety checklist. Sources remain in their own existing directory.
const m=box('nx-mod-guide','دليل تركيب المودات','Mod installation guide','قبل تثبيت أي تعديل: تأكد من الإصدار الصحيح ولا تشغّل ملفات مجهولة.','Before installing a mod, confirm compatibility and do not run unknown files.');
const checklist=[['تأكد من نسخة اللعبة ومتطلبات المود ومدير التعديلات.','Check the game version, mod requirements and mod manager.'],['خذ نسخة احتياطية من ملفات الحفظ والإعدادات.','Back up saves and settings.'],['نزّل من صفحة المشروع الأصلية واقرأ التعليقات والتحديثات.','Use the original project page and read release notes and comments.'],['ثبّت تعديلًا واحدًا كل مرة واختبر اللعبة.','Install one mod at a time and test the game.'],['راجع سياسة اللعب الجماعي ومكافحة الغش قبل التثبيت.','Check multiplayer and anti-cheat rules before installation.']];
const list=node('ol');for(const [a,e] of checklist)list.append(bilingual('li',a,e));m.append(list);const mr=row();mr.append(btn('تصفح منصات المودات','Browse mod platforms',()=>document.querySelector('#tabs button[data-p="trending"]')?.click()));m.append(mr);place('mods',m);
// Software directory: existing comparison remains canonical, add portable/alternative discovery by search.
const a=box('nx-app-discovery','برامج مفيدة حسب حاجتك','Find useful software','اختر الاستخدام لتصفية المكتبة نفسها؛ تحقق من الترخيص ومتطلبات النظام في صفحة الناشر.','Choose a use case to filter the same library. Verify license and system requirements on the publisher page.');
const ar=row();for(const [name,eng,category] of [['تحرير الصور والفيديو','Photo & video','الوسائط والترفيه'],['الأمان والخصوصية','Security & privacy','الحماية والأمان'],['المكتب والإنتاجية','Office & productivity','المكتب والإنتاجية'],['أدوات النظام','System utilities','الأدوات المساعدة']])ar.append(btn(name,eng,()=>{const s=$('sb-app-category');if([...s.options].some(o=>o.value===category)){s.value=category;s.dispatchEvent(new Event('change',{bubbles:true}))}}));
ar.append(btn('جميع البرامج','All software',()=>{const s=$('sb-app-category');s.value='الكل';s.dispatchEvent(new Event('change',{bubbles:true}))}));a.append(ar);const alt=bilingual('p','بدائل مجانية مقترحة: GIMP لتحرير الصور، LibreOffice للمكتب، Krita للرسم، Blender للتصميم ثلاثي الأبعاد. ابحث عنها في المكتبة.','Free alternatives to explore: GIMP for image editing, LibreOffice for office work, Krita for painting and Blender for 3D creation. Search the directory.','note');a.append(alt);place('apps',a);
// PC builder: budget allocation, no live quotes or suggested exact hardware.
const b=box('nx-budget-planner','خطط لتجميعتك بالريال','Plan a PC budget in SAR','توزيع استرشادي للميزانية، وليس أسعارًا حية أو توصية بتوافق قطع محددة. عدّل الأرقام حسب احتياجك ثم تحقق من التجميعة بالأداة الأصلية.','Illustrative allocation, not live prices or a compatibility guarantee. Adjust it to your needs and use the existing compatibility checks.');
const inputs=row(),budget=node('input'),label=bilingual('label','الميزانية الإجمالية (ريال)','Total budget (SAR)');budget.type='number';budget.min='500';budget.max='100000';budget.step='100';budget.value='4000';label.append(budget);inputs.append(label);const use=node('select'),ul=bilingual('label','نوع الاستخدام','Use case');for(const [v,a,e] of [['gaming','ألعاب','Gaming'],['balanced','استخدام متوازن','Balanced'],['work','إنتاجية','Productivity']]){const o=bilingual('option',a,e);o.value=v;use.append(o)}ul.append(use);inputs.append(ul);b.append(inputs);const result=node('div',null,'nx-budget-grid');b.append(result);const categories=[['المعالج','CPU'],['كرت الشاشة','GPU'],['اللوحة الأم','Motherboard'],['الذاكرة','RAM'],['التخزين','Storage'],['مزود الطاقة','PSU'],['الكيس والتبريد','Case & cooling']];
const rates={gaming:[18,40,12,8,8,8,6],balanced:[24,28,13,10,10,8,7],work:[30,15,15,15,12,7,6]};
function calculate(){result.replaceChildren();const n=Number(budget.value);if(!Number.isFinite(n)||n<500||n>100000){result.append(bilingual('p','أدخل ميزانية من 500 إلى 100000 ريال.','Enter a budget from SAR 500 to 100,000.'));return}let used=0;rates[use.value].forEach((r,i)=>{const v=i===6?Math.round(n)-used:Math.round(n*r/100);used+=v;const cell=node('div',null,'nx-budget-cell');cell.append(node('span',t(...categories[i])),node('strong',v.toLocaleString(en()?'en-SA':'ar-SA')+' SAR'),node('small',r+'%'));result.append(cell)})}
budget.oninput=use.onchange=calculate;const br=row();br.append(btn('استخدم الميزانية في التجميعة','Apply budget to PC builder',()=>{const n=Number(budget.value);if(n>=500&&n<=100000){$('b-budget').value=String(n);window.sbChooseLabTool?.('sb-builder');$('b-budget').scrollIntoView({block:'center'});$('b-budget').focus()}}));b.append(br);$('sb-builder')?.prepend(b);calculate();
// Deals: only known timestamps, no invented countdown; existing price filters keep ownership.
const d=box('nx-deals-insight','العروض بوضوح','Deals at a glance','الخصومات من Steam والمنطقة السعودية عند توفرها. يظهر موعد الانتهاء فقط عند إرساله من المصدر. الأسعار غير المعروفة لا تدخل في مقارنة الريال.','Steam deals for the Saudi region when available. Expiration is shown only when supplied. Unknown prices are excluded from SAR comparisons.');
const dr=row(),sort=node('select'),sl=bilingual('label','ترتيب النتائج المحملة','Sort loaded results');for(const [v,a,e] of [['source','ترتيب المصدر','Source order'],['discount','أعلى خصم','Highest discount'],['price','الأقل سعرًا بالريال','Lowest SAR price'],['expiry','الأقرب انتهاءً','Ending soon']]){const o=bilingual('option',a,e);o.value=v;sort.append(o)}sl.append(sort);dr.append(sl,btn('الألعاب المجانية','Free-to-play games',()=>document.querySelector('#tabs button[data-p="free"]')?.click()));d.append(dr);place('deals',d);
const dg=$('dealsGrid');function deals(){if(!dg)return;const cards=[...dg.querySelectorAll(':scope > [data-discount]')],now=Date.now();for(const c of cards){let e=c.querySelector('.nx-expiry');if(!e){e=node('p',null,'nx-expiry note');c.append(e)}const raw=Number(c.dataset.nxExpiry),time=raw>0?raw*1000:0;if(time>now){const delta=Math.ceil((time-now)/60000);e.textContent=t('ينتهي خلال: ','Ends in: ')+Math.floor(delta/1440)+t(' يوم ','d ')+Math.floor(delta%1440/60)+t(' ساعة ','h ')+delta%60+t(' دقيقة','m')}else e.textContent=time?t('موعد الانتهاء مضى؛ تحقق من المتجر.','Listed expiry has passed; check the store.'):t('موعد الانتهاء غير متاح من المصدر.','Expiry not provided by source.')}
const price=c=>c.dataset.price!==''&&Number.isFinite(Number(c.dataset.price))?Number(c.dataset.price):Infinity,expiry=c=>Number(c.dataset.nxExpiry)*1000>now?Number(c.dataset.nxExpiry):Infinity;
const ordered=cards.slice();if(sort.value==='price')ordered.sort((x,y)=>price(x)-price(y)||0);if(sort.value==='discount')ordered.sort((x,y)=>Number(y.dataset.discount)-Number(x.dataset.discount));if(sort.value==='expiry')ordered.sort((x,y)=>expiry(x)-expiry(y)||0);ordered.forEach((c,i)=>{c.style.order=String(i)})}
sort.onchange=deals;if(dg)new MutationObserver(deals).observe(dg,{childList:true});setInterval(()=>{if(!document.hidden&&$('deals')?.classList.contains('show'))deals()},60000);deals();localSearch('dealsGrid');
// Use the same local filtering UI for catalogues that do not have their own search.
for(const id of ['modGrid','themeGrid','freeGrid','upcomingGrid','guidesGrid','trendingGrid'])localSearch(id);
// Load off-screen catalogue imagery lazily and replace failed images with a clear fallback.
for(const id of ['appGrid','modGrid','movieGrid','themeGrid','freeGrid','dealsGrid','upcomingGrid','guidesGrid','trendingGrid','saAnimeGrid']){const root=$(id);if(!root)continue;const decorate=()=>{for(const img of root.querySelectorAll('img:not([data-nx-ready])')){img.dataset.nxReady='1';img.loading='lazy';img.decoding='async';const fail=()=>{setTimeout(()=>{if(!img.isConnected||!img.complete||img.naturalWidth>0||img.dataset.nxFailed)return;img.dataset.nxFailed='1';const replacement=node('span',t('الصورة غير متاحة','Image unavailable'),'nx-image-fallback');img.replaceWith(replacement)},250)};img.addEventListener('error',fail);if(img.complete&&img.naturalWidth===0&&img.getAttribute('src'))fail()}};new MutationObserver(decorate).observe(root,{childList:true,subtree:true});decorate()}

// Steam search can omit its image or return a retired capsule URL.
const steamGrid=$('gameGrid');
if(steamGrid){
 const repairSteamArt=()=>{
  for(const card of steamGrid.querySelectorAll('.game-card[data-sb-steam-id]:not([data-nx-art])')){
   card.dataset.nxArt='1';
   const steamId=card.dataset.sbSteamId;
   if(!/^[1-9][0-9]{0,9}$/.test(steamId))continue;
   const original=card.querySelector('img.gimg');
   const art=original||node('img',null,'gimg');
   art.removeAttribute('data-sb-image-fallback');
   art.alt='';
   art.loading='lazy';
   art.decoding='async';
   const candidates=[
    'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+steamId+'/header.jpg',
    'https://cdn.cloudflare.steamstatic.com/steam/apps/'+steamId+'/header.jpg'
   ].filter(url=>url!==art.getAttribute('src'));
   const next=()=>{
    const source=candidates.shift();
    if(source){art.hidden=false;art.src=source;}
    else art.replaceWith(bilingual('span','الصورة غير متاحة','Image unavailable','nx-image-fallback'));
   };
   art.addEventListener('error',next);
   if(!original)card.prepend(art);
   if(!art.getAttribute('src')||(art.complete&&!art.naturalWidth))next();
  }
 };
 new MutationObserver(repairSteamArt).observe(steamGrid,{childList:true});
 repairSteamArt();
}

const free=box('nx-free-note','الألعاب المجانية والعروض المؤقتة','Free games and temporary offers','هذه قائمة نتائج Steam المجانية؛ قد تتضمن تجارب أو عروضًا مؤقتة. راجع صفحة اللعبة لمعرفة هل هي مجانية دائمًا أو لمدة محدودة. لا نعتبر سعر الصفر وحده دليلًا على الملكية الدائمة.','Steam free results may include trials or temporary promotions. Check the store for permanent versus limited access. Zero price alone does not prove permanent ownership.');place('free',free);
// Practical editorial guides and official news sources.
const gu=box('nx-practical-guides','شروحات عملية','Practical guides','خطوات مختصرة للمشكلات اليومية، وروابط رسمية للتفاصيل.','Short steps for everyday problems, with official references.');
const guides=[
['اللعبة لا تعمل','Game will not launch',['تحقق من متطلبات التشغيل في صفحة اللعبة.','تحقق من ملفات اللعبة عبر المتجر، ثم أعد التشغيل.','إذا تكرر الخطأ دوّن رمزه وافتح مركز تشخيص الأعطال.'],['Check game requirements.','Verify game files in the store and restart.','If the error repeats, record its code and open the crash diagnosis center.'],'https://help.steampowered.com/'],
['تحديث ويندوز بأمان','Update Windows safely',['احفظ الملفات المهمة واشحن اللابتوب.','افتح الإعدادات ثم Windows Update.','راجع المشكلات المعروفة في Microsoft قبل التحديث الكبير.'],['Back up important files and plug in your laptop.','Open Settings, then Windows Update.','Check Microsoft known issues before a major update.'],'https://learn.microsoft.com/windows/release-information'],
['ضعف الاتصال أثناء اللعب','Poor gaming connection',['أوقف التنزيلات الكبيرة مؤقتًا.','اختبر SPEED PRO باستخدام الكابل إن أمكن.','راجع حالة خادم اللعبة في GLOBAL RADAR.'],['Pause large downloads.','Run SPEED PRO using Ethernet if possible.','Check the game service in GLOBAL RADAR.'],'/nexus/speed-pro.html'],
['تحميل البرامج بأمان','Download software safely',['ابدأ من الموقع الرسمي للناشر.','لا تعطّل الحماية لتشغيل ملف مجهول.','راجع رابط التنزيل وسمعة المصدر قبل التثبيت.'],['Start from the publisher website.','Do not disable protection for unknown files.','Check the download URL and publisher reputation.'],'/nexus/toolbox.html#link']];
for(const [ar,eng,steps,stepsEn,url] of guides){const item=node('details'),title=bilingual('summary',ar,eng),ol=node('ol');steps.forEach((x,i)=>ol.append(bilingual('li',x,stepsEn[i])));item.append(title,ol,link('المصدر أو الأداة','Source or tool',url));gu.append(item)}
const news=box('nx-news','أحدث الأخبار من مصادرها','Latest news from sources','عناوين مباشرة من المدونات الرسمية عند توفرها، بلغتها الأصلية. افتح المصدر لقراءة الخبر كاملاً.','Live headlines from official blogs when available, in their original language. Open the source to read the full story.');
const newsStatus=node('p',null,'note'),newsList=node('div',null,'nx-news-grid');newsStatus.setAttribute('role','status');let fetched=0,busy=false,latestNews=[];
async function loadNews(){if(busy)return;busy=true;newsStatus.textContent=t('جارٍ جلب الأخبار…','Fetching news…');try{const r=await fetch('/api/sb-ultimate-news',{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data.items))throw Error();latestNews=[];newsList.replaceChildren();for(const item of data.items){const u=new URL(item.url);if(u.protocol!=='https:'||!['blogs.windows.com','news.xbox.com'].includes(u.hostname))continue;const card=node('article',null,'nx-news-card'),title=node('a',item.title);title.href=u.href;title.target='_blank';title.rel='noopener noreferrer';latestNews.push({...item,url:u.href});if(item.image){
 const image=node('img',null,'design-news-thumb');
 image.alt='';
 image.width=88;
 image.height=56;
 image.loading='lazy';
 image.decoding='async';
 image.referrerPolicy='no-referrer';
 image.onerror=()=>image.remove();
 image.src=item.image;
 card.append(image);
}
const copy=node('div',null,'design-news-copy');
copy.append(title,node('small',item.source+' · '+new Date(item.date).toLocaleDateString(en()?'en-GB':'ar-SA-u-ca-gregory')));
card.append(copy);newsList.append(card)}newsStatus.textContent=newsList.children.length?t('آخر جلب: ','Last fetched: ')+new Date(data.fetchedAt).toLocaleString(en()?'en-SA':'ar-SA')+(data.unavailable?.length?t(' · بعض المصادر غير متاحة',' · Some sources unavailable'):''):t('لا توجد أخبار متاحة من المصادر الآن.','No source headlines available.');fetched=Date.now()}catch{newsStatus.textContent=t('تعذر تحديث الأخبار. افتح المصادر الرسمية أدناه.','News update failed. Open the official sources below.')}finally{busy=false}}
const nr=row();nr.append(btn('تحديث الأخبار','Refresh news',loadNews),link('Windows Blog','Windows Blog','https://blogs.windows.com/windowsexperience/'),link('Xbox Wire','Xbox Wire','https://news.xbox.com/'),link('Steam News','Steam News','https://store.steampowered.com/news/'));news.append(newsList,nr,newsStatus);gu.after(news);place('guides',gu);gu.after(news);
const apps=$('apps');
if(apps){
 const heading=apps.querySelector('.section-head');
 const side=node('nav',null,'design-tech-side');
 side.setAttribute('aria-label','Technology sections');
 const drawer=node('details',null,'design-tech-drawer');
 const drawerLabel=bilingual('summary','أقسام التقنية','Technology sections');
 const compact=matchMedia('(max-width:1024px)');
 drawer.open=!compact.matches;
 compact.addEventListener('change',e=>{drawer.open=!e.matches;});
 drawer.append(drawerLabel);
 const category=$('sb-app-category');
 const topics=node('div',null,'design-tech-topics');
 const mark=()=>{for(const b of topics.children)b.setAttribute('aria-pressed',String(b.dataset.category===category.value));};
 const renderTopics=()=>{
  for(let i=labels.length-1;i>=0;i--){
   if(topics.contains(labels[i][0]))labels.splice(i,1);
  }
  topics.replaceChildren();
  for(const option of category.options){
   const b=btn(option.dataset.ar||option.textContent,option.dataset.en||option.textContent,()=>{
    category.value=option.value;
    category.dispatchEvent(new Event('change',{bubbles:true}));
    $('appGrid').scrollIntoView({block:'nearest'});
   });
   b.dataset.category=option.value;
   b.dataset.icon=({'الكل':'▦','الحماية والأمان':'◇','الأدوات المساعدة':'⚙','المكتب والإنتاجية':'▤','الوسائط والترفيه':'▷'})[option.value]||'◈';
   topics.append(b);
  }
  mark();
 };
 category.addEventListener('change',mark);
 new MutationObserver(renderTopics).observe(category,{childList:true});
 renderTopics();
 drawer.append(link('تجميعات الكمبيوتر','PC builds','/#section=lab'),link('صحة الجهاز','PC health','/#section=health'),link('الشروحات والأخبار','Guides and news','/#section=guides'),topics);
 side.append(drawer);
 heading.after(side);
 const feature=node('section',null,'design-tech-feature');
 const lead=bilingual('h3','أخبار التقنية','Technology news');
 const copy=bilingual('p','تابع أحدث الأخبار من مصادرها الرسمية','Read the latest news from official sources');
 const action=link('اقرأ الأخبار','Read the news','/#section=guides');
 const image=node('img',null,'design-news-art');
 image.alt='';image.hidden=true;image.referrerPolicy='no-referrer';
 image.onerror=()=>{image.hidden=true;feature.classList.remove('has-image');};
 feature.append(image,lead,copy,action);
 side.after(feature);
 const update=()=>{
  const first=latestNews.find(item=>item.image)||latestNews[0];
  if(!first)return;
  const label=labels.find(([element])=>element===lead);
  if(label){label[1]=first.title;label[2]=first.title;}
  lead.textContent=first.title;
  const source=labels.find(([element])=>element===copy);
  const publishDate=new Date(first.date);
  if(source){
   source[1]=first.source+' · '+publishDate.toLocaleDateString('ar-SA-u-ca-gregory');
   source[2]=first.source+' · '+publishDate.toLocaleDateString('en-GB');
   copy.textContent=t(source[1],source[2]);
  }
  action.href=first.url;
  action.target='_blank';
  image.hidden=true;
  feature.classList.remove('has-image');
  if(first.image){
   image.onload=()=>{image.hidden=false;feature.classList.add('has-image');};
   image.src=first.image;
  }else image.removeAttribute('src');
 };
 new MutationObserver(update).observe(newsList,{childList:true});
}
function showNews(section){
 if(section!=='guides'&&section!=='apps')return;
 if(news.parentElement?.id!==section)place(section,news);
 if(Date.now()-fetched>300000)loadNews();
}
window.addEventListener('sb-page-opened',e=>showNews(e.detail?.id));
showNews(document.querySelector('.page.show')?.id);
new MutationObserver(()=>{for(const [n,ar,eng] of labels){if(n.tagName==='LABEL'){if(n.firstChild?.nodeType===3)n.firstChild.nodeValue=t(ar,eng)}else n.textContent=t(ar,eng)}calculate();deals()}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
})();
