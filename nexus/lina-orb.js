const byId = id => document.getElementById(id);
const english = () => document.documentElement.lang === 'en';
const label = (ar, en) => english() ? en : ar;
const lina = byId('lina');
if(lina){
  const insideOrb = byId('lina-orb-options');
  insideOrb?.addEventListener('click', () => byId('lina-settings')?.click());
  const prefs = byId('lina-preferences');
  if (insideOrb && prefs) {
    const reflectSettings = () => {
      insideOrb.setAttribute('aria-label',label('خيارات لينا','Lina options'));
      insideOrb.setAttribute('aria-expanded',String(prefs.open && lina.classList.contains('lina-settings-open')));
    };
    prefs.addEventListener('toggle',reflectSettings);
    new MutationObserver(reflectSettings).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
    reflectSettings();
  }
  for (const [name, controlId] of [['theme','lina-display-theme'],['font','lina-display-font']]) {
    const control = byId(controlId);
    if (!control) continue;
    const key = 'nexus-lina-display-' + name;
    try {
      const value = localStorage.getItem(key);
      if ([...control.options].some(option => option.value === value)) control.value = value;
    } catch {}
    const apply = () => lina.setAttribute('data-lina-' + name,control.value);
    control.addEventListener('change', () => {
      apply();
      try { localStorage.setItem(key,control.value); } catch {}
    });
    apply();
  }
}
const primary = document.querySelector('.stage .omni .orb');
const intelligencePreview=location.hostname==='saudi-99-preview-git-nexus-reference-preview-saudi-byte.vercel.app';
if (primary && lina && !intelligencePreview) {
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'orb lina-floating-orb';
  const panel = document.createElement('nav');
  panel.id = 'lina-orb-actions';
  panel.className = 'lina-orb-actions';
  panel.hidden = true;
  const actions = [
    ['اسأل لينا', 'Ask Lina', () => byId('status-lina')?.click()],
    ['المحادثة الصوتية', 'Voice chat', () => openVoice()],
    ['البحث الذكي', 'Smart search', () => document.querySelector('[data-panel="search"]')?.click()],
    ['أرفق صورة أو ملفًا', 'Attach image or file', () => { openChat(); byId('lina-live-file')?.click(); }],
    ['التقاط صورة', 'Take a photo', () => { openChat(); byId('lina-camera')?.click(); }],
    ['المشاهدة الرسمية', 'Official Watch', () => go('#section=movies&view=turkish')],
    ['معلومات الأنمي', 'Anime Information', () => go('#section=anime')],
    ['المكتبة الحالية', 'Current watch library', () => showLibrary()],
    ['مباريات اليوم', 'Today’s matches', () => {
      const detail={path:'/nexus/sports.html',handled:false};
      document.dispatchEvent(new CustomEvent('lina-open-page',{detail}));
      if(!detail.handled)location.assign(detail.path);
    }],
    ['الألعاب', 'Games', () => go('#section=games')],
    ['البرامج', 'Apps', () => go('#section=apps')],
    ['أدوات الموقع', 'Tools', () => go('#tools')],
    ['المساعدة التقنية', 'Technical support', () => go('#blackbox')],
    ['إعدادات لينا', 'Lina settings', () => { openChat(); byId('lina-settings')?.click(); }]
  ];
  const openChat = () => document.querySelector('[data-live-entry]:not(.orb)')?.click();
  const openVoice = () => { openChat(); byId('lina-mic')?.click(); };
  const go = hash => { location.hash = hash; };
  let trigger = launcher;
  let timer;
  let gesture = false;
  let touchY = null;
  let libraryRequest = null;
  document.body.append(launcher, panel);
  const controls = [primary, launcher];

  function setOpen(open, focus = false) {
    if(!open){libraryRequest?.abort();libraryRequest=null;render();}
    panel.hidden = !open;
    for (const button of controls) button.setAttribute('aria-expanded', String(open && button === trigger));
    if (open && focus) panel.querySelector('button')?.focus();
  }

  function render() {
    panel.setAttribute('aria-label', label('خيارات لينا', 'Lina actions'));
    for (const button of controls) {
      button.setAttribute('aria-controls', panel.id);
      button.setAttribute('aria-label', label('خيارات لينا', 'Lina actions'));
    }
    panel.replaceChildren(...actions.map(([ar, en, action]) => {
      const option = document.createElement('button');
      option.type = 'button';
      option.textContent = label(ar, en);
      option.addEventListener('click', () => { setOpen(false); action(); });
      return option;
    }));
  }

  function openWatch(title) {
    go('#section=movies');
    const frame = byId('nexus-content');
    if(!frame)return;
    let attempts=0;
    const select = () => {
      attempts++;
      const ready = frame.contentDocument?.documentElement.dataset.infinityReady==='1';
      if(!ready){if(attempts<60)setTimeout(select,120);return;}
      frame.contentWindow.dispatchEvent(new CustomEvent('sb-watch-open-title',{detail:{title}}));
    };
    setTimeout(select,100);
  }

  async function showLibrary() {
    const controller = new AbortController();
    libraryRequest = controller;
    const status = document.createElement('p');
    status.setAttribute('role','status');
    status.textContent = label('جارٍ قراءة مكتبة المشاهدة من الموقع.','Reading the site watch library.');
    const back = document.createElement('button');
    back.type = 'button';
    back.textContent = label('العودة إلى خيارات لينا','Back to Lina actions');
    back.onclick = () => {controller.abort();libraryRequest=null;render();panel.querySelector('button')?.focus();};
    panel.replaceChildren(status,back);
    setOpen(true);
    back.focus();
    const payloads = await Promise.allSettled(['/api/sb-watch-sources','/api/sb-screenings'].map(async path=>{
      const response=await fetch(path,{signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])});
      if(!response.ok)throw Error('catalogue');
      const result=await response.json();
      if(result.status!=='connected')throw Error('catalogue');
      return result;
    }));
    if(controller.signal.aborted || libraryRequest!==controller)return;
    libraryRequest=null;
    const found = payloads.flatMap(result=>{
      if(result.status!=='fulfilled')return [];
      const data=result.value;
      const vault=Date.parse(data.screeningVault?.validUntil)>Date.now()?data.screeningVault.collections:[];
      return [...(Array.isArray(data.collections)?data.collections:[]),...(Array.isArray(vault)?vault:[])];
    });
    const unique=new Map();
    for(const work of found){
      const title=typeof work?.title==='string'?work.title.trim().slice(0,130):'';
      if(!title || work.sampleEpisode?.short || work.sourceEligible!==true)continue;
      if(!unique.has(title))unique.set(title,{title,year:Number(work.releaseYear)||0});
    }
    const rows=[...unique.values()].sort((a,b)=>b.year-a.year).slice(0,12);
    status.textContent=rows.length?label('أعمال في مكتبة المشاهدة الحالية.','Works in the current watch library.'):label('تعذر العثور على أعمال من المصادر المتاحة حاليًا.','The available sources did not return any works.');
    for(const row of rows){
      const item=document.createElement('button');
      item.type='button';
      item.textContent=row.title+(row.year?' · '+row.year:'');
      item.onclick=()=>{setOpen(false);openWatch(row.title);};
      panel.append(item);
    }
  }

  for (const button of controls) {
    button.classList.add('lina-orb-launcher');
    button.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      if (gesture) { gesture = false; return; }
      const wasOpen = !panel.hidden && trigger === button;
      trigger = button;
      setOpen(!wasOpen, true);
    }, true);
    button.addEventListener('keydown', event => {
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        trigger = button;
        setOpen(true, true);
      }
    });
    button.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      gesture = false;
      touchY = event.pointerType === 'touch' ? event.clientY : null;
      timer = setTimeout(() => { gesture = true; setOpen(false); openVoice(); }, 650);
    });
    button.addEventListener('pointermove', event => {
      if (touchY === null || touchY - event.clientY < 38 || gesture) return;
      clearTimeout(timer);
      gesture = true;
      setOpen(false);
      openChat();
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
      button.addEventListener(type, () => { clearTimeout(timer); touchY = null; });
    }
  }

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !panel.hidden) { setOpen(false); trigger.focus(); }
  });
  document.addEventListener('click', event => {
    const path = event.composedPath();
    if (!panel.hidden && !path.includes(panel) && !controls.some(button => path.includes(button))) setOpen(false);
  });
  window.addEventListener('hashchange', () => setOpen(false));
  const activeOrb = lina.querySelector('.live-orb');
  function state() {
    launcher.dataset.voice = activeOrb?.dataset.voice || 'idle';
    launcher.hidden = lina.open && !lina.classList.contains('lina-mini');
  }
  new MutationObserver(state).observe(lina, { attributes: true, attributeFilter: ['open','class'] });
  if (activeOrb) {
    new MutationObserver(state).observe(activeOrb, { attributes: true, attributeFilter: ['data-voice','data-signal'] });
    const waveform = activeOrb.querySelector('svg path');
    if (waveform) {
      let lastSample = 0;
      new MutationObserver(() => {
        if (activeOrb.dataset.voice !== 'speaking' || !activeOrb.hasAttribute('data-signal')) {
          activeOrb.style.removeProperty('--lina-loudness');
          return;
        }
        if (performance.now() - lastSample < 85) return;
        lastSample = performance.now();
        const levels = [...(waveform.getAttribute('d') || '').matchAll(/L[\d.]+ ([\d.]+)/g)];
        if (levels.length) {
          const mean = levels.reduce((sum, value) => sum + Math.abs(Number(value[1]) - 32), 0) / levels.length;
          activeOrb.style.setProperty('--lina-loudness', String(Math.min(1, mean / 20)));
        }
      }).observe(waveform, { attributes: true, attributeFilter: ['d'] });
    }
  }
  new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
  render();
  setOpen(false);
  state();
}
