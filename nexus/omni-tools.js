import {productURL,readProduct,sameProduct,retailPageLimit} from '../lib/nexus-retail-product.cjs';

export function inspectLink(raw) {
  const link=new URL(raw);
  if(!['https:','http:'].includes(link.protocol))throw Error('protocol');
  const flags=[];
  if(link.protocol==='http:')flags.push('الاتصال غير مشفّر.');
  if(link.username||link.password)flags.push('العنوان يحتوي حقول اسم مستخدم أو كلمة مرور قد تخفي اسم المضيف الحقيقي.');
  if(link.hostname.split('.').some(label=>label.startsWith('xn--')))flags.push('اسم المضيف دولي أو يحتوي ترميزًا قد يشبه اسم موقع آخر.');
  if(/^\[|^\d+\.\d+\.\d+\.\d+$/.test(link.hostname))flags.push('العنوان يستخدم عنوان IP مباشرة.');
  if(link.port)flags.push('العنوان يستخدم منفذًا غير افتراضي.');
  return {host:link.hostname,flags};
}
export function compareUpgrade({before,after,socket,board,budget,price}){
  if(![before,after,budget,price].every(Number.isFinite)||before<=0||after<0||price<0||budget<0)throw Error('numbers');
  return {difference:Math.round((after-before)/before*1000)/10,
    socketMatches:socket.trim().toUpperCase()===board.trim().toUpperCase(),
    balance:Math.round((budget-price)*100)/100};
}
const workspaceKey='nexus-omni-workspace-v1';
const kinds={note:'ملاحظة',task:'مهمة',routine:'روتين',project:'مشروع'};
const safeDate=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)?value:'';
function cleanRecords(list){
  if(!Array.isArray(list))return [];
  const allowed=list.slice(0,50).filter(record=>record&&typeof record.id==='string'&&record.id.length<=100&&Object.hasOwn(kinds,record.kind)&&typeof record.title==='string'&&record.title.trim())
    .map(record=>({id:record.id,kind:record.kind,title:record.title.slice(0,100),detail:typeof record.detail==='string'?record.detail.slice(0,1600):'',
      date:safeDate(record.date),completed:record.completed===true}));
  return [...new Map(allowed.map(record=>[record.id,record])).values()];
}
const asICS=value=>String(value).replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[;,]/g,'\\$&');
export function calendar(rows,now=new Date()) {
  const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  const entries=rows.filter(row=>safeDate(row.date)).flatMap((row,index)=>[
     'BEGIN:VEVENT','UID:'+stamp+'-'+index+'@nexus.local','DTSTAMP:'+stamp,
     'DTSTART;VALUE=DATE:'+row.date.replaceAll('-',''),'SUMMARY:'+asICS(row.title),
     'DESCRIPTION:'+asICS(row.detail||''),'END:VEVENT'
  ]);
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Saudi Byte//Nexus Omni//AR',...entries,'END:VCALENDAR',''].join('\r\n');
}
export function attachOmniTools({get,node,download,request,start,external}){
  const entries=get('workspace-items'), status=get('workspace-status');
  const say=(ar,en)=>document.documentElement.lang==='en'?en:ar;
  let records=[], snapshots=[], forward=[], editing=null;
  try{
    const saved=JSON.parse(localStorage.getItem(workspaceKey)||'{}');
    records=cleanRecords(saved.records);
    snapshots=Array.isArray(saved.snapshots)?saved.snapshots.slice(-8).map(cleanRecords):[];
    forward=Array.isArray(saved.forward)?saved.forward.slice(-8).map(cleanRecords):[];
  }catch{}
  function persist(){
    try{localStorage.setItem(workspaceKey,JSON.stringify({records,snapshots,forward}));return true;}
    catch{status.textContent='تعذّر حفظ التعديلات في المتصفح. صدّر نسخة إذا أردت الاحتفاظ بها.';return false;}
  }
  function checkpoint(){snapshots=[...snapshots,records.map(x=>({...x}))].slice(-8);forward=[];}
  function paint(){
    entries.replaceChildren();
    for(const record of records){
      const row=node('li');
      row.append(node('strong',kinds[record.kind]+' · '+record.title+(record.completed?' ✓':'')));
      if(record.date)row.append(node('p',record.date));
      if(record.detail)row.append(node('p',record.detail));
      const edit=node('button',say('تعديل','Edit')),del=node('button',say('حذف','Delete'));
      edit.onclick=()=>{
        editing=record.id;
        get('workspace-kind').value=record.kind;
        get('workspace-title').value=record.title;
        get('workspace-detail').value=record.detail;
        get('workspace-date').value=record.date;
        get('workspace-title').focus();
      };
      del.onclick=()=>{
        if(!confirm(say('حذف هذا العنصر المحلي؟','Delete this local item?')))return;
        checkpoint();records=records.filter(item=>item.id!==record.id);persist();paint();
      };
      row.append(edit,del);
      if(record.kind==='task'){
        const toggle=node('button',record.completed?say('أعد فتح المهمة','Reopen task'):say('أنهِ المهمة','Complete task'));
        toggle.onclick=()=>{checkpoint();record.completed=!record.completed;persist();paint();};
        row.append(toggle);
      }
      entries.append(row);
    }
    get('workspace-undo').disabled=!snapshots.length;
    get('workspace-redo').disabled=!forward.length;
  }
  get('workspace-reset').onclick=()=>{editing=null;get('workspace-form').reset();get('workspace-title').focus();};
  get('workspace-form').onsubmit=event=>{
    event.preventDefault();
    const title=get('workspace-title').value.trim().slice(0,100);
    if(!title||(!editing&&records.length>=50)){status.textContent='أدخل عنوانًا واضحًا. يمكن حفظ حتى 50 عنصرًا.';return;}
    const existing=records.find(row=>row.id===editing);
    const record={id:existing?.id||crypto.randomUUID(),kind:get('workspace-kind').value,title,
      detail:get('workspace-detail').value.trim().slice(0,1600),date:safeDate(get('workspace-date').value),completed:existing?.completed||false};
    checkpoint();
    if(existing)records=records.map(row=>row.id===record.id?record:row);
    else records.unshift(record);
    if(persist())status.textContent='تم الحفظ في هذا المتصفح.';
    editing=null;event.target.reset();paint();
  };
  get('workspace-undo').onclick=()=>{
    if(!snapshots.length||!confirm(say('استعادة حالة مساحة العمل قبل آخر تعديل؟','Undo the last workspace change?')))return;
    forward=[...forward,records].slice(-8);
    records=snapshots.pop();persist();editing=null;get('workspace-form').reset();paint();
  };
  get('workspace-redo').onclick=()=>{
    if(!forward.length||!confirm(say('إعادة تطبيق تعديل مساحة العمل؟','Restore the workspace change?')))return;
    snapshots=[...snapshots,records].slice(-8);
    records=forward.pop();persist();editing=null;get('workspace-form').reset();paint();
  };
  get('nexus-language').addEventListener('click',paint);
  const exportJSON=()=>JSON.stringify({exportedAt:new Date().toISOString(),items:records},null,2);
  get('workspace-export').onclick=()=>download(exportJSON(),'nexus-workspace.json','application/json');
  const report=()=>records.map(row=>kinds[row.kind]+' — '+row.title+'\n'+row.date+'\n'+row.detail).join('\n\n');
  const headings=['النوع','العنوان','التفاصيل','التاريخ','الحالة'];
  const sheetRows=()=>[headings,...records.map(row=>[kinds[row.kind],row.title,row.detail,row.date,row.kind==='task'?(row.completed?'مكتملة':'مفتوحة'):''])];
  get('workspace-zip').onclick=async()=>{
    try{
      const [{zipSync,strToU8},{wordDocument,spreadsheet}]=await Promise.all([import('fflate'),import('./omni-office.js')]);
      download(zipSync({
        'workspace.json':strToU8(exportJSON()),
        'report.txt':strToU8(report()),
        'report.docx':wordDocument(report()),
        'workspace.xlsx':spreadsheet(sheetRows())
      }),'nexus-workspace.zip','application/zip');
    }catch{status.textContent='تعذّر إنشاء الحزمة.';}
  };
  get('workspace-import').onchange=async event=>{
    const input=event.currentTarget,file=input.files[0];
    input.value='';
    if(!file)return;
    try{
      if(file.size>150000)throw Error();
      const data=JSON.parse(await file.text());
      if(!Array.isArray(data?.items)||data.items.length>50)throw Error();
      const next=cleanRecords(data.items);
      if(next.length!==data.items.length)throw Error();
      if(!confirm('استبدال مساحة العمل بالنسخة المحلية؟ يمكنك التراجع.'))return;
      checkpoint();
      records=next;editing=null;get('workspace-form').reset();paint();
      if(persist())status.textContent='استُعيدت مساحة العمل.';
    }catch{status.textContent='تعذّر استعادة ملف مساحة العمل. اختر نسخة JSON مصدّرة من لينا.';}
  };
  get('workspace-report').onclick=()=>download(report(),'nexus-workspace-report.txt');
  get('workspace-pdf').onclick=()=>{
    if(!records.length){status.textContent='أضف عنصرًا قبل طباعة التقرير.';return;}
    const print=get('workspace-print');
    print.querySelector('pre').textContent=report();
    document.body.dataset.nexusPrint='workspace';
    window.addEventListener('afterprint',()=>{
      delete document.body.dataset.nexusPrint;
      print.querySelector('pre').replaceChildren();
    },{once:true});
    window.print();
  };
  get('workspace-word').onclick=async()=>{
    try{
      const {wordDocument}=await import('./omni-office.js');
      download(wordDocument(report()),'nexus-workspace.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    }catch{status.textContent='تعذّر تصدير ملف Word.';}
  };
  get('workspace-excel').onclick=async()=>{
    try{
      const {spreadsheet}=await import('./omni-office.js');
      download(spreadsheet(sheetRows()),'nexus-workspace.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    }catch{status.textContent='تعذّر تصدير ملف Excel.';}
  };
  get('workspace-calendar').onclick=()=>{
    if(records.some(row=>row.date))download(calendar(records),'nexus-routines.ics','text/calendar');
    else status.textContent='أضف تاريخًا إلى عنصر أولًا.';
  };
  paint();

  get('guardian-form').onsubmit=event=>{
    event.preventDefault();
    const response=get('guardian-result');
    try{
      const data=inspectLink(get('guardian-url').value.trim());
      response.textContent=['المضيف الفعلي: '+data.host,...(data.flags.length?data.flags:['لم تظهر إشارات من الفحوص الشكلية.']), 'لم يتم فتح الرابط أو الحكم على سلامته.'].join('\n');
    }catch{response.textContent='أدخل رابطًا كاملًا يبدأ بـ HTTPS أو HTTP.';}
  };
  let reputationJob;
  get('guardian-reputation').onclick=()=>{
    if(reputationJob?.state==='running')return;
    const out=get('guardian-reputation-result');
    let host;
    try{host=inspectLink(get('guardian-url').value.trim()).host.replace(/\.$/,'');}
    catch{out.textContent='أدخل رابطًا عامًا صالحًا أولًا.';return;}
    if(!/^[a-z0-9.-]+\.[a-z][a-z0-9-]+$/i.test(host)){
      out.textContent='فحص الحظر متاح لأسماء النطاقات العامة فقط.';return;
    }
    if(!confirm('إرسال اسم النطاق '+host+' إلى Cloudflare لفحص حظر DNS؟ لن يُرسل مسار الرابط أو بيانات الدخول.'))return;
    out.textContent='أتحقق من حظر النطاق…';
    reputationJob=start('فحص حظر نطاق',async({signal})=>{
      const result=await request('/api/nexus?kind=reputation&q='+encodeURIComponent(host),signal);
      const info={
        blocked:'رصد Cloudflare حظر هذا النطاق.',
        not_blocked:'لم يرصد هذا الفحص حظر النطاق. قد تظل بعض صفحاته خطرة.',
        inconclusive:'لم يُحسم وضع هذا النطاق عبر DNS.'
      };
      out.textContent=host+' — '+(info[result.status]||info.inconclusive)+' المصدر: '+result.source;
    },stopped=>{out.textContent=stopped?'أُوقف الفحص.':'تعذّر الوصول إلى نتيجة من المصدر.';});
  };

  get('twin-form').onsubmit=event=>{
    event.preventDefault();
    const values=Object.fromEntries(new FormData(event.target));
    try{
      const result=compareUpgrade({...values,before:Number(values.before),after:Number(values.after),price:Number(values.price),budget:Number(values.budget)});
      get('twin-result').textContent='فرق الأداء حسب مدخلاتك: '+result.difference+'%\n'+
        'المقبس: '+(result.socketMatches?'الاسمان متطابقان حسب المدخل. تحقق من إصدار BIOS.':'الاسمان غير متطابقين حسب المدخل.')+'\n'+
        'فرق الميزانية: '+result.balance+' ر.س\nهذا تقدير من الأرقام المدخلة. الذاكرة والتبريد وتوافق اللوحة عوامل مستقلة.';
    }catch{get('twin-result').textContent='أدخل قياسين صالحين من الاختبار نفسه.';}
  };

  get('rescue-form').onsubmit=event=>{
    event.preventDefault();
    const text=get('rescue-message').value;
    const rules=[
      [/ERR_NAME_NOT_RESOLVED|DNS_PROBE/i,'يتضمن السجل خطأ يتعلق بحل الاسم. جرّب فتح اسم موقع آخر وراجع إعدادات DNS في الجهاز والشبكة.'],
      [/OUT_OF_MEMORY|out of memory|ذاكرة غير كافية/i,'يشير النص إلى نقص ذاكرة. أغلق التطبيقات غير اللازمة وتحقق من استهلاك الذاكرة في أداة النظام.'],
      [/ENOSPC|disk full|no space left/i,'يشير النص إلى عدم توفر مساحة. راجع المساحة المتاحة قبل حذف أي ملف.'],
      [/ERR_CONNECTION_TIMED_OUT|ETIMEDOUT|timeout/i,'تظهر مهلة اتصال. قارن بين اتصال آخر وخدمة أخرى وافحص حالة الخدمة من GLOBAL RADAR.'],
      [/0xC0000005/i,'يظهر رمز 0xC0000005. راجع سجل التطبيق وتحديثاته، واحتفظ بنسخة من الملفات قبل تعديل إعدادات النظام.'],
      [/DXGI_ERROR_DEVICE_(?:REMOVED|HUNG)|VK_ERROR_DEVICE_LOST/i,'فقدت اللعبة الاتصال بواجهة الرسومات. أعد الإعدادات الرسومية الافتراضية وتحقّق من إصدار التعريف من الشركة المصنّعة.'],
      [/Clear.*shader cache|shader compilation|compile shaders/i,'يذكر السجل تجميع المظلّلات. أعد تشغيل المشهد بعد انتهاء التجميع وقارن زمن الإطار قبل تعديل عدة إعدادات دفعة واحدة.'],
      [/0xC000007B|VCRUNTIME\d*\.DLL|MSVCP\d*\.DLL/i,'يذكر السجل خطأ تحميل مكوّن للتطبيق. تحقّق من ملفات اللعبة عبر المشغّل وراجع حزم التشغيل الرسمية المطابقة لمعمارية البرنامج.']
    ];
    const found=rules.filter(([pattern])=>pattern.test(text)).map(([,tip])=>tip);
    get('rescue-result').textContent=found.length
      ?found.join('\n')+'\nهذه مؤشرات مبنية على النص المدخل. لم يُفحص النظام.'
      :'لم تظهر علامة من الأنماط المعروفة. افتح BLACK BOX BYTE لتحديد الأسطر المطابقة أو شارك رمز الخطأ مع الدعم.';
  };
  get('game-coach-form').onsubmit=event=>{
    event.preventDefault();
    const fps=Number(get('coach-fps').value),hz=Number(get('coach-hz').value);
    if(!Number.isFinite(fps)||!Number.isFinite(hz)||fps<=0||hz<=0)return;
    const advice=fps<hz?'ابدأ بتقليل تتبع الأشعة أو الظلال، ثم أعد القياس في المشهد نفسه.':'قارن ثبات زمن الإطار في المشهد نفسه، واختر حد FPS مفيدًا لشاشتك إذا كان التذبذب ملحوظًا.';
    get('coach-result').textContent='زمن الإطار التقريبي: '+(1000/fps).toFixed(2)+' ms. فرق القياس عن تردد الشاشة: '+(fps-hz).toFixed(0)+' إطار/ث.\n'+advice+'\nالحساب مبني على الأرقام التي أدخلتها.';
  };
  let requirementsJob;
  get('coach-requirements-form').onsubmit=event=>{
    event.preventDefault();
    if(requirementsJob?.state==='running')return;
    const out=get('coach-requirements');
    const value=get('coach-app').value.trim();
    const app=/^(?:https:\/\/store\.steampowered\.com\/app\/)?([1-9]\d{0,9})(?:\/[^\s]*)?$/i.exec(value)?.[1];
    if(!app){out.textContent='أدخل رقم اللعبة أو رابطها الرسمي على Steam.';return;}
    out.textContent='جارٍ جلب متطلبات الناشر…';
    requirementsJob=start('متطلبات لعبة على Steam',async({signal})=>{
      const data=await request('/api/nexus?kind=game-requirements&q='+app,signal);
      const link=external({title:'صفحة Steam الأصلية',url:data.url});
      const details=node('pre',[data.minimum,data.recommended].filter(Boolean).join('\n\n'));
      details.dir='ltr';
      out.replaceChildren(node('p','متطلبات الناشر للكمبيوتر. التوافق الفعلي يعتمد على مكونات جهازك وإعداداته.'),details);
      if(link)out.append(link);
    },(stopped,error)=>{
      out.textContent=stopped?'أوقف جلب المتطلبات.':error?.message==='no_requirements'?'لم ينشر Steam متطلبات كمبيوتر لهذه اللعبة في المصدر.':'تعذّر جلب المتطلبات من Steam.';
    });
  };
  let exercise;
  get('teacher-new').onclick=()=>{
    const standard=get('teacher-level').value==='standard';
    const a=Math.floor(Math.random()*(standard?24:8))+2;
    const b=Math.floor(Math.random()*(standard?11:8))+2;
    exercise={a,b};
    get('teacher-answer').value='';
    get('teacher-question').textContent=String(a)+' × '+b+' = ؟';
    get('teacher-feedback').textContent='';
  };
  get('teacher-form').onsubmit=event=>{
    event.preventDefault();
    if(!exercise){get('teacher-new').click();return;}
    const {a,b}=exercise;
    const answer=Number(get('teacher-answer').value);
    get('teacher-feedback').textContent=(answer===a*b?'إجابة صحيحة. ':'الإجابة تحتاج تصحيحًا. ')
      +a+' × '+b+' = '+(a*b)+'. اجمع '+a+' عدد '+b+' مرات.';
  };

  let retailTask;
  get('retail-form').onsubmit=event=>{
    event.preventDefault();
    if(retailTask?.state==='running')return;
    const english=document.documentElement.lang==='en', say=(ar,en)=>english?en:ar;
    const links=['retail-jarir','retail-extra'].map(id=>get(id).value.trim());
    const savedPage=get('retail-jarir-page').files[0];
    const permission=savedPage?say('قراءة ملف جرير على جهازك وجلب السعر من إكسترا؟','Read the Jarir file on your device and retrieve the current eXtra price?'):
      say('قراءة الأسعار المنشورة من جرير وإكسترا بالروابط التي أدخلتها؟','Read published prices from Jarir and eXtra using your links?');
    if(!confirm(permission))return;
    const result=get('retail-results');
    result.textContent=say('جارٍ قراءة صفحات المنتج…','Reading product pages…');
    retailTask=start(say('أسعار المتاجر السعودية','Saudi store prices'),async({signal})=>{
      let snapshot;
      if(savedPage){
        if(savedPage.size>retailPageLimit||!/\.html?$/i.test(savedPage.name))throw Error('retail_page');
        const {url,store}=productURL(links[0]);
        if(store.name!=='Jarir')throw Error('product_url');
        const product=readProduct(await savedPage.text(),url);
        signal.throwIfAborted();
        if(!product)throw Error('retail_page');
        snapshot={...product,url:url.href,retailer:store.name};
      }
      const data=await request('/api/nexus?kind=shop-compare',signal,{
        method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({links,consent:true,localJarir:Boolean(snapshot)})
      });
      const offers=data.offers.map(offer=>snapshot&&offer.retailer==='Jarir'?snapshot:offer);
      const money=new Intl.NumberFormat(english?'en-SA':'ar-SA',{style:'currency',currency:'SAR'});
      const timeLabel=value=>new Date(value).toLocaleString(english?'en-SA':'ar-SA',{timeZone:'Asia/Riyadh'});
      const snapshotDate=savedPage?.lastModified?say(' · تعديل الملف: ',' · File modified: ')+timeLabel(savedPage.lastModified):'';
      const list=node('ul');
      for(const offer of offers){
        const item=node('li');
        const a=external({title:offer.title||offer.retailer,url:offer.url});
        if(a)item.append(a);
        const stock={in_stock:say('متوفر وفق الصفحة','Listed in stock'),out_of_stock:say('غير متوفر','Out of stock'),unknown:say('التوفر غير مؤكد','Availability unconfirmed')};
        item.append(offer.error?' — '+say('السعر غير متاح من صفحة المتجر','Price unavailable from the retailer'):
          ' — '+money.format(offer.price)+' · '+(offer===snapshot?say('من نسخة محفوظة، والسعر الحالي غير مؤكّد','Saved snapshot, current price unconfirmed')+snapshotDate:
            say('سعر مباشر','Live quote')+' · '+stock[offer.stock]+' · '+timeLabel(offer.checkedAt)));
        list.append(item);
      }
      result.replaceChildren(list,node('p',sameProduct(...offers)?say('معرّفا الطراز متطابقان. راجع السعر والشحن والتوفر في المتجر قبل الشراء.','The product identifiers match. Check the current price, delivery, and availability at each store.'):
        say('تعذّر تأكيد تطابق معرّف المنتج بين الرابطين. تحقّق من النسخة والمواصفات.','The product identifiers could not be matched. Check the variant and specifications.')));
    },(stopped,error)=>{
      result.textContent=stopped?say('أُوقفت المقارنة.','Comparison stopped.'):error?.message==='retail_page'?
        say('اختر ملف HTML حتى 4 ميغابايت للمنتج نفسه، يحتوي على السعر المنشور بالريال.','Choose an HTML file up to 4 MB for the exact product, with its published SAR price.'):
        error?.message==='product_url'||error?.message==='different_retailers'?
        say('أدخل رابطَي صفحتي منتج من جرير وإكسترا في السعودية.','Enter one Saudi product link from Jarir and one from eXtra.'):
        say('تعذّر جلب المقارنة الآن.','The comparison is temporarily unavailable.');
    });
  };
  let storeTask;
  get('shopper-form').onsubmit=event=>{
    event.preventDefault();
    if(storeTask?.state==='running')return;
    const search=get('shopper-query').value.trim(), list=get('shopper-results');
    if(search.length<2)return;
    list.replaceChildren(node('li','جارٍ الاستعلام من Steam السعودية…'));
    storeTask=start('أسعار Steam السعودية',async({signal,progress})=>{
      const result=await request('/api/sb-steam-catalog?path=%2Fapi%2Fstoresearch%2F&term='+encodeURIComponent(search),signal);
      progress(1,2);
      const results=result.items.filter(item=>Number.isSafeInteger(Number(item.id))&&Number(item.id)>0).slice(0,12);
      list.replaceChildren(...results.map(item=>{
        const row=node('li');
        const a=external({title:item.name,url:'https://store.steampowered.com/app/'+Number(item.id)+'/'});
        if(a)row.append(a);
        const {currency,final}=item.price||{};
        row.append(' · '+(currency==='SAR'&&Number.isFinite(final)?new Intl.NumberFormat('ar-SA',{style:'currency',currency}).format(final/100):'سعر بالريال غير متاح من المصدر'));
        return row;
      }));
      list.append(node('li',(results.length?'وقت الاستعلام: '+new Date().toLocaleString('ar-SA'):'لم يعثر المتجر على نتائج.')+' · Steam السعودية'));
    },stopped=>list.replaceChildren(node('li',stopped?'أُوقف استعلام السعر.':'تعذّر الاتصال بمتجر Steam.')));
  };
}
