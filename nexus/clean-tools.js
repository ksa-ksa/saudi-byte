const tools=[
  ['lina','لينا OMNI','Lina OMNI','مساعد ذكاء صوت كتابة assistant voice chat'],
  ['health','مركز صحة الجهاز','Device health','فحص المعالج الذاكرة graphics CPU memory'],
  ['blackbox','BLACK BOX BYTE','BLACK BOX BYTE','سجل الأعطال تقارير logs'],
  ['radar','GLOBAL RADAR','GLOBAL RADAR','الرادار حالة الخدمات status outages'],
  ['search','البحث والأوامر','Search and commands','بحث ابحث search'],
  ['tasks','المهام','Tasks','الإشعارات والتنبيهات notifications progress'],
  ['workbench','محرر الأكواد','Code editor','البرمجة تحرير JSON'],
  ['omni-tools','أدوات لينا ومساحة العمل','Lina tools and workspace','مقارنة أسعار مستند PDF Word Excel routines'],
];
const normalize=value=>value.normalize('NFKC').toLowerCase().replace(/[\u064b-\u065f\u0670]/g,'').replace(/[أإآ]/g,'ا').trim();
const dockKey='nexus-clean-dock-v1';

export function cleanTools({get,node,say,contents,openLina,searchItems,taskCount,serviceState,cloudState}){
  const home=get('nexus-home'), cinema=get('cinema-mode'), dock=get('nexus-dock'), enabled=get('dock-enabled');
  const query=get('search-query'), results=get('smart-results');
  const safeTools=new Set(tools.slice(0,6).map(([id])=>id));
  let chosen=[...safeTools];
  let searchPrograms=[], programRequest;
  try{
    const saved=JSON.parse(localStorage.getItem(dockKey)||'null');
    if(saved&&Array.isArray(saved.chosen)){
      chosen=[...new Set(saved.chosen.filter(id=>safeTools.has(id)))];
      enabled.checked=saved.enabled===true;
    }
  }catch{}
  function storeDock(){
    try{localStorage.setItem(dockKey,JSON.stringify({chosen,enabled:enabled.checked}));}catch{}
    renderDock();
  }
  function makeButton(label,id){
    const button=node('button',label);
    button.type='button';
    if(id==='lina')button.setAttribute('data-live-entry','');
    else button.dataset.panel=id;
    return button;
  }
  function renderDock(){
    dock.hidden=!enabled.checked||!chosen.length;
    dock.replaceChildren(...tools.filter(([id])=>chosen.includes(id)).map(([id,ar,en])=>makeButton(say(ar,en),id)));
  }
  function dockSettings(){
    get('dock-settings').replaceChildren(...tools.slice(0,6).map(([id,ar,en])=>{
      const label=node('label',null,'toggle'), box=node('input');
      box.type='checkbox';
      box.checked=chosen.includes(id);
      box.onchange=()=>{
        chosen=box.checked?[...chosen,id]:chosen.filter(item=>item!==id);
        storeDock();
      };
      label.append(box,document.createTextNode(say(ar,en)));
      return label;
    }));
  }
  enabled.onchange=storeDock;
  function cinemaLabel(){
    const active=home.classList.contains('cinema-clean');
    cinema.setAttribute('aria-pressed',String(active));
    const name=active?say('الخروج من الوضع السينمائي','Exit cinema mode'):say('الوضع السينمائي','Cinema mode');
    cinema.setAttribute('aria-label',name);
    cinema.title=name;
  }
  cinema.onclick=()=>{home.classList.toggle('cinema-clean');cinemaLabel();};

  function localResults(){
    const input=normalize(query.value).replace(/^(?:افتحي?|انتقلي? إلى|اذهب إلى|روح إلى|open|go to)\s+/i,'');
    const matches=(...values)=>!input||values.some(value=>normalize(value).includes(input));
    const rows=[];
    for(const [id,ar,en,terms] of tools)if(matches(ar,en,terms,id))rows.push(makeButton(say(ar,en),id));
    for(const [slug,{ar,en}] of contents){
      if(!matches(ar,en,slug))continue;
      const item=node('a',say(ar,en));item.href='/#section='+encodeURIComponent(slug);rows.push(item);
    }
    if(input)for(const name of searchPrograms){
      if(!matches(name))continue;
      const item=node('a',name);item.href='/#section=apps&program='+encodeURIComponent(name);rows.push(item);
    }
    if(input)for(const {title,href} of searchItems()){
      if(!matches(title))continue;
      const item=node('a',title);
      item.href=href;item.rel='noopener noreferrer';item.target='_blank';
      rows.push(item);
    }
    results.replaceChildren(...rows.slice(0,10).map(control=>{const row=node('li');row.append(control);return row;}));
    if(!rows.length)results.append(node('li',say('لا توجد نتيجة محلية. يمكنك فتح العبارة في لينا أو اختيار البحث الخارجي.','No local match. Open your query in Lina or choose external search.')));
  }
  query.addEventListener('input',localResults);
  query.addEventListener('keydown',event=>{
    if(event.key!=='Enter'||event.isComposing)return;
    event.preventDefault();
    results.querySelector('button, a')?.click();
  });
  get('smart-lina').onclick=()=>{
    const text=query.value.trim();
    if(!text)return;
    get('search').close();
    openLina(text);
  };
  document.addEventListener('keydown',event=>{
    if(event.isComposing||event.defaultPrevented||!(event.ctrlKey||event.metaKey)||event.key.toLowerCase()!=='k')return;
    event.preventDefault();
    openSearch();
  });
  function openSearch(){
    document.querySelectorAll('dialog[open]:not(#lina):not(#search)').forEach(dialog=>dialog.close());
    const dialog=get('search');
    if(!dialog.open)dialog.showModal();
    localResults();
    query.focus();
    programRequest??=fetch('/nexus/program-index.json',{signal:AbortSignal.timeout(5500)}).then(response=>{
      if(!response.ok)throw Error('programme catalogue');
      return response.json();
    }).then(names=>{
      searchPrograms=Array.isArray(names)?names.filter(name=>typeof name==='string'&&name.length<=100).slice(0,250):[];
      localResults();
    }).catch(()=>{programRequest=undefined;});
  }
  function refresh(){
    const connection=get('status-connection'), services=get('status-services'), lina=get('status-lina'), tasks=get('status-tasks'), provider=get('status-provider');
    connection.textContent=navigator.onLine?say('المتصفح متصل','Browser online'):say('المتصفح غير متصل','Browser offline');
    connection.dataset.error=String(!navigator.onLine);
    const status=serviceState();
    services.textContent=status===null?say('الخدمات: لم تُفحص','Services: not checked'):status.available===0?
      say('الخدمات: تعذّر التحقق','Services: check unavailable'):
      say('الخدمات العاملة: ','Operational services: ')+status.operational+'/'+status.total;
    const cloud=cloudState();
    lina.textContent=cloud.ready===null?say('لينا: جارٍ التحقق','Lina: checking'):
      cloud.ready?say('لينا: المزوّد مهيّأ','Lina: provider configured'):say('لينا: أدوات محلية','Lina: local tools');
    tasks.textContent=say('المهام الجارية: ','Running tasks: ')+taskCount();
    provider.hidden=!cloud.error;
    provider.dataset.error=String(Boolean(cloud.error));
    provider.textContent=cloud.error===429?say('آخر رد للمزوّد: حد الاستخدام','Last provider response: usage limit'):
      cloud.error?say('آخر رد للمزوّد: تعذّر الطلب','Last provider response: request failed'):'';
  }
  for(const event of ['online','offline'])window.addEventListener(event,refresh);
  get('nexus-language').addEventListener('click',()=>{renderDock();dockSettings();cinemaLabel();localResults();refresh();});
  renderDock();
  dockSettings();
  localResults();
  refresh();
  return {refresh,localResults,openSearch};
}
