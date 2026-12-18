/* SAUDI BYTE PLUS — additive enhancements by Nabrah. Loaded after byte.mjs.
   Never edits existing design: only appends panels inside existing sections. */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const AR = document.documentElement.lang !== 'en';
const t=(ar,en)=>AR?ar:en;
if(!document.querySelector('link[data-sbp]')){const lk=document.createElement('link'); lk.rel='stylesheet'; lk.href='/nexus/sb-plus.css'; lk.setAttribute('data-sbp','1'); document.head.append(lk)}
window.__sbpStage='loaded';
window.addEventListener('error',e=>{const b=document.querySelector('#sbp-badge'); if(b) b.textContent='SB+ ERR: '+String(e.message||'error').slice(0,90)});
const el=(tag,cls,txt)=>{const e=document.createElement(tag); if(cls)e.className=cls; if(txt!=null)e.textContent=txt; return e};
const panel=(title)=>{const p=el('div','sbp-panel sbp'); const h=el('h3'); h.append(el('span','dot'),document.createTextNode(title)); p.append(h); return p};

/* ---------- 1) News ticker: slower + pause/close controls ---------- */
function fixTicker(){
  const track=$('#byte .track'); if(!track||track.dataset.sbp) return; track.dataset.sbp=1;
  const host=track.parentElement; if(!host) return;
  const bar=el('div','sbp-tickerbar');
  const pause=el('button','',t('إيقاف الشريط','Pause ticker')), close=el('button','',t('إخفاء','Hide'));
  let paused=false;
  pause.onclick=()=>{paused=!paused; track.style.animationPlayState=paused?'paused':'running'; pause.textContent=paused?t('تشغيل الشريط','Resume ticker'):t('إيقاف الشريط','Pause ticker')};
  close.onclick=()=>{host.style.display='none'};
  bar.append(pause,close); host.prepend(bar);
}

