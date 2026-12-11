import {mountInlineTools} from './intelligence-tools.mjs';
import {mountSpace,storeSpaceBlob} from './intelligence-space.mjs';
import {legacyConversationKey} from './omni-history.js';
import {messageIcon} from './intelligence-message.mjs';

export const intelligenceRoutes=Object.freeze({'/ai':'lina','/ai/lina':'lina','/ai/space':'space'});
const linaRoute='/ai/lina';
const conversationKey='sb-intelligence-conversations-v1';
const reminderKey='sb-intelligence-reminders-v1';
const alertCopy=['الملفات والمحادثات المحفوظة هنا على هذا المتصفح فقط. امسحها من اللوحة أو صدّرها قبل مسح بيانات الموقع.','Saved files and chats stay in this browser. Remove or export them here before clearing site data.'];

function loadList(key){
  try{const records=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(records)?records:[];}catch{return [];}
}
function saveList(key,list){try{localStorage.setItem(key,JSON.stringify(list));return true;}catch{return false;}}
function safeMessages(messages){
  return (Array.isArray(messages)?messages:[]).filter(item=>['user','assistant'].includes(item?.role)&&typeof item.text==='string')
    .slice(-40).map(({text,role})=>({role,text:text.slice(0,1500)}));
}

export function mountIntelligence({get,say,navigate,openLina,show,runHealth,setLinaThread,openLinaSettings,linaImageContext,attachLina}){
  const root=get('sb-intelligence'), panel=get('sbi-panel'), body=get('sbi-panel-content'), message=get('sbi-panel-status');
  const dialog=get('lina');
  let view='',activePanel='',savedThread,reminderTimer;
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

  function updateLanguage(){
    for(const element of [...root.querySelectorAll('[data-sbi-label]'),...dialog.querySelectorAll('[data-sbi-label]')]){
      element.dataset.sbiArabicLabel??=element.getAttribute('aria-label');
      const label=say(element.dataset.sbiArabicLabel,element.dataset.sbiLabel);
      element.setAttribute('aria-label',label);
      element.title=label;
    }
    get('chat-input').placeholder=say('اكتب رسالتك هنا…','Write your message…');
    get('sbi-panel').querySelector('[data-close]').setAttribute('aria-label',say('إغلاق','Close'));
    if(panel.open&&['settings','favorites','conversations','files'].includes(activePanel))openPanel(activePanel);
    if(view==='space')renderSpace();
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

  function newChat(){
    setLinaThread([]);
    savedThread=undefined;
    navigate(linaRoute);
    openLina();
  }

  const storedChats=()=>loadList(conversationKey).filter(x=>typeof x?.id==='string'&&typeof x.title==='string'&&x.persona==='lina'&&Array.isArray(x.turns));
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
    setLinaThread(item.turns);
    savedThread=item.id;
    if(panel.open)panel.close();
    navigate(linaRoute);
  }
  function saveConversation(notice){
    if(get('lina-private').checked){notice.textContent=say('أوقف الوضع الخاص قبل الحفظ.','Turn off private mode before saving.');return false;}
    const turns=safeMessages([...get('chat').querySelectorAll('p.user,p.assistant')]
      .filter(line=>!line.dataset.interrupted).map(line=>({role:line.classList.contains('user')?'user':'assistant',text:line.textContent})));
    if(!turns.length){notice.textContent=say('ابدأ محادثة أولًا.','Start a chat first.');return false;}
    if(!confirm(say('تحفظ المحادثة على هذا المتصفح فقط. هل توافق؟','Save this conversation on this browser only?')))return false;
    const records=storedChats(),old=conversationList().find(x=>x.id===savedThread);
    const item={id:old?.id??crypto.randomUUID(),persona:'lina',turns,star:old?.star===true,created:Date.now(),title:old?.title??turns.find(x=>x.role==='user')?.text.slice(0,75)??'Lina'};
    if(records.length>=20&&!old){notice.textContent=say('احذف محادثة قديمة لحفظ محادثة جديدة.','Remove a saved chat to make room.');return false;}
    const saved=old?changeConversation(old.id,{turns,created:item.created}):saveList(conversationKey,[item,...records]);
    if(!saved){notice.textContent=say('تعذّر الحفظ المحلي.','Local saving failed.');return false;}
    savedThread=item.id;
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
        if(panel.open)panel.close();
      navigate(linaRoute);
      inlineTools.open('documents',linaImageContext,{draft});
    },
    openProjectPage:id=>showSpace('project',id),
    localFile:file=>{
      const mime={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',pdf:'application/pdf',txt:'text/plain'};
      const type=mime[file.name.toLowerCase().split('.').at(-1)]||'application/octet-stream';
      const copy=new File([file.blob],file.name,{type});
        if(panel.open)panel.close();
      navigate(linaRoute);
      attachLina(copy);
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
    body.append(make('p',t(alertCopy)),
      button(say('إعدادات لينا','Lina settings'),()=>{panel.close();navigate(linaRoute);openLinaSettings();}));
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
    const previous=toolTrigger;
    toolTrigger=null;
    previous.setAttribute('aria-expanded','false');
    composerTools.hidden=true;
    if(restoreFocus&&previous.isConnected)previous.focus({preventScroll:true});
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
    const host=trigger.closest('#chat-form')||get('chat-form');
    if(!host)return;
    toolTrigger=trigger;
    renderTools();
    host.append(composerTools);
    composerTools.hidden=false;
    trigger.setAttribute('aria-expanded','true');
    composerTools.firstElementChild?.focus({preventScroll:true});
  }
  const plus=get('sbi-lina-attach');
  plus.addEventListener('click',event=>{
    event.preventDefault();
    event.stopPropagation();
    toggleTools(plus);
  });
  document.addEventListener('click',event=>{
    if(!plus.contains(event.target)&&!composerTools.contains(event.target))closeTools();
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
    else if(name==='new')newChat();
  }

  function action(value){
    if(panel.open)panel.close();
    if(value==='image'){
      navigate(linaRoute);
      linaImageContext.focus('generate');
      return;
    }
    if(value==='open-lina'){navigate(linaRoute);openLina();return;}
    if(view==='space'&&!['library','projects','reminders'].includes(value))navigate(linaRoute);
    if(value==='design'){drawing(linaImageContext);return;}
    if(value==='attach'){get('attachment').click();return;}
    if(inlineTools.open(value,linaImageContext))return;
  }

  root.addEventListener('click',event=>{
    const button=event.target.closest('button[data-sbi-view],button[data-sbi-action],a[data-sbi-action]');
    if(!button)return;
    event.preventDefault();
    if(button.dataset.sbiView)openPanel(button.dataset.sbiView);
    else action(button.dataset.sbiAction);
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
      if(panel.open)panel.close();
      root.hidden=!view;
      if(view)document.body.dataset.sbIntelligence=view;else delete document.body.dataset.sbIntelligence;
      for(const [id,route] of [['sbi-lina-space','lina'],['sbi-space-page','space']])get(id).hidden=view!==route;
      for(const link of document.querySelectorAll('[data-sbi-nav]')){
        if(view)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');
      }
      if(view==='lina')openLina();
      else if(dialog.open)dialog.close();
      if(!view&&panel.open)panel.close();
      if(view&&!reminderTimer){dueReminder();reminderTimer=setInterval(dueReminder,30000);}
      updateLanguage();
    }
  };
}
