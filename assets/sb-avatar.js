(() => {
  const profiles = {
    lina: {eyes: [[145, 207], [224, 202]], mouth: [197, 280, 29], lip: '#a75e52'},
    george: {eyes: [[149, 198], [231, 197]], mouth: [189, 281, 28], lip: '#a36961'},
  };
  // Jaw, lip width, smile, eyelids, brow height, gaze, head pitch, tears.
  const poses = {
    idle:       [0, 0, 0, 0, 0, 0, 0, 0],
    thinking:   [0, 0, 0, -.12, .35, .8, -.35, 0],
    listening:  [0, 0, .12, .08, .15, 0, .2, 0],
    happy:      [.04, .18, .8, -.26, .2, .22, -.1, 0],
    joy:        [.28, .25, 1, -.4, .55, .14, -.5, 0],
    sad:        [0, -.15, -.65, -.36, -.1, 0, .85, 0],
    upset:      [.02, -.15, -.5, -.24, -.8, 0, .32, 0],
    crying:     [.14, -.17, -.85, -.55, -.1, 0, 1, 1],
    surprised:  [.35, -.4, 0, .55, 1, 0, -.45, 0],
  };
  const utterances = [
    ['crying', /^(?:please )?(?:cry\b|ابك[يِ]?(?:\s|$)|بكاء(?:\s|$))/iu],
    ['joy', /^(?:please )?(?:laugh\b|giggle\b|اضحك[ي]?(?:\s|$)|ضحك(?:\s|$))/iu],
    ['happy', /^(?:please )?(?:smile\b|ابتسم[ي]?(?:\s|$))/iu],
    ['sad', /^(?:act sad\b|look sad\b|حزين(?:ة)?[.!؟]?\s*$|مثّل(?:ي)? الحزن)/iu],
    ['upset', /^(?:act (?:angry|upset)\b|ازعل[ي]?(?:\s|$)|مثّل(?:ي)? الزعل)/iu],
    ['surprised', /^(?:act surprised\b|look surprised\b|استغرب[ي]?(?:\s|$)|مثّل(?:ي)? الاستغراب)/iu],
  ];
  const replyMoods = [
    ['happy', /^(?:congratulations\b|well done\b|مبروك|ألف مبروك|أحسنت)/iu],
    ['joy', /^(?:ha(?:ha| ha)|hehe|هههه)/iu],
    ['sad', /^(?:i.m sorry to hear|i.m sorry for your loss|آسف(?:ة)? لسماع|يحزنني سماع)/iu],
    ['surprised', /^(?:wow\b|oh wow\b|يا للمفاجأة|واو)/iu],
  ];
  let activity = 'idle', activePersona = 'lina', emotion = 'idle', emotionUntil = 0;
  let mouth = {open: 0, shape: 0}, nativeUntil = 0, nativeShape = 0;
  let requestedEmotion = 'idle';
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function classify(text, rules) {
    return rules.find(([, pattern]) => pattern.test(text.trim()))?.[0] || 'idle';
  }

  function express(next) {
    emotion = next;
    emotionUntil = performance.now() + 5500;
  }

  function setActivity(next, persona) {
    activePersona = persona;
    if (next !== activity) {
      activity = next;
      if (next !== 'speaking') mouth = {open: 0, shape: 0};
      if (next === 'thinking' || next === 'listening') emotionUntil = 0;
    }
  }

  window.sbAvatar = {
    setActivity,
    setPrompt(text) { requestedEmotion = classify(text, utterances); },
    setMouth(open, shape) { mouth = {open, shape}; },
    speechBoundary(word) {
      nativeUntil = performance.now() + Math.min(440, 100 + word.length * 30);
      nativeShape = /[ouوُ]/iu.test(word) ? -.65 : /[ieيِ]/iu.test(word) ? .6 : 0;
    },
  };

  window.addEventListener('sb-companion-reply', ({detail}) => {
    express(requestedEmotion === 'idle' ? classify(detail.text, replyMoods) : requestedEmotion);
    requestedEmotion = 'idle';
  });
  function fitCanvas(canvas, portrait, button) {
    const image = portrait.getBoundingClientRect(), box = button.getBoundingClientRect();
    const style = getComputedStyle(portrait);
    Object.assign(canvas.style, {
      left: (image.left - box.left - button.clientLeft) + 'px',
      top: (image.top - box.top - button.clientTop) + 'px',
      width: image.width + 'px',
      height: image.height + 'px',
      borderRadius: style.borderRadius,
      objectFit: style.objectFit,
      objectPosition: style.objectPosition,
    });
  }

  function drawEye(ctx, image, x, y, lid, brow, gaze) {
    // Preserve the iris and the original lighting while compressing the lid region.
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(x, y, 23, 13, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(image, x - 24, y - 13, 48, 29, x - 24, y - 13, 48, 29);
    const height = Math.max(1.5, 16 * (1 + lid));
    ctx.drawImage(image, x - 20, lid < -.7 ? y + 5 : y - 19, 40, 5, x - 20, y - 10, 40, 12);
    ctx.drawImage(image, x - 21, y - 8, 42, 16, x - 21 + gaze * 2, y - height / 2, 42, height);
    ctx.restore();

    const rise = Math.abs(brow);
    if (rise < .04) return;
    ctx.save();
    ctx.globalAlpha = Math.min(.82, rise);
    ctx.beginPath();
    ctx.ellipse(x, y - 21, 26, 12, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(image, x - 27, y - 34, 54, 23, x - 27, y - 34 - brow * 5, 54, 23);
    ctx.restore();
  }

  function drawMouth(ctx, profile, open, width, smile) {
    if (open < .035 && Math.abs(smile) < .07) return;
    const [x, y, radius] = profile.mouth;
    const w = radius * (1 + width * .24);
    const corner = y - 4 - smile * 6;
    const jaw = Math.max(1.6, 3 + open * 19);
    ctx.save();
    ctx.globalAlpha = Math.min(.98, .35 + open + Math.abs(smile) * .5);
    ctx.beginPath();
    ctx.moveTo(x - w, corner);
    ctx.bezierCurveTo(x - w * .58, y - 6, x + w * .58, y - 6, x + w, corner);
    ctx.bezierCurveTo(x + w * .63, y + jaw, x - w * .63, y + jaw, x - w, corner);
    ctx.closePath();
    ctx.fillStyle = '#3a1921';
    ctx.fill();
    ctx.strokeStyle = profile.lip;
    ctx.lineWidth = 2.6;
    ctx.stroke();
    if (jaw > 8 && width > -.35) {
      ctx.clip();
      ctx.fillStyle = '#e5cfc5';
      ctx.beginPath();
      ctx.ellipse(x, y - 3, w * .66, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTears(ctx, profile, strength, time) {
    if (strength < .02) return;
    ctx.save();
    ctx.strokeStyle = '#c3e4ff';
    ctx.lineWidth = 2.3;
    ctx.lineCap = 'round';
    for (const [index, [x, y]] of profile.eyes.entries()) {
      const travel = ((time / 1050 + index * .45) % 1);
      ctx.globalAlpha = strength * Math.sin(travel * Math.PI) * .8;
      ctx.beginPath();
      ctx.moveTo(x + (index ? 11 : -11), y + 8 + travel * 32);
      ctx.lineTo(x + (index ? 13 : -13), y + 12 + travel * 38);
      ctx.stroke();
    }
    ctx.restore();
  }

  async function makeFace(persona, profile) {
    const button = document.querySelector('.one-persona[data-persona="' + persona + '"]');
    const portrait = button?.querySelector('img');
    if (!portrait) return null;
    await portrait.decode();
    const canvas = document.createElement('canvas');
    canvas.width = portrait.naturalWidth;
    canvas.height = portrait.naturalHeight;
    canvas.className = 'avatar-face';
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(portrait, 0, 0);
    button.append(canvas);
    const resize = () => fitCanvas(canvas, portrait, button);
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(button);
    observer.observe(portrait);
    return {persona, profile, canvas, portrait, ctx, pose: [...poses.idle], nextBlink: performance.now() + 1600 + Math.random() * 3000};
  }

  function render(face, time) {
    const {canvas, portrait, persona, profile, ctx, pose} = face;
    const selected = persona === activePersona;
    const mode = selected ? activity : 'idle';
    const mood = selected && (time < emotionUntil || mode === 'speaking') ? emotion : 'idle';
    const expression = poses[mode === 'thinking' || mode === 'listening' ? mode : mood];
    const motion = !reducedMotion.matches;
    const speaking = selected && mode === 'speaking';
    const browserVoice = speaking && document.body.hasAttribute('data-native-speaking');
    const pulse = browserVoice && time < nativeUntil ? .24 + .19 * Math.sin(time / 28) : 0;
    const target = [...expression];
    if (speaking) {
      target[0] = Math.min(1, target[0] * .38 + (browserVoice ? pulse : mouth.open));
      target[1] += browserVoice ? nativeShape * pulse : mouth.shape;
    }
    if (motion && mode === 'listening') target[6] += Math.max(0, Math.sin(time / 310)) ** 5 * .6;
    if (motion && mood === 'joy') target[6] += Math.sin(time / 120) * .23;
    if (time > face.nextBlink + 185) face.nextBlink = time + 2500 + Math.random() * 3300;
    const blink = motion && time > face.nextBlink ? Math.sin((time - face.nextBlink) / 185 * Math.PI) ** 2 : 0;
    for (let i = 0; i < pose.length; i++) pose[i] += ((motion || i < 2 ? target[i] : 0) - pose[i]) * (i < 2 ? .45 : .17);
    const [open, width, smile, lid, brow, gaze, tilt, tears] = pose;
    canvas.dataset.expression = mood === 'idle' ? mode : mood;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    const breath = motion ? Math.sin(time / 780) * .0025 : 0;
    const scale = 1 + .012 * Math.abs(tilt) + Math.abs(breath);
    ctx.translate(canvas.width / 2, canvas.height / 2 + tilt * 3);
    ctx.rotate(tilt * .025);
    ctx.scale(scale, scale);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);
    ctx.drawImage(portrait, 0, 0);
    if (blink > .03 || Math.abs(lid) + Math.abs(brow) + Math.abs(gaze) > .06) {
      const look = motion && mode === 'thinking' ? gaze * Math.sin(time / 430) : gaze;
      for (const [x, y] of profile.eyes) drawEye(ctx, portrait, x, y, Math.max(-.98, lid - blink * 1.15), brow, look);
    }
    drawMouth(ctx, profile, open, width, smile);
    drawTears(ctx, profile, tears, time);
    ctx.restore();
  }

  void Promise.allSettled(Object.entries(profiles).map(([persona, profile]) => makeFace(persona, profile))).then(results => {
    const faces = results.flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : []);
    if (!faces.length) return;
    let previous = 0;
    function frame(time) {
      if (time - previous > 30) {
        previous = time;
        for (const face of faces) render(face, time);
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  });
})();
