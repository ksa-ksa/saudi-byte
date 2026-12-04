'use strict';(()=>{const id=x=>document.getElementById(x),dlg=id('lite-dialog'),menu=id('lite-menu'),tx=(a,b)=>id('language').value==='ar'?a:b,groups={games:['game','coach','alerts','discover','mods','stream'],pc:['repair','image','upgrade','network','health','build','windows','storage','software','code'],security:['security','health','privacy','scam'],internet:['network','privacy','scam'],software:['software','windows','storage']};let state='idle',trigger=null;function update(){const s=state==='ok'?tx('● متصل','● Connected'):state==='error'?tx('● تعذر الاتصال','● Unavailable'):tx('● جاهز','● Ready');id('lite-state').dataset.state=state;id('lite-state').textContent=s;const desktop = matchMedia('(min-width: 1025px)').matches;
id('lite-side-state').dataset.state = state;
id('lite-side-state').textContent = desktop
  ? (state === 'error' ? tx('تعذر الاتصال', 'Unavailable') : id('cloud').checked ? tx('متصل الآن', 'Online') : tx('جاهز', 'Ready'))
  : s;id('lite-mobile-voice').setAttribute('aria-pressed',id('continuous').getAttribute('aria-pressed')||'false')}for(const b of document.querySelectorAll('[data-lite]'))b.addEventListener('click',()=>{const k=b.dataset.lite;trigger=b;menu.open=false;id('lite-title').textContent=b.textContent;for(const p of dlg.querySelectorAll('[data-panel]'))p.hidden=p.dataset.panel!==(groups[k]||['skills','permissions'].includes(k)?'lab':k);dlg.querySelector('.bai-skills').hidden=k==='permissions';dlg.querySelector('.bai-perms').hidden=k!=='permissions';for(const t of dlg.querySelectorAll('[data-bai-skill]'))t.hidden=!!groups[k]&&!groups[k].includes(t.dataset.baiSkill);id('bai-work').hidden=true;dlg.showModal()});id('lite-close').addEventListener('click',()=>dlg.close());dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});dlg.addEventListener('close',()=>{if(trigger?.offsetParent)trigger.focus();else menu.querySelector('summary').focus()});document.addEventListener('click',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false});document.addEventListener('keydown',e=>{if(e.key==='Escape')menu.open=false});for(const b of [id('clear'),id('sb-companion-open')])b.addEventListener('click',()=>menu.open=false);id('lite-mobile-voice').addEventListener('click',()=>id('continuous').click());id('suggestions').addEventListener('click',e=>{if(e.target.closest('button')){dlg.close();id('question').focus()}});id('bai-prepare').addEventListener('click',()=>{if(id('question').value.trim())dlg.close()});window.addEventListener('sb-lite-connection',e=>{state=e.detail;update()});window.addEventListener('sb-companion-state',update);id('language').addEventListener('change',update);id('cloud').addEventListener('change',()=>{state='idle';update()});update()})();
