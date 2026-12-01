'use strict';
const errorLabels={"provider_unavailable":["خدمة المحادثة غير متاحة مؤقتًا. حاول مرة أخرى.","The chat service is temporarily unavailable. Please try again."],"blocked":["لا يمكن تقديم هذا المحتوى. يمكنني المساعدة بمعلومات تعليمية مناسبة.","I can help with appropriate educational information instead."],"not_configured":["لم يتم ضبط مفتاح أو نموذج الذكاء الاصطناعي.","AI credentials or model are not configured."],"provider_auth":["رفض Google صلاحية المفتاح.","The AI provider rejected the API credentials."],"provider_model":["النموذج غير متاح لهذا المفتاح.","Model unavailable for this key."],"provider_quota":["تم بلوغ حصة Gemini. حاول لاحقًا.","Gemini quota reached. Try later."],"provider_request":["رفض Gemini صيغة الطلب أو إعدادات المفتاح.","Gemini rejected the request or key settings."],"provider_timeout":["استغرق الاتصال وقتًا طويلًا.","Provider request timed out."],"origin":["رفض الخادم مصدر الطلب.","Request origin rejected."],"web_disabled":["البحث غير مفعل.","Web search is disabled."],"rate_limit":["تم بلوغ حد الطلبات. حاول بعد دقيقة.","Rate limit reached. Try in a minute."],"empty_reply":["لم يرجع النموذج نصًا.","Model returned no text."]};
const $=id=>document.getElementById(id);
const translations={ar:{intro:'مساعدك للأسئلة العامة والألعاب والكمبيوتر.',cloud:'أوافق على إرسال سؤالي إلى Gemini والوسائط المطلوبة إلى مزوديها',web:'بحث Google غير متاح في الخطة المجانية',voice:'قراءة الرد صوتيًا',privacy:'لا تدخل بيانات حساسة. قد يعالج المتصفح صوتك عبر خدمته. السجل في ذاكرة الصفحة افتراضيًا. عند الموافقة يُرسل السياق إلى Gemini وكلمات البحث للوسائط المطلوبة إلى Wikimedia Commons وJikan. عند طلب توليد صورة يُرسل وصفها إلى Cloudflare بعد مراجعة السلامة. عند تشغيل الصوت العربي، يُرسل نص الرد إلى Gemini لتوليد الصوت. يمكنك سحب الموافقة من إعدادات الخصوصية.',send:'إرسال',mic:'🎙️ تحدث',stop:'إيقاف',clear:'محادثة جديدة',nav:'أقسام الموقع',placeholder:'اسألني عن أي شيء...',hello:'مرحبًا! اختر سؤالًا أو اكتب سؤالك. فعّل الموافقة لاستخدام الذكاء الاصطناعي.',busy:'جاري التفكير ومراجعة الإجابة…',micerror:'تعذر استخدام الميكروفون. تحقق من الإذن أو استخدم الكتابة.',unsupported:'هذا المتصفح لا يدعم التعرف على الصوت.',local:'نتائج من أقسام الموقع (ليس ردًا مولدًا بالذكاء الاصطناعي):',empty:'لم أجد قسمًا مطابقًا. يمكنك تصفح الأقسام أدناه.',error:'تعذر الاتصال بخدمة الذكاء الاصطناعي. تحقق من إعدادات الخدمة أو جرّب لاحقًا.',off:'تم الإيقاف.',prompts:['ألعاب تناسب جهازي','أفضل برامج الكمبيوتر','عروض Steam','كيف أفحص جهازي؟']},en:{intro:'Your assistant for general questions, gaming and PC help.',cloud:'I consent to Gemini and requested media providers',web:'Google Search unavailable on free tier',voice:'Read replies aloud',privacy:'Do not enter sensitive information. Your browser may process speech using its own service. History stays in page memory by default. With consent, context goes to Gemini and requested media search terms to Wikimedia Commons and Jikan. Explicit image prompts are sent to Cloudflare after a safety check. English speech is generated on your device. For Arabic speech, reply text is sent to Gemini to generate audio.',send:'Send',mic:'🎙️ Speak',stop:'Stop',clear:'New chat',nav:'Site sections',placeholder:'Ask me anything...',hello:'Welcome! Pick a question or type your own. Enable consent to use AI.',busy:'Thinking and reviewing the answer…',micerror:'Microphone unavailable. Check permission or type instead.',unsupported:'Speech recognition is unsupported in this browser.',local:'Matching site sections (not an AI-generated answer):',empty:'No matching section. Browse the sections below.',error:'AI service unavailable. Check configuration or try later.',off:'Stopped.',prompts:['Games for my PC','Best PC software','Steam deals','How do I check my PC?']}};
const sections=[['games','مكتبة الألعاب','Game library','لعبة ألعاب العاب لعبه gaming game games توافق requirements'],['apps','مركز البرامج','Software vault','برامج برنامج تحديث software apps update'],['mods','المودات','Mods','مودات مود mods mod'],['tv','التلفزيون المباشر','Live TV','تلفزيون tv news اخبار'],['movies','السينما','Cinema','سينما فيلم cinema movies'],['themes','Them PC','Them PC','ثيم خلفية themes'],['free','الألعاب المجانية','Free games','مجاني مجانية free'],['deals','عروض Steam','Steam deals','عروض خصم steam deals sale'],['upcoming','الإصدارات القادمة','Upcoming games','قادمة upcoming release'],['guides','الأدلة والحلول','Guides','حلول شرح مشكلة virus حماية فيروسات guides help'],['lab','مختبر الأداء والمقارنات (تجريبي)','Performance Lab (Beta)','performance fps مقارنة ترقية أداء benchmark'],['health','فحص الجهاز (تجريبي)','PC Health Check (Beta)','فحص جهاز جهازي pc توافق scan check antivirus drivers تحديث'],['trending','المودات الرائجة','Trending mods','مودات trending'],['anime','الأنمي','Anime','انمي أنمي anime']];
const extra={ar:{settings:'إعدادات الصوت',dialect:'اللهجة',sa:'السعودية',standard:'العربية الفصحى',gender:'تفضيل الصوت',auto:'تلقائي (أفضل صوت متاح)',male:'رجالي',female:'نسائي',choice:'الصوت المتاح',rate:'السرعة',sample:'استمع للتجربة',sampleText:'هلا وسهلا! أنا مساعد سعودي بايت. كيف أقدر أساعدك اليوم؟',sampleStandard:'مرحبًا بك! أنا مساعد سعودي بايت. كيف يمكنني مساعدتك اليوم؟',continuous:'🎧 محادثة صوتية مستمرة',endContinuous:'⏹ إنهاء المحادثة الصوتية',listening:'أستمع لك الآن…',speaking:'المساعد يتحدث…',consent:'فعّل الموافقة على خدمة الذكاء الاصطناعي أولًا.',noSpeech:'لم أسمع كلامًا. اضغط بدء المحادثة الصوتية للمحاولة مجددًا.',noVoice:'لا يوجد صوت مناسب مثبت أو متاح في متصفحك.',fallback:'لم يتوفر صوت سعودي؛ سيتم استخدام أفضل صوت عربي متاح.',genderFallback:'لا يمكن تحديد جنس الأصوات المتاحة بشكل موثوق؛ اختر الصوت باسمه وجرّبه.',voiceInfo:'الأصوات من متصفحك. الجودة واللهجة والجنس تعتمد على الأصوات المتاحة؛ قد تستخدم خدمة صوتية عبر الإنترنت.',copy:'نسخ الرد',copied:'تم النسخ',read:'استمع',voiceOff:'التعرف على الصوت أو النطق غير متاح في هذا المتصفح.',voiceError:'تعذر تشغيل الصوت. اختر صوتًا آخر أو استخدم الكتابة.',rateHelp:'المحادثة المستمرة تستمع بعد انتهاء الرد، وترسل كلامك تلقائيًا إلى Gemini. أوقفها متى شئت.'},en:{settings:'Voice settings',dialect:'Dialect',sa:'Saudi Arabic',standard:'Standard Arabic',gender:'Voice preference',auto:'Automatic (best available)',male:'Male',female:'Female',choice:'Available voice',rate:'Speed',sample:'Preview voice',sampleText:'Hello! I am your Saudi Byte assistant. How can I help you today?',sampleStandard:'Hello! I am your Saudi Byte assistant. How can I help you today?',continuous:'🎧 Continuous voice chat',endContinuous:'⏹ End voice chat',listening:'Listening…',speaking:'Assistant is speaking…',consent:'Enable AI service consent first.',noSpeech:'No speech detected. Start voice chat again to retry.',noVoice:'No matching voice is available in your browser.',fallback:'Saudi voice unavailable; using the best available Arabic voice.',genderFallback:'Voice gender is not reliably exposed; select a named voice and preview it.',voiceInfo:'Voices come from your browser. Quality, accent and gender depend on availability; online voice services may be used.',copy:'Copy reply',copied:'Copied',read:'Listen',voiceOff:'Speech recognition or synthesis is unavailable in this browser.',voiceError:'Voice playback failed. Try another voice or use text.',rateHelp:'Continuous chat listens after the reply ends and sends speech to Gemini automatically. Stop at any time.'}};
let cloudAudio=null,audioUrl=null,appleAudio=null,appleAudioPriming=null,appleAudioUnlocked=false,appleAudioPrimingUrl=null;
const voiceCache=new Map();let voiceCacheBytes=0;
let generatedRate=1,segmentAbort=null;
function speechRate(){return Math.max(0.5,Math.min(2,Number($('rate').value)||1));}
function applyAudioRate(){if(cloudAudio)cloudAudio.playbackRate=Math.max(0.25,Math.min(4,speechRate()/generatedRate));}
const KOKORO_VOICES=["af_heart"];
let kokoroWorker=null,kokoroPending=null,kokoroPolicy=null,kokoroWarm=null,kokoroWarmJob=null,kokoroRequestId=0,kokoroReadyVoice='',kokoroBackend='CPU',voiceAutoByLang={ar:false,en:true};
const appleMobile=/iPad|iPhone|iPod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let kokoroSingle=appleMobile,kokoroStage='idle',kokoroLoaded=0,kokoroWarmWaiter=0;
let micRetryTimer=null,micRetries=0;
let visitorNickname='',nameCard=null;
let history=[],controller=null,recognition=null,epoch=0,voiceEpoch=0,continuous=false,speaking=false,selectedVoices={ar:'',en:''},rates={ar:0.95,en:1},previousLang='ar';
const linaDesktop = matchMedia('(min-width: 1025px)');
const lang=()=> 'en';
const t=()=>({...translations[lang()],...extra[lang()]});
const canRecord=()=>!!(navigator.mediaDevices?.getUserMedia&&window.MediaRecorder);
let activePortrait=null;
function status(s,active=false){if(/^Preparing (?:voice|your voice|complete voice)/i.test(s)&&cloudAudio&&!cloudAudio.paused&&!cloudAudio.ended)s='Speaking…';const el=$('status');const playing = active && /speaking|يتحدث|تتحدث/i.test(s);
if (playing && lang() === 'ar') {
  s = 'لينا تتحدث الآن…';
}
if(activePortrait!==currentReply?.d || !playing){
  activePortrait?.removeAttribute('data-speaking');
  activePortrait=null;
}
if(playing&&currentReply){
  activePortrait=currentReply.d;
  activePortrait.setAttribute('data-speaking','');
}
if(playing)document.body.dataset.speakingPersona=currentReply?.d.dataset.persona||$('lina-profile').value;
else delete document.body.dataset.speakingPersona;
document.body.toggleAttribute('data-native-speaking',playing&&!cloudAudio);
el.textContent=s;el.classList.toggle('status-active',active);const wave=$('lina-wave');if(wave){wave.hidden=!playing;wave.dataset.phase=playing?'speaking':'working';}window.dispatchEvent(new Event('sb-companion-state'));}
function link(label,url){const a=document.createElement('a');a.textContent=label;a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
function button(label,handler){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',handler);return b;}
function appendInline(el,line){const re=/(\*\*[^*\n]+\*\*|__[^_\n]+__|\x60[^\x60\n]+\x60|\*[^*\n]+\*)/g;let at=0;for(const m of line.matchAll(re)){el.append(document.createTextNode(line.slice(at,m.index)));const v=m[0],n=document.createElement(v.startsWith('**')||v.startsWith('__')?'strong':v.startsWith('\x60')?'code':'em');n.textContent=v.slice(v.startsWith('**')||v.startsWith('__')?2:1,v.startsWith('**')||v.startsWith('__')?-2:-1);el.append(n);at=m.index+v.length;}el.append(document.createTextNode(line.slice(at)));}
function tableCells(line){const v=line.trim();if(!v.includes('|'))return [];return v.replace(/^\|/,'').replace(/\|$/,'').split(/(?<!\\)\|/).map(c=>c.trim().replace(/\\\|/g,'|'));}
function tableAt(lines,i){const headers=tableCells(lines[i]||''),sep=tableCells(lines[i+1]||'');if(headers.length<2||headers.length>10||sep.length!==headers.length||!sep.every(x=>/^:?-{3,}:?$/.test(x)))return null;const rows=[];let next=i+2;while(next<lines.length&&rows.length<50){const cells=tableCells(lines[next]);if(cells.length!==headers.length)break;rows.push(cells);next++;}return rows.length?{headers,rows,next}:null;}
function movieColumns(headers){const title=headers.findIndex(x=>/\b(?:film|movie|title)\b|اسم الفيلم|عنوان الفيلم/i.test(x)),summary=headers.findIndex(x=>/\b(?:synopsis|summary|plot|story)\b|ملخص|القصة/i.test(x));return title>=0&&summary>=0?{title,summary}:null;}
function renderTable(el,data){const {headers,rows}=data,movie=movieColumns(headers);if(movie){const grid=document.createElement('section');grid.className='lina-film-grid';for(const cells of rows){const card=document.createElement('article');card.className='lina-film-card';const head=document.createElement('h3');appendInline(head,cells[movie.title]);card.append(head);for(let i=0;i<headers.length;i++){if(i===movie.title||i===movie.summary||/^#|^no\.?$|^رقم$/i.test(headers[i]))continue;const detail=document.createElement('div'),label=document.createElement('strong');detail.className='lina-film-meta';label.textContent=headers[i]+': ';detail.append(label);appendInline(detail,cells[i]);card.append(detail);}const p=document.createElement('p');appendInline(p,cells[movie.summary]);card.append(p);grid.append(card);}el.append(grid);return;}const wrap=document.createElement('div'),table=document.createElement('table'),head=document.createElement('thead'),body=document.createElement('tbody'),tr=document.createElement('tr');wrap.className='lina-table-wrap';wrap.tabIndex=0;wrap.setAttribute('aria-label','Scrollable answer table');for(const x of headers){const th=document.createElement('th');th.scope='col';appendInline(th,x);tr.append(th);}head.append(tr);for(const row of rows){const tr=document.createElement('tr');for(const x of row){const td=document.createElement('td');appendInline(td,x);tr.append(td);}body.append(tr);}table.append(head,body);wrap.append(table);el.append(wrap);}
function format(el,text){let list=null,code=null;const lines=text.split(/\r?\n/);for(let i=0;i<lines.length;i++){const raw=lines[i],line=raw.trim();if(line.startsWith('\x60\x60\x60')){if(code){code=null;}else{code=document.createElement('pre');el.append(code);}list=null;continue;}if(code){code.textContent+=raw+'\n';continue;}if(!line){list=null;continue;}const table=tableAt(lines,i);if(table){renderTable(el,table);i=table.next-1;list=null;continue;}const item=line.match(/^(?:([-*•])|(\d+)[.)])\s+(.+)$/);if(item){const kind=item[2]?'ol':'ul';if(!list||list.tagName.toLowerCase()!==kind){list=document.createElement(kind);el.append(list);}const li=document.createElement('li');appendInline(li,item[3]);list.append(li);continue;}list=null;const head=line.match(/^#{1,6}\s+(.+)$/);const p=document.createElement(head?'h3':'p');appendInline(p,head?head[1]:line);el.append(p);}}
function speechTables(text){const lines=text.split(/\r?\n/),out=[];for(let i=0;i<lines.length;i++){const tab=tableAt(lines,i);if(!tab){out.push(lines[i]);continue;}const movie=movieColumns(tab.headers);for(const row of tab.rows){if(movie){out.push(row[movie.title]+'. '+row[movie.summary]);}else{out.push(row.map((v,j)=>tab.headers[j]+': '+v).join('. ')+'.');}}i=tab.next-1;}return out.join('\n');}
function plainSpeech(text){return speechTables(text.replace(/\x60\x60\x60[\s\S]*?\x60\x60\x60/g,' ')).replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/https?:\/\/\S+/g,' ').replace(/[*#_\x60~]/g,'').replace(/^\s*[-•]\s+/gm,'').replace(/\s+/g,' ').trim();}
function displayArabic(text){return String(text).replace(/(\x60\x60\x60[\s\S]*?(?:\x60\x60\x60|$)|\x60[^\x60\n]*\x60|https?:\/\/[^\s]+)|([\u0610-\u061a\u064b-\u0652\u0656-\u065f\u0670\u06d6-\u06dc\u06df-\u06e4\u06e7-\u06e8\u06ea-\u06ed])/gu,(match,protectedPart)=>protectedPart||'');}

let currentReply=null;
const replyPlayers=new WeakMap();
function replyTime(n){n=Math.max(0,Math.floor(Number(n)||0));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function makeReplyPlayer(d,text){const box=document.createElement('div'),playBtn=document.createElement('button'),bars=document.createElement('div'),clock=document.createElement('output'),vol=document.createElement('input');box.className='reply-player';playBtn.type='button';playBtn.textContent='▶';playBtn.setAttribute('aria-label','Play reply');bars.className='reply-bars';bars.setAttribute('aria-hidden','true');for(let i=0;i<32;i++){const bar=document.createElement('i');bars.append(bar);}clock.textContent='0:00';vol.type='range';vol.min='0';vol.max='1';vol.step='.05';vol.value='1';vol.setAttribute('aria-label','Reply volume');const entry={d,text,voice:$('voice-choice').value,playBtn,bars,clock,vol,audio:null};replyPlayers.set(d,entry);playBtn.addEventListener('click',()=>{if(controller){status('Wait for the text reply to finish.');return;}
if(entry.audio&&entry===currentReply){if(entry.audio.paused)void entry.audio.play().catch(()=>status('Audio could not start. Tap Play again.'));else entry.audio.pause();return;}if(entry===currentReply&&speaking){status('Preparing voice…',true);return;}if(continuous||recognition){continuous=false;refreshContinuous();stopRecognition();}primeAppleAudio();if(entry.voice!==$('voice-choice').value){$('voice-choice').value=entry.voice;$('voice-choice').dispatchEvent(new Event('change',{bubbles:true}));}play(entry.text,true,()=>{},entry);});vol.addEventListener('input',()=>{if(entry.audio)entry.audio.volume=Number(vol.value);});const mute = button('', () => {
  const muted = mute.getAttribute('aria-pressed') !== 'true';
  mute.setAttribute('aria-pressed', String(muted));
  if (entry.audio) entry.audio.muted = muted;

});
mute.className = 'desktop-volume';
mute.setAttribute('aria-label', voiceText('كتم صوت الرد', 'Mute reply'));
mute.setAttribute('aria-pressed', 'false');
entry.mute = mute;
box.append(playBtn,bars,clock,vol,mute);
return box;}
function findReply(text){const list=Array.from($('chat').querySelectorAll('.message.assistant')).reverse();for(const d of list){const r=replyPlayers.get(d);if(r?.text===text)return r;}return null;}
function bindReplyAudio(a,blob,elapsed){const r=currentReply;if(!r)return ()=>{};r.audio=a;a.volume=Number(r.vol.value);a.muted=r.mute.getAttribute('aria-pressed')==='true';let alive=true;const update=()=>{if(!alive)return;r.playBtn.textContent=a.paused?'▶':'Ⅱ';r.playBtn.setAttribute('aria-label',a.paused?'Play reply':'Pause reply');r.clock.textContent=replyTime(elapsed+a.currentTime);const all=[...r.bars.children],fraction=Number.isFinite(a.duration)&&a.duration>0?a.currentTime/a.duration:0;all.forEach((bar,i)=>bar.style.backgroundColor=i/all.length<=fraction?'#ff2340':'#79505a');};for(const e of ['loadedmetadata','timeupdate','playing','pause'])a.addEventListener(e,update);void speechPcm(blob).then(pcm=>{if(!alive)return;const all=[...r.bars.children];all.forEach((bar,i)=>{const lo=Math.floor(i*pcm.length/all.length),hi=Math.floor((i+1)*pcm.length/all.length);let sum=0,n=0;for(let k=lo;k<hi;k+=16){sum+=pcm[k]*pcm[k];n++;}bar.style.height=Math.max(3,Math.min(30,Math.sqrt(sum/Math.max(1,n))/280))+'px';});}).catch(()=>{});update();return()=>{alive=false;for(const e of ['loadedmetadata','timeupdate','playing','pause'])a.removeEventListener(e,update);r.audio=null;r.playBtn.textContent='▶';r.playBtn.setAttribute('aria-label','Play reply');r.clock.textContent=replyTime(elapsed+a.duration);};}

function wantsReplyLinks(q){const v=String(q||'').normalize('NFKC');if(/\b(?:no|without|don.t (?:show|send|include))\s+(?:any\s+)?(?:links?|sources?|urls?)\b|بدون روابط|لا ترسل روابط|لا تحط روابط/iu.test(v))return false;return /(?:\b(?:links?|urls?|sources?|citations?|references?)\b|روابط|رابط|مصادر|المصدر|مراجع)/iu.test(v)&&(/^(?:\s*(?:the\s+)?(?:links?|urls?|sources?|citations?|references?)\s*[?.!]*|\s*(?:الرابط|الروابط|المصدر|المصادر|رابط|مصادر)\s*[؟?!]*)$/iu.test(v)||/\b(?:give|send|share|show|provide|include|cite|list|need|want|where|what|can|could)\b|عطني|اعطني|أعطني|ارسل|أرسل|ابي|أبي|ابغى|أبغى|هات|ورني|وين|ما هي/iu.test(v));}
function isSourceFollowup(q){return /^(?:(?:please\s+)?(?:give|send|share|show|provide)\s+(?:me\s+)?)?(?:(?:the|your|those)\s+)?(?:links?|sources?|references?|urls?|citations?)(?:\s+(?:please|for that|for this))?[?.!\s]*$|^(?:(?:عطني|ارسل|أرسل|هات|ابي|أبي)\s+)?(?:الرابط|الروابط|المصدر|المصادر|رابط|مصادر)[؟?!\s]*$/iu.test(String(q||'').trim());}
function stripReplyLinks(text){return String(text||'').replace(/!?\[([^\]\n]+)\]\(\s*(?:https?:\/\/|\/\/|www\.)[^)\n]+\)/giu,'$1').replace(/<?(?:https?:\/\/|www\.)[^\s<>]+>?/giu,'').replace(/^\s*(?:\*\*)?(?:sources?|references?|links?|citations?|المصادر|الروابط|المراجع)(?:\*\*)?\s*[:：]\s*$/gimu,'').replace(/^[ \t]*[-*•]\s*$/gm,'').replace(/[ \t]+$/gm,'').trim();}
let recentReplySources=[];
function msg(role,text,links=[],allowLinks=false){if(role==='assistant'&&!allowLinks){text=stripReplyLinks(text);links=[];}const display=role==='assistant'?displayArabic(text):text;if(role==='assistant')window.dispatchEvent(new CustomEvent('sb-companion-reply',{detail:{text:display}}));const d=document.createElement('div');d.className='message '+role;d.dir='auto';if(role==='assistant')format(d,display);else d.textContent=text;
const sentAt = new Date();
const timestamp = document.createElement('time');
timestamp.dateTime = sentAt.toISOString();
timestamp.textContent = new Intl.DateTimeFormat(undefined, {hour: '2-digit', minute: '2-digit', hour12: false}).format(sentAt);
d.append(timestamp);
for(const item of links){try{const u=new URL(item.url,location.origin);if(u.protocol!=='https:'&&u.origin!==location.origin)continue;const a=link(item.title,u.href);d.append(a);}catch{}}if(role==='assistant'){const actions=document.createElement('div');actions.className='message-actions';const copy=button(t().copy,async()=>{try{await navigator.clipboard.writeText(display);copy.textContent=t().copied;}catch{status(t().error);}});actions.append(copy);d.dataset.persona='lina';d.append(makeReplyPlayer(d,text));d.append(actions);}$('chat').append(d);$('chat').scrollTop=$('chat').scrollHeight;return d;}
function attachReplySources(bubble,sources){
 const panel=document.createElement('ul');
 panel.className='reply-sources';
 for(const source of sources.slice(0,8)){
  try{
   const url=new URL(source.url);
   if(url.protocol!=='https:'||url.username||url.password||typeof source.title!=='string')continue;
   const row=document.createElement('li');
   row.append(link(source.title,url.href));
   panel.append(row);
  }catch{}
 }
 if(!panel.children.length)return;
 panel.hidden=true;
 const toggle=button('Sources',()=>{
  panel.hidden=!panel.hidden;
  toggle.setAttribute('aria-expanded',String(!panel.hidden));
 });
 toggle.setAttribute('aria-expanded','false');
 bubble.querySelector('.message-actions')?.append(toggle);
 bubble.append(panel);
}
function navigationMatches(q){if(!/(?:\b(?:open|navigate|take me to|go to|where is|section|show me the)\b|افتح|ودني|خذني|وين قسم|أين قسم|انتقل|قسم)/iu.test(q))return [];const words=q.toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];return sections.filter(x=>words.some(w=>w.length>=3&&x.slice(1).join(' ').toLowerCase().split(/[^\p{L}\p{N}]+/u).includes(w))).slice(0,2);}
function sectionLinks(list){return list.map(x=>({title:x[lang()==='ar'?1:2],url:'/?sb-section='+encodeURIComponent(x[0])}));}
function currentLocale(){return lang()==='ar'?'ar-SA':'en-US';}

function refreshVoices(){const sel=$('voice-choice'),saved=selectedVoices.en;sel.replaceChildren();for(const id of KOKORO_VOICES)sel.append(new Option('Lina · HEART','kokoro:'+id));sel.value=[...sel.options].some(o=>o.value===saved)?saved:'kokoro:af_heart';$('voice-note').textContent=voiceText('تُقرأ الردود بصوت سحابي بعد موافقتك.','Reply audio uses Lina\'s HEART voice, generated on the server.');const profile=$('lina-profile');if(profile)profile.value='lina';renderNameCard();}
function refreshContinuous(){const b=$('continuous');b.setAttribute('aria-pressed',String(continuous));b.textContent=continuous?t().endContinuous:t().continuous;window.dispatchEvent(new Event('sb-companion-state'));}
function render(){document.documentElement.lang=lang();document.title='Lina | BYTE AI Lite 01 | SAUDI BYTE';$('lina-name').textContent='Lina';renderNameCard();document.documentElement.dir=lang()==='ar'?'rtl':'ltr';for(const [id,k] of Object.entries({intro:'intro','cloud-label':'cloud','web-label':'web','voice-label':'voice',privacy:'privacy',send:'send',mic:'mic',stop:'stop',clear:'clear','nav-title':'nav','voice-settings-title':'settings','gender-label':'gender','voice-choice-label':'choice','rate-label':'rate',sample:'sample'}))$(id).textContent=t()[k];$('question').placeholder=lang()==='ar'?'اكتب سؤالك هنا...':t().placeholder;$('question').setAttribute('aria-label',t().placeholder);for(const o of $('gender').options)o.textContent=t()[o.value];$('rate').value=rates[lang()];$('rate-value').textContent=Number($('rate').value).toFixed(2)+'×';$('suggestions').replaceChildren();for(const q of t().prompts)$('suggestions').append(button(q,()=>{$('question').value=q;$('question').focus();}));$('sections').replaceChildren(...sectionLinks(sections).map(x=>link(x.title,x.url)));$('continuous').title=t().rateHelp;$('background-voice-label').textContent=lang()==='ar'?'استمرار الصوت في الخلفية (والميكروفون عند تفعيل المحادثة المستمرة)':'Keep audio in background (and microphone in continuous voice mode)';$('background-voice-note').textContent=lang()==='ar'?'إذا فعّلت المحادثة الصوتية المستمرة، قد يبقى الميكروفون نشطًا عند تصفح تبويب آخر. اضغط إيقاف أو أغلق صفحة المساعد لإنهائه. قد يقيّد المتصفح الاستماع في الخلفية.':'Continuous voice mode may keep the microphone active while you browse another tab. Press Stop or close the assistant to end it. Your browser may restrict background recognition.';refreshContinuous();refreshVoices();}
let abortVoicePreparation=null;
function cancelSpeech(){currentReply?.playBtn.removeAttribute('aria-busy');abortVoicePreparation?.();abortVoicePreparation=null;stopVoiceWave();voiceEpoch++;speaking=false;if(segmentAbort){const abort=segmentAbort;segmentAbort=null;abort();}if(kokoroPending)resetKokoro();if(cloudAudio){cloudAudio.pause();cloudAudio=null;}if(audioUrl){URL.revokeObjectURL(audioUrl);audioUrl=null;}}
function stopRecognition(){const r=recognition;recognition=null;if(r){try{r.abort();}catch{}}}
function stop(message){if(kokoroWarmJob||kokoroPending)resetKokoro();clearTimeout(micRetryTimer);micRetryTimer=null;micRetries=0;epoch++;continuous=false;refreshContinuous();if(controller)controller.abort();controller=null;stopRecognition();cancelSpeech();$('send').disabled=false;status(message||t().off);}
function voiceText(ar,en){return lang()==='ar'?ar:en;}
function usesKokoro(){return (['','local-only'].includes($('voice-choice').value)||KOKORO_VOICES.some(id=>$('voice-choice').value==='kokoro:'+id));}

let lastServerWarm=0,serverWarmPending=null;
function warmServerHeart(){
 if(!$('cloud').checked||!$('voice').checked||document.hidden||serverWarmPending||Date.now()-lastServerWarm<90000)return;
 lastServerWarm=Date.now();
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
 serverWarmPending=fetch('/api/sb-ai-voice',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({engine:'kokoro',warmup:true,consent:true}),signal:controller.signal}).catch(()=>null).finally(()=>{clearTimeout(timer);serverWarmPending=null;});
}
$('cloud').addEventListener('change',()=>{if($('cloud').checked)warmServerHeart();});
$('question').addEventListener('focus',warmServerHeart);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&continuous)warmServerHeart();});
function play(text,force=false,onDone=()=>{},entry=null){
  if(!force&&!$('voice').checked){onDone();return;}
  const clean=plainSpeech(text);
  if(!clean){onDone();return;}
  void playCloudReply(clean,onDone,entry||findReply(text));
}

function speechChunks(text, firstLimit, limit, splitAfter = firstLimit) {
  const pieces = [];
  let remaining = text.trim();
  while (remaining.length > (pieces.length ? limit : splitAfter)) {
    const size = pieces.length ? limit : firstLimit;
    const window = remaining.slice(0, size);
    const punctuation = [...window.matchAll(/[.!؟?؛\n](?=\s|$)/gu)].at(-1)?.index;
    const wordBoundary = window.lastIndexOf(' ');
    const end = (punctuation ?? 0) >= size / 2
      ? punctuation + 1
      : (wordBoundary >= size / 2 ? wordBoundary : size);
    pieces.push(remaining.slice(0, end).trim());
    remaining = remaining.slice(end).trimStart();
  }
  if (remaining) pieces.push(remaining);
  return pieces;
}

async function playCloudReply(text,onDone,reply){
  if(!$('cloud').checked){
    status(voiceText('فعّل الخدمة السحابية لتشغيل صوت الرد.','Enable cloud consent to hear the reply.'));
    onDone();
    return;
  }
  
  const dialect='en-US';
  const voice='Aoede';
  const rate=1;
  const limit=900;
  const chunks=speechChunks(text,limit,limit);
  stopRecognition();
  cancelSpeech();
  currentReply=reply;
  const serial=voiceEpoch;
  const request=new AbortController();
  abortVoicePreparation=()=>request.abort();
  speaking=true;
  const key=JSON.stringify(['whole-heart-v1',dialect,voice,text]);
  const timeout=setTimeout(()=>request.abort(),55000);
  try{
    let audio=getVoiceCache(key)?.blob;
    if(!audio){
      if(chunks.length>4)throw Error('reply_length');
      status(voiceText('جاري تجهيز صوت الرد…','Preparing reply audio…'),true);
      reply?.playBtn.setAttribute('aria-busy','true');
      const clips=await Promise.allSettled(chunks.map(async piece=>{
        const pieceKey=JSON.stringify(['heart-piece-v1',dialect,voice,piece]);
        const cached=getVoiceCache(pieceKey);
        if(cached)return cached;
        const response=await fetch('/api/sb-ai-voice',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({text:piece,voice,dialect,engine:'kokoro',consent:true}),
          signal:request.signal,
        });
        if(!response.ok){
          const detail=await response.json().catch(()=>null);
          const error=new Error(typeof detail?.error==='string'?detail.error:'unavailable');
          error.wait=Number(detail?.retryAfter||response.headers.get('Retry-After'));
          throw error;
        }
        const blob=await response.blob();
        if(!['audio/wav','audio/mpeg'].includes(blob.type)||blob.size<=44||blob.size>3900044)throw Error('Invalid speech');
        const provider=response.headers.get('X-SB-Voice-Provider');
        if(serial===voiceEpoch)putVoiceCache(pieceKey,blob,provider);
        return {blob,provider};
      }));
      const failure=clips.find(clip=>clip.status==='rejected');
      if(failure)throw failure.reason;
      const parts=clips.map(clip=>clip.value);
      if(new Set(parts.map(part=>part.provider)).size>1){
        for(const piece of chunks)dropVoiceCache(JSON.stringify(['heart-piece-v1',dialect,voice,piece]));
        throw Error('voice_changed');
      }
      audio=await joinLocalSpeech(parts.map(part=>part.blob),true);
      if(serial!==voiceEpoch)return;
      putVoiceCache(key,audio,'cloud');
    }
    clearTimeout(timeout);
    if(appleAudioPriming)await appleAudioPriming;
    if(serial!==voiceEpoch)return;
    reply?.playBtn.removeAttribute('aria-busy');
    void speechPcm(audio).catch(()=>{});
    await playLocalSegment(audio,rate,serial);
    if(serial!==voiceEpoch)return;
    cancelSpeech();
    status('');
    onDone();
  }catch(error){
    if(serial!==voiceEpoch)return;
    cancelSpeech();
    const limitMessages={
      voice_limit:voiceText('بلغت حد طلبات القراءة في الموقع.','You reached the site’s per-minute voice limit.'),
      site_voice_limit:voiceText('حصة القراءة المتاحة للموقع ممتلئة مؤقتًا.','The site’s shared voice quota is temporarily full.'),
      provider_quota:voiceText('بلغ مزوّد الصوت حد الاستخدام.','The voice provider reached its usage limit.'),
    };
    if(Object.hasOwn(limitMessages,error.message)){
      const seconds=Math.ceil(error.wait);
      const delay=seconds>0&&seconds<=3600
        ?voiceText(' أعد تشغيل نفس الرد بعد '+seconds+' ثانية.',' Replay this reply in '+seconds+' seconds.')
        :voiceText(' أعد تشغيل نفس الرد بعد قليل.',' Try replaying this reply shortly.');
      status(limitMessages[error.message]+delay);
    }
    else if(error.message==='reply_length')status(voiceText('الرد طويل جدًا للقراءة الصوتية. اطلب ردًا أقصر.','This reply is too long for audio. Ask for a shorter reply.'));
    else status(voiceText('تعذّر تجهيز صوت الرد كاملًا. يمكنك إعادة تشغيله.','Could not prepare the full reply audio. You can try playback again.'));
    onDone();
  }finally{
    clearTimeout(timeout);
    request.abort();
  }
}

function retryRecognition(){if(!continuous||!$('cloud').checked||(! $('background-voice').checked&&document.hidden)){stop();return;}if(micRetries>=3){stop(lang()==='ar'?'توقف الاستماع مؤقتًا. اضغط الميكروفون لاستئنافه.':'Listening paused. Press the microphone to resume.');return;}micRetries++;status(lang()==='ar'?'إعادة محاولة الاستماع…':'Reconnecting microphone…',true);clearTimeout(micRetryTimer);const gen=epoch;micRetryTimer=setTimeout(()=>{micRetryTimer=null;if(gen===epoch&&continuous&&$('cloud').checked)startRecognition(true);},Math.min(5000,1000*micRetries));}
async function startRecognition(auto=false){
  if(!$('cloud').checked){status(t().consent);return;}
  if(!canRecord()){stop(t().unsupported);return;}
  if(recognition||controller||speaking)return;

  const abort=new AbortController();
  let stream,recorder,context,silenceTimer,recordingTimer;
  let cancelled=false,heardSpeech=false;
  const chunks=[];
  const capture={
    stop(){if(recorder?.state==='recording')recorder.stop();},
    abort(){
      cancelled=true;
      abort.abort();
      capture.stop();
      cleanUp();
    },
  };
  recognition=capture;
  function cleanUp(){
    clearInterval(silenceTimer);
    clearTimeout(recordingTimer);
    stream?.getTracks().forEach(track=>track.stop());
    if(context&&context.state!=='closed')void context.close().catch(()=>{});
    if(!recognition||recognition===capture)$('mic').setAttribute('aria-pressed','false');
  }
  function noSpeech(){
    recognition=null;
    if(auto&&continuous)retryRecognition();
    else status(voiceText('ما سمعت كلام واضح. جرّب مرة ثانية.','No clear speech detected. Try again.'));
  }

  try{
    status('Requesting microphone permission… Choose Allow if prompted.',true);
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});
    if(cancelled||recognition!==capture){stream.getTracks().forEach(track=>track.stop());return;}
    const type=['audio/webm;codecs=opus','audio/mp4','audio/ogg;codecs=opus'].find(mime=>MediaRecorder.isTypeSupported(mime));
    recorder=new MediaRecorder(stream,{...(type?{mimeType:type}:{}),audioBitsPerSecond:48000});
    recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
    recorder.onerror=()=>{
      if(recognition===capture)stop(voiceText('تعذّر تسجيل الصوت. جرّب الميكروفون مرة ثانية.','Could not record audio. Try the microphone again.'));
    };
    recorder.onstop=async()=>{
      cleanUp();
      if(recognition!==capture||cancelled)return;
      if(!chunks.length||(auto&&silenceTimer&&!heardSpeech)){noSpeech();return;}
      status(voiceText('جاري تحويل كلامك إلى نص…','Transcribing…'),true);
      const timeout=setTimeout(()=>abort.abort(),15000);
      try{
        const blob=new Blob(chunks,{type:recorder.mimeType});
        if(blob.size>1024*1024)throw Error('recording_size');
        const audio=await new Promise((resolve,reject)=>{
          const reader=new FileReader();
          reader.onload=()=>resolve(String(reader.result).split(',')[1]);
          reader.onerror=reject;
          reader.readAsDataURL(blob);
        });
        if(recognition!==capture)return;
        const response=await fetch('/api/sb-ai-transcribe',{
          method:'POST',headers:{'Content-Type':'application/json'},signal:abort.signal,
          body:JSON.stringify({audio,mime:blob.type.split(';')[0],consent:true}),
        });
        if(recognition!==capture)return;
        if(!response.ok)throw Error(response.status===429?'rate_limit':'transcription_unavailable');
        const result=await response.json();
        if(recognition!==capture)return;
        const text=typeof result.text==='string'?result.text.trim().slice(0,1500):'';
        if(!text){noSpeech();return;}
        recognition=null;
        micRetries=0;
        $('question').value=text;
        if(auto&&continuous&&$('cloud').checked)void submit();
        else{status('');$('question').focus();}
      }catch(error){
        if(recognition!==capture)return;
        stop(error.message==='rate_limit'
          ?voiceText('وصلت خدمة التعرّف على الكلام للحد المؤقت. جرّب بعد قليل.','Speech transcription is rate-limited. Try again shortly.')
          :voiceText('تم التسجيل، لكن تعذّر تحويل الصوت إلى نص. جرّب مرة ثانية.','Audio recorded, but transcription failed. Try again.'));
      }finally{clearTimeout(timeout);}
    };
    recorder.start();
    $('mic').setAttribute('aria-pressed','true');
    status(auto?t().listening:voiceText('جاري التسجيل. اضغط الميكروفون مرة ثانية عند الانتهاء.','Recording. Tap the microphone again when you finish.'),true);
    recordingTimer=setTimeout(capture.stop,20000);
    if(auto){
      const AudioContext=window.AudioContext||window.webkitAudioContext;
      if(AudioContext){
        try{
          context=new AudioContext();
          const analyser=context.createAnalyser();
          context.createMediaStreamSource(stream).connect(analyser);
          const samples=new Float32Array(analyser.fftSize);
          const start=performance.now();
          let lastSpeech=start;
          silenceTimer=setInterval(()=>{
            if(context.state!=='running')return;
            analyser.getFloatTimeDomainData(samples);
            const level=Math.sqrt(samples.reduce((total,value)=>total+value*value,0)/samples.length);
            const now=performance.now();
            if(level>.017){heardSpeech=true;lastSpeech=now;}
            if(heardSpeech?now-lastSpeech>1250:now-start>7000)capture.stop();
          },100);
          void context.resume().catch(()=>{});
        }catch{}
      }
    }
  }catch(error){
    cleanUp();
    if(recognition!==capture)return;
    const messages={
      NotAllowedError:'Microphone access is blocked. Tap Start voice chat to retry. If no permission prompt appears, open Lina in Safari and tap Allow.',
      SecurityError:'Microphone access is blocked by this browser. Open Lina in Safari and try again.',
      NotFoundError:voiceText('ما لقيت ميكروفون متصل. تأكد من الجهاز ثم جرّب مرة ثانية.','No microphone was found. Connect one and try again.'),
      NotReadableError:voiceText('تعذّر فتح الميكروفون. تأكد أنه متاح في إعدادات جهازك.','Could not open the microphone. Check that it is available in your device settings.'),
    };
    stop(messages[error.name]||t().micerror);
  }
}


function linaFunIntent(q){const s=q.trim().replace(/[.!?]+$/,'').replace(/^(?:hey lina[,:]?\s*|lina[,:]?\s*|please\s*)/i,'');if(/^(?:(?:can|could|would|will)\s+you\s+)?(?:sing(?:\s+(?:for|to|with)\s+me|\s+me|\s+(?:a|an|some|a little)\s+(?:song|tune|jingle))?(?:\s+(?:please|and laugh))?|sing me (?:a|an) (?:song|tune|jingle))$/i.test(s)||/^(?:غني|غنّي|غني لي|غنّي لي|غني لي اغنية|غني لي أغنية|غني و اضحكي|غني واضحكي)$/.test(s))return 'sing';if(/^(?:(?:can|could|would|will)\s+you\s+)?(?:laugh|giggle|chuckle)(?:\s+(?:for me|with me|please))?$/i.test(s)||/^(?:اضحكي|اضحك|ضحكي|اضحكي معي)$/.test(s))return 'laugh';return null;}
function melodyWav(pcm){let peak=0;for(const x of pcm)peak=Math.max(peak,Math.abs(x));if(peak<200)throw Error('silent vocal');const threshold=peak*.10;let lo=0,hi=pcm.length-1;while(lo<hi&&Math.abs(pcm[lo])<threshold)lo++;while(hi>lo&&Math.abs(pcm[hi])<threshold)hi--;lo=Math.max(0,lo-160);hi=Math.min(pcm.length,hi+160);const src=pcm.subarray(lo,hi);if(src.length<400)throw Error('short vocal');const notes=[0,2,4,7,4,2,0],dur=[.30,.30,.35,.46,.30,.30,.48],sampleRate=24000;const total=Math.round(dur.reduce((a,b)=>a+b+.065,0)*sampleRate);const out=new Int16Array(total);let at=0;for(let j=0;j<notes.length;j++){const ratio=2**(notes[j]/12),n=Math.min(Math.floor(src.length/ratio),Math.round(dur[j]*sampleRate));const fade=Math.max(1,Math.min(240,Math.floor(n/5)));for(let i=0;i<n;i++){const pos=i*ratio,idx=Math.floor(pos),frac=pos-idx;const val=(src[idx]||0)*(1-frac)+(src[idx+1]||0)*frac;const gain=Math.min(1,i/fade,(n-i)/fade)*.85;out[at+i]=Math.max(-32768,Math.min(32767,Math.round(val*gain)));}at+=Math.round((dur[j]+.065)*sampleRate);}const wav=new ArrayBuffer(44+out.length*2),v=new DataView(wav);const tag=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};tag(0,'RIFF');v.setUint32(4,wav.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,24000,true);v.setUint32(28,48000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,out.length*2,true);for(let i=0;i<out.length;i++)v.setInt16(44+i*2,out[i],true);return new Blob([wav],{type:'audio/wav'});}
async function playLinaFun(kind,onDone=()=>{}){stopRecognition();cancelSpeech();const serial=voiceEpoch;speaking=true;void warmKokoro();const voice=kokoroVoice(),rate=1;let timer;try{const prepare=async()=>{const get=async(text)=>{const key=JSON.stringify(['lina-fun-v1',voice,text]),cached=getVoiceCache(key);if(cached?.blob)return cached.blob;const blob=await generateKokoro(text,voice,serial,rate);if(serial!==voiceEpoch)throw Error('cancelled');putVoiceCache(key,blob,'kokoro:'+voice);return blob;};if(kind==='laugh')return get('Ha ha ha! Hehe!');const syllable=await get('La!');const tune=melodyWav(await readLocalPcm(syllable));const giggle=await get('Hehe!');return joinLocalSpeech([tune,giggle]);};status(kind==='sing'?'Preparing a little original tune…':'Preparing a giggle…',true);const blob=await Promise.race([prepare(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('fun preparation timeout')),35000);})]);clearTimeout(timer);if(serial!==voiceEpoch)return;status(kind==='sing'?'Lina is singing a little tune ♪':'Lina is giggling…',true);await playLocalSegment(blob,rate,serial);if(serial===voiceEpoch){speaking=false;status('');onDone();}}catch(e){if(serial!==voiceEpoch)return;stop('The local vocal effect is unavailable right now. Try Replay tune or Replay laugh.');resetKokoro();}finally{clearTimeout(timer);}}
function showLinaFun(kind,generation){const answer=kind==='sing'?'Hehe! Here is a little original tune, just for fun! ♪ La-la-la, la-la-la!':'Haha! Hehe! Let’s share a little giggle!';const bubble=msg('assistant',answer);const replay=button(kind==='sing'?'♪ Replay tune':'Replay laugh',()=>{if(controller||recognition)return;void playLinaFun(kind);});bubble.querySelector('.message-actions')?.append(replay);history.push({role:'user',text:kind==='sing'?'Sing a little tune':'Laugh with me'},{role:'assistant',text:answer});history=history.slice(-24);window.sbPendingAttachment=null;saveLiteMemory();if($('voice').checked||continuous)void playLinaFun(kind,()=>{if(continuous&&$('cloud').checked&&generation===epoch&&(document.visibilityState==='visible'||$('background-voice').checked))startRecognition(true);});else status('Select '+replay.textContent+' to hear the local vocal effect.');}

