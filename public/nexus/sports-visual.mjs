// Shared football artwork. Only use the provider's known public image host.
function safeImage(value){try{const u=new URL(value);return u.protocol==='https:'&&(u.hostname==='media.api-sports.io'||u.hostname==='a.espncdn.com')&&!u.port&&!u.username&&!u.password&&(u.hostname==='a.espncdn.com'?/^\/i\/teamlogos\/soccer\/500\/[0-9]+\.png$/.test(u.pathname):/^\/(?:football\/(?:teams|leagues)\/[0-9]+\.png|flags\/[a-z0-9_-]+\.(?:svg|png))$/i.test(u.pathname))&&!u.search&&!u.hash?u.href:''}catch{return ''}}
const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt)e.textContent=txt;return e};
function emblem(url,name,kind){const e=make('span','sb-sport-emblem '+kind),initial=make('span','sb-sport-initial',kind==='flag'?'🌐':String(name||'FC').trim().split(/\s+/).slice(0,2).map(x=>Array.from(x)[0]||'').join('').toUpperCase().slice(0,3)||'FC');e.setAttribute('aria-hidden','true');e.append(initial);const safe=safeImage(url);if(safe){const img=make('img');img.alt='';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.addEventListener('load',()=>{e.classList.add('has-image')},{once:true});img.addEventListener('error',()=>{img.remove();e.classList.remove('has-image')},{once:true});img.src=({"https://a.espncdn.com/i/teamlogos/soccer/500/21964.png":"/review-art/team-21964.png","https://a.espncdn.com/i/teamlogos/soccer/500/22022.png":"/review-art/team-22022.png","https://a.espncdn.com/i/teamlogos/soccer/500/8346.png":"/review-art/team-8346.png"})[safe]||safe;e.append(img)}return e}
export function team(name,url){const e=make('span','sb-sport-team'),label=make('b','sb-sport-name',name);label.dir='auto';e.append(emblem(url,name,'team-crest'),label);return e}
export function league(x,compact=false){const e=make('span','sb-sport-league');const label=make('span','sb-sport-league-name',compact?x.league:[x.country,x.league].filter(Boolean).join(' · '));label.dir='auto';e.append(emblem(x.countryFlag,x.country,'flag'),emblem(x.leagueLogo,x.league,'league-crest'),label);return e}
export function watermark(x){const e=make('span','sb-sport-watermark');e.setAttribute('aria-hidden','true');const safe=safeImage(x.leagueLogo)||safeImage(x.countryFlag);if(safe){const img=make('img');img.alt='';img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';img.onerror=()=>img.remove();img.src=safe;e.append(img)}return e}
export function stateClass(x){return x.state==='live'?'is-live':x.state==='finished'?'is-finished':x.state==='scheduled'?'is-scheduled':'is-other'}
export function statusLabel(x,t){const map={PST:['مؤجلة','Postponed'],CANC:['ملغاة','Cancelled'],SUSP:['معلقة','Suspended'],ABD:['متوقفة','Abandoned'],TBD:['الموعد غير محدد','Time TBD'],INT:['متوقفة مؤقتًا','Interrupted']};return x.state==='live'?t('جارية حسب آخر تحديث','In progress at last update'):x.state==='finished'?t('انتهت','Finished'):x.state==='scheduled'?t('قادمة','Upcoming'):map[x.status]?t(...map[x.status]):t('الحالة غير مؤكدة','Status unconfirmed')}
export function featuredPriority(x,favorites=[]){const major=new Set([2,3,4,5,9,15,39,45,61,78,135,140,143,307,305,301,233,529,848]);return (favorites.some(f=>[x.homeId,x.awayId].includes(f.id))?1000:0)+(x.state==='live'?100:x.state==='scheduled'?65:x.state==='finished'?20:0)+(/saudi/i.test(x.country)?65:0)+(major.has(x.leagueId)?45:0)}

const excludedCountries=new Set(['united arab emirates','qatar','kuwait','bahrain','oman','iraq','egypt','morocco','algeria','tunisia','libya','sudan','jordan','lebanon','palestine','syria','yemen','mauritania','somalia','djibouti','comoros','united arab emirates','uae']);
export function sportsRegion(x){const c=String(x.country||'').toLowerCase().replace(/-/g,' ').trim();if(c==='saudi arabia'||c==='saudi'||c==='sa'||c==='السعودية'||/saudi pro league|roshn/i.test(x.league||''))return 'saudi';return excludedCountries.has(c)?'excluded':'world'}

const riyadhDate = new Intl.DateTimeFormat('en-CA',{
 timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'
});
export function riyadhMatchDay(value=new Date()){
 if(!Number.isFinite(value.getTime()))return '';
 const parts=Object.fromEntries(riyadhDate.formatToParts(value).map(({type,value})=>[type,value]));
 return [parts.year,parts.month,parts.day].join('-');
}

// A saved score can report the state at fetch time, but must not present a live badge.
export function matchPresentation(row, data, say){
 const saved=data?.snapshot||data?.stale;
 if(saved&&row.state==='live')return {state:'is-saved',label:say('كانت جارية وقت الجلب','In play when fetched')};
 if(saved&&row.state==='scheduled'&&Date.parse(row.date)<=Date.now())return {state:'is-saved',label:say('الموعد المحفوظ','Saved kickoff')};
 const minute=row.state==='live'&&Number.isInteger(row.minute)?" · "+row.minute+"'":'';
 return {state:stateClass(row),label:statusLabel(row,say)+minute};
}
