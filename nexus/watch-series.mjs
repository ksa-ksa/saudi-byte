// Only merge catalogue variants whose identities are known. A shared title alone is insufficient.
export function watchCards(rows) {
 const cards = [];
 const bySeries = new Map();
 for (const row of rows) {
  const title = String(row.title || '');
  if (!row.individual && /\bfirst\s+\d+\s+minutes?\b|\b(?:trailers?|teasers?)\s*(?:collection|playlist)$/iu.test(title)) continue;
  const isKara = row.group === 'turkish' && /\bkara sevda\b/i.test(title);
  const ertugrul = row.group === 'turkish' && title.match(/^Resurrection Ertugrul Season ([1-5])$/i);
  if (isKara && /özet|kısa\s+versiyon/iu.test(title)) continue;
  if (!isKara && !ertugrul) {
   cards.push(row);
   continue;
  }

  const key = isKara ? 'series:kara-sevda' : 'series:ertugrul';
  const name = isKara ? 'Kara Sevda · حب أعمى' : 'Resurrection Ertugrul · قيامة أرطغرل';
  if (!bySeries.has(key)) {
   const work = { ...row, id: key, title: name, metadata: null, count: undefined, editions: [] };
   bySeries.set(key, work);
   cards.push(work);
  }
  const edition = {
   ...row,
   season: ertugrul ? Number(ertugrul[1]) : null,
   quality: title.match(/\b(?:4K|FULL HD|HD)\b/i)?.[0]?.toUpperCase() || '',
   arabic: row.arabic || /arabic dubbed/i.test(title)
  };
  const work = bySeries.get(key);
  if (!work.editions.some(item => item.id === edition.id)) work.editions.push(edition);
 }
 return cards;
}
