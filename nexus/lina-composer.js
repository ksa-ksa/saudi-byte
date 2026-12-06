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
  if (selector.value !== voiceLanguage) {
    selector.value = voiceLanguage;
    selector.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

function syncWithVoice() {
  const english = selector.value === 'en-US';
  if ((document.documentElement.lang === 'en') !== english) languageButton.click();
  const label = english ? 'Lina uses English. Switch to Arabic' : 'لغة لينا العربية. بدّل إلى الإنجليزية';
  voiceButton.setAttribute('aria-label', label);
  voiceButton.title = label;
  const listening = chat.querySelector('.lina-message-actions button[aria-pressed="true"]');
  listening?.click();
}

new MutationObserver(showComposer).observe(dialog, { attributes: true, attributeFilter: ['open'] });
new MutationObserver(showComposer).observe(chat, { childList: true });
new MutationObserver(syncWithSite).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
selector.addEventListener('change', syncWithVoice);
syncWithSite();
