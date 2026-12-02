'use strict';
(function(root){
const sections=new Set(['home','games','apps','mods','deals','free','upcoming','guides','lab','health','anime','movies','tv','themes','trending']);
const tools={lab:new Set(['sb-builder','sb-upgrade','sb-compare','sb-hardware-compare','sb-fix','labGrid']),health:new Set(['dashboard','sb-pc','sb-compat','sb-protection-health','sb-speed','sb-safe-guide','sb-browser-privacy','sb-vulnerability-review','sb-file-check','sb-app-updates'])};
const normalize=s=>String(s||'').replace(/[٠-٩]/g,c=>String('٠١٢٣٤٥٦٧٨٩'.indexOf(c))).replace(/[۰-۹]/g,c=>String('۰۱۲۳۴۵۶۷۸۹'.indexOf(c))).replace(/[\u064b-\u065f\u0670]/g,'').replace(/[أإآ]/g,'ا').trim();
const safeTerm=s=>String(s||'').trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,100);
function validate(raw){if(!raw||typeof raw!=='object'||!sections.has(raw.section))return null;const a={section:raw.section};if(raw.tool!=null){if(!tools[a.section]?.has(raw.tool))return null;a.tool=raw.tool}if(raw.q!=null){if(!['games','apps','anime','movies','tv'].includes(a.section)&&a.tool!=='sb-compat')return null;if(typeof raw.q!=='string'||raw.q.length>100||/https?:|@|[<>]/i.test(raw.q))return null;a.q=safeTerm(raw.q)}if(raw.budget!=null){const n=Number(raw.budget);if(a.tool!=='sb-builder'||!Number.isFinite(n)||n<100||n>100000)return null;a.budget=Math.round(n)}if(raw.max!=null){const n=Number(raw.max);if(a.section!=='deals'||!Number.isFinite(n)||n<0||n>10000)return null;a.max=n}if(raw.mode!=null){if(!((a.section==='anime'&&['watch','info'].includes(raw.mode))||(a.section==='movies'&&['movie','series'].includes(raw.mode))))return null;a.mode=raw.mode}if(raw.start===true){if(a.tool!=='sb-speed')return null;a.start=true}return a}
const amount=s=>{const m=s.match(/(?:\d{1,3}(?:[,٬]\d{3})+|\d+(?:\.\d+)?)(?:\s*(الف|آلاف|k))?/i);return m?Number(m[0].replace(/[,٬]/g,'').replace(/\s*(الف|آلاف|k)$/i,''))*(m[1]?1000:1):null};
function parse(input){const q=normalize(input);if(!q||q.length>300||/https?:|@|<|>|(?:كلمة المرور|password|admin|ادمن|لوحة التحكم)/i.test(q))return null;
if(/^(?:كيف|لماذا|ليش|وش يعني|ما هو|ما هي|اشرح|هل يمكن|what is|how (?:do|to)|why|explain)/i.test(q))return null;
const explicit=/^(?:لينا[،,]?\s*)?(?:لو سمحت\s+|please\s+)?(?:افتح[ي]?|ودني|خذني|ورني|اعرض[ي]?|جيب[ي]?|عطني|ابي|ابغى|اريد|ابحث[ي]?|دور[ي]?|شغل[ي]?|انتقل[ي]?|ابن[ي]?|سو[ي]?|افحص[ي]?|open\b|show\b|find\b|search\b|play\b|go to\b|take me to\b|build\b|check\b|test\b|i want\b)/i.test(q);
const compat=q.match(/^(?:هل\s+)?(?:جهازي\s+(?:يشغل|يدعم)|(?:هل\s+)?تشتغل(?:\s+لعبة)?|can my (?:pc|computer) run)\s+(.+?)[؟?]*$/i);
if(compat)return validate({section:'health',tool:'sb-compat',q:safeTerm(compat[1])});
if(!explicit)return null;
const clean=s=>safeTerm(s.replace(/^(?:لينا[،,]?\s*)?(?:لو سمحت\s+|please\s+)?(?:افتحي?|ودني|خذني|ورني|اعرضي?|جيبي?|عطني|ابي|ابغى|اريد|ابحثي?|دوري?|شغلي?|انتقلي?|open|show me|show|find|search|play|go to|take me to|i want)\s*/i,'').replace(/^(?:لي|عن|على|في|الى|قسم|مكتبة|لعبة|برنامج|فيلم|مسلسل|قناة|انمي|اشوف|اشاهد|for|the|game|app|movie|series|channel|anime|watch|me)\s+/i,'').replace(/^(?:لي|عن|على|في|الى|قسم|مكتبة|لعبة|برنامج|فيلم|مسلسل|قناة|انمي|اشوف|اشاهد|for|the|game|app|movie|series|channel|anime|watch|me)\s+/i,'').replace(/\s+(?:في الموقع|داخل الموقع|لو سمحت|please)$/i,'').replace(/[؟?]$/,''));
if(/(?:تجميع[ةات]|pc builder|build (?:me |a )?pc|build a gaming)/i.test(q)){const n=amount(q);return validate({section:'lab',tool:'sb-builder',...(n!=null?{budget:n}:{})})}
if(/(?:سرعة (?:النت|الانترنت|الاتصال)|internet speed|speed test)/i.test(q))return validate({section:'health',tool:'sb-speed',start:/(?:افحص|اختبر|test|check)/i.test(q)});
if(/(?:فحص الخصوصية|privacy scan)/i.test(q))return {section:'health',tool:'sb-browser-privacy'};if(/(?:فحص الثغرات|فحص امان المتصفح|browser security check)/i.test(q))return {section:'health',tool:'sb-vulnerability-review'};if(/(?:فحص الملفات المشبوهة|file fingerprint)/i.test(q))return {section:'health',tool:'sb-file-check'};if(/(?:تحديثات البرامج|app updates)/i.test(q))return {section:'health',tool:'sb-app-updates'};if(/(?:توافق الالعاب|game compatibility)/i.test(q))return {section:'health',tool:'sb-compat'};
if(/(?:مواصفات (?:الجهاز|جهازي)|device specs|pc specs)/i.test(q))return {section:'health',tool:'sb-pc'};
if(/(?:فحص النظام|تحديثات النظام|system updates|antivirus|فيروسات|تعريفات|drivers)/i.test(q))return {section:'health',tool:'sb-protection-health'};
if(/(?:فحص (?:الجهاز|جهازي)|pc health|scan my pc)/i.test(q))return {section:'health',tool:'dashboard'};
if(/(?:العاب مجانية|العاب مجانيه|free games)/i.test(q))return {section:'free'};
if(/(?:عروض|تخفيضات|خصومات|deals|discounts|sales)/i.test(q)){const n=amount(q);return validate({section:'deals',...(n!=null?{max:n}:{})})}
if(/(?:قناة|قنوات|تلفزيون|بث مباشر|channel|live tv|tv)/i.test(q)){const v=clean(q).replace(/^(?:قناة|channel)\s+/i,'');return validate({section:'tv',...(v&&!/^(?:قنوات|تلفزيون|التلفزيون|بث مباشر|live tv|tv|channels)$/i.test(v)?{q:v}:{})})}
if(/(?:انمي|anime|ناروتو|naruto|ديث نوت|death note|هنتر|hunter x hunter|ون بيس|one piece)/i.test(q)){let v=clean(q).replace(/^(?:انمي|anime)\s+/i,'');const aliases={'ناروتو':'Naruto','ديث نوت':'Death Note','هنتر':'Hunter','ون بيس':'One Piece'};v=aliases[v]||v;return validate({section:'anime',mode:/(?:اشوف|اشاهد|شغل|watch|play)/i.test(q)?'watch':'info',...(v&&!/^(?:الانمي|انمي|anime|مكتبة الانمي|الانميات)$/i.test(v)?{q:v}:{})})}
if(/(?:فيلم|افلام|سينما|مسلسل|مسلسلات|movie|film|series|cinema)/i.test(q)){const v=clean(q);return validate({section:'movies',mode:/مسلسل|series/i.test(q)?'series':'movie',...(v&&!/^(?:السينما|سينما|الافلام|افلام|المسلسلات|مسلسلات|movies|films|series|cinema)$/i.test(v)?{q:v}:{})})}
if(/(?:برنامج|برامج|تطبيق|software|app\b|apps\b|program)/i.test(q)){const v=clean(q);return validate({section:'apps',...(v&&!/^(?:البرامج|برامج|التطبيقات|software|apps|programs)$/i.test(v)?{q:v}:{})})}
if(/(?:مودات|mods)/i.test(q))return {section:'mods'};
if(/(?:الاصدارات القادمة|upcoming)/i.test(q))return {section:'upcoming'};
if(/(?:الاداء|المقارنات|performance|benchmark)/i.test(q))return {section:'lab',tool:'sb-upgrade'};
if(/(?:اخبار|شروحات|ادلة|guides|news)/i.test(q))return {section:'guides'};
if(/(?:لعبة|العاب|الالعاب|steam|game|games)/i.test(q)){const v=clean(q);return validate({section:'games',...(v&&!/^(?:الالعاب|العاب|games|steam)$/i.test(v)?{q:v}:{})})}
if(/(?:الرئيسية|home)/i.test(q))return {section:'home'};
return null}
function href(a){const v=validate(a);if(!v)return null;return '/#sb-action='+encodeURIComponent(JSON.stringify(v))}
function decode(hash){try{if(!hash.startsWith('#sb-action=')||hash.length>1000)return null;return validate(JSON.parse(decodeURIComponent(hash.slice(11))))}catch{return null}}
const api={parse,validate,href,decode};if(typeof module==='object'&&module.exports)module.exports=api;else root.sbSmartActions=api;
})(typeof window==='object'?window:{});
