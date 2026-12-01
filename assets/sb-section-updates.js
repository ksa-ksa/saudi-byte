(() => {
  const ids=['trending','games','anime','movies'];
  const sections=new Map();
  const interval=300_000;
  const arabic=()=>document.documentElement.lang==='ar';
  const text=(ar,en)=>arabic()?ar:en;
  const make=(tag,className='')=>{
    const element=document.createElement(tag);
    if(className)element.className=className;
    return element;
  };
  function refreshLabels(panel){
    panel.title.textContent=panel.section.id==='trending'?text('أخبار العالم','World news'):text('آخر الأخبار','Latest news');
    panel.refresh.textContent=text('تحديث','Refresh');
  }
  function dateLabel(date){
    return new Intl.DateTimeFormat(arabic()?'ar-SA-u-ca-gregory':'en-US',{month:'short',day:'numeric',timeZone:'Asia/Riyadh'}).format(date);
  }
  function render(panel,data){
    const items=[];
    for(const item of data.items||[]){
      try{
        const url=new URL(item.url),date=new Date(item.date);
        if(url.protocol!=='https:'||url.username||url.password||typeof item.title!=='string'||!Number.isFinite(date.getTime()))continue;
        const row=make('li'),a=make('a'),meta=make('small');
        a.href=url.href;
        a.target='_blank';
        a.rel='noopener noreferrer';
        a.textContent=item.title;
        a.dir='auto';
        meta.textContent=[item.detail,dateLabel(date)].filter(Boolean).join(' · ');
        row.append(a,meta);
        items.push(row);
      }catch{}
    }
    if(!items.length)throw Error('No headlines');
    panel.list.replaceChildren(...items);
    const time=new Date(data.updatedAt);
    const label=new Intl.DateTimeFormat(arabic()?'ar-SA-u-ca-gregory':'en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZone:'Asia/Riyadh'}).format(time);
    panel.status.textContent=data.stale?text('آخر تحديث ناجح: ','Last successful update: ')+label:text('آخر تحديث: ','Last updated: ')+label;
  }

  async function load(panel,force=false){
    const language=arabic()?'ar':'en';
    refreshLabels(panel);
    if(panel.pending || (!force&&panel.lang===language&&Date.now()-panel.loaded<interval))return;
    panel.pending=true;
    panel.refresh.disabled=true;
    panel.status.textContent=text('جاري جلب الأخبار…','Fetching headlines…');
    if(panel.lang!==language)panel.list.replaceChildren();
    try{
      const params=new URLSearchParams({section:panel.section.id,lang:language});
      const response=await fetch('/api/section-updates?'+params,{signal:AbortSignal.timeout(12000)});
      if(!response.ok)throw Error('Updates unavailable');
      const data=await response.json();
      if(language!==(arabic()?'ar':'en'))return;
      render(panel,data);
      panel.loaded=Date.now();
      panel.lang=language;
    }catch{
      panel.status.textContent=panel.list.children.length
        ?text('تعذّر التحديث. العناوين السابقة ما زالت ظاهرة.','Refresh failed. Showing the previous headlines.')
        :text('الأخبار غير متاحة الآن. جرّب تحديثها.','Headlines are temporarily unavailable. Try refreshing.');
    }finally{
      panel.pending=false;
      panel.refresh.disabled=false;
      if(language!==(arabic()?'ar':'en')&&panel.visible)void load(panel);
    }
  }

  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const panel=sections.get(entry.target);
      if(!panel)continue;
      panel.visible=entry.isIntersecting;
      if(panel.visible)void load(panel);
    }
  });
  for(const id of ids){
    const section=document.getElementById(id);
    if(!section)continue;
    const root=make('section','sb-section-updates'),head=make('header'),title=make('h3'),refresh=make('button'),status=make('p'),list=make('ul');
    title.id='sb-section-updates-'+id;
    root.setAttribute('aria-labelledby',title.id);
    refresh.type='button';
    status.setAttribute('role','status');
    head.append(title,refresh);
    root.append(head,status,list);
    const panel={section,title,refresh,status,list,loaded:0,lang:null,pending:false,visible:false};
    refresh.addEventListener('click',()=>void load(panel,true));
    refreshLabels(panel);
    const anchor=section.querySelector('.section-head,.sa-anime-hero');
    if(anchor)anchor.after(root);
    else section.append(root);
    sections.set(root,panel);
    observer.observe(root);
  }
  new MutationObserver(()=>{
    for(const panel of sections.values()){
      refreshLabels(panel);
      if(panel.visible)void load(panel);
    }
  }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  setInterval(()=>{
    if(document.hidden)return;
    for(const panel of sections.values())if(panel.visible)void load(panel);
  },interval);
})();
