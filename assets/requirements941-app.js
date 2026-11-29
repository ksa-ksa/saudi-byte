/* SAUDI BYTE 9.1: explicit Trusted Types policies; no permissive default. */
const sbTrusted = (() => {
 const purifier=window.DOMPurify;
 if(!purifier||!purifier.isSupported)throw new Error("HTML sanitizer unavailable");
 const sdk="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2";
 const clean=input=>purifier.sanitize(String(input??""),{USE_PROFILES:{html:true},ADD_ATTR:["target","rel"],FORBID_TAGS:["script","iframe","object","embed","base","form","style"],FORBID_ATTR:["srcdoc"],RETURN_TRUSTED_TYPE:false});
 const script=input=>{if(input===sdk)return sdk;const allowed=["/assets/sb-opt-v2/sections-watch.js","/assets/sb-opt-v2/anime-catalog.js","/assets/sb-opt-v2/anime.js"];if(typeof input==="string"&&allowed.includes(input))return new URL(input,location.origin).href;throw new TypeError("Unapproved script URL");};
 const tt=window.trustedTypes;
 const htmlPolicy=tt?tt.createPolicy("sb-html",{createHTML:clean}):{createHTML:clean};
 const scriptPolicy=tt?tt.createPolicy("sb-script",{createScriptURL:script}):{createScriptURL:script};
 return Object.freeze({html:input=>htmlPolicy.createHTML(input),script:input=>scriptPolicy.createScriptURL(input)});
})();
function sbHtmlTarget(el){return {set html(value){el.innerHTML=sbTrusted.html(value);}};}

