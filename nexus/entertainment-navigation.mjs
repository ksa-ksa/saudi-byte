export const entertainmentTabs = [
 ['turkish','المشاهدة الرسمية','Official Watch'],
 ['movie','معلومات الأفلام','Movie Information'],
 ['series','معلومات المسلسلات','Series Information'],
 ['anime','معلومات الأنمي','Anime Information'],
 ['tv','التلفزيون المباشر','Live TV'],
 ['saved','مكتبتي','My Library'],
 ['calendar','رادار الإصدارات','Release Radar']
];

export function findOfficialWatch(work, candidates) {
 const tmdb = /^tmdb-(movie|tv)-(\d+)$/.exec(work.id);
 const movie = work.type === 'movie';
 const normalizeTitle = title => String(title || '').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
 const names = [work.title,work.native].map(normalizeTitle).filter(Boolean);
 const year = String(work.year || '').slice(0,4);
 for (const entry of candidates) {
  if (entry.sourceEligible !== true || entry.sampleEpisode?.short || Boolean(entry.individual) !== movie) continue;
  if (tmdb && entry.metadata?.type === tmdb[1] && String(entry.metadata.id) === tmdb[2]) return entry;
  if (tmdb && entry.metadata?.type === tmdb[1] && entry.metadata?.id) continue;
  if (!year || String(entry.releaseYear) !== year || !names.includes(normalizeTitle(entry.title))) continue;
  const animation = (entry.groups || [entry.group]).some(group => ['anime-series','isekai','donghua'].includes(group));
  if (movie || animation === (work.type === 'anime')) return entry;
 }
 return null;
}