function localUtility(q){const ar=false,v=q.normalize('NFKC').replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776)).replace(/[؟?!\.]+$/,'').trim().toLowerCase().replace(/\s+/g,' ').replace(/ة/g,'ه').replace(/[أإآ]/g,'ا').replace(/[\u064b-\u065f]/g,'');const time=/^(?:what(?:'s| is)? (?:the )?time(?: is it)?(?: right)?(?: now)?|current time|time now|tell me (?:the )?time|كم الساعه(?: الحين| الان| الآن| حاليا)?|وش الساعه(?: الحين| الان)?|الساعه كم(?: الحين| الان)?|الوقت الان)$/i.test(v);const date=/^(?:what(?:'s| is)? (?:the )?date(?: is it)?(?: today)?|what day is it(?: today)?|today'?s date|date today|what(?:'s| is) today'?s date|current date|(?:وش|كم|ما|ما هو) (?:تاريخ اليوم|التاريخ(?: اليوم)?|اليوم)|تاريخ اليوم|اليوم كم)$/i.test(v);if(time||date){const f=new Intl.DateTimeFormat(ar?'ar-SA-u-ca-gregory':'en-GB',time?{hour:'numeric',minute:'2-digit',hour12:true}:{dateStyle:'full'});return (ar?(time?'الساعة الآن ': 'اليوم '):(time?'The time is ':'Today is '))+f.format(new Date())+(ar?' حسب توقيت جهازك.': ' in your device’s local time.');}const m=v.match(/^(?:(?:calculate|احسب|كم يساوي)\s+)?(-?\d+(?:\.\d+)?)\s*([+*/×÷−-])\s*(-?\d+(?:\.\d+)?)$/i);if(m){const a=Number(m[1]),b=Number(m[3]),o=m[2],n=o==='+'?a+b:o==='-'||o==='−'?a-b:o==='*'||o==='×'?a*b:b===0?NaN:a/b;return Number.isFinite(n)?String(Number(n.toPrecision(15))):(ar?'العملية غير معرّفة.':'The calculation is undefined.');}return null;}
async function submit(forceImage=false){const q=$('question').value.trim();if(!q||controller)return;stopRecognition();cancelSpeech();const generation=++epoch;const voiceMode=continuous,allowLinks=wantsReplyLinks(q);msg('user',q);$('question').value='';dismissNameCard();if(allowLinks&&isSourceFollowup(q)&&!forceImage&&!window.sbPendingAttachment){const answer=recentReplySources.length?'Here are the sources for my previous reply.':'There are no source links for my previous reply.';msg('assistant',answer,recentReplySources,true);status('');play(answer,false,()=>{if(continuous&&$('cloud').checked&&generation===epoch)startRecognition(true);});return;}recentReplySources=[];const local=!forceImage&&!window.sbPendingAttachment?localUtility(q):null;if(local!==null){msg('assistant',local);history.push({role:'user',text:q},{role:'assistant',text:local});history=history.slice(-24);saveLiteMemory();status('');play(local,false,()=>{if(continuous&&$('cloud').checked&&generation===epoch)startRecognition(true);});return;}if(forceImage||imagePrompt(q)){await generateLiteImage(q,generation,voiceMode);return;}const funKind=linaFunIntent(q);if(funKind){showLinaFun(funKind,generation);return;}if(typeof window.sbPcRequest==='function'&&window.sbPcRequest(q)){continuous=false;refreshContinuous();status('');return;}const words=q.toLowerCase().split(/\s+/).filter(x=>x.length>=3);const matches=sections.filter(x=>words.some(w=>x.slice(1).join(' ').toLowerCase().includes(w))).slice(0,6);if(!$('cloud').checked){const nav=navigationMatches(q);const answer=nav.length?t().local:(lang()==='ar'?'الذكاء السحابي غير مفعّل. افتح إعدادات الخصوصية واختر تفعيل الذكاء الاصطناعي.':'Cloud AI is disabled. Open Privacy and enable AI to chat with Lina.');msg('assistant',answer,sectionLinks(nav),allowLinks);play(answer);return;}warmServerHeart();controller=new AbortController();$('send').disabled=true;status(t().busy,true);let answer=null;try{const response=await fetch('/api/sb-ai-beta',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,englishOnly:true,nickname:visitorNickname,history:history.slice(-24),lang:lang(),timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,attachment:window.sbPendingAttachment||null,web:!window.sbPendingAttachment&&/(?:\b(?:search|look up|latest|current|weather|forecast|news|today|price|discount|release date|exchange rate)\b|ابحث|بحث|الطقس|الجو اليوم|أخبار|اخبار|آخر|احدث|أحدث|سعر|خصم|تخفيض|اليوم)/iu.test(q),voice:voiceMode||$('voice').checked,voiceEngine:'heart'}),signal:controller.signal});const result=await response.json();if(!response.ok)throw Error(result.error);if(generation!==epoch)return;const responseSources=Array.isArray(result.sources)?result.sources:[];recentReplySources=[...responseSources,...(Array.isArray(result.media)?result.media:[])].filter(x=>x&&typeof x.url==='string'&&typeof x.title==='string').filter((x,i,all)=>all.findIndex(y=>y.url===x.url)===i).slice(0,12);const cleanAnswer=String(result.answer||'').replace(/\s*【[^】\n]{1,120}】/gu,'').replace(/\s*〖[^〗\n]{1,120}〗/gu,'').trim();answer=allowLinks?cleanAnswer:stripReplyLinks(cleanAnswer);const bubble=msg('assistant',answer,[...responseSources,...sectionLinks(navigationMatches(q))],allowLinks);window.dispatchEvent(new CustomEvent('sb-lite-connection',{detail:'ok'}));if(allowLinks)showLiteMedia(bubble,result.media);else if(responseSources.length)attachReplySources(bubble,responseSources);history.push({role:'user',text:q},{role:'assistant',text:answer});history=history.slice(-24);window.sbPendingAttachment=null;saveLiteMemory();status('');}catch(e){if(generation===epoch){window.dispatchEvent(new CustomEvent('sb-lite-connection',{detail:'error'}));msg('assistant',errorLabels[e.message]?.[lang()==='ar'?0:1]||t().error,[]);continuous=false;refreshContinuous();status('');}}finally{if(generation===epoch){controller=null;$('send').disabled=false;}}if(generation!==epoch||!answer)return;play(answer,false,()=>{if(continuous&&$('cloud').checked&&generation===epoch&&(document.visibilityState==='visible'||$('background-voice').checked))startRecognition(true);});}
$('form').addEventListener('submit',e=>{e.preventDefault();void submit();});$('create-image').addEventListener('click',()=>{if(controller)return;if(!$('question').value.trim()){$('question').placeholder='Describe your image: anime, landscape, character, logo…';$('question').focus();status('Describe the image, then select Create image.');return;}void submit(true);});
$('question').addEventListener('keydown',e=>{
 if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
  e.preventDefault();
  if(!controller&&$('question').value.trim())$('form').requestSubmit($('send'));
 }
});
$('mic').addEventListener('click',()=>{if(recognition&&!continuous){try{recognition.stop();}catch{stop();}return;}if(continuous)stop();if(controller)return;cancelSpeech();startRecognition(false);});
$('continuous').addEventListener('click',()=>{if(continuous){stop();return;}if(!$('cloud').checked){status(t().consent);return;}if(!canRecord()){status(t().voiceOff);return;}if(controller)return;stopRecognition();cancelSpeech();continuous=true;micRetries=0;$('voice').checked=true;refreshContinuous();warmServerHeart();startRecognition(true);});
$('sample').addEventListener('click',()=>{if(controller||continuous||recognition)return;
play(voiceText('يا هلا، أنا لينا. وش ودّك أساعدك فيه اليوم؟','Hi! I’m Lina. How can I help you today?'),true);});
$('stop').addEventListener('click',()=>stop());$('clear').addEventListener('click',()=>{stop();history=[];recentReplySources=[];window.sbPendingAttachment=null;eraseLiteMemory();clearVoiceCache();clearGeneratedImages();$('chat').replaceChildren();$('question').value='';status('');visitorNickname='';nameCard=null;showLinaWelcome();});