// Explicit, allowlisted event dispatch; no evaluation of markup.
document.addEventListener("click",event=>{
 const el=event.target instanceof Element?event.target.closest("[data-sb-nav],[data-sb-menu-open],[data-sb-refresh],[data-sb-anime-type],[data-sb-anime-genre],[data-sb-anime-open],[data-sb-anime-close]"):null;
 if(!el)return;
 if(el.hasAttribute("data-sb-nav")){const id=el.dataset.sbNav;if(["home","games","apps","mods","themes","movies","free","deals","upcoming","guides","lab","health","trending","tv","turkish","anime"].includes(id))goPage(id);}
 else if(el.hasAttribute("data-sb-menu-open"))document.getElementById("sb-menu-state").checked=true;
 else if(el.hasAttribute("data-sb-refresh")){if(["free","deals","upcoming"].includes(el.dataset.sbRefresh))loadSteamCollection(el.dataset.sbRefresh,true);}
 else if(el.hasAttribute("data-sb-anime-type"))window.saAnimeSetType?.(el.dataset.sbAnimeType,el);
 else if(el.hasAttribute("data-sb-anime-genre"))window.saAnimeSetGenre?.(el.dataset.sbAnimeGenre,el);
 else if(el.hasAttribute("data-sb-anime-open")){const id=Number(el.dataset.sbAnimeOpen);if(Number.isSafeInteger(id)&&id>0)window.saAnimeOpen?.(id);}
 else if(el.hasAttribute("data-sb-anime-close"))document.getElementById("saAnimeModal")?.classList.remove("show");
});
document.addEventListener("input",event=>{if(event.target instanceof Element&&event.target.hasAttribute("data-sb-anime-search"))window.saAnimeSearchChanged?.()});
document.addEventListener("error",event=>{const el=event.target;if(!(el instanceof HTMLImageElement))return;const fallback=el.dataset.sbImageFallback;if(fallback==="hide"||fallback==="brand"){el.style.display="none";if(fallback==="brand"&&el.previousElementSibling)el.previousElementSibling.style.display="grid";}},true);

      (() => {
 const root=document.getElementById('tv');if(!root||root.dataset.bound)return;root.dataset.bound='1';
 const player=document.getElementById('tv-player'),title=document.getElementById('tv-now-title'),fallback=document.getElementById('tv-official-fallback'),officialLink=document.getElementById('tv-official-link'),note=document.getElementById('tv-fallback-note'),mode=document.getElementById('tv-mode');
 const text=(el,ar,en)=>{el.dataset.ar=ar;el.dataset.en=en;el.textContent=document.documentElement.lang==='en'?en:ar;};
 root.querySelectorAll('.tv-channel').forEach(b=>b.addEventListener('click',()=>{delete player.dataset.initialSrc;root.querySelectorAll('.tv-channel').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});title.removeAttribute('data-ar');title.removeAttribute('data-en');title.textContent=b.dataset.title;fallback.hidden=false;
 if(b.dataset.external){player.src='about:blank';officialLink.href=b.dataset.external;text(mode,'مصدر رسمي خارجي','Official external source');text(note,'هذه القناة تُشغّل لدى الناشر مباشرة، وقد تحتاج اشتراكًا أو تكون مقيدة بالمنطقة.','This channel plays on its official platform and may require a subscription or be region restricted.');return;}
 const id=b.dataset.video;if(!/^UC[A-Za-z0-9_-]{22}$/.test(id||''))return;officialLink.href='https://www.youtube.com/channel/'+id+'/live';player.src='https://www.youtube.com/embed/live_stream?channel='+encodeURIComponent(id)+'&autoplay=1&mute=1&rel=0';text(mode,'مشغل البث الرسمي','Official live player');text(note,'إذا منع الناشر التضمين أو توقف البث، استخدم الرابط الرسمي.','If embedding is blocked or the stream ends, use the official link.');}));
 const episodePlayer=document.getElementById('turkish-player'),episodeLink=document.getElementById('turkish-episode-link'),episodeTitle=document.getElementById('turkish-now');
 document.querySelectorAll('[data-sb-episode]').forEach(b=>b.addEventListener('click',()=>{const id=b.dataset.sbEpisode;if(!/^[A-Za-z0-9_-]{11}$/.test(id||''))return;document.querySelectorAll('[data-sb-episode]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});episodePlayer.src='https://www.youtube.com/embed/'+id+'?autoplay=1&rel=0';episodeLink.href='https://www.youtube.com/watch?v='+id;episodeLink.hidden=false;text(episodeTitle,'القهوة المالحة · الحلقة '+b.dataset.episodeNumber,'Tuzlu Kahve · Episode '+b.dataset.episodeNumber);}));
 window.addEventListener('sb-page-opened',e=>{if(e.detail?.id==='tv'&&!root.querySelector('.tv-channel.active'))root.querySelector('.tv-channel[data-video]')?.click();if(e.detail?.id!=='turkish'&&episodePlayer.src!=='about:blank'){episodePlayer.src='about:blank';document.querySelectorAll('[data-sb-episode]').forEach(x=>{x.classList.remove('active');x.setAttribute('aria-pressed','false');});text(episodeTitle,'اختر حلقة','Select an episode');episodeLink.hidden=true;}});
      })();      
;

let sbSdkPromise=null;
function sbLoadSdk(){if(window.sbSupabase)return Promise.resolve(window.sbSupabase);if(sbSdkPromise)return sbSdkPromise;sbSdkPromise=new Promise((resolve,reject)=>{const tag=document.createElement("script");tag.src=sbTrusted.script("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2");tag.async=true;const timeout=setTimeout(()=>{tag.remove();reject(Error("Supabase connection timed out"))},15000);tag.onerror=()=>{clearTimeout(timeout);tag.remove();reject(Error("Supabase SDK unavailable"))};tag.onload=()=>{clearTimeout(timeout);try{resolve(sbInitClient())}catch(e){reject(e)}};document.head.append(tag)}).catch(e=>{sbSdkPromise=null;throw e});return sbSdkPromise;}
function sbInitClient(){if(window.sbSupabase)return window.sbSupabase;window.sbSupabase = window.supabase.createClient(
 'https://fsctbkyzgckbuxejiaxe.supabase.co',
 'sb_publishable_XpTnggE5lZfaG334Il-eIg_utGn32dI'
);window.dispatchEvent(new Event('sb-sdk-ready'));return window.sbSupabase;}

;

const cats=["الكل","الذكاء الاصطناعي","الحماية والأمان","الصيانة والتنظيف","التصفح والإنترنت","المكتب والإنتاجية","الوسائط والترفيه","الأدوات المساعدة","الألعاب والمودات","التطوير والبرمجة"];
const apps=[
{id:"chatgpt",n:"ChatGPT",c:"الذكاء الاصطناعي",i:"🤖",s:"مساعد ذكي للمحادثة والكتابة والبرمجة.",d:"من OpenAI — كتابة، ترجمة، تلخيص، أكواد.",f:["محادثة عربي/إنجليزي","كتابة وترجمة","برمجة"],w:"طلاب وموظفين ومبرمجين.",u:"https://chatgpt.com",dl:null,bv:18420,bd:9320,bl:4100},
{id:"claude",n:"Claude",c:"الذكاء الاصطناعي",i:"✨",s:"ممتاز في النصوص الطويلة والتحليل.",d:"من Anthropic — فهم سياقات طويلة وكتابة وبرمجة.",f:["نصوص طويلة","تحليل","محادثة طبيعية"],w:"من يعمل على مستندات طويلة.",u:"https://claude.ai",dl:null,bv:9800,bd:4200,bl:2100},
{id:"copilot",n:"Microsoft Copilot",c:"الذكاء الاصطناعي",i:"🟦",s:"مساعد مايكروسوفت مع ويندوز وأوفيس.",d:"مدمج مع ويندوز 11 وEdge وأوفيس.",f:["مدمج ويندوز","تلخيص صفحات","أوفيس"],w:"مستخدمي ويندوز 11.",u:"https://copilot.microsoft.com",dl:null,bv:15200,bd:7800,bl:3400},
{id:"malwarebytes",n:"Malwarebytes",c:"الحماية والأمان",i:"🛡️",s:"فاحص قوي للبرمجيات الخبيثة.",d:"يزيل الخبيثات والتجسس. النسخة المجانية ممتازة للفحص.",f:["فحص عميق","إزالة خبيثات","واجهة سهلة"],w:"حماية إضافية.",u:"https://www.malwarebytes.com",dl:"https://www.malwarebytes.com/mwb-download/thankyou/",bv:22100,bd:14500,bl:5600},
{id:"bitwarden",n:"Bitwarden",c:"الحماية والأمان",i:"🔑",s:"مدير كلمات مرور مجاني ومفتوح المصدر.",d:"مشفر ومتزامن. يدعم Passkeys.",f:["مجاني","مزامنة","Passkeys"],w:"إدارة كلمات المرور.",u:"https://bitwarden.com",dl:"https://bitwarden.com/download/",bv:16700,bd:11200,bl:4800},
{id:"protonvpn",n:"Proton VPN",c:"الحماية والأمان",i:"🔒",s:"VPN سويسري مع خطة مجانية.",d:"تشفير قوي. مجاني بدون حد بيانات (قيود سرعة).",f:["مجاني","تشفير قوي","عدم تسجيل"],w:"الخصوصية.",u:"https://protonvpn.com",dl:"https://protonvpn.com/download",bv:13400,bd:8900,bl:3200},
{id:"powertoys",n:"Microsoft PowerToys",c:"الأدوات المساعدة",i:"⚡",s:"أدوات مايكروسوفت الرسمية للإنتاجية.",d:"FancyZones، بحث سريع، إعادة تسمية جماعية.",f:["FancyZones","Run","مفتوح المصدر"],w:"كل مستخدمي ويندوز.",u:"https://github.com/microsoft/PowerToys",dl:"https://github.com/microsoft/PowerToys/releases/latest",bv:19800,bd:16200,bl:7100},
{id:"pcmanager",n:"Microsoft PC Manager",c:"الصيانة والتنظيف",i:"🧹",s:"تنظيف وتسريع رسمي من مايكروسوفت.",d:"ملفات مؤقتة، بدء تشغيل، تحرير ذاكرة.",f:["تنظيف","بدء تشغيل","رسمي"],w:"المبتدئين.",u:"https://pcmanager.microsoft.com",dl:"https://pcmanager.microsoft.com/en-us",bv:11200,bd:9400,bl:2800},
{id:"glary",n:"Glary Utilities",c:"الصيانة والتنظيف",i:"🧼",s:"حزمة صيانة مجانية متكاملة.",d:"+20 أداة: سجل، مؤقتة، بدء تشغيل.",f:["+20 أداة","تنظيف سجل","مجاني"],w:"صيانة شاملة.",u:"https://www.glarysoft.com/glary-utilities/",dl:"https://www.glarysoft.com/glary-utilities/",bv:8700,bd:6500,bl:1900},
{id:"bleachbit",n:"BleachBit",c:"الصيانة والتنظيف",i:"🧽",s:"منظف مفتوح المصدر بدون إعلانات.",d:"ملفات مؤقتة وخصوصية.",f:["مفتوح المصدر","بدون إعلانات","خصوصية"],w:"محبي البرمجيات الحرة.",u:"https://www.bleachbit.org",dl:"https://www.bleachbit.org/download/windows",bv:7600,bd:5800,bl:2400},
{id:"everything",n:"Everything",c:"الأدوات المساعدة",i:"🔎",s:"أسرع بحث عن الملفات.",d:"نتائج فورية أثناء الكتابة.",f:["بحث فوري","خفيف","مجاني"],w:"البحث عن ملفات.",u:"https://www.voidtools.com",dl:"https://www.voidtools.com/downloads/",bv:14300,bd:12100,bl:5200},
{id:"7zip",n:"7-Zip",c:"الأدوات المساعدة",i:"📦",s:"أفضل ضغط مجاني.",d:"معظم الصيغ، ضغط عالي، بدون إعلانات.",f:["ضغط عالي","مفتوح المصدر","مجاني"],w:"الأرشفة.",u:"https://www.7-zip.org",dl:"https://www.7-zip.org/download.html",bv:25600,bd:23100,bl:8900},
{id:"sharex",n:"ShareX",c:"الأدوات المساعدة",i:"📸",s:"التقاط شاشة وتسجيل قوي.",d:"صور، فيديو، تمرير، تحرير، رفع.",f:["التقاط متقدم","تسجيل","مفتوح المصدر"],w:"صناع محتوى.",u:"https://getsharex.com",dl:"https://getsharex.com/downloads/",bv:10900,bd:8700,bl:3900},
{id:"firefox",n:"Mozilla Firefox",c:"التصفح والإنترنت",i:"🦊",s:"متصفح خصوصية.",d:"مفتوح المصدر وحماية من التتبع.",f:["خصوصية","إضافات","مفتوح المصدر"],w:"الخصوصية.",u:"https://www.mozilla.org/firefox/",dl:"https://www.mozilla.org/firefox/download/",bv:18900,bd:14200,bl:6100},
{id:"brave",n:"Brave",c:"التصفح والإنترنت",i:"🦁",s:"يحجب الإعلانات تلقائياً.",d:"Chromium + حجب إعلانات وتتبع.",f:["حجب إعلانات","سرعة","مفتوح المصدر"],w:"تصفح نظيف.",u:"https://brave.com",dl:"https://brave.com/download/",bv:12500,bd:9800,bl:3700},
{id:"chrome",n:"Google Chrome",c:"التصفح والإنترنت",i:"🌐",s:"الأكثر استخداماً.",d:"توافق عالي ومتجر إضافات ضخم.",f:["توافق","إضافات","مزامنة"],w:"الاستخدام اليومي.",u:"https://www.google.com/chrome/",dl:"https://www.google.com/chrome/",bv:31200,bd:27800,bl:7200},
{id:"libreoffice",n:"LibreOffice",c:"المكتب والإنتاجية",i:"📄",s:"بديل مجاني لأوفيس.",d:"Writer وCalc وImpress بدون اشتراك.",f:["مجاني","متوافق أوفيس","أوفلاين"],w:"بدون اشتراك أوفيس.",u:"https://www.libreoffice.org",dl:"https://www.libreoffice.org/download/download-libreoffice/",bv:16800,bd:13400,bl:4500},
{id:"obsidian",n:"Obsidian",c:"المكتب والإنتاجية",i:"📝",s:"ملاحظات Markdown قوية.",d:"ملفات محلية وروابط بين الملاحظات.",f:["ملفات محلية","روابط","إضافات"],w:"الطلاب والباحثين.",u:"https://obsidian.md",dl:"https://obsidian.md/download",bv:9200,bd:7100,bl:3800},
{id:"vscode",n:"Visual Studio Code",c:"التطوير والبرمجة",i:"💻",s:"أشهر محرر أكواد.",d:"كل اللغات، Git، وذكاء اصطناعي.",f:["إضافات","Git","AI","مجاني"],w:"المطورين.",u:"https://code.visualstudio.com",dl:"https://code.visualstudio.com/Download",bv:24500,bd:21900,bl:9800},
{id:"notepadpp",n:"Notepad++",c:"التطوير والبرمجة",i:"📋",s:"محرر نصوص خفيف.",d:"تمييز صيغ وإضافات.",f:["خفيف","تمييز صيغ","مجاني"],w:"المبرمجين.",u:"https://notepad-plus-plus.org",dl:"https://notepad-plus-plus.org/downloads/",bv:20100,bd:17800,bl:6400},
{id:"vlc",n:"VLC Media Player",c:"الوسائط والترفيه",i:"🎬",s:"يشغل كل الصيغ تقريباً.",d:"بدون ترميزات إضافية. مفتوح المصدر.",f:["كل الصيغ","بدون إعلانات","مجاني"],w:"مشاهدة فيديو.",u:"https://www.videolan.org/vlc/",dl:"https://www.videolan.org/vlc/download-windows.html",bv:28900,bd:26500,bl:11200},
{id:"obs",n:"OBS Studio",c:"الوسائط والترفيه",i:"🎥",s:"تسجيل وبث مباشر.",d:"يوتيوب وتويتش وغيرها. مجاني.",f:["تسجيل","بث","مشاهد","مجاني"],w:"صناع محتوى.",u:"https://obsproject.com",dl:"https://obsproject.com/download",bv:17600,bd:14900,bl:6700},
{id:"audacity",n:"Audacity",c:"الوسائط والترفيه",i:"🎧",s:"محرر صوت مجاني.",d:"تسجيل وتحرير وإزالة ضوضاء.",f:["تسجيل","إزالة ضوضاء","مفتوح المصدر"],w:"بودكاست وصوت.",u:"https://www.audacityteam.org",dl:"https://www.audacityteam.org/download/",bv:11400,bd:9200,bl:3100},
{id:"handbrake",n:"HandBrake",c:"الوسائط والترفيه",i:"🔄",s:"تحويل وضغط فيديو.",d:"صيغ متعددة وجودة جيدة.",f:["تحويل","ضغط","مفتوح المصدر"],w:"ملفات فيديو كبيرة.",u:"https://handbrake.fr",dl:"https://handbrake.fr/downloads.php",bv:7200,bd:5800,bl:1900},
{id:"qbittorrent",n:"qBittorrent",c:"الأدوات المساعدة",i:"⬇️",s:"تورنت بدون إعلانات.",d:"مفتوح المصدر مع بحث مدمج.",f:["بدون إعلانات","مفتوح المصدر","خفيف"],w:"التورنت.",u:"https://www.qbittorrent.org",dl:"https://www.qbittorrent.org/download",bv:15800,bd:13900,bl:4900},
{id:"anydesk",n:"AnyDesk",c:"الأدوات المساعدة",i:"🖥️",s:"تحكم عن بُعد سريع.",d:"سهل ويعمل على اتصال ضعيف.",f:["سرعة","سهل","مجاني شخصي"],w:"دعم فني.",u:"https://anydesk.com",dl:"https://anydesk.com/en/downloads/windows",bv:13200,bd:10800,bl:2900},
{id:"crystaldisk",n:"CrystalDiskInfo",c:"الأدوات المساعدة",i:"💿",s:"صحة القرص والـ SSD.",d:"SMART وحرارة وحالة القرص.",f:["SMART","حرارة","مجاني"],w:"صحة الأقراص.",u:"https://crystalmark.info/en/software/crystaldiskinfo/",dl:"https://crystalmark.info/en/download/",bv:9800,bd:8100,bl:2700},
{id:"wiztree",n:"WizTree",c:"الأدوات المساعدة",i:"📊",s:"تحليل مساحة القرص بسرعة.",d:"أكبر الملفات في ثوانٍ.",f:["سرعة","عرض مرئي","مجاني شخصي"],w:"امتلاء القرص.",u:"https://www.diskanalyzer.com",dl:"https://www.diskanalyzer.com/download",bv:8600,bd:7200,bl:2500},
{id:"revo",n:"Revo Uninstaller",c:"الصيانة والتنظيف",i:"🗑️",s:"إلغاء تثبيت عميق.",d:"يزيل البرامج والمخلفات.",f:["إزالة عميقة","مخلفات","نسخة مجانية"],w:"إزالة برامج.",u:"https://www.revouninstaller.com",dl:"https://www.revouninstaller.com/revo-uninstaller-free-download/",bv:10500,bd:8800,bl:2600},
{id:"steam",n:"Steam",c:"الألعاب والمودات",i:"🎮",s:"أكبر منصة ألعاب.",d:"شراء وتشغيل ومبيعات.",f:["مكتبة ضخمة","مبيعات","ورشة عمل"],w:"لاعبي الكمبيوتر.",u:"https://store.steampowered.com",dl:"https://store.steampowered.com/about/",bv:42100,bd:38900,bl:15600}
];
const movies=[
{id:"netflix",n:"Netflix",i:"🎬",s:"أفلام ومسلسلات عالمية باشتراك.",u:"https://www.netflix.com",img:"https://image.tmdb.org/t/p/w500/49WJfeN0moxb9IPfGn8AIqMGskD.jpg",promo:"Stranger Things",bv:52000,bd:0,bl:18000},
{id:"shahid",n:"Shahid",i:"📺",s:"منصة MBC العربية — مسلسلات وأفلام عربية.",u:"https://shahid.mbc.net",img:"https://image.tmdb.org/t/p/w500/qwbQZqwuAZNqioA0VJ8VtQl5ZlJ.jpg",promo:"مسلسلات عربية حصرية",bv:28000,bd:0,bl:9500},
{id:"osn",n:"OSN+",i:"⭐",s:"أفلام ومسلسلات عربية وعالمية.",u:"https://www.osnplus.com",img:"https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",promo:"أحدث الإصدارات",bv:15000,bd:0,bl:4200},
{id:"watchit",n:"Watch iT",i:"🎥",s:"محتوى عربي من شركات إنتاج مصرية.",u:"https://www.watchit.com",img:"https://image.tmdb.org/t/p/w500/1E5baAaEseEojERiIsPkegClFTV.jpg",promo:"دراما مصرية وعربية",bv:11000,bd:0,bl:3100},
{id:"youtube",n:"YouTube Movies",i:"▶️",s:"أفلام ومحتوى مجاني ومدفوع.",u:"https://www.youtube.com/movies",img:"https://image.tmdb.org/t/p/w500/sKCr78MXSLspivE457s0OPjkcRd.jpg",promo:"أفلام ووثائقيات",bv:89000,bd:0,bl:32000},
{id:"tubi",n:"Tubi",i:"🎞️",s:"أفلام ومسلسلات مجانية مع إعلانات.",u:"https://tubitv.com",img:"https://image.tmdb.org/t/p/w500/6Wdl9N4Hf5BMoPwRxXnXbiNLQ6A.jpg",promo:"مكتبة مجانية ضخمة",bv:19000,bd:0,bl:5600},
{id:"pluto",n:"Pluto TV",i:"📡",s:"قنوات وأفلام مجانية مع إعلانات.",u:"https://pluto.tv",img:"https://image.tmdb.org/t/p/w500/tMefBSflR6JJdW29igVtHQWBJKY.jpg",promo:"قنوات بث مباشر مجانية",bv:14000,bd:0,bl:3800},
{id:"archive",n:"Internet Archive",i:"📚",s:"أفلام كلاسيكية ومجانية في المجال العام.",u:"https://archive.org/details/movies",img:"https://image.tmdb.org/t/p/w500/zPD6k5iPZVWbZKXsd2t1yee5XLB.jpg",promo:"كلاسيكيات حرة",bv:22000,bd:0,bl:7100},
{id:"imdbtv",n:"IMDb TV",i:"🏆",s:"أفلام مجانية من أمازون (حسب المنطقة).",u:"https://www.imdb.com/tv/",img:"https://image.tmdb.org/t/p/w500/74xTEgt7R36Fpooo50r9T25onhq.jpg",promo:"عروض مجانية مختارة",bv:16000,bd:0,bl:4500},
{id:"crunchyroll",n:"Crunchyroll",i:"🍥",s:"أنمي ومسلسلات يابانية.",u:"https://www.crunchyroll.com",img:"https://image.tmdb.org/t/p/w500/qwbQZqwuAZNqioA0VJ8VtQl5ZlJ.jpg",promo:"أنمي مترجم ومدبلج",bv:31000,bd:0,bl:12000},
{id:"disneyplus",n:"Disney+",i:"✨",s:"أفلام ومسلسلات Disney وPixar وMarvel وStar Wars في السعودية.",u:"https://www.disneyplus.com/en-sa",promo:"Disney · Pixar · Marvel",bv:0,bd:0,bl:0},
{id:"stctv",n:"stc tv",i:"📺",s:"منصة ترفيه سعودية تضم قنوات وأفلامًا ومسلسلات.",u:"https://www.stctv.com/",promo:"ترفيه عربي وعالمي",bv:0,bd:0,bl:0},
{id:"mubi",n:"MUBI",i:"🎞️",s:"اختيارات سينمائية وأفلام مستقلة منتقاة.",u:"https://mubi.com/",promo:"سينما مختارة",bv:0,bd:0,bl:0},
{id:"viu",n:"Viu",i:"🌸",s:"مسلسلات آسيوية وأعمال ترفيهية متنوعة.",u:"https://www.viu.com/",promo:"دراما آسيوية",bv:0,bd:0,bl:0},
{id:"iqiyi",n:"iQIYI",i:"🎭",s:"أفلام ومسلسلات آسيوية وأنمي.",u:"https://www.iq.com/",promo:"دراما وأفلام آسيوية",bv:0,bd:0,bl:0},
{id:"zee5",n:"ZEE5",i:"🎬",s:"أفلام ومسلسلات هندية ومحتوى متعدد اللغات.",u:"https://www.zee5.com/",promo:"سينما هندية",bv:0,bd:0,bl:0},
{id:"tod",n:"TOD",i:"🏟️",s:"منصة beIN للمحتوى الرياضي والترفيهي حسب الباقة والمنطقة.",u:"https://www.tod.tv/",promo:"ترفيه ورياضة",bv:0,bd:0,bl:0},
{id:"cineby",n:"Cineby",i:"🎬",s:"موقع لاستكشاف الأفلام.",u:"https://cineby.ws/movies",promo:"أفلام",bv:0,bd:0,bl:0},
{id:"primevideo",n:"Prime Video",i:"▶️",s:"أفلام ومسلسلات أصلية ومكتبة عالمية؛ يختلف المحتوى حسب البلد.",u:"https://www.primevideo.com/",promo:"أعمال أصلية وأفلام",bv:0,bd:0,bl:0},
{id:"starzplay",n:"STARZPLAY",i:"⭐",s:"منصة ترفيه تعرض أفلامًا ومسلسلات وقنوات حسب المنطقة.",u:"https://www.starzplay.com/",promo:"أفلام ومسلسلات",bv:0,bd:0,bl:0},
{id:"apple-tv",n:"Apple TV",i:"🍎",s:"أعمال Apple Originals وأفلام للاستئجار أو الشراء حسب التوفر.",u:"https://tv.apple.com/",promo:"Apple Originals",bv:0,bd:0,bl:0},
{id:"plex",n:"Plex",i:"📡",s:"أفلام وقنوات مجانية مدعومة بالإعلانات في الدول المدعومة.",u:"https://www.plex.tv/watch-free/",promo:"مشاهدة مجانية",bv:0,bd:0,bl:0},
{id:"justwatch",n:"JustWatch",i:"🔎",s:"ابحث عن مكان توفر الفيلم أو المسلسل على المنصات الرسمية في بلدك.",u:"https://www.justwatch.com/sa",promo:"دليل منصات المشاهدة",bv:0,bd:0,bl:0},
{id:"google-tv",n:"Google TV",i:"📺",s:"اكتشف الأفلام والمسلسلات وخيارات المشاهدة المتاحة.",u:"https://tv.google/",promo:"اكتشاف ومشاهدة",bv:0,bd:0,bl:0}
];
const themes=[
{id:"winthemes",n:"ثيمات ويندوز الرسمية",i:"🪟",s:"من متجر مايكروسوفت.",u:"https://apps.microsoft.com/search?query=windows%20themes",bv:5400,bd:3200,bl:1100},
{id:"rainmeter",n:"Rainmeter",i:"🌧️",s:"ودجات وسكنات سطح المكتب.",u:"https://www.rainmeter.net",dl:"https://www.rainmeter.net/",bv:8900,bd:6700,bl:2800},
{id:"wallengine",n:"Wallpaper Engine",i:"🖼️",s:"خلفيات متحركة (ستيم).",u:"https://www.wallpaperengine.io",bv:16200,bd:12100,bl:5400},
{id:"translucent",n:"TranslucentTB",i:"🪞",s:"شريط مهام شفاف.",u:"https://apps.microsoft.com/detail/9pf4kz2vn4w9",bv:7100,bd:5800,bl:1900},
{id:"startallback",n:"StartAllBack",i:"🏠",s:"قائمة ابدأ كلاسيكية لويندوز 11.",u:"https://www.startallback.com",dl:"https://www.startallback.com/",bv:9800,bd:7200,bl:3100},
{id:"eartrumpet",n:"EarTrumpet",i:"🔊",s:"تحكم بصوت كل تطبيق.",u:"https://eartrumpet.app",dl:"https://eartrumpet.app/",bv:5200,bd:3900,bl:1700}
];
const EN={
  ui:{badge:"A curated directory • Official links + direct downloads",title:"Software, Games, Mods & Movies Directory",intro:"Your guide to software, games, mods, and movies — all in one place.",views:"Views",downloads:"Downloads",likes:"Likes",apps:"🧰 Software",movies:"🎬 Movies & TV",games:"🎮 Steam Games",mods:"🧩 MODS",themes:"🎨 Themes",search:"Search for software...",movieNote:"Websites for watching movies and TV shows online",gameNote:"Browse the official Steam catalog and search by game title.",gamesSearch:"Search any Steam game...",gamesSearchBtn:"Search",gamesMore:"Load more games",gamesLoading:"Loading games from Steam...",gamesCount:"games found",gamesEmpty:"No games found. Try another title.",gamesError:"Could not load Steam results right now. Try again shortly.",gamesTitle:"🎮 Steam Games",gamesNote:"Browse the official Steam catalog and search by game title. Results load in pages from the store.",steamFull:"Full Steam Store",steamDB:"SteamDB",steamLink:"Steam",adLeft:"Discover new games",adRight:"Trending games",adSubLeft:"Browse new releases on Steam",adSubRight:"Explore trending releases",steamFree:"Steam free-to-play page",modsNote:"Mod tools, mod websites, and Steam databases",themesNote:"Official sources for customizing Windows",footer1:"Official links and direct downloads from developers whenever possible.",footer2:"This directory is not affiliated with any company. Always prefer downloading from the official source.",details:"Details",download:"Download",official:"Official site",direct:"Direct download",close:"Close",features:"Features",forWho:"Who is it for?",watch:"Watch / Open website",noResults:"No results found.",free:"Free to play",gamePage:"Steam game page",updated:"Last list update: November 25, 2026",updatedHint:"Last list update: November 25, 2026 · Check Steam periodically for new offers",all:"All",viewsWord:"views",downloadsWord:"downloads",likesWord:"likes",moviesTag:"Movies"},
  cats:{"الكل":"All","الذكاء الاصطناعي":"AI","الحماية والأمان":"Security","الصيانة والتنظيف":"Maintenance","التصفح والإنترنت":"Browsing & Internet","المكتب والإنتاجية":"Office & Productivity","الوسائط والترفيه":"Media & Entertainment","الأدوات المساعدة":"Utilities","الألعاب والمودات":"Games & Mods","التطوير والبرمجة":"Development"},
  apps:{
   chatgpt:{c:"AI",s:"An intelligent assistant for conversation, writing, and coding.",d:"By OpenAI — writing, translation, summarization, and code.",f:["Arabic/English chat","Writing & translation","Coding"],w:"Students, professionals, and developers."},
   claude:{c:"AI",s:"Excellent for long documents and analysis.",d:"By Anthropic — long-context understanding, writing, and coding.",f:["Long documents","Analysis","Natural conversation"],w:"People working with long documents."},
   copilot:{c:"AI",s:"Microsoft assistant integrated with Windows and Office.",d:"Integrated with Windows 11, Edge, and Office.",f:["Windows integration","Page summaries","Office"],w:"Windows 11 users."},
   malwarebytes:{c:"Security",s:"A powerful malware scanner.",d:"Detects and removes malware and spyware. The free version is great for scanning.",f:["Deep scan","Malware removal","Easy interface"],w:"Additional protection."},
   bitwarden:{c:"Security",s:"A free, open-source password manager.",d:"Encrypted syncing with Passkey support.",f:["Free","Sync","Passkeys"],w:"Password management."},
   protonvpn:{c:"Security",s:"Swiss VPN with a free plan.",d:"Strong encryption. Free plan has no data limit (speed restrictions apply).",f:["Free plan","Strong encryption","No-logs policy"],w:"Privacy."},
   powertoys:{c:"Utilities",s:"Official Microsoft productivity utilities.",d:"FancyZones, quick search, and batch renaming.",f:["FancyZones","Run","Open source"],w:"All Windows users."},
   pcmanager:{c:"Maintenance",s:"Official Microsoft cleanup and performance tool.",d:"Temporary files, startup apps, and memory cleanup.",f:["Cleanup","Startup management","Official"],w:"Beginners."},
   glary:{c:"Maintenance",s:"A comprehensive free maintenance suite.",d:"20+ tools for registry, temporary files, and startup items.",f:["20+ tools","Registry cleanup","Free"],w:"All-around maintenance."},
   bleachbit:{c:"Maintenance",s:"Open-source cleaner with no ads.",d:"Temporary files and privacy cleanup.",f:["Open source","No ads","Privacy"],w:"Fans of free software."},
   everything:{c:"Utilities",s:"Fast file search for Windows.",d:"Instant results as you type.",f:["Instant search","Lightweight","Free"],w:"Finding files."},
   "7zip":{c:"Utilities",s:"Excellent free file archiver.",d:"Supports most formats, high compression, and no ads.",f:["High compression","Open source","Free"],w:"Archiving."},
   sharex:{c:"Utilities",s:"Powerful screen capture and recording.",d:"Images, video, scrolling capture, editing, and uploads.",f:["Advanced capture","Recording","Open source"],w:"Content creators."},
   firefox:{c:"Browsing & Internet",s:"A privacy-focused browser.",d:"Open source with tracking protection.",f:["Privacy","Extensions","Open source"],w:"Privacy-conscious users."},
   brave:{c:"Browsing & Internet",s:"Automatically blocks ads.",d:"Chromium-based browser with ad and tracker blocking.",f:["Ad blocking","Speed","Open source"],w:"A cleaner browsing experience."},
   chrome:{c:"Browsing & Internet",s:"One of the world's most widely used browsers.",d:"Broad compatibility and a huge extension store.",f:["Compatibility","Extensions","Sync"],w:"Everyday browsing."},
   libreoffice:{c:"Office & Productivity",s:"A free alternative to Microsoft Office.",d:"Writer, Calc, and Impress with no subscription.",f:["Free","Office compatibility","Offline"],w:"Anyone avoiding an Office subscription."},
   obsidian:{c:"Office & Productivity",s:"A powerful Markdown note-taking app.",d:"Local files and links between notes.",f:["Local files","Links","Plugins"],w:"Students and researchers."},
   vscode:{c:"Development",s:"A popular code editor.",d:"All major languages, Git, and AI tools.",f:["Extensions","Git","AI","Free"],w:"Developers."},
   notepadpp:{c:"Development",s:"A lightweight text editor.",d:"Syntax highlighting and plugins.",f:["Lightweight","Syntax highlighting","Free"],w:"Programmers."},
   vlc:{c:"Media & Entertainment",s:"Plays almost every media format.",d:"No extra codecs required. Open source.",f:["All formats","No ads","Free"],w:"Watching videos."},
   obs:{c:"Media & Entertainment",s:"Recording and live streaming.",d:"For YouTube, Twitch, and more. Free.",f:["Recording","Streaming","Scenes","Free"],w:"Content creators."},
   audacity:{c:"Media & Entertainment",s:"A free audio editor.",d:"Record, edit, and remove noise.",f:["Recording","Noise removal","Open source"],w:"Podcasts and audio work."},
   handbrake:{c:"Media & Entertainment",s:"Convert and compress video.",d:"Multiple formats with good quality.",f:["Conversion","Compression","Open source"],w:"Large video files."},
   qbittorrent:{c:"Utilities",s:"Ad-free torrent client.",d:"Open source with built-in search.",f:["No ads","Open source","Lightweight"],w:"Torrent users."},
   anydesk:{c:"Utilities",s:"Fast remote access.",d:"Easy to use and works on slower connections.",f:["Fast","Easy","Free for personal use"],w:"Technical support."},
   crystaldisk:{c:"Utilities",s:"Check HDD and SSD health.",d:"SMART data, temperature, and drive status.",f:["SMART","Temperature","Free"],w:"Drive health monitoring."},
   wiztree:{c:"Utilities",s:"Analyze disk space quickly.",d:"Find the largest files in seconds.",f:["Fast","Visual display","Free for personal use"],w:"Low disk space."},
   revo:{c:"Maintenance",s:"Deep software uninstaller.",d:"Removes programs and leftover files.",f:["Deep removal","Leftovers","Free version"],w:"Uninstalling software."},
   steam:{c:"Games & Mods",s:"A major PC gaming platform.",d:"Buy, launch, and discover game sales.",f:["Large library","Sales","Workshop"],w:"PC gamers."}
  },
  movies:{netflix:{s:"Global movies and TV shows with a subscription.",promo:"Stranger Things"},shahid:{s:"MBC's Arabic platform for Arabic series and movies.",promo:"Exclusive Arabic series"},osn:{s:"Arabic and international movies and series.",promo:"Latest releases"},watchit:{s:"Arabic content from Egyptian production companies.",promo:"Egyptian and Arabic drama"},youtube:{s:"Free and paid movies and video content.",promo:"Movies and documentaries"},tubi:{s:"Free movies and series supported by ads.",promo:"Large free library"},pluto:{s:"Free live channels and movies with ads.",promo:"Free live TV channels"},archive:{s:"Free classic films in the public domain.",promo:"Public-domain classics"},imdbtv:{s:"Free movies from Amazon (availability varies by region).",promo:"Selected free titles"},crunchyroll:{s:"Anime and Japanese series.",promo:"Subbed and dubbed anime"},cineby:{s:"A website for exploring movies.",promo:"Movies"}},
  themes:{winthemes:{n:"Official Windows Themes",s:"From the Microsoft Store."},rainmeter:{s:"Desktop widgets and skins."},wallengine:{s:"Animated wallpapers (Steam)."},translucent:{s:"Transparent taskbar."},startallback:{s:"Classic Start menu for Windows 11."},eartrumpet:{s:"Control the volume of each app."}},
  mods:{steamtools:{s:"SteamTools download page."},paradoxplaza:{s:"Paradox's official platform for discovering and downloading game mods."},luatools:{s:"A Windows app for managing Steam manifests, installing add-ons, and repairing games."},steamdb:{s:"A database for Steam: historical prices, player statistics, packages, and updates."},nexus:{s:"A major game mod site with Vortex mod management."}},
  games:{730:{g:"Tactical shooter",s:"A popular free competitive game on Steam."},570:{g:"MOBA",s:"All heroes are free, with deep strategy."},578080:{g:"Battle royale",s:"A classic free-to-play battle royale."},1172470:{g:"Hero shooter",s:"A battle royale featuring heroes with unique abilities."},2767030:{g:"Hero shooter",s:"Marvel heroes in free team battles."},230410:{g:"Co-op action",s:"A highly rated free sci-fi co-op game."},440:{g:"Classic shooter",s:"A lightweight and fun Valve classic."},236390:{g:"Military vehicles",s:"Planes, tanks, and ships — free to play."},1085660:{g:"Looter shooter",s:"The base game is free (some expansions may be paid)."},238960:{g:"ARPG",s:"A deep, free action role-playing game."},2073850:{g:"Destruction shooter",s:"Destructible environments and fast battles — free."},291550:{g:"Platform fighter",s:"A free multiplayer platform fighter."},304930:{g:"Zombie survival",s:"Survival and crafting in a zombie world — free."},1552280:{g:"Aim trainer",s:"Free aim training for competitive games."},1203220:{g:"Battle royale",s:"Melee combat and free battle royale."},444090:{g:"Hero shooter",s:"A classic free hero shooter."},438100:{g:"Social",s:"A free virtual social world."},2420510:{g:"Roguelike",s:"A lightweight and fun free roguelike."}}
};
let lang="ar";try{if(localStorage.getItem("directory_lang")==="en")lang="en"}catch{}
function tr(key){return lang==="en"?(EN.ui[key]||key):({badge:"دليل عربي موثوق • روابط رسمية + تحميل مباشر",title:"دليل برامج وألعاب ومودات وأفلام",intro:"دليلك للبرامج والألعاب والمودات والأفلام في مكان واحد.",views:"مشاهدة",downloads:"تحميل",likes:"إعجاب",apps:"🧰 البرامج",movies:"🎬 أفلام أونلاين",games:"🎮 ألعاب ستيم",mods:"🧩 MOD",themes:"🎨 الثيمات",search:"ابحث عن برنامج...",movieNote:"مواقع مشاهدة أفلام ومسلسلات أونلاين — روابط رسمية ومعروفة",gameNote:"تصفح ألعاب متجر Steam الرسمية وابحث بالاسم.",gamesSearch:"ابحث عن أي لعبة في Steam...",gamesSearchBtn:"بحث",gamesMore:"عرض المزيد من الألعاب",gamesLoading:"جارٍ تحميل الألعاب من Steam...",gamesCount:"لعبة متاحة",gamesEmpty:"ما لقينا ألعاب بهذا الاسم. جرّب اسمًا آخر.",gamesError:"تعذر تحميل نتائج Steam الآن. حاول بعد قليل.",gamesTitle:"🎮 ألعاب Steam",gamesNote:"تصفح ألعاب متجر Steam الرسمية وابحث بالاسم. يتم تحميل النتائج على دفعات من المتجر.",steamFull:"متجر Steam الكامل",steamDB:"SteamDB",steamLink:"Steam",adLeft:"اكتشف الألعاب الجديدة",adRight:"الألعاب الرائجة",adSubLeft:"تصفح الإصدارات الجديدة على Steam",adSubRight:"استكشف الألعاب الرائجة",steamFree:"صفحة المجاني في ستيم",modsNote:"أدوات ومواقع المودات وقواعد بيانات ستيم",themesNote:"مصادر رسمية لتزيين ويندوز",footer1:"الروابط الرسمية والتحميل المباشر من مواقع المطورين قدر الإمكان.",footer2:"هذا الدليل غير تابع لأي شركة. يُفضل التحميل من المصدر الرسمي دائماً.",details:"التفاصيل",download:"تحميل",official:"رسمي",direct:"تحميل مباشر",close:"إغلاق",features:"المميزات",forWho:"لمن يناسب؟",watch:"مشاهدة / فتح الموقع",noResults:"لا توجد نتائج.",free:"مجاني للعب",gamePage:"صفحة اللعبة في ستيم",updated:"آخر تحديث للقائمة: 25 نوفمبر 2026",updatedHint:"آخر تحديث للقائمة: 25 نوفمبر 2026 · راجع ستيم للعروض الجديدة كل فترة",all:"الكل",viewsWord:"مشاهدة",downloadsWord:"تحميل",likesWord:"إعجاب",moviesTag:"أفلام"}[key]||key)}
function localized(item,group){if(lang!=="en")return item;const trn=(EN[group]||{})[item.id];return trn?{...item,...trn}:item}
function setLanguage(next){lang=next;try{localStorage.setItem("directory_lang",lang)}catch{}
document.documentElement.lang=lang;document.documentElement.dir=lang==="en"?"ltr":"rtl";document.querySelectorAll(".lang-switch button").forEach(b=>b.classList.toggle("active",b.dataset.lang===lang));
 const text=(sel,key)=>{const el=document.querySelector(sel);if(el)el.textContent=tr(key)};
 
 document.querySelectorAll(".gstats .gs .lb").forEach((el,i)=>el.textContent=lang==="en"?["Views","Downloads","Likes"][i]:["مشاهدة","تحميل","إعجاب"][i]);
 const labels={home:lang==="en"?"Overview":"الرئيسية",games:lang==="en"?"Game Library":"مكتبة الألعاب",mods:lang==="en"?"Mod Workshop":"ورشة المودات",apps:lang==="en"?"Software Vault":"مركز البرامج",movies:lang==="en"?"Cinema":"سينما",themes:lang==="en"?"Them PC":"Them PC",free:lang==="en"?"Free Games":"ألعاب مجانية",deals:lang==="en"?"Steam Deals":"عروض Steam",upcoming:lang==="en"?"Upcoming Games":"الإصدارات القادمة",guides:lang==="en"?"Game Guides":"الأدلة والحلول",lab:lang==="en"?"Performance Lab (Beta)":"مختبر الأداء والمقارنات (تجريبي)",health:lang==="en"?"PC Health Check (Beta)":"فحص الجهاز (تجريبي)",trending:lang==="en"?"Trending Mods":"المودات الرائجة",tv:lang==="en"?"Live TV":"التلفزيون المباشر",turkish:lang==="en"?"Turkish Series":"مسلسلات تركية",anime:lang==="en"?"Anime":"أنمي"};document.querySelectorAll("#tabs button").forEach(b=>{const el=b.querySelector("span:last-child");if(el)el.textContent=labels[b.dataset.p]||el.textContent});document.querySelectorAll("[data-ar][data-en]").forEach(el=>{const value=lang==="en"?el.dataset.en:el.dataset.ar;if(/[<&]/.test(value)){sbHtmlTarget(el).html=value}else if(el.textContent!==value){el.textContent=value}});const crumb=document.getElementById("crumbText");if(crumb)crumb.textContent=labels[document.querySelector("#tabs button.active")?.dataset.p||"home"];
 $("q").placeholder=tr("search");const animeSearch=$("saAnimeSearch");if(animeSearch)animeSearch.placeholder=lang==="en"?"Search in English or Japanese...":"ابحث بالإنجليزي أو الياباني...";const mn=$("movieNote");if(mn)mn.textContent=tr("movieNote");
 const gt=$("gamesTitle"),gn=$("gamesNote"),gs=$("gameSearch"),gb=$("gameSearchBtn"),gm=$("gamesMore");
 if(gt)gt.textContent=lang==="en"?"Game Library":"مكتبة الألعاب";if(gn)gn.textContent=lang==="en"?"Search Steam and explore games in live batches.":"ابحث في متجر Steam واستكشف الألعاب على دفعات.";if(gs)gs.placeholder=tr("gamesSearch");if(gb)gb.textContent=tr("gamesSearchBtn");if(gm)gm.textContent=tr("gamesMore");
 
 
 cur="الكل";const active=document.querySelector(".page.show")?.id;if(active==="apps"){drawChips();drawApps()}if(active==="movies")drawMovies();if(active==="themes")drawThemes();if(active==="mods")drawMods();if(["guides","lab","trending"].includes(active))drawRedlineResources(active);gLoaded=false;if($("games").classList.contains("show")){gLoaded=true;loadGames(true);}
}

async function sbVisitCountry(){try{const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),1800);try{const r=await fetch("/api/visitor-country",{cache:"no-store",signal:ctrl.signal});if(!r.ok)return null;const d=await r.json();return typeof d.country==="string"&&/^[A-Z]{2}$/.test(d.country)?d.country:null}finally{clearTimeout(timer)}}catch{return null}}
window.sbTrackEvent=async function(eventType,itemKey){
 if(location.origin!=="https://saudi-byte.vercel.app")return false; // Preview does not send production analytics.
 if(!["view","download","visit"].includes(eventType))return;
 try{const country=eventType==="visit"?await sbVisitCountry():null;const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),10000);try{const response=await fetch("https://fsctbkyzgckbuxejiaxe.supabase.co/functions/v1/track-event",{method:"POST",headers:{"Content-Type":"application/json","apikey":"sb_publishable_XpTnggE5lZfaG334Il-eIg_utGn32dI"},body:JSON.stringify({event_type:eventType,item_key:String(itemKey||"site").slice(0,120),country_code:country}),signal:ctrl.signal,keepalive:true});if(!response.ok)return false;return (await response.json())?.accepted===true;}finally{clearTimeout(timer)}}
 catch(err){console.warn("SAUDI BYTE analytics unavailable");return false;}
};
const SK="sg_stats_v3";
let sbStatsFallback=Object.create(null);
function sbCleanStats(raw){const clean=Object.create(null);if(!raw||typeof raw!=="object"||Array.isArray(raw))return clean;for(const [key,value] of Object.entries(raw)){if(["__proto__","constructor","prototype"].includes(key)||key.length>120)continue;if(key==="_sv"){if(Number.isSafeInteger(value)&&value>=0)clean[key]=value;continue}if(!value||typeof value!=="object"||Array.isArray(value))continue;const row=Object.create(null);for(const k of ["views","downs","likes"]){if(Number.isSafeInteger(value[k])&&value[k]>=0)row[k]=value[k]}row.liked=value.liked===true;clean[key]=row}return clean}
function loadS(){try{const raw=localStorage.getItem(SK);if(raw!==null)sbStatsFallback=sbCleanStats(JSON.parse(raw))}catch{}return sbStatsFallback}
function saveS(d){sbStatsFallback=sbCleanStats(d);try{localStorage.setItem(SK,JSON.stringify(sbStatsFallback))}catch{}}
function getS(id,b,stats){const s=(stats||loadS())[id]||{};return{views:(b.bv||0)+(s.views||0),downs:(b.bd||0)+(s.downs||0),likes:(b.bl||0)+(s.likes||0),liked:!!s.liked}}
function bump(id,f,a=1){const st=loadS();if(!st[id])st[id]={};st[id][f]=(st[id][f]||0)+a;saveS(st);if(f==="views"&&window.sbTrackEvent)window.sbTrackEvent("view",id);if(f==="downs"&&window.sbTrackEvent)window.sbTrackEvent("download",id);updG()}
function togLike(id){const st=loadS();if(!st[id])st[id]={};if(st[id].liked){st[id].liked=false;st[id].likes=Math.max(0,(st[id].likes||0)-1)}else{st[id].liked=true;st[id].likes=(st[id].likes||0)+1}saveS(st);updG();return st[id].liked}
function fmt(n){if(n>=1e6)return(n/1e6).toFixed(1)+"M";if(n>=1e3)return(n/1e3).toFixed(1)+"K";return String(n)}
function updG(){let v=0,d=0,l=0;const st=loadS();[...apps,...movies,...themes,...modsList].forEach(a=>{const s=getS(a.id,a,st);v+=s.views;d+=s.downs;l+=s.likes});v+=(st._sv||0);document.getElementById("gV").textContent=fmt(v);document.getElementById("gD").textContent=fmt(d);document.getElementById("gL").textContent=fmt(l)}
(function(){const st=loadS();if(!st._sv){st._sv=1;saveS(st)}})();
const $=id=>document.getElementById(id);const modal=$("modal"),box=$("box");let cur="الكل";
function sbSafeHttp(value){try{const u=new URL(String(value||""));return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password?u.href:"#"}catch{return "#"}}
function openBox(item){bump(item.id,"views");item=localized(item,item.c!==undefined?"apps":(item.id==="steamtools"||item.id==="paradoxplaza"||item.id==="luatools"||item.id==="steamdb"||item.id==="nexus"?"mods":"themes"));const s=getS(item.id,item);const hasDl=!!item.dl;
sbHtmlTarget(box).html=`<h2><span style="font-size:1.5rem">${escapeHtml(item.i)}</span> ${escapeHtml(item.n)}</h2><div class="mstats"><div class="st">👁 <span>${fmt(s.views)}</span> ${tr("viewsWord")}</div><div class="st">⬇ <span>${fmt(s.downs)}</span> ${tr("downloadsWord")}</div><div class="st">❤ <span>${fmt(s.likes)}</span> ${tr("likesWord")}</div></div><p>${escapeHtml(item.d||item.s)}</p>${item.f?`<h4>${tr("features")}</h4><ul>${item.f.map(x=>`<li>${escapeHtml(x)}</li>`).join("")}</ul>`:""}${item.w?`<h4>${tr("forWho")}</h4><p>${escapeHtml(item.w)}</p>`:""}<div class="links">${hasDl?`<a class="btn btn-ok" href="${escapeHtml(sbSafeHttp(item.dl))}" target="_blank" rel="noopener" data-sb-modal-link>⬇ ${tr("direct")}</a>`:""}<a class="btn btn-p" href="${escapeHtml(sbSafeHttp(item.u))}" target="_blank" rel="noopener" data-sb-modal-link>🌐 ${tr("official")}</a></div><button class="close">${tr("close")}</button>`;
box.querySelectorAll("[data-sb-modal-link]").forEach(a=>a.addEventListener("click",e=>{if(a.getAttribute("href")==="#"){e.preventDefault();return;}bump(item.id,"downs")}));box.querySelector(".close").onclick=()=>modal.classList.remove("show");modal.classList.add("show");
setTimeout(()=>{if($("apps").classList.contains("show"))drawApps();if($("themes").classList.contains("show"))drawThemes();if($("movies").classList.contains("show"))drawMovies()},80)}
modal.onclick=e=>{if(e.target===modal)modal.classList.remove("show")};
function sbSetTvSection(id){
 const player=document.getElementById("tv-player");
 if(!player)return;
 if(id!=="tv"){
  const src=player.getAttribute("src");
  if(src&&src!=="about:blank"){player.dataset.initialSrc=src;player.setAttribute("src","about:blank");}
  return;
 }
 if(player.dataset.initialSrc){
  const src=player.dataset.initialSrc;
  delete player.dataset.initialSrc;
  player.setAttribute("src",src);
 }
}
let sbNavEpoch=0;const sbSectionPromises=new Map();
function sbLoadSection(path,ready){if(window[ready])return Promise.resolve();if(sbSectionPromises.has(path))return sbSectionPromises.get(path);const promise=new Promise((resolve,reject)=>{const tag=document.createElement("script");const finish=()=>{clearTimeout(timer);tag.remove()};const timer=setTimeout(()=>{finish();reject(Error("Section load timed out"))},15000);tag.src=sbTrusted.script(path);tag.async=true;tag.onload=()=>{finish();if(window[ready])resolve();else reject(Error("Section initialization failed"))};tag.onerror=()=>{finish();reject(Error("Section unavailable"))};document.head.append(tag)}).catch(e=>{sbSectionPromises.delete(path);throw e});sbSectionPromises.set(path,promise);return promise}
function sbShowSectionStatus(message){const el=document.getElementById("sb-section-load-status");if(el){el.textContent=message||"";el.hidden=!message}}
function goPage(id,shortcut){const epoch=++sbNavEpoch;const needs=id!=="home"&&!window.sbSectionsReady;const needsAnime=id==="anime"&&(!window.sbAnimeCatalogReady||!window.sbAnimeWatchReady);if(needs||needsAnime){sbShowSectionStatus(lang==="en"?"Loading section…":"جاري فتح القسم…");sbLoadSection("/assets/sb-opt-v2/sections-watch.js","sbSectionsReady").then(()=>id==="anime"?sbLoadSection("/assets/sb-opt-v2/anime-catalog.js","sbAnimeCatalogReady").then(()=>sbLoadSection("/assets/sb-opt-v2/anime.js","sbAnimeWatchReady")):null).then(()=>{if(epoch===sbNavEpoch){sbShowSectionStatus("");sbOpenPage(id,shortcut)}}).catch(()=>{if(epoch===sbNavEpoch){sbShowSectionStatus(lang==="en"?"Could not load section. Select it again to retry.":"تعذر فتح القسم، اختره مرة أخرى للمحاولة.");setTimeout(()=>{if(epoch===sbNavEpoch)sbShowSectionStatus("")},4000)}});return;}sbShowSectionStatus("");sbOpenPage(id,shortcut)}
function sbOpenPage(id,shortcut){sbSetTvSection(id);var sbState=document.getElementById("sb-menu-state");if(sbState)sbState.checked=false;document.querySelectorAll("#tabs button").forEach(x=>x.classList.toggle("active",x.dataset.p===id));document.querySelectorAll(".page").forEach(p=>p.classList.toggle("show",p.id===id));if(id==="lab")window.sbChooseLabTool?.(shortcut==="sb-builder"?"sb-builder":"sb-upgrade");if(id==="health")window.sbChooseLabTool?.("sb-protection-health");const labels={home:lang==="en"?"Overview":"الرئيسية",games:lang==="en"?"Game Library":"مكتبة الألعاب",mods:lang==="en"?"Mod Workshop":"ورشة المودات",apps:lang==="en"?"Software Vault":"مركز البرامج",movies:lang==="en"?"Cinema":"سينما",themes:lang==="en"?"Them PC":"Them PC",free:lang==="en"?"Free Games":"ألعاب مجانية",deals:lang==="en"?"Steam Deals":"عروض Steam",upcoming:lang==="en"?"Upcoming Games":"الإصدارات القادمة",guides:lang==="en"?"Game Guides":"الأدلة والحلول",lab:lang==="en"?"Performance Lab (Beta)":"مختبر الأداء والمقارنات (تجريبي)",health:lang==="en"?"PC Health Check (Beta)":"فحص الجهاز (تجريبي)",trending:lang==="en"?"Trending Mods":"المودات الرائجة",tv:lang==="en"?"Live TV":"التلفزيون المباشر",turkish:lang==="en"?"Turkish Series":"مسلسلات تركية",anime:lang==="en"?"Anime":"أنمي"};$("crumbText").textContent=labels[id]||id;if(id==="apps"){drawChips();drawApps();window.sbRefreshPublishedApps?.();}if(id==="themes")drawThemes();if(id==="movies")drawMovies();if(id==="games"){loadGamesOnOpen();window.sbRefreshCuratedGames?.();}if(id==="mods")drawMods();if(["free","deals","upcoming"].includes(id))loadSteamCollection(id,false);if(["guides","lab","trending"].includes(id))drawRedlineResources(id);if(["apps","themes","movies","mods","guides","lab","trending"].includes(id))setTimeout(anim,20);window.scrollTo({top:0,behavior:"instant"});window.dispatchEvent(new CustomEvent("sb-page-opened",{detail:{id,shortcut}}))}document.querySelectorAll("#tabs button").forEach(b=>{b.onclick=()=>goPage(b.dataset.p,b.dataset.sbLabShortcut)});
function drawChips(){const el=$("sb-app-category");if(!el)return;const values=[...new Set([...cats,...apps.map(a=>a.c).filter(Boolean)])];el.replaceChildren(...values.map(c=>{const o=document.createElement("option");o.value=c;o.textContent=lang==="en"?(EN.cats[c]||c):c;return o}));if(!values.includes(cur))cur="الكل";el.value=cur;el.onchange=()=>{cur=el.value;drawApps()}}
let sbAnimFrame=0;
function anim(){if(sbAnimFrame)cancelAnimationFrame(sbAnimFrame);sbAnimFrame=requestAnimationFrame(()=>{sbAnimFrame=0;document.querySelectorAll(".page.show .card").forEach(c=>c.classList.add("vis"))})}
function brandIconMarkup(item){let domain='';try{domain=new URL(item.u).hostname.replace(/^www\./,'');}catch(e){}const fallback=escapeHtml(item.i||'◈');if(!domain)return '<span class="brand-fallback" style="display:grid">'+fallback+'</span>';return '<span class="brand-fallback">'+fallback+'</span><img src="https://www.google.com/s2/favicons?domain='+encodeURIComponent(domain)+'&sz=128" alt="" loading="lazy" referrerpolicy="no-referrer" data-sb-image-fallback="brand">';}
function makeCard(item){const rawItem=item;item=localized(item,item.c!==undefined?"apps":(["steamtools","paradoxplaza","luatools","steamdb","nexus"].includes(item.id)?"mods":"themes"));const s=getS(item.id,item);const d=document.createElement("div");d.className="card";d.dataset.sbKey=String(rawItem.id||"");d.dataset.sbAccess=rawItem.dl?"download":"web";const tx=[rawItem.s,rawItem.d,...(Array.isArray(rawItem.f)?rawItem.f:[])].join(" ");d.dataset.sbLicense=/مفتوح المصدر|open.source/i.test(tx)?"open":/مجاني شخصي|free for personal/i.test(tx)?"personal":/خطة مجانية|نسخة مجانية|free plan|free version/i.test(tx)?"tier":/مجاني|مجانية|\bfree\b/i.test(tx)?"free":"unknown";const hasDl=!!item.dl;const cover=item.img||"https://fsctbkyzgckbuxejiaxe.supabase.co/storage/v1/object/public/app-images/saudi-byte-cover.png";
sbHtmlTarget(d).html=`<img class="app-cover" src="${escapeHtml(sbSafeHttp(cover))}" alt="${escapeHtml(item.n)}" loading="lazy" decoding="async" data-sb-image-fallback="hide"><div class="ctop"><div class="ico">${brandIconMarkup(item)}</div><div class="ctitle"><h3>${escapeHtml(item.n)}</h3>${item.c?`<div class="tag">${escapeHtml(item.c)}</div>`:""}</div></div><p class="cdesc">${escapeHtml(item.s)}</p><div class="cstats"><div class="st">👁 <span>${fmt(s.views)}</span></div><div class="st">⬇ <span>${fmt(s.downs)}</span></div><div class="st lk ${s.liked?"on":""}">${s.liked?"❤️":"🤍"} <span>${fmt(s.likes)}</span></div></div><div class="cacts"><button class="btn btn-g det">${tr("details")}</button>${hasDl?`<a class="btn btn-ok" href="${escapeHtml(sbSafeHttp(item.dl))}" target="_blank" rel="noopener" data-dl>⬇ ${tr("download")}</a>`:""}<a class="btn btn-p" href="${escapeHtml(sbSafeHttp(item.u))}" target="_blank" rel="noopener" data-dl>🌐 ${tr("official")}</a></div>`;
d.querySelector(".det").onclick=()=>openBox(item);d.querySelectorAll("[data-dl]").forEach(el=>el.onclick=e=>{if(el.getAttribute("href")==="#"){e.preventDefault();return;}bump(item.id,"downs")});
const lk=d.querySelector(".lk");lk.onclick=e=>{e.stopPropagation();const liked=togLike(item.id);const ns=getS(item.id,item);lk.classList.toggle("on",liked);sbHtmlTarget(lk).html=`${liked?"❤️":"🤍"} <span>${fmt(ns.likes)}</span>`};return d}
function drawApps(){const t=$("q").value.trim().toLowerCase();sbHtmlTarget($("appGrid")).html="";const f=apps.filter(a=>{const x=localized(a,"apps");return(cur==="الكل"||a.c===cur)&&[x.n,x.s,x.c].some(v=>String(v||"").toLowerCase().includes(t))});if(!f.length){sbHtmlTarget($("appGrid")).html=`<p class="note" style="grid-column:1/-1">${tr("noResults")}</p>`;return}f.forEach(a=>$("appGrid").appendChild(makeCard(a)));anim()}
$("q").oninput=drawApps;
function drawMovies(){
  const g=$("movieGrid");if(!g)return;sbHtmlTarget(g).html="";
  movies.forEach(raw=>{
    const m=localized(raw,"movies");
    const s=getS(m.id,m);
    const d=document.createElement("div");d.className="card";
    d.dataset.sbKey=String(raw.id||"");const poster=m.img?`<img class="gimg" src="${m.img}" alt="${m.promo||m.n}" loading="lazy" data-sb-image-fallback="hide">`:"";
    const promo=m.promo?`<div class="tag" style="margin-bottom:8px">🎞 ${m.promo}</div>`:"";
    sbHtmlTarget(d).html=`${poster}
      <div class="ctop"><div class="ico">${brandIconMarkup(m)}</div><div class="ctitle"><h3>${m.n}</h3></div></div>
      ${promo}
      <p class="cdesc">${m.s}</p>
      <div class="cstats">
        <div class="st">👁 <span>${fmt(s.views)}</span></div>
        <div class="st lk ${s.liked?"on":""}">${s.liked?"❤️":"🤍"} <span>${fmt(s.likes)}</span></div>
      </div>
      <div class="cacts">
        <a class="btn btn-p" href="${m.u}" target="_blank" rel="noopener" data-dl style="flex:1">${tr("watch")}</a>
      </div>`;
    d.querySelectorAll("[data-dl]").forEach(el=>el.onclick=()=>bump(m.id,"downs"));
    const lk=d.querySelector(".lk");
    if(lk) lk.onclick=e=>{e.stopPropagation();const liked=togLike(m.id);const ns=getS(m.id,m);lk.classList.toggle("on",liked);sbHtmlTarget(lk).html=`${liked?"❤️":"🤍"} <span>${fmt(ns.likes)}</span>`};
    g.appendChild(d);
  });
  anim();
}
function drawThemes(){sbHtmlTarget($("themeGrid")).html="";themes.forEach(t=>$("themeGrid").appendChild(makeCard(t)));anim()}


