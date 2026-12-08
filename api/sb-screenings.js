'use strict';

const programme = require('../lib/sb-screening-programme.js');
const { eligible, epNum } = require('./sb-infinity-watch.js');

const videoId = value => /^[A-Za-z0-9_-]{11}$/.test(value || '');
const cursorId = value => /^[A-Za-z0-9_=-]{1,200}$/.test(value || '');
const rejected = /\b(?:trailer|teaser|promo|preview|recap|reaction|review|highlight|compilation|clips?|shorts|fragman|sahne|özet)\b|مشاهد|إعلان|اعلان|لقطات|ملخص|كواليس|片花|预告|預告|花絮|予告|ダイジェスト/iu;
const refreshMs = 6 * 60 * 60 * 1000;
const cache = new Map();
const pending = new Map();

function cached(key, load) {
  const prior = cache.get(key);
  if (prior && Date.now() - prior.at < refreshMs) return Promise.resolve(prior.value);
  if (pending.has(key)) return pending.get(key);
  const request = load().then(value => {
    cache.set(key, { at: Date.now(), value });
    if (cache.size > 160) cache.delete(cache.keys().next().value);
    return value;
  }).finally(() => pending.delete(key));
  pending.set(key, request);
  return request;
}

const isYouTube = url => url.origin === 'https://www.googleapis.com';
const pause = milliseconds => new Promise(resolve => setTimeout(resolve,milliseconds));
const retryableStatus = new Set([500,502,503,504]);

async function json(url) {
  const attempts = isYouTube(url) ? 3 : 1;
  for (let attempt=0; attempt<attempts; attempt++) {
    let response;
    try {
      response = await fetch(url,{signal:AbortSignal.timeout(5000),redirect:'error'});
    } catch (error) {
      if (attempt+1===attempts) throw error;
    }
    if (response?.ok) return response.json();
    if (response && (!retryableStatus.has(response.status)||attempt+1===attempts)) {
      const error=Error('source-unavailable');
      if (isYouTube(url)) {
        const body=await response.json().catch(()=>null);
        const code=body?.error?.errors?.[0]?.reason;
        if (['quotaExceeded','dailyLimitExceeded','dailyLimitExceededUnreg','rateLimitExceeded','userRateLimitExceeded'].includes(code)||response.status===429) {
          error.sourceReason='youtube-quota';
          const delay=Number(response.headers.get('retry-after'));
          error.retryMs=(delay>0?Math.min(3600,delay):120)*1000;
        } else if (['keyInvalid','accessNotConfigured','ipRefererBlocked'].includes(code)||[401,403].includes(response.status)) {
          error.sourceReason='youtube-configuration';
        } else error.sourceReason='youtube-upstream';
      }
      throw error;
    }
    const requested=Number(response?.headers.get('retry-after'));
    if (requested>2) {
      const error=Error('source-backoff');
      error.sourceReason='youtube-upstream';
      error.retryMs=Math.min(requested,3600)*1000;
      throw error;
    }
    await pause(Math.max(Math.min((requested||0)*1000,2000),250*2**attempt+Math.random()*100));
  }
}

let youtubeBackoff;
let nextSearch=0;
async function youtube(resource, params) {
  if (youtubeBackoff?.until>Date.now()) throw youtubeBackoff.error;
  const url=new URL('https://www.googleapis.com/youtube/v3/'+resource);
  url.search=new URLSearchParams({...params,key:process.env.SB_YOUTUBE_API_KEY});
  try{return await json(url)}catch(error){
    if (error.retryMs||error.sourceReason==='youtube-configuration') youtubeBackoff={error,until:Date.now()+(error.retryMs||300000)};
    throw error;
  }
}

function searchVideos(params) {
  const wait=Math.max(0,nextSearch-Date.now());
  nextSearch=Date.now()+wait+250;
  return pause(wait).then(()=>youtube('search',params));
}

function durationSeconds(value) {
  const match = String(value || '').match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  return match ? Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0) : 0;
}

