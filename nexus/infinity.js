import {normalize,rank,similar,calendar,familyEligible,url,clean} from './infinity-model.mjs';
import {mountTurkish} from './infinity-turkish.mjs';
import {blockedWatchImage} from './watch-poster-review.mjs';
import {entertainmentTabs,findOfficialWatch} from './entertainment-navigation.mjs';
const $=id=>document.getElementById(id), en=()=>document.documentElement.lang==='en', t=(ar,eng)=>en()?eng:ar;
const n=(tag,cls='',text='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==null&&text!=='')e.textContent=text;return e};
const button=(text,fn,cls='')=>{const b=n('button',cls,text);b.type='button';b.onclick=fn;return b};
const link=(label,href)=>{const a=n('a','inf-button',label);try{const u=new URL(href);if(u.protocol==='https:'&&!u.username&&!u.password)a.href=u.href}catch{}a.target='_blank';a.rel='noopener noreferrer';return a};
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('sb-infinity-'+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem('sb-infinity-'+k,JSON.stringify(v))}catch{}};
const dates=(v)=>{if(!v)return '—';try{return /^\d{4}-\d{2}-\d{2}$/.test(v)?new Intl.DateTimeFormat(en()?'en-GB':'ar-SA-u-ca-gregory',{dateStyle:'medium',timeZone:'UTC'}).format(new Date(v)):new Intl.DateTimeFormat(en()?'en-GB':'ar-SA-u-ca-gregory',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Riyadh'}).format(new Date(v))}catch{return '—'}};
const imageHosts=['image.tmdb.org','mzstatic.com','tvmaze.com','anilist.co','anilistcdn.com'];
function picture(src,alt,cls=''){const wrap=n('span','inf-picture '+cls),fallback=n('span','inf-placeholder',alt||'SB');wrap.append(fallback);const u=url(src,imageHosts);if(u&&!blockedWatchImage(u)){const im=n('img');im.alt='';im.loading='lazy';im.decoding='async';im.referrerPolicy='no-referrer';im.onload=()=>wrap.classList.add('ready');im.onerror=()=>{im.remove();wrap.classList.remove('ready')};im.src=u;wrap.append(im)}return wrap}
const knownTypes=['movie','series','anime'];
const reminderKey='release-reminders';let reminderShown=new Set();
const titles=Object.fromEntries(entertainmentTabs.map(([id,ar,en])=>[id,[ar,en]]));
titles.search=['نتائج البحث الموحد','Unified search results'];
const countries=[['','كل الدول','All countries'],['SA','السعودية','Saudi Arabia'],['AE','الإمارات','UAE'],['KW','الكويت','Kuwait'],['EG','مصر','Egypt'],['TR','تركيا','Türkiye'],['KR','كوريا','Korea'],['CN','الصين','China'],['TH','تايلاند','Thailand'],['US','أمريكا','USA'],['GB','بريطانيا','UK'],['JP','اليابان','Japan'],['IN','الهند','India']];
const moods=[['','كل المزاج','Any mood'],['action','أكشن ومغامرات','Action & adventure'],['comedy','كوميديا','Comedy'],['horror','رعب وغموض','Horror & mystery'],['romance','رومانسية','Romance'],['scifi','خيال وفانتازيا','Sci-fi & fantasy'],['drama','دراما','Drama']];
const genreAR={'Action':'أكشن','Adventure':'مغامرات','Action & Adventure':'أكشن ومغامرات','Comedy':'كوميديا','Drama':'دراما','Horror':'رعب','Mystery':'غموض','Thriller':'إثارة','Fantasy':'فانتازيا','Science fiction':'خيال علمي','Sci-Fi':'خيال علمي','Sci-fi & Fantasy':'خيال وفانتازيا','Romance':'رومانسية','Animation':'رسوم متحركة','Family':'عائلي','Crime':'جريمة','Documentary':'وثائقي','History':'تاريخ','Music':'موسيقى','Sports':'رياضة','Supernatural':'خوارق','Slice of Life':'حياة يومية','Psychological':'نفسي','Mecha':'ميكا','War':'حرب'};
const genreText=v=>en()?v:genreAR[v]||v;
const statusText=v=>({RELEASING:t('يعرض الآن','Releasing'),FINISHED:t('مكتمل','Finished'),NOT_YET_RELEASED:t('قادم','Upcoming'),CANCELLED:t('ملغى','Cancelled'),HIATUS:t('متوقف مؤقتًا','Hiatus'),'Returning Series':t('مستمر','Returning series'),Ended:t('مكتمل','Ended'),Canceled:t('ملغى','Canceled'),Released:t('صدر','Released')})[v]||v;
const sourceText=x=>x==='Editorial film guide'?t('دليل تحريري · غير محدث مباشرة','Editorial guide · not live'):x==='Apple US chart'||x==='Apple US storefront'?t('Apple أمريكا · توفر السعودية غير مؤكد','Apple US · Saudi availability unconfirmed'):x;
const validItem=x=>x&&knownTypes.includes(x.type)&&typeof x.id==='string'&&typeof x.title==='string'&&Array.isArray(x.genres);
let savedItems=read('library',[]);if(!Array.isArray(savedItems))savedItems=[];savedItems=savedItems.filter(x=>validItem(x?.item)).slice(0,200);
let prefs=read('prefs',{});if(!prefs||typeof prefs!=='object')prefs={};
let mode='turkish',browse='trending',active='movies',selected=null,detailData=null,detailSeq=0,requestSeq=0,visibleCount=24,items=[],sources=[],errorSources=[],known=new Map(),cache=new Map(),activeController=null,spoilers=false;
const config={q:'',mood:'',time:0,family:false,country:'',genre:'',order:'match'};
const hub=n('section','infinity-hub');hub.id='infinity-hub';
const reminders=n('div','inf-release-notices');reminders.id='inf-release-notices';reminders.hidden=true;reminders.setAttribute('role','status');const heading=n('div','inf-masthead'),brand=n('div','inf-brand');brand.append(n('h2','','Infinity World Watch'),n('span','','Entertainment'));const brandLogo=n('img','inf-brand-logo');brandLogo.src='/nexus/design-art/infinity-lockup.webp';brandLogo.alt='';brandLogo.width=423;brandLogo.height=138;brand.append(brandLogo);heading.append(brand,n('p','inf-slogan'));
const nav=n('nav','inf-nav');nav.setAttribute('aria-label','Entertainment');
const overview=n('header','inf-design-heading');
const overviewTitle=n('h2'),overviewCopy=n('p');
overview.append(overviewTitle,overviewCopy);
const designSide=n('nav','inf-design-side');
const designDrawer=n('details','inf-categories-drawer');
const drawerLabel=n('summary');
const compactCategories=matchMedia('(max-width:760px)');
designDrawer.open=!compactCategories.matches;
compactCategories.addEventListener('change',e=>{designDrawer.open=!e.matches;});
designDrawer.append(drawerLabel,designSide);
const categoryIcons={'all-group':'▦','movie-group':'◉','series-group':'▣','anime-group':'✦','other-group':'▱',turkish:'🇹🇷',american:'🇺🇸',british:'🇬🇧',arabic:'🇸🇦',korean:'🇰🇷',chinese:'🇨🇳',japanese:'🇯🇵',thai:'🇹🇭'};
function iconLabel(control,icon,label){
 const mark=n('span','design-label-icon',icon);
 mark.setAttribute('aria-hidden','true');
 control.replaceChildren(mark,n('span','',label));
}
const designGrid=n('div','inf-design-grid'),layout=n('div','inf-layout');
const controls=new Map();

const featured=n('section','inf-feature');const picker=n('section','inf-picker'),filters=n('div','inf-filters'),resultBar=n('div','inf-result-bar'),status=n('p','inf-status'),grid=n('div','inf-grid'),more=button('',()=>{visibleCount+=24;drawGrid()},'inf-more'),details=n('section','inf-detail'),credit=n('p','inf-credit');details.hidden=true;details.tabIndex=-1;status.setAttribute('role','status');
const turkishPanel=n('section','inf-turkish');turkishPanel.hidden=true;layout.append(nav,heading,reminders,featured,picker,filters,resultBar,status,details,grid,more,turkishPanel,credit);designGrid.append(overview,designDrawer,layout);hub.append(designGrid);const officialCandidates=mountTurkish(turkishPanel,{n,t,button,picture,read,save});
turkishPanel.addEventListener('sb-watch-region-changed',updateDesignNav);
const movieRoot=$('movies'),animeRoot=$('sb-anime-news'),tvRoot=$('tv');
if(!movieRoot||!animeRoot||!tvRoot)throw Error('Infinity requires canonical sections');
movieRoot.append(hub);
const stopTrailer=()=>{const frame=details.querySelector('iframe');if(frame){frame.src='about:blank';frame.remove()}};
function closeDetails(){detailSeq++;stopTrailer();selected=null;detailData=null;details.hidden=true;details.replaceChildren()}
function navTo(v,country=''){
 document.dispatchEvent(new Event('sb-infinity-watch-stop'));
 const section=['tv','anime'].includes(v)?v:'movies';
 if(active!==section&&window.parent!==window&&window.parent.location.origin===location.origin){
  closeDetails();
  const hash=new URLSearchParams({section});
  if(section==='movies')hash.set('view',v);
  window.parent.location.hash=hash.toString();
  return;
 }
 if(v==='tv'){
  closeDetails();
  $('tabs')?.querySelector('button[data-p="tv"]')?.click();
  return;
 }
 if(v==='anime'){
  if(active!=='anime')$('tabs')?.querySelector('button[data-p="anime"]')?.click();
  $('sb-aw-tab-news')?.click();
 }else if(active!=='movies')$('tabs')?.querySelector('button[data-p="movies"]')?.click();
 mode=v;config.genre='';config.country=country;browse='trending';visibleCount=24;
 closeDetails();paint();load();
}
function updateDesignNav(){
 overviewTitle.textContent=t('قسم الترفيه','Entertainment');
 overviewCopy.textContent=t('عالم الأفلام والمسلسلات والأنمي في مكان واحد','Movies, series and anime in one place');
 drawerLabel.textContent=t('تصنيفات الترفيه','Entertainment categories');
 designSide.setAttribute('aria-label',drawerLabel.textContent);
 if(!controls.size){
  const add=(parent,key,ar,eng,view,region='')=>{
   const control=button('',()=>{
    navTo(view);
    if(region)turkishPanel.dispatchEvent(new CustomEvent('sb-watch-region',{detail:{group:region}}));
   });
   controls.set(key,{control,ar,eng,view,region});
   parent.append(control);
  };
  const group=(key,ar,eng)=>{
   const panel=n('details');
   const summary=n('summary');
   controls.set(key,{control:summary,ar,eng});
   panel.append(summary);
   designSide.append(panel);
   return panel;
  };
  add(group('all-group','الكل','All'),'all','الكتالوج الرسمي','Official catalogue','turkish','all');
  const films=group('movie-group','أفلام','Movies');
  add(films,'movie','جميع الأفلام','All movies','movie');
  add(films,'official-movies','الأفلام الرسمية','Official films','turkish','movies');
  add(films,'shorts','أفلام قصيرة','Short films','turkish','shorts');
  const series=group('series-group','مسلسلات','Series');
  add(series,'series','جميع المسلسلات','All series','series');
  const countryList=n('div','inf-country-buttons');
  series.append(countryList);
  for(const [key,ar,eng] of [
   ['turkish','تركية','Turkish'],['american','أمريكية','American'],['british','بريطانية','British'],
   ['arabic','عربية وخليجية','Arabic & Gulf'],['korean','كورية','Korean'],['chinese','صينية','Chinese'],
   ['japanese','يابانية','Japanese'],['thai','تايلاندية','Thai']
  ])add(countryList,key,ar,eng,'turkish',key);
  const animeGroup=group('anime-group','عالم الأنمي','Anime world');
  add(animeGroup,'anime','معلومات الأنمي','Anime information','anime');
  add(animeGroup,'anime-series','مسلسلات الأنمي','Anime series','turkish','anime-series');
  add(animeGroup,'anime-movies','أفلام الأنمي الكاملة','Full anime movies','turkish','anime-movies');
  add(animeGroup,'isekai','إيسيكاي','Isekai','turkish','isekai');
  add(animeGroup,'donghua','دونغهوا · أنمي صيني','Donghua · Chinese animation','turkish','donghua');
  const others=group('other-group','تصنيفات أخرى','Other categories');
  add(others,'saved',...titles.saved,'saved');
  add(others,'calendar',...titles.calendar,'calendar');
 }
 for(const [key,{control,ar,eng,view,region}] of controls){
  if(categoryIcons[key])iconLabel(control,categoryIcons[key],t(ar,eng));
  else control.textContent=t(ar,eng);
  if(view)control.setAttribute('aria-pressed',String(mode===view&&(!region||turkishPanel.dataset.watchRegion===region)));
 }
}
function makeNav(root,which){
 const tabs=root===nav?entertainmentTabs.filter(([key])=>key==='turkish'||key==='tv'):entertainmentTabs;
 if(!root.childElementCount)for(const [key] of tabs){
  const control=button('',()=>navTo(key));
  control.dataset.infView=key;
  root.append(control);
 }
 for(const control of root.children){
  const key=control.dataset.infView;
  if(key==='turkish'||key==='tv')iconLabel(control,key==='turkish'?'♛':'◉',t(...titles[key]));
  else control.textContent=t(...titles[key]);
  control.classList.toggle('current',key===which);
  control.setAttribute('aria-pressed',String(key===which));
 }
}
function select(label,values,value,change){const wrap=n('label','inf-field'),s=n('select');wrap.append(n('span','',label));for(const [v,a,b] of values){const o=n('option','',t(a,b));o.value=v;s.append(o)}s.value=String(value);s.onchange=()=>change(s.value);wrap.append(s);return wrap}
function buttonBar(){const bar=n('div','inf-pills');for(const [v,a,b] of [['trending','الرائج','Trending'],['new','الأحدث','Latest'],['rating','الأعلى تقييمًا','Top rated'],['popular','الأشهر','Popular'],['upcoming','قريبًا','Upcoming']]){const btt=button(t(a,b),()=>{browse=v;config.order=v==='rating'?'rating':v==='new'?'new':v==='upcoming'?'soon':'match';visibleCount=24;closeDetails();paint();load()},browse===v?'selected':'');btt.setAttribute('aria-pressed',String(browse===v));bar.append(btt)}return bar}
function localItem(x){const record=savedItems.find(s=>s.item.id===x.id);return record||null}
function remember(x,patch){const old=localItem(x);const obj={favorite:old?.favorite||false,watched:old?.watched||false,episode:old?.episode||0,...patch,item:{...x}};savedItems=[obj,...savedItems.filter(s=>s.item.id!==x.id)].filter(s=>s.favorite||s.watched||s.episode>0).slice(0,200);save('library',savedItems)}
function toggle(x){remember(x,{favorite:!localItem(x)?.favorite});drawGrid();drawFeature();if(selected?.id===x.id)drawDetails()}
function remind(x){if(!x.next)return;let list=read(reminderKey,[]);if(!Array.isArray(list))list=[];const has=list.some(v=>v.id===x.id);save(reminderKey,has?list.filter(v=>v.id!==x.id):[...list.filter(v=>v.id!==x.id),{id:x.id,title:x.title,next:x.next}].slice(-100));checkReminders();drawDetails();}
function checkReminders(){if(document.hidden||!['movies','anime'].includes(active))return;const box=$('inf-release-notices');if(!box)return;let list=read(reminderKey,[]);if(!Array.isArray(list))list=[];const now=Date.now();for(const x of list){const date=Date.parse(x.next);if(!Number.isFinite(date)||date<now-86400000||date>now+86400000||reminderShown.has(x.id))continue;reminderShown.add(x.id);const row=n('div','inf-note',t('موعد قريب أو اليوم: ','Upcoming or today: ')+x.title+' · '+dates(x.next));box.append(row);}box.hidden=!box.children.length;}
function downloadCalendar(x){const raw=calendar(x);if(!raw)return;const u=URL.createObjectURL(new Blob([raw],{type:'text/calendar;charset=utf-8'}));const a=n('a');a.href=u;a.download='infinity-'+x.id+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)}
function askLina(extra=''){const base=en()?'Recommend an entertainment title based on my preferences. Avoid spoilers. Do not claim streaming availability unless verified. ':'اقترحي عملًا ترفيهيًا يناسب تفضيلاتي بدون حرق، ولا تؤكدي توفر المشاهدة إلا بمصدر موثوق. ';const candidates=filtered().slice(0,8).map(x=>x.title+' ('+x.genres.join('/')+')').join('؛ ');const prompt=(base+t('النوع: ','Type: ')+t(...(titles[mode]||titles.movie))+' · '+t('المزاج: ','Mood: ')+t(...(moods.find(x=>x[0]===config.mood)||moods[0]).slice(1))+' · '+(config.time?t('حتى ','Up to ')+config.time+t(' دقيقة',' min'):'')+' · '+(config.family?t('تصنيف عائلي معروف فقط','Known family rating only'):'')+' · '+(config.q?t('الوصف: ','Description: ')+config.q:'')+' '+extra+' '+t('مرشحون من الكتالوج الحالي: ','Current catalog candidates: ')+candidates).slice(0,1400);window.dispatchEvent(new CustomEvent('sb-infinity-lina',{detail:{prompt}}))}
function paint(){heading.querySelector('.inf-slogan').textContent=t('عالم كامل من الترفيه. اكتشف، اختر، وشاهد من المصدر الرسمي.','A universe of entertainment. Discover, choose, and watch through official sources.');makeNav(nav,mode);updateDesignNav();
 picker.replaceChildren();const pHead=n('div','inf-picker-head');pHead.append(n('div','inf-ai-orb','L'),n('div','inf-picker-title',t('LINA · وش ودك تشوف؟','LINA · What should we watch?')),n('span','inf-chip',t('محرك توصيات محلي','Local recommendations')));picker.append(pHead,n('p','',t('اختر مزاجك ووقتك. التوصيات تعتمد على بيانات المكتبة، بدون اختلاق توفر أو نتائج.','Choose your mood and time. Recommendations use catalog data, not invented availability.')));
 const fields=n('div','inf-filters');fields.append(select(t('المزاج','Mood'),moods,config.mood,v=>{config.mood=v;prefs.mood=v;save('prefs',prefs);visibleCount=24;drawGrid();drawFeature()}),select(t('الوقت المتاح','Available time'),[['0','أي مدة','Any duration'],['30','30 دقيقة','30 min'],['60','ساعة','1 hour'],['90','90 دقيقة','90 min'],['120','ساعتان','2 hours'],['180','3 ساعات','3 hours']],config.time,v=>{config.time=Number(v);visibleCount=24;load()}));const fam=n('label','inf-check');const check=n('input');check.type='checkbox';check.checked=config.family;check.onchange=()=>{config.family=check.checked;visibleCount=24;load()};fam.append(check,n('span','',t('تصنيف عائلي معروف فقط','Known family rating only')));fields.append(fam);picker.append(fields);
 const actions=n('div','inf-actions');actions.append(button(t('اختاري لي يا لينا ✨','Let Lina choose ✨'),()=>askLina(),'inf-primary'),button(t('فاجئني','Surprise me'),()=>{const a=filtered();if(a.length)openDetails(a[Math.floor(Math.random()*Math.min(a.length,16))]);else status.textContent=t('لا توجد نتائج مطابقة، غيّر الفلاتر.','No matches; adjust filters.') }),button(t('مسح التفضيلات','Reset filters'),()=>{Object.assign(config,{q:'',mood:'',time:0,family:false,country:'',genre:'',order:'match'});browse='trending';closeDetails();paint();load()}));picker.append(actions);
 filters.replaceChildren();if(knownTypes.includes(mode))filters.append(buttonBar());const bar=n('div','inf-filter-row');const form=n('form','inf-search');const inp=n('input');inp.type='search';inp.maxLength=80;inp.placeholder=t('اسم العمل أو وصف مشهد…','Title or scene description…');inp.value=config.q;inp.setAttribute('aria-label',t('البحث الموحد','Unified search'));const searchBtn=button(t('بحث','Search'),()=>{});searchBtn.type='submit';form.onsubmit=e=>{e.preventDefault();config.q=inp.value.trim();visibleCount=24;config.genre='';closeDetails();paint();load()};form.append(inp,searchBtn);bar.append(form);
 if(mode!=='anime'&&mode!=='saved'&&mode!=='calendar')bar.append(select(t('الدولة','Country'),countries,config.country,v=>{config.country=v;config.genre='';visibleCount=24;load()}));
 const gs=[...new Set(items.flatMap(x=>x.genres))].sort();bar.append(select(t('التصنيف','Genre'),[['','كل التصنيفات','All genres'],...gs.map(x=>[x,genreAR[x]||x,x])],config.genre,v=>{config.genre=v;visibleCount=24;drawGrid();drawFeature()}),select(t('الترتيب','Sort'),[['match','الأنسب','Best match'],['rating','الأعلى تقييمًا','Highest rated'],['new','تاريخ الإصدار','Release date'],['soon','الأقرب إصدارًا','Upcoming date']],config.order,v=>{config.order=v;visibleCount=24;drawGrid()}));filters.append(bar);
 resultBar.replaceChildren(n('h3','',t(...titles[mode])));const buttons=n('div','inf-actions');buttons.append(button(t('بحث في كل الأنواع','Search all types'),()=>{const q=inp.value.trim();if(!q)return;config.q=q;mode='search';visibleCount=24;closeDetails();loadAll(q)},'inf-quiet'));if(mode==='series'||mode==='movie'){const target=mode==='movie'?'movies':'all';buttons.prepend(button(mode==='movie'?t('▶ أفلام كاملة للمشاهدة','▶ Full films to watch'):t('▶ شاهد المسلسلات الرسمية','▶ Watch official series'),()=>{navTo('turkish');turkishPanel.dispatchEvent(new CustomEvent('sb-watch-region',{detail:{group:target}}))},'inf-primary'));}resultBar.append(buttons);credit.replaceChildren(n('span','',t('المصادر: TMDB · AniList · Apple · TVmaze. التقييمات ومواعيد العرض من المصدر. التوصيات ليست ضمانًا للملاءمة أو توفر المشاهدة.','Sources: TMDB · AniList · Apple · TVmaze. Ratings and dates come from the provider; recommendations do not guarantee suitability or availability.')));const tmdbLink=link('TMDB','https://www.themoviedb.org/');const logo=n('img','inf-tmdb-logo');logo.alt='TMDB';logo.src='https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg';logo.referrerPolicy='no-referrer';logo.onload=()=>tmdbLink.replaceChildren(logo);credit.append(tmdbLink,n('span','', 'This product uses the TMDB API but is not endorsed or certified by TMDB.'),link('AniList','https://anilist.co/'));
}
function filtered(){const src=mode==='saved'?savedItems.map(x=>x.item):items;let rows=rank(src,{...config,order:mode==='calendar'?'soon':config.order});if(mode==='calendar'||browse==='upcoming')rows=rows.filter(x=>x.next&&Date.parse(x.next)>=Date.now()-86400000);return rows}
function infoLine(x){return [x.year?.slice(0,4),x.duration?x.duration+' '+t('د','min'):null,x.certification||null,x.score? '★ '+x.score.toFixed(1):null,statusText(x.status)].filter(Boolean).join(' · ')}
function drawFeature(){featured.replaceChildren();const list=filtered();const x=list.find(v=>v.banner)||list.find(v=>v.image)||list[0];if(!x){featured.classList.add('empty');featured.append(n('div','inf-feature-copy',t('اكتشف عالم INFINITY','Explore INFINITY')));return}featured.classList.remove('empty');featured.append(picture(x.banner||x.image,x.title,'inf-backdrop'));const copy=n('div','inf-feature-copy');copy.append(n('small','inf-kicker',t('اختيار من المكتبة','Featured from the catalog')+' / '+sourceText(x.source)),n('h2','',x.title));if(x.native&&x.native!==x.title)copy.append(n('p','inf-native',x.native));copy.append(n('p','inf-feature-meta',infoLine(x)),n('p','inf-genre',x.genres.map(genreText).join(' · ')));const a=n('div','inf-actions');a.append(button(t('تفاصيل العمل','Title details'),()=>openDetails(x),'inf-primary'),button(localItem(x)?.favorite?t('✓ في مكتبتي','✓ In my library'):t('+ مكتبتي','+ My library'),()=>toggle(x)));copy.append(a);featured.append(copy)}
function watchAvailability(work,links=false){
 const match=findOfficialWatch(work,officialCandidates());
 const out=n('div','inf-watch-availability');
 out.dataset.work=work.id;
 out.append(n('small','inf-note',match?
  t('رابط تشغيل في المشاهدة الرسمية','Listed in Official Watch'):
  t('التشغيل داخل الموقع غير مؤكّد','In-site playback unconfirmed')));
 if(match&&links)out.append(button(t('افتح المشاهدة الرسمية','Open Official Watch'),()=>{
  navTo('turkish');
  turkishPanel.dispatchEvent(new CustomEvent('sb-watch-title',{detail:{title:match.title}}));
 }));
 return out;
}
turkishPanel.addEventListener('sb-watch-catalogue-ready',()=>{
 for(const old of grid.querySelectorAll('.inf-watch-availability')){
  const work=known.get(old.dataset.work)||items.find(entry=>entry.id===old.dataset.work);
  if(work)old.replaceWith(watchAvailability(work));
 }
 if(selected)details.querySelector('.inf-watch-availability')?.replaceWith(watchAvailability(selected,true));
});
function drawGrid(){grid.replaceChildren();const rows=filtered();for(const x of rows.slice(0,visibleCount)){const c=n('article','inf-card'),open=button('',()=>openDetails(x),'inf-card-open');open.setAttribute('aria-label',x.title);const poster=picture(x.image,x.title,'inf-poster');if(x.score)poster.append(n('span','inf-score','★ '+x.score.toFixed(1)));open.append(poster,n('strong','inf-card-title',x.title));if(x.native&&x.native!==x.title)open.append(n('small','inf-native',x.native));open.append(n('small','inf-meta',infoLine(x)||t(...titles[x.type])));c.append(open,watchAvailability(x));const foot=n('div','inf-card-foot');const fav=button(localItem(x)?.favorite?'✓':'+',()=>toggle(x));fav.setAttribute('aria-label',t('حفظ ','Save ')+x.title);fav.setAttribute('aria-pressed',String(Boolean(localItem(x)?.favorite)));foot.append(n('span','inf-genre',x.genres.slice(0,2).map(genreText).join(' · ')),fav);c.append(foot);if(x.next)c.append(n('small','inf-next',t('قادم: ','Upcoming: ')+dates(x.next)+(x.nextEpisode?' · #'+x.nextEpisode:'')));grid.append(c)}
 if(!rows.length)grid.append(n('p','inf-empty',t('لا توجد أعمال مطابقة للبيانات والفلاتر الحالية. جرّب تغيير البحث أو المدة.','No matching titles in the current data. Try another search or duration.')));
 more.hidden=rows.length<=visibleCount;more.textContent=t('عرض المزيد','Show more')+' ('+Math.max(0,rows.length-visibleCount)+')';if(!status.dataset.loading)status.textContent=t('النتائج: ','Results: ')+rows.length+' · '+(sources.map(sourceText).join(' / ')||t('المكتبة المحلية','Local library'))+(errorSources.length?' · '+t('تعذر بعض المصادر: ','Some sources unavailable: ')+errorSources.join(' / '):'');}
async function getJSON(path,signal){const r=await fetch(path,{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(26000)]):AbortSignal.timeout(22000)});if(!r.ok)throw Error('source');return r.json()}
async function fetchType(type,q,signal){const k=[type,q,en()?'en':'ar',browse,config.country,config.time,config.family].join('|');const cached=cache.get(k);if(cached&&Date.now()-cached.at<900000)return cached;let rows,source;if(type==='anime'){const p=new URLSearchParams();if(q)p.set('q',q.slice(0,100));const d=await getJSON('/api/sb-anime-catalog'+(p.size?'?'+p:''),signal);const parts=q?[d.data?.Page?.media]:browse==='new'?[d.data?.newest?.media,d.data?.trending?.media]:browse==='popular'||browse==='rating'?[d.data?.popular?.media,d.data?.trending?.media]:[d.data?.trending?.media,d.data?.popular?.media,d.data?.newest?.media];rows=parts.flatMap(x=>Array.isArray(x)?x:[]);source='AniList'}else{const p=new URLSearchParams({type,lang:en()?'en':'ar',mode:browse});if(q)p.set('q',q.slice(0,80));if(config.country)p.set('country',config.country);if(config.time)p.set('duration',String(config.time));if(config.family)p.set('family','1');const d=await getJSON('/api/sb-cinema-catalog?'+p,signal);if(!Array.isArray(d.items))throw Error('source');rows=d.items;source=d.source||'Catalogue';if(d.tmdbStatus&&d.tmdbStatus!=='connected')errorSources.push('TMDB: '+d.tmdbStatus)}
 let out=[...new Map(rows.map(x=>normalize(x,type,source)).filter(Boolean).map(x=>[x.id,x])).values()];const result={at:Date.now(),rows:out,source};cache.set(k,result);return result}
