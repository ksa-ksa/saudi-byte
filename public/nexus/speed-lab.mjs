import {measureWithCloudflare} from './cloudflare-engine.mjs';
// SAUDI VIA — Performance Lab (مختبر الأداء)
// Real internet speed measurement against Cloudflare's public speed endpoints.
// Replaces the old local-only lab tools inside the performance page.
// No innerHTML anywhere (Trusted Types safe): the UI is built with DOM APIs only.

const CF = 'https://speed.cloudflare.com';
const HISTORY_KEY = 'sb-speed-history-v1';

/* ================= measurement engine (environment-agnostic) ================= */

export async function fetchTrace(fetchFn = fetch) {
  try {
    const res = await fetchFn(CF + '/cdn-cgi/trace', { cache: 'no-store' });
    const text = await res.text();
    const data = {};
    for (const line of text.split('\n')) {
      const i = line.indexOf('=');
      if (i > 0) data[line.slice(0, i)] = line.slice(i + 1).trim();
    }
    return { colo: data.colo || '', loc: data.loc || '', ip: data.ip || '', http: data.http || '', tls: data.tls || '' };
  } catch { return { colo: '', loc: '', ip: '', http: '', tls: '' }; }
}

export async function measureLatency(fetchFn = fetch, signal, samples = 12) {
  const times = [];
  for (let i = 0; i < samples; i++) {
    if (signal?.aborted) throw new DOMException('aborted', 'AbortError');
    const start = performance.now();
    const res = await fetchFn(CF + '/__down?bytes=0', { cache: 'no-store', signal });
    await res.arrayBuffer();
    times.push(performance.now() - start);
  }
  const sorted = [...times].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  let jitter = 0;
  for (let i = 1; i < times.length; i++) jitter += Math.abs(times[i] - times[i - 1]);
  jitter = times.length > 1 ? jitter / (times.length - 1) : 0;
  return { ping: Math.round(median), jitter: Math.round(jitter * 10) / 10, samples: times };
}

async function timedDownload(fetchFn, bytes, signal, onChunk) {
  const start = performance.now();
  const res = await fetchFn(CF + '/__down?bytes=' + bytes, { cache: 'no-store', signal });
  if (!res.ok) throw new Error('down ' + res.status);
  let received = 0;
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      received += value.byteLength;
      if (onChunk) onChunk(received, performance.now() - start);
    }
  } else {
    const buf = await res.arrayBuffer();
    received = buf.byteLength;
  }
  const seconds = (performance.now() - start) / 1000;
  return { bytes: received, seconds };
}

export async function measureDownload(fetchFn = fetch, onProgress, signal, maxRounds = 6) {
  const sizes = [100_000, 1_000_000, 5_000_000, 10_000_000, 25_000_000, 25_000_000];
  let totalBytes = 0, totalSeconds = 0, countedBytes = 0, countedSeconds = 0, lastSpeed = 0;
  for (let r = 0; r < Math.min(maxRounds, sizes.length); r++) {
    if (signal?.aborted) throw new DOMException('aborted', 'AbortError');
    const round = await timedDownload(fetchFn, sizes[r], signal, (recv, ms) => {
      if (onProgress && ms > 150) onProgress((recv * 8) / (ms / 1000) / 1e6);
    });
    totalBytes += round.bytes; totalSeconds += round.seconds;
    if (r > 0) { countedBytes += round.bytes; countedSeconds += round.seconds; }
    lastSpeed = (round.bytes * 8) / round.seconds / 1e6;
    if (onProgress) onProgress(lastSpeed);
    if (totalSeconds >= 9 && r >= 2) break;
  }
  const bytes = countedBytes || totalBytes, seconds = countedSeconds || totalSeconds;
  return Math.round(((bytes * 8) / seconds / 1e6) * 10) / 10;
}

export async function measureUpload(fetchFn = fetch, onProgress, signal, maxRounds = 5) {
  const sizes = [50_000, 200_000, 1_000_000, 3_000_000, 5_000_000];
  let totalBytes = 0, totalSeconds = 0, countedBytes = 0, countedSeconds = 0;
  for (let r = 0; r < Math.min(maxRounds, sizes.length); r++) {
    if (signal?.aborted) throw new DOMException('aborted', 'AbortError');
    const payload = new Uint8Array(sizes[r]);
    for (let i = 0; i < payload.length; i += 4096) payload[i] = (i / 4096) % 251;
    const start = performance.now();
    const res = await fetchFn(CF + '/__up', { method: 'POST', body: payload, cache: 'no-store', signal });
    if (!res.ok) throw new Error('up ' + res.status);
    await res.arrayBuffer().catch(() => {});
    const seconds = (performance.now() - start) / 1000;
    totalBytes += sizes[r]; totalSeconds += seconds;
    if (r > 0) { countedBytes += sizes[r]; countedSeconds += seconds; }
    if (onProgress) onProgress((sizes[r] * 8) / seconds / 1e6);
    if (totalSeconds >= 8 && r >= 2) break;
  }
  const bytes = countedBytes || totalBytes, seconds = countedSeconds || totalSeconds;
  return Math.round(((bytes * 8) / seconds / 1e6) * 10) / 10;
}

/* ================= scoring ================= */

