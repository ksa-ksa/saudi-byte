import {steamLibraryPortraitIndex} from './steam-library-portraits.mjs';
import {siteNews,freeGames} from './site-editorial.mjs';
import {mobileOnlyNotice} from './desktop-only.mjs';
import {connectLina} from './lina-radar.mjs';
connectLina(document);
import {radarUI} from './radar-ui.mjs';
import {buildSpeedLab} from './speed-lab.mjs';
import {buildHealthLab} from './health-lab.mjs';
import {buildCompatibility} from './compat-local.mjs';
const localIcons={...{"MoreCompany":"MoreCompany.png","EquipmentAndQuickSlots":"EquipmentAndQuickSlots.png","LookingGlass":"LookingGlass.png","ShipLoot":"ShipLoot.png","AzuClock":"AzuClock.png"},"ShipLoot":"ShipLoot.png","AzuClock":"AzuClock.png","Fabric API":"fabric-api.png","Sodium":"sodium.webp","Iris Shaders":"iris-shaders.webp","Entity Culling":"entity-culling.webp","FerriteCore":"ferritecore.webp","Mod Menu":"mod-menu.png","Lithium":"lithium.webp","ImmediatelyFast":"immediatelyfast.webp","AppleSkin":"appleskin.png","ModernFix":"modernfix.webp","Continuity":"continuity.png","Jade 🔍":"jade-.webp","Indium":"indium.webp","Paradox Mods":"paradox-mods.ico","Steam Workshop":"steam-workshop.ico","Mod DB":"mod-db.ico","Thunderstore":"thunderstore.ico","Modrinth":"modrinth.ico","GTA5-Mods":"gta5-mods.png","SteamDB":"steamdb.ico"};
const modData={"MoreCompany":{"game":"Lethal Company","versions":[],"loaders":[],"release":"1.14.0"},"EquipmentAndQuickSlots":{"game":"Valheim","versions":[],"loaders":[],"release":"3.2.3"},"LookingGlass":{"game":"Risk of Rain 2","versions":[],"loaders":[],"release":"1.16.4"},"ShipLoot":{"game":"Lethal Company","versions":[],"loaders":[],"release":"1.1.0"},"AzuClock":{"game":"Valheim","versions":[],"loaders":[],"release":"1.1.0"},"Fabric API":{"versions":["1.14","1.14.1","1.14.2","1.14.3","1.14.4","1.15","1.15.1","1.15.2","1.16","1.16.1","1.16.2","1.16.3","1.16.4","1.16.5","1.17","1.17.1","1.18","1.18.1","1.18.2","1.19","1.19.1","1.19.2","1.19.3","1.19.4","1.20","1.20.1","1.20.2","1.20.3","1.20.4","1.20.5","1.20.6","1.21","1.21.1","1.21.10","1.21.11","1.21.2","1.21.3","1.21.4","1.21.5","1.21.6","1.21.7","1.21.8","1.21.9","26.1","26.1.1","26.1.2","26.2","26.3","26.4"],"loaders":["fabric"],"license":"Apache-2.0","downloads":301577935,"client":"optional","server":"optional"},"Sodium":{"versions":["1.16.3","1.16.4","1.16.5","1.17","1.17.1","1.18","1.18.1","1.18.2","1.19","1.19.1","1.19.2","1.19.3","1.19.4","1.20","1.20.1","1.20.2","1.20.3","1.20.4","1.20.5","1.20.6","1.21","1.21.1","1.21.10","1.21.11","1.21.2","1.21.3","1.21.4","1.21.5","1.21.6","1.21.7","1.21.8","1.21.9","26.1","26.1.1","26.1.2","26.2","26.3","26.4"],"loaders":["fabric","neoforge","quilt"],"license":"LicenseRef-Polyform-Shield-1.0.0","downloads":264764864,"client":"required","server":"unsupported"},"Iris Shaders":{"versions":["1.16.5","1.17","1.17.1","1.18","1.18.1","1.18.2","1.19","1.19.1","1.19.2","1.19.3","1.19.4","1.20","1.20.1","1.20.2","1.20.3","1.20.4","1.20.5","1.20.6","1.21","1.21.1","1.21.10","1.21.11","1.21.2","1.21.3","1.21.4","1.21.5","1.21.6","1.21.7","1.21.8","1.21.9","26.1","26.1.1","26.1.2","26.2","26.3","26.4"],"loaders":["fabric","neoforge","quilt"],"license":"LGPL-3.0-only","downloads":202523806,"client":"required","server":"unsupported"},"Entity Culling":{"versions":["1.12.2","1.16","1.16.1","1.16.2","1.16.3","1.16.4","1.16.5","1.17","1.17.1","1.18","1.18.1","1.18.2","1.19","1.19.1","1.19.2","1.19.3","1.19.4","1.20","1.20.1","1.20.2","1.20.4","1.20.5","1.20.6","1.21","1.21.1","1.21.10","1.21.11","1.21.3","1.21.4","1.21.5","1.21.6","1.21.7","1.21.8","1.21.9","1.7.10","1.8.8","1.8.9","26.1","26.1.1","26.1.2","26.2","26.3","26.4"],"loaders":["babric","fabric","forge","neoforge","quilt"],"license":"LicenseRef-tr7zw-Protective-License","downloads":199473658,"client":"required","server":"unsupported"},"FerriteCore":{"versions":["1.16.5","1.17","1.17.1","1.18","1.18.1","1.18.2","1.19","1.19.1","1.19.2","1.19.3","1.19.4","1.20","1.20.1","1.20.2","1.20.4","1.20.5","1.20.6","1.21","1.21.1","1.21.10","1.21.11","1.21.3","1.21.4","1.21.5","1.21.6","1.21.7","1.21.8","1.21.9","26.1","26.1.1","26.1.2","26.2","26.3","26.4"],"loaders":["fabric","forge","neoforge","quilt"],"license":"MIT","downloads":175139167,"client":"optional","server":"optional"},"Mod Menu":{"versions":["1.14.4","1.15.2","1.16.1","1.16.4","1.16.5","1.17","1.17.1","1.18","1.18.1","1.18.2","1.19","1.19.1","1.19.2","1.19.3","1.19.4","1.20","1.20.1","1.20.2","1.20.3","1.20.4","1.20.5","1.20.6","1.21","1.21.1","1.21.10","1.21.11","1.21.2","1.21.3","1.21.4","1.21.5","1.21.6","1.21.7","1.21.8","1.21.9","26.1","26.1.1","26.1.2","26.2","26.3","26.4"],"loaders":["fabric","quilt"],"license":"MIT","downloads":169043364,"client":"required","server":"unsupported"},"Lithium":{"versions":["1.16.2","1.16.3","1.16.4","1.16.5","1.17","1.17.1","1.18","1.18.1","1.18.2","1.19","1.19.1","1.19.2","1.19.3","1.19.4","1.20","1.20.1","1.20.2","1.20.3","1.20.4","1.20.5","1.20.6","1.21","1.21.1","1.21.10","1.21.11","1.21.2","1.21.3","1.21.4","1.21.5","1.21.6","1.21.7","1.21.8","1.21.9","26.1","26.1.1","26.1.2","26.2","26.3","26.4"],"loaders":["fabric","neoforge","quilt"],"license":"LGPL-3.0-only","downloads":151603281,"client":"optional","server":"optional"},"AppleSkin":{"versions":["1.10.2","1.11.2","1.12.2","1.13.2","1.14.4","1.15.2","1.16.4","1.16.5","1.17.1","1.18","1.18.1","1.18.2","1.19","1.19.1","1.19.2","1.19.3","1.19.4","1.20","1.20.1","1.20.2","1.20.3","1.20.4","1.20.5","1.20.6","1.21","1.21.1","1.21.10","1.21.11","1.21.2","1.21.3","1.21.4","1.21.5","1.21.6","1.21.7","1.21.8","1.21.9","26.1","26.1.1","26.1.2","26.2","26.3"],"loaders":["fabric","forge","neoforge","quilt"],"license":"Unlicense","downloads":103180946,"client":"optional","server":"optional"},"ImmediatelyFast":{"versions":["1.18.2","1.19","1.19.1","1.19.2","1.19.3","1.19.4","1.20","1.20.1","1.20.2","1.20.3","1.20.4","1.20.5","1.20.6","1.21","1.21.1","1.21.10","1.21.11","1.21.2","1.21.3","1.21.4","1.21.5","1.21.6","1.21.7","1.21.8","1.21.9","26.1","26.1.1","26.1.2","26.2","26.3","26.4"],"loaders":["fabric","forge","neoforge","quilt"],"license":"LGPL-3.0-or-later","downloads":144539338,"client":"required","server":"unsupported"},"ModernFix":{"versions":["1.16.4","1.16.5","1.18.2","1.19.2","1.19.4","1.20","1.20.1","1.20.2","1.20.3","1.20.4","1.20.5","1.20.6","1.21","1.21.1","1.21.4","26.1","26.1.2"],"loaders":["fabric","forge","neoforge"],"license":"LGPL-3.0-only","downloads":87318245,"client":"optional","server":"optional"},"Continuity":{"versions":["1.17.1","1.18","1.18.1","1.18.2","1.19","1.19.1","1.19.2","1.19.3","1.19.4","1.20","1.20.1","1.20.2","1.20.3","1.20.4","1.20.5","1.20.6","1.21","1.21.1","1.21.10","1.21.11","1.21.3","1.21.4","1.21.5","1.21.6","1.21.7","1.21.8","26.1","26.1.1","26.1.2","26.2","26.3"],"loaders":["fabric","forge","neoforge","quilt"],"license":"LGPL-3.0-only","downloads":83021634,"client":"required","server":"unsupported"},"Jade 🔍":{"versions":["1.16.4","1.16.5","1.17.1","1.18","1.18.1","1.18.2","1.19","1.19.1","1.19.2","1.19.3","1.19.4","1.20","1.20.1","1.20.2","1.20.3","1.20.4","1.20.5","1.20.6","1.21","1.21.1","1.21.10","1.21.11","1.21.2","1.21.3","1.21.4","1.21.5","1.21.6","1.21.7","1.21.8","1.21.9","26.1","26.1.1","26.1.2","26.2","26.3","26.4"],"loaders":["fabric","forge","neoforge","quilt"],"license":"CC-BY-NC-SA-4.0","downloads":76908203,"client":"optional","server":"optional"},"Indium":{"versions":["1.16.5","1.17.1","1.18","1.18.1","1.18.2","1.19","1.19.1","1.19.2","1.19.3","1.19.4","1.20","1.20.1","1.20.2","1.20.3","1.20.4","1.20.5","1.20.6","1.21","1.21.1"],"loaders":["fabric","quilt"],"license":"Apache-2.0","downloads":46582227,"client":"required","server":"unsupported"}};
function createModShelf(center,layout,panel,search,sort,count,draw){

 const group=el('nav','','catalogModes'),region=el('section','','modShelf'),tabs=el('div','','modTabs'),stage=el('div','','modRows modCards'),shops=el('div','','modShops'),cats=el('div','','modCats'),note=el('small','','modNote')
 const rail=el('div','','modFilters')
 let mode=/&(?:radar|library)=1(?:&|$)/.test(location.hash)?'library':'picked',open=mode!=='picked'
 const opts=(list,label)=>select([[label,''],...list.map(v=>[v,v])],label)
 const versions=[...new Set(Object.values(modData).flatMap(x=>x.versions))].sort((a,b)=>b.localeCompare(a,'en',{numeric:true}))
 const game=opts(['Minecraft','Valheim','Lethal Company','Risk of Rain 2'],t('كل الألعاب','All games')),version=opts(versions,t('كل الإصدارات','All versions')),loader=opts([...new Set(Object.values(modData).flatMap(x=>x.loaders))].sort(),t('كل المحمّلات','All loaders'))
 const labels=[t('الأداء','Performance'),t('الرسوم','Graphics'),t('التوافق','Compatibility'),t('الواجهة','Interface'),t('اللعب الجماعي','Multiplayer')]
 const type=opts(labels,t('كل التصنيفات','All categories'))
 const controls=[game,type,version,loader]
 for(const [i,x] of controls.entries()){
  const label=el('label',[t('اللعبة','Game'),t('التصنيف','Category'),t('الإصدار','Game version'),t('التوافق مع المحمّل','Loader support')][i]);label.append(x);rail.append(label);x.onchange=()=>{if(x===game){loader.selectedIndex=version.selectedIndex=0}draw()}
 }
 rail.append(btn(t('مسح الفلاتر','Clear filters'),()=>{for(const x of controls)x.selectedIndex=0;search.value='';sort.selectedIndex=0;draw()}))
 panel.append(rail)
 const buttons=[t('الألعاب','Games'),t('المودات','Mods')].map((label,i)=>{
  const button=btn(label,()=>{if(i===1){mode='library';radar.reset()};open=!!i;search.value='';sort.selectedIndex=0;draw(true)},i?'tabMods':'tabGames')
  button.prepend(icon(i?'sbi-wrench':'game'));group.append(button);return button
 })
 group.setAttribute('aria-label',t('الألعاب والمودات','Games and mods'))
 center.prepend(region);layout._modes=group
 region.id='mod-library';note.setAttribute('role','status')
 const sources=btn(t('ورشة المودات','Mod workshop'),()=>{
  shops.hidden=!shops.hidden
  sources.setAttribute('aria-expanded',String(!shops.hidden))
 },'modSources')
 sources.prepend(icon('sbi-wrench'))
 sources.setAttribute('aria-expanded','false')
 shops.hidden=true;shops.id='workshop-links';sources.setAttribute('aria-controls',shops.id)
 const categoryTitle=el('h2',t('أقسام المودات','Mod categories'))
 region.append(tabs,shops,note,stage,categoryTitle,cats)

 const radar=radarUI({tabs,stage,rail,note,count,search,el,t,link,select,every,draw,localIcons})
 const entries=[['picked','مختارة','Picks'],['popular','الرائجة','Popular'],['all','المجموعة الأصلية','Original collection']]
 for(const [key,ar,en] of entries){const b=btn(t(ar,en),()=>{mode=key;controls.forEach(x=>x.selectedIndex=0);draw()});b.dataset.mode=key;tabs.append(b)}
 const library=btn(t('المكتبة','Library'),()=>{mode='library';radar.reset();draw()},'libraryTab')
 tabs.prepend(library)
 const trending=btn(t('الرائج الآن','Trending now'),()=>{mode='library';sort.selectedIndex=0;radar.trending();draw()},'trendNow')
 tabs.append(sources,trending)
 shops.append(link('Nexus Trending ↗','https://www.nexusmods.com/mods/trending'))

 function mark(k,url){
  const img=el('img');img.alt='';img.referrerPolicy='no-referrer';img.loading='lazy'
  img.onerror=()=>img.replaceWith(icon('sbi-wrench'))
  img.src=localIcons[k]&&['localhost','127.0.0.1'].includes(location.hostname)?'/nexus/mod-icons/'+localIcons[k]:k==='GTA5-Mods'?'https://images.gta5-mods.com/icons/favicon.png':url
  return img
 }
 for(const [k,url] of workshops){const a=link(k,'https://'+url);a.prepend(localIcons[k]?mark(k,new URL('https://'+url).origin+'/favicon.ico'):icon('sbi-globe'));shops.append(a)}
 for(const [name,url] of categories){
  const a=link(name,'https://'+url,'box'),id=({'Elden Ring':1245620,'The Witcher 3':292030,'Skyrim SE':489830,'GTA V · Vehicles':271590})[name]
  if(id)a.prepend(picture('games',id,null,name));else a.prepend(icon('game'));cats.append(a)
 }
 const picks=['Sodium','Iris Shaders','Lithium','Mod Menu','AppleSkin','Continuity']
 const tags={MoreCompany:4,EquipmentAndQuickSlots:3,LookingGlass:3,AzuClock:3,ShipLoot:3,'Fabric API':2,'Iris Shaders':1,'Mod Menu':3,'AppleSkin':3,'Continuity':1,'Indium':2}
 return (category,gameCount)=>{
  version.disabled=loader.disabled=!!game.value&&game.value!=="Minecraft"
  const term=search.value.trim().toLowerCase()
  if(category)open=false
  const exact=mods.find(m=>m[0].toLowerCase()===term)
  const matches=exact?[exact]:mods.filter(([n,u,a,e])=>[n,a,e,modData[n]?.game||'Minecraft',labels[tags[n]||0]].join(' ').toLowerCase().includes(term))
  const pool=matches.filter(([name])=>{
   const x=modData[name];return (!game.value||game.value===(x.game||'Minecraft'))&&(!version.value||x?.versions.includes(version.value))&&(!loader.value||x?.loaders.includes(loader.value))&&(!type.value||labels[tags[name]||0]===type.value)
  })
  const active=open||(!category&&!!term&&!gameCount&&pool.length>0)
  center.classList.toggle('modsOpen',active);region.hidden=!active
  if(active)open=true
  layout.classList.toggle('showMods',active)
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===(active?1:0))))
  search.placeholder=active?t('ابحث عن مود…','Search mods…'):t('ابحث بالاسم…','Search games…')
  search.setAttribute("aria-label",search.placeholder);stage.replaceChildren()
  if(!active){layout.classList.remove('showRadar','liveLibrary');sort.hidden=false;radar(false);return}
  const view=mode==='library'?'library':mode==='radar'?mode:term||controls.some(x=>x.value)?'all':mode
  let list=view==='picked'?pool.filter(m=>picks.includes(m[0])):view==='popular'?pool.filter(([n])=>!modData[n].game).sort(([a],[b])=>modData[b].downloads-modData[a].downloads).slice(0,6):pool.slice()
  if(sort.value==='az')list.sort((a,b)=>a[0].localeCompare(b[0]))
  for(const b of tabs.querySelectorAll('button[data-mode]')){b.setAttribute('aria-pressed',String(view===b.dataset.mode));b.onclick=()=>{mode=b.dataset.mode;radar.normal();sort.selectedIndex=0;controls.forEach(x=>x.selectedIndex=0);search.value='';draw()}}
  library.hidden=view==='radar';library.setAttribute('aria-pressed',String(view==='library'))
  sort.hidden=view==='radar'||view==='library'
  categoryTitle.hidden=cats.hidden=sources.hidden=sort.hidden
  if(sort.hidden){shops.hidden=true;sources.setAttribute('aria-expanded','false')}
  layout.classList.toggle('showRadar',view==='radar')
  layout.classList.toggle('liveLibrary',view==='library')
  radar(sort.hidden,view==='library')
  if(sort.hidden)return
  count.textContent=t('عدد المودات: ','Mods shown: ')+list.length
  note.textContent=!list.length?t('لا توجد نتائج مطابقة','No results'):view==='popular'?t('الأكثر تنزيلًا في المكتبة حسب لقطة Modrinth · 14 ديسمبر 2026','Most downloaded in this collection · Modrinth, 14 Dec 2026'):t('التوافق على مستوى المشروع. تأكد من تطابق الإصدار والمحمّل قبل التنزيل.','Project-level compatibility. Confirm the exact file and loader before downloading.')
  for(const [n,url,ar,en,src] of list){
   const card=link('','https://'+url,'modCard'),art=el('div','','modArt')
   art.append(mark(n,src));card.setAttribute('aria-label',n+' · '+t('تحميل المود','Download mod'))
   card.append(art,el('strong',n),el('small',(modData[n].game||'Minecraft')+' · '+labels[tags[n]||0]),el('p',t(ar,en)),el('small',modData[n].release?'Thunderstore · v'+modData[n].release:(version.value||modData[n].versions.at(-1)||'')+' · '+modData[n].loaders.join(' / ')),el('span',t('تحميل المود ↗','Download mod ↗'),'cta'));stage.append(card)
  }
 }
}


