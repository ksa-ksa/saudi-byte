import {appendMessage,messageIcon} from './intelligence-message.mjs';
import {answerLinaSite,renderLinaSiteControls,normalizeLinaTranscript} from './lina-site.mjs';
import {diagnosis,identify} from './blackbox-pro.mjs';

export const intelligenceRoutes=Object.freeze({'/ai':'choose','/ai/lina':'lina','/ai/majed':'majed'});
const routeFor={lina:'/ai/lina',majed:'/ai/majed'};
const conversationKey='sb-intelligence-conversations-v1';
const reminderKey='sb-intelligence-reminders-v1';
const fileTypes='.pdf,.jpg,.jpeg,.png,.webp,.txt,.docx,.xlsx,.pptx';
const alertCopy=['الملفات والمحادثات المحفوظة هنا على هذا المتصفح فقط. امسحها من اللوحة أو صدّرها قبل مسح بيانات الموقع.','Saved files and chats stay in this browser. Remove or export them here before clearing site data.'];
const limitsCopy=['لا يمكن للمتصفح قراءة درجات الحرارة أو سجلات النظام المحمية أو فحص الفيروسات والتعريفات.','The browser cannot read hardware temperatures or protected logs, or scan for viruses or drivers.'];

function loadList(key){
  try{const records=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(records)?records:[];}catch{return [];}
}
function saveList(key,list){try{localStorage.setItem(key,JSON.stringify(list));return true;}catch{return false;}}
function safeMessages(messages){
  return (Array.isArray(messages)?messages:[]).filter(item=>['user','assistant'].includes(item?.role)&&typeof item.text==='string')
    .slice(-40).map(({text,role})=>({role,text:text.slice(0,1500)}));
}

export function majedLocalReply(question,english){
  const i=english?1:0;
  const text=question.trim();
  const codes=identify(text);
  if(codes.length)return diagnosis(text,english);
  if(/^(?:(?:hi|hello|hey)(?: majed)?|(?:مرحب[ًاا]?|السلام عليكم|هلا)(?: ماجد)?)\s*[!.؟]*$/iu.test(text))
    return ['هلا، معك ماجد. أرسل مواصفات جهازك واللعبة المستهدفة، أو اكتب رمز الخطأ الذي ظهر لك.','Hi, I’m Majed. Share your PC specs and target game, or tell me which error code you saw.'][i];
  if(/(?:temperature|virus|driver scan|حرارة|فيروس|فحص التعريفات)/iu.test(text))return limitsCopy[i];
  if(/(?:build|performance|upgrade|compatib|gpu|cpu|fps|تجميعة|ترقية|توافق|أداء|كرت|معالج)/iu.test(text))
    return ['أرسل أسماء المعالج وكرت الشاشة وحجم الذاكرة واللعبة ودقة العرض المستهدفة. أقدر أساعدك بمراجعتها، وتقدر تفتح أداة توافق الألعاب من قسم صحة الجهاز.','Share your CPU, GPU, RAM, target game, and resolution. I can help review them. Game compatibility is available under Device health.'][i];
  return '';
}