$('gender').addEventListener('change',()=>{if(continuous||speaking||recognition)stop();selectedVoices.en='';refreshVoices();});$('voice-choice').addEventListener('change',()=>{if(continuous||speaking||recognition||controller)stop();if(kokoroWarmJob&&kokoroWarmJob.voice!==kokoroVoice())resetKokoro();selectedVoices.en=$('voice-choice').value;refreshVoices();saveVoicePrefs();});$('rate').addEventListener('input',()=>{rates[lang()]=Number($('rate').value);$('rate-value').textContent=rates[lang()].toFixed(2)+'×';applyAudioRate();saveVoicePrefs();});
$('cloud').addEventListener('change',()=>{if(!$('cloud').checked){stop();history=[];recentReplySources=[];eraseLiteMemory();clearVoiceCache();resetKokoro();}});$('voice').addEventListener('change',()=>{if(!$('voice').checked){if(continuous)stop();else cancelSpeech();}});
window.addEventListener('pagehide',()=>{stop();clearVoiceCache();resetKokoro();});document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&!$('background-voice').checked&&(continuous||recognition||speaking))stop();});$('background-voice').addEventListener('change',()=>{if(!$('background-voice').checked&&document.visibilityState==='hidden')stop();});loadVoicePrefs();render();showLinaWelcome();restoreLiteMemory();$('voice').addEventListener('change',()=>{if(!$('voice').checked){if(speaking||continuous)stop();return;}});