const modsList = [
  {id:"steamtools",n:"SteamTools",i:"🛠️",s:"صفحة تنزيل أداة SteamTools.",u:"https://steamtools.net/download",dl:"https://steamtools.net/download",bv:0,bd:0,bl:0},
  {id:"paradoxplaza",n:"Paradox Mods",i:"🏰",s:"منصة Paradox الرسمية لاكتشاف وتنزيل تعديلات الألعاب.",u:"https://mods.paradoxplaza.com/",bv:0,bd:0,bl:0},
  {id:"luatools",n:"LuaTools",i:"🎮",s:"تطبيق ويندوز لإدارة مانيفست ستيم وتثبيت الإضافات وإصلاح الألعاب.",u:"https://lua.tools/app",dl:"https://lua.tools/app",bv:8500,bd:6200,bl:2800},

  {id:"steamdb",n:"SteamDB",i:"📊",s:"قاعدة بيانات لكل شيء على ستيم: أسعار تاريخية، إحصائيات اللاعبين، الحزم والتحديثات.",u:"https://steamdb.info/",bv:22000,bd:0,bl:7800},
  {id:"nexus",n:"Nexus Mods",i:"🧩",s:"أكبر موقع لمودات وتعديلات الألعاب مع Vortex لإدارة المودات.",u:"https://www.nexusmods.com",bv:14700,bd:10200,bl:4300}
];
function drawMods(){
  const g=$("modGrid");
  if(!g)return;
  sbHtmlTarget(g).html="";
  modsList.forEach(m=>g.appendChild(makeCard(m)));
  anim();
}

