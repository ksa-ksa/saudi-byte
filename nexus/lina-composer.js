const dialog = document.getElementById('lina');
const chat = document.getElementById('chat');
const input = document.getElementById('chat-input');
const selector = document.getElementById('voice-language');
const languageButton = document.getElementById('nexus-language');
const voiceButton = document.getElementById('lina-voice-language');

function showComposer() {
  if (!dialog.open) return;
  if (!dialog.classList.contains('lina-writing')) document.getElementById('lina-write').click();
  document.getElementById('lina-composer-welcome').hidden = chat.childElementCount > 0;
}

function syncWithSite() {
  const english = document.documentElement.lang === 'en';
  input.placeholder = english ? 'Write your message…' : 'اكتب رسالتك هنا…';
  const voiceLanguage = english ? 'en-US' : 'ar-SA';
  if (!document.body.dataset.sbIntelligence && dialog.dataset.realtimeSession !== 'active' && selector.value !== voiceLanguage) {
    selector.value = voiceLanguage;
    selector.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function syncWithVoice() {
  const english = selector.value === 'en-US';
  if (!document.body.dataset.sbIntelligence && (document.documentElement.lang === 'en') !== english) languageButton.click();
  updateVoiceLanguageLabel();
  const listening = chat.querySelector('.lina-message-actions button[aria-pressed="true"]');
  listening?.click();
}

function updateVoiceLanguageLabel() {
  const english = selector.value === 'en-US';
  const label = document.documentElement.lang === 'ar'
    ? (english ? 'لغة صوت لينا الإنجليزية. بدّل إلى العربية' : 'لغة صوت لينا العربية. بدّل إلى الإنجليزية')
    : (english ? 'Lina uses English. Switch to Arabic' : 'Lina uses Arabic. Switch to English');
  voiceButton.setAttribute('aria-label', label);
  voiceButton.title = label;
}

new MutationObserver(showComposer).observe(dialog, { attributes: true, attributeFilter: ['open'] });
new MutationObserver(showComposer).observe(chat, { childList: true });
new MutationObserver(()=>{syncWithSite();updateVoiceLanguageLabel();}).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
selector.addEventListener('change', syncWithVoice);
syncWithSite();
updateVoiceLanguageLabel();
showComposer();

const previewVoice=location.hostname==='saudi-99-preview-git-nexus-reference-preview-saudi-byte.vercel.app';
const sectionCommands = new Map([
  ['official watch', '#section=movies'],
  ['watch library', '#section=movies'],
  ['movie information', '#section=movies&view=movie'],
  ['series information', '#section=movies&view=series'],
  ['anime information', '#section=anime'],
  ['live tv', '#section=tv'],
  ['my library', '#section=movies&view=saved'],
  ['release radar', '#section=movies&view=calendar'],
  ['football fixtures', '/nexus/sports.html'],
]);

document.getElementById('chat-form').addEventListener('submit', event => {
  if (document.getElementById('lina-mode').value === 'translate'||dialog.dataset.realtimeSession==='active') return;
  const value = input.value.trim().toLowerCase();
  const command = /^(?:please )?(?:open|show me|go to|take me to) (?:the )?(.+?)(?: section)?[.!?]*$/.exec(value);
  const destination = command && sectionCommands.get(command[1]);
  if (!destination||(previewVoice&&command[1]==='anime information')) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  input.value = '';
  if (dialog.dataset.realtimeSession!=='active')dialog.close();
  if (destination.startsWith('#')) location.hash = destination;
  else {
    const detail={path:destination,handled:false};
    document.dispatchEvent(new CustomEvent('lina-open-page',{detail}));
    if(!detail.handled)location.assign(destination);
  }
}, true);

if(previewVoice){
  const showDiagnostics=new URLSearchParams(location.search).get('linaVoiceTest')==='1';
  void import('./lina-realtime.mjs?v=12').then(({mountRealtimeVoice})=>
    mountRealtimeVoice({dialog,chat,selector,input,showDiagnostics})).catch(()=>{
      document.getElementById('lina-state').textContent=document.documentElement.lang==='ar'
      ?'تعذّر تحميل المحادثة الصوتية.':'Could not load voice chat.';
    });
}
