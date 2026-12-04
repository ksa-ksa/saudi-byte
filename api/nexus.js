'use strict';

const monitored = [
  {name: 'GitHub', origin: 'https://www.githubstatus.com'},
  {name: 'Discord', origin: 'https://discordstatus.com'},
  {name: 'Vercel', origin: 'https://www.vercel-status.com'}
];

async function upstream(url, signal) {
  const response = await fetch(url, {
    redirect: 'error', signal,
    headers: {Accept: 'application/json', 'User-Agent': 'SaudiByteNexus/1.0 (saudi-byte.vercel.app)'}
  });
  if (!response.ok) throw Error('upstream');
  return response.json();
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({error: 'method'});
  }
  const {kind, q} = req.query || {};
  if (kind === 'ping') return res.json({ok: true});
  if (kind === 'capabilities') {
    const vision = Boolean(process.env.SB_AI_API_KEY && process.env.SB_AI_MODEL);
    return res.json({assistant: Boolean(vision || process.env.SB_GROQ_API_KEY || process.env.SB_OPENROUTER_API_KEY), vision});
  }
  if (kind === 'radar') {
    const items = await Promise.all(monitored.map(async ({name, origin}) => {
      try {
        const data = await upstream(origin + '/api/v2/status.json', AbortSignal.timeout(4500));
        if (!['none', 'minor', 'major', 'critical', 'maintenance'].includes(data.status?.indicator)) throw Error('format');
        return {name, url: origin, status: data.status.indicator, description: String(data.status.description).slice(0, 140), updated: data.page?.updated_at};
      } catch {
        return {name, url: origin, status: 'unavailable'};
      }
    }));
    if (items.some(item => item.status !== 'unavailable')) res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=180');
    return res.json({items, checkedAt: new Date().toISOString()});
  }
  if (kind === 'search') {
    if (typeof q !== 'string' || !q.trim() || q.length > 120) return res.status(400).json({error: 'query'});
    const lang = /\p{Script=Arabic}/u.test(q) ? 'ar' : 'en';
    const base = 'https://' + lang + '.wikipedia.org';
    const url = new URL('/w/api.php', base);
    url.search = new URLSearchParams({action: 'query', list: 'search', srsearch: q, srlimit: '5', format: 'json'});
    try {
      const data = await upstream(url, AbortSignal.timeout(6000));
      if (!Array.isArray(data.query?.search)) throw Error('format');
      return res.json({items: data.query.search.map(row => ({title: String(row.title).slice(0, 200), url: base + '/wiki/' + encodeURIComponent(row.title.replaceAll(' ', '_'))}))});
    } catch {
      return res.status(502).json({error: 'lookup_unavailable'});
    }
  }
  return res.status(400).json({error: 'kind'});
};