/* ---------- 2) Speed suite (lab) ---------- */
const CF='https://speed.cloudflare.com';
async function cfLatency(n=8){const ts=[]; for(let i=0;i<n;i++){const s=performance.now(); try{await fetch(CF+'/__down?bytes=0',{cache:'no-store'})}catch{return null} ts.push(performance.now()-s)} ts.sort((a,b)=>a-b); return ts[Math.floor(ts.length/2)]}
async function cfDownload(bytes=15e6){const s=performance.now(); const r=await fetch(CF+'/__down?bytes='+bytes,{cache:'no-store'}); const buf=await r.arrayBuffer(); const sec=(performance.now()-s)/1000; return buf.byteLength*8/sec/1e6}
async function cfUpload(bytes=5e6){const s=performance.now(); await fetch(CF+'/__up',{method:'POST',body:new Blob([new Uint8Array(bytes)])}); const sec=(performance.now()-s)/1000; return bytes*8/sec/1e6}
function rankOf(d){return d>=500?t('ذهبية • ممتاز','Gold • Excellent'):d>=200?t('فضية • سريع جدًا','Silver • Very fast'):d>=50?t('برونزية • جيد','Bronze • Good'):t('أساسية • يحتاج تحسين','Basic • Needs improvement')}
function speedPanel(){
  const p=panel(t('قياس سرعة سعودي بايت الحقيقي','Real Saudi Byte speed test'));
  const gauge=el('div','sbp-gauge'); const gb=el('b','—'), gs=el('span',t('جاهز للقياس عبر شبكة Cloudflare','Ready — measured via Cloudflare network')); gauge.append(gb,gs);
  const grid=el('div','sbp-grid');
  const cards={};
  for(const [k,ar,en] of [['down','التنزيل','Download'],['up','الرفع','Upload'],['ping','زمن الاستجابة','Latency'],['jit','الاهتزاز','Jitter']]){
    const c=el('div','sbp-card'); const b=el('b','—'); c.append(b,el('span',t(ar,en))); grid.append(c); cards[k]=b;
  }
  const rank=el('div','sbp-rank',t('رتبة الاتصال: —','Connection rank: —'));
  const start=el('button','sbp-btn',t('ابدأ القياس','Start test'));
  const hist=el('ul','sbp-history');
  const renderHist=()=>{const h=JSON.parse(localStorage.getItem('sbp-speed')||'[]'); hist.replaceChildren(...h.slice(0,5).map(x=>el('li','',`${x.when} • ↓ ${x.down} Mbps • ↑ ${x.up} Mbps • ${x.ping}ms • ${x.rank}`)))};
  renderHist();
  start.onclick=async()=>{start.disabled=true; gs.textContent=t('جارٍ القياس…','Measuring…');
    try{
      const samples=[]; for(let i=0;i<5;i++){const s=performance.now(); await fetch(CF+'/__down?bytes=0',{cache:'no-store'}); samples.push(performance.now()-s)}
      const ping=Math.min(...samples), jit=Math.max(...samples)-ping;
      cards.ping.textContent=ping.toFixed(0)+'ms'; cards.jit.textContent=jit.toFixed(0)+'ms';
      const down=await cfDownload(); cards.down.textContent=down.toFixed(0); gb.textContent=down.toFixed(0); gs.textContent='Mbps';
      const up=await cfUpload(); cards.up.textContent=up.toFixed(0);
      const rk=rankOf(down); rank.textContent=t('رتبة الاتصال: ','Connection rank: ')+rk;
      const h=JSON.parse(localStorage.getItem('sbp-speed')||'[]'); h.unshift({when:new Date().toLocaleString(AR?'ar-SA':'en-GB'),down:+down.toFixed(0),up:+up.toFixed(0),ping:+ping.toFixed(0),rank:rk}); localStorage.setItem('sbp-speed',JSON.stringify(h.slice(0,10))); renderHist();
    }catch{gs.textContent=t('تعذّر القياس، تحقق من الاتصال','Measurement failed — check connection')}
    start.disabled=false};
  const chartWrap=el('div'); chartWrap.append(el('h4','',t('ثبات زمن الاستجابة — آخر 30 ثانية','Latency stability — last 30s')));
  const canvas=el('canvas'); canvas.width=640; canvas.height=120; canvas.style='width:100%;border:1px solid #3d2430;border-radius:10px;background:#0d0a14';
  const chartBtn=el('button','sbp-btn ghost',t('ابدأ مراقبة الثبات','Start stability watch'));
  chartBtn.onclick=async()=>{chartBtn.disabled=true; const ctx=canvas.getContext('2d'); const pts=[];
    const end=Date.now()+30000;
    while(Date.now()<end){const s=performance.now(); try{await fetch(CF+'/__down?bytes=0',{cache:'no-store'})}catch{} pts.push(performance.now()-s); if(pts.length>60)pts.shift();
      ctx.clearRect(0,0,640,120); ctx.strokeStyle='#ff5267'; ctx.lineWidth=2; ctx.beginPath();
      const max=Math.max(...pts,50); pts.forEach((v,i)=>{const x=i/(59)*640,y=115-(v/max)*105; i?ctx.lineTo(x,y):ctx.moveTo(x,y)}); ctx.stroke();
      await new Promise(r=>setTimeout(r,250))}
    chartBtn.disabled=false};
  chartWrap.append(canvas,chartBtn);
  const react=el('div'); react.append(el('h4','',t('اختبار سرعة ردّة الفعل','Reaction speed test')));
  const rbox=el('div','',t('انقر هنا وانتظر اللون الأحمر…','Click here and wait for red…')); rbox.id='sbp-react';
  let rState='idle',rT=0,rTimer=null; const rBest=el('p','sbp-history');
  const showBest=()=>{const b=localStorage.getItem('sbp-react-best'); rBest.textContent=b?t('أفضل زمن لك: ','Your best: ')+b+'ms':''}; showBest();
  rbox.onclick=()=>{ if(rState==='idle'||rState==='done'){rState='wait'; rbox.className=''; rbox.textContent=t('انتظر الأحمر…','Wait for red…'); rTimer=setTimeout(()=>{rState='go'; rbox.className='go'; rbox.textContent=t('انقر الآن!','Click now!'); rT=performance.now()},900+Math.random()*2200)}
    else if(rState==='wait'){clearTimeout(rTimer); rState='idle'; rbox.className=''; rbox.textContent=t('بدري! انقر للمتابعة من جديد','Too soon! Click to retry')}
    else if(rState==='go'){const ms=Math.round(performance.now()-rT); rState='done'; rbox.className='done'; rbox.textContent=ms+'ms'; const b=+localStorage.getItem('sbp-react-best')||1e9; if(ms<b)localStorage.setItem('sbp-react-best',ms); showBest()} };
  react.append(rbox,rBest);
  p.append(gauge,grid,rank,el('div','', ''),start,hist,chartWrap,react);
  return p;
}

