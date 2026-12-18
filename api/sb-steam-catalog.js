'use strict';

const origin = 'https://store.steampowered.com';
const paths = new Set(['/api/storesearch/', '/api/featuredcategories/', '/search/results/']);

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({error: 'Method not allowed'});
  }
  const {path, term = '', l = 'arabic', start = '0', count = '50', tags, filter, specials, maxprice} = req.query || {};
  if (!paths.has(path) || !['arabic', 'english'].includes(l) ||
      typeof term !== 'string' || term.length > 120 || /[\x00-\x1f\x7f]/.test(term) ||
      typeof start !== 'string' || !/^\d{1,6}$/.test(start) ||
      !['36','50'].includes(count) ||
      (tags !== undefined && (typeof tags !== 'string' || !/^[1-9]\d{0,7}$/.test(tags))) ||
      (filter !== undefined && filter !== 'comingsoon') ||
      (specials !== undefined && specials !== '1') ||
      (maxprice !== undefined && maxprice !== 'free')) {
    return res.status(400).json({error: 'Invalid Steam query'});
  }
  const url = new URL(path, origin);
  url.search = new URLSearchParams({cc: 'sa', l});
  if (path === '/api/storesearch/') {
    if (term.trim().length < 2) return res.status(400).json({error: 'Search needs at least two characters'});
    url.searchParams.set('term', term);
  }
  if (path === '/search/results/') {
    for (const [key, value] of Object.entries({term, query:term, start, count, category1:'998', infinite:'1', ignore_preferences:'1', json:'1', tags, filter, specials, maxprice})) {
      if (value !== undefined) url.searchParams.set(key, value);
    }
    if (!term.trim() && !filter && !specials && !maxprice) url.searchParams.set('sort_by', 'Released_DESC');
  }

  const featured=path==='/api/featuredcategories/';
  try {
    const data=featured?await catalogue(l,url):await request(url,false);
    if(featured){
      res.setHeader('Cache-Control','public, s-maxage=120, stale-while-revalidate=600');
      return res.json(data);
    }
    if (path === '/api/storesearch/') return res.json({items:(Array.isArray(data.items) ? data.items : []).slice(0,24)});
    res.setHeader('Cache-Control', term ? 'no-store' : 'public, s-maxage=120, stale-while-revalidate=600');

    return res.json({results_html:data.results_html ?? data.resultsHtml, total_count:data.total_count});
  } catch {
    const saved=featured&&recent.get(l);
    if(saved&&Date.now()-Date.parse(saved.fetchedAt)<48*3600000){
      const items=saved.specials.items.filter(x=>Number.isSafeInteger(x?.discount_expiration)&&x.discount_expiration*1000>Date.now());
      if(items.length)return res.json({specials:{items},fetchedAt:saved.fetchedAt,archived:true});
    }
    return res.status(502).json({error:'Steam temporarily unavailable'});
  }
};

async function request(url,featured){
    const reply = await fetch(url, {headers: {Accept:'application/json'}, signal: AbortSignal.timeout(featured?14500:7500), redirect:'error'});
    if (!reply.ok || !reply.body) throw Error('Steam unavailable');
    const chunks = [];
    let bytes = 0;
    for await (const chunk of reply.body) {
      bytes += chunk.byteLength;
      if (bytes > 1024 * 1024) throw Error('Steam response too large');
      chunks.push(chunk);
    }
    const data = JSON.parse(Buffer.concat(chunks, bytes));
    if (!data || typeof data !== 'object' || data.success === false) throw Error('Invalid Steam response');
    return data;
}

// Only public, fixed regional catalogues are shared. Search terms never enter these maps.
const recent=new Map(),pending=new Map();
function catalogue(language,url){
  if(!pending.has(language)){
    const loading=request(url,true).then(data=>{
      if(!Array.isArray(data.specials?.items))throw Error('Invalid featured catalogue');
      if(!data.specials.items.length&&recent.get(language)?.specials.items.length)throw Error('Empty catalogue');
      const result={specials:data.specials,coming_soon:data.coming_soon,new_releases:data.new_releases,fetchedAt:new Date().toISOString()};
      recent.set(language,result);
      return result;
    }).finally(()=>pending.delete(language));
    pending.set(language,loading);
  }
  return pending.get(language);
}
