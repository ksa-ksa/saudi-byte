// Navigation is selected from user intent and fixed public routes. Model text
// and catalogue records cannot choose a destination.
const routes=Object.freeze({
  movies:{label:'Movies',hash:'#section=movies&view=movie'},
  series:{label:'Series',hash:'#section=movies&view=series'},
  anime:{label:'Anime Information',hash:'#section=anime'},
  builds:{label:'PC builds',hash:'#section=lab&tool=sb-builder'},
  watch:{label:'Official Watch',hash:'#section=movies'},
  games:{label:'Games',hash:'#section=games'},
  apps:{label:'Software and downloads',hash:'#section=apps'},
  health:{label:'Device health',hash:'#section=health'},
  tv:{label:'Live TV',hash:'#section=tv'}
});
const synonyms={
  movies:/^(?:movies?|films?|movie information|movie catalogue|الأفلام|افلام)$/,
  series:/^(?:series|tv shows|series information|المسلسلات)$/,
  anime:/^(?:anime|anime information|الأنمي|الانمي)$/,
  builds:/^(?:pc builds?|computer builds?|pc builder|build a pc|تجميعات الكمبيوتر|بناء تجميعة)$/,
  watch:/^(?:official watch|watch library|entertainment|المشاهدة)$/,
  games:/^(?:games|الألعاب)$/,
  apps:/^(?:software(?: and downloads)?|apps|البرامج)$/,
  health:/^(?:device health|صحة الجهاز)$/,
  tv:/^(?:live tv|التلفزيون المباشر)$/
};
const normalize=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();

function sectionId(text){return Object.keys(synonyms).find(id=>synonyms[id].test(text));}

function intent(question){
  const text=question.trim().replace(/[?!.,؟]+$/u,'');
  const query=normalize(text);
  if(/\b(?:gpt\s*4|which model|what model|are you chatgpt)\b|ما النموذج/i.test(query))return {kind:'model'};
  if(/\bfamily (?:and )?kids\b|العائلة والأطفال/i.test(query))return {kind:'family'};
  const candidate=query.replace(/^(?:(?:please )?(?:can you |could you )?(?:open|show me|go to|take me to) |(?:do you have|is there|are there|where is|where can i find) |(?:افتح|وين|هل يوجد) )/,'')
    .replace(/^(?:a |the |قسم )/,'').replace(/ (?:here|on saudi byte|on this site|section|please|for me)$/,'')
    .replace(/ section$/,'');
  const section=sectionId(candidate);
  if(section)return {kind:'section',section};
  if(/^(?:please )?(?:can you |could you )?(?:open|go to|take me to|افتح) /i.test(query)||
    /^(?:do you have|is there|are there) .+ section\b/i.test(query))return {kind:'unknownSection'};
  const media=text.match(/^(?:(?:please )?(?:find|search for|look up)|(?:can|where can) i watch|do you have|is (?:there|the title)|is)\s+(.+?)(?:\s+(?:available|listed|streaming|on saudi byte|here|in the catalog(?:ue)?))*$/i);
  if(!media)return null;
  const original=media[1].replace(/^(?:the )?/i,'').trim();
  const typed=original.match(/^(movie|film|series|tv show|anime)\s+(.+)$/i);
  if(!typed&&!/^(?:can i watch|where can i watch|do you have)\s/i.test(text))return null;
  const title=(typed?.[2]??original).replace(/^["“']|["”']$/g,'').trim();
  if(!title||title.length>80||!normalize(title)||/https?:\/\/|\b(?:admin|api key|password|token)\b/i.test(title))return null;
  const kind=typed?.[1].toLowerCase();
  return {kind:'title',section:kind==='anime'?'anime':/series|tv show/.test(kind||'')?'series':'movies',title,watch:/\bwatch\b|\bavailable\b/i.test(text)};
}

async function readPublic(path,signal,request){
  const response=await request(path,{signal:AbortSignal.any([signal,AbortSignal.timeout(6500)]),redirect:'error'});
  if(!response.ok)throw Error('Catalogue unavailable');
  return response.json();
}

function titles(item){
  return typeof item?.title==='string'?[item.title]:
    [item?.title?.english,item?.title?.romaji,item?.title?.native];
}

export async function answerLinaSite(question,signal,request=fetch){
  const match=intent(question);
  if(!match)return null;
  if(match.kind==='model')return {text:'This voice session uses Groq for conversation, Whisper for transcription, and Kokoro HEART for speech. I cannot verify the exact conversation model from this session.'};
  if(match.kind==='family')return {text:'Family and Kids is not a separate section. Film filters are available in the Movies catalogue.',route:routes.movies};
  if(match.kind==='unknownSection')return {text:'I could not match that to a supported public section on Saudi Byte. I can show Movies, Series, Anime Information, or PC builds.'};
  const route=routes[match.section];
  if(match.kind==='section')return {text:`Yes. ${route.label} is a section you can open here.`,route};

  const query=new URLSearchParams({q:match.title});
  if(match.section!=='anime'){query.set('type',match.section==='movies'?'movie':'series');query.set('lang','en');}
  const catalogue=match.section==='anime'?'/api/sb-anime-catalog':'/api/sb-cinema-catalog';
  const calls=[readPublic(catalogue+'?'+query,signal,request)];
  if(match.watch)calls.push(readPublic('/api/sb-watch-sources',signal,request));
  const [metadata,watch]=await Promise.allSettled(calls);
  signal.throwIfAborted();
  const equal=value=>typeof value==='string'&&normalize(value)===normalize(match.title);
  const catalogueItems=metadata.status==='fulfilled'?
    (match.section==='anime'?metadata.value?.data?.Page?.media:metadata.value?.items):null;
  const item=Array.isArray(catalogueItems)?catalogueItems.find(row=>titles(row).some(equal)):undefined;
  const sources=watch?.status==='fulfilled'&&watch.value?.storage==='supabase'&&watch.value.stale===false?watch.value.collections:null;
  const listing=Array.isArray(sources)?sources.find(row=>row?.sourceEligible===true&&row?.sampleEpisode&&titles(row).some(equal)):undefined;
  const label=(titles(listing??item).find(equal)??match.title).replace(/[\r\n\t]/g,' ').slice(0,100);
  if(listing)return {text:`${label} is listed in Official Watch. I have not verified that the player works right now.`,route:routes.watch};
  if(item)return {text:`${label} is listed in the ${route.label} catalogue. That listing does not confirm that it can be played here.`,route};
  if(!Array.isArray(catalogueItems))return {text:`I could not verify ${label} in the public catalogue right now.`,route};
  return {text:`I found no exact public catalogue match for ${label}. I cannot confirm playback here.`,route};
}