function eraseLiteMemory(){try{localStorage.removeItem('sb-lite-history-v1')}catch{}}function saveLiteMemory(){if(!$('lite-memory')?.checked)return;try{localStorage.setItem('sb-lite-history-v1',JSON.stringify(history.slice(-24).map(x=>({role:x.role,text:x.text.slice(0,1800)}))))}catch{status(lang()==='ar'?'تعذر حفظ الذاكرة محليًا.':'Could not save local memory.')}}function restoreLiteMemory(){const m=$('lite-memory');if(!m)return;try{const saved=JSON.parse(localStorage.getItem('sb-lite-history-v1')||'null');if(Array.isArray(saved)){history=saved.slice(-24).filter(x=>x&&['user','assistant'].includes(x.role)&&typeof x.text==='string').map(x=>({role:x.role,text:x.text.slice(0,1800)}));m.checked=true;for(const x of history)msg(x.role,x.text)}}catch{eraseLiteMemory()}m.addEventListener('change',()=>{if(m.checked)saveLiteMemory();else eraseLiteMemory()});$('lite-forget').addEventListener('click',()=>{m.checked=false;$('clear').click();$('lite-dialog').close()})}function showLiteMedia(bubble,items){if(!Array.isArray(items)||!items.length||!bubble)return;const box=document.createElement('section');box.className='lite-media';const title=document.createElement('h4');title.textContent=lang()==='ar'?'وسائط وروابط مرتبطة':'Related media and links';const grid=document.createElement('div');grid.className='lite-media-grid';for(const x of items.slice(0,5)){try{const u=new URL(x.url);if(u.protocol!=='https:'||!(['commons.wikimedia.org','www.youtube.com','www.google.com','myanimelist.net'].includes(u.hostname)||(x.kind==='education'&&['wwwn.cdc.gov','www.cdc.gov','medlineplus.gov'].includes(u.hostname))))continue;const a=link(String(x.title).slice(0,150),u.href);if(x.thumb){const im=new URL(x.thumb);if(im.protocol==='https:'&&(['upload.wikimedia.org','cdn.myanimelist.net','i.ytimg.com'].includes(im.hostname)||(x.kind==='education'&&im.hostname==='wwwn.cdc.gov'&&/^\/phil\/PHIL_Images\/14837\/14837_lores\.jpg$/.test(im.pathname)))){const img=document.createElement('img');img.src=im.href;img.alt=String(x.title).slice(0,150);img.loading='lazy';img.referrerPolicy='no-referrer';img.addEventListener('error',()=>img.remove(),{once:true});a.prepend(img)}}const s=document.createElement('small');s.textContent=x.kind==='search'?(lang()==='ar'?'رابط بحث وليس نتيجة مؤكدة':'Search link, not a verified result'):String(x.source||'Wikimedia Commons')+' · '+(x.kind==='video'?(lang()==='ar'?'شاهد الفيديو':'Watch video'):(lang()==='ar'?'المصدر':'Source'));a.append(s);grid.append(a)}catch{}}if(!grid.childElementCount)return;box.append(title,grid);const p=document.createElement('p');p.textContent=lang()==='ar'?'الوسائط الخارجية قد لا تطابق السؤال بدقة.':'External media may not match the question exactly.';box.append(p);bubble.append(box);$('chat').scrollTop=$('chat').scrollHeight;}

