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
const kinds={note:'ملاحظة',task:'مهمة',routine:'روتين'};
const safeDate=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)?value:'';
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
  let records=[], snapshots=[], editing=null;
  try{
    const saved=JSON.parse(localStorage.getItem(workspaceKey)||'{}');
    const clean=list=>Array.isArray(list)?list.slice(0,50).filter(record=>record&&typeof record.id==='string'&&Object.hasOwn(kinds,record.kind)&&typeof record.title==='string').map(record=>({
      id:record.id,kind:record.kind,title:record.title.slice(0,100),detail:String(record.detail||'').slice(0,1600),date:safeDate(record.date),completed:record.completed===true
    })):[];
    records=clean(saved.records);
    snapshots=Array.isArray(saved.snapshots)?saved.snapshots.slice(-8).map(clean):[];
  }catch{}
  function persist(){
    try{localStorage.setItem(workspaceKey,JSON.stringify({records,snapshots}));return true;}
    catch{status.textContent='تعذّر حفظ التعديلات في المتصفح. صدّر نسخة إذا أردت الاحتفاظ بها.';return false;}
  }
  function checkpoint(){snapshots=[...snapshots,records.map(x=>({...x}))].slice(-8);}
  function paint(){
    entries.replaceChildren();
    for(const record of records){
      const row=node('li');
      row.append(node('strong',kinds[record.kind]+' · '+record.title+(record.completed?' ✓':'')));
      if(record.date)row.append(node('p',record.date));
      if(record.detail)row.append(node('p',record.detail));
      const edit=node('button','تعديل'),del=node('button','حذف');
      edit.onclick=()=>{
        editing=record.id;
        get('workspace-kind').value=record.kind;
        get('workspace-title').value=record.title;
        get('workspace-detail').value=record.detail;
        get('workspace-date').value=record.date;
        get('workspace-title').focus();
      };
      del.onclick=()=>{
        if(!confirm('حذف هذا العنصر المحلي؟'))return;
        checkpoint();records=records.filter(item=>item.id!==record.id);persist();paint();
      };
      row.append(edit,del);
      if(record.kind==='task'){
        const toggle=node('button',record.completed?'أعد فتح المهمة':'أنهِ المهمة');
        toggle.onclick=()=>{checkpoint();record.completed=!record.completed;persist();paint();};
        row.append(toggle);
      }
      entries.append(row);
    }
    get('workspace-undo').disabled=!snapshots.length;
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
    if(!snapshots.length||!confirm('استعادة حالة مساحة العمل قبل آخر تعديل؟'))return;
    records=snapshots.pop();persist();editing=null;get('workspace-form').reset();paint();
  };
  get('workspace-export').onclick=()=>download(JSON.stringify({exportedAt:new Date().toISOString(),items:records},null,2),'nexus-workspace.json','application/json');
  const report=()=>records.map(row=>kinds[row.kind]+' — '+row.title+'\n'+row.date+'\n'+row.detail).join('\n\n');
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
      const rows=records.map(row=>[kinds[row.kind],row.title,row.detail,row.date,row.kind==='task'?(row.completed?'مكتملة':'مفتوحة'):'']);
      download(spreadsheet([['النوع','العنوان','التفاصيل','التاريخ','الحالة'],...rows]),'nexus-workspace.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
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
      [/0xC0000005/i,'يظهر رمز 0xC0000005. راجع سجل التطبيق وتحديثاته، واحتفظ بنسخة من الملفات قبل تعديل إعدادات النظام.']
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