async function loadAll(q=''){mode='search';await load(q,true)}
async function load(query=config.q,all=false){const seq=++requestSeq;activeController?.abort();activeController=new AbortController();const signal=activeController.signal;errorSources=[];if(mode==='turkish'){status.removeAttribute('data-loading');paint();featured.hidden=true;picker.hidden=true;filters.hidden=true;grid.hidden=true;more.hidden=true;status.hidden=true;resultBar.hidden=true;turkishPanel.hidden=false;return}turkishPanel.hidden=true;featured.hidden=false;picker.hidden=false;filters.hidden=false;grid.hidden=false;status.hidden=false;resultBar.hidden=false;if(mode==='saved'){items=savedItems.map(x=>x.item);sources=[];status.removeAttribute('data-loading');paint();drawFeature();drawGrid();return}
 const searchAll=all||mode==='calendar'||mode==='search';const types=searchAll?knownTypes:[mode];if(mode==='calendar')browse='upcoming';const q=String(query||'').trim();status.dataset.loading='1';status.textContent=t('جارٍ جلب المكتبة…','Loading catalogue…');try{const result=await Promise.allSettled(types.map(v=>fetchType(v,q,signal)));if(seq!==requestSeq)return;const valid=result.filter(x=>x.status==='fulfilled').map(x=>x.value);sources=[...new Set(valid.map(x=>x.source))];errorSources.push(...result.map((x,i)=>x.status==='rejected'?types[i]:null).filter(Boolean));let list=valid.flatMap(x=>x.rows);
 if(q){const fallback=[...known.values()].filter(x=>searchAll||x.type===mode);const byDescription=rank(fallback,{q}).slice(0,30);if(byDescription.length){list=[...list,...byDescription];sources.push(t('مطابقة الوصف في المكتبة','Local description matches'))}}
 items=[...new Map(list.map(x=>[x.id,x])).values()];for(const x of items)known.set(x.id,x);if(known.size>400)known=new Map([...known].slice(-400));if(mode==='calendar')items=[...new Map([...items,...known.values()].map(x=>[x.id,x])).values()];if(mode==='search')mode='search';}finally{if(seq===requestSeq){status.removeAttribute('data-loading');paint();drawFeature();drawGrid()}}}
