'use strict';

const OneTools = (() => {
  const io = () => import('/modules/documents.js');
  const ar = (...labels) => t(...labels);
  const form = (host, items) => {
    const layout = el('div', undefined, 'tool-fields');
    host.append(layout);
    return Object.fromEntries(items.map(([id,a,b,type='text',value='',attrs={}]) => [id,field(layout,ar(a,b),type,value,attrs)]));
  };
  function action(host, output, label, execute) {
    const button=btn(label,async()=>{
      button.disabled=true;
      output.textContent=ar('جارٍ المعالجة…','Processing…');
      try { output.textContent=await execute(); }
      catch(error) { output.textContent=ar('تعذّر التنفيذ. راجع المدخلات أو الاتصال.','Could not complete. Check the inputs or connection.')+' '+error.message; }
      finally { button.disabled=false; }
    },'primary');
    host.append(button);
  }
  function dataFile(files,max) {
    if(!files.length||files.some(x=>x.size===0)||files.reduce((n,x)=>n+x.size,0)>max)throw new Error(ar('ملفات غير صالحة أو تتجاوز الحد.','Select valid files within the size limit.'));
  }
  function saveTool(id,value) {
    store[id]=value;
    const ok=save();
    renderSaved();
    return ok?ar('تم الحفظ على هذا الجهاز.','Saved on this device.'):ar('تعذّر الحفظ على هذا الجهاز.','Local storage could not save this item.');
  }
  function localPage(host,a,b) {host.append(el('p',ar(a,b),'muted'));}
  function reportButton(host,out,name) {
    host.append(btn(ar('تصدير النتيجة','Export result'),()=>{if(out.textContent)download(out.textContent,name+'.txt');}));
  }
  function list(records,host,open,onRemove){
    const wrapper=el('div',undefined,'records');
    host.append(wrapper);
    function draw(){
      wrapper.replaceChildren();
      for(const [i,x] of records.entries()){
        const row=el('div',undefined,'record');
        row.append(btn(x.name,()=>open?.(x)));
        if(onRemove)row.append(btn(ar('حذف','Remove'),()=>{if(!confirm(ar('حذف هذا العنصر المحلي؟','Remove this local item?')))return;records.splice(i,1);onRemove();draw();}));
        wrapper.append(row);
      }
    }
    draw();
    return draw;
  }
  function recordsTool(host,id,fields) {
    const records=Array.isArray(store[id])?store[id].slice(0,100):[];
    const inputs=form(host,fields);
    const o=output(host);
    const redraw=list(records,host,item=>o.textContent=Object.values(item).join('\n'),()=>saveTool(id,records));
    action(host,o,ar('أضف واحفظ','Add and save'),()=>{
      const item=Object.fromEntries(Object.entries(inputs).map(([id,node])=>[id,node.value.trim().slice(0,600)]));
      if(!item.name||records.length>=100)throw new Error(ar('أدخل اسمًا. الحد 100 عنصر.','Enter a name. Limit 100 items.'));
      records.push(item);
      redraw();
      return saveTool(id,records);
    });
    host.append(btn(ar('تصدير القائمة','Export list'),()=>download(JSON.stringify(records,null,2),id+'.json','application/json')));
  }
  function squad(host){
    localPage(host,'كل سطر لاعب. اكتب اسمه المستعار ثم الألعاب التي يملكها، وافصل بينهم بفاصلة. النتائج تطابق العناوين المدخلة؛ تحقق من اللعب المشترك لدى الناشر.','One player per line. Enter the nickname, then games owned, all comma-separated. Results match the entered titles; confirm cross-play with the publisher.');
    const x=field(host,ar('اللاعب، اللعبة الأولى، اللعبة الثانية','Player, first game, second game'),'textarea',typeof store.squad==='string'?store.squad:'');
    const o=output(host);
    action(host,o,ar('اعثر على الألعاب المشتركة','Find shared games'),async()=>{
      const rows=(await io()).parseCsv(x.value).filter(row=>row[0]?.trim()&&row.length>1).slice(0,16);
      if(rows.length<2)throw new Error(ar('أضف لاعبين على الأقل.','Enter at least two players.'));
      const sets=rows.map(row=>new Set(row.slice(1).map(game=>game.trim().normalize('NFKC').toLowerCase()).filter(Boolean)));
      const hits=rows[0].slice(1).filter(game=>game.trim()&&sets.every(set=>set.has(game.trim().normalize('NFKC').toLowerCase())));
      return [...new Set(hits)].join('\n')||ar('لا توجد لعبة مشتركة في القوائم المدخلة.','No game is shared by all entered players.');
    });
    host.append(btn(ar('احفظ القائمة محليًا','Save locally'),()=>toast(saveTool('squad',x.value))));
    reportButton(host,o,'squad');
  }
  function benchmark(host) {
    localPage(host,'الصق قياسات FPS فعلية أو عمودًا واحدًا من CSV. يُحسب الفرق من المدخلات.','Paste actual FPS samples or a single CSV column. Results are calculated from your inputs.');
    const x=form(host,[['before','قبل','Before','textarea'],['after','بعد','After','textarea']]);
    const o=output(host);
    action(host,o,ar('حلّل القياسين','Analyze both runs'),()=>{
      function summarize(raw){
        const values=raw.split(/[\s,;]+/).filter(Boolean).map(Number);
        if(!values.length||values.length>50000||values.some(n=>!Number.isFinite(n)||n<=0))throw Error(ar('أدخل قياسات موجبة وصالحة.','Enter valid positive samples.'));
        values.sort((a,b)=>a-b);
        return [values.reduce((a,b)=>a+b,0)/values.length,values[Math.floor(.01*(values.length-1))],values.length];
      }
      const a=summarize(x.before.value),b=summarize(x.after.value);
      return ar('متوسط FPS','Mean FPS')+' · '+format(a[0])+' → '+format(b[0])+' ('+format(100*(b[0]-a[0])/a[0])+'%)\nP1 FPS · '+format(a[1])+' → '+format(b[1])+'\n'+ar('العينات','Samples')+' · '+a[2]+' / '+b[2];
    });
    reportButton(host,o,'benchmark');
  }
  function inspectFile(host,id) {
    const isMod=id==='mods';
    localPage(host,isMod?ar('تحقق من بصمة الملف وقارنها ببصمة الناشر. الأداة لا تشغّل الملف ولا تفحصه برمجيًا بحثًا عن برمجيات ضارة.','Compare the file fingerprint with the publisher’s hash. The file is never executed or scanned for malware.'):ar('فلترة سجل اختاره الزائر محليًا. احذف الأسرار من السجل قبل تصديره أو مشاركته.','Filter a log selected by the visitor, locally. Remove secrets before sharing an export.'));
    const file=field(host,ar('الملف','File'),'file','',{accept:isMod?'':'.txt,.log,.json,.csv'});
    const want=field(host,isMod?ar('بصمة SHA-256 من المصدر الرسمي (اختياري)','Expected publisher SHA-256 (optional)'):ar('رشّح السطور','Filter lines'),'text',isMod?'':'error|fatal|crash');
    const o=output(host);
    action(host,o,ar('تحليل الملف محليًا','Analyze file locally'),async()=>{
      const files=[...file.files];dataFile(files,isMod?50e6:2e6);
      const picked=files[0];
      if(!isMod){
        const needles=want.value.toLowerCase().split('|').filter(Boolean).slice(0,20);
        return (await picked.text()).split(/\r?\n/).filter(line=>needles.some(word=>line.toLowerCase().includes(word))).slice(0,150).map(line=>line.slice(0,900)).join('\n')||ar('لا توجد مطابقة في السجل المدخل.','No matches in the selected log.');
      }
      const digest=await crypto.subtle.digest('SHA-256',await picked.arrayBuffer());
      const sha=[...new Uint8Array(digest)].map(n=>n.toString(16).padStart(2,'0')).join('');
      const expected=want.value.trim().toLowerCase();
      if(expected&&!/^[0-9a-f]{64}$/.test(expected))throw Error('Invalid SHA-256');
      return picked.name+'\n'+picked.size+' B\nSHA-256 · '+sha+(expected?'\n'+(expected===sha?ar('البصمة مطابقة','Hash matches'):ar('البصمة مختلفة','Hash differs')):'');
    });
    reportButton(host,o,id);
  }
  function updates(host) {
    const inputs=form(host,[['name','المنتج','Product'],['installed','إصدارك','Installed version'],['current','إصدار الناشر المدخل','Publisher version'],['url','رابط ملاحظات الإصدار الرسمي','Official release notes URL','url']]);
    const o=output(host);
    action(host,o,ar('قارن واحفظ للمراجعة','Compare and save'),()=>{
      const {name,installed,current,url}=Object.fromEntries(Object.entries(inputs).map(([k,v])=>[k,v.value.trim()]));
      const valid=x=>/^\d+(\.\d+){0,5}$/.test(x);
      if(!name||!valid(installed)||!valid(current))throw Error(ar('استخدم أرقام إصدار مثل 1.2.3.','Use numeric versions such as 1.2.3.'));
      if(url&&new URL(url).protocol!=='https:')throw Error('Use an HTTPS link.');
      const a=installed.split('.').map(Number),b=current.split('.').map(Number);
      const difference=[0,1,2,3,4,5].map(i=>(b[i]||0)-(a[i]||0)).find(Boolean)||0;
      saveTool('drivers',{name,installed,current,url,checkedAt:new Date().toISOString()});
      return difference>0?ar('إصدار الناشر المدخل أحدث. راجع ملاحظاته قبل التحديث.','The entered publisher version is newer. Check release notes before updating.'):ar('الإصدار المدخل ليس أحدث.','The entered version is not newer.');
    });
  }
  function diagnosis(host) {
    const x=form(host,[['signal','ما المشكلة؟ انقطاع أو تقطيع أو لا توجد إشارة','Symptom: connection, stutter or no signal'],['before','القياس قبل التغيير (اختياري)','Measurement before change (optional)'],['after','القياس بعد التغيير (اختياري)','Measurement after change (optional)']]);
    const o=output(host);
    action(host,o,ar('احسب الخطوة التالية','Get the next check'),()=>{
      const symptom=x.signal.value.trim();
      if(!symptom)throw Error(ar('اكتب العرض.','Enter a symptom.'));
      const key=/اتصال|شبك|نت|network|wi-fi|connection/i.test(symptom)?'ps5':/اشارة|إشارة|signal|hdr|hdmi/i.test(symptom)?'hdr':'repair';
      const steps=guides[key].map(step=>ar(...step));
      const before=x.before.value.trim(),after=x.after.value.trim();
      if(before||after)steps.push(ar('القياسات المدخلة','Entered measurements')+': '+before+' → '+after);
      const result=steps.map((step,i)=>(i+1)+'. '+step).join('\n');
      return result;
    });
    host.append(btn(ar('احفظ التوصيات محليًا','Save recommendations locally'),()=>{if(o.textContent)toast(saveTool('diagnosis',o.textContent));}));
    reportButton(host,o,'diagnosis');
  }
  async function workspaceKey(pass,salt){
    const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:310000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  }
  async function encodeWorkspace(data,pass){
    const salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
    const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},await workspaceKey(pass,salt),new TextEncoder().encode(JSON.stringify(data)));
    return new Blob(['SB99',salt,iv,encrypted],{type:'application/octet-stream'});
  }
  async function decodeWorkspace(bytes,pass){
    if(new TextDecoder().decode(bytes.slice(0,4))!=='SB99'||bytes.length<49||bytes.length>3000000)throw Error('Invalid package');
    const salt=bytes.slice(4,20),iv=bytes.slice(20,32);
    const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv},await workspaceKey(pass,salt),bytes.slice(32));
    const rows=JSON.parse(new TextDecoder().decode(clear));
    if(!rows||typeof rows!=='object'||Array.isArray(rows))throw Error('Invalid workspace');
    return Object.fromEntries(Object.entries(rows).filter(([id])=>Boolean(find(id))));
  }
  function transfer(host){
    localPage(host,'انقل الملف المشفّر إلى جهازك الثاني. احتفظ بعبارة المرور منفصلة. الاستيراد يضيف العناصر ويحتفظ بالنسخة المحلية عند التعارض.','Move the encrypted file to the next device. Keep its passphrase separate. Import adds items and retains local values on conflicts.');
    const pass=field(host,ar('عبارة المرور (12 حرفًا على الأقل)','Passphrase (at least 12 characters)'),'password','',{autocomplete:'new-password',maxlength:180});
    const file=field(host,ar('ملف مساحة العمل','Workspace file'),'file','',{accept:'.sb99'});
    const o=output(host);
    function phrase(){if(pass.value.length<12)throw Error('12+');return pass.value;}
    action(host,o,ar('نزّل النسخة المشفّرة','Download encrypted workspace'),async()=>{
      const data=await encodeWorkspace(store,phrase());download(data,'saudi-byte-workspace.sb99','application/octet-stream');
      return ar('تم تجهيز الملف المشفّر.','Encrypted package exported.');
    });
    action(host,o,ar('استورد الملف وأضفه محليًا','Import file into local workspace'),async()=>{
      const files=[...file.files];dataFile(files,3000000);
      const incoming=await decodeWorkspace(new Uint8Array(await files[0].arrayBuffer()),phrase());
      if(!confirm(ar('إضافة محتوى الملف لهذه المساحة؟','Add the package contents to this workspace?')))return ar('أُلغي الاستيراد.','Import cancelled.');
      const old=store;
      store={...incoming,...old};
      if(!save()){store=old;throw Error(ar('التخزين ممتلئ.','Storage unavailable.'));}
      renderSaved();return ar('أُضيفت المساحة محليًا.','Workspace imported locally.');
    });
  }
  function officeTool(host,id) {
    const fields=form(host,[['title','العنوان','Title','text','SAUDI BYTE ONE'],['text',id==='xlsx'?'صفوف CSV':id==='slides'?'افصل الشرائح بسطر يحتوي ---':'محتوى المستند',id==='xlsx'?'CSV rows':id==='slides'?'Separate slides with a line containing ---':'Document content','textarea']]);
    const o=output(host);
    action(host,o,ar('إنشاء الملف','Generate file'),async()=>{
      const lib=await io();
      const title=fields.title.value.trim().slice(0,90),content=fields.text.value;
      if(!content.trim()||content.length>70000)throw Error(ar('أدخل محتوى حتى 70,000 حرف.','Enter content up to 70,000 characters.'));
      const job=id==='docx'?['docx',lib.word(title,content,lang==='ar')]:id==='xlsx'?['xlsx',lib.spreadsheet(title,content)]:['pptx',lib.slides(title,content,lang==='ar')];
      download(job[1],'saudi-byte.'+job[0],'application/octet-stream');
      return ar('تم إنشاء الملف محليًا.','File generated locally.');
    });
  }
  function pdfTool(host,id){
    const file=field(host,ar('ملفات PDF حتى 30 ميغابايت إجمالًا','PDF files up to 30 MB total'),'file','',{accept:'application/pdf,.pdf',...(id==='pdfmerge'?{multiple:''}:{})});
    const range=id==='pdfsplit'?field(host,ar('الصفحات، مثال 1-3,5','Pages, e.g. 1-3,5')):null;
    const o=output(host);
    action(host,o,ar('تصدير PDF','Export PDF'),async()=>{
      const files=[...file.files];dataFile(files,30e6);
      if(id==='pdfmerge'&&files.length<2)throw Error(ar('اختر ملفين على الأقل.','Select at least two files.'));
      if(range&&!range.value.trim())throw Error(ar('حدد الصفحات.','Enter page numbers.'));
      download(await (await io()).pdfCopy(await Promise.all(files.map(a=>a.arrayBuffer())),range?.value),'saudi-byte.pdf','application/pdf');
      return ar('تم إنشاء PDF على جهازك.','PDF created on this device.');
    });
  }
  function docText(host) {
    const file=field(host,ar('مستند أو نص حتى 2 ميغابايت','Document or text up to 2 MB'),'file','',{accept:'.docx,.xlsx,.pptx,.txt,.md,.csv,.json,.log'});
    const o=output(host);
    action(host,o,ar('استخراج النص محليًا','Extract text locally'),async()=>{
      const files=[...file.files];dataFile(files,2e6);
      const x=files[0],ext=x.name.split('.').at(-1).toLowerCase();
      if(!/^(docx|xlsx|pptx|txt|md|csv|json|log)$/.test(ext))throw Error('File type');
      return (await (await io()).documentText(await x.arrayBuffer(),ext)).trim()||ar('لا يوجد نص مدعوم في الملف.','No supported text in this file.');
    });
    reportButton(host,o,'text');
  }
  async function lookup(kind,query=''){
    const url=new URL('/api/public',location.origin);
    url.search=new URLSearchParams({kind,q:query,lang});
    const response=await fetch(url,{signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw Error('HTTP '+response.status);
    return kind==='speed'?response.arrayBuffer():response.json();
  }
  function links(host,results){
    for(const x of results){
      try{
        const url=new URL(x.url);
        if(url.protocol!=='https:')continue;
        const a=el('a',x.title+' ↗','source-link');
        a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';host.append(a);
      }catch{}
    }
  }
  function webTool(host,id){
    const kind=id==='research'?'search':id;
    const q=['weather','search','dns','tour','codes'].includes(kind)?field(host,kind==='dns'?ar('اسم النطاق','Domain'):kind==='weather'?ar('اسم المدينة','City'):ar('كلمة البحث','Search term')):null;
    const o=output(host), sources=el('div',undefined,'source-links');
    host.append(sources);
    action(host,o,ar('ابدأ الطلب','Run request'),async()=>{
      sources.replaceChildren();
      if(q&&!q.value.trim())throw Error(ar('أدخل قيمة أولًا.','Enter a value first.'));
      const before=performance.now();
      const result=await lookup(kind,q?.value.trim());
      const ms=performance.now()-before;
      if(kind==='speed')return format(result.byteLength*8/(ms*1000))+' Mbps · '+ar('تنزيل من خادم سعودي بايت فقط','Download from Saudi Byte server only');
      if(kind==='ping')return format(ms)+' ms · '+ar('طلب HTTPS للموقع، لا يقيس اتصال اللعبة','HTTPS round trip to this site; not game latency');
      if(result.sources)links(sources,result.sources);
      if(kind==='weather')return result.city+'\n'+result.temperature+' °C · '+result.wind+' km/h\n'+result.time;
      if(result.lines)return result.lines.join('\n')||ar('لا توجد نتائج','No results');
      return ar('النتائج مرتبطة بالمصادر أعلاه.','Results link to the sources above.');
    });
  }
  function qr(host){
    const x=field(host,ar('نص أو رابط','Text or link'),'textarea');
    const c=el('canvas');c.width=320;c.height=320;c.hidden=true;c.className='previewimg';
    host.append(c);
    const o=output(host);
    action(host,o,ar('أنشئ QR محليًا','Create QR locally'),async()=>{
      await (await import('/modules/qr.js')).qrImage(c,x.value.trim());c.hidden=false;
      return ar('جاهز للحفظ. افحص النص قبل مشاركة الرمز.','Ready to save. Check the text before sharing.');
    });
    host.append(btn(ar('تنزيل PNG','Download PNG'),()=>{if(!c.hidden)c.toBlob(blob=>{if(blob)download(blob,'saudi-byte-qr.png','image/png');});}));
  }
  function quickTools(host,id){
    const urls={
      mac:[['Apple Mac','https://support.apple.com/mac']],
      handheld:[['Steam Deck','https://help.steampowered.com/en/wizard/HelpWithSteamDeck'],['Nintendo','https://support.nintendo.com/']],
      tvsetup:[['Samsung','https://www.samsung.com/support/'],['LG','https://www.lg.com/support/']],
      smarthome:[['Matter','https://csa-iot.org/all-solutions/matter/'],['Home Assistant','https://www.home-assistant.io/']],
    };
    localPage(host,ar('بوابة الدعم والإعداد. افتح دليل الشركة المطابق لموديل جهازك.','Setup and support. Open the vendor guide for your model.'));
    links(host,urls[id].map(([title,url])=>({title,url})));
    noteTool(host,id,'');
  }
  function compare(host,id){
    const fields=form(host,[['rows','اسم الخيار، السعر، التقييم من 10. خيار في كل سطر','Option, price, score out of 10. One per line','textarea']]);
    const o=output(host);
    action(host,o,ar('رتّب حسب التقييم ثم التكلفة','Rank by score then cost'),async()=>{
      const rows=(await io()).parseCsv(fields.rows.value).filter(row=>row.length>=3&&row[0].trim()).slice(0,100)
        .map(([name,cost,score])=>({name,cost:cost.trim()?Number(cost):NaN,score:score.trim()?Number(score):NaN}));
      const valid=rows.filter(x=>Number.isFinite(x.cost)&&x.cost>=0&&x.score>=0&&x.score<=10);
      if(!valid.length)throw Error(ar('أدخل سعرًا وتقييمًا صحيحين.','Enter valid prices and scores.'));
      return valid.sort((a,b)=>b.score-a.score||a.cost-b.cost).map(x=>x.name+' · '+format(x.cost)+' SAR · '+x.score+'/10').join('\n');
    });
    reportButton(host,o,id);
  }
  function pcBuild(host) {
    localPage(host,'انسخ المواصفات من صفحات المصنعين. يراجع المحاكي المقابس والذاكرة والأبعاد والطاقة من المدخلات.','Enter manufacturer specifications. The simulator checks sockets, memory, clearance and power from your inputs.');
    const inputs=form(host,[
      ['cpu','مقبس المعالج','CPU socket'],['board','مقبس اللوحة','Motherboard socket'],
      ['ram','نوع الذاكرة (DDR)','RAM type (DDR)'],['supported','نوع الذاكرة الذي تدعمه اللوحة','Motherboard RAM type'],
      ['gpu','طول بطاقة الرسومات (مم)','GPU length (mm)','number'],['clearance','المساحة المتاحة في الصندوق (مم)','Case GPU clearance (mm)','number'],
      ['load','إجمالي استهلاك القطع (واط)','Total part load (W)','number'],['power','قدرة مزوّد الطاقة (واط)','PSU rating (W)','number'],
      ['budget','الميزانية الاختيارية (ر.س)','Optional budget (SAR)','number'],['cost','تكلفة القطع (ر.س)','Component cost (SAR)','number']
    ]);
    const o=output(host);
    action(host,o,ar('افحص توافق التجميعة','Check build compatibility'),()=>{
      const token=id=>inputs[id].value.toUpperCase().replace(/[^A-Z0-9]/g,'');
      const numeric=id=>inputs[id].value===''?NaN:Number(inputs[id].value);
      const checks=[
        [ar('مقبس المعالج','CPU socket'),token('cpu')&&token('board')?token('cpu')===token('board'):null],
        [ar('نوع الذاكرة','RAM type'),token('ram')&&token('supported')?token('ram')===token('supported'):null],
        [ar('أبعاد البطاقة','GPU clearance'),numeric('gpu')>0&&numeric('clearance')>0?numeric('gpu')<=numeric('clearance'):null],
        [ar('قدرة المزوّد مع هامش 30%','PSU with 30% headroom'),numeric('load')>0&&numeric('power')>0?numeric('load')*1.3<=numeric('power'):null],
        [ar('الميزانية','Budget'),numeric('budget')>0&&numeric('cost')>0?numeric('cost')<=numeric('budget'):null]
      ];
      return checks.map(([name,ok])=>name+' · '+(ok===null?ar('يلزم إدخال المواصفات','Need specifications'):ok?ar('مطابق','Pass'):ar('غير مطابق','Check required'))).join('\n')+'\n'+ar('راجع إصدار BIOS والموصلات وأبعاد المبرّد لدى المصنع.','Verify BIOS support, connectors and cooler clearance with the manufacturer.');
    });
    reportButton(host,o,'pc-build');
  }
  function inputTest(host,id) {
    const keyboard=id==='keyboard';
    const target=el('button',keyboard?ar('ركّز هنا ثم اضغط مفتاحًا','Focus here, then press a key'):ar('المس هذه المساحة أو اسحب داخلها','Tap or drag in this area'),'input-test');
    target.type='button';
    const o=output(host);
    let hits=0;
    function update(event,value){
      hits++;
      o.textContent=ar('الأحداث','Events')+' · '+hits+'\n'+event+' · '+value;
    }
    if(keyboard){
      target.addEventListener('keydown',event=>{
        const shown=event.code||ar('مفتاح غير مُعرّف','Unknown key');
        update('keydown',shown+(event.repeat?' · repeat':''));
      });
    }else{
      target.addEventListener('pointerdown',event=>update('pointerdown',event.pointerType));
      target.addEventListener('pointerup',event=>update('pointerup',event.pointerType));
      target.addEventListener('pointercancel',event=>update('pointercancel',event.pointerType));
    }
    target.addEventListener('blur',()=>{if(keyboard)hits=0;});
    host.insertBefore(target,o);
    localPage(host,'تُفحص الأحداث هنا فقط، وتُمسح عند إغلاق الأداة.','Events are read only inside this area and cleared when the tool closes.');
  }
  const registry={
    touch:p=>inputTest(p,'touch'),keyboard:p=>inputTest(p,'keyboard'),
    build:pcBuild,
    passport:p=>recordsTool(p,'passport',[['name','اسم الجهاز','Device name'],['platform','النظام أو المنصة','OS or platform'],['model','الموديل','Model'],['notes','ملاحظات دون أرقام تسلسلية','Notes without serial numbers','textarea']]),
    gamepass:p=>recordsTool(p,'gamepass',[['name','اسم اللعبة','Game title'],['platform','المنصة','Platform'],['status','حالة اللعب','Play status'],['notes','ملاحظات','Notes','textarea']]),
    arabic:p=>recordsTool(p,'arabic',[['name','اللعبة والإصدار والمنصة','Game, version, platform'],['menus','القوائم والترجمة','Menus and captions'],['rtl','اتجاه النص وقابلية القراءة','Direction and readability'],['evidence','المصدر أو طريقة الاختبار','Source or reproduction','textarea']]),
    squad,bench:benchmark,mods:p=>inspectFile(p,'mods'),blackbox:p=>inspectFile(p,'blackbox'),drivers:updates,diagnosis,transfer,
    compare:p=>compare(p,'compare'),comparephone:p=>compare(p,'comparephone'),prices:p=>compare(p,'prices'),
    docx:p=>officeTool(p,'docx'),xlsx:p=>officeTool(p,'xlsx'),slides:p=>officeTool(p,'slides'),doctext:docText,
    pdfmerge:p=>pdfTool(p,'pdfmerge'),pdfsplit:p=>pdfTool(p,'pdfsplit'),qr,
  };
  for(const id of ['research','weather','dns','ping','speed','radar','tour'])registry[id]=p=>webTool(p,id);
  for(const id of ['mac','handheld','tvsetup','smarthome'])registry[id]=p=>quickTools(p,id);
  return {registry,lookup,links,encodeWorkspace,decodeWorkspace};
})();

