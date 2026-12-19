/* SAUDI VIA 9.1: explicit Trusted Types policies; no permissive default. */
const sbTrusted = (() => {
 const purifier=window.DOMPurify;
 if(!purifier||!purifier.isSupported)throw new Error("HTML sanitizer unavailable");
 const sdk="/assets/admin/supabase-2.119.2.js";
 const clean=input=>purifier.sanitize(String(input??""),{USE_PROFILES:{html:true},ADD_ATTR:["target","rel"],FORBID_TAGS:["script","iframe","object","embed","base","form","style"],FORBID_ATTR:["srcdoc"],RETURN_TRUSTED_TYPE:false});
 const script=input=>{if(input===sdk)return sdk;const allowed=["/assets/sb-opt-v2/sections-watch.js","/assets/sb-opt-v2/anime-catalog.js","/assets/sb-opt-v2/anime.js"];if(typeof input==="string"&&allowed.includes(input))return new URL(input,location.origin).href;throw new TypeError("Unapproved script URL");};
 const tt=window.trustedTypes;
 const htmlPolicy=tt?tt.createPolicy("sb-html",{createHTML:clean}):{createHTML:clean};
 const scriptPolicy=tt?tt.createPolicy("sb-script",{createScriptURL:script}):{createScriptURL:script};
 return Object.freeze({html:input=>htmlPolicy.createHTML(input),script:input=>scriptPolicy.createScriptURL(input)});
})();
function sbHtmlTarget(el){return {set html(value){el.innerHTML=sbTrusted.html(value);}};}

let sbSdkPromise=null;
function sbLoadSdk(){if(window.sbSupabase)return Promise.resolve(window.sbSupabase);if(sbSdkPromise)return sbSdkPromise;sbSdkPromise=new Promise((resolve,reject)=>{const tag=document.createElement("script");tag.integrity="sha384-A97u3Qnt9GZHURO9YJZRe7VQgGUeFzcv6I1oIGnUTxQrCxnpQMwR0/G8F2zt9abZ";tag.src=sbTrusted.script("/assets/admin/supabase-2.119.2.js");tag.async=true;const timeout=setTimeout(()=>{tag.remove();reject(Error("Supabase connection timed out"))},15000);tag.onerror=()=>{clearTimeout(timeout);tag.remove();reject(Error("Supabase SDK unavailable"))};tag.onload=()=>{clearTimeout(timeout);try{resolve(sbInitClient())}catch(e){reject(e)}};document.head.append(tag)}).catch(e=>{sbSdkPromise=null;throw Error("sdk_load")});return sbSdkPromise;}
function sbInitClient(){if(window.sbSupabase)return window.sbSupabase;window.sbSupabase = window.supabase.createClient(
 'https://fsctbkyzgckbuxejiaxe.supabase.co',
 'sb_publishable_XpTnggE5lZfaG334Il-eIg_utGn32dI'
);window.dispatchEvent(new Event('sb-sdk-ready'));return window.sbSupabase;}

