// V4 original CSS-pixel limits. Decorative artwork never conveys a live status.
const artwork={
  'home':['banners/01-home.webp',2172,724],
  'games':['banners/02-games-mods.webp',2172,724],
  'apps':['banners/03-programs-tools.webp',2172,724],
  'lab':['banners/04-pc-builds.webp',2172,724],
  'deals':['banners/05-deals-freebies.webp',2172,724],
  'discordBanner':['banners/06-discord.webp',2172,724],
  'discord':['discord/discord-join-3d.webp',1254,1254],
  'tile_games':['cards/01-games-mods.webp',508,337],
  'tile_apps':['cards/02-programs-tools.webp',508,337],
  'tile_lab':['cards/03-pc-builds.webp',508,337],
  'tile_deals':['cards/04-deals-freebies.webp',508,338],
  'tile_tv':['cards/05-live-tv.webp',508,338],
  'tile_health':['cards/06-pc-health.webp',508,338],
  'tile_performance':['cards/07-performance-lab.webp',508,337],
  'tile_guides':['cards/08-guides-news.webp',508,337],
  'tile_discord':['cards/09-discord.webp',508,337],
  'pc-builds':['pc-builds/pc-builder-illustration.webp',1254,1254],
  'tv':['banners/07-live-tv.webp',883,439],
  'health':['banners/08-pc-health.webp',883,439],
  'performance':['banners/09-performance-lab.webp',883,439],
  'guides':['banners/10-guides-news.webp',883,439]
};
export function art(key,cls='scene',lazy=false){
 const [file,w,h]=artwork[key];
 const image=document.createElement('img');
 image.alt='';
 image.className=cls;
 image.width=w;
 image.height=h;
 image.decoding='async';
 image.loading=lazy?'lazy':'eager';
 if(!lazy&&cls==='scene')image.fetchPriority='high';
 image.src='/nexus/v4/'+file;
 return image;
}
