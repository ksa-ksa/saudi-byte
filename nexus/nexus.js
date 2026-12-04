'use strict';

(() => {
  const get = id => document.getElementById(id);
  const node = (name, text, className) => {
    const value = document.createElement(name);
    if (text != null) value.textContent = text;
    if (className) value.className = className;
    return value;
  };
  const classic = section => '/classic.html?sb-section=' + encodeURIComponent(section);
  const sections = [
    ['games','الألعاب'],['mods','المودات'],['apps','البرامج والأدوات'],['lab','التجميعات ومختبر الأداء'],
    ['deals','العروض'],['free','المجانيات'],['upcoming','الألعاب القادمة'],['guides','الشروحات والأخبار'],
    ['health','صحة الجهاز'],['movies','الأفلام والمسلسلات'],['anime','الأنمي'],['tv','التلفزيون'],
    ['themes','الثيمات'],['trending','الرائج']
  ];
  const link = (txt, href) => {
    const a = node('a', txt);
    a.href = href;
    return a;
  };
  function external(row) {
    try {
      const url = new URL(row.url);
      if (url.protocol !== 'https:' || url.username || url.password || !row.title) return null;
      const a = link(String(row.title).slice(0, 220), url.href);
      a.rel = 'noreferrer noopener';
      a.target = '_blank';
      return a;
    } catch { return null; }
  }

  for (const [slug, title] of sections) get('section-links').append(link(title, classic(slug)));
  get('section-links').append(link('تطبيق الموقع للمتصفح', classic('home')), link('إضافة Chrome وEdge', '/nexus/extension/'));
  for (const [id, label] of [['health','مركز صحة الجهاز'],['blackbox','BLACK BOX BYTE'],['radar','GLOBAL RADAR'],['lina','لينا OMNI'],['workbench','محرر الأكواد والملفات']]) {
    const b = node('button', label);
    b.type = 'button';
    b.dataset.panel = id;
    get('section-links').append(b);
  }
  let unread = 0;
  function show(id) {
    const dialog = get(id);
    if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
    if (id==='tasks') { unread=0; taskBadge(); }
  }
  document.addEventListener('click', event => {
    const item = event.target.closest('button');
    if (item?.dataset.panel) {
      const parent = item.closest('dialog');
      show(item.dataset.panel);
      if (parent && parent.id !== 'lina') parent.close();
    }
    if (item?.hasAttribute('data-close')) item.closest('dialog')?.close();
  });

  const tasks = [];
  const states = {running:'قيد التنفيذ',done:'اكتملت',failed:'تعذّرت',stopped:'توقفت'};
  function taskBadge() {
    const count = unread + tasks.filter(task => task.state === 'running').length;
    get('task-count').hidden = count === 0;
    get('task-count').textContent = count;
  }
  function taskUI(task) {
    task.bar.value = task.percent;
    task.status.textContent = task.percent + '% · ' + states[task.state];
    task.stop.disabled = task.state !== 'running';
    taskBadge();
  }
  function start(title, work, failed) {
    const controller = new AbortController();
    const row = node('article', null, 'task');
    const task = {controller, row, state:'running', percent:0, bar:node('progress'), status:node('span'), stop:node('button','أوقف المهمة')};
    const {signal} = controller;
    task.bar.max = 100;
    task.bar.setAttribute('aria-label', title);
    task.stop.type = 'button';
    task.stop.onclick = () => {
      controller.abort();
      task.state = 'stopped';
      taskUI(task);
      get('task-message').textContent = 'أوقفت مهمة ' + title;
      failed?.(true);
    };
    row.append(node('strong',title),task.bar,task.status,task.stop);
    get('task-list').prepend(row);
    get('task-message').textContent = 'بدأت مهمة ' + title;
    tasks.unshift(task);
    const prune = tasks.findLastIndex((record, i) => i >= 20 && record.state !== 'running');
    if (prune >= 0) tasks.splice(prune,1)[0].row.remove();
    taskUI(task);
    const progress = (complete, total) => {
      signal.throwIfAborted();
      task.percent = Math.max(task.percent, Math.min(99, Math.floor(100 * complete / total)));
      taskUI(task);
    };
    Promise.resolve().then(() => work({signal, progress})).then(() => {
      if (signal.aborted) return;
      task.state = 'done';
      task.percent = 100;
      if(!get('tasks').open)unread++;
      get('task-message').textContent = 'اكتملت مهمة ' + title;
    }).catch(error => {
      if (signal.aborted) return;
      task.state = 'failed';
      if(!get('tasks').open)unread++;
      get('task-message').textContent = 'تعذّرت مهمة ' + title;
      failed?.(false,error);
    }).finally(() => taskUI(task));
    return task;
  }

  async function request(path, signal, options) {
    const resp = await fetch(path, {...options,signal:AbortSignal.any([signal, AbortSignal.timeout(27000)])});
    if (!resp.ok) {
      const details=await resp.json().catch(()=>null);
      throw Error(details?.error||String(resp.status));
    }
    return resp.json();
  }

  let activeScan;
  function scan() {
    show('health');
    if (activeScan?.state === 'running') return;
    const output = get('health-result');
    output.textContent = 'جارٍ الفحص…';
    get('gauge-value').textContent = '0%';
    get('gauge-label').textContent = 'تقدم الفحص';
    const total = 7;
    let done = 0;
    const tick = progress => {
      progress(++done,total);
      get('gauge-value').textContent = Math.round(100 * done / total) + '%';
      get('gauge-arc').setAttribute('stroke-dasharray', (100 * done / total) + ' 100');
    };
    activeScan = start('فحص المتصفح والاتصال', async ({signal, progress}) => {
      const render = (id, val) => { get(id).textContent = val; tick(progress); };
      render('cores', navigator.hardwareConcurrency ? navigator.hardwareConcurrency + ' خيوط' : 'غير متاح');
      render('memory', navigator.deviceMemory ? '≈ ' + navigator.deviceMemory + ' GB' : 'غير متاح');
      const context = document.createElement('canvas').getContext('webgl');
      render('gpu', context ? 'WebGL متاح' : 'غير متاح');
      context?.getExtension('WEBGL_lose_context')?.loseContext();
      const estimate = await navigator.storage?.estimate?.().catch(() => null);
      signal.throwIfAborted();
      render('storage', Number.isFinite(estimate?.usage) ? (estimate.usage / 1048576).toFixed(1) + ' MB' : 'غير متاح');
      const times = [];
      for (let i=0;i<3;i++) {
        try {
          const time = performance.now();
          await request('/api/nexus?kind=ping', AbortSignal.any([signal,AbortSignal.timeout(4500)]),{cache:'no-store'});
          times.push(Math.round(performance.now() - time));
        } catch { signal.throwIfAborted(); }
        tick(progress);
      }
      get('gauge-label').textContent = 'اكتمل الفحص';
      output.textContent = times.length
        ? 'زمن الطلب إلى سعودي بايت: ' + times.join('، ') + ' ms\nردود: ' + times.length + ' من 3.\nالقياس يشمل الشبكة واستجابة الخادم.'
        : 'اكتملت الخطوات المحلية. تعذّر قياس زمن الاتصال.';
    }, stopped => {
      output.textContent = stopped ? 'أوقفت الفحص.' : 'تعذّر الفحص.';
      get('gauge-label').textContent = output.textContent;
    });
  }
  get('scan').onclick = scan;
  get('scan-again').onclick = scan;

  function download(text,name,type='text/plain;charset=utf-8') {
    const url = URL.createObjectURL(new Blob([text],{type}));
    const a = link('',url);
    a.download = name;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),4000);
  }

  let codeJob;
  get('code-form').onsubmit = event => {
    event.preventDefault();
    if (codeJob?.state==='running')return;
    const input=get('code-input').value;
    const output=get('code-result');
    const save=get('export-code');
    save.hidden=true;
    codeJob=start('فحص الملف النصي',({signal,progress})=>{
      signal.throwIfAborted();
      const json=get('code-type').value==='json';
      const summary='عدد الأسطر: '+input.split(/\r?\n/).length+' · أحرف: '+input.length;
      progress(1,2);
      let content=input;
      if (json) {
        try{content=JSON.stringify(JSON.parse(input),null,2);}
        catch{output.textContent='JSON غير صالح. راجع الفواصل والأقواس وعلامات الاقتباس.';throw Error('invalid JSON');}
      }
      output.textContent=summary+(json?'\nJSON صالح\n'+content.slice(0,5000):'');
      save.hidden=false;
      save.onclick=()=>download(content,json?'saudi-byte.json':'saudi-byte.txt',json?'application/json':'text/plain;charset=utf-8');
    },stopped=>{if(stopped)output.textContent='أوقف الفحص.';});
  };

  const report = get('log-result');
  let logJob;
  get('log-file').onchange = () => {
    if (get('log-file').files[0]?.name === 'saudi-byte-browser.log') {
      get('log-filter').value = 'domain|browser language|tab loading state';
    }
  };
  get('blackbox-form').onsubmit = event => {
    event.preventDefault();
    if (logJob?.state === 'running') return;
    const file = get('log-file').files[0];
    const filters = get('log-filter').value.toLowerCase().split('|').map(term=>term.trim()).filter(Boolean).slice(0,12);
    if (!file || file.size < 1 || file.size > 8*1024*1024 || !filters.length || !/\.(txt|log|csv|json)$/i.test(file.name)) {
      report.textContent = 'اختر ملفًا نصيًا مدعومًا حتى 8 ميغابايت وأدخل كلمة بحث.';
      return;
    }
    get('export-log').hidden = true;
    report.textContent = 'جارٍ قراءة الملف…';
    logJob = start('تحليل سجل محلي', async ({signal,progress}) => {
      const stream = file.stream().getReader();
      const abortRead = () => { void stream.cancel().catch(()=>{}); };
      signal.addEventListener('abort',abortRead,{once:true});
      const decoder = new TextDecoder();
      const lines = [];
      let pending = '', bytes = 0, lineNumber = 0, matches = 0;
      const inspect = line => {
        lineNumber++;
        const lower = line.toLowerCase();
        if (!filters.some(filter=>lower.includes(filter))) return;
        if (++matches <= 100) lines.push(lineNumber + ': ' + line.slice(0,600));
      };
      try {
        for (;;) {
          signal.throwIfAborted();
          const {done,value} = await stream.read();
          signal.throwIfAborted();
          if (done) break;
          bytes += value.byteLength;
          const chunks = (pending + decoder.decode(value,{stream:true})).split('\n');
          pending = chunks.pop();
          for (const chunk of chunks) inspect(chunk);
          progress(bytes,file.size);
          await new Promise(resolve => setTimeout(resolve,0));
        }
        pending += decoder.decode();
        if (pending) inspect(pending);
        report.textContent = 'السطور المطابقة: ' + matches + ' من ' + lineNumber + (matches>100?' (عرض أول 100)':'') + '\n' + lines.join('\n');
        get('export-log').hidden = false;
      } finally {
        signal.removeEventListener('abort',abortRead);
        stream.releaseLock();
      }
    }, stopped => { report.textContent = stopped ? 'أوقف تحليل السجل.' : 'تعذّر فتح السجل.'; });
  };
  get('export-log').onclick = () => download(report.textContent,'black-box-byte-report.txt');

  let radarJob, searchJob;
  const radarStatus = {none:'تعمل بصورة طبيعية',minor:'اضطراب جزئي',major:'اضطراب واسع',critical:'عطل حرج',maintenance:'صيانة',unavailable:'تعذّر الاتصال بالمصدر'};
  function updateRadar() {
    if (radarJob?.state === 'running') return;
    const list = get('radar-results');
    list.replaceChildren(node('li','جارٍ طلب الحالة…'));
    radarJob = start('تحديث الرادار',async ({signal,progress}) => {
      const data = await request('/api/nexus?kind=radar',signal);
      const rows = data.items.map((item,i) => {
        const row = node('li');
        const source = external({title:item.name,url:item.url});
        if (source) row.append(source);
        row.append(' · ' + (radarStatus[item.status]||radarStatus.unavailable));
        if (item.status!=='unavailable' && item.description) row.append(' · ' + item.description);
        progress(i+1,data.items.length);
        return row;
      });
      list.replaceChildren(...rows);
      if (!data.items.some(item=>item.status!=='unavailable')) throw Error('upstream');
      const time = new Intl.DateTimeFormat('ar-SA',{timeStyle:'short',dateStyle:'short'}).format(new Date(data.checkedAt));
      list.after(get('radar-time')||node('p'));
      list.nextElementSibling.id='radar-time';
      list.nextElementSibling.textContent='آخر تحقق: ' + time;
    }, stopped => { if (stopped || list.children.length===1) list.replaceChildren(node('li',stopped?'أوقف تحديث الحالة.':'تعذّر تحميل الحالة.')); });
  }
  get('refresh-radar').onclick = updateRadar;
  get('search-form').onsubmit = event => {
    event.preventDefault();
    if (searchJob?.state === 'running') return;
    const q = get('search-query').value.trim();
    const list = get('search-results');
    if (!q) return;
    list.replaceChildren(node('li','جارٍ البحث…'));
    searchJob = start('البحث في ويكيبيديا',async ({signal,progress}) => {
      const data = await request('/api/nexus?kind=search&q='+encodeURIComponent(q),signal);
      const items = data.items.map(external).filter(Boolean);
      progress(1,2);
      list.replaceChildren(...(items.length ? items.map(a => {const li=node('li');li.append(a);return li;}) : [node('li','لا توجد نتائج في المصدر لهذا الطلب.')]));
    }, stopped => list.replaceChildren(node('li',stopped?'أوقف البحث.':'تعذّر البحث في المصدر.')));
  };

  const endpoints = {
    anime: ['/api/sb-anime-catalog',data => (data.data?.newest?.media||data.data?.trending?.media||[]).map(item => ({
      title:item.title?.english||item.title?.romaji,url:item.siteUrl,image:item.coverImage?.large||item.coverImage?.medium
    }))],
    cinema: ['/api/sb-cinema-catalog?type=movie',data=>data.items],
    games: ['/api/sb-steam-catalog?path=%2Fapi%2Ffeaturedcategories%2F&l=arabic',data=>(data.new_releases?.items||[])
      .filter(item=>Number.isSafeInteger(Number(item.id))&&Number(item.id)>0)
      .map(item => ({
        title:item.name,
        url:'https://store.steampowered.com/app/'+Number(item.id)+'/',
        image:'https://cdn.cloudflare.steamstatic.com/steam/apps/'+Number(item.id)+'/library_600x900.jpg',
        fallback:item.large_capsule_image||item.small_capsule_image
      }))]
  };
  function poster(item) {
    const a=external(item);
    if(!a)return null;
    a.className='poster';
    const caption=node('span',a.textContent,'poster-caption');
    caption.title=caption.textContent;
    const img=node('img');
    img.alt='';
    img.loading='lazy';
    const missing=node('span','—','art-empty');
    const image=external({url:item.image,title:'صورة'});
    let fallback=external({url:item.fallback,title:'صورة'});
    if(image){
      img.onerror=()=>{
        if(fallback) {
          img.src=fallback.href;
          fallback=null;
        } else img.replaceWith(missing);
      };
      img.src=image.href;
    }
    a.replaceChildren(image?img:missing,caption);
    return a;
  }
  function showCatalogue(card) {
    const [path,normalize]=endpoints[card.dataset.catalogue];
    const container=card.querySelector('.posters');
    fetch(path,{signal:AbortSignal.timeout(10500)}).then(result=>{
      if(!result.ok)throw Error('upstream');
      return result.json();
    }).then(data=>{
      const rows=(normalize(data)||[]).slice(0,24).filter(item=>external(item));
      if(!rows.length){
        container.replaceChildren(node('p','لا توجد عناصر من المصدر الآن.'));
        return;
      }
      const frame=node('div',null,'carousel-frame');
      const previous=node('button','›','catalogue-arrow');
      const next=node('button','‹','catalogue-arrow');
      previous.type=next.type='button';
      previous.setAttribute('aria-label','العناصر السابقة');
      next.setAttribute('aria-label','العناصر التالية');
      let offset=0;
      const pageSize=4;
      function render() {
        const end=Math.min(rows.length,offset+pageSize);
        container.replaceChildren(...rows.slice(offset,end).map(poster));
        previous.disabled=offset===0;
        next.disabled=end===rows.length;
      }
      previous.addEventListener('click',()=>{if(offset>0){offset-=pageSize;render();}});
      next.addEventListener('click',()=>{if(offset+pageSize<rows.length){offset+=pageSize;render();}});
      container.replaceWith(frame);
      frame.append(previous,container,next);
      render();
    }).catch(()=>container.replaceChildren(node('p','المصدر غير متاح الآن. يمكنك فتح القسم.')));
  }
  const catalogueCards = document.querySelectorAll('[data-catalogue]');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries=>entries.forEach(({isIntersecting,target})=>{
      if (!isIntersecting) return;
      observer.unobserve(target);
      showCatalogue(target);
    }),{rootMargin:'160px'});
    catalogueCards.forEach(card=>observer.observe(card));
  } else catalogueCards.forEach(showCatalogue);

  const chat = get('chat'), memoryKey = 'nexus-omni-chat-1';
  const recognizer = window.SpeechRecognition || window.webkitSpeechRecognition;
  let turns = [], omniTask, capabilities, voiceOn = false, recognition, voiceWaiting = false, voiceTimer = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(memoryKey)||'null');
    if (Array.isArray(saved)) {
      turns = saved.slice(-8).filter(turn => ['user','assistant'].includes(turn?.role) && typeof turn.text==='string').map(turn=>({...turn,text:turn.text.slice(0,1500)}));
      get('remember').checked = true;
    }
  } catch {}
  function remember() {
    try {
      if (get('remember').checked) localStorage.setItem(memoryKey,JSON.stringify(turns));
      else localStorage.removeItem(memoryKey);
    } catch {}
  }
  function renderTurn(role,text) {
    chat.append(node('p',text,role));
    chat.scrollTop=chat.scrollHeight;
  }
  for (const turn of turns) renderTurn(turn.role,turn.text);
  get('remember').onchange=remember;
  function addTurn(role,text) {
    renderTurn(role,text);
    turns=[...turns,{role,text:text.slice(0,1500)}].slice(-8);
    remember();
  }
  get('forget').onclick=()=>{if(omniTask?.state==='running')omniTask.stop.click();turns=[];chat.replaceChildren();get('remember').checked=false;get('attachment').value='';get('attachment-note').value='';releasePreview();remember();};
  fetch('/api/nexus?kind=capabilities',{signal:AbortSignal.timeout(5500)}).then(r=>r.ok?r.json():null).then(value=>{
    capabilities=value;
    get('cloud').disabled=!value?.assistant;
    get('cloud-note').textContent=value?.assistant?'المزوّد مهيّأ. الطلبات والمرفقات المختارة تُرسل بموافقتك.':'المعاينة تعمل بالأدوات المحلية. مزوّد المحادثة العامة غير مهيّأ.';
  }).catch(()=>{get('cloud-note').textContent='تعذّر التحقق من اتصال المزوّد.';});

  const attachment = get('attachment');
  let mediaFileUrl='';
  function releasePreview() {
    get('attachment-preview').replaceChildren();
    if(mediaFileUrl)URL.revokeObjectURL(mediaFileUrl);
    mediaFileUrl='';
  }
  window.addEventListener('pagehide',releasePreview);
  attachment.onchange = async () => {
    const file = attachment.files[0], note = get('attachment-note');
    note.value = '';
    releasePreview();
    if (!file) return;
    if (file.size===0 || file.size>2000000) {attachment.value='';note.value='اختر ملفًا يصل إلى 2 ميغابايت.';return;}
    if (/^image\/(png|jpeg|webp)$/.test(file.type)) {
      try {
        const bitmap = await createImageBitmap(file);
        if (attachment.files[0]===file) note.value='أبعاد الصورة: '+bitmap.width+' × '+bitmap.height+' بكسل';
        bitmap.close();
      } catch { if (attachment.files[0]===file) note.value='تعذّر قراءة الصورة.'; }
    } else if (/^(audio|video)\//.test(file.type)) {
      const preview=node(file.type.startsWith('audio')?'audio':'video');
      mediaFileUrl=URL.createObjectURL(file);
      preview.src=mediaFileUrl;
      preview.controls=true;
      preview.preload='metadata';
      preview.onloadedmetadata=()=>{
        if(attachment.files[0]===file)note.value='المدة: '+Math.round(preview.duration)+' ثانية'+(preview.videoWidth?' · '+preview.videoWidth+' × '+preview.videoHeight:'');
      };
      preview.onerror=()=>{if(attachment.files[0]===file)note.value='المتصفح لا يدعم ترميز هذا الملف.';};
      note.value='معاينة الوسائط محلية.';
      get('attachment-preview').append(preview);
    } else if (/\.(txt|json|js|py|md|log)$/i.test(file.name)) {
      const text = await file.text();
      if (attachment.files[0]===file) note.value='الملف النصي: '+text.split(/\r?\n/).length+' سطر، '+text.length+' حرف';
    } else note.value='تم اختيار الملف. التحليل الدلالي يتطلب مزوّد وسائط.';
  };
  async function base64(blob) {
    const bytes=new Uint8Array(await blob.arrayBuffer());
    let string='';
    for(let i=0;i<bytes.length;i+=32768) string+=String.fromCharCode(...bytes.subarray(i,i+32768));
    return btoa(string);
  }
  function waitMedia(video,event,signal) {
    return new Promise((resolve,reject)=>{
      signal.throwIfAborted();
      function done(error) {
        video.removeEventListener(event,ready);
        video.removeEventListener('error',failed);
        signal.removeEventListener('abort',failed);
        error?reject(error):resolve();
      }
      const ready=()=>done();
      const failed=()=>done(Error('media_decode'));
      video.addEventListener(event,ready,{once:true});
      video.addEventListener('error',failed,{once:true});
      signal.addEventListener('abort',failed,{once:true});
    });
  }
  async function videoFrames(file, signal) {
    const scope=AbortSignal.any([signal,AbortSignal.timeout(9000)]);
    const url=URL.createObjectURL(file);
    const video=node('video');
    video.muted=true; video.playsInline=true; video.preload='auto';
    try {
      const loaded=waitMedia(video,'loadeddata',scope);
      video.src=url;
      await loaded;
      if (!Number.isFinite(video.duration)||video.duration<=0||!video.videoWidth) throw Error('media_decode');
      const canvas=node('canvas');
      canvas.width=480;canvas.height=3*Math.max(1,Math.min(300,Math.round(480*video.videoHeight/video.videoWidth)));
      const context=canvas.getContext('2d');
      if(!context)throw Error('media_decode');
      const rows=canvas.height/3;
      for(const [index,fraction] of [.15,.5,.85].entries()){
        const sought=waitMedia(video,'seeked',scope);
        video.currentTime=video.duration*fraction;
        await sought;
        context.drawImage(video,0,index*rows,480,rows);
      }
      return {mime:'image/jpeg',data:canvas.toDataURL('image/jpeg',.8).split(',')[1]};
    } finally {
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
    }
  }
  function selectedMime(file){
    return /\.(txt|json|js|py|md|log)$/i.test(file.name)?'text/plain':file.type.split(';')[0];
  }
  async function encodeAttachment(file,signal,language) {
    const mime=selectedMime(file);
    if(mime.startsWith('video/'))return videoFrames(file,signal);
    if(mime.startsWith('audio/')){
      const result=await request('/api/sb-ai-transcribe',signal,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({audio:await base64(file),mime,consent:true,language})});
      if(typeof result.text!=='string'||!result.text.trim())throw Error('no_transcription');
      return {mime:'text/plain',data:await base64(new Blob(['Audio transcription (possibly imperfect):\n'+result.text]))};
    }
    if (!['text/plain','image/png','image/jpeg','image/webp','application/pdf'].includes(mime)) throw Error('attachment');
    return {mime,data:await base64(file)};
  }

  function route(question) {
    const search = question.match(/^(?:ابحث(?:ي)?(?:\s+(?:بالويب|في الإنترنت))?\s+(?:عن\s+)?|search(?:\s+for)?\s+)(.+)$/iu);
    if(search) return {label:'راجع البحث وأرسله',run:()=>{get('search-query').value=search[1].slice(0,120);show('search');}};
    if(/فحص (?:الجهاز|الاتصال)|صحة الجهاز|diagnostic/i.test(question))return {label:'افتح فحص الجهاز',run:()=>show('health')};
    if(/(?:الرادار|رادار|radar|حالة الخدمات)/i.test(question))return {label:'افتح GLOBAL RADAR',run:()=>show('radar')};
    if(/(?:صندوق أسود|سجل الأعطال|black box|blackbox)/i.test(question))return {label:'افتح BLACK BOX BYTE',run:()=>show('blackbox')};
    if(/محرر الأكواد|(?:حلل|نسّق|نسق|افحص)\s+json|code editor/i.test(question))return {label:'افتح محرر الأكواد',run:()=>show('workbench')};
    if(/(?:المهام|الإشعارات|notifications)/i.test(question))return {label:'افتح قائمة المهام',run:()=>show('tasks')};
    const requested = question.replace(/^(?:افتحي?|انتقلي? إلى|روح(?:ي)? إلى|open)\s+/iu,'');
    if (requested !== question) {
      const section = sections.find(([key,label]) => requested.toLowerCase()===key || label.includes(requested));
      if (section) return {label:'افتح '+section[1],href:classic(section[0])};
    }
    return null;
  }
  function appendAction(action) {
    if (action.href) {chat.append(link(action.label,action.href));return;}
    const button=node('button',action.label,'lina-action');
    button.type='button';
    button.onclick=action.run;
    chat.append(button);
  }

  async function send(raw) {
    const question=raw.trim().slice(0,1500);
    if (!question || omniTask?.state==='running') return;
    const past=turns.slice();
    addTurn('user',question);
    const normalized=question.replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/٫/g,'.');
    const calculation=normalized.match(/^(?:احسب\s+)?(-?\d+(?:\.\d+)?)\s*([+×*÷/-])\s*(-?\d+(?:\.\d+)?)$/);
    if(calculation) {
      const a=Number(calculation[1]), b=Number(calculation[3]), o=calculation[2];
      const value=o==='+'?a+b:o==='-'?a-b:o==='*'||o==='×'?a*b:a/b;
      reply(Number.isFinite(value)?String(value):'النتيجة غير معرّفة.');
      return;
    }
    const actions=question.split(/\s+(?:ثم|وبعدها|and then)\s+|[؛;]/i).slice(0,4).map(part=>route(part.trim())).filter(Boolean);
    if(actions.length) {
      reply('جهزت خطوات طلبك. اختر الإجراء لمراجعة المدخلات قبل التنفيذ.');
      actions.forEach(appendAction);
      if (actions.length===1 && actions[0].run && /^افت(?:ح|حي)\s/u.test(question)) actions[0].run();
      return;
    }
    if(!get('cloud').checked || !capabilities?.assistant){
      const metadata = attachment.files[0] && get('attachment-note').value;
      reply(metadata ? metadata + '\nالتحليل الدلالي يحتاج اتصالًا بمزوّد الذكاء الاصطناعي.' : 'أقدر أحسب، أفتح أقسام الموقع، وأجهز البحث أو التشخيص. جرّب «افتحي فحص الجهاز» أو «ابحثي عن Wi-Fi». المحادثة العامة تحتاج مزوّدًا مهيّأً.');
      return;
    }
    const file=attachment.files[0];
    const mime=file&&selectedMime(file);
    const video=mime?.startsWith('video/'), audio=mime?.startsWith('audio/');
    const needed=video||mime?.startsWith('image/')?'vision':audio?'transcription':'document';
    if(file && !capabilities[needed]) { reply('المزوّد الحالي لا يدعم تحليل هذا النوع من الملفات.');return; }
    if(audio&&file.size>1048576){reply('ملف الصوت يجب ألا يتجاوز 1 ميغابايت.');return;}
    const attachmentConsent=video
      ?'إرسال ثلاث لقطات من الفيديو لتحليل الصورة؟ الصوت وملف الفيديو يبقيان على جهازك.'
      :audio?'إرسال ملف الصوت للتفريغ ثم إرسال التفريغ إلى مزوّد المحادثة؟':'إرسال الملف المختار إلى مزوّد التحليل؟';
    if(file && !confirm(attachmentConsent)){queueListening();return;}
    voiceWaiting=voiceOn;
    omniTask=start('طلب لينا OMNI',async ({signal,progress})=>{
      const language=/\p{Script=Arabic}/u.test(question)?'ar':'en';
      const payload={question,lang:language,history:past,voice:voiceOn,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone,mode:'omni',consent:true};
      if(file){
        payload.attachment=await encodeAttachment(file,signal,language);
        if(video)payload.question=('The image contains three sampled frames from one video, ordered top to bottom. Describe only visible evidence. No audio was sent. User question: '+question).slice(0,1500);
      }
      progress(1,3);
      const data=await request('/api/sb-ai-beta',signal,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      progress(2,3);
      if(typeof data.answer!=='string'||!data.answer.trim())throw Error('empty response');
      reply(data.answer);
      for(const item of [...(data.sources||[]),...(data.media||[])].slice(0,8)) {
        const source=external(item);
        if(source)chat.append(source);
      }
    }, (stopped,error)=>{
      if(stopped){voiceWaiting=false;queueListening();return;}
      const message={pdf_no_text:'لم أجد نصًا قابلاً للاستخراج. ملفات PDF المصوّرة تحتاج OCR.',media_decode:'تعذّر قراءة الفيديو أو ترميزه في هذا المتصفح.',invalid_audio:'صيغة الصوت أو حجمه غير مدعومين.',no_transcription:'لم يُعثر على كلام واضح في الملف.',provider_quota:'وصل المزوّد إلى حد الاستخدام مؤقتًا. جرّب بعد قليل.',blocked:'تعذّر إكمال هذا الطلب.'};
      if(!get('chat-input').value)get('chat-input').value=question;
      reply(message[error?.message]||'تعذّر رد المزوّد. بقي الطلب في حقل الكتابة لإعادة المحاولة.');
    });
  }
  get('chat-form').onsubmit=event=>{
    event.preventDefault();
    if(omniTask?.state==='running')return;
    const input=get('chat-input');
    const text=input.value;
    if(text.trim()){input.value='';void send(text);}
  };

  const orb=document.querySelector('.orb');
  let playback=0, playbackWatchdog=0;
  function cancelPlayback() {
    playback++;
    clearTimeout(playbackWatchdog);
    window.speechSynthesis?.cancel();
  }
  function reply(text) {
    addTurn('assistant',text);
    voiceWaiting=false;
    if(!voiceOn || !get('lina').open)return;
    cancelPlayback();
    const voice=window.speechSynthesis?.getVoices().find(item=>item.localService&&item.lang.toLowerCase().startsWith(/\p{Script=Arabic}/u.test(text)?'ar':'en'));
    if(!voice) {
      get('lina-state').textContent='الرد نصي. لا يتوفر صوت محلي لهذه اللغة.';
      queueListening(670);
      return;
    }
    voiceWaiting=true;
    const sequence=playback;
    const chunks=text.match(/.{1,150}(?:\s|$)|.{1,150}/gs)||[];
    function next() {
      if(!voiceOn||sequence!==playback)return;
      const chunk=chunks.shift();
      if(!chunk){voiceWaiting=false;queueListening(260);return;}
      const utterance=new SpeechSynthesisUtterance(chunk.trim());
      utterance.voice=voice;
      utterance.lang=voice.lang;
      utterance.onend=()=>{if(sequence===playback){clearTimeout(playbackWatchdog);next();}};
      utterance.onerror=()=>{
        if(sequence!==playback)return;
        cancelPlayback();voiceWaiting=false;
        get('lina-state').textContent='تعذّر إكمال تشغيل الصوت. الرد الكامل ظاهر كتابة.';
        queueListening();
      };
      playbackWatchdog=setTimeout(utterance.onerror,24000);
      window.speechSynthesis.speak(utterance);
    }
    orb.dataset.voice='speaking';
    get('lina-state').textContent='لينا تتحدث. اضغط «قاطع وتحدث» للاستماع إليك.';
    next();
  }
  function queueListening(delay=260) {
    clearTimeout(voiceTimer);
    if(voiceOn && !voiceWaiting)voiceTimer=setTimeout(listen,delay);
  }
  function listen() {
    if (!voiceOn || voiceWaiting || recognition || !get('lina').open) return;
    const current=new recognizer();
    recognition=current;
    current.lang=/^en/i.test(navigator.language)?'en-US':'ar-SA';
    if (get('voice-language').value) current.lang=get('voice-language').value;
    current.interimResults=false;
    current.continuous=false;
    let spoken=false;
    current.onstart=()=>{orb.dataset.voice='listening';get('lina-state').textContent='أستمع لك…';};
    current.onresult=event=>{
      const text=event.results[event.resultIndex]?.[0]?.transcript;
      if(!text || !voiceOn || recognition!==current || spoken)return;
      spoken=true;
      void send(text);
    };
    current.onerror=event=>{
      if(!voiceOn || recognition!==current || event.error==='aborted'||event.error==='no-speech')return;
      stopVoice('تعذّر التعرف على الصوت ('+event.error+'). تقدر تكمل كتابة.');
    };
    current.onend=()=>{
      if(recognition!==current)return;
      recognition=null;
      if(!spoken || !voiceWaiting)queueListening(spoken?300:850);
    };
    try{current.start();}catch{stopVoice('تعذّر بدء التعرف الصوتي.');}
  }
  function stopVoice(message='الصوت متوقف. الميكروفون مغلق.') {
    voiceOn=false; voiceWaiting=false; clearTimeout(voiceTimer);
    delete orb.dataset.voice;
    const current=recognition;
    recognition=null;
    current?.abort();
    cancelPlayback();
    get('voice-start').textContent='جلسة صوتية';
    get('voice-stop').disabled=true;
    get('lina-state').textContent=message;
  }
  get('voice-start').onclick=()=>{
    if(!recognizer){stopVoice('هذا المتصفح لا يدعم التعرف الصوتي. يمكنك الكتابة.');return;}
    if(voiceOn){
      if(omniTask?.state==='running')omniTask.stop.click();
      cancelPlayback();
      voiceWaiting=false;
      queueListening(100);return;
    }
    if(!confirm('قد يعالج المتصفح صوتك عبر خدمة التعرف التابعة له. هل تسمح بجلسة صوتية إلى أن توقفها أو تغلق لينا؟'))return;
    voiceOn=true;
    get('voice-start').textContent='قاطع وتحدث';
    get('voice-stop').disabled=false;
    listen();
  };
  get('voice-stop').onclick=()=>stopVoice();
  get('lina').addEventListener('close',()=>stopVoice());
  window.addEventListener('pagehide',()=>stopVoice());
})();
