// SAUDI BYTE — Device Health Lab.
// A full in-browser device check for gaming: CPU/GPU benchmarks, RAM, storage,
// display, battery and a per-game readiness verdict. Everything runs locally on
// the visitor's device; nothing is uploaded. Scores are estimates and labelled so.
const NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const RANKS = [
  { min: 85, ar: 'أسطوري', en: 'Legendary', note: ['جاهز لأقوى الألعاب بأعلى الإعدادات', 'Ready for the heaviest games at top settings'] },
  { min: 70, ar: 'ملكي', en: 'Royal', note: ['يشغّل كل شي تقريبًا بسلاسة فاخرة', 'Runs almost everything beautifully'] },
  { min: 55, ar: 'ذهبي', en: 'Golden', note: ['قوي لأغلب الألعاب على إعدادات عالية', 'Strong for most games on high settings'] },
  { min: 40, ar: 'فضي', en: 'Silver', note: ['مناسب للألعاب التنافسية والمتوسطة', 'Good for esports and mid-weight games'] },
  { min: 25, ar: 'برونزي', en: 'Bronze', note: ['يشغّل الخفيفة والتنافسية بإعدادات مدروسة', 'Runs light and esports titles with tuned settings'] },
  { min: 0, ar: 'صاعد', en: 'Rising', note: ['أساسيات وخفيفة، والترقية بتفرق معه كثير', 'Basics and light games; an upgrade would transform it'] },
];
const GAMES = [
  ['Valorant', 'Valorant', 22], ['Minecraft', 'Minecraft', 18], ['Fortnite', 'Fortnite', 38],
  ['FC 25', 'FC 25', 42], ['GTA V', 'GTA V', 48], ['Apex Legends', 'Apex Legends', 52],
  ['Warzone', 'Warzone', 62], ["Baldur's Gate 3", "Baldur's Gate 3", 60], ['Elden Ring', 'Elden Ring', 66],
  ['Hogwarts Legacy', 'Hogwarts Legacy', 70], ['Red Dead Redemption 2', 'Red Dead Redemption 2', 72], ['Cyberpunk 2077', 'Cyberpunk 2077', 88],
];

export const selectedGameProfiles=Object.freeze(Object.fromEntries(GAMES.map(([,name,demand])=>[name.toLowerCase(),demand])));
function gpuTierCap(renderer) {
  const r = (renderer || '').toLowerCase();
  if (/uhd graphics|hd graphics|intel.*6[123]\d/.test(r)) return 32;
  if (/iris xe/.test(r)) return 58;
  if (/iris(?! xe)|vega/.test(r)) return 45;
  if (/adreno|mali/.test(r)) return 40;
  return 0;
}
function gpuTierFloor(renderer) {
  const r = (renderer || '').toLowerCase();
  if (/rtx 40|rtx 5070|rtx 5080|rtx 5090|rx 79|rx 90/.test(r)) return 92;
  if (/rtx 30|rtx 4060|rtx 4070|rx 67|rx 68|rx 69|rx 77|apple m3|apple m4/.test(r)) return 82;
  if (/rtx 20|gtx 166|gtx 107|gtx 108|rx 56|rx 57|apple m1|apple m2/.test(r)) return 68;
  if (/gtx 105|gtx 165|iris xe|apple m/.test(r)) return 45;
  if (/uhd|hd graphics|intel.*620|intel.*630|vega/.test(r)) return 26;
  return 0;
}