let gamesStart=0,gamesTotal=0,gamesBusy=false,gamesTerm="",gamesDebounce=null,gamesRequestId=0,sbGamesLastRefresh=0;
const GAMES_PAGE_SIZE=50;
const steamProxy="https://proxy.cors.dev/";
async function steamFetchUrl(url){let last;for(const target of [steamProxy+url,url]){const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),12000);try{const response=await fetch(target,{credentials:"omit",headers:{"Accept":"application/json"},signal:ctl.signal});if(!response.ok)throw Error("Steam HTTP "+response.status);const data=await response.json();if(!data||typeof data!=="object"||data.success===false)throw Error("Invalid Steam response");return data}catch(e){last=e}finally{clearTimeout(timer)}}throw last||Error("Steam unavailable")}
function sbSelectedTag(kind){return document.getElementById("sb-genre-"+kind)?.value||""}
function steamSearchUrl(term,start){const u=new URL("https://store.steampowered.com/search/results/");u.searchParams.set("term",term);u.searchParams.set("query",term);u.searchParams.set("start",String(start));u.searchParams.set("count",String(GAMES_PAGE_SIZE));u.searchParams.set("category1","998");u.searchParams.set("infinite","1");u.searchParams.set("ignore_preferences","1");u.searchParams.set("json","1");u.searchParams.set("cc","sa");u.searchParams.set("l",lang==="en"?"english":"arabic");const tag=sbSelectedTag("games");if(tag)u.searchParams.set("tags",tag);return u.toString()}
function sbReleaseDate(raw){
 const v=String(raw||"").trim(),months=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
 let y,m,d,hit=v.match(/^(\d{4})-(\d{2})-(\d{2})$/);
 if(hit){y=+hit[1];m=+hit[2];d=+hit[3]}
 else if(hit=v.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/)){m=months.indexOf(hit[1].slice(0,3).toLowerCase())+1;d=+hit[2];y=+hit[3]}
 else if(hit=v.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/)){d=+hit[1];m=months.indexOf(hit[2].slice(0,3).toLowerCase())+1;y=+hit[3]}
 else return "";
 if(y<2000||y>2100||m<1||m>12||d<1||d>31)return "";const dt=new Date(Date.UTC(y,m-1,d));return dt.getUTCFullYear()===y&&dt.getUTCMonth()===m-1&&dt.getUTCDate()===d?dt.toISOString().slice(0,10):"";
}
function sbSarPrice(minor){return minor==null||minor===""||!Number.isFinite(Number(minor))||Number(minor)<0?"":new Intl.NumberFormat(lang==="en"?"en-SA":"ar-SA",{style:"currency",currency:"SAR"}).format(Number(minor)/100)}
function sbSteamDeal(v){const currency=String(v.currency||"").toUpperCase();const sar=currency==="SAR"||(!currency&&/SAR|ر\.?\s*س|ريال|SR\b/i.test(String(v.final_price_formatted||"")));return {id:v.id,name:v.name,img:v.header_image,discount_percent:v.discount_percent,original_price:sar?(sbSarPrice(v.original_price)||v.original_price_formatted||""):(v.original_price_formatted||""),final_price:sar?(sbSarPrice(v.final_price)||v.final_price_formatted||""):(v.final_price_formatted||""),final_price_minor:sar?v.final_price:null}}
function parseSteamRows(data){const html=data?.results_html||data?.resultsHtml||"";if(!html)return[];const doc=new DOMParser().parseFromString(sbTrusted.html(html),"text/html");return [...doc.querySelectorAll("a.search_result_row")].map(a=>{const id=Number((a.getAttribute("data-ds-appid")||"").split(",")[0]);const name=a.querySelector(".title")?.textContent?.trim();const img=a.querySelector(".search_capsule img")?.getAttribute("src")||a.querySelector("img")?.getAttribute("src")||"";const p=a.querySelector(".discount_final_price,.search_price");const raw=p?.textContent?.trim()||"";const priceType=/free|مجاني/i.test(raw)?"free":/\d/.test(raw)?"paid":"unknown";const releaseRaw=a.querySelector(".search_released")?.textContent?.trim()||"";const finalText=a.querySelector(".discount_final_price")?.textContent?.trim()||"",originalText=a.querySelector(".discount_original_price")?.textContent?.trim()||"",discountText=a.querySelector(".discount_pct")?.textContent||"",percent=Number(discountText.match(/\d+/)?.[0]||0),minor=a.getAttribute("data-price-final"),sar=/SAR|ر\.?\s*س|ريال|SR\b/i.test(finalText);return{id,name,img,priceType,releaseRaw,releaseDate:sbReleaseDate(releaseRaw),discount_percent:percent,original_price:originalText,final_price:finalText,final_price_minor:sar&&minor!==null&&/^\d+$/.test(minor)?Number(minor):null}}).filter(x=>x.id&&x.name)}
function gameCard(x){const d=document.createElement("article");d.className="card vis game-card";d.dataset.priceType=x.priceType||"unknown";d.dataset.sbSteamId=String(x.id);const image=x.img?`<img class="gimg" src="${escapeHtml(sbSafeHttp(x.img))}" alt="${escapeHtml(x.name)}" loading="lazy" data-sb-image-fallback="hide">`:"";sbHtmlTarget(d).html=`${image}<div class="game-content"><h3>${escapeHtml(x.name)}</h3><div class="tag" style="color:var(--m);font-size:.75rem">Steam App ID: ${x.id}</div><div class="game-links"><a class="steam-link" href="https://store.steampowered.com/app/${x.id}/" target="_blank" rel="noopener">🎮 ${tr("steamLink")}</a><a class="db-link" href="https://steamdb.info/app/${x.id}/" target="_blank" rel="noopener">📊 ${tr("steamDB")}</a></div></div>`;return d}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function setGamesStatus(message){const e=$("gamesStatus");if(e)e.textContent=message}
async function loadGames(reset=false){if(gamesBusy&&!reset)return;let requestId=gamesRequestId;if(reset){requestId=++gamesRequestId;gamesStart=0;gamesTotal=0;gamesTerm=$("gameSearch").value.trim()}gamesBusy=true;setGamesStatus(lang==="en"?"Refreshing live Steam catalog…":"جارٍ تحديث مكتبة Steam مباشرة…");$("gamesMore").disabled=true;
try{const data=await steamFetchUrl(steamSearchUrl(gamesTerm,gamesStart));if(requestId!==gamesRequestId)return;if(data?.success===false)throw new Error("Steam returned an error");let rows=parseSteamRows(data);gamesTotal=Number(data.total_count||gamesTotal||rows.length);if(rows.length===0&&gamesTerm&&!sbSelectedTag("games")){const fallback=await steamFetchUrl(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(gamesTerm)}&l=${lang==="en"?"english":"arabic"}&cc=sa`);if(requestId!==gamesRequestId)return;rows=(fallback.items||[]).filter(x=>x.type==="app").map(x=>({id:x.id,name:x.name,img:x.tiny_image}));gamesTotal=rows.length}if(reset&&rows.length===0){sbGamesLastRefresh=Date.now();sbHtmlTarget($("gameGrid")).html="";$("gamesMore").hidden=true;setGamesStatus(tr("gamesEmpty"));return}const frag=document.createDocumentFragment();rows.forEach(x=>frag.appendChild(gameCard(x)));if(reset){sbHtmlTarget($("gameGrid")).html="";gamesStart=0}$("gameGrid").appendChild(frag);gamesStart+=rows.length;sbGamesLastRefresh=Date.now();const stamp=new Date().toLocaleTimeString(lang==="en"?"en-US":"ar-SA",{hour:"2-digit",minute:"2-digit"});setGamesStatus(`${gamesStart.toLocaleString()} / ${gamesTotal.toLocaleString()} ${tr("gamesCount")} · ${lang==="en"?"Updated":"آخر تحديث"}: ${stamp} · ${lang==="en"?"Auto-refresh every 5 minutes":"تحديث تلقائي كل 5 دقائق"}`);$("gamesMore").hidden=rows.length<GAMES_PAGE_SIZE||gamesStart>=gamesTotal;
}catch(e){if(requestId===gamesRequestId){setGamesStatus(lang==="en"?"Steam could not be reached. Existing results are kept; retrying automatically.":"تعذر الاتصال بمتجر Steam. أبقينا النتائج الحالية وسنعيد المحاولة تلقائياً.");$("gamesMore").hidden=false}}
finally{if(requestId===gamesRequestId){gamesBusy=false;$("gamesMore").disabled=false}}}
function initGamesSearch(){const input=$("gameSearch"),btn=$("gameSearchBtn"),more=$("gamesMore");if(!input||input.dataset.ready)return;input.dataset.ready="1";btn.addEventListener("click",()=>loadGames(true));input.addEventListener("keydown",e=>{if(e.key==="Enter")loadGames(true)});input.addEventListener("input",()=>{clearTimeout(gamesDebounce);gamesDebounce=setTimeout(()=>loadGames(true),450)});more.addEventListener("click",()=>loadGames(false));}
let gLoaded=false;
function loadGamesOnOpen(){initGamesSearch();if(!gLoaded){gLoaded=true;loadGames(true)}}
// Keep the visible Steam library fresh while the page is open. Refreshes pause in background tabs.
setInterval(()=>{const gamesPage=$("games");if(gamesPage?.classList.contains("show")&&!document.hidden&&!gamesBusy&&gamesStart<=GAMES_PAGE_SIZE&&document.activeElement!==$("gameSearch")){loadGames(true)}},5*60*1000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&$("games")?.classList.contains("show")&&gLoaded&&!gamesBusy&&gamesStart<=GAMES_PAGE_SIZE&&Date.now()-sbGamesLastRefresh>=5*60*1000){loadGames(true)}});



// Steam discovery: free-to-play, specials and upcoming releases.
const sbSteamCachePrefix="sb_steam_v6_",sbSteamCacheMaxAge=24*60*60*1000;
function sbCacheKey(kind,tag,language){return sbSteamCachePrefix+kind+"_"+tag+"_"+language}
function sbValidSteamRow(x){return x&&Number.isSafeInteger(Number(x.id))&&Number(x.id)>0&&typeof x.name==="string"&&x.name.length>0}
function sbReadSteamCache(kind,tag,language){try{const c=JSON.parse(sessionStorage.getItem(sbCacheKey(kind,tag,language))||"null");if(c&&Number.isFinite(c.at)&&Date.now()-c.at>=0&&Date.now()-c.at<sbSteamCacheMaxAge&&Array.isArray(c.rows)&&c.rows.every(sbValidSteamRow))return c}catch(e){}return null}
function sbWriteSteamCache(kind,tag,language,rows){try{sessionStorage.setItem(sbCacheKey(kind,tag,language),JSON.stringify({at:Date.now(),rows:rows.filter(sbValidSteamRow).slice(0,36)}))}catch(e){}}
function sbSteamStamp(at){return new Date(at).toLocaleString(lang==="en"?"en-GB":"ar-SA-u-ca-gregory",{dateStyle:"short",timeStyle:"short"})}
const steamCollections={free:{loaded:false,busy:false},deals:{loaded:false,busy:false},upcoming:{loaded:false,busy:false}};
function steamCollectionSearch(kind){const u=new URL("https://store.steampowered.com/search/results/");u.searchParams.set("query","");u.searchParams.set("start","0");u.searchParams.set("count","36");u.searchParams.set("category1","998");u.searchParams.set("infinite","1");u.searchParams.set("ignore_preferences","1");u.searchParams.set("json","1");u.searchParams.set("cc","sa");u.searchParams.set("l",lang==="en"?"english":"arabic");const tag=sbSelectedTag(kind);if(tag)u.searchParams.set("tags",tag);if(kind==="deals")u.searchParams.set("specials","1");if(kind==="free")u.searchParams.set("maxprice","free");if(kind==="upcoming"){u.searchParams.set("filter","comingsoon");u.searchParams.set("l","english");}return u.toString()}
function steamCollectionCard(x,kind){const d=document.createElement("article");d.className="card collection-card vis";d.dataset.sbSteamId=String(x.id);if(kind==="upcoming"){d.dataset.sbRelease=x.releaseDate||"";d.dataset.sbReleaseRaw=x.releaseRaw||"";}if(kind==="deals"){d.dataset.discount=String(x.discount_percent||0);d.dataset.price=x.final_price_minor==null?"":String(x.final_price_minor/100);}const img=x.img?`<img class="gimg" src="${escapeHtml(sbSafeHttp(x.img))}" alt="${escapeHtml(x.name)}" loading="lazy" data-sb-image-fallback="hide">`:"";let price="";if(kind==="deals"){const missing=lang==="en"?"Unavailable":"غير متاح";price=`<div class="sb-deal-values"><span>${lang==="en"?"Before":"قبل الخصم"} <s class="muted-price">${escapeHtml(x.original_price||missing)}</s></span><span>${lang==="en"?"After":"بعد الخصم"} <strong class="current-price">${escapeHtml(x.final_price||missing)}</strong></span><span>${lang==="en"?"Discount":"نسبة الخصم"} <b class="discount">${Number(x.discount_percent||0)}%</b></span></div>`;}if(kind==="upcoming"){const validRelease=typeof x.releaseDate==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x.releaseDate)&&Number.isFinite(Date.parse(x.releaseDate+"T00:00:00Z"));const date=validRelease?new Intl.DateTimeFormat(lang==="en"?"en-GB":"ar-SA-u-ca-gregory",{dateStyle:"medium",timeZone:"UTC"}).format(new Date(x.releaseDate+"T00:00:00Z")):x.releaseRaw||(lang==="en"?"Not announced":"لم يحدد بعد");price=`<p class="note" style="margin:10px 0">${lang==="en"?"Release date":"موعد الإصدار"}: ${escapeHtml(date)}</p>`;}const tag=kind==="free"?(lang==="en"?"Free to play":"مجانية للعب"):kind==="upcoming"?(lang==="en"?"Coming soon":"قريبًا"):"";sbHtmlTarget(d).html=`${img}<div class="ctop"><div class="ctitle"><h3>${escapeHtml(x.name||"")}</h3></div></div>${tag?`<div class="tag">${tag}</div>`:""}${price}<div class="cacts"><a class="btn btn-p" href="https://store.steampowered.com/app/${Number(x.id)}/" target="_blank" rel="noopener">🎮 ${lang==="en"?"Steam Store":"متجر Steam"}</a><a class="btn btn-g" href="https://steamdb.info/app/${Number(x.id)}/" target="_blank" rel="noopener">SteamDB</a></div>`;return d}
function steamCollectionStatus(kind,msg){const e=$(kind+"Status");if(e)e.textContent=msg}
async function loadSteamCollection(kind,force=false){const state=steamCollections[kind];if(!state||(!force&&state.busy)||(!force&&state.loaded&&state.shownTag===sbSelectedTag(kind)&&state.shownLanguage===lang&&Date.now()-(state.updatedAt||0)<5*60*1000))return;const requestId=(state.requestId||0)+1;state.requestId=requestId;state.busy=true;const grid=$(kind+"Grid"),tag=sbSelectedTag(kind),language=lang;const cached=sbReadSteamCache(kind,tag,language);if(cached&&(!grid.querySelector(".collection-card")||state.shownTag!==tag||state.shownLanguage!==language)){grid.replaceChildren(...cached.rows.map(v=>steamCollectionCard(v,kind)));state.shownTag=tag;state.shownLanguage=language;}steamCollectionStatus(kind,lang==="en"?"Loading live Steam data…":"جارٍ تحميل بيانات Steam المباشرة…");try{let rows=[];if(kind==="deals"&&!tag){const data=await steamFetchUrl("https://store.steampowered.com/api/featuredcategories/?cc=sa&l="+(lang==="en"?"english":"arabic"));if(!Array.isArray(data?.specials?.items))throw Error("Missing Steam deals");rows=data.specials.items.filter(v=>Number(v.discount_percent)>0).map(sbSteamDeal);}else{const data=await steamFetchUrl(steamCollectionSearch(kind));if(data?.success===false||typeof (data?.results_html??data?.resultsHtml)!=="string")throw Error("Steam returned an incomplete search");rows=parseSteamRows(data);if(kind==="deals")rows=rows.filter(x=>x.discount_percent>0);}if(requestId!==state.requestId||sbSelectedTag(kind)!==tag||lang!==language)return;if(!rows.length){grid.replaceChildren();state.loaded=true;state.shownTag=tag;state.shownLanguage=language;state.updatedAt=Date.now();sbWriteSteamCache(kind,tag,language,[]);steamCollectionStatus(kind,lang==="en"?"No matching games":"لا توجد ألعاب مطابقة");return;}if(kind==="upcoming")rows.sort((a,b)=>(a.releaseDate||"9999").localeCompare(b.releaseDate||"9999"));sbHtmlTarget(grid).html="";rows.slice(0,36).forEach(v=>grid.appendChild(steamCollectionCard(v,kind)));state.loaded=true;state.shownTag=tag;state.shownLanguage=language;state.updatedAt=Date.now();sbWriteSteamCache(kind,tag,language,rows);steamCollectionStatus(kind,`${Math.min(rows.length,36)} ${lang==="en"?"games · Updated":"لعبة · آخر تحديث"} ${new Date().toLocaleTimeString(lang==="en"?"en-US":"ar-SA",{hour:"2-digit",minute:"2-digit"})}`);}catch(err){if(requestId!==state.requestId)return;steamCollectionStatus(kind,lang==="en"?"Steam data is temporarily unavailable. Open the official Steam page instead.":"تعذر جلب بيانات Steam مؤقتًا. يمكنك فتح صفحة Steam الرسمية أدناه.");if(grid.querySelector(".collection-card")){const at=state.shownTag===tag&&state.shownLanguage===language?(cached?.at||state.updatedAt):null;steamCollectionStatus(kind,(lang==="en"?"Refresh failed · cached data, prices may have changed":"تعذر التحديث · بيانات محفوظة وقد تكون الأسعار تغيرت")+(at?" · "+sbSteamStamp(at):""));}if(!grid.children.length){const destinations={free:["https://store.steampowered.com/genre/Free%20to%20Play/","Steam Free to Play"],deals:["https://store.steampowered.com/specials/","Steam Specials"],upcoming:["https://store.steampowered.com/search/?filter=comingsoon","Steam Upcoming"]};const box=document.createElement("div");box.className="collection-empty";const a=document.createElement("a");a.className="btn btn-red";a.href=destinations[kind][0];a.target="_blank";a.rel="noopener";a.textContent=destinations[kind][1];box.appendChild(a);grid.appendChild(box);}}finally{if(requestId===state.requestId)state.busy=false}}
const redlineResources={guides:[{i:"📚",n:"Steam Community Guides",d:"أدلة وشروحات من مجتمع اللاعبين.",u:"https://steamcommunity.com/guides/"},{i:"🧭",n:"IGN Guides",d:"حلول المهمات والزعماء والأسرار.",u:"https://www.ign.com/wikis"},{i:"🎯",n:"GameFAQs",d:"حلول مكتوبة وأسئلة وأجوبة للألعاب.",u:"https://gamefaqs.gamespot.com/"},{i:"🗺️",n:"Fandom Game Wikis",d:"ويكيات الألعاب والشخصيات والعناصر.",u:"https://www.fandom.com/topics/video-games"}],lab:[{i:"🧪",n:"Can You RUN It",d:"تحقق من توافق جهازك مع متطلبات تشغيل الألعاب.",u:"https://www.systemrequirementslab.com/cyri"},{i:"📋",n:"PCGamingWiki",d:"إصلاح المشاكل التقنية والإعدادات والحفظ.",u:"https://www.pcgamingwiki.com/"},{i:"🎮",n:"Steam Hardware Survey",d:"إحصائيات العتاد لدى لاعبي Steam.",u:"https://store.steampowered.com/hwsurvey/"},{i:"📊",n:"TechPowerUp GPU Database",d:"مواصفات بطاقات الرسوميات ومقارنتها.",u:"https://www.techpowerup.com/gpu-specs/"}],trending:[{i:"🔥",n:"Nexus Mods",d:"مودات رائجة ومجتمعات تعديل واسعة.",u:"https://www.nexusmods.com/"},{i:"⭐",n:"Steam Workshop",d:"محتوى المجتمع للألعاب المدعومة.",u:"https://steamcommunity.com/workshop/"},{i:"🧩",n:"Mod DB",d:"مودات وتحويلات كاملة وأخبار التعديل.",u:"https://www.moddb.com/mods"},{i:"🛠️",n:"Thunderstore",d:"مودات ومجموعات تعديل لألعاب متعددة.",u:"https://thunderstore.io/"},
{i:"🧱",n:"CurseForge",d:"مكتبة مودات وحزم تعديل لألعاب مثل Minecraft وغيرها.",u:"https://www.curseforge.com/"},
{i:"🌿",n:"Modrinth",d:"منصة مفتوحة لمودات وموارد Minecraft.",u:"https://modrinth.com/"},
{i:"🚗",n:"GTA5-Mods",d:"سيارات وخرائط وسكربتات وتعديلات GTA V.",u:"https://www.gta5-mods.com/"},
{i:"🚓",n:"LCPDFR",d:"مودات الشرطة والمركبات والسكربتات لسلسلة GTA.",u:"https://www.lcpdfr.com/"},
{i:"🏙️",n:"Cities: Skylines Mods",d:"إضافات وأصول وتعديلات لمحاكاة المدن.",u:"https://mods.paradoxplaza.com/games/cities_skylines_2"}]};
function drawRedlineResources(kind){const grid=$(kind+"Grid");if(!grid)return;sbHtmlTarget(grid).html="";redlineResources[kind].forEach(v=>{const d=document.createElement("article");d.className="card vis";d.dataset.sbKey=v.n;sbHtmlTarget(d).html=`<div class="ctop"><div class="ico">${v.i}</div><div class="ctitle"><h3>${v.n}</h3></div></div><p class="cdesc">${lang==="en"?(v.de||v.d):v.d}</p><div class="cacts"><a class="btn btn-p" href="${v.u}" target="_blank" rel="noopener">${lang==="en"?"Open website":"فتح الموقع"} ↗</a></div>`;grid.appendChild(d)})}
setInterval(()=>{for(const k of Object.keys(steamCollections)){if($(k)?.classList.contains("show")&&!document.hidden&&!steamCollections[k].busy)loadSteamCollection(k,true)}},5*60*1000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)for(const k of Object.keys(steamCollections)){if($(k)?.classList.contains("show"))loadSteamCollection(k,false)}});

updG();document.querySelectorAll(".lang-switch button").forEach(b=>b.addEventListener("click",()=>setLanguage(b.dataset.lang)));setLanguage(lang);


// SAUDI BYTE Admin MVP: browser-local content and reporting.
(function(){
 const $a=id=>document.getElementById(id), ADMIN_KEY="sb_admin_items_v1", STATS_KEY="sg_stats_v3";
 const safeRead=(key,fallback)=>{try{const v=JSON.parse(localStorage.getItem(key));return v??fallback}catch{return fallback}};
 let sbAdminCloudItems=[];
 const readItems=()=>sbAdminCloudItems;
 const writeItems=items=>{sbAdminCloudItems=items};
 const UUID_RE=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
 const newId=()=>crypto.randomUUID();
 const rowFromItem=x=>({id:x.id,name:x.n,description:x.s||"",category:x.c||"الأدوات المساعدة",icon:x.i||"🧩",official_url:x.u,download_url:x.dl||null,image_url:x.img||null,status:x.status==="published"?"published":"draft"});
 const itemFromRow=x=>({id:x.id,n:x.name,c:x.category||"الأدوات المساعدة",s:x.description||"",d:x.description||"",i:x.icon||"🧩",u:x.official_url,dl:x.download_url||null,img:x.image_url||null,status:x.status||"draft",bv:0,bd:0,bl:0});
 async function requireAdmin(){await sbLoadSdk();const {data:{session}}=await window.sbSupabase.auth.getSession();if(!session)throw new Error("انتهت جلسة الدخول.");const {data,error}=await window.sbSupabase.rpc("is_admin");if(error||!data)throw new Error("تعذر التحقق من صلاحية المدير.");}
 async function syncAdminContent(){await requireAdmin();const {data,error}=await window.sbSupabase.from("apps").select("*").order("created_at",{ascending:false});if(error)throw error;await requireAdmin();const cloud=(data||[]).map(itemFromRow);writeItems(cloud);return cloud;}
 const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
 const stats=()=>safeRead(STATS_KEY,{});
 // Legacy local counters remain available for backup, while the admin dashboard reads cloud events.
 const fmtN=n=>Number(n||0).toLocaleString("ar-SA");
 let cloudEvents=[],adminGames=[],cloudCount=null,cloudLoadedAt=null,cloudRequest=0;
 async function loadCloudEvents(){
  await requireAdmin();
  const request=++cloudRequest, cutoff=new Date().toISOString(), loaded=[];
  let total=null;
  $a("sb-p7-csv").disabled=true;
  $a("sb-p7-scope").textContent="جارٍ تحديث الإحصائيات...";
  try{
   while(loaded.length<5000){
    const from=loaded.length;
    const {data,error,count}=await window.sbSupabase.from("site_events").select("event_type,item_key,created_at,country_code",from===0?{count:"exact"}:{}).lte("created_at",cutoff).order("created_at",{ascending:false}).order("item_key",{ascending:true}).order("event_type",{ascending:true}).range(from,Math.min(from+499,4999));
    if(request!==cloudRequest)return cloudEvents;
    if(error)throw error;
    if(from===0)total=count;
    if(!data?.length)break;
    loaded.push(...data);
    if(total!==null&&loaded.length>=total)break;
   }
   await requireAdmin();
   if(request!==cloudRequest)return cloudEvents;
   cloudEvents=loaded;cloudCount=total;cloudLoadedAt=new Date();
   $a("sb-p7-csv").disabled=false;
   return cloudEvents;
  }catch(err){
   if(request===cloudRequest){$a("sb-p7-scope").textContent="تعذر تحديث الإحصائيات. حاول مجدداً."; $a("sb-p7-csv").disabled=true;}
   throw err;
  }
 }
 const cloudTotals=(events=cloudEvents)=>events.reduce((t,e)=>{t.total++;if(e.event_type==="visit")t.visits++;if(e.event_type==="view")t.views++;if(e.event_type==="download")t.downloads++;return t},{total:0,visits:0,views:0,downloads:0});
 function sbCountryCounts(events){const counts=new Map();for(const e of events){if(e.event_type!=="visit")continue;const c=typeof e.country_code==="string"&&/^[A-Z]{2}$/.test(e.country_code)?e.country_code:"";counts.set(c,(counts.get(c)||0)+1)}return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));}
 function sbCountryName(code){if(!code)return "غير محددة";try{return new Intl.DisplayNames(["ar"],{type:"region"}).of(code)||code}catch{return code}}
 function sbRenderCountries(events,kpiId,listId){const rows=sbCountryCounts(events),known=rows.filter(r=>r[0]),total=rows.reduce((n,r)=>n+r[1],0),kpi=$a(kpiId);kpi.textContent="الدول: "+fmtN(known.length)+(known.length?" | الأعلى: "+sbCountryName(known[0][0]):"");if(!listId)return;const host=$a(listId);host.replaceChildren();if(!total){host.textContent="لا توجد زيارات في الفترة المحددة.";return}for(const [code,count] of rows){const row=document.createElement("div"),label=document.createElement("span"),value=document.createElement("strong"),track=document.createElement("div"),bar=document.createElement("span");row.className="sb-country-row";label.textContent=sbCountryName(code)+(code?" ("+code+")":"");value.textContent=fmtN(count)+" · "+Math.round(count/total*100)+"%";track.className="sb-country-track";bar.style.width=(count/total*100)+"%";track.append(bar);row.append(label,value,track);host.append(row)}}
 function renderOverview(){
  const totals=cloudTotals();
  $a("sb-p7-overview-scope").textContent="أحدث "+fmtN(cloudEvents.length)+" حدث"+(cloudCount!==null?" من "+fmtN(cloudCount):"")+"؛ ليست بالضرورة جميع الأحداث.";
  $a("sb-count-apps").textContent=fmtN(totals.visits);sbRenderCountries(cloudEvents,"sb-country-overview");
  $a("sb-count-custom").textContent=fmtN(totals.views);
  $a("sb-count-views").textContent=fmtN(totals.downloads);
  $a("sb-count-downs").textContent=fmtN(totals.total);
  const recent=cloudEvents.slice(0,6);
  sbHtmlTarget($a("sb-recent")).html=recent.length?recent.map(e=>`<div style="display:flex;justify-content:space-between;border-bottom:1px solid #292929;padding:8px 0"><span>${esc(e.item_key||"site")}</span><span>${e.event_type==="visit"?"زيارة":e.event_type==="view"?"مشاهدة":"نقرة رابط"} · ${new Date(e.created_at).toLocaleString("ar-SA")}</span></div>`).join(""):"لا توجد أحداث سحابية بعد.";
 }
 function renderContent(){
  const all=readItems(), host=$a("sb-content-table");
  const q=($a("sb-content-search")?.value||"").trim().toLocaleLowerCase("ar");
  const filter=$a("sb-content-filter")?.value||"all";
  const items=all.filter(x=>(filter==="all"||x.status===filter)&&(!q||[x.n,x.s,x.c].some(v=>String(v||"").toLocaleLowerCase("ar").includes(q))));
  if(!all.length){sbHtmlTarget(host).html='<div class="sb-empty">لم تتم إضافة عناصر بعد. استخدم النموذج لإضافة أول عنصر.</div>';return}
  if(!items.length){sbHtmlTarget(host).html='<div class="sb-empty">ما لقينا عناصر تطابق البحث أو التصفية.</div>';return}
  sbHtmlTarget(host).html=`<table><thead><tr><th>العنصر</th><th>التصنيف</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>${items.map(x=>`<tr><td><div class="sb-item-cell">${x.img?`<img class="sb-item-thumb" src="${esc(x.img)}" alt="" loading="lazy">`:`<span class="sb-item-thumb sb-item-thumb-empty">${esc(x.i||"🧩")}</span>`}<div><b>${esc(x.n)}</b><div class="sb-muted">${esc(x.s)}</div></div></div></td><td>${esc(x.c)}</td><td>${x.status==="published"?"منشور":"مسودة"}</td><td><div class="sb-item-actions"><button class="sb-btn" data-edit="${esc(x.id)}">تعديل</button><button class="sb-btn danger" data-delete="${esc(x.id)}">حذف</button></div></td></tr>`).join("")}</tbody></table><div class="sb-muted" style="padding:9px 2px">عرض ${fmtN(items.length)} من ${fmtN(all.length)} عنصر</div>`;
  host.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editItem(b.dataset.edit));
  host.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>deleteItem(b.dataset.delete));
 }
 $a("sb-content-search").addEventListener("input",renderContent);$a("sb-content-filter").addEventListener("change",renderContent);
 async function loadAdminGames(){await requireAdmin();const {data,error}=await window.sbSupabase.from("games").select("*").order("created_at",{ascending:false});if(error)throw error;adminGames=data||[];return adminGames;}
 function renderAdminGames(){const host=$a("sb-games-table");$a("sb-games-count").textContent=fmtN(adminGames.length);const q=$a("sb-p7-game-search").value.trim().toLocaleLowerCase(),f=$a("sb-p7-game-filter").value;const visible=adminGames.filter(g=>(f==="all"||g.status===f)&&(!q||[g.name,g.platform,g.category,g.description].some(x=>String(x||"").toLocaleLowerCase().includes(q))));$a("sb-p7-game-result").textContent="عرض "+fmtN(visible.length)+" من "+fmtN(adminGames.length);if(!adminGames.length){sbHtmlTarget(host).html='<div class="sb-empty">لا توجد ألعاب محفوظة بعد.</div>';return;}if(!visible.length){host.textContent="لا توجد ألعاب تطابق الفلتر.";return;}sbHtmlTarget(host).html='<table><thead><tr><th>اللعبة</th><th>المنصة</th><th>الحالة</th><th>الإجراءات</th></tr></thead><tbody>'+visible.map(g=>'<tr><td><div class="sb-item-cell">'+(g.image_url?'<img class="sb-item-thumb" src="'+esc(sbSafeHttp(g.image_url))+'" alt="">':'<span class="sb-item-thumb sb-item-thumb-empty">🎮</span>')+'<div><b>'+esc(g.name)+'</b><div class="sb-muted">'+esc(g.description||"")+'</div></div></div></td><td>'+esc(g.platform||"غير محدد")+'</td><td>'+(g.status==="published"?"منشورة":"مسودة")+'</td><td><div class="sb-item-actions"><button class="sb-btn" data-game-edit="'+esc(g.id)+'">تعديل</button><button class="sb-btn danger" data-game-delete="'+esc(g.id)+'">حذف</button></div></td></tr>').join("")+'</tbody></table>';host.querySelectorAll("[data-game-edit]").forEach(b=>b.onclick=()=>editGame(b.dataset.gameEdit));host.querySelectorAll("[data-game-delete]").forEach(b=>b.onclick=()=>deleteGame(b.dataset.gameDelete));}
 let currentGameImageUrl=null,gameImagePreviewObjectUrl=null;
 function clearGameImage(){if(gameImagePreviewObjectUrl){URL.revokeObjectURL(gameImagePreviewObjectUrl);gameImagePreviewObjectUrl=null;}$a("sb-game-image-preview").removeAttribute("src");$a("sb-game-image-preview-wrap").hidden=true;$a("sb-game-image").value="";}
 $a("sb-game-image").addEventListener("change",()=>{const file=$a("sb-game-image").files?.[0];if(!file)return;if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)||file.size>5*1024*1024){$a("sb-game-status-message").textContent="صيغة الصورة أو حجمها غير مقبول.";$a("sb-game-image").value="";return;}if(gameImagePreviewObjectUrl)URL.revokeObjectURL(gameImagePreviewObjectUrl);gameImagePreviewObjectUrl=URL.createObjectURL(file);$a("sb-game-image-preview").src=gameImagePreviewObjectUrl;$a("sb-game-image-preview-wrap").hidden=false;});
 $a("sb-game-image-clear").addEventListener("click",()=>{clearGameImage();currentGameImageUrl=null;});
 function resetGameForm(){$a("sb-game-form").reset();$a("sb-game-edit-id").value="";$a("sb-game-editor-title").textContent="إضافة لعبة إلى المكتبة";$a("sb-game-status-message").textContent="";currentGameImageUrl=null;clearGameImage();}
 function editGame(id){const g=adminGames.find(x=>String(x.id)===String(id));if(!g)return;$a("sb-game-edit-id").value=g.id;$a("sb-game-name").value=g.name||"";$a("sb-game-category").value=g.category||"";$a("sb-game-description").value=g.description||"";$a("sb-game-platform").value=g.platform||"";$a("sb-game-url").value=g.official_url||"";$a("sb-game-status").value=g.status||"draft";currentGameImageUrl=g.image_url||null;if(currentGameImageUrl){$a("sb-game-image-preview").src=currentGameImageUrl;$a("sb-game-image-preview-wrap").hidden=false;}else clearGameImage();$a("sb-game-editor-title").textContent="تعديل بيانات اللعبة";document.querySelector('[data-tab="games"]').click();$a("sb-game-name").focus();}
 async function deleteGame(id){if(!confirm("تأكيد حذف اللعبة؟"))return;try{await requireAdmin();const {error}=await window.sbSupabase.from("games").delete().eq("id",id);if(error)throw error;adminGames=adminGames.filter(g=>String(g.id)!==String(id));renderAdminGames();renderStats();renderPublicGames();$a("sb-game-status-message").textContent="تم حذف اللعبة.";}catch(err){$a("sb-game-status-message").textContent="تعذر الحذف: "+(err.message||"خطأ غير معروف");}}
 $a("sb-game-form").addEventListener("submit",async e=>{e.preventDefault();const status=$a("sb-game-status-message");status.textContent="جارٍ حفظ اللعبة...";try{await requireAdmin();const oldId=$a("sb-game-edit-id").value,id=oldId||newId(),file=$a("sb-game-image").files?.[0];let imageUrl=currentGameImageUrl;if(file){if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)||file.size>5*1024*1024)throw new Error("صيغة الصورة أو حجمها غير مقبول.");const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"}[file.type],path="games/"+id+"/"+Date.now()+"."+ext;const {error:uploadError}=await window.sbSupabase.storage.from("app-images").upload(path,file,{cacheControl:"31536000",contentType:file.type,upsert:true});if(uploadError)throw new Error("فشل رفع الصورة: "+uploadError.message);imageUrl=window.sbSupabase.storage.from("app-images").getPublicUrl(path).data.publicUrl;}const row={id,name:$a("sb-game-name").value.trim(),description:$a("sb-game-description").value.trim()||null,category:$a("sb-game-category").value.trim()||null,platform:$a("sb-game-platform").value.trim()||null,official_url:$a("sb-game-url").value.trim()||null,image_url:imageUrl||null,status:$a("sb-game-status").value};if(!row.name)throw new Error("اسم اللعبة مطلوب.");if(row.official_url&&!/^https?:\/\//i.test(row.official_url))throw new Error("الرابط الرسمي يجب أن يبدأ بـ http:// أو https://");const {error}=await window.sbSupabase.from("games").upsert(row,{onConflict:"id"});if(error)throw error;resetGameForm();await loadAdminGames();renderAdminGames();renderPublicGames();status.style.color="#70d89a";status.textContent="تم حفظ اللعبة في Supabase.";}catch(err){status.style.color="#ff747b";status.textContent="لم يتم الحفظ: "+(err.message||"تحقق من الاتصال والصلاحيات");}});
 $a("sb-game-cancel").addEventListener("click",resetGameForm);
 let statsRange=7,reportRows=[];
 $a("sb-p7-game-search").addEventListener("input",renderAdminGames);
 $a("sb-p7-game-filter").addEventListener("change",renderAdminGames);
 function renderStats(){
  const since=new Date();since.setHours(0,0,0,0);since.setDate(since.getDate()-statsRange+1);
  const periodEvents=cloudEvents.filter(e=>new Date(e.created_at)>=since);
  const items=readItems(), byId=new Map(items.map(x=>[String(x.id),x.n])), grouped=Object.create(null);
  adminGames.forEach(x=>byId.set(String(x.id),x.name));
  periodEvents.forEach(e=>{const id=String(e.item_key||"site");if(!grouped[id])grouped[id]={views:0,downs:0};if(e.event_type==="view")grouped[id].views++;if(e.event_type==="download")grouped[id].downs++;});
  const rows=Object.entries(grouped).map(([id,v])=>({id,name:byId.get(id)||id,views:v.views,downs:v.downs,total:v.views+v.downs})).filter(x=>x.total>0).sort((a,b)=>b.total-a.total);
  reportRows=rows;
  if(cloudLoadedAt&&!$a("sb-p7-csv").disabled){const incomplete=cloudCount===null||cloudCount>cloudEvents.length; $a("sb-p7-scope").textContent="آخر تحميل: "+cloudLoadedAt.toLocaleString("ar-SA")+" | "+fmtN(periodEvents.length)+" حدث خلال "+statsRange+" أيام"+(incomplete?" | النتائج قد تكون جزئية (أحدث "+fmtN(cloudEvents.length)+" حدث محمّل).":" | جميع الأحداث المتاحة عند التحميل.");}
  const topHost=$a("sb-top-items");
  sbHtmlTarget(topHost).html=rows.length?'<div class="sb-top-list">'+rows.slice(0,5).map((x,i)=>'<div class="sb-top-item"><span class="sb-top-rank">'+(i+1)+'</span><div><div class="sb-top-name">'+esc(x.name)+'</div><div class="sb-top-meta">'+fmtN(x.views)+' مشاهدة · '+fmtN(x.downs)+' نقرة</div></div><strong class="sb-top-total">'+fmtN(x.total)+'</strong></div>').join("")+'</div>':'<div class="sb-empty">لا توجد تفاعلات كافية لعرض ترتيب العناصر بعد.</div>';
  sbHtmlTarget($a("sb-stats-table")).html=`<table><thead><tr><th>العنصر</th><th>مشاهدات التفاصيل</th><th>نقرات الروابط</th></tr></thead><tbody>${rows.slice(0,100).map(x=>`<tr><td>${esc(x.name)}</td><td>${fmtN(x.views)}</td><td>${fmtN(x.downs)}</td></tr>`).join("")}</tbody></table>`;
  const totals=cloudTotals(periodEvents);
  $a("sb-analytics-visits").textContent=fmtN(totals.visits);sbRenderCountries(periodEvents,"sb-country-kpi","sb-country-list");
  $a("sb-analytics-views").textContent=fmtN(totals.views);
  $a("sb-analytics-clicks").textContent=fmtN(totals.downloads);
  const today=new Date();today.setHours(0,0,0,0);
  const days=Array.from({length:statsRange},(_,i)=>{const d=new Date(today);d.setDate(today.getDate()-statsRange+1+i);return {date:d,count:0};});
  const dayMap=new Map(days.map(d=>[d.date.toDateString(),d]));
  periodEvents.forEach(e=>{const d=new Date(e.created_at);if(Number.isNaN(d.getTime()))return;d.setHours(0,0,0,0);const slot=dayMap.get(d.toDateString());if(slot)slot.count++;});
  const max=Math.max(1,...days.map(d=>d.count));
  sbHtmlTarget($a("sb-activity-chart")).html=days.map(d=>{const h=d.count?Math.max(5,Math.round(d.count/max*100)):2;const label=statsRange===7?d.date.toLocaleDateString("ar-SA",{weekday:"short"}):d.date.toLocaleDateString("ar-SA",{day:"numeric",month:"numeric"});return `<div class="sb-chart-day" title="${d.date.toLocaleDateString("ar-SA")}: ${fmtN(d.count)} حدث"><span class="sb-chart-value">${fmtN(d.count)}</span><div class="sb-chart-bar" style="height:${h}%"></div><span class="sb-chart-label">${label}</span></div>`;}).join("");
  document.querySelectorAll("[data-stats-range]").forEach(b=>b.classList.toggle("active",Number(b.dataset.statsRange)===statsRange));
 }
 function refresh(){renderContent();Promise.all([loadCloudEvents(),loadAdminGames()]).then(()=>{renderOverview();renderStats();renderAdminGames()}).catch(err=>{$a("sb-recent").textContent="تعذر تحميل بيانات الإدارة: "+(err.message||"تحقق من الصلاحيات");$a("sb-stats-table").textContent="تعذر تحميل الإحصائيات السحابية."})}
 document.querySelectorAll("[data-stats-range]").forEach(b=>b.addEventListener("click",()=>{statsRange=Number(b.dataset.statsRange)===30?30:7;renderStats()}));
 $a("sb-p7-refresh").addEventListener("click",async()=>{
  const b=$a("sb-p7-refresh");b.disabled=true;
  try{await loadCloudEvents();renderOverview();renderStats();}
  catch(err){$a("sb-p7-scope").textContent="تعذر التحديث؛ الأرقام السابقة قديمة.";}
  finally{b.disabled=false;}
 });
 $a("sb-p7-csv").addEventListener("click",async()=>{
  try{
   await requireAdmin();
   if(!cloudLoadedAt||$a("sb-p7-csv").disabled)return;
   const cell=value=>{let v=String(value??"");if(/^[\s]*[=+@\-\t\r\n]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
   const meta=["الفترة بالأيام",statsRange,"وقت التحميل",cloudLoadedAt.toISOString(),"الأحداث المحملة",cloudEvents.length,"إجمالي الأحداث المتاحة",cloudCount??"غير معروف"];
   const csv=[meta,["العنصر","مشاهدات التفاصيل","نقرات الروابط"],...reportRows.map(x=>[x.name,x.views,x.downs])].map(row=>row.map(cell).join(",")).join("\r\n");
   const url=URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8"}));
   const a=document.createElement("a");a.href=url;a.download="saudi-byte-analytics-"+statsRange+"d.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }catch(err){$a("sb-p7-scope").textContent="تعذر تصدير التقرير؛ تحقق من جلسة المدير.";}
 });
 let currentImageUrl=null,imagePreviewObjectUrl=null;
 function showImagePreview(src){const wrap=$a("sb-image-preview-wrap"),img=$a("sb-image-preview");img.src=src;wrap.hidden=false;}
 function clearImagePreview(){if(imagePreviewObjectUrl){URL.revokeObjectURL(imagePreviewObjectUrl);imagePreviewObjectUrl=null;}$a("sb-image-preview").removeAttribute("src");$a("sb-image-preview-wrap").hidden=true;$a("sb-image-file").value="";}
 $a("sb-image-file").addEventListener("change",()=>{const file=$a("sb-image-file").files?.[0];if(!file){if(currentImageUrl)showImagePreview(currentImageUrl);else clearImagePreview();return;}if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)||file.size>5*1024*1024){$a("sb-form-status").style.color="#ff747b";$a("sb-form-status").textContent="اختر صورة PNG أو JPG أو WebP أو GIF بحجم لا يتجاوز 5MB."; $a("sb-image-file").value="";return;}if(imagePreviewObjectUrl)URL.revokeObjectURL(imagePreviewObjectUrl);imagePreviewObjectUrl=URL.createObjectURL(file);showImagePreview(imagePreviewObjectUrl);});
 $a("sb-image-clear").addEventListener("click",()=>{clearImagePreview();currentImageUrl=null;});
 function resetForm(){ $a("sb-content-form").reset();$a("sb-edit-id").value="";$a("sb-icon").value="🧩";$a("sb-editor-title").textContent="إضافة عنصر جديد إلى دليل البرامج";$a("sb-form-status").textContent="";currentImageUrl=null;clearImagePreview();}
 function editItem(id){const x=readItems().find(v=>v.id===id);if(!x)return;$a("sb-edit-id").value=x.id;$a("sb-name").value=x.n;$a("sb-category").value=x.c;$a("sb-summary").value=x.s;$a("sb-url").value=x.u;$a("sb-download").value=x.dl||"";$a("sb-icon").value=x.i||"🧩";$a("sb-status").value=x.status;currentImageUrl=x.img||null;if(currentImageUrl)showImagePreview(currentImageUrl);else clearImagePreview();$a("sb-editor-title").textContent="تعديل عنصر المحتوى";document.querySelector('[data-tab="content"]').click();$a("sb-name").focus();}
 async function deleteItem(id){if(!confirm("تأكيد حذف هذا العنصر؟"))return;try{await requireAdmin();const {error}=await window.sbSupabase.from("apps").delete().eq("id",id);if(error)throw error;writeItems(readItems().filter(x=>x.id!==id));refresh();await sbRefreshPublishedApps(true);$a("sb-form-status").textContent="تم حذف العنصر من قاعدة البيانات.";}catch(err){$a("sb-form-status").textContent="تعذر الحذف: "+(err.message||"خطأ غير معروف");}}
 let adminAttempt=0;
 function closeAdmin(){adminAttempt++;$a("sb-admin").classList.remove("open");$a("sb-admin").setAttribute("aria-hidden","true");$a("sb-auth-gate").style.display="none";$a("sb-auth-password").value="";history.replaceState(null,"",location.pathname+location.search);}
 async function openAdmin(){
  const attempt=++adminAttempt,panel=$a("sb-admin"),gate=$a("sb-auth-gate"),status=$a("sb-auth-status");
  panel.classList.remove("open");panel.setAttribute("aria-hidden","true");gate.style.display="flex";status.textContent="جارٍ التحقق من جلسة الدخول...";
  try{await requireAdmin();if(attempt!==adminAttempt)return;gate.style.display="none";panel.classList.add("open");panel.setAttribute("aria-hidden","false");history.replaceState(null,"",location.pathname+location.search+"#admin");refresh();await syncAdminContent();if(attempt===adminAttempt)refresh();}
  catch(err){if(attempt===adminAttempt&&!panel.classList.contains("open"))status.textContent="سجّل الدخول بحساب المدير للمتابعة.";}
 }
 $a("sb-admin-launch").addEventListener("click",openAdmin);$a("sb-close").addEventListener("click",closeAdmin);
 $a("sb-auth-cancel").addEventListener("click",()=>{closeAdmin();goPage("home");});
 $a("sb-auth-form").addEventListener("submit",async e=>{
  e.preventDefault();const attempt=++adminAttempt,status=$a("sb-auth-status");status.textContent="جارٍ التحقق من الحساب...";
  try{await sbLoadSdk();const {error}=await window.sbSupabase.auth.signInWithPassword({email:$a("sb-auth-email").value.trim(),password:$a("sb-auth-password").value});if(error)throw error;if(attempt!==adminAttempt){await window.sbSupabase.auth.signOut();return;}await requireAdmin();if(attempt!==adminAttempt){await window.sbSupabase.auth.signOut();return;}await openAdmin();}
  catch(err){if(attempt===adminAttempt){status.textContent="تم رفض الدخول. تحقق من الحساب وصلاحية المدير.";if(window.sbSupabase)await window.sbSupabase.auth.signOut();}}
 });
 $a("sb-logout").addEventListener("click",async()=>{const button=$a("sb-logout"),status=$a("sb-logout-status");button.disabled=true;status.textContent="جارٍ تسجيل الخروج...";try{const {error}=await window.sbSupabase.auth.signOut();if(error)throw error;status.textContent="";closeAdmin();goPage("home")}catch(err){status.textContent="تعذر تسجيل الخروج. حاول مرة أخرى."}finally{button.disabled=false}});
 function sbBindAuth(){window.sbSupabase.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"){writeItems([]);adminGames=[];cloudEvents=[];cloudCount=null;cloudLoadedAt=null;cloudRequest++;if($a("sb-admin").classList.contains("open"))closeAdmin();}});}if(window.sbSupabase)sbBindAuth();else window.addEventListener("sb-sdk-ready",sbBindAuth,{once:true});
 document.querySelectorAll(".sb-tab").forEach(b=>b.addEventListener("click",()=>{document.querySelectorAll(".sb-tab").forEach(x=>x.classList.toggle("active",x===b));document.querySelectorAll(".sb-page").forEach(x=>x.classList.toggle("active",x.id==="sb-page-"+b.dataset.tab));}));
 $a("sb-content-form").addEventListener("submit",async e=>{
  e.preventDefault();const status=$a("sb-form-status");status.textContent="جارٍ الحفظ في قاعدة البيانات...";
  const name=$a("sb-name").value.trim(),url=$a("sb-url").value.trim(),download=$a("sb-download").value.trim();
  if(!name||!(url.toLowerCase().startsWith("http://")||url.toLowerCase().startsWith("https://"))||(download&&!(download.toLowerCase().startsWith("http://")||download.toLowerCase().startsWith("https://")))){status.textContent="أدخل الاسم وروابط تبدأ بـ https:// أو http://";return}
  try{
   await requireAdmin();
   const oldId=$a("sb-edit-id").value,id=oldId||newId();
   const file=$a("sb-image-file").files?.[0];let imageUrl=currentImageUrl;
   if(file){if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)||file.size>5*1024*1024)throw new Error("صيغة الصورة أو حجمها غير مقبول.");const ext=({ "image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"})[file.type];const path="apps/"+id+"/"+Date.now()+"."+ext;const {error:uploadError}=await window.sbSupabase.storage.from("app-images").upload(path,file,{cacheControl:"31536000",contentType:file.type,upsert:true});if(uploadError)throw new Error("فشل رفع الصورة: "+uploadError.message);const {data:publicData}=window.sbSupabase.storage.from("app-images").getPublicUrl(path);imageUrl=publicData.publicUrl;}
   const item={id,n:name,c:$a("sb-category").value,i:$a("sb-icon").value.trim()||"🧩",s:$a("sb-summary").value.trim(),d:$a("sb-summary").value.trim(),u:url,dl:download||null,img:imageUrl||null,bv:0,bd:0,bl:0,status:$a("sb-status").value};
   const {error}=await window.sbSupabase.from("apps").upsert(rowFromItem(item),{onConflict:"id"});if(error)throw error;
   const items=readItems(),at=items.findIndex(x=>x.id===id);if(at>=0)items[at]=item;else items.unshift(item);
   writeItems(items);resetForm();refresh();await sbRefreshPublishedApps(true);status.style.color="#70d89a";status.textContent="تم الحفظ بنجاح في Supabase.";
  }catch(err){status.style.color="#ff747b";status.textContent="لم يتم الحفظ: "+(err.message||"تحقق من الاتصال والصلاحيات");}
 });;
 $a("sb-cancel-edit").onclick=resetForm;
 async function exportBackup(){try{await syncAdminContent();await loadAdminGames();const payload={product:"SAUDI BYTE",schema:2,exportedAt:new Date().toISOString(),customItems:readItems(),games:adminGames,stats:stats()};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="saudi-byte-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}catch(err){$a("sb-backup-status").textContent="تعذر تصدير النسخة: "+(err.message||"تحقق من الاتصال والصلاحيات");}}
 $a("sb-export").onclick=exportBackup;$a("sb-export-2").onclick=exportBackup;
 $a("sb-import-file").addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;try{await requireAdmin();if(f.size>5*1024*1024)throw Error("حجم الملف يتجاوز 5MB");const data=JSON.parse(await f.text());if(data.product!=="SAUDI BYTE"||!data.stats||typeof data.stats!=="object"||Array.isArray(data.stats))throw Error("ملف غير صالح");const clean=Object.create(null);for(const [k,v] of Object.entries(data.stats)){if(["__proto__","prototype","constructor"].includes(k)||k.length>120)continue;if(k==="_sv"){if(Number.isSafeInteger(v)&&v>=0)clean[k]=v;continue}if(!v||typeof v!=="object"||Array.isArray(v))continue;clean[k]={};for(const field of ["views","downs","likes"])if(Number.isSafeInteger(v[field])&&v[field]>=0)clean[k][field]=v[field];clean[k].liked=v.liked===true;}if(!confirm("استعادة إحصائيات هذا المتصفح فقط؟ لن يتغير أي محتوى سحابي."))return;localStorage.setItem(STATS_KEY,JSON.stringify(clean));if(typeof updG==="function")updG();$a("sb-backup-status").textContent="تم استيراد الإحصائيات المحلية فقط.";}catch(err){$a("sb-backup-status").textContent="تعذر الاستيراد: "+(err.message||"ملف غير صالح");}finally{e.target.value="";}});
 $a("sb-reset-stats").onclick=()=>{if(!confirm("هل أنت متأكد من مسح كل الإحصائيات المحلية؟"))return;localStorage.removeItem(STATS_KEY);refresh();if(typeof updG==="function")updG();$a("sb-settings-status").textContent="تم مسح الإحصائيات المحلية.";};
 function sbRecordVisit(){if(location.origin!=="https://saudi-byte.vercel.app")return;try{if(!sessionStorage.getItem("sb_visit_recorded")&&window.sbTrackEvent){window.sbTrackEvent("visit","site").then(ok=>{if(ok){try{sessionStorage.setItem("sb_visit_recorded","1")}catch{}}});}}catch{}}if(document.readyState==="complete")setTimeout(sbRecordVisit,1500);else window.addEventListener("load",()=>setTimeout(sbRecordVisit,1500),{once:true});
 window.sbAdminAfterLogin=async()=>{refresh();try{await syncAdminContent();refresh();}catch(err){$a("sb-form-status").textContent="تعذرت مزامنة البرامج: "+(err.message||"تحقق من الاتصال");}};
 if(location.hash==="#admin")openAdmin();
 // Add locally managed published entries to the live app directory before initial rendering.
 const sbBuiltInApps=apps.slice();
 // Only the published cloud query may add managed programs to the public catalog.
 let sbAppSyncBusy=false,sbAppSyncAt=0,sbAppSyncSignature=null;
 async function sbRefreshPublishedApps(force=false){if(sbAppSyncBusy||(!force&&Date.now()-sbAppSyncAt<5*60*1000))return;sbAppSyncBusy=true;try{await sbLoadSdk();const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),15000);let result;try{result=await window.sbSupabase.from("apps").select("*").eq("status","published").order("created_at",{ascending:false}).abortSignal(ctl.signal)}finally{clearTimeout(timer)}const {data,error}=result;if(error||!Array.isArray(data))throw error||Error("Incomplete catalog");const signature=JSON.stringify(data);sbAppSyncAt=Date.now();if(signature!==sbAppSyncSignature){const merged=new Map(sbBuiltInApps.map(a=>[a.id,a]));for(const row of data){const x=itemFromRow(row);merged.set(x.id,x)}apps.splice(0,apps.length,...merged.values());sbAppSyncSignature=signature;drawChips();drawApps()}window.sbContentStatus?.("apps",true,sbAppSyncAt)}catch(err){window.sbContentStatus?.("apps",false,sbAppSyncAt);console.warn("SAUDI BYTE cloud catalog unavailable:",err.message||err)}finally{sbAppSyncBusy=false}}
 window.sbRefreshPublishedApps=sbRefreshPublishedApps;
 // Fetch the published catalog when its section is opened.
 let sbCuratedBusy=false,sbCuratedAt=0,sbCuratedSignature=null;
 async function renderPublicGames(){const wrap=$a("sb-curated-games-wrap"),host=$a("sb-curated-game-grid");if(!wrap||!host||sbCuratedBusy)return;sbCuratedBusy=true;try{await sbLoadSdk();const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),15000);let result;try{result=await window.sbSupabase.from("games").select("id,name,description,category,image_url,platform,official_url").eq("status","published").order("created_at",{ascending:false}).abortSignal(ctl.signal)}finally{clearTimeout(timer)}const {data,error}=result;if(error||!Array.isArray(data))throw error||Error("Incomplete games catalog");sbCuratedAt=Date.now();window.sbContentStatus?.("games",true,sbCuratedAt);const signature=JSON.stringify(data);if(signature===sbCuratedSignature)return;sbHtmlTarget(host).html="";(data||[]).forEach(g=>{const card=document.createElement("article");card.className="card";card.dataset.sbCategory=g.category||"";card.dataset.sbPlatform=g.platform||"";const safeUrl=sbSafeHttp(g.official_url);sbHtmlTarget(card).html=(g.image_url?'<img class="gimg" src="'+escapeHtml(sbSafeHttp(g.image_url))+'" alt="'+escapeHtml(g.name)+'" loading="lazy">':'')+'<div class="ctop"><div class="ico">🎮</div><div class="ctitle"><h3>'+escapeHtml(g.name)+'</h3></div></div><p class="cdesc">'+escapeHtml(g.description||"")+'</p><div class="sb-muted">'+escapeHtml([g.category,g.platform].filter(Boolean).join(" · "))+'</div><div class="cacts"><a class="btn btn-p" href="'+escapeHtml(safeUrl)+'" target="_blank" rel="noopener" data-game-open="'+escapeHtml(g.id)+'" style="flex:1">عرض اللعبة ↗</a></div>';host.appendChild(card);});wrap.hidden=!(data||[]).length;host.querySelectorAll("[data-game-open]").forEach(a=>a.addEventListener("click",()=>window.sbTrackEvent("download",a.dataset.gameOpen)));sbCuratedSignature=signature;}catch(err){window.sbContentStatus?.("games",false,sbCuratedAt);console.warn("SAUDI BYTE curated games unavailable:",err.message||err);}finally{sbCuratedBusy=false}}
 window.sbRefreshCuratedGames=(force=false)=>{if(force||Date.now()-sbCuratedAt>=5*60*1000)return renderPublicGames()};
 // Fetch curated games when its section is opened.
 window.addEventListener("keydown",e=>{if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==="a"){e.preventDefault();openAdmin()}if(e.key==="Escape"&&($a("sb-admin").classList.contains("open")||$a("sb-auth-gate").style.display==="flex"))closeAdmin()});
})();


;

(function(){
  // Keep external destination buttons clickable across every directory section.
  document.addEventListener("click",function(e){
    const link=e.target&&e.target.closest?e.target.closest(".cacts a[href]"):null;
    if(!link)return;
    const raw=link.getAttribute("href");
    if(!raw)return;
    let url;
    try{url=new URL(raw,window.location.href)}catch(_){return}
    if(url.protocol!=="https:"&&url.protocol!=="http:")return;
    e.preventDefault();
    window.open(url.href,"_blank","noopener,noreferrer");
  },true);
})();

;


(function(){var state=document.getElementById("sb-menu-state"),nav=document.getElementById("tabs");nav.addEventListener("click",function(e){if(e.target.closest("button[data-p]"))state.checked=false;},true);document.addEventListener("keydown",function(e){if(e.key==="Escape")state.checked=false;});})();