function playTrailer(id){if(!/^[A-Za-z0-9_-]{11}$/.test(id||''))return;stopTrailer();const target=details.querySelector('.inf-trailer-slot');if(!target)return;const frame=n('iframe');frame.title=t('الإعلان التشويقي الرسمي','Official trailer');frame.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0';frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';target.replaceChildren(frame,button(t('إيقاف الإعلان','Stop trailer'),()=>stopTrailer()));target.scrollIntoView({block:'nearest'})}
function drawDetails(){const x=selected;if(!x)return;stopTrailer();details.hidden=false;details.replaceChildren();const d=detailData||{},merged={...x,...Object.fromEntries(Object.entries(d).filter(([k,v])=>v!==null&&v!==''&&v!==undefined&&!['episodes','next','cast','seasons'].includes(k)))};const top=n('div','inf-detail-head');top.append(n('h3','',x.title),button(t('إغلاق ×','Close ×'),closeDetails));details.append(top);const hero=n('div','inf-detail-hero');hero.append(picture(merged.banner||merged.image,merged.title,'inf-detail-poster'));const desc=n('div','inf-detail-copy');if(merged.native&&merged.native!==merged.title)desc.append(n('p','inf-native',merged.native));desc.append(n('p','',infoLine(merged)),n('p','inf-genre',merged.genres.map(genreText).join(' · ')));
 const summary=n('p','inf-summary',spoilers?(merged.description||t('لا يوجد وصف متاح.','Description unavailable.')):t('تم إخفاء القصة لتجنب حرق الأحداث.','Plot hidden to avoid spoilers.'));const reveal=button(spoilers?t('إخفاء القصة','Hide plot'):t('إظهار القصة','Reveal plot'),()=>{spoilers=!spoilers;drawDetails()});desc.append(summary,reveal);const actions=n('div','inf-actions');actions.append(button(localItem(x)?.favorite?t('✓ محفوظ','✓ Saved'):t('+ مكتبتي','+ My library'),()=>toggle(x)),button(localItem(x)?.watched?t('✓ تمت المشاهدة','✓ Watched'):t('تمت المشاهدة','Mark watched'),()=>{remember(x,{watched:!localItem(x)?.watched});drawDetails();drawGrid()}),button(t('اسأل لينا عن العمل','Ask Lina about this title'),()=>askLina(t('العمل المحدد: ','Selected title: ')+x.title)));if(x.url)actions.append(link(t('صفحة المصدر ↗','Source page ↗'),x.url));const officialTrailer=d.trailer||x.trailer;if(officialTrailer)actions.append(button(t('▶ الإعلان الرسمي','▶ Official trailer'),()=>playTrailer(officialTrailer),'inf-primary'));const dateValue=d.next?.date||x.next;if(dateValue){const item={...x,next:dateValue};actions.append(button(t('إضافة للتقويم','Add to calendar'),()=>downloadCalendar(item)));const rs=read(reminderKey,[]);const on=Array.isArray(rs)&&rs.some(v=>v.id===x.id);actions.append(button(on?t('إلغاء التنبيه المحلي','Remove local reminder'):t('تذكير أثناء فتح الموقع','Remind while site is open'),()=>remind(item)));desc.append(n('p','inf-next',t('موعد قادم: ','Next date: ')+dates(dateValue)+(d.next?.number?' · #'+d.next.number:'')))}desc.append(actions);hero.append(desc);details.append(hero,n('div','inf-trailer-slot'));
 if(!detailData&&/^(tmdb-|tvmaze-|anime-)/.test(x.id))details.append(n('p','inf-status',t('جارٍ جلب تفاصيل المصدر…','Loading source details…')));if(d.failed)details.append(n('p','inf-status',t('تعذر جلب التفاصيل الإضافية. المعلومات الأساسية متاحة.','Additional details unavailable. Basic information remains.')));
 const provider=n('section','inf-detail-section');provider.append(n('h4','',t('أين أشاهده في السعودية؟','Where to watch in Saudi Arabia?')));if(d.providers?.length){const list=n('div','inf-provider-list'),labels={subscription:t('اشتراك','Subscription'),free:t('مجاني','Free'),ads:t('إعلانات','Ads'),rent:t('استئجار','Rent'),buy:t('شراء','Buy')};for(const p of d.providers){const row=n('span','inf-provider');row.append(picture(p.logo,p.name,'inf-logo'),n('span','',p.name+' · '+(labels[p.mode]||p.mode)));list.append(row)}provider.append(list,n('small','inf-note',t('بيانات التوفر من TMDB / JustWatch. قد تتغير الحقوق والأسعار.','Availability data from TMDB / JustWatch. Rights and prices can change.')));if(d.providerLink)provider.append(link(t('تفاصيل المشاهدة حسب السعودية ↗','Saudi viewing details ↗'),d.providerLink))}else if(d.officialSite)provider.append(link(t('الموقع الرسمي للعمل ↗','Official title website ↗'),d.officialSite),n('p','',t('التوفر في السعودية غير مؤكد.','Saudi availability unconfirmed.')));else if(x.source==='Apple Saudi storefront')provider.append(link(t('تحقق من متجر Apple السعودي ↗','Check Saudi Apple storefront ↗'),x.url));else provider.append(n('p','',t('لا توجد بيانات مشاهدة سعودية مؤكدة من المصدر لهذا العمل.','No confirmed Saudi viewing availability from the provider.')));provider.prepend(watchAvailability(x,true));details.append(provider);
 if(d.cast?.length){const sec=n('section','inf-detail-section'),list=n('div','inf-cast');sec.append(n('h4','',x.type==='anime'?t('الشخصيات','Characters'):t('طاقم التمثيل','Cast')));for(const c of d.cast.slice(0,16)){const e=n('div','inf-person');e.append(picture(c.image,c.name,'inf-person-photo'),n('b','',c.name));if(c.role)e.append(n('small','',c.role));list.append(e)}sec.append(list);details.append(sec)}
 if(d.studios?.length||d.director||x.studios.length){details.append(n('p','inf-note',[d.director||x.director,(d.studios||x.studios).join(' · ')].filter(Boolean).join(' / ')))}
 if(d.relations?.length){const sec=n('section','inf-detail-section');sec.append(n('h4','',t('ترتيب الأجزاء حسب روابط AniList','Installment order from AniList relations')),n('p','inf-note',t('المصدر يحدد السابق والتكملة؛ الترتيب الكامل قد يتطلب مراجعة الأعمال المرتبطة.','The source identifies prequels and sequels; full viewing order may require checking linked titles.')));const linked=d.relations.slice().sort((a,b)=>(a.kind==='PREQUEL'?0:a.kind==='SEQUEL'?2:3)-(b.kind==='PREQUEL'?0:b.kind==='SEQUEL'?2:3));let inserted=false;for(const r of linked){if(!inserted&&r.kind!=='PREQUEL'){sec.append(n('strong','inf-order-current',t('العمل الحالي: ','Current title: ')+x.title));inserted=true}const names={PREQUEL:t('سابق','Prequel'),SEQUEL:t('تكملة','Sequel'),SIDE_STORY:t('قصة جانبية','Side story'),SPIN_OFF:t('فرعي','Spin-off')};sec.append(link((names[r.kind]||r.kind)+' · '+r.title,r.url))}if(!inserted)sec.append(n('strong','inf-order-current',t('العمل الحالي: ','Current title: ')+x.title));details.append(sec)}
 if(x.type==='series'||x.type==='anime'){const sec=n('section','inf-detail-section');sec.append(n('h4','',t('المواسم وتقدم الحلقات','Seasons & episode progress')));const progress=n('label','inf-field');progress.append(n('span','',t('آخر حلقة تابعتها (العدد الكلي)','Last watched episode (overall count)')));const input=n('input');input.type='number';input.min='0';input.max='10000';input.value=String(localItem(x)?.episode||0);input.onchange=()=>{remember(x,{episode:Math.max(0,Math.min(10000,Math.trunc(Number(input.value)||0)))});input.value=String(localItem(x)?.episode||0)};progress.append(input);sec.append(progress);if(x.episodes)sec.append(n('p','inf-note',t('عدد الحلقات المعروف: ','Known episode count: ')+x.episodes));const seasons=d.seasons||[];if(seasons.length){const list=n('div','inf-season-list');for(const s of seasons){const b=button(t('موسم ','Season ')+s.number+' · '+(s.episodeCount??'—'),async()=>{const out=sec.querySelector('.inf-episode-list');out.textContent=t('جارٍ جلب الحلقات…','Loading episodes…');try{const data=await getJSON('/api/sb-infinity-detail?'+new URLSearchParams({id:x.id,lang:en()?'en':'ar',season:String(s.number)}));if(selected?.id===x.id)drawEpisodes(out,data.episodes||[])}catch{out.textContent=t('تعذر جلب الحلقات.','Episodes unavailable.')}});list.append(b)}sec.append(list)}const list=n('div','inf-episode-list');if(Array.isArray(d.episodes))drawEpisodes(list,d.episodes);sec.append(list);details.append(sec)}
 const rel=similar(x,[...known.values()]);if(rel.length){const sec=n('section','inf-detail-section');sec.append(n('h4','',t('مشابه حسب التصنيفات','Similar by genre')));const a=n('div','inf-season-list');for(const y of rel)a.append(button(y.title,()=>openDetails(y)));sec.append(a);details.append(sec)}
}
function drawEpisodes(root,rows){root.replaceChildren();for(const ep of rows.slice(0,500)){const item=n('div','inf-episode');item.append(n('b','',t('حلقة ','Episode ')+(ep.number??'—')+(ep.season!=null?' · S'+ep.season:'')),n('span','',spoilers?ep.title:t('العنوان مخفي','Title hidden')),n('small','',ep.date?dates(ep.date):'—'));root.append(item)}if(!rows.length)root.append(n('p','',t('لا توجد حلقات متاحة.','No episodes available.')))}
async function openDetails(x){const seq=++detailSeq;stopTrailer();selected=x;detailData=null;spoilers=false;drawDetails();details.focus({preventScroll:true});details.scrollIntoView({block:'start',behavior:'smooth'});if(!/^(tmdb-|tvmaze-|anime-)/.test(x.id))return;try{const d=await getJSON('/api/sb-infinity-detail?'+new URLSearchParams({id:x.id,lang:en()?'en':'ar'}));if(seq!==detailSeq)return;detailData=d;const updated={...x,certification:d.certification||x.certification,duration:d.duration||x.duration,next:d.next?.date||x.next};known.set(x.id,updated);const at=items.findIndex(v=>v.id===x.id);if(at>=0)items[at]=updated;selected=updated;const old=localItem(x);if(old)remember(updated,old);drawDetails()}catch{if(seq===detailSeq){detailData={failed:true};drawDetails()}}}
function stopPlayers(){stopTrailer();$('tv')?.dispatchEvent(new Event('sb-tv-stop'));document.dispatchEvent(new Event('sb-infinity-watch-stop'));for(const id of ['tv-player','sb-aw-player']){const p=$(id);if(p&&p.getAttribute('src')!=='about:blank')p.src='about:blank'}$('sb-aw-stop')?.click()}
function openSection(section){document.dispatchEvent(new Event('sb-infinity-watch-stop'));if(!['movies','anime','tv'].includes(section)){stopPlayers();active=section||'';activeController?.abort();return}const changed=active!==section;if(changed)closeDetails();active=section;if(section==='tv'){makeNav(tvNav,'tv');return}const root=section==='anime'?animeRoot:movieRoot;root.append(hub);if(section==='anime')mode='anime';else if(changed||mode==='anime')mode='turkish';visibleCount=24;paint();load();checkReminders()}
const tvNav=n('nav','inf-nav');tvRoot.querySelector('.section-head')?.after(tvNav);
function setupTV(){const list=$('tv-channel-list'),player=$('tv-player');if(!list||!player)return;const channels=[];list.replaceChildren();let updatedAt=0,liveLoaded=false,liveLoading=false,liveState='',liveReason='',livePartial=false;const tvBox=n('div','inf-tv-tools'),tvSearch=n('input');tvSearch.type='search';let group='',onlySaved=false;let fav=read('channels',[]);if(!Array.isArray(fav))fav=[];const stable=b=>b.dataset.tvKey;const count=n('p','inf-status'),movieNote=n('p','inf-note'),guide=n('p','inf-tv-guide'),groups=n('div','inf-filters'),actions=n('div','inf-actions');let selectedChannel=null;const failedIds=new Set();const favBtn=button('',()=>{if(!selectedChannel)return;const id=stable(selectedChannel);fav=fav.includes(id)?fav.filter(x=>x!==id):[...fav,id].slice(0,100);save('channels',fav);render()});const stop=button('',()=>{tvRoot.dispatchEvent(new Event('sb-tv-stop'));selectedChannel=null;render()});const full=button('',()=>{if(player.getAttribute('src')==='about:blank')return;try{player.requestFullscreen?.()?.catch(()=>{$('tv-mode').textContent=t('ملء الشاشة غير متاح هنا.','Fullscreen unavailable here.')})}catch{}});const groupOptions=[['','كل القنوات','All channels'],['saudi','السعودية','Saudi Arabia'],['arabic','أخبار عربية','Arabic news'],['world','أخبار عالمية','World news'],['films','أفلام مباشرة','Live movies']];
function render(){tvSearch.placeholder=t('ابحث عن قناة…','Find a channel…');groups.replaceChildren(select(t('تصنيف القنوات','Channel category'),groupOptions,group,v=>{group=v;render()}));const f=button(onlySaved?t('✓ المفضلة فقط','✓ Favorites only'):t('المفضلة فقط','Favorites only'),()=>{onlySaved=!onlySaved;render()});f.setAttribute('aria-pressed',String(onlySaved));groups.append(f);const refresh=button(t('↻ فحص البث','↻ Check live streams'),()=>loadChannels(true));refresh.disabled=liveLoading;groups.append(refresh);let total=0;for(const c of channels){const ok=c.dataset.tvUnavailable!=='1'&&(!group||c.dataset.sbGroup===group)&&(!onlySaved||fav.includes(stable(c)))&&String(c.dataset.title||c.textContent).toLowerCase().includes(tvSearch.value.trim().toLowerCase());c.hidden=!ok;total+=Number(ok);c.dataset.infSaved=fav.includes(stable(c))?'1':'0'}count.textContent=liveLoading?t('جارٍ التحقق من بث القنوات الرسمية…','Checking official live streams…'):total+' '+(liveState==='cached'?t('قناة من آخر فحص ناجح','channels from the last successful check'):t('قناة اجتازت فحص المصدر','source-verified live streams'))+(updatedAt?' · '+t('آخر فحص: ','Last check: ')+new Date(updatedAt).toLocaleString(document.documentElement.lang==='ar'?'ar-SA':'en-GB',{timeZone:'Asia/Riyadh'}):'');movieNote.hidden=false;movieNote.textContent=liveLoading?'':liveState==='unavailable'?(liveReason==='not-configured'?t('فحص البث المضمّن غير مفعّل في هذه المعاينة. افتح منصة البث الرسمية للمشاهدة.','Embedded stream verification is unavailable in this preview. Open the official streaming platform to watch.'):t('تعذّر التحقق من البث الآن. يمكنك المحاولة مجددًا.','Live verification is unavailable. You can retry.')):liveState==='cached'?t('تعذّر تجديد التحقق. القنوات المعروضة من آخر فحص ناجح وقد يكون البث تغيّر.','The check could not be refreshed. These channels passed the last check and streams may have changed.'):group==='films'&&total===0?t('لا يوجد بث أفلام مباشر اجتاز فحص المصدر حاليًا. أفلام كاملة حسب الطلب في مكتبة المشاهدة الرسمية.','No source-verified live movie streams currently. Full on-demand films are in the official watch library.'):total===0?t('لا توجد قنوات مطابقة للفحص الحالي.','No matching verified channels currently.'):t('القنوات مباشرة وعامة ومسموح تضمينها بحسب بيانات YouTube. التشغيل الفعلي يعتمد على المشغل.','Channels are live, public and embeddable per YouTube; actual playback depends on the player.')+(livePartial?' · '+t('بعض المصادر لم تستجب','Some sources did not respond'):'');guide.textContent=t('داخل الموقع فقط. عند فشل التشغيل تُخفى القناة في هذه الجلسة.','In-site playback only. Failed channels are hidden for this session.');favBtn.disabled=!selectedChannel;favBtn.textContent=selectedChannel&&fav.includes(stable(selectedChannel))?t('✓ محفوظة','✓ Saved'):t('☆ حفظ القناة','☆ Save channel');stop.textContent=t('■ إيقاف','■ Stop');full.textContent=t('⛶ ملء الشاشة','⛶ Fullscreen')}
function decorate(c){c.addEventListener('click',()=>{if(c.dataset.tvUnavailable==='1')return;selectedChannel=c;render()});const flag=n('span','inf-channel-badge','▶');flag.setAttribute('aria-hidden','true');c.classList.add('inf-channel');c.append(flag)}
const approvedGroups=['saudi','arabic','world','films'];
function normalizedChannels(rows){
 return (Array.isArray(rows)?rows:[]).filter(v=>v&&/^[A-Za-z0-9_-]{11}$/.test(v.id)&&typeof v.publisher==='string'&&approvedGroups.includes(v.group)).slice(0,40);
}
function installChannels(rows){
 const activeId=selectedChannel?.dataset.youtubeLive;
 const available=rows.filter(v=>!failedIds.has(v.id));
 if(activeId&&!available.some(v=>v.id===activeId)){tvRoot.dispatchEvent(new Event('sb-tv-stop'));selectedChannel=null}
 channels.length=0;
 list.replaceChildren();
 for(const v of available){
  const title=v.group==='films'?v.publisher+' · '+v.title:v.publisher;
  const c=n('button','btn btn-p tv-channel');c.type='button';c.dataset.youtubeLive=v.id;
  c.dataset.title=title;c.dataset.sbGroup=v.group;c.dataset.tvKey=v.channelId||v.id;
  const thumb=n('span','inf-tv-thumb');
  try{const u=new URL(v.thumbnail);if(u.protocol==='https:'&&['i.ytimg.com','i9.ytimg.com'].includes(u.hostname)){const im=n('img');im.alt='';im.src=u.href;im.loading='lazy';im.referrerPolicy='no-referrer';thumb.append(im)}}catch{}
  c.append(thumb,n('span','inf-channel-title',title));
  channels.push(c);decorate(c);list.append(c);
  if(v.id===activeId){selectedChannel=c;c.classList.add('active');c.setAttribute('aria-pressed','true')}
 }
}
const tvOfficial=link('', 'https://aloula.sba.sa/');
tvOfficial.classList.add('inf-tv-official');
tvBox.append(tvOfficial);
function updateOfficialTVLink(){
 tvOfficial.textContent=t('البث الرسمي على منصة الأولى','Official live TV on Aloula');
 tvOfficial.hidden=liveState!=='unavailable'&&liveState!=='cached'&&
  (liveState!=='connected'||channels.some(channel=>channel.dataset.tvUnavailable!=='1'));
}
new MutationObserver(updateOfficialTVLink).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
updateOfficialTVLink();
const cacheKey='tv-last-source-check';
let lastAttempt=0;
const previous=read(cacheKey,null);
const previousRows=normalizedChannels(previous?.channels);
if(previousRows.length&&previous.at>Date.now()-86400000&&previous.at<=Date.now()){
 updatedAt=previous.at;liveLoaded=true;livePartial=true;liveState='cached';installChannels(previousRows);
}
async function loadChannels(force=false){
 if(liveLoading||(!force&&(Date.now()-lastAttempt<300000||liveLoaded&&Date.now()-updatedAt<10800000)))return;
 lastAttempt=Date.now();liveReason='';liveLoading=true;render();
 try{
  const r=await fetch('/api/sb-infinity-watch?mode=live',{signal:AbortSignal.timeout(55000)});
  if(!r.ok)throw Error();
  const d=await r.json();
  const incoming=normalizedChannels(d.channels);
  if(d.status!=='connected'){liveReason=d.reason;throw Error();}
  if(!Array.isArray(d.channels))throw Error();
  const nextAt=Date.parse(d.updatedAt)||Date.now();
  if(nextAt>=updatedAt){
   liveState='connected';liveLoaded=true;updatedAt=nextAt;livePartial=Boolean(d.partial);
   save(cacheKey,{at:updatedAt,channels:incoming});
   installChannels(incoming);
  }
 }catch{liveState=channels.length?'cached':'unavailable'}
 finally{liveLoading=false;render();updateOfficialTVLink()}
}
tvRoot.addEventListener('sb-tv-unavailable',event=>{if(event.detail?.id)failedIds.add(event.detail.id);for(const c of channels){if(failedIds.has(c.dataset.youtubeLive))c.dataset.tvUnavailable='1';if(c.dataset.tvUnavailable==='1')failedIds.add(c.dataset.youtubeLive);}selectedChannel=null;render();updateOfficialTVLink()});tvSearch.addEventListener('input',render);actions.append(favBtn,stop,full);tvBox.append(tvSearch,groups,count,movieNote);list.before(tvBox);player.parentElement?.parentElement?.append(actions,guide);render();window.addEventListener('sb-page-opened',e=>{if(e.detail?.id==='tv')loadChannels()});window.addEventListener('sb-infinity-enter',e=>{if(e.detail?.id==='tv')loadChannels()});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&tvRoot.classList.contains('show'))loadChannels()});setInterval(()=>{if(!document.hidden&&tvRoot.classList.contains('show'))loadChannels()},60000);if(tvRoot.classList.contains('show'))loadChannels();new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})}

