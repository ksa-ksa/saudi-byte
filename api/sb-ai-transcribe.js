'use strict';
const meter=require('../lib/nexus-provider-meter.cjs');

const formats = {
  'audio/webm': 'webm',
  'audio/mp4': 'm4a',
  'audio/ogg': 'ogg',
  'audio/wav': 'wav',
  'audio/mpeg': 'mp3',
  'audio/flac': 'flac',
  'audio/x-m4a': 'm4a',
  'audio/x-wav': 'wav',
};
const limits = new Map();
const maxBytes = 1024 * 1024;

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const fail = (status, error) => res.status(status).json({error});
  if (req.method !== 'POST') return fail(405, 'method');
  if (req.headers.origin !== 'https://' + req.headers.host) return fail(403, 'origin');

  const {audio, mime, consent, context, language = 'en'} = req.body || {};
  if (consent !== true || !['ar','en','auto'].includes(language) || typeof audio !== 'string' || !Object.hasOwn(formats, mime)
      || audio.length > Math.ceil(maxBytes / 3) * 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(audio)) {
    return fail(400, 'invalid_audio');
  }
  const bytes = Buffer.from(audio, 'base64');
  if (bytes.length < 32 || bytes.length > maxBytes) return fail(400, 'invalid_audio');
  const key = process.env.SB_GROQ_API_KEY?.trim();
  if (!key) return fail(503, 'not_configured');

  const now = Date.now();
  for (const [ip, record] of limits) if (record.until <= now) limits.delete(ip);
  const ip = String(req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || 'unknown').split(',')[0];
  const record = limits.get(ip) || {count: 0, until: now + 60000};
  if (record.count >= 12 || limits.size >= 3000) return fail(429, 'rate_limit');
  record.count++;
  limits.set(ip, record);

  const client=new AbortController();
  res.once?.('close',()=>{if(!res.writableEnded)client.abort();});
  try {
    const form = new FormData();
    form.append('file', new Blob([bytes], {type: mime}), 'speech.' + formats[mime]);
    form.append('model', 'whisper-large-v3-turbo');
    form.append('response_format', 'json');
    if(context==='saudi-byte')form.append('prompt','A conversation with Lina about Saudi Byte, games and PC builds.');
    if(language!=='auto')form.append('language', language);
    const response = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: {Authorization: 'Bearer ' + key},
      body: form,
      signal: AbortSignal.any([client.signal,AbortSignal.timeout(10000)]),
    });
    const metric=meter.observed(response);
    meter.emit(res,'groq_transcription',metric);
    if (response.status === 429) {
      res.setHeader('Retry-After',String(Math.max(5,Math.min(300,metric.retryAfter??60))));
      return fail(429, 'rate_limit');
    }
    if (!response.ok) return fail(502, 'transcription_unavailable');
    const result = await response.json();
    if (typeof result.text !== 'string') return fail(502, 'transcription_unavailable');
    return res.status(200).json({text: result.text.trim().slice(0, 1500)});
  } catch {
    if(client.signal.aborted)return;
    return fail(502, 'transcription_unavailable');
  }
};
