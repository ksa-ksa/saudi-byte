// Additional public collections. Discovery is not permission to publish.
const COMMONS='https://commons.wikimedia.org';
const safeMedia=u=>{try{const x=new URL(u);return x.origin==='https://upload.wikimedia.org'&&/^\/wikipedia\/commons\/(?:transcoded\/)?[a-f0-9]\/[a-f0-9]{2}\/[^?#]+\.(?:webm|ogv|mp4)$/i.test(x.pathname)&&!x.search&&!x.hash}catch{return false}};
const forbidden=/\b(?:porn|pornography|erotic|nudity|nude|sex|xxx|adult film|explicit)\b/i;
const approved=[
 ['File:Faust (1910).webm','Faust (1910)','1910'],
 ['File:The Sealed Room (1909).webm','The Sealed Room (1909)','1909'],
 ['File:The Last of the Line (1914).webm','The Last of the Line (1914)','1914'],
 ['File:Easy Street (1917).webm','Easy Street (1917)','1917'],
 ['File:Down to Earth (1917).webm','Down to Earth (1917)','1917'],
 ['File:Making a Living.webm','Making a Living (1914)','1914'],
 ['File:Frankenstein (1910) - Full Movie.ogv','Frankenstein (1910)','1910'],
 ['File:Alice In Wonderland (1903) - Public Domain Silent Fantasy.webm','Alice in Wonderland (1903)','1903'],
 ['File:Lichtspiel opus III (1924).webm','Lichtspiel Opus III (1924)','1924'],
 ['File:The Slave (1909).webm','The Slave (1909)','1909']
];
async function request(url){const r=await fetch(url,{headers:{'User-Agent':'SaudiBytePreview/1.0 (public licensed film catalogue; https://saudi-byte.vercel.app/)','Accept':'application/json'},signal:AbortSignal.timeout(9000),redirect:'error'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
async function commons(){const u=new URL(COMMONS+'/w/api.php');for(const [k,v] of Object.entries({action:'query',format:'json',formatversion:'2',prop:'imageinfo',iiprop:'url|mime|extmetadata|size',iiurlwidth:'320',titles:approved.map(x=>x[0]).join('|')}))u.searchParams.set(k,v);const d=await request(u);const by=new Map(approved.map(x=>[x[0].replaceAll('_',' '),x]));const rows=[];for(const p of d.query?.pages||[]){const a=by.get(p.title);const i=p.imageinfo?.[0],m=i?.extmetadata||{};if(!a||!safeMedia(i?.url)||!/^video\/(?:webm|ogg|mp4)$/.test(i.mime||'')||forbidden.test(p.title))continue;const license=m.LicenseShortName?.value||'';if(!/^(?:Public domain|CC0|CC BY(?:-SA)? [1-4]\.0)$/i.test(license))continue;if(license==='Public domain'&&Number(a[2])>1925)continue;const author=String(m.Artist?.value||'').replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,180);const src='/nexus/open-film-player.html?file='+encodeURIComponent(i.url);const e={id:'wikimedia:'+p.pageid,provider:'wikimedia',title:a[1],publisher:author||'Wikimedia Commons',group:'movies',src,thumbnail:typeof i.thumburl==='string'&&i.thumburl.startsWith('https://upload.wikimedia.org/')?i.thumburl:'',license,sourceUrl:COMMONS+'/wiki/'+encodeURIComponent(p.title.replaceAll(' ','_')),archival:true,short:!(a[1].startsWith('Down to Earth'))};rows.push({id:e.id,provider:e.provider,title:e.title,publisher:e.publisher,group:e.group,image:e.thumbnail,count:1,individual:true,sampleEpisode:e,sourceEligible:true})}return {rows,sourceStatus:rows.length?'connected':'partial',diagnostics:{checked:approved.length,accepted:rows.length}}}
const registry={
 nfb:{status:'permission-required',url:'https://www.nfb.ca/',reason:'Private/non-commercial use restrictions; no automatic public site ingestion'},
 arte:{status:'permission-required',url:'https://www.arte.tv/en/',reason:'Non-commercial embed terms and territorial restrictions'},
 loc:{status:'review-required',url:'https://www.loc.gov/collections/national-screening-room/',reason:'Item-level rights and media URLs must be verified'},
 openimages:{status:'review-required',url:'https://www.openbeelden.nl/',reason:'OAI-PMH rights and complete-film media verification required'},
 europeana:{status:'review-required',url:'https://www.europeana.eu/',reason:'Item-level rights and provider playback verification required'},
 blender:{status:'existing-provider',url:'https://studio.blender.org/films/',reason:'Official Blender channel already integrated via PeerTube'},
 sepiasearch:{status:'discovery-only',url:'https://sepiasearch.org/',reason:'Search index is not a grant of playback rights'},
 eyefilm:{status:'review-required',url:'https://player.eyefilm.nl/',reason:'Item-level embedding permission required'},
 efg:{status:'discovery-only',url:'https://www.europeanfilmgateway.eu/'},
 fiaf:{status:'discovery-only',url:'https://www.fiafnet.org/filmsonline'},
 documentary:{status:'discovery-only',url:'https://documentary.net/'},
 yale:{status:'discovery-only',url:'https://library.yale.edu/film-archive'}
};
module.exports={commons,registry};