function isPublicEmbed(video) {
  const detail = video.contentDetails || {};
  const title = video.snippet?.title || '';
  return videoId(video.id) && video.status?.privacyStatus === 'public' && video.status?.embeddable === true &&
    !detail.contentRating?.ytRating &&
    (!detail.regionRestriction?.allowed || detail.regionRestriction.allowed.includes('SA')) &&
    !detail.regionRestriction?.blocked?.includes('SA') &&
    !['upcoming', 'live'].includes(video.snippet?.liveBroadcastContent) &&
    !/members?[- ]only|members get to see first|membership exclusive|VIP\s*(?:only|exclusive)|会员|メンバー限定|للأعضاء فقط|للمشتركين فقط/iu.test(title) &&
    !rejected.test(title);
}

function numbered(title) {
  const text = title.replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15));
  const explicit = text.match(/\b(?:ep\.?|episode)\s*0*(\d{1,3})(?!\d)|(?:第\s*)?(\d{1,3})\s*話/iu);
  const ordinal = ['الأولى', 'الثانية', 'الثالثة', 'الرابعة', 'الخامسة', 'السادسة', 'السابعة', 'الثامنة', 'التاسعة', 'العاشرة'];
  const arabic = text.match(/الحلقة\s+(الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة|الثامنة|التاسعة|العاشرة)(?=$|[\s|،])/u);
  return Number(explicit?.[1] || explicit?.[2] || epNum(text) || (arabic ? ordinal.indexOf(arabic[1]) + 1 : 0));
}

function seasonNumber(title) {
  return Number(title.match(/(?:\bseason|\bsezon|الموسم)\s*(\d{1,3})|\bS(\d{1,3})(?=[\s\]】]*E)/iu)?.slice(1).find(Boolean)) || null;
}

function episode(work, video, channel) {
  if (!isPublicEmbed(video) || video.snippet?.channelId !== channel) return null;
  const title = video.snippet.title;
  if (!work.match.test(title)) return null;
  if (work.singleEpisode && /\b(?:ep\.?|episode)\s*\d+\s*[-–~〜至/]\s*\d+|全集|合集|\b(?:full season|compilation|recap)\b/iu.test(title)) return null;
  const seconds = durationSeconds(video.contentDetails?.duration);
  const split = title.match(/\[(\d{1,2})\s*\/\s*(\d{1,2})\]/);
  if (split && !work.multipart) return null;
  if (split ? seconds < 240 : seconds < work.minMinutes * 60) return null;
  if (work.film && !eligible(video)) return null;
  const number = work.film ? 0 : numbered(title);
  if (!work.film && !number) return null;
  const arabic = work.arabic || /(?:مدبلج|مترجم)\s*(?:إلى )?العربية|arabic sub|arabic dub/iu.test(title);
  const season=work.seasonBoundary?(number>work.seasonBoundary?2:1):seasonNumber(title);
  return {
    id: video.id, title: work.film ? work.title : title, number, season,
    duration: seconds, part: Number(split?.[1]) || null, partCount: Number(split?.[2]) || null,
    arabic, captions: video.contentDetails?.caption === 'true',
    thumbnail: video.snippet.thumbnails?.high?.url || 'https://i.ytimg.com/vi/' + video.id + '/hqdefault.jpg',
    publishedAt: video.snippet.publishedAt
  };
}

function completeEpisodes(rows, work) {
  const complete = uniqueEpisodes(rows.filter(row => !row.part), work);
  if (!work.multipart) return complete;
  const split = new Map();
  for (const row of rows.filter(row => row.part && row.partCount >= 2 && row.partCount <= 8 && row.part <= row.partCount)) {
    const key = [row.season, row.number, row.partCount].join(':');
    const parts = split.get(key) || new Map();
    parts.set(row.part, row);
    split.set(key, parts);
  }
  for (const parts of split.values()) {
    const inOrder = [...parts.values()].sort((a, b) => a.part - b.part);
    if (parts.size === inOrder[0].partCount && inOrder.reduce((sum, item) => sum + item.duration, 0) >= work.minMinutes * 60) {
      const first = inOrder[0];
      if (!complete.some(row => row.number === first.number && row.season === first.season)) complete.push(...inOrder);
    }
  }
  return complete;
}

function uniqueEpisodes(rows, work) {
  if (!work.preferUnique) return rows;
  const episodes = new Map();
  for (const row of rows) {
    const key = (row.season || 1) + ':' + row.number;
    const prior = episodes.get(key);
    if (!prior || (row.id === work.anchor || (prior.id !== work.anchor && row.id < prior.id))) episodes.set(key, row);
  }
  return [...episodes.values()].sort((a,b) => (a.season || 1) - (b.season || 1) || a.number - b.number);
}

