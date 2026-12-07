import {mountInlineTools} from './intelligence-tools.mjs';
import {mountSpace,storeSpaceBlob} from './intelligence-space.mjs';
import {mountAttachment} from './intelligence-attachment.mjs';
import {legacyConversationKey} from './omni-history.js';
import {appendMessage,messageIcon} from './intelligence-message.mjs';
import {answerLinaSite,renderLinaSiteControls,normalizeLinaTranscript} from './lina-site.mjs';
import {diagnosis,identify} from './blackbox-pro.mjs';

export const intelligenceRoutes=Object.freeze({'/ai':'choose','/ai/lina':'lina','/ai/majed':'majed','/ai/space':'space'});
const routeFor={lina:'/ai/lina',majed:'/ai/majed'};
const conversationKey='sb-intelligence-conversations-v1';
const reminderKey='sb-intelligence-reminders-v1';
const fileTypes='.pdf,.jpg,.jpeg,.png,.webp,.txt,.tsv,.docx,.xlsx,.pptx';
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

export function mountIntelligence({get,say,navigate,openLina,show,runHealth,setLinaThread,openLinaSettings,canChat,imageWorkflow,linaImageContext,attachLina}){
  const root=get('sb-intelligence'), panel=get('sbi-panel'), body=get('sbi-panel-content'), message=get('sbi-panel-status');
  const dialog=get('lina'), majed=get('sbi-majed'), chat=get('sbi-majed-chat'), input=get('sbi-majed-input');
  let view='',activePanel='',lastPersona='lina',majedMessages=[],savedThread={},majedController,majedContext;
  let majedConsent=false,reminderTimer,majedImageMode=null;
  const majedStatus=get('sbi-majed-status');
  const majedStop=get('sbi-majed-stop');
  const majedAttachment=get('sbi-majed-attachment');
  const majedFile=get('sbi-majed-file');
  majedAttachment.accept=fileTypes;
  const majedFileUI=mountAttachment({input:majedAttachment,root:majedFile,say,limit:20*1024*1024,
    save:(file,notice)=>storeSpaceBlob(file,file.name,notice,say)});
  const clearMajedAttachment=majedFileUI.clear;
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

  let dictation=null,dictationPending=false;
  const dictationButton=get('sbi-majed-dictation');
  dictationButton.onclick=async()=>{
    if(dictation){dictation.abort();return;}
    if(dictationPending)return;
    if(dialog.dataset.realtimeSession==='active'){
      majedStatus.textContent=say('جلسة لينا الصوتية نشطة. ارجع إليها من الهيدر لإنهائها قبل استخدام إملاء ماجد.','Lina’s voice session is active. Return to it using the header and end it before dictating to Majed.');
      return;
    }
    const Speech=globalThis.SpeechRecognition??globalThis.webkitSpeechRecognition;
    const language=say('ar-SA','en-US');
    if(!Speech?.available||!('processLocally' in Speech.prototype)){
      majedStatus.textContent=say('الإملاء المحلي غير متاح على هذا المتصفح. اكتب الطلب مباشرة.','On-device dictation is unavailable in this browser. Type your request instead.');
      return;
    }
    dictationPending=true;
    try{
      if(await Speech.available({langs:[language],processLocally:true})!=='available'){
        majedStatus.textContent=say('حزمة الإملاء المحلية لهذه اللغة غير متاحة على الجهاز.','This language pack for on-device dictation is unavailable.');
        return;
      }
      if(view!=='majed'||dialog.dataset.realtimeSession==='active'||!confirm(say('تشغيل الميكروفون لإملاء طلب واحد على جهازك؟','Use your microphone for a single on-device dictation?')))return;
      const session=new Speech();
      session.lang=language;
      session.processLocally=true;
      session.interimResults=false;
      session.onresult=event=>{
        if(dictation!==session||view!=='majed')return;
        const text=event.results[0]?.[0]?.transcript?.trim();
        if(text){input.value=text;input.form.requestSubmit();}
      };
      session.onend=()=>{
        if(dictation===session){dictation=null;dictationButton.setAttribute('aria-pressed','false');updateMajedStatus();}
      };
      session.onerror=()=>{
        if(dictation===session){dictation=null;dictationButton.setAttribute('aria-pressed','false');}
        majedStatus.textContent=say('تعذّر إملاء الطلب محليًا. تحقّق من إذن الميكروفون.','On-device dictation failed. Check microphone permission.');
      };
      dictation=session;
      dictationButton.setAttribute('aria-pressed','true');
      session.start();
      updateMajedStatus();
    }catch{
      dictation=null;
      dictationButton.setAttribute('aria-pressed','false');
      majedStatus.textContent=say('تعذّر بدء الإملاء المحلي.','On-device dictation could not start.');
    }finally{dictationPending=false;}
  };

  function updateMajedStatus(){
    majedStatus.textContent=majedController?say('يفكّر…','Thinking…'):dictation?say('الإملاء المحلي قيد الاستماع…','Listening for on-device dictation…'):
      say('جاهز للكتابة.','Ready to type.');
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
  const current=()=>lastPersona;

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
    if(panel.open&&['settings','favorites','conversations','files'].includes(activePanel))openPanel(activePanel);
    if(view==='space')renderSpace();
    majedFileUI.refresh();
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
    inlineTools.reset(majedImageContext);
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
    delete savedThread[persona];
    navigate(routeFor[persona]);
  }

  const storedChats=()=>loadList(conversationKey).filter(x=>typeof x?.id==='string'&&typeof x.title==='string'&&['lina','majed'].includes(x.persona)&&Array.isArray(x.turns));
  const legacyChats=()=>loadList(legacyConversationKey).filter(x=>typeof x?.id==='string'&&typeof x.title==='string'&&Array.isArray(x.turns));
  const conversationList=()=>[
    ...storedChats(),...legacyChats().map(x=>({...x,persona:'lina',id:'legacy:'+x.id}))
  ].map(item=>({...item,turns:safeMessages(item.turns)}));
  function changeConversation(id,patch){
    const legacy=id.startsWith('legacy:');
    const key=legacy?legacyConversationKey:conversationKey;
    const actualId=legacy?id.slice(7):id;
    const records=legacy?legacyChats():storedChats();
    return saveList(key,patch?records.map(x=>x.id===actualId?{...x,...patch}:x):records.filter(x=>x.id!==actualId));
  }
  function openConversation(item){
    if(item.persona==='lina'&&get('lina-private').checked){
      reportStatus(say('أوقف المحادثة الخاصة قبل فتح محادثة محفوظة.','End private mode before opening a saved chat.'));
      return;
    }
    if(item.persona==='lina'&&dialog.dataset.realtimeSession==='active'&&
      !confirm(say('فتح محادثة محفوظة ينهي جلسة لينا الصوتية الحالية. هل تتابع؟','Opening a saved chat ends Lina’s current voice session. Continue?')))return;
    if(item.persona==='majed')restoreMajed(item.turns);else setLinaThread(item.turns);
    savedThread[item.persona]=item.id;
    if(panel.open)panel.close();
    navigate(routeFor[item.persona]);
  }
  function saveConversation(notice){
    const persona=current();
    if(persona==='lina'&&get('lina-private').checked){notice.textContent=say('أوقف الوضع الخاص قبل الحفظ.','Turn off private mode before saving.');return false;}
    const turns=persona==='majed'?safeMessages(majedMessages):safeMessages([...get('chat').querySelectorAll('p.user,p.assistant')]
      .filter(line=>!line.dataset.interrupted).map(line=>({role:line.classList.contains('user')?'user':'assistant',text:line.textContent})));
    if(!turns.length){notice.textContent=say('ابدأ محادثة أولًا.','Start a chat first.');return false;}
    if(!confirm(say('تحفظ المحادثة على هذا المتصفح فقط. هل توافق؟','Save this conversation on this browser only?')))return false;
    const records=storedChats(),old=conversationList().find(x=>x.id===savedThread[persona]&&x.persona===persona);
    const item={id:old?.id??crypto.randomUUID(),persona,turns,star:old?.star===true,created:Date.now(),title:old?.title??turns.find(x=>x.role==='user')?.text.slice(0,75)??persona};
    if(records.length>=20&&!old){notice.textContent=say('احذف محادثة قديمة لحفظ محادثة جديدة.','Remove a saved chat to make room.');return false;}
    const saved=old?changeConversation(old.id,{turns,created:item.created}):saveList(conversationKey,[item,...records]);
    if(!saved){notice.textContent=say('تعذّر الحفظ المحلي.','Local saving failed.');return false;}
    savedThread[persona]=item.id;
    notice.textContent=say('حُفظت المحادثة محليًا.','Chat saved on this browser.');
    return true;
  }
  const libraryOptions={
    say,conversationList,openConversation,saveConversation,
    storageKeys:[conversationKey,legacyConversationKey,'sb-intelligence-projects-v1'],
    updateConversation:changeConversation,deleteConversation:id=>changeConversation(id,null),
    saveProjectReminder:(title,at)=>{
      const records=loadList(reminderKey);
      if(records.length>=20)return false;
      if(records.some(item=>item.title===title&&item.at===at))return true;
      return saveList(reminderKey,[...records,{id:crypto.randomUUID(),title,at,done:false}]);
    },
    openDraft:draft=>{
      const persona=current();
      if(panel.open)panel.close();
      navigate(routeFor[persona]);
      inlineTools.open('documents',persona==='majed'?majedImageContext:linaImageContext,{draft});
    },
    openProjectPage:id=>showSpace('project',id),
    localFile:file=>{
      const mime={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',pdf:'application/pdf',txt:'text/plain'};
      const type=mime[file.name.toLowerCase().split('.').at(-1)]||'application/octet-stream';
      const copy=new File([file.blob],file.name,{type});
      const persona=current();
      if(panel.open)panel.close();
      navigate(routeFor[persona]);
      if(persona==='majed')majedFileUI.select(copy);
      else attachLina(copy);
    }
  };
  const lists=mountSpace({...libraryOptions,opening,body,panel});
  const spacePage=get('sbi-space-page');
  const space=mountSpace({...libraryOptions,body:spacePage,panel:{get open(){return !spacePage.hidden;},addEventListener(){}},opening:()=>spacePage.replaceChildren()});
  let spaceCategory='all',spaceProjectId;
  function showSpace(category='all',projectId){
    spaceCategory=category;
    spaceProjectId=projectId;
    if(panel.open)panel.close();
    if(view==='space')renderSpace();
    else navigate('/ai/space');
  }
  function renderSpace(){
    if(spaceProjectId)void space.project(spaceProjectId);
    else void space.open('space',spaceCategory);
  }
  const inlineTools=mountInlineTools({say,runHealth,
    saveToSpace:(blob,name,notice,draft)=>storeSpaceBlob(blob,name,notice,say,draft),
    openSpace:()=>showSpace(),openProjects:()=>showSpace('project'),openReminders:reminders
  });

  function drawing(conversation){
    let target=body;
    if(conversation){
      target=make('section','','sbi-inline-tool');
      conversation.append('assistant',say('الرسم المحلي','Local drawing')).closest('.sbi-message-body').append(target);
    }else opening('design',say('الرسم المحلي','Local drawing'));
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
    target.append(canvas,button(say('تراجع','Undo'),()=>{if(previous){ctx.putImageData(previous,0,0);previous=undefined;}}),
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

  function reminders(prompt=''){
    opening('reminders',say('التذكيرات المحلية','Local reminders'));
    body.append(make('p',say('تظهر التذكيرات أثناء بقاء هذه الصفحة مفتوحة.','Reminders appear while this page stays open.')));
    const records=loadList(reminderKey);
    const form=make('form'),title=make('input'), time=make('input'), add=make('button',say('أضف تذكيرًا','Add reminder'));
    title.required=true;title.maxLength=120;title.value=prompt.slice(0,120);title.placeholder=say('اسم التذكير','Reminder title');
    title.setAttribute('aria-label',title.placeholder);
    time.type='datetime-local';time.required=true;time.setAttribute('aria-label',say('موعد التذكير','Reminder time'));
    add.type='submit';
    form.append(title,time,add);
    form.addEventListener('submit',event=>{
      event.preventDefault();
      const at=new Date(time.value).getTime();
      if(!Number.isFinite(at)||at<=Date.now()||!title.value.trim()||records.length>=20){reportStatus(say('اختر موعدًا في المستقبل واحفظ حتى 20 تذكيرًا.','Choose a future time and keep up to 20 reminders.'));return;}
      if(confirm(say('احفظ التذكير على هذا المتصفح؟','Save this reminder on this browser?'))&&saveList(reminderKey,[...records,{id:crypto.randomUUID(),title:title.value.trim(),at,done:false}]))reminders();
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

  function settings(){
    opening('settings',say('الإعدادات','Settings'));
    const consent=make('input');consent.type='checkbox';consent.checked=majedConsent;
    consent.addEventListener('change',()=>{majedConsent=consent.checked;if(!majedConsent)majedController?.abort();});
    const label=make('label');label.append(consent,document.createTextNode(say(' أوافق على إرسال نص رسالتي وسياقها إلى مزوّد المحادثة الحالي لماجد.',' Allow Majed to send my message and conversation context to the existing chat provider.')));
    body.append(label,make('p',t(alertCopy)),make('p',say('صوت لينا HEART يدعم الإنجليزية. إغلاق الصفحة ينهي جلسة الميكروفون والتذكيرات.','Lina HEART is available in English. Closing this page ends microphone capture and reminders.')),
      button(say('إعدادات لينا','Lina settings'),()=>{panel.close();navigate('/ai/lina');openLinaSettings();}));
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
    if(['conversations','favorites','files'].includes(name))void lists.open(name);
    else if(name==='library')showSpace();
    else if(name==='settings')settings();
    else if(name==='design')drawing();
    else if(name==='reminders')reminders();
    else if(name==='new'){
      opening('new',say('محادثة جديدة','New chat'));
      body.append(button(say('لينا','Lina'),()=>{panel.close();newChat('lina');}),
        button(say('ماجد','Majed'),()=>{panel.close();newChat('majed');}));
    }
  }

  function action(value){
    if(panel.open)panel.close();
    if(value==='attach'&&view==='majed'){majedAttachment.click();return;}
    if(value==='image'){
      if(view==='majed')majedImageContext.focus('generate');
      else{navigate('/ai/lina');linaImageContext.focus('generate');}
      return;
    }
    if(value==='open-lina'){openLina();return;}
    if(view==='choose'&&!['library','projects','reminders'].includes(value))navigate('/ai/lina');
    const ctx=current()==='majed'?majedImageContext:linaImageContext;
    if(value==='design'){drawing(ctx);return;}
    if(inlineTools.open(value,ctx))return;
    if(value==='voice'){get('lina-mic').focus();return;}
    if(value==='attach')get('attachment').click();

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
    if(inlineTools.route(question,majedImageContext))return;
    const imageOperation=imageWorkflow.classify(question,majedImageContext,majedImageMode);
    if(imageOperation){
      majedImageMode=null;
      input.placeholder=say('اكتب رسالتك هنا…','Write your message…');
      imageWorkflow.run(question,majedImageContext,{intent:imageOperation});
      return;
    }
    const file=majedAttachment.files[0];
    if(file){
      try{
        let text='';
        if(/\.(?:docx|xlsx|pptx)$/i.test(file.name)){
          const {previewOffice}=await import('./intelligence-processing.mjs');
          text=await previewOffice(file,file.name);
        }else if(/\.(?:txt|tsv)$/i.test(file.name))text=(await file.slice(0,12000).text()).trim();
        if(!text){
          addMajed('assistant',say('لا تتوفر قراءة نصية لهذا المرفق في ماجد. استخدم أداة PDF للدمج واستخراج الصفحات، أو احفظه في الملفات للمعاينة.','Majed cannot read this attachment as text. Use the PDF tool to merge or extract pages, or save it to Files to preview it.'));
          return;
        }
        const report=addMajed('assistant',say('النص المستخرج محليًا من ','Text extracted locally from ')+file.name);
        report.closest('.sbi-message-body').append(make('pre',text.slice(0,12000)));
      }catch{addMajed('assistant',say('تعذّرت قراءة المرفق المحلي.','Could not read the local attachment.'));}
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
    routeLina:(question,options)=>inlineTools.route(question,linaImageContext,options),
    resetLinaTools:()=>inlineTools.reset(linaImageContext),
    openTool:(kind)=>inlineTools.open(kind,linaImageContext),
    sync(next){
      if(view===next)return;
      closeTools();
      if(view==='space'){space.close();spaceProjectId=undefined;}
      view=next;
      if(view==='lina'||view==='majed')lastPersona=view;
      if(panel.open)panel.close();
      root.hidden=!view;
      if(view)document.body.dataset.sbIntelligence=view;else delete document.body.dataset.sbIntelligence;
      for(const [id,route] of [['sbi-chooser','choose'],['sbi-lina-space','lina'],['sbi-majed','majed'],['sbi-space-page','space']])get(id).hidden=view!==route;
      for(const link of document.querySelectorAll('[data-sbi-nav]')){
        if(view)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
      }
      if(view==='lina')openLina();
      else if(dialog.open){
        if(dialog.dataset.realtimeSession==='active'){if(!dialog.classList.contains('lina-mini'))get('lina-float').click();}
        else dialog.close();
      }
      if(view!=='majed'){majedController?.abort();dictation?.abort();}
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
