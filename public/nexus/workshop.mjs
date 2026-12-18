import {art} from './artwork.mjs';
// Stable IDs are shared in URLs. Never deserialize user markup, links or prices.
export const slots=[
 ['المعالج','CPU',[['7600','Ryzen 5 7600','AM5'],['5600','Ryzen 5 5600','AM4']]],
 ['بطاقة الرسوم','GPU',[['4060','NVIDIA RTX 4060','8 GB',550],['rx7600','AMD RX 7600','8 GB',550]]],
 ['اللوحة الأم','Motherboard',[['b650','MSI PRO B650M-P','AM5','DDR5'],['b550','MSI PRO B550M-P GEN3','AM4','DDR4']]],
 ['الذاكرة','RAM',[['d5','32 GB','DDR5'],['d4','16 GB','DDR4']]],
 ['التخزين','Storage',[['ssd1','NVMe M.2','1 TB'],['ssd2','NVMe M.2','2 TB']]],
 ['مزود الطاقة','Power supply',[['450','ATX','450 W',450],['650','ATX','650 W',650]]],
 ['التبريد','Cooling',[['stock','AMD Wraith Stealth','Boxed CPU']]],
 ['الصندوق','Case',[['matx','Micro ATX','mATX'],['atx','ATX','ATX + mATX']]]
];
export const decode=value=>slots.map((row,i)=>row[2].find(x=>x[0]===String(value).split('.')[i])?.[0]||'');
const parts=value=>slots.map((row,i)=>row[2].find(x=>x[0]===value[i]));
const name=x=>x?x[1]+' · '+x[2]:'—';
export function issues(value){
 const [cpu,gpu,board,ram,,power]=parts(value),out=[];
 if(cpu&&board&&cpu[2]!==board[2])out.push(['المقبس مختلف. اختر لوحة '+cpu[2],'Use a '+cpu[2]+' motherboard']);
 if(board&&ram&&board[3]!==ram[2])out.push(['نوع الذاكرة غير مطابق. اختر '+board[3],'Select '+board[3]+' memory']);
 if(gpu&&power&&power[3]<gpu[3])out.push(['الطاقة أقل من التوصية. اختر 650 W','Below recommended power. Select 650 W']);
 if(cpu&&ram&&!board&&ram[2]!== (cpu[2]==='AM5'?'DDR5':'DDR4'))out.push(['اختر ذاكرة '+(cpu[2]==='AM5'?'DDR5':'DDR4'),'Select '+(cpu[2]==='AM5'?'DDR5':'DDR4')+' memory']);
 return out;
}

