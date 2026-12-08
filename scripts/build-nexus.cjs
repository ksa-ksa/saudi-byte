'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {buildSync} = require('esbuild');
const root = path.resolve(__dirname,'..');
const publicDir = path.join(root,'public');
const artifacts = path.join(publicDir,'nexus');
const classic = path.join(publicDir,'classic.html');
const homepage = path.join(publicDir,'index.html');
const isProduction = process.env.VERCEL_ENV === 'production';
if(process.env.VERCEL_ENV==='preview')execFileSync(process.execPath,['scripts/build-lina-heart.mjs'],{
  cwd:root,stdio:'inherit',timeout:45000
});
execFileSync(process.execPath,['--input-type=module','-e',`import assert from 'node:assert/strict';import {identify,diagnosis} from './nexus/blackbox-pro.mjs';assert.equal(identify('0x00000116')[0].id,'VIDEO_TDR_FAILURE');assert.equal(identify('0xC0000005')[0].id,'0xC0000005');assert(identify('DXGI_ERROR_DEVICE_HUNG').some(x=>x.id==='DXGI_ERROR_DEVICE_REMOVED'));assert(identify('GAME_FILES\\nNETWORK_TIMEOUT').length===2);assert.equal(identify('normal application startup').length,0);assert(diagnosis('unknown',true).includes('No known signature'));assert(diagnosis('0x80070005').includes('رفض الوصول'));console.log('BLACK BOX PRO rule tests passed');`],{cwd:root,stdio:'inherit'});


