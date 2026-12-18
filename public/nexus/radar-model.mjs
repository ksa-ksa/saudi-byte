import {publishers} from './rc6-publishers.mjs';
import icons from './rc6-icons.mjs';
const paths={
 GTA5Mods:/^https:\/\/www\.gta5-mods\.com\/scripts\/[\w-]+$/,
 Thunderstore:/^https:\/\/thunderstore\.io\/c\/[\w-]+\/p\/[\w-]+\/[\w-]+\/$/,
 Modrinth:/^https:\/\/modrinth\.com\/mod\/[\w-]+$/,
 ModDB:/^https:\/\/www\.moddb\.com\/mods\/[\w-]+$/,
 Nexus:/^https:\/\/www\.nexusmods\.com\/[\w-]+\/mods\/\d+$/,
 CurseForge:/^https:\/\/www\.curseforge\.com\/[\w-]+\/[\w-]+\/[\w-]+$/
};
const direct=new Map(publishers.map(x=>[x.id,x.url]));
export function valid(x){
 return !!(x&&((direct.has(x.id)&&direct.get(x.id)===x.url)||(Object.prototype.hasOwnProperty.call(paths,x.source)&&paths[x.source].test(x.url)))&&typeof x.id==="string"&&x.id.startsWith(x.source+':')&&x.game&&x.name&&Number.isFinite(Date.parse(x.updated))&&
 (!x.video||/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(x.video))&&
 (!x.image||/^https:\/\/(cdn\.modrinth\.com|[gc]cdn\.thunderstore\.io|mediafilez\.forgecdn\.net)\/[\w./%-]+\.(webp|png|jpe?g)$/i.test(x.image)));
}
export function ranked(rows,order='trend'){
 const metric=x=>order==='updated'?Date.parse(x.updated):order==='downloads'?x.downloads:order==='popular'?x.likes:x.rate;
 return [...rows].sort((a,b)=>(metric(b)??-1)-(metric(a)??-1)||(order==="trend"&&a.rate!=null&&b.rate!=null?(b.likes??-1)-(a.likes??-1):0)||(b.downloads??-1)-(a.downloads??-1)||Date.parse(b.updated)-Date.parse(a.updated)||a.id.localeCompare(b.id));
}
const aliases={'GTA V':'قراند جاتا جي تي اي gta 5 gta5 grand theft auto','Skyrim Special Edition':'سكايرم سكايريم','The Witcher 3':'ويتشر ذا ويتشر','Red Dead Redemption 2':'ريد ديد ريد ديد ريدمبشن rdr2','Cyberpunk 2077':'سايبربنك سايبر بانك','Fallout 4':'فال اوت فالاوت','Minecraft':'ماينكرافت'};
Object.assign(aliases,{'Valheim':'فالهايم','Lethal Company':'ليثال كومباني','Risk of Rain 2':'ريسك اوف رين','Half-Life':'هاف لايف','Dyson Sphere Program':'دايسون','hollow knight silksong':'هولو نايت سيلكسونغ','R.E.P.O.':'ريبو repo','ReSkate':'ريسكيت','Project Eclipse':'بروجكت اكليبس'});
const norm=v=>String(v).normalize('NFKC').toLowerCase().replace(/[إآأ]/g,'ا').replace(/[ً-ْـ]/g,'').replace(/[^a-z0-9ء-ي]+/g,' ').trim();
export const matches=(x,q)=>{const hay=norm([x.name,x.game,aliases[x.game],x.publisher,x.source,x.ar,x.en].join(' '));return norm(q).split(' ').every(k=>hay.includes(k))};
export function bySource(rows,order){
 if(order==='updated')return ranked(rows,order);
 const groups=new Map();
 for(const x of rows){if(!groups.has(x.source))groups.set(x.source,[]);groups.get(x.source).push(x)}
 return [...groups.keys()].sort().flatMap(s=>ranked(groups.get(s),order));
}


