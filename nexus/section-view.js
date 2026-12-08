// Keep existing catalogue and tool scripts in their own DOM while the Nexus page owns navigation and scrolling.
export function sectionView({frame,filters,language}){
  let doc, observer, changes, scheduled=0, filtersOpen=false, scrollReset=0;
  const mobile=matchMedia('(max-width:760px)');
  const filterTargets=[
    '.toolbar .sb-category-line','.page > .sb-category-line','.sb-filterbar',
    '.sb-facets','.sa-anime-genres','#anime > .sb-category-line',
    '#sb-aw-type','#sb-aw-lang','#sb-aw-provider','#sb-release-panel'
  ].join(',');
  const desktopBars=['.toolbar','.sb-filterbar','.games-search','.sb-aw-controls','.sb-facets'].join(',');

  function setViewport(){
    if(!doc||frame.offsetWidth===0)return;
    const {top}=frame.getBoundingClientRect();
    doc.documentElement.style.setProperty('--nexus-viewport-top',Math.max(0,Math.round(-top))+'px');
    doc.documentElement.style.setProperty('--nexus-viewport-height',(window.visualViewport?.height||innerHeight)+'px');
  }
  function measure(){
    scheduled=0;
    if(!doc||frame.offsetWidth===0)return;
    const content=doc.querySelector('main.content');
    const minHeight=Math.max(400,innerHeight-140);
    const height=Math.max(minHeight,Math.ceil((content?.getBoundingClientRect().bottom||0)+12));
    if(frame.height!==String(height))frame.height=String(height);
    setViewport();
  }
  function schedule(){
    if(!scheduled)scheduled=requestAnimationFrame(measure);
  }
  function syncFilters(){
    if(!doc)return;
    const page=doc.querySelector('.page.show');
    const groups=page?[...page.querySelectorAll(filterTargets)].filter(group=>!group.hidden&&(!group.closest('[hidden]'))):[];
    for(const group of groups)group.classList.add('nx-foldable-filter');
    for(const bar of page?.querySelectorAll(desktopBars)||[])bar.classList.add('nx-section-toolbar');
    filters.hidden=!groups.length||!mobile.matches;
    filters.setAttribute('aria-expanded',String(filtersOpen));
    filters.textContent=language()==='en'?(filtersOpen?'Hide filters':'Show filters'):(filtersOpen?'أخفِ الفلاتر':'أظهر الفلاتر');
    doc.documentElement.dataset.nxFilters=mobile.matches&&!filtersOpen?'closed':'open';
  }
  function refresh({reset=false}={}){
    if(reset)filtersOpen=false;
    syncFilters();
    schedule();
  }
  function connect(child){
    observer?.disconnect();
    changes?.disconnect();
    doc=child;
    const content=doc.querySelector('main.content');
    observer=new ResizeObserver(schedule);
    if(content)observer.observe(content);
    changes=new MutationObserver(()=>{
      syncFilters();
      schedule();
    });
    if(content)changes.observe(content,{subtree:true,childList:true});
    doc.addEventListener('load',schedule,true);
    doc.fonts?.ready.then(schedule);
    refresh({reset:true});
  }
  filters.onclick=()=>{filtersOpen=!filtersOpen;refresh();};
  mobile.addEventListener('change',()=>refresh({reset:true}));
  window.addEventListener('resize',schedule,{passive:true});
  window.addEventListener('scroll',setViewport,{passive:true});
  window.visualViewport?.addEventListener('resize',schedule,{passive:true});
  function scrollToTop(){
    doc?.defaultView?.scrollTo(0,0);
    window.scrollTo(0,0);
  }
  function resetScroll(){
    scrollToTop();
    cancelAnimationFrame(scrollReset);
    scrollReset=requestAnimationFrame(()=>{
      scrollToTop();
      scrollReset=requestAnimationFrame(scrollToTop);
    });
  }
  return {connect,refresh,resetScroll};
}