function sbSafeHttp(value){try{const u=new URL(String(value||""));return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password?u.href:"#"}catch{return "#"}}
// SAUDI VIA Admin MVP: browser-local content and reporting.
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
 function authNotice(e,stage){
  if(e?.message==="sdk_load")return "تعذر تحميل مكتبة تسجيل الدخول أو التحقق من سلامتها. أعد تحميل الصفحة.";
  if(e?.message==="no_session")return "سجّل الدخول بحساب المدير للمتابعة.";
  if(e?.message==="not_admin")return "تم رفض الدخول. الحساب لا يملك صلاحية المدير.";
  if(e?.code==="invalid_credentials")return "بيانات الدخول غير صحيحة. تحقق من البريد وكلمة المرور.";
  if(e?.status===429)return "طلبات كثيرة. انتظر قليلًا قبل إعادة المحاولة.";
  if(e?.status===0||e?.status>=500||e?.name==="AuthRetryableFetchError"||/fetch|network|timeout|connection/i.test(e?.message||""))return "تعذر الاتصال بخادم المصادقة. تحقق من الشبكة ثم أعد المحاولة.";
  if(stage==="mfa")return "لم ينجح التحقق الثنائي. تأكد من الرمز والوقت في جوالك وحاول مجددًا.";
  if(stage==="member")return "تعذر التحقق من صلاحية المدير. لم تُفتح اللوحة.";
  return "تعذر إتمام تسجيل الدخول. حاول مجددًا.";
 }
 async function requireMembership(){
  await sbLoadSdk();const {data:{session},error:sessionError}=await window.sbSupabase.auth.getSession();
  if(sessionError)throw sessionError;if(!session?.user?.id)throw Error("no_session");
  const {data,error}=await window.sbSupabase.from("admins").select("id").eq("id",session.user.id).maybeSingle();
  if(error)throw error;if(data?.id!==session.user.id)throw Error("not_admin");
 }
 async function assurance(){const {data,error}=await window.sbSupabase.auth.mfa.getAuthenticatorAssuranceLevel();if(error)throw error;if(!data)throw Error("mfa");return data;}
 function showPreviewObservability(){
  if(location.hostname!=="saudi-99-preview-git-nexus-reference-preview-saudi-byte.vercel.app"||$a("sb-preview-observability"))return;
  const panel=document.createElement("div"),title=document.createElement("h3"),link=document.createElement("a"),copy=document.createElement("p");
  panel.id="sb-preview-observability";panel.className="sb-panel";
  title.textContent="استهلاك مزوّدي SV INTELLIGENCE";
  link.href="https://vercel.com/saudi-byte/saudi-99-preview/logs";link.target="_blank";link.rel="noopener noreferrer";
  link.textContent="فتح سجلات المعاينة المحمية في Vercel";
  copy.className="sb-muted";copy.textContent="ابحث عن SB_AI_USAGE لمراجعة المقاييس التي أبلغ عنها المزوّد. تظل الفوترة والحدود الكاملة في حسابات المزوّدين.";
  panel.append(title,copy,link);$a("sb-page-overview").append(panel);
 }
 async function requireAdmin(){await requireMembership();const level=await assurance();if(level.currentLevel!=="aal2"||level.nextLevel!=="aal2")throw new Error("يلزم التحقق بخطوتين.");const {data,error}=await window.sbSupabase.rpc("is_admin");if(error)throw error;if(!data)throw Error("not_admin");}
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
 const cloudTotals=(events=cloudEvents)=>events.reduce((t,e)=>{t.total++;if(e.event_type==="visit")t.visits++;if(e.event_type==="view")t.views++;if(e.event_type==="download_link")t.downloads++;if(e.event_type==="source_link")t.sources++;if(e.event_type==="download")t.legacy++;return t},{total:0,visits:0,views:0,downloads:0,sources:0,legacy:0});
 function sbCountryCounts(events){const counts=new Map();for(const e of events){if(e.event_type!=="visit")continue;const c=typeof e.country_code==="string"&&/^[A-Z]{2}$/.test(e.country_code)?e.country_code:"";counts.set(c,(counts.get(c)||0)+1)}return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));}
 function sbCountryName(code){if(!code)return "غير محددة";try{return new Intl.DisplayNames(["ar"],{type:"region"}).of(code)||code}catch{return code}}
 function sbRenderCountries(events,kpiId,listId){const rows=sbCountryCounts(events),known=rows.filter(r=>r[0]),total=rows.reduce((n,r)=>n+r[1],0),kpi=$a(kpiId);kpi.textContent="الدول: "+fmtN(known.length)+(known.length?" | الأعلى: "+sbCountryName(known[0][0]):"");if(!listId)return;const host=$a(listId);host.replaceChildren();if(!total){host.textContent="لا توجد زيارات في الفترة المحددة.";return}for(const [code,count] of rows){const row=document.createElement("div"),label=document.createElement("span"),value=document.createElement("strong"),track=document.createElement("div"),bar=document.createElement("span");row.className="sb-country-row";label.textContent=sbCountryName(code)+(code?" ("+code+")":"");value.textContent=fmtN(count)+" · "+Math.round(count/total*100)+"%";track.className="sb-country-track";bar.style.width=(count/total*100)+"%";track.append(bar);row.append(label,value,track);host.append(row)}}
 function renderOverview(){
  const totals=cloudTotals();
  $a("sb-p7-overview-scope").textContent="أحدث "+fmtN(cloudEvents.length)+" حدث"+(cloudCount!==null?" من "+fmtN(cloudCount):"")+"؛ ليست بالضرورة جميع الأحداث.";
  $a("sb-count-apps").textContent=fmtN(totals.visits);sbRenderCountries(cloudEvents,"sb-country-overview");
  $a("sb-count-custom").textContent=fmtN(totals.views);
  $a("sb-count-views").textContent=fmtN(totals.downloads+totals.sources+totals.legacy);
  $a("sb-count-downs").textContent=fmtN(totals.total);
  const recent=cloudEvents.slice(0,6);
  sbHtmlTarget($a("sb-recent")).html=recent.length?recent.map(e=>`<div style="display:flex;justify-content:space-between;border-bottom:1px solid #292929;padding:8px 0"><span>${esc(e.item_key||"site")}</span><span>${e.event_type==="visit"?"زيارة":e.event_type==="view"?"مشاهدة":e.event_type==="source_link"?"زيارة مصدر":e.event_type==="download_link"?"نقرة تنزيل":"نقرة قديمة غير مصنفة"} · ${new Date(e.created_at).toLocaleString("ar-SA")}</span></div>`).join(""):"لا توجد أحداث سحابية بعد.";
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
 async function deleteGame(id){if(!confirm("تأكيد حذف اللعبة؟"))return;try{await requireAdmin();const {error}=await window.sbSupabase.from("games").delete().eq("id",id);if(error)throw error;adminGames=adminGames.filter(g=>String(g.id)!==String(id));renderAdminGames();renderStats();$a("sb-game-status-message").textContent="تم حذف اللعبة.";}catch(err){$a("sb-game-status-message").textContent="تعذر الحذف: "+(err.message||"خطأ غير معروف");}}
 $a("sb-game-form").addEventListener("submit",async e=>{e.preventDefault();const status=$a("sb-game-status-message");status.textContent="جارٍ حفظ اللعبة...";try{await requireAdmin();const oldId=$a("sb-game-edit-id").value,id=oldId||newId(),file=$a("sb-game-image").files?.[0];let imageUrl=currentGameImageUrl;if(file){if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)||file.size>5*1024*1024)throw new Error("صيغة الصورة أو حجمها غير مقبول.");const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"}[file.type],path="games/"+id+"/"+Date.now()+"."+ext;const {error:uploadError}=await window.sbSupabase.storage.from("app-images").upload(path,file,{cacheControl:"31536000",contentType:file.type,upsert:true});if(uploadError)throw new Error("فشل رفع الصورة: "+uploadError.message);imageUrl=window.sbSupabase.storage.from("app-images").getPublicUrl(path).data.publicUrl;}const row={id,name:$a("sb-game-name").value.trim(),description:$a("sb-game-description").value.trim()||null,category:$a("sb-game-category").value.trim()||null,platform:$a("sb-game-platform").value.trim()||null,official_url:$a("sb-game-url").value.trim()||null,image_url:imageUrl||null,status:$a("sb-game-status").value};if(!row.name)throw new Error("اسم اللعبة مطلوب.");if(row.official_url&&!/^https?:\/\//i.test(row.official_url))throw new Error("الرابط الرسمي يجب أن يبدأ بـ http:// أو https://");const {error}=await window.sbSupabase.from("games").upsert(row,{onConflict:"id"});if(error)throw error;resetGameForm();await loadAdminGames();renderAdminGames();status.style.color="#70d89a";status.textContent="تم حفظ اللعبة في Supabase.";}catch(err){status.style.color="#ff747b";status.textContent="لم يتم الحفظ: "+(err.message||"تحقق من الاتصال والصلاحيات");}});
 $a("sb-game-cancel").addEventListener("click",resetGameForm);
 let statsRange=7,reportRows=[];
 $a("sb-p7-game-search").addEventListener("input",renderAdminGames);
 $a("sb-p7-game-filter").addEventListener("change",renderAdminGames);
 function renderStats(){
  const since=new Date();since.setHours(0,0,0,0);since.setDate(since.getDate()-statsRange+1);
  const periodEvents=cloudEvents.filter(e=>new Date(e.created_at)>=since);
  const items=readItems(), byId=new Map(items.map(x=>[String(x.id),x.n])), grouped=Object.create(null);
  adminGames.forEach(x=>byId.set(String(x.id),x.name));
  periodEvents.forEach(e=>{const id=String(e.item_key||"site");if(!grouped[id])grouped[id]={views:0,downs:0,sources:0,legacy:0};if(e.event_type==="view")grouped[id].views++;if(e.event_type==="download_link")grouped[id].downs++;if(e.event_type==="source_link")grouped[id].sources++;if(e.event_type==="download")grouped[id].legacy++;});
  const rows=Object.entries(grouped).map(([id,v])=>({id,name:byId.get(id)||id,views:v.views,downs:v.downs,sources:v.sources,legacy:v.legacy,total:v.views+v.downs+v.sources+v.legacy})).filter(x=>x.total>0).sort((a,b)=>b.total-a.total);
  reportRows=rows;
  if(cloudLoadedAt&&!$a("sb-p7-csv").disabled){const incomplete=cloudCount===null||cloudCount>cloudEvents.length; $a("sb-p7-scope").textContent="آخر تحميل: "+cloudLoadedAt.toLocaleString("ar-SA")+" | "+fmtN(periodEvents.length)+" حدث خلال "+statsRange+" أيام"+(incomplete?" | النتائج قد تكون جزئية (أحدث "+fmtN(cloudEvents.length)+" حدث محمّل).":" | جميع الأحداث المتاحة عند التحميل.");}
  const topHost=$a("sb-top-items");
  sbHtmlTarget(topHost).html=rows.length?'<div class="sb-top-list">'+rows.slice(0,5).map((x,i)=>'<div class="sb-top-item"><span class="sb-top-rank">'+(i+1)+'</span><div><div class="sb-top-name">'+esc(x.name)+'</div><div class="sb-top-meta">'+fmtN(x.views)+' مشاهدة · '+fmtN(x.downs)+' تنزيل · '+fmtN(x.sources)+' مصدر · '+fmtN(x.legacy)+' غير مصنف</div></div><strong class="sb-top-total">'+fmtN(x.total)+'</strong></div>').join("")+'</div>':'<div class="sb-empty">لا توجد تفاعلات كافية لعرض ترتيب العناصر بعد.</div>';
  sbHtmlTarget($a("sb-stats-table")).html=`<table><thead><tr><th>العنصر</th><th>مشاهدات التفاصيل</th><th>نقرات التنزيل</th><th>زيارات المصدر</th><th>نقرات قديمة غير مصنفة</th></tr></thead><tbody>${rows.slice(0,100).map(x=>`<tr><td>${esc(x.name)}</td><td>${fmtN(x.views)}</td><td>${fmtN(x.downs)}</td><td>${fmtN(x.sources)}</td><td>${fmtN(x.legacy)}</td></tr>`).join("")}</tbody></table>`;
  const totals=cloudTotals(periodEvents);
  $a("sb-analytics-visits").textContent=fmtN(totals.visits);sbRenderCountries(periodEvents,"sb-country-kpi","sb-country-list");
  $a("sb-analytics-views").textContent=fmtN(totals.views);
  $a("sb-analytics-clicks").textContent=fmtN(totals.downloads+totals.sources+totals.legacy);$a("sb-analytics-clicks").title="تنزيل: "+fmtN(totals.downloads)+" | مصدر: "+fmtN(totals.sources)+" | غير مصنف: "+fmtN(totals.legacy);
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
   const csv=[meta,["العنصر","مشاهدات التفاصيل","نقرات التنزيل","زيارات المصدر","نقرات قديمة غير مصنفة"],...reportRows.map(x=>[x.name,x.views,x.downs,x.sources,x.legacy])].map(row=>row.map(cell).join(",")).join("\r\n");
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
 async function deleteItem(id){if(!confirm("تأكيد حذف هذا العنصر؟"))return;try{await requireAdmin();const {error}=await window.sbSupabase.from("apps").delete().eq("id",id);if(error)throw error;writeItems(readItems().filter(x=>x.id!==id));refresh();$a("sb-form-status").textContent="تم حذف العنصر من قاعدة البيانات.";}catch(err){$a("sb-form-status").textContent="تعذر الحذف: "+(err.message||"خطأ غير معروف");}}

 let adminAttempt=0,mfaFactor=null,mfaBusy=false;
 const mfaStatus=()=>$a("sb-mfa-status");
 let sbOnlineTimer=null,sbOnlineBusy=false;
 async function sbRefreshOnline(){
 const count=$a("sb-online-count"),state=$a("sb-online-state");
 if(!count||!state||sbOnlineBusy||!$a("sb-admin").classList.contains("open"))return;
 if(!location.hostname.startsWith("saudi-99-preview")){count.textContent="—";state.textContent="العداد غير مفعل على الموقع الرسمي";return;}
 sbOnlineBusy=true;
 try{await requireAdmin();const {data,error}=await window.sbSupabase.rpc("sb_preview_online_count");if(error||!Number.isSafeInteger(Number(data))||data===null)throw Error("unavailable");if(!$a("sb-admin").classList.contains("open"))return;count.textContent=fmtN(Number(data));state.textContent="آخر تحديث: "+new Date().toLocaleTimeString("ar-SA");}catch{count.textContent="—";state.textContent="تعذر جلب عدد المتصلين";}finally{sbOnlineBusy=false}
 }
 function sbStartOnline(){clearInterval(sbOnlineTimer);sbRefreshOnline();sbOnlineTimer=setInterval(sbRefreshOnline,30000)}
 function lockPanel(){clearInterval(sbOnlineTimer);sbOnlineTimer=null;const panel=$a("sb-admin");panel.inert=true;panel.classList.remove("open");panel.setAttribute("aria-hidden","true");}
 function clearSetup(){const qr=$a("sb-mfa-qr");qr.removeAttribute("src");$a("sb-mfa-secret").value="";$a("sb-mfa-setup").hidden=true;$a("sb-mfa-code").value="";}
 function clearMfa(){clearSetup();mfaFactor=null;$a("sb-mfa-form").hidden=true;$a("sb-mfa-challenge").hidden=true;$a("sb-mfa-code").disabled=true;$a("sb-mfa-enroll").hidden=true;mfaStatus().textContent="";}
 function closeAdmin(){adminAttempt++;lockPanel();clearMfa();$a("sb-auth-password").value="";location.replace("/");}
 function showPassword(message){lockPanel();clearMfa();$a("sb-auth-gate").style.display="flex";$a("sb-auth-form").hidden=false;$a("sb-auth-status").textContent=message;}
 function showChallenge(factor,setup=false){mfaFactor=factor;$a("sb-mfa-enroll").hidden=true;$a("sb-mfa-challenge").hidden=false;$a("sb-mfa-code").disabled=false;$a("sb-mfa-title").textContent=setup?"ربط Microsoft Authenticator":"التحقق بخطوتين";$a("sb-mfa-description").textContent=setup?"أضف الحساب في تطبيق المصادقة، ثم أدخل الرمز الذي يظهر لك.":"افتح تطبيق المصادقة وأدخل رمز SAUDI VIA الحالي.";mfaStatus().textContent="";}
 async function openAdmin(){
  const attempt=++adminAttempt,panel=$a("sb-admin"),gate=$a("sb-auth-gate");
  lockPanel();clearMfa();gate.style.display="flex";$a("sb-auth-form").hidden=false;$a("sb-auth-status").textContent="جارٍ التحقق من جلسة الدخول...";
  try{
   await requireMembership();if(attempt!==adminAttempt)return;
   const level=await assurance();if(attempt!==adminAttempt)return;
   if(level.currentLevel==="aal2"&&level.nextLevel==="aal2"){
    await requireAdmin();if(attempt!==adminAttempt)return;
    clearMfa();gate.style.display="none";$a("sb-auth-password").value="";panel.inert=false;panel.classList.add("open");panel.setAttribute("aria-hidden","false");showPreviewObservability();sbStartOnline();
    refresh();try{await syncAdminContent();if(attempt===adminAttempt)refresh();}catch{if(attempt===adminAttempt)$a("sb-recent").textContent="تعذر تحميل المحتوى.";}return;
   }
   const {data,error}=await window.sbSupabase.auth.mfa.listFactors();if(error)throw error;if(!data)throw Error("mfa");if(attempt!==adminAttempt)return;
   $a("sb-auth-password").value="";$a("sb-auth-form").hidden=true;$a("sb-mfa-form").hidden=false;
   const verified=(data.totp||[]).find(x=>x.status==="verified");
   if(verified){showChallenge(verified.id);return;}
   if(level.nextLevel==="aal2"){mfaStatus().textContent="يوجد عامل تحقق آخر. راجع مسؤول المشروع لاستعادة الوصول.";return;}
   $a("sb-mfa-title").textContent="تفعيل التحقق بخطوتين";
   $a("sb-mfa-description").textContent="لأول مرة، اربط تطبيق Microsoft Authenticator بحساب المدير. لن تفتح اللوحة قبل التحقق.";
   $a("sb-mfa-enroll").hidden=false;
  }catch(e){if(attempt===adminAttempt)showPassword(authNotice(e,e?.message==="mfa"?"mfa":"member"));}
 }
 $a("sb-mfa-enroll").addEventListener("click",async()=>{
  if(mfaBusy)return;mfaBusy=true;const attempt=adminAttempt,b=$a("sb-mfa-enroll");b.disabled=true;mfaStatus().textContent="جارٍ إعداد رمز الربط...";
  try{
   await requireMembership();if(attempt!==adminAttempt)return;
   const client=window.sbSupabase.auth.mfa,{data:factors,error:factorError}=await client.listFactors();if(factorError||!factors)throw Error();
   if(attempt!==adminAttempt)return;
   if((factors.all||[]).some(x=>x.status==="verified")){await openAdmin();return;}
   for(const pending of (factors.all||[]).filter(x=>x.status==="unverified"&&x.factor_type==="totp")){if(attempt!==adminAttempt)return;const {error}=await client.unenroll({factorId:pending.id});if(error)throw error;}
   if(attempt!==adminAttempt)return;
   const {data,error}=await client.enroll({factorType:"totp",friendlyName:"SAUDI VIA Admin",issuer:"SAUDI VIA"});
   if(error||!data?.id||!data.totp?.secret)throw Error();if(attempt!==adminAttempt)return;
   const raw=data.totp.qr_code;
   if(typeof raw==="string"&&/^data:image\/svg\+xml(?:[;,])/i.test(raw))$a("sb-mfa-qr").src=raw;
   else if(typeof raw==="string"&&/^\s*<svg[\s>]/i.test(raw))$a("sb-mfa-qr").src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(raw);
   else $a("sb-mfa-qr").hidden=true;
   $a("sb-mfa-secret").value=data.totp.secret;$a("sb-mfa-setup").hidden=false;showChallenge(data.id,true);
  }catch{if(attempt===adminAttempt)mfaStatus().textContent="تعذر ربط التطبيق. أعد المحاولة أو راجع إعدادات TOTP.";}
  finally{mfaBusy=false;b.disabled=false;}
 });
 $a("sb-mfa-copy").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($a("sb-mfa-secret").value);mfaStatus().textContent="تم نسخ المفتاح. لا تشاركه مع أحد.";}catch{$a("sb-mfa-secret").focus();$a("sb-mfa-secret").select();mfaStatus().textContent="انسخ المفتاح يدويًا."; }});
 $a("sb-mfa-form").addEventListener("submit",async e=>{
  e.preventDefault();if(mfaBusy||!mfaFactor)return;const code=$a("sb-mfa-code").value.trim();
  if(!/^[0-9]{6}$/.test(code)){mfaStatus().textContent="أدخل ستة أرقام.";return;}
  const attempt=adminAttempt,factorId=mfaFactor,b=$a("sb-mfa-verify");mfaBusy=true;b.disabled=true;mfaStatus().textContent="جارٍ التحقق...";
  try{
   await requireMembership();if(attempt!==adminAttempt)return;
   const mfa=window.sbSupabase.auth.mfa,{data:challenge,error:challengeError}=await mfa.challenge({factorId});if(challengeError)throw challengeError;if(!challenge?.id)throw Error();
   if(attempt!==adminAttempt)return;
   const {error}=await mfa.verify({factorId,challengeId:challenge.id,code});if(error)throw error;if(attempt!==adminAttempt)return;
   await requireAdmin();if(attempt!==adminAttempt)return;
   clearSetup();await openAdmin();
  }catch(e){if(attempt===adminAttempt){$a("sb-mfa-code").value="";mfaStatus().textContent=authNotice(e,"mfa");}}
  finally{mfaBusy=false;b.disabled=false;}
 });
 async function cancelLogin(){adminAttempt++;lockPanel();clearMfa();$a("sb-auth-password").value="";try{if(window.sbSupabase)await window.sbSupabase.auth.signOut({scope:"local"});}catch{}closeAdmin();}
 $a("sb-close").addEventListener("click",closeAdmin);
 $a("sb-auth-cancel").addEventListener("click",cancelLogin);
 $a("sb-mfa-cancel").addEventListener("click",cancelLogin);
 $a("sb-auth-form").addEventListener("submit",async e=>{
  e.preventDefault();const attempt=++adminAttempt,status=$a("sb-auth-status"),button=$a("sb-auth-form").querySelector("button[type=submit]");if(button.disabled)return;button.disabled=true;status.textContent="جارٍ التحقق من الحساب...";
  let step="login";try{await sbLoadSdk();const {error}=await window.sbSupabase.auth.signInWithPassword({email:$a("sb-auth-email").value.trim(),password:$a("sb-auth-password").value});$a("sb-auth-password").value="";if(error)throw error;if(attempt!==adminAttempt){await window.sbSupabase.auth.signOut({scope:"local"});return;}step="member";await requireMembership();if(attempt!==adminAttempt)return;await openAdmin();}
  catch(e){if(attempt===adminAttempt){$a("sb-auth-password").value="";showPassword(authNotice(e,step));if(step==="member"&&window.sbSupabase)await window.sbSupabase.auth.signOut({scope:"local"});}}
  finally{button.disabled=false;$a("sb-auth-password").value="";}
 });
 $a("sb-logout").addEventListener("click",async()=>{const button=$a("sb-logout"),status=$a("sb-logout-status");button.disabled=true;status.textContent="جارٍ تسجيل الخروج...";try{const {error}=await window.sbSupabase.auth.signOut();if(error)throw error;status.textContent="";closeAdmin()}catch(err){status.textContent="تعذر تسجيل الخروج. حاول مرة أخرى."}finally{button.disabled=false}});
 function sbBindAuth(){window.sbSupabase.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"){writeItems([]);adminGames=[];cloudEvents=[];cloudCount=null;cloudLoadedAt=null;cloudRequest++;if($a("sb-admin").classList.contains("open"))closeAdmin();else if(!$a("sb-mfa-form").hidden)showPassword("انتهت جلسة الدخول. سجّل الدخول مجددًا.");}});}if(window.sbSupabase)sbBindAuth();else window.addEventListener("sb-sdk-ready",sbBindAuth,{once:true});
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
   writeItems(items);resetForm();refresh();status.style.color="#70d89a";status.textContent="تم الحفظ بنجاح في Supabase.";
  }catch(err){status.style.color="#ff747b";status.textContent="لم يتم الحفظ: "+(err.message||"تحقق من الاتصال والصلاحيات");}
 });;
 $a("sb-cancel-edit").onclick=resetForm;
 async function exportBackup(){try{await syncAdminContent();await loadAdminGames();const payload={product:"SAUDI VIA",schema:2,exportedAt:new Date().toISOString(),customItems:readItems(),games:adminGames,stats:stats()};const blob=new Blob([JSON.stringify(payload,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="saudi-byte-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}catch(err){$a("sb-backup-status").textContent="تعذر تصدير النسخة: "+(err.message||"تحقق من الاتصال والصلاحيات");}}
 $a("sb-export").onclick=exportBackup;$a("sb-export-2").onclick=exportBackup;
 $a("sb-import-file").addEventListener("change",async e=>{const f=e.target.files?.[0];if(!f)return;try{await requireAdmin();if(f.size>5*1024*1024)throw Error("حجم الملف يتجاوز 5MB");const data=JSON.parse(await f.text());if(!["SAUDI BYTE","SAUDI VIA"].includes(data.product)||!data.stats||typeof data.stats!=="object"||Array.isArray(data.stats))throw Error("ملف غير صالح");const clean=Object.create(null);for(const [k,v] of Object.entries(data.stats)){if(["__proto__","prototype","constructor"].includes(k)||k.length>120)continue;if(k==="_sv"){if(Number.isSafeInteger(v)&&v>=0)clean[k]=v;continue}if(!v||typeof v!=="object"||Array.isArray(v))continue;clean[k]={};for(const field of ["views","downs","likes"])if(Number.isSafeInteger(v[field])&&v[field]>=0)clean[k][field]=v[field];clean[k].liked=v.liked===true;}if(!confirm("استعادة إحصائيات هذا المتصفح فقط؟ لن يتغير أي محتوى سحابي."))return;localStorage.setItem(STATS_KEY,JSON.stringify(clean));$a("sb-backup-status").textContent="تم استيراد الإحصائيات المحلية فقط.";}catch(err){$a("sb-backup-status").textContent="تعذر الاستيراد: "+(err.message||"ملف غير صالح");}finally{e.target.value="";}});
 $a("sb-reset-stats").onclick=()=>{if(!confirm("هل أنت متأكد من مسح كل الإحصائيات المحلية؟"))return;localStorage.removeItem(STATS_KEY);refresh();$a("sb-settings-status").textContent="تم مسح الإحصائيات المحلية.";};

 window.addEventListener("keydown",e=>{if(e.key==="Escape"){if($a("sb-admin").classList.contains("open"))closeAdmin();else cancelLogin();}});window.addEventListener("pageshow",e=>{if(e.persisted)location.reload();});openAdmin();
})();