window.OneExtra=(host,id)=>{
 if(id==='docai'){OneTools.registry.doctext(host);return true;}
 if(['audio','video','ocr'].includes(id)){
   const audio=id==='audio', ocr=id==='ocr';
   const file=field(host,t('اختر ملفًا محليًا','Select a local file'),'file','',{accept:audio?'audio/*':ocr?'image/*':'video/*'});
   const o=output(host);
   if(ocr&&!globalThis.TextDetector)host.append(el('p',t('هذا المتصفح لا يتيح TextDetector. جرّب متصفحًا يدعمه.','This browser does not provide TextDetector.'),'muted'));
   let url='',video;
   const release=()=>{if(video){video.pause();video.removeAttribute('src');video.load();}if(url)URL.revokeObjectURL(url);url='';};
   cleanup=release;
   if(!audio&&!ocr){video=el('video');video.className='previewimg';video.controls=true;video.preload='metadata';host.append(video);}
   host.append(btn(t('افتح الملف','Open file'),async()=>{
     const selected=file.files[0];
     if(!selected||selected.size> (audio?12e6:ocr?8e6:60e6)){o.textContent=t('اختر ملفًا ضمن الحد المسموح.','Select a file within the size limit.');return;}
     try{
       if(audio){
         const context=new AudioContext();
         try{
           const decoded=await context.decodeAudioData(await selected.arrayBuffer());
           if(decoded.duration>150)throw Error('150 seconds max');
           const channels=Math.min(decoded.numberOfChannels,2),n=decoded.length;
           let peak=.001;
           const data=Array.from({length:channels},(_,i)=>decoded.getChannelData(i));
           for(const channel of data)for(const sample of channel)peak=Math.max(peak,Math.abs(sample));
           const bytes=new ArrayBuffer(44+n*channels*2),d=new DataView(bytes);
           const tag=(offset,value)=>[...value].forEach((c,i)=>d.setUint8(offset+i,c.charCodeAt(0)));
           tag(0,'RIFF');d.setUint32(4,bytes.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,channels,true);d.setUint32(24,decoded.sampleRate,true);d.setUint32(28,decoded.sampleRate*channels*2,true);d.setUint16(32,channels*2,true);d.setUint16(34,16,true);tag(36,'data');d.setUint32(40,n*channels*2,true);
           const gain=Math.min(3,.94/peak);
           for(let i=0;i<n;i++)for(let c=0;c<channels;c++)d.setInt16(44+(i*channels+c)*2,Math.round(Math.max(-1,Math.min(1,data[c][i]*gain))*32767),true);
           download(bytes,'saudi-byte-normalized.wav','audio/wav');
           o.textContent=format(decoded.duration)+' s · WAV';
         }finally{await context.close();}
       }else if(ocr){
         if(!globalThis.TextDetector)throw Error('TextDetector unavailable');
         const img=await createImageBitmap(selected);
         try{o.textContent=(await new TextDetector().detect(img)).map(x=>x.rawValue).join('\n')||t('لم يُكتشف نص.','No text detected.');}finally{img.close();}
       }else{
         release();
         url=URL.createObjectURL(selected);
         video.src=url;
         video.onloadedmetadata=()=>{o.textContent=format(video.duration)+' s · '+video.videoWidth+' × '+video.videoHeight;};
         video.onerror=()=>{o.textContent=t('ترميز الفيديو غير مدعوم.','Unsupported video codec.');};
       }
     }catch(e){o.textContent=t('تعذّر فتح الملف.','Could not open this file.')+' '+e.message;}
   },'primary'));
   if(video)host.append(btn(t('نزّل الإطار الحالي','Download current frame'),()=>{
     if(video.readyState<2)return;
     const canvas=el('canvas');canvas.width=Math.min(1920,video.videoWidth);canvas.height=canvas.width*video.videoHeight/video.videoWidth;
     canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);
     canvas.toBlob(blob=>{if(blob)download(blob,'saudi-byte-frame.png','image/png');});
   }));
   return true;
 }
 const run=OneTools.registry[id];
 if(!run)return false;
 run(host);return true;
};