fs.rmSync(artifacts,{recursive:true,force:true});
fs.mkdirSync(path.join(artifacts,'extension'),{recursive:true});
fs.cpSync(path.join(root,'nexus','design-art'),path.join(artifacts,'design-art'),{recursive:true});
for(const asset of ['eclipse.webp','eclipse-mobile.webp','sb.svg','nexus.css','omni.css','lina-orb.css','intelligence.css','intelligence-message.mjs','intelligence-lina.webp','intelligence-majed.webp','intelligence-sb.webp','lina-orb.js','lina-composer.js','lina-realtime.mjs','lina-site.mjs','public-sections.mjs','omni-voice.js','omni-pcm.js','section.css','reference-layout.css','design-preview.css','reference-brand.png','reference-lockup.png','reference-warrior.png','reference-scene.webp','reference-scene-mobile.webp','cairo-arabic.woff2','cairo-OFL.txt','brand-reference.svg','crown-reference.svg','hero-reference-wide.svg','hero-reference-mobile.svg','hero-full-body.svg','hero-cinematic-wide.svg','hero-cinematic-mobile.svg'])fs.copyFileSync(path.join(root,'nexus',asset),path.join(artifacts,asset));
for(const asset of ['store.html','store.css','store.js','sports.html','sports.css','sports-visual.css'])fs.copyFileSync(path.join(root,'nexus',asset),path.join(artifacts,asset));
buildSync({entryPoints:[path.join(root,'nexus','sports.js')],outfile:path.join(artifacts,'sports.js'),bundle:true,minify:true,target:'es2022'});
execFileSync(process.execPath,['--check',path.join(artifacts,'sports.js')]);
execFileSync(process.execPath,['--check',path.join(root,'api','sb-sports-live.js')]);
execFileSync(process.execPath,['-e',`const a=require('node:assert/strict'),{normalize}=require('./api/sb-sports-live.js');a.equal(normalize({}),null);const row={fixture:{id:1,date:'2026-12-05T12:00:00Z',status:{short:'NS'}},teams:{home:{id:1,name:'A'},away:{id:2,name:'B'}},goals:{home:null,away:null}};a.equal(normalize(row).homeGoals,null);a.equal(normalize(row).state,'scheduled');row.teams.home.logo='https://media.api-sports.io/football/teams/1.png';row.teams.away.logo='https://evil.example/1.png';row.league={id:39,logo:'https://media.api-sports.io/football/leagues/39.png',flag:'https://media.api-sports.io/flags/gb.svg'};a.equal(normalize(row).homeLogo,row.teams.home.logo);a.equal(normalize(row).awayLogo,'');a.equal(normalize(row).leagueId,39);a.equal(normalize(row).countryFlag,row.league.flag);row.fixture.status.short='2H';a.equal(normalize(row).state,'live');a.deepEqual(require('./api/sb-sports-live.js').details({}),{events:[],lineups:[],statistics:[]});console.log('SPORTS data normalization checks passed')`],{cwd:root,stdio:'inherit'});
for(const asset of ['speed-pro.html','speed-pro.css','speed-pro.js'])fs.copyFileSync(path.join(root,'nexus',asset),path.join(artifacts,asset));
execFileSync(process.execPath,['--check',path.join(artifacts,'speed-pro.js')]);
const speedHero=Buffer.from(fs.readFileSync(path.join(root,'nexus','speed-hero.webp.b64'),'utf8').trim(),'base64');
if(require('node:crypto').createHash('sha256').update(speedHero).digest('hex')!=='a107b30112457eb72dca42efe3273d718a37c33a109f310c1c2b5735110ea5bb')throw Error('Speed hero image checksum mismatch');
fs.writeFileSync(path.join(artifacts,'speed-hero.webp'),speedHero);
const pdfSource=path.dirname(require.resolve('unpdf/pdfjs'));
const pdfTarget=path.join(artifacts,'pdf');
fs.mkdirSync(pdfTarget);
for(const name of fs.readdirSync(pdfSource).filter(name=>/^pdfjs.*\.mjs$/.test(name)))fs.copyFileSync(path.join(pdfSource,name),path.join(pdfTarget,name));
fs.cpSync(path.join(pdfSource,'licenses'),path.join(pdfTarget,'licenses'),{recursive:true});
const catalogue=fs.readFileSync(path.join(root,'assets','requirements941-app.js'),'utf8');
const programs=[...catalogue.matchAll(/^\{id:"[a-z0-9-]+",n:("(?:[^"\\]|\\.)+")/gmi)].map(row=>JSON.parse(row[1]));
fs.writeFileSync(path.join(artifacts,'program-index.json'),JSON.stringify([...new Set(programs)]));
// Exercise real PDF copying and UTF-8 QR round-trip before publishing the Toolbox bundle.
execFileSync(process.execPath,['-e',`const assert=require('node:assert/strict');const QR=require('qrcode-generator');const read=require('jsqr');const {PDFDocument}=require('pdf-lib');(async()=>{QR.stringToBytes=s=>Array.from(new TextEncoder().encode(s));const text='Saudi Byte / أدوات';const q=QR(0,'M');q.addData(text,'Byte');q.make();const n=q.getModuleCount(),scale=6,w=(n+8)*scale,pixels=new Uint8ClampedArray(w*w*4).fill(255);for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))for(let j=0;j<scale;j++)for(let i=0;i<scale;i++){const k=(((y+4)*scale+j)*w+(x+4)*scale+i)*4;pixels[k]=pixels[k+1]=pixels[k+2]=0;}assert.equal(read(pixels,w,w)?.data,text);const a=await PDFDocument.create();a.addPage();a.addPage();const b=await PDFDocument.load(await a.save());const c=await PDFDocument.create();for(const p of await c.copyPages(b,[1,0]))c.addPage(p);assert.equal((await PDFDocument.load(await c.save())).getPageCount(),2);console.log('TOOLBOX PDF + QR checks passed')})().catch(e=>{console.error(e);process.exitCode=1})`],{cwd:root,stdio:'inherit'});
for(const name of ['toolbox.html','toolbox.css'])fs.copyFileSync(path.join(root,'nexus',name),path.join(artifacts,name));
buildSync({entryPoints:[path.join(root,'nexus/toolbox-entry.js')],outfile:path.join(artifacts,'toolbox.js'),bundle:true,minify:true,target:'es2022',legalComments:'linked'});
execFileSync(process.execPath,['--check',path.join(artifacts,'toolbox.js')]);
buildSync({entryPoints:[path.join(root,'nexus/nexus.js')],outfile:path.join(artifacts,'nexus.js'),bundle:true,minify:true,target:'es2022'});
fs.copyFileSync(path.join(root,'nexus','extension.html'),path.join(artifacts,'extension','index.html'));
execFileSync('zip',['-q',path.join(artifacts,'extension','saudi-byte-nexus.zip'),'manifest.json','popup.html','popup.css','popup.js'],{cwd:path.join(root,'extension')});

const old = fs.readFileSync(homepage,'utf8');
if (!old.includes('/nexus/nexus.js')) {
  fs.writeFileSync(classic,old.replace(/<meta name="robots"[^>]*>/gi,'').replace('</head>','<meta name="robots" content="noindex,follow"></head>'));
}
let section = fs.readFileSync(classic,'utf8').replace(/<html\b/,'<html class="nexus-section-page" data-infinity="1"').replace('</head>', '<link rel="stylesheet" href="/nexus/section.css?v=ultimate-01"></head>');
// Retain legacy DOM hooks for scripts but remove retired choices in the Nexus visitor interface.
section=section.replace(/<option value="(?:sb-upgrade|sb-fix)"[^>]*>[\s\S]*?<\/option>/g,'')
 .replace(/<option value="software" data-ar="البرامج" data-en="Software">البرامج<\/option>/g,'')
 .replace('data-ar="مختبر الأداء والمقارنات (تجريبي)" data-en="Performance Lab (Beta)">مختبر الأداء والمقارنات (تجريبي)','data-ar="تجميعات الكمبيوتر" data-en="PC builds">تجميعات الكمبيوتر')
 .replace('data-ar="حلل أداء الألعاب وقارن القطع والأسعار وحدد خيارات الترقية." data-en="Analyze game performance, compare hardware and prices, and explore upgrades.">حلل أداء الألعاب وقارن القطع والأسعار وحدد خيارات الترقية.','data-ar="ابنِ تجميعتك وقارن القطع وأسعارها." data-en="Build a PC and compare components and prices.">ابنِ تجميعتك وقارن القطع وأسعارها.')
 .replaceAll('مقارنة القطع والبرامج','مقارنة القطع').replaceAll('Compare hardware & apps','Compare hardware').replaceAll('Hardware and software comparison','Hardware comparison')
 .replace('data-ar="استخدم نفس الاختبار والإعدادات للقطعتين، ونفس مدة الترخيص للبرامج." data-en="Use identical benchmark settings for hardware and the same license period for software.">استخدم نفس الاختبار والإعدادات للقطعتين، ونفس مدة الترخيص للبرامج.','data-ar="استخدم نفس الاختبار والإعدادات للقطعتين." data-en="Use identical benchmark settings for both components.">استخدم نفس الاختبار والإعدادات للقطعتين.');
if(/<option value="(?:sb-upgrade|sb-fix)"/.test(section))throw Error('Retired tool selector remains');
fs.copyFileSync(path.join(root,'nexus','ultimate-sections.js'),path.join(artifacts,'ultimate-sections.js'));
execFileSync(process.execPath,['--check',path.join(artifacts,'ultimate-sections.js')]);
execFileSync(process.execPath,['--check',path.join(root,'api','sb-ultimate-news.js')]);
execFileSync(process.execPath,['-e',`const assert=require('node:assert/strict');const {parse}=require('./api/sb-ultimate-news.js');const f={name:'Test',host:'blogs.windows.com'};const item=(url,title)=>'<item><title>'+title+'</title><link>'+url+'</link><pubDate>Mon, 01 Jan 2024 00:00:00 GMT</pubDate></item>';const rows=parse('<rss>'+item('https://blogs.windows.com/test','Test &amp; news')+item('https://evil.example/','Blocked')+'</rss>',f);assert.equal(rows.length,1);assert.equal(rows[0].title,'Test & news');console.log('ULTIMATE news parser checks passed');`],{cwd:root,stdio:'inherit'});
fs.copyFileSync(path.join(root,'nexus','infinity.css'),path.join(artifacts,'infinity.css'));
buildSync({entryPoints:[path.join(root,'nexus','infinity.js')],outfile:path.join(artifacts,'infinity.js'),bundle:true,minify:true,target:'es2022'});
for(const name of ['open-film-player.html','open-film-player.css','open-film-player.js'])fs.copyFileSync(path.join(root,'nexus',name),path.join(artifacts,name));
for(const f of ['api/sb-watch-sources.js','api/sb-cinema-catalog.js','api/sb-infinity-detail.js','api/sb-anime-catalog.js','api/sb-infinity-watch.js','lib/sb-tmdb.cjs'])execFileSync(process.execPath,['--check',path.join(root,f)]);
execFileSync(process.execPath,['--check',path.join(artifacts,'infinity.js')]);
execFileSync(process.execPath,['--input-type=module','-e',`import assert from 'node:assert/strict';import {normalize,rank,calendar} from './nexus/infinity-model.mjs';const movie=normalize({id:'tmdb-movie-1',title:'Test action',genres:['Action'],duration:90,certification:'PG',image:'https://image.tmdb.org/t/p/w500/test.jpg',nextDate:'2027-01-01'},'movie','TMDB');assert.equal(movie.duration,90);assert.equal(rank([movie],{mood:'action',time:120,family:true}).length,1);assert.equal(rank([movie],{time:60}).length,0);assert.equal(normalize({id:'tmdb-movie-2',title:'Unsafe',image:'https://evil.example/a.png'},'movie','TMDB').image,'');assert.ok(calendar(movie).includes('DTSTART;VALUE=DATE:20270101'));console.log('INFINITY recommendation, image allowlist and calendar checks passed')`],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['-e',`const a=require('node:assert/strict'),m=require('./api/sb-infinity-watch.js');const v={status:{privacyStatus:'public',embeddable:true},contentDetails:{duration:'PT40M'}};a(m.eligible(v));a(!m.eligible({...v,status:{...v.status,embeddable:false}}));a(!m.eligible({...v,snippet:{title:'【會員專屬】EP 1'}}));a(!m.eligible({...v,snippet:{title:'Episode 1',liveBroadcastContent:'upcoming'}}));a(!m.eligible({...v,contentDetails:{duration:'PT40M',regionRestriction:{blocked:['SA']}}}));a(m.fullTitle('جميع الحلقات'));a(m.episodeTitle('مسلسل الحلقة 12'));a(!m.episodeTitle('إعلان الحلقة 12'));a(m.episodeTitle('EP 23'));a(m.episodeTitle('Series S1 Ep.1'));a(m.episodeTitle('Blackadder E3 FULL EPISODE'));a(!m.episodeTitle('Dizi 12. Bölüm Özet'));a.equal(m.epNum('الحلقة ١٢'),12);const live={...v,snippet:{liveBroadcastContent:'live'},liveStreamingDetails:{actualStartTime:'2026-01-01T00:00:00Z'}};a(m.isLive(live));a(!m.isLive({...live,liveStreamingDetails:{...live.liveStreamingDetails,actualEndTime:'2026-01-01T01:00:00Z'}}));a(!m.isLive({...live,contentDetails:{regionRestriction:{blocked:['SA']}}}));console.log('INFINITY official episode filters passed')`],{cwd:root,stdio:'inherit'});
section=section.replace('</head>','<link rel="stylesheet" href="/nexus/infinity.css?v=8"><link rel="stylesheet" href="/nexus/design-preview.css"></head>').replace('</body>','<script defer src="/nexus/ultimate-sections.js"></script><script defer src="/nexus/infinity.js?v=16"></script></body>');
fs.writeFileSync(path.join(artifacts,'content.html'),section);
const replacement = fs.readFileSync(path.join(root,'nexus','index.html'),'utf8').replace('<!-- NEXUS_ROBOTS -->',isProduction?'':'<meta name="robots" content="noindex,nofollow">');

execFileSync(process.execPath,['-e',`const a=require('node:assert/strict'),m=require('./api/sb-watch-sources.js');a(m.openLicense('https://creativecommons.org/licenses/by/4.0/'));a(!m.openLicense('https://creativecommons.org/licenses/by-nc/4.0/'));a(!m.openLicense('https://example.com/licenses/by/4.0/'));a(m.clips.test('Episode 2 Trailer'));console.log('Additional source filters passed')`],{cwd:root,stdio:'inherit'});
const assertNavigation=require('node:assert/strict');assertNavigation(replacement.indexOf('<nav class="quick"')<replacement.indexOf('<section class="stage"'),'Section shortcuts must be above hero');const quickMarkup=replacement.match(/<nav class="quick"[\s\S]*?<\/nav>/)?.[0]||'';assertNavigation.equal((quickMarkup.match(/<a\b/g)||[]).length,6,'Six home entrances');const restoredModules=replacement.match(/<section class="modules"[\s\S]*?<\/section>/)?.[0]||'';const restoredCatalogues=replacement.match(/<section class="catalogues"[\s\S]*?<\/section>/)?.[0]||'';assertNavigation.deepEqual([...restoredModules.matchAll(/data-panel="([^"]+)"/g)].map(m=>m[1]),['blackbox','radar'],'Only two requested visitor cards');assertNavigation.deepEqual([...restoredCatalogues.matchAll(/data-catalogue="([^"]+)"/g)].map(m=>m[1]),['cinema','releases'],'Current entertainment and game releases');assertNavigation(replacement.includes('id="nexus-status"')&&replacement.includes('data-copy-en="Saudi Byte services"'),'Restore visitor status and footer');assertNavigation(replacement.includes('class="surface health home-sports"')&&replacement.includes('class="surface omni"')&&replacement.includes('/nexus/reference-scene.webp'),'Approved hero, football card and Lina must remain');assertNavigation(!/<option value="(?:sb-upgrade|sb-fix)"/.test(section),'Retired tools must not be selectable');assertNavigation(replacement.includes('id="blackbox"')&&replacement.includes('id="lina"'),'Canonical tools must remain');console.log('NEXUS ORGANIZED NAVIGATION: checks passed');
fs.writeFileSync(homepage,replacement);
fs.rmSync(path.join(publicDir,'admin.html'),{force:true});
fs.rmSync(path.join(publicDir,'assets','admin'),{recursive:true,force:true});
