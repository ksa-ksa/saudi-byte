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
// Publisher release and license verified against the Commons file and its original source.
const independent=[
 {file:'File:PENDATANG (2023) full movie.webm',title:'Pendatang',releaseYear:2023,publisher:'Kuman Pictures',license:'CC BY 3.0',duration:5902,transcode:true,mirrorYoutubeId:'yI50AwTDpiU'},
 {file:'File:Ali Ayman - Because of Him (2021).webm',title:'بسببه · Because of Him',releaseYear:2021,publisher:'Ali Ayman',license:'CC BY 3.0'},
 {file:'File:RavenRugosa - Understories (2025).ogv',title:'Understories',mirrorYoutubeId:'-DO4rtwHBCY',releaseYear:2025,publisher:'ravenRugosa',license:'CC BY 3.0',transcode:true},
 {file:'File:Renato Rodriguez - Atormentados (2025).ogv',title:'Tormented (Atormentados)',mirrorYoutubeId:'Iya8BgtVBG8',releaseYear:2025,publisher:'Renato Rodriguez',license:'CC BY 3.0',transcode:true},
 {file:'File:Destiny Zukevich et al. - Jeremy (2024).webm',title:'Jeremy',mirrorYoutubeId:'ybQ0IFn4_7g',releaseYear:2024,publisher:'Destiny Zukevich, Angelica Gallegos, and Brianna Vela',license:'CC BY 3.0'},
 {file:'File:William Espada - Light and Freedom (2024).webm',title:'Light and Freedom',mirrorYoutubeId:'1mQv3-fOFwg',releaseYear:2024,publisher:'William Espada',license:'CC BY 3.0'},
 {file:"File:Nádia Correia - It's a New Day! (2023).webm",title:"It's a New Day!",mirrorYoutubeId:'WR61ZNCRM6o',releaseYear:2023,publisher:'Nádia Correia',license:'CC BY 3.0'},
 {file:'File:Sol Levante.webm',title:'Sol Levante',releaseYear:2020,publisher:'Netflix and Production I.G',license:'CC BY 4.0',group:'anime-movies',transcode:true},
];
const commonsLicenses={'CC BY 3.0':'https://creativecommons.org/licenses/by/3.0/','CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/'};
function studioWork(title,year){
 const name=String(title||'').normalize('NFKC').toLowerCase();
 const result=approved.find(([,label,y])=> (!year||Number(year)===y) &&
 (name===label.toLowerCase()||name.startsWith(label.toLowerCase()+' -')||name.startsWith(label.toLowerCase()+' –')));
 return result?{title:result[1],year:result[2],key:'blender-open:'+result[2]+':'+result[1].toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'')}:null;
}
async function request(url){const r=await fetch(url,{headers:{'User-Agent':'SaudiBytePreview/1.0 (public licensed film catalogue; https://saudi-byte.vercel.app/)','Accept':'application/json'},signal:AbortSignal.timeout(9000),redirect:'error'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()}
function webTranscode(original){
 const url=new URL(original);
 const name=url.pathname.split('/').at(-1);
 url.pathname=url.pathname.replace('/wikipedia/commons/','/wikipedia/commons/transcoded/')+'/'+name+'.480p.vp9.webm';
 return url.href;
}
async function commons(){
 const works=approved.map(([file,title,releaseYear,mirrorYoutubeId])=>({
  file,title,releaseYear,mirrorYoutubeId,publisher:'Blender Foundation',license:'CC BY 4.0',
  workKey:studioWork(title,releaseYear).key
 })).concat(independent);
 const lookup=new Map(works.map(work=>[work.file,work]));
 const url=new URL(COMMONS+'/w/api.php');
 for(const [key,value] of Object.entries({action:'query',format:'json',formatversion:'2',prop:'imageinfo',
  iiprop:'url|mime|extmetadata|size',iiurlwidth:'320',titles:[...lookup.keys()].join('|')}))url.searchParams.set(key,value);
 const result=await request(url);
 if(!Array.isArray(result.query?.pages))throw Error('invalid Commons response');
 const rows=[];
 const seen=new Set();
 for(const page of result.query.pages){
  const work=lookup.get(page.title);
  if(!work)continue;
  seen.add(page.title);
  const asset=page.imageinfo?.[0];
  const original=cleanWikimedia(asset?.url,'video');
  if(!original||forbidden.test(page.title))continue;
  // Commons reports the reviewed Ogg videos as application/ogg.
  const oggVideo=work.transcode&&work.file.endsWith('.ogv')&&asset.mime==='application/ogg';
  if(!oggVideo&&!/^video\/(?:webm|ogg|mp4)$/.test(asset.mime||''))continue;
  const license=asset.extmetadata?.LicenseShortName?.value;
  if(license!==work.license)continue;
  const media=work.transcode?webTranscode(original):original;
  const id='wikimedia:'+page.pageid;
  const group=work.group||'movies';
  const image=cleanWikimedia(asset.thumburl,'thumb');
  const sampleEpisode={id,provider:'wikimedia',title:work.title,publisher:work.publisher,group,
   src:'/nexus/open-film-player.html?file='+encodeURIComponent(media),thumbnail:image,license,
   licenseUrl:commonsLicenses[license],mirrorYoutubeId:work.mirrorYoutubeId||undefined,
   sourceUrl:COMMONS+'/wiki/'+encodeURIComponent(page.title.replaceAll(' ','_')),releaseYear:work.releaseYear,duration:work.duration,short:!work.duration};
  rows.push({id,provider:'wikimedia',title:work.title,publisher:work.publisher,group,releaseYear:work.releaseYear,
   image,count:1,individual:true,workKey:work.workKey||id,sampleEpisode,sourceEligible:true});
 }
 return {rows,sourceStatus:seen.size===works.length?'connected':'partial',
  diagnostics:{checked:seen.size,accepted:rows.length}};
}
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