setupTV();window.addEventListener('sb-entertainment-view',event=>{
 const view=event.detail?.view;
 if(['turkish','movie','series','saved','calendar'].includes(view)&&view!==mode)navTo(view);
});window.addEventListener('sb-watch-open-title',event=>{
 const title=event.detail?.title;
 if(typeof title!=='string'||title.length>130||!title.trim())return;
 if(mode!=='turkish')navTo('turkish');
 turkishPanel.dispatchEvent(new CustomEvent('sb-watch-title',{detail:{title}}));
});window.addEventListener('sb-watch-mini-return',()=>{if(mode!=='turkish')navTo('turkish')});window.addEventListener('sb-page-opened',e=>openSection(e.detail?.id));window.addEventListener('sb-infinity-leave',()=>{stopPlayers();active='';activeController?.abort()});window.addEventListener('sb-infinity-enter',e=>{if(active!==e.detail?.id)openSection(e.detail?.id)});window.addEventListener('pagehide',stopPlayers);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopPlayers()});$('sb-aw-tab-watch')?.addEventListener('click',()=>{stopTrailer()});
new MutationObserver(()=>{makeNav(tvNav,'tv');if(['movies','anime'].includes(active)){paint();load()}else makeNav(tvNav,'tv')}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
config.mood=moods.some(x=>x[0]===prefs.mood)?prefs.mood:'';
setInterval(checkReminders,60000);document.addEventListener('visibilitychange',checkReminders);checkReminders();document.documentElement.dataset.infinityReady='1';const initial=document.querySelector('.page.show')?.id;if(['movies','anime','tv'].includes(initial))openSection(initial);else{makeNav(nav,mode);updateDesignNav();makeNav(tvNav,'tv');paint()}