function parseVoicePrefs(raw){try{const p=JSON.parse(raw||'null');if(!p||typeof p!=='object')return null;const result={language:p.language==='en'?'en':'ar',dialect:p.dialect==='ar'?'ar':'ar-SA',voice:p.voice===true,autoByLang:{ar:typeof p.autoByLang?.ar==='boolean'?p.autoByLang.ar:(p.language!=='en'&&p.voice===true),en:typeof p.autoByLang?.en==='boolean'?p.autoByLang.en:true},background:p.background===true,economy:p.economy!==false,rates:{ar:0.95,en:1},selected:{ar:'',en:''}};for(const k of ['ar','en']){const r=p.rates?.[k];if(typeof r==='number'&&Number.isFinite(r)&&r>=0.5&&r<=2)result.rates[k]=r;const x=p.selected?.[k];if(typeof x==='string'&&x.length<=300)result.selected[k]=x;}return result;}catch{return null;}}
function saveVoicePrefs(){voiceAutoByLang.en=$('voice').checked;try{localStorage.setItem('sb-lite-voice-prefs-v1',JSON.stringify({language:'en',rates,selected:selectedVoices,voice:$('voice').checked,autoByLang:voiceAutoByLang,background:$('background-voice').checked}));}catch{}}
function loadVoicePrefs(){try{const p=parseVoicePrefs(localStorage.getItem('sb-lite-voice-prefs-v1'));if(p){rates=p.rates;selectedVoices.en=p.selected.en;voiceAutoByLang.en=p.autoByLang.en;$('background-voice').checked=p.background;}}catch{}if(!selectedVoices.en||selectedVoices.en==='nabra'||selectedVoices.en.startsWith('cloud:'))selectedVoices.en='kokoro:af_heart';$('voice').checked=voiceAutoByLang.en;$('gender').value='female';for(const id of ['voice','background-voice','continuous'])$(id).addEventListener(id==='continuous'?'click':'change',saveVoicePrefs);$('rate-reset').addEventListener('click',()=>{rates[lang()]=lang()==='ar'?0.95:1;$('rate').value=rates[lang()];$('rate-value').textContent=rates[lang()].toFixed(2)+'×';applyAudioRate();saveVoicePrefs();});window.addEventListener('pagehide',saveVoicePrefs);}