export function buildHealthLab(host, { el, btn, t }) {
  host.classList.add('health-lab');
  const F = (ar, en) => t(ar, en);
  let running = false, abortFlag = false;

  /* ---------- verdict panel ---------- */
  const verdictPanel = el('article', '', 'hl-panel hl-verdict');
  verdictPanel.append(el('h3', F('حكم الجاهزية للألعاب', 'Gaming readiness verdict')));
  const badgeHex = el('div', '', 'hl-badge');
  const badgeImg = el('img', '', 'hl-badge-logo');
  badgeImg.src = '/nexus/visual24/SB-crown-logo.webp';
  badgeImg.alt = 'SAUDI BYTE';
  badgeHex.append(badgeImg);
  verdictPanel.append(badgeHex);
  const rankName = el('strong', '—', 'hl-rank-name');
  const rankNote = el('p', F('شغّل الفحص واعرف مستوى جهازك الحقيقي', 'Run the check to reveal your true level'), 'hl-rank-note');
  const overallWrap = el('div', '', 'hl-overall');
  const overallNum = el('b', '0', 'hl-overall-num');
  overallWrap.append(el('span', F('النتيجة العامة', 'Overall score')), overallNum, el('span', '/ 100'));
  const stageText = el('p', F('جاهز للفحص', 'Ready'), 'hl-stage');
  const progressTrack = el('div', '', 'hl-progress');
  const progressFill = el('div', '', 'hl-progress-fill');
  progressTrack.append(progressFill);
  const startBtn = btn(F('بدء الفحص الشامل', 'Start full check'), () => run(), 'hl-start cta');
  const stopBtn = btn(F('إيقاف', 'Stop'), () => { abortFlag = true; }, '');
  stopBtn.disabled = true;
  const actions = el('div', '', 'hl-actions');
  actions.append(startBtn, stopBtn);
  verdictPanel.append(rankName, rankNote, overallWrap, stageText, progressTrack, actions,
    el('small', F('كل الفحص يتم على جهازك نفسه ولا يُرفع أي شيء.', 'Everything runs on your device; nothing is uploaded.')));

  /* ---------- gauges panel ---------- */
  const gaugesPanel = el('article', '', 'hl-panel hl-gauges-panel');
  gaugesPanel.append(el('h3', F('عدادات الجهاز', 'Device gauges')));
  const gaugesGrid = el('div', '', 'hl-gauges');
  function makeGauge(key, labelAr, labelEn) {
    const card = el('div', '', 'hl-gauge');
    const svg = svgEl('svg', { viewBox: '0 0 96 96', class: 'hl-gauge-svg' });
    const defs = svgEl('defs');
    const grad = svgEl('linearGradient', { id: 'hl-grad-' + key, x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
    grad.append(svgEl('stop', { offset: '0%', 'stop-color': '#ff8296' }), svgEl('stop', { offset: '100%', 'stop-color': '#c40f27' }));
    defs.append(grad);
    const C = 2 * Math.PI * 40;
    const bg = svgEl('circle', { cx: 48, cy: 48, r: 40, class: 'hl-ring-bg' });
    const fg = svgEl('circle', { cx: 48, cy: 48, r: 40, class: 'hl-ring-fg', stroke: 'url(#hl-grad-' + key + ')', 'stroke-dasharray': C.toFixed(1), 'stroke-dashoffset': C.toFixed(1) });
    svg.append(defs, bg, fg);
    const center = el('div', '', 'hl-gauge-center');
    const value = el('b', '—', 'hl-gauge-value');
    center.append(value);
    const wrap = el('div', '', 'hl-gauge-wrap');
    wrap.append(svg, center);
    const sub = el('small', '—', 'hl-gauge-sub');
    card.append(wrap, el('span', F(labelAr, labelEn), 'hl-gauge-label'), sub);
    gaugesGrid.append(card);
    return { value, sub, fg, C };
  }
  const gCpu = makeGauge('cpu', 'المعالج', 'CPU');
  const gGpu = makeGauge('gpu', 'كرت الشاشة', 'GPU');
  const gRam = makeGauge('ram', 'الذاكرة', 'RAM');
  const gStore = makeGauge('store', 'تخزين المتصفح', 'Browser storage');
  gaugesPanel.append(gaugesGrid);

  /* ---------- hardware details panel ---------- */
  const detailPanel = el('article', '', 'hl-panel hl-details');
  detailPanel.append(el('h3', F('تفاصيل العتاد والنظام', 'Hardware & system details')));
  function detailRow(labelAr, labelEn) {
    const row = el('div', '', 'hl-drow');
    const val = el('b', '—', 'hl-dval');
    row.append(el('span', F(labelAr, labelEn), 'hl-dlabel'), val);
    detailPanel.append(row);
    return val;
  }
  const dGpu = detailRow('كرت الشاشة', 'Graphics card');
  const dCpu = detailRow('المعالج المنطقي', 'Logical processors');
  const dScreen = detailRow('الشاشة', 'Display');
  const dRefresh = detailRow('معدل التحديث', 'Refresh rate');
  const dOs = detailRow('النظام والمتصفح', 'OS & browser');
  const dBattery = detailRow('البطارية', 'Battery');
  const dConn = detailRow('الاتصال', 'Connection');
  const dLang = detailRow('اللغة واللمس', 'Language & touch');

  /* ---------- games panel ---------- */
  const gamesPanel = el('article', '', 'hl-panel hl-games');
  gamesPanel.append(el('h3', F('جاهزية الألعاب', 'Game readiness')));
  const gamesGrid = el('div', '', 'hl-games-grid');
  const gameCards = GAMES.map(([nameAr, nameEn, demand]) => {
    const card = el('div', '', 'hl-game');
    card.dataset.readinessGame = nameEn.toLowerCase();
    const bar = el('div', '', 'hl-game-bar');
    const fill = el('div', '', 'hl-game-fill');
    fill.style.width = '0%';
    bar.append(fill);
    const chip = el('span', F('بانتظار الفحص', 'Awaiting check'), 'hl-game-chip wait');
    card.append(el('strong', F(nameAr, nameEn), 'hl-game-name'), bar, chip);
    gamesGrid.append(card);
    return { chip, fill, demand };
  });
  gamesPanel.append(gamesGrid, el('small', F('التقديرات تقريبية مبنية على نتيجة فحص جهازك، والأداء الفعلي يختلف حسب إعداداتك وتعريفاتك.', 'Estimates are approximate, based on your check scores; real performance varies with settings and drivers.')));

  /* ---------- layout ---------- */
  const topRow = el('div', '', 'hl-top');
  topRow.append(detailPanel, gaugesPanel, verdictPanel);
  const notePanel = el('article', '', 'hl-panel hl-note');
  notePanel.append(el('p', F('الحرارة وسلامة القرص الفعلية وتحديث التعريفات وفحص البرمجيات الضارة تتطلب أدوات نظام التشغيل نفسه؛ وحصة تخزين المتصفح ليست سعة قرصك. ما يقدر المتصفح يفحصه بنفسه، فحصناه لك فوق.', 'Real temperatures, disk health, driver updates and malware scans require OS tools; browser storage quota is not your disk size. Everything the browser can check itself is checked above.')));
  const linksRow = el('div', '', 'hl-links');
  const speedLink = el('a', F('قيّس سرعة اتصالك في مختبر الأداء', 'Measure your connection in the Performance Lab'), 'hl-link-btn');
  speedLink.href = '/#section=performance';
  const extLink = el('a', F('اختبار خارجي عبر Cloudflare ↗', 'External Cloudflare test ↗'), 'hl-link-btn');
  extLink.href = 'https://speed.cloudflare.com';
  extLink.target = '_blank'; extLink.rel = 'noopener';
  linksRow.append(speedLink, extLink);
  host.append(topRow, gamesPanel, notePanel, linksRow);

  /* ---------- helpers ---------- */
  function setGauge(g, score, valueText, subText) {
    g.fg.style.strokeDashoffset = (g.C * (1 - clamp(score, 0, 100) / 100)).toFixed(1);
    g.value.textContent = valueText;
    if (subText != null) g.sub.textContent = subText;
  }
  function countUp(node, to, suffix = '') {
    const start = performance.now();
    const stepFn = (now) => {
      const p = clamp((now - start) / 700, 0, 1);
      node.textContent = Math.round(to * p) + suffix;
      if (p < 1) requestAnimationFrame(stepFn);
    };
    requestAnimationFrame(stepFn);
  }
  const tick = () => new Promise(r => setTimeout(r, 0));

  function readGpu() {
    try {
      const cv = document.createElement('canvas');
      const gl = cv.getContext('webgl2') || cv.getContext('webgl');
      if (!gl) return { name: '', webgl2: false };
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const raw = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : String(gl.getParameter(gl.VERSION) || '');
      let name = raw;
      const inside = raw.match(/\((.*)\)/s);
      if (inside) {
        const parts = inside[1].split(',').map(x => x.trim().replace(/\(0x[0-9a-fA-F]+\)/g, '').trim()).filter(Boolean);
        name = parts.find(x => /geforce|rtx|gtx|radeon|\brx\s?\d|arc\b|apple|iris|uhd|adreno|mali/i.test(x)) || parts.sort((a, b) => b.length - a.length)[0] || raw;
        name = name.replace(/\s+(Direct3D|OpenGL|Vulkan|Metal).*$/i, '').replace(/\s{2,}/g, ' ').trim();
      }
      return { name, webgl2: !!cv.getContext('webgl2') };
    } catch { return { name: '', webgl2: false }; }
  }
  function readSystem() {
    const ua = navigator.userAgent || '';
    let os = '—';
    if (/Windows NT 10/.test(ua)) os = 'Windows 10/11'; else if (/Windows/.test(ua)) os = 'Windows';
    else if (/Android/.test(ua)) os = 'Android'; else if (/iPhone|iPad/.test(ua)) os = 'iOS';
    else if (/Mac OS/.test(ua)) os = 'macOS'; else if (/Linux/.test(ua)) os = 'Linux';
    let br = '—';
    if (/Edg\//.test(ua)) br = 'Edge'; else if (/Chrome\//.test(ua)) br = 'Chrome';
    else if (/Firefox\//.test(ua)) br = 'Firefox'; else if (/Safari\//.test(ua)) br = 'Safari';
    return { os, br };
  }
  async function cpuBench() {
    let ops = 0; let x = 123456789;
    const end = performance.now() + 1100;
    while (performance.now() < end) {
      const chunkEnd = performance.now() + 14;
      while (performance.now() < chunkEnd) {
        for (let i = 0; i < 5000; i++) { x = (x * 1664525 + 1013904223) >>> 0; x ^= (x << 7); }
        ops += 5000;
      }
      if (abortFlag) break;
      await tick();
    }
    const seconds = 1.1;
    return { opsPerSec: ops / seconds, sink: x };
  }
  async function gpuBench() {
    try {
      const cv = document.createElement('canvas');
      cv.width = 512; cv.height = 288;
      const gl = cv.getContext('webgl') || cv.getContext('experimental-webgl');
      if (!gl) return 0;
      const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
      const fs = 'precision mediump float;uniform float t;void main(){vec2 u=gl_FragCoord.xy/vec2(512.,288.);float v=0.;for(int i=0;i<24;i++){v+=sin(u.x*20.+t+float(i))*cos(u.y*18.-t*1.3+float(i)*.7);}gl_FragColor=vec4(abs(v)*.2,.05,.1,1.);}';
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs));
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(pr); gl.useProgram(pr);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      const tLoc = gl.getUniformLocation(pr, 't');
      const frames = 70; const start = performance.now();
      for (let i = 0; i < frames; i++) {
        gl.uniform1f(tLoc, i * 0.07);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        gl.finish();
        if (i % 10 === 0) await tick();
        if (abortFlag) break;
      }
      const secs = (performance.now() - start) / 1000;
      return frames / secs;
    } catch { return 0; }
  }
  async function refreshRate() {
    return new Promise((resolve) => {
      const deltas = []; let last = 0; let n = 0;
      const stepFn = (ts) => {
        if (last) deltas.push(ts - last);
        last = ts;
        if (++n < 42) requestAnimationFrame(stepFn);
        else {
          deltas.sort((a, b) => a - b);
          const med = deltas[Math.floor(deltas.length / 2)] || 16.7;
          let hz = Math.round(1000 / med);
          for (const common of [60, 75, 90, 100, 120, 144, 165, 240]) if (Math.abs(hz - common) <= 4) hz = common;
          resolve(hz);
        }
      };
      requestAnimationFrame(stepFn);
    });
  }

  /* ---------- the run ---------- */
  async function run() {
    if (running) return;
    running = true; abortFlag = false;
    startBtn.disabled = true; stopBtn.disabled = false;
    const setStage = (ar, en, pct) => { stageText.textContent = F(ar, en); progressFill.style.width = pct + '%'; };

    host.dispatchEvent(new Event('sb-health-start'));
    setStage('قراءة العتاد…', 'Reading hardware…', 8);
    const gpu = readGpu();
    const sys = readSystem();
    const cores = navigator.hardwareConcurrency || 0;
    let graphicsMeasured=false;
    dGpu.textContent = gpu.name || F('غير مكشوف من المتصفح', 'Not exposed by the browser');
    dCpu.textContent = cores ? cores + ' ' + F('أنوية منطقية', 'logical cores') : '—';
    dScreen.textContent = screen.width + '×' + screen.height + ' • ' + (window.devicePixelRatio || 1) + 'x' + (matchMedia('(dynamic-range: high)').matches ? ' • HDR' : '');
    dOs.textContent = sys.os + ' • ' + sys.br;
    dLang.textContent = (navigator.language || '—') + ' • ' + ((navigator.maxTouchPoints || 0) > 0 ? F('لمس', 'Touch') : F('بدون لمس', 'No touch'));
    const conn = navigator.connection;
    dConn.textContent = conn ? ((conn.effectiveType || '').toUpperCase() || '—') + (conn.downlink ? ' • ~' + conn.downlink + ' Mbps' : '') + (conn.rtt ? ' • ' + conn.rtt + 'ms' : '') : (navigator.onLine ? F('متصل', 'Online') : F('غير متصل', 'Offline'));
    try {
      const bat = await navigator.getBattery?.();
      if (bat) dBattery.textContent = Math.round(bat.level * 100) + '%' + (bat.charging ? ' • ' + F('يُشحن', 'Charging') : '');
    } catch { /* battery stays — */ }

    setStage('قياس المعالج…', 'Benchmarking CPU…', 26);
    const cpu = await cpuBench();
    const cpuScore = clamp(Math.round(cpu.opsPerSec / 2500000), 1, 100);
    setGauge(gCpu, cpuScore, String(cpuScore), cores ? cores + ' ' + F('أنوية', 'cores') : '');

    if (!abortFlag) {
      setStage('قياس كرت الشاشة…', 'Benchmarking GPU…', 52);
      const fps = await gpuBench();
      graphicsMeasured=fps>0 && !!gpu.name && !/swiftshader|llvmpipe|software|basic render|^WebGL/i.test(gpu.name);
      let gpuScore = clamp(Math.round(fps * 1.4), 1, 100);
      const floor = gpuTierFloor(gpu.name);
      if (floor) gpuScore = Math.max(gpuScore, Math.min(floor, 96));
      const cap = gpuTierCap(gpu.name);
      if (cap) gpuScore = Math.min(gpuScore, cap);
      if (!gpu.name && !fps) gpuScore = 30;
      setGauge(gGpu, gpuScore, String(gpuScore), gpu.name ? gpu.name.split(' ').slice(0, 3).join(' ') : F('تقدير', 'Estimate'));
      host.dataset.gpuScore = String(gpuScore);
    }
    const gpuScore = Number(host.dataset.gpuScore || 30);

    if (!abortFlag) {
      setStage('قياس الشاشة والتخزين…', 'Measuring display & storage…', 76);
      const hz = await refreshRate();
      dRefresh.textContent = hz + ' Hz';
      const ramGB = navigator.deviceMemory || 0;
      const ramScore = ramGB >= 16 ? 92 : ramGB >= 8 ? 68 : ramGB >= 4 ? 42 : ramGB > 0 ? 26 : 50;
      setGauge(gRam, ramScore, ramGB ? '~' + ramGB + ' GB' : F('تقدير', 'Estimate'), ramGB ? F('ذاكرة الجهاز التقريبية', 'Approx. device memory') : F('المتصفح لم يكشفها', 'Not exposed'));
      try {
        const est = await navigator.storage.estimate();
        if (est && est.quota) {
          const pct = Math.round(((est.usage || 0) / est.quota) * 1000) / 10;
          setGauge(gStore, 100 - pct, pct + '%', F('مستخدم من حصة المتصفح', 'of browser quota used') + ' • ' + Math.round(est.quota / 1073741824 * 10) / 10 + ' GB');
        }
      } catch { /* storage stays — */ }
      host.dataset.ramScore = String(ramScore);
    }

    const ramScore = Number(host.dataset.ramScore || 50);
    const overall = Math.round((cpuScore + gpuScore + ramScore) / 3);
    const rank = RANKS.find(r => overall >= r.min) || RANKS[RANKS.length - 1];
    rankName.textContent = F(rank.ar, rank.en);
    rankNote.textContent = F(rank.note[0], rank.note[1]);
    countUp(overallNum, overall);
    const gameScore = gpuScore * 0.7 + cpuScore * 0.3;
    gameCards.forEach((g, i) => {
      const ratio = gameScore / g.demand;
      setTimeout(() => {
        g.fill.style.width = clamp(Math.round(ratio * 100), 4, 100) + '%';
        if (ratio >= 1.15) { g.chip.textContent = F('عالي', 'High') + ' • ~' + Math.min(240, Math.round(60 * ratio)) + ' FPS'; g.chip.className = 'hl-game-chip great'; }
        else if (ratio >= 0.8) { g.chip.textContent = F('متوسط', 'Medium') + ' • ~' + Math.round(50 * ratio) + ' FPS'; g.chip.className = 'hl-game-chip good'; }
        else if (ratio >= 0.55) { g.chip.textContent = F('منخفض', 'Low') + ' • ~' + Math.round(38 * ratio) + ' FPS'; g.chip.className = 'hl-game-chip low'; }
        else { g.chip.textContent = F('بتتعب معه', 'Will struggle'); g.chip.className = 'hl-game-chip hard'; }
      }, 120 * i);
    });

    setStage(abortFlag ? 'توقف الفحص' : 'اكتمل الفحص', abortFlag ? 'Stopped' : 'Check complete', abortFlag ? 0 : 100);
    running = false;
    startBtn.disabled = false; stopBtn.disabled = true;
    startBtn.textContent = F('إعادة الفحص', 'Run again');
    if(!abortFlag)host.dispatchEvent(new CustomEvent('sb-health-result',{detail:Object.freeze({
      gameScore: graphicsMeasured && cpu.opsPerSec>0 ? gameScore : null,
      ramGB: Number(navigator.deviceMemory)||0
    })}));
  }
  return gamesPanel;
}