export function compatibility(value){
 const [cpu,gpu,board,ram,ssd,power,cooler,chassis]=parts(value);
 const checks=[];
 const add=(ok,ar,en)=>checks.push([ok?'good':'bad',ar,en]);
 if(cpu&&board)add(cpu[2]===board[2],'مقبس المعالج واللوحة · '+cpu[2]+' / '+board[2],'CPU and board · '+cpu[2]+' / '+board[2]);
 if(ram&&board)add(ram[2]===board[3],'الذاكرة واللوحة · '+ram[2]+' / '+board[3],'RAM and board · '+ram[2]+' / '+board[3]);
 if(board&&gpu)add(true,'واجهة البطاقة واللوحة · PCIe x16','GPU and board · PCIe x16');
 if(gpu&&power)add(power[3]>=gpu[3],'قدرة المزود مقابل التوصية · '+power[3]+' / '+gpu[3]+' W','PSU vs recommendation · '+power[3]+' / '+gpu[3]+' W');
 if(board&&chassis)add(true,'الصندوق يستوعب لوحة mATX','Case supports mATX board');
 if(cpu&&cooler)add(true,'مبرد Wraith Stealth لمعالج العلبة فقط · '+cpu[2],'Wraith Stealth for boxed CPU · '+cpu[2]);
 if(board&&ssd)add(true,'واجهة تخزين M.2 NVMe','M.2 NVMe interface');
 if(!parts(value).every(Boolean)||value.length!==8)checks.push(['warn','أكمل اختيارات القطع لفحص بقية العلاقات','Complete the build for more checks']);
 if(cpu&&ram&&!board&&ram[2]!== (cpu[2]==='AM5'?'DDR5':'DDR4'))checks.push(['bad','جيل الذاكرة لا يطابق منصة المعالج','Memory generation differs from the CPU platform']);
 if(gpu&&chassis)checks.push(['warn','يلزم قياس طول البطاقة وسماكتها وفراغ الصندوق','Check GPU length, thickness and clearance']);
 if(cooler&&chassis)checks.push(['warn','تحقق من ارتفاع المبرد وتدفق الهواء','Check cooler height and airflow']);
 if(power&&gpu)checks.push(['warn','طابق موصلات البطاقة مع كابلات المزود الفعلية','Verify GPU power connectors']);
 return checks;
}
export const measuredFPS=Object.freeze({'Fortnite':108,'Cyberpunk 2077':82,'A Plague Tale: Requiem':66,'Spider-Man Remastered':149,'Hogwarts Legacy':63,'Halo Infinite':93});
const references1440=Object.freeze({Fortnite:70});
export function referenceFPS(id,game,res){
 const table=res==='1080p'?measuredFPS:res==='1440p'?references1440:null;
 return id==='4060'&&table&&Object.hasOwn(table,game)?table[game]:null;
}
export function benchmark(el,link,t,game='Fortnite',res='1080p'){
 const fps=referenceFPS('4060',game,res);
 const card=el('article','','box reference');
 card.append(el('b',t('قياس مرجعي منشور · 2023','Published reference · 2023')),el('p',game+' · '+res+' · RTX 4060 · Ryzen 7 7800X3D · '+fps+' FPS'),el('small','Gigabyte X670E Aorus Master · 32 GB DDR5-6000 CL30'),el('small',t('متوسط منصة الاختبار فقط. قد تختلف الإعدادات والإصدارات والأداء.','Review average only. Settings, versions and performance vary.')),link('TechSpot ↗','https://www.techspot.com/review/2701-nvidia-geforce-rtx-4060/'));
 if(fps){const m=el('meter');m.max=Math.max(...Object.values(measuredFPS));m.value=fps;m.setAttribute('aria-label',game+' '+res+' · '+fps+' FPS');card.append(m)}
 return card;
}
export function listing(el,link,t){
 const card=el('article','','box reference');
 card.append(el('b',t('تجميعة جاهزة · إنفيني آرك','Infiniarc · Prebuilt')),el('p','Ryzen 5 7600 Tray · RTX 5060 8 GB · ASUS B650E MAX GAMING WIFI · 16 GB DDR5 · Patriot P410 1 TB · Seasonic 750 W'),el('small',t('السعر والتوفر عند المتجر','Check current price and stock at the retailer')),link(t('تحقق من السعر عند المتجر ↗','Check retailer ↗'),'https://www.infiniarc.com/ar/desktop/configure/infiniarc-geforce-rtx-5060-amd-ryzen-ddr5-gaming-desktop-pc-12628'));
 return card;
}
const key='sb.parts.v1';
export function workshop(root,{el,btn,link,select,input,t,params}){
 let build=decode(params.get('parts')||''),saved=[],editing=-1;
 try{const list=JSON.parse(localStorage.getItem(key));if(Array.isArray(list))saved=list.slice(0,50).map(decode).filter(v=>v.some(Boolean))}catch{}
 const menu=el('aside','','box rail'),main=el('section','','box'),side=el('aside','','box'),notice=el('output');
 root.append(menu,main,side);
 const labels=[['بناء تجميعة جديدة','Build a PC'],['التجميعات الجاهزة','Prebuilt PCs'],['مقارنة التجميعات','Compare builds'],['دليل اختيار القطع','Parts guide'],['اختبار الأداء (FPS)','FPS estimates'],['حفظ ومشاركة','Save and share']];
 const buttons=labels.map((pair,i)=>btn(t(...pair),()=>show(i)));
 menu.append(...buttons);
 const ready=btn(t('استعرض التجميعات الجاهزة','Explore ready builds'),()=>show(1),'readyBuild');
 ready.prepend(art('tile_lab','readyImage',true));menu.append(ready);
 const quotes=new Map();
 const active=()=>parts(build);
 const current=()=>build.join('.');
 function persist(next){
  try{localStorage.setItem(key,JSON.stringify(next.map(x=>x.join('.'))));saved=next;return true}
  catch{notice.textContent=t('تعذر الحفظ في هذا المتصفح','Browser storage unavailable');return false}
 }
 function save(){
  if(!build.some(Boolean)){notice.textContent=t('اختر قطعة أولاً','Select a part first');return}
  if(saved.some((v,i)=>v.join('.')===current()&&i!==editing)){notice.textContent=t('التجميعة محفوظة مسبقًا','Already saved');return}
  const list=saved.slice(),i=editing<0?list.length:editing;
  if(i>=50){notice.textContent=t('القائمة ممتلئة','List full');return}
  list[i]=build.slice();
  if(persist(list)){editing=i;show(5)}
 }
 async function share(v){
  if(!v.some(Boolean)){notice.textContent=t('اختر قطعة أولاً','Select a part first');return}
  const url=location.origin+'/#section=lab&parts='+v.join('.');
  try{await navigator.clipboard.writeText(url);notice.textContent=t('نُسخ رابط التجميعة','Build link copied')}
  catch{const field=input('URL');field.value=url;field.readOnly=true;notice.replaceChildren(field);field.select()}
 }
 const photos=new Map([['7600','Ryzen 5 7600'],['ssd1','PNY XLR8 CS3030 1 TB'],['ssd2','Kingston NV2 2 TB'],['atx','be quiet! ATX']]);
 const added=new Map([["matx","Micro ATX"],["450","ATX 450W"],["d4","Samsung DDR4 16 GB"],["5600","Ryzen 5 5600"],["d5","Corsair Vengeance RGB DDR5"],["650","Cooler Master 650W"]]);
 function illustrate(target,id){
  if(!photos.has(id)&&!added.has(id))return;
  const img=el('img','','part-photo');
  img.alt=img.title=t('صورة مرجعية • ','Reference photo • ')+(added.get(id)||photos.get(id));
  img.src='/nexus/visual24/'+(added.has(id)?'r243/':'r242/')+id+'.webp';target.prepend(img);
 }
 function pick(i){
  const [ar,en,options]=slots[i],d=el('dialog'),q=input(t('بحث في القطع','Find a part')),list=el('div','','rail');
  const filter=select([[t('الكل','All'),''],...Array.from(new Set(options.map(x=>i===1?x[1].split(' ')[0]:x[2]))).map(x=>[x,x])],t(ar,en));
  function draw(){
   list.replaceChildren();
   for(const x of options)if(name(x).includes(filter.value)&&name(x).toLowerCase().includes(q.value.toLowerCase())){const choice=btn(name(x),()=>{build[i]=x[0];d.close();show(0)});illustrate(choice,x[0]);list.append(choice)}
   if(!list.childElementCount)list.append(t('لا توجد نتائج','No results'));
  }
  q.oninput=filter.onchange=draw;
  d.append(el('h2',t(ar,en)),q,filter,list,btn(t('إزالة القطعة','Remove part'),()=>{build[i]='';d.close();show(0)}),btn(t('إغلاق','Close'),()=>d.close()));
  root.append(d);d.onclose=()=>d.remove();draw();d.showModal();
 }
 function show(tab){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===tab));
  main.replaceChildren(el('h2',t(...labels[tab])));side.replaceChildren();notice.replaceChildren();
  const selected=active(),errors=issues(build);
  side.append(el('h3',t('ملخص التجميعة','Build overview')),el('b',selected.filter(Boolean).length+' / 8'));
  const checks=compatibility(build);
  const summary=el('div','','check-badges');
  for(const [state,ar,en] of [['good','مطابق','Passed'],['bad','تعارض','Conflicts'],['warn','تحقق','To verify']]){
   const count=checks.filter(row=>row[0]===state).length;
   if(count)summary.append(el('span',count+' '+t(ar,en),'total-'+state));
  }
  side.append(summary);
  const prices=el('details','','price-inputs'),amount=el('output')
  prices.append(el('summary',t('حساب عروض الأسعار بالريال','Calculate quoted prices in SAR')))
  const rows=selected.filter(Boolean)
  function total(){
   const known=rows.filter(x=>quotes.has(name(x)))
   const sum=known.reduce((v,x)=>v+quotes.get(name(x)),0)
   amount.textContent=known.length===8?t('إجمالي أسعارك ','Your total '):t('مجموع جزئي ','Subtotal ')
   amount.textContent+=(sum/100).toFixed(2)+' SAR · '+known.length+'/8'
  }
  for(const part of rows){
   const label=el('label',name(part)),field=el('input')
   field.type='number';field.step='0.01';field.min='0';field.max='999999';field.placeholder='SAR'
   if(quotes.has(name(part)))field.value=(quotes.get(name(part))/100).toFixed(2)
   field.oninput=()=>{if(field.value&&field.validity.valid)quotes.set(name(part),Math.round(field.valueAsNumber*100));else quotes.delete(name(part));total()}
   label.append(field);prices.append(label)
  }
  total();prices.append(amount,el('small',t('أدخل أسعار المتاجر بنفسك. الحساب مؤقت ولا يُشارك.','Enter store quotes. Temporary and never shared.')));side.append(prices);
  for(const [state,a,b] of checks)side.append(el('p',({good:'✓ ',bad:'× ',warn:'! '})[state]+t(a,b),state));
  for(const [a,b] of errors)side.append(el('small',t(a,b),'bad'));
  if(selected[0]){
   const boxed=build[0]==='7600';
   side.append(el('small',name(selected[0])+' · 6C / 12T · 65 W · '+(boxed?'DDR5':'DDR4')),
    link(boxed?t('تحقق من سعر العلبة ↗','Check boxed price ↗'):t('السعر عند الطلب ↗','Request quote ↗'),'https://shop.fyntralink.com/products/amd-'+(boxed?'100100001015':'100100000927')+'box'),
    el('small',t('فينترالينك · مراجعة 13 ديسمبر 2026 لصفحة مفهرسة. تحقق من السعر والتوفر قبل الشراء.','Fyntralink · indexed page reviewed 13 Dec 2026. Verify price and stock.')));
  }
  if(selected[1])side.append(link(name(selected[1])+' ↗',build[1]==='4060'?'https://www.nvidia.com/en-us/geforce/graphics-cards/40-series/rtx-4060-4060ti/':'https://www.amd.com/en/products/graphics/desktops/radeon/7000-series/amd-radeon-rx-7600.html'));
  if(selected[2])side.append(link('MSI · '+selected[2][1]+' ↗','https://www.msi.com/Motherboard/'+(build[2]==='b650'?'PRO-B650M-P':'PRO-B550M-P-GEN3')+'/Specification'));
  if(selected.some(x=>x&&(photos.has(x[0])||added.has(x[0]))))side.append(el('small',t('صور الفئة أمثلة بالمواصفات المحددة، وليست عروض متجر.','Category photos are examples, not store listings.')));
  side.append(el('p',t('يلزم التحقق من الأبعاد والموصلات وإصدار BIOS','Check clearances, connectors and BIOS version'),'warn'),el('p',t('إجمالي السعر وأداء التجميعة غير مؤكدين','Total price and build performance unverified')),btn(t(editing<0?'أضفها إلى قائمتي':'حفظ التعديل',editing<0?'Save build':'Update build'),save,'cta'),btn(t('مشاركة','Share'),()=>share(build)),notice);
  const choices=[[t('الحالية','Current'),'-1'],...saved.map((v,i)=>['#'+(i+1)+' '+name(parts(v)[0]),String(i)])];
  const read=s=>parts(saved[s.value]||build);
  if(tab===0){
   const grid=el('div','','pairs');
   slots.forEach(([a,b],i)=>{const tile=btn('',()=>pick(i));tile.classList.toggle('picked',!!selected[i]);tile.append(el('small',t(a,b)),el('strong',selected[i]?name(selected[i]):t('اختيار +','Select +')));if(selected[i])illustrate(tile,build[i]);
    grid.append(tile)});
   const illustration=el('figure','','computer');
   illustration.append(art('pc-builds','tower'),el('figcaption',t('صورة توضيحية • لا تمثّل القطع المختارة','Illustration only · Check your selected parts')));
   grid.classList.add('parts-grid');grid.append(illustration);
   main.append(grid,btn(t('فحص التجميعة بالكامل','Review build'),()=>{
    const missing=slots.filter((_,i)=>!selected[i]).map(x=>t(...x));
    notice.textContent=(missing.length?t('القطع الناقصة • ','Missing • ')+missing.join('، '):t('اكتملت الاختيارات','All slots selected'))+' · '+t('تعارضات معروفة','Known conflicts')+' '+errors.length;
   }),link(t('مراجع ومقارنة القطع','Hardware references'),'/#section=lab&tool=sb-compare'));
   if(build[1]==='4060')main.append(benchmark(el,link,t));
  }else if(tab===1){
   main.append(listing(el,link,t),el('h3',t('نماذج للتعديل دون أسعار','Editable configurations without prices')));
   for(const code of ['7600.4060.b650.d5.ssd1.650.stock.matx','5600.rx7600.b550.d4.ssd2.650.stock.atx']){
    const config=decode(code);
    main.append(btn(parts(config).slice(0,4).map(x=>x[1]).join(' · '),()=>{build=config;editing=-1;show(0)}));
   }
  }
  else if(tab===2){
   const a=select(choices,'A'),b=select(choices,'B'),table=el('div');
   if(saved.length)b.selectedIndex=1;
   function refresh(){
    table.replaceChildren();
    slots.forEach(([ar,en],i)=>{const row=el('div','','compare');row.append(el('small',t(ar,en)),el('span',name(read(a)[i])),el('span',name(read(b)[i])));table.append(row)});
    table.append(t('تعارضات معروفة','Known conflicts')+' · '+[a,b].map(x=>issues(saved[x.value]||build).length).join(' / '));
   }
   a.onchange=b.onchange=refresh;main.append(a,b,table);refresh();
  }else if(tab===3){
   const budget=input(t('الميزانية بالريال','Budget SAR')),usage=select([[t('الألعاب','Gaming'),'play'],[t('الإنتاجية','Productivity'),'work']],'Usage'),res=select(['1080p','1440p','4K'].map(x=>[x,x]),'Resolution'),answer=el('p');
   budget.type='number';budget.min=1;
   main.append(budget,usage,res,btn(t('التوصية','Suggest'),()=>{
    if(!budget.value||!budget.checkValidity()){answer.textContent=t('أدخل ميزانية موجبة','Enter a positive budget');return}
    const work=usage.value==='work';
    answer.textContent=budget.value+' SAR · '+res.value+' · '+(work?t('ابدأ بالذاكرة والمعالج لتعدد المهام.','Prioritize memory and CPU for multitasking.'):res.value==='1080p'?t('وازن بين المعالج وبطاقة الرسوم.','Balance the CPU and GPU.'):t('أعط الأولوية لاختبارات البطاقة على هذه الدقة.','Prioritize GPU tests at this resolution.'))+t(' لا يمكن تأكيد ملاءمة السعر.',' Budget fit unverified.');
    answer.append(btn(t('ابدأ بمنصة AM5 وذاكرة DDR5','Start with AM5 and DDR5'),()=>{build=decode('7600..b650.d5');editing=-1;show(0)}));
   }),answer);
  }else if(tab===4){
   const choice=select(choices,'Build'),game=select([...Object.keys(measuredFPS),'Elden Ring','Forza Horizon 5'].map(x=>[x,x]),'Game'),res=select(['1080p','1440p','4K'].map(x=>[x,x]),'Resolution'),out=el('div');
   function update(){
    if(referenceFPS(read(choice)[1]?.[0],game.value,res.value)){out.replaceChildren(benchmark(el,link,t,game.value,res.value));return}
    out.textContent=[name(read(choice)[1]),game.value,res.value,t('لا توجد قياسات موثقة لهذه الخيارات','No verified benchmark for this selection')].join(' · ')}
   choice.onchange=game.onchange=res.onchange=update;main.append(choice,game,res,out);update();
  }else{
   main.append(btn(t('تجميعة جديدة','New build'),()=>{build=decode('');editing=-1;show(0)}));
   saved.forEach((v,i)=>{
    const row=el('article','','box');
    row.append(el('b','#'+(i+1)+' '+parts(v).filter(Boolean).map(name).join(' / ')),btn(t('تعديل','Edit'),()=>{editing=i;build=v.slice();show(0)}),btn(t('مشاركة','Share'),()=>share(v)),btn(t('حذف','Delete'),()=>{if(confirm(t('حذف التجميعة؟','Delete build?'))&&persist(saved.filter((_,j)=>i!==j))){editing=editing===i?-1:editing>i?editing-1:editing;show(5)}}));
    main.append(row);
   });
  }
 }
 show(0);
}
