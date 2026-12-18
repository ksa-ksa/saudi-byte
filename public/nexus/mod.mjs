import {valid,listing,supplement,pageChecks,modArt,artwork} from './radar-model.mjs';
const q=new URLSearchParams(location.search),a=document.querySelector('article'),b=document.querySelector('button');
let en=q.get('lang')==='en',x;
const t=(ar,eng)=>en?eng:ar;
function add(tag,text,parent=a){const e=document.createElement(tag);e.textContent=text;e.dir='auto';parent.append(e);return e}
function draw(){
 document.documentElement.lang=en?'en':'ar';document.documentElement.dir=en?'ltr':'rtl';b.textContent=en?'العربية':'English';
 a.textContent='';
 if(!valid(x))return add('p',t('تعذر عرض المود','Mod unavailable'));
 document.title=x.name+' • SAUDI BYTE';
 add('strong',x.game+' / '+x.source);add('h1',x.name);
 const icon=artwork(x)||modArt[x.id]?.[1];if(icon&&!x.archived){const im=add('img','');im.referrerPolicy='no-referrer';im.alt=x.name;im.width=180;im.src=icon;im.onerror=()=>im.hidden=true}
 add('p',t(x.ar,x.en));
 if(!x.archived&&x.state==='active'){const u=add('a',t('صفحة الناشر ↗','Publisher page ↗'));u.href=x.url;u.target='_blank';u.rel='noopener noreferrer'}
 const dl=add('dl',''),field=(ar,eng,val)=>{add('dt',t(ar,eng),dl);add('dd',val==null||val===''?t('غير متاح','Unavailable'):val,dl)};
 field('الحالة','Status',t(({active:'نشط',archived:'مؤرشف',pending:'يحتاج تحقق',removed:'محذوف'})[x.state],x.state));
 field('الناشر','Publisher',x.publisher);field('الإصدار','Version',x.version);field('تاريخ الإصدار','Published',x.released?.slice(0,10));field('آخر تحديث','Updated',x.updated.slice(0,10));
 field('التحميلات','Downloads',x.downloads);field('النمو في الساعة','Downloads per hour',x.rate);
 field('مؤشر التفاعل','Engagement',x.likes==null?null:x.likes+' · '+({Modrinth:t('متابعات','Followers'),Thunderstore:t('نقاط','Rating score'),Nexus:t('تأييدات','Endorsements')}[x.source]||x.source));
 field('وقت القراءة','Sample time',new Date(x.metricsAt||x.checked).toLocaleString(en?'en-GB':'ar-SA-u-ca-gregory'));
 field('التوافق','Compatibility',x.requires);add('h2',t('طريقة التركيب','Installation'));add('p',t(x.installAr,x.installEn));
}
b.onclick=()=>{en=!en;draw()};
const id=q.get('id')||'';
Promise.all([fetch('/mods.json',{credentials:'omit',redirect:'error',cache:'no-store'}).then(r=>r.json()),pageChecks()]).then(([data,proof])=>{
 const core=[...data.items,...data.extra||[],...data.pending||[],...data.archive||[]];
 x=listing([...core,...supplement(proof,core)].find(item=>item.id===id),proof);
}).catch(()=>{}).finally(draw);
