'use strict';

(() => {
  const dialog = document.getElementById('lina-live-dialog');
  const categories = document.getElementById('lina-live-categories');
  const headlines = document.getElementById('lina-live-headlines');
  const status = document.getElementById('lina-live-status');
  let section = 'saudi';
  let request;

  function story(item) {
    const url = new URL(item.url);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    const card = document.createElement('li');
    const details = document.createElement('p');
    const heading = document.createElement('h3');
    const link = document.createElement('a');
    const ask = document.createElement('button');
    card.className = 'lina-live-story';
    details.textContent = [item.detail, item.date].filter(Boolean).join(' · ');
    link.textContent = item.title;
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    heading.append(link);
    ask.type = 'button';
    ask.textContent = 'Ask Lina about this';
    ask.addEventListener('click', () => {
      const question = document.getElementById('question');
      dialog.close();
      const draft = question.value.trim();
      const prompt = 'Find verified updates and explain this headline: “' + item.title + '”';
      question.value = [draft, prompt].filter(Boolean).join('\n\n').slice(0, question.maxLength);
      question.focus();
    });
    card.append(details, heading, ask);
    return card;
  }

  async function load() {
    request?.abort();
    const active = new AbortController();
    request = active;
    status.textContent = 'Loading headlines…';
    headlines.replaceChildren();
    try {
      const result = await fetch('/api/section-updates?' + new URLSearchParams({ section, lang: 'en' }), {
        signal: active.signal, cache: 'no-cache',
      });
      if (!result.ok) throw new Error('Headlines unavailable');
      const data = await result.json();
      if (active.signal.aborted) return;
      const cards = data.items.flatMap(item => {
        try { return story(item) || []; } catch { return []; }
      });
      if (!cards.length) throw new Error('No headlines');
      headlines.append(...cards);
      const updated = new Intl.DateTimeFormat('en-SA', {
        timeZone: 'Asia/Riyadh', timeStyle: 'short',
      }).format(new Date(data.updatedAt));
      status.textContent = (data.stale ? 'Last available update ' : 'Updated ') + updated + ' Riyadh time';
    } catch {
      if (!active.signal.aborted) status.textContent = 'Headlines are unavailable. Use Refresh to try again.';
    }
  }

  document.getElementById('lina-live-open').addEventListener('click', () => {
    dialog.showModal();
    void load();
  });
  document.getElementById('lina-live-close').addEventListener('click', () => dialog.close());
  document.getElementById('lina-live-refresh').addEventListener('click', () => void load());
  dialog.addEventListener('close', () => {
    if (!dialog.open) request?.abort();
  });
  categories.addEventListener('click', event => {
    const choice = event.target.closest('button[data-section]');
    if (!choice || choice.dataset.section === section) return;
    section = choice.dataset.section;
    categories.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button === choice));
    });
    void load();
  });
})();
