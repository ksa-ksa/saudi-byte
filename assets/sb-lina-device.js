(() => {
  'use strict';
  const page = document.getElementById('health');
  if (!page || page.querySelector('.sbl-device')) return;
  const lang = () => document.documentElement.lang === 'en' ? 'en' : 'ar';
  const t = (ar,en) => lang() === 'en' ? en : ar;
  const el = (tag,cls,value) => { const n=document.createElement(tag); if(cls)n.className=cls;if(value!=null)n.textContent=value;return n; };
  const button = (label,fn,cls='') => {const n=el('button','sbl-btn '+cls,label);n.type='button';n.addEventListener('click',fn);return n;};
  const svgNS='http://www.w3.org/2000/svg';
  const paths={
    shield:'M12 2 21 6v6c0 5-5 8-9 10-4-2-9-5-9-10V6z',
    cpu:'M6 6h12v12H6z M9 9h6v6H9z M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4',
    game:'M8 7h8c4 0 6 5 6 9s-3 4-6 1H8c-3 3-6 3-6-1s2-9 6-9z M8 10v5m-2-2h4m6 0h1m2 2h1',
    gauge:'M3 17a9 9 0 1 1 18 0H3z M12 14l5-5',
    info:'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20zm0-11v6m0-10v1',
    scan:'M8 3H3v5m13-5h5v5m0 8v5h-5M3 16v5h5M7 12h10',
    history:'M3 12a9 9 0 1 1 2 6m-2-6V5m0 7h7m2-4v5l4 2',
    menu:'M4 6h16M4 12h16M4 18h16'
  };
  function icon(key,cls=''){const svg=document.createElementNS(svgNS,'svg'),p=document.createElementNS(svgNS,'path');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');svg.setAttribute('class','sbl-icon '+cls);p.setAttribute('d',paths[key]);svg.append(p);return svg;}
  const section=el('section','sbl-device'),top=el('div','sbl-top'),intro=el('div','sbl-intro');
  const dash=el('div','sbl-dash'),main=el('div','sbl-main'),side=el('div','sbl-side'),detail=el('section','sbl-card sbl-detail');
  const consent=el('aside','sbl-consent'), rail=el('nav','sbl-rail'), heading=el('h2','sbl-heading');
  consent.setAttribute('role','region');consent.setAttribute('aria-labelledby','sbl-consent-title');
  rail.id='sbl-dev-nav';rail.hidden=true;detail.setAttribute('aria-live','polite');
  main.append(intro,consent);dash.append(main,side);section.append(top,dash,detail,rail);
  const old=page.querySelector('.sb3-health-layout');
  if(old)old.before(section);else page.prepend(section);
  page.classList.add('sbl-health-active');
  const legacySelect=id=>window.sbChooseLabTool?.(id), legacyActivate=window.sbHealthActivate;
  const sidebar=document.querySelector('.shell>.sidebar');
  const siteMenu=document.getElementById('sb-menu-state');
  let siteOpen=false;
  function siteNav(open,focus=false){
    siteOpen=open;
    if(siteMenu)siteMenu.checked=open;
    document.body.classList.toggle('sbl-site-open',open);
    top.querySelector('[data-sbl-focus="sections"]')?.setAttribute('aria-expanded',String(open));
    if(focus){
      if(open)requestAnimationFrame(()=>sidebar?.querySelector('#tabs button.active:not(.sb-signature-nav-proxy), #tabs .sb-signature-parent')?.focus());
      else top.querySelector('[data-sbl-focus="sections"]')?.focus();
    }
  }
  siteMenu?.addEventListener('change',()=>{if(page.classList.contains('show')&&siteOpen!==siteMenu.checked)siteNav(siteMenu.checked,true);});
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&siteOpen&&page.classList.contains('show')){e.preventDefault();siteNav(false,true);}
  });
  const tools=[
    ['system','sb-protection-health','فحص النظام والتحديثات','System & updates','shield','حماية المتصفح وما يحتاج ويندوز','Browser security and Windows requirements'],
    ['device','sb-pc','مواصفات الجهاز','Device information','cpu','القراءات المتاحة من المتصفح','Browser-reported device data'],
    ['games','sb-compat','توافق الألعاب','Game compatibility','game','قارن مواصفاتك بمتطلبات اللعبة','Compare your specs against a game'],
    ['speed','sb-speed','سرعة الاتصال','Connection speed','gauge','اختبار تنزيل واستجابة من خادم الموقع','Download and response test against this site'],
    ['guide','sb-safe-guide','إرشادات الفحص','Scan guidance','info','الخصوصية وحدود الصلاحيات','Privacy and capability limits']
  ];
  const extras=[
    ['privacy','sb-browser-privacy','خصوصية المتصفح','Browser privacy'],
    ['security','sb-vulnerability-review','أمان المتصفح','Browser security'],
    ['fingerprint','sb-file-check','بصمة ملف محلية','Local file fingerprint'],
    ['updates','sb-app-updates','تحديث تطبيق الموقع','Site app update']
  ];
  const extra=key=>extras.find(x=>x[0]===key);
  let permitted=false,skipped=false,started=false,data=null,selected='',queued='',history=[],speed={status:'idle',sample:0},run=null,navOpen=false;
  const val=(n,tail='')=>n==null?'—':String(n)+tail;
  const num=n=>typeof n==='number'&&Number.isFinite(n)&&n>0?n:null;
  const yes=v=>v===true?t('نعم','Yes'):v===false?t('لا','No'):'—';
  const stamp=n=>new Date(n).toLocaleTimeString(lang()==='ar'?'ar-SA':'en',{hour:'2-digit',minute:'2-digit'});
  function addLog(ar,en){history.unshift({ar,en,at:Date.now()});history=history.slice(0,6);}
  function card(a,b){const n=el('section','sbl-card');n.append(el('h3','',t(a,b)));return n;}
  function rows(items){const n=el('dl','sbl-rows');for(const [a,b,v] of items){const line=el('div');line.append(el('dt','',t(a,b)),el('dd','',v));n.append(line);}return n;}
  function revealConsent(){skipped=false;render();consent.querySelector('button')?.focus();}
  function closeLegacy(){if(page.dataset.sbHealthView!=='dashboard')legacySelect?.('dashboard');}
  function nav(toggle){navOpen=toggle;rail.hidden=!toggle;top.querySelector('[aria-controls]')?.setAttribute('aria-expanded',String(toggle));if(toggle)rail.querySelector('button')?.focus();else top.querySelector('[aria-controls]')?.focus();}
  function pick(key){
    navOpen=false;
    if(key==='guide'){closeLegacy();selected=key;render();detail.scrollIntoView({block:'nearest'});return;}
    if(!permitted){queued=key;revealConsent();return;}
    closeLegacy();
    selected=key;
    if(extra(key)){const id=extra(key)[1];legacyActivate?.(id,true);render();document.getElementById(id)?.scrollIntoView({block:'start'});return;}
    if(key==='games'){legacySelect?.('sb-compat');render();document.getElementById('sb-compat')?.scrollIntoView({block:'start'});return;}
    if(key==='speed'&&speed.status!=='done'&&!run)void startSpeed();
    render();detail.scrollIntoView({block:'nearest'});
  }
  function reset(){
    permitted=false;skipped=false;started=false;data=null;selected='';queued='';history=[];document.getElementById('g-detect-clear')?.click();
    if(run){run.abort();run=null;}speed={status:'idle',sample:0};closeLegacy();render();
  }
  function approve(){
    permitted=true;started=true;skipped=false;
    const q=queued;queued='';
    void readDevice();void startSpeed();
    if(q)pick(q);
    else render();
  }
  async function readDevice(){
    if(!permitted)return;
    const current={
      cores:num(navigator.hardwareConcurrency),ram:num(navigator.deviceMemory),
      platform:String(navigator.userAgentData?.platform||navigator.platform||'').slice(0,60),
      secure:window.isSecureContext,online:navigator.onLine,cookies:navigator.cookieEnabled,
      crypto:Boolean(window.crypto?.subtle),siteStorage:null,at:Date.now()
    };
    data=current;
    try{const s=await navigator.storage?.estimate?.();if(Number.isFinite(s?.usage)&&s.usage>=0)current.siteStorage=s.usage;}catch{}
    if(!permitted||data!==current)return;
    addLog('اكتملت قراءة المتصفح','Browser reading complete');renderDynamic();
  }
  const samples=3,sampleBytes=1048576;
  const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
  async function startSpeed(){
    if(!permitted||run)return;
    const ctl=new AbortController();run=ctl;speed={status:'running',sample:0};renderDynamic();
    const rates=[],times=[];
    try{
      for(let i=0;i<samples;i++){
        if(run!==ctl)return;
        speed.sample=i+1;renderDynamic();
        const u=new URL('/api/sb-speed-sample',location.origin);u.searchParams.set('sample',Date.now().toString(36)+'-'+i);
        const start=performance.now(),timeout=setTimeout(()=>ctl.abort(),12000);
        try{
          const response=await fetch(u,{cache:'no-store',credentials:'omit',signal:ctl.signal});
          if(!response.ok||new URL(response.url).origin!==location.origin)throw new Error('invalid response');
          const headers=performance.now(),reader=response.body?.getReader();
          let bytes=0;
          if(reader){try{while(true){const part=await reader.read();if(part.done)break;bytes+=part.value.byteLength;if(bytes>sampleBytes){void reader.cancel();throw new Error('oversized sample');}}}finally{reader.releaseLock();}}
          else{const length=Number(response.headers.get('content-length'));if(length!==sampleBytes)throw new Error('invalid sample size');bytes=(await response.arrayBuffer()).byteLength;}
          const elapsed=Math.max(performance.now()-start,0.1);
          if(bytes!==sampleBytes)throw new Error('invalid sample size');
          times.push(headers-start);rates.push(bytes*8/(elapsed*1000));
        }finally{clearTimeout(timeout);}
      }
      if(run!==ctl)return;
      speed={status:'done',rate:median(rates),lat:median(times)};addLog('اكتمل اختبار اتصال الموقع','Site connection test complete');
    }catch{
      if(run!==ctl)return;
      speed={status:'failed'};
    }finally{
      if(run===ctl){run=null;renderDynamic();}
    }
  }
  function stopSpeed(){
    if(!run)return;
    const ctl=run;run=null;ctl.abort();speed={status:'stopped'};renderDynamic();
  }
  const pct=()=>data?t('قراءة المتصفح مكتملة','Browser reading complete'):t('لم يُفحص بعد','Not checked yet');
  const working=()=>t('عينة','Sample')+' '+speed.sample+' / '+samples;
  function renderDynamic(){
    const active=document.activeElement,action=active?.closest('.sbl-device')?active.dataset.sblFocus:null;
    render();if(action)section.querySelector('[data-sbl-focus="'+action+'"]')?.focus({preventScroll:true});
  }
  function render(){
    section.dir=lang()==='ar'?'rtl':'ltr';
    heading.textContent=t('فحص الجهاز','Device Check');
    const menu=button(t('أدوات الفحص','Scan tools'),()=>nav(!navOpen));
    menu.prepend(icon('menu'));menu.setAttribute('aria-controls','sbl-dev-nav');menu.setAttribute('aria-expanded',String(navOpen));menu.dataset.sblFocus='menu';
    const sections=button(t('رجوع للأقسام','Back to sections'),()=>siteNav(!siteOpen,true));
    sections.dataset.sblFocus='sections';sections.setAttribute('aria-expanded',String(siteOpen));sections.setAttribute('aria-controls','tabs');sections.prepend(icon('menu'));
    const home=button(t('الرئيسية','Home'),()=>page.querySelector('.sb-home-return')?.click());
    top.replaceChildren(heading,sections,home,menu);
    rail.hidden=!navOpen;rail.setAttribute('aria-label',t('التنقل في فحص الجهاز','Device Check navigation'));
    rail.replaceChildren(button(t('إغلاق القائمة','Close menu'),()=>nav(false)));
    for(const [key,,a,b] of [...tools,...extras])rail.append(button(t(a,b),()=>pick(key)));
    const heroCopy=el('div','sbl-hero-copy'),heroArt=el('div','sbl-hero-art');
    heroCopy.append(el('span','sbl-kicker','SAUDI BYTE / DEVICE CHECK'),el('h3','',t('مركز صحة الجهاز','PC health center')),
      el('p','sbl-state',data?pct():started?t('جاري بدء الفحص…','Starting the check…'):pct()),
      el('p','',t('اقرأ مؤشرات المتصفح واختبر الاتصال. حماية ويندوز وتحديثاته تحتاج فحصًا من الجهاز.','Review browser signals and test the connection. Windows protection and updates require a device-side check.')));
    const pills=el('div','sbl-pills');
    pills.append(el('span','',data?t('آخر قراءة: ','Last reading: ')+stamp(data.at):t('لا توجد قراءة بعد','No reading yet')),
      el('span','',t('حماية ويندوز: تحتاج فحصًا محليًا','Windows protection: needs a local check')));
    heroCopy.append(pills);heroArt.append(icon('shield'));intro.replaceChildren(heroCopy,heroArt);
    consent.hidden=permitted||skipped;
    const ct=el('h3','','');ct.id='sbl-consent-title';ct.textContent=t('هل توافق على فحص الجهاز؟','Allow the device check?');
    const ok=button(t('أوافق، ابدأ الفحص','Allow and start check'),approve,'sbl-primary');ok.dataset.sblFocus='consent';
    consent.replaceChildren(ct,el('p','',t('يقرأ هذا الفحص معلومات المتصفح وإعدادات أذونات هذا الموقع، ويعرض النتائج في هذه الصفحة فقط. لا يرفع المواصفات أو الملفات. اختبار الاتصال ينزّل حتى 3 ميغابايت من الموقع.','This reads available browser information and displays it only here. Specs and files are not uploaded. The connection check downloads up to 3 MiB from this site.')),ok,
      button(t('ليس الآن','Not now'),()=>{skipped=true;queued='';render();top.querySelector('button')?.focus();}));
    const quick=card('أدوات الجهاز','Quick actions'),tiles=el('div','sbl-tiles');
    for(const [key,,a,b,g,desc,de] of tools){
      const tile=button('',()=>pick(key),'sbl-tile');tile.dataset.sblTool=key;
      tile.append(icon(g),el('strong','',t(a,b)),el('small','',t(desc,de)));
      tile.setAttribute('aria-pressed',String(selected===key));tiles.append(tile);
    }
    quick.append(tiles);
    const extraBar=el('div','sbl-extra');for(const [key,,a,b] of extras){const btt=button(t(a,b),()=>pick(key),'sbl-minor');btt.dataset.sblTool=key;extraBar.append(btt);}quick.append(extraBar);
    if(skipped&&!permitted)quick.append(button(t('السماح بالفحص','Allow check'),revealConsent,'sbl-primary'));
    if(permitted){const revoke=button(t('إنهاء الفحص ومسح النتائج','End check and clear results'),reset,'sbl-minor');quick.append(revoke);}
    const perf=card('الأداء ومعلومات الجهاز','Performance & device');
    if(!data)perf.append(el('p','',pct()));
    else perf.append(rows([['أنوية منطقية','Logical cores',val(data.cores)],['ذاكرة تقريبية','Approximate RAM',val(data.ram,' GB')],['النظام حسب المتصفح','Reported platform',data.platform||'—'],['اتصال المتصفح','Browser online',yes(data.online)],['التنزيل من خادم الموقع','Site download',speed.status==='done'?speed.rate.toFixed(2)+' Mbps':speed.status==='running'?working():'—']]));
    const severity=card('مستويات الخطورة','Issue severity');
    severity.append(el('p','',t('لم تُفحص تهديدات النظام. لا يعرض الموقع مستوى خطورة تقديريًا.','System threats were not scanned. No estimated severity is displayed.')));
    const measures=el('div','sbl-measures');measures.append(severity,perf);main.replaceChildren(intro,consent,quick,measures);
    const score=card('درجة صحة النظام','System health score'),meter=el('div','sbl-meter','—');meter.setAttribute('aria-label',t('الدرجة غير مقاسة','Score not measured'));
    score.append(meter,el('p','',t('لا تُحسب دون فحص ويندوز فعلي.','Not calculated without an actual Windows scan.')));
    const recent=card('آخر النشاط','Recent activity');if(history.length){const list=el('ul','sbl-events');for(const h of history){const li=el('li');li.append(icon('history'),el('span','',t(h.ar,h.en)),el('time','',stamp(h.at)));list.append(li);}recent.append(list);}else recent.append(el('p','',t('لا يوجد نشاط لهذه الجلسة.','No activity in this session.')));
    const privacy=card('ملخص الخصوصية','Privacy summary');
    privacy.append(el('p','',t('القراءات تبقى في هذه الصفحة، وتُمسح عند إنهاء الفحص أو إعادة التحميل.','Readings remain in this page and clear when the check ends or the page reloads.')));
    side.replaceChildren(score,recent,privacy);
    detail.hidden=!selected||selected==='games'||selected==='profile'||!!extra(selected);
    if(!detail.hidden)renderDetail();
    else detail.replaceChildren();
    page.classList.toggle('sbl-show-legacy',selected==='games');page.classList.toggle('sbl-show-profile',selected==='profile');page.classList.toggle('sbl-show-advanced',!!extra(selected)&&permitted);
  }
  function renderDetail(){
    const def=tools.find(r=>r[0]===selected);
    detail.replaceChildren(el('h3','',t(def[2],def[3])));
    if(selected==='speed'){
      const state=speed.status;
      const msg=state==='running'?working():state==='failed'?t('تعذر اختبار الاتصال. أعد المحاولة.','Connection test failed. Try again.'):state==='stopped'?t('تم إيقاف الاختبار.','Test stopped.'):state==='done'?t('اكتمل اختبار التنزيل.','Download test finished.'):t('الاختبار لم يبدأ.','Test not started.');
      detail.append(el('p','sbl-speed-state',msg));
      if(state==='running'){
        const progress=el('progress','');progress.max=samples;progress.value=Math.max(0,speed.sample-1);progress.setAttribute('aria-label',msg);
        const stop=button(t('إيقاف الاختبار','Cancel test'),stopSpeed);stop.dataset.sblFocus='speed-stop';detail.append(progress,stop);
      }else{
        if(state==='done')detail.append(rows([['تنزيل تقريبي','Approximate download',speed.rate.toFixed(2)+' Mbps'],['زمن استجابة HTTP','HTTP response time',Math.round(speed.lat)+' ms']]));
        const retry=button(state==='idle'?t('ابدأ الاختبار','Start test'):t('أعد الاختبار','Retry test'),startSpeed,'sbl-primary');retry.dataset.sblFocus='speed-retry';detail.append(retry);
      }
      detail.append(el('p','',t('من خادم هذا الموقع فقط: ثلاث عينات تنزيل، وليس قياس رفع أو ping.','Against this site only: three download samples, not an upload or ping test.')));
    }else if(selected==='device'){
      detail.append(rows([['الأنوية المنطقية','Logical cores',val(data?.cores)],['الذاكرة التقريبية','Approximate RAM',val(data?.ram,' GB')],['النظام حسب المتصفح','Reported platform',data?.platform||'—'],['تخزين الموقع','Site storage usage',data?.siteStorage!=null?(data.siteStorage/1048576).toFixed(2)+' MiB':'—']]));
      detail.append(el('p','',t('المتصفح لا يقرأ نسبة استخدام المعالج، حرارة الجهاز، أو التعريفات المثبتة.','Browsers do not read CPU utilization, temperatures, or installed drivers.')));
    }else if(selected==='system'){
      detail.append(rows([['سياق الموقع آمن','Secure page context',yes(data?.secure)],['تشفير المتصفح','Browser Web Crypto',yes(data?.crypto)],['اتصال المتصفح','Browser online',yes(data?.online)],['ملفات تعريف الارتباط مفعلة','Cookies enabled',yes(data?.cookies)]]));
      detail.append(el('p','',t('لفحص ويندوز: افتح الإعدادات ← Windows Update للتحديثات، وافتح أمان Windows للتحقق من الحماية والفحص. الموقع لا يقرأ هذي النتائج تلقائيًا.','On Windows, use Settings → Windows Update and Windows Security for updates and antivirus. This site does not read those results automatically.')));
    }else{
      detail.append(el('p','',t('الأدوات تعمل داخل الموقع. يمكنك رفض أو إنهاء الفحص متى شئت. لفحص البرامج والتعريفات والحماية على ويندوز تحتاج أداة محلية.','Tools work on this site. You may decline or clear the scan at any time. Windows apps, drivers and antivirus require a local tool.')));
    }
  }
  window.sbLinaDeviceConsent=()=>permitted;
  window.sbHealthActivate=(id,runAction=true)=>{
    if(id==='quick'){if(!permitted)revealConsent();else void readDevice();return;}
    const match=[...tools,...extras].find(r=>r[1]===id);
    if(match&&runAction)pick(match[0]);
    else if(match&&id==='sb-compat'){selected='games';legacySelect?.(id);render();}
  };
  window.addEventListener('sb-tool-selected',e=>{
    if(e.detail?.section!=='health')return;
    const other=extras.find(x=>x[1]===e.detail.id);if(other){if(!permitted){queued=other[0];revealConsent();return;}selected=other[0];render();}
    if(e.detail.id==='sb-compat'){selected='games';render();}
    if(e.detail.id==='sb-pc'){selected='profile';render();}
    if(e.detail.id==='dashboard'&&(selected==='games'||selected==='profile'||extra(selected))){selected='';render();}
  });
  window.addEventListener('sb-page-opened',e=>{
    if(e.detail?.id==='health'){
      navOpen=false;document.body.classList.add('sbl-health-page');siteNav(false);
      closeLegacy();render();
    }else if(e.detail?.id){
      document.body.classList.remove('sbl-health-page','sbl-site-open');siteOpen=false;if(run)stopSpeed();
    }
  });
  section.addEventListener('keydown',e=>{if(e.key==='Escape'&&navOpen)nav(false);});
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  document.body.classList.toggle('sbl-health-page',page.classList.contains('show'));
  render();
})();