;(()=>{const id=x=>document.getElementById(x),cloud=id('cloud'),dlg=id('lite-privacy-dialog'),key='sb-lina-consent-v2',agree=id('lite-consent-agree'),decline=id('lite-consent-decline'),revoke=id('lite-consent-revoke');const sync=()=>{id('lite-privacy-open').textContent=id('language').value==='ar'?(cloud.checked?'الخصوصية':'تفعيل الذكاء الاصطناعي'):(cloud.checked?'Privacy':'Enable AI');agree.hidden=cloud.checked;decline.hidden=cloud.checked;revoke.hidden=!cloud.checked;};function setConsent(value){cloud.checked=value;try{if(value)localStorage.setItem(key,'accepted');else localStorage.removeItem(key);}catch{}cloud.dispatchEvent(new Event('change',{bubbles:true}));sync();}const open=()=>{id('lite-menu').open=false;sync();if(!dlg.open)dlg.showModal();};agree.addEventListener('click',()=>{setConsent(true);dlg.close();});decline.addEventListener('click',()=>{setConsent(false);dlg.close();});revoke.addEventListener('click',()=>{setConsent(false);dlg.close();});id('lite-privacy-close').addEventListener('click',()=>dlg.close());id('lite-privacy-open').addEventListener('click',open);id('lite-privacy-menu').addEventListener('click',open);cloud.addEventListener('change',sync);let saved=false;try{saved=localStorage.getItem(key)==='accepted';}catch{}if(saved)setConsent(true);else{sync();if(!matchMedia('(min-width: 1025px)').matches)open();}document.addEventListener('click',e=>{if(cloud.checked)return;const b=e.target.closest?.('#send,#create-image,#continuous,#lite-mobile-voice,#mic');if(!b)return;e.preventDefault();e.stopImmediatePropagation();open();},true);id('form').addEventListener('submit',e=>{if(cloud.checked)return;e.preventDefault();e.stopImmediatePropagation();open();},true);})();
;(()=>{const id=x=>document.getElementById(x),profile=id('lina-profile'),choice=id('voice-choice'),toggle=id('lina-sidebar-toggle'),shell=document.querySelector('.lite-shell');profile.value='lina';profile.addEventListener('change',()=>{choice.value='kokoro:af_heart';choice.dispatchEvent(new Event('change',{bubbles:true}));});choice.addEventListener('change',()=>{profile.value='lina';});const media=matchMedia('(max-width:1024px)');const sync=()=>toggle.setAttribute('aria-expanded',String(media.matches?shell.classList.contains('one-tools-open'):!shell.classList.contains('one-tools-closed')));toggle.addEventListener('click',()=>{shell.classList.toggle(media.matches?'one-tools-open':'one-tools-closed');sync();});media.addEventListener?.('change',sync);sync();document.addEventListener('click',e=>{if(media.matches&&shell.classList.contains('one-tools-open')&&!e.target.closest('.lite-side,#lina-sidebar-toggle')){shell.classList.remove('one-tools-open');sync();}});})();