import {art} from './artwork.mjs';
import {byteRoute} from './public-sections.mjs';
import {invite,about,faq,programs,games,extraGames,extraPrograms,workshops,categories,mods,steam,offers,competition,safeNews,validAge,retainedOffers} from './directory.mjs';
import {workshop,listing,benchmark} from './workshop.mjs';
import {team,matchPresentation,riyadhMatchDay} from './sports-visual.mjs';

const root=document.getElementById('byte');
const t=(ar,en)=>document.documentElement.lang==='en'?en:ar;
const el=(tag,text='',cls='')=>{const x=document.createElement(tag);x.className=cls;x.textContent=text;return x};
const btn=(text,run,cls='')=>{const b=el('button',text,cls);b.type='button';b.onclick=run;return b};
function link(text,href,cls=''){
 const a=el('a',text,cls);
 const url=new URL(href,location.origin);
 if(url.origin!==location.origin){
  if(url.protocol!=='https:'||url.username||url.password)throw Error('Invalid destination');
  a.target='_blank';a.rel='noopener noreferrer';
 }
 a.href=url.origin===location.origin?url.pathname+url.search+url.hash:url.href;return a;
}
function input(label){const x=el('input');x.type='search';x.placeholder=label;x.setAttribute('aria-label',label);return x}
function select(items,label){
 const x=el('select');x.setAttribute('aria-label',label);
 for(const [title,value] of items)x.add(new Option(title,value));
 return x;
}
function icon(id){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
 use.setAttribute('href','#i-'+id);svg.setAttribute('aria-hidden','true');svg.append(use);return svg;
}
const pages={
 home:['الرئيسية','Home','home'],games:['الألعاب والمودات','Games & mods','game'],apps:['البرامج والأدوات','Software & tools','grid-menu'],lab:['تجميعات الكمبيوتر','PC builds','chip'],deals:['العروض والمجانيات','Deals & freebies','tag'],tv:['التلفزيون المباشر','Live TV','tv-menu'],health:['فحص الجهاز','Device check','pulse'],performance:['مختبر الأداء','Performance lab','radar'],guides:['الأخبار والشروحات','News & guides','book'],discord:['ديسكورد','Discord','message'],lina:['لينا','Lina','message'],support:['الدعم','Support','sbi-wrench'],about:['عن سعودي فيا','About Saudi Via','sbi-globe']
};
const route=id=>id==='lina'?'/ai/lina':id==='home'?'/':'/#section='+id;
function tile(id,cls='',title=t(...pages[id])){
 const a=link('',route(id),cls);a.append(icon(pages[id][2]),el('span',title));return a;
}
function wordmark(){
 const brand=el('span','','word'),img=el('img');img.src='/assets/saudi-via/sv-crown.svg';img.alt='SAUDI VIA';img.width=443;img.height=168;brand.append(img);return brand;
}
const cache=new Map();
async function read(path,ttl=300000){
 const old=cache.get(path);
 if(old?.expires>Date.now())return old.promise;
 const promise=fetch(path,{signal:AbortSignal.timeout(path===steamPath||path==='/api/sb-ultimate-news'?17500:10000)}).then(r=>{if(!r.ok)throw Error();return r.json()});
 cache.set(path,{promise,expires:Date.now()+ttl});
 try{return await promise}catch{cache.set(path,{promise,expires:Date.now()+60000});throw Error('Unavailable')}
}
const steamPath='/api/sb-steam-catalog?path=%2Fapi%2Ffeaturedcategories%2F&l=arabic';
function stored(key){
 try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
function remember(key,value){
 try{localStorage.setItem(key,JSON.stringify(value))}catch{}
}
const stamp=x=>new Date(x).toLocaleString(t('ar-SA-u-ca-gregory','en-GB'),{timeZone:'Asia/Riyadh'});
async function feed(){
 const key='sb.catalog.sar.v1',ttl=120000,saved=stored(key);
 if(validAge(saved,ttl)&&Array.isArray(saved?.specials?.items))return saved;
 try{
  const data=await read(steamPath,60000);
  if(!Array.isArray(data?.specials?.items)||!validAge(data,48*3600000))throw Error();
  if(data.archived||!validAge(data,900000)){
   const copy=validAge(saved,48*3600000)&&Date.parse(saved.fetchedAt)>Date.parse(data.fetchedAt)?saved:data;
   return {specials:{items:retainedOffers(copy)},fetchedAt:copy.fetchedAt,archived:true};
  }
  remember(key,data);return data;
 }catch{
  if(validAge(saved,48*3600000))return {specials:{items:retainedOffers(saved)},fetchedAt:saved.fetchedAt,archived:true};
  throw Error('Unavailable');
 }
}
const timers=[];
function every(run,delay){timers.push(setInterval(()=>{if(!document.hidden)run()},delay))}
function header(page){
 const head=el('header','','bytebar'),nav=el('nav'),menu=el('details'),summary=el('summary',t('الأقسام','Sections')),choices=el('div','','choices');
 summary.prepend(icon('grid-menu'));menu.append(summary,choices);
 for(const id of Object.keys(pages).slice(1))choices.append(tile(id));
 nav.append(tile('home'),menu,tile('guides','',t('الأخبار','News')),tile('discord','',t('المجتمع','Community')),tile('support'),tile('about'));
 const lang=btn(t('EN','ع'),()=>{const legacy=document.getElementById('nexus-language');if(legacy.onclick)legacy.click();else{document.documentElement.lang=t('en','ar');document.documentElement.dir=t('rtl','ltr')}});
 const tools=el('div','','tools');tools.append(lang);if(page!=='guides')tools.append(link(t('أدوات إضافية','More tools'),'/#tools'));
 {const logo=link('','/');logo.append(wordmark());head.append(logo)}
 head.append(nav,tools);root.append(head);
 for(const a of nav.querySelectorAll('a'))if(a.getAttribute('href')===route(page))a.classList.add('on');
}
function hero(title,sub){
 const x=el('section','','intro');x.append(el('h1',title),el('p',sub));const key=root.dataset.page;
 if(['home','games','apps','lab','deals','health','performance','guides'].includes(key)){
  x.classList.add('illustrated');
  x.append(art(key));
 }
 root.append(x);return x;
}
function home(){
 const intro=hero('',t('الألعاب والكمبيوتر، بمكان واحد.','Games and computers, all in one place.'));
 intro.classList.add('via-home-intro');
 const logo=el('span','','word'),img=el('img');
 img.src='/assets/saudi-via/home-banner.jpg';img.alt='SAUDI VIA';img.fetchPriority='high';
 logo.append(img);intro.firstChild.append(logo);

 const q=input(t('ابحث عن لعبة، برنامج، شرح، أو أي محتوى تقني…','Search games, programs and tools…')),results=el('div','','choices');
 const search=el('div','','lookup');search.append(icon('search'),q,results);intro.append(search);
 const index=[...Object.entries(pages).map(([k,row])=>[t(...row),route(k)]),...[...programs,...extraPrograms].map(([a,b])=>[a,'https://'+b]),...[...games,...extraGames].map(([a,b])=>[a,steam(b)]),...mods.map(([a,b])=>[a,'https://'+b])];
 q.oninput=()=>{results.replaceChildren();if(!q.value.trim())return;
  for(const [name,url] of index.filter(x=>x[0].toLowerCase().includes(q.value.trim().toLowerCase())).slice(0,8))results.append(link(name,url));
  if(!results.childElementCount)results.append(t('لا توجد نتائج','No matches'));
 };
 q.onkeydown=e=>{if(e.key==='Escape'){q.value='';q.oninput()}if(e.key==='Enter')results.querySelector('a')?.click()};
 const traits=el('div','','traits');
 for(const [ar,en,id] of [['كل ما تحتاجه في مكان واحد','All in one place','grid-menu'],['محتوى متجدد','Fresh content','book'],['سريع وخفيف','Fast and light','pulse'],['مصادر موثوقة','Trusted sources','sbi-shield']]){
  const item=el('span',t(ar,en));item.prepend(icon(id));traits.append(item)
 }
 intro.append(traits);
 const hub=link('',route('discord'),'sb-hub');
 hub.append(icon('message'),el('strong','SV COMMUNITY HUB'),el('span',t('ناقش لعبتك أو تجميعتك مع مجتمع سعودي فيا','Discuss games and PC builds on Discord')),el('b',t('افتح المجتمع ←','Open community →')));
 root.append(hub);
 const tiles=el('section','','tiles');
 for(const id of ['tv','deals','lab','apps','games','lina','discord','guides','performance','health']){
  const card=tile(id,'tile');
  if(id==='lina'){card.append(el('small',t('ابدأ المحادثة','Start chat')));card.prepend(el('b','SV INTELLIGENCE','lina-type'))}
  else card.prepend(art('tile_'+id,'tile-art',true));
  tiles.append(card);
 }
 root.append(tiles);
 const sports=el('div','','home-update'),headlines=el('div','','home-update');
 const scores=el('div',t('جارٍ تحميل المباريات…','Loading matches…'),'home-update-body home-update-scores');
 sports.append(el('strong',t('مباريات اليوم','Today’s matches')),scores,
  link(t('جدول روشن ↗','SPL schedule ↗'),'https://www.spl.com.sa/ar/fixtures-results','home-update-link'));
 root.append(headlines,sports);
 async function matches(){
  try{
   const data=await read('/api/sb-sports-live',60000);
   if(data.snapshot&&data.source){
    const strip=el('div','','track')
    strip.append(el('span',t('جدول محفوظ · لا تحديث حي · ','Saved schedule · no live scores · ')+new Date(data.fetchedAt).toLocaleTimeString('en-GB',{timeZone:'Asia/Riyadh'})))
    for(const x of data.items||[]){
     if(!competition(x)||!x.home||!x.away||!Number.isFinite(Date.parse(x.date))||riyadhMatchDay(new Date(x.date))!==riyadhMatchDay())continue
     const pair=el('span','','scheduled')
     pair.append(team(x.home,x.homeLogo),el('b',new Date(x.date).toLocaleTimeString('en-GB',{timeZone:'Asia/Riyadh',hour:'2-digit',minute:'2-digit'})),team(x.away,x.awayLogo));strip.append(pair)
     if(strip.childElementCount===4)break;
    }
    scores.replaceChildren(strip);return
   }
   if(data.available&&!data.stale&&!data.snapshot&&data.date===riyadhMatchDay()&&!data.items?.length&&!data.completeSaudiCoverage&&data.source){scores.textContent=t('تغطية جزئية · راجع الجدول الرسمي','Partial coverage · see schedule');return}
   if(!data.available||data.stale||data.snapshot||data.date!==riyadhMatchDay())throw Error();
   const seen=new Set();
   const rows=data.items.filter(x=>{
    if(!competition(x)||!x.home||!x.away||riyadhMatchDay(new Date(x.date))!==data.date)return false;
    const pair=[x.home,x.away,x.league].join('|');
    if(seen.has(pair))return false;
    seen.add(pair);return true;
   }).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
   if(!rows.length){if(!data.completeSaudiCoverage)throw Error();scores.textContent=t('لا توجد مباريات اليوم في السعودية','No matches in Saudi Arabia today');return}
   const track=el('div','','track');
   for(const x of rows.slice(0,3)){
    const state=matchPresentation(x,data,t),game=el('span','',state.state);
    game.append(team(x.home,x.homeLogo),['live','finished'].includes(x.state)&&Number.isInteger(x.homeGoals)&&Number.isInteger(x.awayGoals)?x.homeGoals+' – '+x.awayGoals:new Date(x.date).toLocaleTimeString('en-GB',{timeZone:'Asia/Riyadh',hour:'2-digit',minute:'2-digit'}),team(x.away,x.awayLogo),state.label);
    track.append(game);
   }
   scores.replaceChildren(track);
   if(data.completeSaudiCoverage===false)scores.append(el('small',t('تغطية جزئية','Partial coverage')));
  }catch{scores.textContent=t('تعذّر تحديث المباريات','Could not refresh matches')}
 }
 matches();every(matches,120000);news(headlines,true);
 root.append(el('h2',t('أبرز ما في سعودي فيا','Saudi Via highlights'),'heading'));
 const picks=el('div','','picks');

 for(const [id,title,detail,cta,src] of [
  ['apps',t('أهم البرامج والأدوات','Software & tools'),t('برامج مختارة من ناشريها','Direct from publishers'),t('تصفّح البرامج','Browse software'),'v4/banners/03-programs-tools.webp'],
  ['games',t('الألعاب والمودات','Games & mods'),t('ألعاب مختارة ومودات متوافقة','Explore games and mods'),t('استعرض الألعاب','Browse games'),'v4/cards/01-games-mods.webp'],
  ['lab',t('تجميعات الكمبيوتر','PC builds'),t('اختر قطعك وتحقّق من توافقها','Pick parts and check compatibility'),t('ابدأ التجميع','Start building'),'pc-sample.png']
 ]){
  const a=link('',route(id),'box feature-'+id),img=el('img','','pick-photo');
  img.src='/nexus/'+src;img.alt='';img.decoding='async';
  const button=el('span',cta,'cta');button.append(el('b',t('←','→')));
  a.append(img,el('strong',title),el('small',detail),button);picks.append(a);
 }
 root.append(picks);
}
const publisherIcons={"Rufus":"https://rufus.ie/favicon.ico","SumatraPDF":"https://www.sumatrapdfreader.org/favicon.ico","FreeCAD":"https://www.freecad.org/favicon.ico","Ventoy":"https://www.ventoy.net/favicon.ico","KeePassXC":"https://keepassxc.org/favicon.ico","Bitwarden":"https://bitwarden.com/favicon.ico","Malwarebytes":"https://www.malwarebytes.com/favicon.ico","Proton VPN":"https://protonvpn.com/favicon.ico","Microsoft PC Manager":"https://pcmanager.microsoft.com/favicon.ico","ShareX":"https://getsharex.com/favicon.ico","Obsidian":"https://obsidian.md/favicon.ico","HandBrake":"https://handbrake.fr/favicon.ico","Notepad++":"https://notepad-plus-plus.org/favicon.ico","BleachBit":"https://www.bleachbit.org/favicon.ico","qBittorrent":"https://www.qbittorrent.org/favicon.ico","Steam":"https://store.steampowered.com/favicon.ico","Revo Uninstaller":"https://www.revouninstaller.com/favicon.ico","WizTree":"https://www.diskanalyzer.com/favicon.ico"};
const visuals={Steam:"steam.svg",
 'OBS Studio':'r242/obs.png',Discord:'discord.svg',Blender:'blender.svg','7-Zip':'7zip.svg','Visual Studio Code':'visual-studio-code.svg',LibreOffice:'r242/libreoffice.png',Firefox:'firefox.png','VLC media player':'vlc.png',Git:'r242/git.png',Python:'r242/python.png',GIMP:'gimp.svg',Inkscape:'inkscape.svg',Audacity:'audacity.svg',Krita:'krita2.svg',Thunderbird:'thunderbird.svg','Node.js':'nodejs.svg',Sodium:'sodium.png'
};
const covers=new Map([
 [1091500,['1091500-p.jpg','1091500-h.jpg']],
 [227300,['227300-p.png','227300-h.png']],
 [292030,[null,'292030-h.jpg']],
 [1245620,[null,'1245620-h.webp']]
]);
// Optional, private review files are excluded from the public build.
const privateArt=new Map([[400,['400-rc3.jpg',null]],[440,['440-rc3.jpg',null]],[570,['570-rc3.jpg',null]],[620,['620-rc3.jpg',null]],[730,['730-rc3.jpg',null]],[105600,['105600-rc3.jpg',null]],[230410,['230410-rc3.jpg',null]],[244210,['244210-rc3.jpg',null]],[255710,['255710-rc3.jpg',null]],[289070,['289070-rc3.jpg',null]],[291550,['291550-rc3.jpg',null]],[292030,['292030-rc3.jpg',null]],[413150,['413150-rc3.jpg',null]],[489830,['489830-rc3.jpg',null]],[1158310,['1158310-rc3.jpg',null]],[1172470,['1172470-rc3.jpg',null]],[1245620,['1245620-rc3.jpg',null]],[1551360,['1551360-rc3.jpg',null]],[2322010,['2322010-rc3.jpg',null]], [1174180,['1174180-p.jpg','1174180-h.jpg']], [271590,[null,'271590-h.jpg']] ]);
const steamVerifiedHeaders=Object.freeze({"2483190":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2483190/4b9a052f98890bffe6af6ae6b60eab8e382a49b5/header_alt_assets_7.jpg?t=1797379308","3768760":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3768760/02b4d5a10e71ab41ed0258064800f9414852e90d/header_alt_assets_6.jpg?t=1796919836","4078430":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4078430/e1017a02f2a3747c9059d255136fa1331e189b16/header_alt_assets_0.jpg?t=1797531228"});
const steamVerifiedPortraits=Object.freeze({"2272360":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2272360/c7dfb77d135e6da1b8a392af39b4272c59b1162a/library_capsule.jpg?t=1796889810","2288340":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2288340/a1fb5685d2c140309d5549af1ddc725a7114d889/library_capsule.jpg?t=1797548492","2483190":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2483190/711e39803402def82a90e1f31578c64744f952f3/library_capsule.jpg?t=1797379308","3393110":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3393110/1f468dfe449ca3a8e222954a5433cac3571644aa/library_capsule.jpg?t=1797429672","3764200":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3764200/ed3b2cae7d15f598f41006f5f1e605ec5517b5e4/library_capsule.jpg?t=1797557257","3768760":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3768760/1159a696d257cbeb3f4479be3466cfba2ae938a0/library_600x900.jpg?t=1796919836","3932890":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3932890/d3ff274de21621dfe881c18dcaae94ff2c5be2d7/library_capsule.jpg?t=1797599382","4078430":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4078430/16514821db6559e75c9067285fee5dd198492aee/library_capsule.jpg?t=1797531228","4080220":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4080220/81210d536b70c14e4cf9725f3f03d82bf64e5e25/library_capsule.jpg?t=1797596813","4115450":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4115450/471e77854910665c03eb9a53ad06f2ac12903acd/library_capsule.jpg?t=1793261976","4126040":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4126040/4e937a8b91d3e7afef80819669b34f1211c3a42d/library_capsule.jpg?t=1796994190","4150720":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4150720/2115f81764d926edd8bf36ad837495c2adce1f10/library_capsule.jpg?t=1797536596","4262460":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4262460/69a7d94807fcdea67f649ecfa3da0aab369bd767/library_capsule.jpg?t=1795595062","4356430":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4356430/11042c2123d0b2f5e98e0218e6072fa8f239603d/library_capsule.jpg?t=1796237638","4435490":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4435490/c71bc2cb60e440d1a0d2435d0c06c4d4a4050edf/library_capsule.jpg?t=1797360964","4530370":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/4530370/7ed4ea902189db0f278ae069ff5bfde4f601de93/library_capsule.jpg?t=1796173149","5246700":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/5246700/97e21636c08765a32f7e97479aaab92393251d79/library_capsule.jpg?t=1797346593","5275590":"https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/5275590/6ce1124c96cfa948c053162ce696a2e89cb3a71d/library_capsule.jpg?t=1796392453"});
function picture(key,id,site,label,portrait=false,header,wide=false){
 const game=Number.isSafeInteger(id)&&id>0;
 const wrap=el('div','','cover '+(game?'poster':'app-icon'));
 const img=el('img');img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';
 const file=Object.hasOwn(visuals,label)?visuals[label]:null;
 if(game){
  const path=portrait&&!wide?'library_600x900.jpg':'header.jpg';
  const local=covers.get(id)?.[portrait?0:1];
  const sources=['https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/','https://cdn.cloudflare.steamstatic.com/steam/apps/'].map(base=>base+id+'/'+path);
  if(typeof header==='string'){try{const u=new URL(header);if(u.protocol==='https:'&&['shared.akamai.steamstatic.com','shared.fastly.steamstatic.com','cdn.cloudflare.steamstatic.com'].includes(u.hostname)&&!u.username&&!u.password&&!u.port&&u.pathname.startsWith('/store_item_assets/steam/apps/'+id+'/')&&u.pathname.endsWith('/header.jpg'))portrait?sources.push(u.href):sources.unshift(u.href)}catch{}}
  if(portrait&&typeof header==='string'){
   try{const u=new URL(header),official=['shared.akamai.steamstatic.com','shared.fastly.steamstatic.com','cdn.cloudflare.steamstatic.com','cdn.akamai.steamstatic.com'];
    if(u.protocol==='https:'&&official.includes(u.hostname)&&!u.username&&!u.password&&!u.port&&new RegExp('^/(?:store_item_assets/)?steam/apps/'+id+'/(?:[a-f0-9]{32,64}/)?capsule_231x87[.](?:jpg|webp|png)$','i').test(u.pathname))sources.splice(wide?0:2,0,u.href);
   }catch{}
  }
  if(portrait&&Object.hasOwn(steamVerifiedHeaders,id))sources.splice(1,0,steamVerifiedHeaders[id]);
  if(portrait)sources.push('https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/'+id+(wide?'/library_600x900.jpg':'/header.jpg'));
  if(!portrait&&id===489830){
   sources.unshift('/nexus/visual24/r243/skyrim.png');wrap.classList.add('press-art','skyrim-mark')
  }
  if(['127.0.0.1','localhost','[::1]'].includes(location.hostname)){
   const sample=privateArt.get(id)?.[portrait?0:1];
   if(sample){sources.unshift('/review-art/'+sample);wrap.classList.add('press-art')}
  }
  if(local){sources.unshift('/nexus/visual24/r242/'+local);wrap.classList.add('press-art')}
  const portraitEntry=portrait&&!wide&&Object.hasOwn(steamLibraryPortraitIndex,id)?steamLibraryPortraitIndex[id]:null;
  const indexedPortrait=portraitEntry?'https://shared.akamai.steamstatic.com/store_item_assets/'+portraitEntry:null;
  const exactPortrait=portrait&&!wide?(id===2807960?indexedPortrait:(Object.hasOwn(steamVerifiedPortraits,id)?steamVerifiedPortraits[id]:null)):null;
  if(exactPortrait)sources.unshift(exactPortrait);
  if(indexedPortrait&&indexedPortrait!==exactPortrait){
   const aheadOf=sources.findIndex(src=>/\/(?:header|capsule_231x87)[.]/i.test(new URL(src,location.href).pathname));
   sources.splice(aheadOf<0?sources.length:aheadOf,0,indexedPortrait);
  }
  let timer;
  const cancel=()=>clearTimeout(timer);
  const fallback=()=>{
   cancel();img.onload=img.onerror=null;img.remove();wrap.classList.add('poster-unavailable');
   const message=el('span',t('الغلاف غير متاح حاليًا','Cover currently unavailable'),'cover-note');
   message.prepend(icon('game'));wrap.append(message);
  };
  const advance=()=>{
   cancel();
   if(!sources.length){fallback();return}
   const candidate=sources.shift();
   if(/capsule_231x87[.]/.test(candidate))wrap.classList.add('cover-capsule');else wrap.classList.remove('cover-capsule');
   img.src=candidate;
   timer=setTimeout(()=>{if(wrap.isConnected&&!img.naturalWidth)advance()},4500);
  };
  let lastUsable=null;
  img.onload=()=>{cancel();if(wide){wrap.classList.toggle('sb-upcoming-portrait',img.naturalHeight>img.naturalWidth);return;}
   if(portrait&&(img.src===exactPortrait||img.src===indexedPortrait)){wrap.classList.add('sb-official-portrait');return;}
   if(portrait&&indexedPortrait&&img.naturalWidth/img.naturalHeight>.86&&sources.includes(indexedPortrait)){
    lastUsable=img.src;sources.splice(sources.indexOf(indexedPortrait),1);sources.unshift(indexedPortrait,lastUsable);advance();
   }
  };img.onerror=advance;if(portrait&&'IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){observer.disconnect();img.loading='eager';advance()}},{rootMargin:'360px'});observer.observe(wrap)}else advance();
 }else{
  img.onerror=()=>wrap.remove();
  if(file)img.src='/nexus/visual24/'+file;
  else if(Object.hasOwn(publisherIcons,label))img.src=publisherIcons[label];
  else if(mods.some(m=>m[0]===label))img.src=mods.find(m=>m[0]===label)[4];
  else if(label==='Iris Shaders')img.src='https://cdn.modrinth.com/data/YL57xq9U/18d0e7f076d3d6ed5bedd472b853909aac5da202_96.webp';
  else return el('span');
  if(['krita2.svg','inkscape.svg'].includes(file))img.className='mono';
 }
 wrap.append(img);return wrap;
}

async function news(host,ticker=false){
 const isAr=document.documentElement.lang!=='en', title=x=>isAr?x.titleAr:x.title;
 const rows=siteNews.filter(x=>x.titleAr&&x.summaryAr&&Date.parse(x.date)<=Date.now()).sort((a,b)=>Date.parse(b.date)-Date.parse(a.date));
 const calendar=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'});
 const rowDate=x=>new Intl.DateTimeFormat(t('ar-SA-u-ca-gregory','en-GB'),{timeZone:'Asia/Riyadh',dateStyle:'medium'}).format(new Date(x.date));
 const ribbon=el('div','','sb-local-ribbon'),track=el('div','','sb-local-track'),strip=el('aside','','box news-strip sb-news-visible');
 const hide=btn(t('إخفاء','Hide'),()=>toggle(true)),restore=btn(t('إظهار الأخبار','Show news'),()=>toggle(false),'sb-news-restore');
 function toggle(hidden){strip.hidden=hidden;restore.hidden=!hidden;(hidden?restore:hide).focus()}
 function redraw(){
  if(!rows.length){track.textContent=t('ما فيه أخبار بالموقع للحين','No site news yet');return}
  const parts=calendar.formatToParts(new Date());const value=type=>Number(parts.find(p=>p.type===type).value);
  const n=Math.floor(Date.UTC(value('year'),value('month')-1,value('day'))/86400000)%Math.min(rows.length,7);
  const ordered=[...rows.slice(n),...rows.slice(0,n)].slice(0,7);
  track.replaceChildren(...ordered.map(x=>link(title(x),ticker?route('guides'):x.url)));
  track.classList.toggle('sb-news-motion',ordered.length>1);
 }
 ribbon.append(track);redraw();
 let current=calendar.format(new Date());every(()=>{const next=calendar.format(new Date());if(track.isConnected&&next!==current){current=next;redraw()}},60000);
 if(ticker){host.append(el('strong',t('أخبار سعودي فيا','Saudi Via news')),ribbon,link(t('كل الأخبار ←','All news →'),route('guides'),'home-update-link'));return}
 restore.hidden=true;strip.append(el('strong',t('آخر الأخبار','Latest headlines')),ribbon,hide);host.prepend(strip,restore);
 const q=input(t('بحث في الأخبار','Search news')),list=el('div','','cards'),category=select([[t('جميع المواضيع','All topics'),''],[t('الألعاب','Games'),'game'],[t('تقنية','Tech'),'tech'],[t('الشروحات','Guides'),'guides']],t('التصنيف','Category'));

 const switches=el('nav','','sb-editorial-switch'),newsPanel=el('section','','sb-news-panel'),toolsRow=el('div','','sb-news-tools'),guidePanel=el('section','','box sb-guides-panel'),guides=el('div','','pairs');
 switches.setAttribute('aria-label',t('الأخبار والشروحات','News and guides'));
 newsPanel.id='sb-news-panel';guidePanel.id='sb-guides-panel';
 const showNews=btn(t('الأخبار','News'),()=>switchView(false)),showGuides=btn(t('الشروحات العملية','Practical guides'),()=>switchView(true));
 showNews.setAttribute('aria-controls',newsPanel.id);showGuides.setAttribute('aria-controls',guidePanel.id);
 function switchView(practical){newsPanel.hidden=practical;guidePanel.hidden=!practical;showNews.setAttribute('aria-pressed',String(!practical));showGuides.setAttribute('aria-pressed',String(practical))}
 switches.append(showNews,showGuides);toolsRow.append(q,category);newsPanel.append(toolsRow,list,guides);
 host.classList.add('magazine','sb-news-view');host.append(switches,newsPanel,guidePanel);
 guidePanel.append(el('h2',t('شروحات عملية','Practical guides')),el('p',t('خطوات مختصرة للمشكلات اليومية.','Quick steps for everyday problems.')));
 const practical=el('div','','sb-practical-list');
 for(const [ar,en,stepsAr,stepsEn] of [
  ['اللعبة لا تعمل','Game will not launch',['قارن مواصفات جهازك بمتطلبات اللعبة.','تحقق من ملفات اللعبة من داخل المتجر، ثم أعد تشغيل الجهاز.','إذا تكرر الخطأ، دوّن رمزه وابحث عنه في دعم اللعبة الرسمي.'],['Compare your PC specs with the game requirements.','Verify the game files in your store client, then restart.','If it happens again, note the error code and check the official game support page.']],
  ['تحديث ويندوز بأمان','Update Windows safely',['احفظ شغلك وتأكد إن اللابتوب موصول بالكهرباء.','افتح الإعدادات ثم Windows Update وتحقق من التحديثات.','قبل تحديث كبير، راجع المشكلات المعروفة لدى مايكروسوفت.'],['Save your work and plug in your laptop.','Open Settings, then Windows Update and check for updates.','Before a major update, check Microsoft’s known issues.']],
  ['ضعف الاتصال أثناء اللعب','Poor gaming connection',['وقف التنزيلات الكبيرة مؤقتًا.','جرّب كابل الشبكة وقارن النتيجة بالواي فاي.','إذا المشكلة في لعبة واحدة، شيّك حالة خوادمها عند الناشر قبل تغيير إعدادات جهازك.'],['Pause large downloads.','Try Ethernet and compare with Wi-Fi.','If only one game is affected, check the publisher’s service status before changing your settings.']],
  ['تحميل البرامج بأمان','Download software safely',['نزّل البرنامج من موقع الناشر الرسمي.','تأكد من اسم الموقع والناشر قبل فتح الملف.','لا تعطّل الحماية عشان تشغّل ملف مجهول.'],['Download from the official publisher website.','Check the site and publisher name before opening the file.','Do not disable protection to run an unknown file.']]
 ]){const item=el('details','','box'),ol=el('ol');for(const step of isAr?stepsAr:stepsEn)ol.append(el('li',step));item.append(el('summary',t(ar,en)),ol);practical.append(item)}
 guidePanel.append(practical,el('h3',t('المصادر والأدلة','Sources and guides')),el('p',t('روابط خارجية للأخبار الرسمية وأدلة مجتمع اللاعبين.','External links to official news and community guides.')));
 const refs=el('div','','sb-editorial-refs');
 for(const [label,href] of [['Windows Blog','https://blogs.windows.com/windowsexperience/'],['Xbox Wire','https://news.xbox.com/'],['Steam News','https://store.steampowered.com/news/'],['Steam Community Guides','https://steamcommunity.com/guides/'],['IGN Guides','https://www.ign.com/wikis'],['GameFAQs','https://gamefaqs.gamespot.com/'],['Fandom Game Wikis','https://www.fandom.com/topics/video-games']]){
  const ref=link(label,href,'box');ref.append(el('span','↗'));refs.append(ref)
 }
 guidePanel.append(refs);
 switchView(new URLSearchParams(location.hash.slice(1)).get('view')==='practical');

 for(const [ar,en,summaryAr,summaryEn,url,app] of [
 ['بدء البث والتسجيل في OBS','OBS quick start','اضبط المشهد ومصادر الصورة والصوت قبل بدء التسجيل أو البث.','Set up your scene, video and audio before recording or streaming.','https://obsproject.com/kb/quick-start-guide','OBS Studio'],
 ['أول مشروع في VS Code','Getting started with VS Code','افتح مجلد المشروع وأنشئ ملفاتك وتعرّف على أدوات المحرّر.','Open a project folder, create files and explore the editor.','https://code.visualstudio.com/docs/getstarted/getting-started','Visual Studio Code']
 ]){const a=link(t(ar,en),url,'box');a.prepend(picture('apps',null,null,app));a.append(el('p',t(summaryAr,summaryEn)));guides.append(a)}
 q.oninput=category.onchange=()=>{
  const match=x=>x.toLowerCase().includes(q.value.trim().toLowerCase());
  list.replaceChildren();
  for(const x of rows){if((category.value&&category.value!==x.category)||!match([title(x),isAr?x.summaryAr:''].join(' ')))continue;
   const card=el('article','','box sb-news-card'),cover=el('figure','','sb-news-card-cover'),body=el('div','','sb-news-card-body'),img=el('img');
   const tech=x.category==='tech',banner=tech?'tech-feature.webp':(x.title.length%2===0?'games-feature.webp':'tile-games.webp');
   img.src='/nexus/design-art/'+banner;img.alt='';img.loading='lazy';img.decoding='async';
   cover.append(img,el('span',tech?t('تقنية','Tech'):t('ألعاب','Games'),'sb-news-card-label'));
   body.append(link(title(x),x.url),el('small',rowDate(x)));if(isAr)body.append(el('p',x.summaryAr));card.append(cover,body);list.append(card)}
  for(const item of guides.children)item.hidden=!!((category.value&&category.value!=='guides')||!match(item.textContent));
  guides.hidden=![...guides.children].some(x=>!x.hidden);
  if(!list.childElementCount&&guides.hidden)list.append(t('لا توجد نتائج','No results'));
 };q.oninput();
}
function checks(host,lab){
 const box=el('article','','box'),output=el('output'),meter=el('progress'),start=btn(t('أوافق وأبدأ','Agree and start'),run,'cta'),stop=btn(t('إيقاف','Stop'),()=>{token++;reset();output.textContent=t('توقف الفحص','Stopped')});
 let token=0,previous;
 host.classList.add('bench');
 const gauges=el('div','','meters'),chart=el('div','','timings');
 const labels=lab?[['اختبار المعالج','CPU test','chip'],['رسم المتصفح','Browser drawing','pulse']]:[['المعالجات المنطقية','Logical processors','chip'],['الذاكرة التقريبية','Approximate memory','pulse'],['حصة التخزين','Storage quota','grid-menu']];
 const readings=labels.map(([ar,en,id])=>{
  const cell=el('article','','box'),ring=el('div','','dial'),reading=el('b','—');ring.append(icon(id),reading);cell.append(ring,el('span',t(ar,en)));gauges.append(cell);return reading;
 });
 host.append(gauges);
 function graph(value,prior){
  chart.replaceChildren();
  const max=Math.max(value,prior||0,1);
  for(const [label,v] of [[t('الحالي','Current'),value],[t('السابق','Previous'),prior]]){
   if(v==null)continue;
   const row=el('div',label+' · '+v.toFixed(2)+' ms'),bar=el('meter');bar.max=max;bar.value=v;row.append(bar);chart.append(row);
  }
 }
 output.setAttribute('aria-live','polite');
 meter.max=lab?40:3;meter.value=0;stop.disabled=true;
 function reset(){start.disabled=false;stop.disabled=true;start.textContent=t('إعادة الفحص','Run again')}
 async function run(){
  const id=++token;start.disabled=true;stop.disabled=false;output.replaceChildren();meter.value=0;
  let elapsed=0,value=1;readings.forEach(x=>x.textContent='—');chart.replaceChildren();
  for(let i=0;i<meter.max;i++){
   await new Promise(r=>setTimeout(r,35));
   if(id!==token||!host.isConnected)return;
   if(lab){
    const before=performance.now();
    for(let n=0;n<250000;n++)value=(Math.imul(value,1664525)+1013904223)>>>0;
    elapsed+=performance.now()-before;
   }else{
    let label=[t('المعالجات المنطقية','Logical processors'),t('الذاكرة التقريبية','Approximate memory'),t('حصة تخزين الموقع','Site storage quota')][i];
    let reading=[navigator.hardwareConcurrency,navigator.deviceMemory][i];
    if(i===2)try{reading=(await navigator.storage.estimate()).quota/2**30}catch{}
    if(id!==token)return;
    readings[i].textContent=reading?Number(reading.toFixed(2))+(i?' GiB':''):t('غير متاح','Unavailable');
    output.append(el('p',label+' · '+(reading?Number(reading.toFixed(2))+(i?' GiB':''):t('غير متاح','Unavailable'))));
   }
   meter.value=i+1;
  }
  if(lab)output.textContent=t('زمن الحساب المحلي','Local computation time')+' · '+elapsed.toFixed(2)+' ms · '+value.toString(16);
  if(lab){
   readings[0].textContent=elapsed.toFixed(2)+' ms';graph(elapsed,previous);
   if(previous>0)output.append(el('p',t('السابق','Previous')+' '+previous.toFixed(2)+' ms · Δ '+((elapsed/previous-1)*100).toFixed(1)+'% '+t('في الزمن، الأقل أفضل','time, lower is better')));
   previous=elapsed;
  }else{
   output.append(el('p',t('مساحة عرض المتصفح','Viewport')+' · '+innerWidth+' × '+innerHeight+' CSS px'),el('p',t('حالة الشبكة حسب المتصفح','Browser network status')+' · '+(navigator.onLine?t('متصل','Online'):t('غير متصل','Offline'))));
  }
  reset();
 }
 box.append(el('p',lab?t('يقيس زمن عشرة ملايين خطوة حسابية في المتصفح فقط. تتأثر النتيجة بحمل الجهاز.','Times ten million arithmetic steps in this browser. System load affects results.'):t('نقرأ عدد المعالجات المنطقية والذاكرة التقريبية وحصة التخزين إذا أتاحها المتصفح. لا نفحص الفيروسات أو التعريفات.','Read available CPU threads, estimated RAM and storage quota. No malware or driver scan.')),el('p',t('تظل النتائج على جهازك.','Results stay on your device.')),start,stop,meter,output);
 if(lab)box.append(el('p',t('أعد الفحص للمقارنة بنفس الجلسة. الزمن لا يقيس إطارات الألعاب.','Repeat to compare within this session. This does not measure game FPS.')),benchmark(el,link,t));
 else box.append(el('p',t('الحرارة وسلامة القرص وتحديث التعريفات وفحص البرمجيات الضارة تتطلب أدوات نظام التشغيل. حصة الموقع ليست سعة القرص.','Temperatures, disk health, drivers and malware checks require OS tools. Site quota is not disk size.')));
 if(lab){
  const canvas=el('canvas');canvas.width=480;canvas.height=150;
  const draw=btn(t('أوافق وأختبر الرسم','Agree and test drawing'),async()=>{
   const ctx=canvas.getContext('2d');if(!ctx){readings[1].textContent=t('غير مدعوم','Unsupported');return}
   const id=++token;start.disabled=draw.disabled=true;stop.disabled=false;
   const before=performance.now();meter.value=0;
   for(let frame=0;frame<40;frame++){
    await new Promise(r=>requestAnimationFrame(r));
    if(id!==token||!host.isConnected){draw.disabled=false;return}
    ctx.clearRect(0,0,480,150);ctx.fillStyle='#e6233c';
    for(let x=0;x<480;x+=3)ctx.fillRect(x,75,2,Math.sin((x+frame*4)/12)*65);
    meter.value=frame+1;
   }
   readings[1].textContent=((performance.now()-before)/40).toFixed(2)+' ms';
   draw.disabled=false;reset();
  });
  const status=el('div','','drawtest');status.append(draw,el('small',t('متوسط زمن 40 إطار Canvas مع انتظار تحديث الشاشة، لا يقيس أداء ألعاب GPU.','Mean time over 40 Canvas frames including refresh wait, not gaming FPS.')));
  box.append(chart,status);
  const old=start.onclick;start.onclick=async()=>{draw.disabled=true;try{await old()}finally{draw.disabled=false}};
 }
 host.append(box,link(t('قياس سرعة الاتصال','Connection speed'),'/nexus/speed-pro.html'),link(t('اختبار خارجي عبر Cloudflare ↗','External Cloudflare test ↗'),'https://speed.cloudflare.com/'),link(t('توافق الألعاب','Game compatibility'),'/#section=health&tool=sb-compat'));
}
function info(page){
 const host=el('section','','narrow');
 if(page==='discord'){
  const wrap=el('div','','community'),join=el('aside','','box invite');
  const artLink=link('',invite,'sv-invite-link');
  artLink.setAttribute('aria-label',t('انضم إلى ديسكورد سعودي فيا','Join Saudi Via on Discord'));
  artLink.append(art('discord','join-art'));
  join.append(wordmark(),artLink,el('h2',t('انضم الآن إلى سيرفر سعودي فيا على ديسكورد','Join Saudi Via on Discord')),el('p','SAUDI VIA | SV COMMUNITY'),link(t('انضم إلى السيرفر الآن','Join the server'),invite,'cta'));
  host.append(el('small',t('مجتمع سعودي فيا على ديسكورد','Saudi Via community')),el('h1','SV COMMUNITY HUB','sb-title'),el('h2',t('انضم إلى مجتمع سعودي فيا','Join Saudi Via')),el('p',t('مساحة تجمع عشاق الألعاب والتقنية والبرامج والمودات. شارك تجاربك واسأل المجتمع وتابع التحديثات.','Discuss games, technology, software and mods. Share experiences and follow updates.')),el('small',t('استكشف أقسام الموقع','Explore site sections'),'topic-label'));
  const features=el('div','','perks');
  for(const [ar,en,id] of [['نقاشات الألعاب','Gaming','game'],['تجميعات الكمبيوتر','PC builds','chip'],['العروض','Deals','tag'],['الدعم','Support','sbi-wrench']]){
   const section=({game:'games',chip:'lab',tag:'deals','sbi-wrench':'support'})[id];
   const item=link(t(ar,en),route(section));item.prepend(icon(id));features.append(item)
  }
  const status=el('section','','box communityState');
  const channels=el('aside','','box channels');
  const list=el('nav','','sb-rooms');
  const rooms=[
   ['1581041337195827371','القوانين','Rules'],
   ['1581040370869870744','الدردشة العامة','General'],
   ['1581041361346629667','الإعلانات','Announcements'],
   ['1581041389762777088','الألعاب والمودات','Games & mods'],
   ['1581041413678694420','الكمبيوتر والتقنية','PC & tech'],
   ['1581041443554992270','الذكاء الاصطناعي','AI'],
   ['1581041470796865606','الدعم الفني','Support'],
   ['1581041498101776506','الأفلام والأنمي','Movies & anime'],
   ['1581041526195093654','العروض والمجانيات','Deals & freebies'],
   ['1581041549775732869','الاقتراحات','Suggestions']
  ];
  const search=input(t('ابحث في قنوات ديسكورد','Search Discord channels'));
  const empty=el('p',t('ما لقينا قناة بهذا الاسم.','No matching channels.'));
  empty.setAttribute('role','status');
  const normalize=v=>v.toLowerCase().replace(/[أإآ]/g,'ا').trim();
  function filter(){
   list.replaceChildren();
   for(const [id,ar,en] of rooms){
    if(!normalize(ar+' '+en).includes(normalize(search.value)))continue;
    const a=link(t(ar,en),'https://discord.com/channels/1581040365623050272/'+id);
    a.append(el('b','↗'));list.append(a);
   }
   empty.hidden=Boolean(list.childElementCount);
  }
  search.oninput=filter;filter();
  status.append(el('h3',t('قنوات ديسكورد','Discord channels')),el('p',t('للأعضاء • إذا كنت جديدًا، انضم للسيرفر أولًا.','Members only • Join the server first.')),search,list,empty);
  channels.append(link(t('مركز المساعدة','Help center'),route('support')));
  const guide=el('div','','discord-links');
  for(const [id,ar,en] of [['guides','الأخبار والشروحات','Guides and news'],['apps','البرامج والأدوات','Apps and tools'],['performance','مختبر الأداء','Performance lab']]){
   const a=link(t(ar,en),route(id));a.prepend(icon(pages[id][2]));guide.append(a);
  }
  channels.prepend(guide);channels.prepend(el('h3',t('روابط من الموقع','Website links')));
  host.append(features,status);host.prepend(art('discordBanner','scene'));wrap.append(join,host,channels);root.append(wrap);return;
 }
 root.append(host);
 if(page==='about')host.append(wordmark(),el('p',t(about,'SAUDI VIA is a Saudi platform for games, mods, software and PC tools. We help visitors discover technology, choose builds and find reliable sources. Our vision is a Saudi community that shares knowledge, innovation and entertainment.')));
 if(page==='support'){
  const q=input(t('ابحث في الأسئلة الشائعة','Search FAQs'));host.append(q);
  const list=el('div');host.append(list);
  q.oninput=()=>{list.replaceChildren();for(const [a,b,c,d] of faq){
   if(!t(a+b,c+d).toLowerCase().includes(q.value.toLowerCase()))continue;
   const item=el('details','','box');item.append(el('summary',t(a,c)),el('p',t(b,d)));list.append(item);
  }if(!list.childElementCount)list.append(t('لا توجد نتائج','No results'))};q.oninput();
 }
 host.append(link(t('تواصل معنا على Discord','Contact us on Discord'),invite,'cta'));
}
function catalog(page,params){
 const apps=page==='apps',play=page==='games',sale=page==='deals';
 const layout=el('section','','layout '+page),panel=el('aside','','box rail'),center=el('div'),bar=el('div','','bar'),count=el('small'),grid=el('div','','cards'),extra=el('aside','','rail');
 const q=input(t('ابحث بالاسم…','Search by name…'));q.value=params.get(apps?'program':'game')?.slice(0,100)||'';
 const latest=el('div','','releases');
 const all=t('الكل','All'),types=apps?[...new Set([...programs,...extraPrograms].map(x=>t(x[2],x[3])))].map(x=>[x,x]):play?[['RPG','RPG'],[t('أكشن','Action'),'action'],[t('مغامرة','Adventure'),'adventure'],[t('محاكاة','Simulation'),'simulation'],[t('سباق','Racing'),'racing'],[t('استراتيجية','Strategy'),'strategy'],[t('مجانية','Free'),'free']]:[[t('ألعاب','Games'),'games'],[t('برامج','Software'),'apps'],[t('اشتراكات','Subscriptions'),'subs'],[t('أدوات','Tools'),'tools'],[t('مجانيات','Free'),'free']];
 let category='',rows=[],failure=false,loading=sale,archived=false;
 const filters=el('div','','filters'),buttons=[[all,''],...types].map(([name,key])=>btn(name,()=>{category=key;highlight();refresh()}));
 function highlight(){buttons.forEach((x,i)=>x.setAttribute('aria-pressed',(i?types[i-1][1]:'')===category))}
 highlight();filters.append(...buttons);
 const os=select([[t('كل الأنظمة','All systems'),''],['Windows','W'],['macOS','M'],['Linux','L'],['Android','A']],'OS');
 const sort=select([[t('اختيارات سعودي فيا','Staff picks'),'default'],[t('أبجديًا','A–Z'),'az']],'Order');
 const store=select([[t('كل المتاجر','All stores'),''],['Steam','Steam'],[t('الناشر الرسمي','Publisher'),'publisher']],'Store'),discount=select([['0% +','0'],['25% +','25'],['50% +','50'],['75% +','75']],'Discount');
 q.oninput=os.onchange=sort.onchange=store.onchange=discount.onchange=draw;
 panel.append(el('h3',t('تصفية النتائج','Filters')));
 if(sale){center.append(filters);panel.append(store,discount)}
 else panel.append(filters);
 if(apps)panel.append(el('b',t('نظام التشغيل','Operating system')),os);
 if(play){bar.append(q);bar.classList.add('catalog-search')}
 
 panel.append(btn(t('إعادة تعيين','Reset'),()=>{category=q.value='';os.selectedIndex=sort.selectedIndex=discount.selectedIndex=store.selectedIndex=0;highlight();refresh()}));
 if(!play)bar.append(q);bar.append(sort);
 if(apps){
  const toggle=btn('',()=>{
   grid.classList.toggle('list');syncView();
  });
  function syncView(){
   const list=grid.classList.contains('list');
   toggle.replaceChildren(icon(list?'grid-menu':'menu'),el('span',list?t('شبكة','Grid'):t('قائمة','List')));
   toggle.setAttribute('aria-controls','program-cards');
  }
  grid.id='program-cards';syncView();bar.append(toggle);
  const check=link(t('التوجه إلى فحص الجهاز','Go to PC check'),'/#section=health','cta');check.id='compat-go';count.classList.add('sb-app-count');const summary=el('div','','sb-app-summary');summary.append(count,check);center.prepend(summary);
 }
 if(play){bar.append(count);panel.insertBefore(bar,filters)}else if(apps)center.append(bar);else center.append(bar,count);
 if(play){
  const controls=el('div','','gameRow');
  controls.append(el('h2',t('الألعاب المختارة','Selected games')),btn('‹',()=>grid.scrollBy({left:-grid.clientWidth*.84,behavior:'smooth'})),btn('›',()=>grid.scrollBy({left:grid.clientWidth*.84,behavior:'smooth'})));
  controls.children[1].ariaLabel=t('تمرير لليسار','Scroll left');controls.children[2].ariaLabel=t('تمرير لليمين','Scroll right');
  center.append(controls);
  feed().then(data=>{
   if(data.archived||!Array.isArray(data.new_releases?.items)||!center.isConnected)return;
   const seen=new Set(games.map(game=>game[1]));
   const cards=el('div','','releaseList');
   for(const row of data.new_releases.items){
    if(!Number.isSafeInteger(row?.id)||row.id<1||seen.has(row.id)||typeof row.name!=='string'||!row.name.trim()||row.type!==0)continue;
    seen.add(row.id);
    const card=link('',steam(row.id),'box');card.append(picture('games',row.id,null,row.name,true),el('strong',row.name),el('span',t('عرض اللعبة','View game'),'cta'));cards.append(card);
    if(cards.childElementCount===6)break;
   }
   if(cards.childElementCount)latest.append(el('h2',t('أحدث الإصدارات على Steam','New Steam releases')),cards);
  }).catch(()=>{});

 }
 const allCards=el("div","","cards full-library rcLibrary"),allTitle=el("h2",t("مكتبة الألعاب","Game library"),"libraryTitle");
 center.append(grid);if(play)center.append(allTitle,allCards);
 const renderMods=play?createModShelf(center,layout,panel,q,sort,count,reset=>{if(reset){category="";highlight();refresh()}else draw()}):null;
 if(play){
  function banner(label,list,ms){
   const card=el('div','','box banner');extra.append(card);let i=0;
   function next(){const [name,url,id]=list[i++%list.length];card.replaceChildren(picture('games',id,null,name),el('small',label),link(name,url),link(t('استعرض الآن','Explore'),url,'cta'))}
   next();every(()=>{if(!card.matches(':hover,:focus-within'))next()},ms);
  }
  banner(t('ألعاب مختارة','Game picks'),games.map(x=>[x[0],steam(x[1]),x[1]]),6500);
  banner(t('مودات مختارة','Mod picks'),mods.map(x=>[x[0],'https://'+x[1]]),8500);
 }
 const daily=el('section','','daily');daily.setAttribute('aria-live','polite');
 if(sale){panel.prepend(daily);panel.append(listing(el,link,t))}
 if(sale){const community=el('div','','dealCommunity');panel.append(community);community.append(art('tile_discord','discord-thumb',true),el('h3',t('لا تفوّتك العروض والمجانيات','Never miss a deal')),el('p',t('تابع مجتمعنا على Discord','Follow us on Discord')),link(t('انضم الآن','Join now'),invite,'cta'))}
 if(apps)layout.append(center,panel);else layout.append(panel,center);
 if(play)layout.append(extra);
 if(play)root.append(layout._modes);root.append(layout);
 const releaseMetadata=new Map();
 let expanded=play||params.has('library')||params.has('classic'),remote=[],more=false,offset=0,revision=0,waiting=false,delayed
 const libraryButton=btn(t('استعرض المكتبة الكاملة','Full library'),()=>{
  expanded=!expanded
  libraryButton.textContent=expanded?t('العودة للاختيارات','Back to picks'):t('استعرض المكتبة الكاملة','Full library')
  refresh()
  grid.scrollIntoView({block:'nearest'})
 },'cta')
 const status=el('small'),nextPage=btn(t('عرض المزيد','Load more'),()=>loadPage(offset),'cta')
 status.setAttribute('role','status');nextPage.hidden=true
 if(!sale){
  if(!play)center.append(libraryButton);center.append(status,nextPage)
  if(expanded)libraryButton.textContent=t('العودة للاختيارات','Back to picks')
  q.oninput=()=>refresh(true)
  if(play){
   const related=el('div','','gameTools')
   for(const [ar,en,url] of [

    ['عروض الألعاب','Game offers',route('deals')],
    ['توافق الجهاز مع الألعاب','Game compatibility','/#section=health&tool=sb-compat'],
    ['حالة خوادم Steam','Steam server status','https://steamstat.us/'],
    ['حالة خدمات Xbox','Xbox service status','https://support.xbox.com/xbox-live-status'],
    ['تشخيص أعطال Steam','Steam troubleshooting','https://help.steampowered.com/en/wizard/HelpWithGame']])related.append(link(t(ar,en),url,'box'))
   panel.append(related)
   const soon=btn(t('الإصدارات القادمة','Coming soon'),()=>{expanded=true;category='upcoming';q.value='';highlight();refresh();grid.scrollIntoView({block:'nearest'})},'cta')
   related.append(soon);[...related.children].forEach((node,i)=>node.prepend(icon(['tag','sbi-screen','sbi-globe','game','sbi-wrench','clock-menu'][i])))
  }
 }
 function refresh(debounce=false){
  clearTimeout(delayed);revision++;remote=[];more=false;waiting=false;nextPage.hidden=true;status.textContent=''
  if(!expanded&&category==='upcoming'){category='';highlight()}
  if(expanded)libraryButton.textContent=t('العودة للاختيارات','Back to picks')
  draw()
  if(play&&expanded&&!layout.classList.contains('showMods'))delayed=setTimeout(()=>{if(center.isConnected)loadPage(0)},debounce?450:0)
 }
 async function loadPage(start){
  if(waiting||!center.isConnected)return
  const ticket=++revision,term=q.value.trim().slice(0,80)
  waiting=true;nextPage.disabled=true;status.textContent=t('جارٍ تحميل Steam…','Loading Steam…')
  try{
   const res=await fetch('/api/library?'+new URLSearchParams({genre:category,term,start}),{signal:AbortSignal.timeout(15000)})
   if(!res.ok)throw Error()
   const data=await res.json()
   if(ticket!==revision)return
   if(!Array.isArray(data.items))throw Error()
   if(data.metadata&&typeof data.metadata==='object')for(const [id,meta] of Object.entries(data.metadata))if(/^\d{1,10}$/.test(id)&&meta&&typeof meta==='object')releaseMetadata.set(Number(id),meta);
   remote.push(...data.items.filter(x=>typeof x[0]==='string'&&Number.isSafeInteger(x[1])&&x[1]>0))
   offset=start+50;more=data.more&&!data.archived;nextPage.hidden=!more
   status.textContent=data.archived?t('نتائج محفوظة • ','Saved results • ')+stamp(data.fetchedAt):t('نتائج من Steam','Steam results')
   draw()
  }catch{if(ticket===revision)status.textContent=t('تعذّر تحديث Steam. المعروض من المكتبة المتاحة فقط.','Steam unavailable. Showing available records only.')}
  finally{if(ticket===revision){waiting=false;nextPage.disabled=false}}
 }

 function draw(){
  grid.replaceChildren();latest.hidden=!!(expanded||q.value.trim()||category);
  if(sale){
   daily.replaceChildren();
   const pick=!archived&&rows.find(x=>x.discount_expiration*1000>Date.now());
   if(pick)daily.append(el('h3',t('عرض اليوم','Today’s deal')),picture('games',pick.id,null,pick.name,false,pick.header_image),el('strong',pick.name),el('del',(pick.original_price/100).toFixed(2)+' SAR'),el('b',(pick.final_price/100).toFixed(2)+' SAR · −'+pick.discount_percent+'%'),el('small',t('ينتهي ','Ends ')+stamp(pick.discount_expiration*1000)),link(t('انتقل إلى العرض','View deal'),steam(pick.id),'cta'));
   else daily.append(el('h3',t('عرض اليوم','Today’s deal')),el('small',loading?t('جارٍ التحقق من العروض…','Checking offers…'):t('لا يوجد عرض يوم موثّق متاح للعرض حاليًا.','No verified daily deal available to display right now.')));
  }
  if(play){allCards.replaceChildren();filters.hidden=false}
  const library=category==='upcoming'?remote:[...games,...(expanded||category||sort.value==='az'||q.value.trim()?extraGames:[]),...remote];
  const unique=[...new Map(library.filter(x=>!category||category==='upcoming'||x.includes(category)).reverse().map(x=>[x[1],x])).values()].reverse();
  let items=(apps?([...programs,...extraPrograms]):play?unique:rows).filter(x=>(sale?x.name:x[0]).toLowerCase().includes(q.value.trim().toLowerCase()));
  if(apps)items=items.filter(x=>(!category||t(x[2],x[3])===category)&&x[4].includes(os.value));
  if(play&&category&&category!=='upcoming')items=items.filter(x=>x.slice(2).includes(category));
  if(sale)items=items.filter(x=>(!x.discount_expiration||x.discount_expiration*1000>Date.now())&&(!store.value||store.value==='Steam')&&x.discount_percent>=Number(discount.value)&&(!category||category==='games'||category==='free'&&x.final_price===0));
  if(sale&&store.value!=='Steam'&&discount.value==='0'&&['','apps','free','tools'].includes(category)){
   for(const p of programs.filter(x=>['OBS Studio','7-Zip','Blender','LibreOffice','Firefox','VLC media player','GIMP','Audacity','Inkscape','Krita','Thunderbird','Git'].includes(x[0])&&x[0].toLowerCase().includes(q.value.trim().toLowerCase()))){
    if(category==='tools'&&p[0]!=='7-Zip')continue;
    items.push({name:p[0],publisher:p[1],final_price:0});
   }
  }
  if(sale&&store.value!=='Steam'&&discount.value==='0'&&['','games','free'].includes(category)){for(const [name,publisher] of freeGames){if(name.toLowerCase().includes(q.value.trim().toLowerCase()))items.push({name,publisher,final_price:0,freeGame:true})}}
 if(sort.value==='az')items.sort((a,b)=>(sale?a.name:a[0]).localeCompare(sale?b.name:b[0]));
  count.textContent=loading?t('جارٍ التحديث…','Updating…'):failure?t('تعذر جلب العروض الحالية','Current deals unavailable'):items.length?t('عدد النتائج • ','Results • ')+items.length:t('لا توجد نتائج موثقة لهذه الخيارات','No verified matches');
  if(play)renderMods(category,items.length);
  if(sale&&items.length&&(failure||loading))count.textContent+=t(' · المجانيات متاحة من الناشر',' · Publisher freebies available');
  const separate=play&&!category&&!q.value.trim()&&sort.value!=='az';
  if(play){
   center.querySelector('.gameRow').hidden=!separate;grid.hidden=!separate;
   allTitle.textContent=category==='upcoming'?t('الإصدارات القادمة','Coming soon'):t('مكتبة الألعاب','Game library')
   if(layout.classList.contains('showMods'))return
  }
  for(const row of items){
   const card=el('article','','box product'),title=el('strong',sale?row.name:row[0]);title.dir='auto';
   if(row.publisher){
    card.append(el('b',t('مجاني','Free'),'badge'),title,el('small',row.freeGame?t('لعبة مجانية من الناشر · بدون خصم مؤقت','Free game from publisher · no temporary discount'):t('إصدار مجاني من الناشر','Free from the publisher')),link(t('احصل عليها مجاناً','Get it free'),'https://'+row.publisher,'cta free'));
   }else if(apps)card.append(title,el('small',t(row[2],row[3])),el('p',t(row[5],row[6])),link(t('تحميل','Download'),'https://'+row[1],'cta'));
   else{
    const id=sale?row.id:row[1],free=sale?!archived&&row.final_price===0:row.includes('free');
    if(sale){
     if(archived)card.append(el('small',t('سعر محفوظ · تحقق من المتجر','Cached · verify at store'),'warn'));
     card.append(title,el('small','Steam'));if(!archived)card.append(el('b','−'+row.discount_percent+'%','badge'),el('del',(row.original_price/100).toFixed(2)+' SAR'),el('strong',(row.final_price/100).toFixed(2)+' SAR'));
    }else {const tags=types.filter(x=>row.includes(x[1])).map(x=>x[0]);card.append(title,el('small',tags.join(' · '),'game-tags'))}
    card.append(link(free?t('احصل عليها مجاناً','Get it free'):sale?t('انتقل إلى العرض','View deal'):t('عرض اللعبة','View game'),steam(id),free?'cta free':'cta'));
   }
   const meta=play?releaseMetadata.get(row[1]):null;
   const upcoming=play&&category==='upcoming';
   if(upcoming){
    card.classList.add('sb-upcoming-game');
    const value=typeof meta?.release==='string'?meta.release.trim().slice(0,64):'';
    const pending=!value||/^(to be announced|coming soon|tba|tbd|قريبًا|قريبا|سيعلن.*|سيتم الإعلان.*)$/i.test(value);
    card.append(el('small',t('تاريخ الإصدار: ','Release date: ')+(pending?t('لم يُعلن بعد','Not announced yet'):value),'game-release'));
   }
   card.prepend(picture(apps||row.publisher?'apps':'games',sale?row.id:play?row[1]:null,apps?row[1]:row.publisher,title.textContent,play,meta?.capsule||row.header_image,upcoming));
   if(apps&&row[0]==='7-Zip')title.append(el('small',' · 26.06 Windows'));
   if(apps)title.after(el('small',[...row[4]].map(x=>({W:'Windows',M:'macOS',L:'Linux',A:'Android'})[x]).join(' · ')));
   if(sale&&row.listedAt&&row.listingEndsAt)card.append(el('small',t('إدراج سعودي فيا: ','Saudi Via listing: ')+stamp(row.listedAt)+' · '+t('ينتهي عرضه هنا: ','Listing ends: ')+stamp(row.listingEndsAt)));
    if(sale&&!archived&&row.discount_expiration)card.append(el('small',t('ينتهي ','Ends ')+new Date(row.discount_expiration*1000).toLocaleString(undefined,{timeZone:'Asia/Riyadh'})+' KSA'));
   if(play&&(!separate||!games.some(x=>x[1]===row[1])))allCards.append(card);else grid.append(card);
  }
 }
 draw();
 if(sale){
  const date=el('small');bar.after(date);
  async function update(){
   try{
    const data=await feed();
    archived=!!(data.archived||data.stale||!validAge(data,3600000));rows=offers(data);failure=false;
    if(Number.isFinite(Date.parse(data.fetchedAt)))date.textContent=(archived?t('تعذّر الاتصال • أسعار محفوظة من ','Offline • prices as of '):t('آخر تحديث من Steam • ','Steam updated • '))+new Date(data.fetchedAt).toLocaleString(t('ar-SA-u-ca-gregory','en-GB'),{timeZone:'Asia/Riyadh'});
   }catch{failure=true;rows=[];date.textContent=''}
   finally{loading=false;draw()}
  }
  update();every(update,60000);every(()=>{if(rows.some(x=>x.discount_expiration&&x.discount_expiration*1000<=Date.now()||x.listingEndsAt&&Date.parse(x.listingEndsAt)<=Date.now())){rows=offers({specials:{items:rows}});draw()}},1000);
 }
 if(expanded&&play)refresh();
}
let lastRoute;
function render(){
 const signature=location.pathname+location.search+location.hash+'|'+document.documentElement.lang;
 if(signature===lastRoute)return;
 lastRoute=signature;
 timers.splice(0).forEach(clearInterval);
 const params=new URLSearchParams(location.hash.slice(1));
 if(['apps','games'].includes(params.get('section'))&&params.has('classic')&&!params.has('tool')&&!params.has('page')){params.delete('classic');params.set('library','1');history.replaceState(null,'','#'+params)}
 if(params.get('section')==='guides'&&params.has('classic')&&!params.has('tool')&&!params.has('page')){params.delete('classic');params.set('view','practical');history.replaceState(null,'','#'+params)}
 const page=/^\/(?:ai|store)(?:\/|$)/.test(location.pathname)?'':byteRoute(params);
 document.body.classList.toggle('byte-active',!!page);
 root.replaceChildren();if(!page)return;
 root.dataset.page=page;root.dir=document.documentElement.dir;header(page);
 if(page==='home')home();
 else if(page==='discord')info(page);
 else{
  const sub={health:['مختبر العتاد والألعاب','Hardware & gaming lab'],performance:['قياس سرعة اتصالك الحقيقية','Measure your real connection speed'],apps:['برامج وأدوات من مواقع الناشرين الرسمية','Software from official publishers'],games:['اكتشف الألعاب والمودات وانتقل إلى مصادرها مباشرة','Discover games and mods at their source'],deals:['عروض ومتاجر رسمية بأسعار الريال السعودي','Official offers in Saudi riyals'],lab:['اختر القطع وتحقق من التوافق واحفظ تجميعتك','Choose parts, check compatibility and save'],support:['كيف نقدر نساعدك؟','How can we help?']};
  const heading=hero(t(...pages[page]),sub[page]?t(...sub[page]):'');
  heading.firstChild.prepend(icon(pages[page][2]));
  if(['games','deals'].includes(page)){
   const badges=el('div','','intro-badges');
   const items=page==='games'?
    [['ألعاب مختارة','Selected games','game'],['أقسام المودات','Mod categories','grid-menu'],['روابط المصادر','Source links','sbi-shield']]:
    [['مجانيات من الناشر','Publisher freebies','tag'],['أسعار بالريال','Prices in SAR','tag'],['روابط المتاجر','Store links','sbi-shield']];
   for(const [ar,en,id] of items){const item=el('span',t(ar,en));item.prepend(icon(id));badges.append(item)}
   heading.append(badges);
  }
  if(['apps','games','deals'].includes(page))catalog(page,params);
  if(['support','about'].includes(page))info(page);
  if(page==='lab'){const area=el('section','','layout workshop');root.append(area);workshop(area,{el,btn,link,select,input,t,params})}
  if(page==='guides'){const area=el('section');root.append(area);news(area)}
  if(page==='health'){const area=el('section','','narrow health-lab-wrap');root.append(area);if(!mobileOnlyNotice(area,{el,t})){const gamesPanel=buildHealthLab(area,{el,btn,t});const extra=el('div','','sb-health-extra');gamesPanel.append(extra);buildCompatibility(extra,{el,btn,t,link,readinessGrid:gamesPanel.querySelector('.hl-games-grid')})}}
  if(page==='performance'){const area=el('section','','narrow speed-lab-wrap');root.append(area);if(!mobileOnlyNotice(area,{el,t}))buildSpeedLab(area,{el,btn,t})}
 }
 if(['games','deals'].includes(page)){
  const credit=el('div','','asset-credit');
  if(page==='games'||page==='deals')credit.append(el('span',t('محتوى معجبين غير تجاري وغير معتمد من CD PROJEKT RED.','Unofficial non-commercial fan content, not endorsed by CD PROJEKT RED.')));
  root.append(credit);
 }
 const legal=document.querySelector('body>footer.sb-legal').cloneNode(true);
 if(document.documentElement.lang==='en')for(const a of legal.querySelectorAll('a'))a.textContent=a.dataset.copyEn;
 root.append(legal);
 window.scrollTo(0,0);
}
addEventListener('hashchange',render);
addEventListener('popstate',render);
addEventListener('byte-route',render);
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
render();