/* ---------- injectors (idempotent) ---------- */
const byteRoot=()=> $('#byte');
const curPage=()=>{const r=byteRoot(); return r? r.dataset.page||'' : ''};
function inject(){
  try{fixTicker()}catch{}
  try{const r=byteRoot(); if(r&&curPage()==='performance'&&!$('#sbp-speed',r)){const p=speedPanel(); p.id='sbp-speed'; r.append(p)}}catch{}
}
new MutationObserver(()=>inject()).observe(document.documentElement,{childList:true,subtree:true});
inject();

/* ---------- 3) Device check suite (health) ---------- */
function gaugeDiv(score){
  const d=el('div','sbp-gauge'); d.style.background=`radial-gradient(circle at center,#0d0a14 0 61%,transparent 62%),conic-gradient(#ff3348 ${score*3.6}deg,#23183a 0deg)`; d.style.borderRadius='50%'; d.style.width='150px'; d.style.height='150px'; d.style.margin='8px auto'; d.style.display='flex'; d.style.flexDirection='column'; d.style.alignItems='center'; d.style.justifyContent='center'; d.style.boxShadow='inset 0 0 0 12px #0d0a14';
  const b=el('b',score), s=el('span',t('درجة الصحة','Health score')); d.append(b,s); return d;
}
async function healthPanel(){
  const p=panel(t('فحص الجهاز الحي','Live device check'));
  const grid=el('div','sbp-grid'); const cards={};
  const mk=(k,ar,en)=>{const c=el('div','sbp-card'); const led=el('span','led'); const b=el('b','…'); const s=el('span',t(ar,en)); c.append(led,b,s); grid.append(c); cards[k]=b};
  mk('os','نظام التشغيل','Operating system'); mk('screen','الشاشة','Display'); mk('cpu','المعالج','Processor'); mk('ram','الذاكرة','Memory'); mk('storage','التخزين المتاح','Free storage'); mk('battery','البطارية','Battery'); mk('gpu','الرسوميات','Graphics'); mk('net','الشبكة','Network');
  const scoreHost=el('div'); p.append(scoreHost,grid);
  let score=100; const miss=()=>{score-=6};
  try{cards.os.textContent=(navigator.userAgentData?.getHighEntropyValues? (await navigator.userAgentData.getHighEntropyValues(['platform'])).platform : navigator.platform)||'—'}catch{cards.os.textContent='—'}
  let hz=60; try{hz=await new Promise(res=>{let f=0;const t0=performance.now(); const loop=()=>{f++; if(performance.now()-t0<1000)requestAnimationFrame(loop); else res(Math.round(f*1000/(performance.now()-t0)))}; requestAnimationFrame(loop)})}catch{}
  cards.screen.textContent=`${screen.width}×${screen.height} • ${hz}Hz`;
  cards.cpu.textContent=navigator.hardwareConcurrency?navigator.hardwareConcurrency+t(' أنوية',' cores'):'—'; if(!navigator.hardwareConcurrency)miss();
  cards.ram.textContent=navigator.deviceMemory?('~'+navigator.deviceMemory+' GiB'):'—'; if(!navigator.deviceMemory)miss();
  try{const e=await navigator.storage.estimate(); cards.storage.textContent=e.quota?((e.quota-e.usage)/2**30).toFixed(0)+' GiB':'—'}catch{cards.storage.textContent='—'}
  try{const b=await navigator.getBattery(); const upd=()=>cards.battery.textContent=Math.round(b.level*100)+'%'+(b.charging?t(' • يشحن',' • charging'):''); upd(); b.onlevelchange=upd; b.onchargingchange=upd}catch{cards.battery.textContent='—'; miss()}
  try{const cv=document.createElement('canvas'); const gl=cv.getContext('webgl2')||cv.getContext('webgl'); if(gl){const ext=gl.getExtension('WEBGL_debug_renderer_info'); cards.gpu.textContent=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)).slice(0,26):'WebGL ✓'} else {cards.gpu.textContent='—'; miss()}}catch{cards.gpu.textContent='—'}
  const c=navigator.connection; cards.net.textContent=c?((c.effectiveType||'')+' • '+(c.downlink?c.downlink+' Mbps':'')):'—';
  scoreHost.append(gaugeDiv(Math.max(40,score)));
  const kb=el('div'); kb.append(el('h4','',t('اختبار لوحة المفاتيح — اضغط أي زر','Keyboard test — press any key')));
  const keys=el('div','sbp-keys'); const keyEls={};
  for(const k of ['W','A','S','D','Q','E','R','F','Space','Shift','Ctrl','Alt','↑','↓','←','→']){const kd=el('kbd','',k); keys.append(kd); keyEls[k.toLowerCase()]=kd}
  const kbNote=el('p','sbp-history',t('الأزرار المضغوطة تضيء بالأحمر','Pressed keys light up red'));
  window.addEventListener('keydown',e=>{const k=e.key===' '?'space':e.key.toLowerCase(); if(keyEls[k])keyEls[k].classList.add('hit')});
  kb.append(keys,kbNote); p.append(kb);
  const snd=el('div'); snd.append(el('h4','',t('اختبار الصوت','Sound test')));
  const sb=el('button','sbp-btn ghost',t('تشغيل نغمة الاختبار','Play test tone'));
  sb.onclick=()=>{try{const ac=new (window.AudioContext||window.webkitAudioContext)(); const o=ac.createOscillator(),g=ac.createGain(); o.frequency.value=660; g.gain.value=.12; o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime+.5)}catch{}};
  snd.append(sb); p.append(snd);
  const ms=el('div'); ms.append(el('h4','',t('اختبار الماوس — انقر بسرعة داخل المربع 5 ثوانٍ','Mouse test — click fast inside the box for 5s')));
  const mbox=el('div','',t('انقر هنا للبدء','Click here to start')); mbox.style.cssText='height:90px;border:1px solid #69333e;border-radius:12px;display:flex;align-items:center;justify-content:center;cursor:pointer;background:#100d1e;color:#fff;font:800 16px Arial';
  let clicks=0,mt=null;
  mbox.onclick=()=>{ if(!mt){clicks=0; mbox.textContent='0'; mt=setTimeout(()=>{mbox.textContent=t('نتيجتك: ','Your score: ')+clicks+t(' نقرة (',' clicks (')+(clicks/5).toFixed(1)+' CPS)'; mt=null},5000)} clicks++; if(mt)mbox.textContent=clicks };
  ms.append(mbox); p.append(ms);
  const rep=el('button','sbp-btn',t('نسخ تقرير الجهاز','Copy device report'));
  rep.onclick=()=>{const lines=[...grid.children].map(c=>c.querySelector('span:last-child').textContent+': '+c.querySelector('b').textContent); navigator.clipboard?.writeText('SAUDI BYTE — '+t('تقرير الجهاز','Device report')+'\n'+lines.join('\n')); rep.textContent=t('تم النسخ ✓','Copied ✓')};
  p.append(rep);
  return p;
}