export function uniqueMods(rows){
 const ids=new Set(),urls=new Set(),works=new Map();
 return rows.filter(x=>{
  const key=norm(x.game)+'|'+norm(x.name),prior=works.get(key);
  if(ids.has(x.id)||urls.has(x.url)||prior&&prior.source!==x.source&&
    (!prior.publisher||!x.publisher||norm(prior.publisher)===norm(x.publisher)))return false;
  ids.add(x.id);urls.add(x.url);works.set(key,x);return true;
 });
}
export function listing(x,proof,now=Date.now()){
 if(!valid(x))return null;
 if(x.source==='Modrinth'&&!x.catalogIcon&&proof?.icons?.[x.id])x={...x,catalogIcon:proof.icons[x.id]};
 const at=proof?.[x.id];
 if(!at?.failed&&x.reviewed&&x.state==='pending'&&at?.url===x.url&&at.at>Math.max(x.linkChecked||0,x.linkAttempt||0)&&at.at<=now&&now-at.at<86400000)
  return {...x,state:'active',linkChecked:at.at,rate:null};
 if(x.state==='active'&&(!(x.linkChecked||x.checked)||(x.linkChecked||x.checked)>now+60000||now-(x.linkChecked||x.checked)>=86400000))
  return {...x,state:'pending',rate:null};
 return x;
}
export async function pageChecks(){
 if(typeof location==='undefined'||location.hostname!=='127.0.0.1')return {};
 try{const r=await fetch('/nexus/rc6-checks.json',{cache:'no-store',redirect:'error',credentials:'omit',signal:AbortSignal.timeout(2500)});return r.ok?await r.json():{}}catch{return {}}
}

export const modArt={
 'ABSoftware:RDR2':['scripting','/nexus/mod-icons/rc6-hook.svg'],
 'Modrinth:36nRIySD':['utility','/nexus/mod-icons/rc6-camera.svg'],
 'REDmodding:CET':['scripting','/nexus/mod-icons/rc6-scripting.svg'],
 'AFKMods:1765':['fixes','/nexus/mod-icons/rc6-fixes.svg'],
 'AFKMods:1888':['fixes','/nexus/mod-icons/rc6-interface.svg'],
 'Steam Workshop:3715385430':['gameplay','/nexus/mod-icons/rc6-textures.svg'],
 "GTA5Mods:enable-all-interiors-wip": [
  "exploration",
  "/nexus/mod-icons/rc6-exploration.svg"
 ],
 "Nexus:skyrimspecialedition/12604": [
  "interface",
  "/nexus/mod-icons/rc6-interface.svg"
 ],
 "Nexus:cyberpunk2077/107": [
  "scripting",
  "/nexus/mod-icons/rc6-scripting.svg"
 ],
 "Nexus:reddeadredemption2/322": [
  "survival",
  "/nexus/mod-icons/rc6-survival.svg"
 ],
 "Nexus:fallout4/4598": [
  "fixes",
  "/nexus/mod-icons/rc6-fixes.svg"
 ],
 "Nexus:witcher3/9963": [
  "textures",
  "/nexus/mod-icons/rc6-textures.svg"
 ],
 "CurseForge:238222": [
  "utility",
  "/nexus/mod-icons/rc6-utility.svg"
 ],
 "Modrinth:P7dR8mSH": [
  "library",
  "/nexus/mod-icons/fabric-api.png"
 ]
};

export function artwork(x){
 if(x.image&&valid(x))return x.image;
 if(x.source==='Modrinth'){
  const id=x.id.slice(9),icon=x.catalogIcon||icons[x.id];
  if(typeof icon==='string'&&icon.startsWith('https://cdn.modrinth.com/data/'+id+'/')&&icon.split('/').length===6&&/^[a-z0-9_.%-]+\.(png|gif|webp|jpe?g)$/i.test(icon.split('/').pop()))return icon;
 }
 if(x.source==='Thunderstore'&&valid(x)&&/^\d+\.\d+\.\d+$/.test(x.version)){
  const [, , , , , ,owner,name]=x.url.split('/');
  return 'https://ccdn.thunderstore.io/live/repository/icons/'+owner+'-'+name+'-'+x.version+'.png';
 }
 return icons[x.id]||null;
}

export function supplement(proof,known=[]){
 const ids=new Set(known.map(x=>x.id));
 return publishers.filter(x=>!ids.has(x.id)).map(x=>{
  const check=proof?.[x.id];
  const fresh=check?.url===x.url&&check.at>x.checked;
  return {...x,linkChecked:fresh?check.at:x.checked,state:fresh&&check.failed?'pending':'active'};
 });
}
export function listings(data,proof){
 const core=[...data.items,...data.extra||[],...data.pending||[]];
 const all=[...core,...supplement(proof,[...core,...data.archive||[]])].map(x=>listing(x,proof)).filter(x=>x&&x.checked<=Date.now()+60000);
 const active=uniqueMods(all.filter(x=>x.state==='active'));
 const shown=new Set(active.map(x=>x.game+'|'+x.name));
 return [...active,...uniqueMods(all.filter(x=>x.state==='pending'&&!shown.has(x.game+'|'+x.name)))];
}
