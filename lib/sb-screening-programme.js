'use strict';

// Reviewed publisher uploads. Years describe release, not upload.
module.exports = [
  { key: 'accidental-family', title: 'Accidental Family', year: 2022, groups: ['movies', 'american', 'western'], publisher: 'Movie Central', anchor: 'zg9_4sqvEpI', channel: 'UCGBzBkV-MinlBvHBzZawfLQ', film: true, match: /accidental family/i, minMinutes: 85 },
  { key: 'apotheosis', title: 'Apotheosis', year: 2022, groups: ['anime-series', 'donghua', 'chinese'], publisher: 'YOUKU ANIMATION', anchor: 'Rec_iuK9T3s', channel: 'UCcYw1UUwxjIMYfvmdQrcyUA', match: /apotheosis|百炼成神/iu, minMinutes: 10, singleEpisode: true },
  { key: 'monsters-of-man', title: 'Monsters of Man', year: 2020, groups: ['movies'], publisher: 'Movie Central', anchor: 'VZQmj6bH5cY', channel: 'UCGBzBkV-MinlBvHBzZawfLQ', film: true, match: /monsters of man/i, minMinutes: 110 },
  { key: 'thirty-six-cavalry', title: 'Thirty-Six Cavalry', year: 2023, groups: ['anime-series', 'donghua', 'chinese'], publisher: 'YOUKU English Animation', anchor: 'T-IviQ_2QUg', match: /thirty[- ]six cavalry|三十六骑/iu, minMinutes: 12, singleEpisode: true },
  { key: 'legend-of-xianwu', title: 'Legend of Xianwu', year: 2023, groups: ['anime-series', 'donghua', 'chinese'], publisher: 'YOUKU ANIMATION', anchor: 'tIPDSFtRSE0', channel: 'UCcYw1UUwxjIMYfvmdQrcyUA', match: /legend of xianwu|仙武传/iu, minMinutes: 12, singleEpisode: true },
  { key: 'reincarnated-as-a-slime', title: 'That Time I Got Reincarnated as a Slime', year: 2018, groups: ['anime-series', 'isekai'], publisher: 'Crunchyroll MENA', anchor: '1lKVJFF7mJk', channel: 'UCp78sLnyDlzlNmK9Tj1wo3A', match: /reincarnated as a slime|تجسدت.*سلايم/iu, minMinutes: 20, arabic: true },
  { key: 'al-dam-al-wahid', title: 'الدم الواحد', year: 2026, groups: ['arabic'], publisher: 'قناة ماسة · شبكة المجد', anchor: 'FogOhNV60PY', match: /الدم\s*الواحد/u, minMinutes: 20, arabic: true },
  { key: 'broken-buckets', title: 'Broken Buckets', imdb: 'tt36645790', year: 2025, groups: ['movies', 'american', 'western'], publisher: 'Maverick Movies', anchor: '-CLoreO-S7M', channel: 'UC2u3R3pjOiPZu4LtTlKkxdw', film: true, match: /broken buckets/i, minMinutes: 119 },
  { key: 'arafta', title: 'Arafta', year: 2025, groups: ['turkish'], publisher: 'Arafta · GoQuest Media', anchor: 'bVQcPlmUBKU', channel: 'UCMbIx110LxfFHQCJCbcw02fw', match: /arafta/i, minMinutes: 39 },
  { key: 'first-frost', title: 'The First Frost', year: 2025, groups: ['chinese'], publisher: 'YOUKU', anchor: 'wC0wtum7BOE', match: /the first frost|难哄|難哄/i, minMinutes: 34 },
  { key: 'tide', title: 'Tide', year: 2024, groups: ['movies', 'british', 'western'], publisher: 'Movie Central', anchor: 'Jw77HRbWD74', channel: 'UCGBzBkV-MinlBvHBzZawfLQ', film: true, match: /\btide\b/i, minMinutes: 80 },
  { key: 'escape-from-germany', title: 'Escape from Germany', year: 2024, groups: ['movies', 'american', 'western'], publisher: 'Samuel Goldwyn Films', anchor: 'Nz6r_f-9-bo', channel: 'UCravBlrXZFH19MJYdtHijSA', film: true, match: /escape from germany/i, minMinutes: 90 },
  { key: 'uzak-sehir', title: 'Uzak Şehir', year: 2024, groups: ['turkish'], publisher: 'Uzak Şehir · Kanal D', anchor: 'Tz6J5B0as2Y', match: /uzak\s+şehir/iu, minMinutes: 95 },
  { key: 'pluto', title: 'Pluto', metadataAliases: ['นิทาน ดวงดาว ความรัก'], year: 2024, groups: ['thai'], publisher: 'GMMTV', anchor: 'dObc3WRi6TU', channel: 'UC8BzJM6_VbZTdiNLD4R1jxQ', playlist: 'PLszepnkojZI6L1DHV2vEaGdjo_QkQizF_', match: /pluto|นิทาน ดวงดาว ความรัก/i, minMinutes: 35, multipart: true },
  { key: 'transparent-us', title: 'Transparent Us', query: '透明なわたしたち', year: 2024, groups: ['japanese'], publisher: 'ABEMA', anchor: 'FWdUAkj46OU', match: /透明なわたしたち/u, minMinutes: 25 },
  { key: 'vanguard', title: 'Vanguard', year: 2020, groups: ['movies', 'chinese'], publisher: 'Shout! Studios', anchor: 'DroK_ntmRZ4', channel: 'UCpHaAKu74UHvcYCi2g_PvBQ', film: true, match: /\bvanguard\b/i, minMinutes: 102 },
  { key: 'shield-hero', title: 'The Rising of the Shield Hero', metadataAliases: ['盾の勇者の成り上がり'], year: 2019, groups: ['anime-series', 'isekai'], publisher: 'Crunchyroll MENA', anchor: 'QtzCO66C2to', channel: 'UCp78sLnyDlzlNmK9Tj1wo3A', match: /the rising of the shield hero|بطل الترس/i, minMinutes: 20, arabic: true }
];