/* ---------- 4) Home: daily picks + services status + floating Lina ---------- */
async function homeExtras(){
  const home=byteRoot(); if(!home||curPage()!=='home') return;
  if(!$('#sbp-daily',home)&&!window.__sbpDailyBuilding){
    window.__sbpDailyBuilding=true;
    const p=panel(t('مود اليوم من الرادار','Mod of the day — from the radar')); p.id='sbp-daily'; home.append(p);
    (async()=>{ try{
      const feed=await (await fetch('/mods.json')).json(); const items=Array.isArray(feed)?feed:(feed.items||[]);
      if(items.length){
        const day=Math.floor(Date.now()/864e5); const mod=items[day%items.length];
        const a=el('a','',mod.title||mod.name||''); a.href=mod.url||mod.link||'#'; a.target='_blank'; a.style.cssText='color:#ffb3ba;font:800 17px Arial';
        p.append(a, el('p','sbp-history',t('يتجدد يوميًا من تغذية الرادار الحية','Refreshes daily from the live radar feed')));
      } else { p.append(el('p','sbp-history','—')) }
    }catch{ p.append(el('p','sbp-history','—')) } finally{ window.__sbpDailyBuilding=false } })();
  }
  if(!$('#sbp-status',home)&&!window.__sbpStatusBuilding){
    window.__sbpStatusBuilding=true;
    const p=panel(t('حالة الخدمات','Services status')); p.id='sbp-status'; home.append(p);
    (async()=>{ try{
      const st=await (await fetch('/api/radar/v1/status')).json();
      const grid=el('div','sbp-grid');
      const srcs=st.sources||st.feeds||{};
      for(const [name,v] of Object.entries(srcs).slice(0,8)){
        const c=el('div','sbp-card'); const led=el('span','led'); if(String(v.status||v.state||'').match(/require|disabled|paused|manual/)) led.style.background='#ffb02e';
        const b=el('b',String(v.count??v.items??'✓')); c.append(led,b,el('span',name+' • '+(v.status||v.state||'ok'))); grid.append(c);
      }
      const total=el('p','sbp-history',t('إجمالي عناصر الرادار: ','Total radar items: ')+(st.count??'—'));
      p.append(grid,total);
    }catch{ p.append(el('p','sbp-history','—')) } finally{ window.__sbpStatusBuilding=false } })();
  }
}
function plusBadge(){if($('#sbp-badge'))return;const b=el('div','',t('SB بلس يعمل','SB Plus on'));b.id='sbp-badge';b.style.cssText='position:fixed;left:14px;bottom:14px;z-index:9998;background:#16181d;border:1px solid #e11d2e;color:#fff;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:700;box-shadow:0 6px 18px rgba(0,0,0,.4)';document.body.append(b)}
function linaFloat(){
  if($('#sbp-lina')) return;
  const b=el('button','L'); b.id='sbp-lina'; b.title='Lina'; b.setAttribute('aria-label','Lina');
  b.onclick=()=>{location.href='/ai/lina'};
  document.body.append(b);
}

