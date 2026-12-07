import {publicSections,homeSection} from './public-sections.mjs';

// Navigation is selected from user intent and fixed public routes. Model text
// and catalogue records cannot choose a destination.
const routes=Object.freeze({
  ...Object.fromEntries([...publicSections,homeSection].map(([id,,label])=>[id,{label,hash:'#section='+id}])),
  homepage:{label:'Home',hash:'#home'},
  specs:{label:'Specs and drivers',hash:'#section=health&tool=sb-pc'},
  compat:{label:'Game compatibility',hash:'#section=health&tool=sb-compat'},
  hardware:{label:'Hardware comparison',hash:'#section=lab&tool=sb-compare'},
  speed:{label:'Connection speed test',hash:'#page=speed'},
  movies:{label:'Movies',hash:'#section=movies&view=movie'},
  series:{label:'Series',hash:'#section=movies&view=series'},
  builds:{label:'PC builds',hash:'#section=lab&tool=sb-builder'},
  watch:{label:'Official Watch',hash:'#section=movies'}
});
const synonyms={
  homepage:/^(?:home|home page|homepage|الرئيسية|الصفحة الرئيسية)$/,
  lab:/^(?:lab|pc build lab|مختبر الكمبيوتر)$/,
  specs:/^(?:specs(?: and drivers)?|system specs|المواصفات(?: والتعريفات)?)$/,
  compat:/^(?:game compatibility|توافق الألعاب)$/,
  hardware:/^(?:hardware comparison|compare hardware|مقارنة القطع)$/,
  speed:/^(?:connection speed|speed test|internet speed test|سرعة الاتصال|اختبار سرعة الاتصال)$/,
  free:/^(?:free|freebies|free games|الألعاب المجانية)$/,
  guides:/^(?:news|guides|الشروحات|الأخبار)$/,
  trending:/^(?:trending mods|المودات الرائجة)$/,
  mods:/^(?:mod workshop|mods workshop|ورشة المودات)$/,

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

export function normalizeLinaTranscript(text){
  return text.replace(/\bsaudi[ -]+(?:bytes?|bites?|bights?)\b/gi,'Saudi Byte');
}

function sectionId(text){
  return Object.keys(synonyms).find(id=>synonyms[id].test(text))??
    [...publicSections,homeSection].find(row=>row.some(label=>normalize(label)===text))?.[0];
}

function intent(question,previous){
  const text=question.trim()
    .replace(/^(?:(?:hey|hi)\s+)?(?:Lina|لينا)(?:[\s,،:!]+|$)/iu,'')
    .trim().replace(/[?!.,؟]+$/u,'');
  const query=normalize(text);
  if(/^(?:what is saudi byte|tell me about saudi byte|ما هو سعودي بايت|ما سعودي بايت)$/.test(query))return {kind:'about'};
  if(/^(?:what sections(?: do you have)?|list (?:the )?(?:public )?sections|(?:what are )?(?:the )?site sections|أقسام الموقع|ما أقسام الموقع)(?: (?:on|at) saudi byte)?$/.test(query))return {kind:'sections'};
  if(/^(?:run (?:a )?(?:browser|device|pc) check|check my (?:pc|device|browser)|check my (?:pc |device )?performance|افحص(?:ي)? جهازي|فحص الجهاز|افحص أداء جهازي)$/.test(query))return {kind:'browserCheck'};
  if(/^(?:please )?(?:can you |could you )?(?:run|perform|do) (?:a )?(?:browser |device |pc )?health check (?:on |for )?(?:my|this) (?:computer|pc|device)(?: (?:and|then|analyze|show) .*)?$/.test(query))return {kind:'browserCheck'};
  if(/^(?:please )?(?:(?:what|which) (?:movies|films) (?:are )?(?:(?:currently |now )?available to watch|can i watch)|(?:show|list)(?: me)? (?:the )?(?:movies|films) (?:available to watch|i can watch))(?: (?:on saudi byte|on this site|here))?(?: (?:show|list) (?:me )?the results)?$/.test(query))return {kind:'watchMovies'};
  if(/^(?:(?:open|show) (?:the )?)?(?:crash diagnosis|black box|blackbox|مركز تشخيص الأعطال|تشخيص الأعطال)$/.test(query)||query==='افتح مركز تشخيص الأعطال')return {kind:'crash'};
  if(/\b(?:cpu temperature|gpu temperature|administrator password|system event logs)\b|حرارة المعالج|كلمة مرور المسؤول/.test(query))return {kind:'browserLimit'};
  if(previous?.kind==='title'&&/^(?:can i watch (?:it|that)(?: here)?|(?:is|can) (?:it|that) (?:available|streaming)|هل أستطيع مشاهدته|هل يمكن مشاهدته)$/.test(query))return {...previous,watch:true};
  if(previous?.kind==='section'&&/^(?:open (?:it|that)|take me there|افتحه|افتح ذلك القسم)$/.test(query))return previous;
  const recommend=text.match(/^(?:(?:please )?(?:recommend|suggest)(?: me)? (?:a few |some |an? )?(?:(action|comedy|drama|horror|romance|thriller|animation|documentary|science fiction) )?(?:movies?|films?)(?: (?:on|in|from) (?:the (?:site|catalogue|catalog)|Saudi Byte)| here)|(?:رشح(?:ي)?|اقترح(?:ي)?)(?: لي)? (?:فيلم(?:ًا)?|أفلام(?:ًا)?) (?:على|من) (?:الموقع|سعودي بايت|الكتالوج))$/i);
  if(recommend)return {kind:'recommend',genre:recommend[1]?.toLowerCase()};
  if(/\b(?:gpt\s*4|which model|what model|are you chatgpt)\b|ما النموذج/i.test(query))return {kind:'model'};
  if(/\bfamily (?:and )?kids\b|العائلة والأطفال/i.test(query))return {kind:'family'};
  const candidate=query.replace(/^(?:(?:please )?(?:can you |could you )?(?:open|show me|go to|take me to) |(?:do you have|is there|are there|where is|where can i find) |(?:افتحي?|انتقل(?:ي)? إلى|وين|هل يوجد) )/,'')
    .replace(/^(?:a |the |قسم )/,'').replace(/ (?:here|on saudi byte|on this site|section|please|for me|على سعودي بايت|في الموقع)$/,'')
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

function officialFilmTitles(snapshot){
  const vault=snapshot.screeningVault;
  const stored=Date.parse(vault?.validUntil)>Date.now()&&Array.isArray(vault.collections)?vault.collections:[];
  const additional=Array.isArray(snapshot.collections)?snapshot.collections:[];
  const observed=new Map();
  for(const row of [...stored,...additional]){
    if(row?.sourceEligible!==true||row.individual!==true||!row.sampleEpisode?.id||
      row.sampleEpisode.short||row.sampleEpisode.isEpisode)continue;
    const groups=Array.isArray(row.groups)?row.groups:[row.group];
    if(!groups.some(group=>group==='movies'||group==='anime-movies'))continue;
    const title=typeof row.title==='string'?row.title.replace(/[\r\n\t]/g,' ').trim().slice(0,100):'';
    const key=normalize(title);
    if(key&&!observed.has(key))observed.set(key,title);
  }
  return [...observed.values()].slice(0,10);
}

const routeArabic=new Map([
  ...[...publicSections,homeSection].map(([,ar,en])=>[en,ar]),
  ['Home','الرئيسية'],['Specs and drivers','المواصفات والتعريفات'],['Game compatibility','توافق الألعاب'],
  ['Hardware comparison','مقارنة القطع'],['Connection speed test','اختبار سرعة الاتصال'],
  ['Movies','الأفلام'],['Series','المسلسلات'],['Official Watch','المشاهدة الرسمية']
]);

export function renderLinaSiteControls(site,{dialog,chat,after,isCurrent=()=>dialog.open}){
  const messageBody=after?.closest('.sbi-message-body');
  const place=node=>messageBody?messageBody.append(node):after?after.after(node):chat.append(node);
  const document=dialog.ownerDocument;
  const bilingual=(element,ar,en)=>{
    element.dataset.copyAr=ar;
    element.dataset.copyEn=en;
    element.textContent=document.documentElement.lang==='ar'?ar:en;
  };
  if(site.route){
    const link=document.createElement('a');
    link.href=site.route.hash;
    bilingual(link,'افتح '+(routeArabic.get(site.route.label)??site.route.label),'Open '+site.route.label);
    place(link);
  }
  if(!site.action)return;
  const button=document.createElement('button');
  button.type='button';
  button.className='lina-action';
  const isCheck=site.action.tool==='browser-check';
  bilingual(button,isCheck?'ابدأ فحص المتصفح':'افتح تشخيص الأعطال',site.action.label);
  button.addEventListener('click',async()=>{
    if(!isCurrent())return;
    button.disabled=true;
    const detail={tool:site.action.tool};
    dialog.dispatchEvent(new CustomEvent('lina-confirmed-device-tool',{detail}));
    if(!isCheck)return;
    const report=document.createElement('pre');
    report.setAttribute('aria-live','polite');
    bilingual(report,'جاري فحص المتصفح…','Running browser check…');
    button.after(report);
    try{
      const result=await detail.result;
      if(result){
        delete report.dataset.copyAr;
        delete report.dataset.copyEn;
        report.textContent=result;
      }else bilingual(report,'لم يكتمل فحص المتصفح.','The browser check did not complete.');
    }catch{
      bilingual(report,'لم يكتمل فحص المتصفح.','The browser check did not complete.');
    }
    chat.scrollTop=chat.scrollHeight;
  },{once:true});
  place(button);
}

export async function answerLinaSite(question,signal,request=fetch,previous){
  const match=intent(question,previous);
  if(!match)return null;
  const arabic=/\p{Script=Arabic}/u.test(question);
  if(match.kind==='about')return {
    text:'Saudi Byte is a site for games, software, PC tools and entertainment catalogues. I can show the public sections or help you find a title.',
    route:routes.home
  };
  if(match.kind==='sections')return {text:'Saudi Byte has these public sections: '+[...publicSections,homeSection].map(([,ar,en])=>/\p{Script=Arabic}/u.test(question)?ar:en).join(', ')+'.'};
  if(match.kind==='browserCheck')return {
    text:arabic
      ?'أقدر أفحص المعلومات المتاحة من متصفحك بعد موافقتك، ومنها الأنوية المنطقية والذاكرة التقريبية والرسومات وزمن الاتصال بسعودي بايت.'
      :'With your confirmation I can run the site’s browser check for logical threads, approximate memory, WebGL support, site storage and latency to Saudi Byte. System temperatures and protected readings are unavailable.',
    action:{tool:'browser-check',label:'Run browser check'}
  };
  if(match.kind==='crash')return {
    text:'The crash diagnosis tool can analyze a report you choose to provide. Review it for sensitive information before sharing it. No system scan has run.',
    action:{tool:'crash-diagnosis',label:'Open crash diagnosis'}
  };
  if(match.kind==='browserLimit')return {text:arabic
    ?'المتصفح ما يقدر يقرأ حرارة المعالج أو بطاقة الرسومات أو سجلات النظام المحمية. ما تحتاج تعطي صلاحيات مسؤول.'
    :'The browser cannot read CPU or GPU temperatures or protected system logs. You do not need to provide an administrator password.'};
  if(match.kind==='watchMovies'){
    const route=routes.watch;
    try{
      const snapshot=await readPublic('/api/sb-watch-sources',signal,request);
      if(snapshot?.storage!=='supabase'||snapshot.stale!==false)throw Error('No fresh public watch snapshot');
      const films=officialFilmTitles(snapshot);
      return {text:films.length
        ?'These films are listed in Saudi Byte Official Watch with an eligible source:\n'+films.join('\n')+'\nPlayback may vary by provider.'
        :'No films with an eligible source appear in the current Official Watch snapshot.',route};
    }catch{
      signal.throwIfAborted();
      return {text:'I could not verify the current Official Watch film list.',route};
    }
  }
  if(match.kind==='recommend'){
    const route=routes.movies;
    try{
      const data=await readPublic('/api/sb-cinema-catalog?type=movie&lang=en&mode=popular',signal,request);
      if(!Array.isArray(data?.items))throw Error('Invalid catalogue');
      const items=data.items.filter(row=>row&&(!match.genre||[row.genre,...(Array.isArray(row.genres)?row.genres:[])].some(genre=>normalize(genre)===match.genre)));
      const titles=[...new Set(items.map(row=>typeof row?.title==='string'?row.title.replace(/[\r\n\t]/g,' ').trim().slice(0,100):'').filter(Boolean))].slice(0,4);
      return {text:titles.length?'From the Saudi Byte film catalogue: '+titles.join(', ')+'. A catalogue listing does not confirm streaming.':'I could not find matching films in the current catalogue results.',route};
    }catch{
      signal.throwIfAborted();
      return {text:'I could not reach the public film catalogue right now.',route};
    }
  }
  if(match.kind==='model')return {text:'This voice session uses Groq for conversation, Whisper for transcription, and Kokoro HEART for speech. I cannot verify the exact conversation model from this session.'};
  if(match.kind==='family')return {text:'Family and Kids is not a separate section. Film filters are available in the Movies catalogue.',route:routes.movies};
  if(match.kind==='unknownSection')return {text:'I could not match that to a supported public section on Saudi Byte. Ask me to list the public sections.',unmatchedSection:true};
  const route=routes[match.section];
  if(match.kind==='section')return {
    text:`${route.label} is available.`,
    route,context:match
  };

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
  if(listing)return {text:`${label} is listed in Official Watch. I have not verified that the player works right now.`,route:routes.watch,context:match};
  if(item)return {text:`${label} is listed in the ${route.label} catalogue. That listing does not confirm that it can be played here.`,route,context:match};
  if(!Array.isArray(catalogueItems))return {text:`I could not verify ${label} in the public catalogue right now.`,route,context:match};
  return {text:`I found no exact public catalogue match for ${label}. I cannot confirm playback here.`,route,context:match};
}