async function details(ids) {
  if (!ids.length) return [];
  const response = await youtube('videos', { part: 'snippet,status,contentDetails', id: [...new Set(ids)].join(',') });
  return response.items || [];
}

function anchors() {
  return cached('anchors', async () => new Map((await details(programme.map(work => work.anchor))).map(video => [video.id, video])));
}

function normalized(title) {
  return String(title || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

async function tmdb(work) {
  const key = process.env.SB_TMDB_API_KEY;
  if (!key) return null;
  const type = work.film ? 'movie' : 'tv';
  const url = new URL('https://api.themoviedb.org/3/' + (work.imdb ? 'find/' + work.imdb : 'search/' + type));
  url.search = new URLSearchParams(work.imdb ? { api_key: key, language: 'ar-SA', external_source: 'imdb_id' } : {
    api_key: key, query: work.query || work.title, language: 'ar-SA', include_adult: 'false',
    [work.film ? 'year' : 'first_air_date_year']: work.year
  });
  const data = await json(url);
  const names = [work.title, work.query, ...(work.metadataAliases || [])].filter(Boolean).map(normalized);
  const candidates = (work.imdb ? data[type + '_results'] || [] : data.results || []).filter(row => !row.adult &&
    Number(String(row.release_date || row.first_air_date || '').slice(0, 4)) === work.year &&
    [row.title, row.name, row.original_title, row.original_name].some(name => names.includes(normalized(name))));
  if (candidates.length !== 1) return null;
  const row = candidates[0];
  return {
    id: row.id, type, title: row.title || row.name, overview: row.overview,
    genres: row.genre_ids || [],
    image: /^\/[A-Za-z0-9_-]+\.(?:jpg|png)$/i.test(row.poster_path || '') ? 'https://image.tmdb.org/t/p/w342' + row.poster_path : ''
  };
}

function playlistPage(work,cursor) {
  if(!work.playlists)return {playlist:work.playlist,token:cursor,index:0};
  const parsed=/^lp([0-9]+)_([A-Za-z0-9_=-]*)$/.exec(cursor);
  const index=Number(parsed?.[1]||0);
  if(index>=work.playlists.length)throw Error('playlist cursor');
  return {playlist:work.playlists[index],token:parsed?.[2]||'',index};
}

async function sourcePage(work, channel, cursor) {
  const {playlist,token,index}=playlistPage(work,cursor);
  const params = { part: 'snippet', maxResults: '50', ...(token ? { pageToken: token } : {}) };
  const response = playlist
    ? await youtube('playlistItems', { ...params, part: 'contentDetails', playlistId: playlist })
    : await searchVideos({ ...params, q: work.query || work.title, channelId: channel, type: 'video', videoEmbeddable: 'true', order: 'date' });
  const ids = (response.items || []).map(item => item.contentDetails?.videoId || item.id?.videoId).filter(videoId);
  const rows = (await details(ids)).map(video => episode(work, video, channel)).filter(Boolean);
  let next=cursorId(response.nextPageToken)?response.nextPageToken:'';
  if(work.playlists)next=next?'lp'+index+'_'+next:index+1<work.playlists.length?'lp'+(index+1)+'_':'';
  return {rows,next:cursorId(next)?next:''};
}

async function programmeEpisodes(work, anchor, cursor) {
  const channel = work.channel || anchor?.snippet?.channelId;
  if (!channel || anchor?.snippet?.channelId !== channel) return { episodes: [], next: '' };
  if (!work.multipart) {
    const page = await sourcePage(work, channel, cursor);
    const sample = !cursor && episode(work, anchor, channel);
    const videos = [...new Map([...(sample ? [sample] : []), ...page.rows].map(row => [row.id, row])).values()];
    return { episodes: uniqueEpisodes(videos,work), next: page.next };
  }
  const rows = new Map();
  const seen = new Set();
  let next = '';
  do {
    seen.add(next);
    const page = await sourcePage(work, channel, next);
    for (const row of page.rows) rows.set(row.id, row);
    next = page.next;
  } while (next && !seen.has(next));
  return { episodes: completeEpisodes([...rows.values()], work), next: '' };
}

async function catalogue() {
  const index = await anchors();
  const pendingMetadata = tmdb({ title: 'Pendatang', imdb: 'tt22479650', film: true, year: 2023 }).catch(() => null);
  const results = await Promise.allSettled(programme.map(async work => {
    const anchor = index.get(work.anchor);
    if (!anchor) return null;
    const channel = work.channel || anchor.snippet?.channelId;
    const sample = episode(work, anchor, channel);
    if (work.film && !sample) return null;
    const page = !sample || work.multipart ? await cached('episodes:' + work.key + ':', () => programmeEpisodes(work, anchor, '')) : null;
    const first = work.multipart ? page?.episodes[0] : sample || page?.episodes[0];
    if (!first) return null;
    const meta = await tmdb(work).catch(() => null);
    const sampleEpisodes = work.multipart ? page.episodes.filter(item => item.season === first.season && item.number === first.number) : [first];
    const eligibleCount = work.multipart ? new Set(page.episodes.map(item => (item.season || 0) + ':' + item.number)).size : 1;
    return {
      id: work.film ? first.id : 'screening:' + work.key, screening: work.key, title: work.title,
      group: work.groups[0], groups: work.groups, publisher: work.publisher,
      releaseYear: work.year, image: meta?.image || first.thumbnail, metadata: meta, individual: !!work.film,
      sampleEpisode: work.film ? first : undefined, sampleEpisodes: work.film ? undefined : sampleEpisodes,
      eligibleSampleCount: work.film ? undefined : eligibleCount, sourceEligible: true, arabic: work.arabic || first.arabic
    };
  }));
  const pendatang = await pendingMetadata;
  return { mediaMetadata: pendatang ? { 'Pendatang|2023': pendatang } : {},
    collections: results.flatMap(result => result.status === 'fulfilled' && result.value ? [result.value] : []),
    partial: results.some(result => result.status === 'rejected'), updatedAt: new Date().toISOString() };
}

module.exports = async function screenings(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'method' });
  const { work: id, cursor = '' } = req.query || {};
  if (cursor && (!id || !cursorId(cursor))) return res.status(400).json({ error: 'cursor' });
  const work = id && programme.find(item => item.key === id && !item.film);
  if (id && !work) return res.status(404).json({ error: 'work' });
  if (!process.env.SB_YOUTUBE_API_KEY) {
    const snapshot=require('../lib/isolated-preview-snapshot.cjs').isolatedSnapshot();
    const archive=snapshot?.watch?.screeningVault;
    if(archive&&Date.parse(archive.validUntil)>Date.now()){
      const source={status:'connected',partial:true,storage:'isolated-snapshot',snapshotExportedAt:snapshot.exportedAt};
      if(!id&&Array.isArray(archive.collections))return res.status(200).json({...source,collections:archive.collections,updatedAt:snapshot.watch.updatedAt});
      const entries=!cursor&&Object.hasOwn(archive.episodes||{},id)?archive.episodes[id]:null;
      if(Array.isArray(entries))return res.status(200).json({...source,episodes:entries,next:''});
    }
    return res.status(503).json({ status: 'unavailable', reason: 'youtube-configuration' });
  }
  let confirmedAnchor;
  try {
    const result = work
      ? await cached('episodes:' + id + ':' + cursor, async () => {
        confirmedAnchor = (await anchors()).get(work.anchor);
        return programmeEpisodes(work, confirmedAnchor, cursor);
      })
      : await cached('catalogue', catalogue);
    res.setHeader('Cache-Control',result.partial?'public, s-maxage=45':'public, s-maxage=300, stale-while-revalidate=300');
    return res.status(200).json({ status: 'connected', ...result });
  } catch (error) {
    const reason = error?.sourceReason || (error?.name === 'TimeoutError' ? 'youtube-timeout' : 'youtube-unavailable');
    if (work && !cursor && req.query?.sample === '1') {
      const anchor = confirmedAnchor || cache.get('anchors')?.value?.get(work.anchor);
      const sample = anchor && episode(work, anchor, work.channel || anchor.snippet?.channelId);
      if (sample) return res.status(200).json({ status: 'connected', episodes: [sample], next: '', partial: true, reason });
    }
    if(error?.retryMs)res.setHeader('Retry-After',String(Math.ceil(error.retryMs/1000)));
    return res.status(503).json({ status: 'unavailable', reason });
  }
};