/* ---------- 5) Tools suite (lab): FPS calc + VS + budget builder + server ping ---------- */
const GPUS=[
 ['RTX 5090',100,575,1999],['RTX 5080',86,360,999],['RTX 5070 Ti',74,300,749],['RTX 5070',63,250,549],['RTX 4070',58,200,549],['RX 9070 XT',72,304,599],['RTX 4060',42,115,299],['RX 7600',38,165,269],['RTX 3060',33,170,329],['GTX 1660 Super',24,125,229]
];
const GAMES_FPS={'Cyberpunk 2077':.62,'Call of Duty: Warzone':1.5,'Valorant':3.4,'Fortnite':1.9,'Elden Ring':.85,'Minecraft':2.6};
function toolsPanel(){
  const p=panel(t('أدوات اللاعبين','Gamer tools'));
  const wrap=el('div'); wrap.className='sbp';
  const mkSel=(opts)=>{const s=el('select'); for(const o of opts){const op=el('option','',o); s.append(op)} return s};
  // FPS calculator
  const fpsBox=el('div'); fpsBox.append(el('h4','',t('حاسبة الإطارات','FPS calculator')));
  const gSel=mkSel(Object.keys(GAMES_FPS)), gpuSel=mkSel(GPUS.map(g=>g[0])), resSel=mkSel(['1080p','1440p','4K']);
  const fpsOut=el('p','sbp-history');
  const calc=()=>{const g=GPUS.find(x=>x[0]===gpuSel.value); const base=g[1]*GAMES_FPS[gSel.value]; const rf={'1080p':1,'1440p':.68,'4K':.4}[resSel.value]; const fps=Math.round(base*rf); fpsOut.textContent=`≈ ${fps} FPS • `+(fps>=120?t('سلس جدًا','Very smooth'):fps>=60?t('سلس','Smooth'):fps>=30?t('قابل للعب','Playable'):t('ثقيل','Heavy'))+t(' (تقدير تقريبي)',' (rough estimate)')};
  [gSel,gpuSel,resSel].forEach(s=>s.onchange=calc); fpsBox.append(gSel,gpuSel,resSel,fpsOut); calc();
  // VS compare
  const vsBox=el('div'); vsBox.append(el('h4','',t('مواجهة كروت الشاشة','GPU versus')));
  const aSel=mkSel(GPUS.map(g=>g[0])), bSel=mkSel(GPUS.map(g=>g[0])); bSel.selectedIndex=3;
  const vsOut=el('div');
  const drawVs=()=>{vsOut.replaceChildren(); const A=GPUS.find(x=>x[0]===aSel.value),B=GPUS.find(x=>x[0]===bSel.value);
    for(const [label,ia,ib,unit] of [[t('الأداء','Performance'),1,1,''],[t('الطاقة (واط)','Power (W)'),2,2,'W'],[t('السعر ($)','Price ($)'),3,3,'$']]){
      const row=el('div'); row.append(el('span','',`${label}: ${A[ia]}${unit} × ${B[ib]}${unit}`));
      const bar=el('div','sbp-bar'); const fill=el('i'); fill.style.width=Math.min(100,A[ia]/(label.includes('Performance')||label.includes('الأداء')?100:600)*100)+'%'; bar.append(fill); row.append(bar); vsOut.append(row)}
    const win=A[1]===B[1]?t('تعادل','Draw'):t('الفائز بالأداء: ','Performance winner: ')+(A[1]>B[1]?A[0]:B[0]); vsOut.append(el('p','sbp-history',win))};
  aSel.onchange=bSel.onchange=drawVs; vsBox.append(aSel,bSel,vsOut); drawVs();
  // Budget builder
  const budBox=el('div'); budBox.append(el('h4','',t('مولّد تجميعة بالميزانية (ر.س)','Budget build generator (SAR)')));
  const slider=el('input'); slider.type='range'; slider.min=2000; slider.max=15000; slider.step=500; slider.value=6500; slider.style.width='100%';
  const budOut=el('div','sbp-history');
  const TIERS=[[3000,'Ryzen 5 5600 + RX 7600 + 16GB + 1TB'],[5000,'Ryzen 5 7600 + RTX 4060 + 32GB + 1TB'],[6500,'Ryzen 7 7800X3D + RTX 4070 + 32GB + 2TB'],[9000,'Ryzen 7 7800X3D + RTX 5070 Ti + 32GB + 2TB'],[12000,'Ryzen 9 7950X + RTX 5080 + 64GB + 4TB'],[15000,'Ryzen 9 9950X + RTX 5090 + 64GB + 4TB']];
  const drawBud=()=>{const v=+slider.value; const tier=[...TIERS].reverse().find(x=>v>=x[0])||TIERS[0]; budOut.textContent=`${v} ر.س → ${tier[1]}`};
  slider.oninput=drawBud; budBox.append(slider,budOut); drawBud();
  // Server ping
  const srvBox=el('div'); srvBox.append(el('h4','',t('بينق خوادم الألعاب (تقديري)','Game server ping (estimate)')));
  const srvBtn=el('button','sbp-btn ghost',t('قياس الآن','Measure now')); const srvOut=el('p','sbp-history');
  srvBtn.onclick=async()=>{srvBtn.disabled=true; const targets=[['البحرين','https://www.google.com.bh/generate_204'],['فرانكفورت','https://www.google.de/generate_204'],['سنغافورة','https://www.google.com.sg/generate_204'],['أمريكا','https://www.google.com/generate_204']];
    const res=[]; for(const [name,url] of targets){const s=performance.now(); try{await fetch(url,{mode:'no-cors',cache:'no-store'}); res.push(`${name}: ${Math.round(performance.now()-s)}ms`)}catch{res.push(`${name}: —`)}}
    srvOut.textContent=res.join(' • '); srvBtn.disabled=false};
  srvBox.append(srvBtn,srvOut);
  wrap.append(fpsBox,vsBox,budBox,srvBox); p.append(wrap); return p;
}

