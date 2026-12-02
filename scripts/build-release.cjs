'use strict';const {execFileSync}=require('node:child_process');const run=(args,cmd=process.execPath)=>execFileSync(cmd,args,{stdio:'inherit'});run(['scripts/test-lina-expression-v3.cjs']);run(['--check','assets/dhlive-preview/sb-dh-adapter.js']);run(['--check','scripts/build-dhlive-preview.cjs']);run(['--check','assets/admin/admin.js']);run(['--check','assets/requirements941-app.js']);run(['run','build'],'npm');run(['scripts/build-dhlive-preview.cjs']);run(['scripts/build-premiere.cjs']);run(['scripts/build-trust-v3.cjs']);run(['scripts/test-admin-isolation.cjs']);run(['scripts/test-trust-v3.cjs']);

/* Temporary PC Care distribution pause. Keep source and installer intact for later review. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=path.resolve(__dirname,'../public'),installer='SAUDI-BYTE-PC-Care-Beta-Setup.exe';
const review='إيقاف مؤقت · تحت المراجعة',reviewEn='Temporarily unavailable · Under review';
const desc='نعمل على مراجعة البرنامج قبل إتاحته مجددًا.',descEn='The program is under review before distribution resumes.';
const status='<p role="status" data-ar="'+review+'" data-en="'+reviewEn+'">'+review+'</p>';
const card='<article class="sb-promo" id="sb-pc-care-review"><div class="sb-promo-text"><h2>SAUDI BYTE PC Care</h2><p><strong aria-hidden="true">×</strong> <strong data-ar="'+review+'" data-en="'+reviewEn+'">'+review+'</strong></p><p data-ar="'+desc+'" data-en="'+descEn+'">'+desc+'</p></div></article>';
function replaceRequired(s,re,sub,label){assert(re.test(s),'Missing PC Care anchor: '+label);return s.replace(re,()=>sub);}
function home(s){
 s=replaceRequired(s,/<article class="sb-promo"><div class="sb-promo-text"><h2>SAUDI BYTE PC Care[\s\S]*?<\/article>/,card,'homepage card');
 s=replaceRequired(s,/<div class="sb-smart-panel sb-health-download">[\s\S]*?<\/div>/,'<div class="sb-smart-panel sb-health-download"><h3>SAUDI BYTE PC Care</h3>'+status+'</div>','health panel');
 s=replaceRequired(s,/<button type="button" data-sb-tile="pc-care">[\s\S]*?<\/button>/,'','mobile menu');
 s=s.replaceAll('المساعد الذكي 3.0 وPC Care BETA متاحان للتجربة.','المساعد الذكي 3.0 متاح للتجربة.').replaceAll('AI Companion 3.0 and PC Care BETA are available.','AI Companion 3.0 is available.');
 assert(!s.includes(installer),'Homepage download remains');
 return s;
}
function assistant(s){
 s=replaceRequired(s,/<a class="sbpc-download"[^>]*>[\s\S]*?<\/a>/,'<p role="status">PC Care BETA downloads are temporarily unavailable.</p>','assistant download');
 s=s.replaceAll('Open PC Care BETA on your PC and choose the requested scan. If not installed, download it below.','If already installed, you may import an existing report. New PC Care downloads are paused.');
 assert(!s.includes(installer),'Assistant download remains');return s;
}
function trustPage(s){
 s=replaceRequired(s,/<section id="pc-care">[\s\S]*?<\/section>/,'<section id="pc-care"><h2>PC Care</h2><p>التحميل متوقف مؤقتًا. البرنامج تحت المراجعة.</p></section>','trust section');
 s=s.replaceAll('Download the unsigned PC Care beta from the official site. Keep antivirus enabled and check the file before running it. The optional checksum above verifies file integrity, not malware safety.','PC Care downloads are paused while the program is under review. Keep antivirus enabled.');
 return s;
}
function edit(name,fn){const file=path.join(out,name);fs.writeFileSync(file,fn(fs.readFileSync(file,'utf8')));}
function pausePcCare(){
 edit('index.html',home);edit('ai-assistant.html',assistant);edit('trust.html',trustPage);
 edit('terms.html',s=>s.replace(/PC Care BETA غير معتمد[\s\S]*? قبل التشغيل\./,'تحميل PC Care متوقف مؤقتًا لحين اكتمال المراجعة.'));
 edit('privacy.html',s=>s.replace('الفحص الحقيقي يتطلب تطبيق Windows منفصلًا وتشغيله بموافقتك.','الفحص المحلي الكامل يتطلب برنامجًا منفصلًا. تحميل PC Care متوقف مؤقتًا.'));
 edit('about.html',s=>s.replace('مختبر الأداء وفحص الجهاز وPC Care BETA قيد التطوير.','مختبر الأداء وفحص الجهاز قيد التطوير. تحميل PC Care متوقف مؤقتًا.'));
 for(const name of [installer,installer+'.sha256'])fs.rmSync(path.join(out,name),{force:true});
 function scan(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,entry.name);if(entry.isDirectory())scan(f);else if(entry.isFile()){assert(!/^SAUDI-BYTE-PC-Care-Beta-Setup\.exe(?:\.sha256)?$/i.test(entry.name),'Installer remains in output: '+f);if(/\.(html|js|mjs|json|xml|webmanifest)$/i.test(entry.name)){const content=fs.readFileSync(f,'utf8');assert(!content.includes(installer),'Public installer reference remains in '+f);}}}}
 scan(out);
 const h=fs.readFileSync(path.join(out,'index.html'),'utf8'),t=fs.readFileSync(path.join(out,'trust.html'),'utf8');
 const block=h.match(/<article[^>]*id="sb-pc-care-review"[\s\S]*?<\/article>/)?.[0];
 assert(block&&block.includes(review)&&!/<(?:a|button|img|svg)\b/i.test(block),'Review card must be noninteractive and imageless');
 assert(!h.includes('data-sb-tile="pc-care"')&&!t.includes('sb-exe-sha'),'Public PC Care controls remain');
 assert(h.includes('id="health"')&&h.includes('id="sb-pwa-install"'),'Unrelated site functions missing');
 console.log('SB_PC_CARE_PAUSED: final public output has noninteractive review card, no installer or checksum, and no direct installer references.');
}
pausePcCare();
