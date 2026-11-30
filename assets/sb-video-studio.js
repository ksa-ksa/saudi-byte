(() => {
  const byId = id => document.getElementById(id);
  const studio = byId('sb-video-studio');
  const launch = byId('create-video');
  const form = byId('sb-video-form');
  const description = byId('sb-video-text');
  const style = byId('sb-video-style');
  const imageInput = byId('sb-video-image');
  const canvas = byId('sb-video-canvas');
  const video = byId('sb-video-preview');
  const progress = byId('sb-video-progress');
  const message = byId('sb-video-status');
  const download = byId('sb-video-download');
  const generate = byId('sb-video-generate');
  const cancel = byId('sb-video-cancel');
  const duration = 30;
  const ctx = canvas.getContext('2d');
  const palettes = {
    cinema: ['#110c1a', '#873447', '#ff987d', '#160b19'],
    neon: ['#090d25', '#4d26aa', '#55e2ff', '#231142'],
    dune: ['#25152b', '#9c472d', '#ffd28b', '#2c152a'],
  };
  let job = null;
  let resultUrl = '';
  const arabic = () => document.documentElement.lang === 'ar';
  const phrase = (ar, en) => arabic() ? ar : en;

  function localize() {
    studio.dir = arabic() ? 'rtl' : 'ltr';
    for (const el of studio.querySelectorAll('[data-video-ar]')) el.textContent = arabic() ? el.dataset.videoAr : el.dataset.videoEn;
    description.placeholder = phrase('مثال: رحلة بين جبال عسير وقت الغروب', 'Example: A journey through the Asir mountains at sunset');
    progress.setAttribute('aria-label', phrase('تقدم توليد الفيديو', 'Video generation progress'));
    video.setAttribute('aria-label', phrase('معاينة الفيديو', 'Video preview'));
  }

  function textLines(text, maxWidth) {
    const lines = [];
    let line = '';
    for (const word of text.split(/\s+/u)) {
      if (line && ctx.measureText(line + ' ' + word).width > maxWidth) {
        lines.push(line);
        line = '';
      }
      if (ctx.measureText(word).width > maxWidth) {
        for (const char of word) {
          if (ctx.measureText(line + char).width > maxWidth) {
            lines.push(line);
            line = '';
          }
          line += char;
        }
      } else {
        line += (line ? ' ' : '') + word;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function draw(seconds, text, palette, photo) {
    const {width: w, height: h} = canvas;
    const [base, mid, accent, shade] = palette;
    const time = seconds / duration;
    const wash = ctx.createLinearGradient(0, 0, w, h);
    wash.addColorStop(0, base);
    wash.addColorStop(.56, mid);
    wash.addColorStop(1, shade);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, w, h);
    if (photo) {
      const scale = Math.max(w / photo.naturalWidth, h / photo.naturalHeight) * (1.05 + .12 * time);
      const dw = photo.naturalWidth * scale, dh = photo.naturalHeight * scale;
      ctx.drawImage(photo, (w - dw) / 2 + (time - .5) * 28, (h - dh) / 2, dw, dh);
      const veil = ctx.createLinearGradient(0, 0, 0, h);
      veil.addColorStop(0, '#12081922');
      veil.addColorStop(1, '#100819df');
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, w, h);
    } else {
      const x = w * (.5 + .22 * Math.sin(seconds / 7)), y = h * (.35 + .15 * Math.cos(seconds / 5));
      const glow = ctx.createRadialGradient(x, y, 10, x, y, 385);
      glow.addColorStop(0, accent + '85');
      glow.addColorStop(1, accent + '00');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(seconds / 19);
      for (let i = 0; i < 6; i++) {
        ctx.strokeStyle = accent + (i % 2 ? '37' : '65');
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 78 + 51 * i, 36 + 28 * i, i * .31, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      for (let i = 0; i < 36; i++) {
        const px = (i * 137 + seconds * (6 + i % 7)) % w;
        const py = (i * 59 + Math.sin(seconds / 3 + i) * 18 + h) % h;
        ctx.fillStyle = accent + (i % 3 ? '59' : 'ba');
        ctx.fillRect(px, py, 2, 2);
      }
    }
    if (!text) return;
    const rtl = /^\s*[\p{Script=Arabic}]/u.test(text);
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '700 46px system-ui, sans-serif';
    let lines = textLines(text, w - 176);
    if (lines.length > 5) {
      ctx.font = '700 35px system-ui, sans-serif';
      lines = textLines(text, w - 176);
    }
    const lineHeight = lines.length > 5 ? 40 : 51;
    const textY = h * .54 - (lines.length - 1) * lineHeight / 2;
    ctx.save();
    ctx.globalAlpha = Math.min(1, .35 + seconds / 1.5, .35 + (duration - seconds) / 1.5);
    ctx.shadowColor = '#100911';
    ctx.shadowBlur = 18;
    ctx.fillStyle = '#fff7f4';
    for (const [index, line] of lines.entries()) ctx.fillText(line, w / 2, textY + index * lineHeight, w - 176);
    ctx.restore();
    ctx.fillStyle = accent;
    ctx.fillRect(w * .42, textY + lines.length * lineHeight, w * .16, 3);
  }

  async function selectedImage() {
    const file = imageInput.files[0];
    if (!file) return null;
    if (file.size > 10 * 1024 ** 2 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw Error('image');
    const source = URL.createObjectURL(file);
    const image = new Image();
    try {
      image.src = source;
      await image.decode();
      if (image.naturalWidth * image.naturalHeight > 36_000_000) throw Error('image');
      return image;
    } catch {
      throw Error('image');
    } finally {
      URL.revokeObjectURL(source);
    }
  }

  function clearResult() {
    video.pause();
    video.removeAttribute('src');
    video.load();
    video.hidden = download.hidden = true;
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = '';
    canvas.hidden = false;
  }

  function setBusy(busy) {
    for (const control of [description, style, imageInput, generate]) control.disabled = busy;
    cancel.hidden = progress.hidden = !busy;
  }

  function record(current, text, palette, photo) {
    return new Promise((resolve, reject) => {
      let stream, recorder;
      const mime = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
        .find(type => MediaRecorder.isTypeSupported(type));
      try {
        draw(0, text, palette, photo);
        stream = canvas.captureStream(30);
        recorder = new MediaRecorder(stream, { ...(mime && {mimeType: mime}), videoBitsPerSecond: 3_000_000 });
      } catch (error) {
        stream?.getTracks().forEach(track => track.stop());
        reject(error);
        return;
      }

      let frame = 0;
      let settled = false;
      const parts = [];
      function finish(error) {
        if (settled) return;
        settled = true;
        cancelAnimationFrame(frame);
        current.stop = null;
        if (recorder.state !== 'inactive') recorder.stop();
        stream.getTracks().forEach(track => track.stop());
        if (error) reject(error);
        else if (parts.length) resolve(new Blob(parts, {type: recorder.mimeType}));
        else reject(Error('recording'));
      }
      current.stop = () => finish(Error('cancelled'));
      recorder.ondataavailable = event => { if (event.data.size) parts.push(event.data); };
      recorder.onerror = () => finish(Error('recording'));
      recorder.onstop = () => finish();
      try {
        recorder.start();
      } catch (error) {
        finish(error);
        return;
      }
      const start = performance.now();
      function animate(now) {
        try {
          const elapsed = Math.min(duration, Math.max(0, (now - start) / 1000));
          draw(elapsed, text, palette, photo);
          progress.value = elapsed;
          if (elapsed >= duration) recorder.stop();
          else frame = requestAnimationFrame(animate);
        } catch (error) {
          finish(error);
        }
      }
      frame = requestAnimationFrame(animate);
    });
  }

  function stopJob() {
    if (!job) return;
    job.cancelled = true;
    job.stop?.();
  }

  launch.addEventListener('click', () => {
    localize();
    if (!description.value.trim()) description.value = byId('question').value.trim().slice(0, 240);
    message.textContent = '';
    if (!resultUrl && ctx) draw(0, description.value.trim(), palettes[style.value]);
    studio.showModal();
  });
  byId('sb-video-close').addEventListener('click', () => { stopJob(); studio.close(); });
  studio.addEventListener('close', stopJob);
  studio.addEventListener('cancel', stopJob);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopJob(); });
  cancel.addEventListener('click', stopJob);
  for (const control of [description, style]) control.addEventListener('input', () => {
    if (ctx && !job && !resultUrl) draw(0, description.value.trim(), palettes[style.value]);
  });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (job) return;
    const text = description.value.trim();
    if (!text) {
      message.textContent = phrase('اكتب وصفًا للفيديو.', 'Enter a video description.');
      description.focus();
      return;
    }
    if (!ctx || !canvas.captureStream || typeof MediaRecorder !== 'function' || typeof MediaRecorder.isTypeSupported !== 'function') {
      message.textContent = phrase('متصفحك لا يدعم تسجيل الفيديو هنا. جرّب متصفحًا أحدث.', 'This browser cannot record video here. Try a newer browser.');
      return;
    }

    const current = {cancelled: false, stop: null};
    job = current;
    clearResult();
    progress.value = 0;
    setBusy(true);
    message.textContent = phrase('جاري توليد الفيديو. خلك في هذه الصفحة لمدة ٣٠ ثانية.', 'Generating your video. Keep this page open for 30 seconds.');
    try {
      const photo = await selectedImage();
      if (current.cancelled) throw Error('cancelled');
      const blob = await record(current, text, palettes[style.value], photo);
      if (current.cancelled) throw Error('cancelled');
      resultUrl = URL.createObjectURL(blob);
      video.src = resultUrl;
      video.hidden = false;
      canvas.hidden = true;
      download.href = resultUrl;
      download.download = 'saudi-byte-video.' + (blob.type.startsWith('video/mp4') ? 'mp4' : 'webm');
      download.hidden = false;
      message.textContent = phrase('الفيديو جاهز للمعاينة والتنزيل.', 'Your video is ready to preview and download.');
    } catch (error) {
      message.textContent = error.message === 'cancelled'
        ? phrase('أُلغي توليد الفيديو.', 'Video generation cancelled.')
        : error.message === 'image'
          ? phrase('اختر صورة JPG أو PNG أو WebP صالحة بحجم لا يتجاوز ١٠ ميغابايت.', 'Choose a valid JPG, PNG, or WebP image up to 10 MB.')
          : phrase('تعذّر تسجيل الفيديو. حاول مرة أخرى.', 'Recording failed. Please try again.');
    } finally {
      job = null;
      setBusy(false);
    }
  });
  window.addEventListener('pagehide', () => { stopJob(); clearResult(); });
})();