/* ---------- injectors v2 ---------- */
async function inject2(){try{plusBadge()}catch{} try{linaFloat()}catch{}
  try{const r=byteRoot(); if(r&&curPage()==='health'&&!$('#sbp-health',r)&&!window.__sbpHealthBuilding){window.__sbpHealthBuilding=true; try{const p=await healthPanel(); p.id='sbp-health'; if(!$('#sbp-health',r))r.append(p)}finally{window.__sbpHealthBuilding=false}}}catch{}
  try{const r=byteRoot(); if(r&&curPage()==='performance'&&!$('#sbp-tools',r)){const p=toolsPanel(); p.id='sbp-tools'; r.append(p)}}catch{}
  try{homeExtras()}catch{}
}
new MutationObserver(()=>{inject2()}).observe(document.documentElement,{childList:true,subtree:true});
inject2();

/* ---------- 6) Player card builder (lab) ---------- */
function playerPanel(){
  const p=panel(t('بطاقة اللاعب للمشاركة','Shareable player card'));
  p.append(el('p','sbp-history',t('عبّ اسمك ولعبتك وتجميعتك، وبنضيف سرعة اتصالك وأفضل ردة فعل من قياساتك المحفوظة، ثم احفظ البطاقة صورة وشاركها.','Fill in your name, game and build; your saved speed and best reaction are added, then save the card as an image.')));
  const form=el('div','sbp-grid');
  const mkInput=(ph,val)=>{const i=el('input'); i.type='text'; i.placeholder=ph; i.value=val||''; i.maxLength=60; i.style.cssText='width:100%;box-sizing:border-box;background:#100d1e;color:#fff;border:1px solid #69333e;border-radius:8px;padding:10px;font:700 14px Arial'; return i};
  const saved=JSON.parse(localStorage.getItem('sbp-player')||'{}');
  const nameI=mkInput(t('اسم اللاعب','Player name'),saved.name), gameI=mkInput(t('اللعبة المفضلة','Favourite game'),saved.game), buildI=mkInput(t('التجميعة: المعالج وكارت الشاشة والرام','Build: CPU, GPU, RAM'),saved.build);
  form.append(nameI,gameI,buildI); p.append(form);
  const canvas=el('canvas'); canvas.width=1200; canvas.height=675; canvas.style.cssText='width:100%;border:1px solid #69333e;border-radius:14px;background:#0d0a14';
  const draw=()=>{
    const x=canvas.getContext('2d');
    const g=x.createLinearGradient(0,0,1200,675); g.addColorStop(0,'#160a12'); g.addColorStop(1,'#0d0a14');
    x.fillStyle=g; x.fillRect(0,0,1200,675);
    x.strokeStyle='#ff3348'; x.lineWidth=4; x.strokeRect(24,24,1152,627);
    x.fillStyle='#ff3348'; x.fillRect(24,24,1152,8);
    x.textAlign='center';
    x.fillStyle='#fff'; x.font='900 54px Arial'; x.fillText('SAUDI BYTE',600,110);
    x.fillStyle='#ffb3ba'; x.font='800 26px Arial'; x.fillText(t('بطاقة لاعب • شارك بروفايلك','PLAYER CARD'),600,152);
    x.fillStyle='#fff'; x.font='900 72px Arial'; x.fillText(nameI.value.trim()||t('اسم اللاعب','Player name'),600,262);
    x.fillStyle='#ff5267'; x.font='800 34px Arial'; x.fillText(gameI.value.trim()||t('اللعبة المفضلة','Favourite game'),600,322);
    x.fillStyle='#e2d8dd'; x.font='700 27px Arial'; x.fillText(buildI.value.trim()||t('تجميعتك هنا','Your build here'),600,378);
    let speed=null; try{speed=JSON.parse(localStorage.getItem('sbp-speed')||'[]')[0]}catch{}
    const react=localStorage.getItem('sbp-react-best');
    const stats=[
      [t('سرعة التنزيل','Download'),speed?speed.down+' Mbps':'—'],
      [t('رتبة الاتصال','Connection rank'),speed?speed.rank:'—'],
      [t('أفضل ردة فعل','Best reaction'),react?react+'ms':'—']
    ];
    stats.forEach(([label,value],i)=>{
      const bx=90+i*355;
      x.strokeStyle='#69333e'; x.lineWidth=2; x.strokeRect(bx,440,320,130);
      x.fillStyle='#cdbfd0'; x.font='700 23px Arial'; x.fillText(label,bx+160,482);
      x.fillStyle='#fff'; x.font='900 36px Arial'; x.fillText(String(value).slice(0,22),bx+160,535);
    });
    x.fillStyle='#ffb3ba'; x.font='800 24px Arial'; x.fillText('#SAUDI_BYTE',600,622);
    localStorage.setItem('sbp-player',JSON.stringify({name:nameI.value,game:gameI.value,build:buildI.value}));
  };
  [nameI,gameI,buildI].forEach(i=>i.addEventListener('input',draw));
  const save=el('button','sbp-btn',t('احفظ البطاقة صورة','Save card as image'));
  save.onclick=()=>{draw(); const a=el('a'); a.download='saudi-byte-player-card.png'; a.href=canvas.toDataURL('image/png'); a.click()};
  p.append(canvas,save); draw();
  return p;
}
function inject3(){
  try{const r=byteRoot(); if(r&&curPage()==='performance'&&!$('#sbp-player',r)){const p=playerPanel(); p.id='sbp-player'; r.append(p)}}catch{}
}
new MutationObserver(()=>{inject3()}).observe(document.documentElement,{childList:true,subtree:true});
inject3();

/* SB Plus keep-alive (update 9) */
setInterval(()=>{try{inject()}catch{} try{inject2()}catch{} try{inject3()}catch{}},2000);