const RANKS = [
  { min: 300, ar: 'أسطوري', en: 'Legendary', verdictAr: 'أداء استثنائي يليق بك', verdictEn: 'Exceptional performance' },
  { min: 150, ar: 'ملكي', en: 'Royal', verdictAr: 'سرعة تليق بالملوك', verdictEn: 'Fit for royalty' },
  { min: 75, ar: 'ذهبي', en: 'Gold', verdictAr: 'اتصال ذهبي ثابت', verdictEn: 'Solid gold connection' },
  { min: 40, ar: 'فضي', en: 'Silver', verdictAr: 'أداء فضي محترم', verdictEn: 'Respectable silver' },
  { min: 15, ar: 'برونزي', en: 'Bronze', verdictAr: 'بداية برونزية طيبة', verdictEn: 'A decent bronze start' },
  { min: 0, ar: 'صاعد', en: 'Rising', verdictAr: 'نجم صاعد، عطّه فرصة ثانية', verdictEn: 'A rising star' },
];

export function rankFor(down) {
  const idx = RANKS.findIndex(r => down >= r.min);
  const rank = RANKS[idx === -1 ? RANKS.length - 1 : idx];
  const next = idx > 0 ? RANKS[idx - 1] : null;
  const progress = next ? Math.min(100, Math.round((down / next.min) * 100)) : 100;
  return { rank, next, progress };
}

export function pointsFor(result) {
  return Math.round(result.down) + Math.round(result.up * 2) + Math.max(0, 150 - result.ping);
}

export function percentileFor(down) {
  return Math.max(1, Math.min(99, Math.round(100 * (1 - Math.exp(-down / 120)))));
}

const COLO_CITIES = { RUH: ['الرياض', 'Riyadh'], JED: ['جدة', 'Jeddah'], DMM: ['الخبر', 'Khobar'] };
const CITY_NAMES = { RUH: ['الرياض', 'Riyadh'], JED: ['جدة', 'Jeddah'], DMM: ['الخبر', 'Khobar'], MRS: ['مرسيليا', 'Marseille'], FRA: ['فرانكفورت', 'Frankfurt'], CDG: ['باريس', 'Paris'], LHR: ['لندن', 'London'], DXB: ['دبي', 'Dubai'], BAH: ['البحرين', 'Bahrain'], DOH: ['الدوحة', 'Doha'], KWI: ['الكويت', 'Kuwait City'], MCT: ['مسقط', 'Muscat'], AMS: ['أمستردام', 'Amsterdam'], SIN: ['سنغافورة', 'Singapore'], BOM: ['مومباي', 'Mumbai'] };
const COLO_COUNTRY = { RUH: ['السعودية', 'Saudi Arabia'], JED: ['السعودية', 'Saudi Arabia'], DMM: ['السعودية', 'Saudi Arabia'], MRS: ['فرنسا', 'France'], FRA: ['ألمانيا', 'Germany'], CDG: ['فرنسا', 'France'], LHR: ['بريطانيا', 'United Kingdom'], DXB: ['الإمارات', 'UAE'], BAH: ['البحرين', 'Bahrain'], DOH: ['قطر', 'Qatar'], KWI: ['الكويت', 'Kuwait'], MCT: ['عُمان', 'Oman'], AMS: ['هولندا', 'Netherlands'], SIN: ['سنغافورة', 'Singapore'], BOM: ['الهند', 'India'] };
Object.assign(CITY_NAMES, { IAD: ['واشنطن', 'Washington'], JFK: ['نيويورك', 'New York'], EWR: ['نيويورك', 'New York'], ORD: ['شيكاغو', 'Chicago'], DFW: ['دالاس', 'Dallas'], ATL: ['أتلانتا', 'Atlanta'], MIA: ['ميامي', 'Miami'], LAX: ['لوس أنجلوس', 'Los Angeles'], SFO: ['سان فرانسيسكو', 'San Francisco'], SEA: ['سياتل', 'Seattle'], GRU: ['ساو باولو', 'São Paulo'], SYD: ['سيدني', 'Sydney'], NRT: ['طوكيو', 'Tokyo'], ICN: ['سيول', 'Seoul'], HKG: ['هونغ كونغ', 'Hong Kong'], DEL: ['دلهي', 'Delhi'], IST: ['إسطنبول', 'Istanbul'], CAI: ['القاهرة', 'Cairo'], AMM: ['عمّان', 'Amman'], JNB: ['جوهانسبرغ', 'Johannesburg'], MAD: ['مدريد', 'Madrid'] });
Object.assign(COLO_COUNTRY, { IAD: ['أمريكا', 'USA'], JFK: ['أمريكا', 'USA'], EWR: ['أمريكا', 'USA'], ORD: ['أمريكا', 'USA'], DFW: ['أمريكا', 'USA'], ATL: ['أمريكا', 'USA'], MIA: ['أمريكا', 'USA'], LAX: ['أمريكا', 'USA'], SFO: ['أمريكا', 'USA'], SEA: ['أمريكا', 'USA'], GRU: ['البرازيل', 'Brazil'], SYD: ['أستراليا', 'Australia'], NRT: ['اليابان', 'Japan'], ICN: ['كوريا', 'South Korea'], HKG: ['هونغ كونغ', 'Hong Kong'], DEL: ['الهند', 'India'], IST: ['تركيا', 'Türkiye'], CAI: ['مصر', 'Egypt'], AMM: ['الأردن', 'Jordan'], JNB: ['جنوب أفريقيا', 'South Africa'], MAD: ['إسبانيا', 'Spain'] });
// Approximate marker positions (percent) on the lab's world-map artwork, per Cloudflare PoP.
const WORLD_POS = { RUH: [59, 40], JED: [57.5, 42.5], DMM: [61, 40.5], DXB: [61.5, 41.5], BAH: [60.8, 40.8], DOH: [60.5, 41.2], KWI: [59.8, 39.5], MCT: [62.5, 42.5], AMM: [57, 38], CAI: [55.5, 39.5], IST: [55, 33], MRS: [51.5, 31.5], CDG: [50.8, 29.5], FRA: [52, 28.5], LHR: [50, 27.5], AMS: [51.3, 27.8], MAD: [49.5, 33.5], BOM: [67, 43], DEL: [67.5, 39], SIN: [76.5, 53], HKG: [79, 42], ICN: [82.5, 34], NRT: [85.5, 35], SYD: [88, 70], JNB: [56, 67], GRU: [36.5, 66], LAX: [16.5, 36], SFO: [15, 34], SEA: [15.5, 29], DFW: [22.5, 37], ORD: [25.5, 31], ATL: [26.5, 36.5], MIA: [27.5, 40], IAD: [28.5, 34], JFK: [29.5, 32.5], EWR: [29.5, 32.5] };