export function mountIntelligence({get,say,navigate,openLina,show,runHealth,setLinaThread,toolbox,canChat,imageWorkflow,focusLinaImage}){
  const root=get('sb-intelligence'), panel=get('sbi-panel'), body=get('sbi-panel-content'), message=get('sbi-panel-status');
  const dialog=get('lina'), majed=get('sbi-majed'), chat=get('sbi-majed-chat'), input=get('sbi-majed-input');
  let view='',activePanel='',majedMessages=[],savedThread,majedController,majedContext;
  let majedConsent=false, draft='',reminderTimer,majedImageMode=null;
  const majedStatus=get('sbi-majed-status');
  const majedStop=get('sbi-majed-stop');
  const majedAttachment=get('sbi-majed-attachment');
  const majedFile=get('sbi-majed-file');
  majedAttachment.accept=fileTypes;
  function clearMajedAttachment(){
    majedAttachment.value='';
    majedFile.hidden=true;
  }
  get('sbi-majed-clear-file').onclick=clearMajedAttachment;
  majedAttachment.addEventListener('change',async()=>{
    const file=majedAttachment.files[0];
    if(!file){majedFile.hidden=true;return;}
    if(/^image\/(?:png|jpeg|webp)$/.test(file.type)&&file.size<=8000000){
      get('sbi-majed-file-name').textContent=file.name;
      majedFile.hidden=false;
      return;
    }
    clearMajedAttachment();
    try{
      const {storeLocalFile}=await import('./intelligence-files.js');
      await storeLocalFile(file);
      addMajed('assistant',say('حُفظ الملف في مكتبتك المحلية.','The file was saved in your local library.'));
    }catch{
      addMajed('assistant',say('تعذّر إرفاق الملف. تحقّق من الصيغة أو الحجم (حتى 8 ميغابايت).','Could not attach the file. Check its format and size (up to 8 MB).'));
    }
  });
  const majedImageContext={
    chat,append:addMajed,attachment:()=>majedAttachment.files[0],
    status:text=>appendMessage(chat,'majed','assistant',text),
    complete:(line,text)=>{line.textContent=text;rememberMajed('assistant',text);},
    focus:mode=>{
      majedImageMode=mode;
      input.placeholder=mode==='edit'?say('صف التعديل المطلوب…','Describe the edit…'):say('صف الصورة أو التعديل…','Describe the image or edit…');
      input.focus();
    }
  };

  function updateMajedStatus(){
    majedStatus.textContent=majedController?say('يفكّر…','Thinking…'):
      say('جاهز للكتابة. صوت ماجد الرجولي بانتظار الاختبار والاعتماد.','Ready to type. Majed’s male voice awaits testing and approval.');
    majedStop.disabled=!majedController;
  }
  const t=([ar,en])=>say(ar,en);
  const lang=()=>document.documentElement.lang==='en';
  const make=(tag,text='',klass='')=>{
    const element=document.createElement(tag);
    if(klass)element.className=klass;
    element.textContent=text;
    return element;
  };
  const button=(label,action)=>{
    const element=make('button',label);
    element.type='button';
    element.addEventListener('click',action);
    return element;
  };
  const current=()=>view==='majed'?'majed':'lina';

  function updateLanguage(){
    updateMajedStatus();
    for(const element of [...root.querySelectorAll('[data-sbi-label]'),...dialog.querySelectorAll('[data-sbi-label]')]){
      element.dataset.sbiArabicLabel??=element.getAttribute('aria-label');
      const label=say(element.dataset.sbiArabicLabel,element.dataset.sbiLabel);
      element.setAttribute('aria-label',label);
      element.title=label;
    }
    for(const element of [input,get('sbi-hub-input')]){
      element.placeholder=say('اكتب رسالتك هنا…','Write your message…');
      element.setAttribute('aria-label',say('رسالتك','Your message'));
    }
    get('sbi-panel').querySelector('[data-close]').setAttribute('aria-label',say('إغلاق','Close'));
    if(panel.open&&['settings','conversations','favorites'].includes(activePanel))openPanel(activePanel);
    if(!composerTools.hidden)renderTools();
  }

  function reportStatus(text){message.textContent=text;}
  function opening(name,label){
    activePanel=name;
    body.replaceChildren();
    reportStatus('');
    get('sbi-panel-title').textContent=label;
    if(!panel.open)panel.showModal();
  }

  function rememberMajed(role,text){majedMessages=[...majedMessages,{role,text}].slice(-40);}
  function addMajed(role,text,recordTime=true){
    rememberMajed(role,text);
    const line=appendMessage(chat,'majed',role,text,{recordTime});
    while(chat.childElementCount>40)chat.firstElementChild.remove();
    get('sbi-majed-welcome').hidden=true;
    chat.scrollTop=chat.scrollHeight;
    return line;
  }

  function restoreMajed(turns){
    majedController?.abort();
    imageWorkflow.reset(chat);
    majedImageMode=null;
    clearMajedAttachment();
    majedContext=undefined;
    majedMessages=[];
    chat.replaceChildren();
    get('sbi-majed-welcome').hidden=false;
    for(const turn of safeMessages(turns))addMajed(turn.role,turn.text,false);
  }

  function newChat(persona){
    if(persona==='majed')restoreMajed([]);
    else setLinaThread([]);
    savedThread=undefined;
    navigate(routeFor[persona]);
  }

  function renderConversation(viewName){
    const favored=viewName==='favorites';
    opening(viewName,say(favored?'المفضلة':'المحادثات',favored?'Favorites':'Conversations'));
    body.append(make('p',t(alertCopy)));
    const list=make('ul');
    const records=loadList(conversationKey).filter(x=>typeof x.id==='string'&&['lina','majed'].includes(x.persona));
    const persona=current();
    const save=()=>{
      if(persona==='lina'&&get('lina-private').checked){reportStatus(say('أوقف الوضع الخاص قبل حفظ المحادثة.','Turn off private mode before saving the chat.'));return;}
      const turns=persona==='majed'?safeMessages(majedMessages):safeMessages([...get('chat').querySelectorAll('p.user,p.assistant')]
        .filter(line=>!line.dataset.interrupted).map(line=>({role:line.classList.contains('user')?'user':'assistant',text:line.textContent})));
      if(!turns.length){reportStatus(say('ابدأ محادثة أولًا.','Start a chat first.'));return;}
      const old=records.find(x=>x.id===savedThread&&x.persona===persona);
      const item={id:old?.id??crypto.randomUUID(),persona,turns,star:old?.star===true,title:turns.find(x=>x.role==='user')?.text.slice(0,75)??persona};
      if(records.length>=20&&!old){reportStatus(say('احذف محادثة قديمة لحفظ محادثة جديدة.','Remove a saved chat to make room.'));return;}
      if(!saveList(conversationKey,[item,...records.filter(x=>x.id!==item.id)])){reportStatus(say('تعذّر الحفظ المحلي.','Local saving failed.'));return;}
      savedThread=item.id;
      renderConversation(viewName);
    };
    if(!favored)body.append(button(say('احفظ المحادثة الحالية','Save current chat'),save));
    for(const item of records.filter(r=>!favored||r.star)){
      const row=make('li');
      const actions=make('div','','sbi-actions');
      row.append(make('strong',(item.persona==='majed'?say('ماجد','Majed'):say('لينا','Lina'))+' — '+item.title),actions);
      actions.append(button(say('افتح','Open'),()=>{
        if(item.persona==='majed')restoreMajed(item.turns);else setLinaThread(item.turns);
        savedThread=item.id;panel.close();navigate(routeFor[item.persona]);
      }),button(item.star?say('إزالة من المفضلة','Unfavorite'):say('إضافة إلى المفضلة','Favorite'),()=>{
        item.star=!item.star;if(saveList(conversationKey,records))renderConversation(viewName);
      }),button(say('تصدير','Export'),async()=>{
        const {saveLocal}=await import('./intelligence-files.js');
        saveLocal(new Blob([JSON.stringify({assistant:item.persona,messages:safeMessages(item.turns)},null,2)],{type:'application/json'}),'saudi-byte-chat.json');
      }),button(say('حذف','Delete'),()=>{
        if(!confirm(say('حذف هذه المحادثة المحفوظة على هذا المتصفح؟','Delete this saved chat from this browser?')))return;
        if(saveList(conversationKey,records.filter(x=>x.id!==item.id)))renderConversation(viewName);
      }));
      list.append(row);
    }
    if(!list.children.length)list.append(make('li',say('لا توجد محادثات هنا بعد.','No chats here yet.')));
    body.append(list);
  }

  async function library(){
    opening('library',say('المكتبة الشخصية','Personal library'));
    body.append(make('p',t(alertCopy)));
    const file=make('input');file.type='file';file.accept=fileTypes;
    file.setAttribute('aria-label',say('اختر ملفًا لحفظه محليًا','Choose a file to save locally'));
    body.append(file,make('p',say('الملف الواحد حتى 8 ميغابايت. يدعم الصور والمستندات النصية وPDF وWord وExcel والعروض.','Up to 8 MB per file. Supports images, text, PDF, Word, Excel and presentations.')));
    try{
      const {listLocalFiles,storeLocalFile,removeLocalFile,saveLocal}=await import('./intelligence-files.js');
      if(activePanel!=='library'||!panel.open)return;
      const list=make('ul');
      file.addEventListener('change',async()=>{
        try{await storeLocalFile(file.files[0]);if(panel.open&&activePanel==='library')await library();}
        catch{reportStatus(say('تعذّر الحفظ. راجع صيغة الملف ومساحة التخزين.','Could not save the file. Check its format and storage limits.'));}
      });
      for(const item of await listLocalFiles()){
        const row=make('li',item.name+' · '+Math.ceil(item.blob.size/1024)+' KB');
        row.append(button(say('تنزيل','Download'),()=>saveLocal(item.blob,item.name)),
          button(say('حذف','Delete'),async()=>{
            if(!confirm(say('حذف نسخة الملف المحفوظة على هذا المتصفح؟','Delete this file copy from this browser?')))return;
            try{await removeLocalFile(item.id);if(panel.open&&activePanel==='library')await library();}
            catch{reportStatus(say('تعذّر الحذف المحلي.','Local removal failed.'));}
          }));
        list.append(row);
      }
      if(panel.open&&activePanel==='library')body.append(list);
    }catch{reportStatus(say('التخزين المحلي للملفات غير متاح.','Local file storage is unavailable.'));}
  }

  function documentEditor(){
    opening('documents',say('محرر المستندات المحلي','Local document editor'));
    const area=make('textarea');area.maxLength=22000;area.dir='auto';area.value=draft;
    area.setAttribute('aria-label',say('نص المستند','Document text'));
    area.addEventListener('input',()=>{draft=area.value;});
    body.append(make('p',say('اكتب النص محليًا. استخدم Tab بين أعمدة Excel عند لصق جدول، وسطرًا من ثلاث شرطات بين الشرائح.','Write locally. Paste tab-separated cells for Excel; separate slides with a line of three dashes.')),area);
    const actions=make('div','','sbi-actions');
    for(const [format,label,mime] of [
      ['docx','Word','application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
      ['xlsx','Excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
      ['pptx',say('العروض','PowerPoint'),'application/vnd.openxmlformats-officedocument.presentationml.presentation'],
      ['txt',say('نص','Text'),'text/plain;charset=utf-8']
    ]){
      actions.append(button(label,async()=>{
        try{
          const {officeFile,saveLocal}=await import('./intelligence-files.js');
          if(!area.value.trim())throw Error('empty');
          saveLocal(new Blob([format==='txt'?area.value:officeFile(format,area.value)],{type:mime}),'saudi-byte.'+format);
          reportStatus(say('تم تجهيز الملف محليًا.','File prepared locally.'));
        }catch{reportStatus(say('أدخل نصًا صالحًا للتصدير.','Enter text to export.'));}
      }));
    }
    actions.append(button(say('طباعة أو حفظ PDF','Print or save PDF'),()=>{
      if(!area.value.trim()){reportStatus(say('اكتب نصًا أولًا.','Enter some text first.'));return;}
      const print=get('workspace-print');
      print.querySelector('pre').textContent=area.value;
      document.body.dataset.nexusPrint='workspace';
      window.addEventListener('afterprint',()=>{
        delete document.body.dataset.nexusPrint;
        print.querySelector('pre').replaceChildren();
      },{once:true});
      window.print();
    }));
    body.append(actions);
  }

  function drawing(){
    opening('design',say('الرسم المحلي','Local drawing'));
    const canvas=make('canvas');canvas.width=740;canvas.height=410;
    canvas.setAttribute('aria-label',say('لوحة الرسم','Drawing canvas'));
    const ctx=canvas.getContext('2d');
    if(!ctx){reportStatus(say('الرسم غير مدعوم هنا.','Drawing is unavailable in this browser.'));return;}
    const clear=()=>{ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);};
    clear();
    let previous,stroke;
    const point=e=>{
      const box=canvas.getBoundingClientRect();
      return [(e.clientX-box.left)*canvas.width/box.width,(e.clientY-box.top)*canvas.height/box.height];
    };
    canvas.addEventListener('pointerdown',e=>{
      if(stroke!==undefined)return;
      previous=ctx.getImageData(0,0,canvas.width,canvas.height);
      stroke=e.pointerId;canvas.setPointerCapture(stroke);
      ctx.beginPath();ctx.moveTo(...point(e));
    });
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerId!==stroke)return;
      ctx.lineWidth=4;ctx.lineCap='round';ctx.strokeStyle='#be071c';
      ctx.lineTo(...point(e));ctx.stroke();
    });
    canvas.addEventListener('lostpointercapture',()=>{stroke=undefined;});
    body.append(canvas,button(say('تراجع','Undo'),()=>{if(previous){ctx.putImageData(previous,0,0);previous=undefined;}}),
      button(say('امسح اللوحة','Clear canvas'),()=>{previous=ctx.getImageData(0,0,canvas.width,canvas.height);clear();}),
      button(say('نزّل الرسم','Download drawing'),async()=>{
        const {saveLocal}=await import('./intelligence-files.js');
        canvas.toBlob(blob=>{if(blob)saveLocal(blob,'saudi-byte-drawing.png');},'image/png');
      }));
  }

  function dueReminder(){
    const list=loadList(reminderKey), now=Date.now();
    const due=list.filter(item=>!item.done&&Number.isFinite(item.at)&&item.at<=now);
    if(!due.length)return;
    const status=get('sbi-reminder-announcement');
    status.hidden=false;
    status.textContent=say('تذكير: ','Reminder: ')+due.map(x=>x.title).join(' • ');
    for(const item of due)item.done=true;
    saveList(reminderKey,list);
    if(activePanel==='reminders'&&panel.open)reminders();
  }

  function reminders(){
    opening('reminders',say('التذكيرات المحلية','Local reminders'));
    body.append(make('p',say('تظهر التذكيرات أثناء بقاء هذه الصفحة مفتوحة.','Reminders appear while this page stays open.')));
    const records=loadList(reminderKey);
    const form=make('form'),title=make('input'), time=make('input'), add=make('button',say('أضف تذكيرًا','Add reminder'));
    title.required=true;title.maxLength=120;title.placeholder=say('اسم التذكير','Reminder title');
    title.setAttribute('aria-label',title.placeholder);
    time.type='datetime-local';time.required=true;time.setAttribute('aria-label',say('موعد التذكير','Reminder time'));
    add.type='submit';
    form.append(title,time,add);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const at=new Date(time.value).getTime();
      if(!Number.isFinite(at)||at<=Date.now()||!title.value.trim()||records.length>=20){reportStatus(say('اختر موعدًا في المستقبل واحفظ حتى 20 تذكيرًا.','Choose a future time and keep up to 20 reminders.'));return;}
      if(saveList(reminderKey,[...records,{id:crypto.randomUUID(),title:title.value.trim(),at,done:false}]))reminders();
    });
    body.append(form);
    const list=make('ul');
    for(const item of records.filter(x=>Number.isFinite(x.at))){
      const row=make('li',new Date(item.at).toLocaleString(lang()?'en':'ar')+' · '+item.title+(item.done?say(' · ظهر',' · shown'):''));
      row.append(button(say('حذف','Delete'),()=>{if(saveList(reminderKey,records.filter(x=>x.id!==item.id)))reminders();}));
      list.append(row);
    }
    body.append(list,button(say('افتح لوحة المهام','Open task center'),()=>{panel.close();show('tasks');}));
  }

  const capabilities={
    verified:[['CHAT · LIVE','لينا: النص وHEART الإنجليزي؛ ماجد: نص','Lina: text and English HEART; Majed: text'],
      ['DOCUMENTS · SHEETS · SLIDES','تحرير وتصدير ملفات بسيطة محليًا','Simple editing and export on this device'],
      ['MEMORY · LIBRARY · TASKS · PRIVACY · OFFLINE','حفظ اختياري، ملفات، مهام وتذكيرات أثناء فتح الصفحة','Opt-in storage, files, tasks and reminders while the page is open'],
      ['COMMAND CENTER · STUDIO','لوحة المهام؛ رسم محلي وتحويل الصور','Task panel, local sketching and image conversion']],
    constrained:[['VISION · TRANSLATE · RESEARCH','تحليل وترجمة عبر المزوّد الحالي بموافقتك؛ بحث ويب ومصادر عامة','Analysis and translation via the current provider with consent; web and public sources'],
      ['PROJECTS · DIGITAL TWIN · SMART SHOPPER','مساحة العمل ومقارنة القطع والأسعار المنشورة','Workspace, parts comparison, and published prices'],
      ['TIME MACHINE · LEARN','تراجع عن آخر تعديل في الرسم؛ شرح عبر المحادثة','Undo the last drawing change; tutoring through chat']],
    unavailable:[['VIDEO · CONNECT · AGENTS · AUTOMATION · LIFE','توليد الفيديو والربط والوكلاء المستقلون والأتمتة الخلفية غير متاحة','Video generation, connectors, autonomous agents and background automation are unavailable'],
      ['DEEP RESEARCH · LIVE TRANSLATOR','لا تتوفر دراسة آلية ممتدة أو ترجمة فورية مثبتة في هذه النسخة','Autonomous deep research and verified live interpretation are unavailable'],
      ['VOICE','صوت ماجد وصوت لينا بالعربية غير متاحين في هذه النسخة','Majed voice and Arabic Lina voice are unavailable in this version']]
  };

  function settings(){
    opening('settings',say('الإعدادات','Settings'));
    const consent=make('input');consent.type='checkbox';consent.checked=majedConsent;
    consent.addEventListener('change',()=>{majedConsent=consent.checked;if(!majedConsent)majedController?.abort();});
    const label=make('label');label.append(consent,document.createTextNode(say(' أوافق على إرسال نص رسالتي وسياقها إلى مزوّد المحادثة الحالي لماجد.',' Allow Majed to send my message and conversation context to the existing chat provider.')));
    body.append(label,make('p',t(alertCopy)),make('p',say('صوت لينا HEART يدعم الإنجليزية. إغلاق الصفحة ينهي جلسة الميكروفون والتذكيرات.','Lina HEART is available in English. Closing this page ends microphone capture and reminders.')),
      button(say('إعدادات لينا','Lina settings'),()=>{panel.close();navigate('/ai/lina');get('lina-preferences').open=true;get('lina').classList.add('lina-settings-open');}));
    for(const [status,ar,en] of [['verified','تعمل ضمن النطاق الموضح','Available within this scope'],['constrained','مشروطة أو تجريبية','Conditional or experimental'],['unavailable','غير متاحة','Unavailable']]){
      const group=make('details');group.append(make('summary',say(ar,en)));
      const list=make('ul');
      for(const [name,ar,english] of capabilities[status]){
        const item=make('li');item.append(make('strong',name),document.createTextNode(' — '+say(ar,english)));list.append(item);
      }
      group.append(list);body.append(group);
    }
  }

  const tools=[
    ['attach','sbi-attach','إرفاق الصور والملفات','Attach images and files'],
    ['image','sbi-image','إنشاء وتعديل الصور','Create or edit images'],
    ['search','sbi-globe','بحث الويب','Web search'],
    ['research','search','البحث الموسع في المصادر العامة','Expanded public-source search'],
    ['documents','sbi-file','إنشاء وتحرير المستندات','Create and edit documents'],
    ['translate','sbi-translate','الترجمة','Translation'],
    ['health','sbi-screen','فحص المتصفح والجهاز','Browser and device check'],
    ['diagnosis','sbi-wrench','تشخيص الأعطال','Crash diagnosis'],
    ['games','game','الألعاب والأداء','Games and performance'],
    ['reminders','bell','المهام والتذكيرات','Tasks and reminders'],
    ['library','sbi-folder','المكتبة الشخصية','Personal library'],
    ['vision','sbi-image','تحليل صورة','Image analysis'],
    ['design','sbi-edit','الرسم والتصميم','Draw and design'],
    ['pdf','sbi-copy','دمج وتقسيم PDF','Merge and split PDF'],
    ['convert','sbi-retry','ضغط وتحويل الصور','Compress and convert images'],
    ['screen','sbi-screen','مشاركة لقطة شاشة','Share a screen capture'],
    ['projects','grid-menu','المشاريع ومساحة العمل','Projects and workspace'],
    ['upgrade','chip','مقارنة الترقيات والقطع','Compare upgrades and parts'],
    ['prices','sbi-file','مقارنة الأسعار المنشورة','Compare published prices'],
    ['learn','sbi-star','التعلم والشرح','Learn and explain']
  ];
  const composerTools=get('sbi-composer-tools');
  let toolTrigger=null;
  function closeTools(restoreFocus=false){
    if(!toolTrigger)return;
    toolTrigger.setAttribute('aria-expanded','false');
    composerTools.hidden=true;
    if(restoreFocus&&toolTrigger.isConnected)toolTrigger.focus();
    toolTrigger=null;
  }
  function renderTools(){
    composerTools.setAttribute('aria-label',say('الأدوات الذكية','Intelligence tools'));
    composerTools.dir=document.documentElement.dir;
    composerTools.replaceChildren(...tools.map(([name,icon,ar,en])=>{
      const item=button('',()=>{
        closeTools(true);
        action(name);
      });
      item.dataset.sbiTool=name;
      const label=make('span',say(ar,en));
      label.dir='auto';
      item.append(messageIcon(document,icon,''),label);
      return item;
    }));
  }
  function toggleTools(trigger){
    if(trigger===toolTrigger){closeTools(true);return;}
    closeTools();
    toolTrigger=trigger;
    renderTools();
    trigger.form.append(composerTools);
    composerTools.hidden=false;
    trigger.setAttribute('aria-expanded','true');
    composerTools.firstElementChild?.focus();
  }
  document.addEventListener('click',event=>{
    const trigger=event.target.closest('[data-sbi-tools-toggle]');
    if(trigger){toggleTools(trigger);return;}
    if(!composerTools.contains(event.target))closeTools();
  });
  document.addEventListener('focusin',event=>{
    if(toolTrigger&&event.target!==toolTrigger&&!composerTools.contains(event.target))closeTools();
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&toolTrigger){event.preventDefault();closeTools(true);}
  });
  composerTools.addEventListener('keydown',event=>{
    const buttons=[...composerTools.querySelectorAll('button')];
    const index=buttons.indexOf(document.activeElement);
    const next={ArrowDown:(index+1)%buttons.length,ArrowUp:(index+buttons.length-1)%buttons.length,Home:0,End:buttons.length-1}[event.key];
    if(next===undefined)return;
    event.preventDefault();
    buttons[next]?.focus();
  });

  function openPanel(name){
    if(!view)return;
    if(name==='conversations'||name==='favorites')renderConversation(name);
    else if(name==='files'||name==='library')void library();
    else if(name==='settings')settings();
    else if(name==='documents')documentEditor();
    else if(name==='design')drawing();
    else if(name==='reminders')reminders();
    else if(name==='new'){
      opening('new',say('محادثة جديدة','New chat'));
      body.append(button(say('لينا','Lina'),()=>{panel.close();newChat('lina');}),
        button(say('ماجد','Majed'),()=>{panel.close();newChat('majed');}));
    }
  }

  function action(value){
    if(['library','documents','design','reminders'].includes(value)){openPanel(value);return;}
    if(value==='health'){
      opening('health',say('فحص المتصفح والجهاز','Browser and device check'));
      body.append(make('p',say('بموافقتك يفحص المتصفح الأنوية المنطقية والذاكرة التقريبية والرسومات وتخزين الموقع وزمن الاتصال.','With your confirmation, the browser checks logical threads, estimated memory, graphics, site storage and connection latency.')),make('p',t(limitsCopy)));
      const run=button(say('أوافق، ابدأ الفحص','Run browser check'),async()=>{
        run.disabled=true;
        reportStatus(say('جارٍ الفحص…','Running check…'));
        try{const result=await runHealth();if(activePanel==='health'&&panel.open)reportStatus(result||say('تعذّر إكمال الفحص.','The check did not complete.'));}
        finally{run.disabled=false;}
      });
      body.append(run);return;
    }
    if(panel.open)panel.close();
    if(value==='diagnosis'){show('blackbox');return;}
    if(value==='search'||value==='research'){show('search');get('omni-research').checked=value==='research';return;}
    if(value==='pdf'||value==='convert'){toolbox(value==='pdf'?'pdf':'image');return;}
    if(value==='projects'||value==='prices'){
      show('omni-tools');
      const form=get(value==='prices'?'retail-form':'workspace-form');
      const details=form.closest('details');
      if(details)details.open=true;
      form.querySelector('input')?.focus();
      return;
    }
    if(value==='upgrade'){navigate('/#section=lab&tool=sb-compare');return;}
    if(value==='games'){navigate('/#section=health&tool=sb-compat');return;}
    if(value==='attach'&&view==='majed'){majedAttachment.click();return;}
    if(value==='image'){
      if(view==='majed')majedImageContext.focus('generate');
      else{navigate('/ai/lina');focusLinaImage('generate');}
      return;
    }
    if(value==='open-lina'){openLina();return;}
    navigate('/ai/lina');
    if(value==='voice'){get('lina-mic').focus();return;}
    if(value==='attach'||value==='vision'){
      if(value==='vision')get('lina-mode').value='vision';
      get('lina-live-file').click();
    }else if(value==='screen'){
      if(confirm(say('اختيار شاشة أو نافذة لالتقاط صورة واحدة. لن تُرسل إلا بموافقتك.','Choose a screen or window for one capture. It is sent only with your approval.')))get('lina-screen').click();
    }else if(value==='translate'){
      get('lina-mode').value='translate';
      get('lina-preferences').open=true;get('lina').classList.add('lina-settings-open');
      get('chat-input').focus();
    }else if(value==='learn'){
      get('chat-input').value=say('اشرح لي خطوة بخطوة: ','Explain step by step: ');
      get('chat-input').focus();
    }
  }

  root.addEventListener('click',event=>{
    const button=event.target.closest('button[data-sbi-view],button[data-sbi-action],a[data-sbi-action]');
    if(!button)return;
    event.preventDefault();
    if(button.dataset.sbiView)openPanel(button.dataset.sbiView);
    else action(button.dataset.sbiAction);
  });
  get('sbi-hub-form').addEventListener('submit',event=>{
    event.preventDefault();
    const field=get('sbi-hub-input'), question=field.value.trim();
    if(!question)return;
    field.value='';
    navigate('/ai/lina');
    get('chat-input').value=question;
    get('chat-form').requestSubmit();
  });

  majedStop.addEventListener('click',()=>majedController?.abort());
  get('sbi-majed-form').addEventListener('submit',async event=>{
    event.preventDefault();
    const question=input.value.trim().slice(0,1500);
    if(!question||majedController)return;
    const history=majedMessages.slice(-8);
    input.value='';
    addMajed('user',question);
    const imageOperation=imageWorkflow.classify(question,majedImageContext,majedImageMode);
    if(imageOperation){
      majedImageMode=null;
      input.placeholder=say('اكتب رسالتك هنا…','Write your message…');
      imageWorkflow.run(question,majedImageContext,{intent:imageOperation});
      return;
    }
    const controller=new AbortController();
    const previous=majedContext;
    majedContext=undefined;
    majedController=controller;
    updateMajedStatus();
    try{
      const site=await answerLinaSite(normalizeLinaTranscript(question.replace(/^(?:(?:hey|hi)\s+)?(?:Majed|ماجد)[\s,،:!]+/iu,'')),controller.signal,fetch,previous);
      controller.signal.throwIfAborted();
      if(site&&!site.unmatchedSection){
        const line=addMajed('assistant',site.text);
        majedContext=site.context;
        renderLinaSiteControls(site,{dialog,chat,after:line,isCurrent:()=>view==='majed'});
        return;
      }
      const local=majedLocalReply(question,lang());
      if(local){addMajed('assistant',local);return;}
      if(!majedConsent||!canChat()){
        addMajed('assistant',say('اكتب رمز العطل أو مواصفات جهازك للمراجعة المحلية. الأسئلة العامة تتطلب موافقتك على المزوّد من الإعدادات.','Enter an error code or device specs for local help. General questions require provider consent under Settings.'));
        return;
      }
      const response=await fetch('/api/sb-ai-beta',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.any([controller.signal,AbortSignal.timeout(27000)]),
        body:JSON.stringify({question,history,lang:lang()?'en':'ar',mode:'omni',persona:'majed',consent:true,web:false,omniProfile:{mode:'fast',tone:'concise'}})});
      if(!response.ok)throw Error('provider');
      const data=await response.json();
      if(typeof data.answer!=='string'||!data.answer.trim())throw Error('reply');
      addMajed('assistant',data.answer.slice(0,1500));
    }catch{
      if(!controller.signal.aborted)addMajed('assistant',say('تعذّر إكمال الرد. أدوات الموقع المحلية ما زالت متاحة.','Could not finish that reply. Local site tools remain available.'));
    }finally{
      if(majedController===controller)majedController=undefined;
      updateMajedStatus();
    }
  });

  get('nexus-language').addEventListener('click',updateLanguage);
  return {
    sync(next){
      if(view===next)return;
      closeTools();
      view=next;
      root.hidden=!view;
      if(view)document.body.dataset.sbIntelligence=view;else delete document.body.dataset.sbIntelligence;
      for(const [id,route] of [['sbi-chooser','choose'],['sbi-lina-space','lina'],['sbi-majed','majed']])get(id).hidden=view!==route;
      for(const link of document.querySelectorAll('[data-sbi-nav]')){
        if(view)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
      }
      if(view==='lina')openLina();
      else if(dialog.open){
        if(dialog.dataset.realtimeSession==='active'){if(!dialog.classList.contains('lina-mini'))get('lina-float').click();}
        else dialog.close();
      }
      if(view!=='majed')majedController?.abort();
      if(!view&&panel.open)panel.close();
      if(view&&!reminderTimer){dueReminder();reminderTimer=setInterval(dueReminder,30000);}
      updateLanguage();
    },
    reportWave(samples){
      if(!view||document.hidden)return;
      const points=samples?Array.from({length:64},(_,i)=>{
        const sample=samples?.[Math.floor(i*(samples.length-1)/63)]??0;
        return (i*2)+','+(16-Math.max(-13,Math.min(13,sample*90)));
      }).join(' '):'0,16 126,16';
      for(const wave of document.querySelectorAll('.sbi-voice-polyline'))wave.setAttribute('points',points);
    }
  };
}
