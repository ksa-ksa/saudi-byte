// Reviewed against the exact source image. New imagery requires a review before display.
export const defaultPosterReview = {
  "approved": {
    "screening:al-dam-al-wahid": "https://i.ytimg.com/vi/FogOhNV60PY/hqdefault.jpg",
    "screening:broken-buckets": "https://i.ytimg.com/vi/-CLoreO-S7M/hqdefault.jpg",
    "screening:pluto": "https://i.ytimg.com/vi/cwaLsG_ngyU/hqdefault.jpg",
    "screening:shield-hero": "https://image.tmdb.org/t/p/w342/w20ah2fyMVM8mXQFYX0A46YvmQo.jpg",
    "screening:transparent-us": "https://image.tmdb.org/t/p/w342/bdQEpG3NEF751KnXVUDsovbyUDw.jpg",
    "wikimedia:189859869": "https://thumb.wikimedia.org/wikipedia/commons/thumb/6/62/PENDATANG_%282023%29_full_movie.webm/330px-PENDATANG_%282023%29_full_movie.webm.jpg",
    "wikimedia:137469478": "https://thumb.wikimedia.org/wikipedia/commons/thumb/3/38/WING_IT%21_-_Blender_Open_Movie-full_movie.webm/330px-WING_IT%21_-_Blender_Open_Movie-full_movie.webm.jpg",
    "wikimedia:126665605": "https://thumb.wikimedia.org/wikipedia/commons/thumb/7/7a/Charge_-_Blender_Open_Movie-full_movie.webm/330px-Charge_-_Blender_Open_Movie-full_movie.webm.jpg",
    "series:kara-sevda": "https://i.ytimg.com/vi/3fZtK9juIr8/hqdefault.jpg",
    "series:ertugrul": "https://i.ytimg.com/vi/5fJXATpIiUQ/hqdefault.jpg",
    "mAxCyrDuNiA": "https://i.ytimg.com/vi/mAxCyrDuNiA/hqdefault.jpg",
    "wRs4Y3Kzdt0": "https://i.ytimg.com/vi/wRs4Y3Kzdt0/hqdefault.jpg"
  },
  "blocked": [
    "https://image.tmdb.org/t/p/w342/apDkL8pCpNw5U7EziC0fJeSZVpH.jpg",
    "https://i.ytimg.com/vi/dObc3WRi6TU/hqdefault.jpg",
    "https://i.ytimg.com/vi/LyjElHtHdpA/hqdefault.jpg",
    "https://i.ytimg.com/vi/YHIlgMAROUo/hqdefault.jpg",
    "https://i.ytimg.com/vi/lrjXhDzziJc/hqdefault.jpg",
    "https://i.ytimg.com/vi/ZEzr6RE7QK0/hqdefault.jpg",
    "https://i.ytimg.com/vi/wvEaAqQ_YY4/hqdefault.jpg",
    "https://i.ytimg.com/vi/OFoFQOFqVXw/hqdefault.jpg",
    "https://i.ytimg.com/vi/AoCYvUdPpbw/hqdefault.jpg",
    "https://i.ytimg.com/vi/bl4cDPzp4Xg/hqdefault.jpg",
    "https://i.ytimg.com/vi/nE-nFeplq1c/hqdefault.jpg"
  ]
};

function artworkKey(value) {
 try {
  const url = new URL(value);
  if (url.hostname === 'image.tmdb.org') return 'tmdb:' + url.pathname.split('/').at(-1);
  if (url.hostname === 'i.ytimg.com' && url.pathname.startsWith('/vi/')) return 'youtube:' + url.pathname.split('/')[2];
  return url.origin + url.pathname;
 } catch { return ''; }
}

export function blockedWatchImage(value, blocked = defaultPosterReview.blocked) {
 const key = artworkKey(value);
 return Boolean(key && blocked.some(item => artworkKey(item) === key));
}
