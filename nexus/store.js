const params=new URLSearchParams(location.search);
const english=params.get('lang')==='en';
const t=(ar,en)=>english?en:ar;
const $=id=>document.getElementById(id);
document.documentElement.lang=t('ar','en');
document.documentElement.dir=t('rtl','ltr');
document.title=t('متجر سعودي بايت الذكي','Saudi Byte Smart Store');
if(english)for(const element of document.querySelectorAll('[data-en]'))element.textContent=element.dataset.en;

const categories=[
 ['builds','تجميعات الكمبيوتر','PC builds','chip'],
 ['graphics','كروت الشاشة','Graphics cards','chip'],
 ['processors','المعالجات','Processors','chip'],
 ['motherboards','اللوحات الأم','Motherboards','chip'],
 ['storage','الذواكر والتخزين','Memory and storage','drive'],
 ['computers','أجهزة الكمبيوتر واللابتوب','Computers and laptops','screen'],
 ['monitors','الشاشات','Monitors','screen'],
 ['consoles','أجهزة الألعاب','Consoles','game'],
 ['accessories','ملحقات الألعاب','Gaming accessories','game'],
 ['software','البرامج والتراخيص','Software and licenses','file'],
 ['games','ألعاب الكمبيوتر','PC games','game']
];
const highlights=[
 ['today','عروض اليوم','Today’s offers','tag'],
 ['discounts','أفضل الخصومات','Top discounts','tag'],
 ['featured','المنتجات المميزة','Featured products','star'],
 ['recommended','المنتجات التقنية الموصى بها','Recommended tech','star']
];
const icons={
 chip:'M7 7h10v10H7zM9 3v4m6-4v4M9 17v4m6-4v4M3 9h4m-4 6h4m10-6h4m-4 6h4',
 drive:'M3 7h18v10H3zM6 13h1m3 0h1',
 screen:'M3 4h18v13H3zM8 21h8m-4-4v4',
 game:'M7 7h10c3 0 5 5 4 8s-4 1-6-1H9c-2 2-5 4-6 1s1-8 4-8zm1 2v4m-2-2h4m6-1h1m1 2h1',
 file:'M6 3h8l4 4v14H6zM9 11h6m-6 4h6',
 tag:'M3 3h8l10 10-8 8L3 11zM7 7h1',
 star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z',
 cart:'M2 4h3l3 11h10l3-8H6m3 13h1m7 0h1',
 compare:'M4 20h16M6 17V8m6 9V4m6 13v-6',
 save:'M6 3h12v18l-6-4-6 4z',
 bell:'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zm5 3h4',
 external:'M13 4h7v7m0-7-9 9m6 0v7H4V7h7',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
};
function icon(name){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','store-ico');svg.setAttribute('aria-hidden','true');
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',icons[name]);svg.append(path);return svg;
}
function node(tag,text,cls){
 const element=document.createElement(tag);if(text!=null)element.textContent=text;if(cls)element.className=cls;return element;
}
function control(symbol,label,action,pressed){
 const b=node('button');b.type='button';b.append(icon(symbol),node('span',label));b.addEventListener('click',action);
 if(pressed!==undefined)b.setAttribute('aria-pressed',String(pressed));
 return b;
}
function readSet(key){
 try{const data=JSON.parse(localStorage.getItem(key));return new Set(Array.isArray(data)?data.filter(x=>typeof x==='string').slice(0,150):[]);}catch{return new Set()}
}
function toggle(set,id,key){
 if(set.has(id))set.delete(id);else if(set.size<150)set.add(id);
 if(key)try{localStorage.setItem(key,JSON.stringify([...set]));}catch{}
}
const savedKey='sb-smart-store-saved-v1',followKey='sb-smart-store-follow-v1';
const saved=readSet(savedKey),followed=readSet(followKey),compared=new Set();
let products=[],validSources=0,loading=true,view='all';
const initial=params.get('product');
const focusId=/^(?:steam-\d{1,10}|[a-z0-9-]{1,50})$/.test(initial||'')?initial:'';
let focusPending=Boolean(focusId);
const locale=t('ar-SA-u-ca-gregory','en-SA');
const money=new Intl.NumberFormat(locale,{style:'currency',currency:'SAR'});
const time=new Intl.DateTimeFormat(locale,{timeZone:'Asia/Riyadh',dateStyle:'medium',timeStyle:'short'});
const trustedStores=['store.steampowered.com','www.jarir.com','www.extra.com','www.amazon.sa','www.noon.com'];
function approvedURL(value,hosts){
 try{
  const u=new URL(value);
  return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&hosts(u.hostname)?u:null;
 }catch{return null}
}
function card(item,{compare=false}={}){
 const container=node('article',null,'store-card');container.id=(compare?'compare-':'product-')+item.id;
 const media=node('div',null,'store-art'),fallback=icon(item.type==='digital'?'game':'chip');
 media.append(fallback);
 const src=approvedURL(item.image,host=>/(^|\.)(steamstatic\.com|steampowered\.com|jarir\.com|extra\.com)$/.test(host));
 if(src){
  const image=node('img');image.alt='';image.loading='lazy';image.referrerPolicy='no-referrer';
  image.addEventListener('error',()=>image.replaceWith(fallback),{once:true});image.src=src.href;media.replaceChildren(image);
 }
 const prices=node('div',null,'store-prices');
 prices.append(node('strong',Number.isFinite(item.price)?money.format(item.price):t('السعر لدى المتجر','Price at retailer')));
 if(Number.isFinite(item.previous))prices.append(node('del',money.format(item.previous)));
 if(item.discount>0)prices.append(node('span','−'+item.discount+'%','store-discount'));
 const details=node('div',null,'store-card-actions');
 const direct=approvedURL(item.url,host=>trustedStores.includes(host));
 const affiliate=item.affiliateApproved===true&&direct?approvedURL(item.affiliateUrl,host=>host===direct.hostname):null;
 if(direct){
  const out=node('a',null,'store-button');
  out.href=(affiliate||direct).href;out.target='_blank';out.rel=affiliate?'noopener noreferrer sponsored':'noopener noreferrer';
  out.append(icon('cart'),node('span',t('انتقل إلى المتجر','Go to retailer')),icon('external'));details.append(out);
 }
 if(!compare){
  details.append(control('save',t('حفظ','Save'),event=>{toggle(saved,item.id,savedKey);event.currentTarget.setAttribute('aria-pressed',String(saved.has(item.id)));if(view==='saved')drawProducts();},saved.has(item.id)));
  details.append(control('bell',t('متابعة العرض','Track offer'),event=>{toggle(followed,item.id,followKey);event.currentTarget.setAttribute('aria-pressed',String(followed.has(item.id)));if(view==='followed')drawProducts();},followed.has(item.id)));
  details.append(control('compare',t('مقارنة','Compare'),event=>{
   if(compared.size>=4&&!compared.has(item.id))return;
   toggle(compared,item.id);event.currentTarget.setAttribute('aria-pressed',String(compared.has(item.id)));drawCompare();
  },compared.has(item.id)));
 }
 const updated=Number.isFinite(Date.parse(item.checkedAt))?t('آخر جلب للسعر: ','Price fetched: ')+time.format(new Date(item.checkedAt)):t('السعر غير متحقق في هذه المعاينة','Price unverified in this preview');
 container.append(media,node('h3',item.title),node('span',item.retailer,'store-meta'),prices,node('p',updated,'store-note'));
 if(affiliate)container.append(node('p',t('رابط عمولة. قد يحصل سعودي بايت على عمولة من المتجر.','Affiliate link. Saudi Byte may earn a commission from the retailer.'),'store-note'));
 container.append(details);return container;
}
const sectionTabs=[['all','الكل','All','grid'],...highlights,...categories];
function switchView(next){
 view=next;
 $('store-category').value=categories.some(([key])=>key===next)?next:'';
 drawNavigation();drawProducts();
}
function drawNavigation(){
 $('store-sections').replaceChildren(...sectionTabs.map(([key,ar,en,symbol])=>control(symbol,t(ar,en),()=>switchView(key),view===key)));
 $('store-actions').replaceChildren(
  control('save',t('المنتجات المحفوظة','Saved products'),()=>switchView(view==='saved'?'all':'saved'),view==='saved'),
  control('bell',t('العروض المتابَعة','Tracked offers'),()=>switchView(view==='followed'?'all':'followed'),view==='followed')
 );
}
function drawCompare(){
 const rows=products.filter(item=>compared.has(item.id));
 $('store-compare').hidden=!rows.length;
 const first=rows[0];
 const sameModel=rows.length>1&&rows.every(row=>first.gtin&&row.gtin?first.gtin===row.gtin:first.mpn&&first.mpn===row.mpn);
 $('compare-note').textContent=sameModel?t('طابق المصدر معرّف المنتج في العروض المحددة.','Source product identifiers match.'):
  t('قارن الأسعار المعروضة وتحقق من تطابق الطراز والسعة لدى المتاجر.','Compare the listed prices and check the model and capacity at each retailer.');
 $('compare-products').replaceChildren(...rows.map(item=>card(item,{compare:true})));
}
function filtered(){
 const query=$('store-search').value.trim().toLocaleLowerCase();
 const retailer=$('store-retailer').value, type=$('store-type').value,category=$('store-category').value;
 const min=$('store-min').valueAsNumber,max=$('store-max').valueAsNumber;
 const sameSaudiDay=value=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh'}).format(new Date(value))===
  new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh'}).format(new Date());
 const special={
  today:item=>item.discount>0&&Number.isFinite(Date.parse(item.checkedAt))&&sameSaudiDay(item.checkedAt),
  discounts:item=>item.discount>0,featured:item=>item.featured,
  recommended:item=>item.recommended,saved:item=>saved.has(item.id),followed:item=>followed.has(item.id)
 }[view];
 const rows=products.filter(item=>(!special||special(item))&&(!query||(item.title+' '+item.retailer).toLocaleLowerCase().includes(query))&&
  (!retailer||retailer===item.retailer)&&(!type||type===item.type)&&(!category||category===item.category)&&
  (!Number.isFinite(min)||Number.isFinite(item.price)&&item.price>=min)&&(!Number.isFinite(max)||Number.isFinite(item.price)&&item.price<=max));
 return view==='discounts'?rows.sort((a,b)=>b.discount-a.discount):rows;
}
function drawProducts(){
 const rows=filtered(),root=$('store-products');
 root.replaceChildren(...rows.map(item=>card(item)));
 if(!rows.length){
  const empty=node('p',loading?t('جارٍ جلب الكتالوج…','Loading catalogue…'):t('لا توجد منتجات مطابقة أو عروض متحققة في هذا القسم.','No matching products or verified deals in this section.'),'store-empty');
  if(view==='builds'&&!loading){
   const builder=node('a',t('افتح أداة تجميعات الكمبيوتر','Open PC builder'),'store-button');
   builder.href='/#section=lab&tool=sb-builder';empty.append(node('br'),builder);
  }
  root.append(empty);
 }
 $('store-status').textContent=loading?t('جارٍ الاتصال بالمصادر…','Connecting to sources…'):
  (rows.length.toLocaleString(locale)+' '+t('منتج','products')+(validSources<2?' · '+t('تعذّر جلب أحد المصادر','One source is unavailable'):''));
 if(focusPending){
  const target=document.getElementById('product-'+focusId);
  if(target){focusPending=false;target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start'});}
 }
}
const options=(id,list)=>$(id).replaceChildren(...list.map(([key,ar,en])=>{const option=node('option',t(ar,en));option.value=key;return option}));
const all=['','الكل','All'];
options('store-category',[all,...categories]);
options('store-type',[all,['hardware','قطعة أو جهاز','Hardware'],['digital','منتج رقمي','Digital product']]);
options('store-retailer',[all]);
$('store-search').placeholder=t('اسم المنتج أو المتجر','Product or retailer');
for(const id of ['store-search','store-min','store-max','store-retailer','store-type'])$(id).addEventListener('input',drawProducts);
$('store-category').addEventListener('change',()=>switchView($('store-category').value||'all'));
async function load(){
 async function source(path){
  const res=await fetch(path,{signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error('source');return res.json();
 }
 const results=await Promise.allSettled([
  source('/api/sb-smart-store'),
  source('/api/sb-steam-catalog?path=%2Fapi%2Ffeaturedcategories%2F&l='+t('arabic','english'))
 ]);
 validSources=results.filter(x=>x.status==='fulfilled').length;
 const hardware=results[0].value?.items||[];
 const feed=results[1].value;
 const steam=[];
 for(const [items,featured] of [[feed?.specials?.items||[],true],[feed?.new_releases?.items||[],false]]){
  for(const x of items){
   const id=Number(x.id);
   if(!Number.isSafeInteger(id)||id<1||typeof x.name!=='string'||x.currency!=='SAR'||!Number.isSafeInteger(x.final_price)||x.final_price<0)continue;
   const discount=Number.isInteger(x.discount_percent)&&x.discount_percent>0&&x.discount_percent<=100?x.discount_percent:0;
   steam.push({id:'steam-'+id,title:x.name,retailer:'Steam',category:'games',type:'digital',featured,discount,
    url:'https://store.steampowered.com/app/'+id+'/',image:x.large_capsule_image||x.small_capsule_image,
    price:x.final_price/100,previous:discount&&Number.isSafeInteger(x.original_price)&&x.original_price>x.final_price?x.original_price/100:undefined,
    checkedAt:feed.fetchedAt});
  }
 }
 const unique=new Map();
 for(const item of [...hardware,...steam])if(!unique.has(item.id))unique.set(item.id,item);
 products=[...unique.values()];
 options('store-retailer',[all,...[...new Set(products.map(x=>x.retailer))].sort().map(name=>[name,name,name])]);
 loading=false;drawProducts();
}
drawNavigation();drawProducts();load();