function imagePrompt(q){const s=q.trim();if(s.length<8||s.length>1500)return null;const core=s.replace(/^(?:(?:please|hey lina|lina)[,!:]?\s*|(?:can|could|would|will)\s+you\s+|i(?:'d like| would like| want)(?: you)?\s+to\s+)+/i,'');if(/^(?:draw|paint|illustrate|sketch|render)\s+.{3,}$/is.test(core))return s;if(/^(?:generate|create|design|make|produce)\s+(?:me\s+)?(?:an?\s+|the\s+|some\s+)?(?:(?:[a-z-]+\s+){0,5})?(?:images?|pictures?|pics?|photos?|illustrations?|wallpapers?|posters?|logos?|artwork|art|portraits?|sketches?|drawings?|anime|concept art|character designs?)\b.{0,}$/is.test(core)&&/\s.{3,}$/.test(core))return s;return null;}
const generatedImages=new Set();function clearGeneratedImages(){for(const u of generatedImages)URL.revokeObjectURL(u);generatedImages.clear();}window.addEventListener('pagehide',clearGeneratedImages);
async function generateLiteImage(q,generation,voiceMode){if(!$('cloud').checked){continuous=false;refreshContinuous();msg('assistant',voiceText('فعّل موافقة الخدمة أولًا لتوليد الصورة.','Enable service consent before generating an image.'));return;}controller=new AbortController();$('send').disabled=true;status(voiceText('جاري إنشاء الصورة…','Generating image…'),true);let answer='',retryAfter=0;try{const r=await fetch('/api/sb-ai-image',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:q,lang:'en',consent:true,imageMode:true}),signal:controller.signal});if(!r.ok){const e=await r.json().catch(()=>({}));retryAfter=Math.max(0,Math.min(86400,Number(e.retryAfter)||0));throw Error(e.error||'image_provider');}if(r.headers.get('content-type')?.split(';')[0]!=='image/jpeg')throw Error('image_provider');const blob=await r.blob();if(generation!==epoch)return;if(!blob.size||blob.size>3500000)throw Error('image_provider');const url=URL.createObjectURL(blob);generatedImages.add(url);answer=voiceText('تفضل، هذه الصورة التي أنشأتها بناءً على طلبك.','Here is the image generated from your request.');const bubble=msg('assistant',answer),img=document.createElement('img'),download=document.createElement('a');img.src=url;img.alt=voiceText('صورة مولدة بالذكاء الاصطناعي','AI-generated image');img.className='lite-generated-image';download.href=url;download.download='BYTE-AI-image.jpg';download.textContent=voiceText('تحميل الصورة','Download image');download.className='lite-image-download';bubble.append(img,download);$('chat').scrollTop=$('chat').scrollHeight;history.push({role:'user',text:q},{role:'assistant',text:answer});history=history.slice(-12);saveLiteMemory();status('');}catch(e){if(generation!==epoch)return;const errors={image_disabled:['ميزة توليد الصور جاهزة للربط لكنها غير مفعلة حاليًا.','Image generation is prepared but not enabled yet.'],image_limit:['بلغنا حد التوليد المؤقت. جرّب لاحقًا.','Image generation limit reached. Try later.'],image_local_limit:['وصلت إلى حد الموقع: 100 طلب خلال 10 ثوانٍ.','Site limit reached: 100 requests per 10 seconds.'],image_daily_limit:['وصلت النسخة التجريبية إلى حد 100 طلب يوميًا.','The site has reached its temporary daily image limit.'],image_provider_limit:['وصلت خدمة Cloudflare إلى حد الاستخدام المتاح.','Cloudflare usage limit reached.'],image_blocked:['عذرًا، لا يمكن توليد صورة بهذا الوصف. جرّب وصفًا آمنًا آخر.','I can create anime and other creative images, but this particular description was blocked by the safety check. Try a safe, more specific description.'],image_safety_unavailable:['تعذر التحقق من سلامة الطلب حاليًا.','The image safety service is temporarily unavailable. Your request was not classified as prohibited. Please try again.'],image_provider_auth:['خدمة الصور غير متصلة.','Image provider credentials or access need attention. Please try later.'],image_provider_busy:['خدمة الصور مشغولة.','Image servers are temporarily busy. Try again later.'],image_provider_timeout:['انتهت مهلة التوليد.','Image generation timed out at the provider. Try again later.'],image_provider_response:['استجابة الصور غير صالحة.','The image provider returned an invalid image. Try again later.'],invalid_request:['اكتب وصف الصورة.','Describe your image in a few words and try again.'],image_provider:['تعذر إنشاء الصورة حاليًا. جرّب لاحقًا.','Image generation failed. Try later.']};answer=errors[e.message]?.[lang()==='ar'?0:1]||errors.image_provider[lang()==='ar'?0:1];if(retryAfter&&['image_local_limit','image_daily_limit','image_provider_limit','image_provider_busy'].includes(e.message)){if(retryAfter<60){answer+=' '+voiceText('أعد المحاولة بعد نحو '+Math.ceil(retryAfter)+' ثانية.','Try again in about '+Math.ceil(retryAfter)+' seconds.');}else{const mins=Math.max(1,Math.ceil(retryAfter/60));answer+=' '+voiceText('أعد المحاولة بعد نحو '+mins+' دقيقة.','Try again in about '+mins+' minutes.');}}msg('assistant',answer);status('');}finally{if(generation===epoch){controller=null;$('send').disabled=false;}}if(generation!==epoch||!answer)return;play(answer,false,()=>{if(continuous&&$('cloud').checked&&generation===epoch&&(document.visibilityState==='visible'||$('background-voice').checked))startRecognition(true);});}

function dropVoiceCache(key){const e=voiceCache.get(key);if(e){voiceCacheBytes-=e.blob.size;voiceCache.delete(key);}}
function clearVoiceCache(){voiceCache.clear();voiceCacheBytes=0;}
function getVoiceCache(key){const e=voiceCache.get(key);if(!e)return null;if(Date.now()-e.at>30*60000){dropVoiceCache(key);return null;}voiceCache.delete(key);voiceCache.set(key,e);return e;}
function putVoiceCache(key,blob,provider){if(!blob.size||blob.size>12000000)return;dropVoiceCache(key);voiceCache.set(key,{blob,provider,at:Date.now()});voiceCacheBytes+=blob.size;while(voiceCache.size>12||voiceCacheBytes>24*1024*1024)dropVoiceCache(voiceCache.keys().next().value);}
function kokoroVoice(){const id=$('voice-choice').value.slice(7);return KOKORO_VOICES.includes(id)?id:'af_heart';}
function cancelKokoroJob(){const p=kokoroPending;kokoroPending=null;if(p){clearTimeout(p.timer);try{kokoroWorker?.postMessage({type:'cancel',id:p.id});}catch{}p.reject(Error('cancelled'));}}
function resetKokoro(){cancelKokoroJob();const warm=kokoroWarmJob;kokoroWarmJob=null;kokoroWarm=null;kokoroReadyVoice='';if(warm){clearTimeout(warm.timer);warm.reject(Error('cancelled'));}if(kokoroWorker){kokoroWorker.terminate();kokoroWorker=null;}}
function getKokoroWorker(){if(kokoroWorker)return kokoroWorker;const path='/assets/kokoro-v1/worker.mjs?v=6'+(kokoroSingle?'&single=1':'');let url=path;if(window.trustedTypes){kokoroPolicy??=trustedTypes.createPolicy('sb-kokoro-worker',{createScriptURL:s=>{if(!['/assets/kokoro-v1/worker.mjs?v=6','/assets/kokoro-v1/worker.mjs?v=6&single=1'].includes(s))throw Error('invalid worker');return s;}});url=kokoroPolicy.createScriptURL(path);}const w=new Worker(url,{type:'module',name:'sb-kokoro'});kokoroWorker=w;
w.onerror=()=>{if(kokoroWorker!==w)return;const p=kokoroPending;if(p){clearTimeout(p.timer);kokoroPending=null;p.reject(Error('worker_error'));}resetKokoro();};
w.onmessage=({data:m})=>{if(kokoroWorker!==w)return;const warm=kokoroWarmJob,p=kokoroPending;
 if(warm&&m?.id===warm.id){if(m.type==='progress'||m.type==='stage'){updateKokoroProgress(m);armKokoroDeadline(warm,appleMobile?45000:(m.type==='progress'?25000:20000),appleMobile?120000:60000);return;}if(m.type==='ready'||m.type==='error'){clearTimeout(warm.timer);kokoroWarmJob=null;if(m.type==='ready'){kokoroReadyVoice=warm.voice;kokoroBackend=m.backend||'CPU';kokoroStage='ready';warm.resolve(true);}else warm.reject(Error(m.reason||'warmup_failed'));}return;}
 if(!p||m?.id!==p.id||p.serial!==voiceEpoch)return;
 if(m.type==='progress'||m.type==='stage'){updateKokoroProgress(m);armKokoroDeadline(p,appleMobile?45000:(m.type==='progress'?25000:20000),appleMobile?120000:60000);}
 else if(m.type==='generating'){kokoroStage='generating';kokoroBackend=m.backend||'CPU';armKokoroDeadline(p,Math.min(120000,Math.max(18000,p.length*650)),150000);if(!cloudAudio)status('Preparing voice…',true);}
 else if(m.type==='audio'||m.type==='error'){clearTimeout(p.timer);kokoroPending=null;if(m.type==='audio'&&m.blob instanceof Blob&&m.blob.type==='audio/wav'&&m.blob.size>44&&m.blob.size<=10000000){kokoroReadyVoice=p.voice;kokoroBackend=m.backend||'CPU';p.resolve(m.blob);}else p.reject(Error(m.reason||'local_engine_failed'));}
};return w;}

function updateKokoroProgress(m){if(m.type==='progress'){kokoroStage='download';kokoroLoaded=Math.round(m.loaded/1048576);}else{kokoroStage=m.stage||'loading';}if(!speaking||cloudAudio)return;showKokoroStage();}
function showKokoroStage(){status(kokoroStage==='download'?'Preparing your voice for the first time…':'Preparing voice…',true);}
function armKokoroDeadline(job,ms,cap){clearTimeout(job.timer);const left=Math.max(1,Math.min(ms,job.started+cap-Date.now()));job.timer=setTimeout(()=>{if(kokoroWarmJob===job||kokoroPending===job){if(kokoroPending===job)kokoroPending=null;if(kokoroWarmJob===job)kokoroWarmJob=null;resetKokoro();job.reject(Error('HEART engine timeout'));}},left);}
function warmKokoro(){if(lang()==='ar'||!usesKokoro()||!$('voice').checked)return Promise.resolve(false);const voice=kokoroVoice();if(kokoroWorker&&kokoroReadyVoice===voice)return Promise.resolve(true);if(kokoroWarm)return kokoroWarm;if(kokoroPending)return Promise.resolve(false);let promise;try{const w=getKokoroWorker(),id=++kokoroRequestId;promise=new Promise((resolve,reject)=>{kokoroWarmJob={id,voice,resolve,reject,started:Date.now(),timer:null};kokoroStage='loading';armKokoroDeadline(kokoroWarmJob,appleMobile?45000:25000,appleMobile?120000:60000);w.postMessage({id,voice,type:'warmup'});});}catch{return Promise.resolve(false);}const settled=promise.catch(()=>false).finally(()=>{if(kokoroWarm===settled)kokoroWarm=null;});kokoroWarm=settled;return settled;}
function requestKokoroCPU(text,voice,serial,rate){return new Promise((resolve,reject)=>{const w=getKokoroWorker(),id=++kokoroRequestId;kokoroPending={id,voice,serial,resolve,reject,length:text.length,started:Date.now(),timer:null};armKokoroDeadline(kokoroPending,kokoroReadyVoice===voice?Math.min(120000,Math.max(18000,text.length*650)):(appleMobile?45000:25000),150000);w.postMessage({id,text,voice,rate,type:'speak'});});}
async function generateKokoro(text,voice,serial,rate){if(kokoroWarm){if(!cloudAudio)showKokoroStage();const warmed=await kokoroWarm;if(!warmed&&serial===voiceEpoch){resetKokoro();kokoroSingle=true;if(!cloudAudio)status('Preparing voice…',true);}}if(serial!==voiceEpoch)throw Error('cancelled');try{return await requestKokoroCPU(text,voice,serial,rate);}catch(e){if(serial!==voiceEpoch||kokoroSingle)throw e;resetKokoro();kokoroSingle=true;if(!cloudAudio)status('Preparing voice…',true);return await requestKokoroCPU(text,voice,serial,rate);}}

function primeAppleAudio(){if(!appleMobile||appleAudioUnlocked||appleAudioPriming||cloudAudio)return;try{const a=appleAudio??=new Audio();a.setAttribute('playsinline','');const wav=new ArrayBuffer(44+480),v=new DataView(wav);const tag=(at,t)=>{for(let i=0;i<t.length;i++)v.setUint8(at+i,t.charCodeAt(i));};tag(0,'RIFF');v.setUint32(4,wav.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,24000,true);v.setUint32(28,48000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,480,true);const u=URL.createObjectURL(new Blob([wav],{type:'audio/wav'}));appleAudioPrimingUrl=u;a.src=u;appleAudioPriming=Promise.resolve(a.play()).then(()=>{appleAudioUnlocked=true;},()=>{}).finally(()=>{if(appleAudioPrimingUrl===u)appleAudioPrimingUrl=null;URL.revokeObjectURL(u);appleAudioPriming=null;});}catch{if(appleAudioPrimingUrl){URL.revokeObjectURL(appleAudioPrimingUrl);appleAudioPrimingUrl=null;}appleAudioPriming=null;}}
document.addEventListener('click',e=>{if(e.isTrusted)primeAppleAudio();},true);
document.addEventListener('keydown',e=>{if(e.isTrusted&&e.key==='Enter')primeAppleAudio();},true);
let waveFrame=0,waveGeneration=0;
function stopVoiceWave(){waveGeneration++;if(waveFrame)cancelAnimationFrame(waveFrame);waveFrame=0;document.body.style.removeProperty('--speech-level');document.body.style.removeProperty('--speech-shape');const wave=$('lina-wave');if(wave){wave.classList.remove('real-wave');for(const bar of wave.children)bar.style.removeProperty('transform');}}
function startVoiceWave(a,blob,serial){
 stopVoiceWave();const token=waveGeneration;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 void speechPcm(blob).then(pcm=>{
 if(token!==waveGeneration||serial!==voiceEpoch||cloudAudio!==a)return;
 const step=240,count=Math.ceil(pcm.length/step),envelope=new Float32Array(count),shape=new Float32Array(count);
 for(let i=0;i<count;i++){let sum=0,delta=0,n=0,last=pcm[i*step]||0;for(let j=i*step;j<Math.min((i+1)*step,pcm.length);j+=2){const v=pcm[j];sum+=v*v;delta+=(v-last)**2;last=v;n++;}const rms=Math.sqrt(sum/Math.max(n,1));envelope[i]=Math.max(0,Math.min(1,(rms-120)/4400));shape[i]=Math.min(1,Math.sqrt(delta/Math.max(sum,1))*.9);}
 const wave=$('lina-wave'),bars=wave?[...wave.children]:[];wave?.classList.add('real-wave');
 let level=0,width=.5;
 const sample=(idx)=>envelope[Math.max(0,Math.min(count-1,idx))]||0;
 function frame(){
 if(token!==waveGeneration)return;
 if(serial!==voiceEpoch||cloudAudio!==a){stopVoiceWave();return;}
 const idx=Math.max(0,Math.floor(a.currentTime*100)),silent=a.paused||a.muted||a.ended;
 const amp=silent?0:Math.max(sample(idx),sample(idx+1)*.65);
 level=silent?0:level+(amp-level)*(amp>level?.82:.55);width+=( (shape[idx]||.25)-width)*.48;
 document.body.style.setProperty('--speech-level',level.toFixed(3));document.body.style.setProperty('--speech-shape',width.toFixed(3));
 for(let i=0;i<bars.length;i++){const e=silent?0:sample(idx+(i-2)*2);bars[i].style.transform='scaleY('+(.14+.86*e).toFixed(3)+')';}
 waveFrame=requestAnimationFrame(frame);}
 frame();
 }).catch(()=>{});
}
function playLocalSegment(blob,rate,serial,onFirstPlay=()=>{},elapsed=0){return new Promise((resolve,reject)=>{if(serial!==voiceEpoch){reject(Error('cancelled'));return;}const url=URL.createObjectURL(blob),a=appleMobile?(appleAudio??=new Audio()):new Audio();a.setAttribute('playsinline','');a.src=url;cloudAudio=a;audioUrl=url;generatedRate=rate;a.preservesPitch=true;applyAudioRate();const unbindReply=bindReplyAudio(a,blob,elapsed);let done=false,started=false,retry=null,watchdog=null;const paused=()=>{clearTimeout(watchdog);if(!done&&serial===voiceEpoch)status('');};a.addEventListener('pause',paused);const finish=(err)=>{if(done)return;done=true;a.removeEventListener('pause',paused);unbindReply();stopVoiceWave();retry?.remove();a.onended=a.onerror=a.onplaying=null;clearTimeout(watchdog);if(cloudAudio===a)cloudAudio=null;if(audioUrl===url)audioUrl=null;URL.revokeObjectURL(url);segmentAbort=null;err?reject(err):resolve(Number.isFinite(a.duration)?a.duration:0);};segmentAbort=()=>{a.pause();finish(Error('cancelled'));};a.onended=()=>finish();a.onerror=()=>finish(Error('audio playback'));a.onplaying=()=>{if(done||serial!==voiceEpoch)return;status('Speaking…',true);startVoiceWave(a,blob,serial);if(!started){started=true;onFirstPlay();}clearTimeout(watchdog);watchdog=setTimeout(()=>finish(Error('audio playback timeout')),Math.max(20000,((Number.isFinite(a.duration)?a.duration:30)/Math.max(.25,a.playbackRate)+15)*1000));};const start=()=>{if(done||serial!==voiceEpoch)return;clearTimeout(watchdog);watchdog=setTimeout(()=>finish(Error('audio playback timeout')),20000);Promise.resolve(a.play()).then(()=>{if(done)return;retry?.remove();retry=null;if(appleMobile)appleAudioUnlocked=true;status('Speaking…',true);}).catch(err=>{if(done||serial!==voiceEpoch)return;if(err?.name==='NotAllowedError'){clearTimeout(watchdog);watchdog=setTimeout(()=>finish(Error('audio playback permission timeout')),120000);appleAudioUnlocked=false;status('Voice ready. Tap Play audio to continue.',true);if(!retry){retry=button('Play audio',start);$('status').after(retry);}return;}finish(err);});};start();});}

// Decode the known local PCM WAV format, rather than appending WAV headers or starting independent audio elements.
async function readLocalPcm(blob){const v=new DataView(await blob.arrayBuffer());const tag=(i)=>String.fromCharCode(v.getUint8(i),v.getUint8(i+1),v.getUint8(i+2),v.getUint8(i+3));if(v.byteLength<44||tag(0)!=='RIFF'||tag(8)!=='WAVE')throw Error('invalid WAV');let fmt=null,data=null;for(let at=12;at+8<=v.byteLength;){const type=tag(at),size=v.getUint32(at+4,true),p=at+8;if(size>v.byteLength-p)throw Error('invalid WAV chunk');if(type==='fmt '&&size>=16)fmt={format:v.getUint16(p,true),channels:v.getUint16(p+2,true),rate:v.getUint32(p+4,true),bits:v.getUint16(p+14,true)};if(type==='data'&&!data){if(size%2)throw Error('invalid PCM');data=new Int16Array(size/2);for(let i=0;i<data.length;i++)data[i]=v.getInt16(p+i*2,true);}at=p+size+(size%2);}if(!fmt||fmt.format!==1||fmt.channels!==1||fmt.bits!==16||fmt.rate!==24000||!data?.length)throw Error('unsupported local WAV');return data;}
const decodedSpeech=new WeakMap();
function speechPcm(blob){
  let pcm=decodedSpeech.get(blob);
  if(!pcm){pcm=blob.type==='audio/wav'?readLocalPcm(blob).catch(()=>decodeSpeechPcm(blob)):decodeSpeechPcm(blob);decodedSpeech.set(blob,pcm);pcm.catch(()=>decodedSpeech.delete(blob));}
  return pcm;
}
async function decodeSpeechPcm(blob){
  const Context=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!Context)throw Error('Audio decoding unavailable');
  const context=new Context(1,1,24000);
  const audio=await context.decodeAudioData(await blob.arrayBuffer());
  return Int16Array.from(audio.getChannelData(0),sample=>Math.round(Math.max(-1,Math.min(1,sample))*32767));
}
function trimSpeechBoundary(pcm,trimStart,trimEnd){
  const window=240,keep=1920;
  const silent=(from,to)=>{
    let energy=0;
    for(let index=from;index<to;index++)energy+=pcm[index]**2;
    return energy/(to-from)<100**2;
  };
  let start=0,end=pcm.length;
  if(trimStart)while(start+window<end&&silent(start,start+window))start+=window;
  if(trimEnd)while(end-window>start&&silent(end-window,end))end-=window;
  return pcm.subarray(Math.max(0,start-keep),Math.min(pcm.length,end+keep));
}
async function joinLocalSpeech(blobs,trimBoundaries=false){if(blobs.length===1)return blobs[0];const parts=[];let total=0;for(let i=0;i<blobs.length;i++){const pcm=await speechPcm(blobs[i]);const part=trimBoundaries?trimSpeechBoundary(pcm,i>0,i+1<blobs.length):pcm;parts.push(part);total+=part.length;}if(total>24000000)throw Error('audio too long');const wav=new ArrayBuffer(44+total*2),v=new DataView(wav);const tag=(at,s)=>{for(let i=0;i<s.length;i++)v.setUint8(at+i,s.charCodeAt(i));};tag(0,'RIFF');v.setUint32(4,36+total*2,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,24000,true);v.setUint32(28,48000,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,total*2,true);let at=44;for(const pcm of parts){for(const x of pcm){v.setInt16(at,x,true);at+=2;}}return new Blob([wav],{type:'audio/wav'});}
function renderNameCard(){if(!nameCard)return;const ar=lang()==='ar';
const bubble = nameCard.greeting.parentElement;
bubble.dataset.persona = 'lina';
nameCard.greeting.textContent = ar
  ? 'مرحباً بك في سعودي بايت! 😊\nأنا لينا، مساعدتك الذكية هنا. كيف أقدر أساعدك اليوم؟'
  : 'Hi! I’m Lina, your SAUDI BYTE AI assistant. How can I help you today?';
if (linaDesktop.matches) {
  let entry = replyPlayers.get(bubble);
  if (!entry) {
    const timestamp = document.createElement('time');
    timestamp.dateTime = new Date().toISOString();
    timestamp.textContent = new Date().toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'});
    timestamp.className = 'desktop-control welcome-time';
    bubble.insertBefore(timestamp, nameCard.form);
    bubble.insertBefore(makeReplyPlayer(bubble, nameCard.greeting.textContent), nameCard.form).classList.add('welcome-player');
    entry = replyPlayers.get(bubble);
  }
  entry.text = nameCard.greeting.textContent;
  entry.voice = $('voice-choice').value;
}nameCard.input.placeholder=ar?'اسم أو لقب اختياري':'Optional nickname';nameCard.input.setAttribute('aria-label',nameCard.input.placeholder);nameCard.ok.textContent=ar?'تم':'Continue';nameCard.skip.textContent=ar?'تخطي':'Skip';nameCard.note.textContent=ar?'الاسم اختياري، ويُرسل مع سؤالك إلى Gemini عند موافقتك. لا تكتب بيانات شخصية حساسة.':'Optional. Shared with Gemini only after consent.';nameCard.input.setCustomValidity('');}
$('desktop-nickname').addEventListener('click', () => {
  $('lite-menu').open = false;
  if (!nameCard) showLinaWelcome();
  nameCard.form.classList.add('desktop-open');
  nameCard.input.focus();
});
function dismissNameCard(){if(!nameCard)return;nameCard.form.remove();nameCard=null;}
function showLinaWelcome(){const d=document.createElement('div');d.className='message assistant';d.dir='auto';const greeting=document.createElement('p');const form=document.createElement('form');form.id='lina-nickname-form';form.className='message-actions';form.style.flexWrap='wrap';const input=document.createElement('input');input.id='lina-nickname';input.type='text';input.maxLength=32;input.autocomplete='off';input.style.minWidth='0';input.style.maxWidth='100%';input.style.flex='1 1 160px';const ok=document.createElement('button');ok.type='submit';const skip=document.createElement('button');skip.type='button';const note=document.createElement('small');note.style.flexBasis='100%';form.append(input,ok,skip,note);d.append(greeting,form);$('chat').append(d);nameCard={greeting,form,input,ok,skip,note};renderNameCard();form.addEventListener('submit',e=>{e.preventDefault();const n=input.value.normalize('NFC').trim().replace(/\s+/g,' ');if(!n){dismissNameCard();return;}if(n.length>32||!/^[\p{L}\p{M}\p{N} _.'’-]+$/u.test(n)||/\d{4,}/.test(n)){input.setCustomValidity(lang()==='ar'?'اكتب اسمًا أو لقبًا قصيرًا فقط.':'Enter a short name or nickname only.');input.reportValidity();return;}visitorNickname=n;dismissNameCard();const answer=lang()==='ar'?'يا هلا '+n+'! سعيدة بمعرفتك. وش ودك نسولف عنه اليوم؟':'Nice to meet you, '+n+'! What shall we chat about today?';msg('assistant',answer);});input.addEventListener('input',()=>input.setCustomValidity(''));skip.addEventListener('click',dismissNameCard);}