/* ================= history ================= */

function loadHistory() {
  try { const raw = localStorage.getItem(HISTORY_KEY); const arr = raw ? JSON.parse(raw) : []; return Array.isArray(arr) ? arr : []; }
  catch { return []; }
}
function saveHistory(list) {
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(-50))); } catch {}
}

/* ================= UI ================= */

const NS = 'http://www.w3.org/2000/svg';
function svgEl(tag, attrs = {}) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

// Simplified stylised outline of Saudi Arabia (decorative, matches the lab mockup).
const KSA_PATH = 'M31,59 L58,35 L76,19 L101,40 L112,24 L128,36 L150,50 L171,58 L182,74 L188,88 L193,97 L205,104 L210,117 L203,124 L230,127 L255,129 L298,148 L246,184 L219,195 L171,204 L138,223 L119,225 L113,223 L112,208 L90,178 L76,161 L64,127 L48,99 Z';

export function buildSpeedLab(host, { el, btn, t }) {
  host.classList.add('speed-lab');
  const F = (ar, en) => t(ar, en);

  /* ---------- servers / map panel ---------- */
  const mapPanel = el('article', '', 'sl-panel sl-map-panel');
  mapPanel.append(el('h3', F('شبكة الخوادم', 'Server network')));
  const mapBox = el('div', '', 'sl-map');
  const mapImg = el('img', '', 'sl-map-img');
  mapImg.src = '/nexus/speed-world-3d.webp';
  mapImg.alt = F('خريطة العالم ثلاثية الأبعاد', '3D world map');
  const countryPositions={SA:[59,42],AE:[62,42],BH:[61,40.8],QA:[60.5,41.2],KW:[59.8,39.5],OM:[63,43],YE:[59,47],JO:[57,38],EG:[55,41],IQ:[59,37],TR:[55,34],FR:[51,31],GB:[50,27.5],DE:[52.4,29],ES:[49.5,33.5],BG:[54.5,33],IT:[53,32],NL:[51.3,27.8],MA:[48.2,39],DZ:[51,40],IN:[67,43],PK:[65,40],JP:[85.5,35],KR:[82.5,34],SG:[76.5,53],AU:[86,66],ZA:[56,67],BR:[36.5,66],US:[22,35],CA:[20,26],MX:[22,43]};
  const marker=el('span','','sl-map-dot you-marker label-above');
  const markerName=el('span','','sl-map-dot-label');
  marker.append(el('span','','sl-map-dot-ring'),el('span','','sl-map-dot-core'),markerName);
  marker.hidden=true;
  const origin=el('p','','sl-origin sl-map-country-status');
  origin.setAttribute('aria-live','polite');
  mapBox.append(mapImg,marker);
  const serverStatus=el('p',F('نقطة الاختبار: تُكتشف عند القياس','Test server: detected during the test'),'sl-server-status');
  mapPanel.append(mapBox,origin,serverStatus);

  /* ---------- gauge panel ---------- */
  const gaugePanel = el('article', '', 'sl-panel sl-gauge-panel');
  const gaugeWrap = el('div', '', 'sl-gauge');
  const gaugeSvg = svgEl('svg', { viewBox: '0 0 260 260', class: 'sl-gauge-svg' });
  const defs = svgEl('defs');
  const grad = svgEl('linearGradient', { id: 'sl-grad', x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
  const stop1 = svgEl('stop', { offset: '0%', 'stop-color': '#ff4d6a' });
  const stop2 = svgEl('stop', { offset: '100%', 'stop-color': '#e6233c' });
  grad.append(stop1, stop2); defs.append(grad);
  const bezel = svgEl('linearGradient', { id: 'sl-bezel', x1: '0%', y1: '0%', x2: '100%', y2: '100%' });
  bezel.append(
    svgEl('stop', { offset: '0%', 'stop-color': '#ffb3c0' }),
    svgEl('stop', { offset: '35%', 'stop-color': '#8f1224' }),
    svgEl('stop', { offset: '62%', 'stop-color': '#2a050b' }),
    svgEl('stop', { offset: '100%', 'stop-color': '#ff5a70' }),
  );
  defs.append(bezel); gaugeSvg.append(defs);
  gaugeSvg.append(svgEl('circle', { cx: 130, cy: 130, r: 123, class: 'sl-gauge-bezel' }));
  gaugeSvg.append(svgEl('circle', { cx: 130, cy: 130, r: 112, class: 'sl-gauge-track' }));
  const gloss = svgEl('path', { d: 'M36,96 A100,100 0 0 1 224,96', class: 'sl-gauge-gloss' });
  gaugeSvg.append(gloss);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2, major = i % 6 === 0;
    const r1 = major ? 90 : 97, r2 = 104;
    gaugeSvg.append(svgEl('line', {
      x1: 130 + r1 * Math.cos(a), y1: 130 + r1 * Math.sin(a),
      x2: 130 + r2 * Math.cos(a), y2: 130 + r2 * Math.sin(a),
      class: major ? 'sl-tick major' : 'sl-tick',
    }));
  }
  const progressRing = svgEl('circle', { cx: 130, cy: 130, r: 112, class: 'sl-gauge-progress' });
  gaugeSvg.append(progressRing);
  const heart = svgEl('path', { d: 'M130 96c-6-14-30-16-30 2 0 12 16 20 30 32 14-12 30-20 30-32 0-18-24-16-30-2z', class: 'sl-heart' });
  gaugeSvg.append(heart);
  const pulseLine = svgEl('path', { d: 'M104 108h16l5-10 7 18 6-8h18', class: 'sl-pulse-line' });
  gaugeSvg.append(pulseLine);
  gaugeWrap.append(gaugeSvg);
  const gaugeCenter = el('div', '', 'sl-gauge-center');
  const bigNumber = el('b', '0', 'sl-big-number');
  const bigUnit = el('span', 'Mbps', 'sl-big-unit');
  const bigLabel = el('span', F('سرعة التنزيل الحالية', 'Current download speed'), 'sl-big-label');
  gaugeCenter.append(bigNumber, bigUnit, bigLabel);
  gaugeWrap.append(gaugeCenter);
  const CIRC = 2 * Math.PI * 112;
  progressRing.style.strokeDasharray = String(CIRC);
  progressRing.style.strokeDashoffset = String(CIRC);
  const setGauge = (mbps, cap = 600) => {
    const frac = Math.max(0, Math.min(1, mbps / cap));
    progressRing.style.strokeDashoffset = String(CIRC * (1 - frac));
  };

  const stageText = el('p', F('جاهز للقياس', 'Ready to measure'), 'sl-stage');
  const startBtn = btn(F('ابدأ القياس', 'Start test'), () => run(), 'cta sl-start');
  const stopBtn = btn(F('إيقاف', 'Stop'), () => controller?.abort(), 'sl-stop');
  stopBtn.disabled = true;
  const gaugeActions = el('div', '', 'sl-actions');
  gaugeActions.append(startBtn, stopBtn);
  gaugePanel.append(stageText, gaugeActions, el('small', F('قياس آمن وموثوق خلال ثوانٍ، عبر شبكة Cloudflare العالمية.', 'Safe, reliable measurement in seconds via the Cloudflare network.')));

  /* ---------- live network pulse + smart tip (fills the gauge panel's lower space) ---------- */
  const pulseStrip = el('div', '', 'sl-pulse-strip');
  const pulseHead = el('div', '', 'sl-pulse-head');
  const pulseValue = el('b', '—', 'sl-pulse-value');
  const pulseHeart = svgEl('svg', { viewBox: '0 0 260 190', class: 'sl-pulse-heart-svg', 'aria-hidden': 'true' });
  pulseHeart.append(svgEl('path', { d: 'M130 96c-6-14-30-16-30 2 0 12 16 20 30 32 14-12 30-20 30-32 0-18-24-16-30-2z', class: 'sl-heart-mini' }));
  pulseHead.append(pulseHeart, el('span', F('نبض شبكتك الآن', 'Your network pulse now'), 'sl-pulse-label'), pulseValue);
  const pulseSvg = svgEl('svg', { viewBox: '0 0 300 64', class: 'sl-pulse-svg', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  const pulseDefs = svgEl('defs');
  const pulseGrad = svgEl('linearGradient', { id: 'sl-pulse-grad', x1: '0%', y1: '0%', x2: '0%', y2: '100%' });
  pulseGrad.append(svgEl('stop', { offset: '0%', 'stop-color': 'rgba(230,35,60,.45)' }), svgEl('stop', { offset: '100%', 'stop-color': 'rgba(230,35,60,0)' }));
  pulseDefs.append(pulseGrad);
  const waveGrad = svgEl('linearGradient', { id: 'sl-wave-grad', x1: '0', y1: '0', x2: '300', y2: '0', gradientUnits: 'userSpaceOnUse' });
  waveGrad.append(svgEl('stop', { offset: '0%', 'stop-color': 'rgba(255,77,106,0)' }), svgEl('stop', { offset: '55%', 'stop-color': 'rgba(255,77,106,.55)' }), svgEl('stop', { offset: '100%', 'stop-color': '#ff8296' }));
  pulseDefs.append(waveGrad);
  pulseSvg.append(pulseDefs);
  for (let gx = 30; gx < 300; gx += 30) pulseSvg.append(svgEl('line', { x1: gx, y1: 0, x2: gx, y2: 64, class: 'sl-pulse-grid' }));
  for (let gy = 16; gy < 64; gy += 16) pulseSvg.append(svgEl('line', { x1: 0, y1: gy, x2: 300, y2: gy, class: 'sl-pulse-grid' }));
  const liveArea = svgEl('path', { class: 'sl-pulse-area', d: '' });
  const liveLine = svgEl('path', { class: 'sl-pulse-line-live', d: '' });
  const liveHalo = svgEl('circle', { r: 7, class: 'sl-pulse-halo', cx: -20, cy: -20 });
  const liveDot = svgEl('circle', { r: 3.4, class: 'sl-pulse-dot', cx: -20, cy: -20 });
  pulseSvg.append(liveArea, liveLine, liveHalo, liveDot);
  pulseStrip.append(pulseHead, pulseSvg);
  const TIP_POOL = [
    ['قِس وأنت على الكيبل إن أمكن؛ الواي فاي يضيف زمن استجابة ويهزّ النتيجة.', 'Measure over a cable when you can; Wi-Fi adds latency and jitter.'],
    ['أعد تشغيل الراوتر مرة بالأسبوع؛ يفرّغ ذاكرته ويستقر اتصالك.', 'Restart your router weekly; it clears its memory and steadies your connection.'],
    ['حط الراوتر بنص البيت وبمكان مرتفع ومكشوف، بعيد عن الجدران السميكة والمايكروويف.', 'Place the router centrally, high and uncovered, away from thick walls and microwaves.'],
    ['قناة 5GHz أسرع وأخف ازدحامًا من 2.4GHz، بس مداها أقصر؛ قرّب جهازك منها.', 'The 5GHz band is faster and less crowded than 2.4GHz, but shorter range; stay close.'],
    ['أغلق التحديثات والتحميلات الخلفية قبل اللعب التنافسي؛ تسرق البنق بدون ما تحس.', 'Close background updates and downloads before competitive gaming; they steal ping silently.'],
    ['لو بنقك عالٍ دائمًا، نقطة اتصالك يمكن تكون برا المملكة من توجيه مزوّدك؛ جرّب وقتًا آخر أو كلّم مزوّدك.', 'If your ping is always high, your PoP may be routed outside the Kingdom; try another time or ask your ISP.'],
  ];
  const tipWrap = el('p', '', 'sl-tip');
  const tipText = el('span', F(TIP_POOL[0][0], TIP_POOL[0][1]), 'sl-tip-text');
  tipWrap.append(el('span', F('نصيحة', 'Tip'), 'sl-tip-tag'), tipText);
  gaugePanel.append(pulseStrip, tipWrap);
  let tipList = TIP_POOL, tipIdx = 0;
  const showTip = (i) => {
    tipText.style.opacity = '0';
    setTimeout(() => {
      tipText.textContent = F(tipList[i][0], tipList[i][1]);
      tipText.style.opacity = '1';
    }, 280);
  };
  const tipTimer = setInterval(() => {
    if (!host.isConnected) { clearInterval(tipTimer); return; }
    if (document.hidden) return;
    tipIdx = (tipIdx + 1) % tipList.length;
    showTip(tipIdx);
  }, 8000);

  const pulseSamples = [];
  const drawPulse = () => {
    if (pulseSamples.length < 2) return;
    const step = 300 / (48 - 1);
    const yOf = v => 56 - (Math.min(v, 240) / 240) * 48;
    const pts = pulseSamples.map((v, i) => (i * step).toFixed(1) + ',' + yOf(v).toFixed(1));
    const line = 'M' + pts.join(' L');
    liveLine.setAttribute('d', line);
    const lastX = ((pulseSamples.length - 1) * step).toFixed(1);
    liveArea.setAttribute('d', line + ' L' + lastX + ',64 L0,64 Z');
    const lastY = yOf(pulseSamples[pulseSamples.length - 1]).toFixed(1);
    liveDot.setAttribute('cx', lastX);
    liveDot.setAttribute('cy', lastY);
    liveHalo.setAttribute('cx', lastX);
    liveHalo.setAttribute('cy', lastY);
  };
  const pulseTimer = setInterval(async () => {
    if (!host.isConnected) { clearInterval(pulseTimer); return; }
    if (!lastResult || controller || document.hidden || typeof fetch !== 'function') return;
    try {
      const start = performance.now();
      const res = await fetch(CF + '/__down?bytes=0', { cache: 'no-store' });
      await res.arrayBuffer();
      const ms = Math.round(performance.now() - start);
      pulseSamples.push(ms);
      if (pulseSamples.length > 48) pulseSamples.shift();
      pulseValue.textContent = ms + ' ms';
      drawPulse();
    } catch { /* a missed beat is fine */ }
  }, 2000);

  function updateTip(result) {
    const city = CITY_NAMES[result.colo];
    let ar, en;
    if (result.colo && !COLO_CITIES[result.colo]) {
      const name = city ? city[0] : result.colo, nameEn = city ? city[1] : result.colo;
      ar = 'نقطة اتصالك برا المملكة (' + name + ') من توجيه مزوّدك، وهذا يرفع البنق؛ الكيبل يقلّل الفرق.';
      en = 'Your point of presence is outside the Kingdom (' + nameEn + ') due to your ISP routing, which raises ping; a cable helps.';
    } else if (result.ping >= 100) {
      ar = 'زمن استجابتك عالٍ؛ جرّب الكيبل بدل الواي فاي وأعد تشغيل الراوتر قبل أي قياس مهم.';
      en = 'Your latency is high; try a cable instead of Wi-Fi and restart the router before an important test.';
    } else if (result.jitter >= 15) {
      ar = 'اتصالك يهتز؛ قرّب جهازك من الراوتر أو استخدم قناة 5GHz أخف ازدحامًا.';
      en = 'Your connection jitters; move closer to the router or use a less crowded 5GHz channel.';
    } else if (result.up > 0 && result.up < result.down / 4) {
      ar = 'رفعك أضعف بكثير من تنزيلك؛ إن كنت تبث أو ترفع ملفات كبيرة، راقب باقتك وخطك.';
      en = 'Your upload is far below your download; if you stream or upload big files, watch your plan.';
    } else if (result.down >= 150) {
      ar = 'اتصالك ممتاز للعب والبث والتحميل بنفس الوقت؛ حافظ عليه بقياس دوري هنا.';
      en = 'Your connection is excellent for gaming, streaming and downloads at once; re-check it here anytime.';
    } else {
      ar = 'أغلق التحميلات والتحديثات الخلفية أثناء اللعب؛ تفرق معك بالبنق أكثر مما تتوقع.';
      en = 'Close background downloads and updates while gaming; they affect ping more than you would expect.';
    }
    tipList = [[ar, en], ...TIP_POOL];
    tipIdx = 0;
    showTip(0);
  }

  /* ---------- flanking mini stat cards (beside the gauge, like the approved design) ---------- */
  const statDefs = {
    down: { ar: 'التنزيل', en: 'Download', unit: 'Mbps' },
    up: { ar: 'الرفع', en: 'Upload', unit: 'Mbps' },
    ping: { ar: 'زمن الاستجابة', en: 'Ping', unit: 'ms' },
    jitter: { ar: 'الاهتزاز', en: 'Jitter', unit: 'ms' },
  };
  const statValues = {};
  const miniCard = (key) => {
    const def = statDefs[key];
    const card = el('article', '', 'sl-mini');
    const value = el('b', '—');
    const unit = el('span', def.unit, 'sl-mini-unit');
    const valRow = el('div', '', 'sl-mini-value');
    valRow.append(value, unit);
    card.append(el('span', F(def.ar, def.en), 'sl-mini-name'), valRow);
    statValues[key] = value;
    return card;
  };
  const miniColA = el('div', '', 'sl-mini-col');
  miniColA.append(miniCard('down'), miniCard('ping'));
  const miniColB = el('div', '', 'sl-mini-col');
  miniColB.append(miniCard('up'), miniCard('jitter'));
  const gaugeRow = el('div', '', 'sl-gauge-row');
  gaugeRow.append(miniColA, gaugeWrap, miniColB);
  gaugePanel.prepend(gaugeRow);

  /* ---------- rank panel ---------- */
  const rankPanel = el('article', '', 'sl-panel sl-rank-panel');
  rankPanel.append(el('h3', F('رتبة اتصالك', 'Your connection rank')));
  const badge = el('div', '', 'sl-badge');
  const badgeIn = el('div', '', 'sl-badge-in');
  const badgeImg = el('img', '', 'sl-badge-img');
  badgeImg.src = '/assets/saudi-via/sv-crown.svg';
  badgeImg.alt = 'SAUDI VIA';
  badgeIn.append(badgeImg);
  badge.append(badgeIn);
  const rankName = el('b', '—', 'sl-rank-name');
  const rankVerdict = el('p', F('قِس سرعتك واكتشف رتبتك بين مستخدمي المملكة', 'Measure to discover your rank'), 'sl-rank-verdict');
  const progressWrap = el('div', '', 'sl-progress');
  const progressBar = el('div', '', 'sl-progress-bar');
  progressWrap.append(progressBar);
  const progressLabel = el('small', '', 'sl-progress-label');
  const percentileLine = el('p', '', 'sl-percentile');
  const pointsLine = el('p', '', 'sl-points');
  const historyLine = el('p', '', 'sl-history-line');
  rankPanel.append(badge, rankName, rankVerdict, progressWrap, progressLabel, percentileLine, pointsLine, historyLine);
  const recentTitle = el('h4', F('آخر قياساتك', 'Your latest tests'), 'sl-recent-title');
  const recentList = el('div', '', 'sl-recent-list');
  rankPanel.append(recentTitle, recentList);

  /* ---------- result strip ---------- */
  const resultStrip = el('section', '', 'sl-result box');
  const resultTitle = el('div', '', 'sl-result-title');
  resultTitle.append(el('b', F('نتيجة القياس', 'Test result')), el('span', F('شارك نتيجتك وتباهى بسرعتك', 'Share your result')));
  const resultNums = el('div', '', 'sl-result-nums');
  const saveBtn = btn(F('حفظ كصورة', 'Save as image'), () => shareCard(true), 'sl-share-btn');
  const shareBtn = btn(F('مشاركة النتيجة', 'Share result'), () => shareCard(false), 'cta sl-share-btn');
  shareBtn.disabled = saveBtn.disabled = true;
  const resultActions = el('div', '', 'sl-actions');
  resultActions.append(saveBtn, shareBtn);
  resultStrip.append(resultTitle, resultNums, resultActions);

  /* ---------- connection details (real values from the trace, filled after a run) ---------- */
  const detailsPanel = el('div', '', 'sl-details');
  detailsPanel.append(el('h4', F('تفاصيل الاتصال', 'Connection details'), 'sl-details-title'));
  const detailRows = el('div', '', 'sl-detail-rows');
  const detailValue = (labelAr, labelEn, initial, ltr = false) => {
    const row = el('div', '', 'sl-detail-row');
    const value = el('b', initial, ltr ? 'sl-detail-value ltr' : 'sl-detail-value');
    row.append(el('span', F(labelAr, labelEn), 'sl-detail-label'), value);
    detailRows.append(row);
    return value;
  };
  const detailProto = detailValue('الاتصال عبر', 'Connection via', '—');
  const detailServer = detailValue('موقع نقطة Cloudflare', 'Cloudflare edge location', '—');
  const detailVisitor = detailValue('موقع الاتصال التقريبي', 'Approximate connection location', '—');
  detailValue('عقد الشبكة', 'Network nodes', F('الرياض • الخبر • جدة', 'Riyadh • Khobar • Jeddah'));
  const detailNetwork = detailValue('شبكتك', 'Your network', F('تظهر عند الربط الفعلي بالخادم', 'Shown once connected to the server'));
  const detailIp = detailValue('عنوان IP', 'IP address', '—', true);
  detailsPanel.append(detailRows);
  mapPanel.append(detailsPanel);

  /* ---------- layout ---------- */
  const grid = el('div', '', 'sl-grid');
  grid.append(mapPanel, gaugePanel, rankPanel);
  host.append(grid, resultStrip);

  /* ---------- state + run ---------- */
  let controller = null;
  let lastResult = null;

  function refreshHistoryPanels() {
    const history = loadHistory();
    const totalPoints = history.reduce((sum, r) => sum + pointsFor(r), 0);
    const now = new Date();
    const monthCount = history.filter(r => { const d = new Date(r.ts); return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear(); }).length;
    const yearCount = history.filter(r => new Date(r.ts).getFullYear() === now.getFullYear()).length;
    const best = history.reduce((m, r) => Math.max(m, r.down), 0);
    pointsLine.textContent = history.length
      ? F('نقاط الأداء', 'Performance points') + ': ' + totalPoints.toLocaleString('en-US') + ' • ' + (totalPoints >= 5000 ? F('مستوى متقدم', 'Advanced level') : totalPoints >= 1500 ? F('مستوى نشط', 'Active level') : F('مستوى صاعد', 'Rising level'))
      : '';
    historyLine.textContent = history.length
      ? F('قياساتك', 'Your tests') + ': ' + F('شهريًا', 'Monthly') + ' ' + monthCount + ' • ' + F('سنويًا', 'Yearly') + ' ' + yearCount + (best ? ' • ' + F('الأفضل', 'Best') + ' ' + best + ' Mbps' : '')
      : F('لا قياسات محفوظة بعد على هذا الجهاز.', 'No saved tests on this device yet.');
    recentList.replaceChildren();
    const latest = [...history].slice(-4).reverse();
    if (!latest.length) recentList.append(el('p', F('لا قياسات بعد — ابدأ أول قياس لك.', 'No tests yet — run your first one.'), 'sl-recent-empty'));
    for (const r of latest) {
      const row = el('div', '', 'sl-recent-row');
      const d = new Date(r.ts);
      const when = d.toLocaleDateString('en-GB') + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      row.append(el('span', when, 'sl-recent-when'), el('b', r.down + ' ↓ · ' + r.up + ' ↑', 'sl-recent-vals'));
      recentList.append(row);
    }
  }
  refreshHistoryPanels();

  function showResult(result) {
    lastResult = result;
    statValues.down.textContent = String(result.down);
    statValues.up.textContent = String(result.up);
    statValues.ping.textContent = String(result.ping);
    statValues.jitter.textContent = String(result.jitter);
    bigNumber.textContent = String(result.down);
    setGauge(result.down);
    const { rank, next, progress } = rankFor(result.down);
    rankName.textContent = F(rank.ar, rank.en);
    rankVerdict.textContent = F(rank.verdictAr, rank.verdictEn);
    progressBar.style.width = progress + '%';
    progressLabel.textContent = next
      ? F('إلى الرتبة التالية', 'To next rank') + ' (' + F(next.ar, next.en) + ') • ' + progress + '%'
      : F('أعلى رتبة ممكنة', 'Top rank reached');
    percentileLine.textContent = F('سرعتك أسرع من ', 'Faster than ') + percentileFor(result.down) + F('% من المستخدمين في المملكة (تقدير تقريبي)', '% of users in the Kingdom (estimate)');
    resultNums.replaceChildren();
    for (const [label, val] of [[F('التنزيل', 'Download'), result.down + ' Mbps'], [F('الرفع', 'Upload'), result.up + ' Mbps'], [F('الاستجابة', 'Ping'), result.ping + ' ms'], [F('الاهتزاز', 'Jitter'), result.jitter + ' ms'], [F('الرتبة', 'Rank'), F(rank.ar, rank.en)]]) {
      const cell = el('div', '', 'sl-result-cell');
      cell.append(el('span', label), el('b', val));
      resultNums.append(cell);
    }
    shareBtn.disabled = saveBtn.disabled = false;
    refreshHistoryPanels();
    updateTip(result);
  }

  async function run() {
    if (controller) return;
    controller = new AbortController();
    const signal = controller.signal;
    startBtn.disabled = true; stopBtn.disabled = false;
    shareBtn.disabled = saveBtn.disabled = true;
    statValues.down.textContent = statValues.up.textContent = statValues.ping.textContent = statValues.jitter.textContent = '…';
    try {
      stageText.textContent = F('جارٍ فحص زمن الاستجابة…', 'Measuring latency…');
      marker.hidden=true;
      origin.textContent='';
      detailVisitor.textContent='—';
      const tracePromise = fetchTrace((url, options) => fetch(url, {...options, signal: AbortSignal.any([signal, AbortSignal.timeout(2200)])})).then(trace => {
        if (signal.aborted || !mapBox.isConnected) return trace;
        const visitorCode=/^[A-Z]{2}$/.test(trace.loc)&&!['XX','T1'].includes(trace.loc)?trace.loc:'';
        let visitor=F('الموقع غير متاح','Location unavailable');
        if(visitorCode)try{visitor=new Intl.DisplayNames([F('ar-SA','en')],{type:'region'}).of(visitorCode)||visitorCode}catch{visitor=visitorCode}
        if(visitorCode==='SA') visitor=F('السعودية','Saudi Arabia');
        const point=countryPositions[visitorCode];
        if(point){
          marker.style.left=point[0]+'%';
          marker.style.top=point[1]+'%';
          markerName.textContent=visitor;
          marker.hidden=false;
        }else origin.textContent=visitor;
        detailVisitor.textContent=visitor;
        return trace;
      });
      const {ping,jitter,down,up}=await measureWithCloudflare(signal,(stage,value)=>{
        if(stage==='latency'){
          statValues.ping.textContent=String(Math.round(value));
        }else if(stage==='download'||stage==='upload'){
          stageText.textContent=stage==='download'?F('جارٍ قياس التنزيل…','Measuring download…'):F('جارٍ قياس الرفع…','Measuring upload…');
          statValues[stage==='download'?'down':'up'].textContent=String(value);
          if(stage==='download'){bigNumber.textContent=String(value);setGauge(value);}
        }
      });
      statValues.ping.textContent=String(ping);
      statValues.jitter.textContent=jitter===null?'—':String(jitter);
      statValues.down.textContent=String(down);
      statValues.up.textContent=String(up);
      bigNumber.textContent=String(down);
      setGauge(down);
      const trace = await tracePromise;
      const city = CITY_NAMES[trace.colo];
      serverStatus.textContent=F('نقطة الاختبار','Test server')+': '+(trace.colo||'—')+(city?' · '+F(city[0],city[1]):'');
      const country = COLO_COUNTRY[trace.colo];
      detailProto.textContent = trace.ip ? (trace.ip.includes(':') ? 'IPv6' : 'IPv4') : '—';
      detailServer.textContent = city ? F(city[0], city[1]) + ' • ' + (country ? F(country[0], country[1]) : '') : (trace.colo || '—');
      detailNetwork.textContent = 'Cloudflare • ' + (city ? F(city[0], city[1]) : trace.colo || '—') + (trace.http ? ' • ' + String(trace.http).toUpperCase() : '') + (trace.tls ? ' • ' + String(trace.tls).toUpperCase() : '');
      detailIp.textContent = trace.ip || '—';
      const result = { ts: Date.now(), down, up, ping, jitter, colo: trace.colo };
      const history = loadHistory(); history.push(result); saveHistory(history);
      showResult(result);
      stageText.textContent = F('اكتمل القياس', 'Done');
    } catch (err) {
      stageText.textContent = signal.aborted
        ? F('توقف القياس', 'Stopped')
        : F('تعذّر إكمال القياس. تحقق من اتصالك وحاول مجددًا.', 'Could not complete the test. Check your connection and retry.');
      if (!signal.aborted) console.warn('speed lab:', err);
    } finally {
      controller = null;
      startBtn.disabled = false; stopBtn.disabled = true;
      startBtn.textContent = F('إعادة القياس', 'Test again');
    }
  }

  /* ---------- share card ---------- */
  async function shareCard(saveOnly) {
    if (!lastResult) return;
    const r = lastResult;
    const { rank } = rankFor(r.down);
    const canvas = document.createElement('canvas');
    canvas.width = 1200; canvas.height = 630;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#0a0a0f'; ctx.fillRect(0, 0, 1200, 630);
    const glow = ctx.createRadialGradient(600, 300, 50, 600, 300, 620);
    glow.addColorStop(0, 'rgba(230,35,60,.35)'); glow.addColorStop(1, 'rgba(230,35,60,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, 1200, 630);
    ctx.strokeStyle = 'rgba(230,35,60,.6)'; ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, 1164, 594);
    const img = new Image();
    await new Promise(resolve => { img.onload = resolve; img.onerror = resolve; img.src = '/assets/saudi-via/sv-crown.svg'; });
    if (img.width) ctx.drawImage(img, 500, 36, 200, 120);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.font = '700 44px Cairo, sans-serif';
    ctx.fillText(F('مختبر الأداء — سعودي فيا', 'SAUDI VIA Performance Lab'), 600, 210);
    ctx.font = '800 150px Cairo, sans-serif';
    ctx.fillStyle = '#ff3355';
    ctx.fillText(String(r.down), 600, 380);
    ctx.font = '600 34px Cairo, sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText('Mbps ' + F('تنزيل', 'Download'), 600, 430);
    ctx.font = '500 30px Cairo, sans-serif'; ctx.fillStyle = '#cfd3dc';
    ctx.fillText(
      F('الرفع', 'Upload') + ' ' + r.up + ' Mbps • ' + F('الاستجابة', 'Ping') + ' ' + r.ping + ' ms • ' + F('الاهتزاز', 'Jitter') + ' ' + r.jitter + ' ms',
      600, 490);
    ctx.font = '700 36px Cairo, sans-serif'; ctx.fillStyle = '#ffb3c0';
    ctx.fillText(F('الرتبة', 'Rank') + ': ' + F(rank.ar, rank.en), 600, 552);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) return;
    const file = new File([blob], 'saudi-via-speed.png', { type: 'image/png' });
    if (!saveOnly && navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: 'SAUDI VIA' }); return; } catch { /* fall through to download */ }
    }
    const url = URL.createObjectURL(blob);
    const a = el('a'); a.href = url; a.download = 'saudi-via-speed.png';
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
}