;(()=>{const $=x=>document.getElementById(x),profile=$('lina-profile'),choice=$('voice-choice'),shell=document.querySelector('.lite-shell'),side=document.querySelector('.lite-side'),cards=document.querySelector('.one-personas'),chat=$('chat'),language=$('language');if(!profile||!choice||!shell||!side||!cards||!chat)return;
const buttons=[...cards.querySelectorAll('[data-persona]')],media=matchMedia('(max-width:1024px)');
function sync(){profile.value='lina';}
profile.addEventListener('change',sync);choice.addEventListener('change',sync);language.addEventListener('change',sync);
function layout(){if(document.body.classList.contains('lina-cinema-active'))return;if(media.matches){if(cards.parentElement!==shell)shell.insertBefore(cards,shell.querySelector('.bai-chat-panel'));}else if(cards.parentElement!==side){side.insertBefore(cards,side.children[1]||null);}sync();}
media.addEventListener?.('change',layout);layout();shell.dataset.layoutReady='true';const bottom=document.querySelector('.lite-bottom'),voiceStatus=document.querySelector('.lina-voice-status');if(bottom&&voiceStatus)bottom.before(voiceStatus);
function mark(el){if(el.nodeType===1&&el.matches('.message.assistant')&&!el.dataset.persona)el.dataset.persona='lina';}
for(const el of chat.children)mark(el);new MutationObserver(records=>{for(const r of records)for(const el of r.addedNodes)mark(el);}).observe(chat,{childList:true});
})();
;(() => {
  const language = document.getElementById('language');
  const update = () => {
    const ar = language.value === 'ar';
    for(const [key,labels] of Object.entries({'lite-privacy-title':['خصوصيتك','Your privacy'],'lite-consent-agree':['أوافق وأتابع','Agree & Continue'],'lite-consent-decline':['ليس الآن','Not now'],'lite-consent-revoke':['سحب الموافقة','Withdraw consent'],'lite-privacy-menu':['الخصوصية والموافقة','Privacy & consent'],'lite-privacy-open':[document.getElementById('cloud').checked?'الخصوصية':'تفعيل الذكاء الاصطناعي',document.getElementById('cloud').checked?'Privacy':'Enable AI'],'lite-privacy-details-title':['تفاصيل الخصوصية','Privacy details'],'sb-lina-policy-link':['سياسة خصوصية الموقع','Site privacy policy'],'sb-lina-attachment-policy':['خصوصية المرفقات','Attachment privacy'],'sb-lina-english-notice':['واجهة عربية؛ المحادثة والصوت بالإنجليزية في الإصدار الحالي.','Arabic interface available; chat and voice are English-only in this release.'],'sb-lina-privacy-summary':['راجع تفاصيل معالجة البيانات والمزودين أدناه قبل الموافقة.','Review the data processing and providers below before consenting.']})){const el=document.getElementById(key);if(el)el.textContent=labels[ar?0:1];}
    document.getElementById('lite-privacy-close').setAttribute('aria-label',ar?'إغلاق':'Close');
    for (const el of document.querySelectorAll('[data-desktop-ar]')) {
      el.textContent = ar ? el.dataset.desktopAr : el.dataset.desktopEn;
    }
    document.getElementById('desktop-attachment').setAttribute('aria-label', ar ? 'إرفاق ملف نصي' : 'Attach a text file');
    document.getElementById('send').setAttribute('aria-label', ar ? 'إرسال' : 'Send');
    document.querySelector('.reference-home').setAttribute('aria-label', ar ? 'الصفحة الرئيسية' : 'Home');
  };
  language.addEventListener('change', update);
  update();

  const appearance = document.getElementById('desktop-appearance');
  const setAppearance = light => {
    document.body.classList.toggle('lina-light', light);
    appearance.setAttribute('aria-pressed', String(light));
    appearance.setAttribute('aria-label', light ? 'Dark appearance' : 'Light appearance');
    appearance.textContent = light ? '☾' : '☀';
  };
  try { setAppearance(localStorage.getItem('sb-lina-appearance') === 'light'); } catch {}
  appearance.addEventListener('click', () => {
    const light = appearance.getAttribute('aria-pressed') !== 'true';
    setAppearance(light);
    try { localStorage.setItem('sb-lina-appearance', light ? 'light' : 'dark'); } catch {}
  });

  const picker = document.getElementById('desktop-file');
  const question = document.getElementById('question');
  document.getElementById('desktop-attachment').addEventListener('click', () => picker.click());
  picker.addEventListener('change', async () => {
    const file=picker.files[0];picker.value='';if(!file)return;
    const ar=language.value==='ar';
    const tell=(a,b)=>{const el=document.getElementById('status');if(el)el.textContent=ar?a:b;};
    if(!document.getElementById('cloud').checked){tell('فعّل الذكاء الاصطناعي أولاً.','Enable AI first.');return;}
    const mime=['image/png','image/jpeg','image/webp','application/pdf'].includes(file.type)?file.type:/\.(txt|log|md)$/i.test(file.name)?'text/plain':'';
    if(!mime||file.size<1||file.size>2000000){tell('اختر صورة أو PDF أو ملفًا نصيًا حتى 2 ميغابايت.','Choose an image, PDF or text file up to 2 MB.');return;}
    if(!confirm(ar?'إرسال هذا الملف إلى مزود الذكاء الاصطناعي عند الضغط على إرسال؟':'Send this file to the AI provider when you press Send?'))return;
    try{const bytes=new Uint8Array(await file.arrayBuffer());let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));window.sbPendingAttachment={mime,data:btoa(binary)};if(!question.value.trim())question.value=ar?'حلل الملف المرفق واشرح محتواه.':'Analyze the attached file and explain its contents.';question.focus();tell('الملف جاهز للإرسال.','Attachment ready to send.');}catch{tell('تعذرت قراءة الملف.','Could not read file.');}
  });
})();

;(()=>{const modes=[...document.querySelectorAll('[data-one-mode]')],continuous=document.getElementById('continuous');let selected='human';function select(mode){if(selected==='live'&&mode!=='live'&&continuous.getAttribute('aria-pressed')==='true')document.getElementById('stop').click();selected=mode;document.body.dataset.oneMode=mode;for(const b of modes)b.setAttribute('aria-pressed',String(b.dataset.oneMode===mode));if(mode==='live'&&continuous.getAttribute('aria-pressed')!=='true')continuous.click();}document.body.dataset.oneMode=selected;for(const b of modes)b.addEventListener('click',()=>select(b.dataset.oneMode));document.getElementById('one-image-help').addEventListener('click',()=>document.getElementById('desktop-file').click());})();
