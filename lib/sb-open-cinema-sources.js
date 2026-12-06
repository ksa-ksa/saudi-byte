// Additional public collections. Discovery is not permission to publish.
const COMMONS='https://commons.wikimedia.org';
const safeMedia=u=>{try{const x=new URL(u);return x.origin==='https://upload.wikimedia.org'&&/^\/wikipedia\/commons\/(?:transcoded\/)?[a-f0-9]\/[a-f0-9]{2}\/[^?#]+\.(?:webm|ogv|mp4)$/i.test(x.pathname)&&!x.search&&!x.hash}catch{return false}};
function cleanWikimedia(raw,kind){
 try{
  const u=new URL(raw);
  if(u.username||u.password||u.hash)return '';
  if([...u.searchParams.keys()].some(k=>!['utm_source','utm_campaign','utm_content'].includes(k)))return '';
  u.search='';
  if(kind==='video')return safeMedia(u.href)?u.href:'';
  return ['https://upload.wikimedia.org','https://thumb.wikimedia.org'].includes(u.origin)&&/^\/wikipedia\/commons\/thumb\/[a-f0-9]\/[a-f0-9]{2}\/[^?#]+\.jpg$/i.test(u.pathname)?u.href:'';
 }catch{return ''}
}
const forbidden=/\b(?:porn|pornography|erotic|nudity|nude|sex|xxx|adult film|explicit)\b/i;
const approved=[
 ['File:SINGULARITY - Blender Open Movie-full movie.webm','Singularity',2026,'l5OZu-IrXpw'],
 ['File:WING IT! - Blender Open Movie-full movie.webm','Wing It!',2023,''],
 ['File:Charge - Blender Open Movie-full movie.webm','Charge',2022,''],
 ['File:Sprite Fright - Blender Open Movie-full movie.webm','Sprite Fright',2021,'_cMxraX_5RE'],
 ['File:Coffee Run - Blender Open Movie-full movie.webm','Coffee Run',2020,'PVGeM40dABA'],
];
function studioWork(title,year){
 const name=String(title||'').normalize('NFKC').toLowerCase();
 const result=approved.find(([,label,y])=> (!year||Number(year)===y) &&
 (name===label.toLowerCase()||name.startsWith(label.toLowerCase()+' -')||name.startsWith(label.toLowerCase()+' –')));
 return result?{title:result[1],year:result[2],key:'blender-open:'+result[2]+':'+result[1].toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')}:null;
}
async function request(url){const r=await fetch(url,{headers:{'User-Agent':'SaudiBytePreview/1.0 (public licensed film catalogue; https://saudi-byte.vercel.app/)','Accept':'application/json'},signal:AbortSignal.timeout(9000),redirect:'error'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
async function commons(){const u=new URL(COMMONS+'/w/api.php');for(const [k,v] of Object.entries({action:'query',format:'json',formatversion:'2',prop:'imageinfo',iiprop:'url|mime|extmetadata|size',iiurlwidth:'320',titles:approved.map(x=>x[0]).join('|')}))u.searchParams.set(k,v);const d=await request(u);const by=new Map(approved.map(x=>[x[0].replaceAll('_',' '),x]));const rows=[];for(const p of d.query?.pages||[]){const a=by.get(p.title);const i=p.imageinfo?.[0],m=i?.extmetadata||{},media=cleanWikimedia(i?.url,'video');if(!a||!media||!/^video\/(?:webm|ogg|mp4)$/.test(i.mime||'')||forbidden.test(p.title))continue;const license=m.LicenseShortName?.value||'';if(license!=='CC BY 4.0')continue;const src='/nexus/open-film-player.html?file='+encodeURIComponent(media);const e={id:'wikimedia:'+p.pageid,provider:'wikimedia',title:a[1],publisher:'Blender Foundation',group:'movies',src,thumbnail:cleanWikimedia(i.thumburl,'thumb'),license,licenseUrl:'https://creativecommons.org/licenses/by/4.0/',mirrorYoutubeId:a[3]||undefined,sourceUrl:COMMONS+'/wiki/'+encodeURIComponent(p.title.replaceAll(' ','_')),releaseYear:Number(a[2]),short:true};rows.push({id:e.id,provider:e.provider,title:e.title,publisher:e.publisher,group:e.group,releaseYear:e.releaseYear,image:e.thumbnail,count:1,individual:true,workKey:studioWork(a[1],a[2]).key,sampleEpisode:e,sourceEligible:true})}return {rows,sourceStatus:rows.length?'connected':'partial',diagnostics:{checked:approved.length,accepted:rows.length}}}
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
module.exports={commons,registry,studioWork};
